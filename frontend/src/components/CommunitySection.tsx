import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Printer, Users } from 'lucide-react';
import type {
  AirQualityBundle,
  Language,
  RecommendationCard,
  TwinTradeoffSummary,
} from '../types/air';
import type { TranslationDict } from '../i18n/en';
import { VETTED_ACTIONS } from '../data/vettedActions';
import { SpotlightCard } from './ReactBitsPrimitives';
import { PictorialBadge, type PictorialKind } from './LaymanPictorials';

const COMMUNITY_ICONS: PictorialKind[] = [
  'community_no_idle',
  'community_wet_sweep',
  'community_carpool',
];

interface CommunitySectionProps {
  t: TranslationDict;
  language: Language;
  bundle: AirQualityBundle | null;
  tradeoffs: TwinTradeoffSummary;
  cards: RecommendationCard[];
  reduceMotion: boolean;
}

/** Renders the privacy-safe WhatsApp/print family share ticket and neighborhood action cards. */
export const CommunitySection: React.FC<CommunitySectionProps> = ({
  t,
  language,
  bundle,
  tradeoffs,
  cards,
  reduceMotion,
}) => {
  const [includeCity, setIncludeCity] = useState(false);
  const [copied, setCopied] = useState(false);

  const buildShareText = (): string => {
    const lines: string[] = [];
    lines.push(
      language === 'hi'
        ? 'BreatheWise घरेलू दैनिक वायु योजना (व्यक्तिगत विवरण रहित):'
        : 'BreatheWise Household Air Plan (privacy-safe summary):'
    );
    if (includeCity && bundle?.location.name) {
      lines.push(
        language === 'hi'
          ? `• शहर: ${bundle.location.name}`
          : `• City: ${bundle.location.name}`
      );
    }
    if (tradeoffs.relativeWindow) {
      const rw = tradeoffs.relativeWindow;
      lines.push(
        language === 'hi'
          ? `• अपेक्षाकृत कम अनुमान अवधि: ${String(rw.startHour).padStart(
              2,
              '0'
            )}:00–${String(rw.endHour).padStart(2, '0')}:00 (~${rw.avgPm25} µg/m³ PM2.5, अनुमान)`
          : `• Lower modeled window: ${String(rw.startHour).padStart(
              2,
              '0'
            )}:00–${String(rw.endHour).padStart(2, '0')}:00 (~${
              rw.avgPm25
            } µg/m³ PM2.5 forecast)`
      );
    }
    for (const c of cards.slice(0, 3)) {
      lines.push(`• ${VETTED_ACTIONS[c.id].title[language]}`);
    }
    lines.push(
      language === 'hi'
        ? 'नोट: यह स्थानीय पूर्वानुमान पर आधारित समय योजना है, मेडिकल सलाह नहीं।'
        : 'Note: Informational timing & low-emission plan, not medical advice.'
    );
    return lines.join('\n');
  };

  const shareText = buildShareText();

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback: leave text visibly selected inside the preview box on restricted clipboard hosts
      setCopied(false);
    }
  };

  return (
    <section id="community" className="bw-section-subtle">
      <div className="container">
        <div className="bw-section-header">
          <div>
            <span className="bw-pill bw-pill-blue">{t.community.eyebrow}</span>
            <h2 className="bw-section-title">{t.community.title}</h2>
            <p className="bw-section-desc">{t.community.subtitle}</p>
          </div>
        </div>

        <div className="bw-card-grid-2">
          <SpotlightCard variant="blue" reduceMotion={reduceMotion}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.88rem',
                fontWeight: 600,
                marginBottom: 12,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={includeCity}
                onChange={(e) => setIncludeCity(e.target.checked)}
              />
              <span>{t.community.includeCityLabel}</span>
            </label>

            <div className="bw-ticket-preview">
              <img
                src="/forlightmode.svg"
                alt={t.brandWordmark}
                width={116}
                height={29}
                style={{ marginBottom: 8 }}
              />
              <pre
                style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'inherit',
                }}
              >
                {shareText}
              </pre>
            </div>

            <div className="bw-no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button type="button" className="bw-cta-btn" onClick={handleCopy}>
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                <span>{copied ? t.community.copiedBtn : t.community.copyBtn}</span>
              </button>
              <button
                type="button"
                className="bw-btn-secondary"
                onClick={() => window.print()}
              >
                <Printer size={15} aria-hidden="true" />
                <span>{t.community.printBtn}</span>
              </button>
            </div>
          </SpotlightCard>

          <SpotlightCard variant="pink" reduceMotion={reduceMotion}>
            <h3
              className="bw-card-title"
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            >
              <Users size={17} aria-hidden="true" />
              <span>{t.community.actionsHeading}</span>
            </h3>
            <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
              {t.community.communityActions.map((item, idx) => (
                <div key={idx} className="bw-community-item">
                  <PictorialBadge
                    kind={COMMUNITY_ICONS[idx] ?? 'community_carpool'}
                    size="sm"
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: 4 }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: '#3b404e' }}>{item.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
};

/** Displays source attribution links for CPCB National AQI and Open-Meteo documentation. */
export const Footer: React.FC<{ t: TranslationDict }> = ({ t }) => (
  <footer className="bw-footer">
    <div className="container">
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 16,
          alignItems: 'center',
        }}
      >
        <div style={{ maxWidth: '62ch' }}>
          <img
            src="/fordarkmode.svg"
            alt={t.footer.title}
            width={132}
            height={33}
            style={{ marginBottom: 8 }}
          />
          <p style={{ margin: 0, fontSize: '0.85rem' }}>{t.footer.desc}</p>
        </div>
        <div style={{ display: 'grid', gap: 6, fontSize: '0.84rem' }}>
          <a
            href="https://www.cpcb.nic.in/displaypdf.php?id=bmF0aW9uYWwtYWlyLXF1YWxpdHktaW5kZXgvQWJvdXRfQVFJLnBkZg"
            target="_blank"
            rel="noreferrer"
          >
            {t.footer.cpcbLink} <ExternalLink size={12} style={{ display: 'inline' }} />
          </a>
          <a
            href="https://open-meteo.com/en/docs/air-quality-api"
            target="_blank"
            rel="noreferrer"
          >
            {t.footer.openMeteoLink} <ExternalLink size={12} style={{ display: 'inline' }} />
          </a>
        </div>
      </div>
    </div>
  </footer>
);
