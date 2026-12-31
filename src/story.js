// Real Google-Maps-inspired HUGE Palakkad District Geography (~2,100 x 1,940 world units!)
// North = -Z, South = +Z, West = -X, East = +X
// PRESERVES EXISTING STORYLINE: "കൽപ്പാത്തിയുടെ വെളിച്ചം — Kaattinoppam (With the Gap Wind)"

export const WORLD_BOUNDS = {
  minX: -1050,
  maxX: 1050,
  minZ: -920,
  maxZ: 1020
};

export const DISTRICTS = [
  { id: 'fort', ml: 'പാലക്കാട് കോട്ട', en: 'Palakkad Fort', x: 0, z: 0, r: 72 },
  { id: 'sultanpet', ml: 'സുൽത്താൻപേട്ട • ചായക്കട', en: 'Sultanpet & Roundabout', x: 56, z: 0, r: 74 },
  { id: 'police_hq', ml: 'പാലക്കാട് പോലീസ് സ്റ്റേഷൻ', en: 'Town Police Station', x: -62, z: -26, r: 58 },
  { id: 'mall', ml: 'ജംഗ്ഷൻ കോംപ്ലക്സ്', en: 'Shopping Complex', x: 108, z: -64, r: 64 },
  { id: 'victoria', ml: 'വിക്ടോറിയ കോളേജ്', en: 'Victoria College', x: -12, z: -135, r: 72 },
  { id: 'stadium', ml: 'സ്റ്റേഡിയം ബൈപ്പാസ്', en: 'Stadium Bypass', x: 165, z: 32, r: 76 },
  { id: 'kalmandapam', ml: 'കൽമണ്ഡപം', en: 'Kalmandapam', x: 295, z: -24, r: 84 },
  { id: 'chandranagar', ml: 'ചന്ദ്രനഗർ', en: 'Chandranagar', x: 465, z: -72, r: 96 },
  { id: 'kanjikode', ml: 'കഞ്ചിക്കോട് വ്യവസായ മേഖല', en: 'Kanjikode Industrial', x: 695, z: -108, r: 112 },
  { id: 'hospital', ml: 'ജില്ലാ ആശുപത്രി', en: 'District Hospital', x: 96, z: -118, r: 64 },
  { id: 'colony', ml: 'കരുണാകരൻ കോളനി', en: 'Residential Colony', x: -145, z: 68, r: 82 },
  { id: 'construct', ml: 'ബൈപ്പാസ് നിർമ്മാണ സ്ഥലം', en: 'Flyover Construction', x: 225, z: 145, r: 78 },
  { id: 'ksrtc', ml: 'കെ.എസ്.ആർ.ടി.സി സ്റ്റാൻഡ്', en: 'KSRTC & Bus Stand', x: 125, z: 145, r: 85 },
  { id: 'kalpathy', ml: 'കൽപ്പാത്തി അഗ്രഹാരം', en: 'Kalpathy Heritage Village', x: -55, z: -265, r: 90 },
  { id: 'olavakkode', ml: 'ഒലവക്കോട് റെയിൽവേ', en: 'Olavakkode Railway Jn', x: -290, z: -310, r: 110 },
  { id: 'workshop', ml: 'സുരേഷ് വർക്ക്ഷോപ്പ്', en: 'Suresh Workshop & Garage', x: 86, z: -185, r: 65 },
  { id: 'safehouse', ml: 'രവി ചേട്ടന്റെ വീട് (സേഫ്ഹൗസ്)', en: 'Safehouse & Garage', x: -135, z: 38, r: 64 },
  { id: 'malampuzha', ml: 'മലമ്പുഴ ഡാം', en: 'Malampuzha Dam & Gardens', x: 350, z: -560, r: 150 },
  { id: 'walayar', ml: 'വാളയാർ ചുരം • NH-544', en: 'Walayar Checkpost & Gap', x: 890, z: -135, r: 140 },
  { id: 'chittur', ml: 'ചിറ്റൂർ', en: 'Chittur Town', x: 470, z: 420, r: 125 },
  { id: 'kollengode', ml: 'കൊല്ലങ്കോട്', en: 'Kollengode Palace & Plains', x: 420, z: 815, r: 140 },
  { id: 'alathur', ml: 'ആലത്തൂർ • NH-544', en: 'Alathur Bypass', x: -455, z: 620, r: 135 },
  { id: 'ottapalam', ml: 'ഒറ്റപ്പാലം • ഭാരതപ്പുഴ', en: 'Ottapalam & Bharathapuzha', x: -840, z: 225, r: 150 },
  { id: 'mannarkkad', ml: 'മണ്ണാർക്കാട് • NH-966', en: 'Mannarkkad Gateway', x: -690, z: -610, r: 140 }
];

