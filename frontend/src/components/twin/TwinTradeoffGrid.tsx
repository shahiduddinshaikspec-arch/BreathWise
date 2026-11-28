import React from 'react';
import { AlertCircle, ArrowRightLeft, Info } from 'lucide-react';
import type { Language, TwinTradeoffSummary } from '../../types/air';
import type { TranslationDict } from '../../i18n/en';
import { getCo2CarKmEquiv, getRupeeMetaphor } from '../../utils/laymanTranslator';
import { CountUpNumber } from '../ReactBitsPrimitives';

interface TwinTradeoffGridProps {
  t: TranslationDict;
  language: Language;
  tradeoffs: TwinTradeoffSummary;
  reduceMotion: boolean;
}

/**
 * Displays schedule-shift exposure tradeoffs, travel time/cost deltas,
 * trip CO2e changes, and explicit unsupported-data notices.
 */
export const TwinTradeoffGrid: React.FC<TwinTradeoffGridProps> = ({
  t,
  language,
  tradeoffs,
  reduceMotion,
}) => {
  if (!tradeoffs.comparisonSupported) {
    return (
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
          {t.twin.unsupportedReasons[tradeoffs.unsupportedReasonKey ?? 'no_hourly_data']}
        </p>
      </div>
    );
  }

  return (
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
        <div data-testid="tradeoff-schedule" className="bw-tradeoff-card bw-tradeoff-card--cyan">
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

        <div data-testid="tradeoff-emissions" className="bw-tradeoff-card bw-tradeoff-card--pink">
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
          <Info size={14} style={{ display: 'inline', marginRight: 6 }} aria-hidden="true" />
          {t.twin.tradeoffs.assumptionsToggle}
        </summary>
        <ul style={{ margin: '10px 0 0', paddingLeft: 20, display: 'grid', gap: 5 }}>
          {tradeoffs.assumptions.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </details>
    </div>
  );
};
