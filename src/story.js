// Real Google-Maps-inspired Palakkad District Geography (North = -Z, South = +Z, West = -X, East = +X)
// Storyline: "കൽപ്പാത്തിയുടെ വെളിച്ചം — Kaattinoppam (With the Gap Wind)"

export const WORLD_BOUNDS = {
  minX: -540,
  maxX: 540,
  minZ: -440,
  maxZ: 520
};

export const DISTRICTS = [
  { id: 'fort', ml: 'പാലക്കാട് കോട്ട', en: 'Palakkad Fort', x: 0, z: 0, r: 58 },
  { id: 'sultanpet', ml: 'സുൽത്താൻപേട്ട • ചായക്കട', en: 'Sultanpet & Chayakkada', x: 56, z: 0, r: 64 },
  { id: 'ksrtc', ml: 'കെ.എസ്.ആർ.ടി.സി സ്റ്റാൻഡ്', en: 'KSRTC & Stadium Stand', x: 110, z: 105, r: 70 },
  { id: 'kalpathy', ml: 'കൽപ്പാത്തി അഗ്രഹാരം', en: 'Kalpathy Heritage Village', x: -35, z: -135, r: 68 },
  { id: 'olavakkode', ml: 'ഒലവക്കോട് ജംഗ്ഷൻ', en: 'Olavakkode Railway Jn', x: -155, z: -165, r: 75 },
  { id: 'workshop', ml: 'സുരേഷ് വർക്ക്ഷോപ്പ്', en: 'Suresh Workshop', x: 75, z: -85, r: 52 },
  { id: 'malampuzha', ml: 'മലമ്പുഴ ഡാം', en: 'Malampuzha Dam & Gardens', x: 190, z: -300, r: 105 },
  { id: 'walayar', ml: 'വാളയാർ ചുരം • NH-544', en: 'Walayar Checkpost & Gap', x: 430, z: -55, r: 95 },
  { id: 'chittur', ml: 'ചിറ്റൂർ', en: 'Chittur Town', x: 270, z: 230, r: 85 },
  { id: 'kollengode', ml: 'കൊല്ലങ്കോട്', en: 'Kollengode Palace & Plains', x: 235, z: 425, r: 95 },
  { id: 'alathur', ml: 'ആലത്തൂർ • NH-544', en: 'Alathur Bypass', x: -245, z: 325, r: 95 },
  { id: 'ottapalam', ml: 'ഒറ്റപ്പാലം • ഭാരതപ്പുഴ', en: 'Ottapalam & Bharathapuzha', x: -430, z: 115, r: 105 },
  { id: 'mannarkkad', ml: 'മണ്ണാർക്കാട് • NH-966', en: 'Mannarkkad Gateway', x: -365, z: -325, r: 95 }
];

export const UPI_CONTACTS = [
  {
    vpa: 'chayakkada@palpay',
    nameMl: 'രാജന്റെ ചായക്കട',
    nameEn: "Rajan's Chayakkada",
    purpose: 'Sulaimani, Chai & Pazhampori (+40 HP)',
    defaultAmount: 20,
    category: 'food',
    pos: { x: 52, z: 8 }
  },
  {
    vpa: 'mechanic.suresh@palpay',
    nameMl: 'സുരേഷ് വർക്ക്ഷോപ്പ്',
    nameEn: 'Suresh Auto & Bike Works',
    purpose: 'Full Repair + Gloss Polish + Nitro',
    defaultAmount: 350,
    category: 'repair',
    pos: { x: 75, z: -85 }
  },
  {
    vpa: 'kalpathy.trust@palpay',
    nameMl: 'കൽപ്പാത്തി രഥോത്സവ ട്രസ്റ്റ്',
    nameEn: 'Kalpathy Festival Trust',
    purpose: 'Verify QR Ledger / Festival Lamp Fund',
    defaultAmount: 250,
    category: 'festival',
    pos: { x: -35, z: -135 }
  },
  {
    vpa: 'walayar.toll@palpay',
    nameMl: 'വാളയാർ ഫാസ്ടാഗ് ടോൾ',
    nameEn: 'Walayar NH-544 FASTag',
    purpose: 'Clear Border Gate & Trace Convoy',
    defaultAmount: 85,
    category: 'toll',
    pos: { x: 430, z: -55 }
  },
  {
    vpa: 'petrol.bunk@palpay',
    nameMl: 'പാലക്കാട് പെട്രോൾ പമ്പ്',
    nameEn: 'District Fuel & Boost',
    purpose: 'Full Tank Boost + Repair',
    defaultAmount: 150,
    category: 'repair',
    pos: { x: 110, z: 105 }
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
  }
];

