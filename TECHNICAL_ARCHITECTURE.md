# FRUIT FRENZY — Technical Architecture

## 1. Architectural Principles
- **Engine & Render Pipeline:** Unity 6 (`6000.0 LTS`), Universal Render Pipeline (URP) Mobile renderer (Metal on iOS, single-pass forward rendering, SRP Batcher enabled).
- **Orientation & Camera:** Fixed Portrait (`9:16` base, dynamic framing across `16:9` SE to `19.5:9` iPhone 16 Pro Max via `SafeAreaFitter` + orthographic-feel narrow-FOV perspective camera at `FOV 36°`, giving true 2.5D depth with predictable touch-to-world plane math).
- **Target Framerate:** `60 FPS` baseline (`Application.targetFrameRate = 60`, optional `120 Hz` ProMotion mode in Settings), zero per-frame GC allocations during active gameplay (`ObjectPool<T>`, pre-allocated raycast/segment buffers, `struct` event payloads).
- **Separation of Concerns:** Every gameplay subsystem is an independent, cohesive C# module under `FruitFrenzy.*` namespaces communicating via a lightweight typed `GameEventBus` — no god-object singletons, no hardcoded level tables.

---

## 2. Core System Modules (`Assets/Scripts/`)

| Module | Namespace / File | Responsibility |
| :--- | :--- | :--- |
| **GameManager** | `Core/GameManager.cs` | Top-level state machine (`Boot`, `Menu`, `Playing`, `Paused`, `Victory`, `Defeat`, `Transition`), frame rate, pause/time-scale arbitration, hit-stop stack. |
| **ServiceRegistry** | `Core/ServiceRegistry.cs` | Lightweight typed service locator initialized at boot for zero-overhead cross-system access without `FindObjectOfType`. |
| **GameEventBus** | `Core/GameEventBus.cs` | Zero-allocation struct-based pub/sub (`FruitSlicedEvent`, `ProjectileHitEvent`, `ComboChangedEvent`, `ScoreChangedEvent`, `LevelStateEvent`, `ModifierChangedEvent`, `SaveUpdatedEvent`). |
| **ObjectPool&lt;T&gt;** | `Core/ObjectPool.cs` | Generic pre-warmed pool for fruits, halves, projectiles, splash decals, juice particles, and floating score popups. |
| **LevelManager** | `Gameplay/LevelManager.cs` | Loads all 66+ JSON/ScriptableObject levels, configures mode, objectives, physics modifiers, spawns obstacles/bosses, evaluates 3-star win/loss criteria. |
| **FruitManager** | `Gameplay/FruitManager.cs` | Tracks active fruit entities, manages special fruit behaviors (Golden, Frozen, Rainbow, Giant, Mystery), handles hit points and clean despawn/recycling. |
| **FruitSpawner** | `Gameplay/FruitSpawner.cs` | Wave scheduler supporting simultaneous arcs, formations (fan, spiral, cascade, wall), survival waves, and endless escalation curves. |
| **FruitSlicingSystem** | `Gameplay/FruitSlicingSystem.cs` | Multi-touch pointer tracking, touch-to-`z=0`-plane world conversion, **continuous swept segment-vs-circle intersection** (prevents fast swipe tunneling), angle calculation, critical center bonus (`<= 0.35r`), spawning oriented left/right halves. |
| **LauncherController** | `Gameplay/LauncherController.cs` | Drag/aim touch input, angle clamping, recoil animation, special ammo selection, **physically exact trajectory preview** using active gravity & wind values. |
| **ProjectileController** | `Gameplay/ProjectileController.cs` | Swept sub-stepped ballistic motion, target/shield/barrier/bumper collision response, special payloads (Standard, Split-3, Piercing, Explosive, Freeze). |
| **TargetMovementSystem** | `Gameplay/TargetMovementSystem.cs` | Configurable motion profiles: Stationary, ArcBallistic, HorizontalPatrol, VerticalPatrol, CircularOrbit, FigureEight, BounceArena, MirroredPair, RandomDrift. |
| **PhysicsController** | `Gameplay/PhysicsController.cs` | Data-driven runtime physics modifier stack supporting all 10 modifiers (Earthquake, Wind, ReverseGravity, SlowMotion, SpeedRush, MirrorMovement, Darkness, Precision, Survival, Endless). |
| **BossController** | `Gameplay/BossController.cs` | Multi-phase boss state machine (Phase 1/2/3 armor breaks, telegraph attacks/barriers, fruit minion spawns, stun windows, victory explosion sequence). |
| **ScoreManager** | `Gameplay/ScoreManager.cs` | Base points, critical multiplier, accuracy multiplier, combo multiplier, remaining-ammo bonus, 3-star threshold evaluation. |
| **ComboManager** | `Gameplay/ComboManager.cs` | Sliding combo window, multi-slice blitz detection (3+ fruits in one swipe), rainbow chain bonus, fever/slow-mo trigger threshold. |
| **DifficultyManager** | `Gameplay/DifficultyManager.cs` | Endless/survival curve interpolation and world difficulty scaling (speed caps, fair minimum reaction windows). |
| **ProgressionManager** | `Progression/ProgressionManager.cs` | Coins, star totals, world unlocks, 14-fruit discovery codex, unlockable fruit skins / slice trails / launcher skins, achievements, deterministic daily challenges. |
| **SaveManager** | `Progression/SaveManager.cs` | Versioned JSON save (`schemaVersion = 1`), SHA-256 tamper/corruption checksum, atomic write-to-temp + `.bak` fallback, automatic recovery without crashing. |
| **AudioManager** | `Audio/AudioManager.cs` | Pooled `AudioSource` SFX bank with randomized pitch/volume variation, world music crossfading, independent Music & SFX mute/volume controls. |
| **HapticManager** | `Audio/HapticManager.cs` | Native iOS Core Haptics bridge (`FruitFrenzyHaptics.mm`) for Light/Medium/Heavy/Success/Warning/Combo patterns with Editor fallback & user toggle. |
| **UIManager** | `UI/UIManager.cs` | Manages all 14 screens, transitions, `SafeAreaFitter`, HUD bindings, reward popups, modal stack, back/pause handling. |
| **VFXManager** | `VFX/VFXManager.cs` | Pooled juice particles, splash rings, hit-stop trigger, controlled damped camera shake, floating score popups, darkness spotlight controller, slice ribbon trail. |

