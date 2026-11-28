import React from 'react';
import { Bot } from 'lucide-react';
import type { AiPersonalizationResult } from '../../types/air';
import type { TranslationDict } from '../../i18n/en';
import { SpotlightCard } from '../ReactBitsPrimitives';

interface AiPersonalizationBannerProps {
  t: TranslationDict;
  aiConsent: boolean;
  onToggleAiConsent: (next: boolean) => void;
  aiResult: AiPersonalizationResult;
  aiLoading: boolean;
  onRequestAi: () => void;
  reduceMotion: boolean;
}

/**
 * Displays device-only consent status, rule-engine vs. live Gemini mode badge,
 * and opt-in personalization trigger without altering deterministic action cards.
 */
export const AiPersonalizationBanner: React.FC<AiPersonalizationBannerProps> = ({
  t,
  aiConsent,
  onToggleAiConsent,
  aiResult,
  aiLoading,
  onRequestAi,
  reduceMotion,
}) => (
  <SpotlightCard variant="white" reduceMotion={reduceMotion} className="bw-no-print">
    <div className="bw-card-head">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Bot size={18} color="#2563eb" aria-hidden="true" />
        <strong>{t.plan.aiPanel.title}</strong>
      </div>
      <span
        className={
          aiResult.mode === 'ai_personalized' ? 'bw-pill bw-pill-cyan' : 'bw-pill bw-pill-yellow'
        }
      >
        {aiResult.mode === 'ai_personalized'
          ? `${t.plan.aiPanel.aiActiveBadge} · ${aiResult.providerLabel}`
          : t.plan.aiPanel.ruleActiveBadge}
      </span>
    </div>

    <label
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        cursor: 'pointer',
        fontSize: '0.86rem',
      }}
    >
      <input
        type="checkbox"
        checked={aiConsent}
        onChange={(e) => onToggleAiConsent(e.target.checked)}
        style={{ marginTop: 4 }}
      />
      <span>{t.plan.aiPanel.consentCheckbox}</span>
    </label>

    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
        marginTop: 10,
      }}
    >
      <button
        type="button"
        className="bw-cta-btn"
        onClick={onRequestAi}
        disabled={!aiConsent || aiLoading}
        style={{ padding: '8px 16px', fontSize: '0.84rem' }}
      >
        {aiLoading ? t.plan.aiPanel.loadingAi : t.plan.aiPanel.refreshAiBtn}
      </button>
      {!aiConsent ? (
        <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>
          {t.plan.aiPanel.noConsentNote}
        </span>
      ) : aiResult.mode === 'rule_based_fallback' && aiResult.fallbackReason ? (
        <div
          role="status"
          className="bw-banner bw-banner-warn"
          style={{ margin: 0, padding: '6px 11px', fontSize: '0.82rem' }}
        >
          <span>
            <strong>{t.plan.aiPanel.fallbackNotice}</strong> {aiResult.fallbackReason}
          </span>
        </div>
      ) : (
        <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{aiResult.summaryNote}</span>
      )}
    </div>
  </SpotlightCard>
);
