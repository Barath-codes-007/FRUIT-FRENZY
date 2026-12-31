# FRUIT FRENZY
**Slice it. Shoot it. Master the chaos.**

[![Play Live Demo](https://img.shields.io/badge/Play%20Live%20Demo-Fruit%20Frenzy%20Web-FF7A1A?style=for-the-badge)](https://barath-codes-007.github.io/FRUIT-FRENZY/)
[![Deploy to GitHub Pages](https://github.com/Barath-codes-007/FRUIT-FRENZY/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/Barath-codes-007/FRUIT-FRENZY/actions/workflows/deploy-pages.yml)

> **Live Web Demo:** [https://barath-codes-007.github.io/FRUIT-FRENZY/](https://barath-codes-007.github.io/FRUIT-FRENZY/) — instant play in Chrome, Edge, Firefox, Safari, iOS Safari, and Android Chrome (no download required).

A complete, cross-platform arcade game built for **the Web** (**React + TypeScript + Vite + Phaser 3 + Matter.js**) and **iPhone (iOS 15+, 60/120 Hz ProMotion)** (**Unity 6 6000.0 LTS, URP, C#**), featuring original **Blender 5.3.1** fruit models and procedural audio.

---

## Highlights

- **Two Independent Gameplay Modes:**
  - **Fruit Slice:** Swept segment-vs-circle touch slicing (no tunneling on fast flicks), critical center cuts, oriented left/right sliced Blender halves exposing juicy cross-sections, combos, slow-mo/hit-stop, and dynamic trails.
  - **Fruit Shooter:** Drag-to-aim launcher with real-time ballistic trajectory arc prediction (reflecting active wind & gravity), special ammo payloads (`Standard`, `Split`, `Piercing`, `Explosive`, `Freeze`), bounce bumpers, steel shields, moving barriers, and multi-HP targets.
- **6 Worlds × 11 Handcrafted Levels = 66 Levels** (data-driven JSON supporting 100+):
  1. Classic Orchard
  2. Moving Jungle
  3. Bounce Arena
  4. Spinning Galaxy
  5. Obstacle Factory
  6. Fruit Boss Arena (**3 multi-phase bosses**: Mega Watermelon Juggernaut, Royal Pineapple Colossus, Dragon Fruit Sovereign)
- **10 Configurable Special Physics Modifiers:** Earthquake, Wind, Reverse Gravity, Slow Motion, Speed Rush, Mirror Movement, Darkness (dynamic spotlight mask), Precision, Survival, and Endless.
- **14 Standard Fruits + 5 Special Fruits** sculpted in **Blender 5.3.1** with dedicated whole & sliced Left/Right FBX meshes and procedural PBR texture sets (`BaseMap`, OpenGL `Normal`, Unity `MetallicSmoothness`).
- **Original Procedural Audio Library:** 35 synthesized WAV SFX + 6 seamless looping world music tracks + native **iOS Core Haptics** Objective-C++ bridge (`Assets/Plugins/iOS/FruitFrenzyHaptics.mm`).
- **Complete 14-Screen Mobile UI:** Splash, Main Menu, Mode Select, World Select, Level Select, Gameplay HUD, Pause, Level Completed, Level Failed, Rewards & Shop, Fruit Collection Codex, Settings, Achievements, and Statistics — all safe-area fitted for Dynamic Island / notch / home indicator.
- **Versioned Save System:** JSON envelope with SHA-256 tamper/corruption checksum, atomic write-to-temp, and `.bak` auto-recovery.

---

## Repository Structure

```text
├── ENVIRONMENT_AUDIT.md        # Verified Phase 0 hardware & tooling audit
├── SKILL_AUDIT.md              # Verified installed vs missing AGY skills
├── DEVELOPMENT_ROADMAP.md      # Milestone plan & progress
├── TECHNICAL_ARCHITECTURE.md   # System & coordinate contracts
├── PROJECT_ARCHITECTURE.md     # Detailed module reference
├── DESIGN_SYSTEM.md            # Brand visual identity, palettes & motion rules
├── BUILD_GUIDE.md              # Opening, running & building in Unity 6
├── IOS_RELEASE_GUIDE.md        # macOS / Xcode / App Store signing & submission
├── TEST_PLAN.md                # Automated & manual QA plan
├── BlenderAssets/              # Source .blend files, bpy generators, PBR textures, rendered review sheets
├── tools/                      # Audio synthesizer, 66-level generator, automated project validator
├── FruitFrenzyWeb/             # Browser-native React + TypeScript + Phaser 3 + Matter.js edition
└── FruitFrenzyUnity/           # Complete Unity 6 (URP, iOS Portrait) project
```

---

## Play in Browser (Web Edition)

Play the live build at **[https://barath-codes-007.github.io/FRUIT-FRENZY/](https://barath-codes-007.github.io/FRUIT-FRENZY/)**, or run it locally:

```bash
cd FruitFrenzyWeb
npm install
npm run dev       # http://localhost:5173
npm run build     # Type-check & build production bundle to dist/
npm run preview   # Preview production build at http://localhost:4173
```

See [FruitFrenzyWeb/README.md](FruitFrenzyWeb/README.md) and [FruitFrenzyWeb/DEPLOYMENT_GUIDE.md](FruitFrenzyWeb/DEPLOYMENT_GUIDE.md) for controls, performance details, and deployment options (GitHub Pages, Netlify, Vercel).

## Quick Verification (No Unity Required)

```powershell
python tools/validate_project.py
```

## Opening & Running in Unity 6

See [BUILD_GUIDE.md](BUILD_GUIDE.md) for full step-by-step instructions. Once Unity 6 (`6000.0.32f1` or newer LTS) opens `FruitFrenzyUnity/`, run **Menu → `Fruit Frenzy` → `Build Complete Project (One-Click)`**, open `Assets/Scenes/Boot.unity`, and press **Play**.

> **Environment Note:** On the authoring Windows machine, Blender 5.3.1, Python 3.12, and Git were verified live; **Unity 6 Editor**, **.NET SDK**, and **macOS/Xcode** were not installed locally. See [ENVIRONMENT_AUDIT.md](ENVIRONMENT_AUDIT.md) and [TEST_PLAN.md](TEST_PLAN.md) for exact verification coverage.
