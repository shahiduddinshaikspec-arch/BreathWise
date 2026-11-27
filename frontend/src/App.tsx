import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AiPersonalizationResult,
  AirQualityBundle,
  CityLocation,
  HouseholdProfile,
  Language,
  RoutineActivity,
  VettedActionId,
} from './types/air';
import { getTranslations } from './i18n';
import {
  fetchAirQuality,
  requestAiExplanations,
  reverseLocate,
  searchCities,
} from './services/airApi';
import {
  clearHouseholdProfile,
  DEFAULT_ACTIVITIES,
  loadAiConsent,
  loadHouseholdProfile,
  loadSavedCity,
  loadSavedLanguage,
  saveAiConsent,
  saveCity,
  saveHouseholdProfile,
  saveLanguage,
} from './services/storage';
import {
  buildSuggestedRoutine,
  computeTwinTradeoffs,
} from './utils/twinCalculations';
import { getAirVibeSummary } from './utils/laymanTranslator';
import { selectRecommendations } from './rules/recommendationEngine';
import { Header } from './components/Header';
import { HeroLocationBar } from './components/HeroLocationBar';
import { AirQualitySummary } from './components/AirQualitySummary';
import { AirDayTwin } from './components/AirDayTwin';
import { HouseholdSetup } from './components/HouseholdSetup';
import { DailyPlanSection } from './components/DailyPlanSection';
import { CommunitySection, Footer } from './components/CommunitySection';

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

