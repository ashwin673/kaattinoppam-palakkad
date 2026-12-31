// Real Google-Maps-inspired Palakkad District Geography (North = -Z, South = +Z, West = -X, East = +X)
// PRESERVES EXISTING STORYLINE: "കൽപ്പാത്തിയുടെ വെളിച്ചം — Kaattinoppam (With the Gap Wind)"
// Expanded to a gripping 12-Chapter Crime Thriller with branching choices, side missions, and 18 real Palakkad hubs!

export const WORLD_BOUNDS = {
  minX: -540,
  maxX: 540,
  minZ: -440,
  maxZ: 520
};

export const DISTRICTS = [
  { id: 'fort', ml: 'പാലക്കാട് കോട്ട', en: 'Palakkad Fort', x: 0, z: 0, r: 58 },
  { id: 'sultanpet', ml: 'സുൽത്താൻപേട്ട • ചായക്കട', en: 'Sultanpet & Chayakkada', x: 56, z: 0, r: 62 },
  { id: 'victoria', ml: 'വിക്ടോറിയ കോളേജ്', en: 'Victoria College', x: -12, z: -78, r: 56 },
  { id: 'stadium', ml: 'സ്റ്റേഡിയം ബൈപ്പാസ്', en: 'Stadium Bypass', x: 112, z: 18, r: 58 },
  { id: 'kalmandapam', ml: 'കൽമണ്ഡപം', en: 'Kalmandapam', x: 182, z: -22, r: 66 },
  { id: 'chandranagar', ml: 'ചന്ദ്രനഗർ', en: 'Chandranagar', x: 265, z: -55, r: 72 },
  { id: 'hospital', ml: 'ജില്ലാ ആശുപത്രി', en: 'District Hospital', x: 88, z: -38, r: 46 },
  { id: 'ksrtc', ml: 'കെ.എസ്.ആർ.ടി.സി സ്റ്റാൻഡ്', en: 'KSRTC & Bus Stand', x: 110, z: 105, r: 70 },
  { id: 'kalpathy', ml: 'കൽപ്പാത്തി അഗ്രഹാരം', en: 'Kalpathy Heritage Village', x: -35, z: -135, r: 68 },
  { id: 'olavakkode', ml: 'ഒലവക്കോട് റെയിൽവേ', en: 'Olavakkode Railway Jn', x: -155, z: -165, r: 76 },
  { id: 'workshop', ml: 'സുരേഷ് വർക്ക്ഷോപ്പ്', en: 'Suresh Workshop & Garage', x: 75, z: -85, r: 50 },
  { id: 'safehouse', ml: 'രവി ചേട്ടന്റെ വീട് (സേഫ്ഹൗസ്)', en: 'Safehouse & Garage', x: -85, z: 25, r: 48 },
  { id: 'malampuzha', ml: 'മലമ്പുഴ ഡാം', en: 'Malampuzha Dam & Gardens', x: 190, z: -300, r: 105 },
  { id: 'walayar', ml: 'വാളയാർ ചുരം • NH-544', en: 'Walayar Checkpost & Gap', x: 430, z: -55, r: 95 },
  { id: 'chittur', ml: 'ചിറ്റൂർ', en: 'Chittur Town', x: 270, z: 230, r: 85 },
  { id: 'kollengode', ml: 'കൊല്ലങ്കോട്', en: 'Kollengode Palace & Plains', x: 235, z: 425, r: 95 },
  { id: 'alathur', ml: 'ആലത്തൂർ • NH-544', en: 'Alathur Bypass', x: -245, z: 325, r: 95 },
  { id: 'ottapalam', ml: 'ഒറ്റപ്പാലം • ഭാരതപ്പുഴ', en: 'Ottapalam & Bharathapuzha', x: -430, z: 115, r: 105 },
  { id: 'mannarkkad', ml: 'മണ്ണാർക്കാട് • NH-966', en: 'Mannarkkad Gateway', x: -365, z: -325, r: 95 }
];

