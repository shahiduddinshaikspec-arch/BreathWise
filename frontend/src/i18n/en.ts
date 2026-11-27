import type { ActivityKind, TravelMode } from '../types/air';

export const en = {
  skipToContent: 'Skip to main content',
  brandWordmark: 'BreatheWise',
  appBadge: 'India Air Plan',
  heroTag: 'Urban Air Quality Assistant · India',
  nav: {
    twin: 'Air Day Twin',
    conditions: 'Air Data',
    routine: 'Routine',
    plan: 'Daily Plan',
    community: 'Community',
  },
  controls: {
    languageToggle: 'हिन्दी',
    languageLabel: 'Switch interface language to Hindi',
    reduceMotionOn: 'Motion: Reduced',
    reduceMotionOff: 'Motion: Subtle',
    offlineBadge: 'Offline · Cached',
    lowBandwidthTip: 'Free · Runs locally on your device',
  },
  hero: {
    titlePrefix: 'Outsmart',
    titleAccent: 'your city’s smog',
    subtitle:
      'Think weather-app clarity for air pollution: spot when today’s air actually clears up and remix errands without flipping your life upside down.',
    primaryCta: 'Try the Air Day Twin',
    liveVibePrefix: 'Street vibe now',
    searchPlaceholder: 'Search Indian city (Delhi, Pune...)',
    searchButton: 'Find city',
    useMyLocation: 'Use my location',
    locating: 'Locating...',
    popularCities: 'Quick cities:',
    recentCities: 'Your saved searches:',
    removeRecentAria: 'Remove saved city',
    locationErrorTitle: 'Location access unavailable',
    locationDeniedHelp:
      'Location permission unavailable. Pick a city preset or search above.',
    searchEmptyHelp: 'No matching Indian city found. Try a larger nearby city or select a preset.',
  },
  conditions: {
    eyebrow: '1 · Today’s Air Check',
    title: 'So... what’s the air like today?',
    subtitle:
      'A quick morning-to-night read so you know when to step out and when to keep windows shut.',
    loading: 'Checking live air readings and hourly forecast...',
    errorTitle: 'Could not load live air quality data',
    partialBannerTitle: 'Fallback active:',
    viewCachedCityBtn: 'View saved snapshot for',
    retryButton: 'Refresh air check',
    cachedBanner: 'Saved snapshot from',
    staleBanner:
      'This snapshot is old, so schedule comparisons are paused until fresh readings load.',
    sourceMeasuredBadge: 'Official CPCB Station',
    sourceForecastBadge: 'Modeled Forecast · Hourly Trend',
    sourceUnavailableBadge: 'Govt sensor feed offline',
    cpcbCardTitle: 'Official CPCB National AQI',
    cpcbReferenceTitle: 'CPCB Scale Guide',
    cpcbNotConfigured:
      'Live government station score is unavailable right now — use today’s hourly curve beside this card to time your day.',
    cpcbSetupTip:
      'Live official station readings appear automatically whenever the station network reports fresh data.',
    cpcbInsufficient:
      'Nearest station didn’t report enough recent pollutants for an overall AQI score. Available readings are shown below.',
    dominantPollutant: 'Main pollutant',
    stationLabel: 'Station',
    updatedAt: 'Updated',
    forecastCardTitle: 'Today’s Hourly Air Curve',
    forecastCardNote:
      'Shows fine dust hour-by-hour in µg/m³ so you can spot lighter windows. (India’s 24h safe benchmark is 60 µg/m³.)',
    noAqiMyth:
      'Hourly curve tracks outdoor fine dust only — kept strictly separate from 24-hour government AQI.',
    peakPm25Label: 'Heaviest hour today',
    lowPm25Label: 'Golden lighter window',
    coverageLabel: 'More details, other gases & sources',
    streetCaveat:
      'Citywide view — main-road traffic junctions can still be thicker.',
    otherPollutants: 'Other tracked gases',
    laymanStripTitle: 'Today at a Glance',
    panelSkyLabel: 'Outside Vibe',
    panelWindowLabel: 'Windows & Home',
    panelGoldenLabel: 'Best Move Today',
  },
  twin: {
    eyebrow: 'Air Day Twin',
    title: 'Remix “My usual day” vs “A suggested day”',
    subtitle:
      'Shift flexible errands out of heavy peaks, swap rides, and see the tradeoff right away.',
    usualTab: 'My usual day',
    suggestedTab: 'A suggested day',
    applySuggestedBtn: 'Auto-suggest gentler timing & travel',
    resetBtn: 'Reset to my usual day',
    dataTagForecast: 'Hourly trend',
    dataTagCached: 'Saved offline trend',
    dayToday: 'Today',
    dayTomorrow: 'Tomorrow',
    betterWindowBadge: 'Golden breeze window',
    peakWindowBadge: 'Heavy smog peak',
    tapBarPrompt: 'Tap any bar below to inspect that hour’s air mood!',
    cityIllustrationNote: '',
    unsupportedTitle: 'Schedule comparison paused',
    unsupportedReasons: {
      no_hourly_data:
        'Hourly air trend isn’t loaded yet, so there’s nothing to compare right now.',
      insufficient_valid_hours:
        'Too few valid hours (<12) returned today—comparison paused to avoid guessing.',
      stale_data:
        'Air readings are old. Refresh above before planning around today’s clock.',
      no_meaningful_spread:
        'Air levels stay nearly flat all day (<15% difference), so moving errands by the clock won’t help much today.',
      no_activities:
        'Add at least one daily trip or walk below to compare timing and travel swaps.',
    },
    tradeoffs: {
      heading: 'What Your Remix Changes',
      scheduleLabel: 'Peak hours dodged',
      scheduleUnit: 'min moved away from peak',
      scheduleNote:
        'Timing overlap only (not a measure of personal health dose).',
      avgPmLabel: 'Schedule avg',
      travelTimeLabel: 'Time & pocket impact',
      costLabel: 'Travel cost diff',
      emissionsLabel: 'Trip tailpipe difference',
      emissionsDisclaimer:
        'Your commute only—does not measurably change citywide AQI.',
      assumptionsToggle: 'How this is calculated & source factors',
    },
    editor: {
      heading: 'Tweak your routine stops in',
      addActivity: 'Add stop',
      timeLabel: 'Start time',
      earlierBtn: '−30m',
      laterBtn: '+30m',
      durationLabel: 'Time outside (min)',
      modeLabel: 'Ride mode',
      distanceLabel: 'Total km (both ways)',
      flexibleLabel: 'Can shift time',
      fixedLabel: 'Fixed clock',
      removeBtn: 'Remove',
      newActivityDefault: 'Sabzi / market run',
    },
  },
  routine: {
    eyebrow: '2 · Quick Reality Check (Device-Only)',
    title: 'Only suggest stuff that fits your actual house & commute',
    subtitle:
      'Hate advice telling you to “just buy a ₹20,000 purifier”? Tell us your real ride options and budget—zero tracking, stays in this browser.',
    skipBtn: 'Skip (use no-gear basics)',
    editBtn: 'Update routine',
    clearBtn: 'Wipe device data',
    clearedNotice: 'Device routine settings and AI opt-in wiped clean.',
    skippedNotice:
      'Skipped setup—sticking to free, zero-gadget suggestions that work in any home.',
    modesHeading: 'How can your family realistically get around?',
    equipmentHeading: 'What’s in your home (or zero-cost preference)?',
    hasPurifier: 'Got a working HEPA purifier at home',
    hasAc: 'Got an AC (can run fan/recirculation mode)',
    lowCostOnly: 'Keep tips ₹0 / zero-gadget only',
    sensitiveMember:
      'Kids, elders, or someone sensitive to smog lives with us',
    privacyNote:
      'Zero creepiness promise: we never ask for names, phone numbers, home addresses, or medical history.',
  },
  plan: {
    eyebrow: '3 · No-Nonsense Action Cards',
    title: 'Your 3-step cheat sheet for today',
    subtitle:
      'Straight-talking moves across timing, indoor air, and cleaner rides—swap out anything unrealistic with one click.',
    showSecondaryBtn: 'Show all 6 options',
    showTop3Btn: 'Show top 3 only',
    groups: {
      plan_outdoors: 'Outdoors',
      improve_indoor: 'At Home',
      reduce_emissions: 'Cleaner Rides',
    },
    fields: {
      what: 'The move',
      when: 'Best time',
      whyHelps: 'Why it actually works',
      effortCost: 'Cost',
      source: 'Backed by',
      limitation: 'Honest catch',
      scienceToggle: 'The science & honest catch',
    },
    whyBtn: 'Why this recommendation?',
    doesntWorkBtn: 'This doesn’t work for me',
    restoreAlternativesBtn: 'Restore dismissed options',
    doneBtn: 'Mark done today',
    doneActiveBtn: 'Done today!',
    doneProgressLabel: 'habits done today',
    doneAllCelebration: 'All today’s steps done!',
    aiPanel: {
      title: 'Optional AI Tailoring (Off by Default)',
      ruleActiveBadge: 'Built-in smart plan',
      aiActiveBadge: 'Tailored with AI',
      consentCheckbox:
        'Okay, send just my city name, air summary, and checkboxes (no address or health info) to personalize these 3 cards.',
      refreshAiBtn: 'Rewrite calmly with AI',
      loadingAi: 'Writing tailored notes...',
      fallbackNotice: 'Verified rule engine stayed active:',
      noConsentNote:
        'Off by default — your setup stays completely on your device.',
    },
  },
  community: {
    eyebrow: '4 · Share Without Oversharing',
    title: 'Send to family WhatsApp (or calm down the group chat)',
    subtitle:
      'Share today’s golden window and practical RWA ideas—without broadcasting your house location.',
    includeCityLabel: 'Show city name in copied text (keep off to stay anonymous)',
    copyBtn: 'Copy WhatsApp-ready note',
    copiedBtn: 'Copied! Ready to paste',
    printBtn: 'Print / Save PDF fridge sheet',
    actionsHeading: 'Zero-drama RWA & neighbour ideas',
    communityActions: [
      {
        title: '30-second "Key Off" pact outside school gates',
        detail:
          'School buses, autos, and pickup cars turning engines off while waiting keeps thick fumes out of kids’ breathing zone.',
      },
      {
        title: 'Water-sprinkle sweeping + compost over leaf bonfires',
        detail:
          'Ask apartment/ward sweepers to lightly dampen dusty corners before sweeping and mulch dry leaves instead of burning.',
      },
      {
        title: 'Buddy up for morning school drops',
        detail:
          'Sharing just one neighbour carpool or group walk along safe lanes cuts gate chaos and fuel bills together.',
      },
    ],
  },
  travelModes: {
    walk: 'Walk',
    cycle: 'Cycle',
    transit: 'Bus / Metro',
    two_wheeler: 'Two-wheeler',
    car_auto: 'Car / Auto',
  } as Record<TravelMode, string>,
  activityKinds: {
    school_commute: 'School commute',
    work_commute: 'Work commute',
    outdoor_work: 'Outdoor work',
    exercise: 'Exercise / Walk',
    errands: 'Errands / Market',
    other: 'Other outdoor',
  } as Record<ActivityKind, string>,
  footer: {
    title: 'BreatheWise · Urban Air Quality Assistant',
    desc: 'Everyday smog survival & trip planner for Indian families. Health categories cite official CPCB National AQI documents verbatim; informational only, never medical diagnosis.',
    cpcbLink: 'Official CPCB National AQI Reference (PDF)',
    openMeteoLink: 'Open-Meteo Air Quality API Docs',
  },
};

export type TranslationDict = typeof en;
