import React from 'react';

export const DIORAMA_INK = '#121318';

// Enlarged isometric projection fills ~86% of 540x296 frame cleanly
const UX = 12.6;
const UY = 6.3;
const H_SCALE = 10.6;
const OX = 216;
const OY = 54;

/** Projects 3D isometric grid coordinates (gx, gz, gy) onto 2D SVG canvas space. */
export function iso(gx: number, gz: number, gy = 0): [number, number] {
  const x = +(OX + (gx - gz) * UX).toFixed(1);
  const y = +(OY + (gx + gz) * UY - gy * H_SCALE).toFixed(1);
  return [x, y];
}

/** Formats SVG polygon/polyline points from 2D coordinate tuples. */
export function pts(coords: Array<[number, number]>): string {
  return coords.map(([x, y]) => `${x},${y}`).join(' ');
}

export interface IsoBoxProps {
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
export const IsoBox: React.FC<IsoBoxProps> = ({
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
    <g opacity={opacity} stroke={DIORAMA_INK} strokeWidth={strokeWidth} strokeLinejoin="round">
      <polygon points={pts([t3, t2, b2, b3])} fill={leftColor} />
      <polygon points={pts([t2, t1, b1, b2])} fill={rightColor} />
      <polygon points={pts([t0, t1, t2, t3])} fill={topColor} />
    </g>
  );
};

/** Renders an isometric flat quad on a horizontal roof or ground plane. */
export const IsoPlane: React.FC<{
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
  stroke = DIORAMA_INK,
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
export const IsoWindow: React.FC<{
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
        stroke={DIORAMA_INK}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {showMullion && (
        <line
          x1={mullTop[0]}
          y1={mullTop[1]}
          x2={mullBot[0]}
          y2={mullBot[1]}
          stroke={DIORAMA_INK}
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
