import type express from 'express';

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

/** Sets defensive HTTP security and Content-Security-Policy response headers. */
export function applySecurityHeaders(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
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
}

/** Applies configured CORS headers and handles OPTIONS preflight checks cleanly. */
export function applyCorsHeaders(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const configured = process.env.CORS_ORIGIN?.trim() || '*';
  if (configured === '*') {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else {
    const allowed = configured
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
    const requestOrigin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
    const matched = allowed.includes(requestOrigin) ? requestOrigin : allowed[0];
    if (matched) {
      res.setHeader('Access-Control-Allow-Origin', matched);
    }
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
}

/** Validates numeric latitude [-90..90] and longitude [-180..180] query inputs. */
export function parseValidCoordinates(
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

/** Strips ASCII control characters, collapses whitespace, and caps string length. */
export function sanitizeTextParam(value: unknown, maxLen = 80, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  let stripped = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    stripped += code < 0x20 || code === 0x7f ? ' ' : value[i];
  }
  const cleaned = stripped.replace(/\s+/g, ' ').trim().slice(0, maxLen);
  return cleaned || fallback;
}

/** Structured JSON Express error middleware masking internal details on 5xx failures. */
export function jsonErrorMiddleware(
  err: unknown,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction
): void {
  const status =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;
  const internalMessage =
    err instanceof Error ? err.message : 'Unexpected server error occurred.';
  console.error('[BreatheWise API Error]', internalMessage);
  const publicMessage =
    status >= 400 && status < 500 && err instanceof Error
      ? err.message
      : 'Internal server error.';
  res.status(status).json({ error: publicMessage });
}
