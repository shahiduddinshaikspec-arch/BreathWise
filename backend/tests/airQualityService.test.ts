import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchBundledAirQuality } from '../src/services/airQualityService.js';
import { haversineKm } from '../src/utils/geo.js';
import type { CityLocation } from '../src/types/air.js';

const BENGALURU: CityLocation = {
  name: 'Bengaluru',
  admin1: 'Karnataka',
  country: 'India',
  latitude: 12.9716,
  longitude: 77.5946,
  timezone: 'Asia/Kolkata',
};

describe('geo & bundled airQualityService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('computes accurate great-circle distance in kilometers', () => {
    expect(haversineKm(28.6139, 77.209, 28.6139, 77.209)).toBeCloseTo(0, 5);
    const delhiToMumbai = haversineKm(28.6139, 77.209, 19.076, 72.8777);
    expect(delhiToMumbai).toBeGreaterThan(1130);
    expect(delhiToMumbai).toBeLessThan(1170);
  });

  it('combines available forecast and unavailable CPCB into explicit open_meteo_forecast origin', async () => {
    const now = new Date();
    const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const times = Array.from({ length: 24 }, (_, h) => `${istDate}T${String(h).padStart(2, '0')}:00`);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            hourly_units: { pm2_5: 'µg/m³' },
            hourly: {
              time: times,
              pm2_5: times.map(() => 62),
            },
          }),
          { status: 200 }
        )
      )
    );

    const bundle = await fetchBundledAirQuality(BENGALURU, '');
    expect(bundle.origin).toBe('open_meteo_forecast');
    expect(bundle.forecast.available).toBe(true);
    expect(bundle.cpcb?.available).toBe(false);
    expect(bundle.limitations.length).toBeGreaterThanOrEqual(2);
  });

  it('reports unavailable origin and merges both limitation notices when both feeds fail', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('upstream error', { status: 503 }))
    );

    const bundle = await fetchBundledAirQuality(BENGALURU, 'dummy-key');
    expect(bundle.origin).toBe('unavailable');
    expect(bundle.isStale).toBe(true);
    expect(bundle.limitations.some((line) => line.includes('503'))).toBe(true);
  });
});
