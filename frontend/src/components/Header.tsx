import React from 'react';
import { Globe, PauseCircle, Sparkles, WifiOff } from 'lucide-react';
import type { Language } from '../types/air';
import type { TranslationDict } from '../i18n/en';

interface HeaderProps {
  t: TranslationDict;
  language: Language;
  onToggleLanguage: () => void;
  reduceMotion: boolean;
  onToggleReduceMotion: () => void;
  isOffline: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  language,
  onToggleLanguage,
  reduceMotion,
  onToggleReduceMotion,
  isOffline,
}) => {
  const navItems = [
    { href: '#conditions', label: t.nav.conditions },
    { href: '#air-day-twin', label: t.nav.twin },
    { href: '#routine', label: t.nav.routine },
    { href: '#daily-plan', label: t.nav.plan },
    { href: '#community', label: t.nav.community },
  ];

  return (
    <header className="bw-header">
      <div className="container">
        <div className="bw-header-inner">
          <a href="#top" className="bw-brand" aria-label="BreatheWise home">
            <img
              src="/fordarkmode.svg"
              alt={t.brandWordmark}
              width={140}
              height={35}
              className="bw-brand-logo"
            />
            <span className="bw-brand-badge">{t.appBadge}</span>
          </a>

          <nav className="bw-nav" aria-label="Primary navigation">
            {navItems.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>

          <div className="bw-header-controls">
            {isOffline && (
              <span
                className="bw-pill"
                style={{
                  background: '#4b1f24',
                  color: '#fecdd3',
                  border: '1px solid #fb7185',
                }}
              >
                <WifiOff size={14} aria-hidden="true" />
                {t.controls.offlineBadge}
              </span>
            )}
            <button
              type="button"
              className="bw-chip-btn"
              onClick={onToggleReduceMotion}
              aria-pressed={reduceMotion}
              title={reduceMotion ? t.controls.reduceMotionOn : t.controls.reduceMotionOff}
            >
              {reduceMotion ? (
                <PauseCircle size={14} aria-hidden="true" />
              ) : (
                <Sparkles size={14} aria-hidden="true" />
              )}
              <span>
                {reduceMotion ? t.controls.reduceMotionOn : t.controls.reduceMotionOff}
              </span>
            </button>
            <button
              type="button"
              className="bw-chip-btn"
              onClick={onToggleLanguage}
              aria-label={t.controls.languageLabel}
              lang={language === 'en' ? 'hi' : 'en'}
            >
              <Globe size={14} aria-hidden="true" />
              <span>{t.controls.languageToggle}</span>
            </button>
          </div>
        </div>

        <nav className="bw-mobile-nav" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
};
