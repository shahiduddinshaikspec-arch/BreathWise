import { describe, expect, it } from 'vitest';
import { getCurrentIstHour, isNightHour } from '../src/utils/timeHelpers';

describe('IST timeHelpers', () => {
  it('classifies early morning and evening hours as night', () => {
    expect(isNightHour(0)).toBe(true);
    expect(isNightHour(5)).toBe(true);
    expect(isNightHour(18)).toBe(true);
    expect(isNightHour(23)).toBe(true);
    expect(isNightHour(-1)).toBe(true);
  });

  it('classifies 06:00 through 17:00 as daytime', () => {
    expect(isNightHour(6)).toBe(false);
    expect(isNightHour(12)).toBe(false);
    expect(isNightHour(17)).toBe(false);
    expect(isNightHour(30)).toBe(false);
  });

  it('returns an integer hour within 0-23 for current IST time', () => {
    const hr = getCurrentIstHour();
    expect(Number.isInteger(hr)).toBe(true);
    expect(hr).toBeGreaterThanOrEqual(0);
    expect(hr).toBeLessThanOrEqual(23);
  });
});
