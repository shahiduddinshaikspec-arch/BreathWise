import React from 'react';
import type { HourlyPollutantPoint, RelativeWindowInfo } from '../../types/air';
import type { TranslationDict } from '../../i18n/en';
import type { AirVibeSummary } from '../../utils/laymanTranslator';
import { PictorialBadge } from '../LaymanPictorials';

interface PlainEnglishVibeStripProps {
  t: TranslationDict;
  vibe: AirVibeSummary;
  relWin: RelativeWindowInfo | null;
  peakHour: HourlyPollutantPoint | null;
  isNightIst: boolean;
}

/**
 * Renders the 3-card weather-style plain-language overview covering outside air feel,
 * window timing, and the best lower-pollution slot of the day.
 */
export const PlainEnglishVibeStrip: React.FC<PlainEnglishVibeStripProps> = ({
  t,
  vibe,
  relWin,
  peakHour,
  isNightIst,
}) => (
  <div className="bw-vibe-strip-wrap">
    <div className="bw-vibe-strip-head">
      <h3 className="bw-vibe-strip-title">{t.conditions.laymanStripTitle}</h3>
      {vibe.naaqsMultipleText && (
        <span className="bw-pill bw-pill-yellow">{vibe.naaqsMultipleText}</span>
      )}
    </div>

    <div className="bw-vibe-grid">
      <div className="bw-vibe-card bw-vibe-card--pink">
        <PictorialBadge kind="sky_vibe" tier={vibe.tier} size="md" isNight={isNightIst} />
        <div>
          <span className="bw-vibe-label">{t.conditions.panelSkyLabel}</span>
          <div className="bw-vibe-headline">{vibe.moodTitle}</div>
          <p className="bw-vibe-body">{vibe.skyMetaphor}</p>
        </div>
      </div>

      <div className="bw-vibe-card bw-vibe-card--cyan">
        <PictorialBadge kind="window_check" tier={vibe.tier} size="md" />
        <div>
          <span className="bw-vibe-label">{t.conditions.panelWindowLabel}</span>
          <div className="bw-vibe-headline">
            {relWin
              ? `${String(relWin.startHour).padStart(2, '0')}:00–${String(
                  relWin.endHour
                ).padStart(2, '0')}:00`
              : t.conditions.panelWindowLabel}
          </div>
          <p className="bw-vibe-body">{vibe.windowVerdict}</p>
        </div>
      </div>

      <div className="bw-vibe-card bw-vibe-card--yellow">
        <PictorialBadge kind="golden_hour" tier={vibe.tier} size="md" />
        <div>
          <span className="bw-vibe-label">{t.conditions.panelGoldenLabel}</span>
          <div className="bw-vibe-headline">
            {relWin
              ? `~${relWin.avgPm25} µg/m³ (−${relWin.relativeDropPct}%)`
              : peakHour?.pm25 !== null && peakHour?.pm25 !== undefined
                ? `Peak ~${peakHour.pm25} µg/m³`
                : t.conditions.panelGoldenLabel}
          </div>
          <p className="bw-vibe-body">{vibe.bestMoveVerdict}</p>
        </div>
      </div>
    </div>
  </div>
);
