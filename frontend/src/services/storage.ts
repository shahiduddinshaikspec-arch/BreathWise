import type {
  CityLocation,
  HouseholdProfile,
  Language,
  RoutineActivity,
  VettedActionId,
} from '../types/air';
import { PRESET_INDIAN_CITIES } from '../data/cpcbReference';

const PROFILE_STORAGE_KEY = 'breathewise_household_profile_v1';
const CITY_STORAGE_KEY = 'breathewise_selected_city_v1';
const RECENT_CITIES_KEY = 'breathewise_recent_cities_v1';
const LANG_STORAGE_KEY = 'breathewise_language_v1';
const AI_CONSENT_KEY = 'breathewise_ai_consent_v1';
const DONE_TODAY_KEY = 'breathewise_done_today_v1';

const QUICK_PRESET_NAMES = new Set(
  PRESET_INDIAN_CITIES.slice(0, 7).map((c) => c.name.toLowerCase())
);

export const DEFAULT_ACTIVITIES: RoutineActivity[] = [
  {
    id: 'act-school',
    label: 'School / College commute',
    kind: 'school_commute',
    startMinutes: 7 * 60 + 30,
    durationMinutes: 45,
    travelMode: 'car_auto',
    distanceKm: 5,
    flexibleTiming: false,
  },
  {
    id: 'act-walk',
    label: 'Morning walk / exercise',
    kind: 'exercise',
    startMinutes: 6 * 60 + 30,
    durationMinutes: 40,
    travelMode: 'walk',
    distanceKm: 0,
    flexibleTiming: true,
  },
  {
    id: 'act-errands',
    label: 'Market & daily errands',
    kind: 'errands',
    startMinutes: 18 * 60,
    durationMinutes: 45,
    travelMode: 'two_wheeler',
    distanceKm: 2,
    flexibleTiming: true,
  },
];

export const DEFAULT_PROFILE: HouseholdProfile = {
  configured: false,
  skipped: false,
  activities: DEFAULT_ACTIVITIES,
  availableTravelModes: ['walk', 'cycle', 'transit', 'two_wheeler', 'car_auto'],
  equipment: {
    hasAirPurifier: false,
    hasAirConditioner: false,
    lowCostOnly: false,
  },
  sensitiveMember: false,
};

function readJsonStorage<T>(key: string, warnContext?: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (err) {
    if (warnContext) {
      console.warn(`[BreatheWise] Resetting unreadable ${warnContext} in storage:`, err);
    }
    return null;
  }
}

function writeJsonStorage(key: string, value: unknown, warnContext?: string): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    if (warnContext) {
      console.warn(`[BreatheWise] Could not save ${warnContext} locally:`, err);
    }
  }
}

function isValidCityLocation(candidate: unknown): candidate is CityLocation {
  if (!candidate || typeof candidate !== 'object') return false;
  const c = candidate as Partial<CityLocation>;
  return (
    typeof c.name === 'string' &&
    c.name.trim().length > 0 &&
    Number.isFinite(c.latitude) &&
    Number.isFinite(c.longitude)
  );
}

/** Loads the saved on-device household profile or returns default routine settings. */
export function loadHouseholdProfile(): HouseholdProfile {
  const parsed = readJsonStorage<HouseholdProfile>(PROFILE_STORAGE_KEY, 'household profile');
  if (!parsed || !Array.isArray(parsed.activities)) return DEFAULT_PROFILE;
  return parsed;
}

/** Persists the household profile strictly to browser localStorage. */
export function saveHouseholdProfile(profile: HouseholdProfile): void {
  writeJsonStorage(PROFILE_STORAGE_KEY, profile, 'household profile');
}

/** Removes device-only household setup, AI opt-in, and daily habit progress. */
export function clearHouseholdProfile(): HouseholdProfile {
  try {
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    localStorage.removeItem(AI_CONSENT_KEY);
    localStorage.removeItem(DONE_TODAY_KEY);
  } catch {
    // Ignore storage removal errors in restricted environments
  }
  return {
    ...DEFAULT_PROFILE,
    activities: DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
  };
}

/** Loads the last selected Indian city or defaults to the primary preset city. */
export function loadSavedCity(): CityLocation {
  const parsed = readJsonStorage<unknown>(CITY_STORAGE_KEY);
  if (isValidCityLocation(parsed)) {
    return parsed;
  }
  return { ...PRESET_INDIAN_CITIES[0], country: 'India' };
}

/** Persists the active city location to localStorage. */
export function saveCity(city: CityLocation): void {
  writeJsonStorage(CITY_STORAGE_KEY, city);
}

/** Loads saved UI language ('en' or 'hi'). */
export function loadSavedLanguage(): Language {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

/** Persists selected UI language. */
export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage quota errors
  }
}

/** Loads explicit user consent flag for opt-in server-side AI explanations. */
export function loadAiConsent(): boolean {
  try {
    return localStorage.getItem(AI_CONSENT_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Persists explicit opt-in AI consent preference. */
export function saveAiConsent(consent: boolean): void {
  try {
    localStorage.setItem(AI_CONSENT_KEY, consent ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

/** Loads up to 3 custom searched cities, excluding built-in quick presets. */
export function loadRecentCities(): CityLocation[] {
  const parsed = readJsonStorage<unknown[]>(RECENT_CITIES_KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter(
      (c): c is CityLocation =>
        isValidCityLocation(c) && !QUICK_PRESET_NAMES.has(c.name.toLowerCase())
    )
    .slice(0, 3);
}

/** Pins a non-preset searched city at the front of the saved search list (max 3). */
export function saveRecentCity(city: CityLocation): CityLocation[] {
  const existing = loadRecentCities();
  if (QUICK_PRESET_NAMES.has(city.name.toLowerCase())) {
    return existing;
  }
  const next = [
    city,
    ...existing.filter((c) => c.name.toLowerCase() !== city.name.toLowerCase()),
  ].slice(0, 3);
  writeJsonStorage(RECENT_CITIES_KEY, next);
  return next;
}

/** Removes a pinned city from saved searches by name. */
export function removeRecentCity(cityName: string): CityLocation[] {
  const next = loadRecentCities().filter(
    (c) => c.name.toLowerCase() !== cityName.toLowerCase()
  );
  writeJsonStorage(RECENT_CITIES_KEY, next);
  return next;
}

function getTodayIstDateKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** Loads habit action IDs marked done for the current IST calendar day. */
export function loadDoneTodayIds(): VettedActionId[] {
  const parsed = readJsonStorage<{ date?: string; ids?: VettedActionId[] }>(DONE_TODAY_KEY);
  if (!parsed || parsed.date !== getTodayIstDateKey() || !Array.isArray(parsed.ids)) {
    return [];
  }
  return parsed.ids;
}

/** Persists completed habit action IDs stamped with the current IST calendar date. */
export function saveDoneTodayIds(ids: VettedActionId[]): void {
  writeJsonStorage(DONE_TODAY_KEY, { date: getTodayIstDateKey(), ids });
}
