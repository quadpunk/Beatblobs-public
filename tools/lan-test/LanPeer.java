import se.beatblobs.app.LanLink;
import java.io.*;
import java.net.InetAddress;
import java.util.Base64;

/** The app's own LanLink on a computer, steered by lines on standard input. For the tests only. */
public final class LanPeer {
    private static LanLink link;
    static synchronized void say(String type, String detail) { System.out.println(type + " " + detail); System.out.flush(); }
    static LanLink make() {
        LanLink[] me = new LanLink[1];
        me[0] = link = new LanLink(new LanLink.Listener() {
            public void state(String s) { if (link == me[0]) say(s, ""); }
            public void text(String s) { if (link == me[0]) say("text", Base64.getEncoder().encodeToString(s.getBytes(java.nio.charset.StandardCharsets.UTF_8))); }
            public void data(byte[] b) { if (link == me[0]) say("data", Base64.getEncoder().encodeToString(b)); }
        });
        return link;
    }
    public static void main(String[] a) throws Exception {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        String l;
        while ((l = in.readLine()) != null) {
            int i = l.indexOf(' ');
            String c = i < 0 ? l : l.substring(0, i), v = i < 0 ? "" : l.substring(i + 1);
            if (c.equals("host") || c.equals("join") || c.equals("stop")) { if (link != null) link.close(); link = null; }
            if (c.equals("host")) say("port", String.valueOf(make().host()));
            else if (c.equals("join")) make().join(InetAddress.getLoopbackAddress(), Integer.parseInt(v));
            else if (c.equals("local")) say("local", String.valueOf(LanLink.local(InetAddress.getByName(v))));
            else if (link == null) continue;
            else if (c.equals("accept")) link.accept();
            else if (c.equals("drop")) link.drop();
            else if (c.equals("text")) link.text(new String(Base64.getDecoder().decode(v), java.nio.charset.StandardCharsets.UTF_8));
            else if (c.equals("data")) link.data(Base64.getDecoder().decode(v));
        }
        System.exit(0);
    }
}
