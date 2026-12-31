# FRUIT FRENZY — Build Guide

## 1. Prerequisites
- **Unity Hub** + **Unity 6 (`6000.0.32f1` LTS or newer `6000.x`)** with the **iOS Build Support** module installed.
- **Blender 5.3.1** (optional — only needed if regenerating or modifying 3D models/textures).
- **Python 3.12** with `numpy` & `Pillow` (optional — only needed if regenerating audio/textures/levels or running `tools/validate_project.py`).

## 2. First-Time Unity 6 Setup
1. Open **Unity Hub → Projects → Add → Add project from disk** and select:
   `D:\Documents\projects\fuits\FruitFrenzyUnity`
2. Open the project in Unity 6. Wait for package resolution (`com.unity.render-pipelines.universal`, `com.unity.inputsystem`, `com.unity.ugui`, `com.unity.test-framework`).
3. In the top menu bar, click:
   **`Fruit Frenzy` → `Build Complete Project (One-Click)`**
   This automatically:
   - Configures iOS Portrait lock, Metal graphics, IL2CPP, ARM64, iOS 15.0+ target.
   - Generates `Assets/Settings/FruitFrenzy_URP.asset` & renderer data.
   - Creates `FruitJuiceLit` PBR materials mapped to all Blender PNG textures.
   - Converts all 47 fruit & sliced-half FBXs into ready-to-spawn prefabs under `Assets/Resources/Prefabs/Fruits/`.
   - Creates `Boot.unity`, `MainMenu.unity`, and `Gameplay.unity` and registers them in Build Settings.
4. Open `Assets/Scenes/Boot.unity` and press **Play** (use Game View set to `1080×1920 Portrait` or Device Simulator set to `iPhone 15 Pro` / `iPhone SE`).

## 3. Running Automated Unity Tests
1. Open **Window → General → Test Runner**.
2. Run **EditMode** tests (`Assets/Tests/EditMode/FruitFrenzyCoreTests.cs`).
3. Run **PlayMode** tests (`Assets/Tests/PlayMode/FruitFrenzyPlayModeTests.cs`).

## 4. Regenerating Assets (Optional)
```powershell
# Regenerate all botanical PBR textures
python BlenderAssets/scripts/generate_textures.py

# Rebuild Blender .blend sources & export Unity FBXs
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.EXE" --background --python BlenderAssets/scripts/build_fruits.py
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.EXE" --background --python BlenderAssets/scripts/build_bosses_and_props.py

# Render multi-angle visual review contact sheets
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.EXE" --background --python BlenderAssets/scripts/render_reviews.py

# Regenerate original WAV SFX & world music
python tools/generate_audio.py

# Regenerate fruits.json, levels.json (66 levels), and progression.json
python tools/generate_data.py

# Run local automated validation suite
python tools/validate_project.py
```

## 5. Exporting the iOS Xcode Project (From Windows or macOS)
1. **File → Build Profiles → iOS → Switch Platform**.
2. Ensure **Scenes**: `Boot`, `MainMenu`, `Gameplay` are checked.
3. Click **Build** and save to `Builds/iOS/`.
4. Transfer the generated `Builds/iOS/` Xcode workspace to a Mac running **macOS 14+/15+** and **Xcode 16+** to sign and build for iPhone. See [IOS_RELEASE_GUIDE.md](IOS_RELEASE_GUIDE.md).
