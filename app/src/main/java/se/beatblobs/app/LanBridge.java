package se.beatblobs.app;

import android.app.Activity;
import android.content.Context;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.ArrayDeque;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/**
 * Versus on two devices: finds the other device on the local network and carries messages for the page (lan.js).
 * Runs only while the player has the invitation or search open, or plays such a match. Everything on Android's main thread
 * except the sockets in LanLink.
 */
public final class LanBridge {
    private static final String TYPE = "_midibeat._tcp";
    private final Activity activity;
    private final WebView web;
    private final NsdManager nsd;
    private LanLink link;
    private NsdManager.RegistrationListener registered;
    private NsdManager.DiscoveryListener searching;
    private final Map<String, NsdServiceInfo> found = new HashMap<>();
    private final ArrayDeque<NsdServiceInfo> waiting = new ArrayDeque<>();
    private boolean resolving, gone;

    public LanBridge(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        nsd = (NsdManager) activity.getSystemService(Context.NSD_SERVICE);
    }

    /** Opens for one guest and announces the name on the local network. */
    @JavascriptInterface
    public void host(String name) {
        ui(() -> {
            stopNow();
            try {
                link = new LanLink(listener());
                int port = link.host();
                tell("address", address() + ":" + port);
                if (nsd == null) return;
                NsdServiceInfo i = new NsdServiceInfo();
                i.setServiceName(shorten(name));
                i.setServiceType(TYPE);
                i.setPort(port);
                registered = new NsdManager.RegistrationListener() {
                    @Override public void onServiceRegistered(NsdServiceInfo info) { }
                    @Override public void onRegistrationFailed(NsdServiceInfo info, int error) { ui(() -> { if (registered == this) registered = null; tell("hidden", ""); }); }
                    @Override public void onServiceUnregistered(NsdServiceInfo info) { }
                    @Override public void onUnregistrationFailed(NsdServiceInfo info, int error) { }
                };
                nsd.registerService(i, NsdManager.PROTOCOL_DNS_SD, registered);
            } catch (Exception e) { stopNow(); tell("error", ""); }
        });
    }

    /** Looks for hosts. Each one comes as "found" with its name, and "lost" when it goes away. */
    @JavascriptInterface
    public void find() {
        ui(() -> {
            stopNow();
            if (nsd == null) { tell("hidden", ""); return; }
            searching = new NsdManager.DiscoveryListener() {
                @Override public void onDiscoveryStarted(String type) { }
                @Override public void onDiscoveryStopped(String type) { }
                @Override public void onStartDiscoveryFailed(String type, int error) { ui(() -> { if (searching == this) searching = null; tell("hidden", ""); }); }
                @Override public void onStopDiscoveryFailed(String type, int error) { }
                @Override public void onServiceFound(NsdServiceInfo info) { ui(() -> { if (searching != this) return; waiting.add(info); resolve(); }); }
                @Override public void onServiceLost(NsdServiceInfo info) { ui(() -> { if (found.remove(info.getServiceName()) != null) tell("lost", info.getServiceName()); }); }
            };
            try { nsd.discoverServices(TYPE, NsdManager.PROTOCOL_DNS_SD, searching); }
            catch (RuntimeException e) { searching = null; tell("hidden", ""); }
        });
    }

    // Older Android versions can only look up one address at a time.
    @SuppressWarnings("deprecation")
    private void resolve() {
        if (resolving || waiting.isEmpty() || nsd == null) return;
        resolving = true;
        try {
            nsd.resolveService(waiting.poll(), new NsdManager.ResolveListener() {
                @Override public void onResolveFailed(NsdServiceInfo info, int error) { ui(() -> { resolving = false; resolve(); }); }
                @Override public void onServiceResolved(NsdServiceInfo info) {
                    ui(() -> {
                        resolving = false;
                        if (searching != null && LanLink.local(info.getHost())) {
                            found.put(info.getServiceName(), info);
                            tell("found", info.getServiceName());
                        }
                        resolve();
                    });
                }
            });
        } catch (RuntimeException e) { resolving = false; }
    }

