import { classifyModeledPm25 } from '../data/cpcbReference';
import type { Language, RelativeWindowInfo } from '../types/air';

export type AirVibeTier = 'lower' | 'elevated' | 'high' | 'very_high';

export interface AirVibeSummary {
  tier: AirVibeTier;
  naaqsMultipleText: string | null;
  moodTitle: string;
  skyMetaphor: string;
  windowVerdict: string;
  bestMoveVerdict: string;
  heroTicker: string;
}

const NAAQS_24H_PM25_REF = 60;

function padHour(h: number): string {
  return `${String(h).padStart(2, '0')}:00`;
}

export function formatWindowSpan(startHour: number, endHour: number): string {
  return `${padHour(startHour)}–${padHour(endHour)}`;
}

/**
 * Translates raw modeled PM2.5 (µg/m³) into honest, weather-app style layman
 * comparisons benchmarked strictly against India's 24h NAAQS reference (60 µg/m³)
 * — never fabricating medical equivalences or CPCB AQI values.
 */
export function getAirVibeSummary(
  peakPm25: number | null,
  relWin: RelativeWindowInfo | null,
  cityName: string,
  language: Language
): AirVibeSummary {
  if (peakPm25 === null || !Number.isFinite(peakPm25)) {
    return language === 'hi'
      ? {
          tier: 'elevated',
          naaqsMultipleText: null,
          moodTitle: 'डेटा की प्रतीक्षा हो रही है',
          skyMetaphor: 'ताज़ा स्थानीय पूर्वानुमान आते ही यहाँ सीधी-सादी मौसम जैसी रिपोर्ट दिखेगी।',
          windowVerdict: 'ताज़ा डेटा लोड होने तक सामान्य सावधानी रखें।',
          bestMoveVerdict: 'शहर चुनें या पुनः प्रयास करें दबाएं।',
          heroTicker: `${cityName}: आज की हवा का हाल लोड हो रहा है...`,
        }
      : {
          tier: 'elevated',
          naaqsMultipleText: null,
          moodTitle: 'Waiting for today’s sky check',
          skyMetaphor: 'Pick a city or refresh to get a plain-English weather-style read on today’s air.',
          windowVerdict: 'Standard indoor airing applies until local readings arrive.',
          bestMoveVerdict: 'Select a city preset or retry live fetch above.',
          heroTicker: `${cityName}: Fetching today’s air vibe...`,
        };
  }

  const tier = classifyModeledPm25(peakPm25).tier;
  const ratio = peakPm25 / NAAQS_24H_PM25_REF;
  const multStr = ratio >= 10 ? String(Math.round(ratio)) : ratio.toFixed(1).replace(/\.0$/, '');

  const naaqsMultipleText =
    peakPm25 <= NAAQS_24H_PM25_REF
      ? language === 'hi'
        ? '60 मानक के भीतर'
        : 'Within 60 daily limit'
      : language === 'hi'
        ? `60 दैनिक मानक से ${multStr}× अधिक`
        : `${multStr}× India’s 60 daily limit`;

  const bestRange = relWin ? formatWindowSpan(relWin.startHour, relWin.endHour) : null;
  const peakRange = relWin ? formatWindowSpan(relWin.peakStartHour, relWin.peakEndHour) : null;

  const copyByTier: Record<
    AirVibeTier,
    { moodTitle: string; skyMetaphor: string }
  > =
    language === 'hi'
      ? {
          lower: {
            moodTitle: 'बढ़िया ताज़ा हवा — छत पर चाय का मौसम!',
            skyMetaphor:
              'आज हवा भारत के 60 µg/m³ मानक के अंदर है। सुबह की सैर, साइकिल और बाज़ार के लिए हरा सिग्नल।',
          },
          elevated: {
            moodTitle: 'हल्की धुंधली परत (सिटी फ़िल्टर ऑन)',
            skyMetaphor: `पीक पर हवा दैनिक 60 मानक से ~${multStr}× अधिक है। आम काम ठीक हैं, बस भारी दौड़ दोपहर पर टालें।`,
          },
          high: {
            moodTitle: 'सुबह मानो धुंधले शीशे के पार देखना हो',
            skyMetaphor: `पीक हवा 60 मानक से ~${multStr}× अधिक — ट्रैफिक स्मॉग मोटी चादर जैसा बैठता है। तेज़ कसरत बाहर न करें।`,
          },
          very_high: {
            moodTitle: 'गहरा स्मॉग अलर्ट — आज घर ही VIP सीट है',
            skyMetaphor: `पीक हवा दैनिक 60 मानक से ~${multStr}× ऊपर जा रही है। बाहरी काम छोटे रखें और घर में धुआं न होने दें।`,
          },
        }
      : {
          lower: {
            moodTitle: 'Fresh chai-terrace breeze!',
            skyMetaphor:
              'Peak stays within India’s 60 µg/m³ 24h benchmark—rare green light for outdoor walks and errands.',
          },
          elevated: {
            moodTitle: 'Light city-filter haze out there',
            skyMetaphor: `Peaks touch ~${multStr}× India’s 60 daily limit. Normal errands are cool; save hard cardio for lighter hours.`,
          },
          high: {
            moodTitle: 'Like peering through butter paper at rush hour',
            skyMetaphor: `Peak hits ~${multStr}× India’s 60 daily limit—morning & evening sit heavy like traffic toast. Hold off intense jogs.`,
          },
          very_high: {
            moodTitle: 'Full winter plot-twist — indoor VIP mode',
            skyMetaphor: `Peak surges ~${multStr}× above India’s 60 daily limit. Keep outdoor runs brief and protect bedroom air.`,
          },
        };

  let windowVerdict: string;
  let bestMoveVerdict: string;
  let heroTicker: string;

  if (language === 'hi') {
    windowVerdict =
      bestRange && peakRange
        ? `${peakRange} में खिड़की बंद रखें; ${bestRange} में 15–20 मिनट ताज़ी हवा चलाएं।`
        : tier === 'high' || tier === 'very_high'
          ? 'बाहरी दरारें बंद रखें और तड़का/खाना पकाते समय एग्जॉस्ट जरूर चलाएं।'
          : 'ट्रैफिक शांत होने पर दो विपरीत खिड़कियां 15 मिनट खोलकर हवा बदलें।';

    bestMoveVerdict = relWin
      ? `${bestRange} में हवा ~${relWin.relativeDropPct}% हल्की (~${relWin.avgPm25} µg/m³) — बाज़ार व सैर का गोल्डन टाइम!`
      : 'आज हवा दिन भर लगभग एक जैसी रहती है — भीड़ वाले चौराहों से बचें और मेट्रो चुनें।';

    heroTicker = relWin
      ? `${cityName}: ${copyByTier[tier].moodTitle} · गोल्डन विंडो ${bestRange} (−${relWin.relativeDropPct}% हल्की हवा)`
      : `${cityName}: ${copyByTier[tier].moodTitle}`;
  } else {
    windowVerdict =
      bestRange && peakRange
        ? `Keep shut during ${peakRange} spikes, then fling wide open for 15 min in ${bestRange}.`
        : tier === 'high' || tier === 'very_high'
          ? 'Keep outer doors snug and flip on kitchen exhaust whenever frying or sautéing.'
          : 'Crack two opposite windows for 15 min once main-road rush hour settles.';

    bestMoveVerdict = relWin
      ? `${bestRange} drops ~${relWin.relativeDropPct}% lighter (~${relWin.avgPm25} µg/m³) — prime sabzi & walk slot!`
      : 'Levels stay steady all day — sticking to side lanes or Metro beats tailpipe queues.';

    heroTicker = relWin
      ? `${cityName}: ${copyByTier[tier].moodTitle} · Golden window ${bestRange} (~${relWin.avgPm25} µg/m³, −${relWin.relativeDropPct}%)`
      : `${cityName}: ${copyByTier[tier].moodTitle}`;
  }

  return {
    tier,
    naaqsMultipleText,
    moodTitle: copyByTier[tier].moodTitle,
    skyMetaphor: copyByTier[tier].skyMetaphor,
    windowVerdict,
    bestMoveVerdict,
    heroTicker,
  };
}

