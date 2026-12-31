# കാറ്റിനൊപ്പം • Kaattinoppam — Palakkad Open World Crime Thriller

**[▶️ Play Online in Chrome](https://ashwin673.github.io/kaattinoppam-palakkad/)**

[![Play Live](https://img.shields.io/badge/Play%20Live-GitHub%20Pages-0f766e?style=for-the-badge)](https://ashwin673.github.io/kaattinoppam-palakkad/)

A 3D open-world crime thriller set across **Palakkad, Kerala**, built with **Three.js / WebGL + Vite** (no download or external engine plugin required). Preserves and expands the original **കൽപ്പാത്തിയുടെ വെളിച്ചം (*Kaattinoppam*)** storyline into a **12-chapter thriller** with branching choices, **19 real-world-inspired Palakkad hubs**, **24-hour dynamic daylight/night**, **weather & thunderstorms**, **realistic crash physics & VFX**, **police e-Challan enforcement**, **4-tab PalPay UPI smartphone**, **First-Person & Third-Person cameras**, and **persistent browser saves**.

## Implemented Systems

- **12-Chapter Crime Thriller (*Kaattinoppam*):** Preserves Arjun, Meera, Rajan, Ravi Chettan, Suresh, SI Nair & Varghese "Churam", expanded across Victoria College, Kalpathy, Olavakkode Railway, Stadium Bypass, Kalmandapam, Chandranagar, District Hospital, Malampuzha Dam, Walayar NH-544 & Ottapalam Bharathapuzha — with **branching choices** (real cash/wanted consequences), **story SMS**, and **3 replayable side missions**.
- **19 Real Palakkad Hubs & Landmarks (`P` Full Map):** Palakkad Fort, Sultanpet, Victoria College, Stadium Bypass, Kalmandapam, Chandranagar, District Hospital, KSRTC Stand, Kalpathy, Olavakkode Railway Station (tracks + train coaches), Suresh Workshop/Garage, Safehouse Villa, Malampuzha Dam, Walayar Checkpost, Chittur, Kollengode, Alathur, Ottapalam (Bharathapuzha bridge), and Mannarkkad — with **10 bonus checkpoint rings** (`₹150–₹500`) & spatial distance chunk streaming.
- **24-Hour Day/Night Cycle & Weather (`G`):** Opens in bright **`09:30 AM` morning daylight** with drifting sunlit cumulus clouds and ticks continuously through Dawn, Morning, Noon, Golden Hour, Blue-Hour Dusk & Night. Dynamic **Clear / Fog / Rain / Thunderstorm** weather with player-centered rain streaks, lightning flashes, and thunder audio.
- **Vehicle Physics & Crash VFX:** Auto-Rickshaw, Royal Cruiser bike, Ambassador Classic, KSRTC Aanavandi Bus, **Indian Cargo Truck (`ലോറി`)**, and Kerala Police Jeep — with **mass-weighted vehicle-vs-vehicle crashes**, **wall impact sparks/debris/smoke**, **engine damage smoke** (<50% HP), **suspension pitch/roll**, **gear shifts**, **drift tire smoke & skid marks**, **fuel consumption**, **damage-scaled handling**, and **camera shake**.
- **Police Traffic Enforcement & e-Challan (`src/police.js`):** Live overspeeding detection, red-signal violation detection at Sultanpet Junction, accident/police-collision reporting, structured challan cards (violation, location, `KL-09` plate, fine, timestamp, status), payable directly via **PalPay UPI**.
- **PalPay UPI Smartphone (`U` / `Tab`) & Interactive World:** Simulated digital payments (Demo PIN **`1408`**, strictly fictional in-game currency) across **4 live tabs**: `UPI` (QR + shops/fuel/hospital/garage/toll), `Challans`, `SMS`, and `Ledger` — plus **Cash vs Bank balances**, **ATM withdraw/deposit**, **Petrol Pumps**, **District Hospital**, and **Safehouse** (manual save & outfit swap: Casual Teal, Kasavu Cream, Night Slate).
- **Camera Modes (`C`):** Third-Person Chase, Wide Third-Person, and **First-Person Cockpit** driving/walking view.
- **Persistent Save System (`src/save.js`):** Automatic checkpoint saves + manual Safehouse/Pause (`Esc`) saves stored in `localStorage` (`Continue Saved Game` on title screen).
- **Adaptive Quality & Controls:** `Auto / High / Med / Low` scaling in `G`, dynamic resolution pixel ratio, keyboard controls + mobile touch buttons.

## Controls

| Key | Action |
| :--- | :--- |
| `WASD` / Arrows | Walk or Drive |
| `F` / `E` | Enter/Exit vehicle, Use ATM / Safehouse / Shop / Pump / Hospital |
| `C` | Switch Camera (`3rd Person` → `Wide` → `1st Person`) |
| `P` | Open Full **Palakkad District GPS Map** (Fast Travel, Pins, Side Missions) |
| `U` / `Tab` | Open **Smartphone / PalPay UPI** (Demo PIN: **`1408`**) |
| `G` | Open **24h Time, Weather & Graphics** |
| `Esc` | Pause / Save Menu |
| `Shift` / `Space` / `H` / `M` | Boost / Drift / Horn / Mute |

## Run Locally

```bash
npm install
npm run dev
```

*(Note: This is a browser-based WebGL/Three.js game using procedural geometry and PBR canvas textures — it is not Unreal Engine 5.)*
