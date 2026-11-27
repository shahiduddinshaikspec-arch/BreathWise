import React from 'react';
import type { TravelMode, VettedActionId } from '../types/air';
import type { AirVibeTier } from '../utils/laymanTranslator';

export type PictorialKind =
  | 'sky_vibe'
  | 'window_check'
  | 'golden_hour'
  | VettedActionId
  | 'community_no_idle'
  | 'community_wet_sweep'
  | 'community_carpool';

interface PictorialProps {
  kind: PictorialKind;
  tier?: AirVibeTier;
  size?: 'sm' | 'md';
  isNight?: boolean;
}

const INK = '#121318';

/**
 * Playful Neo-Brutalist comic SVG illustrations translating technical air-quality
 * metrics and vetted daily actions into instant visual metaphors.
 */
export const PictorialBadge: React.FC<PictorialProps> = ({
  kind,
  tier = 'high',
  size = 'md',
  isNight = false,
}) => {
  const dims = size === 'sm' ? { width: 58, height: 46 } : { width: 88, height: 68 };

  const renderArt = (): React.ReactNode => {
    switch (kind) {
      case 'sky_vibe': {
        if (isNight) {
          const moonColor = tier === 'lower' ? '#fef08a' : '#ffd1e3';
          return (
            <>
              <rect x="2" y="2" width="106" height="82" rx="12" fill="#181d33" stroke={INK} strokeWidth="2.5" />
              {/* Crescent moon at night instead of daytime sun */}
              <path
                d="M54 15 A19 19 0 1 0 70 43 A15 15 0 1 1 54 15 Z"
                fill={moonColor}
                stroke={INK}
                strokeWidth="2.2"
              />
              <circle cx="24" cy="21" r="2.2" fill="#ffd84d" />
              <circle cx="86" cy="23" r="2" fill="#5bc9fe" />
              <circle cx="32" cy="36" r="1.6" fill="#ffffff" />
              {/* Night street haze ribbon */}
              <path
                d="M14 63 Q36 55 56 63 T96 61"
                fill="none"
                stroke={tier === 'lower' ? '#5bc9fe' : '#ff7daf'}
                strokeWidth="3"
                strokeLinecap="round"
              />
            </>
          );
        }

        const bg =
          tier === 'lower'
            ? '#dcf4ff'
            : tier === 'elevated'
              ? '#fff7d6'
              : '#ffe4ef';
        const faceColor =
          tier === 'lower' ? '#ffd84d' : tier === 'elevated' ? '#ffd84d' : '#ff7daf';
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill={bg} stroke={INK} strokeWidth="2.5" />
            <circle cx="52" cy="34" r="19" fill={faceColor} stroke={INK} strokeWidth="2.5" />
            {tier === 'lower' ? (
              <>
                <circle cx="46" cy="31" r="2.2" fill={INK} />
                <circle cx="58" cy="31" r="2.2" fill={INK} />
                <path d="M45 39 Q52 45 59 39" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <line x1="43" y1="30" x2="49" y2="30" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
                <line x1="55" y1="30" x2="61" y2="30" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
                {/* cute cloud scarf / haze band */}
                <rect x="37" y="36" width="30" height="10" rx="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
              </>
            )}
            {/* stylized city haze ribbon */}
            <path d="M16 64 Q36 56 54 64 T94 62" fill="none" stroke="#4285f4" strokeWidth="3" strokeLinecap="round" />
            <circle cx="82" cy="22" r="5" fill="#5bc9fe" stroke={INK} strokeWidth="2" />
          </>
        );
      }

      case 'window_check': {
        const isFresh = tier === 'lower';
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#e8f7ff" stroke={INK} strokeWidth="2.5" />
            {/* Window frame */}
            <rect x="25" y="13" width="60" height="52" rx="4" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
            <line x1="55" y1="13" x2="55" y2="65" stroke={INK} strokeWidth="2.2" />
            <line x1="25" y1="39" x2="85" y2="39" stroke={INK} strokeWidth="2.2" />
            {/* Breeze arrows coming in or bouncing off */}
            <path
              d={isFresh ? 'M12 28 Q35 20 62 28' : 'M10 34 Q24 28 21 44'}
              fill="none"
              stroke="#4285f4"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Damp towel sill bar */}
            <rect x="22" y="65" width="66" height="9" rx="4" fill="#ffd84d" stroke={INK} strokeWidth="2.2" />
          </>
        );
      }

      case 'golden_hour': {
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#fff5cc" stroke={INK} strokeWidth="2.5" />
            {/* Clock face */}
            <circle cx="40" cy="43" r="23" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
            <path d="M40 43 L40 20 A23 23 0 0 1 60 54 Z" fill="#5bc9fe" stroke={INK} strokeWidth="2" />
            <line x1="40" y1="43" x2="40" y2="27" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="40" y1="43" x2="53" y2="49" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            {/* Spark star badge */}
            <polygon
              points="83,16 87,26 97,27 89,34 91,44 83,39 74,44 76,34 68,27 78,26"
              fill="#ff7daf"
              stroke={INK}
              strokeWidth="2.2"
            />
            <rect x="70" y="54" width="26" height="14" rx="5" fill="#ffd84d" stroke={INK} strokeWidth="2" />
            <path d="M76 61 L81 65 L91 56" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
          </>
        );
      }

      case 'shift_flexible_outdoor_window':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#dcf4ff" stroke={INK} strokeWidth="2.5" />
            <rect x="16" y="45" width="22" height="24" rx="4" fill="#ff7daf" stroke={INK} strokeWidth="2" />
            <rect x="44" y="55" width="22" height="14" rx="4" fill="#5bc9fe" stroke={INK} strokeWidth="2.3" />
            <rect x="72" y="34" width="22" height="35" rx="4" fill="#ff7daf" stroke={INK} strokeWidth="2" />
            {/* curved arrow pointing down to lower midday bar */}
            <path d="M26 26 Q42 12 55 36" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <polyline points="48,32 55,38 59,29" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="55" cy="18" r="6" fill="#ffd84d" stroke={INK} strokeWidth="2" />
          </>
        );

      case 'keep_essential_schedule_reduce_exertion':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#e8f7ff" stroke={INK} strokeWidth="2.5" />
            {/* Chill walker vs paused sprint sign */}
            <circle cx="38" cy="24" r="9" fill="#ffd84d" stroke={INK} strokeWidth="2.4" />
            <path d="M38 33 L38 53 L28 69 M38 53 L49 69 M26 42 L50 42" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <rect x="64" y="22" width="28" height="28" rx="7" fill="#ff7daf" stroke={INK} strokeWidth="2.3" />
            <line x1="74" y1="30" x2="74" y2="42" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="82" y1="30" x2="82" y2="42" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
          </>
        );

      case 'choose_protected_route_or_mask':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#e6f7ed" stroke={INK} strokeWidth="2.5" />
            {/* Quiet tree-lined lane */}
            <path d="M18 68 Q40 42 54 68" fill="#5bc9fe" stroke={INK} strokeWidth="2.2" />
            <circle cx="34" cy="30" r="14" fill="#26a678" stroke={INK} strokeWidth="2.3" />
            <line x1="34" y1="44" x2="34" y2="62" stroke={INK} strokeWidth="2.5" />
            {/* Snug N95 dome */}
            <path d="M58 40 C58 26 90 26 90 40 C90 54 74 58 74 58 C74 58 58 54 58 40 Z" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
            <line x1="65" y1="38" x2="83" y2="38" stroke="#4285f4" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );

      case 'seal_drafts_peak_hours_ventilate_lower':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#ffe4ef" stroke={INK} strokeWidth="2.5" />
            <rect x="28" y="14" width="54" height="46" rx="4" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
            <line x1="55" y1="14" x2="55" y2="60" stroke={INK} strokeWidth="2.2" />
            {/* Cozy damp towel seal strip */}
            <rect x="22" y="60" width="66" height="12" rx="6" fill="#5bc9fe" stroke={INK} strokeWidth="2.3" />
            <circle cx="88" cy="24" r="9" fill="#ffd84d" stroke={INK} strokeWidth="2.2" />
          </>
        );

      case 'wet_mop_no_incense_exhaust_cooking':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#ffe4ef" stroke={INK} strokeWidth="2.5" />
            {/* Exhaust hood + water drop mop */}
            <polygon points="20,26 42,14 66,14 88,26" fill="#5bc9fe" stroke={INK} strokeWidth="2.4" />
            <path d="M40 32 L40 44 M54 32 L54 44 M68 32 L68 44" stroke="#4285f4" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M36 58 Q48 48 60 58 T82 58" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <rect x="26" y="62" width="56" height="9" rx="4" fill="#ffd84d" stroke={INK} strokeWidth="2.2" />
          </>
        );

      case 'run_hepa_purifier_or_diy_fan_filter':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#ffe4ef" stroke={INK} strokeWidth="2.5" />
            {/* Box purifier spitting sparkles */}
            <rect x="34" y="22" width="42" height="50" rx="8" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
            <circle cx="55" cy="40" r="10" fill="#5bc9fe" stroke={INK} strokeWidth="2.2" />
            <line x1="43" y1="60" x2="67" y2="60" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <polygon points="88,18 91,24 97,25 92,29 93,35 88,32 82,35 83,29 79,25 85,24" fill="#ffd84d" stroke={INK} strokeWidth="1.8" />
          </>
        );

      case 'shift_drive_to_metro_or_bus':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#ede9fe" stroke={INK} strokeWidth="2.5" />
            <rect x="16" y="24" width="78" height="32" rx="8" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
            <rect x="23" y="31" width="17" height="12" rx="2" fill="#5bc9fe" stroke={INK} strokeWidth="1.8" />
            <rect x="45" y="31" width="17" height="12" rx="2" fill="#4285f4" stroke={INK} strokeWidth="1.8" />
            <rect x="67" y="31" width="19" height="12" rx="2" fill="#ff7daf" stroke={INK} strokeWidth="1.8" />
            <line x1="12" y1="62" x2="98" y2="62" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          </>
        );

      case 'switch_short_trip_to_walk_or_cycle':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#ede9fe" stroke={INK} strokeWidth="2.5" />
            {/* Bicycle */}
            <circle cx="32" cy="54" r="14" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
            <circle cx="78" cy="54" r="14" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
            <polyline points="32,54 48,34 68,34 78,54 54,54 48,34" fill="none" stroke="#4285f4" strokeWidth="3" strokeLinejoin="round" />
            <rect x="61" y="24" width="12" height="5" rx="2" fill="#ffd84d" stroke={INK} strokeWidth="2" />
          </>
        );

      case 'combine_errands_no_idling':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#ede9fe" stroke={INK} strokeWidth="2.5" />
            {/* Traffic red light + Key OFF pill */}
            <rect x="24" y="14" width="24" height="56" rx="6" fill={INK} />
            <circle cx="36" cy="27" r="6" fill="#ff7daf" />
            <circle cx="36" cy="42" r="6" fill="#ffd84d" />
            <circle cx="36" cy="57" r="6" fill="#26a678" />
            <rect x="56" y="28" width="40" height="24" rx="7" fill="#ffd84d" stroke={INK} strokeWidth="2.3" />
            <line x1="66" y1="40" x2="86" y2="40" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          </>
        );

      case 'community_no_idle':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#ffe4ef" stroke={INK} strokeWidth="2.5" />
            <rect x="20" y="34" width="68" height="28" rx="8" fill="#ffd84d" stroke={INK} strokeWidth="2.4" />
            <circle cx="34" cy="64" r="8" fill={INK} />
            <circle cx="74" cy="64" r="8" fill={INK} />
            <circle cx="80" cy="22" r="11" fill="#ff7daf" stroke={INK} strokeWidth="2.2" />
            <line x1="74" y1="22" x2="86" y2="22" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
          </>
        );

      case 'community_wet_sweep':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#dcf4ff" stroke={INK} strokeWidth="2.5" />
            <path d="M55 16 C40 36 40 50 55 50 C70 50 70 36 55 16 Z" fill="#5bc9fe" stroke={INK} strokeWidth="2.4" />
            <ellipse cx="36" cy="62" rx="14" ry="7" fill="#26a678" stroke={INK} strokeWidth="2.2" />
            <ellipse cx="72" cy="64" rx="12" ry="6" fill="#ffd84d" stroke={INK} strokeWidth="2.2" />
          </>
        );

      case 'community_carpool':
        return (
          <>
            <rect x="2" y="2" width="106" height="82" rx="12" fill="#fff5cc" stroke={INK} strokeWidth="2.5" />
            <circle cx="35" cy="30" r="10" fill="#ff7daf" stroke={INK} strokeWidth="2.2" />
            <circle cx="55" cy="26" r="10" fill="#5bc9fe" stroke={INK} strokeWidth="2.2" />
            <circle cx="75" cy="30" r="10" fill="#ffd84d" stroke={INK} strokeWidth="2.2" />
            <path d="M22 64 C22 48 88 48 88 64 Z" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 110 86"
      width={dims.width}
      height={dims.height}
      aria-hidden="true"
      style={{ flexShrink: 0, display: 'block' }}
    >
      {renderArt()}
    </svg>
  );
};

