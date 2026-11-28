import React from 'react';
import { Clock, Plus, Trash2 } from 'lucide-react';
import type { ActivityKind, RoutineActivity, TravelMode } from '../../types/air';
import type { TranslationDict } from '../../i18n/en';
import { formatMinutesToHHMM, parseHHMMToMinutes } from '../../utils/twinCalculations';

interface TwinActivityEditorProps {
  t: TranslationDict;
  activeScenario: 'usual' | 'suggested';
  activities: RoutineActivity[];
  onEditActivity: (id: string, patch: Partial<RoutineActivity>) => void;
  onAddActivity: () => void;
  onRemoveActivity: (id: string) => void;
}

const TRAVEL_MODE_LIST: TravelMode[] = [
  'walk',
  'cycle',
  'transit',
  'two_wheeler',
  'car_auto',
];

const ACTIVITY_KINDS: ActivityKind[] = [
  'school_commute',
  'work_commute',
  'outdoor_work',
  'exercise',
  'errands',
  'other',
];

/**
 * Accessible routine editor letting households add, remove, nudge (-30m/+30m),
 * and adjust travel modes for either Usual Day or Suggested Shift activities.
 */
export const TwinActivityEditor: React.FC<TwinActivityEditorProps> = ({
  t,
  activeScenario,
  activities,
  onEditActivity,
  onAddActivity,
  onRemoveActivity,
}) => (
  <div>
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 10,
        marginBottom: 12,
      }}
    >
      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
        <Clock size={16} style={{ display: 'inline', marginRight: 7 }} aria-hidden="true" />
        {t.twin.editor.heading} (
        {activeScenario === 'suggested' ? t.twin.suggestedTab : t.twin.usualTab})
      </h3>
      <button type="button" className="bw-btn-dark-ghost" onClick={onAddActivity}>
        <Plus size={15} aria-hidden="true" />
        <span>{t.twin.editor.addActivity}</span>
      </button>
    </div>

    <div className="bw-activity-list">
      {activities.map((act) => (
        <div key={act.id} className="bw-activity-card">
          <div className="bw-activity-header">
            <label htmlFor={`act-name-${act.id}`} className="sr-only">
              {t.activityKinds[act.kind]}
            </label>
            <input
              id={`act-name-${act.id}`}
              type="text"
              className="bw-activity-name"
              value={act.label}
              onChange={(e) => onEditActivity(act.id, { label: e.target.value })}
            />

            <select
              aria-label={`Kind for ${act.label}`}
              value={act.kind}
              className="bw-dark-select bw-activity-kind-select"
              onChange={(e) =>
                onEditActivity(act.id, { kind: e.target.value as ActivityKind })
              }
            >
              {ACTIVITY_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t.activityKinds[k]}
                </option>
              ))}
            </select>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.8rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <input
                type="checkbox"
                checked={act.flexibleTiming}
                onChange={(e) =>
                  onEditActivity(act.id, { flexibleTiming: e.target.checked })
                }
              />
              <span>
                {act.flexibleTiming ? t.twin.editor.flexibleLabel : t.twin.editor.fixedLabel}
              </span>
            </label>

            <button
              type="button"
              className="bw-chip-btn"
              aria-label={`${t.twin.editor.removeBtn} ${act.label}`}
              onClick={() => onRemoveActivity(act.id)}
              style={{ padding: '7px 10px' }}
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>

          <div className="bw-activity-controls">
            <div>
              <label htmlFor={`act-time-${act.id}`} className="bw-field-label">
                {t.twin.editor.timeLabel}
              </label>
              <div className="bw-time-group">
                <button
                  type="button"
                  className="bw-chip-btn"
                  aria-label={`${act.label} ${t.twin.editor.earlierBtn}`}
                  onClick={() =>
                    onEditActivity(act.id, {
                      startMinutes: Math.max(0, act.startMinutes - 30),
                    })
                  }
                >
                  {t.twin.editor.earlierBtn}
                </button>
                <input
                  id={`act-time-${act.id}`}
                  type="time"
                  className="bw-time-input"
                  value={formatMinutesToHHMM(act.startMinutes)}
                  onChange={(e) => {
                    const parsed = parseHHMMToMinutes(e.target.value);
                    if (parsed !== null) {
                      onEditActivity(act.id, { startMinutes: parsed });
                    }
                  }}
                />
                <button
                  type="button"
                  className="bw-chip-btn"
                  aria-label={`${act.label} ${t.twin.editor.laterBtn}`}
                  onClick={() =>
                    onEditActivity(act.id, {
                      startMinutes: Math.min(23 * 60 + 30, act.startMinutes + 30),
                    })
                  }
                >
                  {t.twin.editor.laterBtn}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor={`act-mode-${act.id}`} className="bw-field-label">
                {t.twin.editor.modeLabel}
              </label>
              <select
                id={`act-mode-${act.id}`}
                className="bw-dark-select"
                value={act.travelMode}
                onChange={(e) =>
                  onEditActivity(act.id, { travelMode: e.target.value as TravelMode })
                }
              >
                {TRAVEL_MODE_LIST.map((mode) => (
                  <option key={mode} value={mode}>
                    {t.travelModes[mode]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={`act-dur-${act.id}`} className="bw-field-label">
                {t.twin.editor.durationLabel}
              </label>
              <input
                id={`act-dur-${act.id}`}
                type="number"
                className="bw-dark-input"
                min={10}
                max={300}
                step={5}
                value={act.durationMinutes}
                onChange={(e) =>
                  onEditActivity(act.id, {
                    durationMinutes: Math.max(
                      10,
                      Math.min(300, Number(e.target.value) || 30)
                    ),
                  })
                }
              />
            </div>

            <div>
              <label htmlFor={`act-dist-${act.id}`} className="bw-field-label">
                {t.twin.editor.distanceLabel}
              </label>
              <input
                id={`act-dist-${act.id}`}
                type="number"
                className="bw-dark-input"
                min={0}
                max={40}
                step={0.5}
                value={act.distanceKm}
                onChange={(e) =>
                  onEditActivity(act.id, {
                    distanceKm: Math.max(0, Math.min(40, Number(e.target.value) || 0)),
                  })
                }
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);
