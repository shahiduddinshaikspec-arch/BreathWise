import {
  VETTED_ACTION_IDS,
  type AiPersonalizationResult,
  type AirQualityBundle,
  type HouseholdProfileSummary,
  type Language,
  type TwinTradeoffBrief,
  type VettedActionId,
} from '../types/air.js';
import { validateAiOutput } from '../utils/aiValidation.js';
import { sanitizeTextParam } from '../utils/httpSecurity.js';

export interface AiPlanRequestPayload {
  consentGiven: boolean;
  language: Language;
  cityName: string;
  bundle: AirQualityBundle;
  profile: HouseholdProfileSummary;
  tradeoffs: TwinTradeoffBrief;
  selectedActionIds: VettedActionId[];
}

function buildFallbackResult(
  fallbackReason: string,
  providerLabel = 'Rule-based engine'
): AiPersonalizationResult {
  return {
    mode: 'rule_based_fallback',
    providerLabel,
    summaryNote: '',
    cardNotes: {},
    fallbackReason,
  };
}

function extractJsonObject(text: string): unknown {
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  const slice = first >= 0 && last > first ? cleaned.slice(first, last + 1) : cleaned;
  return JSON.parse(slice);
}

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summaryNote: { type: 'STRING' },
    recommendations: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          actionId: { type: 'STRING' },
          personalizedExplanation: { type: 'STRING' },
        },
        required: ['actionId', 'personalizedExplanation'],
      },
    },
  },
  required: ['summaryNote', 'recommendations'],
};

async function callGeminiExplainer(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  selectedActionIds: VettedActionId[],
  signal: AbortSignal
): Promise<AiPersonalizationResult> {
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.2,
    responseMimeType: 'application/json',
    responseSchema: GEMINI_RESPONSE_SCHEMA,
  };
  if (/gemini-(2\.5|3\.)/i.test(model)) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  const resp = await fetch(url, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig,
    }),
  });

  if (!resp.ok) {
    return buildFallbackResult(
      `Gemini API returned HTTP ${resp.status}; verified rule engine kept active.`
    );
  }

  const json = (await resp.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return validateAiOutput(extractJsonObject(text), selectedActionIds, `Gemini (${model})`);
}

async function callOpenAiExplainer(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  selectedActionIds: VettedActionId[],
  signal: AbortSignal
): Promise<AiPersonalizationResult> {
  const baseUrl = (process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(
    /\/$/,
    ''
  );
  const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';

  const resp = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!resp.ok) {
    return buildFallbackResult(
      `AI API returned HTTP ${resp.status}; verified rule engine kept active.`
    );
  }

  const json = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content ?? '';
  return validateAiOutput(extractJsonObject(text), selectedActionIds, `OpenAI (${model})`);
}

/**
 * Generates plain-language AI explanations strictly constrained to verified action IDs,
 * falling back deterministically whenever consent or provider keys/responses are absent.
 */
export async function generatePersonalizedExplanations(
  payload: AiPlanRequestPayload
): Promise<AiPersonalizationResult> {
  if (!payload.consentGiven) {
    return buildFallbackResult(
      'User kept household context on-device without AI cloud sharing.',
      'Rule-based engine (device-only privacy mode)'
    );
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (!geminiKey && !openaiKey) {
    return buildFallbackResult(
      'No server-side AI API key configured (GEMINI_API_KEY or OPENAI_API_KEY).'
    );
  }

  const safeCity = sanitizeTextParam(payload.cityName, 80, 'Your city');
  const allowedActionIds = payload.selectedActionIds
    .filter((id) => VETTED_ACTION_IDS.has(id))
    .slice(0, 6);

  if (allowedActionIds.length === 0) {
    return buildFallbackResult('No vetted action IDs supplied for personalization.');
  }

  const sanitizedSummary = {
    language: payload.language === 'hi' ? 'Hindi (Devanagari)' : 'English',
    city: safeCity,
    dataOrigin: payload.bundle.origin,
    cpcbAqi: payload.bundle.cpcb?.available ? payload.bundle.cpcb.aqiValue : null,
    cleanerLowerPollutionWindow: payload.tradeoffs.relativeWindow,
    outdoorMinutesMovedAwayFromPeak: payload.tradeoffs.outdoorMinutesMovedAwayFromPeak,
    hasAirPurifier: Boolean(payload.profile.equipment?.hasAirPurifier),
    lowCostOnly: Boolean(payload.profile.equipment?.lowCostOnly),
    sensitiveMember: Boolean(payload.profile.sensitiveMember),
    allowedActionIds,
  };

  const systemPrompt = [
    'You are BreatheWise, a cautious urban air-quality planning assistant for Indian households.',
    'Rules you MUST obey:',
    '1. Return ONLY valid JSON matching: {"summaryNote": string, "recommendations": [{"actionId": string, "personalizedExplanation": string}]}.',
    '2. Every actionId MUST come strictly from allowedActionIds. Never invent actions.',
    '3. Never invent AQI readings, pollutant numbers, emissions numbers, sources, or medical diagnoses.',
    '4. Never claim one person lowers city AQI or promise guaranteed health outcomes.',
    '5. Treat cleanerLowerPollutionWindow (if provided) strictly as the relatively CLEANEST daytime hours to step out or ventilate—never as peak pollution.',
    '6. Respond in the requested language using warm, plain everyday layman words (like a friendly weather host, zero technical jargon): summaryNote <= 260 characters and each personalizedExplanation <= 220 characters.',
  ].join('\n');

  const userPrompt = `Context JSON:\n${JSON.stringify(sanitizedSummary)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    if (geminiKey) {
      return await callGeminiExplainer(
        geminiKey,
        systemPrompt,
        userPrompt,
        allowedActionIds,
        controller.signal
      );
    }
    return await callOpenAiExplainer(
      openaiKey!,
      systemPrompt,
      userPrompt,
      allowedActionIds,
      controller.signal
    );
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return buildFallbackResult(
      isTimeout
        ? 'AI explainer timed out after 20s; switched gracefully to verified rule engine.'
        : `AI request failed (${err instanceof Error ? err.message : 'network error'}); verified rule engine kept active.`
    );
  } finally {
    clearTimeout(timer);
  }
}