export const INTERACTABLES = [
  { id: 'chai', type: 'shop', vpa: 'chayakkada@palpay', ml: 'രാജന്റെ ചായക്കട', en: "Rajan's Chayakkada (Food +40 HP)", x: 52, z: 8, key: 'F' },
  { id: 'fuel_town', type: 'fuel', vpa: 'petrol.bunk@palpay', ml: 'പാലക്കാട് പെട്രോൾ പമ്പ്', en: 'Petrol Pump (Refuel 100%)', x: 112, z: 18, key: 'F' },
  { id: 'fuel_chandra', type: 'fuel', vpa: 'petrol.bunk@palpay', ml: 'ചന്ദ്രനഗർ ഫ്യൂവൽ', en: 'Chandranagar Fuel Station', x: 265, z: -55, key: 'F' },
  { id: 'hospital', type: 'hospital', vpa: 'district.hosp@palpay', ml: 'ജില്ലാ ആശുപത്രി', en: 'District Hospital (Heal 100% ₹120)', x: 88, z: -38, key: 'F' },
  { id: 'atm_sultanpet', type: 'atm', vpa: null, ml: 'പാലക്കാട് ATM', en: 'ATM (Withdraw/Deposit Cash)', x: 50, z: -18, key: 'F' },
  { id: 'garage', type: 'garage', vpa: 'mechanic.suresh@palpay', ml: 'സുരേഷ് വർക്ക്ഷോപ്പ്', en: 'Suresh Garage (Repair/Polish)', x: 75, z: -85, key: 'F' },
  { id: 'safehouse', type: 'safehouse', vpa: null, ml: 'സേഫ്ഹൗസ് • സേവ് ഗെയിം', en: 'Safehouse (Save / Outfits)', x: -85, z: 25, key: 'F' },
  { id: 'kalpathy_qr', type: 'shop', vpa: 'kalpathy.trust@palpay', ml: 'കൽപ്പാത്തി ട്രസ്റ്റ് QR', en: 'Kalpathy Trust QR', x: -35, z: -135, key: 'F' },
  { id: 'walayar_toll', type: 'shop', vpa: 'walayar.toll@palpay', ml: 'വാളയാർ ഫാസ്ടാഗ്', en: 'Walayar FASTag Toll', x: 430, z: -55, key: 'F' }
];

export const UPI_CONTACTS = [
  { vpa: 'chayakkada@palpay', nameMl: 'രാജന്റെ ചായക്കട', nameEn: "Rajan's Chayakkada", purpose: 'Chai & Pazhampori (+40 HP)', defaultAmount: 20, category: 'food', pos: { x: 52, z: 8 } },
  { vpa: 'petrol.bunk@palpay', nameMl: 'പാലക്കാട് പെട്രോൾ പമ്പ്', nameEn: 'Indian Fuel Station', purpose: 'Full Tank Fuel + Nitro', defaultAmount: 150, category: 'fuel', pos: { x: 112, z: 18 } },
  { vpa: 'district.hosp@palpay', nameMl: 'ജില്ലാ ആശുപത്രി', nameEn: 'District Hospital', purpose: 'Emergency Care (100% HP)', defaultAmount: 120, category: 'hospital', pos: { x: 88, z: -38 } },
  { vpa: 'mechanic.suresh@palpay', nameMl: 'സുരേഷ് വർക്ക്ഷോപ്പ്', nameEn: 'Suresh Auto & Bike Works', purpose: 'Full Repair + Polish + Overheat Reset', defaultAmount: 350, category: 'repair', pos: { x: 75, z: -85 } },
  { vpa: 'kalpathy.trust@palpay', nameMl: 'കൽപ്പാത്തി രഥോത്സവ ട്രസ്റ്റ്', nameEn: 'Kalpathy Festival Trust', purpose: 'Verify QR Ledger / Festival Fund', defaultAmount: 250, category: 'festival', pos: { x: -35, z: -135 } },
  { vpa: 'walayar.toll@palpay', nameMl: 'വാളയാർ ഫാസ്ടാഗ് ടോൾ', nameEn: 'Walayar NH-544 FASTag', purpose: 'Clear Border Gate & Trace Convoy', defaultAmount: 85, category: 'toll', pos: { x: 430, z: -55 } },
  { vpa: 'police.challan@palpay', nameMl: 'കേരള പോലീസ് ഇ-ചലാൻ', nameEn: 'Kerala Police e-Challan', purpose: 'Pay Traffic Fines & Clear Wanted', defaultAmount: 500, category: 'challan', pos: null },
  { vpa: 'ravi.chettan@palpay', nameMl: 'രവി ചേട്ടൻ (ഓട്ടോ)', nameEn: 'Ravi Chettan (Auto)', purpose: 'Family Support / Aid', defaultAmount: 100, category: 'contact', pos: null }
];