export const INTERACTABLES = [
  { id: 'chai', type: 'shop', vpa: 'chayakkada@palpay', ml: 'രാജന്റെ ചായക്കട', en: "Rajan's Chayakkada (Food +40 HP)", x: 52, z: 8, key: 'F' },
  { id: 'fuel_town', type: 'fuel', vpa: 'petrol.bunk@palpay', ml: 'സ്റ്റേഡിയം പെട്രോൾ പമ്പ്', en: 'Petrol Pump (Refuel 100%)', x: 165, z: 32, key: 'F' },
  { id: 'fuel_chandra', type: 'fuel', vpa: 'petrol.bunk@palpay', ml: 'ചന്ദ്രനഗർ ഫ്യൂവൽ', en: 'Chandranagar Fuel Station', x: 465, z: -72, key: 'F' },
  { id: 'hospital', type: 'hospital', vpa: 'district.hosp@palpay', ml: 'ജില്ലാ ആശുപത്രി', en: 'District Hospital (Heal 100% ₹120)', x: 96, z: -118, key: 'F' },
  { id: 'police_hq', type: 'police', vpa: 'police.challan@palpay', ml: 'പാലക്കാട് പോലീസ് സ്റ്റേഷൻ', en: 'Police Station (Pay Challans)', x: -62, z: -26, key: 'F' },
  { id: 'atm_sultanpet', type: 'atm', vpa: null, ml: 'പാലക്കാട് ATM', en: 'ATM (Withdraw/Deposit Cash)', x: 50, z: -18, key: 'F' },
  { id: 'mall', type: 'shop', vpa: 'mall.palakkad@palpay', ml: 'ജംഗ്ഷൻ കോംപ്ലക്സ്', en: 'Shopping Complex (Food/Supplies)', x: 108, z: -64, key: 'F' },
  { id: 'garage', type: 'garage', vpa: 'mechanic.suresh@palpay', ml: 'സുരേഷ് വർക്ക്ഷോപ്പ്', en: 'Suresh Garage (Repair/Polish)', x: 86, z: -185, key: 'F' },
  { id: 'safehouse', type: 'safehouse', vpa: null, ml: 'സേഫ്ഹൗസ് • സേവ് ഗെയിം', en: 'Safehouse (Save / Outfits)', x: -135, z: 38, key: 'F' },
  { id: 'kalpathy_qr', type: 'shop', vpa: 'kalpathy.trust@palpay', ml: 'കൽപ്പാത്തി ട്രസ്റ്റ് QR', en: 'Kalpathy Trust QR', x: -55, z: -265, key: 'F' },
  { id: 'walayar_toll', type: 'shop', vpa: 'walayar.toll@palpay', ml: 'വാളയാർ ഫാസ്ടാഗ്', en: 'Walayar FASTag Toll', x: 890, z: -135, key: 'F' }
];

