# STEREOHEAVEN Changelog & Version History

All notable releases of **STEREOHEAVEN** (`com.scempyy.app`).

---

## [v1.0.3] — 2026-12-14 (`versionCode 4`)

### New & Improved
- **Spotify-Matched Player & Queue Behavior**:
  - **Smart Previous (`>3s`)**: Tapping Previous after 3 seconds restarts the current track in both Web and native `MediaPlaybackService`; under 3 seconds goes back through `playBackStack`.
  - **Shuffled `NEXT FROM` & Repeat One**: Shuffling a playlist now shuffles `NEXT FROM` tracks cleanly without breaking manual Queue priority, and `Repeat One` loops natively even in the background.
  - **Post-Queue Suggestions Overhaul**: Added 44px track artwork thumbnails, instant `+ Queue` pill buttons, regional vibe/language lock (Punjabi/Hindi/DHH/English), and fixed empty suggestions on artists like Jxggi.
  - **Swipe Navigation**: Swipe left/right across Home, Search, Library, and Party tabs, and swipe down to dismiss Now Playing.
- **Sleep Timer (Native + Web)**: Fixed **End of Current Track** and timed Sleep Timer inside `MediaPlaybackService` so playback stops reliably even when the screen is off.
- **Cloud Profile Persistence**: Synced avatar, playlist covers, taste preferences, followed artists, pinned playlists, and listening stats across logins/logouts.
- **UI Polish**: Filled liked heart icon, deep dark-purple ambient background, and removed WebView tap-highlight & overlay flicker.

### Bug Fixes
- Guarded `player()`, `Now Playing`, `Lyrics`, and `seek` against `null` `state.current` after logout.
- Added `native_error` fallback on `nativeSkip` so skipped native tracks never stall.
- Reset stale `state.mix` / `NEXT FROM` context when playing directly from Search.

---

## [v1.0.2] — 2026-12-13 (`versionCode 3`)

### New Features
- **1-Word-at-a-Time Synced Lyrics Mode**: Live centered word spotlight and word-by-word karaoke highlighting.
- **Smart Android Audio Focus**: Music pauses or ducks only during calls or active foreground audio apps.
- **Full Session Restore**: Saves active track, playback timestamp, and queue across app restarts.
- **Profile Picture Upload & Demographics**: Cloud-synced avatar upload/crop plus optional DOB, Gender, and Language tuning.
- **In-App Google OAuth Return**: Deep-link callback (`com.scempyy.app://oauth`) returns directly into the app.

### Bug Fixes
- Fixed `AudioFocus` multitasking stability, Post-Queue genre matching, Recently Played playback, logout state cleanup, and mobile/desktop UI overlaps.

---

## [v1.0.1] — 2026-12-13

- Android Capacitor wrapper stabilization, Origin Island / notification media controls, and initial cloud playlist sync fixes.

---

## [v1.0.0] — 2026-12-13

- Initial public release of **STEREOHEAVEN** Android app (`com.scempyy.app`) with 320kbps streaming, Studio FX (5-band EQ, Bass Boost, 8D Spatial, Crossfade), Synced Lyrics + Translate, Party Aux DJ, and offline caching.
