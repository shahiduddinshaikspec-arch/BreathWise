import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  CloudSun,
  Info,
  MoonStar,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type { AirQualityBundle, CityLocation, Language } from '../types/air';
import type { TranslationDict } from '../i18n/en';
import {
  CPCB_CATEGORIES,
  classifyModeledPm25,
  getCpcbCategory,
} from '../data/cpcbReference';
import { detectRelativeWindow } from '../utils/twinCalculations';
import { CPCB_LAYMAN_HINTS, getAirVibeSummary } from '../utils/laymanTranslator';
import { SpotlightCard } from './ReactBitsPrimitives';
import { PictorialBadge } from './LaymanPictorials';

interface AirQualitySummaryProps {
  t: TranslationDict;
  language: Language;
  bundle: AirQualityBundle | null;
  loading: boolean;
  errorMessage: string | null;
  cachedAlternateCity?: CityLocation;
  onSwitchToCachedCity?: (city: CityLocation) => void;
  onRetry: () => void;
  reduceMotion: boolean;
}

function formatLocalTimestamp(iso: string, language: Language): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

function formatHourRange(values: Array<number | null>): string {
  const valid = values.filter((v): v is number => v !== null);
  if (valid.length === 0) return '—';
  const min = Math.round(Math.min(...valid));
  const max = Math.round(Math.max(...valid));
  return min === max ? `${min} µg/m³` : `${min}–${max} µg/m³`;
}

function isCurrentIstNight(): boolean {
  const istHourStr = new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).format(new Date());
  const hr = Number.parseInt(istHourStr, 10);
  if (Number.isNaN(hr)) return false;
  return hr < 6 || hr >= 18;
}