---

## 3. Data-Driven Configuration (100+ Level Ready)

- **`Assets/Resources/Data/fruits.json`** + **`FruitDefinitionSO`**: All 14 standard fruits + 5 special variants (radius, mass, base points, HP, color palette, slice SFX key, juice color, mesh/prefab keys, unlock requirements).
- **`Assets/Resources/Data/levels.json`** + **`LevelDefinitionSO`**: 66 complete level records spanning Worlds 1–6 (mode, objective type & target count, time/ammo/lives limit, star thresholds, active physics modifiers, wave/formation specs, obstacle placements, boss phase definitions).
- **`Assets/Resources/Data/progression.json`**: Skins (fruit skins, slice trails, launchers), achievements, daily challenge templates.

---

## 4. Coordinate Space & Touch Accuracy Contract

- Gameplay occurs on the **2.5D Action Plane `Z = 0`** (`X ∈ [-2.8, +2.8]`, `Y ∈ [-5.0, +5.0]` playable core frame inside a 9:16 camera frustum at `Z = -13.5`, `FOV = 36°`).
- Touch-to-world conversion intersects the camera ray against `new Plane(Vector3.back, Vector3.zero)`.
- Slicing tests the **exact 2D segment** `[prevWorldPos, currWorldPos]` against each active fruit's circle `(pos.xy, hitRadius)` so even ultra-fast 120 Hz finger flicks never skip through a fruit.
- Separation impulse aligns perpendicular to the swipe vector `dir = (curr - prev).normalized`, rotating the two Blender half-meshes so their flat interior cut faces expose cleanly toward the player camera!

---

## 5. Folder Layout

```text
D:\Documents\projects\fuits\
├── ENVIRONMENT_AUDIT.md
├── SKILL_AUDIT.md
├── DEVELOPMENT_ROADMAP.md
├── TECHNICAL_ARCHITECTURE.md
├── DESIGN_SYSTEM.md
├── README.md
├── BUILD_GUIDE.md
├── IOS_RELEASE_GUIDE.md
├── PROJECT_ARCHITECTURE.md
├── TEST_PLAN.md
├── BlenderAssets/
│   ├── scripts/               # Reproducible headless bpy generators
│   ├── blend/                 # Source .blend libraries (fruits, bosses, props, launcher)
│   ├── textures/              # Baked/generated PBR PNG maps
│   └── reviews/               # Multi-angle review_shots PNG contact sheets & QA JSON
├── tools/
│   ├── generate_audio.py      # Procedural original WAV SFX & music generator
│   ├── generate_data.py       # Deterministic generator for 66 levels + fruits + progression JSON
│   └── validate_project.py    # Automated structural, data, asset, and math test harness
└── FruitFrenzyUnity/
    ├── Packages/manifest.json
    ├── ProjectSettings/
    └── Assets/
        ├── Art/Models/        # Verified Unity-preset FBX exports
        ├── Art/Textures/      # Mobile-sized sRGB + OpenGL normal + MetallicSmoothness PNGs
        ├── Art/Shaders/       # Custom URP HLSL shaders
        ├── Audio/SFX/         # Original synthesized WAV sound effects
        ├── Audio/Music/       # 6 looping world ambient tracks
        ├── Editor/            # One-click Unity 6 project/scene/prefab/SO builder
        ├── Plugins/iOS/       # Native Objective-C++ Core Haptics bridge
        ├── Resources/Data/    # fruits.json, levels.json (66 levels), progression.json
        ├── Scripts/           # Modular C# runtime architecture (Core, Gameplay, Progression, Audio, VFX, UI)
        └── Tests/             # Unity NUnit EditMode & PlayMode tests
```
