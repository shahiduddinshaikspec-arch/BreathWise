import type { RecommendationGroup, VettedActionId } from '../types/air';

export interface BilingualText {
  en: string;
  hi: string;
}

export interface VettedActionDefinition {
  id: VettedActionId;
  group: RecommendationGroup;
  title: BilingualText;
  laymanHook: BilingualText;
  whatToDo: BilingualText;
  whenToDo: BilingualText;
  whyItHelps: BilingualText;
  effortOrCost: BilingualText;
  sourceLabel: BilingualText;
  limitation: BilingualText;
  whyThisRecommendation: BilingualText;
  alternatives: VettedActionId[];
}

export const VETTED_ACTIONS: Record<VettedActionId, VettedActionDefinition> = {
  shift_flexible_outdoor_window: {
    id: 'shift_flexible_outdoor_window',
    group: 'plan_outdoors',
    title: {
      en: 'Move flexible outdoor routines to the lower window',
      hi: 'लचीली बाहरी गतिविधियों को हल्के-प्रदूषण समय में रखें',
    },
    laymanHook: {
      en: 'Mornings trap smog like a cooker lid — wait for the sunny afternoon vent!',
      hi: 'सुबह-शाम ठंड स्मॉग को ढक्कन की तरह रोकती है — दोपहर की हवा सबसे हल्की है!',
    },
    whatToDo: {
      en: 'Shift walks, sabzi runs, or outdoor chores into the highlighted cyan afternoon slot.',
      hi: 'टहलने या बाज़ार के काम नीले हाइलाइट वाले दोपहर के समय में करें।',
    },
    whenToDo: {
      en: 'Afternoon lower window (avoid early morning/evening peaks)',
      hi: 'दोपहर की कम अवधि (सुबह-शाम पीक से बचें)',
    },
    whyItHelps: {
      en: 'Calm, cool inversion layers trap pollutants near ground level early and late; afternoon mixing often lowers levels slightly.',
      hi: 'सुबह-शाम ठंडी हवा प्रदूषकों को ज़मीन के पास रोकती है, जबकि दोपहर में फैलाव थोड़ा बेहतर होता है।',
    },
    effortOrCost: {
      en: 'Free · Schedule tweak',
      hi: 'निःशुल्क · समय बदलाव',
    },
    sourceLabel: {
      en: 'Open-Meteo PM2.5 forecast & CPCB dispersion guidance',
      hi: 'Open-Meteo पूर्वानुमान और CPCB मार्गदर्शन',
    },
    limitation: {
      en: 'Forecast only; roadside traffic spikes can occur at any hour.',
      hi: 'यह केवल अनुमान है; मुख्य सड़कों पर स्थानीय धुआं कभी भी बढ़ सकता है।',
    },
    whyThisRecommendation: {
      en: 'Selected because your hourly forecast shows a meaningful gap between peak and lower hours, and your routine includes flexible outdoor time.',
      hi: 'आपके प्रति घंटा पूर्वानुमान में पीक और कम स्तर के बीच स्पष्ट अंतर है और दिनचर्या में लचीला समय है।',
    },
    alternatives: ['keep_essential_schedule_reduce_exertion', 'choose_protected_route_or_mask'],
  },

  keep_essential_schedule_reduce_exertion: {
    id: 'keep_essential_schedule_reduce_exertion',
    group: 'plan_outdoors',
    title: {
      en: 'Keep fixed trips, dial down outdoor exertion',
      hi: 'निश्चित समय बनाए रखें, बाहर भारी दौड़-भाग कम करें',
    },
    laymanHook: {
      en: 'Can’t bunk school or office? Don’t huff-and-puff like you’re chasing the last Metro.',
      hi: 'स्कूल या ऑफिस जाना मजबूरी है? तो बस भारी भाग-दौड़ और हाँफना कम रखें।',
    },
    whatToDo: {
      en: 'Keep essential commutes steady, stroll instead of sprinting, and do hard workouts inside.',
      hi: 'ज़रूरी सफ़र न रोकें, बस तेज़ दौड़ टालें और भारी व्यायाम घर के भीतर करें।',
    },
    whenToDo: {
      en: 'During peak forecast or Poor–Severe hours',
      hi: 'पीक पूर्वानुमान या खराब–गंभीर घंटों में',
    },
    whyItHelps: {
      en: 'Slower pacing reduces breathing volume during high-particulate periods.',
      hi: 'धीमी गति से सांस लेने की दर कम रहती है।',
    },
    effortOrCost: {
      en: 'Free · Low effort',
      hi: 'निःशुल्क · कम प्रयास',
    },
    sourceLabel: {
      en: 'CPCB National AQI advisory',
      hi: 'CPCB राष्ट्रीय AQI परामर्श',
    },
    limitation: {
      en: 'Does not eliminate exposure on essential commutes; consult a doctor if symptoms occur.',
      hi: 'आवश्यक यात्रा में संपर्क पूरी तरह नहीं रुकता; लक्षण होने पर चिकित्सक से सलाह लें।',
    },
    whyThisRecommendation: {
      en: 'Shown because fixed commutes or sensitive household members benefit from reducing heavy outdoor exertion.',
      hi: 'निश्चित यात्रा या संवेदनशील सदस्यों के लिए भारी बाहरी श्रम कम करना उपयोगी है।',
    },
    alternatives: ['choose_protected_route_or_mask', 'shift_flexible_outdoor_window'],
  },

  choose_protected_route_or_mask: {
    id: 'choose_protected_route_or_mask',
    group: 'plan_outdoors',
    title: {
      en: 'Pick side streets & a snug N95/FFP2 mask',
      hi: 'अंदरूनी गलियां चुनें और फिट N95/FFP2 मास्क पहनें',
    },
    laymanHook: {
      en: 'One quiet residential lane away from diesel honking cuts face-height fumes fast.',
      hi: 'मुख्य सड़क से सिर्फ़ एक शांत गली अंदर चलना भी सीधे धुएं से काफी बचाता है।',
    },
    whatToDo: {
      en: 'Walk a lane behind bumper-to-bumper diesel roads and snap on a tight N95/FFP2 mask.',
      hi: 'मुख्य ट्रैफिक से हटकर शांत गली चुनें और ठीक से फिट होने वाला N95 मास्क पहनें।',
    },
    whenToDo: {
      en: 'Commutes when PM2.5 > 90 µg/m³ or AQI ≥ Poor',
      hi: 'जब PM2.5 > 90 µg/m³ या AQI खराब+ हो',
    },
    whyItHelps: {
      en: 'Particle levels drop quickly away from tailpipes, and sealed respirators filter fine PM2.5 far better than cloth.',
      hi: 'ट्रैफिक से दूर कण घटते हैं और N95 मास्क कपड़े से कहीं बेहतर फ़िल्टर करते हैं।',
    },
    effortOrCost: {
      en: 'Free route · Mask ~₹60–150',
      hi: 'रास्ता निःशुल्क · मास्क ~₹60–150',
    },
    sourceLabel: {
      en: 'CPCB particulate guidance',
      hi: 'CPCB कण सुरक्षा मार्गदर्शन',
    },
    limitation: {
      en: 'Cloth/loose masks leak around edges; children need properly sized masks with comfort breaks.',
      hi: 'ढीले/कपड़े के मास्क किनारे से लीक करते हैं; बच्चों को सही आकार का मास्क चाहिए।',
    },
    whyThisRecommendation: {
      en: 'Recommended when timing flexibility or indoor gear is limited during busy commutes.',
      hi: 'जब समय बदलना संभव न हो तब यात्रा सुरक्षा के लिए सुझाया गया।',
    },
    alternatives: ['keep_essential_schedule_reduce_exertion', 'shift_flexible_outdoor_window'],
  },

  seal_drafts_peak_hours_ventilate_lower: {
    id: 'seal_drafts_peak_hours_ventilate_lower',
    group: 'improve_indoor',
    title: {
      en: 'Seal drafts at peaks, cross-ventilate in the lower window',
      hi: 'पीक में खिड़कियां बंद, हल्की हवा वाले समय में कमरा खोलें',
    },
    laymanHook: {
      en: 'Zero-rupee hack: a humble rolled towel under the door beats leaky window gaps!',
      hi: 'ज़ीरो-रुपये जुगाड़: दरवाज़े के नीचे मुड़ा गीला तौलिया महंगे गैजेट जैसा काम करता है!',
    },
    whatToDo: {
      en: 'Tuck a damp towel against door/window gaps during peaks; throw windows wide for 15 min midday.',
      hi: 'पीक में दरारों पर गीला तौलिया लगाकर बंद रखें; दोपहर की हल्की विंडो में 15–20 मिनट ताज़ी हवा चलाएं।',
    },
    whenToDo: {
      en: 'Seal peaks · Ventilate 15–20 min midday',
      hi: 'पीक में बंद · दोपहर 15–20 मि हवा',
    },
    whyItHelps: {
      en: 'Cuts outdoor smog entry during peaks without trapping stale indoor air all day.',
      hi: 'पीक में बाहर का धुआं रोकता है और दोपहर में घर की हवा ताज़ा रखता है।',
    },
    effortOrCost: {
      en: 'Free · No equipment',
      hi: 'निःशुल्क · बिना उपकरण',
    },
    sourceLabel: {
      en: 'WHO & CPCB indoor air guidance',
      hi: 'WHO और CPCB इनडोर मार्गदर्शन',
    },
    limitation: {
      en: 'Never keep rooms sealed while cooking or running unvented heaters without exhaust.',
      hi: 'खाना पकाते या हीटर चलाते समय बिना एग्जॉस्ट कमरा बंद न रखें।',
    },
    whyThisRecommendation: {
      en: 'Works in any home with zero equipment or running cost.',
      hi: 'बिना प्यूरीफायर या एसी के किसी भी घर में तुरंत अपनाया जा सकता है।',
    },
    alternatives: ['wet_mop_no_incense_exhaust_cooking', 'run_hepa_purifier_or_diy_fan_filter'],
  },

  wet_mop_no_incense_exhaust_cooking: {
    id: 'wet_mop_no_incense_exhaust_cooking',
    group: 'improve_indoor',
    title: {
      en: 'Wet-mop floors & skip indoor smoke',
      hi: 'गीला पोंछा लगाएं और घर के अंदर धुएं से बचें',
    },
    laymanHook: {
      en: 'Dry jhadu just flings yesterday’s settled dust straight back up to tea-mug height.',
      hi: 'सूखी झाड़ू कल की बैठी धूल को दोबारा सीधे चाय के कप जितनी ऊंचाई पर उड़ा देती है!',
    },
    whatToDo: {
      en: 'Swipe with a damp pochha instead of dry sweeping, turn on the chimney while tadka-frying, and skip agarbatti/coils.',
      hi: 'सूखी झाड़ू के बजाय गीला पोंछा लगाएं, तड़के में चिमनी/एग्जॉस्ट चलाएं और अगरबत्ती/कॉइल टालें।',
    },
    whenToDo: {
      en: 'Daily cleaning & cooking',
      hi: 'रोज़ाना सफाई और रसोई के समय',
    },
    whyItHelps: {
      en: 'Stops settled dust resuspension and indoor smoke spikes that often exceed outdoor PM2.5.',
      hi: 'बैठी धूल उड़ने से रुकती है और कमरे के अंदर का धुआं कम होता है।',
    },
    effortOrCost: {
      en: 'Free · Habit tweak',
      hi: 'निःशुल्क · आदत में बदलाव',
    },
    sourceLabel: {
      en: 'ICMR / WHO Household Air Evidence',
      hi: 'ICMR / WHO घरेलू वायु प्रमाण',
    },
    limitation: {
      en: 'Cuts indoor particle sources, not outdoor smog infiltrating through gaps.',
      hi: 'यह अंदर का धुआं कम करता है, पर बाहर से आने वाले धुएं को फ़िल्टर नहीं करता।',
    },
    whyThisRecommendation: {
      en: 'Indoor smoke and dry sweeping are major particle sources every home can control.',
      hi: 'घर के भीतर का धुआं और धूल हर परिवार के नियंत्रण में होते हैं।',
    },
    alternatives: ['seal_drafts_peak_hours_ventilate_lower', 'run_hepa_purifier_or_diy_fan_filter'],
  },

  run_hepa_purifier_or_diy_fan_filter: {
    id: 'run_hepa_purifier_or_diy_fan_filter',
    group: 'improve_indoor',
    title: {
      en: 'Create one closed clean-air bedroom',
      hi: 'एक बंद बेडरूम को साफ़-हवा ज़ोन बनाएं',
    },
    laymanHook: {
      en: 'Your purifier can’t win against a whole open 3BHK — give it one cosy closed bedroom!',
      hi: 'प्यूरीफायर पूरे खुले घर से नहीं लड़ सकता — उसे सिर्फ़ एक बंद बेडरूम दें!',
    },
    whatToDo: {
      en: 'Run your HEPA purifier (or recirculating AC) with doors shut in one sleeping room; DIY fan+filter works as backup.',
      hi: 'एक बंद कमरे में HEPA प्यूरीफायर या रीसर्कुलेशन AC चलाएं; बिना प्यूरीफायर पंखा+फ़िल्टर भी मददगार है।',
    },
    whenToDo: {
      en: 'Overnight & high-smog hours',
      hi: 'रात में और उच्च स्मॉग घंटों में',
    },
    whyItHelps: {
      en: 'Focusing filtration in one smaller closed room maintains much lower indoor PM2.5 than an open house.',
      hi: 'एक छोटे बंद कमरे में फ़िल्टर चलाने से अंदर के PM2.5 को कम रखना आसान होता है।',
    },
    effortOrCost: {
      en: 'Uses purifier · DIY ~₹700–1,200',
      hi: 'मौजूदा प्यूरीफायर · DIY ~₹700–1,200',
    },
    sourceLabel: {
      en: 'EPA / ASHRAE Clean Air Room Guidance',
      hi: 'EPA / ASHRAE क्लीन एयर रूम गाइड',
    },
    limitation: {
      en: 'Avoid ozone/ionizer modes; standard AC without a fine filter removes little PM2.5.',
      hi: 'ओज़ोन/आयनाइज़र मोड से बचें; बिना बारीक फ़िल्टर वाला AC कम PM2.5 हटाता है।',
    },
    whyThisRecommendation: {
      en: 'Tailored to your home equipment and sensitivity settings.',
      hi: 'आपके घर के उपकरणों और संवेदनशीलता की प्राथमिकता के अनुसार चुना गया।',
    },
    alternatives: ['seal_drafts_peak_hours_ventilate_lower', 'wet_mop_no_incense_exhaust_cooking'],
  },

  switch_short_trip_to_walk_or_cycle: {
    id: 'switch_short_trip_to_walk_or_cycle',
    group: 'reduce_emissions',
    title: {
      en: 'Walk or cycle short trips (<2.5 km)',
      hi: 'छोटी दूरी (<2.5 किमी) पैदल या साइकिल से तय करें',
    },
    laymanHook: {
      en: 'Cold-starting an engine for a 5-minute dhaniya run burns rich fuel right at your gate.',
      hi: '5 मिनट के बाज़ार के लिए गाड़ी स्टार्ट करना सबसे ज़्यादा धुआं घर के गेट पर ही छोड़ता है।',
    },
    whatToDo: {
      en: 'Walk or pedal quick errands under ~2.5 km on quiet lanes during the lighter midday window.',
      hi: 'दोपहर की हल्की हवा में ~2.5 किमी से कम की यात्रा पैदल या साइकिल से करें।',
    },
    whenToDo: {
      en: 'Lower midday window',
      hi: 'दोपहर की कम-प्रदूषण अवधि में',
    },
    whyItHelps: {
      en: 'Eliminates cold-start tailpipe exhaust on short runs with 0 gCO₂/pkm.',
      hi: 'कोल्ड-स्टार्ट धुआं खत्म होता है (0 gCO₂/pkm)।',
    },
    effortOrCost: {
      en: 'Free · Saves fuel',
      hi: 'निःशुल्क · ईंधन बचत',
    },
    sourceLabel: {
      en: 'WRI India / India GHG Program (0 gCO₂/pkm)',
      hi: 'WRI India / India GHG Program',
    },
    limitation: {
      en: 'Skip if Poor–Severe or sensitive; individual trips do not measurably lower city AQI.',
      hi: 'खराब–गंभीर स्तर या संवेदनशीलता में टालें; अकेला बदलाव शहर का AQI नहीं घटाता।',
    },
    whyThisRecommendation: {
      en: 'Fits short trips and active travel options in your household profile.',
      hi: 'आपकी छोटी यात्राओं और पैदल/साइकिल विकल्पों के आधार पर सुझाया गया।',
    },
    alternatives: ['combine_errands_no_idling', 'shift_drive_to_metro_or_bus'],
  },

  shift_drive_to_metro_or_bus: {
    id: 'shift_drive_to_metro_or_bus',
    group: 'reduce_emissions',
    title: {
      en: 'Swap a car/auto commute for Metro or bus',
      hi: 'कार/ऑटो सफ़र को मेट्रो या बस में बदलें',
    },
    laymanHook: {
      en: 'Zero parking headaches, way cheaper than petrol, and ~7× cleaner per rider than a solo car!',
      hi: 'पार्किंग का झंझट खत्म, पेट्रोल से सस्ता, और प्रति यात्री कार से ~7× कम धुआं!',
    },
    whatToDo: {
      en: 'Catch Metro, city bus, or a neighbour’s carpool for work/college runs ≥ 3 km along main routes.',
      hi: '3 किमी+ की नियमित यात्रा के लिए मेट्रो, बस या पड़ोसी कारपूल अपनाएं।',
    },
    whenToDo: {
      en: 'Regular trips ≥ 3 km',
      hi: '≥ 3 किमी की नियमित यात्रा में',
    },
    whyItHelps: {
      en: 'Urban buses (~15.2 gCO₂/pkm) and Metro (~25 gCO₂e/pkm) emit far less per passenger than cars (~130–170 gCO₂/pkm).',
      hi: 'बस (~15.2) और मेट्रो (~25 gCO₂e/pkm) कार (~130–170) से बहुत कम उत्सर्जन करती हैं।',
    },
    effortOrCost: {
      en: 'Low cost · Cheaper than fuel',
      hi: 'कम लागत · ईंधन से सस्ता',
    },
    sourceLabel: {
      en: 'India GHG Program / WRI India',
      hi: 'India GHG Program / WRI India',
    },
    limitation: {
      en: 'Depends on safe last-mile access; cuts household trip emissions, not city-wide AQI.',
      hi: 'अंतिम-मील कनेक्टिविटी पर निर्भर; यह केवल आपकी यात्रा का उत्सर्जन घटाता है।',
    },
    whyThisRecommendation: {
      en: 'Matched to motorized commutes and transit availability in your routine.',
      hi: 'आपकी मोटर यात्रा और पब्लिक ट्रांसिट विकल्प के कारण सुझाया गया।',
    },
    alternatives: ['combine_errands_no_idling', 'switch_short_trip_to_walk_or_cycle'],
  },

  combine_errands_no_idling: {
    id: 'combine_errands_no_idling',
    group: 'reduce_emissions',
    title: {
      en: 'Batch errands & stop idling at signals/gates',
      hi: 'काम एक चक्कर में निपटाएं व लाल बत्ती पर इंजन बंद करें',
    },
    laymanHook: {
      en: 'If the red light timer says >30s, your engine isn’t warming up — it’s just burning cash!',
      hi: 'अगर लाल बत्ती 30 सेकंड से ज्यादा है, तो इंजन चलाए रखना सिर्फ़ ईंधन और पैसे फूंकना है!',
    },
    whatToDo: {
      en: 'Bundle market/pickup loops into one outing and turn off the ignition at >30s waits or school gates.',
      hi: 'बाज़ार के काम एक ही ट्रिप में जोड़ें और लाल बत्ती या स्कूल गेट पर >30 सेकंड में चाबी घुमाकर बंद करें।',
    },
    whenToDo: {
      en: 'Every motorized trip',
      hi: 'हर मोटर यात्रा में',
    },
    whyItHelps: {
      en: 'Cuts cold starts and avoids concentrated idling exhaust near pedestrians and children.',
      hi: 'अतिरिक्त कोल्ड-स्टार्ट और बच्चों के पास खड़े धुएं को रोकता है।',
    },
    effortOrCost: {
      en: 'Free · Saves fuel',
      hi: 'निःशुल्क · ईंधन बचत',
    },
    sourceLabel: {
      en: 'PCRA & CPCB anti-idling guidance',
      hi: 'PCRA और CPCB मार्गदर्शन',
    },
    limitation: {
      en: 'Reduces local idling spikes and fuel use; city-wide improvement needs broader policy action.',
      hi: 'यह स्थानीय धुआं घटाता है; शहर-स्तरीय सुधार के लिए व्यापक कदम ज़रूरी हैं।',
    },
    whyThisRecommendation: {
      en: 'Actionable even when transit or walking is not practical for your schedule.',
      hi: 'जब पैदल चलना या पब्लिक ट्रांसिट संभव न हो तब भी तुरंत उपयोगी है।',
    },
    alternatives: ['shift_drive_to_metro_or_bus', 'switch_short_trip_to_walk_or_cycle'],
  },
};
