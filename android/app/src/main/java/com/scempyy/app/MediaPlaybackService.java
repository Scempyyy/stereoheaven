package com.scempyy.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.os.Bundle;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.AudioPlaybackConfiguration;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.support.v4.media.MediaBrowserCompat;
import android.support.v4.media.MediaDescriptionCompat;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.media.MediaBrowserServiceCompat;
import androidx.media.session.MediaButtonReceiver;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MediaPlaybackService extends MediaBrowserServiceCompat {
    public static final String CHANNEL_ID = "scempyy_music_playback_v2";
    public static final int NOTIF_ID = 4201;

    public static final String ACTION_UPDATE_TRACK = "com.scempyy.app.ACTION_UPDATE_TRACK";
    public static final String ACTION_UPDATE_PLAYBACK = "com.scempyy.app.ACTION_UPDATE_PLAYBACK";
    public static final String ACTION_PLAY_URL = "com.scempyy.app.ACTION_PLAY_URL";
    public static final String ACTION_PAUSE_NATIVE = "com.scempyy.app.ACTION_PAUSE_NATIVE";
    public static final String ACTION_RESUME_NATIVE = "com.scempyy.app.ACTION_RESUME_NATIVE";
    public static final String ACTION_SEEK_NATIVE = "com.scempyy.app.ACTION_SEEK_NATIVE";
    public static final String ACTION_SET_VOL_NATIVE = "com.scempyy.app.ACTION_SET_VOL_NATIVE";
    public static final String ACTION_SET_SPEED_NATIVE = "com.scempyy.app.ACTION_SET_SPEED_NATIVE";
    public static final String ACTION_SET_QUEUE = "com.scempyy.app.ACTION_SET_QUEUE";
    public static final String ACTION_CMD_PLAY_PAUSE = "com.scempyy.app.ACTION_CMD_PLAY_PAUSE";
    public static final String ACTION_CMD_NEXT = "com.scempyy.app.ACTION_CMD_NEXT";
    public static final String ACTION_CMD_PREV = "com.scempyy.app.ACTION_CMD_PREV";
    public static final String ACTION_SET_SLEEP_EOT = "com.scempyy.app.ACTION_SET_SLEEP_EOT";
    public static final String ACTION_SET_REPEAT_MODE = "com.scempyy.app.ACTION_SET_REPEAT_MODE";
    public static final String ACTION_STOP = "com.scempyy.app.ACTION_STOP";

    private MediaSessionCompat mediaSession;
    private NotificationManager notificationManager;
    private AudioManager audioManager;
    private AudioFocusRequest audioFocusRequest;
    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final List<org.json.JSONObject> nativeQueue = new ArrayList<>();
    private int nativeQueueIndex = 0;

    private android.media.MediaPlayer nativePlayer;
    private boolean nativePrepared = false;
    private volatile boolean nativeShouldPlay = true;
    private volatile boolean sleepEndOfTrack = false;
    private volatile int repeatMode = 0;
    private float nativeVolume = 0.9f;
    private float nativeSpeed = 1.0f;
    private long pendingSeekMs = 0L;
    private final Runnable nativeTickRunnable = new Runnable() {
        @Override
        public void run() {
            if (nativePlayer != null && nativePrepared) {
                try {
                    boolean playing = nativePlayer.isPlaying();
                    long pos = Math.max(0L, nativePlayer.getCurrentPosition());
                    long dur = Math.max(currentDurationMs, nativePlayer.getDuration());
                    currentPositionMs = pos;
                    if (dur > 0) currentDurationMs = dur;
                    currentIsPlaying = playing;
                    MainActivity.dispatchMediaTick(pos, currentDurationMs, playing);
                    updatePlaybackState();
                } catch (Exception ignored) {}
            }
            if (currentIsPlaying && nativePlayer != null) {
                focusHandler.postDelayed(this, 350);
            }
        }
    };

    private String currentTitle = "STEREOHEAVEN";
    private String currentArtist = "Ready to play";
    private String currentArtUrl = "";
    private Bitmap currentArtBitmap = null;
    private long currentDurationMs = 0L;
    private long currentPositionMs = 0L;
    private boolean currentIsPlaying = false;
    private boolean pausedByFocusLoss = false;
    private final Handler focusHandler = new Handler(Looper.getMainLooper());
    private Runnable pendingFocusLossCheck;

    private boolean isCallActive() {
        if (audioManager == null) return false;
        int mode = audioManager.getMode();
        return mode == AudioManager.MODE_IN_CALL
                || mode == AudioManager.MODE_IN_COMMUNICATION
                || mode == AudioManager.MODE_RINGTONE;
    }

    private boolean isOtherAudioPlaying() {
        if (audioManager == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                List<AudioPlaybackConfiguration> configs = audioManager.getActivePlaybackConfigurations();
                int activeCount = 0;
                for (AudioPlaybackConfiguration cfg : configs) {
                    if (cfg == null) continue;
                    AudioAttributes attrs = cfg.getAudioAttributes();
                    int usage = attrs != null ? attrs.getUsage() : AudioAttributes.USAGE_UNKNOWN;
                    if (usage == AudioAttributes.USAGE_MEDIA
                            || usage == AudioAttributes.USAGE_GAME
                            || usage == AudioAttributes.USAGE_VOICE_COMMUNICATION
                            || usage == AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE
                            || usage == AudioAttributes.USAGE_ALARM) {
                        activeCount++;
                    }
                }
                // If we are currently playing, 1 active config is our own WebView audio
                return activeCount > (currentIsPlaying ? 1 : 0);
            } catch (Exception ignored) {}
        }
        return audioManager.isMusicActive();
    }

    private final AudioManager.OnAudioFocusChangeListener focusChangeListener = focusChange -> {
        if (pendingFocusLossCheck != null) {
            focusHandler.removeCallbacks(pendingFocusLossCheck);
            pendingFocusLossCheck = null;
        }
        if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
            if (currentIsPlaying) {
                MainActivity.dispatchMediaAction("duck", 0);
            }
        } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS || focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
            if (isCallActive()) {
                if (currentIsPlaying) {
                    pausedByFocusLoss = true;
                    MainActivity.dispatchMediaAction("pause", 0);
                }
                return;
            }
            pendingFocusLossCheck = () -> {
                if (isCallActive() || isOtherAudioPlaying()) {
                    if (currentIsPlaying) {
                        pausedByFocusLoss = (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT || isCallActive());
                        MainActivity.dispatchMediaAction("pause", 0);
                    }
                } else {
                    // Silent app launch (e.g. Instagram feed/muted video): keep playing and reclaim focus
                    requestAudioFocus();
                    MainActivity.dispatchMediaAction("resume_if_wanted", 0);
                }
            };
            focusHandler.postDelayed(pendingFocusLossCheck, 280);
        } else if (focusChange == AudioManager.AUDIOFOCUS_GAIN) {
            MainActivity.dispatchMediaAction("unduck", 0);
            if (pausedByFocusLoss && !currentIsPlaying) {
                pausedByFocusLoss = false;
                MainActivity.dispatchMediaAction("play", 0);
            }
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        notificationManager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        createNotificationChannel();

        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ScempyyMusic::AudioWakeLock");
            wakeLock.setReferenceCounted(false);
        }
        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wm != null) {
            int mode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                    ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                    : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
            wifiLock = wm.createWifiLock(mode, "ScempyyMusic::WifiLock");
            wifiLock.setReferenceCounted(false);
        }

        mediaSession = new MediaSessionCompat(this, "ScempyyMediaSession");
        mediaSession.setFlags(MediaSessionCompat.FLAG_HANDLES_MEDIA_BUTTONS | MediaSessionCompat.FLAG_HANDLES_TRANSPORT_CONTROLS);
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override
            public void onPlay() {
                if (nativePlayer != null) nativePlay();
                else MainActivity.dispatchMediaAction("play", 0);
            }

            @Override
            public void onPause() {
                if (nativePlayer != null) nativePause();
                else MainActivity.dispatchMediaAction("pause", 0);
            }

            @Override
            public void onSkipToNext() {
                if (!nativeQueue.isEmpty()) nativeSkip(1);
                else MainActivity.dispatchMediaAction("next", 0);
            }

            @Override
            public void onSkipToPrevious() {
                if (!nativeQueue.isEmpty()) nativeSkip(-1);
                else MainActivity.dispatchMediaAction("prev", 0);
            }

            @Override
            public void onSeekTo(long pos) {
                if (nativePlayer != null) nativeSeek(pos);
                else MainActivity.dispatchMediaAction("seek", pos);
            }

            @Override
            public void onPlayFromMediaId(String mediaId, Bundle extras) {
                if ("aa_next".equals(mediaId)) { if (!nativeQueue.isEmpty()) nativeSkip(1); else MainActivity.dispatchMediaAction("next", 0); }
                else if ("aa_prev".equals(mediaId)) { if (!nativeQueue.isEmpty()) nativeSkip(-1); else MainActivity.dispatchMediaAction("prev", 0); }
                else { if (nativePlayer != null) nativePlay(); else MainActivity.dispatchMediaAction("play", 0); }
            }

            @Override
            public void onCustomAction(String action, Bundle extras) {
                if ("custom_like".equals(action)) MainActivity.dispatchMediaAction("like", 0);
                else if ("custom_radio".equals(action)) MainActivity.dispatchMediaAction("radio", 0);
            }
        });
        setSessionToken(mediaSession.getSessionToken());
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent sessionActivity = PendingIntent.getActivity(
                this, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        mediaSession.setSessionActivity(sessionActivity);
        mediaSession.setPlaybackToLocal(AudioManager.STREAM_MUSIC);
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) return START_STICKY;
        MediaButtonReceiver.handleIntent(mediaSession, intent);
        String action = intent.getAction();
        if (action == null) return START_STICKY;

        switch (action) {
            case ACTION_UPDATE_TRACK: {
                currentTitle = safeStr(intent.getStringExtra("title"), "STEREOHEAVEN");
                currentArtist = safeStr(intent.getStringExtra("artist"), "STEREOHEAVEN");
                String artUrl = safeStr(intent.getStringExtra("artUrl"), "");
                currentDurationMs = Math.max(0L, intent.getLongExtra("durationMs", 0L));
                currentPositionMs = Math.max(0L, intent.getLongExtra("positionMs", 0L));
                currentIsPlaying = intent.getBooleanExtra("isPlaying", false);

                handleLocksAndFocus();
                updateMediaSessionMetadata();
                updatePlaybackState();
                showNotification();

                if (!artUrl.isEmpty() && !artUrl.equals(currentArtUrl)) {
                    currentArtUrl = artUrl;
                    currentArtBitmap = null;
                    fetchArtworkAsync(artUrl);
                }
                break;
            }
            case ACTION_UPDATE_PLAYBACK: {
                currentIsPlaying = intent.getBooleanExtra("isPlaying", currentIsPlaying);
                currentPositionMs = Math.max(0L, intent.getLongExtra("positionMs", currentPositionMs));
                long dur = intent.getLongExtra("durationMs", -1L);
                if (dur > 0) {
                    currentDurationMs = dur;
                    updateMediaSessionMetadata();
                }
                handleLocksAndFocus();
                updatePlaybackState();
                showNotification();
                break;
            }
            case ACTION_PLAY_URL: {
                String streamUrl = safeStr(intent.getStringExtra("streamUrl"), "");
                currentTitle = safeStr(intent.getStringExtra("title"), "STEREOHEAVEN");
                currentArtist = safeStr(intent.getStringExtra("artist"), "STEREOHEAVEN");
                String artUrl = safeStr(intent.getStringExtra("artUrl"), "");
                currentDurationMs = Math.max(0L, intent.getLongExtra("durationMs", 0L));
                pendingSeekMs = Math.max(0L, intent.getLongExtra("positionMs", 0L));
                currentPositionMs = pendingSeekMs;
                nativeVolume = Math.max(0f, Math.min(1f, intent.getFloatExtra("volume", nativeVolume)));
                nativeSpeed = Math.max(0.5f, Math.min(2f, intent.getFloatExtra("speed", nativeSpeed)));
                nativeShouldPlay = true;
                currentIsPlaying = true;
                handleLocksAndFocus();
                updateMediaSessionMetadata();
                updatePlaybackState();
                showNotification();
                if (!artUrl.isEmpty() && !artUrl.equals(currentArtUrl)) {
                    currentArtUrl = artUrl;
                    currentArtBitmap = null;
                    fetchArtworkAsync(artUrl);
                }
                if (!streamUrl.isEmpty()) {
                    startNativeStream(streamUrl);
                }
                break;
            }
            case ACTION_PAUSE_NATIVE:
                nativeShouldPlay = false;
                if (nativePlayer != null && nativePrepared) {
                    try {
                        if (nativePlayer.isPlaying()) nativePlayer.pause();
                        currentPositionMs = Math.max(0L, nativePlayer.getCurrentPosition());
                    } catch (Exception ignored) {}
                }
                currentIsPlaying = false;
                focusHandler.removeCallbacks(nativeTickRunnable);
                handleLocksAndFocus();
                updatePlaybackState();
                showNotification();
                MainActivity.dispatchMediaTick(currentPositionMs, currentDurationMs, false);
                break;
            case ACTION_RESUME_NATIVE:
                nativeShouldPlay = true;
                if (nativePlayer != null && nativePrepared) {
                    try {
                        requestAudioFocus();
                        nativePlayer.start();
                        currentIsPlaying = true;
                        focusHandler.removeCallbacks(nativeTickRunnable);
                        focusHandler.postDelayed(nativeTickRunnable, 200);
                    } catch (Exception ignored) {}
                }
                handleLocksAndFocus();
                updatePlaybackState();
                showNotification();
                MainActivity.dispatchMediaTick(currentPositionMs, currentDurationMs, currentIsPlaying);
                break;
            case ACTION_SEEK_NATIVE: {
                long seekMs = Math.max(0L, intent.getLongExtra("positionMs", 0L));
                pendingSeekMs = seekMs;
                currentPositionMs = seekMs;
                if (nativePlayer != null && nativePrepared) {
                    try { nativePlayer.seekTo((int) seekMs); } catch (Exception ignored) {}
                }
                updatePlaybackState();
                MainActivity.dispatchMediaTick(currentPositionMs, currentDurationMs, currentIsPlaying);
                break;
            }
            case ACTION_SET_VOL_NATIVE:
                nativeVolume = Math.max(0f, Math.min(1f, intent.getFloatExtra("volume", nativeVolume)));
                if (nativePlayer != null) {
                    try { nativePlayer.setVolume(nativeVolume, nativeVolume); } catch (Exception ignored) {}
                }
                break;
            case ACTION_SET_SPEED_NATIVE:
                nativeSpeed = Math.max(0.5f, Math.min(2f, intent.getFloatExtra("speed", nativeSpeed)));
                if (nativePlayer != null && nativePrepared && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    try {
                        boolean wasPlaying = nativePlayer.isPlaying();
                        nativePlayer.setPlaybackParams(nativePlayer.getPlaybackParams().setSpeed(nativeSpeed));
                        if (!wasPlaying && nativePlayer.isPlaying()) nativePlayer.pause();
                    } catch (Exception ignored) {}
                }
                break;
            case ACTION_SET_QUEUE: {
                String qJson = intent.getStringExtra("queueJson");
                int idx = intent.getIntExtra("currentIndex", 0);
                nativeQueue.clear();
                if (qJson != null && !qJson.isEmpty()) {
                    try {
                        org.json.JSONArray arr = new org.json.JSONArray(qJson);
                        for (int k = 0; k < arr.length(); k++) {
                            org.json.JSONObject obj = arr.optJSONObject(k);
                            if (obj != null) nativeQueue.add(obj);
                        }
                    } catch (Exception ignored) {}
                }
                nativeQueueIndex = Math.max(0, Math.min(idx, Math.max(0, nativeQueue.size() - 1)));
                break;
            }
            case ACTION_SET_SLEEP_EOT:
                sleepEndOfTrack = intent.getBooleanExtra("enabled", false);
                break;
            case ACTION_SET_REPEAT_MODE:
                repeatMode = intent.getIntExtra("repeatMode", 0);
                break;
            case ACTION_CMD_PLAY_PAUSE:
                if (nativePlayer != null) { if (currentIsPlaying) nativePause(); else nativePlay(); }
                else MainActivity.dispatchMediaAction(currentIsPlaying ? "pause" : "play", 0);
                break;
            case ACTION_CMD_NEXT:
                if (!nativeQueue.isEmpty()) nativeSkip(1);
                else MainActivity.dispatchMediaAction("next", 0);
                break;
            case ACTION_CMD_PREV:
                if (!nativeQueue.isEmpty()) nativeSkip(-1);
                else MainActivity.dispatchMediaAction("prev", 0);
                break;
            case ACTION_STOP:
                releaseNativePlayer();
                releaseLocks();
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
                break;
        }
        return START_STICKY;
    }

    private void releaseNativePlayer() {
        focusHandler.removeCallbacks(nativeTickRunnable);
        nativePrepared = false;
        if (nativePlayer != null) {
            try { nativePlayer.stop(); } catch (Exception ignored) {}
            try { nativePlayer.release(); } catch (Exception ignored) {}
            nativePlayer = null;
        }
    }

    private void startNativeStream(String streamUrl) {
        releaseNativePlayer();
        try {
            android.media.MediaPlayer mp = new android.media.MediaPlayer();
            nativePlayer = mp;
            mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mp.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            mp.setDataSource(streamUrl);
            mp.setOnPreparedListener(player -> {
                if (player != nativePlayer) return;
                nativePrepared = true;
                try {
                    long dur = player.getDuration();
                    if (dur > 0) {
                        currentDurationMs = dur;
                        updateMediaSessionMetadata();
                    }
                    if (pendingSeekMs > 500 && (dur <= 0 || pendingSeekMs < dur - 500)) {
                        player.seekTo((int) pendingSeekMs);
                    }
                    pendingSeekMs = 0L;
                    player.setVolume(nativeVolume, nativeVolume);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && Math.abs(nativeSpeed - 1.0f) > 0.01f) {
                        player.setPlaybackParams(player.getPlaybackParams().setSpeed(nativeSpeed));
                    }
                    if (!nativeShouldPlay) {
                        currentIsPlaying = false;
                        updatePlaybackState();
                        showNotification();
                        MainActivity.dispatchMediaTick(Math.max(0L, player.getCurrentPosition()), currentDurationMs, false);
                        return;
                    }
                    requestAudioFocus();
                    player.start();
                    currentIsPlaying = true;
                    updatePlaybackState();
                    showNotification();
                    focusHandler.removeCallbacks(nativeTickRunnable);
                    focusHandler.postDelayed(nativeTickRunnable, 200);
                    MainActivity.dispatchMediaTick(Math.max(0L, player.getCurrentPosition()), currentDurationMs, true);
                } catch (Exception ignored) {}
            });
            mp.setOnCompletionListener(player -> {
                if (player != nativePlayer) return;
                currentIsPlaying = false;
                focusHandler.removeCallbacks(nativeTickRunnable);
                if (sleepEndOfTrack) {
                    sleepEndOfTrack = false;
                    nativeShouldPlay = false;
                    currentPositionMs = 0L;
                    updatePlaybackState();
                    showNotification();
                    MainActivity.dispatchMediaAction("sleep_stop", 0);
                    return;
                }
                if (repeatMode == 2) {
                    try {
                        nativeSeek(0L);
                        nativePlay();
                        return;
                    } catch (Exception ignored) {}
                }
                updatePlaybackState();
                if (!nativeQueue.isEmpty()) {
                    nativeSkip(1);
                } else {
                    MainActivity.dispatchMediaAction("ended", 0);
                }
            });
            mp.setOnErrorListener((player, what, extra) -> {
                if (player == nativePlayer) {
                    nativePrepared = false;
                    currentIsPlaying = false;
                    focusHandler.removeCallbacks(nativeTickRunnable);
                    MainActivity.dispatchMediaAction("native_error", 0);
                }
                return true;
            });
            mp.prepareAsync();
        } catch (Exception e) {
            MainActivity.dispatchMediaAction("native_error", 0);
        }
    }

    private void nativePlay() {
        nativeShouldPlay = true;
        if (nativePlayer != null && nativePrepared) {
            try {
                requestAudioFocus();
                nativePlayer.start();
                currentIsPlaying = true;
                focusHandler.removeCallbacks(nativeTickRunnable);
                focusHandler.postDelayed(nativeTickRunnable, 200);
            } catch (Exception ignored) {}
        }
        handleLocksAndFocus();
        updatePlaybackState();
        showNotification();
        MainActivity.dispatchMediaTick(currentPositionMs, currentDurationMs, currentIsPlaying);
        MainActivity.dispatchMediaAction("play_sync", 0);
    }

    private void nativePause() {
        nativeShouldPlay = false;
        if (nativePlayer != null && nativePrepared) {
            try {
                if (nativePlayer.isPlaying()) nativePlayer.pause();
                currentPositionMs = Math.max(0L, nativePlayer.getCurrentPosition());
            } catch (Exception ignored) {}
        }
        currentIsPlaying = false;
        focusHandler.removeCallbacks(nativeTickRunnable);
        handleLocksAndFocus();
        updatePlaybackState();
        showNotification();
        MainActivity.dispatchMediaTick(currentPositionMs, currentDurationMs, false);
        MainActivity.dispatchMediaAction("pause_sync", 0);
    }

    private void nativeSeek(long posMs) {
        long seekMs = Math.max(0L, posMs);
        pendingSeekMs = seekMs;
        currentPositionMs = seekMs;
        if (nativePlayer != null && nativePrepared) {
            try { nativePlayer.seekTo((int) seekMs); } catch (Exception ignored) {}
        }
        updatePlaybackState();
        MainActivity.dispatchMediaTick(currentPositionMs, currentDurationMs, currentIsPlaying);
    }

    private void nativeSkip(int dir) {
        if (dir < 0 && currentPositionMs > 3000L && nativePlayer != null) {
            nativeSeek(0L);
            return;
        }
        if (nativeQueue.isEmpty()) {
            MainActivity.dispatchMediaAction(dir > 0 ? "next" : "prev", 0);
            return;
        }
        nativeQueueIndex = (nativeQueueIndex + dir + nativeQueue.size()) % nativeQueue.size();
        org.json.JSONObject tr = nativeQueue.get(nativeQueueIndex);
        currentTitle = safeStr(tr.optString("title"), "STEREOHEAVEN");
        currentArtist = safeStr(tr.optString("artist"), "STEREOHEAVEN");
        String artUrl = safeStr(tr.optString("artUrl"), "");
        currentDurationMs = Math.max(0L, Math.round(tr.optDouble("dur", 0.0) * 1000.0));
        pendingSeekMs = 0L;
        currentPositionMs = 0L;
        nativeShouldPlay = true;
        currentIsPlaying = true;
        handleLocksAndFocus();
        updateMediaSessionMetadata();
        updatePlaybackState();
        showNotification();
        if (!artUrl.isEmpty() && !artUrl.equals(currentArtUrl)) {
            currentArtUrl = artUrl;
            currentArtBitmap = null;
            fetchArtworkAsync(artUrl);
        }
        MainActivity.dispatchMediaAction("sync_native_track", nativeQueueIndex);
        final int targetIdx = nativeQueueIndex;
        executor.execute(() -> {
            String streamUrl = resolveStreamUrlNative(tr);
            focusHandler.post(() -> {
                if (nativeQueueIndex == targetIdx && nativeShouldPlay) {
                    if (streamUrl != null && !streamUrl.isEmpty()) {
                        startNativeStream(streamUrl);
                    } else {
                        MainActivity.dispatchMediaAction("native_error", 0);
                    }
                }
            });
        });
    }

    private String resolveStreamUrlNative(org.json.JSONObject tr) {
        String direct = tr.optString("streamUrl", "");
        if (!direct.isEmpty() && direct.startsWith("https://")) return direct;
        String title = tr.optString("title", "");
        String artist = tr.optString("artist", "");
        String yt = tr.optString("yt", "");
        try {
            String q = java.net.URLEncoder.encode((title + " " + artist).trim(), "UTF-8");
            URL u = new URL("https://jiosaavn-api-privatecvc2.vercel.app/search/songs?query=" + q + "&limit=3");
            HttpURLConnection c = (HttpURLConnection) u.openConnection();
            c.setRequestProperty("User-Agent", "Mozilla/5.0");
            c.setConnectTimeout(5000);
            c.setReadTimeout(5000);
            if (c.getResponseCode() == 200) {
                java.io.BufferedReader br = new java.io.BufferedReader(new java.io.InputStreamReader(c.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) sb.append(line);
                br.close();
                org.json.JSONObject d = new org.json.JSONObject(sb.toString());
                org.json.JSONArray res = d.optJSONObject("data") != null ? d.optJSONObject("data").optJSONArray("results") : null;
                if (res != null && res.length() > 0) {
                    org.json.JSONArray dls = res.getJSONObject(0).optJSONArray("downloadUrl");
                    if (dls != null && dls.length() > 0) {
                        org.json.JSONObject last = dls.getJSONObject(dls.length() - 1);
                        String link = last.optString("link", last.optString("url", ""));
                        if (link.startsWith("https://")) return link;
                    }
                }
            }
        } catch (Exception ignored) {}
        String realYt = (!yt.startsWith("sp:") && !yt.startsWith("js:")) ? yt : "";
        try {
            return "https://scempyy-cloud-backend.onrender.com/api/music/stream?yt="
                    + java.net.URLEncoder.encode(realYt, "UTF-8")
                    + "&title=" + java.net.URLEncoder.encode(title, "UTF-8")
                    + "&artist=" + java.net.URLEncoder.encode(artist, "UTF-8");
        } catch (Exception e) {
            return "";
        }
    }

    private void handleLocksAndFocus() {
        if (currentIsPlaying) {
            if (wakeLock != null && !wakeLock.isHeld()) {
                wakeLock.acquire(4 * 60 * 60 * 1000L);
            }
            if (wifiLock != null && !wifiLock.isHeld()) {
                wifiLock.acquire();
            }
        } else {
            releaseLocks();
        }
    }

    private void releaseLocks() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try { wakeLock.release(); } catch (Exception ignored) {}
        }
        if (wifiLock != null && wifiLock.isHeld()) {
            try { wifiLock.release(); } catch (Exception ignored) {}
        }
    }

    private void requestAudioFocus() {
        if (audioManager == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (audioFocusRequest == null) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build();
                audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                        .setAudioAttributes(attrs)
                        .setOnAudioFocusChangeListener(focusChangeListener)
                        .build();
            }
            audioManager.requestAudioFocus(audioFocusRequest);
        } else {
            audioManager.requestAudioFocus(focusChangeListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        }
    }

    private void fetchArtworkAsync(String artUrl) {
        executor.execute(() -> {
            Bitmap bmp = null;
            HttpURLConnection conn = null;
            try {
                URL url = new URL(artUrl);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(6000);
                conn.setReadTimeout(6000);
                conn.setDoInput(true);
                conn.connect();
                try (InputStream is = conn.getInputStream()) {
                    bmp = BitmapFactory.decodeStream(is);
                }
            } catch (Exception ignored) {
            } finally {
                if (conn != null) conn.disconnect();
            }
            if (bmp != null && artUrl.equals(currentArtUrl)) {
                int w = bmp.getWidth(), h = bmp.getHeight();
                if (w > h && h > 0) {
                    int size = (int) (h * 0.75f);
                    if (size > 64) {
                        int x = (w - size) / 2, y = (h - size) / 2;
                        bmp = Bitmap.createBitmap(bmp, x, y, size, size);
                    }
                }
                currentArtBitmap = bmp;
                updateMediaSessionMetadata();
                showNotification();
            }
        });
    }

    private void updateMediaSessionMetadata() {
        MediaMetadataCompat.Builder meta = new MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, currentArtist)
                .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, "STEREOHEAVEN")
                .putString(MediaMetadataCompat.METADATA_KEY_DISPLAY_TITLE, currentTitle)
                .putString(MediaMetadataCompat.METADATA_KEY_DISPLAY_SUBTITLE, currentArtist)
                .putString(MediaMetadataCompat.METADATA_KEY_DISPLAY_DESCRIPTION, "STEREOHEAVEN")
                .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, currentDurationMs);
        if (currentArtBitmap != null) {
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, currentArtBitmap);
        }
        mediaSession.setMetadata(meta.build());
    }

    private void updatePlaybackState() {
        long actions = PlaybackStateCompat.ACTION_PLAY
                | PlaybackStateCompat.ACTION_PAUSE
                | PlaybackStateCompat.ACTION_PLAY_PAUSE
                | PlaybackStateCompat.ACTION_SKIP_TO_NEXT
                | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
                | PlaybackStateCompat.ACTION_SEEK_TO;
        int state = currentIsPlaying ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED;
        float speed = currentIsPlaying ? 1.0f : 0.0f;
        PlaybackStateCompat playbackState = new PlaybackStateCompat.Builder()
                .setActions(actions)
                .setState(state, currentPositionMs, speed, android.os.SystemClock.elapsedRealtime())
                .addCustomAction("custom_like", "Like Song", R.drawable.ic_media_like)
                .addCustomAction("custom_radio", "Song Radio", R.drawable.ic_media_radio)
                .build();
        mediaSession.setPlaybackState(playbackState);
    }

    private void showNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
                this, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        PendingIntent prevIntent = servicePendingIntent(ACTION_CMD_PREV, 1);
        PendingIntent playPauseIntent = servicePendingIntent(ACTION_CMD_PLAY_PAUSE, 2);
        PendingIntent nextIntent = servicePendingIntent(ACTION_CMD_NEXT, 3);

        int playPauseIcon = currentIsPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play;
        String playPauseLabel = currentIsPlaying ? "Pause" : "Play";

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(currentTitle)
                .setContentText(currentArtist)
                .setSubText("STEREOHEAVEN")
                .setContentIntent(contentIntent)
                .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(currentIsPlaying)
                .setOnlyAlertOnce(true)
                .setColorized(true)
                .setShowWhen(false)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .addAction(android.R.drawable.ic_media_previous, "Previous", prevIntent)
                .addAction(playPauseIcon, playPauseLabel, playPauseIntent)
                .addAction(android.R.drawable.ic_media_next, "Next", nextIntent)
                .setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
                        .setMediaSession(mediaSession.getSessionToken())
                        .setShowActionsInCompactView(0, 1, 2));

        if (currentArtBitmap != null) {
            builder.setLargeIcon(currentArtBitmap);
        }

        Notification notif = builder.build();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIF_ID, notif);
        }
    }

    private PendingIntent servicePendingIntent(String action, int reqCode) {
        Intent intent = new Intent(this, MediaPlaybackService.class);
        intent.setAction(action);
        return PendingIntent.getService(
                this, reqCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && notificationManager != null) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "STEREOHEAVEN Live Player",
                    NotificationManager.IMPORTANCE_DEFAULT
            );
            ch.setDescription("Lock screen, Dynamic Island, and notification media controls");
            ch.setShowBadge(false);
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            notificationManager.createNotificationChannel(ch);
        }
    }

    private static String safeStr(String s, String fallback) {
        return (s != null && !s.trim().isEmpty()) ? s : fallback;
    }

    @Override
    public void onDestroy() {
        releaseLocks();
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
        }
        executor.shutdownNow();
        super.onDestroy();
    }

    @Nullable
    @Override
    public BrowserRoot onGetRoot(@NonNull String clientPackageName, int clientUid, @Nullable Bundle rootHints) {
        return new BrowserRoot("stereoheaven_root", null);
    }

    @Override
    public void onLoadChildren(@NonNull String parentId, @NonNull Result<List<MediaBrowserCompat.MediaItem>> result) {
        List<MediaBrowserCompat.MediaItem> items = new ArrayList<>();
        if ("stereoheaven_root".equals(parentId)) {
            items.add(new MediaBrowserCompat.MediaItem(
                    new MediaDescriptionCompat.Builder()
                            .setMediaId("aa_play")
                            .setTitle(safeStr(currentTitle, "Resume STEREOHEAVEN"))
                            .setSubtitle(safeStr(currentArtist, "Tap to play"))
                            .build(),
                    MediaBrowserCompat.MediaItem.FLAG_PLAYABLE
            ));
            items.add(new MediaBrowserCompat.MediaItem(
                    new MediaDescriptionCompat.Builder()
                            .setMediaId("aa_next")
                            .setTitle("Next Track")
                            .setSubtitle("Skip to next song in queue")
                            .build(),
                    MediaBrowserCompat.MediaItem.FLAG_PLAYABLE
            ));
            items.add(new MediaBrowserCompat.MediaItem(
                    new MediaDescriptionCompat.Builder()
                            .setMediaId("aa_prev")
                            .setTitle("Previous Track")
                            .setSubtitle("Go back to previous song")
                            .build(),
                    MediaBrowserCompat.MediaItem.FLAG_PLAYABLE
            ));
        }
        result.sendResult(items);
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        if (SERVICE_INTERFACE.equals(intent.getAction())) {
            return super.onBind(intent);
        }
        return null;
    }
}
