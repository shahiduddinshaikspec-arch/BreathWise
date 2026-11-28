import React from 'react';
import { Activity, Info } from 'lucide-react';
import type { CpcbOfficialReading, Language } from '../../types/air';
import type { TranslationDict } from '../../i18n/en';
import { CPCB_CATEGORIES, getCpcbCategory } from '../../data/cpcbReference';
import { CPCB_LAYMAN_HINTS } from '../../utils/laymanTranslator';
import { SpotlightCard } from '../ReactBitsPrimitives';

interface CpcbOfficialCardProps {
  t: TranslationDict;
  language: Language;
  cpcb: CpcbOfficialReading | null | undefined;
  formattedTimestamp: string;
  reduceMotion: boolean;
}

/** Displays Official CPCB National AQI readings separately from modeled forecasts. */
export const CpcbOfficialCard: React.FC<CpcbOfficialCardProps> = ({
  t,
  language,
  cpcb,
  formattedTimestamp,
  reduceMotion,
}) => {
  const cpcbCat =
    cpcb?.available && cpcb.aqiValue !== null ? getCpcbCategory(cpcb.aqiValue) : null;

  return (
    <SpotlightCard variant="pink" reduceMotion={reduceMotion}>
      <div className="bw-card-head">
        <span className={cpcb?.available ? 'bw-pill bw-pill-pink' : 'bw-pill bw-pill-neutral'}>
          {cpcb?.available
            ? t.conditions.sourceMeasuredBadge
            : t.conditions.sourceUnavailableBadge}
        </span>
        {cpcb?.available && cpcb.lastUpdateIso && (
          <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>{formattedTimestamp}</span>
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
              style={{ background: cpcbCat.badgeBg, color: cpcbCat.badgeColor }}
            >
              <Activity size={14} aria-hidden="true" />
              {language === 'hi' ? cpcbCat.labelHi : cpcbCat.labelEn}
            </span>
          </div>

          <p style={{ margin: '0 0 6px', fontWeight: 700, fontSize: '0.9rem' }}>
            {language === 'hi' ? cpcbCat.healthStatementHi : cpcbCat.healthStatementEn}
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
  );
};
