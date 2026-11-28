import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AiPersonalizationResult,
  AirQualityBundle,
  CityLocation,
  HouseholdProfile,
  Language,
  RoutineActivity,
  VettedActionId,
} from '../types/air';
import { getTranslations } from '../i18n';
import { requestAiExplanations } from '../services/airApi';
import {
  clearHouseholdProfile,
  DEFAULT_ACTIVITIES,
  loadAiConsent,
  loadHouseholdProfile,
  loadSavedLanguage,
  saveAiConsent,
  saveHouseholdProfile,
  saveLanguage,
} from '../services/storage';
import {
  buildSuggestedRoutine,
  computeTwinTradeoffs,
} from '../utils/twinCalculations';
import { selectRecommendations } from '../rules/recommendationEngine';

const HI_DEFAULT_LABELS: Record<string, string> = {
  'act-school': 'स्कूल / कॉलेज आना-जाना',
  'act-walk': 'सुबह की सैर / व्यायाम',
  'act-errands': 'बाज़ार और दैनिक काम',
};

const EN_DEFAULT_LABELS: Record<string, string> = {
  'act-school': 'School / College commute',
  'act-walk': 'Morning walk / exercise',
  'act-errands': 'Market & daily errands',
};

function localizeDefaultActivities(
  list: RoutineActivity[],
  lang: Language
): RoutineActivity[] {
  return list.map((act) => {
    const enLabel = EN_DEFAULT_LABELS[act.id];
    const hiLabel = HI_DEFAULT_LABELS[act.id];
    if (!enLabel || !hiLabel) return act;
    if (act.label === enLabel || act.label === hiLabel) {
      return { ...act, label: lang === 'hi' ? hiLabel : enLabel };
    }
    return act;
  });
}

const DEFAULT_AI_RESULT: AiPersonalizationResult = {
  mode: 'rule_based_fallback',
  providerLabel: 'Rule-based engine',
  summaryNote: '',
  cardNotes: {},
};

/**
 * Manages device-only household setup, Air Day Twin usual vs. suggested routines,
 * language switching, deterministic plan selection, and opt-in GenAI explanations.
 */
