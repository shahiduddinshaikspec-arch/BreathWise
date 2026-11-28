import React from 'react';
import type { TravelMode } from '../types/air';
import type { AirVibeTier } from '../utils/laymanTranslator';
import { iso, pts } from './diorama/dioramaGeometry';
import { DioramaDefsAndSky } from './diorama/DioramaDefsAndSky';
import { DioramaArchitecture } from './diorama/DioramaArchitecture';
import { DioramaTraffic } from './diorama/DioramaTraffic';

interface IsometricCityDioramaProps {
  mode: 'usual' | 'suggested';
  cityName: string;
  title: string;
  avgPm25: number | null;
  tier: AirVibeTier;
  focusHour: number;
  isNight: boolean;
  modes: Set<TravelMode>;
  skyTop: string;
  skyBottom: string;
  ariaLabel: string;
}

function resolveSkyMid(isSuggested: boolean, isNight: boolean, tier: AirVibeTier): string {
  if (isNight) return isSuggested ? '#16294b' : '#261b3e';
  if (isSuggested) return tier === 'very_high' ? '#493152' : '#21547d';
  return tier === 'very_high' ? '#582942' : '#432b4f';
}

function resolveHazeOpacity(avgPm25: number | null, tier: AirVibeTier): number {
  if (avgPm25 !== null) {
    return +Math.min(0.56, Math.max(0.08, avgPm25 / 380)).toFixed(2);
  }
  const byTier: Record<AirVibeTier, number> = {
    very_high: 0.44,
    high: 0.32,
    elevated: 0.16,
    lower: 0.08,
  };
  return byTier[tier] ?? 0.16;
}

/**
 * Rich, zero-lag 2.5D Isometric Indian Urban Vector Diorama featuring mathematical
 * 3-face architecture, yellow-charcoal curbs, Sintex rooftop tanks, Chai Tapri stall,
 * solar panels, elevated Metro viaduct, one-way traffic loops, and day/night skies.
 */
export const IsometricCityDiorama: React.FC<IsometricCityDioramaProps> = ({
  mode,
  cityName,
  title,
  avgPm25,
  tier,
  focusHour,
  isNight,
  modes,
  skyTop,
  skyBottom,
  ariaLabel,
}) => {
  const isSuggested = mode === 'suggested';
  const uid = `iso-${mode}`;
  const orbX = isNight ? (focusHour >= 18 ? 444 : 88) : focusHour < 11 ? 94 : 444;
  const orbY = 34;

  const metroClipPoly = pts([
    iso(0.2, 4.7, 7.2),
    iso(21.8, 4.7, 7.2),
    iso(21.8, 6.2, 3.6),
    iso(0.2, 6.2, 3.6),
  ]);
  const roadClipPoly = pts([
    iso(0.2, 4.5, 3.0),
    iso(21.8, 4.5, 3.0),
    iso(21.8, 12.9, -0.3),
    iso(0.2, 12.9, -0.3),
  ]);

  const skyMid = resolveSkyMid(isSuggested, isNight, tier);
  const hazeOpacity = resolveHazeOpacity(avgPm25, tier);

  return (
    <div className="bw-25d-stage">
      <svg
        viewBox="0 0 540 296"
        role="img"
        aria-label={`${cityName} — ${title} (${ariaLabel})`}
        className="bw-25d-svg"
      >
        <DioramaDefsAndSky
          uid={uid}
          isSuggested={isSuggested}
          isNight={isNight}
          orbX={orbX}
          orbY={orbY}
          skyTop={skyTop}
          skyMid={skyMid}
          skyBottom={skyBottom}
          hazeOpacity={hazeOpacity}
          metroClipPoly={metroClipPoly}
          roadClipPoly={roadClipPoly}
        />

        <DioramaArchitecture uid={uid} isSuggested={isSuggested} isNight={isNight} />

        <DioramaTraffic
          uid={uid}
          isSuggested={isSuggested}
          isNight={isNight}
          hazeOpacity={hazeOpacity}
          modes={modes}
        />
      </svg>

      <span className="bw-3d-hint" aria-hidden="true">
        2.5D · {isNight ? (focusHour >= 18 ? 'Night' : 'Pre-dawn') : 'Day'}
      </span>
    </div>
  );
};
