import React from 'react';
import { ArrowRight, Clock, Moon, Sparkles, Sun, Wind } from 'lucide-react';
import type { Language, RoutineActivity, TravelMode } from '../types/air';
import { classifyModeledPm25 } from '../data/cpcbReference';
import { formatMinutesToHHMM } from '../utils/twinCalculations';
import { IsometricCityDiorama } from './IsometricCityDiorama';

interface AtmosphericCitySceneProps {
  cityName: string;
  activeScenario: 'usual' | 'suggested';
  onSelectScenario: (mode: 'usual' | 'suggested') => void;
  usualLabel: string;
  suggestedLabel: string;
  usualActivities: RoutineActivity[];
  suggestedActivities: RoutineActivity[];
  usualAvgPm25: number | null;
  suggestedAvgPm25: number | null;
  selectedHour: number | null;
  onSelectHour?: (hour: number | null) => void;
  peakHour?: number | null;
  betterHour?: number | null;
  language: Language;
  isCached: boolean;
}

const INK = '#17191f';

export function isNightHour(hour: number): boolean {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  return normalized < 6 || normalized >= 18;
}

function getCurrentIstHour(): number {
  const str = new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).format(new Date());
  const parsed = Number.parseInt(str, 10);
  return Number.isNaN(parsed) ? new Date().getHours() : parsed % 24;
}

function summarizeScenario(
  activities: RoutineActivity[],
  fallbackHour: number,
  selectedHour: number | null
): {
  modes: Set<TravelMode>;
  focusHour: number;
  earliestTime: string;
  primaryMode: TravelMode;
} {
  const modes = new Set<TravelMode>(activities.map((a) => a.travelMode));
  const sorted = [...activities].sort((a, b) => a.startMinutes - b.startMinutes);
  const earliest = sorted[0];
  const flexibleStop = activities.find((a) => a.flexibleTiming) ?? earliest;
  const focusHour =
    selectedHour !== null
      ? selectedHour
      : flexibleStop
        ? Math.floor(flexibleStop.startMinutes / 60) % 24
        : fallbackHour;

  const modePriority: TravelMode[] = [
    'car_auto',
    'two_wheeler',
    'transit',
    'cycle',
    'walk',
  ];
  const primaryMode =
    modePriority.find((m) => modes.has(m)) ?? earliest?.travelMode ?? 'walk';

  return {
    modes,
    focusHour,
    earliestTime: earliest ? formatMinutesToHHMM(earliest.startMinutes) : '07:30',
    primaryMode,
  };
}

/**
 * Renders one side of the interactive Before/After vector cityscape diorama,
 * tailored directly to the scenario's average PM2.5, sky hour, and active rides.
 */
