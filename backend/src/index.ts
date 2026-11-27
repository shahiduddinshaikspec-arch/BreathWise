import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AirQualityBundle, CityLocation } from './types/air.js';
import {
  fetchOpenMeteoForecast,
  reverseLocateCityWithStatus,
  searchIndianCitiesWithStatus,
} from './adapters/openMeteoAdapter.js';
import { fetchCpcbReading } from './adapters/cpcbAdapter.js';
import {
  generatePersonalizedExplanations,
  type AiPlanRequestPayload,
} from './adapters/aiAdapter.js';
import { createRateLimiter } from './utils/rateLimiter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Loads key=value pairs from backend/.env into process.env without overriding
 * variables already provided by the host environment (e.g. Vercel or shell).
 */
function loadLocalEnv(): void {
  if (process.env.NODE_ENV === 'test') return;
  try {
    const envPath = path.resolve(__dirname, '../.env');
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore missing or unreadable local .env on read-only serverless platforms
  }
}

loadLocalEnv();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '256kb' }));

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', CSP_POLICY);
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

function parseValidCoordinates(
  latQuery: unknown,
  lonQuery: unknown
): { lat: number; lon: number } | null {
  const lat = Number(latQuery);
  const lon = Number(lonQuery);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return null;
  }
  return { lat, lon };
}

function sanitizeTextParam(value: unknown, maxLen = 80, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

const apiRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 90,
  message: 'Too many API requests from this IP. Please wait a minute and try again.',
});

const aiPlanRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 10,
  message: 'Too many AI personalization requests. Please wait a minute and try again.',
});

// Lightweight 90s in-memory cache to avoid hammering upstream CPCB/Open-Meteo on page refreshes
const SERVER_CACHE_TTL_MS = 90_000;
const airCache = new Map<string, { expiresAt: number; payload: AirQualityBundle }>();
const geoCache = new Map<string, { expiresAt: number; payload: unknown }>();

function getCachedValue<T>(map: Map<string, { expiresAt: number; payload: T }>, key: string): T | null {
  if (process.env.NODE_ENV === 'test') return null;
  const hit = map.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    map.delete(key);
    return null;
  }
  return hit.payload;
}

function setCachedValue<T>(
  map: Map<string, { expiresAt: number; payload: T }>,
  key: string,
  payload: T,
  maxEntries = 40
): void {
  if (process.env.NODE_ENV === 'test') return;
  if (map.size >= maxEntries) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }
  map.set(key, { expiresAt: Date.now() + SERVER_CACHE_TTL_MS, payload });
}

// Support standalone frontend deployments (CORS) + global API rate limiting
app.use('/api/', apiRateLimiter);
app.use((req, res, next) => {
  const origin = process.env.CORS_ORIGIN?.trim() || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    cpcbConfigured: Boolean(process.env.DATA_GOV_IN_API_KEY?.trim()),
    aiConfigured: Boolean(
      process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()
    ),
  });
});

app.get('/api/geocode', async (req, res, next) => {
  try {
    const query = sanitizeTextParam(req.query.q, 80);
    const cacheKey = query.toLowerCase();
    const cached = cacheKey ? getCachedValue(geoCache, cacheKey) : null;
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=60');
      res.json(cached);
      return;
    }
    const outcome = await searchIndianCitiesWithStatus(query);
    if (cacheKey && !outcome.isFallback) {
      setCachedValue(geoCache, cacheKey, outcome, 60);
    }
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json(outcome);
  } catch (err) {
    next(err);
  }
});

app.get('/api/reverse-geocode', async (req, res, next) => {
  try {
    const coords = parseValidCoordinates(req.query.lat, req.query.lon);
    if (!coords) {
      res
        .status(400)
        .json({ error: 'Valid lat [-90..90] and lon [-180..180] query parameters are required.' });
      return;
    }
    const outcome = await reverseLocateCityWithStatus(coords.lat, coords.lon);
    res.json(outcome);
  } catch (err) {
    next(err);
  }
});