export const BONUS_CHECKPOINTS = [
  { id: 'cp_fort', ml: 'കോട്ട പാലം', en: 'Fort Moat Bridge', x: 27, z: 0, reward: 150 },
  { id: 'cp_victoria', ml: 'വിക്ടോറിയ കോളേജ്', en: 'Victoria College Gate', x: -12, z: -78, reward: 220 },
  { id: 'cp_chandranagar', ml: 'ചന്ദ്രനഗർ', en: 'Chandranagar Bypass', x: 265, z: -55, reward: 320 },
  { id: 'cp_malampuzha', ml: 'മലമ്പുഴ വ്യൂപോയിന്റ്', en: 'Malampuzha Dam Wall', x: 190, z: -290, reward: 400 },
  { id: 'cp_walayar', ml: 'വാളയാർ സ്പീഡ് ട്രാപ്പ്', en: 'Walayar NH-544 Arch', x: 420, z: -55, reward: 450 },
  { id: 'cp_chittur', ml: 'ചിറ്റൂർ റോഡ്', en: 'Chittur Town Square', x: 270, z: 230, reward: 300 },
  { id: 'cp_kollengode', ml: 'കൊല്ലങ്കോട് വയൽപ്പാത', en: 'Kollengode Palace View', x: 235, z: 420, reward: 500 },
  { id: 'cp_alathur', ml: 'ആലത്തൂർ ബൈപ്പാസ്', en: 'Alathur NH-544 Jn', x: -245, z: 325, reward: 350 },
  { id: 'cp_ottapalam', ml: 'ഭാരതപ്പുഴ പാലം', en: 'Ottapalam River Bridge', x: -425, z: 115, reward: 450 },
  { id: 'cp_mannarkkad', ml: 'മണ്ണാർക്കാട് ചുരം', en: 'Mannarkkad Gateway', x: -365, z: -325, reward: 450 }
];

export const SIDE_MISSIONS = [
  { id: 'side_auto', titleMl: 'ഓട്ടോ ഓട്ടം', titleEn: 'KSRTC Express Fare', target: { x: 110, z: 105 }, reward: 260, desc: 'Pick up a commuter from Sultanpet & rush them to KSRTC Bus Stand.' },
  { id: 'side_med', titleMl: 'ആശുപത്രി ഡെലിവറി', titleEn: 'Urgent Medical Run', target: { x: 88, z: -38 }, reward: 340, desc: 'Deliver emergency cold-pack medicines to District Hospital.' },
  { id: 'side_gap', titleMl: 'ചുരം റൺ', titleEn: 'NH-544 Kalmandapam Sprint', target: { x: 182, z: -22 }, reward: 380, desc: 'Test your ride down Stadium Bypass into Kalmandapam Junction.' }
];

