import { describe, expect, it } from 'vitest';
import { validateAiOutput } from '../src/utils/aiValidation.js';

describe('Backend AI structured output validation', () => {
  it('rejects unvetted actionIds, fabricated AQI claims, and city-AQI claims', () => {
    const allowed = [
      'shift_flexible_outdoor_window',
      'seal_drafts_peak_hours_ventilate_lower',
    ] as const;

    const inventedAction = validateAiOutput(
      {
        summaryNote: 'Today looks manageable with a schedule tweak.',
        recommendations: [
          {
            actionId: 'buy_expensive_oxygen_bar',
            personalizedExplanation: 'Buy an unvetted device.',
          },
        ],
      },
      [...allowed],
      'Gemini'
    );
    expect(inventedAction.mode).toBe('rule_based_fallback');

    const overclaimedHealth = validateAiOutput(
      {
        summaryNote: 'This plan will cure asthma and lower the city AQI by tomorrow.',
        recommendations: [
          {
            actionId: 'shift_flexible_outdoor_window',
            personalizedExplanation: 'Guaranteed 100% safe outdoors.',
          },
        ],
      },
      [...allowed],
      'Gemini'
    );
    expect(overclaimedHealth.mode).toBe('rule_based_fallback');

    const valid = validateAiOutput(
      {
        summaryNote: 'Shifting your afternoon errand avoids the higher evening forecast period.',
        recommendations: [
          {
            actionId: 'shift_flexible_outdoor_window',
            personalizedExplanation:
              'Moving your market errand into the 13:00–15:00 window aligns with lower modeled PM2.5.',
          },
        ],
      },
      [...allowed],
      'Gemini (gemini-2.5-flash)'
    );
    expect(valid.mode).toBe('ai_personalized');
    expect(valid.cardNotes.shift_flexible_outdoor_window).toContain('13:00–15:00');
  });
});
