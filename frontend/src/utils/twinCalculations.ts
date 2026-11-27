import type {
  AirQualityBundle,
  HourlyPollutantPoint,
  HouseholdProfile,
  RelativeWindowInfo,
  RoutineActivity,
  TravelMode,
  TwinTradeoffSummary,
} from '../types/air';
import { TRAVEL_ASSUMPTIONS } from '../data/cpcbReference';

const FEASIBLE_START_HOUR = 6;
const FEASIBLE_END_HOUR = 21; // 21:00 -> last 2h window starts at 20:00 (20:00-22:00)

/**
 * Finds a relatively lower 2-hour daytime/evening forecast window (06:00–22:00)
 * and peak 2-hour window ONLY when the data has >= 12 valid hourly readings and
 * shows a meaningful spread (>= 12 µg/m³ AND >= 15% lower than peak).
 */
export function detectRelativeWindow(
  hours: HourlyPollutantPoint[]
): { window: RelativeWindowInfo | null; reason?: 'insufficient_valid_hours' | 'no_meaningful_spread' } {
  const valid = hours.filter((h) => h.pm25 !== null && Number.isFinite(h.pm25));
  if (valid.length < 12) {
    return { window: null, reason: 'insufficient_valid_hours' };
  }

  const byHour = new Map<number, number>();
  for (const pt of valid) {
    if (pt.pm25 !== null) byHour.set(pt.hour, pt.pm25);
  }

  let bestWindow: { startHour: number; avg: number } | null = null;
  for (let h = FEASIBLE_START_HOUR; h <= FEASIBLE_END_HOUR - 1; h++) {
    const a = byHour.get(h);
    const b = byHour.get(h + 1);
    if (a === undefined || b === undefined) continue;
    const avg = (a + b) / 2;
    if (!bestWindow || avg < bestWindow.avg) {
      bestWindow = { startHour: h, avg };
    }
  }

  let peakWindow: { startHour: number; avg: number } | null = null;
  for (let h = 0; h <= 22; h++) {
    const a = byHour.get(h);
    const b = byHour.get(h + 1);
    if (a === undefined || b === undefined) continue;
    const avg = (a + b) / 2;
    if (!peakWindow || avg > peakWindow.avg) {
      peakWindow = { startHour: h, avg };
    }
  }

  if (!bestWindow || !peakWindow) {
    return { window: null, reason: 'insufficient_valid_hours' };
  }

  const diff = peakWindow.avg - bestWindow.avg;
  const relPct = peakWindow.avg > 0 ? (diff / peakWindow.avg) * 100 : 0;

  if (diff < 12 || relPct < 15) {
    return { window: null, reason: 'no_meaningful_spread' };
  }

  return {
    window: {
      startHour: bestWindow.startHour,
      endHour: bestWindow.startHour + 2,
      avgPm25: Math.round(bestWindow.avg),
      peakStartHour: peakWindow.startHour,
      peakEndHour: peakWindow.startHour + 2,
      peakAvgPm25: Math.round(peakWindow.avg),
      relativeDropPct: Math.round(relPct),
    },
  };
}

function getActivityHourOverlap(
  activity: RoutineActivity,
  byHour: Map<number, number>,
  peakThreshold: number
): { peakMinutes: number; weightedSum: number; coveredMinutes: number } {
  let peakMinutes = 0;
  let weightedSum = 0;
  let coveredMinutes = 0;

  const endMin = Math.min(1440, activity.startMinutes + activity.durationMinutes);
  for (let m = Math.max(0, activity.startMinutes); m < endMin; m += 5) {
    const h = Math.floor(m / 60) % 24;
    const pm = byHour.get(h);
    if (pm !== undefined) {
      weightedSum += pm * 5;
      coveredMinutes += 5;
      if (pm >= peakThreshold) {
        peakMinutes += 5;
      }
    }
  }
  return { peakMinutes, weightedSum, coveredMinutes };
}

