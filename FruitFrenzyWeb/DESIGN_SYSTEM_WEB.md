# FRUIT FRENZY WEB — Design System (`Sun-Drenched Artisanal Arcade`)

## Brand Personality
| Keyword | Visual Translation |
| :--- | :--- |
| **Crisp** | Sharp blade gleams, tight `1–2px` specular rim borders, zero blurry glass soup. |
| **Juicy** | Studio-rendered Blender 2.5D fruit sprites exposing vibrant cross-sections on slice. |
| **Tactile** | Warm cedar/espresso bevel shadows (`0 4px 0`), physical button press depression (`translateY(2px)`). |
| **Joyful** | Sun-drenched cream & morning-sky surfaces transitioning across all 6 distinct world palettes. |
| **Fair** | High figure-ground contrast (`> 10:1` primary text, crisp target silhouettes, clear telegraphs). |

## Typography
- **Display / Score Numerals:** `Bricolage Grotesque` (600, 700, 800) with `font-variant-numeric: tabular-nums` — expressive optical warmth built for arcade impact at 48–96px.
- **UI / Body Copy:** `Plus Jakarta Sans` (400, 500, 600, 700, 800) — clean legibility down to 12px across desktop and mobile.
- **Fallback Stack:** `'Bricolage Grotesque', system-ui, -apple-system, sans-serif` (ensures crisp offline typography).

## Color Tokens (`16` semantic tokens)
- `--cream`: `#FFF8EC` (primary light panel / card surface)
- `--cream-soft`: `#F6EBD8` (recessed pill / chip backing)
- `--espresso`: `#231914` (primary ink & dark HUD contrast surface)
- `--espresso-muted`: `#5B473C` (secondary ink)
- `--espresso-soft`: `#3A2A22` (dark elevated card)
- `--border-warm`: `rgba(35, 25, 20, 0.14)`
- `--citrus`: `#FF7A1A` (primary CTA & arcade energy)
- `--citrus-bright`: `#FF9B42`
- `--citrus-deep`: `#D8570A`
- `--lime`: `#3DA832` (victory, unlocked, Slice accents)
- `--berry`: `#E11D48` (lives, boss bar, failure accents)
- `--gold`: `#F5B700` (coins, 3-star fills, critical hits)
- `--gold-deep`: `#C58800`
- `--frost`: `#0EA5E9` (freeze modifier, Shooter shield indicators)
- `--plum`: `#7C3AED` (mystery special fruit / galaxy accent)
- `--shadow-tactile`: `rgba(35, 25, 20, 0.22)`

## Texture Decision
- Subtle `2.8%` opacity SVG fractal-noise orchard paper grain overlay (`pointer-events: none`) unifying the sun-drenched sky gradients and cream panels without muddying sprites or hurting mobile FPS.

## 4-Move Motion Vocabulary
1. **ELASTIC POP** (`cubic-bezier(0.34, 1.56, 0.64, 1)`, `220ms`) — primary CTAs, stars stamping in, unlock cards.
2. **CRISP SLICE** (`38ms` hit-stop + oriented half impulse + blade ribbon) — slicing, critical cuts, boss hits.
3. **SPRING SETTLE** (`cubic-bezier(0.22, 1, 0.36, 1)`, `320ms`) — score counters, screen transitions, drawer reveals.
4. **ORCHARD DRIFT** (`6–9s` slow sinusoidal hover) — landing hero fruits, world crests, ambient orchard leaves.
