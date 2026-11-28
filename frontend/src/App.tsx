import React, { useMemo, useState } from 'react';
import type { CityLocation } from './types/air';
import { searchCities } from './services/airApi';
import { getAirVibeSummary } from './utils/laymanTranslator';
import { useAirQualitySession } from './hooks/useAirQualitySession';
import { useHouseholdRoutine } from './hooks/useHouseholdRoutine';
import { Header } from './components/Header';
import { HeroLocationBar } from './components/HeroLocationBar';
import { AirQualitySummary } from './components/AirQualitySummary';
import { AirDayTwin } from './components/AirDayTwin';
import { HouseholdSetup } from './components/HouseholdSetup';
import { DailyPlanSection } from './components/DailyPlanSection';
import { CommunitySection, Footer } from './components/CommunitySection';

/** Root composition shell wiring air-quality session state, household routines, and UI sections. */
export const App: React.FC = () => {
  const [reduceMotion, setReduceMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const session = useAirQualitySession();
  const routine = useHouseholdRoutine(session.bundle, session.selectedCity);
  const { setUserEditedSuggested, setDismissedIds } = routine;

  const heroLiveVibe = useMemo(() => {
    const validPm = session.bundle?.forecast.available
      ? session.bundle.forecast.todayHours
          .map((h) => h.pm25)
          .filter((v): v is number => v !== null && Number.isFinite(v))
      : [];
    const peakPm = validPm.length > 0 ? Math.max(...validPm) : null;
    if (peakPm === null) return undefined;
    return getAirVibeSummary(
      peakPm,
      routine.tradeoffs.relativeWindow,
      session.selectedCity.name,
      routine.language
    ).heroTicker;
  }, [
    session.bundle,
    routine.tradeoffs.relativeWindow,
    session.selectedCity.name,
    routine.language,
  ]);

  const handleSelectCity = (city: CityLocation) => {
    session.selectCity(city);
    setUserEditedSuggested(false);
  };

  return (
    <div data-reduce-motion={reduceMotion ? 'true' : 'false'}>
      <a href="#main-content" className="skip-link">
        {routine.t.skipToContent}
      </a>

      <Header
        t={routine.t}
        language={routine.language}
        onToggleLanguage={routine.toggleLanguage}
        reduceMotion={reduceMotion}
        onToggleReduceMotion={() => setReduceMotion((r) => !r)}
        isOffline={session.isOffline}
      />

      <main id="main-content">
        <HeroLocationBar
          t={routine.t}
          selectedCity={session.selectedCity}
          onSelectCity={handleSelectCity}
          onSearchQuery={searchCities}
          onUseBrowserLocation={() =>
            session.useBrowserLocation(() => setUserEditedSuggested(false))
          }
          isLocating={session.isLocating}
          locationError={session.locationError}
          locationNotice={session.locationNotice}
          reduceMotion={reduceMotion}
          liveVibeText={heroLiveVibe}
        />

        <AirQualitySummary
          t={routine.t}
          language={routine.language}
          bundle={session.bundle}
          loading={session.loadingAir}
          errorMessage={session.airError}
          cachedAlternateCity={session.cachedAlternateCity}
          onSwitchToCachedCity={handleSelectCity}
          onRetry={() => void session.loadCityAir(session.selectedCity)}
          reduceMotion={reduceMotion}
        />

        <AirDayTwin
          t={routine.t}
          language={routine.language}
          bundle={session.bundle}
          usualActivities={routine.profile.activities}
          suggestedActivities={routine.suggestedActivities}
          availableModes={routine.profile.availableTravelModes}
          tradeoffs={routine.tradeoffs}
          onUpdateUsualActivity={routine.updateUsualActivity}
          onUpdateSuggestedActivity={routine.updateSuggestedActivity}
          onAddActivity={routine.addActivity}
          onRemoveActivity={routine.removeActivity}
          onAutoSuggest={routine.autoSuggest}
          onResetToUsual={routine.resetToUsual}
          reduceMotion={reduceMotion}
        />

        <HouseholdSetup
          t={routine.t}
          profile={routine.profile}
          onChangeProfile={routine.updateProfile}
          onSkip={routine.skipSetup}
          onClear={routine.clearProfile}
          statusNotice={routine.routineNotice}
          reduceMotion={reduceMotion}
        />

        <DailyPlanSection
          t={routine.t}
          language={routine.language}
          cards={routine.planSelection.cards}
          dismissedCount={routine.dismissedIds.size}
          onDismissCard={(id) => setDismissedIds((prev) => new Set([...prev, id]))}
          onRestoreDismissed={() => setDismissedIds(new Set())}
          aiConsent={routine.aiConsent}
          onToggleAiConsent={routine.toggleAiConsent}
          aiResult={routine.aiResult}
          aiLoading={routine.aiLoading}
          onRequestAi={() => void routine.requestAi()}
          reduceMotion={reduceMotion}
        />

        <CommunitySection
          t={routine.t}
          language={routine.language}
          bundle={session.bundle}
          tradeoffs={routine.tradeoffs}
          cards={routine.planSelection.cards}
          reduceMotion={reduceMotion}
        />
      </main>

      <Footer t={routine.t} />
    </div>
  );
};

export default App;
