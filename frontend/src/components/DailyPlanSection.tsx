import React, { useState } from 'react';
import {
  Bot,
  Check,
  CheckCircle2,
  HelpCircle,
  Home,
  Leaf,
  RefreshCw,
  Shield,
  Sun,
} from 'lucide-react';
import type {
  AiPersonalizationResult,
  Language,
  RecommendationCard,
  RecommendationGroup,
  VettedActionId,
} from '../types/air';
import type { TranslationDict } from '../i18n/en';
import { VETTED_ACTIONS } from '../data/vettedActions';
import { loadDoneTodayIds, saveDoneTodayIds } from '../services/storage';
import { SpotlightCard } from './ReactBitsPrimitives';
import { PictorialBadge } from './LaymanPictorials';

interface DailyPlanSectionProps {
  t: TranslationDict;
  language: Language;
  cards: RecommendationCard[];
  dismissedCount: number;
  onDismissCard: (id: VettedActionId) => void;
  onRestoreDismissed: () => void;
  aiConsent: boolean;
  onToggleAiConsent: (next: boolean) => void;
  aiResult: AiPersonalizationResult;
  aiLoading: boolean;
  onRequestAi: () => void;
  reduceMotion: boolean;
}

const GROUP_ORDER: RecommendationGroup[] = [
  'plan_outdoors',
  'improve_indoor',
  'reduce_emissions',
];

export const DailyPlanSection: React.FC<DailyPlanSectionProps> = ({
  t,
  language,
  cards,
  dismissedCount,
  onDismissCard,
  onRestoreDismissed,
  aiConsent,
  onToggleAiConsent,
  aiResult,
  aiLoading,
  onRequestAi,
  reduceMotion,
}) => {
  const [expandedWhy, setExpandedWhy] = useState<Record<string, boolean>>({});
  const [showAllOptions, setShowAllOptions] = useState(false);
  const [doneIds, setDoneIds] = useState<VettedActionId[]>(() => loadDoneTodayIds());

  const toggleDone = (id: VettedActionId) => {
    setDoneIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveDoneTodayIds(next);
      return next;
    });
  };

  const primaryIds = GROUP_ORDER.map((g) => cards.find((c) => c.group === g)?.id).filter(
    (id): id is VettedActionId => Boolean(id)
  );
  const donePrimaryCount = primaryIds.filter((id) => doneIds.includes(id)).length;
  const allPrimaryDone = primaryIds.length > 0 && donePrimaryCount === primaryIds.length;

  const groupVariant = (g: RecommendationGroup): 'blue' | 'pink' | 'lavender' =>
    g === 'plan_outdoors' ? 'blue' : g === 'improve_indoor' ? 'pink' : 'lavender';

  const GroupIcon = ({ group }: { group: RecommendationGroup }) => {
    if (group === 'plan_outdoors') return <Sun size={16} aria-hidden="true" />;
    if (group === 'improve_indoor') return <Home size={16} aria-hidden="true" />;
    return <Leaf size={16} aria-hidden="true" />;
  };

  return (
    <section id="daily-plan" className="bw-section">
      <div className="container">
        <div className="bw-section-header">
          <div>
            <span className="bw-pill bw-pill-cyan">{t.plan.eyebrow}</span>
            <h2 className="bw-section-title">{t.plan.title}</h2>
            <p className="bw-section-desc">{t.plan.subtitle}</p>
          </div>

          <div className="bw-no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            {primaryIds.length > 0 && (
              <span
                className={allPrimaryDone ? 'bw-pill bw-pill-yellow' : 'bw-pill bw-pill-cyan'}
                aria-live="polite"
              >
                <Check size={14} aria-hidden="true" />
                <span>
                  {allPrimaryDone
                    ? t.plan.doneAllCelebration
                    : `${donePrimaryCount}/${primaryIds.length} ${t.plan.doneProgressLabel}`}
                </span>
              </span>
            )}
            <button
              type="button"
              className="bw-btn-secondary"
              aria-pressed={showAllOptions}
              onClick={() => setShowAllOptions((prev) => !prev)}
            >
              {showAllOptions ? t.plan.showTop3Btn : t.plan.showSecondaryBtn}
            </button>
            {dismissedCount > 0 && (
              <button
                type="button"
                className="bw-btn-secondary"
                onClick={onRestoreDismissed}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>
                  {t.plan.restoreAlternativesBtn} ({dismissedCount})
                </span>
              </button>
            )}
          </div>
        </div>

        {/* AI Opt-In & Explicit Mode Banner */}
        <SpotlightCard variant="white" reduceMotion={reduceMotion} className="bw-no-print">
          <div className="bw-card-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bot size={18} color="#2563eb" aria-hidden="true" />
              <strong>{t.plan.aiPanel.title}</strong>
            </div>
            <span
              className={
                aiResult.mode === 'ai_personalized'
                  ? 'bw-pill bw-pill-cyan'
                  : 'bw-pill bw-pill-yellow'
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
              <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                {aiResult.summaryNote}
              </span>
            )}
          </div>
        </SpotlightCard>

        {/* Three Balanced Pillars Side-by-Side */}
        <div className="bw-card-grid-3" style={{ marginTop: 18 }}>
          {GROUP_ORDER.map((group) => {
            const allGroupCards = cards.filter((c) => c.group === group);
            const visibleCards = showAllOptions ? allGroupCards : allGroupCards.slice(0, 1);

            return (
              <div key={group} className="bw-plan-pillar">
                <h3 className="bw-plan-pillar-title">
                  <GroupIcon group={group} />
                  <span>{t.plan.groups[group]}</span>
                </h3>

                {visibleCards.map((card) => {
                  const def = VETTED_ACTIONS[card.id];
                  const isExpanded = Boolean(expandedWhy[card.id]);
                  const isDone = doneIds.includes(card.id);
                  const aiNote =
                    aiResult.mode === 'ai_personalized'
                      ? aiResult.cardNotes[card.id]
                      : undefined;

                  return (
                    <SpotlightCard
                      key={card.id}
                      variant={groupVariant(group)}
                      reduceMotion={reduceMotion}
                      className={isDone ? 'bw-plan-card--done' : ''}
                    >
                      <div className="bw-card-head">
                        <span className="bw-pill bw-pill-yellow">
                          #{card.priority} · {t.plan.groups[group]}
                        </span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800 }}>
                          {def.effortOrCost[language]}
                        </span>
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
                        {!aiNote && (
                          <p style={{ margin: 0, fontWeight: 600 }}>{def.whatToDo[language]}</p>
                        )}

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
                            <Shield
                              size={13}
                              style={{ display: 'inline', marginRight: 5 }}
                              aria-hidden="true"
                            />
                            <strong>{t.plan.fields.limitation}:</strong>{' '}
                            {def.limitation[language]}
                          </div>
                        </details>

                        <div className="bw-plan-actions bw-no-print">
                          <button
                            type="button"
                            className={`bw-btn-secondary ${isDone ? 'bw-done-btn--active' : ''}`}
                            aria-pressed={isDone}
                            onClick={() => toggleDone(card.id)}
                            style={{ fontSize: '0.77rem', padding: '6px 10px' }}
                          >
                            <Check size={13} aria-hidden="true" />
                            <span>{isDone ? t.plan.doneActiveBtn : t.plan.doneBtn}</span>
                          </button>

                          <button
                            type="button"
                            className="bw-btn-secondary"
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setExpandedWhy((prev) => ({
                                ...prev,
                                [card.id]: !prev[card.id],
                              }))
                            }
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
                })}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
