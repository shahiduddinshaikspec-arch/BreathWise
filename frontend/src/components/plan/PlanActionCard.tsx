import React from 'react';
import { Check, CheckCircle2, HelpCircle, Shield } from 'lucide-react';
import type {
  Language,
  RecommendationCard,
  RecommendationGroup,
  VettedActionId,
} from '../../types/air';
import type { TranslationDict } from '../../i18n/en';
import { VETTED_ACTIONS } from '../../data/vettedActions';
import { SpotlightCard } from '../ReactBitsPrimitives';
import { PictorialBadge } from '../LaymanPictorials';

interface PlanActionCardProps {
  t: TranslationDict;
  language: Language;
  card: RecommendationCard;
  groupVariant: 'blue' | 'pink' | 'lavender';
  groupLabel: string;
  isDone: boolean;
  isExpanded: boolean;
  aiNote?: string;
  reduceMotion: boolean;
  onToggleDone: (id: VettedActionId) => void;
  onToggleWhy: (id: VettedActionId) => void;
  onDismissCard: (id: VettedActionId) => void;
}

export function getGroupVariant(group: RecommendationGroup): 'blue' | 'pink' | 'lavender' {
  if (group === 'plan_outdoors') return 'blue';
  if (group === 'improve_indoor') return 'pink';
  return 'lavender';
}

/** Renders one actionable Daily Plan card with layman hook, habit checkoff, and citations. */
export const PlanActionCard: React.FC<PlanActionCardProps> = ({
  t,
  language,
  card,
  groupVariant,
  groupLabel,
  isDone,
  isExpanded,
  aiNote,
  reduceMotion,
  onToggleDone,
  onToggleWhy,
  onDismissCard,
}) => {
  const def = VETTED_ACTIONS[card.id];

  return (
    <SpotlightCard
      variant={groupVariant}
      reduceMotion={reduceMotion}
      className={isDone ? 'bw-plan-card--done' : ''}
    >
      <div className="bw-card-head">
        <span className="bw-pill bw-pill-yellow">
          #{card.priority} · {groupLabel}
        </span>
        <span style={{ fontSize: '0.75rem', fontWeight: 800 }}>{def.effortOrCost[language]}</span>
      </div>

      <div className="bw-action-hero-row">
        <PictorialBadge kind={card.id} size="sm" />
        <h4 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, lineHeight: 1.25 }}>
          {def.title[language]}
        </h4>
      </div>

      <p className="bw-action-hook">💡 {def.laymanHook[language]}</p>

      {aiNote ? (
        <div
          style={{
            background: '#ffffff',
            border: '2px solid #2563eb',
            borderRadius: 10,
            padding: '8px 10px',
            fontSize: '0.86rem',
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          <CheckCircle2
            size={14}
            style={{ display: 'inline', marginRight: 6 }}
            color="#2563eb"
            aria-hidden="true"
          />
          {aiNote}
        </div>
      ) : null}

      <div className="bw-plan-card-body">
        {!aiNote && <p style={{ margin: 0, fontWeight: 600 }}>{def.whatToDo[language]}</p>}

        <div className="bw-plan-meta-chips">
          <span className="bw-plan-meta-chip">
            <strong>{t.plan.fields.when}:</strong> {def.whenToDo[language]}
          </span>
        </div>

        <details className="bw-plan-limit-box">
          <summary style={{ cursor: 'pointer', fontWeight: 800 }}>
            {t.plan.fields.scienceToggle}
          </summary>
          {aiNote && (
            <div style={{ marginTop: 6 }}>
              <strong>{t.plan.fields.what}:</strong> {def.whatToDo[language]}
            </div>
          )}
          <div style={{ marginTop: 6 }}>
            <strong>{t.plan.fields.whyHelps}:</strong> {def.whyItHelps[language]}
          </div>
          <div style={{ marginTop: 4 }}>
            <strong>{t.plan.fields.source}:</strong> {def.sourceLabel[language]}
          </div>
          <div style={{ marginTop: 4 }}>
            <Shield size={13} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
            <strong>{t.plan.fields.limitation}:</strong> {def.limitation[language]}
          </div>
        </details>

        <div className="bw-plan-actions bw-no-print">
          <button
            type="button"
            className={`bw-btn-secondary ${isDone ? 'bw-done-btn--active' : ''}`}
            aria-pressed={isDone}
            onClick={() => onToggleDone(card.id)}
            style={{ fontSize: '0.77rem', padding: '6px 10px' }}
          >
            <Check size={13} aria-hidden="true" />
            <span>{isDone ? t.plan.doneActiveBtn : t.plan.doneBtn}</span>
          </button>

          <button
            type="button"
            className="bw-btn-secondary"
            aria-expanded={isExpanded}
            onClick={() => onToggleWhy(card.id)}
            style={{ fontSize: '0.77rem', padding: '6px 10px' }}
          >
            <HelpCircle size={13} aria-hidden="true" />
            <span>{t.plan.whyBtn}</span>
          </button>

          <button
            type="button"
            className="bw-btn-secondary"
            onClick={() => onDismissCard(card.id)}
            style={{ fontSize: '0.77rem', padding: '6px 10px' }}
          >
            <span>{t.plan.doesntWorkBtn}</span>
          </button>
        </div>

        {isExpanded && (
          <div
            style={{
              padding: 9,
              borderRadius: 10,
              background: '#ffffff',
              border: '2px solid #121318',
              fontSize: '0.82rem',
            }}
          >
            {def.whyThisRecommendation[language]}
          </div>
        )}
      </div>
    </SpotlightCard>
  );
};
