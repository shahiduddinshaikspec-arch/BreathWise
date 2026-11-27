export type Language = 'en' | 'hi';

export type CpcbCategoryKey =
  | 'good'
  | 'satisfactory'
  | 'moderate'
  | 'poor'
  | 'very_poor'
  | 'severe';

export interface CityLocation {
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export type DataOrigin =
  | 'cpcb_measured'
  | 'open_meteo_forecast'
  | 'hybrid_cpcb_and_forecast'
  | 'unavailable';

export interface HourlyPollutantPoint {
  timeIso: string;
  hour: number; // 0..23
  pm25: number | null; // µg/m³
  pm10: number | null; // µg/m³
  no2: number | null; // µg/m³
  o3: number | null; // µg/m³
  coUg: number | null; // µg/m³
  so2: number | null; // µg/m³
  dataKind: 'forecast' | 'measured';
}

export interface CpcbPollutantMeasurement {
  pollutantId: string;
  avg: number | null;
  min: number | null;
  max: number | null;
  unit: string;
  subIndex: number | null;
}

export interface CpcbOfficialReading {
  available: boolean;
  reasonIfUnavailable?: string;
  stationName: string;
  city: string;
  state: string;
  latitude?: number;
  longitude?: number;
  lastUpdateIso: string;
  isStale: boolean;
  aqiValue: number | null;
  dominantPollutant: string | null;
  categoryKey: CpcbCategoryKey | null;
  pollutantCount: number;
  measurements: CpcbPollutantMeasurement[];
  stationScopeNote: string;
}

export interface ForecastSeries {
  available: boolean;
  reasonIfUnavailable?: string;
  sourceName: string;
  sourceUrl: string;
  modelCoverageNote: string;
  generatedAtIso: string;
  isStale: boolean;
  units: string;
  todayDate: string;
  tomorrowDate: string;
  todayHours: HourlyPollutantPoint[];
  tomorrowHours: HourlyPollutantPoint[];
  validationWarnings: string[];
}

export interface AirQualityBundle {
  location: CityLocation;
  fetchedAtIso: string;
  origin: DataOrigin;
  isCached: boolean;
  isStale: boolean;
  staleReason?: string;
  cpcb: CpcbOfficialReading | null;
  forecast: ForecastSeries;
  limitations: string[];
}

export type TravelMode = 'walk' | 'cycle' | 'transit' | 'two_wheeler' | 'car_auto';

export type ActivityKind =
  | 'school_commute'
  | 'work_commute'
  | 'outdoor_work'
  | 'exercise'
  | 'errands'
  | 'other';

export interface RoutineActivity {
  id: string;
  label: string;
  kind: ActivityKind;
  startMinutes: number; // 0..1410
  durationMinutes: number; // 15..360
  travelMode: TravelMode;
  distanceKm: number; // 0..40
  flexibleTiming: boolean;
}

export interface HouseholdProfile {
  configured: boolean;
  skipped: boolean;
  activities: RoutineActivity[];
  availableTravelModes: TravelMode[];
  equipment: {
    hasAirPurifier: boolean;
    hasAirConditioner: boolean;
    lowCostOnly: boolean;
  };
  sensitiveMember: boolean;
}

export type RecommendationGroup =
  | 'plan_outdoors'
  | 'improve_indoor'
  | 'reduce_emissions';

export type VettedActionId =
  | 'shift_flexible_outdoor_window'
  | 'keep_essential_schedule_reduce_exertion'
  | 'choose_protected_route_or_mask'
  | 'seal_drafts_peak_hours_ventilate_lower'
  | 'wet_mop_no_incense_exhaust_cooking'
  | 'run_hepa_purifier_or_diy_fan_filter'
  | 'switch_short_trip_to_walk_or_cycle'
  | 'shift_drive_to_metro_or_bus'
  | 'combine_errands_no_idling';

export interface RecommendationCard {
  id: VettedActionId;
  group: RecommendationGroup;
  priority: 1 | 2 | 3;
  alternatives: VettedActionId[];
  personalizedExplanation?: string;
}

export interface RelativeWindowInfo {
  startHour: number;
  endHour: number;
  avgPm25: number;
  peakStartHour: number;
  peakEndHour: number;
  peakAvgPm25: number;
  relativeDropPct: number;
}

export interface TwinTradeoffSummary {
  comparisonSupported: boolean;
  unsupportedReasonKey?:
    | 'no_hourly_data'
    | 'insufficient_valid_hours'
    | 'stale_data'
    | 'no_meaningful_spread'
    | 'no_activities';
  relativeWindow: RelativeWindowInfo | null;
  outdoorMinutesMovedAwayFromPeak: number;
  usualPeakMinutes: number;
  suggestedPeakMinutes: number;
  usualAvgPm25DuringActivities: number | null;
  suggestedAvgPm25DuringActivities: number | null;
  travelTimeDeltaMinutes: number;
  estimatedCostDeltaInr: number;
  emissionsDeltaGramsCo2: number | null;
  emissionsDirection: 'lower' | 'higher' | 'unchanged' | 'unknown';
  changedActivitiesCount: number;
  assumptions: string[];
}

export interface AiPersonalizationResult {
  mode: 'ai_personalized' | 'rule_based_fallback';
  providerLabel: string;
  summaryNote: string;
  cardNotes: Partial<Record<VettedActionId, string>>;
  fallbackReason?: string;
}
