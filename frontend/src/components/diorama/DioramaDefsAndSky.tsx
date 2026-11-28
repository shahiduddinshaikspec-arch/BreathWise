import React from 'react';
import { DIORAMA_INK } from './dioramaGeometry';

interface DioramaDefsAndSkyProps {
  uid: string;
  isSuggested: boolean;
  isNight: boolean;
  orbX: number;
  orbY: number;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  hazeOpacity: number;
  metroClipPoly: string;
  roadClipPoly: string;
}

const NIGHT_STARS: Array<[number, number, number, string, string]> = [
  [44, 28, 2.5, '#ffd84d', '0s'],
  [106, 22, 2.0, '#ffffff', '0.6s'],
  [154, 42, 2.2, '#5bc9fe', '1.1s'],
  [356, 24, 2.3, '#ffd84d', '0.4s'],
  [404, 52, 2.0, '#ffffff', '1.4s'],
  [498, 26, 2.4, '#5bc9fe', '0.9s'],
  [68, 66, 1.8, '#ffffff', '1.7s'],
  [484, 62, 1.8, '#ffd84d', '0.3s'],
];

/** Renders SVG gradient/clip definitions, dynamic day/night sky orbs, and distant skyline. */
export const DioramaDefsAndSky: React.FC<DioramaDefsAndSkyProps> = ({
  uid,
  isSuggested,
  isNight,
  orbX,
  orbY,
  skyTop,
  skyMid,
  skyBottom,
  hazeOpacity,
  metroClipPoly,
  roadClipPoly,
}) => (
  <>
    <defs>
      <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={skyTop} />
        <stop offset="56%" stopColor={skyMid} />
        <stop offset="100%" stopColor={skyBottom} />
      </linearGradient>

      <linearGradient id={`${uid}-smog`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={isSuggested ? '#5bc9fe' : '#ff7daf'} stopOpacity="0" />
        <stop
          offset="68%"
          stopColor={isSuggested ? '#5bc9fe' : '#ff7daf'}
          stopOpacity={isSuggested ? hazeOpacity * 0.45 : hazeOpacity}
        />
        <stop
          offset="100%"
          stopColor={isSuggested ? '#5bc9fe' : '#ff7daf'}
          stopOpacity={isSuggested ? hazeOpacity * 0.72 : Math.min(0.56, hazeOpacity + 0.12)}
        />
      </linearGradient>

      <radialGradient id={`${uid}-lamp-glow`} cx="50%" cy="35%" r="60%">
        <stop offset="0%" stopColor="#ffd84d" stopOpacity="0.46" />
        <stop offset="100%" stopColor="#ffd84d" stopOpacity="0" />
      </radialGradient>

      <pattern id={`${uid}-dots`} width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.05" fill="#ffffff" opacity="0.07" />
      </pattern>

      <pattern id={`${uid}-awning`} width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="5" height="10" fill="#ff7daf" />
        <rect x="5" width="5" height="10" fill="#fff8dc" />
      </pattern>

      <clipPath id={`${uid}-metro-clip`}>
        <polygon points={metroClipPoly} />
      </clipPath>

      <clipPath id={`${uid}-road-clip`}>
        <polygon points={roadClipPoly} />
      </clipPath>
    </defs>

    <rect x="0" y="0" width="540" height="296" fill={`url(#${uid}-sky)`} />
    <rect x="0" y="0" width="540" height="185" fill={`url(#${uid}-dots)`} />

    {isNight ? (
      <g>
        {NIGHT_STARS.map(([sx, sy, sr, col, delay], i) => (
          <circle
            key={i}
            cx={sx}
            cy={sy}
            r={sr}
            fill={col}
            className="bw-25d-star"
            style={{ animationDelay: delay }}
          />
        ))}
        <circle cx={orbX} cy={orbY} r="21" fill="#fff8dc" opacity="0.14" />
        <circle cx={orbX} cy={orbY} r="13.5" fill="#fff8dc" stroke={DIORAMA_INK} strokeWidth="2.1" />
        <circle cx={orbX + 5} cy={orbY - 3} r="10.2" fill={skyTop} />
      </g>
    ) : (
      <g>
        <circle cx={orbX} cy={orbY} r="24" fill={isSuggested ? '#ffd84d' : '#ff7daf'} opacity="0.22" />
        <circle
          cx={orbX}
          cy={orbY}
          r="14"
          fill={isSuggested ? '#ffd84d' : '#ff9bc2'}
          stroke={DIORAMA_INK}
          strokeWidth="2.1"
        />
        <g opacity={isSuggested ? 0.88 : 0.52} stroke={DIORAMA_INK} strokeWidth="1.5">
          {orbX < 250 ? (
            <path
              d="M412 46 H458 A9 9 0 0 0 456 30 A12 12 0 0 0 431 28 A9 9 0 0 0 412 46 Z"
              fill={isSuggested ? '#ffffff' : '#ffd1e3'}
            />
          ) : (
            <path
              d="M68 48 H114 A9 9 0 0 0 112 32 A12 12 0 0 0 87 30 A9 9 0 0 0 68 48 Z"
              fill={isSuggested ? '#ffffff' : '#ffd1e3'}
            />
          )}
        </g>
      </g>
    )}

    <path
      d="M0,168 L0,104 L36,104 L36,78 L78,78 L78,118 L120,118 L120,70 L166,70 L166,108 L230,108 L230,76 L274,76 L274,114 L360,114 L360,72 L408,72 L408,108 L468,108 L468,80 L512,80 L512,116 L540,116 L540,174 Z"
      fill="#111524"
      opacity="0.56"
    />
  </>
);