app.get('/api/air-quality', async (req, res, next) => {
  try {
    const coords = parseValidCoordinates(req.query.lat, req.query.lon);
    if (!coords) {
      res
        .status(400)
        .json({ error: 'Valid latitude [-90..90] and longitude [-180..180] are required.' });
      return;
    }
    const { lat, lon } = coords;
    const name = sanitizeTextParam(req.query.name, 80, 'Delhi');
    const admin1 =
      typeof req.query.admin1 === 'string'
        ? sanitizeTextParam(req.query.admin1, 80) || undefined
        : undefined;

    const cacheKey = `${name.toLowerCase()}:${lat.toFixed(3)}:${lon.toFixed(3)}`;
    const cachedBundle = getCachedValue(airCache, cacheKey);
    if (cachedBundle) {
      res.setHeader('Cache-Control', 'public, max-age=60');
      res.json(cachedBundle);
      return;
    }

    const location: CityLocation = {
      name,
      admin1,
      country: 'India',
      latitude: lat,
      longitude: lon,
      timezone: 'Asia/Kolkata',
    };

    const [cpcb, forecast] = await Promise.all([
      fetchCpcbReading(name, lat, lon, process.env.DATA_GOV_IN_API_KEY),
      fetchOpenMeteoForecast(location),
    ]);

    let origin: AirQualityBundle['origin'] = 'unavailable';
    if (cpcb.available && forecast.available) {
      origin = 'hybrid_cpcb_and_forecast';
    } else if (cpcb.available) {
      origin = 'cpcb_measured';
    } else if (forecast.available) {
      origin = 'open_meteo_forecast';
    }

    const limitations: string[] = [];
    if (cpcb.available) {
      limitations.push(cpcb.stationScopeNote);
    } else if (cpcb.reasonIfUnavailable) {
      limitations.push(cpcb.reasonIfUnavailable);
    }
    if (forecast.available) {
      limitations.push(forecast.modelCoverageNote);
    } else if (forecast.reasonIfUnavailable) {
      limitations.push(forecast.reasonIfUnavailable);
    }

    const bundle: AirQualityBundle = {
      location,
      fetchedAtIso: new Date().toISOString(),
      origin,
      isCached: false,
      isStale:
        (!forecast.available || forecast.isStale) && (!cpcb.available || cpcb.isStale),
      cpcb,
      forecast,
      limitations,
    };

    if (origin !== 'unavailable') {
      setCachedValue(airCache, cacheKey, bundle, 40);
    }
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json(bundle);
  } catch (err) {
    next(err);
  }
});

app.post('/api/ai-plan', aiPlanRateLimiter, async (req, res, next) => {
  try {
    const body = req.body as Partial<AiPlanRequestPayload>;
    if (
      !body ||
      typeof body !== 'object' ||
      !body.bundle ||
      typeof body.bundle !== 'object' ||
      !body.profile ||
      typeof body.profile !== 'object' ||
      !body.tradeoffs ||
      typeof body.tradeoffs !== 'object' ||
      !Array.isArray(body.selectedActionIds)
    ) {
      res.status(400).json({ error: 'Invalid AI plan request payload.' });
      return;
    }
    const sanitizedActions = body.selectedActionIds
      .filter(
        (id): id is AiPlanRequestPayload['selectedActionIds'][number] =>
          typeof id === 'string' && id.trim().length > 0 && id.length <= 48
      )
      .slice(0, 6);
    const sanitizedPayload: AiPlanRequestPayload = {
      consentGiven: body.consentGiven === true,
      language: body.language === 'hi' ? 'hi' : 'en',
      cityName: sanitizeTextParam(body.cityName, 80, 'Your city'),
      bundle: body.bundle,
      profile: body.profile,
      tradeoffs: body.tradeoffs,
      selectedActionIds: sanitizedActions,
    };
    const result = await generatePersonalizedExplanations(sanitizedPayload);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Structured JSON 404 for unknown /api routes (no HTML fallback)
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'Unknown API endpoint.' });
});

// Global Express JSON error middleware (never expose HTML stack traces)
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    const status =
      typeof err === 'object' &&
      err !== null &&
      'status' in err &&
      typeof (err as { status: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message =
      err instanceof Error ? err.message : 'Unexpected server error occurred.';
    console.error('[BreatheWise API Error]', message);
    res.status(status).json({ error: message });
  }
);

// Optional static frontend serving when frontend/dist exists
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(
    '/assets',
    express.static(path.join(frontendDist, 'assets'), {
      maxAge: '365d',
      immutable: true,
    })
  );
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

const port = Number(process.env.PORT) || 3001;
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`BreatheWise backend listening on http://localhost:${port}`);
  });
}

export { app };
export default app;
