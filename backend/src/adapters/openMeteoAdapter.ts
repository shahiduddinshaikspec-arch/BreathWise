import type {
  CityLocation,
  ForecastSeries,
  HourlyPollutantPoint,
} from '../types/air.js';
import { PRESET_INDIAN_CITIES } from '../data/indianCities.js';

function normalizeUnit(u: unknown): string {
  return typeof u === 'string' ? u.replace('μ', 'µ').trim() : '';
}

function cleanPollutantValue(v: unknown, maxReasonable = 3000): number | null {
  if (v === null || v === undefined || v === '') return null;
  const num = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(num) || num < 0 || num > maxReasonable) return null;
  return Math.round(num * 10) / 10;
}

export function formatIstDate(date: Date): string {
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function buildUnavailableForecast(
  location: CityLocation,
  reason: string,
  now: Date = new Date()
): ForecastSeries {
  return {
    available: false,
    reasonIfUnavailable: reason,
    sourceName: 'Open-Meteo Air Quality API (CAMS Global)',
    sourceUrl: 'https://open-meteo.com/en/docs/air-quality-api',
    modelCoverageNote: `Modeled surface grid (~11–40 km resolution) near ${location.name} (${location.latitude.toFixed(2)}°N, ${location.longitude.toFixed(2)}°E). Not a street-level sensor.`,
    generatedAtIso: now.toISOString(),
    isStale: true,
    units: 'µg/m³',
    todayDate: formatIstDate(now),
    tomorrowDate: formatIstDate(new Date(now.getTime() + 86400000)),
    todayHours: [],
    tomorrowHours: [],
    validationWarnings: [reason],
  };
}

export function parseOpenMeteoForecast(
  raw: unknown,
  location: CityLocation,
  now: Date = new Date()
): ForecastSeries {
  const baseUnavailable = (reason: string): ForecastSeries =>
    buildUnavailableForecast(location, reason, now);

  if (!raw || typeof raw !== 'object') {
    return baseUnavailable('Forecast payload was empty or malformed.');
  }

  const obj = raw as Record<string, unknown>;
  const hourly = obj.hourly as Record<string, unknown> | undefined;
  const units = (obj.hourly_units as Record<string, unknown> | undefined) ?? {};

  if (!hourly || !Array.isArray(hourly.time)) {
    return baseUnavailable('Hourly time series missing from Open-Meteo response.');
  }

  const warnings: string[] = [];
  const pm25Unit = normalizeUnit(units.pm2_5);
  if (pm25Unit && pm25Unit !== 'µg/m³') {
    return baseUnavailable(`Unexpected PM2.5 unit "${pm25Unit}" (expected µg/m³).`);
  }

  const times = hourly.time as unknown[];
  const pm25Arr = Array.isArray(hourly.pm2_5) ? hourly.pm2_5 : [];
  const pm10Arr = Array.isArray(hourly.pm10) ? hourly.pm10 : [];
  const no2Arr = Array.isArray(hourly.nitrogen_dioxide) ? hourly.nitrogen_dioxide : [];
  const o3Arr = Array.isArray(hourly.ozone) ? hourly.ozone : [];
  const coArr = Array.isArray(hourly.carbon_monoxide) ? hourly.carbon_monoxide : [];
  const so2Arr = Array.isArray(hourly.sulphur_dioxide) ? hourly.sulphur_dioxide : [];

  const todayStr = formatIstDate(now);
  const tomorrowStr = formatIstDate(new Date(now.getTime() + 86400000));

  const todayHours: HourlyPollutantPoint[] = [];
  const tomorrowHours: HourlyPollutantPoint[] = [];
  let missingPm25Count = 0;
  let latestTimestampMs = 0;

  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    if (typeof t !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(t)) {
      continue;
    }
    const datePart = t.slice(0, 10);
    const hour = Number(t.slice(11, 13));
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) continue;

    const parsedMs = Date.parse(`${t}+05:30`);
    if (Number.isFinite(parsedMs) && parsedMs > latestTimestampMs) {
      latestTimestampMs = parsedMs;
    }

    const pm25 = cleanPollutantValue(pm25Arr[i]);
    if (pm25 === null) missingPm25Count++;

    const point: HourlyPollutantPoint = {
      timeIso: t,
      hour,
      pm25,
      pm10: cleanPollutantValue(pm10Arr[i]),
      no2: cleanPollutantValue(no2Arr[i]),
      o3: cleanPollutantValue(o3Arr[i]),
      coUg: cleanPollutantValue(coArr[i], 50000),
      so2: cleanPollutantValue(so2Arr[i]),
      dataKind: 'forecast',
    };

    if (datePart === todayStr) {
      todayHours.push(point);
    } else if (datePart === tomorrowStr) {
      tomorrowHours.push(point);
    }
  }

  if (todayHours.length === 0) {
    return baseUnavailable(`No hourly forecast data matched today's date (${todayStr}).`);
  }

  if (missingPm25Count > 0) {
    warnings.push(`${missingPm25Count} hourly slots lacked valid PM2.5 values and were left blank.`);
  }

  const isStale = latestTimestampMs > 0 && now.getTime() - latestTimestampMs > 2 * 60 * 60 * 1000;
  if (isStale) {
    warnings.push('Forecast window is older than the current day and marked stale.');
  }

  return {
    available: true,
    sourceName: 'Open-Meteo Air Quality API (CAMS Global)',
    sourceUrl: 'https://open-meteo.com/en/docs/air-quality-api',
    modelCoverageNote: `Modeled surface grid (~11–40 km) around ${location.name} (${location.latitude.toFixed(2)}°N, ${location.longitude.toFixed(2)}°E). Local roadside or industrial plumes may be higher.`,
    generatedAtIso: now.toISOString(),
    isStale,
    units: 'µg/m³',
    todayDate: todayStr,
    tomorrowDate: tomorrowStr,
    todayHours,
    tomorrowHours,
    validationWarnings: warnings,
  };
}

