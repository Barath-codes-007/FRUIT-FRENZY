# FRUIT FRENZY — Skill Audit (Phase 0)

**Audit Date:** 2026-12-31  
**Total Verified Installed Skills:** 116 (`43` in `.agents/skills`, `52` in `.gemini/config/skills`, `21` in `builtin/skills`) + `studio-playbook` plugin.

---

## 1. Installed & Relevant Skills (Reused in This Project)

| Domain | Skill Name | Location | Status | Role in FRUIT FRENZY |
| :--- | :--- | :--- | :--- | :--- |
| **Blender Core** | `blender-core` | `.gemini/config/skills/blender-core` | VERIFIED (`run_in_blender.py --list` OK) | Headless CLI execution of 45 Blender 5.3.1 automation scripts. |
| **Blender Modeling** | `blender-hardsurface-modeling` | `.gemini/config/skills/blender-hardsurface-modeling` | INSTALLED | Launcher, shields, moving barriers, bounce pads, rotating rings. |
| **Blender Sculpting / Organic** | `blender-sculpting` | `.gemini/config/skills/blender-sculpting` | INSTALLED | Organic fruit silhouettes & boss fruit forms. |
| **Blender UV & Retopo** | `blender-retopology-uv` | `.gemini/config/skills/blender-retopology-uv` | INSTALLED | Clean UVs for fruit skins and flat sliced interiors. |
| **Blender Materials** | `blender-pbr-materials` | `.gemini/config/skills/blender-pbr-materials` | INSTALLED | Principled BSDF materials (waxy apple, dimpled citrus, fuzzy peach, juicy flesh). |
| **Blender Texture Baking** | `blender-texture-baking` | `.gemini/config/skills/blender-texture-baking` | INSTALLED | Baking procedural shaders to portable PNG maps (Albedo, Normal, Metallic/Smoothness). |
| **Blender Optimization** | `blender-game-optimization` | `.gemini/config/skills/blender-game-optimization` | INSTALLED | Mobile triangle budgets, draw calls, LOD planning. |
| **Blender Asset QA** | `blender-asset-qa` | `.gemini/config/skills/blender-asset-qa` | INSTALLED | Automated topology, normal, contact, UV checks + `review_shots` PNG sheets. |
| **Blender Export** | `blender-export-pipelines` | `.gemini/config/skills/blender-export-pipelines` | INSTALLED (`references/unity.md`) | FBX Unity 6 export preset (`-Z` forward, `Y` up, `FBX All`, `bake_space_transform`), `check_export` round-trip. |
| **Blender Lookdev / Render** | `blender-lighting-lookdev`, `blender-rendering` | `.gemini/config/skills/` | INSTALLED | Studio preview renders of completed asset lineup. |
| **Game UI / UX** | `ui-ux-pro-max`, `ux-methodology-process`, `ux-methodology-design`, `visual-identity`, `no-ai-design-slop` | `.agents/skills/` | INSTALLED | Locking original arcade visual identity, portrait HUD ergonomics, Fitts's Law touch targets, safe areas. |
| **Typography & Readability** | `typeface-pairing`, `typography-accessibility`, `microtypography` | `.gemini/config/skills/` | INSTALLED | Crisp, high-contrast mobile arcade numerals & HUD hierarchy. |
| **Motion & Game Feel** | `motion-art-direction`, `animation-principles` | `.gemini/config/skills/` | INSTALLED | Hit-stop, squash-and-stretch, easing curves, combo pops, screen transitions. |
| **CAD / Mesh Utility** | `sculta` | `.gemini/config/skills/sculta` | INSTALLED (`sculta.exe` present) | Optional precision mechanical parts (unused unless needed; Blender 5.3.1 handles all exports). |

---

## 2. Missing Capabilities (Not Currently Installed Locally)

No native **Unity 6**, **C#**, **Game Audio**, or **iOS Native** agent skills were found in the local skill directories.

| Missing Domain | Why Not Installed Automatically | Candidate Trusted Skills Discovered (`skills.sh`) |
| :--- | :--- | :--- |
| **Unity 6 / URP Engine** | Sandbox blocks outbound npm/GitHub (`registry.npmjs.org` `ENOTFOUND`). Installation requires user approval + network access. | `lynricsy/hyperskills@unity`, `scenario-labs/skills@scenario-unity-expert`, `sickn33/agentic-awesome-skills@unity-developer`, `unity-technologies/skills@unity-cli` |
| **Unity Architecture / ScriptableObjects** | Same network/sandbox restriction. | `eyenpi/unity-systems-skills@unity-reusable-systems`, `alterlab-ieu/alterlab_gameforge@game-unity-specialist` |
| **Modern C# Patterns** | Same network/sandbox restriction. | `codewithmukesh/dotnet-agent-kit@modern-csharp`, `foxminchan/bookworm@csharp-type-design-performance` |
| **Unity Mobile Audio / VFX / Testing** | No dedicated Unity Shader Graph / Core Haptics skills installed. | Covered directly via clean Unity 6 URP C#/HLSL/Shader APIs, custom `FruitFrenzyHaptics.mm` Objective-C++ Core Haptics plugin, and NUnit EditMode/PlayMode test suites. |

### Recommended Install Commands (Optional — User Can Run Outside Sandbox)
```bash
npx skills add unity-technologies/skills@unity-cli -g -y
npx skills add eyenpi/unity-systems-skills@unity-reusable-systems -g -y
npx skills add lynricsy/hyperskills@unity -g -y
```

---

## 3. Verification Note
- `blender-core` was executed live against **Blender 5.3.1** and returned 45 verified tool entries.
- No third-party skills were falsely marked as installed.
