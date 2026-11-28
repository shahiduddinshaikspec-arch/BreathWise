import React, { useState } from 'react';
import { Check, Home, Leaf, RefreshCw, Sun } from 'lucide-react';
import type {
  AiPersonalizationResult,
  Language,
  RecommendationCard,
  RecommendationGroup,
  VettedActionId,
} from '../types/air';
import type { TranslationDict } from '../i18n/en';
import { loadDoneTodayIds, saveDoneTodayIds } from '../services/storage';
import { AiPersonalizationBanner } from './plan/AiPersonalizationBanner';
import { getGroupVariant, PlanActionCard } from './plan/PlanActionCard';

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

const GroupIcon: React.FC<{ group: RecommendationGroup }> = ({ group }) => {
  if (group === 'plan_outdoors') return <Sun size={16} aria-hidden="true" />;
  if (group === 'improve_indoor') return <Home size={16} aria-hidden="true" />;
  return <Leaf size={16} aria-hidden="true" />;
};

/** Renders the three-pillar household Daily Plan with habit progress and opt-in AI explanations. */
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

  const toggleWhy = (id: VettedActionId) => {
    setExpandedWhy((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const primaryIds = GROUP_ORDER.map((g) => cards.find((c) => c.group === g)?.id).filter(
    (id): id is VettedActionId => Boolean(id)
  );
  const donePrimaryCount = primaryIds.filter((id) => doneIds.includes(id)).length;
  const allPrimaryDone = primaryIds.length > 0 && donePrimaryCount === primaryIds.length;

  return (
    <section id="daily-plan" className="bw-section">
      <div className="container">
        <div className="bw-section-header">
          <div>
            <span className="bw-pill bw-pill-cyan">{t.plan.eyebrow}</span>
            <h2 className="bw-section-title">{t.plan.title}</h2>
            <p className="bw-section-desc">{t.plan.subtitle}</p>
          </div>

          <div
            className="bw-no-print"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}
          >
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
              <button type="button" className="bw-btn-secondary" onClick={onRestoreDismissed}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>
                  {t.plan.restoreAlternativesBtn} ({dismissedCount})
                </span>
              </button>
            )}
          </div>
        </div>

        <AiPersonalizationBanner
          t={t}
          aiConsent={aiConsent}
          onToggleAiConsent={onToggleAiConsent}
          aiResult={aiResult}
          aiLoading={aiLoading}
          onRequestAi={onRequestAi}
          reduceMotion={reduceMotion}
        />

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

                {visibleCards.map((card) => (
                  <PlanActionCard
                    key={card.id}
                    t={t}
                    language={language}
                    card={card}
                    groupVariant={getGroupVariant(group)}
                    groupLabel={t.plan.groups[group]}
                    isDone={doneIds.includes(card.id)}
                    isExpanded={Boolean(expandedWhy[card.id])}
                    aiNote={
                      aiResult.mode === 'ai_personalized' ? aiResult.cardNotes[card.id] : undefined
                    }
                    reduceMotion={reduceMotion}
                    onToggleDone={toggleDone}
                    onToggleWhy={toggleWhy}
                    onDismissCard={onDismissCard}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
