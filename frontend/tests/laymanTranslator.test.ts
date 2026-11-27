import { describe, expect, it } from 'vitest';
import {
  getAirVibeSummary,
  getCo2CarKmEquiv,
  getHourSpyCallout,
  getRupeeMetaphor,
} from '../src/utils/laymanTranslator';
import { isNightHour } from '../src/components/AtmosphericCityScene';
import type { RelativeWindowInfo } from '../src/types/air';

const SAMPLE_WIN: RelativeWindowInfo = {
  startHour: 14,
  endHour: 16,
  avgPm25: 48,
  peakStartHour: 7,
  peakEndHour: 9,
  peakAvgPm25: 159,
  relativeDropPct: 70,
};

describe('Layman air quality translator & analogies', () => {
  it('computes honest India NAAQS benchmark multipliers without inventing CPCB AQI or health cures', () => {
    const summary = getAirVibeSummary(160, SAMPLE_WIN, 'Delhi', 'en');
    expect(summary.naaqsMultipleText).toContain('2.7×');
    expect(summary.skyMetaphor).toContain('2.7×');
    expect(summary.bestMoveVerdict).toContain('14:00–16:00');
    expect(summary.bestMoveVerdict).toContain('70%');
    expect(summary.heroTicker).toContain('Delhi:');
    expect(summary.skyMetaphor).not.toMatch(/cigarette/i);
  });

  it('produces localized Hindi hour callouts, rupee chai metaphors, and WRI car-km equivalents', () => {
    const hiGolden = getHourSpyCallout(14, 48, SAMPLE_WIN, 'hi');
    expect(hiGolden).toContain('गोल्डन आवर');

    const enChai = getRupeeMetaphor(-47, 'en');
    expect(enChai).toContain('₹47');
    expect(enChai).toContain('chai');

    const co2Km = getCo2CarKmEquiv(-725, 'en');
    // 725 / 145 = 5.0 -> "5 km"
    expect(co2Km).toContain('5 km');
  });

  it('classifies day vs night hours accurately for comic sky selection', () => {
    expect(isNightHour(0)).toBe(true);
    expect(isNightHour(5)).toBe(true);
    expect(isNightHour(6)).toBe(false);
    expect(isNightHour(14)).toBe(false);
    expect(isNightHour(17)).toBe(false);
    expect(isNightHour(18)).toBe(true);
    expect(isNightHour(22)).toBe(true);
  });
});
