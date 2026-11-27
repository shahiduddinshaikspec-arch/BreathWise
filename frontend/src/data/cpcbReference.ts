import type { CpcbCategoryKey, TravelMode } from '../types/air';

export interface CpcbCategoryDefinition {
  key: CpcbCategoryKey;
  min: number;
  max: number;
  labelEn: string;
  labelHi: string;
  healthStatementEn: string;
  healthStatementHi: string;
  badgeColor: string;
  badgeBg: string;
  badgeBorder: string;
  iconName: 'check' | 'info' | 'alert' | 'warning' | 'octagon' | 'shield';
}

/**
 * Official CPCB National Air Quality Index categories and health statements
 * per Central Pollution Control Board (CPCB), India National AQI framework.
 */
export const CPCB_CATEGORIES: CpcbCategoryDefinition[] = [
  {
    key: 'good',
    min: 0,
    max: 50,
    labelEn: 'Good (0–50)',
    labelHi: 'अच्छा (0–50)',
    healthStatementEn: 'Minimal impact.',
    healthStatementHi: 'न्यूनतम प्रभाव।',
    badgeColor: '#115e38',
    badgeBg: '#e6f7ed',
    badgeBorder: '#8fd4ad',
    iconName: 'check',
  },
  {
    key: 'satisfactory',
    min: 51,
    max: 100,
    labelEn: 'Satisfactory (51–100)',
    labelHi: 'संतोषजनक (51–100)',
    healthStatementEn: 'Minor breathing discomfort to sensitive people.',
    healthStatementHi: 'संवेदनशील लोगों को सांस लेने में हल्की असुविधा।',
    badgeColor: '#3a5a0a',
    badgeBg: '#eff7df',
    badgeBorder: '#b9da7c',
    iconName: 'info',
  },
  {
    key: 'moderate',
    min: 101,
    max: 200,
    labelEn: 'Moderately Polluted (101–200)',
    labelHi: 'मध्यम प्रदूषित (101–200)',
    healthStatementEn:
      'Breathing discomfort to the people with lungs, asthma and heart diseases.',
    healthStatementHi:
      'फेफड़ों, अस्थमा और हृदय रोग से पीड़ित लोगों को सांस लेने में असुविधा।',
    badgeColor: '#7a5200',
    badgeBg: '#fff7d6',
    badgeBorder: '#f0ce63',
    iconName: 'alert',
  },
  {
    key: 'poor',
    min: 201,
    max: 300,
    labelEn: 'Poor (201–300)',
    labelHi: 'खराब (201–300)',
    healthStatementEn:
      'Breathing discomfort to most people on prolonged exposure.',
    healthStatementHi:
      'लंबे समय तक संपर्क में रहने पर अधिकांश लोगों को सांस लेने में असुविधा।',
    badgeColor: '#8c3b00',
    badgeBg: '#ffecd9',
    badgeBorder: '#f5a96b',
    iconName: 'warning',
  },
  {
    key: 'very_poor',
    min: 301,
    max: 400,
    labelEn: 'Very Poor (301–400)',
    labelHi: 'बहुत खराब (301–400)',
    healthStatementEn: 'Respiratory illness on prolonged exposure.',
    healthStatementHi: 'लंबे समय तक संपर्क में रहने पर श्वसन संबंधी बीमारी।',
    badgeColor: '#8b1623',
    badgeBg: '#fde7e9',
    badgeBorder: '#ea8d97',
    iconName: 'octagon',
  },
  {
    key: 'severe',
    min: 401,
    max: 500,
    labelEn: 'Severe (401–500)',
    labelHi: 'गंभीर (401–500)',
    healthStatementEn:
      'Affects healthy people and seriously impacts those with existing diseases.',
    healthStatementHi:
      'स्वस्थ लोगों को भी प्रभावित करता है और पहले से बीमार लोगों पर गंभीर असर डालता है।',
    badgeColor: '#5c0b1b',
    badgeBg: '#f9d8df',
    badgeBorder: '#c95c71',
    iconName: 'shield',
  },
];

export function getCpcbCategory(aqi: number): CpcbCategoryDefinition {
  const clamped = Math.max(0, Math.min(500, Math.round(aqi)));
  return (
    CPCB_CATEGORIES.find((cat) => clamped >= cat.min && clamped <= cat.max) ??
    CPCB_CATEGORIES[CPCB_CATEGORIES.length - 1]
  );
}

/**
 * Modeled hourly PM2.5 concentration bands (not official CPCB 24-hr AQI!).
 * Aligned cleanly to CPCB 24-hr NAAQS standard (60 µg/m³) & CPCB breakpoint edges
 * purely as concentration context, never called AQI.
 */
export interface ModeledPm25Level {
  tier: 'lower' | 'elevated' | 'high' | 'very_high';
  labelEn: string;
  labelHi: string;
  color: string;
  bgDark: string;
  barPattern: 'solid' | 'diagonal' | 'dots' | 'cross';
  iconName: 'check' | 'cloud' | 'alert' | 'shield';
}