const DioramaPanel: React.FC<{
  mode: 'usual' | 'suggested';
  title: string;
  cityName: string;
  avgPm25: number | null;
  activities: RoutineActivity[];
  selectedHour: number | null;
  isActive: boolean;
  onSelect: () => void;
  language: Language;
  deltaPct: number | null;
  travelModeLabels: Record<TravelMode, string>;
}> = ({
  mode,
  title,
  cityName,
  avgPm25,
  activities,
  selectedHour,
  isActive,
  onSelect,
  language,
  deltaPct,
  travelModeLabels,
}) => {
    const info = summarizeScenario(
      activities,
      mode === 'suggested' ? 14 : 7,
      selectedHour
    );
    const tierInfo = avgPm25 !== null ? classifyModeledPm25(avgPm25) : null;
    const tier = tierInfo?.tier ?? (mode === 'suggested' ? 'elevated' : 'high');

    const isSuggested = mode === 'suggested';
    const hr = info.focusHour;
    const isNight = isNightHour(hr);

    // Sky palette reacts cleanly to both time of day & pollutant tier
    const skyTop = isNight
      ? isSuggested
        ? '#111c36'
        : '#1a152e'
      : isSuggested
        ? tier === 'very_high'
          ? '#392842'
          : '#173859'
        : tier === 'very_high'
          ? '#3d1c2e'
          : tier === 'high'
            ? '#33203d'
            : '#232842';

    const skyBottom = isNight
      ? isSuggested
        ? '#1d3458'
        : tier === 'very_high'
          ? '#45233c'
          : '#2b2447'
      : isSuggested
        ? tier === 'very_high'
          ? '#633c5c'
          : '#2d688f'
        : tier === 'very_high'
          ? '#6e3045'
          : tier === 'high'
            ? '#5b355c'
            : '#37486e';

    const accent = isSuggested ? '#5bc9fe' : '#ff7daf';

    const modeTags = Array.from(info.modes)
      .slice(0, 3)
      .map((m) => travelModeLabels[m])
      .join(' · ');

    const statusText = isSuggested
      ? deltaPct !== null && deltaPct < 0
        ? `${Math.abs(deltaPct)}% ${language === 'hi' ? 'हल्की हवा' : 'lighter air'}`
        : language === 'hi'
          ? 'हल्का विंडो व साफ़ सवारी'
          : 'Lighter slots & swaps'
      : language === 'hi'
        ? 'सामान्य पीक रूट'
        : 'Peak-hour baseline';

    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isActive}
        className={`bw-diorama-panel ${isSuggested ? 'bw-diorama-panel--suggested' : 'bw-diorama-panel--usual'
          } ${isActive ? 'is-active' : ''}`}
      >
        <div className="bw-diorama-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span
              className="bw-pill"
              style={{
                background: isSuggested ? '#5bc9fe' : '#ff7daf',
                color: INK,
                borderColor: INK,
              }}
            >
              {isSuggested ? (
                <Sparkles size={13} aria-hidden="true" />
              ) : (
                <Clock size={13} aria-hidden="true" />
              )}
              <span>{title}</span>
            </span>
            {avgPm25 !== null && (
              <span
                className="bw-pill"
                style={{
                  background: '#121318',
                  color: '#fff8dc',
                  borderColor: accent,
                }}
              >
                ~{avgPm25} µg/m³
              </span>
            )}
          </div>

          <span
            className="bw-pill"
            style={{
              background: isSuggested ? '#ffd84d' : '#2a2d3a',
              color: isSuggested ? INK : '#f8fafc',
              borderColor: isSuggested ? INK : 'rgba(255,255,255,0.28)',
            }}
          >
            {statusText}
          </span>
        </div>

        <IsometricCityDiorama
          mode={mode}
          cityName={cityName}
          title={title}
          avgPm25={avgPm25}
          tier={tier}
          focusHour={hr}
          isNight={isNight}
          modes={info.modes}
          skyTop={skyTop}
          skyBottom={skyBottom}
          ariaLabel={modeTags}
        />

        <div className="bw-diorama-foot">
          <span>
            {String(info.focusHour).padStart(2, '0')}:00 · {modeTags}
          </span>
          <span style={{ opacity: 0.78 }}>{info.earliestTime} start</span>
        </div>
      </button>
    );
  };

/**
 * Interactive Side-by-Side Before/After Indian Urban Diorama comparing "My usual day"
 * with "A suggested day", synchronized live with travel modes, selected hour, and day/night sky.
 */