function estimateTripMetrics(activity: RoutineActivity): {
  travelMinutes: number;
  costInr: number;
  emissionsGrams: number;
} {
  if (activity.distanceKm <= 0) {
    return { travelMinutes: 0, costInr: 0, emissionsGrams: 0 };
  }
  const spec = TRAVEL_ASSUMPTIONS[activity.travelMode];
  const travelMinutes = (activity.distanceKm / spec.avgSpeedKmph) * 60 + spec.baseWaitMinutes;
  const costInr = activity.distanceKm * spec.costPerKmInr;
  const emissionsGrams = activity.distanceKm * spec.gCo2PerPkm;
  return { travelMinutes, costInr, emissionsGrams };
}

/**
 * Computes transparent, strictly guarded Air Day Twin tradeoffs comparing
 * "My usual day" with "A suggested day".
 */
export function computeTwinTradeoffs(
  bundle: AirQualityBundle | null,
  usual: RoutineActivity[],
  suggested: RoutineActivity[]
): TwinTradeoffSummary {
  const assumptions: string[] = [
    'Schedule overlap compares activity timing against hourly ambient modeled PM2.5 — it is NOT a measurement of personal dose or health benefit.',
    'Travel speeds & costs assume typical Indian urban averages: Walk 4.5 km/h (₹0/km), Cycle 13 km/h (₹0/km), Bus/Metro 20 km/h + 10 min wait (~₹4/km), Two-wheeler 25 km/h (~₹3.5/km), Car/Auto 22 km/h (~₹12/km).',
    'Emissions factors cite WRI India / India GHG Program: Car ~145 gCO₂/pkm, Two-wheeler ~40 gCO₂/pkm, Transit (Bus/Metro avg) ~20 gCO₂e/pkm, Walk/Cycle 0 gCO₂/pkm.',
  ];

  if (!bundle || !bundle.forecast.available) {
    return {
      comparisonSupported: false,
      unsupportedReasonKey: 'no_hourly_data',
      relativeWindow: null,
      outdoorMinutesMovedAwayFromPeak: 0,
      usualPeakMinutes: 0,
      suggestedPeakMinutes: 0,
      usualAvgPm25DuringActivities: null,
      suggestedAvgPm25DuringActivities: null,
      travelTimeDeltaMinutes: 0,
      estimatedCostDeltaInr: 0,
      emissionsDeltaGramsCo2: null,
      emissionsDirection: 'unknown',
      changedActivitiesCount: 0,
      assumptions,
    };
  }

  if (bundle.isStale || bundle.forecast.isStale) {
    return {
      comparisonSupported: false,
      unsupportedReasonKey: 'stale_data',
      relativeWindow: null,
      outdoorMinutesMovedAwayFromPeak: 0,
      usualPeakMinutes: 0,
      suggestedPeakMinutes: 0,
      usualAvgPm25DuringActivities: null,
      suggestedAvgPm25DuringActivities: null,
      travelTimeDeltaMinutes: 0,
      estimatedCostDeltaInr: 0,
      emissionsDeltaGramsCo2: null,
      emissionsDirection: 'unknown',
      changedActivitiesCount: 0,
      assumptions,
    };
  }

  const { window: relWindow, reason } = detectRelativeWindow(bundle.forecast.todayHours);

  if (reason === 'insufficient_valid_hours') {
    return {
      comparisonSupported: false,
      unsupportedReasonKey: 'insufficient_valid_hours',
      relativeWindow: null,
      outdoorMinutesMovedAwayFromPeak: 0,
      usualPeakMinutes: 0,
      suggestedPeakMinutes: 0,
      usualAvgPm25DuringActivities: null,
      suggestedAvgPm25DuringActivities: null,
      travelTimeDeltaMinutes: 0,
      estimatedCostDeltaInr: 0,
      emissionsDeltaGramsCo2: null,
      emissionsDirection: 'unknown',
      changedActivitiesCount: 0,
      assumptions,
    };
  }

  if (usual.length === 0 && suggested.length === 0) {
    return {
      comparisonSupported: false,
      unsupportedReasonKey: 'no_activities',
      relativeWindow: relWindow,
      outdoorMinutesMovedAwayFromPeak: 0,
      usualPeakMinutes: 0,
      suggestedPeakMinutes: 0,
      usualAvgPm25DuringActivities: null,
      suggestedAvgPm25DuringActivities: null,
      travelTimeDeltaMinutes: 0,
      estimatedCostDeltaInr: 0,
      emissionsDeltaGramsCo2: null,
      emissionsDirection: 'unknown',
      changedActivitiesCount: 0,
      assumptions,
    };
  }

  if (!relWindow) {
    return {
      comparisonSupported: false,
      unsupportedReasonKey: reason ?? 'no_meaningful_spread',
      relativeWindow: null,
      outdoorMinutesMovedAwayFromPeak: 0,
      usualPeakMinutes: 0,
      suggestedPeakMinutes: 0,
      usualAvgPm25DuringActivities: null,
      suggestedAvgPm25DuringActivities: null,
      travelTimeDeltaMinutes: 0,
      estimatedCostDeltaInr: 0,
      emissionsDeltaGramsCo2: null,
      emissionsDirection: 'unknown',
      changedActivitiesCount: 0,
      assumptions,
    };
  }

  const byHour = new Map<number, number>();
  for (const pt of bundle.forecast.todayHours) {
    if (pt.pm25 !== null) byHour.set(pt.hour, pt.pm25);
  }

  // Hours >= 80% of peak window average (and above lower window) count as "elevated peak hours"
  const peakThreshold = Math.max(
    relWindow.avgPm25 + 10,
    relWindow.peakAvgPm25 * 0.8
  );

  let usualPeakMinutes = 0;
  let usualWeighted = 0;
  let usualCovered = 0;
  let usualTravelMin = 0;
  let usualCost = 0;
  let usualEmissions = 0;

  for (const act of usual) {
    const ov = getActivityHourOverlap(act, byHour, peakThreshold);
    usualPeakMinutes += ov.peakMinutes;
    usualWeighted += ov.weightedSum;
    usualCovered += ov.coveredMinutes;
    const trip = estimateTripMetrics(act);
    usualTravelMin += trip.travelMinutes;
    usualCost += trip.costInr;
    usualEmissions += trip.emissionsGrams;
  }

  let suggestedPeakMinutes = 0;
  let suggestedWeighted = 0;
  let suggestedCovered = 0;
  let suggestedTravelMin = 0;
  let suggestedCost = 0;
  let suggestedEmissions = 0;

  for (const act of suggested) {
    const ov = getActivityHourOverlap(act, byHour, peakThreshold);
    suggestedPeakMinutes += ov.peakMinutes;
    suggestedWeighted += ov.weightedSum;
    suggestedCovered += ov.coveredMinutes;
    const trip = estimateTripMetrics(act);
    suggestedTravelMin += trip.travelMinutes;
    suggestedCost += trip.costInr;
    suggestedEmissions += trip.emissionsGrams;
  }

  let changedCount = 0;
  const usualMap = new Map(usual.map((u) => [u.id, u]));
  for (const s of suggested) {
    const u = usualMap.get(s.id);
    if (
      !u ||
      u.startMinutes !== s.startMinutes ||
      u.durationMinutes !== s.durationMinutes ||
      u.travelMode !== s.travelMode ||
      u.distanceKm !== s.distanceKm
    ) {
      changedCount++;
    }
  }

  const emissionsDelta = Math.round(suggestedEmissions - usualEmissions);
  const emissionsDirection: TwinTradeoffSummary['emissionsDirection'] =
    emissionsDelta < -10 ? 'lower' : emissionsDelta > 10 ? 'higher' : 'unchanged';

  assumptions.unshift(
    `Relative forecast peak threshold set at ≥${Math.round(peakThreshold)} µg/m³ PM2.5 (80% of today's peak 2h average ${relWindow.peakAvgPm25} µg/m³ vs lower window ${relWindow.avgPm25} µg/m³).`
  );

  return {
    comparisonSupported: true,
    relativeWindow: relWindow,
    outdoorMinutesMovedAwayFromPeak: usualPeakMinutes - suggestedPeakMinutes,
    usualPeakMinutes,
    suggestedPeakMinutes,
    usualAvgPm25DuringActivities:
      usualCovered > 0 ? Math.round(usualWeighted / usualCovered) : null,
    suggestedAvgPm25DuringActivities:
      suggestedCovered > 0 ? Math.round(suggestedWeighted / suggestedCovered) : null,
    travelTimeDeltaMinutes: Math.round(suggestedTravelMin - usualTravelMin),
    estimatedCostDeltaInr: Math.round(suggestedCost - usualCost),
    emissionsDeltaGramsCo2: emissionsDelta,
    emissionsDirection,
    changedActivitiesCount: changedCount,
    assumptions,
  };
}

