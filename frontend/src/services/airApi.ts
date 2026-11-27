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

export function saveCachedAirBundle(bundle: AirQualityBundle): void {
  try {
    localStorage.setItem(LAST_BUNDLE_KEY, JSON.stringify(bundle));
  } catch (err) {
    console.warn('[BreatheWise] Unable to persist offline air snapshot:', err);
  }
}

export async function searchCities(query: string): Promise<CitySearchResult> {
  const q = query.trim().toLowerCase();
  const localPresetMatches = () => {
    if (!q) return PRESET_INDIAN_CITIES.map((c) => ({ ...c, country: 'India' }));
    return PRESET_INDIAN_CITIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.admin1.toLowerCase().includes(q)
    ).map((c) => ({ ...c, country: 'India' }));
  };

  try {
    const resp = await fetch(`${API_BASE}/api/geocode?q=${encodeURIComponent(query)}`);
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const json = (await resp.json()) as {
      results?: CityLocation[];
      isFallback?: boolean;
      fallbackReason?: string;
    };
    if (Array.isArray(json.results) && json.results.length > 0) {
      return {
        results: json.results,
        isFallback: Boolean(json.isFallback),
        fallbackReason: json.fallbackReason,
      };
    }
    return {
      results: [],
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

export async function reverseLocate(lat: number, lon: number): Promise<ReverseLocateResult> {
  try {
    const resp = await fetch(
      `${API_BASE}/api/reverse-geocode?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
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

export async function fetchAirQuality(location: CityLocation): Promise<FetchAirResult> {
  try {
    const url =
      `${API_BASE}/api/air-quality?lat=${encodeURIComponent(location.latitude)}` +
      `&lon=${encodeURIComponent(location.longitude)}` +
      `&name=${encodeURIComponent(location.name)}` +
      (location.admin1 ? `&admin1=${encodeURIComponent(location.admin1)}` : '');
    const resp = await fetch(url);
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

    const cached = loadCachedAirBundle();
    if (cached && cached.location.name === location.name) {
      return {
        bundle: cached,
        usedCache: true,
        errorMessage: `Live feed unavailable (${upstreamReason}); showing saved snapshot for ${location.name}.`,
      };
    }

    return {
      bundle,
      usedCache: false,
      cachedAlternateCity: cached ? cached.location : undefined,
      errorMessage: upstreamReason,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unable to reach air quality data service.';
    const cached = loadCachedAirBundle();

    if (cached && cached.location.name === location.name) {
      return {
        bundle: cached,
        usedCache: true,
        errorMessage: `Could not reach live feed (${detail}); showing last saved snapshot for ${location.name}.`,
      };
    }

    return {
      bundle: null,
      usedCache: false,
      cachedAlternateCity: cached ? cached.location : undefined,
      errorMessage: cached
        ? `Could not reach live feed for ${location.name} (${detail}). No offline snapshot exists for ${location.name}, though a saved snapshot is available for ${cached.location.name}.`
        : `Could not reach live air quality service (${detail}).`,
    };
  }
}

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
    return {
      mode: 'rule_based_fallback',
      providerLabel: 'Rule-based engine',
      summaryNote: '',
      cardNotes: {},
      fallbackReason: 'On-device privacy mode active.',
    };
  }

  try {
    const resp = await fetch(`${API_BASE}/api/ai-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!resp.ok) {
      let detail = `HTTP ${resp.status}`;
      try {
        const errJson = (await resp.json()) as { error?: string };
        if (errJson.error) detail = `${detail}: ${errJson.error}`;
      } catch {
        // Ignore non-JSON error body
      }
      return {
        mode: 'rule_based_fallback',
        providerLabel: 'Rule-based engine',
        summaryNote: '',
        cardNotes: {},
        fallbackReason: `AI endpoint error (${detail}) — safely using deterministic rules instead.`,
      };
    }
    return (await resp.json()) as AiPersonalizationResult;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'network error';
    return {
      mode: 'rule_based_fallback',
      providerLabel: 'Rule-based engine',
      summaryNote: '',
      cardNotes: {},
      fallbackReason: `AI explainer unreachable (${msg}) — safely using deterministic rules instead.`,
    };
  }
}
