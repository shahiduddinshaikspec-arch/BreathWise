import React from 'react';
import { DIORAMA_INK, IsoBox, IsoPlane, IsoWindow, iso, pts } from './dioramaGeometry';

interface DioramaArchitectureProps {
  uid: string;
  isSuggested: boolean;
  isNight: boolean;
}

/** Renders the isometric terrace deck, Indian street buildings, Chai Tapri, trees, and lamps. */
export const DioramaArchitecture: React.FC<DioramaArchitectureProps> = ({
  uid,
  isSuggested,
  isNight,
}) => {
  const winWarm = isNight ? '#ffe169' : '#ffd84d';
  const winCool = isNight ? '#7dd3fc' : '#9ae1ff';
  const winDark = '#1a2033';

  return (
    <>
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

      {/* Sidewalk Terrace & Expansion Joints */}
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
            stroke={DIORAMA_INK}
            strokeWidth="0.9"
            opacity="0.55"
          />
        );
      })}
      {Array.from({ length: 18 }, (_, idx) => (
        <IsoPlane
          key={idx}
          gx={0.4 + idx * 1.18}
          gz={5.95}
          gy={0.29}
          w={0.95}
          d={0.16}
          fill={idx % 2 === 0 ? '#ffd84d' : '#181920'}
          strokeWidth={0.7}
        />
      ))}

      {/* Dedicated Cycle Track & Roadway */}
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

      <IsoPlane gx={0.2} gz={7.75} gy={0.02} w={21.6} d={5.0} fill="#12151e" strokeWidth={1.45} />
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

      {/* Building A: Corner Mithai & Chai Complex */}
      <g>
        <IsoBox gx={0.8} gz={0.7} gy={0.28} w={4.7} d={3.4} h={4.55} topColor="#343b52" leftColor="#282d40" rightColor="#1e2230" />
        <IsoBox gx={0.8} gz={0.7} gy={4.83} w={4.7} d={0.28} h={0.26} topColor="#49516b" leftColor="#373e54" rightColor="#282d40" strokeWidth={1.25} />
        <IsoBox gx={1.15} gz={1.35} gy={4.83} w={1.15} d={1.15} h={1.08} topColor="#2b3040" leftColor="#171922" rightColor="#101218" strokeWidth={1.35} />
        <IsoPlane gx={1.32} gz={1.52} gy={5.92} w={0.82} d={0.82} fill="#5bc9fe" />
        <polyline
          points={`${iso(2.3, 1.9, 5.2)[0]},${iso(2.3, 1.9, 5.2)[1]} ${iso(2.7, 1.9, 5.2)[0]},${iso(2.7, 1.9, 5.2)[1]} ${iso(2.7, 1.9, 4.83)[0]},${iso(2.7, 1.9, 4.83)[1]}`}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="1.4"
        />
        <IsoBox gx={3.3} gz={1.9} gy={4.83} w={1.2} d={0.85} h={0.62} topColor="#e2e8f0" leftColor="#cbd5e1" rightColor="#94a3b8" strokeWidth={1.2} />
        <circle cx={iso(3.9, 2.77, 5.14)[0]} cy={iso(3.9, 2.77, 5.14)[1]} r="2.4" fill="#334155" stroke={DIORAMA_INK} strokeWidth="0.9" />
        {[1.4, 3.2].map((wx) => (
          <React.Fragment key={wx}>
            <IsoWindow wall="front" gx={wx} gz={4.11} gy={3.35} span={1.05} height={1.0} fill={winWarm} />
            <IsoWindow wall="front" gx={wx} gz={4.11} gy={1.9} span={1.05} height={0.95} fill={wx > 2 ? winCool : winWarm} />
          </React.Fragment>
        ))}
        <IsoWindow wall="right" gx={5.51} gz={1.35} gy={3.35} span={0.95} height={0.95} fill={winWarm} />
        <IsoWindow wall="right" gx={5.51} gz={2.6} gy={3.35} span={0.95} height={0.95} fill={winDark} />
        <polygon
          points={pts([iso(0.7, 4.1, 1.56), iso(5.55, 4.1, 1.56), iso(5.55, 5.18, 1.1), iso(0.7, 5.18, 1.1)])}
          fill={`url(#${uid}-awning)`}
          stroke={DIORAMA_INK}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        <IsoWindow wall="front" gx={1.25} gz={4.11} gy={0.44} span={3.25} height={0.82} fill={winWarm} showMullion={false} />
        <IsoBox gx={1.6} gz={5.15} gy={0.28} w={1.45} d={0.45} h={0.34} topColor="#d97706" leftColor="#92400e" rightColor="#78350f" strokeWidth={1.15} />
      </g>

      {/* Chai Tapri Tea Stall */}
      <g>
        <IsoBox gx={5.8} gz={4.4} gy={0.28} w={1.55} d={1.05} h={0.78} topColor="#d97706" leftColor="#b45309" rightColor="#78350f" strokeWidth={1.35} />
        {[5.9, 7.25].map((px) => (
          <line
            key={px}
            x1={iso(px, 5.35, 1.06)[0]}
            y1={iso(px, 5.35, 1.06)[1]}
            x2={iso(px, 5.35, 1.85)[0]}
            y2={iso(px, 5.35, 1.85)[1]}
            stroke={DIORAMA_INK}
            strokeWidth="1.6"
          />
        ))}
        <IsoBox gx={5.65} gz={4.25} gy={1.82} w={1.85} d={1.35} h={0.22} topColor="#ffd84d" leftColor="#ff7daf" rightColor="#e11d74" strokeWidth={1.4} />
        <circle cx={iso(6.6, 5.3, 1.66)[0]} cy={iso(6.6, 5.3, 1.66)[1]} r={isNight ? '4.8' : '2.2'} fill="#ffd84d" opacity={isNight ? '0.45' : '0.85'} />
        <circle cx={iso(6.6, 5.3, 1.66)[0]} cy={iso(6.6, 5.3, 1.66)[1]} r="2" fill="#fff8dc" stroke={DIORAMA_INK} strokeWidth="0.9" />
        <circle cx={iso(6.55, 4.9, 1.22)[0]} cy={iso(6.55, 4.9, 1.22)[1]} r="2.8" fill="#e2e8f0" stroke={DIORAMA_INK} strokeWidth="1.1" />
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

      {/* Building B: Tall Solar Eco Apartment Tower */}
      <g>
        <IsoBox gx={7.7} gz={0.5} gy={0.28} w={5.4} d={3.45} h={6.9} topColor="#2b3146" leftColor="#1d2233" rightColor="#141826" />
        <IsoBox gx={8.15} gz={0.95} gy={7.18} w={1.4} d={1.3} h={0.95} topColor="#47506d" leftColor="#333a50" rightColor="#232839" strokeWidth={1.3} />
        <polygon
          points={pts([iso(10.0, 1.15, 7.98), iso(12.65, 1.15, 7.98), iso(12.65, 3.2, 7.26), iso(10.0, 3.2, 7.26)])}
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
            stroke={DIORAMA_INK}
            strokeWidth="1.05"
          />
        ))}
        <line x1={iso(10.0, 2.18, 7.62)[0]} y1={iso(10.0, 2.18, 7.62)[1]} x2={iso(12.65, 2.18, 7.62)[0]} y2={iso(12.65, 2.18, 7.62)[1]} stroke={DIORAMA_INK} strokeWidth="1.05" />
        {[5.65, 4.35, 3.05, 1.72].map((wy, rowIdx) =>
          [8.25, 9.95, 11.65].map((wx, colIdx) => {
            const fill = (rowIdx + colIdx) % 4 === 0 ? winDark : (rowIdx + colIdx) % 3 === 1 ? winCool : winWarm;
            return <IsoWindow key={`${rowIdx}-${colIdx}`} wall="front" gx={wx} gz={3.96} gy={wy} span={1.0} height={0.86} fill={fill} />;
          })
        )}
        {[5.65, 4.35, 3.05].map((wy, idx) => (
          <IsoWindow key={idx} wall="right" gx={13.11} gz={1.4} gy={wy} span={1.1} height={0.85} fill={idx === 1 ? winCool : winWarm} />
        ))}
        <IsoBox gx={8.9} gz={3.95} gy={4.05} w={2.9} d={0.72} h={0.34} topColor="#ffd84d" leftColor="#d4aa28" rightColor="#a17f18" strokeWidth={1.3} />
        <IsoPlane gx={9.2} gz={4.16} gy={4.42} w={0.72} d={0.36} fill="#22c55e" strokeWidth={1.0} />
        <IsoPlane gx={10.75} gz={4.16} gy={4.42} w={0.72} d={0.36} fill="#34d399" strokeWidth={1.0} />
        <IsoBox gx={7.65} gz={3.95} gy={1.12} w={5.5} d={0.7} h={0.28} topColor="#5bc9fe" leftColor="#3ea7de" rightColor="#237fb5" strokeWidth={1.35} />
      </g>

      {/* Building C: Right Stepped Kirana Residency */}
      <g>
        <IsoBox gx={14.5} gz={0.7} gy={0.28} w={6.1} d={3.45} h={5.05} topColor="#384058" leftColor="#272c40" rightColor="#1c2030" />
        <IsoBox gx={16.1} gz={0.95} gy={5.33} w={3.4} d={2.4} h={1.78} topColor="#47506d" leftColor="#31384f" rightColor="#222739" />
        <IsoBox gx={14.9} gz={1.3} gy={5.33} w={0.9} d={0.9} h={0.82} topColor="#5bc9fe" leftColor="#171922" rightColor="#101218" strokeWidth={1.25} />
        <circle cx={iso(18.6, 1.5, 7.5)[0]} cy={iso(18.6, 1.5, 7.5)[1]} r="4.2" fill="#e2e8f0" stroke={DIORAMA_INK} strokeWidth="1.2" />
        <IsoWindow wall="front" gx={16.7} gz={3.36} gy={5.82} span={0.95} height={0.82} fill={winWarm} />
        <IsoWindow wall="front" gx={18.1} gz={3.36} gy={5.82} span={0.95} height={0.82} fill={winCool} />
        {[3.65, 2.2].map((wy, rIdx) =>
          [15.0, 16.8, 18.6].map((wx, cIdx) => (
            <IsoWindow key={`${rIdx}-${cIdx}`} wall="front" gx={wx} gz={4.16} gy={wy} span={1.05} height={0.9} fill={(rIdx + cIdx) % 2 === 0 ? winWarm : winCool} />
          ))
        )}
        <IsoBox gx={14.4} gz={4.15} gy={1.22} w={6.25} d={0.76} h={0.3} topColor="#ffd84d" leftColor="#f59e0b" rightColor="#b45309" strokeWidth={1.35} />
        <IsoWindow wall="front" gx={15.1} gz={4.16} gy={0.44} span={4.5} height={0.68} fill={winCool} showMullion={false} />
      </g>

      {/* Trees, Dustbin & Streetlamps */}
      {[3.6, 13.8, 19.6].map((tx, idx) => {
        const shadow = iso(tx, 5.55, 0.3);
        const crownC = iso(tx, 5.55, 1.55);
        const crownL = iso(tx - 0.5, 5.65, 1.25);
        const crownR = iso(tx + 0.55, 5.45, 1.3);
        const darkLeaf = isSuggested ? '#189668' : '#265c52';
        const midLeaf = isSuggested ? '#27bd84' : '#327566';
        const lightLeaf = isSuggested ? '#52e3a8' : '#439481';

        return (
          <g key={tx}>
            <ellipse cx={shadow[0]} cy={shadow[1]} rx="12" ry="6" fill="#090a0f" opacity="0.45" />
            <line x1={shadow[0]} y1={shadow[1]} x2={crownC[0]} y2={crownC[1] + 5} stroke="#5c3d2e" strokeWidth="4.4" strokeLinecap="round" />
            <polygon points={`${crownL[0] - 11},${crownL[1] + 4} ${crownL[0]},${crownL[1] - 9} ${crownL[0] + 11},${crownL[1] + 3}`} fill={darkLeaf} stroke={DIORAMA_INK} strokeWidth="1.45" strokeLinejoin="round" />
            <polygon points={`${crownR[0] - 10},${crownR[1] + 4} ${crownR[0]},${crownR[1] - 9} ${crownR[0] + 11},${crownR[1] + 3}`} fill={midLeaf} stroke={DIORAMA_INK} strokeWidth="1.45" strokeLinejoin="round" />
            <polygon points={`${crownC[0] - 12},${crownC[1] + 2} ${crownC[0]},${crownC[1] - 14 - (idx % 2) * 2} ${crownC[0] + 12},${crownC[1] + 2}`} fill={lightLeaf} stroke={DIORAMA_INK} strokeWidth="1.45" strokeLinejoin="round" />
          </g>
        );
      })}

      <IsoBox gx={3.2} gz={5.4} gy={0.28} w={0.42} d={0.42} h={0.54} topColor="#5bc9fe" leftColor="#16a34a" rightColor="#15803d" strokeWidth={1.1} />

      {[2.4, 7.6, 12.8, 18.0].map((lx) => {
        const base = iso(lx, 5.95, 0.28);
        const top = iso(lx, 5.95, 2.25);
        const arm = iso(lx, 6.45, 2.25);
        return (
          <g key={lx}>
            {isNight && <ellipse cx={arm[0]} cy={arm[1] + 20} rx="24" ry="13" fill={`url(#${uid}-lamp-glow)`} />}
            <polyline points={`${base[0]},${base[1]} ${top[0]},${top[1]} ${arm[0]},${arm[1]}`} fill="none" stroke="#94a3b8" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={arm[0]} cy={arm[1]} r="2.4" fill={isNight ? '#ffd84d' : '#fff8dc'} stroke={DIORAMA_INK} strokeWidth="0.9" />
          </g>
        );
      })}
    </>
  );
};