/**
 * Builds an actionable "Suggested Day" starting from the user's "My Usual Day",
 * respecting fixed timings (flexibleTiming === false), available travel modes,
 * and sensitivity boundaries.
 */
export function buildSuggestedRoutine(
  usual: RoutineActivity[],
  bundle: AirQualityBundle | null,
  profile: HouseholdProfile
): RoutineActivity[] {
  const rel =
    bundle?.forecast.available && !bundle.forecast.isStale
      ? detectRelativeWindow(bundle.forecast.todayHours).window
      : null;

  const byHour = new Map<number, number>();
  if (bundle?.forecast.available) {
    for (const pt of bundle.forecast.todayHours) {
      if (pt.pm25 !== null) byHour.set(pt.hour, pt.pm25);
    }
  }

  return usual.map((act) => {
    let nextStart = act.startMinutes;
    let nextMode: TravelMode = act.travelMode;

    // Only shift flexible activities toward the lower forecast window
    if (act.flexibleTiming && rel) {
      const startH = Math.floor(act.startMinutes / 60) % 24;
      const currentPm = byHour.get(startH);
      if (currentPm === undefined || currentPm > rel.avgPm25 + 12) {
        nextStart = rel.startHour * 60;
      }
    }

    // Suggest lower-emission mode only from user's available modes
    if (act.distanceKm > 0 && (act.travelMode === 'car_auto' || act.travelMode === 'two_wheeler')) {
      const checkPm = byHour.get(Math.floor(nextStart / 60) % 24) ?? 100;
      const canActiveTravel = !profile.sensitiveMember && checkPm <= 180;

      if (act.distanceKm <= 2.5 && canActiveTravel) {
        if (profile.availableTravelModes.includes('cycle') && act.distanceKm >= 1.2) {
          nextMode = 'cycle';
        } else if (profile.availableTravelModes.includes('walk')) {
          nextMode = 'walk';
        } else if (profile.availableTravelModes.includes('transit')) {
          nextMode = 'transit';
        }
      } else if (profile.availableTravelModes.includes('transit')) {
        nextMode = 'transit';
      }
    }

    return {
      ...act,
      startMinutes: nextStart,
      travelMode: nextMode,
    };
  });
}