/**
 * Tiny crisp vector icon for each Indian travel option in HouseholdSetup.
 */
export const TravelModeGlyph: React.FC<{ mode: TravelMode }> = ({ mode }) => {
  const paths: Record<TravelMode, React.ReactNode> = {
    walk: (
      <>
        <circle cx="12" cy="5" r="2.2" />
        <path d="M9 21l2.5-6 3 3V21M10 11l3-3 3 3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    cycle: (
      <>
        <circle cx="6.5" cy="16" r="3.5" />
        <circle cx="17.5" cy="16" r="3.5" />
        <path d="M6.5 16L11 9h4l2.5 7M12 16l-1.5-4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    transit: (
      <>
        <rect x="5" y="4" width="14" height="13" rx="3" />
        <path d="M5 12h14M8 17l-1.5 3M16 17l1.5 3" strokeLinecap="round" />
      </>
    ),
    two_wheeler: (
      <>
        <circle cx="6" cy="16.5" r="3" />
        <circle cx="18" cy="16.5" r="3" />
        <path d="M8 15l4-5h4l2 5M14 7h3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    car_auto: (
      <>
        <path d="M4 13l2.5-5h11L20 13v5H4v-5z" strokeLinejoin="round" />
        <circle cx="8" cy="18" r="1.5" />
        <circle cx="16" cy="18" r="1.5" />
      </>
    ),
  };

  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden="true"
    >
      {paths[mode]}
    </svg>
  );
};
