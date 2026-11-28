import type {
  AiPersonalizationResult,
  AirQualityBundle,
  CityLocation,
  HouseholdProfile,
  Language,
  TwinTradeoffSummary,
  VettedActionId,
} from '../types/air';
import { PRESET_INDIAN_CITIES } from '../data/cpcbReference';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const LAST_BUNDLE_KEY = 'breathewise_last_air_bundle_v1';
const EARTH_RADIUS_KM = 6371;

export interface CitySearchResult {
  results: CityLocation[];
  isFallback: boolean;
  fallbackReason?: string;
}

export interface ReverseLocateResult {
  location: CityLocation;
  isApproximate: boolean;
  fallbackReason?: string;
}

export interface FetchAirResult {
  bundle: AirQualityBundle | null;
  usedCache: boolean;
  cachedAlternateCity?: CityLocation;
  errorMessage?: string;
}

function buildAiFallbackResult(fallbackReason: string): AiPersonalizationResult {
  return {
    mode: 'rule_based_fallback',
    providerLabel: 'Rule-based engine',
    summaryNote: '',
    cardNotes: {},
    fallbackReason,
  };
}

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 12000
): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(url, init);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function findNearestPreset(lat: number, lon: number): { city: CityLocation; distKm: number } {
  let best = PRESET_INDIAN_CITIES[0];
  let bestDist = Infinity;
  for (const preset of PRESET_INDIAN_CITIES) {
    const d = haversineKm(lat, lon, preset.latitude, preset.longitude);
    if (d < bestDist) {
      bestDist = d;
      best = preset;
    }
  }
  return {
    city: {
      name: `${best.name} area`,
      admin1: best.admin1,
      country: 'India',
      latitude: lat,
      longitude: lon,
      timezone: best.timezone,
    },
    distKm: Math.round(bestDist),
  };
}

