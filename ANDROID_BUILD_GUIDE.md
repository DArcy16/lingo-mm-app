# Lingo MM — Standalone Android App Guide

This is a **separate, standalone Android project** for **Lingo MM** powered by **Capacitor 6** wrapping the exact Next.js app — **100% identical UI, identical bilingual design, all 432 lessons (A1–C2), 300 Daily Vocab packs (2,400 words), and the Placement Test skip flow**, all bundled offline inside your APK/AAB. Your original web app repository is completely untouched.

---

## Quick Start (3 Steps to APK / Play Store AAB)

### 1. Install Dependencies & Build Offline Bundle
Requires **Node.js 18+** (Node 20 LTS recommended) and **Android Studio** (JDK 17 + Android SDK 34).

```bash
cd lingo-mm-android
npm install
npm run android:sync
```

`npm run android:sync` runs `next build` (static export to `out/`) and copies the entire compiled app + all 432 lessons and 300 Daily Vocab packs into `android/app/src/main/assets/public/`.

### 2. Open in Android Studio
```bash
npm run android:open
```
*(Or in Android Studio: **File → Open** and select the `lingo-mm-android/android` folder.)*

### 3. Run or Export APK / AAB
- **Run on Phone / Emulator**: Click the green **Run ▶** button.
- **Build Debug APK**: **Build → Build Bundle(s) / APK(s) → Build APK(s)**
  - Output: `android/app/build/outputs/apk/debug/app-debug.apk`
- **Build Google Play Release Bundle (`.aab`)**: **Build → Generate Signed Bundle / APK → Android App Bundle**

Or build via Gradle on the command line:
```bash
cd android
./gradlew assembleDebug
```

---

## What's Pre-Configured for Android
- **App ID & Name**: `com.lingomm.app` / `Lingo MM` (editable in `capacitor.config.ts` and `android/app/build.gradle`)
- **Native Hardware Back Button**: `src/components/AndroidNativeBridge.tsx` navigates back through `/lesson`, `/vocab`, `/placement-test`, and `/dashboard`, and exits cleanly at the root screen.
- **Theme-Synced Status Bar**: Automatically switches between Lingo MM light teal (`#006D77`) and dark mode (`#1A2E35`).
- **Branded Launcher Icons & Splash Screens**: Generated from `public/icons/icon-512.png` across all Android density buckets (`mdpi`–`xxxhdpi`).
- **Offline Audio & TTS Support**: `AndroidManifest.xml` includes `INTERNET`, `RECORD_AUDIO`, `VIBRATE`, and the Android 11+ `<queries>` intent for system Text-to-Speech.

---

## Updating Content Later
Whenever you add new lesson JSON files to `public/data/lessons/` or new vocab days to `public/data/vocab/`:
```bash
npm run android:sync
```
Then rebuild your APK/AAB in Android Studio.
