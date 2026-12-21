# MIDI-beat – Windows/Rust preview

This is a parallel desktop target. It uses the same game, music, charts, graphics,
and local data model as the public version. The Rust host uses Tauri 2 and native
Windows MIDI via midir. WebView2 displays the game using its GPU; the game logic
and Three.js/Web Audio remain shared rather than being rewritten. No Python,
Node.js, browser window, server, or internet connection is needed to play after
WebView2 is installed. There is no upload of songs or results.

## Install / test
- The Windows Actions artifact contains a portable x64 EXE (requires WebView2)
  and an unsigned per-user NSIS installer. The installer will install WebView2 if
  needed; this first-time dependency download requires internet. Windows
  SmartScreen may show a warning for unsigned preview builds.
- F11 toggles fullscreen. MIDI uses note/keyboard mode. Use the existing
  MIDI configuration to learn pads, including Versus. Native note-on/off and
  scheduled pad LED feedback are provided; SysEx is not supported.
- The desktop version has its own persistent WebView2 profile, independent of
  Chrome, Android, and the website. Use the game's existing full backup/restore
  to move songs, charts, scores and achievements between platforms. Do not clear
  that storage when upgrading (same app identifier).
- No administrator permission is intended for day-to-day use.

## Build
Windows 10/11 x64 build host: install Visual Studio C++ Build Tools, Rust stable
(MSVC), Node.js, Python 3 and WebView2. From the repository root:

```powershell
python tools/check_public.py
node desktop/tests/test-bridge.cjs
python desktop/prepare.py
cd desktop/src-tauri
cargo test --release
cd ..
npx --yes @tauri-apps/cli@2 build --bundles nsis
```

The staged dist is generated from the checked-in public game, never committed.
The PWA manifest/service worker are deliberately removed from the desktop copy;
all assets are embedded in the EXE, and each binary contains its own version.
The desktop app has no arbitrary filesystem, shell or network plugin access.
A navigation guard prevents top-level navigation to external sites.

## Preview checklist
- [x] Separate Rust desktop source and staging.
- [x] Native Windows MIDI, clock alignment, note output and device refresh.
- [x] Shared gameplay, editor and data; no Android/web code modifications.
- [x] Windows CI, setup and portable artifacts, actual EXE smoke-test defined.
- [ ] Verify CI results and commit the resolved Cargo.lock after compilation.
- [ ] Install on a real Windows 10/11 PC and test GPU rendering, audio latency,
  physical USB MIDI, controller, Versus, file picker/export, full backup/restore,
  and upgrade persistence. CI does not simulate physical hardware.
- [ ] Consider code signing and a separate PC public release after testing.
