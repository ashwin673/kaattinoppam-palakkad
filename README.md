# കാറ്റിനൊപ്പം • Kaattinoppam — Palakkad Open World Crime Thriller

**[▶️ Play Online in Chrome](https://ashwin673.github.io/kaattinoppam-palakkad/)**

[![Play Live](https://img.shields.io/badge/Play%20Live-GitHub%20Pages-0f766e?style=for-the-badge)](https://ashwin673.github.io/kaattinoppam-palakkad/)

A 3D open-world crime thriller set across **Palakkad, Kerala**, built with **Three.js / WebGL + Vite** (no download or external engine plugin required). Preserves and upgrades the original **കൽപ്പാത്തിയുടെ വെളിച്ചം (*Kaattinoppam*)** storyline into a **5-Act, 12-chapter thriller** with a **cinematic opening cutscene**, **24 real-world-inspired Palakkad hubs (~2,100 × 1,940 world units)**, **24-hour dynamic daylight/night + shop schedules**, **weather & thunderstorms**, **realistic crash physics & VFX**, **police e-Challan enforcement**, **4-tab PalPay UPI smartphone**, **First-Person & Third-Person cameras**, and **persistent browser saves**.

## Implemented Systems

- **Cinematic Opening Cutscene (`src/cutscene.js`):** 5-shot letterboxed intro sequence starting from a black screen with ambient Palakkad reveal over the Fort & Western Ghats, tracking down Sultanpet street, introducing **Arjun**, **Meera** and **Rajan** with bilingual Malayalam + English subtitles, optional Web Speech voice acting, subtle head-nod lip-sync, and seamless handoff to gameplay (`Esc` / `Space` / `Enter` or **Skip** button).
- **5-Act, 12-Chapter Crime Thriller (*Kaattinoppam*):** Preserves Arjun, Meera, Rajan, Ravi Chettan, Suresh, SI Nair & Varghese "Churam" structured across **ACT I (ആരംഭം)** → **ACT II (വികാസം)** → **ACT III (സംഘർഷം)** → **ACT IV (ഉച്ഛകോടി)** → **ACT V (സമാപനം)** — with branching choices (real cash/wanted consequences), story SMS, and **3 replayable side missions**.
- **Huge 24-Hub Palakkad Map (`2,100 × 1,940` units, `P` Detailed GPS Map):** Features **9 distinct regional Kerala architectural styles** so buildings change naturally as you drive between **Victoria College** (red-brick heritage campus + clocktower), **Kalpathy** (terraced Agraharam row houses w/ `thinnai` verandas & Gopuram), **Olavakkode** (cream+maroon railway station, canopy & water tower), **Kalmandapam/Chandranagar** (multi-storey glass commercial blocks + Sintex tanks), **Karunakaran Colony** (pastel villas w/ alternating flat/sloped roofs & compound walls), **Kollengode** (ivory-gold Nalukettu palace), **Ottapalam/Chittur** (Malabar *tharavad* mansions), **Walayar/Alathur** (NH-544 highway sheds & dhabas), and **Mannarkkad** (green-roof hill houses). Detailed map includes Western Ghats & paddy plain contours, urban grid blocks, railway sleepers, highway shields (`NH-544`, `NH-966`, `Bypass`, `Dam Rd`), **12 numbered checkpoint diamonds (`CP 1–12` w/ `✓`)**, **Where To Go Next** banner with compass direction & distance, and directional chevrons along the GPS route!
- **Stability & Performance Fixes:** Fixed `PMREMGenerator` render-target VRAM leak on day/night swaps, deduplicated shopfront canvas textures, reduced foreground `PointLight` count (`5 → 2`, disabled automatically on `Low`/`Med`), removed overlapping legacy landmarks/inner mountain wall, added `webglcontextlost`/`webglcontextrestored` & WebGL init fallback banner, replaced brittle outfit mesh traversal with direct `shirtMat` ref, replaced empty `catch {}` blocks, and added `ensureOutsideColliders` on save load and vehicle exit.
- **Automatic Live Time-of-Day & Weather (`G`):** Automatically syncs to your **real local device clock (`LIVE` badge)** so morning/afternoon/evening/night match the actual time of day automatically — with optional toggles for **Fast 24h Cycle (Demo)** or manual time presets (`Dawn / Morning / Noon / Golden / Dusk / Night`), plus streetlights at night, late-night shop closing dimming (`23:00–05:30`), and dynamic **Clear / Fog / Rain / Thunderstorm** weather.
- **Vehicles, Scooter, Indicators & Crash VFX:** Auto-Rickshaw, Royal Cruiser bike, **drivable City Scooter (`KL-09-S-2218`)**, Ambassador Classic, KSRTC Aanavandi Bus, Indian Cargo Truck (`ലോറി`), and Kerala Police Jeep — with **amber left/right turn indicators** (auto on steer or `Z`/`X` toggle), mass-weighted crashes, sparks/debris/smoke, engine damage smoke (<50% HP), suspension pitch/roll, gear shifts, drift skid marks, fuel consumption, and camera shake.
- **Police Traffic Enforcement & e-Challan (`src/police.js`):** Live overspeeding, red-signal violation at Sultanpet Junction, accident/police-collision reporting, structured challan cards payable via **PalPay UPI**.
- **PalPay UPI Smartphone (`U` / `Tab`) & Interactive World:** Simulated payments (Demo PIN **`1408`**, strictly fictional in-game currency) across **4 live tabs**: `UPI`, `Challans`, `SMS`, and `Ledger` — plus Cash vs Bank balances, ATM withdraw/deposit, Petrol Pumps, District Hospital, Shopping Complex, and Safehouse (save & outfit swap).
- **Camera Modes (`C`):** Third-Person Chase, Wide Third-Person, and **First-Person Cockpit** driving/walking view.
- **Adaptive Quality & Controls:** `Auto / Ultra / High / Med / Low` presets in `G` (pixel ratio, shadows, bloom, foreground PointLights), keyboard controls + mobile touch buttons.

## Controls

| Key | Action |
| :--- | :--- |
| `WASD` / Arrows | Walk or Drive |
| `F` / `E` | Enter/Exit vehicle, Use ATM / Safehouse / Shop / Pump / Hospital / Police HQ |
| `Z` / `X` | Toggle Left / Right Turn Indicator (also auto-blinks on steer) |
| `C` | Switch Camera (`3rd Person` → `Wide` → `1st Person`) |
| `P` | Open Full **Palakkad District GPS Map** (24 Hubs, Legend, Pins, Side Missions) |
| `U` / `Tab` | Open **Smartphone / PalPay UPI** (Demo PIN: **`1408`**) |
| `G` | Open **24h Time, Weather & Graphics (`Auto/Ultra/High/Med/Low`)** |
| `Esc` | Pause / Save Menu (or Skip Cutscene) |
| `Shift` / `Space` / `H` / `M` | Boost / Drift / Horn / Mute |

## Run & Build Locally

```bash
npm install
npm run dev      # Local dev server
npm run build    # Production bundle in ./dist
npm run preview  # Preview built app at http://localhost:4173
```

If updating from a previous version in Chrome, press **`Ctrl+Shift+R`** (`Cmd+Shift+R` on macOS) for a hard refresh.

*(Note: This is a browser-based WebGL / Three.js game using procedural geometry and PBR canvas textures — it is not Unreal Engine 5 Lumen/Nanite.)*