// Extended 12-Chapter Crime Thriller (PRESERVING original Kaattinoppam plot, characters & arc!)
export const STORY_CHAPTERS = [
  {
    id: 0,
    chapterLabel: 'CHAPTER 1 / 12 • അധ്യായം 1',
    titleMl: 'ചായക്കടയിലെ പ്രഭാതം',
    titleEn: 'First Chai & The Missing Fund',
    objectiveMl: 'സുൽത്താൻപേട്ടയിലെ രാജന്റെ ചായക്കടയിൽ PalPay UPI വഴി ₹20 അടയ്ക്കൂ.',
    objectiveEn: "Walk to Rajan's Chayakkada (East of Fort) and pay ₹20 via PalPay UPI (U).",
    targetPos: { x: 50, z: 8 },
    triggerType: 'upi',
    triggerVpa: 'chayakkada@palpay',
    reward: 400,
    sms: { from: 'Rajan (ചായക്കട)', text: 'Demo UPI PIN is 1408. Scan & pay ₹20 at my counter for Ravi Chettan’s clue.' },
    introDialogue: [
      { avatar: 'അ', nameMl: 'അർജുൻ', nameEn: 'Arjun', ml: 'പാലക്കാട് വെയിൽ വീണ്ടും മുഖത്തടിച്ചു... പക്ഷേ അമ്മുമ്മയുടെ കത്തിലെ ഭയം എന്നെ ഉറങ്ങാൻ സമ്മതിക്കുന്നില്ല.', en: "Morning sunlight hits Sultanpet... yet Grandma's voice still haunts me." },
      { avatar: 'മീ', nameMl: 'മീര', nameEn: 'Meera', ml: 'അർജുൻ, ഇത് വെറും മോഷണമല്ല. വർഗീസിന്റെ സംഘം കൽപ്പാത്തി രഥവിളക്കും QR കണക്കും തട്ടിയെടുത്ത് രവി ചേട്ടനെ കുടുക്കുകയാണ്!', en: "Arjun, this isn't petty theft. Varghese's syndicate stole the Kalpathy Brass Lamp & QR ledger to frame Uncle Ravi Chettan!" },
      { avatar: 'രാ', nameMl: 'രാജൻ', nameEn: 'Rajan (Chai Master)', ml: 'ആദ്യം ഒരു ചായ എടുക്കൂ. PalPay വഴി ₹20 (PIN: 1408) അടച്ചാൽ രവി ചേട്ടന്റെ അവസാന സന്ദേശം ഞാൻ തരാം.', en: 'Pay ₹20 to chayakkada@palpay (Demo PIN: 1408) and I will pass you Ravi Chettan’s last drop note.' }
    ],
    completeDialogue: [
      { avatar: 'രാ', nameMl: 'രാജൻ', nameEn: 'Rajan', ml: 'രവി ചേട്ടന്റെ ബുള്ളറ്റും ഓട്ടോയും പുറത്തുണ്ട്. വേഗം വിക്ടോറിയ കോളേജ് പരിസരത്തെ പഴയ സുഹൃത്തിനെ കാണൂ!', en: "Soundbox confirmed! Grab the Royal Cruiser bike or Auto (F). Meet Meera's informant near Victoria College campus!" }
    ]
  },
  {
    id: 1,
    chapterLabel: 'CHAPTER 2 / 12 • അധ്യായം 2',
    titleMl: 'വിക്ടോറിയയിലെ സൂചന',
    titleEn: 'Shadows at Victoria College',
    objectiveMl: 'വിക്ടോറിയ കോളേജ് കവാടത്തിൽ എത്തി രഹസ്യ ഫോൺ രേഖ സ്വീകരിക്കൂ.',
    objectiveEn: 'Ride to Victoria College gate (North of Fort) to meet the campus informant.',
    targetPos: { x: -12, z: -78 },
    triggerType: 'reach',
    reward: 650,
    choice: {
      promptMl: 'വിവരം നൽകുന്നയാൾ ₹150 ചോദിക്കുന്നു — എന്ത് ചെയ്യും?',
      promptEn: 'The nervous informant demands ₹150 hush money via UPI. How do you handle it?',
      options: [
        { id: 'pay', label: 'Pay ₹150 via PalPay (Silent & clean)', cashDelta: -150, wantedDelta: 0, reply: 'Smart move — he hands over the exact Kalpathy mule QR screenshot cleanly.' },
        { id: 'bluff', label: 'Bluff using SI Nair’s name (Risk heat)', cashDelta: 0, wantedDelta: 1, reply: 'He panics and drops the note, alerting a patrol nearby (+1★ Wanted).' }
      ]
    },
    completeDialogue: [
      { avatar: 'മീ', nameMl: 'മീര', nameEn: 'Meera', ml: 'അതേ! വ്യാജ ട്രസ്റ്റ് അക്കൗണ്ട് കൽപ്പാത്തി അഗ്രഹാരത്തിലാണ് ലിങ്ക് ചെയ്തിരിക്കുന്നത്.', en: "Bingo! The mule QR account originates inside Kalpathy Heritage Village — go verify it right away." }
    ]
  },
  {
    id: 2,
    chapterLabel: 'CHAPTER 3 / 12 • അധ്യായം 3',
    titleMl: 'കൽപ്പാത്തിയിലെ രഹസ്യം',
    titleEn: 'The Kalpathy Ledger',
    objectiveMl: 'കൽപ്പാത്തി അഗ്രഹാരത്തിൽ എത്തി kalpathy.trust@palpay വഴി QR പരിശോധിക്കൂ (₹250).',
    objectiveEn: 'Reach Kalpathy Heritage Village & verify kalpathy.trust@palpay via UPI (₹250).',
    targetPos: { x: -35, z: -135 },
    triggerType: 'upi',
    triggerVpa: 'kalpathy.trust@palpay',
    reward: 900,
    sms: { from: 'Meera (മീര)', text: 'Verify kalpathy.trust@palpay — the server logs will leak the next drop at Olavakkode!' },
    completeDialogue: [
      { avatar: 'മീ', nameMl: 'മീര', nameEn: 'Meera', ml: '₹2,50,000 ഒലവക്കോട് റെയിൽവേ ജംഗ്ഷനിലൂടെയാണ് കടത്തിയത്!', en: '₹2,50,000 was routed through shell accounts passing right through Olavakkode Railway Station!' }
    ]
  },
  {
    id: 3,
    chapterLabel: 'CHAPTER 4 / 12 • അധ്യായം 4',
    titleMl: 'ഒലവക്കോട് ട്രാക്ക്',
    titleEn: 'Olavakkode Railway Trace',
    objectiveMl: 'NH-966 വഴി ഒലവക്കോട് റെയിൽവേ ജംഗ്ഷനിൽ എത്തി പാഴ്സൽ തടയൂ.',
    objectiveEn: 'Take NH-966 NW to Olavakkode Railway Junction to intercept the courier bag.',
    targetPos: { x: -155, z: -165 },
    triggerType: 'reach',
    reward: 1100,
    completeDialogue: [
      { avatar: 'ര', nameMl: 'രവി ചേട്ടൻ', nameEn: 'Ravi Chettan', ml: 'ആ ബാഗ് കൽമണ്ഡപത്തിലേക്ക് മാറ്റിക്കഴിഞ്ഞു! സ്റ്റേഡിയം ബൈപ്പാസ് വഴി വേഗം പിന്തുടരൂ.', en: 'The courier slipped east toward Stadium Bypass & Kalmandapam. Step on it!' }
    ]
  },
  {
    id: 4,
    chapterLabel: 'CHAPTER 5 / 12 • അധ്യായം 5',
    titleMl: 'സ്റ്റേഡിയം ബൈപ്പാസ്',
    titleEn: 'Stadium Bypass Fuel & Signal',
    objectiveMl: 'സ്റ്റേഡിയം ബൈപ്പാസിലെ പെട്രോൾ പമ്പിൽ എത്തൂ (ഇന്ധനം നിറയ്ക്കാം).',
    objectiveEn: 'Sweep through Stadium Bypass (East of Sultanpet) to spot the syndicate spotter car.',
    targetPos: { x: 112, z: 18 },
    triggerType: 'reach',
    reward: 850,
    completeDialogue: [
      { avatar: 'അ', nameMl: 'അർജുൻ', nameEn: 'Arjun', ml: 'കറുത്ത നമ്പർ പ്ലേറ്റ് ഉള്ള കാർ കൽമണ്ഡപം കടന്ന് ചന്ദ്രനഗറിലേക്കാണ് പോയത്.', en: 'Caught the getaway plate on my dashcam — racing east past Kalmandapam into Chandranagar!' }
    ]
  },
  {
    id: 5,
    chapterLabel: 'CHAPTER 6 / 12 • അധ്യായം 6',
    titleMl: 'കൽമണ്ഡപം പതിയിരിപ്പ്',
    titleEn: 'The Kalmandapam Ambush',
    objectiveMl: 'കൽമണ്ഡപം ജംഗ്ഷൻ കടന്ന് രേഖ സംരക്ഷിക്കൂ!',
    objectiveEn: 'Push through Kalmandapam Junction — watch for police patrols!',
    targetPos: { x: 182, z: -22 },
    triggerType: 'reach',
    reward: 1050,
    onCompleteWanted: 1,
    completeDialogue: [
      { avatar: 'വർ', nameMl: 'വർഗീസ് ("ചുരം")', nameEn: 'Varghese "Churam"', ml: 'നീ വളരെയധികം ചുഴിഞ്ഞുനോക്കുന്നു അർജുൻ. ചന്ദ്രനഗർ കടന്നാൽ നിനക്ക് തിരിച്ചു വരാൻ കഴിയില്ല!', en: "You're digging too deep, Arjun. Cross Chandranagar and you'll never drive out!" }
    ]
  },
  {
    id: 6,
    chapterLabel: 'CHAPTER 7 / 12 • അധ്യായം 7',
    titleMl: 'ചന്ദ്രനഗർ ഗോഡൗൺ',
    titleEn: 'Chandranagar Ledger Vault',
    objectiveMl: 'ചന്ദ്രനഗറിലെ ഒളിത്താവളത്തിൽ എത്തി വ്യാജ ഇൻവോയ്സ് പിടിച്ചെടുക്കൂ.',
    objectiveEn: 'Raid the Chandranagar warehouse lot along NH-544 to grab the fake invoices.',
    targetPos: { x: 265, z: -55 },
    triggerType: 'reach',
    reward: 1300,
    completeDialogue: [
      { avatar: 'സു', nameMl: 'സുരേഷ്', nameEn: 'Suresh (Mechanic)', ml: 'ആക്രമണത്തിൽ ആർക്കോ പരിക്കേറ്റു എന്ന് കേട്ടു — നേരെ ജില്ലാ ആശുപത്രിയിൽ പോയി രവി ചേട്ടനെ നോക്കൂ!', en: 'One of Varghese’s thugs clipped Ravi Chettan’s helper! Get to District Hospital immediately!' }
    ]
  },
  {
    id: 7,
    chapterLabel: 'CHAPTER 8 / 12 • അധ്യായം 8',
    titleMl: 'ജില്ലാ ആശുപത്രി',
    titleEn: 'District Hospital Witness',
    objectiveMl: 'ജില്ലാ ആശുപത്രിയിൽ എത്തി സാക്ഷിയുടെ മൊഴി വാങ്ങൂ.',
    objectiveEn: 'Rush back to District Hospital to secure the witness statement.',
    targetPos: { x: 88, z: -38 },
    triggerType: 'reach',
    reward: 1150,
    completeDialogue: [
      { avatar: 'നാ', nameMl: 'എസ്.ഐ നായർ', nameEn: 'SI Nair', ml: 'സത്യസന്ധമായി പറഞ്ഞാൽ ഞാൻ സഹായിക്കാം — രഹസ്യ ഫയൽ മലമ്പുഴ ഡാം റോഡിൽ വെച്ച് കൈമാറാം.', en: "Keep this quiet — our CCTV officer tucked the final reel near Malampuzha Dam Gardens. Go!" }
    ]
  },
  {
    id: 8,
    chapterLabel: 'CHAPTER 9 / 12 • അധ്യായം 9',
    titleMl: 'മലമ്പുഴ ഡാം റോഡ്',
    titleEn: 'Malampuzha Overlook',
    objectiveMl: 'മലമ്പുഴ ഡാം വ്യൂപോയിന്റിൽ എത്തി CCTV റീൽ കൈപ്പറ്റൂ.',
    objectiveEn: 'Head NE up Malampuzha Dam Road to collect the CCTV convoy reel.',
    targetPos: { x: 190, z: -290 },
    triggerType: 'reach',
    reward: 1500,
    onCompleteWanted: 2,
    completeDialogue: [
      { avatar: 'അ', nameMl: 'അർജുൻ', nameEn: 'Arjun', ml: 'കിട്ടി! വർഗീസിന്റെ ട്രക്ക് വാളയാർ ചുരം കടക്കാൻ ശ്രമിക്കുകയാണ് — വേഗം NH-544 എടുക്കൂ!', en: "Got it! Varghese's red truck is bolting east through Walayar Gap on NH-544 — intercept it!" }
    ]
  },
  {
    id: 9,
    chapterLabel: 'CHAPTER 10 / 12 • അധ്യായം 10',
    titleMl: 'വാളയാർ ചുരം',
    titleEn: 'Walayar NH-544 Intercept',
    objectiveMl: 'വാളയാർ ചെക്ക്പോസ്റ്റിൽ എത്തി ട്രക്ക് തടയൂ!',
    objectiveEn: 'Intercept the border convoy at Walayar Checkpost (Far East, NH-544).',
    targetPos: { x: 425, z: -55 },
    triggerType: 'reach',
    reward: 1900,
    onCompleteWanted: 3,
    choice: {
      promptMl: 'ട്രക്ക് നിർത്തി — രേഖകൾ ആർക്ക് കൈമാറും?',
      promptEn: 'You have the Brass Lamp proof! What is your move?',
      options: [
        { id: 'si_nair', label: 'Send copy straight to SI Nair (Safer chase)', cashDelta: 300, wantedDelta: -2, reply: 'SI Nair clears the barricades ahead & backs you up!' },
        { id: 'public', label: 'Broadcast live to Palakkad council (High heat!)', cashDelta: 800, wantedDelta: 1, reply: 'The whole district sees it! Bigger reward, heavier pursuit (+1★).' }
      ]
    },
    completeDialogue: [
      { avatar: 'വർ', nameMl: 'വർഗീസ് ("ചുരം")', nameEn: 'Varghese "Churam"', ml: 'ഒറ്റപ്പാലം ഭാരതപ്പുഴ പാലത്തിൽ വെച്ച് എല്ലാം അവസാനിക്കും!', en: "Wait till Ottapalam Bharathapuzha Bridge — it ends there!" }
    ]
  },
  {
    id: 10,
    chapterLabel: 'CHAPTER 11 / 12 • അധ്യായം 11',
    titleMl: 'ഭാരതപ്പുഴയിലെ ഓട്ടം',
    titleEn: 'Ottapalam River Showdown',
    objectiveMl: 'പടിഞ്ഞാറ് ഒറ്റപ്പാലം ഭാരതപ്പുഴ പാലത്തിൽ എത്തൂ (അല്ലെങ്കിൽ UPI ഇ-ചലാൻ അടയ്ക്കൂ).',
    objectiveEn: 'Cross Palakkad west to Ottapalam Bharathapuzha Bridge.',
    targetPos: { x: -425, z: 115 },
    triggerType: 'reach',
    reward: 2400,
    completeDialogue: [
      { avatar: 'നാ', nameMl: 'എസ്.ഐ നായർ', nameEn: 'SI Nair', ml: 'വർഗീസിനെ വളഞ്ഞുകഴിഞ്ഞു! കൽപ്പാത്തി ക്ഷേത്ര കവാടത്തിലേക്ക് മടങ്ങൂ — രഥോത്സവം തുടങ്ങാം!', en: 'Varghese is surrounded and arrested! Return to Kalpathy Temple Gate for the Ratholsavam finale!' }
    ]
  },
  {
    id: 11,
    chapterLabel: 'CHAPTER 12 / 12 • അധ്യായം 12',
    titleMl: 'രഥോത്സവത്തിന്റെ വെളിച്ചം',
    titleEn: 'Light of the Ratholsavam',
    objectiveMl: 'കൽപ്പാത്തി ക്ഷേത്ര കവാടത്തിൽ എത്തി നാടിനെ ഒന്നിപ്പിക്കൂ!',
    objectiveEn: 'Deliver the Brass Lamp & ledger to Kalpathy Heritage Village.',
    targetPos: { x: -35, z: -135 },
    triggerType: 'reach',
    reward: 5000,
    onCompleteWanted: 0,
    onCompleteFestival: true,
    completeDialogue: [
      { avatar: 'ര', nameMl: 'രവി ചേട്ടൻ', nameEn: 'Ravi Chettan', ml: 'പാലക്കാട് കാറ്റിനൊപ്പം കൽപ്പാത്തി വീണ്ടും പ്രകാശിച്ചു! നിനക്കൊരായിരം നന്ദി മോനെ!', en: 'Kalpathy glows once again with the Palakkad Gap wind! ₹5,000 community reward credited to your PalPay Soundbox!' }
    ]
  }
];
