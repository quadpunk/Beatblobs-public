# Beat Blobs 5.21 / 1.1.60 – Graphics High integration
Status: optional integration of the Neon Lab v0.15 visual prototype, plus menu v0.16.
The separate lab remains untouched. Standard renderer and chart editor remain the original implementation.

## Priority 0 – preserve compatibility
- [x] Default to Low, retain original scene constructor and original audience shader.
- [x] Preserve timing, input targets, game logic, chart editor, difficulty, score and save data.
- [x] Save graphics preference with existing local settings; separate TV settings as before.
- [x] Restore original rendering on a High initialization/render failure.
- [x] Keep Kids and both Versus views on Low to limit dual-instance resource use.
- [x] Cache version update includes the new local audio and demo resources; does not delete localStorage or IndexedDB.
- [x] Keep optional high-model bytes separately loaded; parsed only upon High selection.

## Priority 1 – Adult visuals
- [x] Neon: stage LED design, trusses, haze, wash lighting, improved materials and highway trim.
- [x] Metal: industrial backdrop, warmer lights, darker performer, real strumming animation.
- [x] Ibiza: sunset, sky, timber, palm geometry and warmer material finish.
- [x] Human crowd: Quaternius CC0 baked poses, near geometry, distant atlas, denser gameplay crowd.
- [x] DJs: scene-specific models (hoodie, punk, long hair), backlit silhouette-like finish.
- [x] Menu: original camera and room proportions; 918 visitors in each High menu (588 in Low), human atlas and near LOD,
  scene-specific DJ, Metal guitarist, club sign retained, stage-scaled rear panel and truss, lighting and contact shadows.
- [x] Optional post FX; same camera projection and original note/pad hit targets.
- [x] CPU scene tests at portrait and landscape aspect ratios.
- [x] Offline EGL geometry previews and post-FX compilation (not actual browser screenshots).
- [ ] Real device GPU frame-time and temperature: Android phone/tablet, TV, iOS and desktop.
- [ ] In-browser High/Low visual comparison, shader compilation, and long-song thermal testing.
- [ ] Evaluate need for High on both local Versus screens after mobile GPU qualification.

## Priority 2 – Background audio and new songs
- [x] Separate quiet crowd bus; randomized non-repeating loading / fail / result clips.
- [x] Ambience only with menu music; no competing music channel or additional playback clock.
- [x] Mute, pause, hidden page, quick navigation and stale-decode safety.
- [x] Two CC0 recordings in Demo: Ciptuned Rock tune and Cosmic Combatants, complete recordings plus AI/Classic analysis.
- [x] Include credits, source URLs and original Quaternius license notices.
- [ ] Confirm redistribution rights for user-supplied crowd clips before a public release.
- [ ] Audition precise background volume on real speakers/headphones. No real-device listening test in this environment.

## Regression tests
Run tools/check_public.py and all tools/test-*.cjs.
High integration uses actual Three.js scene geometry with a stub renderer (not GPU measurement).
The original viewport test covers 336 aspect/mode configurations and 2016 pad raycasts.
The original nickname, TV, Versus and Studio autosave tests remain unchanged.

## Model lineage
Quaternius Ultimate Modular Men, February 2022 and Ultimate Modular Women, April 2022 (CC0).
Converted to baked mesh data; originals' license copies are bundled under app/src/main/assets/www/graphics/.
Original game models, textures and shaders are retained in Low.

## 5.22 / 1.1.61 stability and EQ follow-up

- Whole-script TDZ fix (High state before initial highway creation).
- Neon High has full animated segmented LED wall screens above the mezzanine
  in each side bay, with procedural gradient / bevel textures and the same
  High bloom and grade. Neon High menu uses the same screens, scaled to the
  compact menu room. Low, Kids, Ibiza and Metal are not modified by the EQ change.
- High resources are now downloaded and cached on demand, not precached during
  PWA installation. Already-installed PWA users need connectivity the first
  time High is used after a cache-version change. User data is not evicted.
