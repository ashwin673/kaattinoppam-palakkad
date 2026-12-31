# കാറ്റിനൊപ്പം • Kaattinoppam — Palakkad Chronicles

**[▶️ Play Online in Chrome](https://ashwin673.github.io/kaattinoppam-palakkad/)**

[![Play Live](https://img.shields.io/badge/Play%20Live-GitHub%20Pages-0f766e?style=for-the-badge)](https://ashwin673.github.io/kaattinoppam-palakkad/)

An open-world 3D GTA-style browser game set across the entire **Palakkad district, Kerala** — built with Three.js, a live 24-hour dynamic day/night cycle, procedural PBR maps, hardware instancing, Fresnel reflections, emissive bloom, volumetric light cones, ACES Filmic color grading, **Malayalam + English** signage/dialogue, and an interactive **PalPay UPI** payment system & soundbox.

## Playable Map (Google-Maps-Inspired Palakkad District)

Press **`P`** (or click the minimap) to open the full interactive GPS map with click-to-pin waypoints and Fast Travel across all **13 towns & landmarks**:

- **Center:** Palakkad Fort (`പാലക്കാട് കോട്ട`) & moat, Sultanpet / Rajan's Chayakkada (`സുൽത്താൻപേട്ട`)
- **North / NE:** Kalpathy Heritage Village (`കൽപ്പാത്തി`), Suresh Workshop, Malampuzha Dam & Reservoir (`മലമ്പുഴ ഡാം`)
- **NW:** Olavakkode Railway Jn (`ഒലവക്കോട്`), Mannarkkad Gateway (`മണ്ണാർക്കാട്`, NH-966)
- **East:** Walayar Checkpost & Gap (`വാളയാർ`, NH-544)
- **SE:** KSRTC & Stadium Stand, Chittur (`ചിറ്റൂർ`), Kollengode Palace & Paddy Plains (`കൊല്ലങ്കോട്`)
- **SW / West:** Alathur Bypass (`ആലത്തൂർ`, NH-544), Ottapalam & Bharathapuzha River (`ഒറ്റപ്പാലം • ഭാരതപ്പുഴ`)

Plus **8 glowing bonus checkpoint rings** across Palakkad (`₹150–₹500` instant PalPay Soundbox credits) and visible seated riders/drivers on the Royal Cruiser bike, Auto-Rickshaw, Ambassador, KSRTC Aanavandi bus, and Police Jeep.

## Storyline: കൽപ്പാത്തിയുടെ വെളിച്ചം (*The Light of Kalpathy*)

You play as **Arjun (`അർജുൻ`)**, a sound engineer returning home to Palakkad for the annual **Kalpathy Ratholsavam**. When the Palakkad Gap winds surge, the temple's sacred **Brass Lamp & Festival QR Ledger** vanish — and local syndicate fixer **Varghese "Churam"** frames your uncle, **Ravi Chettan (`രവി ചേട്ടൻ`)**, the town's veteran auto driver.

1. **Chapter 1 — `ചായക്കടയിലെ പ്രഭാതം` (First Chai & The Missing Fund):** Pay `₹20` at Rajan's Chayakkada (`chayakkada@palpay`, Demo PIN: **`1408`**) to trigger the Soundbox chime and uncover the first clue.
2. **Chapter 2 — `കൽപ്പാത്തിയിലെ രഹസ്യം` (The Kalpathy Ledger):** Ride north to **Kalpathy Heritage Village** and verify `kalpathy.trust@palpay` (`₹250`).
3. **Chapter 3 — `ഒലവക്കോട് ജംഗ്ഷൻ` (Olavakkode Railway Trace):** Follow NH-966 NW to **Olavakkode Railway Junction**.
4. **Chapter 4 — `മലമ്പുഴ ഡാം റോഡ്` (Malampuzha Overlook):** Head NE to **Malampuzha Dam & Gardens** to grab the CCTV plate.
5. **Chapter 5 — `വാളയാർ ചുരം` (Walayar NH-544 Intercept):** Race east along NH-544 to **Walayar Checkpost** to intercept the border convoy.
6. **Chapter 6 — `ഭാരതപ്പുഴയിലെ ഓട്ടം` (Ottapalam River Escape):** Outrun the **Kerala Police** west to **Ottapalam Bharathapuzha Bridge** (or clear the e-Challan via UPI).
7. **Chapter 7 — `രഥോത്സവത്തിന്റെ വെളിച്ചം` (Light of the Ratholsavam):** Return the proof to **Kalpathy Temple Gate** to clear Ravi Chettan, earn `₹5,000` on your PalPay Soundbox, and celebrate under the festival night sky!

## Rendering & Physics Pipeline (Three.js / WebGL)

*(Runs directly in Chrome via WebGL/Three.js — no download or Unreal Engine plugin required.)*

- **Starts in Bright Daylight (`09:30 AM`) + 24-Hour Dynamic Cycle:** Opens in crisp sunny Palakkad morning daylight with drifting sunlit cumulus clouds and ticks smoothly through Morning → Noon → Golden Hour → Blue-Hour Dusk → Starry Night → Dawn. Streetlamp lights, pools, shopfronts, and headlight beams switch **OFF** in daylight and **ON** at dusk/night.
- **Dynamic Player-Tracking Shadows:** Crisp `PCFSoftShadowMap` directional sun shadows follow your vehicle across the entire Palakkad district so shadows never vanish away from town.
- **Real Crash Physics & VFX:** Vehicle-to-vehicle and wall collisions with push-apart impulse, metallic **sparks**, tumbling **debris**, billowing **crash dust**, **engine damage smoke** below 50% HP, asphalt **tire skid marks**, **drift tire screech SFX**, **metal crunch audio**, **camera shake**, and NPC bump reactions.
- **GTA-Style Checkpoints & GPS:** On-screen floating diamond waypoint marker with live distance (`m`), pulsing 3D beacon diamond, 7 story chapters, 8 bonus checkpoint rings (`₹150–₹500`), live GPS minimap, and **`P`** full-screen interactive Palakkad map with Fast Travel & click-to-pin GPS.
- **Instancing, PBR & Reflections:** **4,300+ instanced objects**, 8 paired procedural PBR texture sets (albedo/normal/roughness/emissive), dynamic Day/Golden/Dusk `PMREMGenerator` reflections on clearcoat cars, Fresnel reflective water/rivers, restrained `UnrealBloomPass`, and ACES Filmic `ColorGradingShader`.

## Controls

| Key | Action |
| :--- | :--- |
| `WASD` / Arrows | Walk or Drive |
| `F` / `E` | Enter/Exit vehicle or Scan stall QR |
| `P` | Open Full **Palakkad District GPS Map** (Fast Travel & Pins) |
| `U` / `Tab` | Open **PalPay UPI** phone (Demo PIN: **`1408`**) |
| `G` | Open **24h Time & Graphics** panel |
| `Shift` | Boost / Sprint |
| `Space` | Drift / Handbrake (skid marks & tire smoke!) |
| `H` | Multi-tone Horn (Aanavandi / Auto) |
| `C` | Toggle Camera Distance |
| `M` | Mute / Unmute Web Audio |

## Run Locally

```bash
npm install
npm run dev
```

Built with Vite + Three.js. Automatically deployed to **GitHub Pages** via `.github/workflows/deploy.yml`.
