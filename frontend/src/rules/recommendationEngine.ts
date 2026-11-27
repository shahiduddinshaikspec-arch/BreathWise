import type {
  AirQualityBundle,
  HouseholdProfile,
  RecommendationCard,
  TwinTradeoffSummary,
  VettedActionId,
} from '../types/air';
import { VETTED_ACTIONS } from '../data/vettedActions';

export interface PlanSelectionResult {
  cards: RecommendationCard[];
  ruleRationale: string[];
}

/**
 * Deterministic, documented recommendation engine.
 * Always produces safe, practical actions across 3 groups (Plan Outdoors, Improve Indoor Air,
 * Reduce Emissions), honoring budget constraints, missing equipment, and sensitivity settings.
 */
export function selectRecommendations(
  bundle: AirQualityBundle | null,
  profile: HouseholdProfile,
  tradeoffs: TwinTradeoffSummary,
  dismissedIds: Set<VettedActionId> = new Set()
): PlanSelectionResult {
  const rationale: string[] = [];

  const validHours =
    bundle?.forecast.available && !bundle.forecast.isStale
      ? bundle.forecast.todayHours.filter((h) => h.pm25 !== null)
      : [];
  const peakPm25 =
    validHours.length > 0 ? Math.max(...validHours.map((h) => h.pm25 ?? 0)) : null;

  const hasFlexibleOutdoor = profile.activities.some(
    (a) =>
      a.flexibleTiming &&
      (a.kind === 'exercise' || a.kind === 'errands' || a.kind === 'outdoor_work' || a.kind === 'other')
  );

  // 1. Plan Outdoors priority
  const outdoorOrder: VettedActionId[] = [];
  if (tradeoffs.relativeWindow && hasFlexibleOutdoor) {
    outdoorOrder.push('shift_flexible_outdoor_window');
    rationale.push(
      `Outdoor rule: Flexible activities can shift to ${String(tradeoffs.relativeWindow.startHour).padStart(2, '0')}:00–${String(tradeoffs.relativeWindow.endHour).padStart(2, '0')}:00.`
    );
  }
  if (profile.sensitiveMember || !hasFlexibleOutdoor || (peakPm25 !== null && peakPm25 > 120)) {
    outdoorOrder.push('keep_essential_schedule_reduce_exertion');
    rationale.push(
      'Outdoor rule: Added exertion pacing for fixed schedules, sensitive household members, or high particulate periods.'
    );
  }
  outdoorOrder.push('choose_protected_route_or_mask');

  // 2. Improve Indoor Air priority
  const indoorOrder: VettedActionId[] = [];
  if (profile.equipment.hasAirPurifier || profile.equipment.hasAirConditioner) {
    indoorOrder.push('run_hepa_purifier_or_diy_fan_filter');
    indoorOrder.push('seal_drafts_peak_hours_ventilate_lower');
    indoorOrder.push('wet_mop_no_incense_exhaust_cooking');
    rationale.push('Indoor rule: Prioritized single-room clean-air filtration using existing household equipment.');
  } else {
    indoorOrder.push('seal_drafts_peak_hours_ventilate_lower');
    indoorOrder.push('wet_mop_no_incense_exhaust_cooking');
    if (!profile.equipment.lowCostOnly) {
      indoorOrder.push('run_hepa_purifier_or_diy_fan_filter');
    }
    rationale.push('Indoor rule: Prioritized zero-cost sealing, timed ventilation, and wet mopping (no purifier assumed).');
  }

  // 3. Reduce Emissions priority
  const emissionOrder: VettedActionId[] = [];
  const hasMotorizedTrip = profile.activities.some(
    (a) => a.travelMode === 'car_auto' || a.travelMode === 'two_wheeler'
  );
  const hasShortTrip = profile.activities.some((a) => a.distanceKm > 0 && a.distanceKm <= 2.5);
  const allowsWalkOrCycle =
    profile.availableTravelModes.includes('walk') || profile.availableTravelModes.includes('cycle');
  const allowsTransit = profile.availableTravelModes.includes('transit');
  const safeForActiveTravel =
    !profile.sensitiveMember && (peakPm25 === null || peakPm25 <= 200);

  if (allowsTransit && hasMotorizedTrip) {
    emissionOrder.push('shift_drive_to_metro_or_bus');
    rationale.push('Emissions rule: Transit is available for motorized trips.');
  }
  if (allowsWalkOrCycle && hasShortTrip && safeForActiveTravel) {
    emissionOrder.push('switch_short_trip_to_walk_or_cycle');
    rationale.push('Emissions rule: Short <=2.5 km trips can use walking/cycling in lower windows.');
  }
  emissionOrder.push('combine_errands_no_idling');

  // Deduplicate and resolve dismissed ("This doesn't work for me") cards cleanly
  const pickForGroup = (
    candidates: VettedActionId[],
    group: RecommendationCard['group'],
    maxCount: number
  ): RecommendationCard[] => {
    const unique: VettedActionId[] = [];
    for (const id of candidates) {
      if (!unique.includes(id)) unique.push(id);
    }
    // Include fallback options from vetted catalog of same group if all primary ones dismissed
    const allInGroup = (Object.keys(VETTED_ACTIONS) as VettedActionId[]).filter(
      (id) => VETTED_ACTIONS[id].group === group
    );
    for (const id of allInGroup) {
      if (!unique.includes(id)) unique.push(id);
    }

    const active = unique.filter((id) => !dismissedIds.has(id));
    const chosen = active.length > 0 ? active.slice(0, maxCount) : [unique[0]];

    return chosen.map((id, idx) => ({
      id,
      group,
      priority: (idx + 1) as 1 | 2 | 3,
      alternatives: VETTED_ACTIONS[id].alternatives,
    }));
  };

  return {
    cards: [
      ...pickForGroup(outdoorOrder, 'plan_outdoors', 2),
      ...pickForGroup(indoorOrder, 'improve_indoor', 2),
      ...pickForGroup(emissionOrder, 'reduce_emissions', 2),
    ],
    ruleRationale: rationale,
  };
}