export function useHouseholdRoutine(
  bundle: AirQualityBundle | null,
  selectedCity: CityLocation
) {
  const [language, setLanguage] = useState<Language>(() => loadSavedLanguage());
  const t = useMemo(() => getTranslations(language), [language]);

  const [profile, setProfile] = useState<HouseholdProfile>(() => {
    const loaded = loadHouseholdProfile();
    return {
      ...loaded,
      activities: localizeDefaultActivities(loaded.activities, loadSavedLanguage()),
    };
  });

  // Null means follow automatic cleaner-window suggestions; non-null tracks manual user edits/resets
  const [suggestedOverride, setSuggestedOverride] = useState<RoutineActivity[] | null>(null);
  const [routineNotice, setRoutineNotice] = useState<string | null>(null);
  const [dismissedIds, setDismissedIds] = useState<Set<VettedActionId>>(() => new Set());
  const [aiConsent, setAiConsent] = useState<boolean>(() => loadAiConsent());
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<AiPersonalizationResult>(DEFAULT_AI_RESULT);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const suggestedActivities = useMemo(() => {
    if (suggestedOverride !== null) {
      return localizeDefaultActivities(suggestedOverride, language);
    }
    const base = bundle
      ? buildSuggestedRoutine(profile.activities, bundle, profile)
      : profile.activities.map((a) => ({ ...a }));
    return localizeDefaultActivities(base, language);
  }, [suggestedOverride, bundle, profile, language]);

  const setUserEditedSuggested = useCallback((edited: boolean) => {
    if (!edited) {
      setSuggestedOverride(null);
    }
  }, []);

  const tradeoffs = useMemo(
    () => computeTwinTradeoffs(bundle, profile.activities, suggestedActivities),
    [bundle, profile.activities, suggestedActivities]
  );

  const planSelection = useMemo(
    () => selectRecommendations(bundle, profile, tradeoffs, dismissedIds),
    [bundle, profile, tradeoffs, dismissedIds]
  );

  const toggleLanguage = () => {
    const next: Language = language === 'en' ? 'hi' : 'en';
    setLanguage(next);
    saveLanguage(next);
    setProfile((prev) => ({
      ...prev,
      activities: localizeDefaultActivities(prev.activities, next),
    }));
  };

  const updateProfile = (next: HouseholdProfile) => {
    setProfile(next);
    saveHouseholdProfile(next);
    setRoutineNotice(null);
  };

  const skipSetup = () => {
    const next: HouseholdProfile = {
      configured: false,
      skipped: true,
      activities: localizeDefaultActivities(DEFAULT_ACTIVITIES, language),
      availableTravelModes: ['walk', 'transit', 'two_wheeler', 'car_auto'],
      equipment: { hasAirPurifier: false, hasAirConditioner: false, lowCostOnly: true },
      sensitiveMember: false,
    };
    setProfile(next);
    saveHouseholdProfile(next);
    setSuggestedOverride(null);
    setRoutineNotice(t.routine.skippedNotice);
  };

  const clearProfile = () => {
    const cleared = clearHouseholdProfile();
    const localized = {
      ...cleared,
      activities: localizeDefaultActivities(cleared.activities, language),
    };
    setProfile(localized);
    setSuggestedOverride(null);
    setAiConsent(false);
    setAiResult(DEFAULT_AI_RESULT);
    setDismissedIds(new Set());
    setRoutineNotice(t.routine.clearedNotice);
  };

  const updateUsualActivity = (id: string, patch: Partial<RoutineActivity>) => {
    const nextActs = profile.activities.map((a) => (a.id === id ? { ...a, ...patch } : a));
    updateProfile({ ...profile, configured: true, skipped: false, activities: nextActs });
  };

  const updateSuggestedActivity = (id: string, patch: Partial<RoutineActivity>) => {
    const current = suggestedActivities;
    setSuggestedOverride(current.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const addActivity = (activity: RoutineActivity) => {
    const nextActs = [...profile.activities, activity];
    updateProfile({ ...profile, configured: true, skipped: false, activities: nextActs });
    setSuggestedOverride((prev) => (prev ? [...prev, { ...activity }] : null));
  };

  const removeActivity = (id: string) => {
    const nextActs = profile.activities.filter((a) => a.id !== id);
    updateProfile({ ...profile, configured: true, skipped: false, activities: nextActs });
    setSuggestedOverride((prev) => (prev ? prev.filter((a) => a.id !== id) : null));
  };

  const autoSuggest = () => {
    setSuggestedOverride(buildSuggestedRoutine(profile.activities, bundle, profile));
  };

  const resetToUsual = () => {
    setSuggestedOverride(profile.activities.map((a) => ({ ...a })));
  };

  const toggleAiConsent = (next: boolean) => {
    setAiConsent(next);
    saveAiConsent(next);
    if (!next) {
      setAiResult({
        ...DEFAULT_AI_RESULT,
        fallbackReason: 'Device-only privacy mode enabled.',
      });
    }
  };

  const requestAi = async () => {
    if (!aiConsent || !bundle) return;
    setAiLoading(true);
    try {
      const res = await requestAiExplanations({
        consentGiven: true,
        language,
        cityName: selectedCity.name,
        bundle,
        profile,
        tradeoffs,
        selectedActionIds: planSelection.cards.map((c) => c.id),
      });
      setAiResult(res);
    } finally {
      setAiLoading(false);
    }
  };

  return {
    language,
    t,
    profile,
    suggestedActivities,
    routineNotice,
    dismissedIds,
    setDismissedIds,
    setUserEditedSuggested,
    aiConsent,
    aiLoading,
    aiResult,
    tradeoffs,
    planSelection,
    toggleLanguage,
    updateProfile,
    skipSetup,
    clearProfile,
    updateUsualActivity,
    updateSuggestedActivity,
    addActivity,
    removeActivity,
    autoSuggest,
    resetToUsual,
    toggleAiConsent,
    requestAi,
  };
}