- A visible notice explains if High falls back to Low. Selecting High again
  allows retrying. Failed menu crowd audio loads use a four-second cooldown
  before retry. One-shot reactions are not replayed late.
- Source records: graphics/ASSETS.md and music/crowd/CROWD-AUDIO-SOURCES.txt.
  The two OpenGameArt item pages both explicitly link CC0 1.0. In 5.23 all eight prior crowd sounds were replaced by individually verified CC0 1.0 recordings from Freesound.
- Model rounding was evaluated: only ~1.2 KB saved, so original meshes/atlases
  were retained. Scene caches remain bounded by the fixed scene variants.
- CI: original seven tests, privacy guard, on-demand High cache test and whole-document startup test.
  The latter runs all shipped scripts in document order with DOM, GPU, and
  audio test doubles and proves that reintroducing the old order fails.
- Real-browser smoke test (tools/test-startup-browser.cjs): Chromium with
  software WebGL, startup/profile, High/Low, Short Demo, pause and reload.
  This is not a GPU performance benchmark and does not qualify Android/TV.

### Repeat the tests locally

```sh
npm ci --prefix tools/startup-test --ignore-scripts
NODE_PATH="$PWD/tools/startup-test/node_modules" node tools/test-startup.cjs
node tools/test-high-cache.cjs
# Optional real Chromium run; install the pinned Playwright browser first:
cd tools/startup-test
npx playwright install chromium
cd ../..
NODE_PATH="$PWD/tools/startup-test/node_modules" node tools/test-startup-browser.cjs
```

Alternatively use `BB_CHROMIUM=/path/to/chromium` for an existing browser.
The actual Neon screenshots in README were captured in that browser test.

## 5.23: performance and CC0 update

- 30 fps outside gameplay and editor, independent adaptive High menu/game resolution, real draw/triangle counters and opt-in Low recommendation.
- Native Android RAM/core/low-memory bridge plus browser estimates; no device data transmitted.
- High Neon/menu floor darkened; Ibiza laser fixtures mounted; High menu near geometry reduced with distant atlas retained.
- All eight audio effects CC0, with separate sound volume and mute.
- Accessible numbered lane palette, nickname labels and optional guest nickname, forward-compatible unknown backup preferences.
- Full Playwright startup smoke test in CI; version stamps synchronized by tools/set-version.py.
- Actual phone/TV GPU timings, temperature, visual aliasing, audio loudness on physical devices and long-song memory use still require physical-device checks.

Measured in the integrated scene test (not timed on a physical GPU):
the previous near menu population was 476 detailed models (627,554
triangles); now the test landscape camera uses 227 (298,760) and the
portrait camera 184 (244,037), while the total crowd remains 918.
This is a geometry-count improvement, not a measured FPS/battery gain.

## 5.25 / 1.1.64: unrestricted graphics selection
- Removed hardware checks and all performance-based graphics confirmations. The adaptive pixel ratio stays active; only a genuine rendering/loading failure invokes the safe Low fallback.
- Two explicit Low/High buttons during nickname setup and immediately below the saved nickname on the start screen. All controls share the existing persisted graphics value.
- Graphics/Låg/Hög and Adult/Vuxen, Kids/Barn follow the selected language. Internal enum values and data attributes remain unchanged.

## 5.26 / 1.1.65: DJ, grounded crowd and High frame budget

Ported from the supplied local 5.25 DJ/crowd/performance edition; the public
manifest, versioned service worker, Android configuration and build workflows
are retained.

- The High DJ retargets the existing Low silhouette's smoothed beat pose.
  Arms use inferred shoulder/elbow/wrist weights; the vertex shader moves the
  body and head. The invisible Low silhouette skips texture redraw in High;
  switching back refreshes it. The model's inferred weights are not a full
  authored skeleton. The subtle front fill applies to the DJ only.
- High near crowd models use signed per-instance knee-bend/heel-rise weights.
  Toe contact patches remain at the base, and instance matrices no longer
  translate or roll with the bounce. The distant atlas retains its beat-based
  frames with mild feet-origin scaling instead of upward sprite translation.
  Both LODs use the musical phase, not a phase multiplied by 1.15.
