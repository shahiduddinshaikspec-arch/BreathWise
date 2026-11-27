import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Clock,
  Info,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ActivityKind,
  AirQualityBundle,
  Language,
  RoutineActivity,
  TravelMode,
  TwinTradeoffSummary,
} from '../types/air';
import type { TranslationDict } from '../i18n/en';
import { classifyModeledPm25 } from '../data/cpcbReference';
import {
  assignTimelineLanes,
  formatMinutesToHHMM,
  parseHHMMToMinutes,
} from '../utils/twinCalculations';
import {
  getCo2CarKmEquiv,
  getHourSpyCallout,
  getRupeeMetaphor,
} from '../utils/laymanTranslator';
import { AtmosphericCityScene } from './AtmosphericCityScene';
import { CountUpNumber, TwinGlowFrame } from './ReactBitsPrimitives';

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

const TRAVEL_MODE_LIST: TravelMode[] = [
  'walk',
  'cycle',
  'transit',
  'two_wheeler',
  'car_auto',
];

const ACTIVITY_KINDS: ActivityKind[] = [
  'school_commute',
  'work_commute',
  'outdoor_work',
  'exercise',
  'errands',
  'other',
];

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
    const newId = `act-${Date.now()}`;
    onAddActivity({
      id: newId,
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

  const renderSwimlaneTrack = (
    list: RoutineActivity[],
    highlightMode: 'usual' | 'suggested',
    heading: string,
    headingColor: string
  ) => {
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
              <button
                type="button"
                className="bw-btn-dark-ghost"
                onClick={onResetToUsual}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>{t.twin.resetBtn}</span>
              </button>
            </div>
          </div>

          <div className="bw-twin-toolbar">
            <div role="tablist" aria-label="Routine scenario" style={{ display: 'flex', gap: 8 }}>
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
              tradeoffs.suggestedAvgPm25DuringActivities ??
              (activeAvgPm ?? fallbackDayAvg)
            }
            selectedHour={selectedHour}
            onSelectHour={setSelectedHour}
            peakHour={relWin?.peakStartHour ?? null}
            betterHour={relWin?.startHour ?? null}
            language={language}
            isCached={Boolean(bundle?.isCached)}
          />

          {displayedHours.length > 0 ? (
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
                      ★ {t.twin.betterWindowBadge}:{' '}
                      {String(relWin.startHour).padStart(2, '0')}:00–
                      {String(relWin.endHour).padStart(2, '0')}:00 (~{relWin.avgPm25} µg/m³)
                    </span>
                  )}
                  {relWin && (
                    <span style={{ color: '#fda4af', fontWeight: 700 }}>
                      ▲ {t.twin.peakWindowBadge}:{' '}
                      {String(relWin.peakStartHour).padStart(2, '0')}:00–
                      {String(relWin.peakEndHour).padStart(2, '0')}:00 (~{relWin.peakAvgPm25}{' '}
                      µg/m³)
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
                  const pct =
                    val !== null ? Math.max(10, Math.round((val / maxChartPm) * 100)) : 8;
                  const inBetter =
                    relWin && hr >= relWin.startHour && hr < relWin.endHour;
                  const inPeak =
                    relWin && hr >= relWin.peakStartHour && hr < relWin.peakEndHour;
                  const cls = val !== null ? classifyModeledPm25(val) : null;

                  return (
                    <button
                      key={hr}
                      type="button"
                      onClick={() => setSelectedHour(hr)}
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
                        background:
                          selectedHour === hr ? 'rgba(255,255,255,0.12)' : 'transparent',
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
                          border: inBetter
                            ? '1.5px solid #ffffff'
                            : '1px solid rgba(255,255,255,0.16)',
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

              {renderSwimlaneTrack(usualActivities, 'usual', t.twin.usualTab, '#fda4af')}
              {renderSwimlaneTrack(
                suggestedActivities,
                'suggested',
                t.twin.suggestedTab,
                '#7dd3fc'
              )}
            </div>
          ) : null}

          {tradeoffs.comparisonSupported ? (
            <div className="bw-tradeoffs-box">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                  <ArrowRightLeft
                    size={16}
                    style={{ display: 'inline', marginRight: 8 }}
                    aria-hidden="true"
                  />
                  {t.twin.tradeoffs.heading}
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  {tradeoffs.usualAvgPm25DuringActivities !== null &&
                  tradeoffs.suggestedAvgPm25DuringActivities !== null
                    ? `${t.twin.tradeoffs.avgPmLabel}: ${tradeoffs.usualAvgPm25DuringActivities} → ${tradeoffs.suggestedAvgPm25DuringActivities} µg/m³`
                    : ''}
                </span>
              </div>

              <div className="bw-tradeoffs-grid">
                <div
                  data-testid="tradeoff-schedule"
                  className="bw-tradeoff-card bw-tradeoff-card--cyan"
                >
                  <div style={{ fontSize: '0.8rem', color: '#7dd3fc', fontWeight: 700 }}>
                    {t.twin.tradeoffs.scheduleLabel}
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 800, margin: '4px 0' }}>
                    <CountUpNumber
                      value={tradeoffs.outdoorMinutesMovedAwayFromPeak}
                      reduceMotion={reduceMotion}
                      prefix={tradeoffs.outdoorMinutesMovedAwayFromPeak > 0 ? '+' : ''}
                      suffix=" min"
                    />
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                    {t.twin.tradeoffs.scheduleUnit}
                  </div>
                  <div
                    style={{
                      fontSize: '0.74rem',
                      color: '#fde68a',
                      marginTop: 6,
                      fontWeight: 600,
                    }}
                  >
                    {t.twin.tradeoffs.scheduleNote}
                  </div>
                </div>

                <div className="bw-tradeoff-card">
                  <div style={{ fontSize: '0.8rem', color: '#e2e8f0', fontWeight: 700 }}>
                    {t.twin.tradeoffs.travelTimeLabel}
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 800, margin: '4px 0' }}>
                    <CountUpNumber
                      value={tradeoffs.travelTimeDeltaMinutes}
                      reduceMotion={reduceMotion}
                      prefix={tradeoffs.travelTimeDeltaMinutes > 0 ? '+' : ''}
                      suffix=" min"
                    />
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                    {t.twin.tradeoffs.costLabel}:{' '}
                    <strong>
                      {tradeoffs.estimatedCostDeltaInr > 0
                        ? `+₹${tradeoffs.estimatedCostDeltaInr}`
                        : tradeoffs.estimatedCostDeltaInr < 0
                          ? `−₹${Math.abs(tradeoffs.estimatedCostDeltaInr)}`
                          : '₹0'}
                    </strong>
                  </div>
                  <div className="bw-tradeoff-fun">
                    {getRupeeMetaphor(tradeoffs.estimatedCostDeltaInr, language)}
                  </div>
                </div>

                <div
                  data-testid="tradeoff-emissions"
                  className="bw-tradeoff-card bw-tradeoff-card--pink"
                >
                  <div style={{ fontSize: '0.8rem', color: '#fda4af', fontWeight: 700 }}>
                    {t.twin.tradeoffs.emissionsLabel}
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 800, margin: '4px 0' }}>
                    {tradeoffs.emissionsDeltaGramsCo2 !== null ? (
                      <CountUpNumber
                        value={tradeoffs.emissionsDeltaGramsCo2}
                        reduceMotion={reduceMotion}
                        prefix={tradeoffs.emissionsDeltaGramsCo2 > 0 ? '+' : ''}
                        suffix=" g CO₂e"
                      />
                    ) : (
                      '—'
                    )}
                  </div>
                  {tradeoffs.emissionsDeltaGramsCo2 !== null && (
                    <div className="bw-tradeoff-fun bw-tradeoff-fun--cyan">
                      {getCo2CarKmEquiv(tradeoffs.emissionsDeltaGramsCo2, language)}
                    </div>
                  )}
                  <div style={{ fontSize: '0.74rem', color: '#cbd5e1', marginTop: 6 }}>
                    {t.twin.tradeoffs.emissionsDisclaimer}
                  </div>
                </div>
              </div>

              <details style={{ marginTop: 12, fontSize: '0.83rem', color: '#cbd5e1' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, color: '#5bc9fe' }}>
                  <Info
                    size={14}
                    style={{ display: 'inline', marginRight: 6 }}
                    aria-hidden="true"
                  />
                  {t.twin.tradeoffs.assumptionsToggle}
                </summary>
                <ul style={{ margin: '10px 0 0', paddingLeft: 20, display: 'grid', gap: 5 }}>
                  {tradeoffs.assumptions.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </details>
            </div>
          ) : (
            <div
              role="status"
              style={{
                background: 'rgba(255, 125, 175, 0.12)',
                border: '1px solid rgba(255, 125, 175, 0.45)',
                borderRadius: 16,
                padding: 16,
                marginBottom: 18,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                <AlertCircle size={18} color="#ff7daf" aria-hidden="true" />
                <span>{t.twin.unsupportedTitle}</span>
              </div>
              <p style={{ margin: '6px 0 0', color: '#ffe4ef', fontSize: '0.92rem' }}>
                {
                  t.twin.unsupportedReasons[
                    tradeoffs.unsupportedReasonKey ?? 'no_hourly_data'
                  ]
                }
              </p>
            </div>
          )}

          {/* Clean Two-Row Editorial Activity Cards */}
          <div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                marginBottom: 12,
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                <Clock
                  size={16}
                  style={{ display: 'inline', marginRight: 7 }}
                  aria-hidden="true"
                />
                {t.twin.editor.heading} (
                {activeScenario === 'suggested' ? t.twin.suggestedTab : t.twin.usualTab})
              </h3>
              <button
                type="button"
                className="bw-btn-dark-ghost"
                onClick={handleCreateActivity}
              >
                <Plus size={15} aria-hidden="true" />
                <span>{t.twin.editor.addActivity}</span>
              </button>
            </div>

            <div className="bw-activity-list">
              {editableActivities.map((act) => (
                <div key={act.id} className="bw-activity-card">
                  <div className="bw-activity-header">
                    <label htmlFor={`act-name-${act.id}`} className="sr-only">
                      {t.activityKinds[act.kind]}
                    </label>
                    <input
                      id={`act-name-${act.id}`}
                      type="text"
                      className="bw-activity-name"
                      value={act.label}
                      onChange={(e) => handleEdit(act.id, { label: e.target.value })}
                    />

                    <select
                      aria-label={`Kind for ${act.label}`}
                      value={act.kind}
                      className="bw-dark-select"
                      style={{ width: 'auto', minWidth: 145 }}
                      onChange={(e) =>
                        handleEdit(act.id, { kind: e.target.value as ActivityKind })
                      }
                    >
                      {ACTIVITY_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {t.activityKinds[k]}
                        </option>
                      ))}
                    </select>

                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={act.flexibleTiming}
                        onChange={(e) =>
                          handleEdit(act.id, { flexibleTiming: e.target.checked })
                        }
                      />
                      <span>
                        {act.flexibleTiming
                          ? t.twin.editor.flexibleLabel
                          : t.twin.editor.fixedLabel}
                      </span>
                    </label>

                    <button
                      type="button"
                      className="bw-chip-btn"
                      aria-label={`${t.twin.editor.removeBtn} ${act.label}`}
                      onClick={() => onRemoveActivity(act.id)}
                      style={{ padding: '7px 10px' }}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="bw-activity-controls">
                    <div>
                      <label htmlFor={`act-time-${act.id}`} className="bw-field-label">
                        {t.twin.editor.timeLabel}
                      </label>
                      <div className="bw-time-group">
                        <button
                          type="button"
                          className="bw-chip-btn"
                          aria-label={`${act.label} ${t.twin.editor.earlierBtn}`}
                          onClick={() =>
                            handleEdit(act.id, {
                              startMinutes: Math.max(0, act.startMinutes - 30),
                            })
                          }
                        >
                          {t.twin.editor.earlierBtn}
                        </button>
                        <input
                          id={`act-time-${act.id}`}
                          type="time"
                          className="bw-time-input"
                          value={formatMinutesToHHMM(act.startMinutes)}
                          onChange={(e) => {
                            const parsed = parseHHMMToMinutes(e.target.value);
                            if (parsed !== null) {
                              handleEdit(act.id, { startMinutes: parsed });
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="bw-chip-btn"
                          aria-label={`${act.label} ${t.twin.editor.laterBtn}`}
                          onClick={() =>
                            handleEdit(act.id, {
                              startMinutes: Math.min(23 * 60 + 30, act.startMinutes + 30),
                            })
                          }
                        >
                          {t.twin.editor.laterBtn}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor={`act-mode-${act.id}`} className="bw-field-label">
                        {t.twin.editor.modeLabel}
                      </label>
                      <select
                        id={`act-mode-${act.id}`}
                        className="bw-dark-select"
                        value={act.travelMode}
                        onChange={(e) =>
                          handleEdit(act.id, { travelMode: e.target.value as TravelMode })
                        }
                      >
                        {TRAVEL_MODE_LIST.map((mode) => (
                          <option key={mode} value={mode}>
                            {t.travelModes[mode]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor={`act-dur-${act.id}`} className="bw-field-label">
                        {t.twin.editor.durationLabel}
                      </label>
                      <input
                        id={`act-dur-${act.id}`}
                        type="number"
                        className="bw-dark-input"
                        min={10}
                        max={300}
                        step={5}
                        value={act.durationMinutes}
                        onChange={(e) =>
                          handleEdit(act.id, {
                            durationMinutes: Math.max(
                              10,
                              Math.min(300, Number(e.target.value) || 30)
                            ),
                          })
                        }
                      />
                    </div>

                    <div>
                      <label htmlFor={`act-dist-${act.id}`} className="bw-field-label">
                        {t.twin.editor.distanceLabel}
                      </label>
                      <input
                        id={`act-dist-${act.id}`}
                        type="number"
                        className="bw-dark-input"
                        min={0}
                        max={40}
                        step={0.5}
                        value={act.distanceKm}
                        onChange={(e) =>
                          handleEdit(act.id, {
                            distanceKm: Math.max(0, Math.min(40, Number(e.target.value) || 0)),
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TwinGlowFrame>
      </div>
    </section>
  );
};
