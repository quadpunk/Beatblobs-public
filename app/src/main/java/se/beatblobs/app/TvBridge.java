package se.beatblobs.app;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.hardware.input.InputManager;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;

/** Android TV-only input adapter. The ordinary phone WebView path is unchanged. */
public final class TvBridge implements InputManager.InputDeviceListener {
    private final Activity activity;
    private final WebView web;
    private final InputManager input;
    private final SharedPreferences prefs;
    private final boolean enabled;
    private final Map<Integer,Integer> slots = new HashMap<>();
    // A button can be reported both as a key and a joystick axis; merge its pressed state.
    private final Map<String,Integer> held = new HashMap<>();
    private boolean closed;
    private volatile boolean textEditing;

    TvBridge(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        prefs = activity.getSharedPreferences("beatblobs_tv", Context.MODE_PRIVATE);
        enabled = "on".equals(getMode()) || ("auto".equals(getMode()) && detectsTv(activity));
        input = (InputManager) activity.getSystemService(Context.INPUT_SERVICE);
        if (enabled && input != null) {
            for (int id : input.getInputDeviceIds()) {
                if (isController(input.getInputDevice(id))) slot(id);
            }
            input.registerInputDeviceListener(this, null);
        }
    }
    static boolean detectsTv(Context c) {
        UiModeManager manager = (UiModeManager) c.getSystemService(Context.UI_MODE_SERVICE);
        PackageManager pm = c.getPackageManager();
        return (manager != null && manager.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION)
                || pm.hasSystemFeature(PackageManager.FEATURE_LEANBACK)
                || pm.hasSystemFeature(PackageManager.FEATURE_TELEVISION);
    }
    @JavascriptInterface public boolean isEnabled() { return enabled; }
    @JavascriptInterface public String getMode() {
        String mode = prefs.getString("mode", "auto");
        return "on".equals(mode) || "off".equals(mode) ? mode : "auto";
    }
    @JavascriptInterface public void setMode(String mode) {
        if (!"on".equals(mode) && !"off".equals(mode) && !"auto".equals(mode)) return;
        if (mode.equals(getMode())) return;
        prefs.edit().putString("mode", mode).apply();
        activity.runOnUiThread(() -> { if (!activity.isFinishing()) activity.recreate(); });
    }
    @JavascriptInterface public long uptimeMillis() { return SystemClock.uptimeMillis(); }
    @JavascriptInterface public void setTextEditing(boolean editing) { textEditing = editing; }
    @JavascriptInterface public void activateFocused() {
        activity.runOnUiThread(() -> {
            if (closed) return;
            long time = SystemClock.uptimeMillis();
            web.dispatchKeyEvent(new KeyEvent(time, time, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ENTER, 0));
            web.dispatchKeyEvent(new KeyEvent(time, time, KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ENTER, 0));
        });
    }
    @JavascriptInterface public void showKeyboard() {
        activity.runOnUiThread(() -> {
            InputMethodManager imm = (InputMethodManager) activity.getSystemService(Context.INPUT_METHOD_SERVICE);
            if (imm != null) imm.showSoftInput(web, InputMethodManager.SHOW_IMPLICIT);
        });
    }
    @JavascriptInterface public void hideKeyboard() {
        activity.runOnUiThread(() -> {
            InputMethodManager imm = (InputMethodManager) activity.getSystemService(Context.INPUT_METHOD_SERVICE);
            if (imm != null) imm.hideSoftInputFromWindow(web.getWindowToken(), 0);
        });
    }
    private static boolean isController(InputDevice d) {
        if (d == null) return false;
        int s = d.getSources();
        return (s & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD
                || (s & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
    }
    private synchronized int slot(int id) {
        Integer old = slots.get(id);
        if (old != null) return old;
        int next = 0;
        while (slots.containsValue(next)) next++;
        slots.put(id, next);
        return next;
    }
    @JavascriptInterface public synchronized String controllers() {
        JSONArray array = new JSONArray();
        if (!enabled || input == null) return array.toString();
        for (int id : input.getInputDeviceIds()) {
            InputDevice d = input.getInputDevice(id);
            if (!isController(d)) continue;
            try {
                JSONObject o = new JSONObject();
                o.put("index", slot(id));
                o.put("name", d.getName());
                array.put(o);
            } catch (Exception ignored) {}
        }
        return array.toString();
    }
    private static int button(int key) {
        switch (key) {
            case KeyEvent.KEYCODE_BUTTON_A: return 0;
            case KeyEvent.KEYCODE_BUTTON_B: return 1;
            case KeyEvent.KEYCODE_BUTTON_X: return 2;
            case KeyEvent.KEYCODE_BUTTON_Y: return 3;
            case KeyEvent.KEYCODE_BUTTON_L1: return 4;
            case KeyEvent.KEYCODE_BUTTON_R1: return 5;
            case KeyEvent.KEYCODE_BUTTON_L2: return 6;
            case KeyEvent.KEYCODE_BUTTON_R2: return 7;
            case KeyEvent.KEYCODE_BUTTON_SELECT: return 8;
            case KeyEvent.KEYCODE_BUTTON_START: return 9;
            case KeyEvent.KEYCODE_BUTTON_THUMBL: return 10;
            case KeyEvent.KEYCODE_BUTTON_THUMBR: return 11;
            case KeyEvent.KEYCODE_DPAD_UP: return 12;
            case KeyEvent.KEYCODE_DPAD_DOWN: return 13;
            case KeyEvent.KEYCODE_DPAD_LEFT: return 14;
            case KeyEvent.KEYCODE_DPAD_RIGHT: return 15;
            case KeyEvent.KEYCODE_BUTTON_MODE: return 16;
            case KeyEvent.KEYCODE_DPAD_CENTER: return 0;
            default:
                return key >= KeyEvent.KEYCODE_BUTTON_1 && key <= KeyEvent.KEYCODE_BUTTON_16
                        ? 17 + key - KeyEvent.KEYCODE_BUTTON_1 : -1;
        }
    }
    private static int remoteButton(int key) {
        switch (key) {
            case KeyEvent.KEYCODE_DPAD_UP: return 12;
            case KeyEvent.KEYCODE_DPAD_DOWN: return 13;
            case KeyEvent.KEYCODE_DPAD_LEFT: return 14;
            case KeyEvent.KEYCODE_DPAD_RIGHT: return 15;
            case KeyEvent.KEYCODE_DPAD_CENTER: return 0;
            case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: return 9;
            default: return -1;
        }
    }
    boolean key(KeyEvent e) {
        if (!enabled || textEditing || closed) return false;
        if (e.getAction() != KeyEvent.ACTION_DOWN && e.getAction() != KeyEvent.ACTION_UP) return false;
        boolean pad = isController(e.getDevice());
        int b = pad ? button(e.getKeyCode()) : remoteButton(e.getKeyCode());
        if (b < 0 && pad && e.getKeyCode() == KeyEvent.KEYCODE_ENTER) b = 0;
        if (b < 0) return false; // Back, text entry, volume and ordinary keys retain Android handling.
        int device = pad ? slot(e.getDeviceId()) : -1;
        update(pad ? "pad" : "remote", device, b, e.getAction() == KeyEvent.ACTION_DOWN,
                1, e.getRepeatCount() > 0, e.getEventTime());
        return true;
    }
    private float axis(MotionEvent e, int axis) {
        return e.getDevice() != null && e.getDevice().getMotionRange(axis, e.getSource()) != null
                ? e.getAxisValue(axis) : 0f;
    }
    boolean motion(MotionEvent e) {
        if (!enabled || textEditing || closed || e.getActionMasked() != MotionEvent.ACTION_MOVE
                || !isController(e.getDevice()) || (e.getSource() & InputDevice.SOURCE_JOYSTICK) != InputDevice.SOURCE_JOYSTICK)
            return false;
        int d = slot(e.getDeviceId());
        float x = axis(e, MotionEvent.AXIS_HAT_X), y = axis(e, MotionEvent.AXIS_HAT_Y);
        axisButton(d, 12, -y, e.getEventTime()); axisButton(d, 13, y, e.getEventTime());
        axisButton(d, 14, -x, e.getEventTime()); axisButton(d, 15, x, e.getEventTime());
        axisButton(d, 6, Math.max(axis(e, MotionEvent.AXIS_LTRIGGER), axis(e, MotionEvent.AXIS_BRAKE)), e.getEventTime());
        axisButton(d, 7, Math.max(axis(e, MotionEvent.AXIS_RTRIGGER), axis(e, MotionEvent.AXIS_GAS)), e.getEventTime());
        return true;
    }
    private void axisButton(int d, int b, float v, long time) {
        boolean was = (held.getOrDefault("pad:" + d + ":" + b, 0) & 2) != 0;
        update("pad", d, b, v >= (was ? .35f : .65f), 2, false, time);
    }
    private void update(String kind, int device, int button, boolean down, int bit, boolean repeat, long time) {
        String k = kind + ":" + device + ":" + button;
        int old = held.getOrDefault(k, 0), next = down ? old | bit : old & ~bit;
        if (next != 0) held.put(k, next); else held.remove(k);
        if ((old == 0) != (next == 0) || repeat && down && bit == 1) emit(kind, device, button, next != 0, repeat && old != 0, time);
    }
    private void emit(String kind, int device, int button, boolean down, boolean repeat, long time) {
        if (!closed) web.evaluateJavascript("window.__bbTvNative&&window.__bbTvNative(" + JSONObject.quote(kind) + "," +
                device + "," + button + "," + down + "," + repeat + "," + time + ")", null);
    }
    private void releaseDevice(Integer target) {
        for (String k : new ArrayList<>(held.keySet())) {
            String[] parts = k.split(":");
            int d = Integer.parseInt(parts[1]);
            if (target != null && target != d) continue;
            held.remove(k);
            emit(parts[0], d, Integer.parseInt(parts[2]), false, false, SystemClock.uptimeMillis());
        }
    }
    void releaseAll() { releaseDevice(null); textEditing = false; }
    @Override public void onInputDeviceAdded(int id) {
        if (input != null && isController(input.getInputDevice(id))) slot(id);
    }
    @Override public void onInputDeviceChanged(int id) {
        if (input != null && isController(input.getInputDevice(id))) slot(id);
        else onInputDeviceRemoved(id);
    }
    @Override public synchronized void onInputDeviceRemoved(int id) {
        Integer d = slots.remove(id);
        if (d != null) releaseDevice(d);
    }
    void close() {
        if (enabled && input != null) input.unregisterInputDeviceListener(this);
        held.clear(); closed = true;
    }
}
