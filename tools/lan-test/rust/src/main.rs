// The Windows program's connection on any computer, steered by the same lines as LanPeer.java. For the tests only.
#[path = "../../../../windows/src/lan.rs"]
mod lan;
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use std::io::{BufRead, Write};

fn say(kind: &str, detail: &str) {
    let mut o = std::io::stdout().lock();
    let _ = writeln!(o, "{kind} {detail}").and_then(|_| o.flush());
}
fn main() {
    let mut l = lan::Lan::new(|k, d| say(k, &if k == "text" { B64.encode(d) } else { d.to_string() }));
    for line in std::io::stdin().lock().lines() {
        let Ok(line) = line else { break };
        let (c, v) = line.split_once(' ').unwrap_or((&line, ""));
        match c {
            "host" => {
                l.call("host", if v.is_empty() { "Test" } else { v });
                say("port", &l.port.to_string())
            }
            "join" => l.call("joinAddress", &format!("127.0.0.1:{v}")),
            "joinFound" => l.call("join", v),
            "text" => l.call("send", &String::from_utf8(B64.decode(v).unwrap()).unwrap()),
            "data" => l.call("sendData", v),
            "local" => say("local", &lan::local(v.parse().unwrap()).to_string()),
            c => l.call(c, v),
        }
    }
    l.stop()
}
