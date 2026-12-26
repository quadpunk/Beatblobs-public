package se.beatblobs.app;

import java.io.BufferedOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/**
 * One connection between two devices on the same local network, for Versus on two screens.
 * No Android classes, so it can be tested on any Java (tools/test-lan.cjs).
 *
 * Only private addresses are accepted. One guest at a time. Until the host's player has said yes, only short
 * messages are read, and nothing but the greeting is acted on by the game.
 * Frame: length (4 bytes), kind (1 byte: 0 alive, 1 text, 2 data), content.
 */
public final class LanLink {
    public interface Listener {
        /** open, closed, error */
        void state(String state);
        void text(String text);
        void data(byte[] bytes);
    }

    static final int MAGIC = 0x4D424C31; // "MBL1"
    static final int MAX = 16 * 1024 * 1024, MAX_BEFORE_ACCEPT = 2048;
    private static final int ALIVE_MS = 3000, SILENT_MS = 12000;
    private static final byte ALIVE = 0, TEXT = 1, DATA = 2;

    private static final class Frame {
        final byte kind;
        final byte[] bytes;
        Frame(byte kind, byte[] bytes) { this.kind = kind; this.bytes = bytes; }
    }

    private final Listener listener;
    private LinkedBlockingQueue<Frame> out; // one per connection
    private ServerSocket server;
    private Socket peer;
    private boolean closed, open;
    private volatile boolean accepted;

    public LanLink(Listener listener) { this.listener = listener; }

    /** Home and hotspot networks, never an address on the internet. */
    public static boolean local(InetAddress a) {
        if (a == null || a.isAnyLocalAddress() || a.isMulticastAddress()) return false;
        if (a.isSiteLocalAddress() || a.isLinkLocalAddress() || a.isLoopbackAddress()) return true;
        return a instanceof Inet6Address && (a.getAddress()[0] & 0xFE) == 0xFC; // unique local
    }

    /** Waits for one guest. Returns the port. */
    public synchronized int host() throws IOException {
        if (closed || server != null) throw new IOException("used");
        server = new ServerSocket(0, 2);
        final ServerSocket s = server;
        run("lan-host", () -> {
            while (!s.isClosed()) {
                Socket c = s.accept();
                boolean mine;
                synchronized (this) {
                    mine = !closed && peer == null && local(c.getInetAddress());
                    if (mine) peer = c;
                }
                if (mine) run("lan-peer", () -> serve(c, true)); else quiet(c);
            }
        });
        return s.getLocalPort();
    }

    /** Goes to a host. The answer comes as "open" or "error". */
    public void join(InetAddress address, int port) {
        accepted = true; // this player chose the host
        run("lan-join", () -> {
            if (!local(address) || port < 1 || port > 65535) throw new IOException("address");
            Socket c = new Socket();
            synchronized (this) {
                if (closed || peer != null) throw new IOException("used");
                peer = c;
            }
            c.connect(new InetSocketAddress(address, port), 6000);
            serve(c, false);
        });
    }

    /** The host's player said yes: longer messages and data may come. */
    public void accept() { accepted = true; }

    /** The host's player said no, or the guest left: wait for the next one. */
    public void drop() {
        Socket c;
        synchronized (this) { c = peer; }
        quiet(c);
    }

    public boolean text(String text) { return send(TEXT, text.getBytes(StandardCharsets.UTF_8)); }
    public boolean data(byte[] bytes) { return send(DATA, bytes); }

    private boolean send(byte kind, byte[] bytes) {
        LinkedBlockingQueue<Frame> q;
        synchronized (this) { if (closed || !open) return false; q = out; }
        return bytes.length <= MAX && q.offer(new Frame(kind, bytes));
    }

    public void close() {
        ServerSocket s;
        Socket c;
        synchronized (this) { if (closed) return; closed = true; s = server; c = peer; }
        try { if (s != null) s.close(); } catch (IOException ignored) { }
        quiet(c);
    }

    private void serve(Socket c, boolean host) throws IOException {
        boolean greeted = false;
        try {
            c.setTcpNoDelay(true);
            c.setSoTimeout(SILENT_MS);
            DataOutputStream o = new DataOutputStream(new BufferedOutputStream(c.getOutputStream(), 1 << 16));
            DataInputStream in = new DataInputStream(c.getInputStream());
            o.writeInt(MAGIC);
            o.flush();
            if (in.readInt() != MAGIC) throw new IOException("other program");
            final LinkedBlockingQueue<Frame> q = new LinkedBlockingQueue<>(64);
            synchronized (this) { if (closed) return; out = q; open = true; }
            greeted = true;
            listener.state("open");
            run("lan-write", () -> {
                try {
                    while (!c.isClosed()) {
                        Frame f = q.poll(ALIVE_MS, TimeUnit.MILLISECONDS);
                        if (c.isClosed()) return;
                        o.writeInt(f == null ? 0 : f.bytes.length);
                        o.writeByte(f == null ? ALIVE : f.kind);
                        if (f != null) o.write(f.bytes);
                        if (q.isEmpty()) o.flush();
                    }
                } catch (IOException | InterruptedException e) { quiet(c); }
            });
            while (true) {
                int n = in.readInt();
                byte kind = in.readByte();
                if (n < 0 || n > (accepted ? MAX : MAX_BEFORE_ACCEPT) || kind > DATA || kind < 0) throw new IOException("message");
                byte[] b = new byte[n];
                in.readFully(b);
                if (kind == TEXT) listener.text(new String(b, StandardCharsets.UTF_8));
                else if (kind == DATA && accepted) listener.data(b);
            }
        } catch (IOException e) {
            if (!host && !greeted) throw e;
        } finally {
            quiet(c);
            synchronized (this) { if (peer == c) peer = null; open = false; if (host) accepted = false; }
            if (greeted) listener.state("closed");
        }
    }

    private interface Job { void run() throws IOException; }

    private void run(String name, Job job) {
        Thread t = new Thread(() -> {
            try { job.run(); } catch (IOException e) {
                boolean tell;
                synchronized (this) { tell = !closed; }
                if (tell && name.equals("lan-join")) listener.state("error");
            }
        }, name);
        t.setDaemon(true);
        t.start();
    }

    private static void quiet(Socket c) {
        try { if (c != null) c.close(); } catch (IOException ignored) { }
    }
}
