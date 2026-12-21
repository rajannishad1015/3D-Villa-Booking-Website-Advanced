# Villa Soleil — Advanced 3D Villa Booking Website

**An interactive, real-time 3D Mediterranean villa showcase & luxury stay booking web application** — modeled procedurally in pure Rust using **[Sculta](https://github.com/wrong-nebula/sculta)** (`43` watertight solids in a `416 KB` GLB), rendered live in **Three.js + custom GLSL shaders**, and complete with a slide-in **reservation & live pricing flow**.

<p align="center">
  <img src="assets/demo.gif" alt="Villa Soleil 3D Demo Reel — Midday, Infinity Pool, Dining Loggia, Rooftop Hydro-Spa, Twilight Fire Pit, and Night Overview" width="100%" />
</p>

<p align="center">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-0.188-000000?logo=threedotjs&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&logoColor=white" />
  <img alt="Sculta" src="https://img.shields.io/badge/CAD-Sculta%20MCP%20(Rust)-d8be90" />
  <img alt="WebGL2 MSAA" src="https://img.shields.io/badge/WebGL2-4x%20MSAA%20%2B%20GLSL-2ebbd0" />
</p>

---

## Showcase Gallery

| Infinity Pool (Planar Reflections & Caustics) | Rooftop Hydro-Spa (Golden Hour & Steam) |
| :---: | :---: |
| ![Infinity Pool](assets/infinity_pool.png) | ![Rooftop Hydro-Spa](assets/rooftop_spa.png) |

| Twilight Fire-Pit Lounge (GLSL Volumetric Fire) | Grand Night Overview (Selective Bloom) |
| :---: | :---: |
| ![Twilight Fire-Pit Lounge](assets/twilight_firepit.png) | ![Grand Night Overview](assets/night_overview.png) |

| Coastal Road & Grand Tourer Spyder | Sculta Pure-Rust CAD Source (`416 KB` GLB) |
| :---: | :---: |
| ![Coastal Road & Spyder](assets/spyder_road.png) | ![Sculta CAD Model](assets/sculta_iso.png) |

---

## Key Features

### Interactive Luxury Booking Flow
- **Slide-in Glassmorphic Reservation Drawer** (`Book Stay` button or press `B`)
- **Date validation & guest stepper** (`1–10` guests, auto-enforces `check-out > check-in`)
- **Stay Experiences & Extras:** Full Villa Exclusive (`€2,400/n`), Private Chef & Dining (`+€450/n`), Spa & Sunset Yacht (`+€680/n`), plus optional Airport Transfer, Heated Pool, and Welcome Champagne
- **Live price calculation** with instant `10%` resort/city tax breakdown
- **Instant Confirmation Receipt** (`VS-2026-XXXX`) with client-side **Saved Reservations** history via `localStorage` *(demo flow — no real payment is processed)*

### Real-Time 3D Architecture & Shaders
- **Sculta Multi-Part Watertight Architecture (`public/models/villa.glb`):** 43 watertight solids (`WT=ok, NM=0`), cantilevered cream fascia ribbons, warm cedar/teak plank soffits, dark bronze drip flashing, honed slate plinths, floating oak staircase, rooftop skylight, sliding glass tracks, and pleated sheer linen curtains
- **Realistic Infinity Pool (`src/pool.js`):** Live `1024×1024` planar reflection pass (reflecting the actual villa, clouds, palms & lights), depth-aware Baja shelf & step turquoise gradient, double-layered animated Voronoi sunlight caustics, overflowing weir cascade, and glowing underwater cove LEDs
- **Rooftop Hydro-Spa Sanctuary (`src/rooftopSpa.js`):** Slatted oiled-teak boardwalk deck, floating entry steps, fluted cedar-clad tub, rounded pearl-white acrylic rim, 8 brushed stainless jets, champagne caddy, lantern, backlit bubbling jet shader, and curling volumetric steam wisps
- **Physically Based Sky & Clouds (`src/sky.js`):** Rayleigh + Mie + Ozone atmospheric scattering, drifting 2-layer FBM cumulus & cirrus clouds, directional cloud self-shadowing, moon disc, and twinkling stars driven by the **Midday / Golden Hour / Twilight** moods and continuous **Sun Time (`06:00–21:00`)** slider
- **ArchViz Furniture & Volumetric Fire (`src/furniture.js`):** Rounded beveled cushions, cloth-sculpted pinched pillows, draped woven blanket, mitered L-sectional, 12-seat teak dining set with pendant lights, club armchairs, luxury beds, tempered glass wind-guard, lava rocks, pulsing ember bed, **volumetric GLSL fire shader**, and soft round glowing sparks
- **Sculpted Mediterranean Landscape (`src/landscape.js`, `src/foliage.js`, `src/groundDetails.js`):** Domain-warped ridged limestone mountains with geological rock/strata GLSL shader, separated mowed lawn pad, 245 volumetric alpha-cutout trees (coastal oaks, olive trees, umbrella pines, Italian cypresses), arching waxy palms, botanical French lavender spikes, 3D grass tufts, stone curbs, and lit hillside cottages
- **Living Estate & Controls (`src/road.js`, `src/interactive.js`):** Curved asphalt coastal road with gravel arrival driveway, entry gate pillars, street lamps, cruising metallic garnet **Riviera Grand Tourer Spyder**, soaring seabirds, interactive sliding glass doors, clickable 3D hotspot pins, and **WebGL2 4× MSAA `EffectComposer` + selective `UnrealBloomPass`**

---

## Controls & Keyboard Shortcuts

| Input | Action |
| --- | --- |
| **Drag / Scroll / Right-Drag** | Orbit, zoom, and pan camera |
| **`1` – `6`** | Smooth camera presets (`Hero`, `Pool Deck`, `Loggia`, `Jacuzzi`, `Fire Pit`, `Aerial`) |
| **`P`** | Toggle clickable 3D hotspot pins |
| **`D`** | Slide villa glass doors open / closed |
| **`B`** | Open / close the **Book Stay** reservation drawer |
| **`Space`** | Toggle cinematic auto-orbit |
| **`R`** | Reset to opening Hero camera |

---

## Tech Stack & Project Structure

```text
sculta-villa/
├── public/models/villa.glb   # 43-part watertight villa exported from Sculta MCP (416.6 KB)
├── src/
│   ├── main.js               # Renderer, 4x MSAA EffectComposer, lighting moods & director hook
│   ├── sky.js                # Rayleigh/Mie/Ozone physical sky + drifting volumetric clouds
│   ├── pool.js               # Planar reflection infinity pool + Voronoi caustics + weir cascade
│   ├── rooftopSpa.js         # Teak deck, fluted cedar tub, bubbling jets & champagne caddy
│   ├── furniture.js          # Rounded cushions, cloth pillows, GLSL volumetric fire & embers
│   ├── villaDetails.js       # Cedar soffits, drip trims, staircase, skylight, rugs, art & pendants
│   ├── landscape.js          # Geological rock/strata shader, lawn pad & ridged limestone peaks
│   ├── foliage.js            # Volumetric alpha-cutout trees, arching palms & lit cottages
│   ├── groundDetails.js      # 3D grass tufts, stone curbs & botanical lavender spikes
│   ├── road.js               # Curved asphalt road, gravel driveway, gate & street lamps
│   ├── interactive.js        # Hotspot pins, sliding glass doors, Spyder car, birds & spa steam
│   ├── booking.js            # Live pricing, validation, receipt & localStorage reservation history
│   ├── textures.js           # Procedural stucco, travertine, slate mosaic, stone & lawn textures
│   └── style.css             # Frosted glassmorphic HUD & responsive booking drawer styling
├── video/
│   ├── make_audio.py         # 60s stereo soundtrack + layered SFX synthesizer (NumPy/SciPy)
│   └── render_video.py       # Deterministic headless Playwright + PIL + FFmpeg HD film renderer
├── assets/                   # README demo GIF & showcase stills
└── index.html
```

---

## Run Locally

### Prerequisites
- **Node.js** 18+ (tested on Node 26)

### Development Server
```bash
git clone https://github.com/rajannishad1015/3D-Villa-Booking-Website-Advanced.git
cd 3D-Villa-Booking-Website-Advanced
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser.

### Production Build
```bash
npm run build
npm run preview
```

### Optional: Re-render the 60s Cinematic Video
Requires Python 3 (`playwright`, `numpy`, `scipy`, `pillow`) and `ffmpeg`:
```bash
python video/make_audio.py
python video/render_video.py
```

---

## Credits
- **3D Architecture Engine:** [Sculta](https://github.com/wrong-nebula/sculta) (pure-Rust polyhedral CAD & MCP server)
- **WebGL Rendering:** [Three.js](https://threejs.org/) + custom GLSL shaders
- **Bundler:** [Vite](https://vite.dev/)
