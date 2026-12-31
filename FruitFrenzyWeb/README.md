# FRUIT FRENZY WEB
**Slice it. Shoot it. Master the chaos.**

[![Play Live Demo](https://img.shields.io/badge/Play%20Live%20Demo-Fruit%20Frenzy%20Web-FF7A1A?style=for-the-badge)](https://barath-codes-007.github.io/FRUIT-FRENZY/)

> **Live Demo:** [https://barath-codes-007.github.io/FRUIT-FRENZY/](https://barath-codes-007.github.io/FRUIT-FRENZY/)

A universal, browser-native cross-device arcade game built with **React + TypeScript + Vite + Phaser 3 (WebGL with Canvas fallback) + Matter.js**, preserving every gameplay feature, level, fruit model, and original sound asset from the Fruit Frenzy project.

Play directly in Chrome, Edge, Firefox, Safari, Mobile Safari, and Android Chrome on PC, Mac, laptop, phone, and tablet — zero downloads required.

---

## Key Features

- **Mode A — Fruit Slice:** Swept segment-circle touch/mouse slicing (no tunneling), centerline crits, oriented Blender cross-section halves, dynamic slice ribbon trails, combos, hit-stop, and juice splash decals.
- **Mode B — Fruit Shooter:** Drag-to-aim or tap-to-aim ballistic launcher with real-time wind/gravity trajectory prediction, 5 special ammo payloads (`Standard`, `Split`, `Piercing`, `Explosive`, `Freeze`), terracotta bounce bumpers, steel shields, moving barriers, rotating rings, and breakable crates.
- **6 Worlds × 11 Levels = 66 Handcrafted Levels** (`src/data/levels.json`), **10 Physics Modifiers**, and **3 Multi-Phase Bosses** (`Mega Watermelon Juggernaut`, `Royal Pineapple Colossus`, `Dragon Fruit Sovereign`).
- **60 Studio-Rendered Blender 5.3.1 2.5D Sprites** optimized from `3,144 KB` PNG down to **`248.4 KB` WebP (92.1% smaller!)**.
- **Original Audio Library:** 35 procedural SFX + 6 seamless looping world music tracks (`1.59 MB`) decoded via Web Audio API with mobile autoplay unlock and pitch jitter.
- **Full 13-Screen Website Platform:** Landing Page, Main Menu, Mode Select, World Select, Level Select, Gameplay HUD, Pause, Victory, Failure, Fruit Codex, Skins & Trail Shop, Achievements & Daily Challenges, Player Stats, and Settings.
- **Offline-First Progression:** Versioned `localStorage` envelope with deterministic checksum, automatic backup recovery, JSON export/import, PWA Service Worker caching, and pluggable `CloudSaveAdapter` interface.

---

## Quick Start

```bash
cd FruitFrenzyWeb
npm install
npm run dev       # Start local dev server at http://localhost:5173
npm run build     # Type-check & build production bundle to dist/
npm run preview   # Preview production build at http://localhost:4173
```

## Keyboard Shortcuts (Desktop)
- `1`–`5`: Switch Shooter ammo (`Standard`, `Split`, `Piercing`, `Explosive`, `Freeze`)
- `P` or `Esc`: Pause / Resume
- `M`: Mute / Unmute audio
- `F`: Toggle Fullscreen

## Documentation
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — Netlify, Vercel, GitHub Pages, and local preview instructions
- [BROWSER_COMPATIBILITY.md](BROWSER_COMPATIBILITY.md) — Tested vs target browser & viewport matrix
- [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) — Asset sizes, bundle breakdown & runtime optimizations
- [DESIGN_SYSTEM_WEB.md](DESIGN_SYSTEM_WEB.md) — Typography, color tokens & motion vocabulary
