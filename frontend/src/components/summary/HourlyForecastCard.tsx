import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudSun,
  MoonStar,
  ShieldAlert,
} from 'lucide-react';
import type {
  ForecastSeries,
  HourlyPollutantPoint,
  Language,
  RelativeWindowInfo,
} from '../../types/air';
import type { TranslationDict } from '../../i18n/en';
import { classifyModeledPm25 } from '../../data/cpcbReference';
import { SpotlightCard } from '../ReactBitsPrimitives';

interface HourlyForecastCardProps {
  t: TranslationDict;
  language: Language;
  forecast: ForecastSeries | undefined;
  peakHour: HourlyPollutantPoint | null;
  relWin: RelativeWindowInfo | null;
  formattedTimestamp: string;
  isNightIst: boolean;
  reduceMotion: boolean;
}

function formatHourRange(values: Array<number | null>): string {
  const valid = values.filter((v): v is number => v !== null);
  if (valid.length === 0) return '—';
  const min = Math.round(Math.min(...valid));
  const max = Math.round(Math.max(...valid));
  return min === max ? `${min} µg/m³` : `${min}–${max} µg/m³`;
}

/** Displays Open-Meteo modeled hourly PM2.5 KPIs and secondary pollutant ranges. */
export const HourlyForecastCard: React.FC<HourlyForecastCardProps> = ({
  t,
  language,
  forecast,
  peakHour,
  relWin,
  formattedTimestamp,
  isNightIst,
  reduceMotion,
}) => {
  const peakLevel =
    peakHour && peakHour.pm25 !== null ? classifyModeledPm25(peakHour.pm25) : null;

  return (
    <SpotlightCard variant="blue" reduceMotion={reduceMotion}>
      <div className="bw-card-head">
        <span className="bw-pill bw-pill-cyan">
          {isNightIst ? (
            <MoonStar size={14} aria-hidden="true" />
          ) : (
            <CloudSun size={14} aria-hidden="true" />
          )}
          {forecast?.available
            ? t.conditions.sourceForecastBadge
            : t.conditions.sourceUnavailableBadge}
        </span>
        {forecast?.available && (
          <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>{formattedTimestamp}</span>
        )}
      </div>

      <h3 className="bw-card-title">{t.conditions.forecastCardTitle}</h3>

      {forecast?.available ? (
        <>
          <div className="bw-forecast-kpis">
            <div className="bw-kpi-tile">
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#373c49' }}>
                {t.conditions.peakPm25Label}
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, margin: '4px 0' }}>
                {peakHour?.pm25 !== null && peakHour?.pm25 !== undefined
                  ? `~${Math.round(peakHour.pm25)} µg/m³`
                  : '—'}
                {peakHour ? (
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, marginLeft: 6 }}>
                    ({String(peakHour.hour).padStart(2, '0')}:00)
                  </span>
                ) : null}
              </div>
              {peakLevel && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  {peakLevel.tier === 'lower' ? (
                    <CheckCircle2 size={14} aria-hidden="true" />
                  ) : peakLevel.tier === 'very_high' ? (
                    <ShieldAlert size={14} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={14} aria-hidden="true" />
                  )}
                  <span>{language === 'hi' ? peakLevel.labelHi : peakLevel.labelEn}</span>
                </div>
              )}
            </div>

            <div className="bw-kpi-tile">
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#373c49' }}>
                {t.conditions.lowPm25Label}
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, margin: '4px 0' }}>
                {relWin ? `~${relWin.avgPm25} µg/m³` : '—'}
              </div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                {relWin
                  ? `${String(relWin.startHour).padStart(2, '0')}:00–${String(
                      relWin.endHour
                    ).padStart(2, '0')}:00 (−${relWin.relativeDropPct}%)`
                  : t.twin.unsupportedReasons.no_meaningful_spread}
              </div>
            </div>
          </div>

          <details style={{ fontSize: '0.8rem', fontWeight: 600 }}>
            <summary style={{ cursor: 'pointer', fontWeight: 800 }}>
              {t.conditions.coverageLabel}
            </summary>
            <p style={{ margin: '6px 0 4px', fontWeight: 700 }}>{t.conditions.noAqiMyth}</p>
            <p style={{ margin: '0 0 4px' }}>{t.conditions.forecastCardNote}</p>
            <p style={{ margin: '0 0 4px' }}>
              {t.conditions.otherPollutants}: PM₁₀{' '}
              {formatHourRange(forecast.todayHours.map((h) => h.pm10))} · NO₂{' '}
              {formatHourRange(forecast.todayHours.map((h) => h.no2))} · O₃{' '}
              {formatHourRange(forecast.todayHours.map((h) => h.o3))}
            </p>
            <p style={{ margin: 0 }}>{forecast.modelCoverageNote}</p>
          </details>
        </>
      ) : (
        <p style={{ margin: '8px 0', color: '#6b0b1a', fontWeight: 700 }}>
          {forecast?.reasonIfUnavailable || t.conditions.errorTitle}
        </p>
      )}
    </SpotlightCard>
  );
};