// Bonus District Checkpoints (Drive/ride through glowing teal rings across Palakkad for instant PalPay UPI credits!)
export const BONUS_CHECKPOINTS = [
  { id: 'cp_fort', ml: 'കോട്ട പാലം', en: 'Fort Moat Bridge', x: 27, z: 0, reward: 150 },
  { id: 'cp_malampuzha', ml: 'മലമ്പുഴ വ്യൂപോയിന്റ്', en: 'Malampuzha Dam Wall', x: 190, z: -290, reward: 400 },
  { id: 'cp_walayar', ml: 'വാളയാർ സ്പീഡ് ട്രാപ്പ്', en: 'Walayar NH-544 Arch', x: 420, z: -55, reward: 450 },
  { id: 'cp_chittur', ml: 'ചിറ്റൂർ റോഡ്', en: 'Chittur Town Square', x: 270, z: 230, reward: 300 },
  { id: 'cp_kollengode', ml: 'കൊല്ലങ്കോട് വയൽപ്പാത', en: 'Kollengode Palace View', x: 235, z: 420, reward: 500 },
  { id: 'cp_alathur', ml: 'ആലത്തൂർ ബൈപ്പാസ്', en: 'Alathur NH-544 Jn', x: -245, z: 325, reward: 350 },
  { id: 'cp_ottapalam', ml: 'ഭാരതപ്പുഴ പാലം', en: 'Ottapalam River Bridge', x: -425, z: 115, reward: 450 },
  { id: 'cp_mannarkkad', ml: 'മണ്ണാർക്കാട് ചുരം', en: 'Mannarkkad Gateway', x: -365, z: -325, reward: 450 }
];

