// Storyline, bilingual Malayalam + English copy, Districts, and PalPay UPI contacts
// Story: "കൽപ്പാത്തിയുടെ വെളിച്ചം — Kaattinoppam (With the Gap Wind)"

export const DISTRICTS = [
  {
    id: 'fort',
    ml: 'പാലക്കാട് കോട്ട',
    en: 'Palakkad Fort',
    bounds: { minX: -36, maxX: 36, minZ: -36, maxZ: 36 }
  },
  {
    id: 'chayakkada',
    ml: 'രാജന്റെ ചായക്കട • ടൗൺ',
    en: 'Fort Town & Chayakkada',
    bounds: { minX: 36, maxX: 118, minZ: -36, maxZ: 36 }
  },
  {
    id: 'ksrtc',
    ml: 'കെ.എസ്.ആർ.ടി.സി സ്റ്റാൻഡ്',
    en: 'KSRTC Stand Junction',
    bounds: { minX: 36, maxX: 130, minZ: 36, maxZ: 128 }
  },
  {
    id: 'kalpathy',
    ml: 'കൽപ്പാത്തി അഗ്രഹാരം',
    en: 'Kalpathy Heritage Village',
    bounds: { minX: -130, maxX: -36, minZ: -125, maxZ: -36 }
  },
  {
    id: 'olavakkode',
    ml: 'ഒലവക്കോട് മാർക്കറ്റ്',
    en: 'Olavakkode Market',
    bounds: { minX: -130, maxX: -36, minZ: 36, maxZ: 128 }
  },
  {
    id: 'malampuzha',
    ml: 'മലമ്പുഴ ഡാം റോഡ്',
    en: 'Malampuzha Dam Road',
    bounds: { minX: -140, maxX: 140, minZ: -210, maxZ: -118 }
  },
  {
    id: 'workshop',
    ml: 'സുരേഷ് വർക്ക്ഷോപ്പ്',
    en: 'Suresh Workshop',
    bounds: { minX: 36, maxX: 120, minZ: -120, maxZ: -36 }
  }
];

export const UPI_CONTACTS = [
  {
    vpa: 'chayakkada@palpay',
    nameMl: 'രാജന്റെ ചായക്കട',
    nameEn: "Rajan's Chayakkada",
    purpose: 'Sulaimani, Chai & Pazhampori (+40 HP)',
    defaultAmount: 20,
    category: 'food',
    pos: { x: 58, z: 8 }
  },
  {
    vpa: 'mechanic.suresh@palpay',
    nameMl: 'സുരേഷ് വർക്ക്ഷോപ്പ്',
    nameEn: 'Suresh Auto & Bus Works',
    purpose: 'Full Vehicle Repair + Gloss Polish',
    defaultAmount: 350,
    category: 'repair',
    pos: { x: 64, z: -78 }
  },
  {
    vpa: 'kalpathy.trust@palpay',
    nameMl: 'കൽപ്പാത്തി രഥോത്സവ ട്രസ്റ്റ്',
    nameEn: 'Kalpathy Festival Trust',
    purpose: 'Verify QR Ledger / Festival Lamp Fund',
    defaultAmount: 250,
    category: 'festival',
    pos: { x: -80, z: -80 }
  },
  {
    vpa: 'police.challan@palpay',
    nameMl: 'കേരള പോലീസ് ഇ-ചലാൻ',
    nameEn: 'Kerala Police e-Challan',
    purpose: 'Clear Traffic Fine & Wanted Stars',
    defaultAmount: 500,
    category: 'challan',
    pos: null
  },
  {
    vpa: 'ravi.chettan@palpay',
    nameMl: 'രവി ചേട്ടൻ (ഓട്ടോ)',
    nameEn: 'Ravi Chettan (Auto)',
    purpose: 'Family Tip / Signal Aid',
    defaultAmount: 100,
    category: 'contact',
    pos: null
  },
  {
    vpa: 'olavakkode.spice@palpay',
    nameMl: 'ഒലവക്കോട് മസാല സ്റ്റാൾ',
    nameEn: 'Olavakkode Market Stall',
    purpose: 'Trace Mule Account Receipt (+15 HP)',
    defaultAmount: 80,
    category: 'market',
    pos: { x: -80, z: 80 }
  }
];