export const AtmosphericCityScene: React.FC<AtmosphericCitySceneProps> = ({
  cityName,
  activeScenario,
  onSelectScenario,
  usualLabel,
  suggestedLabel,
  usualActivities,
  suggestedActivities,
  usualAvgPm25,
  suggestedAvgPm25,
  selectedHour,
  onSelectHour,
  peakHour = null,
  betterHour = null,
  language,
  isCached,
}) => {
  const nowIstHour = getCurrentIstHour();
  const nowIsNight = isNightHour(nowIstHour);

  const deltaPct =
    usualAvgPm25 && suggestedAvgPm25 && usualAvgPm25 > 0
      ? Math.round(((suggestedAvgPm25 - usualAvgPm25) / usualAvgPm25) * 100)
      : null;

  const travelModeLabels: Record<TravelMode, string> =
    language === 'hi'
      ? {
        walk: 'पैदल',
        cycle: 'साइकिल',
        transit: 'मेट्रो/बस',
        two_wheeler: 'दोपहिया',
        car_auto: 'कार/ऑटो',
      }
      : {
        walk: 'Walk',
        cycle: 'Cycle',
        transit: 'Metro/Bus',
        two_wheeler: 'Two-wheeler',
        car_auto: 'Car/Auto',
      };

  return (
    <div className="bw-city-scene-wrap">
      <div className="bw-diorama-bar">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontWeight: 800 }}>
          <Wind size={15} color="#5bc9fe" aria-hidden="true" />
          <span>{cityName}</span>
          {selectedHour !== null && (
            <span className="bw-pill bw-pill-yellow" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              {isNightHour(selectedHour) ? (
                <Moon size={12} strokeWidth={2.6} aria-hidden="true" />
              ) : (
                <Sun size={12} strokeWidth={2.6} aria-hidden="true" />
              )}
              <span>{String(selectedHour).padStart(2, '0')}:00</span>
            </span>
          )}
          {isCached && (
            <span className="bw-pill bw-pill-neutral">
              {language === 'hi' ? 'कैश्ड' : 'Cached'}
            </span>
          )}

          {onSelectHour && (
            <div className="bw-diorama-quick-pills" role="group" aria-label="Scene time filter">
              <button
                type="button"
                className={`bw-scene-chip ${selectedHour === null ? 'is-selected' : ''}`}
                onClick={() => onSelectHour(null)}
              >
                <Sun size={12} aria-hidden="true" />
                <span>{language === 'hi' ? 'दैनिक तुलना' : 'Routine compare'}</span>
              </button>
              <button
                type="button"
                className={`bw-scene-chip ${selectedHour === nowIstHour ? 'is-selected' : ''}`}
                onClick={() => onSelectHour(nowIstHour)}
              >
                {nowIsNight ? <Moon size={12} aria-hidden="true" /> : <Sun size={12} aria-hidden="true" />}
                <span>
                  {language === 'hi'
                    ? `अभी ${String(nowIstHour).padStart(2, '0')}:00`
                    : `Now ${String(nowIstHour).padStart(2, '0')}:00`}
                </span>
              </button>
              {peakHour !== null && peakHour !== nowIstHour && (
                <button
                  type="button"
                  className={`bw-scene-chip bw-scene-chip--pink ${selectedHour === peakHour ? 'is-selected' : ''}`}
                  onClick={() => onSelectHour(peakHour)}
                >
                  {isNightHour(peakHour) ? <Moon size={12} aria-hidden="true" /> : <Sun size={12} aria-hidden="true" />}
                  <span>
                    {language === 'hi'
                      ? `पीक ${String(peakHour).padStart(2, '0')}:00`
                      : `Peak ${String(peakHour).padStart(2, '0')}:00`}
                  </span>
                </button>
              )}
              {betterHour !== null && selectedHour !== null && betterHour !== selectedHour && (
                <button
                  type="button"
                  className="bw-scene-chip"
                  onClick={() => onSelectHour(betterHour)}
                >
                  <Sparkles size={12} aria-hidden="true" />
                  <span>
                    {language === 'hi'
                      ? `बेहतर ${String(betterHour).padStart(2, '0')}:00`
                      : `Best ${String(betterHour).padStart(2, '0')}:00`}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {usualAvgPm25 !== null && suggestedAvgPm25 !== null && (
          <span className="bw-diorama-vs">
            <span>~{usualAvgPm25} µg/m³</span>
            <ArrowRight size={14} aria-hidden="true" />
            <strong style={{ color: '#5bc9fe' }}>~{suggestedAvgPm25} µg/m³</strong>
          </span>
        )}
      </div>

      <div className="bw-diorama-grid">
        <DioramaPanel
          mode="usual"
          title={usualLabel}
          cityName={cityName}
          avgPm25={usualAvgPm25}
          activities={usualActivities}
          selectedHour={selectedHour}
          isActive={activeScenario === 'usual'}
          onSelect={() => onSelectScenario('usual')}
          language={language}
          deltaPct={null}
          travelModeLabels={travelModeLabels}
        />

        <DioramaPanel
          mode="suggested"
          title={suggestedLabel}
          cityName={cityName}
          avgPm25={suggestedAvgPm25}
          activities={suggestedActivities}
          selectedHour={selectedHour}
          isActive={activeScenario === 'suggested'}
          onSelect={() => onSelectScenario('suggested')}
          language={language}
          deltaPct={deltaPct}
          travelModeLabels={travelModeLabels}
        />
      </div>
    </div>
  );
};
