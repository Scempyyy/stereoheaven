<div align="center">
  <img src="www/music/logo.png" alt="STEREOHEAVEN Logo" width="110" />
  <h1>STEREOHEAVEN</h1>
  <p><em>A little heaven in every sound.</em></p>

  <p>
    <a href="https://scempyy.me/music/"><img src="https://img.shields.io/badge/Web%20App-Live-8b5cf6?style=for-the-badge" alt="Web App" /></a>
    <a href="https://scempyy.me/music/party/"><img src="https://img.shields.io/badge/Party%20Aux%20DJ-Live-a78bfa?style=for-the-badge" alt="Party Aux DJ" /></a>
    <a href="https://github.com/Scempyyy/stereoheaven/issues"><img src="https://img.shields.io/badge/Android-Capacitor%20APK-6d28d9?style=for-the-badge" alt="Android APK" /></a>
  </p>

  <p>
    Minimal, dark-violet cloud music player, Studio FX workstation, Party Aux DJ, and native Android app with background <code>MediaPlaybackService</code>.
  </p>
</div>

---

## Quick Links

- **Live Web & PWA:** https://scempyy.me/music/
- **Party Aux DJ:** https://scempyy.me/music/party/
- **Portfolio:** https://scempyy.me/
- **Report Bugs / Feature Requests:** https://github.com/Scempyyy/stereoheaven/issues
- **Version History & Changelog:** [CHANGELOG.md](CHANGELOG.md) · [GitHub Releases](https://github.com/Scempyyy/stereoheaven/releases)
- **Business & Feedback:** `business.scempyy@outlook.com`

---

## Core & Hidden Features (Most People Miss These)

### Audio Engine & Studio FX
- **Adaptive 96k / 160k / 320kbps Quality:** Switch between Data Saver (`96kbps`), Normal (`160kbps`), and Extreme (`320kbps`) inside **Studio Tools → Playback & AI**.
- **Volume Normalization & Gapless Playback:** Built-in Web Audio preamp normalization for consistent loudness and automatic trailing-silence trim for seamless transitions.
- **5-Band EQ & Presets:** Custom 5-band equalizer (`Flat`, `Bass Beast`, `Vocal`, `Night`), **Bass Boost** (`+15dB`), **Echo / Reverb**, and **Playback Speed** (`0.75x – 1.5x`).
- **8D Spatial Audio & Split L/R Channels:** Rotating stereo panning and independent Left/Right ear channel routing.
- **Dual-Deck Crossfade:** Configurable `0–8s` smooth crossfade between tracks (`audioA` / `audioB` dual-deck engine).

### Lyrics & Discovery
- **Synced Lyrics + Live English Translation:** Click **Translate → EN** inside Synced Lyrics to translate any song line-by-line, adjust sync offset (`±0.5s`), tap any lyric line to seek, or copy quotes in one tap.
- **SponsorBlock Auto-Skip:** Automatically skips intros, outros, and mid-track promos.
- **A-B Drop Loop & Sleep Timer:** Loop any exact timestamp range (`Point A → Point B`) or auto-stop at end of track / custom minute timer.
- **Roborabbit AI DJ & Server Auto-Vibe:** Generate mood-based queues on demand or cycle **Shuffle Mode** between `OFF`, `Playlist Shuffle`, and `Taste Mix` (playlist + smart suggestions).

### Cloud, Social & Cross-Device
- **Google & Spotify OAuth + Account Linking:** Sign in with Google, Spotify, or a username/password account—or link Google & Spotify to an existing account anytime.
- **Automatic Spotify Playlist Sync:** Linking your Spotify account automatically imports your Spotify playlists straight into **Your Library → Cloud Playlists**.
- **Seamless Device Handoff:** Start listening on your phone and resume at the exact timestamp on your laptop (via the **Continue from Device** banner on Home).
- **Blend Playlists (`?blend=`):** Tap **Blend / Share** on any playlist to generate a shareable link that merges your music taste with a friend's.
- **Party Aux DJ & Live Party Room:** Full dual-deck DJ console (`/music/party/`), soundboard, live queue voting, and multi-device room sync.
- **In-App Offline Downloads:** Cache tracks directly inside the app (`stereoheaven-offline-v1`) for internet-free playback.
- **STEREOHEAVEN Stats:** Monthly & Yearly listening analytics—minutes listened, plays, unique singers, top artists, and top tracks with `‹ ›` month navigation.

### Power-User Shortcuts & Gestures
- **Desktop Shortcuts:** `Space` (Play/Pause) · `S` (Cycle Shuffle) · `M` (Mute) · `L` (Like) · `Q` (Queue) · `Shift + →/←` (Next/Prev) · `Cmd/Ctrl + K` (Search) · `?` (All Shortcuts)
- **Mobile Gestures:** Swipe right on any track row to quick-queue it, plus native lock-screen & Bluetooth media controls on Android.

---

## Tech Stack

- **Frontend / PWA:** Vanilla JS, Web Audio API (`BiquadFilter`, `DynamicsCompressor`, `StereoPanner`, `Convolver/Delay`), Cache API, HTML5/CSS3
- **Android Wrapper:** Capacitor + custom Java `MediaPlaybackService` & `Notification` media controls (`com.scempyy.app`)
- **Backend:** Python HTTP/API server (`scempyy-cloud-backend`) with OAuth 2.0, synced lyrics, stream resolution, and multi-device room sync

---

## Build Android APK

```bash
npm install
npx cap sync android
cd android && ./gradlew assembleDebug
```

The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## Creator & Socials

- **Portfolio:** https://scempyy.me/
- **Instagram:** [@scempyy_](https://instagram.com/scempyy_)
- **GitHub:** [@Scempyyy](https://github.com/Scempyyy)
- **Email / Business / Reviews:** `business.scempyy@outlook.com`