export const STORY_CHAPTERS = [
  {
    id: 0,
    chapterLabel: 'CHAPTER 1 • അധ്യായം 1',
    titleMl: 'ചായക്കടയിലെ പ്രഭാതം',
    titleEn: 'First Chai & The Missing Fund',
    objectiveMl: 'രാജന്റെ ചായക്കടയിൽ ചെന്ന് PalPay UPI വഴി ₹20 അടയ്ക്കൂ.',
    objectiveEn: "Walk to Rajan's Chayakkada (East of Fort) and pay ₹20 via PalPay UPI (U).",
    targetPos: { x: 52, z: 8 },
    triggerType: 'upi',
    triggerVpa: 'chayakkada@palpay',
    reward: 400,
    introDialogue: [
      {
        avatar: 'അ',
        nameMl: 'അർജുൻ',
        nameEn: 'Arjun',
        ml: 'പാലക്കാട് കാറ്റ് വീണ്ടും തട്ടി... പക്ഷേ അമ്മുമ്മയുടെ കത്തിലൊരു ഭയം ഉണ്ടായിരുന്നു.',
        en: "The Palakkad Gap wind feels like home... yet Grandma's message sounded terrified."
      },
      {
        avatar: 'മീ',
        nameMl: 'മീര',
        nameEn: 'Meera',
        ml: 'അർജുൻ! കൽപ്പാത്തി രഥവിളക്കും ഫെസ്റ്റിവൽ QR കണക്കും കാണാതായി. എല്ലാവരും രവി ചേട്ടനെയാണ് കുറ്റപ്പെടുത്തുന്നത്!',
        en: "Arjun! The Kalpathy Brass Lamp and festival QR ledger vanished—and Varghese's men are framing Uncle Ravi Chettan!"
      },
      {
        avatar: 'രാ',
        nameMl: 'രാജൻ (ചായക്കട)',
        nameEn: 'Rajan (Chai Master)',
        ml: 'ഒരു ചായയും പഴംപൊരിയും എടുക്കൂ. PalPay വഴി ₹20 (PIN: 1408) അടയ്ക്കുമ്പോൾ രവി ചേട്ടന്റെ അവസാന സന്ദേശം ഞാൻ തരാം.',
        en: 'Grab a hot chai & pazhampori first. Pay ₹20 to chayakkada@palpay (Demo PIN: 1408) and I will hand you Ravi Chettan’s clue!'
      }
    ],
    completeDialogue: [
      {
        avatar: 'രാ',
        nameMl: 'രാജൻ (ചായക്കട)',
        nameEn: 'Rajan',
        ml: 'സൗണ്ട്ബോക്സ് കേട്ടു! രവി ചേട്ടന്റെ മഞ്ഞ-കറുപ്പ് ഓട്ടോ ഇവിടെയുണ്ട്. വേഗം കൽപ്പാത്തി അഗ്രഹാരത്തിലേക്ക് പോകൂ!',
        en: 'Soundbox confirmed! Ravi Chettan left his yellow-black Auto right by the road. Press F to hop in and drive to Kalpathy Heritage Village!'
      }
    ]
  },
  {
    id: 1,
    chapterLabel: 'CHAPTER 2 • അധ്യായം 2',
    titleMl: 'കൽപ്പാത്തിയിലെ രഹസ്യം',
    titleEn: 'The Kalpathy Ledger',
    objectiveMl: 'ഓട്ടോയിൽ കൽപ്പാത്തി അഗ്രഹാരത്തിലേക്ക് പോയി രഹസ്യ QR കോഡ് സ്കാൻ ചെയ്യൂ (₹250).',
    objectiveEn: 'Drive to Kalpathy Heritage Village (NW) & verify kalpathy.trust@palpay via UPI.',
    targetPos: { x: -80, z: -80 },
    triggerType: 'upi',
    triggerVpa: 'kalpathy.trust@palpay',
    reward: 900,
    introDialogue: null,
    completeDialogue: [
      {
        avatar: 'മീ',
        nameMl: 'മീര',
        nameEn: 'Meera',
        ml: 'നോക്കൂ! ₹2,50,000 വർഗീസിന്റെ വ്യാജ UPI അക്കൗണ്ട് വഴി ഒലവക്കോട് മാർക്കറ്റിലേക്കാണ് പോയത്!',
        en: 'Look at that ledger trace—₹2,50,000 was siphoned through fake mule UPI IDs straight toward Olavakkode Market!'
      },
      {
        avatar: 'ര',
        nameMl: 'രവി ചേട്ടൻ (കോൾ)',
        nameEn: 'Ravi Chettan (Call)',
        ml: 'മോനെ, ഒലവക്കോട് മാർക്കറ്റിൽ ഒരു ചരക്ക് ആനവണ്ടി ബസ് കാത്തുനിൽപ്പുണ്ട്. വേഗം തടയൂ!',
        en: "Son, Varghese's decoy red Aanavandi bus is loading the stolen Brass Lamp at Olavakkode Market. Reach the marker before it slips out!"
      }
    ]
  },
  {
    id: 2,
    chapterLabel: 'CHAPTER 3 • അധ്യായം 3',
    titleMl: 'ആനവണ്ടിയിലെ ഓട്ടം',
    titleEn: 'The Aanavandi Run',
    objectiveMl: 'ഒലവക്കോട് മാർക്കറ്റിൽ എത്തി വർഗീസിന്റെ ഇടപാട് തകർക്കൂ!',
    objectiveEn: 'Reach Olavakkode Market (SW) to intercept the decoy Aanavandi shipment.',
    targetPos: { x: -80, z: 80 },
    triggerType: 'reach',
    reward: 1200,
    onCompleteWanted: 3,
    introDialogue: null,
    completeDialogue: [
      {
        avatar: 'അ',
        nameMl: 'അർജുൻ',
        nameEn: 'Arjun',
        ml: 'കിട്ടി! യഥാർത്ഥ രഥവിളക്കിന്റെ രേഖയും ബാങ്ക് രസീതും ഇതാ! പക്ഷേ പോലീസ് സൈറൺ കേൾക്കുന്നു!',
        en: 'Got it! The real Brass Lamp blueprint and UPI mule receipt—wait, Varghese just tipped off corrupt inspectors!'
      },
      {
        avatar: 'വർ',
        nameMl: 'വർഗീസ് ("ചുരം")',
        nameEn: 'Varghese "Churam"',
        ml: 'പാലക്കാട് ചുരം കടന്ന് നിനക്ക് രക്ഷപ്പെടാനാവില്ല അർജുൻ! പോലീസ് പിറകിലുണ്ട്!',
        en: "You won't make it past the Palakkad Gap, Arjun! Every jeep in the district is on your tail!"
      }
    ]
  },
  {
    id: 3,
    chapterLabel: 'CHAPTER 4 • അധ്യായം 4',
    titleMl: 'ചുരത്തിലെ ചതി',
    titleEn: 'The Churam Pursuit',
    objectiveMl: 'പോലീസിനെ വെട്ടിച്ച് മലമ്പുഴയിലെ സുരേഷ് വർക്ക്ഷോപ്പിൽ എത്തൂ (അല്ലെങ്കിൽ UPI ഇ-ചലാൻ അടയ്ക്കൂ).',
    objectiveEn: 'Outrun the Police jeeps to Suresh Workshop (NE) near Malampuzha, or pay the e-Challan via UPI!',
    targetPos: { x: 64, z: -78 },
    triggerType: 'reach',
    reward: 1500,
    introDialogue: null,
    completeDialogue: [
      {
        avatar: 'സു',
        nameMl: 'സുരേഷ് (മെക്കാനിക്)',
        nameEn: 'Suresh (Mechanic)',
        ml: 'ചേട്ടൻ രക്ഷിച്ചു! ഞാൻ വണ്ടി പോളിഷ് ചെയ്ത് എൻജിൻ ട്യൂൺ ചെയ്യാം. ഇനി കൽപ്പാത്തിയിൽ ചെന്ന് ഫെസ്റ്റിവൽ കത്തിക്കൂ!',
        en: "Crazy driving through the Gap mist! I've patched your chassis & tuned the engine. Now head to the Malampuzha Overlook & Kalpathy—let's light the festival!"
      }
    ]
  },
  {
    id: 4,
    chapterLabel: 'CHAPTER 5 • അധ്യായം 5',
    titleMl: 'രഥോത്സവത്തിന്റെ വെളിച്ചം',
    titleEn: 'Light of the Ratholsavam',
    objectiveMl: 'രേഖയുമായി കൽപ്പാത്തി ക്ഷേത്ര കവാടത്തിൽ എത്തി നാടിനെ ഒന്നിപ്പിക്കൂ!',
    objectiveEn: 'Deliver the ledger back to Kalpathy Temple Gate (NW) to clear Ravi Chettan & light the district!',
    targetPos: { x: -80, z: -74 },
    triggerType: 'reach',
    reward: 5000,
    onCompleteWanted: 0,
    onCompleteFestival: true,
    introDialogue: null,
    completeDialogue: [
      {
        avatar: 'നാ',
        nameMl: 'എസ്.ഐ നായർ',
        nameEn: 'SI Nair',
        ml: 'സത്യം പുറത്തുവന്നു. വർഗീസിനെ അറസ്റ്റ് ചെയ്തു. രവി ചേട്ടൻ നിരപരാധിയാണ്!',
        en: 'The mule ledger checks out completely. Varghese is arrested and Uncle Ravi Chettan is officially cleared!'
      },
      {
        avatar: 'ര',
        nameMl: 'രവി ചേട്ടൻ',
        nameEn: 'Ravi Chettan',
        ml: 'പാലക്കാട് കാറ്റിനൊപ്പം കൽപ്പാത്തി വീണ്ടും പ്രകാശിച്ചു! നിനക്കൊരായിരം നന്ദി മോനെ!',
        en: 'Kalpathy glows once again with the Palakkad Gap wind! The whole town just sent ₹5,000 to your PalPay soundbox!'
      }
    ]
  }
];
