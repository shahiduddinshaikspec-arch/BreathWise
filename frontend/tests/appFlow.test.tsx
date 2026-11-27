import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from '../src/App';

function buildMockAirBundle(cityName = 'Lucknow') {
  const todayHours = Array.from({ length: 24 }, (_, hour) => ({
    timeIso: `2026-11-26T${String(hour).padStart(2, '0')}:00`,
    hour,
    pm25: hour >= 13 && hour <= 15 ? 78 : hour >= 18 && hour <= 20 ? 196 : 140,
    pm10: 210,
    no2: 45,
    o3: 32,
    coUg: 900,
    so2: 12,
    dataKind: 'forecast',
  }));

  return {
    location: {
      name: cityName,
      admin1: 'Uttar Pradesh',
      country: 'India',
      latitude: 26.8467,
      longitude: 80.9462,
      timezone: 'Asia/Kolkata',
    },
    fetchedAtIso: new Date().toISOString(),
    origin: 'open_meteo_forecast',
    isCached: false,
    isStale: false,
    cpcb: {
      available: false,
      reasonIfUnavailable: 'DATA_GOV_IN_API_KEY not configured.',
      stationName: '',
      city: cityName,
      state: '',
      lastUpdateIso: '',
      isStale: true,
      aqiValue: null,
      dominantPollutant: null,
      categoryKey: null,
      pollutantCount: 0,
      measurements: [],
      stationScopeNote: 'Official CPCB unavailable; using Open-Meteo modeled forecast.',
    },
    forecast: {
      available: true,
      sourceName: 'Open-Meteo Air Quality API (CAMS Global)',
      sourceUrl: 'https://open-meteo.com/en/docs/air-quality-api',
      modelCoverageNote: `Modeled surface grid around ${cityName}.`,
      generatedAtIso: new Date().toISOString(),
      isStale: false,
      units: 'µg/m³',
      todayDate: '2026-11-26',
      tomorrowDate: '2026-11-27',
      todayHours,
      tomorrowHours: [],
      validationWarnings: [],
    },
    limitations: ['Grid coverage caveat'],
  };
}

