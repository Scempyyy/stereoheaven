# STEREOHEAVEN

> *A little heaven in every sound.*

Minimal, dark-violet cloud music player, Studio FX workstation, Party Aux DJ, and native Android (Capacitor) app with background `MediaPlaybackService`.

- **Live Web & PWA:** https://scempyy.me/music/
- **Party Aux DJ:** https://scempyy.me/music/party/
- **Portfolio:** https://scempyy.me/

## Features
- 320kbps adaptive streaming with smart fallback
- Synced lyrics with duration matching, offset controls & quote copy
- 5-Band EQ, Bass Boost, Echo, Spatial 8D, Split Audio & Visualizer
- Multi-device Party Room sync & live queue voting
- Native Android background playback, lock-screen controls & hardware back navigation

## Build Android APK
```bash
npm install
npx cap sync android
cd android && ./gradlew assembleDebug
```
