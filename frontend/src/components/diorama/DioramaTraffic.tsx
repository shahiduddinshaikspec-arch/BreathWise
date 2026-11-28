import React from 'react';
import type { TravelMode } from '../../types/air';
import { DIORAMA_INK, IsoBox, iso } from './dioramaGeometry';

interface DioramaTrafficProps {
  uid: string;
  isSuggested: boolean;
  isNight: boolean;
  hazeOpacity: number;
  modes: Set<TravelMode>;
}

/** Renders the elevated Metro viaduct, street traffic loops clipped cleanly to deck bounds, and haze veil. */
export const DioramaTraffic: React.FC<DioramaTrafficProps> = ({
  uid,
  isSuggested,
  isNight,
  hazeOpacity,
  modes,
}) => {
  const hasMetro = modes.has('transit');
  const hasCar = modes.has('car_auto');
  const hasTwoWheeler = modes.has('two_wheeler');
  const hasCycle = modes.has('cycle');
  const hasWalk = modes.has('walk');

  const metroMid = iso(10.8, 5.45, 4.4);
  const autoMid = iso(11.0, 10.75, 0.08);
  const scooterMid = iso(11.0, 8.65, 0.08);
  const cycleMid = iso(11.0, 6.95, 0.12);
  const walkerMid = iso(11.0, 5.15, 0.25);

  return (
    <>
      {/* Elevated Metro Viaduct & 3-Car Continuous Loop */}
      <g>
        {[2.2, 7.4, 12.6, 18.2].map((px) => (
          <IsoBox key={px} gx={px} gz={5.1} gy={0.28} w={0.7} d={0.7} h={3.75} topColor="#475069" leftColor="#2d3347" rightColor="#202534" strokeWidth={1.4} />
        ))}
        <IsoBox gx={0.2} gz={4.85} gy={4.0} w={21.6} d={1.2} h={0.42} topColor="#505873" leftColor="#394057" rightColor="#282d3f" strokeWidth={1.65} />
        {[4.2, 10.6, 17.0].map((mx) => {
          const p0 = iso(mx, 5.0, 4.42);
          const p1 = iso(mx, 5.0, 5.65);
          return <line key={mx} x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke="#cbd5e1" strokeWidth="1.5" />;
        })}

        <g clipPath={`url(#${uid}-metro-clip)`}>
          <g transform={`translate(${metroMid[0]}, ${metroMid[1]})`} opacity={hasMetro ? 1 : 0.44}>
            <g className={hasMetro ? 'bw-25d-metro-anim' : undefined}>
              {[
                { ox: -4.2, col: '#ff7daf' },
                { ox: -2.0, col: '#5bc9fe' },
                { ox: 0.2, col: '#4285f4' },
              ].map((car, i) => {
                const cBase = iso(car.ox, 0, 0);
                const tX = cBase[0] - iso(0, 0, 0)[0];
                const tY = cBase[1] - iso(0, 0, 0)[1];
                return (
                  <g key={i} transform={`translate(${tX}, ${tY})`}>
                    {i === 2 && hasMetro && (
                      <polygon points="26,2 66,18 58,31 22,12" fill="#ffd84d" opacity={isNight ? 0.44 : 0.18} />
                    )}
                    <polygon points="0,0 22,11 22,20 0,9" fill="#e8dfc2" stroke={DIORAMA_INK} strokeWidth="1.35" strokeLinejoin="round" />
                    <polygon points="0,0 7.5,-3.8 29.5,7.2 22,11" fill="#fff8dc" stroke={DIORAMA_INK} strokeWidth="1.35" strokeLinejoin="round" />
                    <polygon points="22,11 29.5,7.2 29.5,16.2 22,20" fill={i === 2 ? '#ffd84d' : '#cbd5e1'} stroke={DIORAMA_INK} strokeWidth="1.35" strokeLinejoin="round" />
                    <polygon points="3.5,4.2 19,11.9 19,15.8 3.5,8.1" fill={car.col} stroke={DIORAMA_INK} strokeWidth="0.9" />
                  </g>
                );
              })}
            </g>
          </g>
        </g>
      </g>

      {/* Street Traffic Loops */}
      <g clipPath={`url(#${uid}-road-clip)`}>
        {hasWalk && (
          <g transform={`translate(${walkerMid[0]}, ${walkerMid[1]})`}>
            <g className="bw-25d-walk-anim" stroke={DIORAMA_INK} strokeWidth="1.4" strokeLinejoin="round">
              <ellipse cx="0" cy="7" rx="4.5" ry="2.2" fill="#090a0f" opacity="0.4" stroke="none" />
              <line x1="-1.8" y1="2" x2="-3" y2="7" stroke="#e2e8f0" strokeWidth="2.1" strokeLinecap="round" />
              <line x1="1.8" y1="2" x2="3" y2="7" stroke="#e2e8f0" strokeWidth="2.1" strokeLinecap="round" />
              <rect x="-3.4" y="-5.2" width="6.8" height="7.8" rx="2.2" fill="#5bc9fe" />
              <circle cx="0" cy="-8.8" r="3.4" fill="#fff8dc" />
            </g>
          </g>
        )}

        {hasCycle && (
          <g transform={`translate(${cycleMid[0]}, ${cycleMid[1]})`}>
            <g className="bw-25d-cycle-anim">
              <ellipse cx="8" cy="9" rx="11.5" ry="4.2" fill="#090a0f" opacity="0.42" />
              <circle cx="0" cy="4" r="4.8" fill="none" stroke="#5bc9fe" strokeWidth="2.1" />
              <circle cx="17" cy="12.5" r="4.8" fill="none" stroke="#5bc9fe" strokeWidth="2.1" />
              <polyline points="0,4 7.5,1 14.5,5.5 17,12.5 6.5,7.2 0,4" fill="none" stroke="#ffd84d" strokeWidth="1.9" strokeLinejoin="round" />
              <rect x="4.5" y="-7.5" width="6.5" height="8.5" rx="2.2" fill="#34d399" stroke={DIORAMA_INK} strokeWidth="1.3" />
              <path d="M5 -5 q -7 -2 -11 1" fill="none" stroke="#5bc9fe" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="8.5" cy="-10.5" r="3.4" fill="#fff8dc" stroke={DIORAMA_INK} strokeWidth="1.3" />
            </g>
          </g>
        )}

        {hasTwoWheeler && (
          <g transform={`translate(${scooterMid[0]}, ${scooterMid[1]})`}>
            <g className="bw-25d-scooter-anim">
              {!isSuggested && <circle cx="-9" cy="-2" r="3.8" fill="#ff7daf" stroke={DIORAMA_INK} strokeWidth="1.1" opacity="0.78" />}
              <circle cx="0" cy="4" r="4.3" fill="#ffffff" stroke={DIORAMA_INK} strokeWidth="1.8" />
              <circle cx="17" cy="12.5" r="4.3" fill="#ffffff" stroke={DIORAMA_INK} strokeWidth="1.8" />
              <polygon points="-1,0 14,7.5 18,2.5 4.5,-4" fill="#ff7daf" stroke={DIORAMA_INK} strokeWidth="1.5" strokeLinejoin="round" />
              <rect x="3.5" y="-10" width="6.8" height="9" rx="2.2" fill="#ffd84d" stroke={DIORAMA_INK} strokeWidth="1.3" />
              <circle cx="8.5" cy="-12.5" r="3.6" fill="#ff7daf" stroke={DIORAMA_INK} strokeWidth="1.3" />
            </g>
          </g>
        )}

        {hasCar && (
          <g transform={`translate(${autoMid[0]}, ${autoMid[1]})`}>
            <g className="bw-25d-auto-anim">
              <polygon points="-4,10 19,21.5 31,15.5 8,4" fill="#07080d" opacity="0.52" />
              {!isSuggested && (
                <g fill="#ff7daf" stroke={DIORAMA_INK} strokeWidth="1.2" opacity="0.82">
                  <circle cx="-6" cy="3" r="3.8" />
                  <circle cx="-13" cy="-2" r="5" />
                  <circle cx="-22" cy="-7" r="5.8" opacity="0.55" />
                </g>
              )}
              <polygon points="23,6 58,20 50,31 21,14" fill="#ffd84d" opacity={isNight ? 0.44 : 0.14} />
              <polygon points="0,0 19,9.5 19,16.5 0,7" fill="#16a34a" stroke={DIORAMA_INK} strokeWidth="1.6" strokeLinejoin="round" />
              <polygon points="19,9.5 27.5,5.2 27.5,12.2 19,16.5" fill="#14803d" stroke={DIORAMA_INK} strokeWidth="1.6" strokeLinejoin="round" />
              <polygon points="1,-8.5 18,0 19,9.5 0,0" fill="#ffd84d" stroke={DIORAMA_INK} strokeWidth="1.6" strokeLinejoin="round" />
              <polygon points="1,-8.5 9.5,-12.8 26.5,-4.3 18,0" fill="#ffea85" stroke={DIORAMA_INK} strokeWidth="1.6" strokeLinejoin="round" />
              <polygon points="18,0 25.5,-3.8 26.5,4.8 19,8.5" fill="#dcf4ff" stroke={DIORAMA_INK} strokeWidth="1.3" strokeLinejoin="round" />
              <circle cx="4.5" cy="9.5" r="3.8" fill="#181920" stroke="#ffffff" strokeWidth="1.35" />
              <circle cx="20" cy="16.8" r="3.8" fill="#181920" stroke="#ffffff" strokeWidth="1.35" />
            </g>
          </g>
        )}
      </g>

      {/* Atmospheric Haze Veil or Breeze Arcs */}
      {isSuggested ? (
        <g fill="none" stroke="#5bc9fe" strokeLinecap="round" opacity="0.45" pointerEvents="none">
          <path d="M58,76 Q148,58 238,76" strokeWidth="2.4" />
          <path d="M312,62 Q404,46 488,64" strokeWidth="2.2" />
        </g>
      ) : (
        <g pointerEvents="none" opacity={Math.min(0.68, hazeOpacity * 1.15)}>
          <ellipse cx="235" cy="202" rx="145" ry="22" fill="#ff7daf" opacity="0.22" />
          <ellipse cx="320" cy="222" rx="130" ry="18" fill="#ff9bc2" opacity="0.18" />
        </g>
      )}

      <rect
        x="0"
        y={isSuggested ? 132 : 112}
        width="540"
        height={isSuggested ? 164 : 184}
        fill={`url(#${uid}-smog)`}
        pointerEvents="none"
      />
    </>
  );
};