/**
 * Generates an engaging speech-bubble explanation when inspecting any hour bar
 * on the 24-hour timeline.
 */
export function getHourSpyCallout(
  hour: number,
  pm25: number | null,
  relWin: RelativeWindowInfo | null,
  language: Language
): string {
  const hh = padHour(hour);
  if (pm25 === null) {
    return language === 'hi'
      ? `${hh}: इस घंटे का अनुमान उपलब्ध नहीं है।`
      : `${hh}: Forecast reading missing for this hour.`;
  }

  const inBest = relWin && hour >= relWin.startHour && hour < relWin.endHour;
  const inPeak = relWin && hour >= relWin.peakStartHour && hour < relWin.peakEndHour;
  const mult = (pm25 / NAAQS_24H_PM25_REF).toFixed(1).replace(/\.0$/, '');
  const tier = classifyModeledPm25(pm25).tier;

  if (language === 'hi') {
    if (inBest) {
      return `★ ${hh} (${pm25} µg/m³) — आज का गोल्डन आवर! टहलने, बाज़ार और कमरे की हवा बदलने के लिए सबसे बेहतर।`;
    }
    if (inPeak) {
      return `▲ ${hh} (${pm25} µg/m³, मानक से ${mult}×) — भारी पीक धुंध! बाहर तेज दौड़ अंदर शिफ्ट करें।`;
    }
    if (tier === 'lower') return `${hh} (${pm25} µg/m³) — शांत और हल्की हवा (60 मानक के भीतर)।`;
    if (tier === 'elevated') return `${hh} (${pm25} µg/m³) — हल्की धुंध; सामान्य बाहर निकलना ठीक है।`;
    return `${hh} (${pm25} µg/m³, मानक से ${mult}×) — मोटी धुंध; अनावश्यक बाहरी मेहनत कम रखें।`;
  }

  if (inBest) {
    return `★ ${hh} (${pm25} µg/m³) — Golden Window! Sweet spot for errands, walks, and airing out rooms.`;
  }
  if (inPeak) {
    return `▲ ${hh} (${pm25} µg/m³, ${mult}× daily limit) — Rush-hour smog blanket. Keep hard workouts indoors.`;
  }
  if (tier === 'lower') {
    return `${hh} (${pm25} µg/m³) — Crisp breather hour, safely below India’s 60 daily benchmark.`;
  }
  if (tier === 'elevated') {
    return `${hh} (${pm25} µg/m³) — Mild city haze; fine for errands, go easy on heavy cardio.`;
  }
  return `${hh} (${pm25} µg/m³, ${mult}× daily limit) — Heavy soup hour; keep fixed trips calm & masked.`;
}

