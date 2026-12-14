(() => {
  const API_BASE = 'https://scempyy-cloud-backend.onrender.com';
  const STATE_KEY = 'scempyy_music_state';
  const app = document.querySelector('#music-app');
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const images = {
    portrait: 'https://images.pexels.com/photos/5667013/pexels-photo-5667013.jpeg?auto=compress&cs=tinysrgb&w=600',
    woman: 'https://images.pexels.com/photos/8585208/pexels-photo-8585208.jpeg?auto=compress&cs=tinysrgb&w=600',
    city: 'https://images.pexels.com/photos/6199739/pexels-photo-6199739.jpeg?auto=compress&cs=tinysrgb&w=600',
    abstract: 'https://images.pexels.com/photos/20493158/pexels-photo-20493158.jpeg?auto=compress&cs=tinysrgb&w=600',
    concert: 'https://images.pexels.com/photos/17120474/pexels-photo-17120474.jpeg?auto=compress&cs=tinysrgb&w=1400'
  };
  const thumbOf = t => (t && (t.thumb || t.image || (t.yt ? `https://i.ytimg.com/vi/${t.yt}/hqdefault.jpg` : ''))) || images.portrait;
  const fmtTime = s => {
    s = Math.max(0, Math.floor(Number(s) || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const loadJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch { return d; } };

  let baseTracks = [];
  let punjabiTracks = [];
  let maaTracks = [];
  let searchResults = [];
  let artistResults = [];
  let customPlaylists = loadJSON('scempyy_local_pls', {});
  const PRIVATE_PLS = ['dhhontop', 'heyy', 'ehhh', 'en', 'barish'];

  const mixes = [
    { id: 'dhh', title: 'Desi Hip-Hop', subtitle: 'DHH anthems & bars.', image: images.city, color: 'pink', filter: t => (t.vibes || []).includes('dhh') },
    { id: 'punjabi', title: 'Punjabi Heat', subtitle: '336 clean Punjabi bangers.', image: images.portrait, color: 'orange', filter: null, usePunjabi: true },
    { id: 'lofi', title: 'After Hours Lo-Fi', subtitle: 'Late night mellow beats.', image: images.abstract, color: 'blue', filter: t => (t.vibes || []).includes('lofi') },
    { id: 'love', title: 'Dil Se Melodic', subtitle: 'Romantic & acoustic vibes.', image: images.woman, color: 'rose', filter: t => (t.vibes || []).some(v => /love|romantic/.test(v)) },
    { id: 'viral', title: 'Viral Reels', subtitle: 'Trending across feeds.', image: images.concert, color: 'violet', filter: t => (t.vibes || []).includes('viral') }
  ];
  const stations = [
    { id: 'punjabi-dj', title: 'Punjabi Radio', image: images.portrait, desc: '336 Clean Punjabi Hits · DJ Mix' },
    { id: 'dhh', title: 'DHH Radio', image: images.city, desc: 'Desi Hip-Hop · Non-stop' },
    { id: 'lofi', title: 'Lo-Fi Radio', image: images.abstract, desc: 'Chill & Late Night' },
    { id: 'romantic-love', title: 'Acoustic & Melodic Radio', image: images.woman, desc: 'Soulful & Unplugged' },
    { id: 'maa-emotional', title: 'Maa & Emotional Radio', image: images.concert, desc: 'Heartfelt & Emotional' }
  ];

  const savedCfg = loadJSON(STATE_KEY, {});
  const devId = localStorage.getItem('scempyy_dev_id') || (() => { const id = 'dev-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('scempyy_dev_id', id); return id; })();
  const devName = localStorage.getItem('scempyy_dev_name') || (/Android/i.test(navigator.userAgent) ? 'Android Phone' : 'Desktop Web');
  const initTok = localStorage.getItem('scempyy_user_tok') || localStorage.getItem('scempyy_user_token') || '';

  const state = {
    route: location.hash.slice(2) || 'home',
    current: loadJSON('scempyy_now_playing', loadJSON('scempyy_last_track', { yt: 'm8lM_vP0T_c', title: 'With You', artist: 'AP Dhillon', image: images.portrait, dur: 155 })),
    queue: loadJSON('scempyy_queue', []),
    liked: loadJSON('scempyy_liked', []),
    history: loadJSON('scempyy_history', []),
    search: '',
    overlay: (localStorage.getItem('scempyy_user_tok') || localStorage.getItem('scempyy_user_token') || new URLSearchParams(location.search).get('oauth_token')) ? '' : 'Account',
    studioTab: 0,
    toastTimer: 0,
    mix: mixes[0],
    mixTracks: [],
    filter: 'All',
    playing: false,
    curTime: Number(localStorage.getItem('scempyy_last_pos') || 0),
    durTime: Number(localStorage.getItem('scempyy_last_dur') || 0),
    pendingResumeSeek: Number(localStorage.getItem('scempyy_last_pos') || 0),
    volume: Number(savedCfg.volume ?? localStorage.getItem('scempyy_vol') ?? 100),
    muted: Boolean(savedCfg.muted ?? false),
    shuffleMode: Number(savedCfg.shuffleMode ?? localStorage.getItem('scempyy_shuffle') ?? 0), // 0=OFF, 1=PLAYLIST, 2=TASTE MIX
    repeatMode: Number(savedCfg.repeatMode ?? localStorage.getItem('scempyy_repeat') ?? 0),   // 0=OFF, 1=ALL, 2=ONE
    crossfadeSec: Number(savedCfg.crossfadeSec ?? localStorage.getItem('scempyy_xfade') ?? 3),
    speed: Number(savedCfg.speed ?? localStorage.getItem('scempyy_speed') ?? 1),
    bassGain: Number(savedCfg.bassGain ?? localStorage.getItem('scempyy_bass') ?? 4),
    echoMix: Number(savedCfg.echoMix ?? localStorage.getItem('scempyy_echo') ?? 0),
    eqGains: Array.isArray(savedCfg.eqGains) ? savedCfg.eqGains : loadJSON('scempyy_eq', [0, 0, 0, 0, 0]),
    eqPreset: savedCfg.eqPreset || 'Custom',
    pan8D: Boolean(savedCfg.pan8D ?? false),
    leftOn: savedCfg.leftOn !== false,
    rightOn: savedCfg.rightOn !== false,
    vfxMode: localStorage.getItem('scempyy_vfx_mode') || 'HYPER',
    zenMode: false,
    autoVibe: true,
    sbEnabled: false,
    skipSegments: [],
    sbCache: {},
    sleepEndAt: 0,
    sleepTimerId: 0,
    abLoop: { a: null, b: null },
    cuePoint: null,
    djFader: 50,
    bpm: 0,
    lyrics: [],
    lyricsTrackKey: '',
    lyricsOffset: 0,
    lyricsLoading: false,
    lyricsTranslated: [],
    lyricsShowTrans: false,
    lyricsTranslating: false,
    linkedOAuth: [],
    audioQuality: savedCfg.audioQuality || '320kbps',
    normalizeOn: savedCfg.normalizeOn !== false,
    gaplessOn: savedCfg.gaplessOn !== false,
    offlineTracks: loadJSON('scempyy_offline_tracks', []),
    followedArtists: loadJSON('scempyy_followed_artists', []),
    handoffData: null,
    userToken: initTok,
    userName: localStorage.getItem('scempyy_user_name') || '',
    userEmail: localStorage.getItem('scempyy_user_email') || '',
    unlockPl: { name: '', showPw: false, busy: false, error: '' },
    songMenuTrack: null,
    recentSearches: loadJSON('scempyy_recent_searches', []),
    pinnedPls: loadJSON('scempyy_pinned_pls', []),
    snoozed: loadJSON('scempyy_snoozed', {}),
    plSearch: '',
    plSort: 'default',
    monoAudio: false,
    sleepEndOfTrack: false,
    userAvatar: localStorage.getItem('scempyy_user_avatar') || '',
    userDob: localStorage.getItem('scempyy_user_dob') || '',
    userGender: localStorage.getItem('scempyy_user_gender') || '',
    userLang: localStorage.getItem('scempyy_user_lang') || '',
    authMode: 'login', // login | register | forgot | otp | reset
    forgotEmail: '',
    forgotOtp: '',
    showPw: false,
    acctBusy: false,
    acctErr: '',
    acctMsg: '',
    sessionsList: [],
    wrappedData: null,
    listeningStats: loadJSON('scempyy_stats_v1', {}),
    statsMode: 'monthly',
    statsMonth: new Date().toISOString().slice(0, 7),
    postQueueRecs: [],
    postQueueKey: '',
    postQueueLoading: false,
    libFilter: 'All',
    libGrid: false,
    tastePrefs: loadJSON('scempyy_taste_prefs', { genres: [], artists: [], songs: [] }),
    tasteSearch: '',
    tasteResults: [],
    aiDjReply: '',
    partyRoomCode: new URLSearchParams(location.search).get('room') || localStorage.getItem('scempyy_party_code') || '',
    partyDevName: devName,
    partyRole: 'host',
    partyMembers: [],
    partyVotes: [],
    partyStatus: '',
    splitDualOn: false,
    splitPlaying: false,
    splitVol: 65,
    splitTrackIdx: 0,
    splitTrack: null,
    pendingAddTrack: null,
    splitDevices: [],
    sourceStatus: '',
    userWantedPlay: false,
    ducked: false,
    lyricsWordMode: localStorage.getItem('scempyy_lyrics_word') === '1',
    queueSeedTrack: null,
    artistImages: loadJSON('scempyy_artist_imgs', {}),
    playlistCovers: loadJSON('scempyy_pl_covers', {}),
    statsSubView: '',
    pageAnim: false
  };
  if (!state.userToken) {
    try {
      const rawAuth = window.ScempyyNativeMedia?.getAuth?.();
      if (rawAuth) {
        const na = JSON.parse(rawAuth);
        if (na && na.token) {
          state.userToken = na.token;
          state.userName = na.username || state.userName || '';
          state.userEmail = na.email || state.userEmail || '';
          localStorage.setItem('scempyy_user_tok', state.userToken);
          localStorage.setItem('scempyy_user_token', state.userToken);
          if (state.userName) localStorage.setItem('scempyy_user_name', state.userName);
          if (state.userEmail) localStorage.setItem('scempyy_user_email', state.userEmail);
          localStorage.setItem('scempyy_auth_seen', '1');
        }
      }
    } catch {}
  }
  if (!state.userToken && !localStorage.getItem('scempyy_auth_seen')) state.overlay = 'Account';

  const isLiked = t => t && state.liked.some(x => (t.yt && x.yt === t.yt) || (x.title === t.title && x.artist === t.artist));
  const saveLocal = () => {
    try {
      localStorage.setItem('scempyy_queue', JSON.stringify(state.queue.slice(0, 120)));
      localStorage.setItem('scempyy_liked', JSON.stringify(state.liked.slice(0, 200)));
      localStorage.setItem('scempyy_history', JSON.stringify(state.history.slice(-40)));
      localStorage.setItem('scempyy_now_playing', JSON.stringify(state.current));
      localStorage.setItem('scempyy_last_track', JSON.stringify(state.current));
      localStorage.setItem('scempyy_local_pls', JSON.stringify(customPlaylists));
      localStorage.setItem('scempyy_recent_searches', JSON.stringify((state.recentSearches || []).slice(0, 10)));
      localStorage.setItem('scempyy_pinned_pls', JSON.stringify((state.pinnedPls || []).slice(0, 4)));
      localStorage.setItem('scempyy_snoozed', JSON.stringify(state.snoozed || {}));
      localStorage.setItem('scempyy_offline_tracks', JSON.stringify((state.offlineTracks || []).slice(0, 100)));
      localStorage.setItem('scempyy_followed_artists', JSON.stringify((state.followedArtists || []).slice(0, 100)));
      localStorage.setItem('scempyy_stats_v1', JSON.stringify(state.listeningStats || {}));
      if (state.current) localStorage.setItem('scempyy_now_playing', JSON.stringify(state.current));
      localStorage.setItem('scempyy_last_pos', String(Math.round(state.curTime || 0)));
      localStorage.setItem('scempyy_last_dur', String(Math.round(state.durTime || state.current?.dur || 0)));
      localStorage.setItem(STATE_KEY, JSON.stringify({
        volume: state.volume, muted: state.muted, shuffleMode: state.shuffleMode,
        repeatMode: state.repeatMode, crossfadeSec: state.crossfadeSec, speed: state.speed,
        bassGain: state.bassGain, echoMix: state.echoMix, eqGains: state.eqGains,
        eqPreset: state.eqPreset, pan8D: state.pan8D, leftOn: state.leftOn, rightOn: state.rightOn,
        audioQuality: state.audioQuality, normalizeOn: state.normalizeOn, gaplessOn: state.gaplessOn
      }));
      if (state.userToken) {
        localStorage.setItem('scempyy_user_tok', state.userToken);
        localStorage.setItem('scempyy_user_token', state.userToken);
      }
    } catch {}
    try { if (typeof syncNativeQueue === 'function') syncNativeQueue(); } catch {}
  };

  const _ymNow = () => new Date().toISOString().slice(0, 7);
  const _ensureBucket = ym => {
    state.listeningStats[ym] = state.listeningStats[ym] || { secs: 0, plays: 0, artists: {}, tracks: {} };
    return state.listeningStats[ym];
  };
  let _lastStatTick = 0;
  const recordListenSec = () => {
    const now = Date.now();
    if (!_lastStatTick) { _lastStatTick = now; return; }
    const dt = (now - _lastStatTick) / 1000;
    if (dt < 5) return;
    _lastStatTick = now;
    const b = _ensureBucket(_ymNow());
    b.secs = Math.round((b.secs || 0) + Math.min(dt, 15));
    try { localStorage.setItem('scempyy_stats_v1', JSON.stringify(state.listeningStats)); } catch {}
  };
  const recordPlayStat = t => {
    if (!t || !t.title) return;
    _lastStatTick = Date.now();
    const b = _ensureBucket(_ymNow());
    b.plays = (b.plays || 0) + 1;
    const art = String(t.artist || 'Unknown').split(',')[0].trim() || 'Unknown';
    b.artists[art] = (b.artists[art] || 0) + 1;
    const trk = `${t.title} — ${art}`;
    b.tracks[trk] = (b.tracks[trk] || 0) + 1;
    try { localStorage.setItem('scempyy_stats_v1', JSON.stringify(state.listeningStats)); } catch {}
  };
  const computeStatsView = () => {
    const isYearly = state.statsMode === 'yearly';
    const ym = state.statsMonth || _ymNow();
    const yr = ym.slice(0, 4);
    const agg = { secs: 0, plays: 0, artists: {}, tracks: {} };
    const mergeB = b => {
      if (!b) return;
      agg.secs += b.secs || 0;
      agg.plays += b.plays || 0;
      Object.entries(b.artists || {}).forEach(([k, v]) => { agg.artists[k] = (agg.artists[k] || 0) + v; });
      Object.entries(b.tracks || {}).forEach(([k, v]) => { agg.tracks[k] = (agg.tracks[k] || 0) + v; });
    };
    if (isYearly) {
      Object.keys(state.listeningStats || {}).filter(k => k.startsWith(yr + '-')).forEach(k => mergeB(state.listeningStats[k]));
    } else {
      mergeB((state.listeningStats || {})[ym]);
    }
    const [y, m] = ym.split('-').map(Number);
    const label = isYearly ? `${yr} Yearly` : new Date(y || 2026, (m || 1) - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    const topArtists = Object.entries(agg.artists).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const topTracks = Object.entries(agg.tracks).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return { label, minutes: Math.round(agg.secs / 60), plays: agg.plays, uniqueArtists: Object.keys(agg.artists).length, topArtists, topTracks };
  };

  // --- 3-Deck Web Audio Engine (audioA + audioB Crossfade + splitAudio L/R) + YT Fallback ---
  const audioA = new Audio(); audioA.crossOrigin = 'anonymous'; audioA.preload = 'auto';
  const audioB = new Audio(); audioB.crossOrigin = 'anonymous'; audioB.preload = 'auto';
  const splitAudio = new Audio(); splitAudio.crossOrigin = 'anonymous'; splitAudio.preload = 'auto';
  let activeDeck = audioA;
  let idleDeck = audioB;
  let audioCtx = null, eqNodes = [], bassNode = null, preampNode = null, delayNode = null, dryGain = null, wetGain = null, pannerNode = null, leftGain = null, rightGain = null, analyser = null;
  let ytPlayer = null, ytReady = false, ytFallbackActive = false, ytTimer = 0;
  let streamCache = new Map();
  let playGen = 0;
  let crossfadeTimer = 0;
  let panPhase = 0;

  const initAudioGraph = () => {
    if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC({ latencyHint: 'playback' });
      const srcA = audioCtx.createMediaElementSource(audioA);
      const srcB = audioCtx.createMediaElementSource(audioB);
      const masterIn = audioCtx.createGain();
      srcA.connect(masterIn);
      srcB.connect(masterIn);

      bassNode = audioCtx.createBiquadFilter();
      bassNode.type = 'lowshelf';
      bassNode.frequency.value = 95;
      bassNode.gain.value = state.bassGain;

      const freqs = [60, 230, 910, 4000, 14000];
      eqNodes = freqs.map((f, i) => {
        const b = audioCtx.createBiquadFilter();
        b.type = i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking';
        b.frequency.value = f;
        b.gain.value = state.eqGains[i] || 0;
        return b;
      });

      dryGain = audioCtx.createGain();
      wetGain = audioCtx.createGain();
      delayNode = audioCtx.createDelay(1.0);
      delayNode.delayTime.value = 0.28;
      const fb = audioCtx.createGain();
      fb.gain.value = 0.35;
      delayNode.connect(fb);
      fb.connect(delayNode);

      pannerNode = audioCtx.createStereoPanner();
      const splitter = audioCtx.createChannelSplitter(2);
      leftGain = audioCtx.createGain();
      rightGain = audioCtx.createGain();
      const merger = audioCtx.createChannelMerger(2);

      // Studio loudness normalization & anti-clipping mastering limiter
      const airFilter = audioCtx.createBiquadFilter();
      airFilter.type = 'highshelf';
      airFilter.frequency.value = 10500;
      airFilter.gain.value = 2.0;

      const preampGain = audioCtx.createGain();
      preampGain.gain.value = state.normalizeOn ? 1.38 : 1.0; // +2.8dB punch to match -14 LUFS streaming loudness
      preampNode = preampGain;

      const limiter = audioCtx.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 12;
      limiter.ratio.value = 4;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.18;

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;

      let prev = masterIn;
      prev.connect(bassNode);
      prev = bassNode;
      eqNodes.forEach(n => { prev.connect(n); prev = n; });

      prev.connect(dryGain);
      prev.connect(delayNode);
      delayNode.connect(wetGain);
      dryGain.gain.value = 1;
      wetGain.gain.value = state.echoMix / 100;

      dryGain.connect(pannerNode);
      wetGain.connect(pannerNode);
      pannerNode.connect(splitter);
      splitter.connect(leftGain, 0);
      splitter.connect(rightGain, 1);
      leftGain.gain.value = state.leftOn ? 1 : 0;
      rightGain.gain.value = state.rightOn ? 1 : 0;
      leftGain.connect(merger, 0, 0);
      rightGain.connect(merger, 0, 1);
      merger.connect(airFilter);
      airFilter.connect(preampGain);
      preampGain.connect(limiter);
      limiter.connect(analyser);
      analyser.connect(audioCtx.destination);
    } catch {}
  };

  setInterval(() => {
    if (pannerNode && state.pan8D && state.playing) {
      panPhase += 0.08;
      pannerNode.pan.value = Math.sin(panPhase) * 0.85;
    } else if (pannerNode && !state.pan8D) {
      pannerNode.pan.value = 0;
    }
    if (analyser && state.playing) {
      const arr = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(arr);
      const canvas = document.getElementById('beat-canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        const bw = w / arr.length;
        arr.forEach((v, i) => {
          const bh = Math.max(2, (v / 255) * h);
          ctx.fillStyle = i % 2 ? '#c1aaff' : '#a77bff';
          ctx.fillRect(i * bw + 1, h - bh, Math.max(2, bw - 2), bh);
        });
      }
    }
  }, 60);

  const applyAudioSettings = () => {
    const v = state.muted ? 0 : Math.max(0, Math.min(1, state.volume / 100));
    const faderRatio = state.splitDualOn ? (1 - state.djFader / 100) : 1;
    activeDeck.volume = v * Math.min(1, faderRatio * 1.4);
    splitAudio.volume = (state.splitVol / 100) * (state.splitDualOn ? Math.min(1, (state.djFader / 100) * 1.4) : 1);
    activeDeck.playbackRate = state.speed;
    idleDeck.playbackRate = state.speed;
    if (bassNode) bassNode.gain.value = state.bassGain;
    if (preampNode) preampNode.gain.value = state.normalizeOn ? 1.38 : 1.0;
    eqNodes.forEach((n, i) => { n.gain.value = state.eqGains[i] || 0; });
    if (wetGain) wetGain.gain.value = state.echoMix / 100;
    if (leftGain) leftGain.gain.value = state.leftOn ? 1 : 0;
    if (rightGain) rightGain.gain.value = state.rightOn ? 1 : 0;
    if (audioCtx?.destination) {
      try { audioCtx.destination.channelCount = state.monoAudio ? 1 : Math.min(2, audioCtx.destination.maxChannelCount || 2); } catch {}
    }
    if (ytPlayer && ytReady && ytFallbackActive) {
      try { ytPlayer.setVolume(state.muted ? 0 : state.volume); ytPlayer.setPlaybackRate(state.speed); } catch {}
    }
    if (nativeStreamActive && window.ScempyyNativeMedia?.setVolumeNative) {
      try {
        window.ScempyyNativeMedia.setVolumeNative(v);
        window.ScempyyNativeMedia.setSpeedNative(state.speed);
      } catch {}
    }
  };

  const stopYt = () => {
    ytFallbackActive = false;
    clearInterval(ytTimer);
    if (ytPlayer && ytReady) { try { ytPlayer.pauseVideo(); } catch {} }
  };

  const loadYtApi = () => {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (document.getElementById('yt-api-script')) return new Promise(r => setTimeout(r, 800));
    return new Promise(resolve => {
      let host = document.getElementById('yt-fb-0');
      if (!host) {
        host = document.createElement('div');
        host.id = 'yt-fb-0';
        host.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;overflow:hidden;pointer-events:none;';
        document.body.appendChild(host);
      }
      window.onYouTubeIframeAPIReady = () => {
        ytPlayer = new YT.Player('yt-fb-0', {
          height: '1', width: '1', playerVars: { autoplay: 1, playsinline: 1 },
          events: {
            onReady: () => { ytReady = true; resolve(); },
            onStateChange: e => {
              if (!ytFallbackActive) return;
              if (e.data === YT.PlayerState.PLAYING) { state.playing = true; syncAndroidPlayback(); updatePlayerLive(); }
              else if (e.data === YT.PlayerState.PAUSED) { state.playing = false; syncAndroidPlayback(); updatePlayerLive(); }
              else if (e.data === YT.PlayerState.ENDED) { onTrackEnded(); }
            },
            onError: () => { if (ytFallbackActive) { toast('Track unavailable — skipping'); advance(1); } }
          }
        });
      };
      const s = document.createElement('script');
      s.id = 'yt-api-script';
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
      setTimeout(resolve, 2500);
    });
  };

  // --- JioSaavn Client Resolver + Backend Stream ---
  const cleanTitle = s => String(s || '').toLowerCase().replace(/\(.*?\)|\[.*?\]|official|video|audio|lyrics|full song|hd|4k/gi, '').replace(/[^a-z0-9 ]/g, ' ').trim();
  const resolveSaavnClient = async t => {
    const q = `${cleanTitle(t.title)} ${cleanTitle(t.artist).split(' ')[0] || ''}`.trim();
    if (!q) return null;
    for (const base of ['https://jiosaavn-api-privatecvc2.vercel.app/search/songs']) {
      try {
        const res = await fetch(`${base}?query=${encodeURIComponent(q)}&limit=5`, { signal: AbortSignal.timeout(4000) });
        if (!res.ok) continue;
        const j = await res.json();
        const list = j?.data?.results || j?.results || [];
        const want = cleanTitle(t.title);
        for (const item of list) {
          const got = cleanTitle(item.name || item.title);
          if (!got.includes(want.slice(0, 6)) && !want.includes(got.slice(0, 6))) continue;
          const urls = item.downloadUrl || item.media_url || [];
          const best = Array.isArray(urls) ? (urls.find(u => u.quality === state.audioQuality) || urls.find(u => u.quality === '320kbps') || urls[urls.length - 1])?.url || urls[urls.length - 1]?.link : urls;
          if (best && String(best).startsWith('http')) return String(best).replace(/^http:\/\//, 'https://');
        }
      } catch {}
    }
    return null;
  };

  const OFFLINE_CACHE = 'stereoheaven-offline-v1';
  const offlineKey = t => `https://stereoheaven.local/offline/${encodeURIComponent(t?.yt || `${t?.title || ''}-${t?.artist || ''}`)}`;

  const saveOfflineTrack = async t => {
    if (!t) return;
    toast(`Saving "${t.title}" offline...`);
    try {
      const url = await resolveStream(t);
      if (!url) { toast('Could not resolve audio for offline save'); return; }
      const res = await fetch(url);
      if (!res.ok) throw new Error('fetch failed');
      const cache = await caches.open(OFFLINE_CACHE);
      await cache.put(offlineKey(t), res.clone());
      if (!state.offlineTracks.some(x => isSameTrack(x, t))) {
        state.offlineTracks.unshift({ ...t, image: thumbOf(t), savedAt: Date.now() });
        saveLocal();
      }
      toast(`Saved offline: ${t.title}`);
      render();
    } catch {
      toast('Offline save failed (CORS/network)');
    }
  };

  const resolveStream = async t => {
    const key = t.yt || `${t.title}-${t.artist}`;
    try {
      if ('caches' in window) {
        const cache = await caches.open(OFFLINE_CACHE);
        const match = await cache.match(offlineKey(t));
        if (match) {
          const blob = await match.blob();
          state.sourceStatus = 'Offline HD';
          return URL.createObjectURL(blob);
        }
      }
    } catch {}
    const cached = streamCache.get(key);
    if (cached && Date.now() - cached.ts < 15 * 60 * 1000) return cached.url;
    let url = t.stream_url || await resolveSaavnClient(t);
    const realYt = (t.yt && !String(t.yt).startsWith('sp:') && !String(t.yt).startsWith('js:')) ? t.yt : '';
    if (!url && (realYt || t.title)) {
      url = `${API_BASE}/api/music/stream?yt=${encodeURIComponent(realYt)}&title=${encodeURIComponent(t.title || '')}&artist=${encodeURIComponent(t.artist || '')}`;
    }
    if (url) streamCache.set(key, { url, ts: Date.now() });
    return url;
  };

  const prebufferNext = () => {
    const candidates = state.queue.length ? state.queue.slice(0, 2) : getAutoMixCandidates().slice(0, 2);
    const yts = [];
    candidates.forEach(t => {
      if (!t) return;
      resolveStream(t).catch(() => {});
      if (t.yt) yts.push(t.yt);
    });
    if (yts.length) fetch(`${API_BASE}/api/music/precache`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ yts }) }).catch(() => {});
  };

  // --- Android Native Media Bridge + Web MediaSession ---
  let nativeStreamActive = false;
  let lastNativeTickPersist = 0;
  window.__nativePlaybackTick = (posMs, durMs, isPlaying) => {
    if (!nativeStreamActive) return;
    state.curTime = Math.max(0, Number(posMs || 0) / 1000);
    if (Number(durMs || 0) > 0) state.durTime = Number(durMs) / 1000;
    const playing = Boolean(isPlaying);
    if (state.playing !== playing) {
      state.playing = playing;
      updatePlayerLive();
    }
    const nowMs = Date.now();
    if (nowMs - lastNativeTickPersist > 4000) {
      lastNativeTickPersist = nowMs;
      try {
        localStorage.setItem('scempyy_last_pos', String(Math.round(state.curTime || 0)));
        localStorage.setItem('scempyy_last_dur', String(Math.round(state.durTime || 0)));
      } catch {}
    }
    updateProgressDom();
  };
  const syncAndroidTrack = t => {
    if (nativeStreamActive) return;
    if (window.ScempyyNativeMedia?.updateTrack) {
      try {
        window.ScempyyNativeMedia.updateTrack(t.title || 'Track', t.artist || 'STEREOHEAVEN', thumbOf(t), Number(state.durTime || t.dur || 0), Boolean(state.playing), Number(state.curTime || 0));
      } catch {}
    }
  };
  const syncAndroidPlayback = () => {
    if (nativeStreamActive) return;
    if (window.ScempyyNativeMedia?.updatePlayback) {
      try { window.ScempyyNativeMedia.updatePlayback(Boolean(state.playing), Number(state.curTime || 0), Number(state.durTime || 0)); } catch {}
    }
  };
  let shuffledPoolOrder = [];
  let shuffledPoolSig = '';
  const getNextFromPool = () => {
    const pool = getPool();
    if (!pool.length) return [];
    if (state.shuffleMode) {
      const pSig = `${state.mix?.title || ''}|${pool.length}|${pool[0]?.title || ''}|${state.shuffleMode}`;
      if (pSig !== shuffledPoolSig || !shuffledPoolOrder.length) {
        shuffledPoolOrder = pool.slice();
        for (let i = shuffledPoolOrder.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffledPoolOrder[i], shuffledPoolOrder[j]] = [shuffledPoolOrder[j], shuffledPoolOrder[i]];
        }
        shuffledPoolSig = pSig;
      }
      return shuffledPoolOrder.filter(x => x && !isSameTrack(x, state.current) && !state.queue.some(q => isSameTrack(q, x)));
    }
    const idx = pool.findIndex(x => isSameTrack(x, state.current));
    return (idx >= 0 ? pool.slice(idx + 1) : pool).filter(x => x && !isSameTrack(x, state.current) && !state.queue.some(q => isSameTrack(q, x)));
  };
  let lastNativeQueueSig = '';
  const syncNativeQueue = () => {
    if (!window.ScempyyNativeMedia?.setNativeQueue) return;
    try {
      const nextPool = getNextFromPool();
      const combined = [state.current, ...state.queue, ...nextPool, ...getAutoMixCandidates()].filter(Boolean);
      const seen = new Set();
      const uniq = [];
      for (const tr of combined) {
        const k = (tr.yt || `${tr.title}|${tr.artist}`).toLowerCase();
        if (seen.has(k)) continue;
        seen.add(k);
        uniq.push(tr);
        if (uniq.length >= 25) break;
      }
      const sig = uniq.map(tr => tr.yt || `${tr.title}|${tr.artist}`).join('|');
      if (sig === lastNativeQueueSig) return;
      lastNativeQueueSig = sig;
      window.__scempyyNativeQueueList = uniq;
      const payload = uniq.map(tr => ({
        title: tr.title || 'Track',
        artist: tr.artist || 'STEREOHEAVEN',
        artUrl: thumbOf(tr),
        yt: tr.yt || '',
        dur: Number(tr.dur || tr.duration || 0),
        streamUrl: tr.stream_url || ''
      }));
      window.ScempyyNativeMedia.setNativeQueue(JSON.stringify(payload), 0);
    } catch {}
  };
  window.__nativeMediaAction = (act, posMs) => {
    if (act === 'play') togglePlay(true);
    else if (act === 'pause') togglePlay(false);
    else if (act === 'play_sync') { state.playing = true; state.userWantedPlay = true; updatePlayerLive(); }
    else if (act === 'pause_sync') { state.playing = false; state.userWantedPlay = false; updatePlayerLive(); }
    else if (act === 'sync_native_track') {
      const tr = (window.__scempyyNativeQueueList || [])[Number(posMs || 0)];
      if (tr) {
        state.queue = state.queue.filter(q => !isSameTrack(q, tr));
        state.current = { ...tr, image: thumbOf(tr) };
        state.curTime = 0; state.durTime = Number(tr.dur || 0); state.playing = true; state.userWantedPlay = true;
        state.history = state.history.filter(h => !isSameTrack(h, tr));
        state.history.push(state.current);
        fetchLyrics(state.current);
        saveLocal();
        render();
      }
    } else if (act === 'sleep_stop') {
      state.sleepEndOfTrack = false;
      state.playing = false;
      state.userWantedPlay = false;
      updatePlayerLive();
      toast('Sleep Timer: Stopped after track');
    } else if (act === 'ended') { nativeStreamActive = false; onTrackEnded(); }
    else if (act === 'native_error') {
      nativeStreamActive = false;
      if (state.current) playTrackObj(state.current, false, true);
    } else if (act === 'duck') {
      state.ducked = true;
      if (nativeStreamActive && window.ScempyyNativeMedia?.setVolumeNative) window.ScempyyNativeMedia.setVolumeNative(Math.min(state.vol ?? 0.9, 0.22));
      else if (activeDeck) activeDeck.volume = Math.min(state.vol ?? 0.9, 0.22);
    } else if (act === 'unduck') {
      state.ducked = false;
      if (nativeStreamActive && window.ScempyyNativeMedia?.setVolumeNative) window.ScempyyNativeMedia.setVolumeNative(state.muted ? 0 : (state.vol ?? 0.9));
      else if (activeDeck) activeDeck.volume = state.vol ?? 0.9;
    } else if (act === 'resume_if_wanted') {
      if (state.userWantedPlay && !nativeStreamActive && activeDeck && activeDeck.paused) {
        activeDeck.play().catch(() => {});
      }
    } else if (act === 'next') advance(1);
    else if (act === 'prev') advance(-1);
    else if (act === 'seek') {
      const sec = Math.max(0, Number(posMs || 0) / 1000);
      if (nativeStreamActive && window.ScempyyNativeMedia?.seekNative) window.ScempyyNativeMedia.seekNative(sec);
      else if (ytFallbackActive && ytPlayer && ytReady) ytPlayer.seekTo(sec);
      else if (activeDeck.duration) activeDeck.currentTime = sec;
      state.curTime = sec; updateProgressDom(); syncAndroidPlayback();
    } else if (act === 'like' && state.current) {
      const t = state.current;
      if (isLiked(t)) state.liked = state.liked.filter(x => !((t.yt && x.yt === t.yt) || (x.title === t.title && x.artist === t.artist)));
      else state.liked.unshift({ ...t, image: thumbOf(t) });
      saveLocal(); syncAccountPush(); render();
    } else if (act === 'radio' && state.current) {
      const t = state.current;
      const curVibes = new Set(t.vibes || []);
      const pool = [...baseTracks, ...punjabiTracks, ...maaTracks].filter(x => x && x.yt !== t.yt);
      const related = pool.filter(x => (x.artist || '').toLowerCase().includes((t.artist || '').split(',')[0].trim().toLowerCase()) || (x.vibes || []).some(v => curVibes.has(v)));
      state.queue = (related.length >= 4 ? related : pool).slice().sort(() => Math.random() - 0.5).slice(0, 15);
      saveLocal(); toast(`Started Song Radio: ${t.title}`); render();
    }
  };
  const updateMediaSession = t => {
    const art = thumbOf(t);
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: t.title || 'Track', artist: t.artist || 'STEREOHEAVEN', artwork: [{ src: art, sizes: '512x512', type: 'image/jpeg' }] });
        navigator.mediaSession.playbackState = state.playing ? 'playing' : 'paused';
        navigator.mediaSession.setActionHandler('play', () => togglePlay(true));
        navigator.mediaSession.setActionHandler('pause', () => togglePlay(false));
        navigator.mediaSession.setActionHandler('nexttrack', () => advance(1));
        navigator.mediaSession.setActionHandler('previoustrack', () => advance(-1));
      } catch {}
    }
    syncAndroidTrack(t);
  };

  const bindDeckEvents = deck => {
    deck.addEventListener('play', () => {
      if (deck !== activeDeck) return;
      state.playing = true;
      updateMediaSession(state.current);
      updatePlayerLive();
    });
    deck.addEventListener('pause', () => {
      if (deck !== activeDeck) return;
      state.playing = false;
      updateMediaSession(state.current);
      updatePlayerLive();
      if (state.userWantedPlay && !deck.ended) {
        setTimeout(() => {
          if (!state.userWantedPlay || deck !== activeDeck || !deck.paused || deck.ended) return;
          const otherActive = window.ScempyyNativeMedia?.isCallOrOtherAudioActive?.();
          if (otherActive === false) {
            deck.play().catch(() => {});
          }
        }, 320);
      }
    });
    let gaplessTriggeredFor = '';
    let lastNativeSync = 0;
    const syncNativePos = () => {
      syncAndroidPlayback();
      if ('mediaSession' in navigator && typeof navigator.mediaSession.setPositionState === 'function' && state.durTime > 0) {
        try {
          navigator.mediaSession.setPositionState({ duration: state.durTime, playbackRate: state.speed || 1, position: Math.min(state.curTime || 0, state.durTime) });
        } catch {}
      }
    };
    deck.addEventListener('loadedmetadata', () => {
      if (deck !== activeDeck) return;
      if (deck.duration && isFinite(deck.duration)) state.durTime = deck.duration;
      if (state.pendingResumeSeek > 2 && deck.duration > state.pendingResumeSeek + 1) {
        deck.currentTime = state.pendingResumeSeek;
        state.curTime = state.pendingResumeSeek;
      }
      state.pendingResumeSeek = 0;
      syncNativePos();
    });
    deck.addEventListener('seeked', () => {
      if (deck !== activeDeck) return;
      state.curTime = deck.currentTime || 0;
      try { localStorage.setItem('scempyy_last_pos', String(Math.round(state.curTime || 0))); } catch {}
      syncNativePos();
    });
    deck.addEventListener('timeupdate', () => {
      if (deck !== activeDeck || ytFallbackActive) return;
      state.curTime = deck.currentTime || 0;
      state.durTime = (deck.duration && isFinite(deck.duration)) ? deck.duration : (state.current.dur || 0);
      recordListenSec();
      const nowMs = Date.now();
      if (nowMs - lastNativeSync > 4000) {
        lastNativeSync = nowMs;
        try {
          localStorage.setItem('scempyy_last_pos', String(Math.round(state.curTime || 0)));
          localStorage.setItem('scempyy_last_dur', String(Math.round(state.durTime || 0)));
        } catch {}
        syncNativePos();
      }
      if (state.sbEnabled && state.skipSegments.length) {
        for (const [a, b] of state.skipSegments) {
          if (state.curTime >= a && state.curTime < b - 0.5) { deck.currentTime = b; toast('Skipped promo/sponsor'); break; }
        }
      }
      if (state.abLoop.a != null && state.abLoop.b != null && state.curTime >= state.abLoop.b) {
        deck.currentTime = state.abLoop.a;
      }
      const curKey = state.current?.yt || state.current?.title || '';
      if (state.gaplessOn && state.repeatMode !== 2 && state.durTime > 15 && state.curTime >= state.durTime - 0.8 && gaplessTriggeredFor !== curKey) {
        gaplessTriggeredFor = curKey;
        onTrackEnded();
        return;
      }
      updateProgressDom();
    });
    deck.addEventListener('ended', () => { if (deck === activeDeck && !ytFallbackActive) onTrackEnded(); });
  };
  bindDeckEvents(audioA);
  bindDeckEvents(audioB);

  const loadSkipSegments = async yt => {
    state.skipSegments = [];
    if (!state.sbEnabled || !yt) return;
    if (state.sbCache[yt]) { state.skipSegments = state.sbCache[yt]; return; }
    try {
      const cats = encodeURIComponent(JSON.stringify(['sponsor', 'selfpromo']));
      const r = await fetch(`https://sponsor.ajay.app/api/skipSegments?videoID=${encodeURIComponent(yt)}&categories=${cats}`);
      if (r.ok) {
        const arr = await r.json();
        const segs = Array.isArray(arr) ? arr.map(x => x.segment).filter(s => Array.isArray(s) && s.length === 2) : [];
        state.sbCache[yt] = segs;
        if (state.current?.yt === yt) state.skipSegments = segs;
      }
    } catch {}
  };

  const playBackStack = [];
  const playForwardStack = [];
  const shuffledSeen = new Set();
  const trackKey = t => t ? (t.yt || `${t.title || ''}-${t.artist || ''}`) : '';
  const seekToSec = sec => {
    const s = Math.max(0, Number(sec || 0));
    if (nativeStreamActive && window.ScempyyNativeMedia?.seekNative) window.ScempyyNativeMedia.seekNative(s);
    else if (ytFallbackActive && ytPlayer && ytReady) ytPlayer.seekTo(s);
    else if (activeDeck.duration) activeDeck.currentTime = s;
    state.curTime = s;
    updateProgressDom();
    syncAndroidPlayback();
  };

  const playTrackObj = async (t, useXfade = true, navDir = 0) => {
    if (!t) return;
    state.userWantedPlay = true;
    const gen = ++playGen;
    initAudioGraph();
    stopYt();
    clearInterval(crossfadeTimer);

    const isResuming = isSameTrack(t, state.current) && state.pendingResumeSeek > 2;
    if (!isResuming) state.pendingResumeSeek = 0;
    if (state.current && !isSameTrack(state.current, t)) {
      if (navDir >= 0) {
        playBackStack.push(state.current);
        if (playBackStack.length > 50) playBackStack.shift();
        if (navDir === 0) playForwardStack.length = 0;
      } else {
        playForwardStack.push(state.current);
        if (playForwardStack.length > 50) playForwardStack.shift();
      }
    }
    state.current = { ...t, image: thumbOf(t) };
    shuffledSeen.add(trackKey(state.current));
    state.curTime = isResuming ? state.pendingResumeSeek : 0;
    state.durTime = t.dur || state.durTime || 0;
    state.sourceStatus = 'Resolving 320kbps...';
    state.history = state.history.filter(h => !isSameTrack(h, t));
    state.history.push(state.current);
    recordPlayStat(state.current);
    saveLocal();
    render();
    fetchLyrics(state.current);
    fetchPostQueueRecs();
    if (t.yt) loadSkipSegments(t.yt);
    prebufferNext();
    if (state.partyRoomCode && state.partyRole === 'host') partyAction({ action: 'sync', track: state.current, playing: true, position: 0 });
    if (state.userToken) fetch(`${API_BASE}/api/music/stats`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.userToken}` }, body: JSON.stringify({ event: 'play', track: state.current }) }).catch(() => {});
    fetch(`${API_BASE}/api/music/discord_rpc`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: state.current.title, artist: state.current.artist, yt: state.current.yt || '' }) }).catch(() => {});

    const url = await resolveStream(t);
    if (gen !== playGen) return;

    const prevDeck = activeDeck;
    if (url && window.ScempyyNativeMedia?.playStream && !url.startsWith('blob:')) {
      try { audioA.pause(); audioA.src = ''; audioB.pause(); audioB.src = ''; } catch {}
      nativeStreamActive = true;
      state.playing = true;
      state.sourceStatus = url.includes('saavn') || url.includes('aac') ? '320kbps Native' : 'Native Stream';
      const resumeSec = Number(state.pendingResumeSeek || 0);
      state.pendingResumeSeek = 0;
      window.ScempyyNativeMedia.playStream(
        url, t.title || 'Track', t.artist || 'STEREOHEAVEN', thumbOf(t),
        Number(state.durTime || t.dur || 0), resumeSec,
        Number(state.speed || 1), state.muted ? 0 : (state.volume / 100)
      );
      try { window.ScempyyNativeMedia?.setRepeatMode?.(state.repeatMode || 0); } catch {}
      try { window.ScempyyNativeMedia?.setSleepEndOfTrack?.(Boolean(state.sleepEndOfTrack)); } catch {}
      syncNativeQueue();
      window.__scempyyFails = 0;
      updatePlayerLive();
      return;
    }
    nativeStreamActive = false;
    if (useXfade && state.crossfadeSec > 0 && !prevDeck.paused) {
      activeDeck = idleDeck;
      idleDeck = prevDeck;
    } else {
      prevDeck.pause();
      prevDeck.src = '';
    }

    if (url) {
      activeDeck.src = url;
      const targetVol = state.muted ? 0 : state.volume / 100;
      if (useXfade && state.crossfadeSec > 0 && idleDeck !== activeDeck && !idleDeck.paused) {
        activeDeck.volume = 0;
        const steps = 20, ms = (state.crossfadeSec * 1000) / steps;
        let step = 0;
        const startVol = idleDeck.volume;
        crossfadeTimer = setInterval(() => {
          step++;
          const r = Math.min(1, step / steps);
          activeDeck.volume = targetVol * r;
          idleDeck.volume = startVol * (1 - r);
          if (step >= steps) { clearInterval(crossfadeTimer); idleDeck.pause(); idleDeck.src = ''; }
        }, ms);
      } else {
        activeDeck.volume = targetVol;
      }
      activeDeck.playbackRate = state.speed;
      let started = false;
      const watchdog = setTimeout(async () => {
        if (started || gen !== playGen) return;
        if (t.yt) {
          activeDeck.pause();
          state.sourceStatus = 'YouTube Fallback';
          await loadYtApi();
          if (gen !== playGen) return;
          if (ytPlayer && ytReady) {
            ytFallbackActive = true;
            ytPlayer.loadVideoById(t.yt);
            ytPlayer.setVolume(state.muted ? 0 : state.volume);
            ytTimer = setInterval(() => {
              if (!ytFallbackActive) return;
              try {
                state.curTime = ytPlayer.getCurrentTime() || 0;
                state.durTime = ytPlayer.getDuration() || t.dur || 0;
                updateProgressDom();
              } catch {}
            }, 500);
          }
        }
      }, 6500);

      try {
        await activeDeck.play();
        started = true;
        window.__scempyyFails = 0;
        clearTimeout(watchdog);
        state.playing = true;
        state.sourceStatus = url.includes('saavn') || url.includes('aac') ? '320kbps Direct' : 'Stream Ready';
        updateMediaSession(state.current);
        updatePlayerLive();
      } catch {
        clearTimeout(watchdog);
        if (gen !== playGen) return;
        if (t.yt) {
          state.sourceStatus = 'YouTube Fallback';
          await loadYtApi();
          if (gen === playGen && ytPlayer && ytReady) {
            ytFallbackActive = true;
            ytPlayer.loadVideoById(t.yt);
          }
        } else {
          state.playing = false;
          toast('Tap play to start audio');
          updatePlayerLive();
        }
      }
    } else if (t.yt) {
      state.sourceStatus = 'YouTube Fallback';
      await loadYtApi();
      if (gen === playGen && ytPlayer && ytReady) {
        ytFallbackActive = true;
        ytPlayer.loadVideoById(t.yt);
      } else if (gen === playGen) {
        state.playing = false;
        toast('Stream unavailable');
        updatePlayerLive();
      }
    } else {
      window.__scempyyFails = (window.__scempyyFails || 0) + 1;
      if (window.__scempyyFails < 2) {
        toast('Track unavailable — skipping');
        advance(1);
      } else {
        window.__scempyyFails = 0;
        state.playing = false;
        toast('Tracks unavailable right now');
        updatePlayerLive();
      }
    }
  };

  const togglePlay = force => {
    const next = force !== undefined ? force : !state.playing;
    state.userWantedPlay = Boolean(next);
    if (nativeStreamActive && window.ScempyyNativeMedia?.pauseNative) {
      if (next) window.ScempyyNativeMedia.resumeNative();
      else window.ScempyyNativeMedia.pauseNative();
      state.playing = next;
      updatePlayerLive();
      return;
    }
    if (ytFallbackActive && ytPlayer && ytReady) {
      if (next) ytPlayer.playVideo(); else ytPlayer.pauseVideo();
      state.playing = next;
      syncAndroidPlayback();
      updatePlayerLive();
      return;
    }
    if (!activeDeck.src && state.current) { playTrackObj(state.current, false); return; }
    initAudioGraph();
    if (next) activeDeck.play().catch(() => {}); else activeDeck.pause();
  };

  const getPool = () => {
    if (state.mix && state.mixTracks.length) return state.mixTracks;
    return [];
  };

  const getQueueAnchor = () => (state.queueSeedTrack || state.current);
  let pqRefreshCount = 0;
  const fetchPostQueueRecs = async (force = false) => {
    const anchor = getQueueAnchor();
    if (!anchor || (!anchor.artist && !anchor.title)) return;
    const artists = String(anchor.artist || '').split(',').map(s => s.replace(/@\S+|\(.*?\)|\[.*?\]/g, '').trim()).filter(Boolean);
    const cleanArtist = artists[0] || '';
    const secondArtist = artists[1] || '';
    const cleanTitle = String(anchor.title || '').replace(/\(.*?\)|\[.*?\]|official.*|full\s*video.*|@\S+|\|.*/gi, '').trim();
    const key = `${anchor.yt || anchor.title}|${cleanArtist}`.toLowerCase();
    if (!force && state.postQueueKey === key && state.postQueueRecs.length >= 3) return;
    const prevShown = force ? new Set((state.postQueueRecs || []).flatMap(x => [x.yt, (x.title || '').toLowerCase()]).filter(Boolean)) : new Set();
    if (force) pqRefreshCount++;
    state.postQueueKey = key;
    state.postQueueLoading = true;
    if (state.overlay === 'Queue') render();
    try {
      const isNoisyLabel = /studios|records|t-series|vlogs|official|channel|entertainment/i.test(cleanArtist) || !cleanArtist || cleanArtist === 'YouTube' || cleanArtist.toLowerCase() === 'unknown';
      const mixHint = (state.route === 'playlist' && state.mix?.title && !/imported|cloud/i.test(state.mix.title)) ? state.mix.title : '';
      const anchorVibes = (anchor.vibes || []).map(v => v.toLowerCase());
      const caLow = cleanArtist.toLowerCase();
      const inPunjCat = caLow.length >= 3 && punjabiTracks.some(t => (t.artist || '').toLowerCase().includes(caLow));
      const baseMatch = caLow.length >= 3 ? baseTracks.find(t => (t.artist || '').toLowerCase().includes(caLow)) : null;
      const effVibes = anchorVibes.length ? anchorVibes : (inPunjCat ? ['punjabi'] : (baseMatch?.vibes || []).map(v => v.toLowerCase()));
      const aLow = `${cleanArtist} ${cleanTitle} ${mixHint}`.toLowerCase();
      const isPunj = effVibes.includes('punjabi') || inPunjCat || /diljit|aujla|ap dhillon|shubh|moose|arjan|guru|amrinder|babbu|satinder|talwiinder|prem dhillon|navaan|cheema|harkirat|parmish|garry sandhu|jass manak|mankirt|jordan sandhu|ammy virk|gippy|jazzy|sharry|tarsem|ranjit bawa|prabh gill|b praak|jaani|harrdy|bohemia|imran khan|riar saab|prophec|pav dharia|bilal saeed|nooran|jxggi|sickboi|tyson sidhu|jerry|sukha|channi|inderpal|wazir|sultan|kaka|khan bhaini|deep jandu|guri|nirvair|punjabi|\b(jatt|pind|yaar|kudi|munde|gaddi|tainu|mainu|sanu|nakhre|akhiyan|wakhra|sohniye|rabba|gallan|iykyk)\b/i.test(aLow);
      const isDhh = !isPunj && (effVibes.includes('dhh') || /emiway|kr\$na|krsna|seedhe|raftaar|divine|karma|talha|ikka|badshah|mc stan|king|bella|paradox|panther|yungsta|raga|mc square/i.test(aLow));
      const isHindi = !isPunj && !isDhh && (/arijit|pritam|shreya|atif|jubin|darshan|armaan|vishal|amit trivedi|mohit chauhan|kk\b|sonu nigam|rahat|nusrat|ankit tiwari|tulsi kumar|neha kakkar|sachin-jigar|\b(dil|ishq|pyaar|tere|mere|tu|hum|tum|khuda|zindagi|mohabbat)\b/i.test(aLow));
      const isLofi = !isPunj && !isDhh && (effVibes.includes('lofi') || /anuv|prateek|lofi|mitraz|zaeden|when chai met toast|local train|oaff/i.test(aLow));
      const vibeQuery = isPunj
        ? 'Punjabi Pop hits Karan Aujla Diljit Dosanjh Shubh Talwiinder'
        : (isDhh
          ? 'Desi Hip Hop Seedhe Maut KR$NA Raftaar Divine'
          : (isLofi
            ? 'Indian Indie Lofi Anuv Jain Prateek Kuhad Mitraz'
            : (isHindi
              ? 'Bollywood Hindi Hits Arijit Singh Pritam Atif Aslam'
              : (mixHint || (secondArtist ? secondArtist : `${cleanArtist} Punjabi Hindi hits`)))));
      const q1 = !isNoisyLabel ? cleanArtist : (mixHint || `${cleanTitle}`);
      const q2 = force && secondArtist ? secondArtist : vibeQuery;
      const [r1, r2] = await Promise.all([
        fetch(`${API_BASE}/api/music/search?q=${encodeURIComponent(q1)}`, { signal: AbortSignal.timeout(6000) }).then(r => r.ok ? r.json() : null).catch(() => null),
        fetch(`${API_BASE}/api/music/search?q=${encodeURIComponent(q2)}`, { signal: AbortSignal.timeout(6000) }).then(r => r.ok ? r.json() : null).catch(() => null)
      ]);
      const localVibePool = [...punjabiTracks, ...baseTracks].filter(t => {
        if (!t || !t.artist) return false;
        if (isPunj) return punjabiTracks.includes(t) || (t.vibes || []).includes('punjabi');
        if (effVibes.length && Array.isArray(t.vibes) && t.vibes.some(v => effVibes.includes(v.toLowerCase()))) return true;
        return false;
      }).sort(() => Math.random() - 0.5).slice(0, 12);
      const list = [
        ...((r2 && (r2.tracks || r2.results)) || []),
        ...((r1 && (r1.results || r1.tracks)) || []),
        ...localVibePool
      ];
      if (force) list.sort(() => Math.random() - 0.5);
      // Prioritize Spotify/JioSaavn clean tracks over raw YouTube video titles
      list.sort((a, b) => {
        const sA = a.source === 'Spotify' ? 0 : (a.source === 'JioSaavn' ? 1 : 2);
        const sB = b.source === 'Spotify' ? 0 : (b.source === 'JioSaavn' ? 1 : 2);
        return sA - sB;
      });
      const baseName = s => String(s || '').toLowerCase().replace(/\(.*?\)|\[.*?\]|eclipsa.*|audio|remix|slowed|reverb/gi, '').replace(/[^a-z0-9]+/g, ' ').trim();
      const primaryArtistKey = s => String(s || '').split(',')[0].toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const seen = new Set([anchor.yt, state.current?.yt, ...state.queue.map(q => q.yt)].filter(Boolean));
      const seenNames = new Set([baseName(anchor.title), baseName(state.current?.title)]);
      const artistCounts = {};
      const seedArtKey = primaryArtistKey(cleanArtist);
      const cleanTitleLow = cleanTitle.toLowerCase();
      const clean = [];
      const fallback = [];
      const spamRe = /\(official\s*video\)|full\s*video|latest\s*punjabi\s*songs|@\w+/i;
      for (const tr of list) {
        if (!tr || !tr.title) continue;
        if (spamRe.test(tr.title) && clean.length >= 2) continue;
        const tn = tr.title.toLowerCase();
        const bn = baseName(tr.title);
        if (seenNames.has(tn) || (bn && seenNames.has(bn))) continue;
        if (cleanTitleLow.length >= 4 && tn.includes(cleanTitleLow)) continue;
        if (tr.yt && seen.has(tr.yt)) continue;
        const ak = primaryArtistKey(tr.artist);
        const cap = (ak && ak === seedArtKey) ? 1 : 2;
        if (ak && (artistCounts[ak] || 0) >= cap) continue;
        if (tr.yt) seen.add(tr.yt);
        seenNames.add(tn);
        if (bn) seenNames.add(bn);
        if (ak) artistCounts[ak] = (artistCounts[ak] || 0) + 1;
        if (force && (prevShown.has(tr.yt) || prevShown.has(tn))) fallback.push(tr);
        else clean.push(tr);
        if (clean.length >= 10) break;
      }
      if (state.postQueueKey === key) state.postQueueRecs = clean.length >= 3 ? clean : [...clean, ...fallback].slice(0, 10);
    } catch {}
    state.postQueueLoading = false;
    if (state.overlay === 'Queue') render();
  };
  const getAutoMixCandidates = () => {
    const anchor = getQueueAnchor();
    const now = Date.now(), cutoff = 30 * 86400000;
    const isOk = t => {
      if (!t) return false;
      if (t.yt && (t.yt === state.current?.yt || t.yt === anchor?.yt)) return false;
      if (t.title && state.current?.title && t.title.toLowerCase() === state.current.title.toLowerCase()) return false;
      const sn = state.snoozed?.[t.yt || t.title];
      return !(sn && now - sn < cutoff);
    };
    const rawArtist = String(anchor?.artist || '').split(',')[0].trim().replace(/@\S+|\(.*?\)|\[.*?\]/g, '').trim();
    const anchorKey = `${anchor?.yt || anchor?.title}|${rawArtist}`.toLowerCase();
    if (state.postQueueKey === anchorKey && state.postQueueRecs.length) {
      const online = state.postQueueRecs.filter(isOk);
      if (online.length) return online.slice(0, 6);
    }
    const pool = [...baseTracks, ...punjabiTracks, ...maaTracks].filter(isOk);
    if (!pool.length) return [];
    const pa = rawArtist.toLowerCase();
    const sameArtist = pa ? pool.filter(t => String(t.artist || '').toLowerCase().includes(pa)) : [];
    if (sameArtist.length) return sameArtist.slice().sort(() => Math.random() - 0.5).slice(0, 6);
    const curVibes = new Set(anchor?.vibes || []);
    if (curVibes.size) {
      const matched = pool.filter(t => (t.vibes || []).some(v => curVibes.has(v)));
      if (matched.length) return matched.slice().sort(() => Math.random() - 0.5).slice(0, 6);
    }
    return [];
  };

  const advance = async dir => {
    if (dir < 0) {
      if (state.curTime > 3 && state.current) {
        seekToSec(0);
        return;
      }
      if (playBackStack.length) {
        const prev = playBackStack.pop();
        playTrackObj(prev, true, -1);
        return;
      }
      const pool = getPool();
      const idx = pool.findIndex(x => isSameTrack(x, state.current));
      if (pool.length > 1 && idx > 0) {
        playTrackObj(pool[idx - 1], true, -1);
        return;
      }
      if (pool.length > 1 && state.repeatMode === 1) {
        playTrackObj(pool[pool.length - 1], true, -1);
        return;
      }
      if (state.current) seekToSec(0);
      return;
    }

    if (playForwardStack.length) {
      const next = playForwardStack.pop();
      playTrackObj(next, true, 1);
      return;
    }
    if (state.queue.length) {
      const next = state.queue.shift();
      saveLocal();
      playTrackObj(next, true, 1);
      return;
    }
    const pool = getPool();
    const idx = pool.findIndex(x => isSameTrack(x, state.current));
    if (state.shuffleMode === 1 && pool.length > 1) {
      let candidates = getNextFromPool().filter(x => !shuffledSeen.has(trackKey(x)));
      if (!candidates.length) {
        shuffledSeen.clear();
        if (state.current) shuffledSeen.add(trackKey(state.current));
        shuffledPoolSig = '';
        candidates = getNextFromPool();
      }
      if (candidates.length) {
        const pick = candidates[0];
        shuffledPoolOrder = shuffledPoolOrder.filter(x => !isSameTrack(x, pick));
        playTrackObj(pick, true, 1);
        return;
      }
    }
    const atPlaylistEnd = pool.length <= 1 || (state.repeatMode === 0 && idx === pool.length - 1);
    if (state.shuffleMode === 2 || atPlaylistEnd || state.route === 'search' || (state.autoVibe && state.route === 'home')) {
      let taste = getAutoMixCandidates().filter(x => !isSameTrack(x, state.current));
      if (!taste.length) {
        await fetchPostQueueRecs(true);
        taste = getAutoMixCandidates().filter(x => !isSameTrack(x, state.current));
      }
      if (taste.length) {
        const pick = taste[0];
        state.postQueueRecs = (state.postQueueRecs || []).filter(x => !isSameTrack(x, pick));
        if (state.postQueueRecs.length < 3) fetchPostQueueRecs(true);
        playTrackObj(pick, true, 1);
        return;
      }
    }
    if (!pool.length) return;
    const nextIdx = idx === -1 ? 0 : (idx + 1) % pool.length;
    playTrackObj(pool[nextIdx], true, 1);
  };

  const onTrackEnded = () => {
    if (state.sleepEndOfTrack) {
      state.sleepEndOfTrack = false;
      state.playing = false;
      state.userWantedPlay = false;
      stopYt();
      activeDeck.pause();
      try { window.ScempyyNativeMedia?.pauseNative?.(); } catch {}
      updatePlayerLive();
      toast('Sleep Timer: Stopped after track');
      return;
    }
    if (state.repeatMode === 2) {
      seekToSec(0);
      if (nativeStreamActive) window.ScempyyNativeMedia?.resumeNative?.();
      else if (ytFallbackActive && ytPlayer) ytPlayer.playVideo();
      else activeDeck.play().catch(() => {});
      return;
    }
    advance(1);
  };

  // --- Lyrics ---
  const fetchLyrics = async t => {
    if (!t) return;
    const key = `${t.title}-${t.artist}`;
    if (state.lyricsTrackKey === key && state.lyrics.length) return;
    state.lyricsTrackKey = key;
    state.lyrics = [];
    state.lyricsTranslated = [];
    state.lyricsShowTrans = false;
    state.lyricsLoading = true;
    try {
      const dur = Math.round(state.durTime || t.dur || 0);
      const r = await fetch(`${API_BASE}/api/music/lyrics?title=${encodeURIComponent(t.title)}&artist=${encodeURIComponent(t.artist)}&duration=${dur}`, { signal: AbortSignal.timeout(6000) });
      if (r.ok) {
        const d = await r.json();
        const raw = d.syncedLyrics || d.synced || d.plain || d.lyrics || '';
        const lines = [];
        raw.split('\n').forEach(line => {
          const tags = [...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
          const text = line.replace(/\[(\d+):(\d+(?:\.\d+)?)\]/g, '').trim();
          if (tags.length) {
            tags.forEach(m => { if (text) lines.push({ time: Number(m[1]) * 60 + Number(m[2]), text }); });
          } else if (text) lines.push({ time: null, text });
        });
        if (lines.some(l => l.time != null)) lines.sort((a, b) => (a.time ?? 1e9) - (b.time ?? 1e9));
        if (state.lyricsTrackKey !== key) return;
        state.lyrics = lines;
      }
    } catch {}
    if (state.lyricsTrackKey !== key) return;
    state.lyricsLoading = false;
    updateProgressDom();
    if (state.overlay === 'Lyrics') render();
  };

  // --- Search & Artist Lookup ---
  let searchDebounce = 0;
  const runOnlineSearch = async q => {
    if (!q.trim()) { searchResults = []; artistResults = []; render(); return; }
    try {
      const r = await fetch(`${API_BASE}/api/music/search?q=${encodeURIComponent(q.trim())}`, { signal: AbortSignal.timeout(7000) });
      if (r.ok) {
        const d = await r.json();
        searchResults = Array.isArray(d.tracks) ? d.tracks : (Array.isArray(d.results) ? d.results : []);
        artistResults = Array.isArray(d.artists) ? d.artists : [];
        if (state.route === 'search') render();
      }
    } catch {}
  };
  const openArtistProfile = async name => {
    if (!name) return;
    state.overlay = '';
    render();
    toast(`Loading ${name}...`);
    try {
      const r = await fetch(`${API_BASE}/api/music/artist?name=${encodeURIComponent(name)}`, { signal: AbortSignal.timeout(6000) });
      if (r.ok) {
        const d = await r.json();
        if (Array.isArray(d.tracks) && d.tracks.length) {
          state.mix = { title: name, subtitle: `${d.tracks.length} tracks`, image: thumbOf(d.tracks[0]), tag: 'ARTIST' };
          state.mixTracks = d.tracks;
          openRoute('playlist');
          return;
        }
      }
    } catch {}
    state.search = name;
    openRoute('search');
    runOnlineSearch(name);
  };

  // --- Party Room Sync (/api/music/room) ---
  let partyPollId = 0;
  const partyAction = async payload => {
    try {
      const r = await fetch(`${API_BASE}/api/music/room`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: state.partyRoomCode, device_id: devId, device_name: state.partyDevName, ...payload })
      });
      if (r.ok) {
        const d = await r.json();
        if (d.devices) state.partyMembers = Array.isArray(d.devices) ? d.devices : Object.values(d.devices);
        if (Array.isArray(d.votes)) state.partyVotes = d.votes;
        state.partyStatus = d.status || `Connected: ${state.partyRoomCode}`;
        if (state.overlay === 'Party Room') render();
      }
    } catch {}
  };
  const startPartyPolling = () => {
    clearInterval(partyPollId);
    if (!state.partyRoomCode) return;
    partyAction({ action: 'join' });
    partyPollId = setInterval(async () => {
      if (!state.partyRoomCode) return;
      try {
        const r = await fetch(`${API_BASE}/api/music/room?room=${encodeURIComponent(state.partyRoomCode)}&device_id=${encodeURIComponent(devId)}`);
        if (r.ok) {
          const d = await r.json();
          if (d.devices) state.partyMembers = Array.isArray(d.devices) ? d.devices : Object.values(d.devices);
          if (Array.isArray(d.votes)) state.partyVotes = d.votes;
          if (state.partyRole === 'listener' && d.track && d.track.yt && d.track.yt !== state.current?.yt) {
            playTrackObj(d.track, true);
          }
          if (state.overlay === 'Party Room') render();
        }
      } catch {}
    }, 3500);
  };

  // --- Catalog Load + Top-2 Pre-Resolve ---
  const loadCatalogs = async () => {
    const fetchCat = async path => {
      for (const base of ['', API_BASE]) {
        try {
          const r = await fetch(`${base}${path}`);
          if (r.ok) return await r.json();
        } catch {}
      }
      return [];
    };
    const [main, punj, maa] = await Promise.all([
      fetchCat('/radio/tracks.json'),
      fetchCat('/radio/clean_punjabi.json'),
      fetchCat('/radio/maa_emotional.json')
    ]);
    baseTracks = Array.isArray(main) ? main : (main.tracks || []);
    punjabiTracks = Array.isArray(punj) ? punj : (punj.tracks || []);
    maaTracks = Array.isArray(maa) ? maa : (maa.tracks || []);
    const isAutoStuffedQueue = arr => Array.isArray(arr) && arr.length === 5 && arr.map(x => x?.title).join('|') === '8 Saal|Focus|Haq hai|Machayenge|Firse Machayenge';
    if (isAutoStuffedQueue(state.queue)) { state.queue = []; saveLocal(); }
    if (baseTracks.length) {
      const fallbackTrack = state.tastePrefs?.songs?.[0] || state.liked?.[0] || punjabiTracks[0] || baseTracks[0];
      if (!state.current || !state.current.yt) state.current = { ...fallbackTrack, image: thumbOf(fallbackTrack) };
      const preTracks = state.current?.yt ? [state.current] : baseTracks.slice(0, 2);
      preTracks.forEach(t => resolveStream(t).catch(() => {}));
    }
    if (state.userToken) syncAccountPull();
    if (state.partyRoomCode) startPartyPolling();
    render();
  };

  // --- Account & Cloud Sync ---
  const resetSessionState = () => {
    state.mix = null; state.mixTracks = [];
    state.postQueueRecs = []; state.postQueueKey = ''; state.queueSeedTrack = null;
    state.handoffData = null; state.wrappedData = null;
    state.artistProfile = null; artistResults = [];
    searchResults = []; state.search = '';
    state.lyrics = []; state.lyricsTrackKey = ''; state.lyricsTranslated = [];
    state.listeningStats = {}; state.followedArtists = []; state.pinnedPls = []; state.playlistCovers = {};
    state.liked = []; state.queue = []; customPlaylists = {}; state.history = [];
    state.curTime = 0; state.durTime = 0;
    state.route = 'home';
    lastNativeQueueSig = ''; shuffledPoolOrder = []; shuffledPoolSig = '';
    playBackStack.length = 0; playForwardStack.length = 0; shuffledSeen.clear();
  };
  const mergeGuestData = (guestLiked, guestPls) => {
    let changed = false;
    if (Array.isArray(guestLiked)) {
      guestLiked.forEach(t => {
        if (t && !state.liked.some(x => (t.yt && x.yt === t.yt) || (x.title === t.title && x.artist === t.artist))) {
          state.liked.push(t);
          changed = true;
        }
      });
    }
    if (guestPls && typeof guestPls === 'object') {
      Object.keys(guestPls).forEach(pn => {
        const list = guestPls[pn];
        if (!Array.isArray(list) || !list.length) return;
        const cur = customPlaylists[pn] || [];
        list.forEach(t => {
          if (t && !cur.some(x => (t.yt && x.yt === t.yt) || (x.title === t.title && x.artist === t.artist))) {
            cur.push(t);
            changed = true;
          }
        });
        customPlaylists[pn] = cur;
      });
    }
    return changed;
  };
  const fetchSessions = async () => {
    if (!state.userToken) return;
    try {
      const r = await fetch(`${API_BASE}/api/music/auth/sessions`, { headers: { Authorization: `Bearer ${state.userToken}` } });
      if (r.ok) {
        const d = await r.json();
        if (Array.isArray(d.sessions)) { state.sessionsList = d.sessions; if (state.overlay === 'Account') render(); }
      }
    } catch {}
  };
  const syncAccountPull = async (guestLiked = null, guestPls = null) => {
    if (!state.userToken) return;
    try {
      const r = await fetch(`${API_BASE}/api/music/auth/me`, { headers: { Authorization: `Bearer ${state.userToken}` } });
      if (r.ok) {
        const d = await r.json();
        const prof = d.profile || d;
        if (d.username) { state.userName = d.username; localStorage.setItem('scempyy_user_name', d.username); }
        if (typeof prof.email === 'string') { state.userEmail = prof.email; localStorage.setItem('scempyy_user_email', prof.email); }
        if (Array.isArray(prof.liked)) state.liked = prof.liked;
        if (Array.isArray(prof.queue)) {
          const isAuto = prof.queue.length === 5 && prof.queue.map(x => x?.title).join('|') === '8 Saal|Focus|Haq hai|Machayenge|Firse Machayenge';
          state.queue = isAuto ? [] : prof.queue;
        }
        if (prof.custom_playlists) customPlaylists = prof.custom_playlists;
        if (Array.isArray(prof.linked_oauth)) state.linkedOAuth = prof.linked_oauth;
        if (typeof prof.avatar === 'string' && prof.avatar) { state.userAvatar = prof.avatar; localStorage.setItem('scempyy_user_avatar', prof.avatar); }
        if (typeof prof.dob === 'string' && prof.dob) { state.userDob = prof.dob; localStorage.setItem('scempyy_user_dob', prof.dob); }
        if (typeof prof.gender === 'string' && prof.gender) { state.userGender = prof.gender; localStorage.setItem('scempyy_user_gender', prof.gender); }
        if (typeof prof.lang === 'string' && prof.lang) { state.userLang = prof.lang; localStorage.setItem('scempyy_user_lang', prof.lang); }
        if (prof.taste_prefs && typeof prof.taste_prefs === 'object') { state.tastePrefs = prof.taste_prefs; localStorage.setItem('scempyy_taste_prefs', JSON.stringify(prof.taste_prefs)); }
        if (prof.playlist_covers && typeof prof.playlist_covers === 'object') state.playlistCovers = prof.playlist_covers;
        if (Array.isArray(prof.followed_artists)) state.followedArtists = prof.followed_artists;
        if (Array.isArray(prof.pinned_pls)) state.pinnedPls = prof.pinned_pls;
        if (prof.listening_stats && typeof prof.listening_stats === 'object') state.listeningStats = prof.listening_stats;
        const ho = d.handoff || prof.handoff;
        if (ho && ho.track && (!state.current || ho.device !== deviceLabel())) state.handoffData = ho;
        const merged = (guestLiked || guestPls) ? mergeGuestData(guestLiked, guestPls) : false;
        saveLocal();
        if (merged) { await syncAccountPush(); toast('Merged your local likes & playlists'); }
        if (state.userToken && (!state.userDob || !state.userGender) && !state.overlay) {
          state.overlay = 'ProfileSetup';
        }
        try { window.ScempyyNativeMedia?.saveAuth?.(state.userToken, state.userName, state.userEmail || ''); } catch {}
        render();
      } else if (r.status === 401) {
        state.userToken = ''; state.userName = ''; state.userEmail = '';
        localStorage.removeItem('scempyy_user_tok'); localStorage.removeItem('scempyy_user_token');
        localStorage.removeItem('scempyy_user_name'); localStorage.removeItem('scempyy_user_email');
        try { window.ScempyyNativeMedia?.clearAuth?.(); } catch {}
      }
    } catch {}
  };
  const getDemographicsVibes = () => {
    const out = [];
    if (state.userDob) {
      const yr = Number(state.userDob.slice(0, 4));
      const age = yr > 1920 ? (new Date().getFullYear() - yr) : 0;
      if (age > 0 && age <= 20) out.push('dhh', 'viral', 'lofi');
      else if (age > 20 && age <= 29) out.push('punjabi', 'dhh', 'love');
      else if (age > 29) out.push('romantic', 'love', 'lofi');
    }
    if (state.userGender === 'female') out.push('love', 'romantic', 'lofi');
    else if (state.userGender === 'male') out.push('dhh', 'punjabi');
    if (state.userLang === 'hindi-punjabi') out.push('punjabi', 'dhh');
    else if (state.userLang === 'english-global') out.push('lofi', 'viral');
    return out;
  };
  const deviceLabel = () => window.Capacitor ? 'StereoHeaven Android' : (/Mobi|Android/i.test(navigator.userAgent) ? 'Mobile Browser' : 'Desktop Browser');
  const syncAccountPush = async () => {
    if (!state.userToken) return;
    try {
      const handoff = state.current ? { track: state.current, pos: Math.round(state.curTime || 0), device: deviceLabel(), ts: Date.now() } : undefined;
      await fetch(`${API_BASE}/api/music/auth/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.userToken}` },
        body: JSON.stringify({
          liked: state.liked,
          queue: state.queue,
          custom_playlists: customPlaylists,
          taste_prefs: state.tastePrefs,
          playlist_covers: state.playlistCovers,
          followed_artists: state.followedArtists,
          pinned_pls: state.pinnedPls,
          listening_stats: state.listeningStats,
          ...(handoff ? { handoff } : {}),
          ...(state.userAvatar ? { avatar: state.userAvatar } : {}),
          ...(state.userDob ? { dob: state.userDob } : {}),
          ...(state.userGender ? { gender: state.userGender } : {}),
          ...(state.userLang ? { lang: state.userLang } : {})
        })
      });
    } catch {}
  };

  // --- Icons ---
  const icon = (name, size = 20) => {
    const paths = {
      home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
      library: '<path d="M4 5h16M4 10h16M4 15h10M4 20h10"/>',
      party: '<path d="m13 2-3 8h7l-6 12 2-9H6z"/>',
      play: '<path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
      pause: '<path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none"/>',
      next: '<path d="m6 5 9 7-9 7zM17 5v14"/>',
      previous: '<path d="m18 5-9 7 9 7zM7 5v14"/>',
      shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
      repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
      heart: '<path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      studio: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
      queue: '<path d="M4 6h16M4 12h12M4 18h8M17 14v6l4-3z"/>',
      close: '<path d="M18 6 6 18M6 6l12 12"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      spark: '<path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z"/>',
      radio: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19.1 4.9a10 10 0 0 1 0 14.2M4.9 19.1a10 10 0 0 1 0-14.2"/>',
      download: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 19h16"/>',
      rw: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
      fw: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
      vol: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
      mute: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
      more: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>'
    };
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ''}</svg>`;
  };

  // --- UI Templates ---
  const routeLink = (route, label, ic, active) => `<a href="#/${route}" class="${active ? 'active' : ''}" data-route="${route}">${icon(ic)}<span>${label}</span></a>`;
  const avatarInner = () => state.userAvatar ? `<img src="${esc(state.userAvatar)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;">` : (state.userName ? esc(state.userName[0].toUpperCase()) : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`);
  const header = () => `<header class="mobile-topbar"><a href="#/home" class="brand" data-route="home"><span class="brand-mark" style="width:40px;height:40px;background:transparent;overflow:hidden;"><img src="icon-192.png?v=2" alt="STEREOHEAVEN" style="width:100%;height:100%;object-fit:cover;border-radius:10px;display:block;"></span><span>STEREO<small>HEAVEN</small></span></a><button class="mobile-search-button" aria-label="Search music" data-route="search">${icon('search', 20)}</button><button class="top-avatar" style="overflow:hidden;padding:0;" aria-label="Open account" data-overlay="Account">${avatarInner()}</button></header>`;
  const getUnlockedMap = () => { try { return JSON.parse(sessionStorage.getItem('scempyy_unlocked_pls') || '{}'); } catch { return {}; } };
  const sidebar = () => {
    const plNames = Object.keys(customPlaylists);
    const pinned = state.pinnedPls.filter(n => plNames.includes(n));
    const orderedPls = [...pinned, ...plNames.filter(n => !pinned.includes(n))];
    const isRoot = (state.userName || '').toLowerCase() === 'rootscempyy';
    const unlocked = isRoot ? getUnlockedMap() : {};
    const privHtml = isRoot ? PRIVATE_PLS.map(p => `<button class="nav-item" style="background:none;border:0;width:100%;text-align:left;cursor:pointer;display:flex;align-items:center;gap:10px;padding:8px 10px;color:#b8b2c4;font-size:13px;" data-unlock-pl="${p}"><span>${unlocked[p] ? '🔓' : '🔒'}</span><span>${esc(p)}</span></button>`).join('') : '';
    return `<aside class="sidebar"><a href="#/home" class="brand" data-route="home"><span class="brand-mark" style="width:40px;height:40px;background:transparent;overflow:hidden;"><img src="icon-192.png?v=2" alt="STEREOHEAVEN" style="width:100%;height:100%;object-fit:cover;border-radius:10px;display:block;"></span><span>STEREO<small>HEAVEN</small></span></a><div class="side-label">MENU</div><nav class="side-nav">${routeLink('home', 'Home', 'home', state.route === 'home')}${routeLink('discover', 'Discover', 'spark', state.route === 'discover')}${routeLink('search', 'Search', 'search', state.route === 'search')}${routeLink('library', 'Library', 'library', state.route === 'library')}</nav><div class="side-label library-label">YOUR LIBRARY <button aria-label="Create playlist" data-create-pl>${icon('plus', 17)}</button></div><nav class="side-nav"><a href="#/library" data-route="library">${icon('heart')}<span>Liked Songs</span></a><a href="#/library" data-route="library">${icon('library')}<span>Playlists</span></a>${routeLink('radio', 'Radio Stations', 'radio', state.route === 'radio')}${orderedPls.slice(0, 6).map(n => `<a href="#/playlist" data-custom-pl="${esc(n)}">${icon('library')}<span>${pinned.includes(n) ? '📌 ' : ''}${esc(n)}</span></a>`).join('')}${privHtml}</nav><div class="side-spacer"></div><a class="party-promo" href="/music/party/index.html"><span class="party-icon">${icon('party', 19)}</span><span><strong>Party Aux DJ</strong><small>Set the mood, your way</small></span>${icon('arrow', 16)}</a><div class="side-bottom"><span class="avatar" style="overflow:hidden;padding:0;">${avatarInner()}</span><span><strong>${esc(state.userName || 'Guest Listener')}</strong><small>${state.userToken ? 'Cloud Sync Active' : 'Guest Mode · Sign In'}</small></span><button class="icon-button" data-overlay="Account">···</button></div></aside>`;
  };
  const topbar = () => `<header class="topbar"><div class="history-buttons"><button class="icon-button circle" data-back aria-label="Go back">‹</button><button class="icon-button circle" data-forward aria-label="Go forward">›</button></div><button class="top-search" data-route="search">${icon('search')}<span>What do you want to listen to?</span><kbd>⌘ K</kbd></button><div class="top-actions"><span class="demo-label"><span></span> ${esc(state.sourceStatus || '320KBPS STUDIO')}</span><button class="icon-button" data-overlay="Shortcuts" title="Keyboard Shortcuts (?)">?</button><button class="icon-button" data-overlay="Studio Tools" title="Studio FX">${icon('studio', 19)}</button><button class="top-avatar" style="overflow:hidden;padding:0;" aria-label="Open account" data-overlay="Account">${avatarInner()}</button></div></header>`;
  const chips = (labels, selected = state.filter) => `<div class="chips">${labels.map(label => `<button class="filter-chip ${label === selected ? 'is-selected' : ''}" data-filter="${esc(label)}">${esc(label)}</button>`).join('')}</div>`;
  const mixCards = (items = mixes) => `<div class="mix-grid">${items.map(mix => `<button class="mix-card" data-mix="${mixes.indexOf(mix)}"><div class="cover cover-${mix.color}"><img src="${mix.image}" alt=""><div class="cover-shade"></div><span class="cover-brand">✳ STEREOHEAVEN</span><span class="cover-title">${esc(mix.title)}</span><span class="cover-play">${icon('play', 17)}</span></div><strong>${esc(mix.title)}</strong><small>${esc(mix.subtitle)}</small></button>`).join('')}</div>`;

  const isSameTrack = (a, b) => Boolean(a && b && ((a.yt && b.yt && a.yt === b.yt) || (a.title && b.title && a.title === b.title && a.artist === b.artist)));
  const trackRows = (items, listId = 'pool') => {
    window.__scempyyLists = window.__scempyyLists || {};
    window.__scempyyLists[listId] = items;
    return items.map((track, index) => {
      const playing = isSameTrack(track, state.current);
      const rawDur = track.dur ?? track.duration;
      const durText = (typeof rawDur === 'number' || /^\d+$/.test(String(rawDur || ''))) ? fmtTime(Number(rawDur)) : (rawDur || '3:00');
      return `<div class="track-row ${playing ? 'is-playing' : ''}" draggable="true" data-drag-list="${listId}" data-drag-idx="${index}"><span class="swipe-queue-badge">+ Queue</span><span class="track-number">${playing ? '▶' : String(index + 1).padStart(2, '0')}</span><button class="icon-button desktop-only-act desktop-hover-act track-row-play" data-play-list="${listId}" data-play-idx="${index}" title="Play now" aria-label="Play ${esc(track.title)}">${icon('play', 15)}</button><button class="track-main" data-play-list="${listId}" data-play-idx="${index}"><img src="${esc(thumbOf(track))}" alt="" onerror="this.style.opacity='0'"><span><strong>${esc(track.title)}</strong><small class="artist-link" data-artist-open="${esc(track.artist)}">${esc(track.artist)}</small></span></button><span class="track-album">${esc((track.vibes || ['Track'])[0])}</span><button class="icon-button track-heart ${isLiked(track) ? 'is-liked' : ''}" data-like-list="${listId}" data-like-idx="${index}" title="${isLiked(track) ? 'Unlike' : 'Like'}" aria-label="Like ${esc(track.title)}">${icon('heart', 17)}</button><span class="track-time">${durText}</span><div class="track-actions"><button class="icon-button desktop-only-act desktop-hover-act" data-add-list="${listId}" data-add-idx="${index}" title="Add to Queue" aria-label="Add to queue">${icon('plus', 16)}</button><button class="icon-button desktop-only-act desktop-hover-act" data-pick-pl-list="${listId}" data-pick-pl-idx="${index}" title="Add to Playlist" aria-label="Add to playlist">${icon('library', 15)}</button><button class="icon-button" data-more-list="${listId}" data-more-idx="${index}" title="More options" aria-label="More options for ${esc(track.title)}">${icon('more', 17)}</button></div></div>`;
    }).join('');
  };

  const sectionHeading = (kicker, titleText, action = 'discover') => `<div class="section-heading"><div><div class="section-kicker">${kicker}</div><h2>${titleText}</h2></div><button class="see-all" data-route="${action}">Explore all ${icon('arrow', 16)}</button></div>`;

  const homePage = () => {
    const tp = state.tastePrefs || { genres: [], artists: [], songs: [] };
    const demoVibes = getDemographicsVibes();
    const tasteTracks = [...(tp.songs || [])];
    if (tp.artists?.length || tp.genres?.length || demoVibes.length) {
      const al = (tp.artists || []).map(a => a.toLowerCase());
      const gl = [...(tp.genres || []).map(g => g.toLowerCase()), ...demoVibes];
      [...baseTracks, ...punjabiTracks].forEach(t => {
        if (tasteTracks.length >= 4) return;
        const art = (t.artist || '').toLowerCase();
        const vib = (t.vibes || []).map(v => v.toLowerCase());
        if (al.some(a => art.includes(a)) || gl.some(g => vib.some(v => g.includes(v) || v.includes(g)))) {
          if (!tasteTracks.some(x => x.title === t.title)) tasteTracks.push(t);
        }
      });
    }
    const diversePool = [...punjabiTracks, ...baseTracks].filter((t, i, arr) => arr.findIndex(x => x.artist === t.artist) === i);
    const jump = [...state.history.slice(-4).reverse(), ...state.liked.slice(0, 4), ...tasteTracks, ...diversePool].filter((t, i, arr) => t && arr.findIndex(x => isSameTrack(x, t)) === i).slice(0, 4);
    window.__scempyyLists = window.__scempyyLists || {};
    window.__scempyyLists['jump'] = jump;
    const ho = state.handoffData && state.handoffData.track ? `<div class="handoff-banner" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;margin-bottom:16px;border-radius:14px;background:rgba(167,139,250,.12);border:1px solid rgba(167,139,250,.35);"><div><small style="color:var(--accent,#c4b5fd);font-weight:700;letter-spacing:.06em;text-transform:uppercase;">CONTINUE FROM ${esc(state.handoffData.device || 'OTHER DEVICE')}</small><div style="font-weight:700;margin-top:2px;">${esc(state.handoffData.track.title)} · ${esc(state.handoffData.track.artist)}</div></div><button class="primary-button" data-handoff-resume style="flex-shrink:0;">${icon('play', 14)} Resume (${fmtTime(state.handoffData.pos || 0)})</button></div>` : '';
    const profBanner = state.userToken && (!state.userDob || !state.userGender) ? `<div class="handoff-banner" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;margin-bottom:16px;border-radius:14px;background:rgba(139,92,246,.16);border:1px solid rgba(196,181,253,.42);"><div><small style="color:#d8b4fe;font-weight:700;letter-spacing:.06em;text-transform:uppercase;">COMPLETE YOUR PROFILE</small><div style="font-weight:700;margin-top:2px;">Add your Date of Birth, Gender &amp; Vibe to unlock personalized mixes</div></div><button class="primary-button" data-overlay="ProfileSetup" style="flex-shrink:0;">Complete Now</button></div>` : '';
    const qpCards = [`<button class="quick-pick-card" data-open-liked><div class="qp-icon" style="background:linear-gradient(135deg,#4f46e5,#a78bfa);color:#fff;">${icon('heart', 20)}</div><span>Liked Songs</span></button>`];
    Object.keys(customPlaylists).slice(0, 3).forEach(pn => {
      const list = customPlaylists[pn] || [];
      const img = state.playlistCovers?.[pn] || thumbOf(list[0]);
      qpCards.push(`<button class="quick-pick-card" data-custom-pl="${esc(pn)}"><img src="${esc(img)}" alt=""><span>${esc(pn)}</span></button>`);
    });
    mixes.slice(0, Math.max(0, 4 - qpCards.length)).forEach(m => {
      qpCards.push(`<button class="quick-pick-card" data-mix="${mixes.indexOf(m)}"><img src="${esc(m.image)}" alt=""><span>${esc(m.title)}</span></button>`);
    });
    const quickPicksHtml = `<div class="quick-picks-grid">${qpCards.slice(0, 4).join('')}</div>`;
    return `<div class="welcome-row"><div><div class="eyebrow"><span class="status-dot"></span> YOUR MUSIC, YOUR SPACE</div><h1>Good to see you <span class="wave">✳</span></h1><p>A little heaven in every sound.</p></div><span class="date-label">${state.userName ? esc(state.userName.toUpperCase()) : 'MADE FOR YOUR MOMENT'}</span></div>${profBanner}${ho}${chips(['All', 'Music', 'Radio', 'Your library'], 'All')}${quickPicksHtml}<section class="hero"><img src="${images.concert}" alt="Crowd enjoying live music"><div class="hero-overlay"></div><div class="hero-content"><div class="hero-kicker">${icon('spark', 15)} THE SOUND OF YOUR DAY</div><h2>Find your<br><em>frequency.</em></h2><p>320kbps audio, live radios, synced lyrics &amp; multi-device party sync.</p><div class="hero-actions"><button class="primary-button" data-start-listening>${icon('play', 15)} Start listening</button><button class="hero-text-button" data-route="discover">Explore music ${icon('arrow', 16)}</button></div></div><div class="frequency-signature" aria-hidden="true">${[12, 20, 31, 17, 26, 38, 22, 13, 29, 18, 34, 11, 24, 15, 30, 19, 10, 26, 14, 22, 34, 16, 27, 12].map(h => `<i style="height:${h}px"></i>`).join('')}<span>SC / 001</span></div><span class="hero-side-label">CURATED FOR YOU / 001</span></section><section class="section-block">${sectionHeading('A LITTLE SOMETHING FOR YOU', 'Made for your vibe ✳')}${mixCards()}</section><div class="lower-grid"><section class="section-block"><div class="section-heading"><div><div class="section-kicker">BACK IN ROTATION</div><h2>Jump back in</h2></div><button class="see-all" data-overlay="History">Recently played ${icon('arrow', 16)}</button></div><div class="recent-grid">${jump.map((track, index) => `<button class="recent-item" data-play-list="jump" data-play-idx="${index}"><img src="${esc(thumbOf(track))}" alt=""><span><strong>${esc(track.title)}</strong><small>${esc(track.artist)}</small></span>${icon('play', 15)}</button>`).join('')}</div></section><section class="section-block radio-preview"><div class="section-heading"><div><div class="section-kicker">TUNE IN, ZONE OUT</div><h2>On the radio</h2></div><button class="see-all" data-route="radio">See all ${icon('arrow', 16)}</button></div><button class="radio-feature" data-route="radio"><div class="radio-art">${icon('radio', 26)}</div><span><strong>Radio for every mood</strong><small>${punjabiTracks.length || 336} Punjabi, DHH, Lo-Fi &amp; Maa stations</small></span>${icon('arrow', 18)}</button></section></div>`;
  };

  const title = (kicker, heading, description) => `<div class="page-title view-title"><div class="eyebrow"><span class="status-dot"></span>${kicker}</div><h1>${heading}</h1><p>${description}</p></div>`;

  const searchPage = () => `${title('FIND YOUR SOUND', 'Search', 'Search the local catalog & online YouTube/JioSaavn.')}<form id="search-form" class="search-field">${icon('search', 22)}<input type="search" id="search-input" value="${esc(state.search)}" placeholder="What do you want to listen to?"><button class="icon-button" type="button" data-clear-search aria-label="Clear search">${state.search ? icon('close', 18) : ''}</button></form><div class="search-results">${searchResultsHtml()}</div>`;

  const searchResultsHtml = () => {
    if (!state.search.trim()) {
      const recHtml = state.recentSearches.length ? `<section class="section-block"><div class="section-heading"><h2>Recent searches</h2><button class="see-all" data-clear-recent>Clear</button></div><div class="chips">${state.recentSearches.map((q, i) => `<button class="filter-chip" data-recent-q="${esc(q)}">${esc(q)} <span data-del-recent="${i}" style="margin-left:6px;opacity:.7;">✕</span></button>`).join('')}</div></section>` : '';
      return `${recHtml}<section class="section-block"><div class="section-heading"><h2>Trending searches</h2></div>${chips(['AP Dhillon', 'Karan Aujla', 'Seedhe Maut', 'Anuv Jain', 'Arjan Dhillon'], '')}</section><section class="section-block"><div class="section-heading"><h2>Browse your moods</h2></div>${mixCards()}</section>`;
    }
    const q = state.search.toLowerCase();
    const localMatches = [...baseTracks, ...punjabiTracks, ...maaTracks].filter(t => `${t.title} ${t.artist}`.toLowerCase().includes(q)).slice(0, 25);
    const merged = [...localMatches, ...searchResults.filter(r => !localMatches.some(l => l.yt && l.yt === r.yt))].slice(0, 40);
    const artHtml = artistResults.length ? `<div class="chips">${artistResults.slice(0, 6).map(a => `<button class="filter-chip" data-artist-open="${esc(a.name || a)}">${esc(a.name || a)}</button>`).join('')}</div>` : '';
    return `<section class="section-block"><div class="section-heading"><h2>Results for “${esc(state.search)}”</h2></div>${artHtml}${merged.length ? trackRows(merged, 'search') : `<div class="empty-state">${icon('search', 28)}<h3>Searching online...</h3><p>Press Enter or try another artist name.</p></div>`}</section>`;
  };

  const discoverPage = () => {
    const f = state.filter;
    let pool = baseTracks;
    if (f === 'DHH') pool = baseTracks.filter(t => (t.vibes || []).includes('dhh'));
    else if (f === 'Lo-Fi') pool = baseTracks.filter(t => (t.vibes || []).includes('lofi'));
    else if (f === 'Melodic') pool = baseTracks.filter(t => (t.vibes || []).includes('love'));
    else if (f === 'Acoustic') pool = baseTracks.filter(t => (t.vibes || []).includes('romantic'));
    else if (f === 'Viral') pool = baseTracks.filter(t => (t.vibes || []).includes('viral'));
    else if (f === 'Punjabi') pool = punjabiTracks;
    return `${title('SOMETHING NEW AWAITS', 'Discover your sound', `${baseTracks.length + punjabiTracks.length + maaTracks.length} curated tracks across every vibe.`)}${chips(['All', 'Punjabi', 'DHH', 'Lo-Fi', 'Melodic', 'Acoustic', 'Viral'])}${mixCards()}<section class="section-block">${sectionHeading('CATALOG', `${f === 'All' ? 'All Good Vibes' : f} (${pool.length})`)}${trackRows(pool.slice(0, 80), 'discover')}</section>`;
  };

  const libraryPage = () => {
    const plNames = Object.keys(customPlaylists);
    const pinned = state.pinnedPls.filter(n => plNames.includes(n));
    const orderedPls = [...pinned, ...plNames.filter(n => !pinned.includes(n))];
    const isOwner = state.userToken && (state.userName || '').toLowerCase() === 'rootscempyy';
    const ownerLbl = esc(state.userName || 'You');
    const f = state.libFilter || 'All';
    const artFor = (list, plName = '') => {
      if (plName && state.playlistCovers?.[plName]) return `<img src="${esc(state.playlistCovers[plName])}" alt="">`;
      if (list.length >= 4) return `<div class="lib-collage">${list.slice(0, 4).map(t => `<img src="${esc(thumbOf(t))}" alt="">`).join('')}</div>`;
      if (list.length >= 2) return `<div class="lib-collage-2">${list.slice(0, 2).map(t => `<img src="${esc(thumbOf(t))}" alt="">`).join('')}</div>`;
      if (list.length === 1) return `<img src="${esc(thumbOf(list[0]))}" alt="">`;
      return `<div style="width:100%;height:100%;display:grid;place-items:center;color:#9b95a8;">${icon('library', 22)}</div>`;
    };
    const ensureArtistFace = a => {
      if (!a || state.artistImages[a] !== undefined) return;
      state.artistImages[a] = '';
      const localMatch = [...baseTracks, ...punjabiTracks, ...maaTracks].find(t => (t.artist || '').toLowerCase().includes(a.toLowerCase()));
      if (localMatch) state.artistImages[a] = thumbOf(localMatch);
      fetch(`${API_BASE}/api/music/artist?name=${encodeURIComponent(a)}`, { signal: AbortSignal.timeout(5000) })
        .then(r => r.ok ? r.json() : null)
        .then(d => {
          const pic = d?.artist_image || d?.thumb || '';
          if (pic) {
            state.artistImages[a] = pic;
            try { localStorage.setItem('scempyy_artist_imgs', JSON.stringify(state.artistImages)); } catch {}
            if (state.route === 'library') render();
          }
        }).catch(() => {});
    };
    const rows = [];
    if (f === 'All' || f === 'Playlists') {
      rows.push(`<button class="lib-row" data-open-liked><div class="lib-art is-liked">${icon('heart', 24)}</div><div class="lib-meta"><strong>Liked Songs</strong><small><span class="lib-pin">📌</span> Playlist • ${state.liked.length} songs</small></div></button>`);
    }
    if ((f === 'All' || f === 'Offline') && state.offlineTracks.length) {
      rows.push(`<button class="lib-row" data-open-offline><div class="lib-art is-liked" style="background:linear-gradient(135deg,#0f766e,#14b8a6);">${icon('download', 24)}</div><div class="lib-meta"><strong>Offline Downloads</strong><small>Offline • ${state.offlineTracks.length} songs</small></div></button>`);
    }
    if (f === 'All' || f === 'Playlists') {
      if (isOwner) {
        const unlockedMap = getUnlockedMap();
        let plThumbs = {};
        try { plThumbs = JSON.parse(localStorage.getItem('scempyy_pl_thumbs') || '{}'); } catch {}
        PRIVATE_PLS.forEach((p, pi) => {
          const cached = unlockedMap[p] || plThumbs[p] || [];
          const fallbackPool = (p === 'dhhontop' ? baseTracks : punjabiTracks);
          const artList = cached.length ? cached : fallbackPool.slice(pi * 4, pi * 4 + 4);
          rows.push(`<button class="lib-row" data-unlock-pl="${p}"><div class="lib-art">${artFor(artList, p)}</div><div class="lib-meta"><strong>${esc(p)}</strong><small><span class="lib-pin">📌</span> Private Playlist • rootscempyy</small></div></button>`);
        });
      }
      orderedPls.forEach(n => {
        const list = customPlaylists[n] || [];
        rows.push(`<button class="lib-row" data-custom-pl="${esc(n)}"><div class="lib-art">${artFor(list, n)}</div><div class="lib-meta"><strong>${esc(n)}</strong><small>${pinned.includes(n) ? '<span class="lib-pin">📌</span> ' : ''}Playlist • ${ownerLbl} (${list.length})</small></div></button>`);
      });
    }
    if (f === 'All' || f === 'Artists') {
      state.followedArtists.forEach(a => {
        ensureArtistFace(a);
        const face = state.artistImages[a];
        const art = face ? `<img src="${esc(face)}" alt="${esc(a)}">` : icon('spark', 22);
        rows.push(`<button class="lib-row" data-artist-open="${esc(a)}"><div class="lib-art is-artist">${art}</div><div class="lib-meta"><strong>${esc(a)}</strong><small>Artist • Following</small></div></button>`);
      });
    }
    const filterHtml = `<div class="chips" style="margin-bottom:6px;">${['All', 'Playlists', 'Artists', 'Offline'].map(c => `<button class="filter-chip ${f === c ? 'is-selected' : ''}" data-lib-filter="${c}">${c}</button>`).join('')}</div>`;
    return `<div class="lib-head"><h1>Your Library</h1><div class="lib-head-actions"><button class="icon-button" data-route="search" aria-label="Search">${icon('search', 20)}</button><button class="icon-button" data-create-pl aria-label="New Playlist">${icon('plus', 22)}</button><button class="secondary-button" data-import-pl style="padding:6px 10px;font-size:11px;">Import</button></div></div>${filterHtml}<div class="lib-bar"><span>⇅ Recents</span><div style="display:flex;gap:8px;align-items:center;"><button class="secondary-button" data-overlay="Queue" style="padding:4px 9px;font-size:11px;">Queue (${state.queue.length})</button><button class="secondary-button" data-overlay="History" style="padding:4px 9px;font-size:11px;">History</button><button class="icon-button" data-lib-view title="Toggle Grid/List">${state.libGrid ? '☰' : '⊞'}</button></div></div><div class="${state.libGrid ? 'lib-grid' : 'lib-list'}">${rows.join('') || '<p class="quick-note">Nothing here yet — tap + to create a playlist.</p>'}</div>`;
  };

  const radioPage = () => `${title('LIVE STATIONS', 'DJ Radio Stations', 'Non-stop curated mixes with crossfade.')}<div class="station-grid">${stations.map((s, i) => `<button class="station" data-station="${i}">${icon('radio', 28)}<strong>${esc(s.title)}</strong><small>${esc(s.desc)}</small></button>`).join('')}</div>`;

  const playlistPage = () => {
    const isCloud = state.mix.tag === 'CLOUD';
    const isArtist = state.mix.tag === 'ARTIST';
    const isFollowed = isArtist && state.followedArtists.some(a => a.toLowerCase() === (state.mix.title || '').toLowerCase());
    const isPinned = state.pinnedPls.includes(state.mix.title);
    const q = (state.plSearch || '').trim().toLowerCase();
    let list = state.mixTracks.slice(0, 500);
    if (q) list = list.filter(t => `${t.title} ${t.artist}`.toLowerCase().includes(q));
    if (state.plSort === 'title') list = list.slice().sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    else if (state.plSort === 'artist') list = list.slice().sort((a, b) => (a.artist || '').localeCompare(b.artist || ''));
    else if (state.plSort === 'dur') list = list.slice().sort((a, b) => (a.dur || 0) - (b.dur || 0));
    const totalSec = state.mixTracks.reduce((acc, t) => acc + Number(t.dur || t.duration || 0), 0);
    const totalHrs = (totalSec / 3600).toFixed(1);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const durText = totalSec > 0 ? `${totalHrs} hrs (${hrs > 0 ? `${hrs} hr ${mins} min` : `${Math.max(1, mins)} min`})` : '';
    const subParts = [state.mix.subtitle, `${state.mixTracks.length} songs`, durText].filter(Boolean);
    const subLine = subParts.join(' · ');
    const customCov = state.playlistCovers?.[state.mix.title];
    const covBanner = customCov ? `<img src="${esc(customCov)}" alt="" style="width:72px;height:72px;border-radius:10px;object-fit:cover;margin-bottom:10px;">` : '';
    return `${covBanner}${title(state.mix.tag || 'PLAYLIST', state.mix.title, subLine)}<div style="display:flex;gap:10px;margin-bottom:14px;flex-wrap:wrap;align-items:center;"><button class="primary-button" data-play-list="mix" data-play-idx="0">${icon('play', 15)} Play All</button><button class="secondary-button" data-shuffle-play-mix>Shuffle Play</button>${isArtist ? `<button class="secondary-button" data-follow-artist="${esc(state.mix.title)}">${isFollowed ? 'Following ✓' : '+ Follow'}</button>` : ''}<button class="secondary-button" data-blend-pl="${esc(state.mix.title)}">Blend / Share</button>${isCloud ? `<label class="secondary-button" style="cursor:pointer;">Change Cover <input type="file" id="pl-cover-inp" accept="image/*" hidden></label><button class="secondary-button" data-pin-pl="${esc(state.mix.title)}">${isPinned ? '📌 Unpin' : '📌 Pin'}</button><button class="secondary-button" data-ren-pl="${esc(state.mix.title)}">Rename</button><button class="secondary-button" data-del-pl="${esc(state.mix.title)}" style="color:#ff86a8;">Delete</button>` : ''}</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:16px;"><input id="pl-filter-inp" class="auth-input" style="max-width:260px;" value="${esc(state.plSearch)}" placeholder="Filter songs in playlist..."><div class="chips" style="margin:0;">${[['default', 'Default'], ['title', 'Title'], ['artist', 'Artist'], ['dur', 'Duration']].map(([k, lbl]) => `<button class="filter-chip ${state.plSort === k ? 'is-selected' : ''}" data-pl-sort="${k}">${lbl}</button>`).join('')}</div></div>${trackRows(list, 'mix')}`;
  };

  const partyPage = () => `<div class="party-screen"><div class="party-heading"><div><div class="eyebrow"><span class="status-dot"></span> STEREOHEAVEN PARTY AUX</div><h1>Party Aux DJ</h1><p>Host or join a live multi-device party room with queue voting &amp; sync.</p></div><span class="party-live"><span></span> LIVE SYNC</span></div><div style="display:flex;gap:12px;flex-wrap:wrap;margin:20px 0;"><a class="primary-button" href="/music/party/index.html" style="text-decoration:none;">Open Full Party Aux DJ ↗</a><button class="secondary-button" data-overlay="Party Room">Quick Room Sync</button><button class="secondary-button" data-overlay="Studio Tools">Studio FX &amp; EQ</button></div><div class="dj-console mobile-dj"><div class="deck-grid">${[state.current, state.queue[0] || baseTracks[1] || state.current, baseTracks[2] || state.current, baseTracks[3] || state.current].map((track, index) => `<div class="deck"><div class="section-kicker">DECK ${String.fromCharCode(65 + index)} · ${index === 0 ? 'NOW PLAYING' : 'UP NEXT'}</div><img src="${esc(thumbOf(track))}" alt=""><strong>${esc(track.title)}</strong><small>${esc(track.artist)}</small><button class="deck-play" data-play-direct="${index}">${icon('play', 18)}</button></div>`).join('')}</div><div class="dj-buttons"><button data-play-toggle>${state.playing ? 'Pause' : 'Play'}</button><button data-next>Skip (Crossfade)</button><button data-overlay="Studio Tools">Effects &amp; EQ</button><button data-overlay="Queue">Queue (${state.queue.length})</button></div></div></div>`;

  const nav = () => `<nav class="mobile-nav">${routeLink('home', 'Home', 'home', state.route === 'home')}${routeLink('search', 'Search', 'search', state.route === 'search')}${routeLink('library', 'Library', 'library', state.route === 'library')}<a href="/music/party/index.html" class="${state.route === 'party' ? 'active' : ''}">${icon('party')}<span>Party</span></a></nav>`;

  const getActiveLyric = () => {
    if (!state.lyrics.length) return { idx: -1, text: '', words: [], wordIdx: -1, word: '' };
    const t = state.curTime + state.lyricsOffset;
    let idx = -1;
    for (let i = 0; i < state.lyrics.length; i++) {
      const l = state.lyrics[i];
      if (l.time != null && t >= l.time && (!state.lyrics[i + 1] || state.lyrics[i + 1].time == null || t < state.lyrics[i + 1].time)) { idx = i; break; }
    }
    if (idx < 0) return { idx: -1, text: '', words: [], wordIdx: -1, word: '' };
    const cur = state.lyrics[idx];
    const words = String(cur.text || '').trim().split(/\s+/).filter(Boolean);
    let wordIdx = 0;
    if (words.length > 1 && cur.time != null) {
      const nextTime = (state.lyrics[idx + 1] && state.lyrics[idx + 1].time != null) ? state.lyrics[idx + 1].time : (cur.time + 3.5);
      const span = Math.max(0.4, nextTime - cur.time);
      const frac = Math.max(0, Math.min(0.999, (t - cur.time) / span));
      wordIdx = Math.floor(frac * words.length);
    }
    return { idx, text: cur.text, words, wordIdx, word: words[wordIdx] || cur.text };
  };

  const player = () => {
    if (!state.current) return '';
    const pct = state.durTime > 0 ? Math.min(100, (state.curTime / state.durTime) * 100) : 0;
    const shufTitle = ['Shuffle: OFF', 'Shuffle: Playlist', 'Shuffle: Taste Mix'][state.shuffleMode];
    const repTitle = ['Repeat: OFF', 'Repeat: All', 'Repeat: One'][state.repeatMode];
    return `<div class="player"><button class="player-track" data-overlay="Now Playing"><img src="${esc(thumbOf(state.current))}" alt=""><span><strong>${esc(state.current.title)}</strong><small>${esc(state.current.artist)}</small></span></button><button class="icon-button mobile-only-dev" data-overlay="Studio Tools" title="Devices & Audio" aria-label="Audio devices & Studio" style="display:none">${icon('studio', 18)}</button><button class="icon-button player-like ${isLiked(state.current) ? 'is-liked' : ''}" data-like-current aria-label="Like current song">${icon('heart', 19)}</button><div class="player-center"><div class="player-controls"><button class="icon-button ${state.shuffleMode ? 'ctrl-active' : ''}" data-shuffle title="${shufTitle}">${icon('shuffle', 18)}${state.shuffleMode === 2 ? '<sup>T</sup>' : ''}</button><button class="icon-button" data-seek-delta="-10" title="Rewind 10s">${icon('rw', 17)}</button><button class="icon-button" data-previous aria-label="Previous">${icon('previous', 19)}</button><button class="play-button" data-play-toggle aria-label="Play or pause">${icon(state.playing ? 'pause' : 'play', 18)}</button><button class="icon-button" data-next aria-label="Next">${icon('next', 19)}</button><button class="icon-button" data-seek-delta="10" title="Forward 10s">${icon('fw', 17)}</button><button class="icon-button ${state.repeatMode ? 'ctrl-active' : ''}" data-repeat title="${repTitle}">${icon('repeat', 18)}${state.repeatMode === 2 ? '<sup>1</sup>' : ''}</button></div><div class="progress"><span id="p-cur">${fmtTime(state.curTime)}</span><input id="p-seek" type="range" min="0" max="1000" value="${Math.round(pct * 10)}" aria-label="Track progress"><span id="p-dur">${fmtTime(state.durTime)}</span></div></div><div class="player-extra"><button class="icon-button" data-overlay="Lyrics" title="Synced Lyrics">♫</button><button class="icon-button" data-overlay="Studio Tools" title="Studio Tools">${icon('studio', 19)}</button><button class="icon-button" data-overlay="Queue" title="Queue (${state.queue.length})">${icon('queue', 19)}</button><button class="icon-button" data-download-current title="Save MP3">${icon('download', 18)}</button><button class="icon-button" data-mute title="Mute (M)">${icon(state.muted ? 'mute' : 'vol', 18)}</button><input id="p-vol" type="range" min="0" max="100" value="${state.muted ? 0 : state.volume}" aria-label="Volume"></div><button class="mobile-play" data-play-toggle aria-label="Play or pause">${icon(state.playing ? 'pause' : 'play', 21)}</button><div class="mob-mini-prog"><i id="mob-prog-bar" style="width:${pct}%"></i></div></div>`;
  };

  const studioBody = () => {
    const t = state.studioTab;
    if (t === 0) return `
      <div class="studio-ctrl-grid">
        <div class="studio-ctrl"><label>Bass Boost <span>+${state.bassGain}dB</span></label><input type="range" min="0" max="15" value="${state.bassGain}" data-set="bassGain"></div>
        <div class="studio-ctrl"><label>Crossfade <span>${state.crossfadeSec}s</span></label><input type="range" min="0" max="8" value="${state.crossfadeSec}" data-set="crossfadeSec"></div>
        <div class="studio-ctrl"><label>Echo / Reverb <span>${state.echoMix}%</span></label><input type="range" min="0" max="60" value="${state.echoMix}" data-set="echoMix"></div>
        <div class="studio-ctrl"><label>Playback Speed <span>${state.speed}x</span></label><input type="range" min="0.75" max="1.5" step="0.05" value="${state.speed}" data-set="speed"></div>
        <div class="studio-ctrl"><label>EQ Presets</label><div class="chips" style="margin:6px 0 0">${['Flat', 'Bass Beast', 'Vocal', 'Night'].map(p => `<button class="filter-chip ${state.eqPreset === p ? 'is-selected' : ''}" data-eq-preset="${p}">${p}</button>`).join('')}</div></div>
        <div class="studio-ctrl"><label>5-Band EQ (60 / 230 / 910 / 4k / 14k)</label><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:6px;">${state.eqGains.map((g, i) => `<input type="range" min="-12" max="12" value="${g}" data-eq-band="${i}">`).join('')}</div></div>
      </div>`;
    if (t === 1) {
      const sharePool = [...baseTracks, ...punjabiTracks].slice(0, 60);
      return `
      <div class="studio-list">
        <button data-toggle="pan8D"><span><strong>8D Spatial Auto-Pan</strong><small>${state.pan8D ? 'ON · Orbiting Stereo' : 'OFF'}</small></span><span>${state.pan8D ? 'ON' : 'OFF'}</span></button>
        <button data-toggle="leftOn"><span><strong>Left Speaker (L)</strong><small>${state.leftOn ? 'Active' : 'Muted'}</small></span><span>${state.leftOn ? 'ON' : 'MUTED'}</span></button>
        <button data-toggle="rightOn"><span><strong>Right Speaker (R)</strong><small>${state.rightOn ? 'Active' : 'Muted'}</small></span><span>${state.rightOn ? 'ON' : 'MUTED'}</span></button>
        <button data-toggle="monoAudio"><span><strong>Mono Audio Downmix</strong><small>${state.monoAudio ? 'ON · Combined L+R for 1 earbud' : 'OFF · Stereo'}</small></span><span>${state.monoAudio ? 'ON' : 'OFF'}</span></button>
      </div>
      <div class="studio-ctrl" style="margin-top:10px;"><label>Split Dual-Song Track <span>${state.splitDualOn ? 'Playing' : 'Stopped'}</span></label><select id="split-track-sel" class="auth-input" style="margin-bottom:8px;">${sharePool.map((x, i) => `<option value="${i}" ${i === state.splitTrackIdx ? 'selected' : ''}>${esc(x.title)} — ${esc(x.artist)}</option>`).join('')}</select><div style="display:flex;gap:8px;align-items:center;"><button class="primary-button" data-split-toggle>${state.splitDualOn ? 'Stop Split' : 'Play Split'}</button><button class="secondary-button" data-split-next>Next Split</button><input type="range" min="0" max="100" value="${state.splitVol}" data-set="splitVol" style="flex:1;"></div></div>
      <div class="studio-list" style="margin-top:8px;"><button data-scan-sinks><span><strong>Scan Audio Output Devices</strong><small>${state.splitDevices.length ? `${state.splitDevices.length} output(s) detected` : 'Route to Bluetooth / Wired (Chromium)'}</small></span>${icon('arrow', 18)}</button></div>
      ${state.splitDevices.length ? `<div class="chips" style="margin-top:10px;">${state.splitDevices.map(d => `<button class="filter-chip" data-sink-id="${esc(d.deviceId)}">${esc(d.label || 'Audio Output')}</button>`).join('')}</div>` : ''}`;
    }
    if (t === 2) return `
      <div class="studio-list">
        <div class="studio-ctrl" style="grid-column:1/-1;"><label>Audio Quality <span>${state.audioQuality}</span></label><div class="chips" style="margin:6px 0 0;">${[['96kbps', 'Data Saver (96k)'], ['160kbps', 'Normal (160k)'], ['320kbps', 'Extreme (320k)']].map(([q, lbl]) => `<button class="filter-chip ${state.audioQuality === q ? 'is-selected' : ''}" data-quality="${q}">${lbl}</button>`).join('')}</div></div>
        <button data-toggle="normalizeOn"><span><strong>Normalize Volume</strong><small>${state.normalizeOn ? 'ON · Consistent loudness boost' : 'OFF · Raw source gain'}</small></span><span>${state.normalizeOn ? 'ON' : 'OFF'}</span></button>
        <button data-toggle="gaplessOn"><span><strong>Gapless Playback</strong><small>${state.gaplessOn ? 'ON · Trim trailing silence' : 'OFF'}</small></span><span>${state.gaplessOn ? 'ON' : 'OFF'}</span></button>
        <button data-shuffle><span><strong>Shuffle Mode</strong><small>${['OFF', 'Playlist Shuffle', 'Taste Mix (Playlist + Suggested)'][state.shuffleMode]}</small></span><span>Cycle</span></button>
        <button data-toggle="sbEnabled"><span><strong>SponsorBlock Skip</strong><small>${state.sbEnabled ? 'ON · Auto-skip intros/outros' : 'OFF'}</small></span><span>${state.sbEnabled ? 'ON' : 'OFF'}</span></button>
        <button data-server-autovibe><span><strong>Server Auto-Vibe Queue</strong><small>Load AI-curated queue for current vibe</small></span>${icon('arrow', 18)}</button>
        <button data-ai-dj-prompt><span><strong>Roborabbit AI DJ</strong><small>${esc(state.aiDjReply || 'Generate a custom mood queue')}</small></span>${icon('arrow', 18)}</button>
        <button data-overlay="SleepTimer"><span><strong>Sleep Timer</strong><small>${state.sleepEndOfTrack ? 'End of current track' : state.sleepEndAt ? `Ends in ${Math.max(1, Math.ceil((state.sleepEndAt - Date.now()) / 60000))}m` : 'OFF'}</small></span>${icon('arrow', 18)}</button>
        <button data-ab-cycle><span><strong>A-B Drop Loop</strong><small>${state.abLoop.a == null ? 'Tap to set Point A' : state.abLoop.b == null ? `A: ${fmtTime(state.abLoop.a)} · Tap for B` : `Looping ${fmtTime(state.abLoop.a)} → ${fmtTime(state.abLoop.b)}`}</small></span><span>A-B</span></button>
      </div>`;
    if (t === 3) return `
      <div class="studio-ctrl" style="margin-top:12px;"><label>Live Beat Visualizer <span>${state.bpm ? `${state.bpm} BPM` : '-- BPM'}</span></label><canvas id="beat-canvas" width="420" height="54" style="width:100%;height:54px;border-radius:6px;background:#0e0e12;"></canvas></div>
      <div class="studio-list">
        <button data-vfx-cycle><span><strong>VFX Mode</strong><small>Current: ${state.vfxMode}</small></span><span>Cycle</span></button>
        <button data-toggle="zenMode"><span><strong>Zen Cinema Mode</strong><small>${state.zenMode ? 'Active' : 'OFF'}</small></span><span>${state.zenMode ? 'ON' : 'OFF'}</span></button>
      </div>`;
    return `
      <div class="studio-ctrl" style="margin-top:12px;"><label>DJ Crossfader (Deck A ↔ Split Deck) <span>${state.djFader}%</span></label><input type="range" min="0" max="100" value="${state.djFader}" data-set="djFader"></div>
      <div class="chips" style="margin:10px 0 6px;">
        <button class="filter-chip" data-sfx="airhorn">Airhorn</button>
        <button class="filter-chip" data-sfx="drop">808 Drop</button>
        <button class="filter-chip" data-sfx="laser">Laser</button>
        <button class="filter-chip" data-sfx="riser">Riser</button>
      </div>
      <div class="studio-list">
        <button data-overlay="Party Room"><span><strong>Party Room &amp; Remote Sync</strong><small>${state.partyRoomCode ? `Room: ${state.partyRoomCode}` : 'Host or join a live room'}</small></span>${icon('arrow', 18)}</button>
        <button data-cue-set><span><strong>Set Hot Cue</strong><small>${state.cuePoint != null ? `Cue @ ${fmtTime(state.cuePoint)}` : 'Mark drop position'}</small></span><span>Set</span></button>
        <button data-cue-jump><span><strong>Jump to Cue</strong><small>Instant drop return</small></span><span>Jump</span></button>
      </div>`;
  };

  const overlay = () => {
    const close = `<button class="icon-button circle" data-close-overlay aria-label="Close">${icon('close', 20)}</button>`;
    if (state.overlay === 'ImportReport' && state.importReport) {
      const rep = state.importReport;
      const sk = rep.skipped || [];
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Import Summary"><div class="sheet-head"><div><div class="section-kicker">PLAYLIST IMPORT</div><h2>${esc(rep.name)}</h2></div>${close}</div><p class="sheet-description" style="margin-bottom:12px;">Imported <strong>${rep.imported}</strong>${rep.total > rep.imported ? ` of <strong>${rep.total}</strong>` : ''} tracks in original order.</p>${rep.warning ? `<p style="padding:10px 12px;border-radius:10px;background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.35);color:#fde68a;font-size:12px;margin-bottom:12px;">${esc(rep.warning)}</p>` : ''}${sk.length ? `<div class="section-kicker" style="margin-bottom:8px;">SKIPPED SONGS (${sk.length})</div><div class="studio-list" style="max-height:42vh;overflow-y:auto;">${sk.map(s => `<button type="button"><span><strong>${esc(s.title)}</strong><small style="color:#ff86a8;">${esc(s.reason)}</small></span></button>`).join('')}</div>` : ''}<button type="button" class="primary-button" data-close-overlay style="width:100%;margin-top:14px;">Got it</button></section></div>`;
    }
    if (state.overlay === 'UnlockPlaylist') {
      const up = state.unlockPl || { name: '', showPw: false, busy: false, error: '' };
      const isRoot = state.userToken && (state.userName || '').toLowerCase() === 'rootscempyy';
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Unlock Playlist"><div class="sheet-head"><div><div class="section-kicker">PROTECTED PLAYLIST</div><h2>🔒 ${esc(up.name)}</h2></div>${close}</div>${isRoot ? `<p class="sheet-description">Enter the playlist password for <strong>${esc(up.name)}</strong>.</p><form id="unlock-pl-form" style="display:flex;flex-direction:column;gap:10px;margin-top:12px;"><div class="pw-wrap"><input id="unlock-pl-pw" class="auth-input" type="${up.showPw ? 'text' : 'password'}" placeholder="Playlist password" autocomplete="off"><button type="button" class="pw-eye" data-toggle-unlock-pw>${up.showPw ? 'Hide' : 'Show'}</button></div>${up.error ? `<p style="color:#ff86a8;font-size:12px;margin:0;">${esc(up.error)}</p>` : ''}<button type="submit" class="primary-button" ${up.busy ? 'disabled' : ''}>${up.busy ? 'Unlocking...' : 'Unlock Playlist'}</button></form>` : `<p class="sheet-description" style="margin:8px 0 14px;">Private playlists belong to <strong>rootscempyy</strong>.${state.userToken && state.userName ? ` Currently signed in as <strong>${esc(state.userName)}</strong>.` : ''} Sign in as <code>rootscempyy</code> to enter the playlist password.</p><div style="display:flex;gap:8px;flex-wrap:wrap;">${state.userToken ? `<button class="primary-button" data-logout>Switch Account</button>` : `<button class="primary-button" data-overlay="Account">Sign In as rootscempyy</button>`}</div>`}</section></div>`;
    }
    if (state.overlay === 'SongOptions' && state.songMenuTrack) {
      const t = state.songMenuTrack;
      const isOff = state.offlineTracks.some(x => isSameTrack(x, t));
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Song Options"><div class="sheet-head"><div><div class="section-kicker">${esc(t.artist)}</div><h2>${esc(t.title)}</h2></div>${close}</div><div class="studio-list"><button data-song-act="play"><span><strong>Play Now</strong><small>Start playing immediately</small></span>${icon('play', 18)}</button><button data-song-act="playnext"><span><strong>Play Next</strong><small>Insert at top of queue</small></span>${icon('next', 18)}</button><button data-song-act="queue"><span><strong>Add to Queue</strong><small>Append to Up Next</small></span>${icon('plus', 18)}</button><button data-song-act="radio"><span><strong>Start Song Radio</strong><small>Play similar vibe &amp; artist tracks</small></span>${icon('radio', 18)}</button><button data-song-act="playlist"><span><strong>Add to Playlist</strong><small>Save to a custom playlist</small></span>${icon('library', 18)}</button><button data-song-act="like"><span><strong>${isLiked(t) ? 'Remove from Liked' : 'Like Song'}</strong><small>${state.userToken ? 'Syncs to your account' : 'Saved locally'}</small></span>${icon('heart', 18)}</button><button data-song-act="artist"><span><strong>Go to Artist</strong><small>${esc(t.artist)}</small></span>${icon('arrow', 18)}</button><button data-song-act="share"><span><strong>Share Track Link</strong><small>Copy or share direct STEREOHEAVEN link</small></span><span>↗</span></button><button data-song-act="offline"><span><strong>${isOff ? 'Saved Offline ✓' : 'Save Offline in App'}</strong><small>${isOff ? 'Available without internet' : 'Cache audio for offline playback'}</small></span>${icon('download', 18)}</button><button data-song-act="download"><span><strong>Download MP3</strong><small>Export file to device</small></span>${icon('download', 18)}</button><button data-song-act="copy"><span><strong>Copy Song Info</strong><small>Copy title &amp; artist</small></span><span>⎘</span></button><button data-song-act="snooze"><span><strong>Snooze for 30 Days</strong><small>Hide from Auto-Mix suggestions</small></span><span>💤</span></button></div></section></div>`;
    }
    if (state.overlay === 'History') {
      const hist = state.history.slice().reverse().slice(0, 50);
      window.__scempyyLists = window.__scempyyLists || {};
      window.__scempyyLists['history'] = hist;
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Recently Played"><div class="sheet-head"><div><div class="section-kicker">LISTENING HISTORY</div><h2>Recently Played (${state.history.length})</h2></div>${close}</div>${hist.length ? `<div style="margin-bottom:12px;"><button class="secondary-button" data-clear-history>Clear History</button></div>${trackRows(hist, 'history')}` : '<p class="quick-note">No listening history yet — play any track to build your history.</p>'}</section></div>`;
    }
    if (state.overlay === 'SleepTimer') {
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Sleep Timer"><div class="sheet-head"><div><div class="section-kicker">AUTO STOP</div><h2>Sleep Timer</h2></div>${close}</div><p class="sheet-description">${state.sleepEndOfTrack ? 'Stops after the current track finishes.' : state.sleepEndAt ? `Timer active: ${Math.max(1, Math.ceil((state.sleepEndAt - Date.now()) / 60000))} min remaining` : 'Choose when playback should stop automatically.'}</p><div class="studio-list"><button data-sleep-eot><span><strong>End of Current Track</strong><small>Stop right after this song</small></span><span>${state.sleepEndOfTrack ? 'ACTIVE' : 'Set'}</span></button>${[5, 15, 30, 45, 60].map(m => `<button data-sleep-min="${m}"><span><strong>${m} Minutes</strong></span><span>Set</span></button>`).join('')}<button data-sleep-min="0" style="color:#ff86a8;"><span><strong>Turn Off Timer</strong></span><span>Off</span></button></div></section></div>`;
    }
    if (state.overlay === 'Shortcuts') {
      const rows = [['Space', 'Play / Pause'], ['S', 'Cycle Shuffle (OFF / Playlist / Taste)'], ['M', 'Mute / Unmute'], ['L', 'Like / Unlike Current Track'], ['Q', 'Open / Close Queue'], ['Shift + → / ←', 'Next / Previous Track'], ['Cmd / Ctrl + K', 'Jump to Search'], ['?', 'Show Keyboard Shortcuts'], ['Esc', 'Close Active Modal']];
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Keyboard Shortcuts"><div class="sheet-head"><div><div class="section-kicker">DESKTOP CONTROLS</div><h2>Keyboard Shortcuts</h2></div>${close}</div><div class="studio-list">${rows.map(([k, d]) => `<button type="button"><span><strong>${esc(d)}</strong></span><kbd style="background:#23222b;padding:4px 8px;border-radius:6px;font-size:11px;color:#c1aaff;">${esc(k)}</kbd></button>`).join('')}</div></section></div>`;
    }
    if (state.overlay === 'AddToPlaylist' && state.pendingAddTrack) {
      const baseNames = mixes.map(m => m.title).filter(n => !customPlaylists[n]);
      const plNames = [...Object.keys(customPlaylists), ...baseNames];
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Add to Playlist"><div class="sheet-head"><div><div class="section-kicker">${esc(state.pendingAddTrack.title)}</div><h2>Add to Playlist</h2></div>${close}</div>${plNames.length ? `<div class="studio-list">${plNames.map(n => { const cnt = (customPlaylists[n] || []).length; return `<button data-add-to-pl="${esc(n)}"><span><strong>${esc(n)}</strong><small>${cnt ? `${cnt} songs` : 'Curated Playlist'}</small></span>${icon('plus', 18)}</button>`; }).join('')}</div>` : '<p class="quick-note">No playlists yet.</p>'}<div style="margin-top:14px;"><button class="primary-button" data-create-pl>+ Create New Playlist</button></div></section></div>`;
    }
    if (state.overlay === 'Now Playing') {
      if (!state.current) return '';
      const pct = state.durTime > 0 ? Math.min(100, (state.curTime / state.durTime) * 100) : 0;
      const artUrl = thumbOf(state.current);
      const cropStyle = /hqdefault\.jpg/.test(artUrl) ? 'transform:scale(1.34);' : '';
      const lyr = getActiveLyric();
      const srcName = state.mix?.title ? state.mix.title : (state.playSourceLabel || (state.route === 'search' ? 'Search' : 'STEREOHEAVEN'));
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet now-playing" role="dialog" aria-modal="true" aria-label="Now Playing"><div class="sheet-head"><div><div class="section-kicker">PLAYING FROM · ${esc(srcName.toUpperCase())}</div></div><div style="display:flex;gap:6px;align-items:center;"><button class="icon-button circle" data-more-current aria-label="More track options">${icon('more', 19)}</button>${close}</div></div><div class="np-art-wrap"><img class="now-art" src="${esc(artUrl)}" alt="" style="${cropStyle}"></div><button type="button" id="np-live-lyric" data-overlay="Lyrics" style="margin:14px 0 0;padding:8px 12px;border-radius:12px;border:1px solid #352c47;background:rgba(139,92,246,0.12);color:#e4d9ff;font-size:13px;font-weight:600;text-align:left;cursor:pointer;min-height:42px;display:flex;align-items:center;justify-content:space-between;gap:10px;"><span id="np-word-chip" style="font-size:15px;font-weight:800;color:#fff;background:rgba(167,139,250,0.22);padding:3px 9px;border-radius:8px;flex-shrink:0;text-shadow:0 0 10px rgba(185,160,255,0.7);">${esc(lyr.word || '♪')}</span><span id="np-lyric-txt" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;color:#c7b8e6;font-size:12px;">${esc(lyr.text || (state.lyrics.length ? state.lyrics[0].text : 'Tap for synced lyrics'))}</span><span style="font-size:10px;color:#a79ab9;flex-shrink:0;">LYRICS ↗</span></button><div class="now-title"><div><h2>${esc(state.current.title)}</h2><button type="button" class="np-artist-btn" data-artist-open="${esc(state.current.artist)}" style="background:none;border:0;color:#aaa;padding:0;margin:5px 0;text-align:left;cursor:pointer;">${esc(state.current.artist)}</button></div><button class="icon-button ${isLiked(state.current) ? 'is-liked' : ''}" data-like-current aria-label="Like track">${icon('heart', 25)}</button></div><div class="progress now-progress"><span id="m-cur">${fmtTime(state.curTime)}</span><input id="m-seek" type="range" min="0" max="1000" value="${Math.round(pct * 10)}" aria-label="Track progress"><span id="m-dur">${fmtTime(state.durTime)}</span></div><div class="now-controls"><button class="icon-button ${state.shuffleMode ? 'ctrl-active' : ''}" data-shuffle aria-label="Shuffle">${icon('shuffle')}${state.shuffleMode === 2 ? '<sup>T</sup>' : ''}</button><button class="icon-button" data-previous aria-label="Previous">${icon('previous')}</button><button class="play-button" data-play-toggle aria-label="Play or pause">${icon(state.playing ? 'pause' : 'play', 24)}</button><button class="icon-button" data-next aria-label="Next">${icon('next')}</button><button class="icon-button ${state.repeatMode ? 'ctrl-active' : ''}" data-repeat aria-label="Repeat">${icon('repeat')}${state.repeatMode === 2 ? '<sup>1</sup>' : ''}</button></div><div class="sheet-links"><button data-overlay="Lyrics">♫<span>Lyrics</span></button><button data-overlay="Queue">${icon('queue')}<span>Queue</span></button><button data-overlay="SleepTimer">⏱<span>Sleep</span></button><button data-overlay="Studio Tools">${icon('studio')}<span>Studio</span></button><button data-share-current>↗<span>Share</span></button></div><p class="quick-note">${esc(state.sourceStatus || '320kbps Audio Engine')}</p></section></div>`;
    }
    if (state.overlay === 'Queue') {
      const anchor = getQueueAnchor();
      const pq = getAutoMixCandidates();
      window.__scempyyPostQueue = pq;
      const nextFromPool = getNextFromPool().slice(0, 8);
      window.__scempyyNextPool = nextFromPool;
      const fromName = state.mix?.title || (state.route === 'library' ? 'Liked Songs' : 'Current Mix');
      const nextFromHtml = nextFromPool.length ? `<div style="margin-top:16px;border-top:1px solid #26252e;padding-top:14px;"><div class="section-kicker" style="margin-bottom:8px;">NEXT FROM · ${esc(fromName.toUpperCase())}</div><div class="studio-list">${nextFromPool.map((t, i) => `<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:#16161c;border:1px solid #24232c;border-radius:8px;"><img src="${esc(thumbOf(t))}" alt="" style="width:36px;height:36px;border-radius:4px;object-fit:cover;flex-shrink:0;"><button data-nextpool-play="${i}" style="flex:1;text-align:left;background:none;border:0;color:inherit;cursor:pointer;padding:0;min-width:0;"><strong style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(t.title)}</strong><small style="color:#96919c;">${esc(t.artist)}</small></button></div>`).join('')}</div></div>` : '';
      const pqHtml = `<div style="margin-top:18px;border-top:1px solid #26252e;padding-top:14px;"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;"><div style="min-width:0;"><div class="section-kicker">POST-QUEUE SUGGESTIONS</div><small style="color:#96919c;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Based on ${esc(anchor?.title || 'Current Track')} · ${esc(anchor?.artist || '')}</small></div><button class="secondary-button" data-pq-refresh style="padding:6px 12px;font-size:11px;border-radius:999px;flex-shrink:0;">↻ Refresh</button></div>${state.postQueueLoading && !pq.length ? '<p class="quick-note">Finding similar tracks...</p>' : pq.length ? `<div class="studio-list" style="gap:8px;">${pq.map((t, i) => `<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;background:#17161e;border:1px solid #262431;border-radius:10px;"><img src="${esc(thumbOf(t))}" alt="" style="width:44px;height:44px;border-radius:6px;object-fit:cover;flex-shrink:0;background:#221f2c;"><button data-pq-play="${i}" style="flex:1;text-align:left;background:none;border:0;color:inherit;cursor:pointer;padding:0;min-width:0;"><strong style="display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(t.title)}</strong><small style="color:#96919c;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">${esc(t.artist)}</small></button><button class="secondary-button" data-pq-add="${i}" style="padding:6px 11px;font-size:11px;border-radius:999px;background:rgba(167,139,250,0.14);border-color:rgba(167,139,250,0.35);color:#d8c8ff;flex-shrink:0;">+ Queue</button></div>`).join('')}</div>` : '<p class="quick-note">No suggestions yet — tap Refresh or play any song to generate recommendations.</p>'}</div>`;
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Up Next Queue"><div class="sheet-head"><div><div class="section-kicker">UP NEXT</div><h2>Queue (${state.queue.length})</h2></div>${close}</div>${state.queue.length ? `<div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;"><button class="secondary-button" data-reshuffle-queue>🔀 Reshuffle Queue</button><button class="secondary-button" data-clear-queue>Clear Queue</button></div><div class="studio-list">${state.queue.map((t, i) => `<div style="display:flex;align-items:center;gap:6px;padding:10px 12px;background:#18181e;border:1px solid #26252e;border-radius:8px;"><button data-play-queue="${i}" style="flex:1;text-align:left;background:none;border:0;color:inherit;cursor:pointer;padding:0;min-width:0;"><strong style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(t.title)}</strong><small style="color:#96919c;">${esc(t.artist)}</small></button><button class="icon-button" data-q-up="${i}" title="Move Up">↑</button><button class="icon-button" data-q-down="${i}" title="Move Down">↓</button><button class="icon-button" data-q-more="${i}" title="More options">${icon('more', 16)}</button><button class="icon-button" data-remove-queue="${i}" title="Remove from queue" style="color:#ff86a8;">✕</button></div>`).join('')}</div>` : '<p class="quick-note">No manually queued tracks — upcoming playlist tracks &amp; suggestions below.</p>'}${nextFromHtml}${pqHtml}</section></div>`;
    }
    if (state.overlay === 'Studio Tools') {
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Studio Tools"><div class="sheet-head"><div><div class="section-kicker">STEREOHEAVEN</div><h2>Studio Tools</h2></div>${close}</div><div class="studio-tabs">${['Audio Effects', 'Spatial Audio', 'Playback & AI', 'Visuals', 'DJ & Party'].map((tab, index) => `<button class="${index === state.studioTab ? 'selected' : ''}" data-studio-tab="${index}">${tab}</button>`).join('')}</div>${studioBody()}</section></div>`;
    }
    if (state.overlay === 'Lyrics') {
      const curLyr = getActiveLyric();
      const spotHtml = state.lyricsWordMode && state.lyrics.length ? `<div id="lyr-word-spotlight" style="margin:10px 0 4px;padding:18px 14px;border-radius:14px;background:rgba(139,92,246,0.12);border:1px solid rgba(167,139,250,0.3);text-align:center;min-height:68px;display:flex;align-items:center;justify-content:center;"><span id="lyr-word-active" style="font-size:28px;font-weight:800;letter-spacing:-0.02em;color:#fff;text-shadow:0 0 18px rgba(167,139,250,0.7);">${esc(curLyr.word || '♪')}</span></div>` : '';
      const lyrHtml = state.lyricsLoading ? '<p class="quick-note">Loading synced lyrics...</p>' : state.lyrics.length ? `${spotHtml}<div style="max-height:${state.lyricsWordMode ? '42vh' : '52vh'};overflow-y:auto;display:flex;flex-direction:column;gap:10px;margin-top:12px;">${state.lyrics.map((l, i) => {
        const active = i === curLyr.idx;
        const tr = state.lyricsShowTrans && state.lyricsTranslated[i] ? `<span style="display:block;font-size:12px;font-weight:500;color:#b8b0c8;margin-top:2px;">${esc(state.lyricsTranslated[i])}</span>` : '';
        const lineBody = state.lyricsWordMode
          ? String(l.text || '').trim().split(/\s+/).filter(Boolean).map((w, wi) => {
              const wColor = !active ? '#7c7587' : (wi === curLyr.wordIdx ? '#ffffff' : (wi < curLyr.wordIdx ? '#c1aaff' : '#6f687a'));
              const wGlow = active && wi === curLyr.wordIdx ? 'text-shadow:0 0 12px rgba(185,160,255,0.85);' : '';
              return `<span class="lyr-w" data-wi="${wi}" style="color:${wColor};${wGlow}transition:color .08s linear;">${esc(w)}</span>`;
            }).join(' ')
          : esc(l.text);
        return `<button data-lyric-time="${l.time != null ? l.time : ''}" style="text-align:left;background:none;border:0;color:${active ? '#c1aaff' : '#96919c'};font-size:${active ? '17px' : '15px'};font-weight:700;padding:2px 0;">${lineBody}${tr}</button>`;
      }).join('')}</div>` : `<div class="lyrics-empty">♫<h3>No synced lyrics found</h3><p>Try another track or check back later.</p></div>`;
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Lyrics"><div class="sheet-head"><div><div class="section-kicker">${esc(state.current?.title || 'Lyrics')}</div><h2>Synced Lyrics</h2></div>${close}</div><div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap;"><button class="secondary-button" data-lyr-off="-0.5">-0.5s</button><span style="font-size:12px;color:#c1aaff;">Offset: ${state.lyricsOffset.toFixed(1)}s</span><button class="secondary-button" data-lyr-off="0.5">+0.5s</button>${state.lyrics.length ? `<button class="secondary-button" data-lyric-word-mode style="${state.lyricsWordMode ? 'background:#8b5cf6;color:#fff;border-color:#a78bfa;' : ''}">${state.lyricsWordMode ? '1-Word: ON' : '1-Word Mode'}</button><button class="secondary-button" data-lyric-translate>${state.lyricsTranslating ? 'Translating...' : (state.lyricsShowTrans ? 'Original' : 'Translate → EN')}</button><button class="secondary-button" data-lyric-copy style="margin-left:auto;">Copy Quote</button>` : ''}</div>${lyrHtml}</section></div>`;
    }
    if (state.overlay === 'Party Room') {
      const shareUrl = `https://scempyy.me/music/?room=${encodeURIComponent(state.partyRoomCode || 'SCEMPYY')}`;
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Party Room"><div class="sheet-head"><div><div class="section-kicker">MULTI-DEVICE SYNC</div><h2>Party Room</h2></div>${close}</div><p class="sheet-description">${esc(state.partyStatus || 'Host or join a live room across phone & laptop:')}</p><div class="party-row-inputs"><input id="party-code-inp" class="auth-input" value="${esc(state.partyRoomCode)}" placeholder="Room code (e.g. VIBE99)"><input id="party-dev-inp" class="auth-input" value="${esc(state.partyDevName)}" placeholder="Device name"></div><div class="chips" style="margin:6px 0 12px;"><button class="filter-chip ${state.partyRole === 'host' ? 'is-selected' : ''}" data-party-role="host">Host Room</button><button class="filter-chip ${state.partyRole === 'listener' ? 'is-selected' : ''}" data-party-role="listener">Join as Listener</button><button class="primary-button" data-party-join>Connect</button></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;"><button class="secondary-button" data-copy-party="${esc(shareUrl)}">Copy Public Link</button><button class="secondary-button" data-party-vote>+ Nominate Current</button><a class="primary-button" href="/music/party/index.html" style="text-decoration:none;">Party Aux DJ ↗</a></div>${state.partyMembers.length ? `<div class="studio-list">${state.partyMembers.map(m => `<button data-remote-cmd="${esc(m.device_id)}"><span><strong>${esc(m.device_name || m.device_id)}</strong><small>${esc(m.role || 'listener')} · Tap to send Next</small></span><span>●</span></button>`).join('')}</div>` : ''}${state.partyVotes.length ? `<div class="studio-ctrl" style="margin-top:10px;"><label>Queue Votes</label><div class="studio-list">${state.partyVotes.map(v => `<button data-party-upvote="${esc(v.yt || v.title)}"><span><strong>${esc(v.title)}</strong><small>${esc(v.artist || '')}</small></span><span>▲ ${v.votes || 1}</span></button>`).join('')}</div></div>` : ''}</section></div>`;
    }
    if (state.overlay === 'TastePicker') {
      const tp = state.tastePrefs || { genres: [], artists: [], songs: [] };
      const genres = ['DHH', 'Punjabi', 'K-Pop', 'Lo-Fi', 'Pop', 'Romantic', 'Bollywood', 'Phonk'];
      const genreArtistMap = {
        'DHH': ['Seedhe Maut', 'KR$NA', 'Raftaar', 'Emiway Bantai', 'Talha Anjum', 'Karma'],
        'Punjabi': ['Karan Aujla', 'AP Dhillon', 'Diljit Dosanjh', 'Shubh', 'Sidhu Moose Wala'],
        'K-Pop': ['BTS', 'BLACKPINK', 'Stray Kids', 'NewJeans', 'Jungkook'],
        'Lo-Fi': ['Ritviz', 'Prateek Kuhad', 'Anuv Jain', 'KSHMR'],
        'Pop': ['The Weeknd', 'Dua Lipa', 'Taylor Swift', 'Bruno Mars'],
        'Romantic': ['Arijit Singh', 'Atif Aslam', 'Jubin Nautiyal', 'Shreya Ghoshal'],
        'Bollywood': ['Arijit Singh', 'Pritam', 'Badshah', 'Vishal-Shekhar'],
        'Phonk': ['Kordhell', 'DVRST', 'Pharmacist', 'Hensonn']
      };
      const selG = tp.genres || [];
      const artists = selG.length
        ? [...new Set(selG.flatMap(g => genreArtistMap[g] || []))]
        : ['Seedhe Maut', 'Karan Aujla', 'AP Dhillon', 'BTS', 'The Weeknd', 'Arijit Singh', 'Diljit Dosanjh', 'BLACKPINK'];
      const q = (state.tasteSearch || '').trim().toLowerCase();
      const localHits = q ? [...baseTracks, ...punjabiTracks, ...maaTracks].filter(t => `${t.title} ${t.artist}`.toLowerCase().includes(q)).slice(0, 6) : [];
      const hits = [...localHits, ...(state.tasteResults || []).filter(r => !localHits.some(l => l.yt && l.yt === r.yt))].slice(0, 6);
      window.__scempyyTasteHits = hits;
      const totalPicked = (tp.genres?.length || 0) + (tp.artists?.length || 0) + (tp.songs?.length || 0);
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Pick Your Taste"><div class="sheet-head"><div><div class="section-kicker">WELCOME TO STEREOHEAVEN</div><h2>What do you vibe to?</h2></div>${close}</div><p class="sheet-description" style="margin-bottom:10px;">Pick your favorite genres, singers, or search songs so we recommend the right music from day one.</p><div class="studio-ctrl"><label>Genres &amp; Vibes</label><div class="chips" style="margin-top:6px;">${genres.map(g => `<button type="button" class="filter-chip ${(tp.genres || []).includes(g) ? 'is-selected' : ''}" data-taste-genre="${esc(g)}">${esc(g)}</button>`).join('')}</div></div><div class="studio-ctrl"><label>Singers &amp; Artists${selG.length ? ` (${esc(selG.join(', '))})` : ''}</label><div class="chips" style="margin-top:6px;">${artists.map(a => `<button type="button" class="filter-chip ${(tp.artists || []).includes(a) ? 'is-selected' : ''}" data-taste-artist="${esc(a)}">${esc(a)}</button>`).join('')}</div></div><div class="studio-ctrl"><label>Search Any Song</label><input id="taste-search-inp" class="auth-input" value="${esc(state.tasteSearch || '')}" placeholder="Type a song or singer (e.g. BTS, Drake, Talha)..."><div id="taste-results" class="studio-list" style="margin-top:8px;">${hits.map((t, i) => { const picked = (tp.songs || []).some(s => s.title === t.title && s.artist === t.artist); return `<button type="button" data-taste-song="${i}"><span><strong>${esc(t.title)}</strong><small>${esc(t.artist)}</small></span><span>${picked ? '✓ Added' : '+ Add'}</span></button>`; }).join('')}</div></div><div style="display:flex;gap:8px;margin-top:12px;"><button class="primary-button" data-taste-done style="flex:1;">Done · Personalize (${totalPicked})</button><button class="secondary-button" data-close-overlay>Skip</button></div></section></div>`;
    }
    if (state.overlay === 'ProfileSetup') {
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Complete Your Profile"><div class="sheet-head"><div><div class="section-kicker">ACCOUNT UPDATE</div><h2>Complete Your Profile</h2></div>${close}</div><p class="sheet-description" style="margin-bottom:14px;">We added personalized recommendations by age, gender, and vibe! Fill in your details below to continue.</p><div style="display:flex;flex-direction:column;gap:12px;"><div class="studio-ctrl"><label>Date of Birth</label><input id="prof-dob" class="auth-input" type="date" value="${esc(state.userDob || '')}"></div><div class="studio-ctrl"><label>Gender</label><select id="prof-gender" class="auth-input"><option value="">Select gender</option><option value="male" ${state.userGender === 'male' ? 'selected' : ''}>Male</option><option value="female" ${state.userGender === 'female' ? 'selected' : ''}>Female</option><option value="other" ${state.userGender === 'other' ? 'selected' : ''}>Other</option></select></div><div class="studio-ctrl"><label>Preferred Language / Vibe</label><select id="prof-lang" class="auth-input"><option value="">Select vibe (optional)</option><option value="hindi-punjabi" ${state.userLang === 'hindi-punjabi' ? 'selected' : ''}>Hindi / Punjabi / DHH</option><option value="english-global" ${state.userLang === 'english-global' ? 'selected' : ''}>English / Global Pop</option><option value="kpop" ${state.userLang === 'kpop' ? 'selected' : ''}>K-Pop / Korean</option><option value="mixed" ${state.userLang === 'mixed' ? 'selected' : ''}>Mixed / Everything</option></select></div>${state.acctErr ? `<p style="color:#ff86a8;font-size:12px;margin:0;">${esc(state.acctErr)}</p>` : ''}<button type="button" class="primary-button" data-save-profile-setup style="margin-top:4px;">Save &amp; Continue</button></div></section></div>`;
    }
    if (state.overlay === 'Wrapped') {
      const sv = computeStatsView();
      const allKnown = [...state.history, ...baseTracks, ...punjabiTracks, ...maaTracks];
      const findArt = (title, artist) => {
        const hit = allKnown.find(x => (title && (x.title || '').toLowerCase() === title.toLowerCase()) || (artist && (x.artist || '').toLowerCase().includes(artist.toLowerCase())));
        return hit ? thumbOf(hit) : thumbOf(state.current);
      };
      if (state.statsSubView === 'songs' || state.statsSubView === 'artists') {
        const isSongs = state.statsSubView === 'songs';
        const list = isSongs ? sv.topTracks.slice(0, 10) : sv.topArtists.slice(0, 10);
        return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Top ${isSongs ? 'Songs' : 'Artists'}"><div class="sheet-head"><button class="secondary-button" data-stats-sub="" style="padding:6px 10px;">← Back</button><div style="flex:1;margin-left:10px;"><div class="section-kicker">${esc(sv.label.toUpperCase())}</div><h2>Top ${isSongs ? 'Songs' : 'Artists'}</h2></div>${close}</div>${list.length ? `<div class="studio-list">${list.map(([name, cnt], idx) => { const img = isSongs ? findArt(name, '') : (state.artistImages[name] || findArt('', name)); return `<button type="button" ${isSongs ? '' : `data-artist-open="${esc(name)}"`} style="display:flex;align-items:center;gap:12px;"><span style="width:20px;font-weight:800;color:#c1aaff;">${idx + 1}</span><img src="${esc(img)}" alt="" style="width:42px;height:42px;border-radius:${isSongs ? '6px' : '50%'};object-fit:cover;"><span style="flex:1;min-width:0;"><strong style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(name)}</strong><small>${cnt} plays</small></span></button>`; }).join('')}</div>` : '<p class="quick-note">Play some tracks to build your Top 10.</p>'}</section></div>`;
      }
      const topSongName = sv.topTracks.length ? sv.topTracks[0][0] : (state.current?.title || 'None yet');
      const topSongArt = findArt(topSongName, '');
      const topArtName = sv.topArtists.length ? sv.topArtists[0][0] : (state.wrappedData?.top_artist || state.current?.artist || 'None yet');
      const topArtImg = state.artistImages[topArtName] || findArt('', topArtName);
      const pastMonths = Object.keys(state.listeningStats || {}).filter(k => /^\d{4}-\d{2}$/.test(k)).sort().reverse().slice(0, 6);
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Listening Stats"><div class="sheet-head"><div><div class="section-kicker">LISTENING STATS</div><h2>${esc(sv.label)}</h2></div>${close}</div><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;"><div class="chips" style="margin:0;"><button class="filter-chip ${state.statsMode === 'monthly' ? 'is-selected' : ''}" data-stats-mode="monthly">Monthly</button><button class="filter-chip ${state.statsMode === 'yearly' ? 'is-selected' : ''}" data-stats-mode="yearly">Yearly</button></div><div style="display:flex;align-items:center;gap:6px;"><button class="secondary-button" data-stats-step="-1" style="padding:6px 10px;">‹</button><button class="secondary-button" data-stats-step="1" style="padding:6px 10px;">›</button></div></div><div class="stats-grid-2"><div class="stats-card"><small>Minutes listened</small><strong>${sv.minutes}</strong><small>${sv.plays} plays · ${sv.uniqueArtists} artists</small></div><button type="button" class="stats-card" data-stats-sub="songs"><small>Top song ↗</small><strong style="font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(topSongName)}</strong><img src="${esc(topSongArt)}" alt="" style="width:100%;height:78px;border-radius:8px;object-fit:cover;margin-top:2px;"></button></div><button type="button" class="stats-card" data-stats-sub="artists" style="width:100%;margin-bottom:12px;"><small>Top artist ↗</small><div style="display:flex;align-items:center;gap:12px;"><img src="${esc(topArtImg)}" alt="" style="width:54px;height:54px;border-radius:50%;object-fit:cover;flex-shrink:0;"><div style="min-width:0;flex:1;"><strong style="font-size:17px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(topArtName)}</strong><small>${sv.topArtists[0] ? `${sv.topArtists[0][1]} plays` : 'Tap for Top 10'}</small></div></div></button><div class="section-kicker" style="margin-top:6px;">YOUR LATEST INSIGHTS</div><div class="stats-insights"><div class="stats-insight"><img src="${esc(topSongArt)}" alt=""><strong>You listened for ${sv.minutes} minutes in ${esc(sv.label)}</strong></div><div class="stats-insight"><img src="${esc(topArtImg)}" alt=""><strong>Top singer: ${esc(topArtName)}</strong></div><div class="stats-insight"><img src="${esc(thumbOf(state.current))}" alt=""><strong>${state.liked.length} liked tracks in your library</strong></div></div>${pastMonths.length ? `<div class="section-kicker" style="margin:6px 0 8px;">PAST MONTHS</div><div class="studio-list">${pastMonths.map(mk => { const mData = state.listeningStats[mk] || {}; const mins = Math.round((mData.seconds || 0) / 60); const topT = Object.entries(mData.tracks || {}).sort((a, b) => b[1] - a[1])[0]; return `<button type="button" data-stats-pick-month="${esc(mk)}"><span><strong>${esc(mk)}</strong><small>${topT ? `${esc(topT[0])} · ${topT[1]} plays` : `${mins} min listened`}</small></span><span>${mins}m ›</span></button>`; }).join('')}</div>` : ''}</section></div>`;
    }
    if (state.userToken) {
      const gLinked = state.linkedOAuth.includes('google');
      return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Account"><div class="sheet-head"><div><div class="section-kicker">STEREOHEAVEN</div><h2>Your account</h2></div>${close}</div><div class="account-profile"><span class="avatar large" style="overflow:hidden;padding:0;">${avatarInner()}</span><div><strong>${esc(state.userName)}</strong><small>${state.userEmail ? esc(state.userEmail) : 'Cloud Sync Active'}</small><label class="secondary-button" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:4px 10px;font-size:11px;">Change PFP <input type="file" id="pfp-file-inp" accept="image/*" hidden></label></div></div><div class="studio-ctrl" style="margin-bottom:12px;"><label>Account Email</label><div style="display:flex;gap:8px;"><input id="acct-email-inp" class="auth-input" type="email" value="${esc(state.userEmail)}" placeholder="you@example.com"><button class="secondary-button" data-save-email>Save</button></div></div><div class="studio-ctrl" style="margin-bottom:12px;"><label>Connected Account</label><button type="button" class="secondary-button" data-oauth="google" style="width:100%;">${gLinked ? 'Google Linked ✓' : 'Link Google Account'}</button></div><div class="studio-ctrl" style="margin-bottom:12px;"><label>Change Password</label><div style="display:flex;flex-direction:column;gap:8px;"><input id="cp-cur" class="auth-input" type="${state.showPw ? 'text' : 'password'}" placeholder="Current password"><div class="pw-wrap"><input id="cp-new" class="auth-input" type="${state.showPw ? 'text' : 'password'}" placeholder="New password (min 6 chars)"><button type="button" class="pw-eye" data-toggle-pw>${state.showPw ? 'Hide' : 'Show'}</button></div><button class="secondary-button" data-change-pw ${state.acctBusy ? 'disabled' : ''}>${state.acctBusy ? 'Updating...' : 'Update Password'}</button></div></div>${state.acctErr ? `<p style="color:#ff86a8;font-size:12px;margin:6px 0;">${esc(state.acctErr)}</p>` : ''}${state.acctMsg ? `<p style="color:#91eaf3;font-size:12px;margin:6px 0;">${esc(state.acctMsg)}</p>` : ''}<div class="studio-list"><button data-overlay="Wrapped"><span><strong>STEREOHEAVEN Stats</strong><small>Minutes, top singers &amp; monthly/yearly recap</small></span>${icon('arrow', 18)}</button><button data-create-pl><span><strong>Create Cloud Playlist</strong><small>Syncs to your account</small></span>${icon('plus', 18)}</button><button data-import-pl><span><strong>Import Spotify / YT Playlist</strong><small>Paste a public playlist URL</small></span>${icon('arrow', 18)}</button><button data-revoke-others><span><strong>Active Sessions (${state.sessionsList.length || 1})</strong><small>Sign out other devices</small></span><span>Revoke</span></button><button data-logout style="color:#ff86a8;"><span><strong>Logout</strong><small>End this session</small></span></button></div></section></div>`;
    }
    const mode = state.authMode || 'login';
    const pwToggleBtn = `<button type="button" class="pw-eye" data-toggle-pw>${state.showPw ? 'Hide' : 'Show'}</button>`;
    let bodyHtml = '';
    if (mode === 'login' || mode === 'register') {
      const regExtra = mode === 'register' ? '<input id="auth-email" class="auth-input" type="email" autocomplete="email" placeholder="Email (optional)"><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><input id="auth-dob" class="auth-input" type="date" title="Date of Birth"><select id="auth-gender" class="auth-input"><option value="">Gender (optional)</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></div><select id="auth-lang" class="auth-input"><option value="">Preferred Language / Vibe (optional)</option><option value="hindi-punjabi">Hindi / Punjabi / DHH</option><option value="english-global">English / Global Pop</option><option value="kpop">K-Pop / Korean</option><option value="mixed">Mixed / Everything</option></select>' : '';
      bodyHtml = `<div class="auth-tabs"><button type="button" class="${mode === 'login' ? 'selected' : ''}" data-auth-mode="login">Log In</button><button type="button" class="${mode === 'register' ? 'selected' : ''}" data-auth-mode="register">Create Account</button></div><div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;"><input id="auth-u" class="auth-input" autocomplete="username" placeholder="Username">${regExtra}<div class="pw-wrap"><input id="auth-p" type="${state.showPw ? 'text' : 'password'}" class="auth-input" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" placeholder="Password">${pwToggleBtn}</div>${mode === 'register' ? '<div class="strength-bar"><i id="pw-strength-fill" style="width:0%;background:#c1aaff;"></i></div>' : ''}${state.acctErr ? `<p style="color:#ff86a8;font-size:12px;">${esc(state.acctErr)}</p>` : ''}${state.acctMsg ? `<p style="color:#91eaf3;font-size:12px;">${esc(state.acctMsg)}</p>` : ''}<button class="primary-button" data-auth="${mode}" ${state.acctBusy ? 'disabled' : ''}>${state.acctBusy ? 'Please wait...' : (mode === 'login' ? 'Log In' : 'Create Account')}</button><div style="display:flex;align-items:center;gap:8px;margin:4px 0;color:#7f7a88;font-size:11px;"><span style="flex:1;height:1px;background:#2a2833;"></span><span>OR</span><span style="flex:1;height:1px;background:#2a2833;"></span></div><button type="button" class="secondary-button" data-oauth="google" style="width:100%;">Continue with Google</button><div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;"><button type="button" data-auth-mode="forgot" style="background:none;border:0;color:#c1aaff;font-size:12px;font-weight:700;cursor:pointer;">Forgot Password?</button><button type="button" class="secondary-button" data-continue-guest>Continue as Guest</button></div></div>`;
    } else if (mode === 'forgot') {
      bodyHtml = `<p class="sheet-description" style="margin:8px 0 12px;">Enter your registered email to receive a 6-digit verification code.</p><div style="display:flex;flex-direction:column;gap:10px;"><input id="fp-email" class="auth-input" type="email" value="${esc(state.forgotEmail)}" placeholder="Registered email">${state.acctErr ? `<p style="color:#ff86a8;font-size:12px;">${esc(state.acctErr)}</p>` : ''}<button class="primary-button" data-fp-send ${state.acctBusy ? 'disabled' : ''}>${state.acctBusy ? 'Sending...' : 'Send Verification Code'}</button><button type="button" class="secondary-button" data-auth-mode="login">Back to Log In</button></div>`;
    } else if (mode === 'otp') {
      bodyHtml = `<p class="sheet-description" style="margin:8px 0 12px;">Enter the 6-digit code sent to ${esc(state.forgotEmail)}.</p><div style="display:flex;flex-direction:column;gap:10px;"><input id="fp-otp" class="auth-input" inputmode="numeric" maxlength="6" placeholder="6-digit OTP">${state.acctErr ? `<p style="color:#ff86a8;font-size:12px;">${esc(state.acctErr)}</p>` : ''}<button class="primary-button" data-fp-verify ${state.acctBusy ? 'disabled' : ''}>${state.acctBusy ? 'Verifying...' : 'Verify Code'}</button><button type="button" class="secondary-button" data-auth-mode="forgot">Resend / Back</button></div>`;
    } else if (mode === 'reset') {
      bodyHtml = `<p class="sheet-description" style="margin:8px 0 12px;">Set a new password (min 6 characters) for ${esc(state.forgotEmail)}.</p><div style="display:flex;flex-direction:column;gap:10px;"><div class="pw-wrap"><input id="fp-new-pw" type="${state.showPw ? 'text' : 'password'}" class="auth-input" placeholder="New password">${pwToggleBtn}</div>${state.acctErr ? `<p style="color:#ff86a8;font-size:12px;">${esc(state.acctErr)}</p>` : ''}<button class="primary-button" data-fp-reset ${state.acctBusy ? 'disabled' : ''}>${state.acctBusy ? 'Resetting...' : 'Reset Password'}</button></div>`;
    }
    return `<div class="modal-backdrop open" data-backdrop><section class="sheet" role="dialog" aria-modal="true" aria-label="Account"><div class="sheet-head"><div><div class="section-kicker">STEREOHEAVEN</div><h2>Welcome</h2></div>${close}</div>${bodyHtml}</section></div>`;
  };

  const page = () => {
    if (state.route === 'search') return searchPage();
    if (state.route === 'discover') return discoverPage();
    if (state.route === 'library') return libraryPage();
    if (state.route === 'radio') return radioPage();
    if (state.route === 'playlist') return playlistPage();
    if (state.route === 'party') return partyPage();
    return homePage();
  };

  const updateProgressDom = () => {
    if (document.hidden) return;
    const pct = state.durTime > 0 ? Math.min(1000, Math.round((state.curTime / state.durTime) * 1000)) : 0;
    const pSeek = document.getElementById('p-seek'); if (pSeek) pSeek.value = pct;
    const mSeek = document.getElementById('m-seek'); if (mSeek) mSeek.value = pct;
    const pCur = document.getElementById('p-cur'); if (pCur) pCur.textContent = fmtTime(state.curTime);
    const pDur = document.getElementById('p-dur'); if (pDur) pDur.textContent = fmtTime(state.durTime);
    const mCur = document.getElementById('m-cur'); if (mCur) mCur.textContent = fmtTime(state.curTime);
    const mDur = document.getElementById('m-dur'); if (mDur) mDur.textContent = fmtTime(state.durTime);
    const mp = document.getElementById('mob-prog-bar'); if (mp) mp.style.width = `${pct / 10}%`;
    const lyr = getActiveLyric();
    const npw = document.getElementById('np-word-chip');
    if (npw) npw.textContent = lyr.word || '♪';
    const npl = document.getElementById('np-lyric-txt');
    if (npl && lyr.text) npl.textContent = lyr.text;
    if (state.overlay === 'Lyrics' && lyr.idx >= 0) {
      const spot = document.getElementById('lyr-word-active');
      if (spot && state.lyricsWordMode) spot.textContent = lyr.word || '♪';
      const btns = app.querySelectorAll('[data-lyric-time]');
      btns.forEach((b, i) => {
        const act = i === lyr.idx;
        b.style.color = act ? '#c1aaff' : '#96919c';
        b.style.fontSize = act ? '17px' : '15px';
        if (state.lyricsWordMode) {
          b.querySelectorAll('.lyr-w').forEach((sp, wi) => {
            if (!act) { sp.style.color = '#7c7587'; sp.style.textShadow = 'none'; }
            else if (wi === lyr.wordIdx) { sp.style.color = '#ffffff'; sp.style.textShadow = '0 0 12px rgba(185,160,255,0.85)'; }
            else if (wi < lyr.wordIdx) { sp.style.color = '#c1aaff'; sp.style.textShadow = 'none'; }
            else { sp.style.color = '#6f687a'; sp.style.textShadow = 'none'; }
          });
        }
        if (act && b.dataset.scrolled !== '1') {
          btns.forEach(x => { delete x.dataset.scrolled; });
          b.dataset.scrolled = '1';
          b.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      });
    }
  };

  const updatePlayerLive = () => {
    const pb = app.querySelectorAll('[data-play-toggle]');
    pb.forEach(btn => { btn.innerHTML = icon(state.playing ? 'pause' : 'play', btn.closest('.now-controls') ? 24 : btn.classList.contains('mobile-play') ? 21 : 18); });
    const dl = app.querySelector('.demo-label');
    if (dl) dl.innerHTML = `<span></span> ${esc(state.sourceStatus || '320KBPS STUDIO')}`;
  };

  let lastRenderedOverlay = '';
  const render = () => {
    const bgUrl = state.vfxMode !== 'OFF' ? `background-image:url('${esc(thumbOf(state.current))}')` : '';
    const animCls = state.pageAnim === 'back' ? ' page-anim-back' : (state.pageAnim ? ' page-anim' : '');
    state.pageAnim = false;
    const ovAnim = Boolean(state.overlay && state.overlay !== lastRenderedOverlay);
    lastRenderedOverlay = state.overlay || '';
    const ovHtml = state.overlay ? (ovAnim ? overlay().replace('modal-backdrop open', 'modal-backdrop open anim-in') : overlay()) : '';
    app.innerHTML = `<div id="spicetify-bg" style="${bgUrl}"></div><div id="queue-dropzone">Drop here to add to Up Next Queue</div>${header()}${sidebar()}<div class="main-area">${topbar()}<main class="content${animCls}">${page()}<footer class="content-footer"><span>A LITTLE HEAVEN IN EVERY SOUND.</span><span>STEREOHEAVEN</span></footer></main></div>${player()}${nav()}<div class="toast" hidden></div>${ovHtml}`;
  };

  const toast = message => {
    const node = app.querySelector('.toast');
    if (!node) return;
    node.textContent = message;
    node.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => { node.hidden = true; }, 2600);
  };

  const routeHistory = [];
  const openRoute = route => {
    if (route !== state.route) { routeHistory.push(state.route); state.pageAnim = true; }
    if (routeHistory.length > 30) routeHistory.shift();
    state.route = route;
    location.hash = `/${route}`;
    render();
    window.scrollTo(0, 0);
  };

  // --- Event Handlers ---
  app.addEventListener('click', async event => {
    if (event.target.hasAttribute('data-backdrop')) { state.overlay = ''; render(); return; }
    const delRec = event.target.closest('[data-del-recent]');
    if (delRec) {
      event.stopPropagation();
      state.recentSearches.splice(Number(delRec.dataset.delRecent), 1);
      saveLocal(); render(); return;
    }
    const artistEl = event.target.closest('[data-artist-open]');
    if (artistEl && artistEl.dataset.artistOpen && !(artistEl.closest('.track-main') && (state.overlay === 'History' || window.innerWidth <= 760))) {
      event.stopPropagation();
      openArtistProfile(artistEl.dataset.artistOpen);
      return;
    }
    const target = event.target.closest('button,a,span[data-remove-queue]');
    if (!target) return;
    if (target.hasAttribute('data-remove-queue')) {
      event.stopPropagation();
      state.queue.splice(Number(target.dataset.removeQueue), 1);
      saveLocal(); syncAccountPush(); render(); return;
    }
    if (target.matches('[data-route]')) { event.preventDefault(); openRoute(target.dataset.route); return; }
    if (target.hasAttribute('data-overlay')) {
      state.overlay = target.dataset.overlay;
      if (state.overlay === 'Wrapped' && state.userToken) {
        fetch(`${API_BASE}/api/music/stats`, { headers: { Authorization: `Bearer ${state.userToken}` } }).then(r => r.json()).then(d => { state.wrappedData = d; render(); }).catch(() => {});
      }
      if (state.overlay === 'Queue') fetchPostQueueRecs();
      render(); return;
    }
    if (target.dataset.pqAdd !== undefined) {
      const t = (window.__scempyyPostQueue || [])[Number(target.dataset.pqAdd)];
      if (t) {
        state.queue.push(t);
        state.postQueueRecs = (state.postQueueRecs || []).filter(x => !isSameTrack(x, t));
        saveLocal(); syncAccountPush();
        if (state.postQueueRecs.length < 3) fetchPostQueueRecs(true);
        toast(`Queued: ${t.title}`); render();
      }
      return;
    }
    if (target.dataset.pqPlay !== undefined) {
      const t = (window.__scempyyPostQueue || [])[Number(target.dataset.pqPlay)];
      if (t) {
        state.mix = null; state.mixTracks = []; shuffledSeen.clear();
        state.queueSeedTrack = t; state.postQueueRecs = []; state.postQueueKey = '';
        state.overlay = ''; playTrackObj(t, true);
      }
      return;
    }
    if (target.hasAttribute('data-pq-refresh')) {
      fetchPostQueueRecs(true);
      return;
    }
    if (target.hasAttribute('data-close-overlay')) { state.overlay = ''; render(); return; }
    if (target.hasAttribute('data-start-listening')) {
      const t = punjabiTracks[0] || baseTracks[0] || state.current;
      state.mix = null; state.mixTracks = []; shuffledSeen.clear();
      state.queueSeedTrack = t; state.postQueueRecs = []; state.postQueueKey = '';
      playTrackObj(t, true); return;
    }
    if (target.dataset.playList !== undefined) {
      const listId = target.dataset.playList;
      const list = (window.__scempyyLists || {})[listId] || [];
      const t = list[Number(target.dataset.playIdx)];
      if (t) {
        if (listId !== 'mix') {
          state.mix = null;
          state.mixTracks = [];
          shuffledSeen.clear();
          state.postQueueRecs = [];
          state.postQueueKey = '';
          state.playSourceLabel = listId === 'search' ? (state.search ? `"${state.search}" in Search` : 'Search') : (listId === 'jump' ? 'Home' : 'STEREOHEAVEN');
        } else {
          state.playSourceLabel = state.mix?.title || 'Playlist';
        }
        state.queueSeedTrack = t;
        if (state.overlay === 'History') state.overlay = '';
        playTrackObj(t, true);
      }
      return;
    }
    if (target.dataset.playDirect !== undefined) {
      const idx = Number(target.dataset.playDirect);
      const list = [state.current, state.queue[0] || baseTracks[1], baseTracks[2], baseTracks[3]].filter(Boolean);
      if (list[idx]) { state.queueSeedTrack = list[idx]; playTrackObj(list[idx], true); }
      return;
    }
    if (target.dataset.playQueue !== undefined) {
      const i = Number(target.dataset.playQueue);
      const t = state.queue.splice(i, 1)[0];
      if (t) playTrackObj(t, true);
      return;
    }
    if (target.dataset.artistOpen) { openArtistProfile(target.dataset.artistOpen); return; }
    if (target.dataset.mix !== undefined) {
      const m = mixes[Number(target.dataset.mix)];
      state.mix = { ...m, tag: 'STEREOHEAVEN MIX' };
      state.mixTracks = m.usePunjabi ? punjabiTracks : baseTracks.filter(m.filter);
      openRoute('playlist'); return;
    }
    if (target.dataset.station !== undefined) {
      const st = stations[Number(target.dataset.station)];
      state.mix = { title: st.title, subtitle: st.desc, image: st.image, tag: 'RADIO' };
      if (st.id === 'punjabi-dj') state.mixTracks = punjabiTracks;
      else if (st.id === 'maa-emotional') state.mixTracks = maaTracks;
      else if (st.id === 'romantic-love') state.mixTracks = baseTracks.filter(t => (t.vibes || []).some(v => /romantic|love/.test(v)));
      else state.mixTracks = baseTracks.filter(t => (t.vibes || []).includes(st.id));
      openRoute('playlist');
      if (state.mixTracks.length) playTrackObj(state.mixTracks[0], true);
      return;
    }
    if (target.dataset.customPl !== undefined) {
      const n = target.dataset.customPl;
      state.mix = { title: n, subtitle: 'Cloud Playlist', image: thumbOf((customPlaylists[n] || [])[0]), tag: 'CLOUD' };
      state.mixTracks = customPlaylists[n] || [];
      openRoute('playlist'); return;
    }
    if (target.dataset.unlockPl !== undefined) {
      const p = target.dataset.unlockPl;
      if (state.userToken && !state.userName) await syncAccountPull();
      const isRoot = state.userToken && (state.userName || '').toLowerCase() === 'rootscempyy';
      if (!isRoot) { toast('Private playlists are only available to rootscempyy'); return; }
      const unlocked = getUnlockedMap();
      if (unlocked[p] && Array.isArray(unlocked[p])) {
        state.mix = { title: p, subtitle: 'Private Playlist', image: thumbOf(unlocked[p][0]), tag: 'PRIVATE' };
        state.mixTracks = unlocked[p];
        openRoute('playlist');
        return;
      }
      toast(`Loading ${p}...`);
      try {
        const r = await fetch(`${API_BASE}/api/music/playlist`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.userToken}` },
          body: JSON.stringify({ name: p })
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.ok) {
          unlocked[p] = d.tracks || [];
          try { sessionStorage.setItem('scempyy_unlocked_pls', JSON.stringify(unlocked)); } catch {}
          state.mix = { title: p, subtitle: 'Private Playlist', image: thumbOf((d.tracks || [])[0]), tag: 'PRIVATE' };
          state.mixTracks = d.tracks || [];
          openRoute('playlist');
        } else {
          toast(d.error || `Could not load ${p}`);
        }
      } catch {
        toast('Network error — could not load playlist');
      }
      return;
    }
    if (target.hasAttribute('data-toggle-unlock-pw')) {
      state.unlockPl.showPw = !state.unlockPl.showPw;
      render();
      return;
    }
    if (target.hasAttribute('data-more-current')) {
      if (state.current) { state.songMenuTrack = state.current; state.overlay = 'SongOptions'; render(); }
      return;
    }
    if (target.hasAttribute('data-share-current')) {
      const t = state.current;
      if (t) {
        const q = encodeURIComponent(t.yt || `${t.title} ${t.artist}`);
        const url = `https://scempyy.me/music/?play=${q}`;
        if (navigator.share) navigator.share({ title: `${t.title} — ${t.artist}`, url }).catch(() => {});
        else navigator.clipboard?.writeText(url).catch(() => {});
        toast('Share link copied!');
      }
      return;
    }
    if (target.dataset.moreList !== undefined) {
      const t = ((window.__scempyyLists || {})[target.dataset.moreList] || [])[Number(target.dataset.moreIdx)];
      if (t) { state.songMenuTrack = t; state.overlay = 'SongOptions'; render(); }
      return;
    }
    if (target.dataset.qMore !== undefined) {
      const t = state.queue[Number(target.dataset.qMore)];
      if (t) { state.songMenuTrack = t; state.overlay = 'SongOptions'; render(); }
      return;
    }
    if (target.dataset.songAct !== undefined) {
      const t = state.songMenuTrack;
      const act = target.dataset.songAct;
      if (!t) return;
      state.overlay = '';
      if (act === 'play') { playTrackObj(t, true); }
      else if (act === 'playnext') { state.queue.unshift(t); saveLocal(); syncAccountPush(); toast(`Playing next: ${t.title}`); render(); }
      else if (act === 'queue') { state.queue.push(t); saveLocal(); syncAccountPush(); toast(`Added to queue: ${t.title}`); render(); }
      else if (act === 'radio') {
        const curVibes = new Set(t.vibes || []);
        const pool = [...baseTracks, ...punjabiTracks, ...maaTracks].filter(x => x && x.yt !== t.yt);
        const related = pool.filter(x => (x.artist || '').toLowerCase().includes((t.artist || '').split(',')[0].trim().toLowerCase()) || (x.vibes || []).some(v => curVibes.has(v)));
        const mix = (related.length >= 4 ? related : pool).slice().sort(() => Math.random() - 0.5).slice(0, 15);
        state.queue = mix;
        saveLocal();
        toast(`Started Song Radio: ${t.title}`);
        playTrackObj(t, true);
      }
      else if (act === 'playlist') { state.pendingAddTrack = t; state.overlay = 'AddToPlaylist'; render(); }
      else if (act === 'like') {
        if (isLiked(t)) state.liked = state.liked.filter(x => !((t.yt && x.yt === t.yt) || (x.title === t.title && x.artist === t.artist)));
        else state.liked.unshift({ ...t, image: thumbOf(t) });
        saveLocal(); syncAccountPush(); render();
      }
      else if (act === 'artist') { openArtistProfile(t.artist); }
      else if (act === 'share') {
        const q = encodeURIComponent(t.yt || `${t.title} ${t.artist}`);
        const url = `https://scempyy.me/music/?play=${q}`;
        if (navigator.share) navigator.share({ title: `${t.title} — ${t.artist}`, url }).catch(() => {});
        else navigator.clipboard?.writeText(url).catch(() => {});
        toast('Share link copied!'); render();
      }
      else if (act === 'offline') { saveOfflineTrack(t); }
      else if (act === 'download') {
        const q = encodeURIComponent(`${t.title} ${t.artist}`);
        window.open(`${API_BASE}/api/music/download?yt=${encodeURIComponent(t.yt || '')}&q=${q}&title=${encodeURIComponent(t.title)}`, '_blank');
      }
      else if (act === 'copy') {
        navigator.clipboard?.writeText(`${t.title} — ${t.artist}`).catch(() => {});
        toast('Copied song info'); render();
      }
      else if (act === 'snooze') {
        state.snoozed[t.yt || t.title] = Date.now();
        saveLocal(); toast(`Snoozed ${t.title} for 30 days`);
        if (isSameTrack(t, state.current)) advance(1); else render();
      }
      return;
    }
    if (target.dataset.delRecent !== undefined) {
      state.recentSearches.splice(Number(target.dataset.delRecent), 1);
      saveLocal(); render(); return;
    }
    if (target.dataset.recentQ !== undefined) {
      state.search = target.dataset.recentQ;
      openRoute('search'); runOnlineSearch(state.search); return;
    }
    if (target.hasAttribute('data-clear-recent')) {
      state.recentSearches = []; saveLocal(); render(); return;
    }
    if (target.dataset.plSort !== undefined) {
      state.plSort = target.dataset.plSort; render(); return;
    }
    if (target.hasAttribute('data-pin-pl')) {
      const n = target.dataset.pinPl;
      if (state.pinnedPls.includes(n)) state.pinnedPls = state.pinnedPls.filter(x => x !== n);
      else state.pinnedPls = [n, ...state.pinnedPls].slice(0, 4);
      saveLocal(); render(); toast(state.pinnedPls.includes(n) ? `Pinned ${n}` : `Unpinned ${n}`); return;
    }
    if (target.hasAttribute('data-reshuffle-queue')) {
      state.queue = state.queue.slice().sort(() => Math.random() - 0.5);
      saveLocal(); syncAccountPush(); render(); toast('Queue reshuffled'); return;
    }
    if (target.dataset.qUp !== undefined) {
      const i = Number(target.dataset.qUp);
      if (i > 0) { [state.queue[i - 1], state.queue[i]] = [state.queue[i], state.queue[i - 1]]; saveLocal(); render(); }
      return;
    }
    if (target.dataset.qDown !== undefined) {
      const i = Number(target.dataset.qDown);
      if (i < state.queue.length - 1) { [state.queue[i + 1], state.queue[i]] = [state.queue[i], state.queue[i + 1]]; saveLocal(); render(); }
      return;
    }
    if (target.hasAttribute('data-sleep-eot')) {
      clearTimeout(state.sleepTimerId); state.sleepEndAt = 0; state.sleepEndOfTrack = true;
      try { window.ScempyyNativeMedia?.setSleepEndOfTrack?.(true); } catch {}
      state.overlay = ''; render(); toast('Sleep Timer: Stops after current track'); return;
    }
    if (target.dataset.sleepMin !== undefined) {
      const mins = Number(target.dataset.sleepMin);
      clearTimeout(state.sleepTimerId); state.sleepEndOfTrack = false;
      try { window.ScempyyNativeMedia?.setSleepEndOfTrack?.(false); } catch {}
      if (!mins) { state.sleepEndAt = 0; toast('Sleep Timer OFF'); }
      else {
        state.sleepEndAt = Date.now() + mins * 60000;
        state.sleepTimerId = setTimeout(() => {
          state.sleepEndAt = 0; state.playing = false; state.userWantedPlay = false;
          stopYt(); activeDeck.pause();
          try { window.ScempyyNativeMedia?.pauseNative?.(); } catch {}
          updatePlayerLive();
          toast('Sleep Timer ended');
        }, mins * 60000);
        toast(`Sleep Timer: ${mins} minutes`);
      }
      state.overlay = ''; render(); return;
    }
    if (target.hasAttribute('data-lyric-word-mode')) {
      state.lyricsWordMode = !state.lyricsWordMode;
      localStorage.setItem('scempyy_lyrics_word', state.lyricsWordMode ? '1' : '0');
      render(); updateProgressDom(); return;
    }
    if (target.hasAttribute('data-lyric-copy')) {
      const activeIdx = state.lyrics.findIndex((l, i) => l.time != null && state.curTime + state.lyricsOffset >= l.time && (!state.lyrics[i + 1] || state.lyrics[i + 1].time == null || state.curTime + state.lyricsOffset < state.lyrics[i + 1].time));
      const line = (state.lyrics[activeIdx] || state.lyrics[0])?.text || '';
      if (line) {
        navigator.clipboard?.writeText(`“${line}” — ${state.current.title} (${state.current.artist})`).catch(() => {});
        toast('Lyric quote copied!');
      }
      return;
    }
    if (target.hasAttribute('data-clear-history')) {
      state.history = []; saveLocal(); render(); toast('Listening history cleared'); return;
    }
    if (target.dataset.likeList !== undefined) {
      const t = ((window.__scempyyLists || {})[target.dataset.likeList] || [])[Number(target.dataset.likeIdx)];
      if (!t) return;
      if (isLiked(t)) state.liked = state.liked.filter(x => !((t.yt && x.yt === t.yt) || (x.title === t.title && x.artist === t.artist)));
      else state.liked.unshift({ ...t, image: thumbOf(t) });
      saveLocal(); syncAccountPush(); render(); return;
    }
    if (target.hasAttribute('data-like-current')) {
      const t = state.current;
      if (isLiked(t)) state.liked = state.liked.filter(x => !((t.yt && x.yt === t.yt) || (x.title === t.title && x.artist === t.artist)));
      else state.liked.unshift({ ...t, image: thumbOf(t) });
      saveLocal(); syncAccountPush(); render(); return;
    }
    if (target.dataset.addList !== undefined) {
      const t = ((window.__scempyyLists || {})[target.dataset.addList] || [])[Number(target.dataset.addIdx)];
      if (t) { state.queue.push(t); saveLocal(); syncAccountPush(); toast(`Queued: ${t.title}`); }
      return;
    }
    if (target.hasAttribute('data-clear-queue')) { state.queue = []; saveLocal(); syncAccountPush(); render(); return; }
    if (target.hasAttribute('data-shuffle-play-mix')) {
      if (state.mixTracks.length) playTrackObj(state.mixTracks[Math.floor(Math.random() * state.mixTracks.length)], true);
      return;
    }
    if (target.dataset.seekDelta !== undefined) {
      const delta = Number(target.dataset.seekDelta);
      if (ytFallbackActive && ytPlayer && ytReady) ytPlayer.seekTo(Math.max(0, state.curTime + delta));
      else if (activeDeck.duration) activeDeck.currentTime = Math.max(0, Math.min(activeDeck.duration, (activeDeck.currentTime || 0) + delta));
      return;
    }
    if (target.hasAttribute('data-mute')) {
      state.muted = !state.muted;
      applyAudioSettings(); saveLocal(); render(); return;
    }
    if (target.hasAttribute('data-next')) { advance(1); return; }
    if (target.hasAttribute('data-previous')) { advance(-1); return; }
    if (target.hasAttribute('data-play-toggle')) { togglePlay(); return; }
    if (target.hasAttribute('data-shuffle')) {
      state.shuffleMode = (state.shuffleMode + 1) % 3;
      shuffledPoolSig = '';
      saveLocal(); render();
      toast(['Shuffle OFF', 'Shuffle: Playlist', 'Shuffle: Taste Mix'][state.shuffleMode]);
      return;
    }
    if (target.hasAttribute('data-repeat')) {
      state.repeatMode = (state.repeatMode + 1) % 3;
      try { window.ScempyyNativeMedia?.setRepeatMode?.(state.repeatMode); } catch {}
      saveLocal(); render();
      toast(['Repeat OFF', 'Repeat All', 'Repeat One'][state.repeatMode]);
      return;
    }
    if (target.hasAttribute('data-download-current')) {
      const t = state.current;
      if (!t || !t.yt) { toast('Select a catalog track to download'); return; }
      const url = `${API_BASE}/api/music/download?yt=${encodeURIComponent(t.yt)}&title=${encodeURIComponent(t.title || 'track')}&artist=${encodeURIComponent(t.artist || '')}`;
      const a = document.createElement('a'); a.href = url; a.download = `${t.title || t.yt}.m4a`;
      document.body.appendChild(a); a.click(); a.remove();
      toast(`Downloading ${t.title}...`); return;
    }
    if (target.dataset.filter) {
      const f = target.dataset.filter;
      if (state.route === 'home') {
        const dest = { Music: 'discover', Radio: 'radio', 'Your library': 'library' };
        if (dest[f]) { state.filter = 'All'; openRoute(dest[f]); return; }
      }
      state.filter = f;
      if (state.route === 'search') { state.search = state.filter; runOnlineSearch(state.search); render(); return; }
      render(); return;
    }
    if (target.hasAttribute('data-clear-search')) { state.search = ''; searchResults = []; render(); return; }
    if (target.dataset.studioTab !== undefined) { state.studioTab = Number(target.dataset.studioTab); render(); return; }
    if (target.dataset.eqPreset) {
      const presets = { Flat: [0, 0, 0, 0, 0], 'Bass Beast': [8, 5, 0, 2, 3], Vocal: [-2, 1, 5, 4, 2], Night: [4, 2, -1, 1, -2] };
      state.eqPreset = target.dataset.eqPreset;
      state.eqGains = [...(presets[state.eqPreset] || [0, 0, 0, 0, 0])];
      applyAudioSettings(); saveLocal(); render(); return;
    }
    if (target.dataset.toggle) {
      const k = target.dataset.toggle;
      state[k] = !state[k];
      if (k === 'zenMode') document.body.classList.toggle('zen-mode', state.zenMode);
      applyAudioSettings(); saveLocal(); render(); return;
    }
    if (target.dataset.quality) {
      state.audioQuality = target.dataset.quality;
      saveLocal(); render();
      toast(`Audio Quality: ${state.audioQuality}`);
      return;
    }
    if (target.dataset.libFilter) {
      state.libFilter = target.dataset.libFilter;
      render(); return;
    }
    if (target.hasAttribute('data-lib-view')) {
      state.libGrid = !state.libGrid;
      render(); return;
    }
    if (target.hasAttribute('data-open-liked')) {
      state.mix = { title: 'Liked Songs', subtitle: `${state.liked.length} favorites`, image: thumbOf(state.liked[0]), tag: 'LIKED' };
      state.mixTracks = state.liked.slice();
      openRoute('playlist'); return;
    }
    if (target.hasAttribute('data-open-offline')) {
      state.mix = { title: 'Offline Downloads', subtitle: `${state.offlineTracks.length} cached tracks`, image: thumbOf(state.offlineTracks[0]), tag: 'OFFLINE' };
      state.mixTracks = state.offlineTracks.slice();
      openRoute('playlist'); return;
    }
    if (target.dataset.tasteGenre) {
      const g = target.dataset.tasteGenre;
      const arr = state.tastePrefs.genres || [];
      state.tastePrefs.genres = arr.includes(g) ? arr.filter(x => x !== g) : [...arr, g];
      render(); return;
    }
    if (target.dataset.tasteArtist) {
      const a = target.dataset.tasteArtist;
      const arr = state.tastePrefs.artists || [];
      state.tastePrefs.artists = arr.includes(a) ? arr.filter(x => x !== a) : [...arr, a];
      render(); return;
    }
    if (target.dataset.tasteSong !== undefined) {
      const tr = (window.__scempyyTasteHits || [])[Number(target.dataset.tasteSong)];
      if (tr) {
        const arr = state.tastePrefs.songs || [];
        const has = arr.some(s => s.title === tr.title && s.artist === tr.artist);
        state.tastePrefs.songs = has ? arr.filter(s => !(s.title === tr.title && s.artist === tr.artist)) : [...arr, tr];
        render();
      }
      return;
    }
    if (target.hasAttribute('data-taste-done')) {
      const tp = state.tastePrefs || { genres: [], artists: [], songs: [] };
      try {
        localStorage.setItem('scempyy_taste_prefs', JSON.stringify(tp));
        localStorage.setItem('scempyy_taste_done', '1');
      } catch {}
      (tp.artists || []).forEach(a => {
        if (!state.followedArtists.some(x => x.toLowerCase() === a.toLowerCase())) state.followedArtists.push(a);
      });
      (tp.songs || []).forEach(s => {
        if (!isLiked(s)) state.liked.unshift({ ...s, image: thumbOf(s) });
      });
      saveLocal(); syncAccountPush();
      state.overlay = '';
      render();
      toast('Your feed is personalized!');
      return;
    }
    if (target.dataset.followArtist !== undefined) {
      const name = target.dataset.followArtist.trim();
      const exists = state.followedArtists.some(a => a.toLowerCase() === name.toLowerCase());
      state.followedArtists = exists ? state.followedArtists.filter(a => a.toLowerCase() !== name.toLowerCase()) : [name, ...state.followedArtists];
      saveLocal(); render();
      toast(exists ? `Unfollowed ${name}` : `Following ${name}`);
      return;
    }
    if (target.dataset.blendPl !== undefined) {
      const payload = {
        name: state.userName || target.dataset.blendPl || 'Friend',
        tracks: state.mixTracks.slice(0, 20).map(t => ({ title: t.title, artist: t.artist, yt: t.yt, image: thumbOf(t), dur: t.dur || 0 }))
      };
      try {
        const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
        const url = `https://scempyy.me/music/?blend=${encodeURIComponent(b64)}`;
        if (navigator.share) navigator.share({ title: `STEREOHEAVEN Blend · ${payload.name}`, url }).catch(() => {});
        else navigator.clipboard?.writeText(url).catch(() => {});
        toast('Blend invite link copied!');
      } catch { toast('Could not create Blend link'); }
      return;
    }
    if (target.hasAttribute('data-handoff-resume')) {
      const ho = state.handoffData;
      if (ho && ho.track) {
        state.handoffData = null;
        const pos = ho.pos || 0;
        playTrackObj(ho.track, true);
        if (pos > 0) setTimeout(() => { if (activeDeck.duration) activeDeck.currentTime = Math.min(activeDeck.duration - 1, pos); }, 1200);
        toast(`Resumed from ${ho.device || 'other device'}`);
        render();
      }
      return;
    }
    if (target.hasAttribute('data-lyric-translate')) {
      if (!state.lyrics.length) return;
      if (state.lyricsTranslated.length === state.lyrics.length) {
        state.lyricsShowTrans = !state.lyricsShowTrans;
        render();
        return;
      }
      state.lyricsTranslating = true;
      render();
      (async () => {
        try {
          const joined = state.lyrics.map(l => l.text).join('\n');
          const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(joined)}`, { signal: AbortSignal.timeout(8000) });
          if (r.ok) {
            const d = await r.json();
            const full = Array.isArray(d[0]) ? d[0].map(seg => seg[0] || '').join('') : '';
            state.lyricsTranslated = full.split('\n');
            state.lyricsShowTrans = true;
          } else { toast('Translation unavailable'); }
        } catch { toast('Translation failed'); }
        state.lyricsTranslating = false;
        render();
      })();
      return;
    }
    if (target.dataset.oauth) {
      const prov = target.dataset.oauth;
      toast(`Connecting ${prov}...`);
      try {
        const r = await fetch(`${API_BASE}/api/music/auth/oauth/config`, { signal: AbortSignal.timeout(5000) });
        const d = await r.json();
        if (d.providers && d.providers[prov]) {
          const redir = window.Capacitor ? 'com.scempyy.app://oauth' : (location.origin + location.pathname);
          const linkQ = state.userToken ? `&link_token=${encodeURIComponent(state.userToken)}` : '';
          const oauthUrl = `${API_BASE}/api/music/auth/oauth/start?provider=${encodeURIComponent(prov)}&redirect=${encodeURIComponent(redir)}${linkQ}`;
          if (window.ScempyyNativeMedia?.openOAuth) window.ScempyyNativeMedia.openOAuth(oauthUrl);
          else if (window.Capacitor) window.open(oauthUrl, '_system');
          else location.href = oauthUrl;
        } else {
          toast(`${prov.toUpperCase()} OAuth ready — set ${prov.toUpperCase()}_CLIENT_ID on server`);
        }
      } catch { toast('Could not reach OAuth server'); }
      return;
    }
    if (target.dataset.nextpoolPlay !== undefined) {
      const t = (window.__scempyyNextPool || [])[Number(target.dataset.nextpoolPlay)];
      if (t) { state.queueSeedTrack = t; state.overlay = ''; playTrackObj(t, true); }
      return;
    }
    if (target.dataset.statsSub !== undefined) {
      state.statsSubView = target.dataset.statsSub;
      render();
      return;
    }
    if (target.dataset.statsPickMonth) {
      state.statsMode = 'monthly';
      state.statsMonth = target.dataset.statsPickMonth;
      state.statsSubView = '';
      render();
      return;
    }
    if (target.dataset.statsMode) {
      state.statsMode = target.dataset.statsMode;
      state.statsSubView = '';
      render();
      return;
    }
    if (target.dataset.statsStep !== undefined) {
      const delta = Number(target.dataset.statsStep);
      const [y, m] = (state.statsMonth || _ymNow()).split('-').map(Number);
      const dt = state.statsMode === 'yearly' ? new Date(y + delta, m - 1, 1) : new Date(y, m - 1 + delta, 1);
      const nextYm = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      if (nextYm <= _ymNow()) { state.statsMonth = nextYm; render(); }
      return;
    }
    if (target.hasAttribute('data-vfx-cycle')) {
      const modes = ['HYPER', 'CYBER', 'AURORA', 'OFF'];
      state.vfxMode = modes[(modes.indexOf(state.vfxMode) + 1) % modes.length];
      localStorage.setItem('scempyy_vfx_mode', state.vfxMode);
      render(); return;
    }
    if (target.hasAttribute('data-server-autovibe')) {
      const vibe = (state.current?.vibes || ['dhh'])[0];
      toast('Fetching Auto-Vibe set...');
      try {
        const r = await fetch(`${API_BASE}/api/music/autovibe?vibe=${encodeURIComponent(vibe)}&yt=${encodeURIComponent(state.current?.yt || '')}`);
        const d = await r.json();
        if (Array.isArray(d.tracks) && d.tracks.length) {
          state.queue = d.tracks;
          saveLocal(); toast(`Auto-Vibe queued ${d.tracks.length} tracks`);
        }
      } catch { toast('Auto-Vibe unavailable'); }
      return;
    }
    if (target.hasAttribute('data-ai-dj-prompt')) {
      const q = prompt('Tell AI DJ your mood (e.g. gym dhh, late night lofi, sad punjabi):');
      if (!q) return;
      toast('Mixing AI DJ set...');
      try {
        const r = await fetch(`${API_BASE}/api/music/ai_dj`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: q }) });
        const d = await r.json();
        if (Array.isArray(d.tracks) && d.tracks.length) {
          state.queue = d.tracks.slice(1);
          state.aiDjReply = d.message || `Queued ${d.tracks.length} tracks`;
          playTrackObj(d.tracks[0], true);
        }
      } catch { toast('AI DJ unavailable'); }
      return;
    }
    if (target.hasAttribute('data-sleep-cycle')) {
      clearTimeout(state.sleepTimerId);
      if (state.sleepEndAt) { state.sleepEndAt = 0; toast('Sleep timer OFF'); render(); return; }
      state.sleepEndAt = Date.now() + 30 * 60 * 1000;
      state.sleepTimerId = setTimeout(() => { togglePlay(false); state.sleepEndAt = 0; toast('Sleep timer paused playback'); }, 30 * 60 * 1000);
      toast('Sleep timer set for 30 min'); render(); return;
    }
    if (target.hasAttribute('data-ab-cycle')) {
      if (state.abLoop.a == null) state.abLoop.a = state.curTime;
      else if (state.abLoop.b == null) state.abLoop.b = Math.max(state.abLoop.a + 2, state.curTime);
      else state.abLoop = { a: null, b: null };
      render(); return;
    }
    if (target.hasAttribute('data-cue-set')) { state.cuePoint = state.curTime; toast(`Cue set @ ${fmtTime(state.cuePoint)}`); render(); return; }
    if (target.hasAttribute('data-cue-jump')) { if (state.cuePoint != null) { activeDeck.currentTime = state.cuePoint; } return; }
    if (target.dataset.sfx) {
      initAudioGraph();
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime, pad = target.dataset.sfx;
      const g = audioCtx.createGain(); g.connect(audioCtx.destination);
      if (pad === 'airhorn') {
        [370, 466, 554].forEach(f => {
          const o = audioCtx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, now);
          o.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.55); o.connect(g); o.start(now); o.stop(now + 0.58);
        });
        g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      } else if (pad === 'drop') {
        const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, now);
        o.frequency.exponentialRampToValueAtTime(34, now + 0.7);
        g.gain.setValueAtTime(0.6, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        o.connect(g); o.start(now); o.stop(now + 0.74);
      } else if (pad === 'laser') {
        const o = audioCtx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(1400, now);
        o.frequency.exponentialRampToValueAtTime(120, now + 0.28);
        g.gain.setValueAtTime(0.32, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        o.connect(g); o.start(now); o.stop(now + 0.32);
      } else {
        const o = audioCtx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(180, now);
        o.frequency.exponentialRampToValueAtTime(1320, now + 0.75);
        g.gain.setValueAtTime(0.04, now); g.gain.linearRampToValueAtTime(0.26, now + 0.65); g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
        o.connect(g); o.start(now); o.stop(now + 0.82);
      }
      return;
    }
    if (target.hasAttribute('data-split-toggle')) {
      state.splitDualOn = !state.splitDualOn;
      if (state.splitDualOn) {
        const pool = [...baseTracks, ...punjabiTracks];
        const second = pool[state.splitTrackIdx] || state.queue[0] || baseTracks[1] || punjabiTracks[0];
        if (second) {
          const url = await resolveStream(second);
          if (url) { splitAudio.src = url; splitAudio.play().catch(() => {}); toast(`Split Deck: ${second.title}`); }
        }
      } else { splitAudio.pause(); splitAudio.src = ''; }
      applyAudioSettings(); render(); return;
    }
    if (target.hasAttribute('data-split-next')) {
      const pool = [...baseTracks, ...punjabiTracks];
      if (!pool.length) return;
      state.splitTrackIdx = (state.splitTrackIdx + 1) % Math.min(pool.length, 40);
      state.splitDualOn = true;
      const second = pool[state.splitTrackIdx];
      const url = await resolveStream(second);
      if (url) { splitAudio.src = url; splitAudio.play().catch(() => {}); toast(`Split Deck: ${second.title}`); }
      applyAudioSettings(); render(); return;
    }
    if (target.hasAttribute('data-pick-pl-list')) {
      const list = (window.__scempyyLists || {})[target.dataset.pickPlList] || [];
      const track = list[Number(target.dataset.pickPlIdx)];
      if (track) { state.pendingAddTrack = track; state.overlay = 'AddToPlaylist'; render(); }
      return;
    }
    if (target.hasAttribute('data-add-to-pl')) {
      const pn = target.dataset.addToPl;
      if (pn && state.pendingAddTrack) {
        customPlaylists[pn] = customPlaylists[pn] || [];
        if (!customPlaylists[pn].some(x => (x.yt && state.pendingAddTrack.yt && x.yt === state.pendingAddTrack.yt) || (x.id && x.id === state.pendingAddTrack.id) || (x.title === state.pendingAddTrack.title && x.artist === state.pendingAddTrack.artist))) {
          customPlaylists[pn].push(state.pendingAddTrack);
        }
        saveLocal(); syncAccountPush();
        toast(`Added to ${pn}`);
        state.pendingAddTrack = null; state.overlay = ''; render();
      }
      return;
    }
    if (target.hasAttribute('data-ren-pl')) {
      const oldName = target.dataset.renPl;
      const nn = prompt('Rename playlist:', oldName);
      if (nn && nn.trim() && nn.trim() !== oldName && customPlaylists[oldName]) {
        customPlaylists[nn.trim()] = customPlaylists[oldName];
        delete customPlaylists[oldName];
        if (state.mix?.title === oldName) state.mix.title = nn.trim();
        saveLocal(); syncAccountPush(); render(); toast(`Renamed to ${nn.trim()}`);
      }
      return;
    }
    if (target.hasAttribute('data-del-pl')) {
      const pn = target.dataset.delPl;
      if (pn && customPlaylists[pn] && confirm(`Delete playlist "${pn}"?`)) {
        delete customPlaylists[pn];
        saveLocal(); syncAccountPush(); openRoute('library'); toast(`Deleted ${pn}`);
      }
      return;
    }
    if (target.hasAttribute('data-scan-sinks')) {
      if (navigator.mediaDevices?.enumerateDevices) {
        const devs = await navigator.mediaDevices.enumerateDevices();
        state.splitDevices = devs.filter(d => d.kind === 'audiooutput');
        render(); toast(`Found ${state.splitDevices.length} audio output device(s)`);
      } else toast('Audio output selection requires Chromium');
      return;
    }
    if (target.dataset.sinkId) {
      if (typeof activeDeck.setSinkId === 'function') {
        try { await activeDeck.setSinkId(target.dataset.sinkId); toast('Switched audio output device'); } catch { toast('Output switch blocked'); }
      }
      return;
    }
    if (target.dataset.lyrOff !== undefined) { state.lyricsOffset += Number(target.dataset.lyrOff); render(); return; }
    if (target.dataset.lyricTime !== undefined && target.dataset.lyricTime !== '') {
      const sec = Number(target.dataset.lyricTime);
      if (ytFallbackActive && ytPlayer) ytPlayer.seekTo(sec);
      else activeDeck.currentTime = sec;
      return;
    }
    if (target.hasAttribute('data-create-pl')) {
      const name = prompt('New playlist name:');
      if (!name || !name.trim()) return;
      customPlaylists[name.trim()] = customPlaylists[name.trim()] || [];
      saveLocal(); syncAccountPush(); render(); toast(`Created ${name.trim()}`); return;
    }
    if (target.hasAttribute('data-import-pl')) {
      const url = prompt('Paste Spotify or YouTube playlist URL:');
      if (!url) return;
      toast('Importing playlist...');
      try {
        const r = await fetch(`${API_BASE}/api/music/import_url`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
        const d = await r.json().catch(() => ({}));
        if (r.ok && Array.isArray(d.tracks) && d.tracks.length) {
          const base = (d.name || d.title || 'Imported Mix').trim();
          let pname = base;
          let n = 2;
          while (Object.prototype.hasOwnProperty.call(customPlaylists, pname)) { pname = `${base} (${n++})`; }
          customPlaylists[pname] = d.tracks;
          saveLocal(); syncAccountPush();
          state.mix = { title: pname, subtitle: 'Imported Playlist', image: thumbOf(d.tracks[0]), tag: 'CLOUD' };
          state.mixTracks = d.tracks;
          const hasSk = (Array.isArray(d.skipped) && d.skipped.length > 0) || Boolean(d.warning);
          state.importReport = { name: pname, imported: d.tracks.length, total: d.total_count || d.tracks.length, skipped: d.skipped || [], warning: d.warning || '' };
          state.overlay = hasSk ? 'ImportReport' : '';
          openRoute('playlist');
          toast(`Imported "${pname}" (${d.tracks.length} tracks)`);
        } else toast(d.error || 'Import failed');
      } catch { toast('Import failed'); }
      return;
    }
    if (target.dataset.authMode) {
      state.authMode = target.dataset.authMode; state.acctErr = ''; state.acctMsg = ''; render(); return;
    }
    if (target.hasAttribute('data-toggle-pw')) {
      state.showPw = !state.showPw;
      ['auth-p', 'cp-cur', 'cp-new', 'fp-new-pw'].forEach(id => {
        const inp = document.getElementById(id);
        if (inp) inp.type = state.showPw ? 'text' : 'password';
      });
      app.querySelectorAll('[data-toggle-pw]').forEach(b => { b.textContent = state.showPw ? 'Hide' : 'Show'; });
      return;
    }
    if (target.hasAttribute('data-save-profile-setup')) {
      const dob = (document.getElementById('prof-dob')?.value || '').trim();
      const gender = (document.getElementById('prof-gender')?.value || '').trim();
      const lang = (document.getElementById('prof-lang')?.value || '').trim();
      if (!dob || !gender) {
        state.acctErr = 'Please enter your Date of Birth and Gender to continue.';
        render(); return;
      }
      state.acctErr = '';
      state.userDob = dob; localStorage.setItem('scempyy_user_dob', dob);
      state.userGender = gender; localStorage.setItem('scempyy_user_gender', gender);
      if (lang) { state.userLang = lang; localStorage.setItem('scempyy_user_lang', lang); }
      await syncAccountPush();
      state.overlay = '';
      render();
      toast('Profile saved — mixes personalized!');
      return;
    }
    if (target.hasAttribute('data-continue-guest')) {
      localStorage.setItem('scempyy_auth_seen', '1');
      state.overlay = ''; render(); toast('Listening in Guest Mode'); return;
    }
    if (target.dataset.auth) {
      const u = (document.getElementById('auth-u')?.value || '').trim();
      const p = document.getElementById('auth-p')?.value || '';
      const em = (document.getElementById('auth-email')?.value || '').trim();
      const dob = (document.getElementById('auth-dob')?.value || '').trim();
      const gender = (document.getElementById('auth-gender')?.value || '').trim();
      const lang = (document.getElementById('auth-lang')?.value || '').trim();
      if (!u || !p) { state.acctErr = 'Enter username & password'; render(); return; }
      const guestLiked = state.liked.slice();
      const guestPls = JSON.parse(JSON.stringify(customPlaylists));
      state.acctBusy = true; state.acctErr = ''; render();
      try {
        const r = await fetch(`${API_BASE}/api/music/auth/${target.dataset.auth}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: u, password: p, email: em, dob, gender, lang, device_name: devName })
        });
        const d = await r.json();
        state.acctBusy = false;
        if (r.ok && d.token) {
          resetSessionState();
          state.userToken = d.token; state.userName = d.username || u; state.acctErr = '';
          if (dob) { state.userDob = dob; localStorage.setItem('scempyy_user_dob', dob); }
          if (gender) { state.userGender = gender; localStorage.setItem('scempyy_user_gender', gender); }
          if (lang) { state.userLang = lang; localStorage.setItem('scempyy_user_lang', lang); }
          localStorage.setItem('scempyy_user_tok', state.userToken);
          localStorage.setItem('scempyy_user_token', state.userToken);
          localStorage.setItem('scempyy_user_name', state.userName);
          localStorage.setItem('scempyy_auth_seen', '1');
          try { window.ScempyyNativeMedia?.saveAuth?.(state.userToken, state.userName, state.userEmail || ''); } catch {}
          await syncAccountPull(guestLiked, guestPls);
          fetchSessions();
          if (state.current) fetchPostQueueRecs(true);
          state.overlay = target.dataset.auth === 'register' ? 'TastePicker' : '';
          render(); toast(`Welcome, ${state.userName}`);
        } else { state.acctErr = d.error || 'Auth failed'; render(); }
      } catch { state.acctBusy = false; state.acctErr = 'Network error'; render(); }
      return;
    }
    if (target.hasAttribute('data-save-email')) {
      const em = (document.getElementById('acct-email-inp')?.value || '').trim();
      state.acctBusy = true; state.acctErr = ''; state.acctMsg = ''; render();
      try {
        const r = await fetch(`${API_BASE}/api/music/auth/profile`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.userToken}` },
          body: JSON.stringify({ email: em })
        });
        const d = await r.json();
        state.acctBusy = false;
        if (r.ok) {
          state.userEmail = d.email || '';
          localStorage.setItem('scempyy_user_email', state.userEmail);
          try { window.ScempyyNativeMedia?.saveAuth?.(state.userToken, state.userName, state.userEmail); } catch {}
          state.acctMsg = 'Recovery email saved';
        }
        else state.acctErr = d.error || 'Save failed';
      } catch { state.acctBusy = false; state.acctErr = 'Network error'; }
      render(); return;
    }
    if (target.hasAttribute('data-change-pw')) {
      const cur = document.getElementById('cp-cur')?.value || '';
      const nw = document.getElementById('cp-new')?.value || '';
      if (!cur || nw.length < 6) { state.acctErr = 'Enter current password & new password (min 6 chars)'; render(); return; }
      state.acctBusy = true; state.acctErr = ''; state.acctMsg = ''; render();
      try {
        const r = await fetch(`${API_BASE}/api/music/auth/change_password`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.userToken}` },
          body: JSON.stringify({ current_password: cur, new_password: nw })
        });
        const d = await r.json();
        state.acctBusy = false;
        if (r.ok) { state.acctMsg = 'Password updated & other sessions signed out'; fetchSessions(); }
        else state.acctErr = d.error || 'Update failed';
      } catch { state.acctBusy = false; state.acctErr = 'Network error'; }
      render(); return;
    }
    if (target.hasAttribute('data-revoke-others')) {
      try {
        await fetch(`${API_BASE}/api/music/auth/revoke_all`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.userToken}` },
          body: JSON.stringify({ keep_current: true })
        });
        await fetchSessions();
        toast('Other sessions signed out');
      } catch { toast('Could not revoke sessions'); }
      return;
    }
    if (target.hasAttribute('data-fp-send')) {
      const em = (document.getElementById('fp-email')?.value || '').trim().toLowerCase();
      if (!em) { state.acctErr = 'Enter your registered email'; render(); return; }
      state.forgotEmail = em; state.acctBusy = true; state.acctErr = ''; render();
      try {
        const r = await fetch(`${API_BASE}/api/music/auth/forgot_password`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em })
        });
        const d = await r.json();
        state.acctBusy = false;
        if (r.ok) { state.authMode = 'otp'; state.acctMsg = d.message || 'Check your email'; }
        else state.acctErr = d.error || 'Recovery unavailable';
      } catch { state.acctBusy = false; state.acctErr = 'Network error'; }
      render(); return;
    }
    if (target.hasAttribute('data-fp-verify')) {
      const otp = (document.getElementById('fp-otp')?.value || '').trim();
      if (!otp) { state.acctErr = 'Enter 6-digit code'; render(); return; }
      state.forgotOtp = otp; state.acctBusy = true; state.acctErr = ''; render();
      try {
        const r = await fetch(`${API_BASE}/api/music/auth/verify_otp`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: state.forgotEmail, otp })
        });
        const d = await r.json();
        state.acctBusy = false;
        if (r.ok) state.authMode = 'reset';
        else state.acctErr = d.error || 'Invalid code';
      } catch { state.acctBusy = false; state.acctErr = 'Network error'; }
      render(); return;
    }
    if (target.hasAttribute('data-fp-reset')) {
      const nw = document.getElementById('fp-new-pw')?.value || '';
      if (nw.length < 6) { state.acctErr = 'New password must be at least 6 chars'; render(); return; }
      state.acctBusy = true; state.acctErr = ''; render();
      try {
        const r = await fetch(`${API_BASE}/api/music/auth/reset_password`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: state.forgotEmail, otp: state.forgotOtp, new_password: nw })
        });
        const d = await r.json();
        state.acctBusy = false;
        if (r.ok) { state.authMode = 'login'; state.acctMsg = 'Password reset! Log in with your new password.'; }
        else state.acctErr = d.error || 'Reset failed';
      } catch { state.acctBusy = false; state.acctErr = 'Network error'; }
      render(); return;
    }
    if (target.hasAttribute('data-logout')) {
      if (state.userToken) fetch(`${API_BASE}/api/music/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${state.userToken}` } }).catch(() => {});
      nativeStreamActive = false;
      state.userWantedPlay = false;
      state.playing = false;
      try { audioA.pause(); audioA.src = ''; audioB.pause(); audioB.src = ''; } catch {}
      try { stopYt(); } catch {}
      try { window.ScempyyNativeMedia?.stop?.(); } catch {}
      state.userToken = ''; state.userName = ''; state.userEmail = ''; state.sessionsList = []; state.authMode = 'login';
      state.userAvatar = ''; state.userDob = ''; state.userGender = ''; state.userLang = ''; state.linkedOAuth = [];
      state.tastePrefs = { genres: [], artists: [], songs: [] };
      state.current = null;
      state.overlay = '';
      resetSessionState();
      saveLocal();
      ['scempyy_user_tok', 'scempyy_user_token', 'scempyy_user_name', 'scempyy_user_email', 'scempyy_user_avatar', 'scempyy_user_dob', 'scempyy_user_gender', 'scempyy_user_lang', 'scempyy_taste_prefs', 'scempyy_taste_done', 'scempyy_current', 'scempyy_cur_time'].forEach(k => localStorage.removeItem(k));
      try { window.ScempyyNativeMedia?.clearAuth?.(); } catch {}
      try { sessionStorage.removeItem('scempyy_unlocked_pls'); } catch {}
      render(); toast('Logged out'); return;
    }
    if (target.hasAttribute('data-copy-party')) {
      navigator.clipboard?.writeText(target.dataset.copyParty).catch(() => {});
      toast('Party link copied!'); return;
    }
    if (target.hasAttribute('data-party-role')) {
      state.partyRole = target.dataset.partyRole === 'host' ? 'host' : 'listener';
      localStorage.setItem('scempyy_party_role', state.partyRole);
      render(); return;
    }
    if (target.hasAttribute('data-remote-cmd')) {
      if (!state.partyRoomCode) { toast('Connect to a party room first'); return; }
      partyAction({ action: 'remote', target_device: target.dataset.remoteCmd, command: 'next' });
      toast(`Sent remote Next to ${target.dataset.remoteCmd}`); return;
    }
    if (target.hasAttribute('data-party-upvote')) {
      const k = target.dataset.partyUpvote;
      const v = (state.partyVotes || []).find(x => (x.yt || x.title) === k);
      if (v) {
        partyAction({ action: 'vote', track: v });
        toast(`Upvoted: ${v.title}`);
      }
      return;
    }
    if (target.hasAttribute('data-party-join')) {
      const code = (document.getElementById('party-code-inp')?.value || 'SCEMPYY').trim();
      state.partyRoomCode = code; localStorage.setItem('scempyy_party_code', code);
      startPartyPolling(); toast(`Connected to room: ${code}`); return;
    }
    if (target.hasAttribute('data-party-vote')) {
      if (!state.partyRoomCode) { toast('Join a party room first'); return; }
      partyAction({ action: 'vote', track: state.current });
      toast(`Nominated: ${state.current.title}`); return;
    }
    if (target.hasAttribute('data-back')) { if (!window.__scempyyGoBack || !window.__scempyyGoBack()) history.back(); return; }
    if (target.hasAttribute('data-forward')) { history.forward(); }
  });

  app.addEventListener('change', async event => {
    const t = event.target;
    if (t.id === 'split-track-sel') {
      state.splitTrackIdx = Number(t.value) || 0;
      if (state.splitDualOn) {
        const pool = [...baseTracks, ...punjabiTracks];
        const second = pool[state.splitTrackIdx];
        if (second) {
          const url = await resolveStream(second);
          if (url) { splitAudio.src = url; splitAudio.play().catch(() => {}); toast(`Split Deck: ${second.title}`); }
        }
      }
      render();
    }
  });

  let dragPayload = null;
  app.addEventListener('dragstart', e => {
    const row = e.target.closest?.('.track-row[draggable]');
    if (!row) return;
    const list = (window.__scempyyLists || {})[row.dataset.dragList] || [];
    dragPayload = list[Number(row.dataset.dragIdx)] || null;
    const dz = document.getElementById('queue-dropzone');
    if (dz && dragPayload) dz.classList.add('active');
    if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'copy'; try { e.dataTransfer.setData('text/plain', dragPayload?.title || ''); } catch {} }
  });
  app.addEventListener('dragover', e => {
    const dz = e.target.closest?.('#queue-dropzone');
    if (dz) { e.preventDefault(); dz.classList.add('over'); }
  });
  app.addEventListener('dragleave', e => {
    const dz = e.target.closest?.('#queue-dropzone');
    if (dz) dz.classList.remove('over');
  });
  app.addEventListener('drop', e => {
    const dz = e.target.closest?.('#queue-dropzone');
    if (dz && dragPayload) {
      e.preventDefault();
      state.queue.push(dragPayload);
      saveLocal(); syncAccountPush();
      toast(`Queued: ${dragPayload.title}`);
      render();
    }
    dragPayload = null;
    document.getElementById('queue-dropzone')?.classList.remove('active', 'over');
  });
  app.addEventListener('dragend', () => {
    dragPayload = null;
    document.getElementById('queue-dropzone')?.classList.remove('active', 'over');
  });

  // Mobile swipe-right-to-queue on track rows (touch + scroll safe)
  let swipeState = null;
  let suppressClickUntil = 0;
  app.addEventListener('click', e => {
    if (Date.now() < suppressClickUntil && e.target.closest?.('.track-row')) {
      e.preventDefault(); e.stopPropagation();
    }
  }, true);
  app.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    const row = e.target.closest?.('.track-row');
    if (!row || e.target.closest?.('button.icon-button')) return;
    swipeState = { row, x0: e.touches[0].clientX, y0: e.touches[0].clientY, dx: 0, locked: '' };
  }, { passive: true });
  app.addEventListener('touchmove', e => {
    if (!swipeState || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - swipeState.x0;
    const dy = e.touches[0].clientY - swipeState.y0;
    if (!swipeState.locked) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { swipeState = null; return; }
      if (dx > 12 && dx > Math.abs(dy) * 1.3) swipeState.locked = 'h';
      else if (dx < -10) { swipeState = null; return; }
      else return;
    }
    swipeState.dx = Math.max(0, Math.min(dx, 96));
    swipeState.row.classList.add('swiping');
    swipeState.row.style.transform = `translateX(${swipeState.dx}px)`;
    const badge = swipeState.row.querySelector('.swipe-queue-badge');
    if (badge) badge.style.opacity = String(Math.min(1, swipeState.dx / 72));
  }, { passive: true });
  const finishSwipe = () => {
    if (!swipeState) return;
    const { row, dx, locked } = swipeState;
    swipeState = null;
    row.classList.remove('swiping');
    row.style.transform = '';
    const badge = row.querySelector('.swipe-queue-badge');
    if (badge) badge.style.opacity = '0';
    if (locked === 'h' && dx >= 72) {
      suppressClickUntil = Date.now() + 350;
      const list = (window.__scempyyLists || {})[row.dataset.dragList] || [];
      const track = list[Number(row.dataset.dragIdx)];
      if (track) {
        state.queue.push(track);
        saveLocal(); syncAccountPush();
        toast(`Added to queue: ${track.title}`);
      }
    }
  };
  app.addEventListener('touchend', finishSwipe, { passive: true });
  app.addEventListener('touchcancel', finishSwipe, { passive: true });

  app.addEventListener('submit', async e => {
    if (e.target.id === 'search-form') {
      e.preventDefault();
      const inp = document.getElementById('search-input');
      if (inp) inp.blur();
      try { if (window.ScempyyNativeMedia?.hideKeyboard) window.ScempyyNativeMedia.hideKeyboard(); } catch {}
      runOnlineSearch(state.search);
      return;
    }
    if (e.target.id === 'unlock-pl-form') {
      e.preventDefault();
      const pw = (document.getElementById('unlock-pl-pw')?.value || '').trim();
      const name = state.unlockPl?.name;
      if (!name || !pw) { state.unlockPl.error = 'Enter playlist password'; render(); return; }
      state.unlockPl.busy = true; state.unlockPl.error = ''; render();
      try {
        const hdrs = { 'Content-Type': 'application/json' };
        if (state.userToken) hdrs.Authorization = `Bearer ${state.userToken}`;
        const r = await fetch(`${API_BASE}/api/music/playlist`, {
          method: 'POST', headers: hdrs, body: JSON.stringify({ name, password: pw })
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.ok) {
          const map = getUnlockedMap();
          map[name] = d.tracks || [];
          try { sessionStorage.setItem('scempyy_unlocked_pls', JSON.stringify(map)); } catch {}
          state.unlockPl = { name: '', showPw: false, busy: false, error: '' };
          state.overlay = '';
          state.mix = { title: name, subtitle: 'Protected Playlist', image: thumbOf((d.tracks || [])[0]), tag: 'UNLOCKED' };
          state.mixTracks = d.tracks || [];
          try { const pt = JSON.parse(localStorage.getItem('scempyy_pl_thumbs') || '{}'); pt[name] = (d.tracks || []).slice(0, 4); localStorage.setItem('scempyy_pl_thumbs', JSON.stringify(pt)); } catch {}
          openRoute('playlist');
          toast(`Unlocked ${name}`);
        } else {
          state.unlockPl.busy = false;
          state.unlockPl.error = d.error || (r.status === 401 ? 'Wrong playlist password' : `Unlock failed (${r.status})`);
          render();
          setTimeout(() => document.getElementById('unlock-pl-pw')?.focus(), 20);
        }
      } catch {
        state.unlockPl.busy = false;
        state.unlockPl.error = 'Network error — could not verify password';
        render();
      }
    }
  });

  let miniSwipeX = null;
  let pageSwipeStart = null;
  let npSwipeStart = null;
  const swipeTabs = ['home', 'search', 'library', 'party'];
  app.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    if (e.target.closest?.('.player')) { miniSwipeX = e.touches[0].clientX; return; }
    const npSheet = e.target.closest?.('.sheet.now-playing');
    if (state.overlay === 'Now Playing' && npSheet && npSheet.scrollTop <= 2 && !e.target.closest?.('input[type="range"]')) {
      npSwipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
      return;
    }
    if (state.overlay || e.target.closest?.('.mix-grid, .recent-grid, .chips, .stats-insights, .studio-tabs, .track-row, input, textarea, select')) return;
    pageSwipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  app.addEventListener('touchend', e => {
    if (npSwipeStart && e.changedTouches.length) {
      const dy = e.changedTouches[0].clientY - npSwipeStart.y;
      const dx = e.changedTouches[0].clientX - npSwipeStart.x;
      const dt = Date.now() - npSwipeStart.t;
      npSwipeStart = null;
      if (dt < 600 && dy > 90 && dy > Math.abs(dx) * 1.5 && state.overlay === 'Now Playing') {
        state.overlay = ''; render();
      }
      return;
    }
    if (miniSwipeX != null && e.changedTouches.length) {
      const dx = e.changedTouches[0].clientX - miniSwipeX;
      miniSwipeX = null;
      if (Math.abs(dx) >= 65 && !e.target.closest?.('input[type="range"]')) {
        if (dx < 0) advance(1); else advance(-1);
      }
      return;
    }
    if (!pageSwipeStart || !e.changedTouches.length || state.overlay) { pageSwipeStart = null; return; }
    const dx = e.changedTouches[0].clientX - pageSwipeStart.x;
    const dy = e.changedTouches[0].clientY - pageSwipeStart.y;
    const dt = Date.now() - pageSwipeStart.t;
    pageSwipeStart = null;
    if (dt > 550 || Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const curIdx = swipeTabs.indexOf(state.route);
    if (curIdx === -1) {
      if (dx > 0) window.__scempyyGoBack?.();
      else { state.pageAnim = true; openRoute('home'); }
      return;
    }
    if (dx < 0 && curIdx < swipeTabs.length - 1) {
      openRoute(swipeTabs[curIdx + 1]);
    } else if (dx > 0 && curIdx > 0) {
      routeHistory.push(state.route);
      if (routeHistory.length > 30) routeHistory.shift();
      state.route = swipeTabs[curIdx - 1];
      state.pageAnim = 'back';
      location.hash = `/${state.route}`;
      render();
      window.scrollTo(0, 0);
    }
  }, { passive: true });

  app.addEventListener('input', event => {
    const t = event.target;
    if (t.id === 'pl-filter-inp') {
      const start = t.selectionStart;
      state.plSearch = t.value;
      render();
      const inp = document.getElementById('pl-filter-inp');
      if (inp) { inp.focus(); inp.setSelectionRange(start, start); }
      return;
    }
    if (t.id === 'party-dev-inp') {
      state.partyDevName = t.value;
      localStorage.setItem('scempyy_party_dev', t.value);
      return;
    }
    if (t.id === 'auth-p') {
      const bar = document.getElementById('pw-strength-fill');
      if (bar) {
        const v = t.value || '';
        let sc = 0;
        if (v.length >= 6) sc += 30;
        if (v.length >= 10) sc += 25;
        if (/[A-Z]/.test(v) && /[0-9]/.test(v)) sc += 25;
        if (/[^a-zA-Z0-9]/.test(v)) sc += 20;
        bar.style.width = `${Math.min(100, sc)}%`;
        bar.style.background = sc < 50 ? '#ff86a8' : sc < 80 ? '#c1aaff' : '#91eaf3';
      }
      return;
    }
    if (t.id === 'taste-search-inp') {
      state.tasteSearch = t.value;
      const updateTasteDom = () => {
        const box = document.getElementById('taste-results');
        if (!box) return;
        const tp = state.tastePrefs || { genres: [], artists: [], songs: [] };
        const q = (state.tasteSearch || '').trim().toLowerCase();
        const localHits = q ? [...baseTracks, ...punjabiTracks, ...maaTracks].filter(tr => `${tr.title} ${tr.artist}`.toLowerCase().includes(q)).slice(0, 6) : [];
        const hits = [...localHits, ...(state.tasteResults || []).filter(r => !localHits.some(l => l.yt && l.yt === r.yt))].slice(0, 6);
        window.__scempyyTasteHits = hits;
        box.innerHTML = hits.map((tr, i) => {
          const picked = (tp.songs || []).some(s => s.title === tr.title && s.artist === tr.artist);
          return `<button type="button" data-taste-song="${i}"><span><strong>${esc(tr.title)}</strong><small>${esc(tr.artist)}</small></span><span>${picked ? '✓ Added' : '+ Add'}</span></button>`;
        }).join('');
      };
      updateTasteDom();
      clearTimeout(searchDebounce);
      const q = (state.tasteSearch || '').trim();
      if (q.length >= 2) {
        searchDebounce = setTimeout(async () => {
          try {
            const r = await fetch(`${API_BASE}/api/music/search?q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(6000) });
            if (r.ok) {
              const d = await r.json();
              state.tasteResults = Array.isArray(d.tracks) ? d.tracks : (Array.isArray(d.results) ? d.results : []);
              if (state.overlay === 'TastePicker') updateTasteDom();
            }
          } catch {}
        }, 300);
      }
      return;
    }
    if (t.id === 'search-input') {
      const start = t.selectionStart;
      state.search = t.value;
      const results = app.querySelector('.search-results');
      if (results) results.innerHTML = searchResultsHtml();
      const input = app.querySelector('#search-input');
      if (input) { input.focus(); input.setSelectionRange(start, start); }
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        const q = (state.search || '').trim();
        if (q.length >= 2) {
          state.recentSearches = [q, ...state.recentSearches.filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 10);
          saveLocal();
        }
        runOnlineSearch(state.search);
      }, 300);
      return;
    }
    if (t.id === 'p-seek' || t.id === 'm-seek') {
      const sec = (Number(t.value) / 1000) * (state.durTime || state.current?.dur || 180);
      if (nativeStreamActive && window.ScempyyNativeMedia?.seekNative) window.ScempyyNativeMedia.seekNative(sec);
      else if (ytFallbackActive && ytPlayer && ytReady) ytPlayer.seekTo(sec);
      else if (activeDeck.duration) activeDeck.currentTime = sec;
      state.curTime = sec; updateProgressDom(); return;
    }
    if (t.id === 'p-vol') { state.volume = Number(t.value); state.muted = false; applyAudioSettings(); saveLocal(); return; }
    if (t.dataset.set) {
      const k = t.dataset.set;
      state[k] = Number(t.value);
      applyAudioSettings();
      saveLocal();
      const lbl = t.closest('.studio-ctrl')?.querySelector('label span');
      if (lbl) {
        if (k === 'bassGain') lbl.textContent = `+${state[k]}dB`;
        else if (k === 'crossfadeSec') lbl.textContent = `${state[k]}s`;
        else if (k === 'echoMix' || k === 'djFader') lbl.textContent = `${state[k]}%`;
        else if (k === 'speed') lbl.textContent = `${state[k]}x`;
      }
      return;
    }
    if (t.dataset.eqBand !== undefined) { state.eqGains[Number(t.dataset.eqBand)] = Number(t.value); state.eqPreset = 'Custom'; applyAudioSettings(); saveLocal(); }
  });

  app.addEventListener('change', e => {
    if (e.target && e.target.id === 'pfp-file-inp' && e.target.files?.[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = async () => {
          const c = document.createElement('canvas');
          c.width = 128; c.height = 128;
          const ctx = c.getContext('2d');
          const s = Math.min(img.width, img.height);
          ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 128, 128);
          const dataUrl = c.toDataURL('image/jpeg', 0.72);
          state.userAvatar = dataUrl;
          try { localStorage.setItem('scempyy_user_avatar', dataUrl); } catch {}
          render();
          await syncAccountPush();
          toast('Profile picture updated!');
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    }
    if (e.target && e.target.id === 'pl-cover-inp' && e.target.files?.[0] && state.mix?.title) {
      const file = e.target.files[0];
      const plTitle = state.mix.title;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = 320; c.height = 320;
          const ctx = c.getContext('2d');
          const s = Math.min(img.width, img.height);
          ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 320, 320);
          const dataUrl = c.toDataURL('image/jpeg', 0.82);
          state.playlistCovers = state.playlistCovers || {};
          state.playlistCovers[plTitle] = dataUrl;
          try { localStorage.setItem('scempyy_pl_covers', JSON.stringify(state.playlistCovers)); } catch {}
          state.mix.image = dataUrl;
          render();
          toast('Playlist cover updated!');
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    }
  });
  window.addEventListener('pagehide', () => saveLocal());
  window.addEventListener('hashchange', () => { state.route = location.hash.slice(2) || 'home'; render(); });
  window.addEventListener('keydown', e => {
    const tag = (e.target?.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea';
    if (e.key === 'Escape' && state.overlay) { state.overlay = ''; render(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openRoute('search'); setTimeout(() => app.querySelector('#search-input')?.focus(), 0); return; }
    if ((e.metaKey || e.ctrlKey) && e.key === '/') { e.preventDefault(); state.overlay = state.overlay === 'Shortcuts' ? '' : 'Shortcuts'; render(); return; }
    if (typing) return;
    if (e.key === '?') { state.overlay = state.overlay === 'Shortcuts' ? '' : 'Shortcuts'; render(); }
    else if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key.toLowerCase() === 's') { state.shuffleMode = (state.shuffleMode + 1) % 3; saveLocal(); render(); }
    else if (e.key.toLowerCase() === 'm') { state.muted = !state.muted; applyAudioSettings(); saveLocal(); render(); }
    else if (e.key.toLowerCase() === 'l' && state.current) {
      const t = state.current;
      if (isLiked(t)) state.liked = state.liked.filter(x => !((t.yt && x.yt === t.yt) || (x.title === t.title && x.artist === t.artist)));
      else state.liked.unshift({ ...t, image: thumbOf(t) });
      saveLocal(); syncAccountPush(); render();
    }
    else if (e.key.toLowerCase() === 'q') { state.overlay = state.overlay === 'Queue' ? '' : 'Queue'; render(); }
    else if (e.shiftKey && e.key === 'ArrowRight') { advance(1); }
    else if (e.shiftKey && e.key === 'ArrowLeft') { advance(-1); }
  });
  window.__scempyyCloseModal = () => { if (state.overlay) { state.overlay = ''; render(); return true; } return false; };
  window.__scempyyGoBack = () => {
    if (state.overlay) { state.overlay = ''; render(); return true; }
    if (routeHistory.length) {
      const prev = routeHistory.pop();
      state.pageAnim = true;
      state.route = prev;
      location.hash = `/${prev}`;
      render();
      window.scrollTo(0, 0);
      return true;
    }
    if (state.route !== 'home') {
      state.pageAnim = true;
      state.route = 'home';
      location.hash = '/home';
      render();
      window.scrollTo(0, 0);
      return true;
    }
    return false;
  };
  window.__handleOAuthReturn = async (oaTok, oaUser) => {
    if (!oaTok || !oaUser) return;
    resetSessionState();
    state.userToken = oaTok;
    state.userName = oaUser;
    localStorage.setItem('scempyy_user_tok', oaTok);
    localStorage.setItem('scempyy_user_token', oaTok);
    localStorage.setItem('scempyy_user_name', oaUser);
    localStorage.setItem('scempyy_auth_seen', '1');
    try { window.ScempyyNativeMedia?.saveAuth?.(oaTok, oaUser, state.userEmail || ''); } catch {}
    await syncAccountPull();
    fetchSessions();
    if (state.current) fetchPostQueueRecs(true);
    state.overlay = (!localStorage.getItem('scempyy_taste_done') && !state.liked.length) ? 'TastePicker' : '';
    render();
    toast(`Signed in as ${oaUser}`);
  };

  render();
  loadCatalogs().then(() => {
    const params = new URLSearchParams(location.search);
    const oaTok = params.get('oauth_token');
    const oaUser = params.get('oauth_user');
    if (oaTok && oaUser) {
      history.replaceState(null, '', location.pathname);
      window.__handleOAuthReturn(oaTok, oaUser);
    }
    const playParam = params.get('play');
    if (playParam) {
      const match = [...baseTracks, ...punjabiTracks, ...maaTracks].find(x => x.yt === playParam || `${x.title} ${x.artist}`.toLowerCase().includes(playParam.toLowerCase()));
      if (match) playTrackObj(match, true);
    }
    const blendParam = params.get('blend');
    if (blendParam) {
      try {
        const decoded = JSON.parse(decodeURIComponent(escape(atob(blendParam))));
        if (decoded && Array.isArray(decoded.tracks) && decoded.tracks.length) {
          const bName = `Blend · ${decoded.name || 'Friend'}`;
          const myBase = [...state.liked, ...state.history.slice(-15)];
          const merged = [];
          const seen = new Set();
          const maxLen = Math.max(decoded.tracks.length, myBase.length);
          for (let i = 0; i < maxLen && merged.length < 40; i++) {
            for (const src of [decoded.tracks[i], myBase[i]]) {
              if (!src || !src.title) continue;
              const k = `${src.title}-${src.artist}`.toLowerCase();
              if (!seen.has(k)) { seen.add(k); merged.push(src); }
            }
          }
          customPlaylists[bName] = merged;
          saveLocal();
          syncAccountPush();
          state.route = `pl/${encodeURIComponent(bName)}`;
          history.replaceState(null, '', location.pathname);
          toast(`Created ${bName} (${merged.length} tracks)`);
          render();
        }
      } catch {}
    }
  });
})();
