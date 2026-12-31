# FRUIT FRENZY — Environment Audit (Phase 0)

**Audit Date:** 2026-12-31  
**Workspace:** `D:\Documents\projects\fuits`  
**Audit Method:** Direct local shell inspection (PowerShell 5.1, Python 3.12, Blender headless CLI, Git CLI, MCP status check). All values below are verified; no tools are claimed installed unless executed and confirmed.

---

## 1. Host System & Hardware

| Component | Verified Value | Pipeline Impact |
| :--- | :--- | :--- |
| **OS** | Windows 11 64-bit (`NT 10.0.26300.0`) | No native macOS/Xcode compilation; iOS archive/signing requires a Mac build host or cloud macOS CI. |
| **CPU** | 13th Gen Intel Core i5-13420H (12 logical processors) | Fast headless Blender CPU geometry/export & Python audio synthesis; CPU Cycles baking kept compact (`<= 1024px`, low samples). |
| **GPU** | Intel UHD Graphics (integrated, driver `32.0.101.7076`) | No dedicated CUDA/OptiX/HIP GPU. Use **BLENDER_EEVEE** / **Workbench** for quick previews and low-sample **CPU Cycles** (OpenImageDenoise available) only when baking final maps. |
| **RAM** | 15.64 GB total (7.04 GB free at audit time) | Avoid running heavy concurrent Blender bakes + Unity Editor simultaneously; keep batch Blender jobs modular (one family per headless invocation). |
| **Storage (C:)** | 245.9 GB free / 351.8 GB total | Ample space for Unity Hub + Unity 6 Editor (~10–15 GB if installed later). |
| **Storage (D:)** | 144.9 GB free / 157.3 GB total | Ample space for project sources, `.blend` libraries, FBX exports, textures, and audio. |

---

## 2. Installed & Verified Tooling

| Tool | Status | Version / Path | Verification Result |
| :--- | :--- | :--- | :--- |
| **AGY CLI** | INSTALLED | `1.6.5` (`C:\Users\barathraj\AppData\Local\agy\bin\agy.exe`) | Verified via `agy --version`. |
| **Blender** | INSTALLED | `5.3.1` (`C:\Program Files\Blender Foundation\Blender 5.3\blender.EXE`) | Verified via `--version` and `run_in_blender.py --which`. Build commit `6dba84d904e6` (2026-12-08). |
| **Blender Headless Tools** | INSTALLED | 45 scripts via `blender-core` (`run_in_blender.py --list`) | Verified JSON tool inventory (`qa_check`, `review_shots`, `export_asset`, `check_export`, `mesh_stats`, `make_lods`, `uv_pack`, `build_pbr_material`, `bake_maps`, etc.). |
| **Blender Live MCP** | OUTDATED / OFFLINE | Addon disk path `...\Blender\5.3\scripts\addons\blender_mcp.py` | Connection refused on `localhost:9876` (GUI not running; addon older than protocol 23). **Strategy:** Use deterministic headless `run_in_blender.py` / `blender --background --python` pipeline for all 3D production. |
| **Git** | INSTALLED | `2.55.0.windows.1` | Verified via `git --version`. Repo at `D:\Documents\projects\fuits`, branch `master`, 0 initial commits. |
| **Python** | INSTALLED | `3.12.10` | Verified packages: `PIL 13.0.0`, `numpy 2.5.0`, `yaml 6.0.3` (`scipy` missing). Used for procedural audio synthesis, texture packing, and data validation. |
| **Node.js / npm** | INSTALLED | `v22.23.5` / `10.9.9` | Verified. Sandbox blocks outbound `registry.npmjs.org` (`ENOTFOUND`). |
| **Sculta** | PRESENT | `C:\Users\barathraj\AppData\Local\Programs\Sculta\sculta.exe` | Folder verified present (secondary CAD/mesh engine; Blender 5.3.1 is primary per project spec). |
| **Material Maker** | PRESENT | `C:\Users\barathraj\AppData\Local\Programs\Material Maker\material_maker_1_8_windows` | Folder verified present (optional procedural PBR texture authoring). |
| **OpenImageDenoise** | PRESENT | `C:\Users\barathraj\AppData\Local\Programs\OpenImageDenoise` | Folder verified present. |
| **Legacy .NET Framework C#** | PRESENT (UNSUITABLE) | `csc.exe` v14.8.10001.0 (C# 5 only) | Incompatible with Unity 6 (.NET Standard 2.1 / C# 9+). Cannot compile Unity 6 scripts. |

---

## 3. Missing Required Dependencies

| Dependency | Status | Impact & Mitigation |
| :--- | :--- | :--- |
| **Unity Hub / Unity 6 Editor (6000.x LTS)** | **NOT INSTALLED** | Cannot run Unity Editor compilation, Bake Lighting, or PlayMode tests locally until installed. **Mitigation:** Author a complete, standards-compliant Unity 6 URP project with Editor bootstrap scripts (`Assets/Editor/FruitFrenzyProjectBuilder.cs`) that auto-create URP assets, materials, ScriptableObjects, prefabs, and scenes in one menu click after Unity 6 is installed. Validate C# structure, cross-references, GUID/meta conventions, and level data via automated Python validators. |
| **.NET 8/9 SDK (`dotnet`)** | **NOT INSTALLED** | Cannot run standalone `dotnet build` or NUnit CLI tests outside Unity. **Mitigation:** Pure C# core logic stays strictly Unity-standard; write standalone Python verification tests mirroring the exact slicing/trajectory/scoring/save schemas to validate all 66 levels and mathematical invariants. |
| **macOS + Xcode** | **UNAVAILABLE (Windows)** | Native iOS `.ipa` build, provisioning profiles, App Store Connect upload, and Core Haptics device testing require macOS 14+/15+ with Xcode 16+. Documented fully in `IOS_RELEASE_GUIDE.md`. |
| **winget / choco** | **RESTRICTED / MISSING** | `winget.exe` inaccessible in sandbox; `choco` not installed. |

---

## 4. Pipeline Optimization Decisions for This Machine

1. **Headless Blender 5.3.1 Batch Pipeline:** Run compact modular Python `bpy` scripts via `blender --background --python` so peak RAM stays well below 2 GB per job and every `.blend` + `.fbx` export is reproducible.
2. **Mobile-First Poly & Texture Budgets:** Every whole fruit targets `350–1,200` tris (clean silhouette with beveled stems/calyx), sliced halves `250–900` tris each, bosses `1,800–3,800` tris. Textures are crisp baked/generated PNGs at `512×512` (standard fruits) and `1024×1024` (bosses/launcher/atlas) — fast to build on CPU and ideal for iPhone VRAM!
3. **Pure Procedural Original Assets:** Zero paid third-party generators, zero copyrighted textures/audio. All fruit skins, sliced interiors, PBR maps, 3D geometry, SFX WAVs, and looping music tracks are synthesized cleanly on-disk.
4. **Verified Checkpoints:** Every Blender asset batch runs `qa_check`, FBX export (`unity` preset), `check_export` re-import verification, and `review_shots` PNG contact sheets visually inspected before moving forward.