export function classifyModeledPm25(pm25: number): ModeledPm25Level {
  if (pm25 <= 60) {
    return {
      tier: 'lower',
      labelEn: 'Light air (≤60 µg/m³ daily limit)',
      labelHi: 'हल्की हवा (≤60 µg/m³ सीमा के भीतर)',
      color: '#5bc9fe',
      bgDark: 'rgba(91, 201, 254, 0.2)',
      barPattern: 'solid',
      iconName: 'check',
    };
  }
  if (pm25 <= 120) {
    return {
      tier: 'elevated',
      labelEn: 'Mild haze (61–120 µg/m³)',
      labelHi: 'हल्की धुंध (61–120 µg/m³)',
      color: '#60a5fa',
      bgDark: 'rgba(96, 165, 250, 0.2)',
      barPattern: 'dots',
      iconName: 'cloud',
    };
  }
  if (pm25 <= 200) {
    return {
      tier: 'high',
      labelEn: 'Heavy haze (121–200 µg/m³)',
      labelHi: 'भारी धुंध (121–200 µg/m³)',
      color: '#ff7daf',
      bgDark: 'rgba(255, 125, 175, 0.22)',
      barPattern: 'diagonal',
      iconName: 'alert',
    };
  }
  return {
    tier: 'very_high',
    labelEn: 'Dense smog (>200 µg/m³)',
    labelHi: 'गहरा स्मॉग (>200 µg/m³)',
    color: '#fb7185',
    bgDark: 'rgba(251, 113, 133, 0.28)',
    barPattern: 'cross',
    iconName: 'shield',
  };
}

/**
 * India-specific passenger transport parameters for Air Day Twin tradeoff comparisons.
 * Emissions factors cite WRI India / India GHG Program ("India Specific Road Transport Emission Factors"):
 * - Passenger car (petrol/CNG urban average ~145 gCO2/pkm; midpoint of 130-170 gCO2/pkm)
 * - Two-wheeler (~40 gCO2/pkm; midpoint of 35-45 gCO2/pkm)
 * - Intra-city Bus / Metro transit (~20 gCO2e/pkm; bus ~15.2, metro ~25)
 * - Walk / Cycle (0 tailpipe gCO2/pkm)
 * Speed and marginal out-of-pocket cost assumptions are explicitly disclosed in UI.
 */
export interface TravelModeAssumptions {
  gCo2PerPkm: number;
  avgSpeedKmph: number;
  costPerKmInr: number;
  baseWaitMinutes: number;
  citation: string;
}

export const TRAVEL_ASSUMPTIONS: Record<TravelMode, TravelModeAssumptions> = {
  walk: {
    gCo2PerPkm: 0,
    avgSpeedKmph: 4.5,
    costPerKmInr: 0,
    baseWaitMinutes: 0,
    citation: 'Zero tailpipe emissions (walk)',
  },
  cycle: {
    gCo2PerPkm: 0,
    avgSpeedKmph: 13,
    costPerKmInr: 0,
    baseWaitMinutes: 2,
    citation: 'Zero tailpipe emissions (cycle)',
  },
  transit: {
    gCo2PerPkm: 20,
    avgSpeedKmph: 20,
    costPerKmInr: 4,
    baseWaitMinutes: 10,
    citation: 'WRI India / India GHG Program (Bus ~15.2 & Metro ~25 gCO₂e/pkm avg)',
  },
  two_wheeler: {
    gCo2PerPkm: 40,
    avgSpeedKmph: 25,
    costPerKmInr: 3.5,
    baseWaitMinutes: 2,
    citation: 'India GHG Program Two-wheeler (~35–45 gCO₂/pkm)',
  },
  car_auto: {
    gCo2PerPkm: 145,
    avgSpeedKmph: 22,
    costPerKmInr: 12,
    baseWaitMinutes: 4,
    citation: 'India GHG Program Passenger Car (~130–170 gCO₂/pkm urban occupancy)',
  },
};

export interface PresetIndianCity {
  name: string;
  admin1: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export const PRESET_INDIAN_CITIES: PresetIndianCity[] = [
  { name: 'Delhi', admin1: 'NCT of Delhi', latitude: 28.6519, longitude: 77.2315, timezone: 'Asia/Kolkata' },
  { name: 'Gurugram', admin1: 'Haryana', latitude: 28.4595, longitude: 77.0266, timezone: 'Asia/Kolkata' },
  { name: 'Lucknow', admin1: 'Uttar Pradesh', latitude: 26.8467, longitude: 80.9462, timezone: 'Asia/Kolkata' },
  { name: 'Patna', admin1: 'Bihar', latitude: 25.5941, longitude: 85.1376, timezone: 'Asia/Kolkata' },
  { name: 'Mumbai', admin1: 'Maharashtra', latitude: 19.076, longitude: 72.8777, timezone: 'Asia/Kolkata' },
  { name: 'Bengaluru', admin1: 'Karnataka', latitude: 12.9716, longitude: 77.5946, timezone: 'Asia/Kolkata' },
  { name: 'Kolkata', admin1: 'West Bengal', latitude: 22.5726, longitude: 88.3639, timezone: 'Asia/Kolkata' },
  { name: 'Chennai', admin1: 'Tamil Nadu', latitude: 13.0827, longitude: 80.2707, timezone: 'Asia/Kolkata' },
  { name: 'Pune', admin1: 'Maharashtra', latitude: 18.5204, longitude: 73.8567, timezone: 'Asia/Kolkata' },
  { name: 'Ahmedabad', admin1: 'Gujarat', latitude: 23.0225, longitude: 72.5714, timezone: 'Asia/Kolkata' },
];