// 7-Chapter Full-District Palakkad Storyline
export const STORY_CHAPTERS = [
  {
    id: 0,
    chapterLabel: 'CHAPTER 1 • അധ്യായം 1',
    titleMl: 'ചായക്കടയിലെ പ്രഭാതം',
    titleEn: 'First Chai & The Missing Fund',
    objectiveMl: 'സുൽത്താൻപേട്ടയിലെ രാജന്റെ ചായക്കടയിൽ PalPay UPI വഴി ₹20 അടയ്ക്കൂ.',
    objectiveEn: "Go to Rajan's Chayakkada (East of Fort) and pay ₹20 via PalPay UPI (U).",
    targetPos: { x: 50, z: 8 },
    triggerType: 'upi',
    triggerVpa: 'chayakkada@palpay',
    reward: 400,
    introDialogue: [
      {
        avatar: 'അ',
        nameMl: 'അർജുൻ',
        nameEn: 'Arjun',
        ml: 'സുൽത്താൻപേട്ടയിൽ വീണ്ടും എത്തി... ഇന്ന് മുഴുവൻ പാലക്കാട് ചുറ്റി സത്യം കണ്ടുപിടിക്കണം.',
        en: "Back in Sultanpet... The whole Palakkad district is open ahead—time to clear Uncle's name."
      },
      {
        avatar: 'മീ',
        nameMl: 'മീര',
        nameEn: 'Meera',
        ml: 'കൽപ്പാത്തി രഥവിളക്കും QR കണക്കും കാണാതായി. വർഗീസ് രവി ചേട്ടനെ കുടുക്കുകയാണ്!',
        en: "The Kalpathy Brass Lamp and QR ledger vanished—and Varghese is framing Uncle Ravi Chettan!"
      },
      {
        avatar: 'രാ',
        nameMl: 'രാജൻ (ചായക്കട)',
        nameEn: 'Rajan (Chai Master)',
        ml: 'PalPay വഴി ₹20 (PIN: 1408) അടച്ച് ഒരു ചായ എടുക്കൂ. ആദ്യത്തെ ക്ലൂ ഞാൻ തരാം!',
        en: 'Pay ₹20 to chayakkada@palpay (Demo PIN: 1408) for a hot chai and I will give you the first clue!'
      }
    ],
    completeDialogue: [
      {
        avatar: 'രാ',
        nameMl: 'രാജൻ',
        nameEn: 'Rajan',
        ml: 'സൗണ്ട്ബോക്സ് കേട്ടു! ബുള്ളറ്റ് ക്രൂയിസറോ ഓട്ടോയോ എടുത്ത് കൽപ്പാത്തിയിലേക്ക് (വടക്ക്) പോകൂ. P അമർത്തി വലിയ മാപ്പ് നോക്കാം!',
        en: 'Soundbox confirmed! Hop on the Royal Cruiser bike or Auto (F) and head North to Kalpathy. Press P anytime for the full Palakkad Map!'
      }
    ]
  },
  {
    id: 1,
    chapterLabel: 'CHAPTER 2 • അധ്യായം 2',
    titleMl: 'കൽപ്പാത്തിയിലെ രഹസ്യം',
    titleEn: 'The Kalpathy Ledger',
    objectiveMl: 'കൽപ്പാത്തി അഗ്രഹാരത്തിൽ (വടക്ക്) എത്തി kalpathy.trust@palpay വഴി QR പരിശോധിക്കൂ.',
    objectiveEn: 'Ride North to Kalpathy Heritage Village & verify kalpathy.trust@palpay via UPI (₹250).',
    targetPos: { x: -35, z: -135 },
    triggerType: 'upi',
    triggerVpa: 'kalpathy.trust@palpay',
    reward: 900,
    completeDialogue: [
      {
        avatar: 'മീ',
        nameMl: 'മീര',
        nameEn: 'Meera',
        ml: '₹2,50,000 വ്യാജ UPI വഴി ഒലവക്കോട് റെയിൽവേ ജംഗ്ഷനിലേക്കാണ് പോയത്!',
        en: '₹2,50,000 was routed through fake mule UPI accounts straight through Olavakkode Junction!'
      }
    ]
  },
  {
    id: 2,
    chapterLabel: 'CHAPTER 3 • അധ്യായം 3',
    titleMl: 'ഒലവക്കോട് ജംഗ്ഷൻ',
    titleEn: 'Olavakkode Railway Trace',
    objectiveMl: 'NH-966 വഴി ഒലവക്കോട് ജംഗ്ഷനിലേക്ക് (വടക്ക്-പടിഞ്ഞാറ്) കുതിക്കൂ.',
    objectiveEn: 'Take the highway NW to Olavakkode Railway Junction checkpoint.',
    targetPos: { x: -155, z: -165 },
    triggerType: 'reach',
    reward: 1100,
    completeDialogue: [
      {
        avatar: 'ര',
        nameMl: 'രവി ചേട്ടൻ',
        nameEn: 'Ravi Chettan',
        ml: 'വർഗീസിന്റെ ആളുകൾ NH-544 വഴി വാളയാർ ചുരം കടക്കുകയാണ്! മലമ്പുഴ കണ്ടുപിടിച്ച് നേരെ വാളയാറിലേക്ക് പോകൂ!',
        en: "Varghese's decoy convoy just slipped toward the Walayar Gap border on NH-544! Follow the GPS line to Malampuzha Dam!"
      }
    ]
  },
  {
    id: 3,
    chapterLabel: 'CHAPTER 4 • അധ്യായം 4',
    titleMl: 'മലമ്പുഴ ഡാം റോഡ്',
    titleEn: 'Malampuzha Overlook',
    objectiveMl: 'മലമ്പുഴ ഡാം റോഡിലേക്ക് (വടക്ക്-കിഴക്ക്) എത്തി ഡാം ഗാർഡന്റെ രേഖ എടുക്കൂ.',
    objectiveEn: 'Follow the GPS NE to Malampuzha Dam & Gardens checkpoint.',
    targetPos: { x: 190, z: -290 },
    triggerType: 'reach',
    reward: 1400,
    onCompleteWanted: 2,
    completeDialogue: [
      {
        avatar: 'അ',
        nameMl: 'അർജുൻ',
        nameEn: 'Arjun',
        ml: 'കിട്ടി! ഇനി NH-544 വഴി വാളയാർ ചെക്ക്പോസ്റ്റിലേക്ക് പോയി ടോൾ രസീത് പൂട്ടണം — പോലീസ് പിറകിലുണ്ട്!',
        en: 'Got the CCTV plate! Race down to Walayar NH-544 Checkpost (East) — and watch out for Kerala Police interceptors!'
      }
    ]
  },
  {
    id: 4,
    chapterLabel: 'CHAPTER 5 • അധ്യായം 5',
    titleMl: 'വാളയാർ ചുരം',
    titleEn: 'Walayar NH-544 Intercept',
    objectiveMl: 'വാളയാർ NH-544 ചെക്ക്പോസ്റ്റിൽ എത്തി വർഗീസിന്റെ ട്രക്ക് തടയൂ.',
    objectiveEn: 'Intercept the border convoy at Walayar Checkpost (Far East, NH-544).',
    targetPos: { x: 425, z: -55 },
    triggerType: 'reach',
    reward: 1800,
    onCompleteWanted: 3,
    completeDialogue: [
      {
        avatar: 'വർ',
        nameMl: 'വർഗീസ് ("ചുരം")',
        nameEn: 'Varghese "Churam"',
        ml: 'ഒറ്റപ്പാലം ഭാരതപ്പുഴ പാലത്തിലൂടെ പോലും നിനക്ക് രക്ഷപ്പെടാനാവില്ല!',
        en: "You'll never make it all the way across Palakkad to Ottapalam Bridge alive!"
      }
    ]
  },
  {
    id: 5,
    chapterLabel: 'CHAPTER 6 • അധ്യായം 6',
    titleMl: 'ഭാരതപ്പുഴയിലെ ഓട്ടം',
    titleEn: 'Ottapalam River Escape',
    objectiveMl: 'NH-544 കടന്ന് പടിഞ്ഞാറ് ഒറ്റപ്പാലം ഭാരതപ്പുഴ പാലത്തിൽ എത്തൂ (അല്ലെങ്കിൽ UPI ഇ-ചലാൻ അടയ്ക്കൂ).',
    objectiveEn: 'Cross the entire district West to Ottapalam Bharathapuzha Bridge (or pay e-Challan via UPI).',
    targetPos: { x: -425, z: 115 },
    triggerType: 'reach',
    reward: 2200,
    completeDialogue: [
      {
        avatar: 'നാ',
        nameMl: 'എസ്.ഐ നായർ',
        nameEn: 'SI Nair',
        ml: 'എല്ലാ തെളിവും കിട്ടി! കൽപ്പാത്തി ക്ഷേത്രത്തിലേക്ക് തിരികെ വരൂ — രവി ചേട്ടനെ വെറുതെ വിടുകയാണ്!',
        en: 'We have everything needed to arrest Varghese! Bring the ledger back to Kalpathy Temple Gate for the finale!'
      }
    ]
  },
  {
    id: 6,
    chapterLabel: 'CHAPTER 7 • അധ്യായം 7',
    titleMl: 'രഥോത്സവത്തിന്റെ വെളിച്ചം',
    titleEn: 'Light of the Ratholsavam',
    objectiveMl: 'കൽപ്പാത്തി ക്ഷേത്ര കവാടത്തിൽ എത്തി നാടിനെ പ്രകാശിപ്പിക്കൂ!',
    objectiveEn: 'Deliver the proof to Kalpathy Heritage Village to clear Ravi Chettan & celebrate!',
    targetPos: { x: -35, z: -135 },
    triggerType: 'reach',
    reward: 5000,
    onCompleteWanted: 0,
    onCompleteFestival: true,
    completeDialogue: [
      {
        avatar: 'ര',
        nameMl: 'രവി ചേട്ടൻ',
        nameEn: 'Ravi Chettan',
        ml: 'പാലക്കാട് കാറ്റിനൊപ്പം കൽപ്പാത്തി വീണ്ടും പ്രകാശിച്ചു! നിനക്കൊരായിരം നന്ദി മോനെ!',
        en: 'Kalpathy glows once again with the Palakkad Gap wind! ₹5,000 community reward just hit your PalPay Soundbox!'
      }
    ]
  }
];
