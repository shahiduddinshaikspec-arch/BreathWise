import React from 'react';
import type {
  HourlyPollutantPoint,
  Language,
  RelativeWindowInfo,
  RoutineActivity,
} from '../../types/air';
import type { TranslationDict } from '../../i18n/en';
import { classifyModeledPm25 } from '../../data/cpcbReference';
import { assignTimelineLanes, formatMinutesToHHMM } from '../../utils/twinCalculations';
import { getHourSpyCallout } from '../../utils/laymanTranslator';

interface TwinTimelineChartProps {
  t: TranslationDict;
  language: Language;
  displayedHours: HourlyPollutantPoint[];
  maxChartPm: number;
  relWin: RelativeWindowInfo | null;
  selectedHour: number | null;
  selectedHourData: HourlyPollutantPoint | null;
  onSelectHour: (hour: number) => void;
  usualActivities: RoutineActivity[];
  suggestedActivities: RoutineActivity[];
}

interface SwimlaneTrackProps {
  t: TranslationDict;
  list: RoutineActivity[];
  usualActivities: RoutineActivity[];
  highlightMode: 'usual' | 'suggested';
  heading: string;
  headingColor: string;
}

const SwimlaneTrack: React.FC<SwimlaneTrackProps> = ({
  t,
  list,
  usualActivities,
  highlightMode,
  heading,
  headingColor,
}) => {
  const { items, laneCount } = assignTimelineLanes(list);
  const laneHeight = 32;
  const totalHeight = laneCount * laneHeight + 8;

  return (
    <div className="bw-track-block">
      <div className="bw-track-heading">
        <span style={{ color: headingColor }}>{heading}</span>
      </div>

      <div className="bw-swimlane" style={{ height: totalHeight }}>
        {items.map(({ activity: act, lane, leftPct, widthPct }) => {
          const usualMatch = usualActivities.find((u) => u.id === act.id);
          const isChanged =
            highlightMode === 'suggested' &&
            usualMatch &&
            (usualMatch.startMinutes !== act.startMinutes ||
              usualMatch.travelMode !== act.travelMode ||
              usualMatch.durationMinutes !== act.durationMinutes);

          const timeStr = formatMinutesToHHMM(act.startMinutes);

          return (
            <div
              key={act.id}
              className="bw-swimlane-pill"
              title={`${timeStr} · ${act.label} (${t.travelModes[act.travelMode]})`}
              style={{
                left: `${Math.min(92, leftPct)}%`,
                width: `${Math.max(11, widthPct)}%`,
                top: 4 + lane * laneHeight,
                background:
                  highlightMode === 'suggested'
                    ? isChanged
                      ? 'linear-gradient(90deg, rgba(91,201,254,0.92), rgba(66,133,244,0.92))'
                      : 'rgba(91, 201, 254, 0.34)'
                    : 'rgba(255, 125, 175, 0.42)',
                border: isChanged
                  ? '1.5px solid #ffffff'
                  : '1px solid rgba(255,255,255,0.28)',
                color: isChanged ? '#0f172a' : '#f8fafc',
              }}
            >
              <span>{timeStr}</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {act.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className="bw-track-chips">
        {list.map((act) => (
          <span key={act.id} className="bw-track-chip">
            {formatMinutesToHHMM(act.startMinutes)} · {act.label} ({t.travelModes[act.travelMode]})
          </span>
        ))}
      </div>
    </div>
  );
};

/**
 * Interactive 24-hour modeled PM2.5 timeline with hour inspection and non-overlapping
 * usual vs. suggested activity swimlanes.
 */
export const TwinTimelineChart: React.FC<TwinTimelineChartProps> = ({
  t,
  language,
  displayedHours,
  maxChartPm,
  relWin,
  selectedHour,
  selectedHourData,
  onSelectHour,
  usualActivities,
  suggestedActivities,
}) => (
  <div className="bw-timeline-box">
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
        fontSize: '0.82rem',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        {relWin && (
          <span style={{ color: '#7dd3fc', fontWeight: 700 }}>
            ★ {t.twin.betterWindowBadge}: {String(relWin.startHour).padStart(2, '0')}:00–
            {String(relWin.endHour).padStart(2, '0')}:00 (~{relWin.avgPm25} µg/m³)
          </span>
        )}
        {relWin && (
          <span style={{ color: '#fda4af', fontWeight: 700 }}>
            ▲ {t.twin.peakWindowBadge}: {String(relWin.peakStartHour).padStart(2, '0')}:00–
            {String(relWin.peakEndHour).padStart(2, '0')}:00 (~{relWin.peakAvgPm25} µg/m³)
          </span>
        )}
      </div>
      {selectedHourData && (
        <span style={{ color: '#e2e8f0', fontWeight: 600 }}>
          {String(selectedHourData.hour).padStart(2, '0')}:00 ·{' '}
          {language === 'hi' ? 'सूक्ष्म धूल ' : 'Fine dust '}
          {selectedHourData.pm25 !== null ? `~${Math.round(selectedHourData.pm25)}` : '—'} µg/m³ ·{' '}
          {language === 'hi' ? 'मोटी धूल ' : 'Coarse dust '}
          {selectedHourData.pm10 !== null ? `~${Math.round(selectedHourData.pm10)}` : '—'} µg/m³
        </span>
      )}
    </div>

    <div className="bw-hour-spy-bubble" role="status" aria-live="polite">
      <span>
        {selectedHourData
          ? getHourSpyCallout(
              selectedHourData.hour,
              selectedHourData.pm25,
              relWin,
              language
            )
          : t.twin.tapBarPrompt}
      </span>
    </div>

    <div
      role="group"
      aria-label="24-hour modeled PM2.5 timeline"
      className="bw-chart-bars"
    >
      {Array.from({ length: 24 }, (_, hr) => {
        const pt = displayedHours.find((p) => p.hour === hr);
        const val = pt?.pm25 ?? null;
        const pct = val !== null ? Math.max(10, Math.round((val / maxChartPm) * 100)) : 8;
        const inBetter = relWin && hr >= relWin.startHour && hr < relWin.endHour;
        const inPeak = relWin && hr >= relWin.peakStartHour && hr < relWin.peakEndHour;
        const cls = val !== null ? classifyModeledPm25(val) : null;

        return (
          <button
            key={hr}
            type="button"
            onClick={() => onSelectHour(hr)}
            aria-label={`${String(hr).padStart(2, '0')}:00 modeled PM2.5 ${
              val !== null ? `${val} µg/m³` : 'missing'
            }${inBetter ? `, ${t.twin.betterWindowBadge}` : ''}${
              inPeak ? `, ${t.twin.peakWindowBadge}` : ''
            }`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-end',
              height: '100%',
              background: selectedHour === hr ? 'rgba(255,255,255,0.12)' : 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              borderRadius: 6,
            }}
          >
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 800,
                color: inBetter ? '#5bc9fe' : inPeak ? '#ff7daf' : 'transparent',
                marginBottom: 2,
              }}
              aria-hidden="true"
            >
              {inBetter ? '★' : inPeak ? '▲' : '·'}
            </span>
            <div
              style={{
                width: '100%',
                height: `${pct}%`,
                borderRadius: '5px 5px 2px 2px',
                background:
                  val === null
                    ? 'rgba(148,163,184,0.2)'
                    : inBetter
                      ? '#5bc9fe'
                      : inPeak
                        ? '#ff7daf'
                        : cls?.color ?? '#60a5fa',
                border: inBetter ? '1.5px solid #ffffff' : '1px solid rgba(255,255,255,0.16)',
                opacity: val === null ? 0.35 : 0.9,
              }}
            />
          </button>
        );
      })}
    </div>

    <div className="bw-chart-axis" aria-hidden="true">
      <span>00:00</span>
      <span>06:00</span>
      <span>12:00</span>
      <span>18:00</span>
      <span>23:00</span>
    </div>

    <SwimlaneTrack
      t={t}
      list={usualActivities}
      usualActivities={usualActivities}
      highlightMode="usual"
      heading={t.twin.usualTab}
      headingColor="#fda4af"
    />
    <SwimlaneTrack
      t={t}
      list={suggestedActivities}
      usualActivities={usualActivities}
      highlightMode="suggested"
      heading={t.twin.suggestedTab}
      headingColor="#7dd3fc"
    />
  </div>
);