export const UPI_CONTACTS = [
  { vpa: 'chayakkada@palpay', nameMl: 'രാജന്റെ ചായക്കട', nameEn: "Rajan's Chayakkada", purpose: 'Chai & Pazhampori (+40 HP)', defaultAmount: 20, category: 'food', pos: { x: 52, z: 8 } },
  { vpa: 'petrol.bunk@palpay', nameMl: 'പാലക്കാട് പെട്രോൾ പമ്പ്', nameEn: 'Indian Fuel Station', purpose: 'Full Tank Fuel + Nitro', defaultAmount: 150, category: 'fuel', pos: { x: 165, z: 32 } },
  { vpa: 'district.hosp@palpay', nameMl: 'ജില്ലാ ആശുപത്രി', nameEn: 'District Hospital', purpose: 'Emergency Care (100% HP)', defaultAmount: 120, category: 'hospital', pos: { x: 96, z: -118 } },
  { vpa: 'mall.palakkad@palpay', nameMl: 'ജംഗ്ഷൻ കോംപ്ലക്സ്', nameEn: 'Palakkad Shopping Complex', purpose: 'Snacks & Supplies (+30 HP)', defaultAmount: 95, category: 'food', pos: { x: 108, z: -64 } },
  { vpa: 'mechanic.suresh@palpay', nameMl: 'സുരേഷ് വർക്ക്ഷോപ്പ്', nameEn: 'Suresh Auto & Bike Works', purpose: 'Full Repair + Polish', defaultAmount: 350, category: 'repair', pos: { x: 86, z: -185 } },
  { vpa: 'kalpathy.trust@palpay', nameMl: 'കൽപ്പാത്തി രഥോത്സവ ട്രസ്റ്റ്', nameEn: 'Kalpathy Festival Trust', purpose: 'Verify QR Ledger / Festival Fund', defaultAmount: 250, category: 'festival', pos: { x: -55, z: -265 } },
  { vpa: 'walayar.toll@palpay', nameMl: 'വാളയാർ ഫാസ്ടാഗ് ടോൾ', nameEn: 'Walayar NH-544 FASTag', purpose: 'Clear Border Gate & Trace Convoy', defaultAmount: 85, category: 'toll', pos: { x: 890, z: -135 } },
  { vpa: 'police.challan@palpay', nameMl: 'കേരള പോലീസ് ഇ-ചലാൻ', nameEn: 'Kerala Police e-Challan', purpose: 'Pay Traffic Fines & Clear Wanted', defaultAmount: 500, category: 'challan', pos: { x: -62, z: -26 } },
  { vpa: 'ravi.chettan@palpay', nameMl: 'രവി ചേട്ടൻ (ഓട്ടോ)', nameEn: 'Ravi Chettan (Auto)', purpose: 'Family Support / Aid', defaultAmount: 100, category: 'contact', pos: null }
];

export const BONUS_CHECKPOINTS = [
  { id: 'cp_fort', ml: 'കോട്ട പാലം', en: 'Fort Moat Bridge', x: 27, z: 0, reward: 150 },
  { id: 'cp_victoria', ml: 'വിക്ടോറിയ കോളേജ്', en: 'Victoria College Gate', x: -12, z: -135, reward: 220 },
  { id: 'cp_mall', ml: 'ജംഗ്ഷൻ കോംപ്ലക്സ്', en: 'Shopping Complex', x: 108, z: -64, reward: 250 },
  { id: 'cp_chandranagar', ml: 'ചന്ദ്രനഗർ', en: 'Chandranagar Bypass', x: 465, z: -72, reward: 350 },
  { id: 'cp_kanjikode', ml: 'കഞ്ചിക്കോട്', en: 'Kanjikode Industrial', x: 695, z: -108, reward: 420 },
  { id: 'cp_malampuzha', ml: 'മലമ്പുഴ വ്യൂപോയിന്റ്', en: 'Malampuzha Dam Wall', x: 350, z: -550, reward: 500 },
  { id: 'cp_walayar', ml: 'വാളയാർ സ്പീഡ് ട്രാപ്പ്', en: 'Walayar NH-544 Arch', x: 880, z: -135, reward: 550 },
  { id: 'cp_chittur', ml: 'ചിറ്റൂർ റോഡ്', en: 'Chittur Town Square', x: 470, z: 420, reward: 380 },
  { id: 'cp_kollengode', ml: 'കൊല്ലങ്കോട് വയൽപ്പാത', en: 'Kollengode Palace View', x: 420, z: 810, reward: 600 },
  { id: 'cp_alathur', ml: 'ആലത്തൂർ ബൈപ്പാസ്', en: 'Alathur NH-544 Jn', x: -455, z: 620, reward: 420 },
  { id: 'cp_ottapalam', ml: 'ഭാരതപ്പുഴ പാലം', en: 'Ottapalam River Bridge', x: -835, z: 225, reward: 550 },
  { id: 'cp_mannarkkad', ml: 'മണ്ണാർക്കാട് ചുരം', en: 'Mannarkkad Gateway', x: -690, z: -610, reward: 550 }
];

