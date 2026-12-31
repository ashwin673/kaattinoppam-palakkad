// Persistent browser Save & Progression System (localStorage)
const SAVE_KEY = 'kaattinoppam_palakkad_save_v2';

export function getDefaultSave() {
  return {
    version: 2,
    savedAt: null,
    timeOfDay: 9.5, // Bright 09:30 AM morning daylight
    weather: 'clear',
    cash: 650,
    bank: 1250,
    hp: 100,
    fuel: 100,
    chapterIdx: 0,
    choices: {},
    bonusCollected: [],
    sideCompleted: 0,
    outfit: 'casual',
    inventory: [
      { id: 'chai_pack', name: 'Hot Chai & Pazhampori', qty: 1, heal: 35 },
      { id: 'lamp_note', name: 'Grandma’s Letter', qty: 1, quest: true }
    ],
    challans: [],
    messages: [
      {
        id: 'm1',
        from: 'Meera (മീര)',
        time: '09:12 AM',
        text: 'Arjun, meet me near Rajan’s Chayakkada in Sultanpet. The Kalpathy Brass Lamp & QR ledger are missing!'
      },
      {
        id: 'm2',
        from: 'Ravi Chettan (രവി ചേട്ടൻ)',
        time: '09:18 AM',
        text: 'Left my Auto near the Fort road. Don’t trust Varghese’s boys near Stadium Bypass.'
      }
    ],
    pos: { x: 45.6, y: 0.08, z: 18 },
    heading: Math.PI,
    vehicleType: null,
    txCount: 0,
    settings: {
      quality: 'auto',
      autoTime: true,
      bloom: true,
      volumetrics: true,
      reflections: true,
      grading: true
    }
  };
}

export function loadGameSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return { ...getDefaultSave(), ...parsed, settings: { ...getDefaultSave().settings, ...(parsed.settings || {}) } };
  } catch {
    return null;
  }
}

export function writeGameSave(payload) {
  try {
    const data = { ...payload, version: 2, savedAt: new Date().toISOString() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearGameSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch {}
}
