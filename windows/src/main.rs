#![windows_subsystem = "windows"]
mod lan;

use include_dir::{include_dir, Dir};
use tao::{event::{Event, WindowEvent}, event_loop::{ControlFlow, EventLoopBuilder}, window::{Fullscreen, WindowBuilder}};
use wry::{http::{Request, Response}, WebContext, WebViewBuilder};

// Hela spelet bäddas in i exe-filen.
static WWW: Dir = include_dir!("$CARGO_MANIFEST_DIR/../app/src/main/assets/www");

fn serve(req: Request<Vec<u8>>) -> Response<std::borrow::Cow<'static, [u8]>> {
    let path = req.uri().path().trim_start_matches('/');
    let path = if path.is_empty() { "index.html" } else { path };
    let Some(file) = WWW.get_file(path) else {
        return Response::builder().status(404).body(Vec::new().into()).unwrap();
    };
    let mime = match path.rsplit('.').next().unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "js" => "text/javascript; charset=utf-8",
        "css" => "text/css",
        "json" | "webmanifest" => "application/json",
        "mp3" => "audio/mpeg",
        "png" => "image/png",
        "svg" => "image/svg+xml",
        "woff2" => "font/woff2",
        _ => "application/octet-stream",
    };
    Response::builder().header("Content-Type", mime).body(file.contents().into()).unwrap()
}

// Samma ikon som Android-appen (resurs 1 i exe-filen).
fn window_icon() -> Option<tao::window::Icon> {
    #[cfg(windows)]
    {
        use tao::platform::windows::IconExtWindows;
        return tao::window::Icon::from_resource(1, None).ok();
    }
    #[allow(unreachable_code)]
    None
}

enum Ask {
    Fullscreen,
    /// From the page: what, with which text
    Lan(String, String),
    /// To the page
    Told(String, String),
}

// Text as a JavaScript string.
fn quote(s: &str) -> String {
    let mut o = String::with_capacity(s.len() + 2);
    o.push('"');
    for c in s.chars() {
        match c {
            '"' => o.push_str("\\\""),
            '\\' => o.push_str("\\\\"),
            c if (c as u32) < 0x20 || c == '\u{2028}' || c == '\u{2029}' => o.push_str(&format!("\\u{:04x}", c as u32)),
            c => o.push(c),
        }
    }
    o.push('"');
    o
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let events = EventLoopBuilder::<Ask>::with_user_event().build();
    let window = WindowBuilder::new()
        .with_title("MIDI-Beat")
        .with_inner_size(tao::dpi::LogicalSize::new(1280.0, 800.0))
        .with_window_icon(window_icon())
        .build(&events)?;
    // Sparad data hamnar bredvid exe-filen (portabelt).
    let data = std::env::current_exe()?.with_file_name("MIDI-BeatData");
    let mut context = WebContext::new(Some(data));
    let builder = WebViewBuilder::new(&window);
    // Mot hack: välj det snabba grafikkortet och strypa inte spelet i bakgrunden.
    #[cfg(windows)]
    let builder = {
        use wry::WebViewBuilderExtWindows;
        builder.with_additional_browser_args(
            "--force_high_performance_gpu --disable-background-timer-throttling \
             --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required \
             --disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,CalculateNativeWinOcclusion",
        )
    };
    // Versus på två enheter över hemnätet (lan.rs).
    let mut lan = lan::Lan::new({
        let proxy = std::sync::Mutex::new(events.create_proxy());
        move |kind, detail| { let _ = proxy.lock().unwrap().send_event(Ask::Told(kind.into(), detail.into())); }
    });
    let webview = builder
        .with_web_context(&mut context)
        .with_custom_protocol("game".into(), serve)
        .with_url("http://game.localhost/index.html")
        .with_autoplay(true)
        // PC-versionen använder Chart Studio; dölj spelets enklare touch-editor.
        .with_initialization_script("addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#bChartEdit,#bChartEdit+.small{display:none!important}';document.head.append(s)})")
        // F11 växlar helskärm.
        .with_initialization_script("addEventListener('keydown',e=>{if(e.key==='F11'){e.preventDefault();window.ipc.postMessage('fs')}},true)")
        .with_initialization_script("window.BBLan=Object.fromEntries(['host','find','join','joinAddress','accept','drop','stop','send','sendData'].map(k=>[k,(v='')=>window.ipc.postMessage('lan '+k+' '+v)]))")
        .with_ipc_handler({
            let proxy = events.create_proxy();
            move |r| {
                let ask = match r.body().strip_prefix("lan ").and_then(|m| m.split_once(' ')) {
                    Some((what, text)) => Ask::Lan(what.into(), text.into()),
                    None if r.body() == "fs" => Ask::Fullscreen,
                    None => return,
                };
                let _ = proxy.send_event(ask);
            }
        })
        .build()?;
    events.run(move |event, _, flow| {
        *flow = ControlFlow::Wait;
        match event {
            Event::UserEvent(Ask::Lan(what, text)) => lan.call(&what, &text),
            Event::UserEvent(Ask::Told(kind, detail)) => {
                let _ = webview.evaluate_script(&format!("window.__bbLan&&window.__bbLan({},{})", quote(&kind), quote(&detail)));
            }
            Event::UserEvent(Ask::Fullscreen) => window.set_fullscreen(match window.fullscreen() {
                Some(_) => None,
                None => Some(Fullscreen::Borderless(None)),
            }),
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => {
                lan.stop();
                *flow = ControlFlow::Exit
            }
            _ => {}
        }
    })
}
