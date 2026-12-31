// Contextual Palakkad NPC Roles & Bilingual Interactive Dialogues
// Supports directions, landmark lore, local events, storyline clues & services!

export const NPC_PROFILES = {
  shopkeeper: {
    roleMl: 'കടക്കാരൻ', roleEn: 'Shopkeeper',
    avatar: 'ക',
    options: [
      {
        label: 'Ask for directions (വഴി ചോദിക്കാം)',
        ml: 'നേരെ വടക്കോട്ട് പോയാൽ വിക്ടോറിയ കോളേജും കൽപ്പാത്തിയും. കിഴക്ക് NH-544 വാളയാറിലേക്ക് പോകുന്നു.',
        en: 'Head north past the roundabout for Victoria College and Kalpathy. Take NH-544 east toward Kanjikode and Walayar.'
      },
      {
        label: 'Ask about town news (നാട്ടിലെ വാർത്ത)',
        ml: 'ഇന്നലെ രാത്രി കൽപ്പാത്തിയിലെ രഥവിളക്ക് കാണാതായതായി കേട്ടു. പോലീസ് ചുറ്റും പരിശോധിക്കുന്നുണ്ട്.',
        en: "Heard the Kalpathy temple's brass lamp vanished last night. Town police patrols are checking vehicles closely."
      }
    ]
  },
  auto_driver: {
    roleMl: 'ഓട്ടോ ചേട്ടൻ', roleEn: 'Auto Driver',
    avatar: 'ഓ',
    options: [
      {
        label: 'Speed limit tip (പോലീസ് നിയമം)',
        ml: 'മോനെ, ടൗണിൽ 42-നും മുകളിൽ ഓട്ടോ ഓടിക്കരുത്! സുൽത്താൻപേട്ട സിഗ്നലിൽ ചുവപ്പാണെങ്കിൽ നിർത്തണം.',
        en: "Careful boss — keep your auto under 42 km/h in town! And stop at red lights at Sultanpet Signal or you'll get an e-Challan."
      },
      {
        label: 'Ask about Ravi Chettan (രവി ചേട്ടൻ)',
        ml: 'രവി ചേട്ടൻ എല്ലാവർക്കും നന്മ ചെയ്യുന്നയാളാ. വർഗീസ് ആരെയോ കള്ളക്കേസിൽ കുടുക്കുകയാണെന്ന് സ്റ്റാൻഡിൽ സംസാരമുണ്ട്.',
        en: "Ravi Chettan is an honest man. Word around KSRTC stand is Varghese 'Churam' set him up."
      }
    ]
  },
  student: {
    roleMl: 'കോളേജ് വിദ്യാർത്ഥി', roleEn: 'College Student',
    avatar: 'വി',
    options: [
      {
        label: 'About Victoria College (കോളേജ്)',
        ml: '1888-ൽ തുടങ്ങിയ പാലക്കാടിന്റെ അഭിമാനമാണ് വിക്ടോറിയ കോളേജ്! മീര ചേച്ചിയുടെ സുഹൃത്ത് ഗേറ്റിനടുത്ത് കാത്തുനിൽക്കുന്നുണ്ടാകും.',
        en: "Victoria College dates back to 1888! Meera's campus contact usually waits near the red-brick main gate."
      },
      {
        label: 'Weather & Gap wind (കാലാവസ്ഥ)',
        ml: 'മഴ വന്നാൽ റോഡ് വഴുക്കും, ബ്രേക്ക് പിടിക്കുമ്പോൾ ശ്രദ്ധിക്കണം. മലമ്പുഴയിൽ മൂടൽമഞ്ഞ് കാണാൻ സൂപ്പറാണ്!',
        en: 'Roads get slick when monsoon rain hits — brake early! Malampuzha dam looks incredible in light mist.'
      }
    ]
  },
  tourist: {
    roleMl: 'സഞ്ചാരി', roleEn: 'Tourist',
    avatar: 'സ',
    options: [
      {
        label: 'About Palakkad Fort (കോട്ട)',
        ml: 'ടിപ്പുവിന്റെ കോട്ടയുടെ അകത്തെ മുറ്റവും കിടങ്ങും വളരെ ഭംഗിയുണ്ട്! കോട്ടയ്ക്കു ചുറ്റും നടക്കാൻ നല്ല സുഖമാണ്.',
        en: "Tipu's Fort interior courtyard, stone ramparts and reflective moat are stunning! Walk straight across the east bridge to explore inside."
      },
      {
        label: 'Ask best viewpoint (കാണേണ്ട സ്ഥലം)',
        ml: 'വൈകുന്നേരം മലമ്പുഴ ഡാം ഗാർഡനിലേക്കോ കൊല്ലങ്കോട് വയൽപ്പാതയിലേക്കോ ഒന്നു പോയി നോക്കൂ!',
        en: 'Drive up to Malampuzha Dam Gardens or Kollengode paddy plains at golden hour!'
      }
    ]
  },
  resident: {
    roleMl: 'കൽപ്പാത്തി നിവാസി', roleEn: 'Kalpathy Resident',
    avatar: 'നി',
    options: [
      {
        label: 'About Ratholsavam (രഥോത്സവം)',
        ml: 'നവംബറിലെ രഥോത്സവത്തിന് ഈ തെരുവെല്ലാം വിളക്കുകൾ കൊണ്ട് തിളങ്ങും. കൽപ്പാത്തി അഗ്രഹാരത്തിന്റെ പാരമ്പര്യം അത്രയ്ക്കും വലുതാണ്.',
        en: 'During Ratholsavam, this entire Agraharam street glows with lamps and chariot processions.'
      },
      {
        label: 'Story clue (സൂചന)',
        ml: 'ഇന്നലെ രാത്രി ഒരു കറുത്ത കാർ ഒലവക്കോട് റെയിൽവേ സ്റ്റേഷൻ വഴി പോകുന്നത് ഞാൻ കണ്ടു.',
        en: 'I saw a dark sedan speeding out past the heritage houses toward Olavakkode Railway Junction last night.'
      }
    ]
  },
  elderly: {
    roleMl: 'കാരണവർ', roleEn: 'Elder',
    avatar: 'കാ',
    options: [
      {
        label: 'Local history (പാലക്കാട് ചരിത്രം)',
        ml: 'പശ്ചിമഘട്ടത്തിലെ പാലക്കാട് ചുരത്തിലൂടെ വീശുന്ന ഈ കാറ്റാണ് ഈ നാടിനെ വ്യത്യസ്തമാക്കുന്നത്.',
        en: 'The wind pouring through the Palakkad Gap in the Western Ghats has shaped our farms, forts, and festivals for centuries.'
      },
      {
        label: 'Advice (ഉപദേശം)',
        ml: 'സത്യത്തിനു വേണ്ടി നിൽക്കുന്നവർക്ക് ഈ നാട് എപ്പോഴും കൂടെയുണ്ടാകും, മോനെ.',
        en: 'Stand by the truth and Palakkad will stand behind you, son.'
      }
    ]
  },
  vendor: {
    roleMl: 'കച്ചവടക്കാരൻ', roleEn: 'Street Vendor',
    avatar: 'വ',
    options: [
      {
        label: 'Buy chai/snack via PalPay (₹20)',
        ml: 'ചൂടുള്ള പഴംപൊരിയും ചായയും റെഡിയാ! U അമർത്തി PalPay വഴി ₹20 അടച്ചാൽ മതി.',
        en: 'Hot pazhampori and tea ready! Open Phone (U) to pay ₹20 via PalPay UPI for +40 HP.'
      },
      {
        label: 'Ask about bus timings (ബസ് സമയം)',
        ml: 'തെക്കുകിഴക്ക് KSRTC സ്റ്റാൻഡിൽ നിന്ന് ചിറ്റൂർക്കും കൊല്ലങ്കോട്ടേക്കും മലമ്പുഴയ്ക്കും എപ്പോഴും ബസുണ്ട്.',
        en: 'KSRTC Super Fast buses leave regularly from the stand SE of the roundabout to Chittur, Kollengode & Malampuzha.'
      }
    ]
  },
  police: {
    roleMl: 'ട്രാഫിക് പോലീസ്', roleEn: 'Traffic Police',
    avatar: 'പോ',
    options: [
      {
        label: 'Ask about rules (ചലാൻ വിവരം)',
        ml: 'ടൗണിൽ 50 km/h (ഓട്ടോയ്ക്ക് 42) ആണ് പരിധി. ചലാൻ ഉണ്ടെങ്കിൽ U അമർത്തി ഫോണിൽ അടയ്ക്കാം.',
        en: 'Town speed limit is 50 km/h for cars/bikes (42 for autos). You can settle any e-Challans cleanly inside your Phone (U).'
      },
      {
        label: 'Ask about SI Nair (എസ്.ഐ നായർ)',
        ml: 'കോട്ടയ്ക്ക് പടിഞ്ഞാറുള്ള പോലീസ് സ്റ്റേഷനിൽ നിന്ന് SI നായർ നിങ്ങളുടെ അന്വേഷണം ശ്രദ്ധിക്കുന്നുണ്ട്.',
        en: 'SI Nair at Town Police Station (west of the Fort) is tracking Varghese’s highway convoy.'
      }
    ]
  }
};

export const ROLE_ORDER = ['shopkeeper', 'auto_driver', 'student', 'tourist', 'resident', 'elderly', 'vendor', 'police'];

export function getNpcDialogue(npc) {
  const key = npc?.role || 'resident';
  return NPC_PROFILES[key] || NPC_PROFILES.resident;
}
