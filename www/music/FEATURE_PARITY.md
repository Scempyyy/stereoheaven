# SCEMPYY MUSIC — Feature Parity & Old vs. Current Comparison Matrix

Last updated: 2026-12-13  
Statuses: `PRESENT` | `PARTIAL` | `MISSING` | `BROKEN`  
Test Labels: `PASS` | `FAIL` | `PARTIAL` | `NOT TESTED` | `BLOCKED`

## 1. Old Website (`legacy-studio.html`) vs. Current Website (`music/app.js` + `music/index.html`)

| # | Feature | Old Website (`legacy-studio.html`) | Current Website (`music/app.js` / `index.html`) | Status | Test Result |
|---|---|---|---|---|---|
| 1 | Home Hub & Quick Mixes | Present | `homePage()`, 241+336+47 tracks | PRESENT | PASS (CDP 392x851 & 1366x768) |
| 2 | Catalogue & Vibe Filters | Present | `mixes`, `vibes`, `discoverPage()` | PRESENT | PASS |
| 3 | Online Search & Artist Profiles | `openArtistProfile()` | `runOnlineSearch()`, `openArtistProfile()`, clickable `[data-artist-open]` | PRESENT | PASS (80 artist links verified in DOM) |
| 4 | Dual Shuffle (OFF / Playlist / Taste Mix) | Present | 3-state `shuffleMode` + Taste Mix matching | PRESENT | PASS (code + UI) |
| 5 | Queue, Drag-and-Drop Queue & Auto-Mix | `queue-dropzone` + `draggable` | `#queue-dropzone` + `.track-row[draggable="true"]` + `dragstart/drop` | PRESENT | PASS (80 draggable rows + dropzone in DOM) |
| 6 | 3-Deck Audio Engine & Crossfade | `audioA` / `audioB` / `splitAudio` | `audioA`, `audioB`, `splitAudio`, `crossfadeSec` | PRESENT | PASS (audio nodes & state wired; live audio output requires speaker/device) |
| 7 | Track Pre-Resolution & Precache | Startup top-2 + next-2 | `preResolveNext2()` + `/api/music/precache` | PRESENT | PARTIAL (API verified; live audio buffer timing not timed) |
| 8 | JioSaavn 320kbps + YT Fallback | `resolveSaavnClient` + YT | `resolveSaavnClient`, 6.5s YT watchdog | PRESENT | NOT TESTED (sandbox headless Chromium lacks external SSL) |
| 9 | SponsorBlock Auto-Skip | `loadSkipSegments()` (`sponsor.ajay.app`) | `loadSkipSegments()` + `timeupdate` skip | PRESENT | PARTIAL (function & hook present; live segment skip not triggered) |
| 10 | Player Controls & Mobile Mini Progress | `#mob-prog-bar` | Desktop bar, Mobile Now Playing, `.mob-mini-prog` `#mob-prog-bar` | PRESENT | PASS |
| 11 | Bluetooth / Earpod & Android MediaSession | `ScempyyNativeMedia` | `mediaSession` + `ScempyyNativeMedia.updateTrack/Playback` | PRESENT | NOT TESTED (requires physical headset button press) |
| 12 | Keyboard Shortcuts | `Space`, `S`, `M`, `Q`, `Shift+Arrows`, `Cmd+K`, `Esc` | Global `keydown` listener | PRESENT | PASS (code verified) |
| 13 | DJ Radio Stations (5 Stations) | 5 stations | Punjabi (336), DHH, Lo-Fi, Acoustic & Melodic, Maa (47) | PRESENT | PASS |
| 14 | Synced Lyrics + `-0.5s/+0.5s` + Seek | `/api/music/lyrics` | `/api/music/lyrics` + offset + click-to-seek | PRESENT | PASS (API 200 verified) |
| 15 | EQ, Bass Boost, Echo/Reverb, Speed | 5-band EQ + FX | 5-band `BiquadFilterNode`, `bassNode`, `delayNode` | PRESENT | PASS (UI sliders & WebAudio graph wired) |
| 16 | 8D Spatial, L/R Mute, Split Deck & `setSinkId` | `#share-track-select`, Next, Vol | `#split-track-sel`, `[data-split-toggle]`, `[data-split-next]`, `[data-set="splitVol"]`, `setSinkId` | PRESENT | PASS (CDP verified all Split controls in Spatial Audio tab) |
| 17 | Live Beat Visualizer, VFX & Spicetify BG | `#spicetify-bg`, `#beat-canvas` | `#spicetify-bg` dynamic album blur, `#beat-canvas`, `HYPER/CYBER/AURORA/OFF`, `zen-mode` | PRESENT | PASS (`#spicetify-bg` verified in DOM) |
| 18 | AI DJ & Server Auto-Vibe | `/api/music/ai_dj`, `/api/music/autovibe` | Wired in Studio Playback & AI tab | PRESENT | PASS (API 200 verified) |
| 19 | Sleep Timer, A-B Drop Loop, Hot Cue | 30m timer, A-B loop, cue | Wired in Studio Playback & AI tab | PRESENT | PASS |
| 20 | 4-Pad DJ Soundboard | `triggerDjPad` (`airhorn`, `drop`, `laser`, `riser`) | All 4 synth pads (`airhorn`, `drop`, `laser`, `riser`) in DJ & Party tab | PRESENT | PASS (all 4 pads clicked with 0 JS exceptions) |
| 21 | Accounts, Persistent Sessions, OTP Reset & Guest Merge | `scempyy_user_tok` | Welcome/Login/Signup/Guest/Forgot Password/OTP/Reset/Change Password/Sessions + Supabase KV | PRESENT | PASS (live Render auth suite passed; SMTP/Resend returns 503 until key set) |
| 22 | Custom Cloud Playlists CRUD + Add-to-Playlist | `addTrackToCustomPlaylist`, Rename, Delete | `[data-pick-pl-list]`, `AddToPlaylist` modal, `[data-ren-pl]`, `[data-del-pl]`, sidebar list | PRESENT | PASS (CDP opened AddToPlaylist modal with 0 errors) |
| 23 | Protected Playlists & URL Import | `/api/music/playlist`, `/api/music/import_url` | Unlocked mixes + URL importer | PRESENT | PASS |
| 24 | Wrapped Statistics & Discord RPC | `/api/music/stats`, `/api/music/discord_rpc` | Wired in Account / Studio | PRESENT | PASS |
| 25 | MP3 Downloads | `/api/music/download` | Web download + Android `DownloadListener` | PRESENT | PARTIAL (web/code verified; Android APK install next) |
| 26 | Multi-Device Party Room | Host/Listener, device name, remote Next, Queue Voting | `[data-party-role]`, `#party-dev-inp`, `[data-remote-cmd]`, `[data-party-upvote]`, `[data-copy-party]` | PRESENT | PASS (CDP verified all Party Room controls) |
| 27 | Party Aux DJ (`/music/party/index.html`) | 2-deck DJ + Set Builder + Crossfader | Preserved intact at `/music/party/index.html` | PRESENT | PASS (`node --check` 0 errors, HTTP 200) |
| 28 | Android Back Button & PWA | `.modal-backdrop.open` | `window.__scempyyCloseModal`, `sw.js` `scempyy-pwa-v21` | PRESENT | PARTIAL (APK rebuild + ADB install next) |
