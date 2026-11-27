import { describe, expect, it } from 'vitest';
import { selectRecommendations } from '../src/rules/recommendationEngine';
import type { HouseholdProfile, TwinTradeoffSummary } from '../src/types/air';

const BASE_TRADEOFFS: TwinTradeoffSummary = {
  comparisonSupported: true,
  relativeWindow: {
    startHour: 13,
    endHour: 15,
    avgPm25: 80,
    peakStartHour: 19,
    peakEndHour: 21,
    peakAvgPm25: 190,
    relativeDropPct: 58,
  },
  outdoorMinutesMovedAwayFromPeak: 45,
  usualPeakMinutes: 45,
  suggestedPeakMinutes: 0,
  usualAvgPm25DuringActivities: 185,
  suggestedAvgPm25DuringActivities: 80,
  travelTimeDeltaMinutes: 5,
  estimatedCostDeltaInr: -32,
  emissionsDeltaGramsCo2: -400,
  emissionsDirection: 'lower',
  changedActivitiesCount: 1,
  assumptions: [],
};

describe('Frontend recommendation engine boundaries', () => {
  it('prioritizes zero-cost indoor options when user has no purifier and prefers low-cost mode', () => {
    const profile: HouseholdProfile = {
      configured: true,
      skipped: false,
      activities: [],
      availableTravelModes: ['walk', 'transit'],
      equipment: { hasAirPurifier: false, hasAirConditioner: false, lowCostOnly: true },
      sensitiveMember: true,
    };

    const plan = selectRecommendations(null, profile, BASE_TRADEOFFS);
    const indoorIds = plan.cards
      .filter((c) => c.group === 'improve_indoor')
      .map((c) => c.id);

    expect(indoorIds).toContain('seal_drafts_peak_hours_ventilate_lower');
    expect(indoorIds).toContain('wet_mop_no_incense_exhaust_cooking');
    expect(indoorIds).not.toContain('run_hepa_purifier_or_diy_fan_filter');
  });

  it('replaces dismissed card with an alternative when user clicks "This doesn’t work for me"', () => {
    const profile: HouseholdProfile = {
      configured: true,
      skipped: false,
      activities: [
        {
          id: 'w',
          label: 'Walk',
          kind: 'exercise',
          startMinutes: 420,
          durationMinutes: 30,
          travelMode: 'walk',
          distanceKm: 0,
          flexibleTiming: true,
        },
      ],
      availableTravelModes: ['walk'],
      equipment: { hasAirPurifier: false, hasAirConditioner: false, lowCostOnly: false },
      sensitiveMember: false,
    };

    const initial = selectRecommendations(null, profile, BASE_TRADEOFFS);
    const firstOutdoor = initial.cards.find((c) => c.group === 'plan_outdoors')!.id;

    const afterDismiss = selectRecommendations(
      null,
      profile,
      BASE_TRADEOFFS,
      new Set([firstOutdoor])
    );
    const nextOutdoorIds = afterDismiss.cards
      .filter((c) => c.group === 'plan_outdoors')
      .map((c) => c.id);
    expect(nextOutdoorIds).not.toContain(firstOutdoor);
    expect(nextOutdoorIds.length).toBeGreaterThan(0);
  });
});