    /** A name that came with "found". */
    @JavascriptInterface
    @SuppressWarnings("deprecation")
    public void join(String name) {
        ui(() -> {
            NsdServiceInfo i = found.get(name);
            if (i == null) { tell("error", ""); return; }
            go(i.getHost(), i.getPort());
        });
    }

    /** The address the host's screen shows, for networks that do not let devices find each other: 192.168.1.5:41234 */
    @JavascriptInterface
    public void joinAddress(String text) {
        ui(() -> {
            try {
                java.util.regex.Matcher m = java.util.regex.Pattern.compile("(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3}):(\\d{1,5})").matcher(text.trim());
                if (!m.matches()) throw new IllegalArgumentException();
                byte[] b = new byte[4];
                for (int i = 0; i < 4; i++) {
                    int v = Integer.parseInt(m.group(i + 1));
                    if (v > 255) throw new IllegalArgumentException();
                    b[i] = (byte) v;
                }
                go(InetAddress.getByAddress(b), Integer.parseInt(m.group(5))); // no name lookup
            } catch (Exception e) { tell("error", ""); }
        });
    }

    private void go(InetAddress address, int port) {
        stopNow();
        link = new LanLink(listener());
        link.join(address, port);
    }

    /** The player said yes to the guest. The device is no longer announced. */
    @JavascriptInterface public void accept() { ui(() -> { if (link != null) link.accept(); quiet(); }); }
    @JavascriptInterface public void drop() { ui(() -> { if (link != null) link.drop(); }); }
    @JavascriptInterface public void stop() { ui(this::stopNow); }

    @JavascriptInterface
    public void send(String text) { ui(() -> { if (link != null) link.text(text); }); }

    @JavascriptInterface
    public void sendData(String base64) {
        ui(() -> {
            try { if (link != null) link.data(Base64.decode(base64, Base64.NO_WRAP)); } catch (IllegalArgumentException ignored) { }
        });
    }

    /** Called by the Activity on the main thread. */
    public void close() { gone = true; stopNow(); }

    private LanLink.Listener listener() {
        return new LanLink.Listener() {
            private boolean mine() { return link != null && this == current; }
            @Override public void state(String s) { ui(() -> { if (mine()) tell(s, ""); }); }
            @Override public void text(String s) { ui(() -> { if (mine()) tell("text", s); }); }
            @Override public void data(byte[] b) {
                final String s = Base64.encodeToString(b, Base64.NO_WRAP);
                ui(() -> { if (mine()) tell("data", s); });
            }
            { current = this; }
        };
    }
    private LanLink.Listener current;

    private void stopNow() {
        quiet();
        if (link != null) link.close();
        link = null;
        current = null;
        found.clear();
        waiting.clear();
    }

    private void quiet() {
        try { if (registered != null) nsd.unregisterService(registered); } catch (RuntimeException ignored) { }
        try { if (searching != null) nsd.stopServiceDiscovery(searching); } catch (RuntimeException ignored) { }
        registered = null;
        searching = null;
    }

    private void ui(Runnable r) { activity.runOnUiThread(() -> { if (!gone) r.run(); }); }

    private void tell(String type, String detail) {
        web.evaluateJavascript("window.__bbLan&&window.__bbLan(" + JSONObject.quote(type) + "," + JSONObject.quote(detail) + ")", null);
    }

    private static String shorten(String name) {
        String n = name == null ? "" : name.trim();
        if (n.isEmpty()) n = "MIDI-Beat";
        return n.substring(0, n.offsetByCodePoints(0, Math.min(15, n.codePointCount(0, n.length()))));
    }

    /** This device on the Wi-Fi or its own hotspot. */
    private static String address() {
        String best = "";
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback() || n.isPointToPoint()) continue;
                for (InetAddress a : Collections.list(n.getInetAddresses()))
                    if (a instanceof Inet4Address && a.isSiteLocalAddress() && (best.isEmpty() || n.getName().startsWith("wlan") || n.getName().startsWith("ap"))) best = a.getHostAddress();
            }
        } catch (Exception ignored) { }
        return best;
    }
}