- High gameplay samples sustained frame delays over about 1.2 seconds, aiming
  for 60 Hz with smaller 10% resolution steps. Low thresholds and the 30 fps
  idle cadence remain unchanged. This is a target, not a hardware guarantee:
  a display capped below 60 Hz can also reach the adaptive resolution floor.
- Added tests for menu/game DJ pose sharing across all three costumes, all
  gesture loops, finite mesh coordinates, planted crowd transforms, reduced
  motion, shader hooks, return to Low, and 45–60+ Hz frame-policy behavior.
  The whole-script startup test and public asset/Studio checks pass. The
  real Chromium/WebGL smoke test remains in CI (now also exercises moving
  High meshes); the Chromium executable was unavailable in the review
  environment. Physical-device animation, visual appearance and GPU timings
  remain to be verified.

## 5.27 / 1.1.66: live guitarist, real jumps and menu camera angles

- Metal High guitarist follows real playback: in-game gating checks the
  source, AudioContext state, raw playback time, pause/failure/count-in and
  backing-audio waveform. A 250 ms quiet-gap tolerance prevents jerky
  stop/start between individual notes. The separate looping menu music
  buffer is sampled over its preceding quarter-second. Pausing, ending,
  muting/silence and audio suspension return the guitarist to the neutral
  pose independently of the beat clock. No audio routes or input timing
  changed. User-supplied songs can of course have passages below the
  selected approximately -56 dBFS silence threshold.
- High crowd still has grounded toe-rise and knee flex. A changing subset
  of engaged spectators now crouches, pushes off, briefly leaves the
  floor, then lands with a new knee bend. The shader receives two packed
  floats in the existing instance attribute; no new model/draw call.
  Distant atlas figures use the same timed flight envelope. Menu jumps
  use existing filtered soundtrack attacks; gameplay uses two-beat cycles.
  Reduced motion removes flight, and the unchanged instance transforms
  anchor each spectator's position.
- Automatic four-shot High Adult menu camera uses front, balcony-height,
  audience-eye-level and diagonal views (8 s hold, 3 s eased transition).
  Portrait views pull back and narrow lateral travel. All views use the
  active cached scene without rebuilding or changing environments. The
  detail cutoff follows the lower eye-level camera, retaining a bounded
  near-model population. Reduced motion keeps a static front view.
  Low menus use their original sweep; Kids, gameplay and Versus retain
  their original camera. The elevated view is a vantage point, rather
  than a newly modeled physical balcony in every menu.
- Geometry integration test now checks all four menu shots through their
  transitions at five aspect ratios, scene reuse, finite projected actor
  framing, actual guitarist audio gating, and positive flight followed by
  zero flight. Existing pad raycasts, profile, Studio, cache, TV, Versus
  and whole-script startup checks pass. No physical GPU/audio-device test
  or rendered visual inspection in the current environment (Chromium
  executable unavailable). CI continues to run the real browser smoke test.

## 5.28 / 1.1.67: five camera modes

- A / 1 / 2 / 3 / 4 selector in Adult menus and at the top-right of
  gameplay, Low and High; default 1, saved locally. Kids, Versus and
  calibration/recording/chart playtest retain the original camera.
- 2 = elevated balcony-height angle, 3 = crowd eyes, 4 = from the
  performer's position facing the audience. The fourth view uses a
  rear blackout plane and distance fog, scoped to the reverse render.
  It is an elevated camera position, not a fully modeled balcony.
- Auto makes short cuts on streak milestones and entering Groove,
  returns within 2.6–3.1 seconds, then waits at least 12 seconds.
  Menus use periodic musical phrases when music plays. Reduced
  motion disables automatic cuts; manual control remains available.
- Gameplay alternate views render the environment separately, clear
  depth, then render the original note lane with its unchanged
  camera, including pad projection, notes and lane EQ. High applies
  postprocessing to the composite once. A failed alternate render
  returns to standard without changing the graphics profile.
