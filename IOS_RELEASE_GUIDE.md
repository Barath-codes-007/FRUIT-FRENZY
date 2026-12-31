# FRUIT FRENZY — iOS Release & Signing Guide

Native iPhone `.ipa` compilation, provisioning profile signing, Core Haptics device testing, and App Store Connect submission **require a macOS build host with Xcode 16+**.

---

## 1. macOS / Xcode Requirements
- **Hardware:** Apple Silicon Mac (M1/M2/M3/M4) running **macOS 14 Sonoma** or **macOS 15 Sequoia**.
- **IDE:** **Xcode 16+** with iOS SDK installed.
- **Membership:** Active **Apple Developer Program** account ($99/year).
- **Frameworks Linked:** `UIKit.framework` and `CoreHaptics.framework` (used by `Assets/Plugins/iOS/FruitFrenzyHaptics.mm` — verify present in *Build Phases → Link Binary With Libraries*).

## 2. Project Settings Pre-Configured for iOS
- **Bundle Identifier:** `com.fruitfrenzystudio.fruitfrenzy` (update to your team's reverse-DNS ID before signing).
- **Orientation:** Portrait only (`requiresFullScreen = true`).
- **Minimum iOS Version:** `15.0` (covers iPhone 8 / SE 2nd gen through iPhone 16 Pro Max).
- **Scripting Backend:** `IL2CPP` / **Architecture:** `ARM64`.
- **Graphics API:** `Metal` (URP Forward, single-pass, MSAA 2x Balanced / 4x High, HDR off for optimal mobile fill-rate & battery).
- **ProMotion:** Supports 120 Hz on Pro models via toggle in Settings (`CADisableMinimumFrameDurationOnPhone = true` recommended in `Info.plist`).

## 3. Adding `Info.plist` Entry for 120 Hz ProMotion
Open `Unity-iPhone/Info.plist` in Xcode and ensure:
```xml
<key>CADisableMinimumFrameDurationOnPhone</key>
<true/>
```

## 4. Device Testing & Archive Checklist
1. Open `Unity-iPhone.xcworkspace` in Xcode.
2. Select target **Unity-iPhone → Signing & Capabilities → Team** and pick your Apple Developer Team.
3. Connect an iPhone via USB, unlock Developer Mode, select the device, and press **Run (⌘R)** to verify:
   - Dynamic Island / notch / home indicator safe areas.
   - Touch slicing responsiveness & fast-flick accuracy.
   - Core Haptics pulses on slice, critical hit, combo, and level clear.
   - Audio playback across silent-switch toggle & background/resume state saving.
   - Steady 60 FPS (120 FPS on ProMotion) and low thermal load.
4. Choose **Product → Destination → Any iOS Device (arm64)** and run **Product → Archive**.
5. In Organizer, click **Distribute App → TestFlight & App Store Connect** and upload.

## 5. App Store Asset Requirements
- **App Icon:** `1024×1024` RGB PNG (no alpha channel).
- **Screenshots:** `6.9"` (`1320×2868`), `6.7"` (`1290×2796`), `6.5"` (`1284×2778`), and `5.5"` (`1242×2208`) Portrait captures.
- **Privacy Nutrition Label:** Data Not Collected (all progress & settings stored strictly locally via `Application.persistentDataPath`).
- **Age Rating:** `4+` (stylized fruit slicing/shooting arcade, no violence or ads).
