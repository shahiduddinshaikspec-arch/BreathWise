import type {
  CpcbOfficialReading,
  CpcbPollutantMeasurement,
} from '../types/air.js';
import {
  computeCpcbSubIndex,
  getCpcbCategoryKey,
} from '../data/cpcbBreakpoints.js';

interface RawCpcbRecord {
  country?: string;
  state?: string;
  city?: string;
  station?: string;
  last_update?: string;
  latitude?: string | number;
  longitude?: string | number;
  pollutant_id?: string;
  pollutant_min?: string | number;
  pollutant_max?: string | number;
  pollutant_avg?: string | number;
  min_value?: string | number;
  max_value?: string | number;
  avg_value?: string | number;
  pollutant_unit?: string;
}

export function parseCpcbTimestamp(ts: unknown): Date | null {
  if (typeof ts !== 'string' || !ts.trim()) return null;
  const trimmed = ts.trim();
  const dmy = /^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (dmy) {
    const [, dd, mm, yyyy, hh, min, ss = '00'] = dmy;
    const parsed = new Date(`${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}+05:30`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const iso = new Date(trimmed);
  return Number.isNaN(iso.getTime()) ? null : iso;
}

function toFiniteNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === '' || v === 'NA') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function buildUnavailableCpcb(
  requestedCity: string,
  reason: string,
  stationScopeNote = 'Official CPCB station data reflects monitoring site conditions and may differ from your exact street.'
): CpcbOfficialReading {
  return {
    available: false,
    reasonIfUnavailable: reason,
    stationName: '',
    city: requestedCity,
    state: '',
    lastUpdateIso: '',
    isStale: true,
    aqiValue: null,
    dominantPollutant: null,
    categoryKey: null,
    pollutantCount: 0,
    measurements: [],
    stationScopeNote,
  };
}

function groupRecordsByStation(records: unknown[]): Map<string, RawCpcbRecord[]> {
  const byStation = new Map<string, RawCpcbRecord[]>();
  for (const r of records) {
    if (!r || typeof r !== 'object') continue;
    const rec = r as RawCpcbRecord;
    const station = rec.station?.trim() || 'Unknown station';
    const list = byStation.get(station) ?? [];
    list.push(rec);
    byStation.set(station, list);
  }
  return byStation;
}

function selectBestStation(
  byStation: Map<string, RawCpcbRecord[]>,
  targetLat: number,
  targetLon: number
): { stationName: string; records: RawCpcbRecord[] } {
  let bestStationName = '';
  let bestRecords: RawCpcbRecord[] = [];
  let bestScore = -Infinity;

  for (const [station, recs] of byStation.entries()) {
    const validCount = recs.filter(
      (r) => toFiniteNumber(r.avg_value ?? r.pollutant_avg) !== null
    ).length;
    const hasPm = recs.some(
      (r) =>
        (r.pollutant_id === 'PM2.5' || r.pollutant_id === 'PM10') &&
        toFiniteNumber(r.avg_value ?? r.pollutant_avg) !== null
    );
    const sLat = toFiniteNumber(recs[0]?.latitude);
    const sLon = toFiniteNumber(recs[0]?.longitude);
    const distPenalty =
      sLat !== null && sLon !== null
        ? Math.min(50, haversineDistance(targetLat, targetLon, sLat, sLon)) * 0.05
        : 0;
    const criteriaBonus = validCount >= 3 && hasPm ? 100 : 0;
    const score = criteriaBonus + validCount - distPenalty;
    if (score > bestScore) {
      bestScore = score;
      bestStationName = station;
      bestRecords = recs;
    }
  }

  return { stationName: bestStationName, records: bestRecords };
}

function parsePollutantRecord(r: RawCpcbRecord): CpcbPollutantMeasurement | null {
  const rawId = (r.pollutant_id ?? '').trim().toUpperCase();
  if (!rawId) return null;

  // Live data.gov.in resource 3b01bcb8 returns precomputed AQI sub-indices under avg_value
  // with no unit field, whereas concentration feeds supply pollutant_avg + pollutant_unit.
  const isSubIndexFeed =
    r.avg_value !== undefined && r.pollutant_avg === undefined && !r.pollutant_unit;

  let avg = toFiniteNumber(r.avg_value ?? r.pollutant_avg);
  const min = toFiniteNumber(r.min_value ?? r.pollutant_min);
  const max = toFiniteNumber(r.max_value ?? r.pollutant_max);
  let unit = isSubIndexFeed ? 'AQI sub-index' : (r.pollutant_unit ?? '').trim() || 'µg/m³';

  let subIndex: number | null;
  if (isSubIndexFeed) {
    subIndex = avg !== null ? Math.max(0, Math.min(500, Math.round(avg))) : null;
  } else {
    let concentrationForSubIndex = avg;
    if (rawId === 'CO' && avg !== null && unit.toLowerCase().includes('ug')) {
      concentrationForSubIndex = avg / 1000;
      avg = Math.round((avg / 1000) * 100) / 100;
      unit = 'mg/m³';
    }
    subIndex =
      concentrationForSubIndex !== null
        ? computeCpcbSubIndex(rawId, concentrationForSubIndex)
        : null;
  }

  return { pollutantId: rawId, avg, min, max, unit, subIndex };
}

function summarizeStationScope(isStale: boolean, validCount: number, hasPm: boolean): string {
  if (isStale) {
    return 'Station reading is older than 6 hours (marked stale) and excluded from live AQI claims.';
  }
  if (validCount < 3 || !hasPm) {
    return 'Station reported fewer than 3 pollutants or lacked PM2.5/PM10; per CPCB criteria, an overall AQI is not reported.';
  }
  return 'Measured at a single CPCB continuous ambient station; street-level conditions near traffic or construction can differ.';
}

/** Parses and validates official CPCB records into the best nearby continuous station summary. */
export function parseCpcbRecords(
  records: unknown[],
  requestedCity: string,
  targetLat: number,
  targetLon: number,
  now: Date = new Date()
): CpcbOfficialReading {
  if (!Array.isArray(records) || records.length === 0) {
    return buildUnavailableCpcb(
      requestedCity,
      `No official CPCB station records found for ${requestedCity}.`
    );
  }

  const byStation = groupRecordsByStation(records);
  if (byStation.size === 0) {
    return buildUnavailableCpcb(
      requestedCity,
      `No valid CPCB monitoring stations parsed for ${requestedCity}.`
    );
  }

  const { stationName: bestStationName, records: bestRecords } = selectBestStation(
    byStation,
    targetLat,
    targetLon
  );

  const first = bestRecords[0];
  const parsedDate = parseCpcbTimestamp(first.last_update);
  const lastUpdateIso = parsedDate ? parsedDate.toISOString() : '';
  const isStale =
    !parsedDate || now.getTime() - parsedDate.getTime() > 6 * 60 * 60 * 1000;

  const measurements = bestRecords
    .map(parsePollutantRecord)
    .filter((m): m is CpcbPollutantMeasurement => m !== null);

  const validSubIndices = measurements.filter(
    (m): m is CpcbPollutantMeasurement & { subIndex: number } => m.subIndex !== null
  );
  const hasPm = validSubIndices.some(
    (m) => m.pollutantId === 'PM2.5' || m.pollutantId === 'PM10'
  );

  let aqiValue: number | null = null;
  let dominantPollutant: string | null = null;
  if (!isStale && validSubIndices.length >= 3 && hasPm) {
    const worst = validSubIndices.reduce((acc, cur) =>
      cur.subIndex > acc.subIndex ? cur : acc
    );
    aqiValue = worst.subIndex;
    dominantPollutant = worst.pollutantId;
  }

  return {
    available: true,
    stationName: bestStationName,
    city: first.city?.trim() || requestedCity,
    state: first.state?.trim() || '',
    latitude: toFiniteNumber(first.latitude) ?? undefined,
    longitude: toFiniteNumber(first.longitude) ?? undefined,
    lastUpdateIso,
    isStale,
    aqiValue,
    dominantPollutant,
    categoryKey: aqiValue !== null ? getCpcbCategoryKey(aqiValue) : null,
    pollutantCount: validSubIndices.length,
    measurements,
    stationScopeNote: summarizeStationScope(isStale, validSubIndices.length, hasPm),
  };
}

export async function fetchCpcbReading(
  city: string,
  latitude: number,
  longitude: number,
  apiKey?: string
): Promise<CpcbOfficialReading> {
  if (!apiKey || !apiKey.trim()) {
    return buildUnavailableCpcb(
      city,
      'Official CPCB API key (DATA_GOV_IN_API_KEY) is not configured; using Open-Meteo modeled forecasts instead.',
      'Configure DATA_GOV_IN_API_KEY in backend/.env to enable official CPCB station snapshots.'
    );
  }

  const url =
    `https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` +
    `?api-key=${encodeURIComponent(apiKey.trim())}&format=json&limit=200` +
    `&filters[city]=${encodeURIComponent(city)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 11000);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'BreatheWise/1.0 (+https://breathwise-six.vercel.app)',
      },
    });
    if (!resp.ok) {
      console.warn(`[CPCB] data.gov.in HTTP ${resp.status} for ${city}`);
      return buildUnavailableCpcb(
        city,
        `Official CPCB feed returned HTTP ${resp.status}; displaying Open-Meteo modeled forecast instead.`
      );
    }
    const json = (await resp.json()) as { records?: unknown[] };
    return parseCpcbRecords(json.records ?? [], city, latitude, longitude);
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const cause =
      typeof err === 'object' && err !== null && 'cause' in err
        ? String((err as { cause?: { code?: string; message?: string } }).cause?.code ??
            (err as { cause?: { message?: string } }).cause?.message ??
            '')
        : '';
    console.warn(
      `[CPCB] Fetch failed for ${city}:`,
      err instanceof Error ? err.message : err,
      cause ? `(${cause})` : ''
    );
    return buildUnavailableCpcb(
      city,
      isTimeout
        ? 'Official CPCB station feed timed out after 11s; showing Open-Meteo modeled forecast instead.'
        : 'Official CPCB station feed could not be reached right now; showing Open-Meteo modeled forecast instead.'
    );
  } finally {
    clearTimeout(timer);
  }
}
