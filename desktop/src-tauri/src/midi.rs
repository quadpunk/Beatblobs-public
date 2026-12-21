// Windows MIDI is handled here, outside the WebView's browser permission system.
// No SysEx, MIDI clock, or active-sensing messages are forwarded to the game.
use midir::{Ignore, MidiInput, MidiInputConnection, MidiOutput, MidiOutputConnection};
use serde::Serialize;
use std::{collections::{BTreeMap, BTreeSet}, sync::{mpsc, Mutex}, thread, time::{Duration, Instant}};
use tauri::ipc::Channel;

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Port {
    id: String,
    name: String,
    #[serde(rename = "type")]
    kind: &'static str,
}

#[derive(Clone, Serialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum MidiEvent {
    Ports { ports: Vec<Port> },
    Message { id: String, data: Vec<u8>, at: f64 },
}

enum Request {
    Start(Channel<MidiEvent>),
    Send { id: String, data: Vec<u8>, at: f64 },
}
pub struct MidiService {
    epoch: Instant,
    sender: Mutex<Option<mpsc::SyncSender<Request>>>,
}

fn ms(epoch: Instant) -> f64 { epoch.elapsed().as_secs_f64() * 1000.0 }

fn note(bytes: &[u8]) -> bool {
    bytes.len() == 3 && matches!(bytes[0] & 0xf0, 0x80 | 0x90) && bytes[1] < 128 && bytes[2] < 128
}

impl MidiService {
    pub fn new() -> Self {
        Self { epoch: Instant::now(), sender: Mutex::new(None) }
    }
    pub fn now_ms(&self) -> f64 { ms(self.epoch) }
    pub fn start(&self, events: Channel<MidiEvent>) -> Result<(), String> {
        let mut sender = self.sender.lock().map_err(|_| "MIDI unavailable".to_string())?;
        if let Some(tx) = sender.as_ref() {
            if tx.try_send(Request::Start(events.clone())).is_ok() { return Ok(()); }
            return Err("MIDI worker busy or unavailable".into());
        }
        let (tx, rx) = mpsc::sync_channel(1024);
        let epoch = self.epoch;
        thread::Builder::new().name("midibeat-midi".into())
            .spawn(move || worker(epoch, rx, events)).map_err(|e| e.to_string())?;
        *sender = Some(tx);
        Ok(())
    }
    pub fn send(&self, id: String, data: Vec<u8>, at: f64) -> Result<(), String> {
        if id.len() > 512 || !id.starts_with("out:") || !note(&data) || !at.is_finite() {
            return Err("Invalid MIDI output".into());
        }
        let now = self.now_ms();
        let at = at.clamp(now, now + 2000.0);
        let guard = self.sender.lock().map_err(|_| "MIDI unavailable".to_string())?;
        guard.as_ref().ok_or("MIDI not started")?.try_send(Request::Send { id, data, at })
            .map_err(|e| e.to_string())
    }
}
type Input = (Port, MidiInputConnection<()>);
type Output = (Port, MidiOutputConnection);

fn scan(epoch: Instant, events: &Channel<MidiEvent>, inputs: &mut BTreeMap<String, Input>, outputs: &mut BTreeMap<String, Output>) -> Vec<Port> {
    let mut seen = BTreeSet::new();
    if let Ok(probe) = MidiInput::new("MIDI-beat input scan") {
        for p in probe.ports() {
            let Ok(name) = probe.port_name(&p) else { continue };
            let id = format!("in:{}:{}", p.id(), name);
            seen.insert(id.clone());
            if inputs.contains_key(&id) { continue; }
            let Ok(mut midi) = MidiInput::new("MIDI-beat input") else { continue };
            midi.ignore(Ignore::All);
            let sink = events.clone();
            let key = id.clone();
            if let Ok(conn) = midi.connect(&p, "MIDI-beat pads", move |_, bytes, _| {
                if note(bytes) {
                    let _ = sink.send(MidiEvent::Message { id: key.clone(), data: bytes.to_vec(), at: ms(epoch) });
                }
            }, ()) {
                inputs.insert(id.clone(), (Port { id, name, kind: "input" }, conn));
            }
        }
        inputs.retain(|id, _| seen.contains(id));
    }
    seen.clear();
    if let Ok(probe) = MidiOutput::new("MIDI-beat output scan") {
        for p in probe.ports() {
            let Ok(name) = probe.port_name(&p) else { continue };
            let id = format!("out:{}:{}", p.id(), name);
            seen.insert(id.clone());
            if outputs.contains_key(&id) { continue; }
            let Ok(midi) = MidiOutput::new("MIDI-beat output") else { continue };
            if let Ok(conn) = midi.connect(&p, "MIDI-beat lights") {
                outputs.insert(id.clone(), (Port { id, name, kind: "output" }, conn));
            }
        }
        outputs.retain(|id, _| seen.contains(id));
    }
    inputs.values().map(|(p, _)| p.clone()).chain(outputs.values().map(|(p, _)| p.clone())).collect()
}

fn worker(epoch: Instant, rx: mpsc::Receiver<Request>, mut events: Channel<MidiEvent>) {
    let (mut inputs, mut outputs) = (BTreeMap::new(), BTreeMap::new());
    let mut last_ports: Option<Vec<Port>> = None;
    let mut next_scan = Instant::now();
    let mut pending: Vec<(f64, String, Vec<u8>)> = Vec::new();
    loop {
        if Instant::now() >= next_scan {
            let ports = scan(epoch, &events, &mut inputs, &mut outputs);
            if last_ports.as_ref() != Some(&ports) {
                let _ = events.send(MidiEvent::Ports { ports: ports.clone() });
                last_ports = Some(ports);
            }
            next_scan = Instant::now() + Duration::from_secs(1);
        }
        let now = ms(epoch);
        while pending.last().is_some_and(|item| item.0 <= now) {
            let (_, id, data) = pending.pop().unwrap();
            if let Some((_, port)) = outputs.get_mut(&id) {
                if port.send(&data).is_err() { outputs.remove(&id); }
            }
        }
        let wait = pending.last().map(|item| Duration::from_secs_f64(((item.0 - now).max(0.0)) / 1000.0))
            .unwrap_or(Duration::from_secs(1)).min(next_scan.saturating_duration_since(Instant::now()));
        match rx.recv_timeout(wait) {
            Ok(Request::Start(new_events)) => {
                // A reload or a return from Chart Studio gets a fresh IPC channel.
                inputs.clear(); outputs.clear(); pending.clear();
                events = new_events; last_ports = None; next_scan = Instant::now();
            }
            Ok(Request::Send { id, data, at }) => {
                if pending.len() < 1024 && outputs.contains_key(&id) {
                    // Reverse chronological order, preserve equal-time message order.
                    let pos = pending.partition_point(|entry| entry.0 > at);
                    pending.insert(pos, (at, id, data));
                }
            }
            Err(mpsc::RecvTimeoutError::Timeout) => (),
            Err(mpsc::RecvTimeoutError::Disconnected) => return,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_valid_note_messages() {
        for data in [[0x90, 36, 127], [0x8f, 60, 0], [0x90, 36, 0]] { assert!(note(&data)); }
        for data in [[0xf0, 1, 2], [0xb0, 1, 2], [0x90, 128, 1], [0x90, 36, 255]] { assert!(!note(&data)); }
        assert!(!note(&[0x90, 36]));
    }
}
