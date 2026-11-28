import React from 'react';
import { Clock, RefreshCw } from 'lucide-react';
import type { AirQualityBundle, CityLocation, Language } from '../types/air';
import type { TranslationDict } from '../i18n/en';
import { detectRelativeWindow } from '../utils/twinCalculations';
import { getAirVibeSummary } from '../utils/laymanTranslator';
import { getCurrentIstHour, isNightHour } from '../utils/timeHelpers';
import { PlainEnglishVibeStrip } from './summary/PlainEnglishVibeStrip';
import { CpcbOfficialCard } from './summary/CpcbOfficialCard';
import { HourlyForecastCard } from './summary/HourlyForecastCard';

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

/** Displays plain-language air vibes alongside official CPCB station and Open-Meteo cards. */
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

  const validHours = forecast?.available
    ? forecast.todayHours.filter((h) => h.pm25 !== null)
    : [];
  const peakHour =
    validHours.length > 0
      ? validHours.reduce((a, b) => ((b.pm25 ?? -1) > (a.pm25 ?? -1) ? b : a))
      : null;
  const relWin =
    forecast?.available && !forecast.isStale
      ? detectRelativeWindow(forecast.todayHours).window
      : null;

  const isNightIst = isNightHour(getCurrentIstHour());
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
              <PlainEnglishVibeStrip
                t={t}
                vibe={vibe}
                relWin={relWin}
                peakHour={peakHour}
                isNightIst={isNightIst}
              />
            )}

            <div className="bw-card-grid-2">
              <CpcbOfficialCard
                t={t}
                language={language}
                cpcb={cpcb}
                formattedTimestamp={
                  cpcb?.lastUpdateIso
                    ? formatLocalTimestamp(cpcb.lastUpdateIso, language)
                    : '—'
                }
                reduceMotion={reduceMotion}
              />

              <HourlyForecastCard
                t={t}
                language={language}
                forecast={forecast}
                peakHour={peakHour}
                relWin={relWin}
                formattedTimestamp={
                  forecast?.generatedAtIso
                    ? formatLocalTimestamp(forecast.generatedAtIso, language)
                    : '—'
                }
                isNightIst={isNightIst}
                reduceMotion={reduceMotion}
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
};
