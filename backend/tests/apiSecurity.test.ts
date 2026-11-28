import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/index.js';
import { generatePersonalizedExplanations } from '../src/adapters/aiAdapter.js';
import { jsonErrorMiddleware } from '../src/utils/httpSecurity.js';
import { resetAllRateLimits } from '../src/utils/rateLimiter.js';

let server: http.Server;
let baseUrl = '';

beforeAll(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

beforeEach(() => {
  resetAllRateLimits();
});

function sampleAiPayload(consentGiven = false) {
  return {
    consentGiven,
    language: 'en',
    cityName: 'Delhi',
    bundle: {
      origin: 'open_meteo_forecast',
      location: {
        name: 'Delhi',
        country: 'India',
        latitude: 28.6139,
        longitude: 77.209,
        timezone: 'Asia/Kolkata',
      },
      generatedAt: '2026-11-28T00:00:00.000Z',
      cpcb: {
        available: false,
        reasonIfUnavailable: 'Not configured',
        sourceLabel: 'Official CPCB National AQI (data.gov.in)',
        limitations: [],
      },
      forecast: {
        available: true,
        sourceLabel: 'Open-Meteo Hourly Air Quality Forecast',
        modelBasis: 'CAMS forecast',
        fetchedAt: '2026-11-28T00:00:00.000Z',
        freshnessHours: 0,
        hours: [],
      },
      limitations: [],
    },
    profile: {
      homeType: 'apartment',
      sensitiveMember: false,
      commuteMode: 'metro_bus',
      commuteDurationMin: 30,
      ventilationAccess: 'windows_only',
      outdoorTimingPreference: 'flexible',
      equipment: {
        hasAirPurifier: false,
        hasN95Masks: true,
        lowCostOnly: false,
      },
    },
    tradeoffs: {
      status: 'ok',
      relativeWindow: '14:00–16:00',
      outdoorMinutesMovedAwayFromPeak: 35,
      estimatedExposureLoadReductionPct: 24,
      commuteCo2SavedKg: 0,
      note: 'Relative timing tradeoff only.',
    },
    selectedActionIds: ['clean_air_window', 'seal_drafts_damp_mop'],
  };
}

describe('BreatheWise HTTP security, validation & routing', () => {
  it('sets defensive security & CSP headers without exposing x-powered-by', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-powered-by')).toBeNull();
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    const csp = res.headers.get('content-security-policy') || '';
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain('https://fonts.googleapis.com');
    expect(csp).toContain('https://fonts.gstatic.com');
    expect(csp).toContain("frame-ancestors 'none'");

    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(true);
  });

  it('rejects out-of-range or non-numeric coordinates with HTTP 400', async () => {
    const badCoords = [
      `${baseUrl}/api/air-quality?lat=999&lon=77.2`,
      `${baseUrl}/api/air-quality?lat=28.6&lon=-250`,
      `${baseUrl}/api/air-quality?lat=abc&lon=77.2`,
      `${baseUrl}/api/reverse-geocode?lat=-95&lon=77.2`,
    ];

    for (const url of badCoords) {
      const res = await fetch(url);
      expect(res.status).toBe(400);
      const data = (await res.json()) as { error?: string };
      expect(typeof data.error).toBe('string');
      expect(data.error!.length).toBeGreaterThan(5);
    }
  });

  it('returns structured JSON 404 for unknown API endpoints', async () => {
    const res = await fetch(`${baseUrl}/api/non-existent-route`);
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toContain('application/json');
    const data = (await res.json()) as { error?: string };
    expect(data.error).toBe('Unknown API endpoint.');
  });

  it('validates /api/ai-plan payloads and enforces privacy-preserving fallback on consent=false', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/ai-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consentGiven: true }),
    });
    expect(invalidRes.status).toBe(400);

    const noConsentRes = await fetch(`${baseUrl}/api/ai-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleAiPayload(false)),
    });
    expect(noConsentRes.status).toBe(200);
    const result = (await noConsentRes.json()) as { mode: string; providerLabel: string };
    expect(result.mode).toBe('rule_based_fallback');
    expect(result.providerLabel).toContain('privacy');
  });

  it('enforces per-IP rate limiting on /api/ai-plan (429 after 10 requests/min)', async () => {
    for (let i = 0; i < 10; i++) {
      const okRes = await fetch(`${baseUrl}/api/ai-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sampleAiPayload(false)),
      });
      expect(okRes.status).toBe(200);
    }

    const blockedRes = await fetch(`${baseUrl}/api/ai-plan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': '203.0.113.99',
      },
      body: JSON.stringify(sampleAiPayload(false)),
    });
    expect(blockedRes.status).toBe(429);
    expect(Number(blockedRes.headers.get('retry-after'))).toBeGreaterThanOrEqual(1);
    const data = (await blockedRes.json()) as { error?: string };
    expect(data.error).toContain('Too many');
  });

  it('masks internal error details on 5xx while preserving 400 malformed JSON errors', async () => {
    const spyErr = vi.spyOn(console, 'error').mockImplementation(() => {});
    const jsonPayloads: Array<{ status: number; body: unknown }> = [];
    const mockRes = {
      status(code: number) {
        return {
          json(body: unknown) {
            jsonPayloads.push({ status: code, body });
          },
        };
      },
    } as unknown as Parameters<typeof jsonErrorMiddleware>[2];

    jsonErrorMiddleware(
      new Error('ECONNREFUSED 10.0.0.42 internal secret'),
      {} as Parameters<typeof jsonErrorMiddleware>[1],
      mockRes,
      vi.fn()
    );
    expect(jsonPayloads[0]).toEqual({ status: 500, body: { error: 'Internal server error.' } });
    spyErr.mockRestore();

    const badJsonRes = await fetch(`${baseUrl}/api/ai-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-valid-json',
    });
    expect(badJsonRes.status).toBe(400);
  });

  it('rejects unvetted AI action IDs locally before making any external LLM call', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = 'test-key';
    try {
      const payload = {
        ...sampleAiPayload(true),
        selectedActionIds: ['invented_action_id' as never],
      } as unknown as Parameters<typeof generatePersonalizedExplanations>[0];
      const out = await generatePersonalizedExplanations(payload);
      expect(out.mode).toBe('rule_based_fallback');
      expect(out.fallbackReason).toContain('No vetted action IDs');
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevKey;
      vi.unstubAllGlobals();
    }
  });
});