export async function fetchOpenMeteoForecast(location: CityLocation): Promise<ForecastSeries> {
  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${encodeURIComponent(location.latitude)}` +
    `&longitude=${encodeURIComponent(location.longitude)}` +
    `&hourly=pm2_5,pm10,nitrogen_dioxide,ozone,carbon_monoxide,sulphur_dioxide` +
    `&timezone=Asia%2FKolkata&forecast_days=2`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    if (!resp.ok) {
      console.warn(`[Open-Meteo] HTTP ${resp.status} for ${location.name}`);
      return buildUnavailableForecast(
        location,
        `Open-Meteo forecast service returned HTTP ${resp.status}.`
      );
    }
    const json = await resp.json();
    return parseOpenMeteoForecast(json, location);
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    console.warn(`[Open-Meteo] Fetch failed for ${location.name}:`, err instanceof Error ? err.message : err);
    return buildUnavailableForecast(
      location,
      isTimeout
        ? 'Open-Meteo forecast request timed out after 8s.'
        : 'Could not reach Open-Meteo air forecast service.'
    );
  } finally {
    clearTimeout(timer);
  }
}

export interface CitySearchOutcome {
  results: CityLocation[];
  isFallback: boolean;
  fallbackReason?: string;
}

export async function searchIndianCitiesWithStatus(query: string): Promise<CitySearchOutcome> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { results: PRESET_INDIAN_CITIES, isFallback: false };
  }

  const url =
    `https://geocoding-api.open-meteo.com/v1/search` +
    `?name=${encodeURIComponent(trimmed)}&count=8&countryCode=IN&language=en`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  let fallbackReason: string | undefined;

  try {
    const resp = await fetch(url, { signal: controller.signal });
    if (resp.ok) {
      const json = (await resp.json()) as {
        results?: Array<{
          name: string;
          admin1?: string;
          country?: string;
          latitude: number;
          longitude: number;
          timezone?: string;
        }>;
      };
      if (Array.isArray(json.results) && json.results.length > 0) {
        return {
          results: json.results.map((r) => ({
            name: r.name,
            admin1: r.admin1,
            country: r.country ?? 'India',
            latitude: r.latitude,
            longitude: r.longitude,
            timezone: r.timezone ?? 'Asia/Kolkata',
          })),
          isFallback: false,
        };
      }
    } else {
      fallbackReason = `Live city lookup returned HTTP ${resp.status}; matching built-in Indian city list.`;
    }
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    fallbackReason = isTimeout
      ? 'Live city lookup timed out; matching built-in Indian city list.'
      : 'Live city lookup unreachable; matching built-in Indian city list.';
  } finally {
    clearTimeout(timer);
  }

  const qLower = trimmed.toLowerCase();
  const presetMatches = PRESET_INDIAN_CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(qLower) ||
      (c.admin1 ?? '').toLowerCase().includes(qLower)
  );
  return {
    results: presetMatches,
    isFallback: Boolean(fallbackReason),
    fallbackReason,
  };
}

export async function searchIndianCities(query: string): Promise<CityLocation[]> {
  const outcome = await searchIndianCitiesWithStatus(query);
  return outcome.results;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface ReverseLocateOutcome {
  location: CityLocation;
  isApproximate: boolean;
  fallbackReason?: string;
}

export async function reverseLocateCityWithStatus(
  latitude: number,
  longitude: number
): Promise<ReverseLocateOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  let fallbackReason = 'Reverse location lookup unavailable; using nearest major city hub name.';
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}&zoom=10`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'BreatheWise/1.0' },
    });
    if (resp.ok) {
      const json = (await resp.json()) as {
        address?: {
          city?: string;
          town?: string;
          state_district?: string;
          state?: string;
          country?: string;
        };
      };
      const name =
        json.address?.city ||
        json.address?.town ||
        json.address?.state_district ||
        json.address?.state;
      if (name) {
        return {
          location: {
            name,
            admin1: json.address?.state,
            country: json.address?.country ?? 'India',
            latitude,
            longitude,
            timezone: 'Asia/Kolkata',
          },
          isApproximate: false,
        };
      }
      fallbackReason = 'Neighbourhood name missing for coordinates; matched nearest city hub.';
    } else {
      fallbackReason = `Location naming returned HTTP ${resp.status}; matched nearest city hub.`;
    }
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    fallbackReason = isTimeout
      ? 'Location naming timed out; matched nearest city hub using your exact coordinates.'
      : 'Location naming service unreachable; matched nearest city hub using your exact coordinates.';
  } finally {
    clearTimeout(timer);
  }

  let best = PRESET_INDIAN_CITIES[0];
  let bestDist = Infinity;
  for (const preset of PRESET_INDIAN_CITIES) {
    const d = haversineKm(latitude, longitude, preset.latitude, preset.longitude);
    if (d < bestDist) {
      bestDist = d;
      best = preset;
    }
  }
  return {
    location: {
      name: `${best.name} area`,
      admin1: best.admin1,
      country: 'India',
      latitude,
      longitude,
      timezone: 'Asia/Kolkata',
    },
    isApproximate: true,
    fallbackReason: `${fallbackReason} (~${Math.round(bestDist)} km from ${best.name} centre)`,
  };
}

export async function reverseLocateCity(
  latitude: number,
  longitude: number
): Promise<CityLocation> {
  const outcome = await reverseLocateCityWithStatus(latitude, longitude);
  return outcome.location;
}