export const AirQualitySummary: React.FC<AirQualitySummaryProps> = ({
  t,
  language,
  bundle,
  loading,
  errorMessage,
  cachedAlternateCity,
  onSwitchToCachedCity,
  onRetry,
  reduceMotion,
}) => {
  const cpcb = bundle?.cpcb;
  const forecast = bundle?.forecast;
  const cpcbCat =
    cpcb?.available && cpcb.aqiValue !== null ? getCpcbCategory(cpcb.aqiValue) : null;

  const validHours =
    forecast?.available ? forecast.todayHours.filter((h) => h.pm25 !== null) : [];
  const peakHour =
    validHours.length > 0
      ? validHours.reduce((a, b) => ((b.pm25 ?? -1) > (a.pm25 ?? -1) ? b : a))
      : null;
  const relWin =
    forecast?.available && !forecast.isStale
      ? detectRelativeWindow(forecast.todayHours).window
      : null;

  const peakLevel =
    peakHour && peakHour.pm25 !== null ? classifyModeledPm25(peakHour.pm25) : null;
  const isNightIst = isCurrentIstNight();
  const vibe = getAirVibeSummary(
    peakHour?.pm25 ?? null,
    relWin,
    bundle?.location.name ?? '',
    language
  );

  return (
    <section id="conditions" className="bw-section">
      <div className="container">
        <div className="bw-section-header">
          <div>
            <span className="bw-pill bw-pill-yellow">{t.conditions.eyebrow}</span>
            <h2 className="bw-section-title">{t.conditions.title}</h2>
            <p className="bw-section-desc">{t.conditions.subtitle}</p>
          </div>
          {bundle && (
            <button
              type="button"
              className="bw-btn-secondary"
              onClick={onRetry}
              disabled={loading}
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>{t.conditions.retryButton}</span>
            </button>
          )}
        </div>

        {loading && (
          <div className="bw-banner bw-banner-info" role="status" aria-live="polite">
            <span>{t.conditions.loading}</span>
          </div>
        )}

        {bundle?.isCached && (
          <div className="bw-banner bw-banner-warn" role="status">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={17} aria-hidden="true" />
                <span>
                  <strong>{t.conditions.cachedBanner}</strong>{' '}
                  {formatLocalTimestamp(bundle.fetchedAtIso, language)} IST
                </span>
              </div>
              {errorMessage && (
                <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                  {t.conditions.partialBannerTitle} {errorMessage}
                </span>
              )}
              {bundle.isStale && <span>{t.conditions.staleBanner}</span>}
            </div>
            <button type="button" className="bw-btn-secondary" onClick={onRetry}>
              {t.conditions.retryButton}
            </button>
          </div>
        )}

        {errorMessage && (!bundle || bundle.origin === 'unavailable') && (
          <div className="bw-banner bw-banner-error" role="alert">
            <div>
              <strong>{t.conditions.errorTitle}:</strong> {errorMessage}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {cachedAlternateCity && onSwitchToCachedCity && (
                <button
                  type="button"
                  className="bw-btn-secondary"
                  onClick={() => onSwitchToCachedCity(cachedAlternateCity)}
                >
                  {t.conditions.viewCachedCityBtn} {cachedAlternateCity.name}
                </button>
              )}
              <button type="button" className="bw-btn-secondary" onClick={onRetry}>
                {t.conditions.retryButton}
              </button>
            </div>
          </div>
        )}

        {bundle && (
          <>
            {forecast?.available && (
              <div className="bw-vibe-strip-wrap">
                <div className="bw-vibe-strip-head">
                  <h3 className="bw-vibe-strip-title">{t.conditions.laymanStripTitle}</h3>
                  {vibe.naaqsMultipleText && (
                    <span className="bw-pill bw-pill-yellow">{vibe.naaqsMultipleText}</span>
                  )}
                </div>

                <div className="bw-vibe-grid">
                  <div className="bw-vibe-card bw-vibe-card--pink">
                    <PictorialBadge kind="sky_vibe" tier={vibe.tier} size="md" isNight={isNightIst} />
                    <div>
                      <span className="bw-vibe-label">{t.conditions.panelSkyLabel}</span>
                      <div className="bw-vibe-headline">{vibe.moodTitle}</div>
                      <p className="bw-vibe-body">{vibe.skyMetaphor}</p>
                    </div>
                  </div>

                  <div className="bw-vibe-card bw-vibe-card--cyan">
                    <PictorialBadge kind="window_check" tier={vibe.tier} size="md" />
                    <div>
                      <span className="bw-vibe-label">{t.conditions.panelWindowLabel}</span>
                      <div className="bw-vibe-headline">
                        {relWin
                          ? `${String(relWin.startHour).padStart(2, '0')}:00–${String(
                              relWin.endHour
                            ).padStart(2, '0')}:00`
                          : t.conditions.panelWindowLabel}
                      </div>
                      <p className="bw-vibe-body">{vibe.windowVerdict}</p>
                    </div>
                  </div>

                  <div className="bw-vibe-card bw-vibe-card--yellow">
                    <PictorialBadge kind="golden_hour" tier={vibe.tier} size="md" />
                    <div>
                      <span className="bw-vibe-label">{t.conditions.panelGoldenLabel}</span>
                      <div className="bw-vibe-headline">
                        {relWin
                          ? `~${relWin.avgPm25} µg/m³ (−${relWin.relativeDropPct}%)`
                          : peakHour?.pm25 !== null && peakHour?.pm25 !== undefined
                            ? `Peak ~${peakHour.pm25} µg/m³`
                            : t.conditions.panelGoldenLabel}
                      </div>
                      <p className="bw-vibe-body">{vibe.bestMoveVerdict}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="bw-card-grid-2">
              {/* Official CPCB Card */}
              <SpotlightCard variant="pink" reduceMotion={reduceMotion}>
                <div className="bw-card-head">
                  <span
                    className={
                      cpcb?.available ? 'bw-pill bw-pill-pink' : 'bw-pill bw-pill-neutral'
                    }
                  >
                    {cpcb?.available
                      ? t.conditions.sourceMeasuredBadge
                      : t.conditions.sourceUnavailableBadge}
                  </span>
                  {cpcb?.available && cpcb.lastUpdateIso && (
                    <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                      {formatLocalTimestamp(cpcb.lastUpdateIso, language)}
                    </span>
                  )}
                </div>

                <h3 className="bw-card-title">{t.conditions.cpcbCardTitle}</h3>

                {cpcb?.available && cpcbCat && cpcb.aqiValue !== null ? (
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        flexWrap: 'wrap',
                        marginBottom: 8,
                      }}
                    >
                      <div style={{ fontSize: '2.2rem', fontWeight: 800, lineHeight: 1 }}>
                        {cpcb.aqiValue}
                      </div>
                      <span
                        className="bw-pill"
                        style={{
                          background: cpcbCat.badgeBg,
                          color: cpcbCat.badgeColor,
                        }}
                      >
                        <Activity size={14} aria-hidden="true" />
                        {language === 'hi' ? cpcbCat.labelHi : cpcbCat.labelEn}
                      </span>
                    </div>

                    <p style={{ margin: '0 0 6px', fontWeight: 700, fontSize: '0.9rem' }}>
                      {language === 'hi'
                        ? cpcbCat.healthStatementHi
                        : cpcbCat.healthStatementEn}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: '#373c49' }}>
                      <strong>{t.conditions.stationLabel}:</strong> {cpcb.stationName}
                      {cpcb.dominantPollutant
                        ? ` · ${t.conditions.dominantPollutant}: ${cpcb.dominantPollutant}`
                        : ''}
                    </p>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.88rem' }}>
                    <p style={{ margin: '0 0 8px' }}>
                      {cpcb?.available
                        ? t.conditions.cpcbInsufficient
                        : cpcb?.reasonIfUnavailable &&
                            !/not configured/i.test(cpcb.reasonIfUnavailable)
                          ? cpcb.reasonIfUnavailable
                          : t.conditions.cpcbNotConfigured}
                    </p>

                    {cpcb?.available && cpcb.measurements.length > 0 ? (
                      <ul style={{ margin: '6px 0', paddingLeft: 18 }}>
                        {cpcb.measurements.map((m) => (
                          <li key={m.pollutantId}>
                            {m.pollutantId}: {m.avg ?? '—'} {m.unit}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div>
                        <div style={{ fontSize: '0.76rem', fontWeight: 800 }}>
                          {t.conditions.cpcbReferenceTitle}
                        </div>
                        <div className="bw-cpcb-scale-grid">
                          {CPCB_CATEGORIES.map((cat) => (
                            <div
                              key={cat.key}
                              className="bw-cpcb-scale-item"
                              style={{ background: cat.badgeBg, color: cat.badgeColor }}
                            >
                              <span>
                                {language === 'hi' ? cat.labelHi : cat.labelEn}
                                <span className="bw-cpcb-hint">
                                  · {CPCB_LAYMAN_HINTS[cat.key]?.[language]}
                                </span>
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <p className="bw-card-foot">
                  <Info size={13} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
                  {t.conditions.streetCaveat}
                </p>
              </SpotlightCard>

              {/* Hourly Forecast Card */}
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
                    <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                      {formatLocalTimestamp(forecast.generatedAtIso, language)}
                    </span>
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
                            <span>
                              {language === 'hi' ? peakLevel.labelHi : peakLevel.labelEn}
                            </span>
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
            </div>
          </>
        )}
      </div>
    </section>
  );
};
