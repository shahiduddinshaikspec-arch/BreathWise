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

export function loadHouseholdProfile(): HouseholdProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as HouseholdProfile;
    if (!parsed || !Array.isArray(parsed.activities)) return DEFAULT_PROFILE;
    return parsed;
  } catch (err) {
    console.warn('[BreatheWise] Resetting unreadable household profile in storage:', err);
    return DEFAULT_PROFILE;
  }
}

export function saveHouseholdProfile(profile: HouseholdProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.warn('[BreatheWise] Could not save household profile locally:', err);
  }
}

export function clearHouseholdProfile(): HouseholdProfile {
  try {
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    localStorage.removeItem(AI_CONSENT_KEY);
    localStorage.removeItem(DONE_TODAY_KEY);
  } catch {
    // Ignore
  }
  return {
    ...DEFAULT_PROFILE,
    activities: DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
  };
}

export function loadSavedCity(): CityLocation {
  try {
    const raw = localStorage.getItem(CITY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CityLocation;
      if (parsed && Number.isFinite(parsed.latitude) && Number.isFinite(parsed.longitude)) {
        return parsed;
      }
    }
  } catch {
    // Ignore
  }
  return { ...PRESET_INDIAN_CITIES[0], country: 'India' };
}

export function saveCity(city: CityLocation): void {
  try {
    localStorage.setItem(CITY_STORAGE_KEY, JSON.stringify(city));
  } catch {
    // Ignore
  }
}

export function loadSavedLanguage(): Language {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    return raw === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore
  }
}

export function loadAiConsent(): boolean {
  try {
    return localStorage.getItem(AI_CONSENT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveAiConsent(consent: boolean): void {
  try {
    localStorage.setItem(AI_CONSENT_KEY, consent ? 'true' : 'false');
  } catch {
    // Ignore
  }
}

const QUICK_PRESET_NAMES = new Set(PRESET_INDIAN_CITIES.slice(0, 7).map((c) => c.name.toLowerCase()));

export function loadRecentCities(): CityLocation[] {
  try {
    const raw = localStorage.getItem(RECENT_CITIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (c): c is CityLocation =>
          Boolean(c) &&
          typeof c.name === 'string' &&
          Number.isFinite(c.latitude) &&
          Number.isFinite(c.longitude) &&
          !QUICK_PRESET_NAMES.has(c.name.toLowerCase())
      )
      .slice(0, 3);
  } catch {
    return [];
  }
}

export function saveRecentCity(city: CityLocation): CityLocation[] {
  const existing = loadRecentCities();
  if (QUICK_PRESET_NAMES.has(city.name.toLowerCase())) {
    return existing;
  }
  const next = [
    city,
    ...existing.filter((c) => c.name.toLowerCase() !== city.name.toLowerCase()),
  ].slice(0, 3);
  try {
    localStorage.setItem(RECENT_CITIES_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function removeRecentCity(cityName: string): CityLocation[] {
  const next = loadRecentCities().filter(
    (c) => c.name.toLowerCase() !== cityName.toLowerCase()
  );
  try {
    localStorage.setItem(RECENT_CITIES_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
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

export function loadDoneTodayIds(): VettedActionId[] {
  try {
    const raw = localStorage.getItem(DONE_TODAY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { date?: string; ids?: VettedActionId[] };
    if (!parsed || parsed.date !== getTodayIstDateKey() || !Array.isArray(parsed.ids)) {
      return [];
    }
    return parsed.ids;
  } catch {
    return [];
  }
}

export function saveDoneTodayIds(ids: VettedActionId[]): void {
  try {
    localStorage.setItem(
      DONE_TODAY_KEY,
      JSON.stringify({ date: getTodayIstDateKey(), ids })
    );
  } catch {
    // Ignore
  }
}
