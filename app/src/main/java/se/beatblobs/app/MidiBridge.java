package se.beatblobs.app;

import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.media.midi.MidiDevice;
import android.media.midi.MidiDeviceInfo;
import android.media.midi.MidiInputPort;
import android.media.midi.MidiManager;
import android.media.midi.MidiOutputPort;
import android.media.midi.MidiReceiver;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.zip.CRC32;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Bro mellan Androids MIDI (android.media.midi, USB-MIDI utan behörighetsfråga) och spelet i WebView.
 * Spelet ser det som vanlig Web MIDI (polyfill i index.html): window.__bbMidiDevices(json) och window.__bbMidiIn(id,b0,b1,b2,nanos).
 */
public class MidiBridge {
    private final Activity activity;
    private final WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private MidiManager manager;
    private MidiManager.DeviceCallback callback;
    private boolean started = false;

    private final Map<String, MidiDevice> devices = new HashMap<>();
    private final Map<String, String> names = new HashMap<>();
    private final Map<String, List<MidiOutputPort>> fromDevice = new HashMap<>(); // data från padsen
    private final Map<String, MidiInputPort> toDevice = new HashMap<>();          // data till padsen (lampor)

    public MidiBridge(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    /** Androids monotona klocka, så att spelet kan räkna om MIDI-tidsstämplar till performance.now(). */
    @JavascriptInterface
    public String nanoNow() {
        return Long.toString(System.nanoTime());
    }

    @JavascriptInterface
    public void midiStart() {
        main.post(this::start);
    }

    /** Koppla från MIDI: sluta lyssna på enheter och stäng alla portar (Studio, "Koppla från MIDI"). */
    @JavascriptInterface
    public void midiStop() {
        main.post(this::stop);
    }

    private void stop() {
        if (!started) return;
        started = false;
        if (manager != null && callback != null) {
            try { manager.unregisterDeviceCallback(callback); } catch (Exception ignored) { }
        }
        callback = null;
        synchronized (this) {
            for (String id : new ArrayList<>(devices.keySet())) closeDevice(id);
        }
        push();
    }

    /** Skicka MIDI till en enhet, t.ex. för att tända padsens lampor. bytes = "144,36,100". */
    @JavascriptInterface
    public boolean midiSend(String id, String bytes, int delayMs) {
        MidiInputPort port;
        synchronized (this) { port = toDevice.get(id); }
        if (port == null || bytes == null || bytes.isEmpty()) return false;
        try {
            String[] parts = bytes.split(",");
            byte[] b = new byte[parts.length];
            for (int i = 0; i < parts.length; i++) b[i] = (byte) Integer.parseInt(parts[i].trim());
            long when = System.nanoTime() + Math.max(0, delayMs) * 1_000_000L;
            port.send(b, 0, b.length, when);
            return true;
        } catch (IOException | NumberFormatException ignored) {
            return false;
        }
    }

    @SuppressWarnings("deprecation")
    private void start() {
        if (started) { push(); return; }
        started = true;
        if (!activity.getPackageManager().hasSystemFeature(PackageManager.FEATURE_MIDI)) { push(); return; }
        manager = (MidiManager) activity.getSystemService(Context.MIDI_SERVICE);
        if (manager == null) { push(); return; }
        for (MidiDeviceInfo info : manager.getDevices()) open(info);
        callback = new MidiManager.DeviceCallback() {
            @Override
            public void onDeviceAdded(MidiDeviceInfo info) { open(info); }

            @Override
            public void onDeviceRemoved(MidiDeviceInfo info) {
                closeDevice(idOf(info));
                push();
            }
        };
        manager.registerDeviceCallback(callback, main);
        push();
    }

    /** Androids device-id -> id mot spelet, så länge enheten är inkopplad. */
    private final Map<Integer, String> assigned = new HashMap<>();

    private synchronized String idOf(MidiDeviceInfo info) {
        String id = assigned.get(info.getId());
        if (id != null) return id;
        Bundle p = info.getProperties();
        id = stableId(p.getString(MidiDeviceInfo.PROPERTY_MANUFACTURER),
                p.getString(MidiDeviceInfo.PROPERTY_PRODUCT),
                p.getString(MidiDeviceInfo.PROPERTY_SERIAL_NUMBER));
        // Utan serienummer, eller om två enheter delar nummer: Androids tillfälliga id
        if (id == null || assigned.containsValue(id)) id = "d" + info.getId();
        assigned.put(info.getId(), id);
        return id;
    }

    /** Samma id efter återanslutning för en enhet med serienummer, annars null. */
    static String stableId(String maker, String product, String serial) {
        if (serial == null || serial.trim().replace("0", "").isEmpty()) return null;
        CRC32 crc = new CRC32();
        crc.update((maker + "|" + product + "|" + serial.trim()).getBytes(StandardCharsets.UTF_8));
        return "d" + (1_000_000_000L + crc.getValue());
    }

    private void open(final MidiDeviceInfo info) {
        final String id = idOf(info);
        synchronized (this) { if (devices.containsKey(id)) return; }
        if (info.getOutputPortCount() == 0 && info.getInputPortCount() == 0) return;
        manager.openDevice(info, device -> {
            if (device == null) return;
            if (!started) { try { device.close(); } catch (IOException ignored) { } return; }
            synchronized (MidiBridge.this) {
                devices.put(id, device);
                Bundle p = info.getProperties();
                String name = p.getString(MidiDeviceInfo.PROPERTY_NAME);
                if (name == null) name = p.getString(MidiDeviceInfo.PROPERTY_PRODUCT, "MIDI");
                names.put(id, name);
                List<MidiOutputPort> outs = new ArrayList<>();
                for (int k = 0; k < info.getOutputPortCount(); k++) {
                    MidiOutputPort op = device.openOutputPort(k);
                    if (op != null) {
                        op.connect(new Receiver(k == 0 ? id : id + "#" + k));
                        outs.add(op);
                    }
                }
                fromDevice.put(id, outs);
                if (info.getInputPortCount() > 0) {
                    MidiInputPort ip = device.openInputPort(0);
                    if (ip != null) toDevice.put(id, ip);
                }
                // Extra portar (t.ex. Launchpadens MIDI-port efter DAW-porten) för LED-utgång
                for (int k = 1; k < info.getInputPortCount(); k++) {
                    MidiInputPort extra = device.openInputPort(k);
                    if (extra != null) toDevice.put(id + "#" + k, extra);
                }
            }
            push();
        }, main);
    }

    private synchronized void closeDevice(String id) {
        assigned.values().remove(id);
        List<MidiOutputPort> outs = fromDevice.remove(id);
        if (outs != null) for (MidiOutputPort op : outs) { try { op.close(); } catch (IOException ignored) { } }
        MidiInputPort ip = toDevice.remove(id);
        if (ip != null) { try { ip.close(); } catch (IOException ignored) { } }
        for (String key : new ArrayList<>(toDevice.keySet())) {
            if (!key.startsWith(id + "#")) continue;
            try { toDevice.remove(key).close(); } catch (IOException ignored) { }
        }
        MidiDevice d = devices.remove(id);
        if (d != null) { try { d.close(); } catch (IOException ignored) { } }
        names.remove(id);
    }

    /** Skicka listan med enheter till spelet. */
    private void push() {
        String json;
        synchronized (this) {
            JSONArray arr = new JSONArray();
            try {
                for (String id : devices.keySet()) {
                    JSONObject o = new JSONObject();
                    o.put("id", id);
                    o.put("name", names.get(id));
                    o.put("label", portLabel(devices.get(id), 0));
                    List<MidiOutputPort> outs = fromDevice.get(id);
                    o.put("in", outs != null && outs.stream().anyMatch(port -> port.getPortNumber() == 0) ? 1 : 0);
                    o.put("out", toDevice.containsKey(id) ? 1 : 0);
                    arr.put(o);
                    int max = 0;
                    if (outs != null) for (MidiOutputPort port : outs) max = Math.max(max, port.getPortNumber());
                    for (String key : toDevice.keySet()) if (key.startsWith(id + "#")) max = Math.max(max, Integer.parseInt(key.substring(id.length()+1)));
                    for (int k = 1; k <= max; k++) {
                        String key = id + "#" + k;
                        final int index = k;
                        boolean input = outs != null && outs.stream().anyMatch(port -> port.getPortNumber() == index);
                        boolean output = toDevice.containsKey(key);
                        if (input || output) arr.put(new JSONObject().put("id", key).put("in", input ? 1 : 0).put("out", output ? 1 : 0).put("name", names.get(id) + " port " + (k+1)).put("label", portLabel(devices.get(id), k)));
                    }
                }
            } catch (Exception ignored) {
            }
            json = arr.toString();
        }
        final String js = "window.__bbMidiDevices&&window.__bbMidiDevices(" + JSONObject.quote(json) + ")";
        main.post(() -> web.evaluateJavascript(js, null));
    }

    public synchronized void close() {
        if (manager != null && callback != null) {
            try { manager.unregisterDeviceCallback(callback); } catch (Exception ignored) { }
        }
        for (String id : new ArrayList<>(devices.keySet())) closeDevice(id);
    }

    /** Tolkar MIDI-strömmen (med running status) till enskilda kanalmeddelanden och skickar dem till spelet direkt. */
    /** USB-enhetens eget namn på porten där vi skickar lampdata, t.ex. "DAW" eller "MIDI". Ofta tomt. */
    private static String portLabel(MidiDevice device, int number) {
        for (MidiDeviceInfo.PortInfo port : device.getInfo().getPorts()) {
            if (port.getType() == MidiDeviceInfo.PortInfo.TYPE_INPUT && port.getPortNumber() == number) return port.getName();
        }
        return "";
    }

    private class Receiver extends MidiReceiver {
        private final String id;
        private int status = 0, need = 0, n = 0;
        private final int[] data = new int[2];

        Receiver(String id) { this.id = id; }

        @Override
        public void onSend(byte[] msg, int offset, int count, long timestamp) {
            for (int i = offset; i < offset + count; i++) {
                int b = msg[i] & 0xFF;
                if (b >= 0xF8) continue;                    // realtid (klocka m.m.)
                if (b >= 0x80) {
                    if (b >= 0xF0) { status = 0; continue; } // sysex/system: hoppa över
                    status = b;
                    n = 0;
                    int cmd = b & 0xF0;
                    need = (cmd == 0xC0 || cmd == 0xD0) ? 1 : 2;
                    continue;
                }
                if (status == 0) continue;
                data[n++] = b;
                if (n == need) {
                    long ts = timestamp > 0 ? timestamp : System.nanoTime();
                    final String js = "window.__bbMidiIn&&window.__bbMidiIn('" + id + "'," + status + "," + data[0] + ","
                            + (need == 2 ? data[1] : 0) + "," + ts + ")";
                    main.post(() -> web.evaluateJavascript(js, null));
                    n = 0;
                }
            }
        }
    }
}
