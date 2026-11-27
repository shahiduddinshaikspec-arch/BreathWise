import {
  VETTED_ACTION_IDS,
  type AiPersonalizationResult,
  type VettedActionId,
} from '../types/air.js';

const BANNED_CLAIM_PATTERNS = [
  /\bdiagnos(e|is|ing)\b/i,
  /\bcure[sd]?\b/i,
  /\bprevent(s|ed)?\s+(asthma|cancer|heart\s+attack|stroke|copd)\b/i,
  /\bguarantee[sd]?\b/i,
  /\b100%\s+(safe|protected|clean)\b/i,
  /\blower(s|ed|ing)?\s+(the\s+)?city('?s)?\s+aqi\b/i,
  /\breduce(s|d)?\s+(the\s+)?city\s+aqi\b/i,
  /\bAQI\s*(is|will be|equals|=)\s*\d{2,3}\b/i,
];

function containsDisallowedClaim(text: string): boolean {
  return BANNED_CLAIM_PATTERNS.some((re) => re.test(text));
}

/**
 * Validates structured GenAI output before returning it to the frontend.
 * Rejects malformed JSON, unknown action IDs, ungrounded AQI numbers, or medical/overclaiming phrases.
 */
export function validateAiOutput(
  raw: unknown,
  allowedActionIds: VettedActionId[],
  providerLabel: string
): AiPersonalizationResult {
  const fallback = (reason: string): AiPersonalizationResult => ({
    mode: 'rule_based_fallback',
    providerLabel: 'Rule-based engine',
    summaryNote: '',
    cardNotes: {},
    fallbackReason: reason,
  });

  if (!raw || typeof raw !== 'object') {
    return fallback('Malformed AI response object');
  }

  const record = raw as Record<string, unknown>;
  if (typeof record.summaryNote !== 'string' || record.summaryNote.trim().length < 10) {
    return fallback('Missing valid summaryNote');
  }

  if (record.summaryNote.length > 360 || containsDisallowedClaim(record.summaryNote)) {
    return fallback('Summary note exceeded bounds or contained disallowed claims');
  }

  const cardNotes: Partial<Record<VettedActionId, string>> = {};
  const allowedSet = new Set<string>(allowedActionIds);

  if (record.recommendations && Array.isArray(record.recommendations)) {
    for (const item of record.recommendations) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const id = entry.actionId;
      const note = entry.personalizedExplanation;

      if (
        typeof id !== 'string' ||
        !allowedSet.has(id) ||
        !VETTED_ACTION_IDS.has(id)
      ) {
        return fallback(`AI referenced unvetted actionId: ${String(id)}`);
      }
      if (typeof note !== 'string' || note.trim().length < 8 || note.length > 320) {
        return fallback(`Invalid explanation length for ${id}`);
      }
      if (containsDisallowedClaim(note)) {
        return fallback(`Disallowed health or impact claim in ${id}`);
      }
      cardNotes[id as VettedActionId] = note.trim();
    }
  } else {
    return fallback('Missing recommendations array in AI payload');
  }

  if (Object.keys(cardNotes).length === 0) {
    return fallback('No valid vetted action notes returned');
  }

  return {
    mode: 'ai_personalized',
    providerLabel,
    summaryNote: record.summaryNote.trim(),
    cardNotes,
  };
}
