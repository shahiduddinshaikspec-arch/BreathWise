import { describe, expect, it } from 'vitest';
import {
  assignTimelineLanes,
  buildSuggestedRoutine,
  computeTwinTradeoffs,
  detectRelativeWindow,
} from '../src/utils/twinCalculations';
import type { AirQualityBundle, HouseholdProfile, RoutineActivity } from '../src/types/air';

function makeBundle(pmValues: Array<number | null>, isStale = false): AirQualityBundle {
  return {
    location: {
      name: 'Delhi',
      admin1: 'NCT of Delhi',
      country: 'India',
      latitude: 28.65,
      longitude: 77.23,
      timezone: 'Asia/Kolkata',
    },
    fetchedAtIso: '2026-11-26T10:00:00.000Z',
    origin: 'open_meteo_forecast',
    isCached: false,
    isStale,
    cpcb: null,
    forecast: {
      available: true,
      sourceName: 'Open-Meteo Air Quality API',
      sourceUrl: 'https://open-meteo.com/en/docs/air-quality-api',
      modelCoverageNote: 'Test grid',
      generatedAtIso: '2026-11-26T10:00:00.000Z',
      isStale,
      units: 'µg/m³',
      todayDate: '2026-11-26',
      tomorrowDate: '2026-11-27',
      todayHours: pmValues.map((pm25, hour) => ({
        timeIso: `2026-11-26T${String(hour).padStart(2, '0')}:00`,
        hour,
        pm25,
        pm10: pm25 !== null ? pm25 + 40 : null,
        no2: 40,
        o3: 30,
        coUg: 800,
        so2: 10,
        dataKind: 'forecast',
      })),
      tomorrowHours: [],
      validationWarnings: [],
    },
    limitations: [],
  };
}

describe('Air Day Twin calculations & comparison boundaries', () => {
  it('disables comparison when hourly trend is flat (no meaningful spread)', () => {
    const flat = makeBundle(Array(24).fill(95));
    const res = computeTwinTradeoffs(flat, [
      {
        id: '1',
        label: 'Walk',
        kind: 'exercise',
        startMinutes: 420,
        durationMinutes: 45,
        travelMode: 'walk',
        distanceKm: 0,
        flexibleTiming: true,
      },
    ], []);

    expect(res.comparisonSupported).toBe(false);
    expect(res.unsupportedReasonKey).toBe('no_meaningful_spread');
  });

  it('disables comparison when stale or fewer than 12 valid hours exist', () => {
    const sparseHours = Array.from({ length: 24 }, (_, h) => (h < 8 ? 140 : null));
    const sparse = makeBundle(sparseHours);
    expect(detectRelativeWindow(sparse.forecast.todayHours).reason).toBe(
      'insufficient_valid_hours'
    );

    const stale = makeBundle(
      Array.from({ length: 24 }, (_, h) => (h === 14 ? 70 : 180)),
      true
    );
    const staleRes = computeTwinTradeoffs(stale, [], []);
    expect(staleRes.comparisonSupported).toBe(false);
    expect(staleRes.unsupportedReasonKey).toBe('stale_data');
  });

  it('recalculates outdoor minutes moved away from peak, cost, and WRI emissions', () => {
    // Peak 07:00-09:00 & 19:00-22:00 at 200 µg/m³; lower afternoon 13:00-16:00 at 80 µg/m³
    const hourly = Array.from({ length: 24 }, (_, h) => {
      if (h >= 13 && h <= 15) return 80;
      if (h >= 7 && h <= 9) return 200;
      if (h >= 19 && h <= 21) return 195;
      return 130;
    });
    const bundle = makeBundle(hourly);

    const usual: RoutineActivity[] = [
      {
        id: 'errand',
        label: 'Errands',
        kind: 'errands',
        startMinutes: 19 * 60,
        durationMinutes: 60,
        travelMode: 'car_auto',
        distanceKm: 4,
        flexibleTiming: true,
      },
    ];
    const suggested: RoutineActivity[] = [
      {
        ...usual[0],
        startMinutes: 13 * 60,
        travelMode: 'transit',
      },
    ];

    const res = computeTwinTradeoffs(bundle, usual, suggested);
    expect(res.comparisonSupported).toBe(true);
    expect(res.outdoorMinutesMovedAwayFromPeak).toBe(60);
    expect(res.usualAvgPm25DuringActivities).toBe(195);
    expect(res.suggestedAvgPm25DuringActivities).toBe(80);
    // 4 km: Car (145 g/km = 580g) -> Transit (20 g/km = 80g) => -500g
    expect(res.emissionsDeltaGramsCo2).toBe(-500);
    expect(res.estimatedCostDeltaInr).toBeLessThan(0);
  });

  it('buildSuggestedRoutine keeps fixed school schedules intact while shifting flexible errands', () => {
    const hourly = Array.from({ length: 24 }, (_, h) =>
      h >= 13 && h <= 15 ? 75 : 190
    );
    const bundle = makeBundle(hourly);
    const profile: HouseholdProfile = {
      configured: true,
      skipped: false,
      availableTravelModes: ['walk', 'transit', 'car_auto'],
      equipment: { hasAirPurifier: false, hasAirConditioner: false, lowCostOnly: true },
      sensitiveMember: false,
      activities: [
        {
          id: 'school',
          label: 'School',
          kind: 'school_commute',
          startMinutes: 7 * 60 + 30,
          durationMinutes: 30,
          travelMode: 'car_auto',
          distanceKm: 5,
          flexibleTiming: false,
        },
        {
          id: 'walk',
          label: 'Walk',
          kind: 'exercise',
          startMinutes: 6 * 60 + 30,
          durationMinutes: 40,
          travelMode: 'walk',
          distanceKm: 0,
          flexibleTiming: true,
        },
      ],
    };

    const suggested = buildSuggestedRoutine(profile.activities, bundle, profile);
    expect(suggested[0].startMinutes).toBe(7 * 60 + 30); // fixed schedule not moved
    expect(suggested[0].travelMode).toBe('transit'); // shifted to transit
    expect(suggested[1].startMinutes).toBe(13 * 60); // flexible walk moved to lower window
  });

  it('assignTimelineLanes separates simultaneous activities into distinct lanes without overlap', () => {
    const acts: RoutineActivity[] = [
      {
        id: 'walk',
        label: 'Walk',
        kind: 'exercise',
        startMinutes: 14 * 60,
        durationMinutes: 40,
        travelMode: 'walk',
        distanceKm: 0,
        flexibleTiming: true,
      },
      {
        id: 'errands',
        label: 'Errands',
        kind: 'errands',
        startMinutes: 14 * 60,
        durationMinutes: 45,
        travelMode: 'cycle',
        distanceKm: 2,
        flexibleTiming: true,
      },
    ];
    const layout = assignTimelineLanes(acts);
    expect(layout.laneCount).toBe(2);
    expect(layout.items[0].lane).not.toBe(layout.items[1].lane);
  });
});
