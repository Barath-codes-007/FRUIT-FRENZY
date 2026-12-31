# FRUIT FRENZY — Development Roadmap

**Tagline:** *Slice it. Shoot it. Master the chaos.*  
**Platform:** iPhone (iOS 15+, Portrait, 60/120 Hz ProMotion ready)  
**Engine:** Unity 6 (6000.0 LTS, URP) + C# + Blender 5.3.1

---

## Milestone 0 — Environment, Skill Audit & Design Lock *(Completed)*
- [x] Verify hardware, Blender 5.3.1, Python 3.12, Git, Node, missing Unity 6 / dotnet / macOS dependencies.
- [x] Inventory all 116 installed AGY skills and identify missing Unity/C# skills.
- [x] Create `ENVIRONMENT_AUDIT.md`, `SKILL_AUDIT.md`, `DEVELOPMENT_ROADMAP.md`, `TECHNICAL_ARCHITECTURE.md`, and `DESIGN_SYSTEM.md`.

## Milestone 1 — Original Blender 3D Asset Pipeline & Export
- [ ] Build Python `bpy` generator suite under `BlenderAssets/scripts/` for clean, mobile-budgeted 2.5D assets.
- [ ] Create **14 complete fruits**, each with **whole mesh + sliced Left/Right halves + textured interior flesh/seeds/rind**:
  Apple, Watermelon, Orange, Pineapple, Banana, Strawberry, Coconut, Mango, Grapes, Kiwi, Lemon, Dragon Fruit, Peach, Cherry.
- [ ] Create **5 special fruit visual finishes** (Golden, Frozen, Rainbow, Giant, Mystery).
- [ ] Create **3 giant multi-phase boss models** (Mega Watermelon Juggernaut, Royal Pineapple Colossus, Dragon Fruit Sovereign).
- [ ] Create **launcher models** (Standard Orchard Launcher + Bamboo + Brass skins), **obstacles & arena props** (moving barrier, steel shield, bounce bumper, rotating ring, crate, fence, pedestal).
- [ ] Generate crisp **original PBR texture PNGs** (`512px` fruits / `1024px` atlas & bosses) with Unity-compatible maps (`BaseMap` sRGB, `NormalMap` OpenGL, `MetallicSmoothness` R=Metallic A=Smoothness).
- [ ] Export `.fbx` via `blender-export-pipelines` `unity` preset into `FruitFrenzyUnity/Assets/Art/Models/`.
- [ ] Run automated `qa_check`, `mesh_stats --budget mobile`, `check_export` re-import verification, and visually inspect `review_shots` PNG contact sheets.

## Milestone 2 — Original Procedural Audio Library
- [ ] Synthesize clean, original, royalty-free WAV SFX (slice whoosh, crisp fruit splat variants, critical chime, combo scale, launcher thwack, projectile whistle, bounce boing, shield clang, armor crack, boss roar/defeat, freeze shimmer, earthquake rumble, UI click/pop/unlock, win/fail fanfares).
- [ ] Synthesize 6 cohesive looping ambient music beds (one per world mood, seamlessly looped, mobile mono/stereo compressed size).
- [ ] Place directly in `FruitFrenzyUnity/Assets/Audio/` with Unity `.meta` import settings ready for iOS (Vorbis / ADPCM).

## Milestone 3 — Unity 6 Project Scaffold & Core Systems
- [ ] Create `FruitFrenzyUnity/` with `ProjectSettings/`, `Packages/manifest.json` (URP, Input System, uGUI/TextMeshPro, Test Framework), URP pipeline configs, and iOS PlayerSettings (portrait lock, Metal API, IL2CPP, ARM64).
- [ ] Implement core architecture modules (`GameManager`, `ServiceLocator`, `EventBus`, `ObjectPool<T>`, `LevelManager`, `FruitManager`, `FruitSpawner`, `PhysicsController`, `ScoreManager`, `ComboManager`, `DifficultyManager`, `ProgressionManager`, `SaveManager`, `AudioManager`, `HapticManager`, `UIManager`, `VFXManager`).
- [ ] Implement versioned JSON save system with SHA-256 integrity verification, atomic temp-write + `.bak` recovery, and schema migration hook.
- [ ] Implement native iOS Core Haptics Objective-C++ plugin (`Assets/Plugins/iOS/FruitFrenzyHaptics.mm`) with safe Editor/Android no-op fallback.

