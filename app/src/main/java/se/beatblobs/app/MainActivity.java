package se.beatblobs.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.ActivityInfo;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

import androidx.webkit.WebViewAssetLoader;

/**
 * Beat Blobs som Android-app: spelet (HTML/JS) ligger i appens assets och visas i en WebView i helskärm.
 * Filerna serveras via https://appassets.androidplatform.net/ så att fetch, workers och IndexedDB fungerar som på webben.
 * MIDI går via Androids eget MIDI-stöd (MidiBridge) eftersom WebView saknar Web MIDI.
 */
public class MainActivity extends Activity {
    private static final int FILE_REQ = 4711;
    private static final String START_URL = "https://appassets.androidplatform.net/assets/www/index.html";

    private WebView web;
    private MidiBridge midi;
    private HapticBridge haptics;
    private BackupBridge backup;
    private TvBridge tv;
    private LanBridge lan;
    private ValueCallback<Uri[]> fileCallback;
    private long lastBack = 0;
    private volatile boolean swedish = false;

    /** Only receives the web game's language choice for our native prompts. */
    public final class LanguageBridge {
        @JavascriptInterface
        public void setLanguage(String language) {
            swedish = "sv".equals(language);
        }
    }

    /**
     * The one question the page may ask the internet: synchronized lyrics from lrclib.net, while lyrics are switched on.
     * Only the title and the artist are sent. Called on WebView's own background thread.
     */
    private static WebResourceResponse searchLyrics(Uri page) {
        HttpURLConnection c = null;
        try {
            Uri.Builder u = Uri.parse("https://lrclib.net/api/search").buildUpon();
            for (String k : new String[]{"track_name", "artist_name"}) {
                String v = page.getQueryParameter(k);
                if (v != null && !v.isEmpty()) u.appendQueryParameter(k, v.length() > 120 ? v.substring(0, 120) : v);
            }
            c = (HttpURLConnection) new URL(u.build().toString()).openConnection();
            c.setConnectTimeout(8000);
            c.setReadTimeout(12000);
            c.setRequestProperty("User-Agent", "MIDI-Beat");
            if (c.getResponseCode() == 200) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] b = new byte[16384];
                try (InputStream in = c.getInputStream()) {
                    for (int n; (n = in.read(b)) > 0; ) {
                        out.write(b, 0, n);
                        if (out.size() > 4 << 20) throw new IOException("too large");
                    }
                }
                return new WebResourceResponse("application/json", "utf-8", new ByteArrayInputStream(out.toByteArray()));
            }
        } catch (IOException | RuntimeException ignored) {
        } finally {
            if (c != null) c.disconnect();
        }
        return new WebResourceResponse("application/json", "utf-8", 502, "Unavailable", null, new ByteArrayInputStream(new byte[0]));
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true); // felsök med chrome://inspect
        }

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setBackgroundColor(0xFF1B1140);
        setContentView(web);
        // USB/Bluetooth keyboards deliver ordinary key events to the WebView.
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        web.requestFocus();
        tv = new TvBridge(this, web);
        web.addJavascriptInterface(tv, "BBTV");
        if (tv.isEnabled()) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        // The network permission is for Versus on two devices only. The page itself stays off the network, as before.
        s.setBlockNetworkLoads(true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if ("/lrclib/search".equals(request.getUrl().getPath())
                        && "appassets.androidplatform.net".equals(request.getUrl().getHost())) return searchLyrics(request.getUrl());
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try {
                    if (tv != null && tv.isEnabled()) {
                        // Prefer the system document picker (including USB drives if exposed by the box).
                        Intent documents = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        documents.addCategory(Intent.CATEGORY_OPENABLE);
                        documents.setType("*/*");
                        documents.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                        try { startActivityForResult(documents, FILE_REQ); }
                        catch (Exception unavailable) { startActivityForResult(i, FILE_REQ); }
                    } else startActivityForResult(Intent.createChooser(i, swedish ? "Välj fil" : "Choose file"), FILE_REQ);
                } catch (Exception e) {
                    fileCallback = null;
                    if (tv != null && tv.isEnabled())
                        Toast.makeText(MainActivity.this, swedish ? "Ingen filväljare tillgänglig på TV-boxen" : "No file picker available on this TV box", Toast.LENGTH_LONG).show();
                    return false;
                }
                return true;
            }
        });

        midi = new MidiBridge(this, web);
        web.addJavascriptInterface(midi, "BBNative");
        haptics = new HapticBridge(this);
        web.addJavascriptInterface(haptics, "BBHaptics");
        backup = new BackupBridge(this, web);
        web.addJavascriptInterface(backup, "BBBackup");
        lan = new LanBridge(this, web);
        web.addJavascriptInterface(lan, "BBLan");
        web.addJavascriptInterface(new LanguageBridge(), "BBLocale");
        // Använd en ny URL för varje APK-version, utan att rensa IndexedDB eller inställningar.
        // Samma origin behåller användarens låtar, egna noter och kalibrering.
        String buildUrl = START_URL;
        try {
            buildUrl += "?build=" + getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
        } catch (Exception ignored) { }
        web.loadUrl(buildUrl);
        hideSystemUi();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (backup != null && backup.onActivityResult(requestCode, resultCode, data)) return;
        if (requestCode != FILE_REQ || fileCallback == null) return;
        Uri[] result = null;
        if (resultCode == RESULT_OK && data != null) {
            ClipData clip = data.getClipData();
            if (clip != null && clip.getItemCount() > 0) {
                result = new Uri[clip.getItemCount()];
                for (int i = 0; i < clip.getItemCount(); i++) result[i] = clip.getItemAt(i).getUri();
            } else if (data.getData() != null) {
                result = new Uri[]{data.getData()};
            }
        }
        fileCallback.onReceiveValue(result);
        fileCallback = null;
    }

    // Restrict advanced TV input handling to the game, not the standalone Chart Studio.
    private boolean tvGamePage() {
        String url = web == null ? null : web.getUrl();
        return tv != null && tv.isEnabled() && url != null && url.startsWith(START_URL);
    }
    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        if (tvGamePage() && tv.key(event)) return true;
        return super.dispatchKeyEvent(event);
    }
    @Override public boolean dispatchGenericMotionEvent(MotionEvent event) {
        if (tvGamePage() && tv.motion(event)) return true;
        return super.dispatchGenericMotionEvent(event);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // Spelet bestämmer: pausa / tillbaka till menyn. Svarar det 0 (huvudmenyn) stänger ett andra tryck appen.
        web.evaluateJavascript("window.__bbBack?String(window.__bbBack()):'0'", value -> {
            if (value != null && value.contains("1")) return;
            long now = System.currentTimeMillis();
            if (now - lastBack < 2000) {
                finish();
            } else {
                lastBack = now;
                Toast.makeText(this, swedish ? "Tryck bakåt igen för att avsluta" : "Press back again to exit", Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    protected void onPause() {
        if (haptics != null) haptics.setForeground(false);
        if (tv != null) tv.releaseAll();
        // pausa en pågående låt när appen hamnar i bakgrunden
        web.evaluateJavascript("try{window.__bbPause&&window.__bbPause()}catch(e){}", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (haptics != null) haptics.setForeground(true);
        web.onResume();
        web.evaluateJavascript("try{window.__bbResume&&window.__bbResume()}catch(e){}", null);
        hideSystemUi();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    protected void onDestroy() {
        if (haptics != null) haptics.setForeground(false);
        if (tv != null) tv.close();
        if (midi != null) midi.close();
        if (backup != null) backup.close();
        if (lan != null) lan.close();
        if (web != null) web.destroy();
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    private void hideSystemUi() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }
}
