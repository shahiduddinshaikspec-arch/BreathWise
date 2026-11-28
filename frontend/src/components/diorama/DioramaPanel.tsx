import React from 'react';
import { Clock, Sparkles } from 'lucide-react';
import type { Language, RoutineActivity, TravelMode } from '../../types/air';
import { classifyModeledPm25 } from '../../data/cpcbReference';
import { formatMinutesToHHMM } from '../../utils/twinCalculations';
import { isNightHour } from '../../utils/timeHelpers';
import { IsometricCityDiorama } from '../IsometricCityDiorama';

interface DioramaPanelProps {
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
}

const PANEL_INK = '#17191f';

function summarizeScenario(
  activities: RoutineActivity[],
  fallbackHour: number,
  selectedHour: number | null
): {
  modes: Set<TravelMode>;
  focusHour: number;
  earliestTime: string;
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

  return {
    modes,
    focusHour,
    earliestTime: earliest ? formatMinutesToHHMM(earliest.startMinutes) : '07:30',
  };
}

function resolveSkyGradient(
  isNight: boolean,
  isSuggested: boolean,
  tier: string
): { skyTop: string; skyBottom: string } {
  if (isNight) {
    return {
      skyTop: isSuggested ? '#111c36' : '#1a152e',
      skyBottom: isSuggested ? '#1d3458' : tier === 'very_high' ? '#45233c' : '#2b2447',
    };
  }
  if (isSuggested) {
    return {
      skyTop: tier === 'very_high' ? '#392842' : '#173859',
      skyBottom: tier === 'very_high' ? '#633c5c' : '#2d688f',
    };
  }
  return {
    skyTop: tier === 'very_high' ? '#3d1c2e' : tier === 'high' ? '#33203d' : '#232842',
    skyBottom: tier === 'very_high' ? '#6e3045' : tier === 'high' ? '#5b355c' : '#37486e',
  };
}

/**
 * Interactive single panel of the Before/After 2.5D cityscape diorama synced with
 * scenario PM2.5 average, selected forecast hour, and active commute modes.
 */
export const DioramaPanel: React.FC<DioramaPanelProps> = ({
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
  const info = summarizeScenario(activities, mode === 'suggested' ? 14 : 7, selectedHour);
  const tierInfo = avgPm25 !== null ? classifyModeledPm25(avgPm25) : null;
  const tier = tierInfo?.tier ?? (mode === 'suggested' ? 'elevated' : 'high');

  const isSuggested = mode === 'suggested';
  const hr = info.focusHour;
  const isNight = isNightHour(hr);
  const { skyTop, skyBottom } = resolveSkyGradient(isNight, isSuggested, tier);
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
      className={`bw-diorama-panel ${
        isSuggested ? 'bw-diorama-panel--suggested' : 'bw-diorama-panel--usual'
      } ${isActive ? 'is-active' : ''}`}
    >
      <div className="bw-diorama-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span
            className="bw-pill"
            style={{
              background: accent,
              color: PANEL_INK,
              borderColor: PANEL_INK,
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
            color: isSuggested ? PANEL_INK : '#f8fafc',
            borderColor: isSuggested ? PANEL_INK : 'rgba(255,255,255,0.28)',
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