export function formatMinutesToHHMM(minutes: number): string {
  const clamped = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseHHMMToMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export interface TimelineLaneItem {
  activity: RoutineActivity;
  lane: number;
  leftPct: number;
  widthPct: number;
}

/**
 * Assigns non-overlapping swimlanes to activities on a 24-hour bar so simultaneous
 * or closely spaced activities never cover each other visually.
 */
export function assignTimelineLanes(activities: RoutineActivity[]): {
  items: TimelineLaneItem[];
  laneCount: number;
} {
  const sorted = [...activities].sort((a, b) => a.startMinutes - b.startMinutes);
  const laneEnds: number[] = [];
  const items: TimelineLaneItem[] = [];

  // Visual footprint minimum ensures readable pill labels on a 24-hour axis
  const MIN_VISUAL_MINUTES = 195;

  for (const act of sorted) {
    const start = Math.max(0, Math.min(1380, act.startMinutes));
    const visualSpan = Math.max(MIN_VISUAL_MINUTES, act.durationMinutes);
    const visualEnd = Math.min(1440, start + visualSpan);

    let lane = laneEnds.findIndex((endMin) => endMin <= start - 10);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(visualEnd);
    } else {
      laneEnds[lane] = visualEnd;
    }

    const leftPct = (start / 1440) * 100;
    const widthPct = Math.min(100 - leftPct, (visualSpan / 1440) * 100);

    items.push({
      activity: act,
      lane,
      leftPct,
      widthPct,
    });
  }

  return {
    items,
    laneCount: Math.max(1, laneEnds.length),
  };
}