## Milestone 4 — Dual Gameplay Modes, 10 Physics Modifiers & 66 Levels
- [ ] **Mode A — Fruit Slice:** Accurate touch-to-world plane projection, swept segment-circle/capsule intersection (no tunneling on fast swipes!), slice direction vector driving separated left/right physics halves + flesh alignment, critical center-slice bonus, multi-fruit formations, combo timers, and dynamic tapered ribbon trail.
- [ ] **Mode B — Fruit Shooter:** Responsive drag-to-aim slingshot/turret launcher, real-time ballistic trajectory arc preview (accounting for active wind/gravity modifiers!), moving/rotating/bouncing/multi-HP targets, protective shields, moving barriers, special projectiles (Split, Piercing, Explosive Juice, Freeze), ammo limits, accuracy bonus.
- [ ] **10 Configurable Special Physics Modifiers:** Earthquake, Wind, Reverse Gravity, Slow Motion, Speed Rush, Mirror Movement, Darkness (dynamic spotlight mask), Precision, Survival, Endless.
- [ ] **6 Worlds × 11 Handcrafted Levels = 66 Distinct Levels** (extensible JSON/ScriptableObject schema supporting 100+ levels with zero code changes):
  1. World 1: Classic Orchard (L1–L11)
  2. World 2: Moving Jungle (L12–L22)
  3. World 3: Bounce Arena (L23–L33)
  4. World 4: Spinning Galaxy (L34–L44)
  5. World 5: Obstacle Factory (L45–L55)
  6. World 6: Fruit Boss Arena (L56–L66, including 3 multi-phase boss fights)

## Milestone 5 — Complete 14-Screen UI, Game Feel & VFX
- [ ] Build all 14 functional, connected screens with iPhone safe-area fitting (`SafeAreaFitter`) and touch targets `>= 48 pt` (`>= 96 px` @2x):
  Splash, Main Menu, Game Mode Selection, World Selection, Level Selection, Gameplay HUD, Pause, Level Completed, Level Failed, Rewards/Shop, Fruit Collection, Settings (independent Music / SFX / Haptics / Quality), Achievements, Statistics.
- [ ] Add hit-stop (`0.03–0.055s` micro freeze), directional micro camera shake, slow-mo combo highlight, floating score popups, juice splash decals, slice ribbon mesh, particle burst pools, and animated screen transitions.
- [ ] Add custom mobile-friendly URP HLSL shaders (`FruitJuiceLit.shader`, `SliceTrail.shader`, `DarknessSpotlight.shader`) for crisp 2.5D shading and Darkness modifier gameplay.

## Milestone 6 — Editor One-Click Builder, Testing & Documentation
- [ ] Create `Assets/Editor/FruitFrenzyProjectBuilder.cs` to auto-generate URP settings, ScriptableObjects from `Assets/Resources/Data/levels.json` & `fruits.json`, materials, prefabs, scenes (`Boot`, `MainMenu`, `Gameplay`), and Build Settings in one click.
- [ ] Create comprehensive Unity **EditMode & PlayMode automated tests** (`Assets/Tests/`).
- [ ] Create and execute a **local Python verification harness** (`tests/validate_project.py`) auditing all 66 levels, 19 fruit definitions, FBX exports, textures, WAV audio files, C# class/reference hygiene, `.meta` pairing, and mathematical logic invariants.
- [ ] Deliver complete `README.md`, `BUILD_GUIDE.md`, `IOS_RELEASE_GUIDE.md`, `PROJECT_ARCHITECTURE.md`, and `TEST_PLAN.md`.
- [ ] Clean Git commit of the entire repository with `.gitignore`.
