import type { AirQualityBundle, CityLocation } from '../types/air.js';
import { fetchCpcbReading } from '../adapters/cpcbAdapter.js';
import { fetchOpenMeteoForecast } from '../adapters/openMeteoAdapter.js';

/**
 * Fetches Official CPCB station measurements and Open-Meteo hourly modeled forecasts
 * in parallel without ever conflating or mixing scales.
 */
export async function fetchBundledAirQuality(
  location: CityLocation,
  cpcbApiKey?: string
): Promise<AirQualityBundle> {
  const [cpcb, forecast] = await Promise.all([
    fetchCpcbReading(location.name, location.latitude, location.longitude, cpcbApiKey),
    fetchOpenMeteoForecast(location),
  ]);

  let origin: AirQualityBundle['origin'] = 'unavailable';
  if (cpcb.available && forecast.available) {
    origin = 'hybrid_cpcb_and_forecast';
  } else if (cpcb.available) {
    origin = 'cpcb_measured';
  } else if (forecast.available) {
    origin = 'open_meteo_forecast';
  }

  const limitations: string[] = [];
  if (cpcb.available) limitations.push(cpcb.stationScopeNote);
  else if (cpcb.reasonIfUnavailable) limitations.push(cpcb.reasonIfUnavailable);
  if (forecast.available) limitations.push(forecast.modelCoverageNote);
  else if (forecast.reasonIfUnavailable) limitations.push(forecast.reasonIfUnavailable);

  return {
    location,
    fetchedAtIso: new Date().toISOString(),
    origin,
    isCached: false,
    isStale: (!forecast.available || forecast.isStale) && (!cpcb.available || cpcb.isStale),
    cpcb,
    forecast,
    limitations,
  };
}