export const SIDE_MISSIONS = [
  { id: 'side_auto', titleMl: 'ഓട്ടോ ഓട്ടം', titleEn: 'KSRTC Express Fare', target: { x: 125, z: 145 }, reward: 280, desc: 'Rush a commuter from Sultanpet Roundabout to KSRTC Bus Stand.' },
  { id: 'side_med', titleMl: 'ആശുപത്രി ഡെലിവറി', titleEn: 'Urgent Medical Run', target: { x: 96, z: -118 }, reward: 360, desc: 'Deliver emergency medicines to District Hospital.' },
  { id: 'side_gap', titleMl: 'ചുരം ഹൈവേ റൺ', titleEn: 'NH-544 Kanjikode Sprint', target: { x: 695, z: -108 }, reward: 480, desc: 'Cruise down the 4-lane NH-544 highway to Kanjikode Industrial Park.' }
];

// 5-ACT, 12-Chapter Palakkad Crime Thriller (PRESERVES existing Kaattinoppam storyline & characters!)
export const STORY_CHAPTERS = [
  // ACT I — INTRODUCTION
  {
    id: 0, act: 'ACT I • ആരംഭം',
    chapterLabel: 'ACT I • CH 1 / 12',
    titleMl: 'ചായക്കടയിലെ പ്രഭാതം',
    titleEn: 'First Chai & The Missing Fund',
    objectiveMl: 'സുൽത്താൻപേട്ടയിലെ രാജന്റെ ചായക്കടയിൽ PalPay UPI വഴി ₹20 അടയ്ക്കൂ.',
    objectiveEn: "Pay ₹20 at Rajan's Chayakkada via PalPay UPI (U, Demo PIN 1408).",
    targetPos: { x: 50, z: 8 },
    triggerType: 'upi', triggerVpa: 'chayakkada@palpay', reward: 400,
    sms: { from: 'Rajan (ചായക്കട)', text: 'Demo UPI PIN is 1408. Pay ₹20 at my counter for Ravi Chettan’s note.' },
    introDialogue: null, // Handled by full cinematic opening cutscene!
    completeDialogue: [
      { avatar: 'രാ', nameMl: 'രാജൻ', nameEn: 'Rajan', ml: 'സൗണ്ട്ബോക്സ് കേട്ടു! ബുള്ളറ്റ്, സ്കൂട്ടർ അല്ലെങ്കിൽ ഓട്ടോ എടുത്ത് (F) വിക്ടോറിയ കോളേജിലേക്ക് പോകൂ.', en: 'Soundbox confirmed! Grab the Royal Cruiser bike, Scooter, or Auto (F) and head North to Victoria College.' }
    ]
  },
  {
    id: 1, act: 'ACT I • ആരംഭം',
    chapterLabel: 'ACT I • CH 2 / 12',
    titleMl: 'വിക്ടോറിയയിലെ സൂചന',
    titleEn: 'Shadows at Victoria College',
    objectiveMl: 'വിക്ടോറിയ കോളേജ് കവാടത്തിൽ എത്തി രഹസ്യ രേഖ സ്വീകരിക്കൂ.',
    objectiveEn: 'Ride North to Victoria College gate to meet Meera’s campus informant.',
    targetPos: { x: -12, z: -135 },
    triggerType: 'reach', reward: 650,
    choice: {
      promptMl: 'വിവരം നൽകുന്നയാൾ ₹150 ചോദിക്കുന്നു — എന്ത് ചെയ്യും?',
      promptEn: 'The nervous informant demands ₹150 via PalPay. Your call?',
      options: [
        { id: 'pay', label: 'Pay ₹150 quietly (Clean trail)', cashDelta: -150, wantedDelta: 0, reply: 'Clean handoff — you receive the Kalpathy mule QR screenshot.' },
        { id: 'bluff', label: 'Bluff using SI Nair’s name (+1★ heat)', cashDelta: 0, wantedDelta: 1, reply: 'He drops the note and flees, drawing a nearby patrol (+1★ Wanted).' }
      ]
    },
    completeDialogue: [
      { avatar: 'മീ', nameMl: 'മീര', nameEn: 'Meera', ml: 'കണക്കുകൾ കൽപ്പാത്തി അഗ്രഹാരത്തിലാണ് ചെന്നുനിൽക്കുന്നത്!', en: "That screenshot proves the mule QR originates inside Kalpathy Heritage Village — go verify it!" }
    ]
  },
  // ACT II — DEVELOPMENT
  {
    id: 2, act: 'ACT II • വികാസം',
    chapterLabel: 'ACT II • CH 3 / 12',
    titleMl: 'കൽപ്പാത്തിയിലെ രഹസ്യം',
    titleEn: 'The Kalpathy Ledger',
    objectiveMl: 'കൽപ്പാത്തി അഗ്രഹാരത്തിൽ എത്തി kalpathy.trust@palpay വഴി QR പരിശോധിക്കൂ (₹250).',
    objectiveEn: 'Reach Kalpathy Heritage Village & verify kalpathy.trust@palpay via UPI (₹250).',
    targetPos: { x: -55, z: -265 },
    triggerType: 'upi', triggerVpa: 'kalpathy.trust@palpay', reward: 900,
    sms: { from: 'Meera (മീര)', text: 'Verify kalpathy.trust@palpay (₹250) to trace the server drop at Olavakkode!' },
    completeDialogue: [
      { avatar: 'മീ', nameMl: 'മീര', nameEn: 'Meera', ml: '₹2,50,000 ഒലവക്കോട് റെയിൽവേ ജംഗ്ഷനിലൂടെയാണ് കടത്തിയത്!', en: '₹2,50,000 flowed through shell accounts passing Olavakkode Railway Station!' }
    ]
  },
  {
    id: 3, act: 'ACT II • വികാസം',
    chapterLabel: 'ACT II • CH 4 / 12',
    titleMl: 'ഒലവക്കോട് ട്രാക്ക്',
    titleEn: 'Olavakkode Railway Trace',
    objectiveMl: 'NH-966 വഴി ഒലവക്കോട് റെയിൽവേ ജംഗ്ഷനിൽ എത്തി പാഴ്സൽ തടയൂ.',
    objectiveEn: 'Follow NH-966 NW to Olavakkode Railway Junction platform.',
    targetPos: { x: -290, z: -310 },
    triggerType: 'reach', reward: 1100,
    completeDialogue: [
      { avatar: 'ര', nameMl: 'രവി ചേട്ടൻ', nameEn: 'Ravi Chettan', ml: 'ആ ബാഗ് സ്റ്റേഡിയം ബൈപ്പാസ് കടന്ന് കൽമണ്ഡപത്തേക്ക് മാറ്റുകയാണ്!', en: 'The courier slipped east along Stadium Bypass toward Kalmandapam. Step on it!' }
    ]
  },
  {
    id: 4, act: 'ACT II • വികാസം',
    chapterLabel: 'ACT II • CH 5 / 12',
    titleMl: 'സ്റ്റേഡിയം ബൈപ്പാസ്',
    titleEn: 'Stadium Bypass Pursuit',
    objectiveMl: 'സ്റ്റേഡിയം ബൈപ്പാസിലെ പെട്രോൾ പമ്പിൽ എത്തൂ.',
    objectiveEn: 'Sweep through Stadium Bypass (East of Sultanpet) to lock onto the getaway car.',
    targetPos: { x: 165, z: 32 },
    triggerType: 'reach', reward: 850,
    completeDialogue: [
      { avatar: 'അ', nameMl: 'അർജുൻ', nameEn: 'Arjun', ml: 'കാർ NH-544 വഴി കൽമണ്ഡപത്തേക്ക് പാഞ്ഞു! പിറകിൽ പോകാം.', en: 'Locked onto the black-plate sedan racing east down 4-lane NH-544 to Kalmandapam!' }
    ]
  },
  // ACT III — ESCALATION
  {
    id: 5, act: 'ACT III • സംഘർഷം',
    chapterLabel: 'ACT III • CH 6 / 12',
    titleMl: 'കൽമണ്ഡപം പതിയിരിപ്പ്',
    titleEn: 'The Kalmandapam Ambush',
    objectiveMl: 'NH-544 വഴി കൽമണ്ഡപം ജംഗ്ഷൻ കടന്ന് തെളിവ് സംരക്ഷിക്കൂ!',
    objectiveEn: 'Push through Kalmandapam Junction — watch for police patrols!',
    targetPos: { x: 295, z: -24 },
    triggerType: 'reach', reward: 1150, onCompleteWanted: 1,
    completeDialogue: [
      { avatar: 'വർ', nameMl: 'വർഗീസ് ("ചുരം")', nameEn: 'Varghese "Churam"', ml: 'നീ വളരെയധികം ചുഴിഞ്ഞുനോക്കുന്നു അർജുൻ! ചന്ദ്രനഗർ കടന്നാൽ നിനക്ക് തിരിച്ചു വരാൻ കഴിയില്ല.', en: "You're digging too deep, Arjun. Cross Chandranagar and you won't drive out!" }
    ]
  },
  {
    id: 6, act: 'ACT III • സംഘർഷം',
    chapterLabel: 'ACT III • CH 7 / 12',
    titleMl: 'ചന്ദ്രനഗർ ഗോഡൗൺ',
    titleEn: 'Chandranagar & Kanjikode Vault',
    objectiveMl: 'ചന്ദ്രനഗർ കടന്ന് വ്യാജ ഇൻവോയ്സ് പിടിച്ചെടുക്കൂ.',
    objectiveEn: 'Raid the Chandranagar warehouse along NH-544 to grab the fake invoices.',
    targetPos: { x: 465, z: -72 },
    triggerType: 'reach', reward: 1350,
    completeDialogue: [
      { avatar: 'സു', nameMl: 'സുരേഷ്', nameEn: 'Suresh', ml: 'ആക്രമണത്തിൽ രവി ചേട്ടന്റെ സഹായിക്ക് പരിക്കേറ്റു — ജില്ലാ ആശുപത്രിയിലേക്ക് വേഗം!', en: 'Varghese’s crew hit Ravi Chettan’s helper! Rush back to District Hospital!' }
    ]
  },
  {
    id: 7, act: 'ACT III • സംഘർഷം',
    chapterLabel: 'ACT III • CH 8 / 12',
    titleMl: 'ജില്ലാ ആശുപത്രി',
    titleEn: 'District Hospital Witness',
    objectiveMl: 'ജില്ലാ ആശുപത്രിയിൽ എത്തി സാക്ഷിയുടെ മൊഴി വാങ്ങൂ.',
    objectiveEn: 'Reach District Hospital to secure the sworn witness statement.',
    targetPos: { x: 96, z: -118 },
    triggerType: 'reach', reward: 1200,
    completeDialogue: [
      { avatar: 'നാ', nameMl: 'എസ്.ഐ നായർ', nameEn: 'SI Nair', ml: 'അവസാന CCTV റീൽ മലമ്പുഴ ഡാം ഗാർഡനിലുണ്ട്. വേഗം എടുക്കൂ!', en: "Our CCTV officer stashed the final reel at Malampuzha Dam Gardens. Get there before Varghese does!" }
    ]
  },
  // ACT IV — CLIMAX
  {
    id: 8, act: 'ACT IV • ഉച്ഛകോടി',
    chapterLabel: 'ACT IV • CH 9 / 12',
    titleMl: 'മലമ്പുഴ ഡാം റോഡ്',
    titleEn: 'Malampuzha Overlook',
    objectiveMl: 'മലമ്പുഴ ഡാം വ്യൂപോയിന്റിൽ എത്തി CCTV റീൽ കൈപ്പറ്റൂ.',
    objectiveEn: 'Drive NE up Malampuzha Dam Road to collect the CCTV convoy reel.',
    targetPos: { x: 350, z: -550 },
    triggerType: 'reach', reward: 1600, onCompleteWanted: 2,
    completeDialogue: [
      { avatar: 'അ', nameMl: 'അർജുൻ', nameEn: 'Arjun', ml: 'കിട്ടി! വർഗീസിന്റെ ട്രക്ക് കഞ്ചിക്കോട് കടന്ന് വാളയാർ ചുരത്തിലേക്ക് പാഞ്ഞിരിക്കുന്നു!', en: "Got it! Varghese's red truck just blasted past Kanjikode toward Walayar Gap on NH-544!" }
    ]
  },
  {
    id: 9, act: 'ACT IV • ഉച്ഛകോടി',
    chapterLabel: 'ACT IV • CH 10 / 12',
    titleMl: 'വാളയാർ ചുരം',
    titleEn: 'Walayar NH-544 Intercept',
    objectiveMl: 'വാളയാർ NH-544 ചെക്ക്പോസ്റ്റിൽ എത്തി ട്രക്ക് തടയൂ!',
    objectiveEn: 'Race east on NH-544 to Walayar Checkpost to intercept the border convoy.',
    targetPos: { x: 880, z: -135 },
    triggerType: 'reach', reward: 2100, onCompleteWanted: 3,
    choice: {
      promptMl: 'ട്രക്ക് നിർത്തി — രേഖകൾ ആർക്ക് കൈമാറും?',
      promptEn: 'You secured the Brass Lamp proof! What is your move?',
      options: [
        { id: 'si_nair', label: 'Send to SI Nair (Safer highway run)', cashDelta: 300, wantedDelta: -2, reply: 'SI Nair lifts the barricades ahead & backs you up!' },
        { id: 'public', label: 'Broadcast live to Palakkad council (High heat!)', cashDelta: 900, wantedDelta: 1, reply: 'The whole district sees it! Bigger reward, heavier pursuit (+1★).' }
      ]
    },
    completeDialogue: [
      { avatar: 'വർ', nameMl: 'വർഗീസ് ("ചുരം")', nameEn: 'Varghese "Churam"', ml: 'ഒറ്റപ്പാലം ഭാരതപ്പുഴ പാലത്തിൽ വെച്ച് എല്ലാം അവസാനിക്കും!', en: "We finish this across the district at Ottapalam Bharathapuzha Bridge!" }
    ]
  },
  {
    id: 10, act: 'ACT IV • ഉച്ഛകോടി',
    chapterLabel: 'ACT IV • CH 11 / 12',
    titleMl: 'ഭാരതപ്പുഴയിലെ ഓട്ടം',
    titleEn: 'Ottapalam River Showdown',
    objectiveMl: 'പടിഞ്ഞാറ് ഒറ്റപ്പാലം ഭാരതപ്പുഴ പാലത്തിൽ എത്തൂ.',
    objectiveEn: 'Cross the full length of Palakkad west to Ottapalam Bharathapuzha Bridge.',
    targetPos: { x: -835, z: 225 },
    triggerType: 'reach', reward: 2500,
    completeDialogue: [
      { avatar: 'നാ', nameMl: 'എസ്.ഐ നായർ', nameEn: 'SI Nair', ml: 'വർഗീസിനെ അറസ്റ്റ് ചെയ്തു! കൽപ്പാത്തിയിലേക്ക് മടങ്ങൂ — രഥോത്സവം പ്രകാശിപ്പിക്കാം.', en: 'Varghese is arrested! Bring the Brass Lamp home to Kalpathy for the finale!' }
    ]
  },
  // ACT V — ENDING
  {
    id: 11, act: 'ACT V • സമാപനം',
    chapterLabel: 'ACT V • CH 12 / 12',
    titleMl: 'രഥോത്സവത്തിന്റെ വെളിച്ചം',
    titleEn: 'Light of the Ratholsavam',
    objectiveMl: 'കൽപ്പാത്തി ക്ഷേത്ര കവാടത്തിൽ എത്തി നാടിനെ ഒന്നിപ്പിക്കൂ!',
    objectiveEn: 'Deliver the Brass Lamp & ledger to Kalpathy Heritage Village.',
    targetPos: { x: -55, z: -265 },
    triggerType: 'reach', reward: 5000, onCompleteWanted: 0, onCompleteFestival: true,
    completeDialogue: [
      { avatar: 'ര', nameMl: 'രവി ചേട്ടൻ', nameEn: 'Ravi Chettan', ml: 'പാലക്കാട് കാറ്റിനൊപ്പം കൽപ്പാത്തി വീണ്ടും പ്രകാശിച്ചു! നിനക്കൊരായിരം നന്ദി മോനെ!', en: 'Kalpathy glows once again with the Palakkad Gap wind! ₹5,000 community reward credited to your PalPay Soundbox!' }
    ]
  }
];