/**
 * Converts rupees saved/spent on a Twin comparison into an instant everyday hook.
 */
export function getRupeeMetaphor(costDeltaInr: number, language: Language): string {
  const saved = Math.round(-costDeltaInr);
  if (saved >= 150) {
    return language === 'hi'
      ? `₹${saved} की बचत — पूरी थाली या सफ़र फ्री!`
      : `Pockets ₹${saved} — basically a free lunch or metro pass!`;
  }
  if (saved >= 45) {
    return language === 'hi'
      ? `₹${saved} की बचत — आज गरमा-गरम चाय व समोसा फ्री समझें!`
      : `Pockets ₹${saved} — enough for a hot masala chai & samosa!`;
  }
  if (saved >= 15) {
    return language === 'hi'
      ? `₹${saved} की बचत — दो कटिंग चाय के पैसे बच गए!`
      : `Pockets ₹${saved} — two cutting chais saved on fuel!`;
  }
  if (saved > 0) {
    return language === 'hi'
      ? `₹${saved} कम खर्च आज की यात्रा में`
      : `Pockets ₹${saved} vs your usual commute`;
  }
  if (saved < 0) {
    return language === 'hi'
      ? `साफ़ टाइमिंग/विकल्प में ~₹${Math.abs(saved)} अतिरिक्त`
      : `Spends ~₹${Math.abs(saved)} extra for cleaner transit/timing`;
  }
  return language === 'hi'
    ? 'यात्रा खर्च लगभग बराबर (₹0 अंतर)'
    : 'Same travel budget (₹0 difference)';
}

/**
 * Translates CO2e grams saved/added directly via WRI India passenger car factor (145 gCO2/pkm)
 * so everyday riders immediately picture what the number means on real roads.
 */
export function getCo2CarKmEquiv(gramsDelta: number, language: Language): string {
  const absKm = Math.round((Math.abs(gramsDelta) / 145) * 10) / 10;
  if (gramsDelta <= -10) {
    return language === 'hi'
      ? `≈ अकेली कार के ~${absKm} किमी धुएं जितनी कमी`
      : `≈ Like skipping ${absKm} km of solo car tailpipe fumes`;
  }
  if (gramsDelta >= 10) {
    return language === 'hi'
      ? `≈ कार के ~${absKm} किमी अतिरिक्त धुएं जितना`
      : `≈ Adds ~${absKm} km of solo car tailpipe emissions`;
  }
  return language === 'hi'
    ? 'कार/बाइक से मेट्रो या साइकिल चुनकर अंतर देखें!'
    : 'Swap a car/scooter hop to Metro or Cycle to see this drop!';
}

/**
 * Everyday one-word/phrase vibe tag for each official CPCB National AQI tier
 * (displayed alongside official CPCB labels without replacing medical wording).
 */
export const CPCB_LAYMAN_HINTS: Record<
  string,
  { en: string; hi: string }
> = {
  good: { en: 'Open windows!', hi: 'ताज़ा हवा!' },
  satisfactory: { en: 'Mostly chill', hi: 'ठीक-ठाक' },
  moderate: { en: 'Easy if sensitive', hi: 'संवेदनशील सतर्क' },
  poor: { en: 'Skip outdoor sprints', hi: 'दौड़ टालें' },
  very_poor: { en: 'Shut & filter inside', hi: 'अंदर रहें' },
  severe: { en: 'Red alert outdoors', hi: 'गंभीर सतर्कता' },
};