- Alternate views add a render pass; actual GPU cost, visual framing
  and thermal behaviour need verification on a real WebGL device.
  Geometry tests assert scene reuse, stable pad projection, correct
  two-pass order, reverse fog/blackout restoration and Auto timing.
  Full-script DOM startup and camera preference cycling are covered;
  the browser CI test is extended to exercise all modes.

## 5.29 / 1.1.68: independent lane and venue rendering

Goal: approach the responsiveness of Low on devices where High runs near
45 FPS, without changing audio timestamps, pad/input mapping, notes, score
logic, or note camera projection.

- High Adult solo: original foreground render on each display refresh
  (no 30 FPS cap during active gameplay). Cache the independently rendered,
  post-processed venue at a default 30 Hz / 82% linear dimensions
  (about 67% of full target pixels per environment refresh). A cheap texture
  copy plus the lane render happen every frame. Bloom/FXAA run only on new
  environment frames; the lane uses its existing materials and canvas AA
  (TV keeps its original no-AA rule). This intentionally changes foreground
  bloom/grade slightly compared with whole-frame High.
- Split invalidation: new game or highway, style/graphics changes, camera
  cuts, pauses/resumes, resize, and long frame gaps. Time-based cadence
  avoids fractional-frame refresh aliasing. Cached render targets are released
  on graphics/game scene changes; the small reusable pipeline stays allocated.
- Automatic performance ladder: 30 Hz/82%, 30 Hz/70%, 24 Hz/65%,
  20 Hz/58%, 15 Hz/50%. Only after reaching the final tier does sustained
  slowness lower the existing global render pixel ratio. No upward
  oscillation mid-song, and no new forced Low graphics setting. If the split
  render throws, restore full High for the session; existing High-to-Low
  fallback still applies only if High itself also fails.
- Venue animation/pose work on new background images, using real elapsed
  time and the existing audio phase, including guitar silence and crowd
  flight. On foreground-only images, update only visible foreground world
  matrix trees, plus the lane EQ transform path. Quaternius instance updates
  upload only the populated ranges rather than full reserved buffers.
- Performance overlay: lane/display FPS and worst frame gap, mean draw work
  per frame, venue actual/target Hz and linear render scale.
- Tested without a GPU using bundled Three.js geometry: 60 synthetic display
  frames submitted 60 foreground draws, 30 environment draws, and 180
  post/copy draws (vs 240 full-frame post draws + 60 full scenes previously).
  At lowest tier: 60 foreground, 15 environment. Camera cut, resize, new
  run invalidation, renderer failure fallback, scene visibility, unchanged
  pad projection, and 336 viewport scenarios pass. All existing test
  suites and the whole-script DOM startup test pass. CI browser smoke now
  also checks the split target is active. Actual WebGL visuals, GPU time,
  device heat and real FPS remain unmeasured in this environment.

## 5.30 / 1.1.69: Kids High, first visual pass

- The existing global Low/High option now selects Kids High as well as
  Adult High. Four gameplay environments and the Kids startup/menu scene are
  supported. Original character objects, meshes, animations, instruments,
  camera, placement and hit geometry remain; the same cached Low environment
  gains one isolated, reversible High finish group and material clones.
- Club: new bounded room/ceiling beyond the existing stage and dance floor,
  colored key/rim lighting, four physical light fixtures with soft additive
  beams, wall EQ LEDs, haze, textured floor and near-crowd contact shadows.
- Studio: original producers/wood floor/acoustic panels, warm/cool stage
  lights, ceiling/haze and side-wall LED panels.
- Beach: original producers, palms, sunset and sea, warmer shading, procedural
  sand, stage trim and a single lightweight animated water-glint shader.
  No indoor fog or ceiling.
- Space: original astronauts/planets and rocks, subtle planet texture,
  nebula/star backdrop and rim glows; no indoor effects.
- Menu: original eight performing blobs and instruments, improved material
  shading, mounted soft spot beams, wall LED screens, floor contacts and
  subtle ceiling haze. Menu retains the original responsive camera.
