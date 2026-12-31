# FRUIT FRENZY — Test Plan & Verification Status

Honest status distinguishing **verified locally** vs **pending Unity 6 Editor / iOS device execution**.

---

## 1. Executed & Verified Locally (`Windows Host`)

| Suite / Check | Tool | Status |
| :--- | :--- | :--- |
| **Blender 5.3.1 Fruit & Half Library (47 FBXs)** | `build_fruits.py` + `fruits_build_report.json` | VERIFIED — 14 sculpted whole fruits, 28 balanced L/R cut halves (Banana fixed from 64/336 → 176/176 tris), 5 special fruits. |
| **Blender 5.3.1 Bosses, Launchers & Props (13 FBXs)** | `build_bosses_and_props.py` | VERIFIED — 3 bosses, 3 launcher skins, 7 obstacles/props exported with Unity 6 FBX preset. |
| **Blender Mobile Budget & Round-Trip FBX Check** | `run_in_blender.py` (`mesh_stats`, `check_export`) | VERIFIED — `Prop_Pedestal` 76 tris (`pass: true`); `Fruit_Watermelon_HalfL.fbx` 514 tris, 3 materials, valid UVs, zero empty meshes (`path_mode='STRIP'` textures remap in Unity). |
| **Visual Contact Sheet Inspection** | `render_reviews.py` + visual PNG review | VERIFIED — Inspected `fruits_lineup_front.png`, `props_bosses_lineup.png`, and `sliced_interiors_closeup.png`. |
| **Original Procedural Audio Synthesis** | `tools/generate_audio.py` | VERIFIED — 35 SFX WAVs + 6 world music WAV loops verified non-silent & valid headers. |
| **Automated Project Validation Harness** | `python tools/validate_project.py` | See live run output below (checks 19 fruits, 66 levels, 10 modifiers, 3 bosses, all FBXs, textures, audio, math invariants, C# brace balance & class inventory). |

---

## 2. Automated Unity Tests Authored (Requires Unity 6 Editor to Execute)

- **EditMode:** `FruitFrenzyUnity/Assets/Tests/EditMode/FruitFrenzyCoreTests.cs`
  - Swept segment fast-swipe intersection & miss rejection.
  - SHA-256 save tamper detection.
  - `BounceArena` boundary clamping.
  - 66-level / 6-world database loading.
- **PlayMode:** `FruitFrenzyUnity/Assets/Tests/PlayMode/FruitFrenzyPlayModeTests.cs`
  - `ScoreManager` + `ComboManager` event integration and critical bonus math.

---

## 3. Manual QA Checklist (Once Built in Unity 6 & Xcode on iPhone)

1. **Slicing Accuracy:** Rapid diagonal/zigzag swipes across 4+ simultaneous fruits — confirm zero tunneling and accurate cut-half separation angle.
2. **Shooter & Trajectory:** Drag aiming at ±60° with active Wind (World 2 L15) and Reverse Gravity (World 3 L25) — confirm preview arc matches real projectile flight.
3. **Obstacles:** Bank shots off Bounce Bumpers, deflections off Steel Shields (bypassed by `Piercing` ammo), blocking by Moving Barriers.
4. **All 10 Physics Modifiers:** Confirm each modifier pulses cleanly, displays fair visual cue (e.g. spotlight follows finger in `Darkness`), and resets cleanly on level retry.
5. **Boss Encounters:** Verify L58, L61, and L66 phase transitions (Phase 1 → 2 → 3), minion spawning, HP bar updates, and victory fanfare.
6. **14-Screen Navigation & Safe Area:** Walk every button on iPhone SE (`16:9`) and iPhone 15/16 Pro (`19.5:9` Dynamic Island) confirming zero clipping and `>= 48pt` tap targets.
7. **Save & Corruption Recovery:** Force-close mid-session, corrupt primary `fruit_frenzy_save.json`, relaunch — confirm automatic `.bak` recovery without crash.
8. **Audio & Haptics:** Toggle Music, SFX, and Haptics independently in Settings; verify silent switch respect and ProMotion 120 Hz smoothness.
9. **Performance Budget:** Profile in Unity Profiler on device targeting `<= 16.6 ms/frame` (60 FPS) and `< 150 MB` total texture/audio memory.
