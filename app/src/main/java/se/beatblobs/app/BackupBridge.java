package se.beatblobs.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONObject;
import java.io.OutputStream;

/** Saves a user-selected document outside app-private storage. No storage permission or server. */
final class BackupBridge {
    private static final int REQUEST = 4712;
    private final Activity activity;
    private final WebView web;
    private String token;
    private OutputStream stream;
    private boolean closed;
    BackupBridge(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }
    @JavascriptInterface
    public synchronized boolean begin(String id, String name) {
        if (closed || token != null || id == null || !id.matches("[A-Za-z0-9_-]{1,100}") ||
            name == null || !name.matches("(?:BeatBlobs|MIDI-Beat)-[A-Za-z0-9_-]{1,100}\\.(bbbackup|bbchart|mid|json)")) return false;
        token = id;
        activity.runOnUiThread(() -> {
            synchronized (BackupBridge.this) {
                if (closed || !id.equals(token)) return;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType(name.endsWith(".mid") ? "audio/midi" : name.endsWith(".json") ? "application/json" : "application/octet-stream");
                intent.putExtra(Intent.EXTRA_TITLE, name);
                try { activity.startActivityForResult(intent, REQUEST); }
                catch (Exception e) { clear(); notifyTarget(id, "error"); }
            }
        });
        return true;
    }
    synchronized boolean onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode != REQUEST) return false;
        if (closed || token == null) return true;
        String id = token;
        Uri uri = data == null ? null : data.getData();
        if (resultCode != Activity.RESULT_OK || uri == null) {
            clear(); notifyTarget(id, "cancel"); return true;
        }
        try {
            stream = activity.getContentResolver().openOutputStream(uri, "wt");
            if (stream == null) throw new IllegalStateException("File unavailable");
            notifyTarget(id, "ready");
        } catch (Exception e) { clear(); notifyTarget(id, "error"); }
        return true;
    }
    @JavascriptInterface
    public synchronized boolean write(String id, String chunk) {
        if (closed || stream == null || id == null || !id.equals(token) || chunk == null || chunk.length() > 180000) return false;
        try { stream.write(Base64.decode(chunk, Base64.NO_WRAP)); return true; }
        catch (Exception e) { clear(); return false; }
    }
    @JavascriptInterface
    public synchronized boolean finish(String id) {
        if (closed || stream == null || id == null || !id.equals(token)) return false;
        try { stream.flush(); stream.close(); stream = null; token = null; return true; }
        catch (Exception e) { clear(); return false; }
    }
    @JavascriptInterface
    public synchronized void abort(String id) { if (id != null && id.equals(token)) clear(); }
    synchronized void close() { closed = true; clear(); }
    private void clear() {
        if (stream != null) try { stream.close(); } catch (Exception ignored) { }
        stream = null; token = null;
    }
    private void notifyTarget(String id, String status) {
        activity.runOnUiThread(() -> {
            if (!closed) web.evaluateJavascript("window.__bbBackupTarget&&window.__bbBackupTarget(" +
                JSONObject.quote(id) + "," + JSONObject.quote(status) + ")", null);
        });
    }
}
