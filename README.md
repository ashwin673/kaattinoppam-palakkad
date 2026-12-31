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

## Rendering Pipeline

- **24-Hour Dynamic Day/Night Cycle:** Continuous live `HH:MM AM/PM` clock moving smoothly through Dawn, Bright Noon, Golden Hour, Kerala Blue-Hour Dusk, and Starry Night — with auto-switching streetlamp pools, shopfront lights, volumetric cones, and vehicle headlight beams (plus manual time scrubber & Monsoon Fog inside **`G` — `24h / FX`**).
- **Instancing (`THREE.InstancedMesh`):** **4,300+ instanced objects** (coconut/palmyra palms, paddy stalks, streetlamps & ground pools, outer Kerala houses).
- **Procedural PBR Textures (8 sets):** Paired albedo, Sobel-derived normal, roughness, and emissive maps for red laterite (*vettukallu*), wet asphalt with white dashed markings, terracotta Mangalore roof tiles, Kerala lime plaster, concrete sidewalks, shopfronts, terrain, and palm bark.
- **Reflections:** Procedural `PMREMGenerator` sky environment maps for clearcoat vehicles + custom GLSL Fresnel reflective water for the Palakkad Fort moat, Malampuzha Reservoir, Kalpathy River, and Bharathapuzha River.
- **Emissive Bloom & Volumetric Light:** Tight `UnrealBloomPass` for crisp streetlamps, backlit Malayalam lightboxes, headlights, and beacons + subtle volumetric cones and evening air motes.
- **Color Grading:** Custom `ColorGradingShader` with ACES Filmic tone mapping, lift/gamma/gain wheels, temperature/tint, saturation, vignette, and chromatic aberration.

## Controls

| Key | Action |
| :--- | :--- |
| `WASD` / Arrows | Walk or Drive |
| `F` / `E` | Enter/Exit vehicle or Scan stall QR |
| `P` | Open Full **Palakkad District GPS Map** (Fast Travel & Pins) |
| `U` / `Tab` | Open **PalPay UPI** phone (Demo PIN: **`1408`**) |
| `G` | Open **24h Time & Graphics** panel |
| `Shift` | Boost / Sprint |
| `Space` | Drift / Handbrake |
| `H` | Multi-tone Horn (Aanavandi / Auto) |
| `C` | Toggle Camera Distance |
| `M` | Mute / Unmute Web Audio |

## Run Locally

```bash
npm install
npm run dev
```

Built with Vite + Three.js. Automatically deployed to **GitHub Pages** via `.github/workflows/deploy.yml`.
