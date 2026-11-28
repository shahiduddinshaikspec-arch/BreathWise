import React from 'react';
import { ArrowRight, Moon, Sparkles, Sun, Wind } from 'lucide-react';
import type { Language, RoutineActivity, TravelMode } from '../types/air';
import { getCurrentIstHour, isNightHour } from '../utils/timeHelpers';
import { DioramaPanel } from './diorama/DioramaPanel';

export { isNightHour } from '../utils/timeHelpers';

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

const TRAVEL_LABELS_EN: Record<TravelMode, string> = {
  walk: 'Walk',
  cycle: 'Cycle',
  transit: 'Metro/Bus',
  two_wheeler: 'Two-wheeler',
  car_auto: 'Car/Auto',
};

const TRAVEL_LABELS_HI: Record<TravelMode, string> = {
  walk: 'पैदल',
  cycle: 'साइकिल',
  transit: 'मेट्रो/बस',
  two_wheeler: 'दोपहिया',
  car_auto: 'कार/ऑटो',
};

/**
 * Interactive side-by-side Before/After Indian urban diorama comparing "My usual day"
 * with "A suggested day", synchronized with travel modes, selected hour, and day/night sky.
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

  const travelModeLabels = language === 'hi' ? TRAVEL_LABELS_HI : TRAVEL_LABELS_EN;

  return (
    <div className="bw-city-scene-wrap">
      <div className="bw-diorama-bar">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            flexWrap: 'wrap',
            fontWeight: 800,
          }}
        >
          <Wind size={15} color="#5bc9fe" aria-hidden="true" />
          <span>{cityName}</span>
          {selectedHour !== null && (
            <span
              className="bw-pill bw-pill-yellow"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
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
                {nowIsNight ? (
                  <Moon size={12} aria-hidden="true" />
                ) : (
                  <Sun size={12} aria-hidden="true" />
                )}
                <span>
                  {language === 'hi'
                    ? `अभी ${String(nowIstHour).padStart(2, '0')}:00`
                    : `Now ${String(nowIstHour).padStart(2, '0')}:00`}
                </span>
              </button>
              {peakHour !== null && peakHour !== nowIstHour && (
                <button
                  type="button"
                  className={`bw-scene-chip bw-scene-chip--pink ${
                    selectedHour === peakHour ? 'is-selected' : ''
                  }`}
                  onClick={() => onSelectHour(peakHour)}
                >
                  {isNightHour(peakHour) ? (
                    <Moon size={12} aria-hidden="true" />
                  ) : (
                    <Sun size={12} aria-hidden="true" />
                  )}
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
