import React from 'react';
import type { TravelMode } from '../types/air';
import type { AirVibeTier } from '../utils/laymanTranslator';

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

const INK = '#121318';
// Enlarged isometric projection fills ~86% of 540x296 frame cleanly
const UX = 12.6;
const UY = 6.3;
const H_SCALE = 10.6;
const OX = 216;
const OY = 54;

function iso(gx: number, gz: number, gy = 0): [number, number] {
  const x = +(OX + (gx - gz) * UX).toFixed(1);
  const y = +(OY + (gx + gz) * UY - gy * H_SCALE).toFixed(1);
  return [x, y];
}

function pts(coords: Array<[number, number]>): string {
  return coords.map(([x, y]) => `${x},${y}`).join(' ');
}

interface IsoBoxProps {
  gx: number;
  gz: number;
  gy?: number;
  w: number;
  d: number;
  h: number;
  topColor: string;
  leftColor: string;
  rightColor: string;
  strokeWidth?: number;
  opacity?: number;
}

/** Renders an exact 2.5D isometric 3-face box (top, front-left +z, front-right +x). */
const IsoBox: React.FC<IsoBoxProps> = ({
  gx,
  gz,
  gy = 0,
  w,
  d,
  h,
  topColor,
  leftColor,
  rightColor,
  strokeWidth = 1.5,
  opacity = 1,
}) => {
  const t0 = iso(gx, gz, gy + h);
  const t1 = iso(gx + w, gz, gy + h);
  const t2 = iso(gx + w, gz + d, gy + h);
  const t3 = iso(gx, gz + d, gy + h);

  const b1 = iso(gx + w, gz, gy);
  const b2 = iso(gx + w, gz + d, gy);
  const b3 = iso(gx, gz + d, gy);

  return (
    <g opacity={opacity} stroke={INK} strokeWidth={strokeWidth} strokeLinejoin="round">
      <polygon points={pts([t3, t2, b2, b3])} fill={leftColor} />
      <polygon points={pts([t2, t1, b1, b2])} fill={rightColor} />
      <polygon points={pts([t0, t1, t2, t3])} fill={topColor} />
    </g>
  );
};

/** Renders an isometric flat quad on a horizontal roof or ground plane. */
const IsoPlane: React.FC<{
  gx: number;
  gz: number;
  gy?: number;
  w: number;
  d: number;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}> = ({
  gx,
  gz,
  gy = 0,
  w,
  d,
  fill,
  stroke = INK,
  strokeWidth = 1.15,
  opacity = 1,
}) => (
  <polygon
    points={pts([
      iso(gx, gz, gy),
      iso(gx + w, gz, gy),
      iso(gx + w, gz + d, gy),
      iso(gx, gz + d, gy),
    ])}
    fill={fill}
    stroke={stroke}
    strokeWidth={strokeWidth}
    strokeLinejoin="round"
    opacity={opacity}
  />
);

/** Renders a recessed 2.5D window with dark outer casing and inner mullion divider. */
const IsoWindow: React.FC<{
  wall: 'front' | 'right';
  gx: number;
  gz: number;
  gy: number;
  span: number;
  height: number;
  fill: string;
  showMullion?: boolean;
}> = ({ wall, gx, gz, gy, span, height, fill, showMullion = true }) => {
  const coords: Array<[number, number]> =
    wall === 'front'
      ? [
          iso(gx, gz, gy + height),
          iso(gx + span, gz, gy + height),
          iso(gx + span, gz, gy),
          iso(gx, gz, gy),
        ]
      : [
          iso(gx, gz, gy + height),
          iso(gx, gz + span, gy + height),
          iso(gx, gz + span, gy),
          iso(gx, gz, gy),
        ];

  const mullTop =
    wall === 'front' ? iso(gx + span * 0.5, gz, gy + height) : iso(gx, gz + span * 0.5, gy + height);
  const mullBot =
    wall === 'front' ? iso(gx + span * 0.5, gz, gy) : iso(gx, gz + span * 0.5, gy);

  const sillStart =
    wall === 'front' ? iso(gx - 0.08, gz + 0.06, gy - 0.04) : iso(gx + 0.06, gz - 0.08, gy - 0.04);
  const sillEnd =
    wall === 'front'
      ? iso(gx + span + 0.08, gz + 0.06, gy - 0.04)
      : iso(gx + 0.06, gz + span + 0.08, gy - 0.04);

  return (
    <g>
      <polygon
        points={pts(coords)}
        fill={fill}
        stroke={INK}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {showMullion && (
        <line
          x1={mullTop[0]}
          y1={mullTop[1]}
          x2={mullBot[0]}
          y2={mullBot[1]}
          stroke={INK}
          strokeWidth="0.9"
          opacity="0.72"
        />
      )}
      <line
        x1={sillStart[0]}
        y1={sillStart[1]}
        x2={sillEnd[0]}
        y2={sillEnd[1]}
        stroke="#475569"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </g>
  );
};