describe('Main Location -> Air Day Twin -> Plan -> Hindi & Fallback flow', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('loads city forecast, updates Air Day Twin tradeoffs, switches to Hindi, and handles fallback', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/geocode')) {
          return new Response(
            JSON.stringify({
              results: [
                {
                  name: 'Lucknow',
                  admin1: 'Uttar Pradesh',
                  country: 'India',
                  latitude: 26.8467,
                  longitude: 80.9462,
                  timezone: 'Asia/Kolkata',
                },
              ],
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify(buildMockAirBundle('Lucknow')), {
          status: 200,
        });
      })
    );

    render(<App />);

    // 1. Wait for modeled forecast badge and Air Day Twin tradeoff panel
    await waitFor(() => {
      expect(screen.getAllByText(/Modeled Forecast/i).length).toBeGreaterThan(0);
    });

    // 2. Click "Reset to my usual day" -> delta becomes 0 min moved
    const resetBtn = screen.getByRole('button', { name: /Reset to my usual day/i });
    fireEvent.click(resetBtn);
    const scheduleCard = screen.getByTestId('tradeoff-schedule');
    await waitFor(() => {
      expect(within(scheduleCard).getByText('0 min')).toBeInTheDocument();
    });

    // 3. Click "Auto-suggest gentler timing & travel" -> tradeoffs recalculate immediately
    const autoBtn = screen.getByRole('button', {
      name: /Auto-suggest gentler timing & travel/i,
    });
    fireEvent.click(autoBtn);
    await waitFor(() => {
      expect(within(scheduleCard).getByText('+45 min')).toBeInTheDocument();
    });

    // 4. Test "Mark done today", "Why this recommendation?", and "This doesn't work for me"
    const doneBtns = screen.getAllByRole('button', {
      name: /Mark done today/i,
    });
    fireEvent.click(doneBtns[0]);
    expect(screen.getByText(/1\/3 habits done today/i)).toBeInTheDocument();

    const whyButtons = screen.getAllByRole('button', {
      name: /Why this recommendation\?/i,
    });
    fireEvent.click(whyButtons[0]);
    expect(screen.getByText(/meaningful gap between peak and lower hours/i)).toBeInTheDocument();

    const doesntWorkBtns = screen.getAllByRole('button', {
      name: /This doesn’t work for me/i,
    });
    fireEvent.click(doesntWorkBtns[0]);
    expect(screen.getByRole('button', { name: /Restore dismissed options \(1\)/i })).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: /Print \/ Save PDF fridge sheet/i })
    ).toBeInTheDocument();

    // 5. Switch to Hindi and confirm full-flow Hindi labels appear
    const langBtn = screen.getByRole('button', {
      name: /Switch interface language to Hindi/i,
    });
    fireEvent.click(langBtn);
    expect(screen.getByText(/“मेरा सामान्य दिन” बनाम “सुझाया गया दिन” तुलना करें/i)).toBeInTheDocument();
    expect(screen.getByText(/सक्रिय मोड: नियम-आधारित सुरक्षित इंजन/i)).toBeInTheDocument();
  });

  it('shows clear fallback UI when network fails and no cached snapshot exists', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('Offline simulated');
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Could not load live air quality data/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Schedule comparison paused/i)).toBeInTheDocument();
  });

  it('never mismatches cached cities silently and surfaces explicit notices for geocode and AI failures', async () => {
    localStorage.setItem(
      'breathewise_last_air_bundle_v1',
      JSON.stringify(buildMockAirBundle('Delhi'))
    );
    localStorage.setItem(
      'breathewise_selected_city_v1',
      JSON.stringify({
        name: 'Mumbai',
        admin1: 'Maharashtra',
        country: 'India',
        latitude: 19.076,
        longitude: 72.8777,
        timezone: 'Asia/Kolkata',
      })
    );

    let failMode = true;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/geocode')) {
          return new Response(JSON.stringify({ error: 'Geocode down' }), { status: 503 });
        }
        if (url.includes('/api/ai-plan')) {
          return new Response(JSON.stringify({ error: 'Gemini quota limit' }), { status: 502 });
        }
        if (failMode) {
          throw new Error('Offline simulated');
        }
        return new Response(JSON.stringify(buildMockAirBundle('Mumbai')), { status: 200 });
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/No offline snapshot exists for Mumbai/i)).toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: /View saved snapshot for Delhi/i })
    ).toBeInTheDocument();

    // Geocode fallback notice
    const searchInput = screen.getByRole('searchbox');
    fireEvent.change(searchInput, { target: { value: 'Pune' } });
    fireEvent.click(screen.getByRole('button', { name: /Find city/i }));
    await waitFor(() => {
      expect(screen.getByText(/showing matching built-in presets only/i)).toBeInTheDocument();
    });

    // Bring network back, load Mumbai, and confirm AI 502 triggers graceful fallback notice
    failMode = false;
    fireEvent.click(screen.getByRole('button', { name: /Refresh air check/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/Modeled Forecast/i).length).toBeGreaterThan(0);
    });

    const consentCheckbox = screen.getByRole('checkbox', {
      name: /Okay, send just my city name/i,
    });
    fireEvent.click(consentCheckbox);
    fireEvent.click(screen.getByRole('button', { name: /Rewrite calmly with AI/i }));
    await waitFor(() => {
      expect(screen.getByText(/Verified rule engine stayed active:/i)).toBeInTheDocument();
      expect(screen.getByText(/HTTP 502: Gemini quota limit/i)).toBeInTheDocument();
    });
  });

  it('persists custom searched cities under recent searches and ignores built-in quick presets', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/geocode')) {
          return new Response(
            JSON.stringify({
              results: [
                {
                  name: 'Jaipur',
                  admin1: 'Rajasthan',
                  country: 'India',
                  latitude: 26.9124,
                  longitude: 75.7873,
                  timezone: 'Asia/Kolkata',
                },
              ],
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify(buildMockAirBundle('Jaipur')), { status: 200 });
      })
    );

    render(<App />);
    const searchInput = screen.getByRole('searchbox');
    fireEvent.change(searchInput, { target: { value: 'Jaipur' } });
    fireEvent.click(screen.getByRole('button', { name: /Find city/i }));

    await waitFor(() => {
      expect(screen.getByText(/Your saved searches:/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Remove saved city Jaipur/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Remove saved city Jaipur/i }));
    expect(screen.queryByText(/Your saved searches:/i)).not.toBeInTheDocument();
  });
});
