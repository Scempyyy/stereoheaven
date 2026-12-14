package com.scempyy.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import java.lang.ref.WeakReference;

public class MainActivity extends BridgeActivity {
    private static WeakReference<MainActivity> instanceRef = new WeakReference<>(null);

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        instanceRef = new WeakReference<>(this);
        EdgeToEdge.enable(this);
        getWindow().setStatusBarColor(android.graphics.Color.parseColor("#0b0b0e"));
        getWindow().setNavigationBarColor(android.graphics.Color.parseColor("#0b0b0e"));
        androidx.core.view.WindowInsetsControllerCompat ic =
                androidx.core.view.WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (ic != null) {
            ic.setAppearanceLightStatusBars(false);
            ic.setAppearanceLightNavigationBars(false);
        }
        android.view.View rootView = findViewById(android.R.id.content);
        if (rootView != null) {
            rootView.setBackgroundColor(android.graphics.Color.parseColor("#0b0b0e"));
            androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(rootView, (v, windowInsets) -> {
                androidx.core.graphics.Insets insets = windowInsets.getInsets(
                        androidx.core.view.WindowInsetsCompat.Type.systemBars()
                );
                v.setPadding(insets.left, insets.top, insets.right, insets.bottom);
                return androidx.core.view.WindowInsetsCompat.CONSUMED;
            });
        }

        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1001);
            }
        }

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView wv = this.bridge.getWebView();
            WebSettings ws = wv.getSettings();
            ws.setMediaPlaybackRequiresUserGesture(false);
            ws.setDomStorageEnabled(true);
            ws.setDatabaseEnabled(true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                wv.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
            }
            wv.addJavascriptInterface(new NativeMediaBridge(), "ScempyyNativeMedia");
            wv.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {
                try {
                    android.app.DownloadManager.Request req =
                            new android.app.DownloadManager.Request(android.net.Uri.parse(url));
                    String fname = android.webkit.URLUtil.guessFileName(url, contentDisposition, mimetype);
                    if (fname == null || fname.isEmpty()) fname = "scempyy-track.m4a";
                    req.setMimeType(mimetype != null ? mimetype : "audio/mp4");
                    req.addRequestHeader("User-Agent", userAgent);
                    req.setTitle(fname);
                    req.setDescription("Downloading track...");
                    req.setNotificationVisibility(
                            android.app.DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    req.setDestinationInExternalPublicDir(android.os.Environment.DIRECTORY_DOWNLOADS, fname);
                    android.app.DownloadManager dm =
                            (android.app.DownloadManager) getSystemService(DOWNLOAD_SERVICE);
                    if (dm != null) {
                        dm.enqueue(req);
                        android.widget.Toast.makeText(this, "Downloading " + fname, android.widget.Toast.LENGTH_SHORT).show();
                    }
                } catch (Exception e) {
                    android.widget.Toast.makeText(this, "Download failed", android.widget.Toast.LENGTH_SHORT).show();
                }
            });
        }

        getOnBackPressedDispatcher().addCallback(this, new androidx.activity.OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge != null && bridge.getWebView() != null) {
                    bridge.getWebView().evaluateJavascript(
                        "(() => {" +
                        "  if (window.__scempyyGoBack && window.__scempyyGoBack()) return 'back';" +
                        "  if (window.__scempyyCloseModal && window.__scempyyCloseModal()) return 'closed';" +
                        "  const openEls = document.querySelectorAll('.mob-now-modal.open, .lyrics-panel.open, .modal.open, .modal-backdrop.open');" +
                        "  if (openEls.length) { openEls.forEach(e => e.classList.remove('open')); return 'closed'; }" +
                        "  return 'none';" +
                        "})()",
                        res -> {
                            if (res != null && (res.contains("back") || res.contains("closed"))) return;
                            if (bridge.getWebView().canGoBack()) {
                                bridge.getWebView().goBack();
                                return;
                            }
                            moveTaskToBack(true);
                        }
                    );
                } else {
                    moveTaskToBack(true);
                }
            }
        });
    }

    @Override
    public void onPause() {
        super.onPause();
        // Keep WebView JS/audio running when screen turns off or app is backgrounded
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().onResume();
            this.bridge.getWebView().resumeTimers();
        }
    }

    @Override
    public void onStop() {
        super.onStop();
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().onResume();
            this.bridge.getWebView().resumeTimers();
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleOAuthIntent(intent);
    }

    private void handleOAuthIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        android.net.Uri data = intent.getData();
        if ("com.scempyy.app".equals(data.getScheme()) && "oauth".equals(data.getHost())) {
            String tok = data.getQueryParameter("oauth_token");
            String usr = data.getQueryParameter("oauth_user");
            if (tok != null && usr != null && this.bridge != null && this.bridge.getWebView() != null) {
                String jsTok = org.json.JSONObject.quote(tok);
                String jsUsr = org.json.JSONObject.quote(usr);
                runOnUiThread(() -> this.bridge.getWebView().evaluateJavascript(
                        "window.__handleOAuthReturn && window.__handleOAuthReturn(" + jsTok + ", " + jsUsr + ");",
                        null
                ));
            }
        }
    }

    public static void dispatchMediaAction(String action, long posMs) {
        MainActivity act = instanceRef.get();
        if (act == null || act.bridge == null || act.bridge.getWebView() == null) return;
        WebView wv = act.bridge.getWebView();
        String safeAction = action.replaceAll("[^a-zA-Z0-9_]", "");
        act.runOnUiThread(() -> wv.evaluateJavascript(
                "window.__nativeMediaAction && window.__nativeMediaAction('" + safeAction + "', " + posMs + ");",
                null
        ));
    }

    public static void dispatchMediaTick(long posMs, long durMs, boolean isPlaying) {
        MainActivity act = instanceRef.get();
        if (act == null || act.bridge == null || act.bridge.getWebView() == null) return;
        WebView wv = act.bridge.getWebView();
        act.runOnUiThread(() -> wv.evaluateJavascript(
                "window.__nativePlaybackTick && window.__nativePlaybackTick(" + posMs + ", " + durMs + ", " + isPlaying + ");",
                null
        ));
    }

    private class NativeMediaBridge {
        @JavascriptInterface
        public void playStream(String streamUrl, String title, String artist, String artUrl, double durationSec, double seekSec, double speed, double volume) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_PLAY_URL);
            i.putExtra("streamUrl", streamUrl);
            i.putExtra("title", title);
            i.putExtra("artist", artist);
            i.putExtra("artUrl", artUrl);
            i.putExtra("durationMs", Math.round(Math.max(0, durationSec) * 1000.0));
            i.putExtra("positionMs", Math.round(Math.max(0, seekSec) * 1000.0));
            i.putExtra("speed", (float) speed);
            i.putExtra("volume", (float) volume);
            startPlaybackServiceCompat(i);
        }

        @JavascriptInterface
        public void setNativeQueue(String queueJson, int currentIndex) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_SET_QUEUE);
            i.putExtra("queueJson", queueJson);
            i.putExtra("currentIndex", currentIndex);
            startPlaybackServiceCompat(i);
        }

        @JavascriptInterface
        public void pauseNative() {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_PAUSE_NATIVE);
            startPlaybackServiceCompat(i);
        }

        @JavascriptInterface
        public void resumeNative() {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_RESUME_NATIVE);
            startPlaybackServiceCompat(i);
        }

        @JavascriptInterface
        public void seekNative(double posSec) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_SEEK_NATIVE);
            i.putExtra("positionMs", Math.round(Math.max(0, posSec) * 1000.0));
            startPlaybackServiceCompat(i);
        }

        @JavascriptInterface
        public void setVolumeNative(double vol) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_SET_VOL_NATIVE);
            i.putExtra("volume", (float) vol);
            startPlaybackServiceCompat(i);
        }

        @JavascriptInterface
        public void setSpeedNative(double speed) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_SET_SPEED_NATIVE);
            i.putExtra("speed", (float) speed);
            startPlaybackServiceCompat(i);
        }

        @JavascriptInterface
        public void openOAuth(String url) {
            runOnUiThread(() -> {
                try {
                    androidx.browser.customtabs.CustomTabColorSchemeParams dark =
                            new androidx.browser.customtabs.CustomTabColorSchemeParams.Builder()
                                    .setToolbarColor(android.graphics.Color.parseColor("#0b0b0e"))
                                    .build();
                    androidx.browser.customtabs.CustomTabsIntent cti =
                            new androidx.browser.customtabs.CustomTabsIntent.Builder()
                                    .setDefaultColorSchemeParams(dark)
                                    .setShowTitle(true)
                                    .build();
                    cti.launchUrl(MainActivity.this, android.net.Uri.parse(url));
                } catch (Exception e) {
                    Intent b = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url));
                    startActivity(b);
                }
            });
        }

        @JavascriptInterface
        public void updateTrack(String title, String artist, String artUrl, double durationSec, boolean isPlaying, double positionSec) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_UPDATE_TRACK);
            i.putExtra("title", title);
            i.putExtra("artist", artist);
            i.putExtra("artUrl", artUrl);
            i.putExtra("durationMs", Math.round(Math.max(0, durationSec) * 1000.0));
            i.putExtra("positionMs", Math.round(Math.max(0, positionSec) * 1000.0));
            i.putExtra("isPlaying", isPlaying);
            startPlaybackServiceCompat(i);
        }

        @JavascriptInterface
        public void updatePlayback(boolean isPlaying, double positionSec, double durationSec) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_UPDATE_PLAYBACK);
            i.putExtra("isPlaying", isPlaying);
            i.putExtra("positionMs", Math.round(Math.max(0, positionSec) * 1000.0));
            if (durationSec > 0) {
                i.putExtra("durationMs", Math.round(durationSec * 1000.0));
            }
            startPlaybackServiceCompat(i);
        }

        @JavascriptInterface
        public void stop() {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_STOP);
            startService(i);
        }

        @JavascriptInterface
        public void setSleepEndOfTrack(boolean enabled) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_SET_SLEEP_EOT);
            i.putExtra("enabled", enabled);
            startService(i);
        }

        @JavascriptInterface
        public void setRepeatMode(int mode) {
            Intent i = new Intent(MainActivity.this, MediaPlaybackService.class);
            i.setAction(MediaPlaybackService.ACTION_SET_REPEAT_MODE);
            i.putExtra("repeatMode", mode);
            startService(i);
        }

        @JavascriptInterface
        public void saveAuth(String token, String username, String email) {
            getSharedPreferences("ScempyyAuthPrefs", MODE_PRIVATE).edit()
                    .putString("token", token != null ? token : "")
                    .putString("username", username != null ? username : "")
                    .putString("email", email != null ? email : "")
                    .apply();
        }

        @JavascriptInterface
        public String getAuth() {
            android.content.SharedPreferences sp = getSharedPreferences("ScempyyAuthPrefs", MODE_PRIVATE);
            try {
                org.json.JSONObject o = new org.json.JSONObject();
                o.put("token", sp.getString("token", ""));
                o.put("username", sp.getString("username", ""));
                o.put("email", sp.getString("email", ""));
                return o.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public void clearAuth() {
            getSharedPreferences("ScempyyAuthPrefs", MODE_PRIVATE).edit().clear().apply();
        }

        @JavascriptInterface
        public void hideKeyboard() {
            runOnUiThread(() -> {
                if (bridge != null && bridge.getWebView() != null) {
                    android.view.inputmethod.InputMethodManager imm =
                            (android.view.inputmethod.InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
                    if (imm != null) {
                        imm.hideSoftInputFromWindow(bridge.getWebView().getWindowToken(), 0);
                    }
                    bridge.getWebView().clearFocus();
                }
            });
        }

        @JavascriptInterface
        public boolean isCallOrOtherAudioActive() {
            try {
                android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
                if (am == null) return false;
                int mode = am.getMode();
                if (mode == android.media.AudioManager.MODE_IN_CALL
                        || mode == android.media.AudioManager.MODE_IN_COMMUNICATION
                        || mode == android.media.AudioManager.MODE_RINGTONE) {
                    return true;
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    java.util.List<android.media.AudioPlaybackConfiguration> cfgs = am.getActivePlaybackConfigurations();
                    for (android.media.AudioPlaybackConfiguration cfg : cfgs) {
                        if (cfg == null) continue;
                        android.media.AudioAttributes attrs = cfg.getAudioAttributes();
                        int u = attrs != null ? attrs.getUsage() : android.media.AudioAttributes.USAGE_UNKNOWN;
                        if (u == android.media.AudioAttributes.USAGE_MEDIA
                                || u == android.media.AudioAttributes.USAGE_GAME
                                || u == android.media.AudioAttributes.USAGE_VOICE_COMMUNICATION
                                || u == android.media.AudioAttributes.USAGE_ALARM) {
                            return true;
                        }
                    }
                    return false;
                }
                return am.isMusicActive();
            } catch (Exception e) {
                return false;
            }
        }
    }

    private void startPlaybackServiceCompat(Intent i) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(i);
        } else {
            startService(i);
        }
    }
}
