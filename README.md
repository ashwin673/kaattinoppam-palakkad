# കാറ്റിനൊപ്പം • Kaattinoppam — Palakkad Open World Crime Thriller

**[▶️ Play Online in Chrome](https://ashwin673.github.io/kaattinoppam-palakkad/)**

[![Play Live](https://img.shields.io/badge/Play%20Live-GitHub%20Pages-0f766e?style=for-the-badge)](https://ashwin673.github.io/kaattinoppam-palakkad/)

A 3D open-world crime thriller set across **Palakkad, Kerala**, built with **Three.js / WebGL + Vite** (no download or external engine plugin required). Preserves and upgrades the original **കൽപ്പാത്തിയുടെ വെളിച്ചം (*Kaattinoppam*)** storyline into a **5-Act, 12-chapter thriller** with a **cinematic opening cutscene**, **24 real-world-inspired Palakkad hubs (~2,100 × 1,940 world units)**, **24-hour dynamic daylight/night + shop schedules**, **weather & thunderstorms**, **realistic crash physics & VFX**, **police e-Challan enforcement**, **4-tab PalPay UPI smartphone**, **First-Person & Third-Person cameras**, and **persistent browser saves**.

## Implemented Systems

- **Cinematic Opening Cutscene (`src/cutscene.js`):** 5-shot letterboxed intro sequence starting from a black screen with ambient Palakkad reveal over the Fort & Western Ghats, tracking down Sultanpet street, introducing **Arjun**, **Meera** and **Rajan** with bilingual Malayalam + English subtitles, optional Web Speech voice acting, subtle head-nod lip-sync, and seamless handoff to gameplay (`Esc` / `Space` / `Enter` or **Skip** button).
- **5-Act, 12-Chapter Crime Thriller (*Kaattinoppam*):** Preserves Arjun, Meera, Rajan, Ravi Chettan, Suresh, SI Nair & Varghese "Churam" structured across **ACT I (ആരംഭം)** → **ACT II (വികാസം)** → **ACT III (സംഘർഷം)** → **ACT IV (ഉച്ഛകോടി)** → **ACT V (സമാപനം)** — with branching choices (real cash/wanted consequences), story SMS, and **3 replayable side missions**.
- **Huge 24-Hub Palakkad Map (`2,100 × 1,940` units, `P` Detailed GPS Map):** Features **9 distinct regional Kerala architectural styles** so buildings change naturally as you drive between **Victoria College** (red-brick heritage campus + clocktower), **Kalpathy** (terraced Agraharam row houses w/ `thinnai` verandas & Gopuram), **Olavakkode** (cream+maroon railway station, canopy & water tower), **Kalmandapam/Chandranagar** (multi-storey glass commercial blocks + Sintex tanks), **Karunakaran Colony** (pastel villas w/ alternating flat/sloped roofs & compound walls), **Kollengode** (ivory-gold Nalukettu palace), **Ottapalam/Chittur** (Malabar *tharavad* mansions), **Walayar/Alathur** (NH-544 highway sheds & dhabas), and **Mannarkkad** (green-roof hill houses). Detailed map includes Western Ghats & paddy plain contours, urban grid blocks, railway sleepers, highway shields (`NH-544`, `NH-966`, `Bypass`, `Dam Rd`), **12 numbered checkpoint diamonds (`CP 1–12` w/ `✓`)**, **Where To Go Next** banner with compass direction & distance, and directional chevrons along the GPS route!
- **Stability & Performance Fixes:** Fixed `PMREMGenerator` render-target VRAM leak on day/night swaps, deduplicated shopfront canvas textures, reduced foreground `PointLight` count (`5 → 2`, disabled automatically on `Low`/`Med`), removed overlapping legacy landmarks/inner mountain wall, added `webglcontextlost`/`webglcontextrestored` & WebGL init fallback banner, replaced brittle outfit mesh traversal with direct `shirtMat` ref, replaced empty `catch {}` blocks, and added `ensureOutsideColliders` on save load and vehicle exit.
- **Automatic Live Time-of-Day & Realistic Rain (`G`):** Syncs to your **real local device clock (`LIVE` badge)** with optional **Fast 24h Cycle (Demo)** and manual presets. Replaced bright white rain streaks with **subtle 2-layer wind-driven droplets + mist**, **wet asphalt gloss & reflections**, **moving-vehicle water splashes**, subtle **rain sound bed**, and thunder/lightning — plus softened bloom (`0.14`) and toned-down streetlights.
- **Realistic Vehicle Handling & Solid Collisions:** Separate tuned physics for **Auto-Rickshaw**, **Scooter**, **Royal Cruiser bike**, **Ambassador Car**, **Aanavandi Bus**, **Cargo Truck**, and **Police Jeep** — with progressive acceleration curves, dedicated braking vs reverse, **smooth speed-sensitive steering**, **motorcycle leaning**, and **solid circular collision** on the **Sultanpet Roundabout island** plus major landmarks.
- **Fixed Police Enforcement & AI (`src/police.js`):** Explicit consistent speed limits per vehicle & zone (`Auto: 42/58`, `Scooter: 45/62`, `Bike: 50/75`, `Car: 50/80`, `Bus/Truck: 40/60 km/h`), **sustained-overspeed hysteresis** (no duplicate spam tickets), **12s police-collision cooldown**, and a **single-unit state machine** (`patrol → approach → ticket/resolve → return_patrol`) with roundabout avoidance & safe `8.5–9.5m` standoff instead of ramming motorcycles.
- **Populated Landmarks & Interactive NPCs (`src/npcs.js`):** Completed **Palakkad Fort interior** (walkways, museum pavilion, benches, plaque, tourists), **Kalpathy Agraharam** residents, and **Malampuzha Dam Gardens** (lawns, circular fountain, benches, viewing deck, flowerbeds). Press **`F`** near any of **69 distance-streamed NPCs** across **8 Kerala roles** (shopkeepers, auto drivers, students, tourists, residents, elders, vendors, police) for contextual **Malayalam + English dialogues** covering directions, lore, rules & story hints.
- **Malayalam-Aware Audio (`src/audio.js`):** Detects genuine **`ml-IN`/`ml`** browser voices with distinct character pitch/rate profiles (Arjun, Meera, Rajan, Ravi Chettan, SI Nair, Varghese). **Never feeds Malayalam script to an English voice** — falls back cleanly to English speech + full Malayalam subtitles when no `ml-IN` voice is installed on the device.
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
