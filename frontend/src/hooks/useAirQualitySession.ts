import { useCallback, useEffect, useState } from 'react';
import type { AirQualityBundle, CityLocation } from '../types/air';
import { fetchAirQuality, reverseLocate } from '../services/airApi';
import { loadSavedCity, saveCity } from '../services/storage';

/**
 * Manages active Indian city selection, offline/online status, browser geolocation,
 * and air quality fetching without silent cross-city cache mismatches.
 */
export function useAirQualitySession() {
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [selectedCity, setSelectedCity] = useState<CityLocation>(() => loadSavedCity());
  const [bundle, setBundle] = useState<AirQualityBundle | null>(null);
  const [loadingAir, setLoadingAir] = useState<boolean>(true);
  const [airError, setAirError] = useState<string | null>(null);
  const [cachedAlternateCity, setCachedAlternateCity] = useState<CityLocation | undefined>(
    undefined
  );
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const loadCityAir = useCallback(async (city: CityLocation) => {
    setLoadingAir(true);
    setAirError(null);
    setCachedAlternateCity(undefined);
    const result = await fetchAirQuality(city);
    setBundle(result.bundle);
    setCachedAlternateCity(result.cachedAlternateCity);
    if (result.errorMessage) {
      setAirError(result.errorMessage);
    }
    setLoadingAir(false);
  }, []);

  useEffect(() => {
    void loadCityAir(selectedCity);
  }, [selectedCity, loadCityAir]);

  const selectCity = useCallback((city: CityLocation) => {
    setSelectedCity(city);
    saveCity(city);
    setLocationError(null);
    setLocationNotice(null);
  }, []);

  const useBrowserLocation = useCallback(
    (onCitySelected?: () => void) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setLocationError('Geolocation is not supported in this browser.');
        return;
      }
      setIsLocating(true);
      setLocationError(null);
      setLocationNotice(null);

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const resolved = await reverseLocate(
              pos.coords.latitude,
              pos.coords.longitude
            );
            selectCity(resolved.location);
            onCitySelected?.();
            if (resolved.isApproximate && resolved.fallbackReason) {
              setLocationNotice(resolved.fallbackReason);
            }
          } catch (err) {
            setLocationError(
              err instanceof Error ? err.message : 'Unable to resolve current coordinates.'
            );
          } finally {
            setIsLocating(false);
          }
        },
        (err) => {
          setIsLocating(false);
          setLocationError(err.message || 'Location permission denied.');
        },
        { timeout: 7000, maximumAge: 300000 }
      );
    },
    [selectCity]
  );

  return {
    isOffline,
    selectedCity,
    bundle,
    loadingAir,
    airError,
    cachedAlternateCity,
    isLocating,
    locationError,
    locationNotice,
    loadCityAir,
    selectCity,
    useBrowserLocation,
  };
}
