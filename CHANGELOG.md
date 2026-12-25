## 1.1.99 – README screenshot automation

- Use unique HTML markers to replace only the generated concert screenshots, preserving descriptive text and editor sections. Validate markers before capturing images.
- Keep the new graphics names and language-independent graphics button check.

## 1.1.99 – LED fault recovery and menu crowd lighting

- Retry failed gameplay LED sends, cancel pending single-player recovery when LED is disabled or released, and defer reassertion during streak waves.
- Independent bounded Versus LED recovery, exact output identity on retry, and pause/resume reassertion.
- Stronger and wider menu crowd light pools and visible overhead beams using the existing Neon crowd lighting shader; no extra fixtures or geometry. Detailed graphics only.
- MIDI reconnect, LED profiles, Versus and integrated graphics tests passed. Physical controllers and visual GPU rendering still require verification.

## 1.1.99 – LED recovery during a song

- After a replug the pad is set up again for up to 8 s, and a failed send is retried.
- Pausing or resuming sets Programmer mode and pad colors again.
- The reported in-song failure could not be reproduced in the browser simulation; needs confirmation on a Launchpad Mini MK3.

## 1.1.99 – DJ anatomy refinement

- Shortened 2D upper arms (70 to 59) and forearms (71 to 53), tapered arm contours and reduced hand/finger size.
- Shared two-link arm geometry keeps segment lengths fixed during headphone gestures; updated laptop reach calculation and limited wrist rotation.
- Detailed 3D DJ rigs use measured model-specific joint-band centers, reduced arm segment lengths and hand scale for Hoodie, Longhair and Punk. Existing assets, lighting, stage and camera setup retained.
- Added `tools/test-dj-anatomy.cjs`; integrated graphics and scene aspect tests passed. Visual inspection on actual devices and mixer contact calibration remain pending.
- Refreshed cache build ID; version unchanged.

## 1.1.99 – LED fixes (Launchpad)

- Replugging a controller: a device that appears one port at a time is no longer treated as another device, so LED stays on, chosen pads are kept and the mode is sent again.
- Android: the LED module no longer replaces the game's MIDI device-change handler.
- Pad learning switches the pad to Programmer mode before the first press, so that press is registered as pad 1. If switching fails, a clearer message says the press did not count.
- LEDs light when a run starts instead of only after the first press (start cleared them again).
- Streak animation (700 ms) is no longer cut off by the next hit. Miss and bomb still interrupt it.
- Simulated in `tools/test-midi-reconnect.cjs`; not verified on physical hardware.

## 1.1.99 – Graphics mode names

- "Low/High" graphics are now shown as "Prestanda (2D)/Detaljerad (3D)" (English "Performance (2D)/Detailed (3D)"). Names only; rendering, defaults and saved settings are unchanged.

## 1.1.99 – Loading screen tips

- 20 rotating tips (Swedish/English) on the startup, scene and song-analysis loading screens. Edit them in `app/src/main/assets/www/tips.js`.

## 1.1.99 – Help section

- Added a searchable Help/FAQ (Swedish and English) from the main menu, with simple diagrams for USB connection, pad learning, timing, LEDs and backup.
- Search matches related words and word beginnings, ignores filler words and ranks the six best answers. Expanded Swedish/English synonym groups for all FAQ keywords, checked by `tools/test-help-search.cjs`.
- Not verified on TV remote/gamepad navigation or physical devices.

## 1.1.99 – Stable Android controller identity

- Android controllers that report a USB serial number now keep the same ID after reconnect, so learned pads and LED output can persist, including between identical models. Devices without a unique serial fall back to the temporary ID and may need relearning. Devices saved with the old ID need to be learned once more.
- Browser/Windows builds are unchanged: Web MIDI exposes no serial number.
- All 15 test suites passed locally (jsdom/Playwright installed; audio test run through `tools/test-python-audio.sh`).
- MidiBridge.java compile-checked against android.jar (API 23); no APK built, no physical test.

## 1.1.99 – Versus LED setup follow-up

- Added independent per-player LED enable, explicit output and optional channel override in Versus setup.
- Added user-confirmed hit/miss/streak color test for a selected output; no automatic hardware acknowledgement is claimed.
- Added full-grid Launchpad streak wave in Versus, with timer cancellation and clearing on exit.
- Existing release channels, shared web storage and manual APK workflow retained. Cache build ID refreshed.
- 12 of 15 JavaScript suites passed; browser/audio/startup suites blocked by missing Playwright/jsdom. Android/Windows compilation and physical testing remain outstanding.
- Persistent identity across reconnects and automatic channel/color discovery remain unresolved; explicit port confirmation is a fallback. Mode-switching controllers may require relearning in Programmer mode.

# Changelog

## 1.1.99 – Versus LED routing (revision)

- Versus LED events are routed through the parent game to separate output sessions, with per-player learned notes and independent hit/miss/streak timers. The single-player LED session is suspended during Versus and restored on exit.
- Ambiguous identical controllers, wildcard mappings, shared output ports and unverified mode-switching mappings are skipped rather than sending lights to the wrong controller. Android device-group IDs and confirmed per-input output choices are used where available.
- Added simulated two-controller isolation regression. Versus and LED profile tests pass. Versus streak currently flashes the four mapped pads, not the full grid.
- Remaining: stable hardware identity across reconnects, per-device LED enable controls, Versus-specific LED setup, channel/palette calibration, full browser/audio tests, native builds and physical testing. No claim of hardware verification.

## 1.1.99 – LED routing and release channels (revision)

- LED output and layout preferences use the learned input ID where available; existing model-only settings remain a fallback when no input is known.
- Native Android MIDI sends report failure to JavaScript rather than silently ignoring missing ports and I/O errors.
- LED calibration uses the same eligible output list as normal routing and reports send failures. Android device-group matching restricts routing when available.
- Added Beta and Stable README links and a Pages workflow with manual promotion of the last persisted deployment snapshot. Beta is deployed on main pushes; Stable is retained in the snapshot branch. First deployment requires manual promotion to initialize Stable (otherwise a placeholder is shown).
- Both channels retain existing localStorage and IndexedDB keys. Separate service worker scopes isolate program caches; root worker excludes Beta requests. Beta title and badge added.
- Android APK workflow remains manual. Version stays 1.1.99; cache build stamp refreshed.

### Verification and remaining work
- 12 of 15 existing JavaScript suites passed locally. Startup and browser/audio tests require jsdom/Playwright, unavailable locally. No APK or Windows binary compiled.
- Physical-device IDs are session/platform dependent; identical controllers without stable IDs may require relearning. Name-based pad ownership remains in single-player; simultaneous independent Versus LED routing is not implemented. Channel and palette calibration remain pending.
- Pages workflow has not been run on GitHub. Snapshot branch requires write permission; first promotion replaces the existing Stable deployment, so preserve the current production build separately before enabling the workflow. Shared data schema compatibility must be maintained; concurrent tabs can overwrite settings.
