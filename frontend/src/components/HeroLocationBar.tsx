import React, { useState } from 'react';
import { Compass, MapPin, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { CityLocation } from '../types/air';
import type { TranslationDict } from '../i18n/en';
import type { CitySearchResult } from '../services/airApi';
import { PRESET_INDIAN_CITIES } from '../data/cpcbReference';
import {
  loadRecentCities,
  removeRecentCity,
  saveRecentCity,
} from '../services/storage';
import { GradientText } from './ReactBitsPrimitives';

interface HeroLocationBarProps {
  t: TranslationDict;
  selectedCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  onSearchQuery: (q: string) => Promise<CitySearchResult>;
  onUseBrowserLocation: () => Promise<void> | void;
  isLocating: boolean;
  locationError: string | null;
  locationNotice?: string | null;
  reduceMotion?: boolean;
  liveVibeText?: string;
}

export const HeroLocationBar: React.FC<HeroLocationBarProps> = ({
  t,
  selectedCity,
  onSelectCity,
  onSearchQuery,
  onUseBrowserLocation,
  isLocating,
  locationError,
  locationNotice,
  reduceMotion = false,
  liveVibeText,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>([]);
  const [recentCities, setRecentCities] = useState<CityLocation[]>(() => loadRecentCities());
  const [searchFallbackNotice, setSearchFallbackNotice] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [noMatch, setNoMatch] = useState(false);

  const pickSearchedCity = (city: CityLocation) => {
    setRecentCities(saveRecentCity(city));
    onSelectCity(city);
    setResults([]);
    setQuery(city.name);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setNoMatch(false);
    setSearchFallbackNotice(null);
    try {
      const outcome = await onSearchQuery(query);
      setResults(outcome.results);
      if (outcome.isFallback && outcome.fallbackReason) {
        setSearchFallbackNotice(outcome.fallbackReason);
      }
      if (outcome.results.length === 0) {
        setNoMatch(true);
      } else if (outcome.results.length === 1 && !outcome.isFallback) {
        pickSearchedCity(outcome.results[0]);
      }
    } finally {
      setSearching(false);
    }
  };

  return (
    <section id="top" className="bw-hero dark-surface">
      <div className="container">
        <div className="bw-hero-grid">
          <div>
            <span className="bw-pill bw-pill-dark">
              <ShieldCheck size={14} aria-hidden="true" />
              {t.heroTag}
            </span>
            <h1 className="bw-hero-title">
              {t.hero.titlePrefix}{' '}
              <GradientText reduceMotion={reduceMotion}>{t.hero.titleAccent}</GradientText>
            </h1>
            <p className="bw-hero-sub">{t.hero.subtitle}</p>
            <div className="bw-hero-actions">
              <a href="#air-day-twin" className="bw-cta-btn">
                {t.hero.primaryCta}
              </a>
              <span className="bw-hero-privacy-tip">{t.controls.lowBandwidthTip}</span>
            </div>
            {liveVibeText && (
              <div className="bw-hero-vibe-strip">
                <Sparkles size={16} color="#ffd84d" aria-hidden="true" />
                <span>
                  <strong style={{ color: '#ffd84d' }}>{t.hero.liveVibePrefix}:</strong>{' '}
                  {liveVibeText}
                </span>
              </div>
            )}
          </div>

          <div className="bw-location-card">
            <div className="bw-location-top">
              <div className="bw-location-city-wrap">
                <MapPin size={18} color="#5bc9fe" aria-hidden="true" />
                <div>
                  <div className="bw-location-region">
                    {selectedCity.admin1
                      ? `${selectedCity.admin1}, ${selectedCity.country}`
                      : selectedCity.country}
                  </div>
                  <div className="bw-location-name">{selectedCity.name}</div>
                </div>
              </div>

              <button
                type="button"
                className="bw-btn-dark-ghost"
                onClick={onUseBrowserLocation}
                disabled={isLocating}
              >
                <Compass size={15} aria-hidden="true" />
                <span>{isLocating ? t.hero.locating : t.hero.useMyLocation}</span>
              </button>
            </div>

            <form onSubmit={handleSearch} className="bw-search-form" role="search">
              <label htmlFor="city-search-input" className="sr-only">
                {t.hero.searchPlaceholder}
              </label>
              <input
                id="city-search-input"
                type="search"
                className="bw-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.hero.searchPlaceholder}
              />
              <button type="submit" className="bw-cta-btn" disabled={searching}>
                <Search size={16} aria-hidden="true" />
                <span>{t.hero.searchButton}</span>
              </button>
            </form>

            {results.length > 0 && (
              <div
                role="region"
                aria-label="Matching Indian cities"
                className="bw-search-dropdown"
              >
                {results.slice(0, 5).map((city) => (
                  <button
                    key={`${city.name}-${city.latitude}-${city.longitude}`}
                    type="button"
                    className="bw-search-result-btn"
                    onClick={() => pickSearchedCity(city)}
                  >
                    <span>
                      <strong>{city.name}</strong>
                      {city.admin1 ? `, ${city.admin1}` : ''}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: '#5bc9fe', fontWeight: 700 }}>
                      {city.country}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {noMatch && (
              <p
                role="status"
                style={{ margin: '10px 0 0', fontSize: '0.84rem', color: '#fcd34d' }}
              >
                {t.hero.searchEmptyHelp}
              </p>
            )}

            {(searchFallbackNotice || locationNotice) && (
              <div
                role="status"
                style={{
                  marginTop: 10,
                  padding: '8px 11px',
                  borderRadius: 10,
                  background: 'rgba(255, 216, 77, 0.16)',
                  border: '1.5px solid #ffd84d',
                  fontSize: '0.8rem',
                  color: '#fef08a',
                  fontWeight: 600,
                }}
              >
                {searchFallbackNotice || locationNotice}
              </div>
            )}

            {locationError && (
              <div
                role="alert"
                style={{
                  marginTop: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'rgba(255, 125, 175, 0.14)',
                  border: '1px solid rgba(255, 125, 175, 0.4)',
                  fontSize: '0.84rem',
                  color: '#ffe4ef',
                }}
              >
                <strong>{t.hero.locationErrorTitle}:</strong> {t.hero.locationDeniedHelp}
              </div>
            )}

            <div className="bw-city-chips" aria-label={t.hero.popularCities}>
              <span style={{ fontSize: '0.78rem', color: '#b6bccb', marginRight: 2 }}>
                {t.hero.popularCities}
              </span>
              {PRESET_INDIAN_CITIES.slice(0, 7).map((preset) => {
                const active = selectedCity.name === preset.name;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    className="bw-city-chip"
                    aria-pressed={active}
                    onClick={() => {
                      onSelectCity({ ...preset, country: 'India' });
                      setResults([]);
                    }}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>

            {recentCities.length > 0 && (
              <div className="bw-city-chips" aria-label={t.hero.recentCities}>
                <span style={{ fontSize: '0.78rem', color: '#bae6fd', marginRight: 2, fontWeight: 700 }}>
                  {t.hero.recentCities}
                </span>
                {recentCities.map((rc) => {
                  const active = selectedCity.name === rc.name;
                  return (
                    <span key={`${rc.name}-${rc.latitude}`} className="bw-recent-chip-wrap">
                      <button
                        type="button"
                        className="bw-city-chip bw-city-chip--recent"
                        aria-pressed={active}
                        onClick={() => {
                          onSelectCity(rc);
                          setResults([]);
                        }}
                      >
                        <MapPin size={12} aria-hidden="true" />
                        <span>{rc.name}</span>
                      </button>
                      <button
                        type="button"
                        className="bw-recent-remove"
                        aria-label={`${t.hero.removeRecentAria} ${rc.name}`}
                        onClick={() => setRecentCities(removeRecentCity(rc.name))}
                      >
                        <X size={11} aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
