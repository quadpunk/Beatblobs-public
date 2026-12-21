#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod midi;
use midi::{MidiEvent, MidiService};
use std::io::Write;
use tauri::{ipc::Channel, Manager, State, WebviewUrl, WebviewWindowBuilder};

#[tauri::command]
fn midi_start(service: State<'_, MidiService>, events: Channel<MidiEvent>) -> Result<(), String> {
    service.start(events)
}
#[tauri::command]
fn midi_clock(service: State<'_, MidiService>) -> f64 {
    service.now_ms()
}
#[tauri::command]
fn midi_send(service: State<'_, MidiService>, id: String, data: Vec<u8>, at: f64) -> Result<(), String> {
    service.send(id, data, at)
}
#[tauri::command]
fn toggle_fullscreen(window: tauri::WebviewWindow) -> Result<(), String> {
    window.set_fullscreen(!window.is_fullscreen().map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())
}
struct SmokeMode(bool);

#[tauri::command]
fn desktop_smoke_result(app: tauri::AppHandle, mode: State<'_, SmokeMode>, ok: bool, details: String) -> Result<(), String> {
    if !mode.0 { return Err("Smoke mode not enabled".into()); }
    let path = std::env::temp_dir().join("midibeat-desktop-smoke.json");
    let mut file = std::fs::File::create(path).map_err(|e| e.to_string())?;
    writeln!(file, "{}", serde_json::json!({"ok":ok,"details":details})).map_err(|e| e.to_string())?;
    app.exit(if ok { 0 } else { 1 });
    Ok(())
}

fn main() {
    let smoke = std::env::args().any(|arg| arg == "--smoke-test");
    tauri::Builder::default()
        .manage(MidiService::new())
        .manage(SmokeMode(smoke))
        .invoke_handler(tauri::generate_handler![midi_start, midi_clock, midi_send, toggle_fullscreen, desktop_smoke_result])
        .setup(move |app| {
            let builder = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("MIDI-beat")
                .inner_size(1280.0, 800.0)
                .min_inner_size(640.0, 480.0)
                .use_https_scheme(true)
                .on_navigation(|url| {
                    (url.scheme() == "https" && url.host_str() == Some("tauri.localhost"))
                    || (url.scheme() == "tauri" && url.host_str() == Some("localhost"))
                    || url.as_str() == "about:blank"
                });
            let window = if smoke { builder.initialization_script("window.__MIDIBEAT_SMOKE__ = true;") } else { builder }.build()?;
            if !smoke { let _ = window.set_focus(); }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("MIDI-beat desktop failed to start");
}
