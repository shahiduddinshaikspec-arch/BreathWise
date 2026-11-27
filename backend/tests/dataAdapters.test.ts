import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchOpenMeteoForecast,
  parseOpenMeteoForecast,
} from '../src/adapters/openMeteoAdapter.js';
import { fetchCpcbReading, parseCpcbRecords } from '../src/adapters/cpcbAdapter.js';
import type { CityLocation } from '../src/types/air.js';

const DELHI: CityLocation = {
  name: 'Delhi',
  admin1: 'NCT of Delhi',
  country: 'India',
  latitude: 28.65,
  longitude: 77.23,
  timezone: 'Asia/Kolkata',
};

describe('Backend data adapters: parsing, units, and staleness', () => {
  it('parses valid Open-Meteo hourly forecast in µg/m³ and splits today/tomorrow', () => {
    const fixedNow = new Date('2026-11-26T10:00:00+05:30');
    const times = Array.from({ length: 48 }, (_, i) => {
      const day = i < 24 ? '2026-11-26' : '2026-11-27';
      const h = String(i % 24).padStart(2, '0');
      return `${day}T${h}:00`;
    });
    const pm25: number[] = times.map((_, i) => (i % 24 === 14 ? 75 : 160));
    pm25[3] = -5;

    const parsed = parseOpenMeteoForecast(
      {
        hourly_units: { pm2_5: 'μg/m³', pm10: 'μg/m³' },
        hourly: {
          time: times,
          pm2_5: pm25,
          pm10: times.map(() => 220),
          nitrogen_dioxide: times.map(() => 45),
          ozone: times.map(() => 35),
          carbon_monoxide: times.map(() => 900),
          sulphur_dioxide: times.map(() => 12),
        },
      },
      DELHI,
      fixedNow
    );

    expect(parsed.available).toBe(true);
    expect(parsed.isStale).toBe(false);
    expect(parsed.todayHours).toHaveLength(24);
    expect(parsed.tomorrowHours).toHaveLength(24);
    expect(parsed.todayHours[3].pm25).toBeNull();
    expect(parsed.validationWarnings.length).toBeGreaterThan(0);
  });

  it('rejects Open-Meteo response with unexpected units', () => {
    const fixedNow = new Date('2026-11-26T10:00:00+05:30');
    const parsed = parseOpenMeteoForecast(
      {
        hourly_units: { pm2_5: 'ppb' },
        hourly: { time: ['2026-11-26T10:00'], pm2_5: [80] },
      },
      DELHI,
      fixedNow
    );
    expect(parsed.available).toBe(false);
    expect(parsed.reasonIfUnavailable).toContain('Unexpected PM2.5 unit');
  });

  it('computes official CPCB AQI only when >=3 pollutants incl PM2.5/PM10 and fresh', () => {
    const fixedNow = new Date('2026-11-26T18:30:00+05:30');
    const records = [
      {
        city: 'Delhi',
        state: 'Delhi',
        station: 'ITO, Delhi - CPCB',
        last_update: '26-11-2026 17:00:00',
        pollutant_id: 'PM2.5',
        pollutant_avg: '115',
        pollutant_unit: 'µg/m³',
      },
      {
        city: 'Delhi',
        state: 'Delhi',
        station: 'ITO, Delhi - CPCB',
        last_update: '26-11-2026 17:00:00',
        pollutant_id: 'PM10',
        pollutant_avg: '180',
        pollutant_unit: 'µg/m³',
      },
      {
        city: 'Delhi',
        state: 'Delhi',
        station: 'ITO, Delhi - CPCB',
        last_update: '26-11-2026 17:00:00',
        pollutant_id: 'CO',
        pollutant_avg: '1500',
        pollutant_unit: 'ug/m3',
      },
    ];

    const res = parseCpcbRecords(records, 'Delhi', 28.65, 77.23, fixedNow);
    expect(res.available).toBe(true);
    expect(res.isStale).toBe(false);
    expect(res.dominantPollutant).toBe('PM2.5');
    expect(res.categoryKey).toBe('poor');
    expect(res.aqiValue).toBeGreaterThanOrEqual(201);
  });

  it('parses live data.gov.in AQI sub-index schema (avg_value/min_value/max_value)', () => {
    const fixedNow = new Date('2026-11-26T23:30:00+05:30');
    const records = [
      {
        city: 'Delhi',
        state: 'Delhi',
        station: 'Mandir Marg, Delhi - DPCC',
        last_update: '26-11-2026 23:00:00',
        pollutant_id: 'PM2.5',
        min_value: '55',
        max_value: '328',
        avg_value: '179',
      },
      {
        city: 'Delhi',
        state: 'Delhi',
        station: 'Mandir Marg, Delhi - DPCC',
        last_update: '26-11-2026 23:00:00',
        pollutant_id: 'PM10',
        min_value: '78',
        max_value: '179',
        avg_value: '129',
      },
      {
        city: 'Delhi',
        state: 'Delhi',
        station: 'Mandir Marg, Delhi - DPCC',
        last_update: '26-11-2026 23:00:00',
        pollutant_id: 'CO',
        min_value: '5',
        max_value: '82',
        avg_value: '36',
      },
    ];

    const res = parseCpcbRecords(records, 'Delhi', 28.65, 77.23, fixedNow);
    expect(res.available).toBe(true);
    expect(res.aqiValue).toBe(179);
    expect(res.dominantPollutant).toBe('PM2.5');
    expect(res.categoryKey).toBe('moderate');
  });

  it('refuses to compute overall CPCB AQI when stale or fewer than 3 pollutants', () => {
    const fixedNow = new Date('2026-11-26T18:30:00+05:30');
    const twoPollutantsOnly = parseCpcbRecords(
      [
        {
          city: 'Delhi',
          station: 'Test Station',
          last_update: '26-11-2026 17:30:00',
          pollutant_id: 'PM2.5',
          pollutant_avg: '110',
        },
        {
          city: 'Delhi',
          station: 'Test Station',
          last_update: '26-11-2026 17:30:00',
          pollutant_id: 'NO2',
          pollutant_avg: '55',
        },
      ],
      'Delhi',
      28.65,
      77.23,
      fixedNow
    );

    expect(twoPollutantsOnly.available).toBe(true);
    expect(twoPollutantsOnly.aqiValue).toBeNull();

    const staleStation = parseCpcbRecords(
      [
        {
          city: 'Delhi',
          station: 'Old Station',
          last_update: '25-11-2026 08:00:00',
          pollutant_id: 'PM2.5',
          pollutant_avg: '110',
        },
        {
          city: 'Delhi',
          station: 'Old Station',
          last_update: '25-11-2026 08:00:00',
          pollutant_id: 'PM10',
          pollutant_avg: '190',
        },
        {
          city: 'Delhi',
          station: 'Old Station',
          last_update: '25-11-2026 08:00:00',
          pollutant_id: 'NO2',
          pollutant_avg: '50',
        },
      ],
      'Delhi',
      28.65,
      77.23,
      fixedNow
    );
    expect(staleStation.isStale).toBe(true);
    expect(staleStation.aqiValue).toBeNull();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports explicit HTTP and network errors instead of silent empty fallbacks', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Upstream error', { status: 503 }))
    );

    const cpcbErr = await fetchCpcbReading('Delhi', 28.65, 77.23, 'dummy-key');
    expect(cpcbErr.available).toBe(false);
    expect(cpcbErr.reasonIfUnavailable).toContain('HTTP 503');

    const meteoErr = await fetchOpenMeteoForecast(DELHI);
    expect(meteoErr.available).toBe(false);
    expect(meteoErr.reasonIfUnavailable).toContain('HTTP 503');
  });
});
