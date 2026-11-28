import React, { useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import type {
  AirQualityBundle,
  Language,
  RoutineActivity,
  TravelMode,
  TwinTradeoffSummary,
} from '../types/air';
import type { TranslationDict } from '../i18n/en';
import { AtmosphericCityScene } from './AtmosphericCityScene';
import { TwinGlowFrame } from './ReactBitsPrimitives';
import { TwinTimelineChart } from './twin/TwinTimelineChart';
import { TwinTradeoffGrid } from './twin/TwinTradeoffGrid';
import { TwinActivityEditor } from './twin/TwinActivityEditor';

interface AirDayTwinProps {
  t: TranslationDict;
  language: Language;
  bundle: AirQualityBundle | null;
  usualActivities: RoutineActivity[];
  suggestedActivities: RoutineActivity[];
  availableModes: TravelMode[];
  tradeoffs: TwinTradeoffSummary;
  onUpdateUsualActivity: (id: string, patch: Partial<RoutineActivity>) => void;
  onUpdateSuggestedActivity: (id: string, patch: Partial<RoutineActivity>) => void;
  onAddActivity: (activity: RoutineActivity) => void;
  onRemoveActivity: (id: string) => void;
  onAutoSuggest: () => void;
  onResetToUsual: () => void;
  reduceMotion: boolean;
}

/**
 * Interactive "Air Day Twin" command panel pairing the 2.5D Isometric Vector Diorama,
 * 24-hour PM2.5 timeline, tradeoff calculator, and routine schedule editor.
 */
export const AirDayTwin: React.FC<AirDayTwinProps> = ({
  t,
  language,
  bundle,
  usualActivities,
  suggestedActivities,
  availableModes,
  tradeoffs,
  onUpdateUsualActivity,
  onUpdateSuggestedActivity,
  onAddActivity,
  onRemoveActivity,
  onAutoSuggest,
  onResetToUsual,
  reduceMotion,
}) => {
  const [activeScenario, setActiveScenario] = useState<'usual' | 'suggested'>('suggested');
  const [dayView, setDayView] = useState<'today' | 'tomorrow'>('today');
  const [selectedHour, setSelectedHour] = useState<number | null>(null);

  const todayHours = bundle?.forecast.todayHours ?? [];
  const tomorrowHours = bundle?.forecast.tomorrowHours ?? [];
  const displayedHours =
    dayView === 'tomorrow' && tomorrowHours.length >= 12 ? tomorrowHours : todayHours;

  const validValues = displayedHours
    .map((h) => h.pm25)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const maxChartPm = Math.max(100, ...validValues);
  const relWin = dayView === 'today' ? tradeoffs.relativeWindow : null;

  const activeAvgPm =
    activeScenario === 'suggested'
      ? tradeoffs.suggestedAvgPm25DuringActivities
      : tradeoffs.usualAvgPm25DuringActivities;
  const fallbackDayAvg =
    validValues.length > 0
      ? Math.round(validValues.reduce((a, b) => a + b, 0) / validValues.length)
      : null;

  const editableActivities =
    activeScenario === 'suggested' ? suggestedActivities : usualActivities;
  const handleEdit =
    activeScenario === 'suggested' ? onUpdateSuggestedActivity : onUpdateUsualActivity;

  const handleCreateActivity = () => {
    onAddActivity({
      id: `act-${Date.now()}`,
      label: t.twin.editor.newActivityDefault,
      kind: 'errands',
      startMinutes: 17 * 60,
      durationMinutes: 30,
      travelMode: availableModes[0] ?? 'walk',
      distanceKm: 2,
      flexibleTiming: true,
    });
  };

  const selectedHourData =
    selectedHour !== null
      ? displayedHours.find((h) => h.hour === selectedHour) ?? null
      : null;

  return (
    <section id="air-day-twin" className="bw-section">
      <div className="container">
        <TwinGlowFrame reduceMotion={reduceMotion}>
          <div className="bw-twin-header">
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <span className="bw-pill bw-pill-dark">{t.twin.eyebrow}</span>
                {bundle?.forecast.available && (
                  <span
                    className="bw-pill"
                    style={{
                      background: 'rgba(91,201,254,0.16)',
                      color: '#bae6fd',
                      border: '1px solid rgba(91,201,254,0.4)',
                    }}
                  >
                    {bundle.isCached ? t.twin.dataTagCached : t.twin.dataTagForecast}
                  </span>
                )}
              </div>
              <h2
                style={{
                  margin: '0 0 6px',
                  fontSize: 'clamp(1.4rem, 2.5vw, 1.95rem)',
                  fontWeight: 800,
                }}
              >
                {t.twin.title}
              </h2>
              <p style={{ margin: 0, color: '#cbd5e1', maxWidth: '64ch' }}>
                {t.twin.subtitle}
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="bw-cta-btn" onClick={onAutoSuggest}>
                <Sparkles size={16} aria-hidden="true" />
                <span>{t.twin.applySuggestedBtn}</span>
              </button>
              <button type="button" className="bw-btn-dark-ghost" onClick={onResetToUsual}>
                <RotateCcw size={15} aria-hidden="true" />
                <span>{t.twin.resetBtn}</span>
              </button>
            </div>
          </div>

          <div className="bw-twin-toolbar">
            <div
              role="tablist"
              aria-label="Routine scenario"
              style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeScenario === 'usual'}
                className={activeScenario === 'usual' ? 'bw-cta-btn' : 'bw-btn-dark-ghost'}
                onClick={() => setActiveScenario('usual')}
                style={{ padding: '8px 16px' }}
              >
                {t.twin.usualTab}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeScenario === 'suggested'}
                className={
                  activeScenario === 'suggested' ? 'bw-cta-btn' : 'bw-btn-dark-ghost'
                }
                onClick={() => setActiveScenario('suggested')}
                style={{ padding: '8px 16px' }}
              >
                {t.twin.suggestedTab}
              </button>
            </div>

            {tomorrowHours.length >= 12 && (
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="bw-chip-btn"
                  aria-pressed={dayView === 'today'}
                  onClick={() => setDayView('today')}
                  style={{ borderColor: dayView === 'today' ? '#5bc9fe' : undefined }}
                >
                  {t.twin.dayToday}
                </button>
                <button
                  type="button"
                  className="bw-chip-btn"
                  aria-pressed={dayView === 'tomorrow'}
                  onClick={() => setDayView('tomorrow')}
                  style={{ borderColor: dayView === 'tomorrow' ? '#5bc9fe' : undefined }}
                >
                  {t.twin.dayTomorrow}
                </button>
              </div>
            )}
          </div>

          <AtmosphericCityScene
            cityName={bundle?.location.name ?? 'Delhi'}
            activeScenario={activeScenario}
            onSelectScenario={setActiveScenario}
            usualLabel={t.twin.usualTab}
            suggestedLabel={t.twin.suggestedTab}
            usualActivities={usualActivities}
            suggestedActivities={suggestedActivities}
            usualAvgPm25={tradeoffs.usualAvgPm25DuringActivities ?? fallbackDayAvg}
            suggestedAvgPm25={
              tradeoffs.suggestedAvgPm25DuringActivities ?? (activeAvgPm ?? fallbackDayAvg)
            }
            selectedHour={selectedHour}
            onSelectHour={setSelectedHour}
            peakHour={relWin?.peakStartHour ?? null}
            betterHour={relWin?.startHour ?? null}
            language={language}
            isCached={Boolean(bundle?.isCached)}
          />

          {displayedHours.length > 0 ? (
            <TwinTimelineChart
              t={t}
              language={language}
              displayedHours={displayedHours}
              maxChartPm={maxChartPm}
              relWin={relWin}
              selectedHour={selectedHour}
              selectedHourData={selectedHourData}
              onSelectHour={setSelectedHour}
              usualActivities={usualActivities}
              suggestedActivities={suggestedActivities}
            />
          ) : null}

          <TwinTradeoffGrid
            t={t}
            language={language}
            tradeoffs={tradeoffs}
            reduceMotion={reduceMotion}
          />

          <TwinActivityEditor
            t={t}
            activeScenario={activeScenario}
            activities={editableActivities}
            onEditActivity={handleEdit}
            onAddActivity={handleCreateActivity}
            onRemoveActivity={onRemoveActivity}
          />
        </TwinGlowFrame>
      </div>
    </section>
  );
};
