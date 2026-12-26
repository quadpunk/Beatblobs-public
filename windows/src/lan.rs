//! Versus on two devices for the Windows program: the same connection as LanLink.java and LanBridge.java in the
//! Android app, so a computer and a phone can meet. The page sees it as window.BBLan (see lan.js).
//!
//! Only private addresses, one guest at a time, and only short messages until the host's player has said yes.
//! Frame: length (4 bytes), kind (1 byte: 0 alive, 1 text, 2 data), content.
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use mdns_sd::{ServiceDaemon, ServiceEvent, ServiceInfo};
use std::collections::HashMap;
use std::io::{self, Read, Write};
use std::net::{IpAddr, Shutdown, SocketAddr, TcpListener, TcpStream, UdpSocket};
use std::sync::mpsc::{sync_channel, RecvTimeoutError, SyncSender};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

const MAGIC: u32 = 0x4D42_4C31;
const MAX: usize = 16 * 1024 * 1024;
const MAX_BEFORE_ACCEPT: usize = 2048;
const ALIVE: Duration = Duration::from_secs(3);
const SILENT: Duration = Duration::from_secs(12);
const TYPE: &str = "_midibeat._tcp.local.";

type Tell = Arc<dyn Fn(&str, &str) + Send + Sync>;

/// Home and hotspot networks, never an address on the internet.
pub fn local(a: IpAddr) -> bool {
    match a {
        IpAddr::V4(v) => v.is_private() || v.is_link_local() || v.is_loopback(),
        IpAddr::V6(v) => v.is_loopback() || (v.segments()[0] & 0xfe00) == 0xfc00 || (v.segments()[0] & 0xffc0) == 0xfe80,
    }
}

#[derive(Default)]
struct State {
    closed: bool,
    accepted: bool,
    peer: Option<TcpStream>,
    out: Option<SyncSender<(u8, Vec<u8>)>>,
}

#[derive(Clone)]
struct Link {
    state: Arc<Mutex<State>>,
    tell: Tell,
}

impl Link {
    fn new(tell: Tell) -> Self {
        Link { state: Arc::default(), tell }
    }
    fn say(&self, kind: &str, detail: &str) {
        let closed = self.state.lock().unwrap().closed;
        if !closed {
            (self.tell)(kind, detail)
        }
    }
    fn host(&self) -> io::Result<u16> {
        let server = TcpListener::bind("0.0.0.0:0")?;
        server.set_nonblocking(true)?;
        let port = server.local_addr()?.port();
        let me = self.clone();
        thread::spawn(move || loop {
            if me.state.lock().unwrap().closed {
                return;
            }
            let Ok((c, from)) = server.accept() else {
                thread::sleep(Duration::from_millis(80));
                continue;
            };
            let mine = {
                let mut s = me.state.lock().unwrap();
                let mine = !s.closed && s.peer.is_none() && local(from.ip()) && c.set_nonblocking(false).is_ok();
                if mine {
                    s.peer = c.try_clone().ok();
                    s.accepted = false;
                }
                mine
            };
            if mine {
                let me = me.clone();
                thread::spawn(move || {
                    let _ = me.serve(c);
                });
            }
        });
        Ok(port)
    }
    fn join(&self, to: SocketAddr) {
        let me = self.clone();
        thread::spawn(move || {
            me.state.lock().unwrap().accepted = true; // this player chose the host
            let greeted = local(to.ip())
                && TcpStream::connect_timeout(&to, Duration::from_secs(6))
                    .and_then(|c| {
                        me.state.lock().unwrap().peer = Some(c.try_clone()?);
                        me.serve(c)
                    })
                    .is_ok();
            if !greeted {
                me.say("error", "")
            }
        });
    }
    /// Err only when the greeting failed.
    fn serve(&self, mut c: TcpStream) -> io::Result<()> {
        let greeting = (|| {
            c.set_nodelay(true)?;
            c.set_read_timeout(Some(SILENT))?;
            c.write_all(&MAGIC.to_be_bytes())?;
            let mut b = [0; 4];
            c.read_exact(&mut b)?;
            if u32::from_be_bytes(b) != MAGIC {
                return Err(io::Error::other("other program"));
            }
            c.try_clone()
        })();
        let result = match greeting {
            Err(e) => Err(e),
            Ok(mut w) => {
                let (tx, rx) = sync_channel::<(u8, Vec<u8>)>(64);
                self.state.lock().unwrap().out = Some(tx);
                self.say("open", "");
                thread::spawn(move || loop {
                    let (kind, bytes) = match rx.recv_timeout(ALIVE) {
                        Ok(f) => f,
                        Err(RecvTimeoutError::Timeout) => (0, Vec::new()),
                        Err(RecvTimeoutError::Disconnected) => return,
                    };
                    let mut head = (bytes.len() as u32).to_be_bytes().to_vec();
                    head.push(kind);
                    if w.write_all(&head).and_then(|_| w.write_all(&bytes)).is_err() {
                        let _ = w.shutdown(Shutdown::Both);
                        return;
                    }
                });
                while let Ok((kind, bytes)) = self.frame(&mut c) {
                    match kind {
                        1 => self.say("text", &String::from_utf8_lossy(&bytes)),
                        2 if self.state.lock().unwrap().accepted => self.say("data", &B64.encode(&bytes)),
                        _ => {}
                    }
                }
                Ok(())
            }
        };
        let _ = c.shutdown(Shutdown::Both);
        {
            let mut s = self.state.lock().unwrap();
            s.peer = None;
            s.out = None;
            s.accepted = false;
        }
        if result.is_ok() {
            self.say("closed", "");
        }
        result
    }
    fn frame(&self, c: &mut TcpStream) -> io::Result<(u8, Vec<u8>)> {
        let mut head = [0; 5];
        c.read_exact(&mut head)?;
        let n = u32::from_be_bytes([head[0], head[1], head[2], head[3]]) as usize;
        let most = if self.state.lock().unwrap().accepted { MAX } else { MAX_BEFORE_ACCEPT };
        if n > most || head[4] > 2 {
            return Err(io::Error::other("message"));
        }
        let mut b = vec![0; n];
        c.read_exact(&mut b)?;
        Ok((head[4], b))
    }
    fn accept(&self) {
        self.state.lock().unwrap().accepted = true;
    }
    fn drop_peer(&self) {
        if let Some(c) = &self.state.lock().unwrap().peer {
            let _ = c.shutdown(Shutdown::Both);
        }
    }
    fn send(&self, kind: u8, bytes: Vec<u8>) {
        if bytes.len() <= MAX {
            if let Some(o) = &self.state.lock().unwrap().out {
                let _ = o.try_send((kind, bytes));
            }
        }
    }
    fn close(&self) {
        self.state.lock().unwrap().closed = true;
        self.drop_peer();
    }
}

