import type { CpcbCategoryKey } from '../types/air.js';

export interface BreakpointRow {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

/**
 * Official CPCB sub-index breakpoints (PM2.5, PM10, NO2, SO2, NH3, O3 in µg/m³; CO in mg/m³).
 */
export const CPCB_BREAKPOINTS: Record<string, BreakpointRow[]> = {
  'PM2.5': [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 251, cHigh: 9999, iLow: 401, iHigh: 500 },
  ],
  PM10: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 431, cHigh: 9999, iLow: 401, iHigh: 500 },
  ],
  NO2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 181, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 281, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 401, cHigh: 9999, iLow: 401, iHigh: 500 },
  ],
  OZONE: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 169, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 209, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 749, cHigh: 9999, iLow: 401, iHigh: 500 },
  ],
  SO2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 380, iLow: 101, iHigh: 200 },
    { cLow: 381, cHigh: 800, iLow: 201, iHigh: 300 },
    { cLow: 801, cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1601, cHigh: 9999, iLow: 401, iHigh: 500 },
  ],
  NH3: [
    { cLow: 0, cHigh: 200, iLow: 0, iHigh: 50 },
    { cLow: 201, cHigh: 400, iLow: 51, iHigh: 100 },
    { cLow: 401, cHigh: 800, iLow: 101, iHigh: 200 },
    { cLow: 801, cHigh: 1200, iLow: 201, iHigh: 300 },
    { cLow: 1201, cHigh: 1800, iLow: 301, iHigh: 400 },
    { cLow: 1801, cHigh: 9999, iLow: 401, iHigh: 500 },
  ],
  CO: [
    { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
    { cLow: 1.1, cHigh: 2.0, iLow: 51, iHigh: 100 },
    { cLow: 2.1, cHigh: 10, iLow: 101, iHigh: 200 },
    { cLow: 10.1, cHigh: 17, iLow: 201, iHigh: 300 },
    { cLow: 17.1, cHigh: 34, iLow: 301, iHigh: 400 },
    { cLow: 34.1, cHigh: 9999, iLow: 401, iHigh: 500 },
  ],
};

export function computeCpcbSubIndex(pollutantId: string, concentration: number): number | null {
  if (!Number.isFinite(concentration) || concentration < 0) return null;
  const rows = CPCB_BREAKPOINTS[pollutantId.toUpperCase()];
  if (!rows) return null;

  for (const row of rows) {
    if (concentration <= row.cHigh) {
      const clampedLow = Math.max(row.cLow, concentration);
      if (row.cHigh >= 9999) {
        return Math.min(500, Math.round(row.iLow + (clampedLow - row.cLow) * 0.5));
      }
      const ratio = (clampedLow - row.cLow) / Math.max(1e-6, row.cHigh - row.cLow);
      return Math.round(row.iLow + ratio * (row.iHigh - row.iLow));
    }
  }
  return 500;
}

export function getCpcbCategoryKey(aqi: number): CpcbCategoryKey {
  const clamped = Math.max(0, Math.min(500, Math.round(aqi)));
  if (clamped <= 50) return 'good';
  if (clamped <= 100) return 'satisfactory';
  if (clamped <= 200) return 'moderate';
  if (clamped <= 300) return 'poor';
  if (clamped <= 400) return 'very_poor';
  return 'severe';
}