/**
 * Rich, zero-lag 2.5D Isometric Indian Urban Vector Diorama featuring mathematical
 * 3-face architecture, black/yellow curbs, Sintex rooftop tanks, Chai Tapri stall,
 * solar panels, elevated Metro viaduct, continuous one-way traffic loops, and auto day/night skies.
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

  // Keep celestial orbs strictly in open left/right sky zones clear of center tower roofs (x = 175..385)
  const orbX = isNight ? (focusHour >= 18 ? 444 : 88) : focusHour < 11 ? 94 : 444;
  const orbY = 34;

  const skyMid = isNight
    ? isSuggested
      ? '#16294b'
      : '#261b3e'
    : isSuggested
      ? '#21547d'
      : tier === 'very_high'
        ? '#582942'
        : '#432b4f';

  const baseHaze =
    tier === 'very_high'
      ? 0.44
      : tier === 'high'
        ? 0.32
        : tier === 'elevated'
          ? 0.16
          : 0.08;
  const hazeOpacity =
    avgPm25 !== null
      ? +Math.min(0.56, Math.max(0.08, avgPm25 / 380)).toFixed(2)
      : baseHaze;

  const hasMetro = modes.has('transit');
  const hasCar = modes.has('car_auto');
  const hasTwoWheeler = modes.has('two_wheeler');
  const hasCycle = modes.has('cycle');
  const hasWalk = modes.has('walk');

  const winWarm = isNight ? '#ffe169' : '#ffd84d';
  const winCool = isNight ? '#7dd3fc' : '#9ae1ff';
  const winDark = '#1a2033';

  // Mid-street anchors for continuous one-way clipped traffic loops
  const metroMid = iso(10.8, 5.45, 4.4);
  const autoMid = iso(11.0, 10.75, 0.08);
  const scooterMid = iso(11.0, 8.65, 0.08);
  const cycleMid = iso(11.0, 6.95, 0.12);
  const walkerMid = iso(11.0, 5.15, 0.25);

  // Exact sloped isometric clip boundaries for elevated viaduct vs street deck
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

  return (
    <div className="bw-25d-stage">
      <svg
        viewBox="0 0 540 296"
        role="img"
        aria-label={`${cityName} — ${title} (${ariaLabel})`}
        className="bw-25d-svg"
      >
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

        {/* 1. Sky Backdrop (zero distracting dotted arcs or sliced dashed stripes) */}
        <rect x="0" y="0" width="540" height="296" fill={`url(#${uid}-sky)`} />
        <rect x="0" y="0" width="540" height="185" fill={`url(#${uid}-dots)`} />

        {/* Sun OR Crescent Moon + Stars */}
        {isNight ? (
          <g>
            {[
              [44, 28, 2.5, '#ffd84d', '0s'],
              [106, 22, 2.0, '#ffffff', '0.6s'],
              [154, 42, 2.2, '#5bc9fe', '1.1s'],
              [356, 24, 2.3, '#ffd84d', '0.4s'],
              [404, 52, 2.0, '#ffffff', '1.4s'],
              [498, 26, 2.4, '#5bc9fe', '0.9s'],
              [68, 66, 1.8, '#ffffff', '1.7s'],
              [484, 62, 1.8, '#ffd84d', '0.3s'],
            ].map(([sx, sy, sr, col, delay], i) => (
              <circle
                key={i}
                cx={Number(sx)}
                cy={Number(sy)}
                r={Number(sr)}
                fill={String(col)}
                className="bw-25d-star"
                style={{ animationDelay: String(delay) }}
              />
            ))}
            <circle cx={orbX} cy={orbY} r="21" fill="#fff8dc" opacity="0.14" />
            <circle cx={orbX} cy={orbY} r="13.5" fill="#fff8dc" stroke={INK} strokeWidth="2.1" />
            <circle cx={orbX + 5} cy={orbY - 3} r="10.2" fill={skyTop} />
          </g>
        ) : (
          <g>
            <circle
              cx={orbX}
              cy={orbY}
              r="24"
              fill={isSuggested ? '#ffd84d' : '#ff7daf'}
              opacity="0.22"
            />
            <circle
              cx={orbX}
              cy={orbY}
              r="14"
              fill={isSuggested ? '#ffd84d' : '#ff9bc2'}
              stroke={INK}
              strokeWidth="2.1"
            />
            <g opacity={isSuggested ? 0.88 : 0.52} stroke={INK} strokeWidth="1.5">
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

        {/* Distant Neighborhood Horizon Framing (bridges corners cleanly) */}
        <path
          d="M0,168 L0,104 L36,104 L36,78 L78,78 L78,118 L120,118 L120,70 L166,70 L166,108 L230,108 L230,76 L274,76 L274,114 L360,114 L360,72 L408,72 L408,108 L468,108 L468,80 L512,80 L512,116 L540,116 L540,174 Z"
          fill="#111524"
          opacity="0.56"
        />

        {/* Soft Cast Shadow Beneath Floating 2.5D Showcase Slab */}
        <polygon
          points={pts([
            iso(0, 0, -1.65),
            iso(22, 0, -1.65),
            iso(22, 13, -1.65),
            iso(0, 13, -1.65),
          ])}
          fill="#050609"
          opacity="0.48"
        />

        {/* 2. Floating 2.5D Isometric Slab */}
        <IsoBox
          gx={0}
          gz={0}
          gy={-1.15}
          w={22}
          d={13}
          h={1.15}
          topColor="#1c202c"
          leftColor="#171a24"
          rightColor="#11131b"
          strokeWidth={2}
        />

        <IsoPlane
          gx={0}
          gz={0}
          gy={-0.38}
          w={22}
          d={13}
          fill="none"
          stroke={isSuggested ? '#5bc9fe' : '#ff7daf'}
          strokeWidth={2.2}
          opacity={0.82}
        />

        {/* Sidewalk Terrace & Curbs */}
        <IsoBox
          gx={0.2}
          gz={0.2}
          gy={0}
          w={21.6}
          d={5.9}
          h={0.28}
          topColor="#3c4359"
          leftColor="#2c3143"
          rightColor="#232837"
          strokeWidth={1.6}
        />

        {/* Sidewalk Tile Expansion Joints */}
        {[4.4, 8.6, 12.8, 17.0].map((tx) => {
          const a = iso(tx, 4.2, 0.29);
          const b = iso(tx, 6.08, 0.29);
          return (
            <line
              key={tx}
              x1={a[0]}
              y1={a[1]}
              x2={b[0]}
              y2={b[1]}
              stroke={INK}
              strokeWidth="0.9"
              opacity="0.55"
            />
          );
        })}

        {/* Classic Indian Alternating Yellow & Charcoal Footpath Curb Blocks */}
        {Array.from({ length: 18 }, (_, idx) => {
          const cx = 0.4 + idx * 1.18;
          return (
            <IsoPlane
              key={idx}
              gx={cx}
              gz={5.95}
              gy={0.29}
              w={0.95}
              d={0.16}
              fill={idx % 2 === 0 ? '#ffd84d' : '#181920'}
              strokeWidth={0.7}
            />
          );
        })}

        {/* Highlighted 2.5D Cyan Cycle Track beside Footpath */}
        <IsoPlane
          gx={0.2}
          gz={6.2}
          gy={0.04}
          w={21.6}
          d={1.45}
          fill={isSuggested ? '#1b6d8f' : '#264459'}
          strokeWidth={1.35}
        />
        {[2.4, 6.8, 11.2, 15.6, 19.8].map((cx) => (
          <IsoPlane
            key={cx}
            gx={cx}
            gz={6.78}
            gy={0.05}
            w={0.95}
            d={0.26}
            fill="#5bc9fe"
            stroke="none"
            opacity={0.88}
          />
        ))}

        {/* Broad Paved 2-Lane Boulevard */}
        <IsoPlane
          gx={0.2}
          gz={7.75}
          gy={0.02}
          w={21.6}
          d={5.0}
          fill="#12151e"
          strokeWidth={1.45}
        />

        {/* Road Lane Divider Dashes */}
        {[1.0, 4.2, 7.4, 10.6, 13.8, 17.0, 19.9].map((dx) => (
          <IsoPlane
            key={dx}
            gx={dx}
            gz={10.05}
            gy={0.04}
            w={1.7}
            d={0.24}
            fill="#fff8dc"
            stroke="none"
            opacity={0.8}
          />
        ))}

        {/* Painted Zebra Crosswalk + Corner Steel Bollard Posts */}
        {[8.05, 8.95, 9.85, 10.75, 11.65].map((zz) => (
          <IsoPlane
            key={zz}
            gx={17.2}
            gz={zz}
            gy={0.04}
            w={1.55}
            d={0.44}
            fill="#fff8dc"
            stroke="none"
            opacity={0.76}
          />
        ))}
        {[16.8, 18.8].map((bx) => {
          const b0 = iso(bx, 6.02, 0.28);
          const b1 = iso(bx, 6.02, 0.72);
          return (
            <line
              key={bx}
              x1={b0[0]}
              y1={b0[1]}
              x2={b1[0]}
              y2={b1[1]}
              stroke="#ffd84d"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          );
        })}

        {/* 3. Richly Detailed 2.5D Architecture (Back -> Front) */}

        {/* BUILDING A: Corner Mithai & Chai Complex */}
        <g>
          <IsoBox
            gx={0.8}
            gz={0.7}
            gy={0.28}
            w={4.7}
            d={3.4}
            h={4.55}
            topColor="#343b52"
            leftColor="#282d40"
            rightColor="#1e2230"
          />
          <IsoBox
            gx={0.8}
            gz={0.7}
            gy={4.83}
            w={4.7}
            d={0.28}
            h={0.26}
            topColor="#49516b"
            leftColor="#373e54"
            rightColor="#282d40"
            strokeWidth={1.25}
          />
          {/* Overhead Sintex Water Tank on Brick Base + Ribs */}
          <IsoBox
            gx={1.15}
            gz={1.35}
            gy={4.83}
            w={1.15}
            d={1.15}
            h={1.08}
            topColor="#2b3040"
            leftColor="#171922"
            rightColor="#101218"
            strokeWidth={1.35}
          />
          <IsoPlane gx={1.32} gz={1.52} gy={5.92} w={0.82} d={0.82} fill="#5bc9fe" />
          {/* Copper feeder pipe running along tank side */}
          <polyline
            points={`${iso(2.3, 1.9, 5.2)[0]},${iso(2.3, 1.9, 5.2)[1]} ${iso(2.7, 1.9, 5.2)[0]},${iso(2.7, 1.9, 5.2)[1]} ${iso(2.7, 1.9, 4.83)[0]},${iso(2.7, 1.9, 4.83)[1]}`}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="1.4"
          />
          {/* Rooftop AC Unit + Fan Circle */}
          <IsoBox
            gx={3.3}
            gz={1.9}
            gy={4.83}
            w={1.2}
            d={0.85}
            h={0.62}
            topColor="#e2e8f0"
            leftColor="#cbd5e1"
            rightColor="#94a3b8"
            strokeWidth={1.2}
          />
          <circle
            cx={iso(3.9, 2.77, 5.14)[0]}
            cy={iso(3.9, 2.77, 5.14)[1]}
            r="2.4"
            fill="#334155"
            stroke={INK}
            strokeWidth="0.9"
          />

          {/* Recessed Windows with Frames & Sills */}
          {[1.4, 3.2].map((wx) => (
            <React.Fragment key={wx}>
              <IsoWindow wall="front" gx={wx} gz={4.11} gy={3.35} span={1.05} height={1.0} fill={winWarm} />
              <IsoWindow wall="front" gx={wx} gz={4.11} gy={1.9} span={1.05} height={0.95} fill={wx > 2 ? winCool : winWarm} />
            </React.Fragment>
          ))}
          <IsoWindow wall="right" gx={5.51} gz={1.35} gy={3.35} span={0.95} height={0.95} fill={winWarm} />
          <IsoWindow wall="right" gx={5.51} gz={2.6} gy={3.35} span={0.95} height={0.95} fill={winDark} />

          {/* Striped Market Awning Overhanging Sidewalk */}
          <polygon
            points={pts([
              iso(0.7, 4.1, 1.56),
              iso(5.55, 4.1, 1.56),
              iso(5.55, 5.18, 1.1),
              iso(0.7, 5.18, 1.1),
            ])}
            fill={`url(#${uid}-awning)`}
            stroke={INK}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <IsoWindow wall="front" gx={1.25} gz={4.11} gy={0.44} span={3.25} height={0.82} fill={winWarm} showMullion={false} />
          {/* Wooden Slat Sidewalk Bench outside Mithai Shop */}
          <IsoBox
            gx={1.6}
            gz={5.15}
            gy={0.28}
            w={1.45}
            d={0.45}
            h={0.34}
            topColor="#d97706"
            leftColor="#92400e"
            rightColor="#78350f"
            strokeWidth={1.15}
          />
        </g>

        {/* CHAI TAPRI TEA STALL + Glowing Bulb + Rising Steam */}
        <g>
          <IsoBox
            gx={5.8}
            gz={4.4}
            gy={0.28}
            w={1.55}
            d={1.05}
            h={0.78}
            topColor="#d97706"
            leftColor="#b45309"
            rightColor="#78350f"
            strokeWidth={1.35}
          />
          <line
            x1={iso(5.9, 5.35, 1.06)[0]}
            y1={iso(5.9, 5.35, 1.06)[1]}
            x2={iso(5.9, 5.35, 1.85)[0]}
            y2={iso(5.9, 5.35, 1.85)[1]}
            stroke={INK}
            strokeWidth="1.6"
          />
          <line
            x1={iso(7.25, 5.35, 1.06)[0]}
            y1={iso(7.25, 5.35, 1.06)[1]}
            x2={iso(7.25, 5.35, 1.85)[0]}
            y2={iso(7.25, 5.35, 1.85)[1]}
            stroke={INK}
            strokeWidth="1.6"
          />
          <IsoBox
            gx={5.65}
            gz={4.25}
            gy={1.82}
            w={1.85}
            d={1.35}
            h={0.22}
            topColor="#ffd84d"
            leftColor="#ff7daf"
            rightColor="#e11d74"
            strokeWidth={1.4}
          />
          {/* Hanging Warm Bulb under Canopy */}
          <circle
            cx={iso(6.6, 5.3, 1.66)[0]}
            cy={iso(6.6, 5.3, 1.66)[1]}
            r={isNight ? '4.8' : '2.2'}
            fill="#ffd84d"
            opacity={isNight ? '0.45' : '0.85'}
          />
          <circle
            cx={iso(6.6, 5.3, 1.66)[0]}
            cy={iso(6.6, 5.3, 1.66)[1]}
            r="2"
            fill="#fff8dc"
            stroke={INK}
            strokeWidth="0.9"
          />
          {/* Brass Boiler & Kettle + Steam Wisps */}
          <circle
            cx={iso(6.55, 4.9, 1.22)[0]}
            cy={iso(6.55, 4.9, 1.22)[1]}
            r="2.8"
            fill="#e2e8f0"
            stroke={INK}
            strokeWidth="1.1"
          />
          <g className="bw-25d-steam-anim">
            <path
              d={`M ${iso(6.55, 4.9, 1.48)[0]} ${iso(6.55, 4.9, 1.48)[1]} q -2.5 -4 1 -8 t -1 -6`}
              fill="none"
              stroke="#fff8dc"
              strokeWidth="1.35"
              strokeLinecap="round"
              opacity="0.82"
            />
          </g>
        </g>

        {/* BUILDING B: Tall Solar Eco Apartment Tower */}
        <g>
          <IsoBox
            gx={7.7}
            gz={0.5}
            gy={0.28}
            w={5.4}
            d={3.45}
            h={6.9}
            topColor="#2b3146"
            leftColor="#1d2233"
            rightColor="#141826"
          />
          {/* Stairwell Head Bulkhead + Louver Vent */}
          <IsoBox
            gx={8.15}
            gz={0.95}
            gy={7.18}
            w={1.4}
            d={1.3}
            h={0.95}
            topColor="#47506d"
            leftColor="#333a50"
            rightColor="#232839"
            strokeWidth={1.3}
          />
          {/* Silver Struts + Angled Cyan 3x2 Solar Array */}
          <polygon
            points={pts([
              iso(10.0, 1.15, 7.98),
              iso(12.65, 1.15, 7.98),
              iso(12.65, 3.2, 7.26),
              iso(10.0, 3.2, 7.26),
            ])}
            fill="#5bc9fe"
            stroke="#e2e8f0"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {[10.88, 11.76].map((sx) => (
            <line
              key={sx}
              x1={iso(sx, 1.15, 7.98)[0]}
              y1={iso(sx, 1.15, 7.98)[1]}
              x2={iso(sx, 3.2, 7.26)[0]}
              y2={iso(sx, 3.2, 7.26)[1]}
              stroke={INK}
              strokeWidth="1.05"
            />
          ))}
          <line
            x1={iso(10.0, 2.18, 7.62)[0]}
            y1={iso(10.0, 2.18, 7.62)[1]}
            x2={iso(12.65, 2.18, 7.62)[0]}
            y2={iso(12.65, 2.18, 7.62)[1]}
            stroke={INK}
            strokeWidth="1.05"
          />

          {/* 4 Stories of Detailed Framed Windows */}
          {[5.65, 4.35, 3.05, 1.72].map((wy, rowIdx) =>
            [8.25, 9.95, 11.65].map((wx, colIdx) => {
              const fill =
                (rowIdx + colIdx) % 4 === 0
                  ? winDark
                  : (rowIdx + colIdx) % 3 === 1
                    ? winCool
                    : winWarm;
              return (
                <IsoWindow
                  key={`${rowIdx}-${colIdx}`}
                  wall="front"
                  gx={wx}
                  gz={3.96}
                  gy={wy}
                  span={1.0}
                  height={0.86}
                  fill={fill}
                />
              );
            })
          )}
          {[5.65, 4.35, 3.05].map((wy, idx) => (
            <IsoWindow
              key={idx}
              wall="right"
              gx={13.11}
              gz={1.4}
              gy={wy}
              span={1.1}
              height={0.85}
              fill={idx === 1 ? winCool : winWarm}
            />
          ))}

          {/* Projecting Balcony Slab + Dark Iron Railings + Green Planters */}
          <IsoBox
            gx={8.9}
            gz={3.95}
            gy={4.05}
            w={2.9}
            d={0.72}
            h={0.34}
            topColor="#ffd84d"
            leftColor="#d4aa28"
            rightColor="#a17f18"
            strokeWidth={1.3}
          />
          <IsoPlane gx={9.2} gz={4.16} gy={4.42} w={0.72} d={0.36} fill="#22c55e" strokeWidth={1.0} />
          <IsoPlane gx={10.75} gz={4.16} gy={4.42} w={0.72} d={0.36} fill="#34d399" strokeWidth={1.0} />

          {/* Ground Porch Awning + Sign Strip */}
          <IsoBox
            gx={7.65}
            gz={3.95}
            gy={1.12}
            w={5.5}
            d={0.7}
            h={0.28}
            topColor="#5bc9fe"
            leftColor="#3ea7de"
            rightColor="#237fb5"
            strokeWidth={1.35}
          />
        </g>

        {/* BUILDING C: Right Stepped Kirana Residency + Pergola Terrace */}
        <g>
          <IsoBox
            gx={14.5}
            gz={0.7}
            gy={0.28}
            w={6.1}
            d={3.45}
            h={5.05}
            topColor="#384058"
            leftColor="#272c40"
            rightColor="#1c2030"
          />
          <IsoBox
            gx={16.1}
            gz={0.95}
            gy={5.33}
            w={3.4}
            d={2.4}
            h={1.78}
            topColor="#47506d"
            leftColor="#31384f"
            rightColor="#222739"
          />
          {/* Tank + Dish Antenna */}
          <IsoBox
            gx={14.9}
            gz={1.3}
            gy={5.33}
            w={0.9}
            d={0.9}
            h={0.82}
            topColor="#5bc9fe"
            leftColor="#171922"
            rightColor="#101218"
            strokeWidth={1.25}
          />
          <circle
            cx={iso(18.6, 1.5, 7.5)[0]}
            cy={iso(18.6, 1.5, 7.5)[1]}
            r="4.2"
            fill="#e2e8f0"
            stroke={INK}
            strokeWidth="1.2"
          />
          <IsoWindow wall="front" gx={16.7} gz={3.36} gy={5.82} span={0.95} height={0.82} fill={winWarm} />
          <IsoWindow wall="front" gx={18.1} gz={3.36} gy={5.82} span={0.95} height={0.82} fill={winCool} />
          {[3.65, 2.2].map((wy, rIdx) =>
            [15.0, 16.8, 18.6].map((wx, cIdx) => (
              <IsoWindow
                key={`${rIdx}-${cIdx}`}
                wall="front"
                gx={wx}
                gz={4.16}
                gy={wy}
                span={1.05}
                height={0.9}
                fill={(rIdx + cIdx) % 2 === 0 ? winWarm : winCool}
              />
            ))
          )}
          <IsoBox
            gx={14.4}
            gz={4.15}
            gy={1.22}
            w={6.25}
            d={0.76}
            h={0.3}
            topColor="#ffd84d"
            leftColor="#f59e0b"
            rightColor="#b45309"
            strokeWidth={1.35}
          />
          <IsoWindow wall="front" gx={15.1} gz={4.16} gy={0.44} span={4.5} height={0.68} fill={winCool} showMullion={false} />
        </g>

        {/* 4. Elevated Metro Viaduct + Continuous One-Way Clipped 3-Car Metro */}
        <g>
          {[2.2, 7.4, 12.6, 18.2].map((px) => (
            <IsoBox
              key={px}
              gx={px}
              gz={5.1}
              gy={0.28}
              w={0.7}
              d={0.7}
              h={3.75}
              topColor="#475069"
              leftColor="#2d3347"
              rightColor="#202534"
              strokeWidth={1.4}
            />
          ))}

          <IsoBox
            gx={0.2}
            gz={4.85}
            gy={4.0}
            w={21.6}
            d={1.2}
            h={0.42}
            topColor="#505873"
            leftColor="#394057"
            rightColor="#282d3f"
            strokeWidth={1.65}
          />

          {[4.2, 10.6, 17.0].map((mx) => {
            const p0 = iso(mx, 5.0, 4.42);
            const p1 = iso(mx, 5.0, 5.65);
            return (
              <line
                key={mx}
                x1={p0[0]}
                y1={p0[1]}
                x2={p1[0]}
                y2={p1[1]}
                stroke="#cbd5e1"
                strokeWidth="1.5"
              />
            );
          })}

          {/* One-Way Continuous Metro Train Clipped Strictly to Viaduct Ends */}
          <g clipPath={`url(#${uid}-metro-clip)`}>
            <g
              transform={`translate(${metroMid[0]}, ${metroMid[1]})`}
              opacity={hasMetro ? 1 : 0.44}
            >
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
                        <polygon
                          points="26,2 66,18 58,31 22,12"
                          fill="#ffd84d"
                          opacity={isNight ? 0.44 : 0.18}
                        />
                      )}
                      <polygon
                        points="0,0 22,11 22,20 0,9"
                        fill="#e8dfc2"
                        stroke={INK}
                        strokeWidth="1.35"
                        strokeLinejoin="round"
                      />
                      <polygon
                        points="0,0 7.5,-3.8 29.5,7.2 22,11"
                        fill="#fff8dc"
                        stroke={INK}
                        strokeWidth="1.35"
                        strokeLinejoin="round"
                      />
                      <polygon
                        points="22,11 29.5,7.2 29.5,16.2 22,20"
                        fill={i === 2 ? '#ffd84d' : '#cbd5e1'}
                        stroke={INK}
                        strokeWidth="1.35"
                        strokeLinejoin="round"
                      />
                      <polygon
                        points="3.5,4.2 19,11.9 19,15.8 3.5,8.1"
                        fill={car.col}
                        stroke={INK}
                        strokeWidth="0.9"
                      />
                    </g>
                  );
                })}
              </g>
            </g>
          </g>
        </g>

        {/* 5. Sidewalk Trees, Dustbin & Streetlamp Glow Pools */}
        {[3.6, 13.8, 19.6].map((tx, idx) => {
          const shadow = iso(tx, 5.55, 0.3);
          const trunkB = iso(tx, 5.55, 0.3);
          const crownC = iso(tx, 5.55, 1.55);
          const crownL = iso(tx - 0.5, 5.65, 1.25);
          const crownR = iso(tx + 0.55, 5.45, 1.3);
          const darkLeaf = isSuggested ? '#189668' : '#265c52';
          const midLeaf = isSuggested ? '#27bd84' : '#327566';
          const lightLeaf = isSuggested ? '#52e3a8' : '#439481';

          return (
            <g key={tx}>
              <ellipse cx={shadow[0]} cy={shadow[1]} rx="12" ry="6" fill="#090a0f" opacity="0.45" />
              <line
                x1={trunkB[0]}
                y1={trunkB[1]}
                x2={crownC[0]}
                y2={crownC[1] + 5}
                stroke="#5c3d2e"
                strokeWidth="4.4"
                strokeLinecap="round"
              />
              <polygon
                points={`${crownL[0] - 11},${crownL[1] + 4} ${crownL[0]},${crownL[1] - 9} ${crownL[0] + 11},${crownL[1] + 3}`}
                fill={darkLeaf}
                stroke={INK}
                strokeWidth="1.45"
                strokeLinejoin="round"
              />
              <polygon
                points={`${crownR[0] - 10},${crownR[1] + 4} ${crownR[0]},${crownR[1] - 9} ${crownR[0] + 11},${crownR[1] + 3}`}
                fill={midLeaf}
                stroke={INK}
                strokeWidth="1.45"
                strokeLinejoin="round"
              />
              <polygon
                points={`${crownC[0] - 12},${crownC[1] + 2} ${crownC[0]},${crownC[1] - 14 - (idx % 2) * 2} ${crownC[0] + 12},${crownC[1] + 2}`}
                fill={lightLeaf}
                stroke={INK}
                strokeWidth="1.45"
                strokeLinejoin="round"
              />
            </g>
          );
        })}

        {/* Sidewalk Municipal Dustbin near Park Bench */}
        <IsoBox
          gx={3.2}
          gz={5.4}
          gy={0.28}
          w={0.42}
          d={0.42}
          h={0.54}
          topColor="#5bc9fe"
          leftColor="#16a34a"
          rightColor="#15803d"
          strokeWidth={1.1}
        />

        {/* Streetlamps + Radial Night Cones */}
        {[2.4, 7.6, 12.8, 18.0].map((lx) => {
          const base = iso(lx, 5.95, 0.28);
          const top = iso(lx, 5.95, 2.25);
          const arm = iso(lx, 6.45, 2.25);
          return (
            <g key={lx}>
              {isNight && (
                <ellipse
                  cx={arm[0]}
                  cy={arm[1] + 20}
                  rx="24"
                  ry="13"
                  fill={`url(#${uid}-lamp-glow)`}
                />
              )}
              <polyline
                points={`${base[0]},${base[1]} ${top[0]},${top[1]} ${arm[0]},${arm[1]}`}
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={arm[0]}
                cy={arm[1]}
                r="2.4"
                fill={isNight ? '#ffd84d' : '#fff8dc'}
                stroke={INK}
                strokeWidth="0.9"
              />
            </g>
          );
        })}

        {/* 6. Continuous One-Way Street Commuters Clipped Strictly to Road Slab Ends */}
        <g clipPath={`url(#${uid}-road-clip)`}>
          {hasWalk && (
            <g transform={`translate(${walkerMid[0]}, ${walkerMid[1]})`}>
              <g className="bw-25d-walk-anim" stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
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
                <polyline
                  points="0,4 7.5,1 14.5,5.5 17,12.5 6.5,7.2 0,4"
                  fill="none"
                  stroke="#ffd84d"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <rect x="4.5" y="-7.5" width="6.5" height="8.5" rx="2.2" fill="#34d399" stroke={INK} strokeWidth="1.3" />
                <path d="M5 -5 q -7 -2 -11 1" fill="none" stroke="#5bc9fe" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="8.5" cy="-10.5" r="3.4" fill="#fff8dc" stroke={INK} strokeWidth="1.3" />
              </g>
            </g>
          )}

          {hasTwoWheeler && (
            <g transform={`translate(${scooterMid[0]}, ${scooterMid[1]})`}>
              <g className="bw-25d-scooter-anim">
                {!isSuggested && (
                  <circle cx="-9" cy="-2" r="3.8" fill="#ff7daf" stroke={INK} strokeWidth="1.1" opacity="0.78" />
                )}
                <circle cx="0" cy="4" r="4.3" fill="#ffffff" stroke={INK} strokeWidth="1.8" />
                <circle cx="17" cy="12.5" r="4.3" fill="#ffffff" stroke={INK} strokeWidth="1.8" />
                <polygon
                  points="-1,0 14,7.5 18,2.5 4.5,-4"
                  fill="#ff7daf"
                  stroke={INK}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <rect x="3.5" y="-10" width="6.8" height="9" rx="2.2" fill="#ffd84d" stroke={INK} strokeWidth="1.3" />
                <circle cx="8.5" cy="-12.5" r="3.6" fill="#ff7daf" stroke={INK} strokeWidth="1.3" />
              </g>
            </g>
          )}

          {hasCar && (
            <g transform={`translate(${autoMid[0]}, ${autoMid[1]})`}>
              <g className="bw-25d-auto-anim">
                <polygon points="-4,10 19,21.5 31,15.5 8,4" fill="#07080d" opacity="0.52" />
                {!isSuggested && (
                  <g fill="#ff7daf" stroke={INK} strokeWidth="1.2" opacity="0.82">
                    <circle cx="-6" cy="3" r="3.8" />
                    <circle cx="-13" cy="-2" r="5" />
                    <circle cx="-22" cy="-7" r="5.8" opacity="0.55" />
                  </g>
                )}
                <polygon
                  points="23,6 58,20 50,31 21,14"
                  fill="#ffd84d"
                  opacity={isNight ? 0.44 : 0.14}
                />
                <polygon
                  points="0,0 19,9.5 19,16.5 0,7"
                  fill="#16a34a"
                  stroke={INK}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <polygon
                  points="19,9.5 27.5,5.2 27.5,12.2 19,16.5"
                  fill="#14803d"
                  stroke={INK}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <polygon
                  points="1,-8.5 18,0 19,9.5 0,0"
                  fill="#ffd84d"
                  stroke={INK}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <polygon
                  points="1,-8.5 9.5,-12.8 26.5,-4.3 18,0"
                  fill="#ffea85"
                  stroke={INK}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <polygon
                  points="18,0 25.5,-3.8 26.5,4.8 19,8.5"
                  fill="#dcf4ff"
                  stroke={INK}
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
                <circle cx="4.5" cy="9.5" r="3.8" fill="#181920" stroke="#ffffff" strokeWidth="1.35" />
                <circle cx="20" cy="16.8" r="3.8" fill="#181920" stroke="#ffffff" strokeWidth="1.35" />
              </g>
            </g>
          )}
        </g>

        {/* 7. Soft Layered Smog Veil OR Subtle Overhead Breeze Arcs (no solid dashed bar) */}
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
      </svg>

      <span className="bw-3d-hint" aria-hidden="true">
        2.5D · {isNight ? (focusHour >= 18 ? 'Night' : 'Pre-dawn') : 'Day'}
      </span>
    </div>
  );
};
