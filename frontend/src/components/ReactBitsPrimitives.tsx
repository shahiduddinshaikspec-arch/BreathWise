import React, { useEffect, useRef, useState } from 'react';
import RbSpotlightCard from './reactbits/SpotlightCard';
import RbGradientText from './reactbits/GradientText';
import RbBorderGlow from './reactbits/BorderGlow';

interface SpotlightCardProps {
  variant?: 'pink' | 'blue' | 'lavender' | 'white';
  reduceMotion?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Wraps the official React Bits SpotlightCard with BreatheWise's pastel surface system
 * and honors both OS and in-app reduced-motion preferences.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  variant = 'white',
  reduceMotion = false,
  className = '',
  children,
}) => {
  const spotlightColor =
    variant === 'pink'
      ? '#ff7daf'
      : variant === 'blue'
        ? '#5bc9fe'
        : variant === 'lavender'
          ? '#8b5cf6'
          : '#4285f4';

  if (reduceMotion) {
    return (
      <div className={`bw-pastel-card ${variant} ${className}`.trim()}>
        {children}
      </div>
    );
  }

  return (
    <RbSpotlightCard
      theme="light"
      spotlightColor={spotlightColor}
      intensity={0.34}
      borderGlow={0.45}
      spotlightSize={280}
      flare={false}
      className={`bw-pastel-card ${variant} ${className}`.trim()}
    >
      {children}
    </RbSpotlightCard>
  );
};

interface TwinGlowFrameProps {
  reduceMotion?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Wraps the signature dark Air Day Twin panel with React Bits BorderGlow
 * (RAF-throttled pointer glow + compositor-isolated diorama inside).
 */
export const TwinGlowFrame: React.FC<TwinGlowFrameProps> = ({
  reduceMotion = false,
  className = '',
  children,
}) => {
  if (reduceMotion) {
    return <div className={`bw-dark-panel dark-surface ${className}`.trim()}>{children}</div>;
  }

  return (
    <RbBorderGlow
      backgroundColor="#1b1c20"
      borderRadius={28}
      glowColor="198 95"
      glowRadius={22}
      glowIntensity={0.85}
      edgeSensitivity={35}
      colors={['#ff7daf', '#4285f4', '#5bc9fe']}
      fillOpacity={0.22}
      className={`bw-dark-panel-glow dark-surface ${className}`.trim()}
    >
      <div className="bw-dark-panel-inner">{children}</div>
    </RbBorderGlow>
  );
};

interface CountUpNumberProps {
  value: number;
  reduceMotion?: boolean;
  prefix?: string;
  suffix?: string;
}

export const CountUpNumber: React.FC<CountUpNumberProps> = ({
  value,
  reduceMotion = false,
  prefix = '',
  suffix = '',
}) => {
  const [display, setDisplay] = useState<number>(value);
  const prevRef = useRef<number>(value);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }
    const start = prevRef.current;
    const end = value;
    if (start === end) return;

    const duration = 260;
    let startTime: number | null = null;
    let rafId = 0;

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const progress = Math.max(0, Math.min(1, (now - startTime) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(end);
        prevRef.current = end;
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, reduceMotion]);

  return (
    <span>
      {prefix}
      {display}
      {suffix}
    </span>
  );
};

export const GradientText: React.FC<{
  children: React.ReactNode;
  reduceMotion?: boolean;
}> = ({ children, reduceMotion = false }) => (
  <RbGradientText
    colors={['#ff7daf', '#5bc9fe', '#4285f4']}
    animationSpeed={reduceMotion ? 9999 : 8}
    variant="linear"
    yoyo
  >
    {children}
  </RbGradientText>
);