- Use the existing bloom/FXAA pipeline with gentler grade/bloom parameters.
  Solo gameplay caches the background (including the original Kids audience,
  not the lane) with the same 30/24/20/15 Hz performance ladder as Adult.
  Kids and Adult have independent adaptive resolution/cadence budgets.
  No new texture/model downloads: procedural maps, no Adult asset loading
  while in Kids. Low restores original materials and hides the additions.
  Versus and the chart editor are unchanged.
- Reduced motion suppresses the new moving lights and water shimmer.
  The original Kids animations continue as before at the venue cadence.
- Geometry integration test: 16 scene/aspect/4–8-pad combinations with
  identical original meshes, object identity, pad projection and hit timing;
  crowd belongs only to the background pass; model data not needed.
  Full-script startup verifies switching Kids High/Low before downloading
  any Adult assets. Real browser smoke covers the Kids High menu and the
  corrected public graphics-status test hook. Actual GPU visual inspection
  and measured frame rate are still pending.

## 5.31 / 1.1.70: Speaker geometry fit

- Corrected the shared Kids speaker builder for Club, Studio, Beach and the
  start menu in Low and High. Driver positions and radii now derive from the
  real cabinet baffle, accounting for the torus outer radius, the next driver,
  and the dedicated port/LED row. The original cabinet sizes are unchanged.
- Retain the bass diaphragm morph and separate fixed surrounds. Only the
  recessed diaphragm/cap is replaced by the pulsing face. Ports do not
  overlap driver rings or the LED strip.
- Adult front and side grille morphs remain within their frame; the High
  Neon start/menu replacement material now retains the bass morph flag.
- Integration checks exercise 24 Kids cabinet counts (Low/High), verify
  actual mesh coordinates, no overlaps, and 144 Adult front/side grilles
  across all styles and graphics modes. No notes, controls, chart editor,
  audio or saved data changes. Actual browser GPU verification remains
  pending.

## High crowd: visible-first 3D selection

Real Quaternius models are no longer chosen by a z-slab, except for the standard camera (shot 1): it looks along the crowd, where the flat
cards already read as people from behind, so it keeps the original z window and its cost (180 models in Metal High). `makeQuaternius09().update()` calls `pickNear()` with the camera
that actually renders (`venueViewCamera`: the venue camera for shots 2-5, the game/menu camera otherwise):

- a person is a candidate only if the camera sees them (inside the screen +6 %) and they are at least 7 % of the screen height tall;
- candidates are ranked by projected height (biggest first, +12 % bonus for people already chosen, so the boundary does not flicker);
- the first `NEAR_BUDGET` (high 320, ultra 380; the integrated test requires < 400) get a model;
- the choice is written to the per-instance attribute `aNear`; the flat card shader hides exactly those instances
  (`uLabNearFlag`=1). The legacy `uLabNearZ/uLabNearEnd` window stays for the procedural/original crowd and is parked at 1e4 here;
- `refresh()` is called from `highRender` before drawing, so a shot or aspect change (also while paused) never shows a frame
  chosen for the previous camera.

`tools/test-crowd-visible-3d.cjs` checks, for neon/metal/ibiza, 7 viewport sizes, 4 and 8 lanes, every game shot, menu cameras
at six aspect ratios, resize while paused and procedural/model switching: one model per hidden card, budget held, nothing spent
off-screen, biggest-on-screen first, and no large visible card while budget remains.

### Visible-first crowd follow-up
- Performance overlay reports camera and active 3D crowd count alongside existing draw calls and triangles.
- Visible selection is cached by camera, quality, adaptive budget, layout version and world transform; pose matrices/colors are cached per person and uploaded only when batch membership or layout changes. Pose-pair changes still require batch updates.
- High budget 320 (338 for camera 5), Ultra 380 (398 for camera 5); adaptive venue levels reduce by 40 per level, capped at three steps, minimum 200. No decimated geometry.
- Adult High combo boosts existing lights and crowd rim; successful hits add a short lane-colored pulse to crowd and enhanced floors. Existing vignette retained. Front-facing atlas and dither transition are not implemented.
- CPU-side geometry tests do not establish GPU shader compilation, frame time, thermal behavior or visual quality on real devices.
