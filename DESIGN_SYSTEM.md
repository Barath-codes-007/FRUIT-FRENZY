# FRUIT FRENZY — Visual Identity & Design System

**Art Direction:** *Sun-Drenched Artisanal Arcade* — tactile, vibrant, juicy 2.5D realism with crisp high-contrast silhouettes against calm atmospheric depth. Never flat vector clipart, never muddy dark neon slop.

---

## 1. Brand Personality Keywords
1. **Crisp** — sharp slicing feedback, bright specular rinds, instantaneous touch response.
2. **Juicy** — translucent fruit interiors, wet juice droplets, squash-and-stretch impact pops.
3. **Tactile** — brushed brass & warm cedar launcher, weighted physics halves, haptic micro-ticks.
4. **Joyful** — sunlit orchard palettes shifting cleanly across 6 distinct themed worlds.
5. **Fair** — strong figure-ground separation so every target, shield, and obstacle reads in `<150 ms`.

---

## 2. World Color Palettes (Cohesive Progression)

| World | Background Top → Bottom | Ground / Accent | Target Rim Light |
| :--- | :--- | :--- | :--- |
| **1. Classic Orchard** | `#7FD0F2` → `#EAF6D4` (Morning Sky) | `#5A3921` Cedar / `#78B833` Leaf | `#FFF4CC` Warm Sun |
| **2. Moving Jungle** | `#1F6E5C` → `#BFE09A` (Canopy Mist) | `#3B2818` Bark / `#F59E0B` Amber | `#D9FFB3` Canopy Ray |
| **3. Bounce Arena** | `#2D4A8C` → `#7BC8F6` (Terrace Court) | `#E06D3B` Terracotta / `#F8FAFC` Chalk | `#FFFFFF` Daylight |
| **4. Spinning Galaxy** | `#131633` → `#3C2A6E` (Deep Indigo Dusk) | `#67E8F9` Cyan Orbit / `#F472B6` Nebula | `#C4B5FD` Star Rim |
| **5. Obstacle Factory** | `#2B303A` → `#5E6B7A` (Brushed Slate) | `#D97706` Hazard Brass / `#38BDF8` Steel | `#FDE68A` Sodium Lamp |
| **6. Fruit Boss Arena** | `#4C1130` → `#D9532F` (Royal Sunset) | `#F5C542` Gold Trim / `#24101A` Obsidian | `#FFE082` Dramatic Key |

---

## 3. UI Palette & Contrast Tokens

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `Surface.Cream` | `#FFF8EC` | Primary modal panels, cards, HUD score pill backing (light contrast). |
| `Surface.Espresso` | `#231914` | Primary dark overlay / HUD contrast backing (`88%` alpha). |
| `Ink.Primary` | `#231914` | Dark text on cream surfaces (contrast > 14:1). |
| `Ink.Inverse` | `#FFF8EC` | Crisp text on dark/world backgrounds (contrast > 12:1). |
| `Accent.Citrus` | `#FF7A1A` | Primary CTA buttons (`PLAY`, `NEXT LEVEL`, `RETRY`). |
| `Accent.Lime` | `#46B93C` | Victory states, completed stars, unlocked badges. |
| `Accent.Berry` | `#E11D48` | Hearts/lives, danger telegraph, failed state header. |
| `Accent.Gold` | `#F5B700` | Coins, 3-star fills, Golden fruit highlights, critical hits. |
| `Accent.Frost` | `#38BDF8` | Frozen modifier, ice fruit, shield durability indicator. |

---

## 4. Typography & Mobile Ergonomics
- **Display / Score Numerals:** Bold rounded geometric grotesque with tabular lining digits (Bundled fallback: Liberation/System Bold SDF asset generated via Unity TMP Font Creator; clean sans-serif hierarchy with crisp outline/shadow).
- **Hierarchy:**
  - Score Counter: `64 px` bold tabular numerals, slight upward punch (`1.18×`) on score increment.
  - Combo Badge: `48 px` bold angled `−4°` pop-in with color ramp (`2×` Lime → `4×` Citrus → `6×` Berry → `8×+` Gold).
  - Section Title: `42 px` bold tracking `+0.02em`.
  - Body / Objective Copy: `26–30 px` medium (`>= 4.5:1` contrast).
- **Touch Targets:** Minimum `96×96 px` (`~48 pt`) on every button, `16 px` minimum safe gutter, all HUD elements anchored inside `SafeAreaFitter` avoiding Dynamic Island / notch / home indicator.

---

## 5. 4-Move Motion Vocabulary
1. **Elastic Pop (`easeOutBack`, 0.22s):** Menu buttons, stars stamping in, fruit unlock cards, reward badges.
2. **Crisp Slice Snap (hit-stop `0.038s` + velocity impulse):** Instant impact weight on slices & critical hits.
3. **Damped Spring Settle (`damping 0.72`, 0.35s):** Floating score pops, combo counter pulses, panel slides.
4. **Ambient Drift (slow sine loops):** Floating orchard leaves, gently bobbing menu hero fruit, rotating galaxy rings.