/** Loads the most recent saved air snapshot from localStorage and flags if older than 12h. */
export function loadCachedAirBundle(): AirQualityBundle | null {
  try {
    const raw = localStorage.getItem(LAST_BUNDLE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AirQualityBundle;
    if (!parsed || !parsed.location || !parsed.fetchedAtIso) return null;
    const ageHours =
      (Date.now() - new Date(parsed.fetchedAtIso).getTime()) / (1000 * 60 * 60);
    return {
      ...parsed,
      isCached: true,
      isStale: parsed.isStale || ageHours > 12,
      staleReason:
        ageHours > 12
          ? `Cached snapshot is ${Math.round(ageHours)}h old (>12h threshold).`
          : undefined,
    };
  } catch (err) {
    console.warn('[BreatheWise] Cleared unreadable offline cache snapshot:', err);
    try {
      localStorage.removeItem(LAST_BUNDLE_KEY);
    } catch {
      // ignore storage cleanup errors
    }
    return null;
  }
}

/** Persists a non-unavailable air quality bundle for offline / degraded fallback. */
export function saveCachedAirBundle(bundle: AirQualityBundle): void {
  try {
    localStorage.setItem(LAST_BUNDLE_KEY, JSON.stringify(bundle));
  } catch (err) {
    console.warn('[BreatheWise] Unable to persist offline air snapshot:', err);
  }
}

function resolveOfflineAirFallback(
  location: CityLocation,
  reason: string,
  liveBundle: AirQualityBundle | null,
  fromNetworkError: boolean
): FetchAirResult {
  const cached = loadCachedAirBundle();
  if (cached && cached.location.name === location.name) {
    return {
      bundle: cached,
      usedCache: true,
      errorMessage: fromNetworkError
        ? `Could not reach live feed (${reason}); showing last saved snapshot for ${location.name}.`
        : `Live feed unavailable (${reason}); showing saved snapshot for ${location.name}.`,
    };
  }

  return {
    bundle: liveBundle,
    usedCache: false,
    cachedAlternateCity: cached ? cached.location : undefined,
    errorMessage:
      fromNetworkError && cached
        ? `Could not reach live feed for ${location.name} (${reason}). No offline snapshot exists for ${location.name}, though a saved snapshot is available for ${cached.location.name}.`
        : fromNetworkError
          ? `Could not reach live air quality service (${reason}).`
          : reason,
  };
}

/** Searches Indian cities via backend geocode proxy with transparent built-in preset fallback. */
export async function searchCities(query: string): Promise<CitySearchResult> {
  const q = query.trim().toLowerCase();
  const localPresetMatches = () => {
    if (!q) return PRESET_INDIAN_CITIES.map((c) => ({ ...c, country: 'India' }));
    return PRESET_INDIAN_CITIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.admin1.toLowerCase().includes(q)
    ).map((c) => ({ ...c, country: 'India' }));
  };

  try {
    const resp = await fetchWithTimeout(
      `${API_BASE}/api/geocode?q=${encodeURIComponent(query)}`,
      undefined,
      8000
    );
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const json = (await resp.json()) as {
      results?: CityLocation[];
      isFallback?: boolean;
      fallbackReason?: string;
    };
    return {
      results: Array.isArray(json.results) ? json.results : [],
      isFallback: Boolean(json.isFallback),
      fallbackReason: json.fallbackReason,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'network error';
    return {
      results: localPresetMatches(),
      isFallback: true,
      fallbackReason: `City search service unreachable (${reason}); showing matching built-in presets only.`,
    };
  }
}

/** Reverse-geocodes browser coordinates into an Indian city label with nearest-hub fallback. */
export async function reverseLocate(lat: number, lon: number): Promise<ReverseLocateResult> {
  try {
    const resp = await fetchWithTimeout(
      `${API_BASE}/api/reverse-geocode?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`,
      undefined,
      8000
    );
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const json = (await resp.json()) as {
      location?: CityLocation;
      isApproximate?: boolean;
      fallbackReason?: string;
    };
    if (json.location) {
      return {
        location: json.location,
        isApproximate: Boolean(json.isApproximate),
        fallbackReason: json.fallbackReason,
      };
    }
    throw new Error('Location naming payload empty');
  } catch (err) {
    const nearest = findNearestPreset(lat, lon);
    const reason = err instanceof Error ? err.message : 'service unreachable';
    return {
      location: nearest.city,
      isApproximate: true,
      fallbackReason: `Location naming service unavailable (${reason}); matched nearest Indian city hub (~${nearest.distKm} km from coordinates).`,
    };
  }
}

/** Fetches dual-source CPCB + Open-Meteo air data without silent cross-city cache mismatching. */
export async function fetchAirQuality(location: CityLocation): Promise<FetchAirResult> {
  try {
    const url =
      `${API_BASE}/api/air-quality?lat=${encodeURIComponent(location.latitude)}` +
      `&lon=${encodeURIComponent(location.longitude)}` +
      `&name=${encodeURIComponent(location.name)}` +
      (location.admin1 ? `&admin1=${encodeURIComponent(location.admin1)}` : '');
    const resp = await fetchWithTimeout(url, undefined, 14000);
    if (!resp.ok) {
      throw new Error(`Server returned HTTP ${resp.status}`);
    }
    const bundle = (await resp.json()) as AirQualityBundle;
    if (bundle.origin !== 'unavailable') {
      saveCachedAirBundle(bundle);
      return { bundle, usedCache: false };
    }

    const upstreamReason =
      bundle.limitations.filter(Boolean).join(' ') ||
      'Both official CPCB and modeled forecast feeds returned no usable data.';
    return resolveOfflineAirFallback(location, upstreamReason, bundle, false);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unable to reach air quality data service.';
    return resolveOfflineAirFallback(location, detail, null, true);
  }
}

/** Requests opt-in Gemini/OpenAI explanations strictly bounded to already-selected action IDs. */
export async function requestAiExplanations(params: {
  consentGiven: boolean;
  language: Language;
  cityName: string;
  bundle: AirQualityBundle;
  profile: HouseholdProfile;
  tradeoffs: TwinTradeoffSummary;
  selectedActionIds: VettedActionId[];
}): Promise<AiPersonalizationResult> {
  if (!params.consentGiven) {
    return buildAiFallbackResult('On-device privacy mode active.');
  }

  try {
    const resp = await fetchWithTimeout(
      `${API_BASE}/api/ai-plan`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      },
      22000
    );
    if (!resp.ok) {
      let detail = `HTTP ${resp.status}`;
      try {
        const errJson = (await resp.json()) as { error?: string };
        if (errJson.error) detail = `${detail}: ${errJson.error}`;
      } catch {
        // Ignore non-JSON error body
      }
      return buildAiFallbackResult(
        `AI endpoint error (${detail}) — safely using deterministic rules instead.`
      );
    }
    return (await resp.json()) as AiPersonalizationResult;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'network error';
    return buildAiFallbackResult(
      `AI explainer unreachable (${msg}) — safely using deterministic rules instead.`
    );
  }
}
