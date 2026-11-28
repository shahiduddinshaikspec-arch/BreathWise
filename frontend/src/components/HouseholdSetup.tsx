import React from 'react';
import { Lock, RotateCcw, SkipForward, SlidersHorizontal } from 'lucide-react';
import type { HouseholdProfile, TravelMode } from '../types/air';
import type { TranslationDict } from '../i18n/en';
import { SpotlightCard } from './ReactBitsPrimitives';
import { TravelModeGlyph } from './LaymanPictorials';

interface HouseholdSetupProps {
  t: TranslationDict;
  profile: HouseholdProfile;
  onChangeProfile: (next: HouseholdProfile) => void;
  onSkip: () => void;
  onClear: () => void;
  statusNotice: string | null;
  reduceMotion: boolean;
}

const MODES: TravelMode[] = ['walk', 'cycle', 'transit', 'two_wheeler', 'car_auto'];

type EquipmentField = keyof HouseholdProfile['equipment'];

const EQUIPMENT_LABELS: Array<{ key: EquipmentField; getLabel: (t: TranslationDict) => string }> = [
  { key: 'hasAirPurifier', getLabel: (t) => t.routine.hasPurifier },
  { key: 'hasAirConditioner', getLabel: (t) => t.routine.hasAc },
  { key: 'lowCostOnly', getLabel: (t) => t.routine.lowCostOnly },
];

/**
 * Configures device-only travel flexibility, indoor filter/AC context, and household sensitivity
 * so the recommendation engine only suggests practical options.
 */
export const HouseholdSetup: React.FC<HouseholdSetupProps> = ({
  t,
  profile,
  onChangeProfile,
  onSkip,
  onClear,
  statusNotice,
  reduceMotion,
}) => {
  const toggleMode = (mode: TravelMode) => {
    const exists = profile.availableTravelModes.includes(mode);
    const next = exists
      ? profile.availableTravelModes.filter((m) => m !== mode)
      : [...profile.availableTravelModes, mode];
    onChangeProfile({
      ...profile,
      configured: true,
      skipped: false,
      availableTravelModes: next.length > 0 ? next : [mode],
    });
  };

  const updateEquipment = (field: EquipmentField, checked: boolean) => {
    onChangeProfile({
      ...profile,
      configured: true,
      skipped: false,
      equipment: {
        ...profile.equipment,
        [field]: checked,
      },
    });
  };

  return (
    <section id="routine" className="bw-section-subtle">
      <div className="container">
        <div className="bw-section-header">
          <div>
            <span className="bw-pill bw-pill-pink">{t.routine.eyebrow}</span>
            <h2 className="bw-section-title">{t.routine.title}</h2>
            <p className="bw-section-desc">{t.routine.subtitle}</p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="bw-btn-secondary" onClick={onSkip}>
              <SkipForward size={15} aria-hidden="true" />
              <span>{t.routine.skipBtn}</span>
            </button>
            <button type="button" className="bw-btn-secondary" onClick={onClear}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>{t.routine.clearBtn}</span>
            </button>
          </div>
        </div>

        {statusNotice && (
          <div className="bw-banner bw-banner-info" role="status">
            <span>{statusNotice}</span>
          </div>
        )}

        <div className="bw-context-bar">
          <SpotlightCard variant="blue" reduceMotion={reduceMotion}>
            <h3 className="bw-card-title">
              <SlidersHorizontal
                size={16}
                style={{ display: 'inline', marginRight: 7 }}
                aria-hidden="true"
              />
              {t.routine.modesHeading}
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {MODES.map((mode) => {
                const selected = profile.availableTravelModes.includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={selected}
                    className="bw-mode-pill"
                    onClick={() => toggleMode(mode)}
                  >
                    <TravelModeGlyph mode={mode} />
                    <span>
                      {selected ? '✓ ' : ''}
                      {t.travelModes[mode]}
                    </span>
                  </button>
                );
              })}
            </div>
            <p
              style={{
                margin: '12px 0 0',
                fontSize: '0.8rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Lock size={14} aria-hidden="true" />
              <span>{t.routine.privacyNote}</span>
            </p>
          </SpotlightCard>

          <SpotlightCard variant="lavender" reduceMotion={reduceMotion}>
            <h3 className="bw-card-title">{t.routine.equipmentHeading}</h3>
            <div style={{ display: 'grid', gap: 8, marginTop: 8, fontSize: '0.9rem', fontWeight: 600 }}>
              {EQUIPMENT_LABELS.map(({ key, getLabel }) => (
                <label
                  key={key}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={profile.equipment[key]}
                    onChange={(e) => updateEquipment(key, e.target.checked)}
                  />
                  <span>{getLabel(t)}</span>
                </label>
              ))}

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  cursor: 'pointer',
                  paddingTop: 6,
                  borderTop: '1.5px dashed rgba(18,19,24,0.2)',
                }}
              >
                <input
                  type="checkbox"
                  checked={profile.sensitiveMember}
                  onChange={(e) =>
                    onChangeProfile({
                      ...profile,
                      configured: true,
                      skipped: false,
                      sensitiveMember: e.target.checked,
                    })
                  }
                  style={{ marginTop: 4 }}
                />
                <span style={{ fontWeight: 700 }}>{t.routine.sensitiveMember}</span>
              </label>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
};
