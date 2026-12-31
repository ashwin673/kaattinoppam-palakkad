# കാറ്റിനൊപ്പം • Kaattinoppam — Palakkad Chronicles

An open-world 3D GTA-style browser game set in **Palakkad, Kerala** — built with Three.js, procedural PBR maps, hardware instancing, Fresnel reflections, emissive bloom, volumetric god-rays, ACES Filmic color grading, **Malayalam + English** signage/dialogue, and an interactive **PalPay UPI** payment system & soundbox.

## Storyline: കൽപ്പാത്തിയുടെ വെളിച്ചം (*The Light of Kalpathy*)

You play as **Arjun (`അർജുൻ`)**, a sound engineer returning home to Palakkad for the annual **Kalpathy Ratholsavam**. When the Palakkad Gap winds surge, the temple's sacred **Brass Lamp & Festival QR Ledger** vanish — and local syndicate fixer **Varghese "Churam"** frames your uncle, **Ravi Chettan (`രവി ചേട്ടൻ`)**, the town's veteran auto driver.

1. **Chapter 1 — `ചായക്കടയിലെ പ്രഭാതം` (First Chai & The Missing Fund):** Meet Meera & Rajan at the Fort-side Chayakkada, pay `₹20` via **PalPay UPI** (`chayakkada@palpay`, Demo PIN: `1408`) to hear the soundbox chime and uncover Ravi Chettan's clue.
2. **Chapter 2 — `കൽപ്പാത്തിയിലെ രഹസ്യം` (The Kalpathy Ledger):** Drive the yellow-black Auto-Rickshaw to **Kalpathy Heritage Village** and verify `kalpathy.trust@palpay` to expose the fake mule UPI trail toward Olavakkode.
3. **Chapter 3 — `ആനവണ്ടിയിലെ ഓട്ടം` (The Aanavandi Run):** Rush to **Olavakkode Market** to intercept the decoy red Aanavandi shipment and recover the Brass Lamp blueprint.
4. **Chapter 4 — `ചുരത്തിലെ ചതി` (The Churam Pursuit):** With your Wanted level spiked to **3★**, outrun **Kerala Police** interceptors to **Suresh Workshop** near Malampuzha — or clear the e-Challan (`police.challan@palpay`) via UPI!
5. **Chapter 5 — `രഥോത്സവത്തിന്റെ വെളിച്ചം` (Light of the Ratholsavam):** Deliver the recovered ledger back to **Kalpathy Temple Gate**, arrest Varghese, clear Ravi Chettan, and watch the district transition into glowing **Festival Night**!

## Rendering Pipeline

- **Instancing (`THREE.InstancedMesh`):** 280+ swaying coconut/palmyra palms, 1,200 emerald paddy stalks, 64 sodium streetlamps, and 64 outer Kerala houses (live count shown in HUD & `G` FX inspector).
- **Procedural PBR Textures:** Paired albedo, Sobel-derived normal, roughness, and emissive maps for red laterite walls (*vettukallu*), wet monsoon asphalt puddles, terracotta Mangalore roof tiles, Kerala lime plaster, granite masonry, shopfront facades, and palm bark.
- **Reflections:** Procedural `PMREMGenerator` sky environment maps driving metallic clearcoat vehicle paint reflections + custom GLSL Fresnel reflective water for the **Palakkad Fort Moat** and **Malampuzha Reservoir**.
- **Emissive Bloom:** `EffectComposer` + `UnrealBloomPass` lighting up Malayalam neon boards, headlights, police beacons, brass *nilavilakku* flames, and streetlamps.
- **Volumetric Light:** Additive GLSL god-ray shafts pouring diagonally through the **Palakkad Gap**, volumetric vehicle headlamp cones, and drifting wind/monsoon motes.
- **Proper Color Grading:** Custom `ColorGradingPass` with ACES Filmic tone mapping, lift/gamma/gain wheels, temperature/tint, saturation, subtle chromatic aberration, vignette, and 4 live LUT presets (`പൊൻവെയിൽ / Golden Hour`, `ഇടവപ്പാതി / Monsoon Dusk`, `കൽപ്പാത്തി രാവ് / Festival Night`, `ACES Neutral`).

## Controls

| Key | Action |
| :--- | :--- |
| `WASD` / Arrows | Walk or Drive |
| `F` / `E` | Enter/Exit vehicle or Scan stall QR |
| `Shift` | Boost / Sprint |
| `Space` | Drift / Handbrake |
| `H` | Multi-tone Horn (Aanavandi / Auto) |
| `U` / `Tab` | Open **PalPay UPI** phone (Demo PIN: `1408`) |
| `G` | Open Graphics & Color Grading Inspector |
| `C` | Toggle Camera Distance |
| `M` | Mute / Unmute Web Audio |

## Run Locally

```bash
npm install
npm run dev
```

Built with Vite + Three.js. Includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) for automatic deployment to **GitHub Pages**.