/// What the page can ask for. `tell(kind, detail)` carries the answers back, from any thread.
pub struct Lan {
    tell: Tell,
    link: Option<Link>,
    mdns: Option<ServiceDaemon>,
    found: Arc<Mutex<HashMap<String, SocketAddr>>>,
    pub port: u16,
}

impl Lan {
    pub fn new(tell: impl Fn(&str, &str) + Send + Sync + 'static) -> Self {
        Lan { tell: Arc::new(tell), link: None, mdns: None, found: Arc::default(), port: 0 }
    }

    pub fn call(&mut self, what: &str, v: &str) {
        match what {
            "host" => self.host(v),
            "find" => self.find(),
            "join" => {
                let to = self.found.lock().unwrap().get(v).copied();
                self.go(to)
            }
            // Numbers only: nothing is looked up by name
            "joinAddress" => self.go(v.trim().parse().ok()),
            "accept" => {
                if let Some(l) = &self.link {
                    l.accept()
                }
                self.quiet()
            }
            "drop" => {
                if let Some(l) = &self.link {
                    l.drop_peer()
                }
            }
            "send" => {
                if let Some(l) = &self.link {
                    l.send(1, v.as_bytes().to_vec())
                }
            }
            "sendData" => {
                if let (Some(l), Ok(b)) = (&self.link, B64.decode(v)) {
                    l.send(2, b)
                }
            }
            "stop" => self.stop(),
            _ => {}
        }
    }

    fn host(&mut self, name: &str) {
        self.stop();
        let link = Link::new(self.tell.clone());
        let Ok(port) = link.host() else {
            return (self.tell)("error", "");
        };
        self.port = port;
        self.link = Some(link);
        (self.tell)("address", &format!("{}:{}", address(), port));
        let short: String = name.trim().chars().take(15).collect();
        let short = if short.is_empty() { "MIDI-Beat".into() } else { short };
        let announced = ServiceDaemon::new().and_then(|d| {
            let info = ServiceInfo::new(TYPE, &short, &format!("midibeat-{port}.local."), "", port, None::<HashMap<String, String>>)?.enable_addr_auto();
            d.register(info)?;
            Ok(d)
        });
        match announced {
            Ok(d) => self.mdns = Some(d),
            Err(_) => (self.tell)("hidden", ""),
        }
    }

    fn find(&mut self) {
        self.stop();
        let Ok((d, events)) = ServiceDaemon::new().and_then(|d| d.browse(TYPE).map(|r| (d, r))) else {
            return (self.tell)("hidden", "");
        };
        self.mdns = Some(d);
        let (tell, found) = (self.tell.clone(), Arc::new(Mutex::new(HashMap::new())));
        self.found = found.clone();
        thread::spawn(move || {
            let name = |full: &str| full.strip_suffix(TYPE).unwrap_or(full).trim_end_matches('.').to_string();
            while let Ok(e) = events.recv() {
                match e {
                    ServiceEvent::ServiceResolved(i) => {
                        let Some(ip) = i.get_addresses_v4().into_iter().copied().map(IpAddr::V4).find(|a| local(*a)) else { continue };
                        let n = name(i.get_fullname());
                        found.lock().unwrap().insert(n.clone(), SocketAddr::new(ip, i.get_port()));
                        tell("found", &n)
                    }
                    ServiceEvent::ServiceRemoved(_, full) => {
                        let n = name(&full);
                        if found.lock().unwrap().remove(&n).is_some() {
                            tell("lost", &n)
                        }
                    }
                    _ => {}
                }
            }
        });
    }

    fn go(&mut self, to: Option<SocketAddr>) {
        self.stop();
        let Some(to) = to.filter(|a| local(a.ip()) && a.port() > 0) else {
            return (self.tell)("error", "");
        };
        let link = Link::new(self.tell.clone());
        link.join(to);
        self.link = Some(link);
    }

    fn quiet(&mut self) {
        if let Some(d) = self.mdns.take() {
            let _ = d.shutdown(); // also takes back the announcement
        }
    }

    pub fn stop(&mut self) {
        self.quiet();
        if let Some(l) = self.link.take() {
            l.close()
        }
        self.found.lock().unwrap().clear();
    }
}

/// This computer on the home network. No packet is sent: the system only says which network card it would use.
fn address() -> String {
    UdpSocket::bind("0.0.0.0:0")
        .and_then(|s| s.connect("192.168.255.254:9").and_then(|_| s.local_addr()))
        .ok()
        .map(|a| a.ip())
        .filter(|a| local(*a) && !a.is_loopback())
        .map(|a| a.to_string())
        .unwrap_or_default()
}
