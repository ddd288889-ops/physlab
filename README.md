# PhysLab — Zero-Dependency WebGL1 GGX PBR 3D Physics Laboratory

[![CI](https://github.com/ddd288889-ops/physlab/actions/workflows/ci.yml/badge.svg)](https://github.com/ddd288889-ops/physlab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-brightgreen.svg)](#architecture)
[![Languages](https://img.shields.io/badge/Languages-8%20(EN%20Default)-informational.svg)](#internationalization)
[![WebGL1 PBR](https://img.shields.io/badge/Renderer-WebGL1%20GGX%20PBR-orange.svg)](#rendering-engine)
[![Physics Tests](https://img.shields.io/badge/Physics%20Regression-2%2C356%20Passed-success.svg)](#verification)

**PhysLab** is an open-source, interactive 3D physics laboratory engineered to run at **60–120 fps** completely client-side (and 100% offline as a single standalone HTML file) with **zero runtime dependencies**.

Built on a hand-written **WebGL1 GGX Physically-Based Rendering (PBR)** engine with **50 Blender 5.3 Studio meshes**, PhysLab delivers **31 full 3D interactive laboratory experiments**, **209 interactive formula visualizations** powered by **19 reusable 3D conceptual rigs**, a physically self-consistent measurement uncertainty engine, and an interactive classroom projection & whiteboard suite.

> **Live Demo (Global Edge CDN):** https://physlab-global.pages.dev

---

## Visual Tour

| Lab Home & Interactive Pendulum | Transverse Traveling Wave (Synced Eccentric Drive) |
|---|---|
| ![PhysLab Home](docs/screenshots/home.png) | ![Traveling Wave 3D Bench](docs/screenshots/bench_traveling_wave.png) |

| Analog Ohmmeter (Nonlinear Scale & Zeroing) | Knowledge & Formulas (209 Topics · 19 3D Rigs) |
|---|---|
| ![Analog Ohmmeter](docs/screenshots/bench_ohmmeter.png) | ![Knowledge & Formulas](docs/screenshots/knowledge_room.png) |

---

## Key Capabilities

### 31 Interactive 3D Physics Laboratories
- **Mechanics (11):** Simple Pendulum (exact Jacobi elliptic-integral period for large angles), Projectile Motion, Spring Oscillator, Instantaneous Velocity (50 Hz ticker-tape workbench), Hooke's Law, Vector Force Addition, Newton's Second Law, Conservation of Mechanical Energy, Centripetal Force, Elastic Momentum Conservation, Static & Kinetic Friction.
- **Electricity & Magnetism (7):** RC Capacitor Charge/Discharge, Metallic Wire Resistivity, EMF & Internal Resistance (interactive 2D circuit wiring solver), Electromagnetic Induction (Faraday/Lenz), Ideal Transformer, Light-Dependent Sensor & Relay Comparator, Incandescent Lamp I–V Curve.
- **Optics & Waves (5):** Parallel Glass Slab Refraction, Double-Slit Interference (with micrometer eyepiece workshop), Single-Slit Fraunhofer Diffraction, Transverse Traveling Wave (synchronized rigid-body eccentric flywheel crank pin), Fresnel Total Internal Reflection.
- **Thermodynamics (3):** Oleic Acid Monolayer (oil film), Boyle's Isothermal Law (with kinetic-theory molecular chamber), Gay-Lussac's Isochoric Law.
- **Modern Physics (2):** Photoelectric Effect (Planck threshold & stopping voltage), Radioactive Decay.
- **Measurement & Instruments (3):** Length Tools (mm ruler, 10-division Vernier caliper, 0.01 mm micrometer screw gauge), Digital Multimeter (live 3D 7-segment LCD with sign, decimal shifting, range/polarity/fuse circuit physics), Analog Ohmmeter (×1 / ×10 / ×100 ranges, lead shorting & zeroing).

### 209 Concept & Formula Visualizations
- Organized across Mechanics, Energy, Electromagnetism, Waves & Optics, Thermodynamics, Atomic & Nuclear Physics, and Applied Physics tracks.
- Every topic includes live parameter sliders, **Mark A / Compare B − A** state diffing, 3-step guided inquiry, real-time 2D schematics, and synchronized 3D conceptual apparatus rigs.

### Physically Self-Consistent Measurement & Uncertainty Engine
- Opt-in deterministic seeded error model (`src/modules/measurement-realism.js`) that perturbs **only primary physical instrument readings** at each instrument's real resolution (e.g., 0.1° protractor, 0.001 s stopwatch, 0.01 V voltmeter, 0.01 mm micrometer) and **recomputes all derived quantities** via exact physics equations—ensuring students' manual checks (`P = UI`, `R = U/I`, `λ = dΔx/L`, `R + T = 100%`, `F = mω²r`, `A = ln(2)·N/T½`) remain 100% self-consistent.

### Internationalization (8 Languages · Zero Initial Overhead)
- Defaults to **English** with zero extra initial payload or runtime observer overhead.
- Switch live inside **Settings → Display & Controls → Language** among **8 global languages**: **English**, **简体中文**, **日本語**, **한국어**, **Español**, **Français**, **Deutsch**, and **Português**.
- Language packs (`~15–25 KiB` Brotli each) are fetched strictly on demand from same-origin content-hashed `/assets/<hash>/i18n/<lang>.json`, cached permanently by the Service Worker, and also bundled offline in `--single-file` builds.

---

## Architecture & Engineering Highlights

- **Custom WebGL1 GGX PBR Engine (`src/modules/scene3d.js`)**:
  - Khronos PBR Neutral tone mapping, 4-level prefiltered studio HDRI softbox environment map, directional GPU shadow FBO with partial dirty-scissor updates, depth-occluded separable Gaussian optical bloom, and second-order damped moving-coil galvanometer needles.
  - Zero-allocation per-frame draw lists (`renderParts` / `drawLists`), scalar inline frustum/scissor culling, GPU still-frame short-circuit caching (`preserveDrawingBuffer`), RAII WebGL resource rollback on init failure, and automatic 2D CPU rasterizer fallback.
- **Retina-Native High-DPI Chart Engine (`src/modules/chart.js`)**:
  - Pre-bakes theoretical curves and thousands of immutable recorded measurement points into a native device-pixel (`1x`/`2x`/`3x` Retina) offscreen layer with half-pixel deduplication, updating only an 18 px dirty cursor stripe during 60–120 fps playback.
- **Dual-Mode Zero-Dependency Architecture (`tools/build.py`)**:
  - **Web Split Mode (default, Cloudflare Pages):** Ships a **`~422 KiB` Brotli** initial HTML shell (`1.60 MiB` raw, down from `18.5 MiB`), loading the consolidated `326 KiB` Brotli shared geometry pool, individual LZ4 meshes (`~95 KiB` avg), binary WebP studio renders/animations, and CC0 foley audio strictly on demand, cached forever by a content-hashed **Service Worker (`sw.js`)**.
  - **Air-Gapped Single-File Offline Mode (`--single-file`):** Embeds all 50 meshes, 61 field pages, 94 WebP views, and CC0 foley into one self-contained `index.html` with `connect-src 'none'` — double-click to run offline forever.
- **Cryptographic SHA-256 Hash-Locked CSP (`public/_headers` + CI Gate)**:
  - Build-time W3C CSP3 SHA-256 hashing locks `script-src` exclusively to the two signed inline script blocks (zero `'unsafe-inline'`, zero `'unsafe-eval'`, zero external origins, `frame-ancestors 'none'`, `HSTS preload`, `COOP/CORP same-origin`), enforced automatically on every push in GitHub Actions CI.

### Verified Retina 2x Hardware Benchmarks (Apple Silicon WebKit)
| Workload (2× Retina, Hardware WebGL) | Baseline | Optimized | Speedup |
|---|---:|---:|---:|
| Expanding 504 stored experiment records | `205 ms` | `9 ms` | **22.8×** |
| Toggling 2D reference grid 20× on live WebGL | `137 ms` | `10 ms` | **13.7×** |
| 2× Retina chart hover (2,400 saved points × 30) | `18 ms` | `5 ms` | **3.6×** |
| Full-text catalog & 209-concept search filtering | DOM rebuild | Cached DOM visibility | **Instant (<1 ms)** |

---

## Quick Start

### Build Web Split Bundle (Default — Cloudflare Pages & CDN)
Requires **Python 3.9+** (optional `esbuild` in `PATH` for extra JS minification):

```bash
python3 tools/build.py
```

Generates `dist/` with a `~422 KiB` Brotli initial `index.html`, content-hashed `assets/<hash>/{photos,meshes,audio,fields-pool.json}`, versioned offline `sw.js`, and SHA-256 hash-locked `_headers`.

### Build Air-Gapped Single-File Offline Bundle
```bash
python3 tools/build.py --single-file
```

Generates a self-contained `dist-offline/index.html` (all 50 meshes + 94 WebP views embedded, `connect-src 'none'`). Open directly via `file://` in any modern browser—no web server or internet required.

### Deploy to Cloudflare Pages
Connect this repository in **Cloudflare Pages** with:
- **Build command:** `python3 tools/build.py`
- **Build output directory:** `dist`

Or deploy via Wrangler CLI:
```bash
npx wrangler pages deploy dist --project-name=physlab-global --branch=main
```

---

## Verification

Run both automated verification suites (requires **Node.js 18+**):

```bash
node tests/verify_physics_31.mjs      # 2,356 physics & uncertainty assertions across all 31 labs
node tests/verify_split_assets.mjs    # 50/50 meshes, 94/94 WebPs, 7/7 audio bit-exact split equivalence + CSP gates
```

Expected output:
```text
PHYSICS_REGRESSION_SUMMARY: 2356 passed, 0 failed across all 31 labs!
SPLIT_EQUIVALENCE_PASSED: 50/50 meshes bit-exact ..., 94/94 WebP photos bit-exact, 7/7 audio samples bit-exact!
```

---

## Roadmap
- **AI Socratic Lab Coach (xAI / Grok API):** Optional edge-proxied assistant accepting serialized `PhysLab/1` state snapshots (parameters, readings, seed, A/B comparisons) to guide experimental error analysis without giving away answers.
- **WebGL2 + `OffscreenCanvas` Worker Rendering:** Move 3D rendering and physics stepping off the main UI thread for sustained 120 Hz performance on low-power classroom hardware.
- **Strict TypeScript Migration:** Incremental `.d.ts` and strict-mode TypeScript compilation across the 90+ physics, geometry, and rendering modules.

---

## License & Acknowledgments

Released under the [MIT License](LICENSE).
Audio cues incorporate five CC0 1.0 Freesound field recordings (see in-app **Credits & License** page for full attribution), and measurement pedagogy was informed by open-source physics education projects including Ray Optics Simulation, myPhysicsLab, CircuitJS1, and Concord Consortium Lab (MD2D).
