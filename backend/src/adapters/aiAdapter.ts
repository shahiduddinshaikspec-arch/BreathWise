import type {
  AiPersonalizationResult,
  AirQualityBundle,
  HouseholdProfileSummary,
  Language,
  TwinTradeoffBrief,
  VettedActionId,
} from '../types/air.js';
import { validateAiOutput } from '../utils/aiValidation.js';

export interface AiPlanRequestPayload {
  consentGiven: boolean;
  language: Language;
  cityName: string;
  bundle: AirQualityBundle;
  profile: HouseholdProfileSummary;
  tradeoffs: TwinTradeoffBrief;
  selectedActionIds: VettedActionId[];
}

function extractJsonObject(text: string): unknown {
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  const slice = first >= 0 && last > first ? cleaned.slice(first, last + 1) : cleaned;
  return JSON.parse(slice);
}

export async function generatePersonalizedExplanations(
  payload: AiPlanRequestPayload
): Promise<AiPersonalizationResult> {
  if (!payload.consentGiven) {
    return {
      mode: 'rule_based_fallback',
      providerLabel: 'Rule-based engine (device-only privacy mode)',
      summaryNote: '',
      cardNotes: {},
      fallbackReason: 'User kept household context on-device without AI cloud sharing.',
    };
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openaiKey) {
    return {
      mode: 'rule_based_fallback',
      providerLabel: 'Rule-based engine',
      summaryNote: '',
      cardNotes: {},
      fallbackReason: 'No server-side AI API key configured (GEMINI_API_KEY or OPENAI_API_KEY).',
    };
  }

  const safeCity = String(payload.cityName || 'Your city')
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .trim()
    .slice(0, 80) || 'Your city';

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
    allowedActionIds: payload.selectedActionIds.slice(0, 6),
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
      const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(geminiKey)}`;

      const isThinkingCapable = /gemini-(2\.5|3\.)/i.test(model);
      const generationConfig: Record<string, unknown> = {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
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
        },
      };
      if (isThinkingCapable) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const resp = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig,
        }),
      });

      if (!resp.ok) {
        return {
          mode: 'rule_based_fallback',
          providerLabel: 'Rule-based engine',
          summaryNote: '',
          cardNotes: {},
          fallbackReason: `Gemini API returned HTTP ${resp.status}; verified rule engine kept active.`,
        };
      }

      const json = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      const parsed = extractJsonObject(text);
      return validateAiOutput(parsed, payload.selectedActionIds, `Gemini (${model})`);
    }

    const baseUrl = (process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(
      /\/$/,
      ''
    );
    const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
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
      return {
        mode: 'rule_based_fallback',
        providerLabel: 'Rule-based engine',
        summaryNote: '',
        cardNotes: {},
        fallbackReason: `AI API returned HTTP ${resp.status}; verified rule engine kept active.`,
      };
    }

    const json = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content ?? '';
    const parsed = extractJsonObject(text);
    return validateAiOutput(parsed, payload.selectedActionIds, `OpenAI (${model})`);
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      mode: 'rule_based_fallback',
      providerLabel: 'Rule-based engine',
      summaryNote: '',
      cardNotes: {},
      fallbackReason: isTimeout
        ? 'AI explainer timed out after 20s; switched gracefully to verified rule engine.'
        : `AI request failed (${err instanceof Error ? err.message : 'network error'}); verified rule engine kept active.`,
    };
  } finally {
    clearTimeout(timer);
  }
}
