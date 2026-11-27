import type { ActivityKind, TravelMode } from '../types/air';
import type { TranslationDict } from './en';

export const hi: TranslationDict = {
  skipToContent: 'मुख्य सामग्री पर जाएं',
  brandWordmark: 'BreatheWise',
  appBadge: 'भारत वायु योजना',
  heroTag: 'शहरी वायु गुणवत्ता सहायक · भारत',
  nav: {
    twin: 'Air Day Twin',
    conditions: 'वायु डेटा',
    routine: 'दिनचर्या',
    plan: 'दैनिक योजना',
    community: 'समुदाय',
  },
  controls: {
    languageToggle: 'English',
    languageLabel: 'इंटरफ़ेस भाषा अंग्रेजी में बदलें',
    reduceMotionOn: 'एनीमेशन: कम',
    reduceMotionOff: 'एनीमेशन: सामान्य',
    offlineBadge: 'ऑफ़लाइन · कैश्ड डेटा',
    lowBandwidthTip: 'हल्का वेब ऐप · सारा डेटा आपके डिवाइस पर',
  },
  hero: {
    titlePrefix: 'शहर के स्मॉग के हिसाब से',
    titleAccent: 'अपना दिन प्लान करें',
    subtitle:
      'जैसे मौसम ऐप धूप-बारिश बताता है, वैसे ही जानें आज हवा कब हल्की होगी—ताकि काम बिना सिरदर्द निपट जाएं।',
    primaryCta: 'Air Day Twin आज़माएं',
    liveVibePrefix: 'अभी का हाल',
    searchPlaceholder: 'शहर खोजें (दिल्ली, लखनऊ, पुणे...)',
    searchButton: 'शहर चुनें',
    useMyLocation: 'मेरा स्थान उपयोग करें',
    locating: 'स्थान खोज रहे हैं...',
    popularCities: 'प्रमुख शहर:',
    recentCities: 'सहेजी गई खोज:',
    removeRecentAria: 'सहेजा शहर हटाएं',
    locationErrorTitle: 'लोकेशन उपलब्ध नहीं है',
    locationDeniedHelp:
      'ब्राउज़र लोकेशन अनुमति नहीं मिली। ऊपर शहर खोजें या सूची से चुनें।',
    searchEmptyHelp: 'कोई मेल खाता भारतीय शहर नहीं मिला। पास का बड़ा शहर या सूची से चुनें।',
  },
  conditions: {
    eyebrow: '1 · आज की हवा जांच',
    title: 'तो... आज बाहर हवा का क्या मूड है?',
    subtitle:
      'सुबह से रात तक आसान नज़रिया—ताकि पता रहे कब बाहर निकलना बेहतर है और कब खिड़की बंद रखें।',
    loading: 'ताज़ा हवा का हाल और पूर्वानुमान लोड हो रहा है...',
    errorTitle: 'लाइव वायु डेटा लोड नहीं हो सका',
    partialBannerTitle: 'फ़ॉलबैक सक्रिय:',
    viewCachedCityBtn: 'इस शहर का सहेजा डेटा देखें:',
    retryButton: 'फिर से जांचें',
    cachedBanner: 'सहेजा गया स्नैपशॉट, समय:',
    staleBanner:
      'यह डेटा पुराना हो चुका है, इसलिए ताज़ा नंबर आने तक समय-तुलना रोकी गई है।',
    sourceMeasuredBadge: 'आधिकारिक CPCB स्टेशन',
    sourceForecastBadge: 'अनुमानित पूर्वानुमान · प्रति घंटा रुझान',
    sourceUnavailableBadge: 'सरकारी सेंसर फ़ीड बंद',
    cpcbCardTitle: 'आधिकारिक CPCB राष्ट्रीय AQI',
    cpcbReferenceTitle: 'CPCB श्रेणी गाइड',
    cpcbNotConfigured:
      'लाइव सरकारी स्टेशन AQI अभी उपलब्ध नहीं है—दिन की समय योजना के लिए साथ वाला प्रति घंटा ग्राफ़ देखें।',
    cpcbSetupTip:
      'नेटवर्क पर ताज़ा डेटा उपलब्ध होते ही आधिकारिक स्टेशन रीडिंग अपने आप अपडेट होती है।',
    cpcbInsufficient:
      'नज़दीकी स्टेशन से समग्र AQI स्कोर के लिए पर्याप्त ताज़ा आंकड़े नहीं मिले। उपलब्ध मापन नीचे हैं।',
    dominantPollutant: 'प्रमुख प्रदूषक',
    stationLabel: 'स्टेशन',
    updatedAt: 'समय',
    forecastCardTitle: 'आज का प्रति घंटा हवा ग्राफ़',
    forecastCardNote:
      'हर घंटे की सूक्ष्म धूल (µg/m³ में) दिखाता है ताकि आप हल्का समय पहचान सकें। (भारत की 24 घंटे सीमा: 60 µg/m³)',
    noAqiMyth:
      'यह ग्राफ़ केवल बाहर की सूक्ष्म धूल दिखाता है—इसे 24 घंटे के सरकारी AQI से अलग रखा गया है।',
    peakPm25Label: 'आज सबसे भारी घंटा',
    lowPm25Label: 'आज का गोल्डन हल्का समय',
    coverageLabel: 'अन्य गैसें, सीमाएं व स्रोत देखें',
    streetCaveat:
      'शहर-स्तर का दृश्य — व्यस्त चौराहों पर धुआं ज़्यादा हो सकता है।',
    otherPollutants: 'अन्य गैसें',
    laymanStripTitle: 'एक नज़र में आज की हवा',
    panelSkyLabel: 'बाहर का माहौल',
    panelWindowLabel: 'खिड़की और घर',
    panelGoldenLabel: 'आज की स्मार्ट चाल',
  },
  twin: {
    eyebrow: 'Air Day Twin',
    title: '“मेरा सामान्य दिन” बनाम “सुझाया गया दिन” तुलना करें',
    subtitle:
      'लचीले काम पीक घंटों से हटाएं, सवारी बदलें, और समय व जेब का अंतर तुरंत देखें।',
    usualTab: 'मेरा सामान्य दिन',
    suggestedTab: 'सुझाया गया दिन',
    applySuggestedBtn: 'बेहतर समय और यात्रा सुझाएं',
    resetBtn: 'सामान्य दिन पर रीसेट करें',
    dataTagForecast: 'प्रति घंटा रुझान',
    dataTagCached: 'ऑफ़लाइन सहेजा डेटा',
    dayToday: 'आज',
    dayTomorrow: 'कल',
    betterWindowBadge: 'गोल्डन हल्की हवा समय',
    peakWindowBadge: 'सबसे भारी स्मॉग पीक',
    tapBarPrompt: 'किसी भी घंटे के खंभे पर टैप करके उस वक्त की हवा जानें!',
    cityIllustrationNote: '',
    unsupportedTitle: 'समय तुलना रोकी गई है',
    unsupportedReasons: {
      no_hourly_data:
        'प्रति घंटा हवा डेटा अभी उपलब्ध नहीं है, इसलिए तुलना रोकी गई है।',
      insufficient_valid_hours:
        'आज के लिए 12 से कम वैध घंटे मिले—अंदाज़ा न लगाने के लिए तुलना रोकी गई है।',
      stale_data:
        'डेटा पुराना हो चुका है। समय बदलने से पहले कृपया ऊपर रीफ़्रेश करें।',
      no_meaningful_spread:
        'आज दिन भर हवा लगभग एक जैसी है (<15% अंतर)—घड़ी के हिसाब से समय खिसकाने में खास अंतर नहीं होगा।',
      no_activities:
        'समय और सवारी की तुलना देखने के लिए नीचे कम से कम एक गतिविधि जोड़ें।',
    },
    tradeoffs: {
      heading: 'आपके बदलाव का असर',
      scheduleLabel: 'पीक स्मॉग से बचाव',
      scheduleUnit: 'मिनट पीक अवधि से दूर',
      scheduleNote:
        'यह केवल घड़ी का मिलान है (स्वास्थ्य या खुराक का माप नहीं)।',
      avgPmLabel: 'दिनचर्या औसत',
      travelTimeLabel: 'समय और जेब का हिसाब',
      costLabel: 'जेब पर असर',
      emissionsLabel: 'ट्रिप धुएं में अंतर',
      emissionsDisclaimer:
        'सिर्फ़ आपकी यात्रा का धुआं—इससे शहर का AQI नहीं बदलता।',
      assumptionsToggle: 'गणना कैसे की गई व स्रोत देखें',
    },
    editor: {
      heading: 'इस दिन के स्टॉप और सवारी बदलें:',
      addActivity: 'स्टॉप जोड़ें',
      timeLabel: 'शुरू समय',
      earlierBtn: '−30 मि',
      laterBtn: '+30 मि',
      durationLabel: 'बाहर समय (मिनट)',
      modeLabel: 'सवारी का तरीका',
      distanceLabel: 'कुल किमी (आना-जाना)',
      flexibleLabel: 'समय बदल सकता है',
      fixedLabel: 'पक्का समय',
      removeBtn: 'हटाएं',
      newActivityDefault: 'सब्ज़ी / बाज़ार का चक्कर',
    },
  },
  routine: {
    eyebrow: '2 · आपके घर की असलियत (सिर्फ़ आपके फ़ोन/PC पर)',
    title: 'वही सुझाव दिखाएं जो आपके घर और बजट में फिट बैठें',
    subtitle:
      '“बस ₹20,000 का प्यूरीफायर खरीद लो” जैसी बेकार सलाह से बचें। आपकी असल सवारी व सुविधा बताएं—कोई डेटा बाहर नहीं जाता।',
    skipBtn: 'छोड़ें (बिना गैजेट वाले उपाय)',
    editBtn: 'दिनचर्या संपादित करें',
    clearBtn: 'सहेजा डेटा मिटाएं',
    clearedNotice: 'डिवाइस से घरेलू सेटिंग्स और AI सहमति साफ़ कर दी गई।',
    skippedNotice:
      'सेटअप छोड़ा गया—हर घर में बिना खर्च लागू होने वाले बुनियादी सुझाव दिखाए जा रहे हैं।',
    modesHeading: 'आपका परिवार असल में कैसे आना-जाना कर सकता है?',
    equipmentHeading: 'घर में क्या मौजूद है (या ज़ीरो-खर्च प्राथमिकता)?',
    hasPurifier: 'घर में चलता हुआ HEPA एयर प्यूरीफायर है',
    hasAc: 'घर में AC है (रीसर्कुलेशन मोड चल सकता है)',
    lowCostOnly: 'केवल ₹0 / बिना किसी उपकरण वाले उपाय दिखाएं',
    sensitiveMember:
      'घर में बच्चे, बुजुर्ग या धूल-धुएं से संवेदनशील सदस्य हैं',
    privacyNote:
      'ज़रा भी ट्रैकिंग नहीं: BreatheWise कभी नाम, फ़ोन नंबर, पूरा पता या मेडिकल रिपोर्ट नहीं मांगता।',
  },
  plan: {
    eyebrow: '3 · बिना घुमाव-फिराव वाले 3 कदम',
    title: 'आज के लिए आपकी 3-स्टेप चीट शीट',
    subtitle:
      'बाहर निकलने, घर की हवा और साफ़ सवारी के आसान कदम—जो आपके हिसाब से न बैठे उसे एक क्लिक में बदलें।',
    showSecondaryBtn: 'सभी 6 विकल्प दिखाएं',
    showTop3Btn: 'केवल शीर्ष 3 दिखाएं',
    groups: {
      plan_outdoors: 'बाहर का प्लान',
      improve_indoor: 'घर के भीतर',
      reduce_emissions: 'साफ़ सवारी',
    },
    fields: {
      what: 'क्या करना है',
      when: 'सही वक्त',
      whyHelps: 'क्यों असरदार है',
      effortCost: 'खर्च',
      source: 'आधार व स्रोत',
      limitation: 'ईमानदार सीमा',
      scienceToggle: 'इसके पीछे का विज्ञान और सीमाएं',
    },
    whyBtn: 'यह सुझाव क्यों?',
    doesntWorkBtn: 'यह मेरे लिए संभव नहीं है',
    restoreAlternativesBtn: 'हटाए गए विकल्प वापस लाएं',
    doneBtn: 'आज पूरा किया ✓',
    doneActiveBtn: 'आज पूरा हुआ!',
    doneProgressLabel: 'आज पूरे किए गए कदम',
    doneAllCelebration: 'आज के सभी कदम पूरे!',
    aiPanel: {
      title: 'वैकल्पिक AI सुझाव (डिफ़ॉल्ट रूप से बंद)',
      ruleActiveBadge: 'सक्रिय मोड: नियम-आधारित सुरक्षित इंजन',
      aiActiveBadge: 'AI से व्यक्तिगत सुझाव',
      consentCheckbox:
        'केवल शहर का नाम, हवा का सारांश और चेकबॉक्स भेजने दें (पता/स्वास्थ्य जानकारी नहीं)।',
      refreshAiBtn: 'AI से सरल शब्दों में समझाएं',
      loadingAi: 'नोट्स तैयार हो रहे हैं...',
      fallbackNotice: 'सत्यापित नियम-आधारित इंजन सक्रिय रहा:',
      noConsentNote: 'डिफ़ॉल्ट रूप से बंद — आपकी जानकारी केवल आपके डिवाइस पर है।',
    },
  },
  community: {
    eyebrow: '4 · बिना प्राइवेसी खोए साझा करें',
    title: 'परिवार या सोसायटी व्हाट्सऐप ग्रुप के लिए रेडी नोट',
    subtitle:
      'आज का गोल्डन टाइम और शांत मोहल्ले के उपाय कॉपी करें—बिना अपने घर का पता बताए।',
    includeCityLabel: 'कॉपी किए गए संदेश में शहर का नाम जोड़ें (बंद रखने पर छिपा रहेगा)',
    copyBtn: 'व्हाट्सऐप-रेडी प्लान कॉपी करें',
    copiedBtn: 'कॉपी हो गया! अब पेस्ट करें',
    printBtn: 'प्रिंट / PDF फ्रिज शीट सहेजें',
    actionsHeading: 'बिना ड्रामा मोहल्ले व RWA के स्मार्ट कदम',
    communityActions: [
      {
        title: 'स्कूल गेट पर 30-सेकंड "चाबी बंद" नियम',
        detail:
          'जहां बच्चे खड़े होते हैं, वहां बस, ऑटो और कार 30 सेकंड से ज़्यादा रुकने पर इंजन बंद रखने से गेट का धुआं घटता है।',
      },
      {
        title: 'सूखी झाड़ू नहीं—हल्का पानी व पत्तों की खाद',
        detail:
          'सोसायटी या वार्ड सफाई कर्मियों से झाड़ू से पहले पानी छिड़कने और सूखे पत्ते जलाने के बजाय खाद बनाने का अनुरोध करें।',
      },
      {
        title: 'स्कूल ड्रॉप के लिए पड़ोसी बडी कारपूल',
        detail:
          'एक ही रास्ते वाले दो परिवार बारी-बारी कारपूल या पैदल समूह बना लें तो गेट की भीड़ और पेट्रोल दोनों बचते हैं।',
      },
    ],
  },
  travelModes: {
    walk: 'पैदल',
    cycle: 'साइकिल',
    transit: 'बस / मेट्रो',
    two_wheeler: 'दोपहिया',
    car_auto: 'कार / ऑटो',
  } as Record<TravelMode, string>,
  activityKinds: {
    school_commute: 'स्कूल आना-जाना',
    work_commute: 'काम की यात्रा',
    outdoor_work: 'बाहरी काम',
    exercise: 'व्यायाम / सैर',
    errands: 'बाज़ार / ज़रूरी काम',
    other: 'अन्य बाहरी गतिविधि',
  } as Record<ActivityKind, string>,
  footer: {
    title: 'BreatheWise · शहरी वायु गुणवत्ता सहायक',
    desc: 'भारत के परिवारों के लिए सरल वायु योजनाकार। स्वास्थ्य श्रेणियां आधिकारिक CPCB राष्ट्रीय AQI दस्तावेज़ के अनुरूप हैं; यह चिकित्सीय सलाह नहीं है।',
    cpcbLink: 'आधिकारिक CPCB राष्ट्रीय AQI संदर्भ (PDF)',
    openMeteoLink: 'Open-Meteo वायु गुणवत्ता API दस्तावेज़',
  },
};
