# FRUIT FRENZY — Project Architecture Reference

For the concise Phase 0 design spec, see [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md). This document reflects the **delivered codebase**.

## Runtime C# Modules (`FruitFrenzyUnity/Assets/Scripts/`)

| Folder / File | Key Classes | Role |
| :--- | :--- | :--- |
| `Core/GameTypesAndRegistry.cs` | `GameState`, `GameMode`, `ObjectiveType`, `MovementPattern`, `SpecialFruitType`, `PhysicsModifierType`, `ProjectileType`, `QualityTier`, `ServiceRegistry` | Shared enums and typed service locator. |
| `Core/GameEventBus.cs` | `GameEventBus` + 6 readonly event structs | Zero-allocation decoupled event bus. |
| `Core/ObjectPool.cs` | `ObjectPool<T>` | Pre-warmed generic pool minimizing mobile GC pressure. |
| `Core/DataModels.cs` | `FruitDatabase`, `LevelDatabase`, `ProgressionDatabase`, `SaveData` | JSON-serializable data schema for 19 fruits, 66+ levels, cosmetics, achievements, daily challenges, and saves. |
| `Core/GameManager.cs` | `GameManager` | App state machine, frame-rate & quality settings, pause, hit-stop stack, level routing. |
| `Core/RuntimeBootstrap.cs` | `RuntimeBootstrap`, `GameplaySceneInstaller` | Auto-spawns persistent services before scene load and scene gameplay systems. |
| `Gameplay/PhysicsController.cs` | `PhysicsController` | Runtime solver for all 10 special physics modifiers + Freeze power-up. |
| `Gameplay/TargetMovementSystem.cs` | `TargetMovementSystem` | 9 deterministic motion patterns inside safe portrait arena bounds. |
| `Gameplay/FruitEntity.cs` | `FruitEntity` | Pooled/spawned fruit target & flying cut half with hit-flash & freeze shader overrides. |
| `Gameplay/FruitSlicingSystem.cs` | `FruitSlicingSystem` | Accurate touch-to-plane ray intersection + continuous swept segment-circle slicing. |
| `Gameplay/FruitSpawner.cs` | `FruitSpawner` | Arc/fan/mirror wave scheduler, shooter gallery formations, survival & endless scaling. |
| `Gameplay/FruitManager.cs` | `FruitManager` | Loads Blender FBX prefabs from `Resources/Prefabs/Fruits/` (with fallback primitives), triggers special powers, spawns oriented L/R cut halves. |
| `Gameplay/LauncherController.cs` | `LauncherController` | Drag-to-aim launcher with real-time wind+gravity trajectory arc preview & special ammo payloads. |
| `Gameplay/ProjectileController.cs` | `ProjectileController` | Swept projectile flight, wall/bumper bounce, shield blocks, explosive/piercing/freeze logic. |
| `Gameplay/ObstacleController.cs` | `ObstacleController` | Moving barriers, curved steel shields, terracotta bounce bumpers, rotating rings, crates. |
| `Gameplay/BossController.cs` | `BossController` | Multi-phase giant boss state machine with armor breaks & minion spawns. |
| `Gameplay/ScoreComboDifficulty.cs` | `ScoreManager`, `ComboManager`, `DifficultyManager` | Scoring, critical multipliers, combo windows, rainbow boost, 3-star calculation, wave scaling. |
| `Gameplay/LevelManager.cs` | `LevelManager` | Level lifecycle, world theming, obstacle/boss spawning, win/loss evaluation. |
| `Progression/SaveManager.cs` | `SaveManager` | Versioned JSON envelope, SHA-256 checksum, atomic write & `.bak` recovery. |
| `Progression/ProgressionManager.cs` | `ProgressionManager` | Coins, stars, world unlocks, 14-fruit codex, cosmetics shop, 15 achievements, daily challenges. |
| `Audio/AudioManager.cs` | `AudioManager` | Pooled SFX voices with pitch jitter + crossfading world music tracks. |
| `Audio/HapticManager.cs` | `HapticManager` | Native iOS Core Haptics bridge wrapper with Editor safe no-op. |
| `VFX/VFXManager.cs` | `VFXManager` | Dynamic slice ribbon trail, juice particle bursts, splash decals, camera shake, floating popups, darkness spotlight overlay. |
| `UI/SafeAreaFitter.cs` | `SafeAreaFitter` | Automatic iPhone Dynamic Island / notch / home-indicator safe area anchor fitting. |
| `UI/UIManager.cs` | `UIManager` | All 14 functional, connected screens following `DESIGN_SYSTEM.md`. |

## Shaders & Native Plugins
- `Assets/Art/Shaders/FruitJuiceLit.shader` — Custom mobile URP HLSL shader (normal map, `MetallicSmoothness`, wrapped diffuse, rim light, hit-flash, freeze tint).
- `Assets/Art/Shaders/SliceTrail.shader` — Soft glowing blade ribbon trail shader.
- `Assets/Art/Shaders/DarknessSpotlight.shader` — Portrait-aspect radial spotlight mask for the `Darkness` physics modifier.
- `Assets/Plugins/iOS/FruitFrenzyHaptics.mm` — Native Objective-C++ `UIImpactFeedbackGenerator` / `UINotificationFeedbackGenerator` / `UISelectionFeedbackGenerator` plugin.
