# FRUIT FRENZY WEB — Browser & Device Compatibility Report

Every row below distinguishes **directly tested** configurations in this session from **architecturally targeted** browsers that require real external devices for physical sign-off.

---

## Directly Tested (Verified Live via Chromium CDP)

| Environment | Engine / Version | Result | Evidence |
| :--- | :--- | :--- | :--- |
| **Windows 11 — Chromium (Headless, SwiftShader WebGL)** | Chromium 1260 (Playwright cache) | **PASS** | `0` page errors, `0` console errors, Mode A Fruit Slice & Mode B Fruit Shooter verified live with real pointer swipes/clicks & scoring, `localStorage` save persisted across page reload. |

### Reference Viewports Tested (`0 / 13` Horizontal Overflow Failures)

| Viewport | Category | `scrollWidth <= innerWidth` | Status |
| :--- | :--- | :--- | :--- |
| `320 × 568` | Compact phone portrait | `320 <= 320` | **PASS** (visually inspected — single-row TopNav) |
| `360 × 640` | Android phone portrait | `360 <= 360` | **PASS** |
| `375 × 812` | iPhone X/13 mini portrait | `375 <= 375` | **PASS** |
| `390 × 844` | iPhone 14/15 portrait | `390 <= 390` | **PASS** (visually inspected — landing & live Slice HUD) |
| `430 × 932` | iPhone Pro Max portrait | `430 <= 430` | **PASS** |
| `768 × 1024` | iPad portrait | `768 <= 768` | **PASS** (visually inspected) |
| `1024 × 768` | iPad landscape | `1009 <= 1024` | **PASS** |
| `1280 × 720` | Standard laptop HD | `1265 <= 1280` | **PASS** (visually inspected — all screens + live Slice & Shooter) |
| `1366 × 768` | Laptop WXGA | `1351 <= 1366` | **PASS** |
| `1440 × 900` | MacBook Pro / Air | `1425 <= 1440` | **PASS** |
| `1920 × 1080` | Full HD desktop | `1905 <= 1920` | **PASS** |
| `2560 × 1440` | QHD monitor | `2560 <= 2560` | **PASS** |
| `3840 × 2160` | 4K UHD monitor | `3840 <= 3840` | **PASS** |

---

## Architecturally Supported (Not Physically Tested in This Windows Session)

These browsers share standard WebGL, Canvas 2D fallback (`Phaser.AUTO`), Pointer Events, Web Audio API, and `localStorage` implementations used by the app. Verify on physical devices before public launch:

- **Google Chrome (Desktop & Android):** Primary target; WebGL + Pointer Events + PWA install + Vibration API.
- **Microsoft Edge (Desktop):** Chromium-based; shares verified engine stack. (Local `msedge.exe` present; interactive MCP session requires launching Edge with `--remote-debugging-port`.)
- **Mozilla Firefox (Desktop & Android):** Standards-compliant WebGL/Canvas2D + Web Audio; note `backdrop-filter` and `navigator.vibrate` vary slightly by version.
- **Safari (macOS & iOS Mobile Safari):**
  - Safe-area insets (`env(safe-area-inset-*)`) configured for Dynamic Island / notch / home bar.
  - Web Audio autoplay unlocked cleanly on first pointer/touch gesture.
  - Note: Element-level Fullscreen API is restricted on iPhone Safari; `toggleFullscreen` fails gracefully with zero errors.
  - Note: `navigator.vibrate` is not supported on iOS Safari; haptic calls safely no-op.