export const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>(() => loadSavedLanguage());
  const t = useMemo(() => getTranslations(language), [language]);

  const [reduceMotion, setReduceMotion] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const [selectedCity, setSelectedCity] = useState<CityLocation>(() => loadSavedCity());
  const [bundle, setBundle] = useState<AirQualityBundle | null>(null);
  const [loadingAir, setLoadingAir] = useState<boolean>(true);
  const [airError, setAirError] = useState<string | null>(null);
  const [cachedAlternateCity, setCachedAlternateCity] = useState<CityLocation | undefined>(
    undefined
  );
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const [profile, setProfile] = useState<HouseholdProfile>(() => {
    const loaded = loadHouseholdProfile();
    return {
      ...loaded,
      activities: localizeDefaultActivities(loaded.activities, loadSavedLanguage()),
    };
  });

  const [suggestedActivities, setSuggestedActivities] = useState<RoutineActivity[]>(() =>
    profile.activities.map((a) => ({ ...a }))
  );
  const [userEditedSuggested, setUserEditedSuggested] = useState<boolean>(false);
  const [routineNotice, setRoutineNotice] = useState<string | null>(null);

  const [dismissedIds, setDismissedIds] = useState<Set<VettedActionId>>(() => new Set());
  const [aiConsent, setAiConsent] = useState<boolean>(() => loadAiConsent());
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<AiPersonalizationResult>({
    mode: 'rule_based_fallback',
    providerLabel: 'Rule-based engine',
    summaryNote: '',
    cardNotes: {},
  });

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const loadCityAir = useCallback(async (city: CityLocation) => {
    setLoadingAir(true);
    setAirError(null);
    setCachedAlternateCity(undefined);
    const result = await fetchAirQuality(city);
    setBundle(result.bundle);
    setCachedAlternateCity(result.cachedAlternateCity);
    if (result.errorMessage) {
      setAirError(result.errorMessage);
    }
    setLoadingAir(false);
  }, []);

  useEffect(() => {
    void loadCityAir(selectedCity);
  }, [selectedCity, loadCityAir]);

  // Keep suggested routine synced on fresh air load unless user customized it
  useEffect(() => {
    if (!userEditedSuggested && bundle) {
      setSuggestedActivities(buildSuggestedRoutine(profile.activities, bundle, profile));
    }
  }, [bundle, profile, userEditedSuggested]);

  const tradeoffs = useMemo(
    () => computeTwinTradeoffs(bundle, profile.activities, suggestedActivities),
    [bundle, profile.activities, suggestedActivities]
  );

  const planSelection = useMemo(
    () => selectRecommendations(bundle, profile, tradeoffs, dismissedIds),
    [bundle, profile, tradeoffs, dismissedIds]
  );

  const heroLiveVibe = useMemo(() => {
    const validPm =
      bundle?.forecast.available
        ? bundle.forecast.todayHours
            .map((h) => h.pm25)
            .filter((v): v is number => v !== null && Number.isFinite(v))
        : [];
    const peakPm = validPm.length > 0 ? Math.max(...validPm) : null;
    if (peakPm === null) return undefined;
    return getAirVibeSummary(
      peakPm,
      tradeoffs.relativeWindow,
      selectedCity.name,
      language
    ).heroTicker;
  }, [bundle, tradeoffs.relativeWindow, selectedCity.name, language]);

  const handleToggleLanguage = () => {
    const next: Language = language === 'en' ? 'hi' : 'en';
    setLanguage(next);
    saveLanguage(next);
    setProfile((prev) => ({
      ...prev,
      activities: localizeDefaultActivities(prev.activities, next),
    }));
    setSuggestedActivities((prev) => localizeDefaultActivities(prev, next));
  };

  const handleSelectCity = (city: CityLocation) => {
    setSelectedCity(city);
    saveCity(city);
    setLocationError(null);
    setLocationNotice(null);
    setUserEditedSuggested(false);
  };

  const handleUseBrowserLocation = async () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('Geolocation is not supported in this browser.');
      return;
    }
    setIsLocating(true);
    setLocationError(null);
    setLocationNotice(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const resolved = await reverseLocate(
            pos.coords.latitude,
            pos.coords.longitude
          );
          handleSelectCity(resolved.location);
          if (resolved.isApproximate && resolved.fallbackReason) {
            setLocationNotice(resolved.fallbackReason);
          }
        } catch (err) {
          setLocationError(
            err instanceof Error ? err.message : 'Unable to resolve current coordinates.'
          );
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        setLocationError(err.message || 'Location permission denied.');
      },
      { timeout: 7000, maximumAge: 300000 }
    );
  };

  const handleUpdateProfile = (next: HouseholdProfile) => {
    setProfile(next);
    saveHouseholdProfile(next);
    setRoutineNotice(null);
  };

  const handleSkipSetup = () => {
    const next: HouseholdProfile = {
      configured: false,
      skipped: true,
      activities: localizeDefaultActivities(DEFAULT_ACTIVITIES, language),
      availableTravelModes: ['walk', 'transit', 'two_wheeler', 'car_auto'],
      equipment: {
        hasAirPurifier: false,
        hasAirConditioner: false,
        lowCostOnly: true,
      },
      sensitiveMember: false,
    };
    setProfile(next);
    saveHouseholdProfile(next);
    setUserEditedSuggested(false);
    setRoutineNotice(t.routine.skippedNotice);
  };

  const handleClearProfile = () => {
    const cleared = clearHouseholdProfile();
    const localized = {
      ...cleared,
      activities: localizeDefaultActivities(cleared.activities, language),
    };
    setProfile(localized);
    setSuggestedActivities(localized.activities.map((a) => ({ ...a })));
    setUserEditedSuggested(false);
    setAiConsent(false);
    setAiResult({
      mode: 'rule_based_fallback',
      providerLabel: 'Rule-based engine',
      summaryNote: '',
      cardNotes: {},
    });
    setDismissedIds(new Set());
    setRoutineNotice(t.routine.clearedNotice);
  };

  const handleUpdateUsualActivity = (id: string, patch: Partial<RoutineActivity>) => {
    const nextActs = profile.activities.map((a) => (a.id === id ? { ...a, ...patch } : a));
    handleUpdateProfile({ ...profile, configured: true, skipped: false, activities: nextActs });
  };

  const handleUpdateSuggestedActivity = (id: string, patch: Partial<RoutineActivity>) => {
    setUserEditedSuggested(true);
    setSuggestedActivities((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch } : a))
    );
  };

  const handleAddActivity = (activity: RoutineActivity) => {
    const nextActs = [...profile.activities, activity];
    handleUpdateProfile({ ...profile, configured: true, skipped: false, activities: nextActs });
    setSuggestedActivities((prev) => [...prev, { ...activity }]);
  };

  const handleRemoveActivity = (id: string) => {
    const nextActs = profile.activities.filter((a) => a.id !== id);
    handleUpdateProfile({ ...profile, configured: true, skipped: false, activities: nextActs });
    setSuggestedActivities((prev) => prev.filter((a) => a.id !== id));
  };

  const handleAutoSuggest = () => {
    setUserEditedSuggested(true);
    setSuggestedActivities(buildSuggestedRoutine(profile.activities, bundle, profile));
  };

  const handleResetToUsual = () => {
    setUserEditedSuggested(true);
    setSuggestedActivities(profile.activities.map((a) => ({ ...a })));
  };

  const handleToggleAiConsent = (next: boolean) => {
    setAiConsent(next);
    saveAiConsent(next);
    if (!next) {
      setAiResult({
        mode: 'rule_based_fallback',
        providerLabel: 'Rule-based engine',
        summaryNote: '',
        cardNotes: {},
        fallbackReason: 'Device-only privacy mode enabled.',
      });
    }
  };

  const handleRequestAi = async () => {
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

  return (
    <div data-reduce-motion={reduceMotion ? 'true' : 'false'}>
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      <Header
        t={t}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        reduceMotion={reduceMotion}
        onToggleReduceMotion={() => setReduceMotion((r) => !r)}
        isOffline={isOffline}
      />

      <main id="main-content">
        <HeroLocationBar
          t={t}
          selectedCity={selectedCity}
          onSelectCity={handleSelectCity}
          onSearchQuery={searchCities}
          onUseBrowserLocation={handleUseBrowserLocation}
          isLocating={isLocating}
          locationError={locationError}
          locationNotice={locationNotice}
          reduceMotion={reduceMotion}
          liveVibeText={heroLiveVibe}
        />

        <AirQualitySummary
          t={t}
          language={language}
          bundle={bundle}
          loading={loadingAir}
          errorMessage={airError}
          cachedAlternateCity={cachedAlternateCity}
          onSwitchToCachedCity={handleSelectCity}
          onRetry={() => void loadCityAir(selectedCity)}
          reduceMotion={reduceMotion}
        />

        <AirDayTwin
          t={t}
          language={language}
          bundle={bundle}
          usualActivities={profile.activities}
          suggestedActivities={suggestedActivities}
          availableModes={profile.availableTravelModes}
          tradeoffs={tradeoffs}
          onUpdateUsualActivity={handleUpdateUsualActivity}
          onUpdateSuggestedActivity={handleUpdateSuggestedActivity}
          onAddActivity={handleAddActivity}
          onRemoveActivity={handleRemoveActivity}
          onAutoSuggest={handleAutoSuggest}
          onResetToUsual={handleResetToUsual}
          reduceMotion={reduceMotion}
        />

        <HouseholdSetup
          t={t}
          profile={profile}
          onChangeProfile={handleUpdateProfile}
          onSkip={handleSkipSetup}
          onClear={handleClearProfile}
          statusNotice={routineNotice}
          reduceMotion={reduceMotion}
        />

        <DailyPlanSection
          t={t}
          language={language}
          cards={planSelection.cards}
          dismissedCount={dismissedIds.size}
          onDismissCard={(id) =>
            setDismissedIds((prev) => new Set([...prev, id]))
          }
          onRestoreDismissed={() => setDismissedIds(new Set())}
          aiConsent={aiConsent}
          onToggleAiConsent={handleToggleAiConsent}
          aiResult={aiResult}
          aiLoading={aiLoading}
          onRequestAi={() => void handleRequestAi()}
          reduceMotion={reduceMotion}
        />

        <CommunitySection
          t={t}
          language={language}
          bundle={bundle}
          tradeoffs={tradeoffs}
          cards={planSelection.cards}
          reduceMotion={reduceMotion}
        />
      </main>

      <Footer t={t} />
    </div>
  );
};

export default App;
