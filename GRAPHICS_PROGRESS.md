# Graphics progress

Task status is in `GRAPHICS_ROADMAP.md`. This file is the milestone log.

## M21 Versus and TV (2026-12-26)

- `ready()` in `midi/devices.js` is safe without a host, which is the case inside the Versus player frames.
- Versus styling is at the end of `ultra-menu.css`, the result strip at the end of `versus.css`, TV corrections at the end of `tv.css`.

## M20 Smaller download, recovery (2026-12-26)

- `loadHighAssets()` fetches the crowd data first and `olderPerformers` only when they are needed. `makeGuitarist13` and `makeModelDJ10` work without their data.
- `webglcontextlost` pauses the song, `webglcontextrestored` releases Ultra's buffers so they are drawn again.
- `tickResumeWarm`: after six seconds without even frames the song starts anyway.

## M19 Faster scenes, Ultra replaces Detailed (2026-12-26, requested by the owner)

- `coarser()` in `ultra-performer.js`: shorter triangle lists chosen in `onBeforeRender` from the figure's size in pixels, also for the floor reflection.
- `venueHalf()` and `HighVenueCache` in `index.html`: at 30 Hz levels the venue is drawn over two screen updates while the lane runs above 40 fps.
- Skies, floors and hall walls are drawn last among solid objects. The Ibiza sky skips clouds, boats and birds where there are none.
- Pickers offer Performance (2D) and Ultra (3D). `S.ultraFell` marks a device where Ultra failed.

## M18 MIDI guide (2026-12-25, requested by the owner)

- `midi/guides.json` holds steps, drawing and tip per device family; `devices.js` draws them (`picture`, `guideSteps`, `renderGuide`) in settings, wizard and Versus.
- `encode()`/`emit()` in `devices.js` turn a pad and a colour into bytes for all profiles, single player and Versus. `usable()` picks the port.
- `paintLearn()` lights the next pad in the wizard, `autoLight()` turns lights on once per model there.
- `start_pads` give pads 1-8 their lanes before learning (`insFor` in `index.html`).

## M17 Fireworks (2026-12-25)

- `fireworks()` in `ultra-ibiza.js`: one draw call of instanced sparks, all motion in the vertex shader, placed on the same plane as `sunsetSky`.
  A squeezed second set is the reflection in the sea; lower levels drop it and use fewer sparks. The song length reaches `hall.tick` through `ultra.tick`.

## M04 Bass player, expressions and motion review (2026-12-25, requested by the owner)

- Bass player (`bassist` in `CAST`), own bass guitar, plucking and walking parts. The band is loaded as four performer files.
- Facial expressions from MakeHuman's CC0 expression units, baked as five offsets per head vertex: smile, blink, brow, frown, jaw.
  `d.express(t,{...})` eases toward a mood; blinking and glances run on their own. Mouth cavity and teeth added.
- Motion reviewed frame by frame with `tools/preview-band.cjs`. Fixed: drummer's shoulder spikes (a corner shared by two skin patches was thrown
  away by the subdivision), drummer's wrists, singer's arm through the face, missing guitar strap, ragged necklines.

## M03 Metal band and proportions (2026-12-25, requested by the owner)

- Band in Metal: singer, guitarist, drummer, original guitar, kit with double bass drums, microphone, monitors, platform with the score.
- Setting `S.metalAct` (`band` default, `dj`), shown only for Metal in Ultra. `mountMetal` in `ultra-neon.js`, playing in `ultra-band.js`.
- Scale: the adult stage is 4.8 times life size, so the DJ was about 5 times taller than the audience. Performers now use scale 1.15 instead
  of 1.51 on a podium that keeps the deck height, and `audience.setScale` enlarges and thins the crowd (2.2 in game, 1.25 in the menu).
- Crowd (M06): `ultra-dance.js` bakes skinned bodies and clips from `graphics/ultra-crowd-*.js` to one float texture. `choose` picks moves, `look` clothes and
  stance. `crowdSmoke` in `ultra.js`; `setCloseUp` in `index.html` gives Ultra its nearer standard view with a separate venue camera.
- Camera 5 hides the singer, because the camera stands where the singer does.

## M02 DJ models (2026-12-25, moved forward at the owner's request)

- Three new DJs, each with own body, face, hair, clothes and booth finish: Neon (woman, bob with cyan tips, jacket), Ibiza (man, print
  shirt, sunglasses made smaller at the owner's request), Metal (long hair, beard, tattooed arms).
- Hair made of individual locks, lashes, sneakers, clean hems. Phone versions with 39k to 42k triangles.
- Only the chosen venue's DJ is downloaded. Ibiza and Metal keep their older stage around the new DJ and booth.
- Next, requested by the owner: a metal band (guitarist, drummer, singer) in Metal. The player chooses DJ or Band; Band is the default.

## M16 Performers in the menus (2026-12-25)

- `ultra.js` `heroCamera()`: picks the free area where the performers get largest, solves field of view and view offset for it and eases between areas; returns
  null under 105 px of performer height, then the older menu camera is used. `HERO` holds the boxes of DJ and band.
- `index.html` `menuFreeAreas()` measures the open panel four times a second. `ultra-menu.css`: docking from 900 x 600 in landscape.
- Camera 6: `gameVenueCameraPose`/`adultMenuCameraPose` (Metal from the left, clear of the hoist); also part of the automatic cuts.
- Cross-fade: `HighVenueCache` keeps the last picture of the old view (`before`, `keep`); the menu copies the canvas just before a known cut (`menuCameraFade`).
- `sunsetSky`: `exp()` overflowed high above the horizon and gave NaN, which bloom spread as black and white.

## M15 Hands and hair (2026-12-25)

- `ultra-performer.js`: `tip` + `held` place the wrist from a fingertip; `reach` returns how much the arm is too short; `djAct` owns `desk` (positions of every
  control) and moves a control only while the finger is on it; hands travel on a critically damped residual. `flow` is one damped pendulum per head, applied in
  the vertex shader to hair only (`hair`, `flow` uniforms). No extra draw for hair.
- `ultra-neon.js`: `booth().sync(desk)` draws all movable parts in one instanced draw. `GEAR.table` is the real table height; the gear stands 6 cm closer.

## M14 The Kids worlds (2026-12-25)

- `ultra-kids.js`: `mount(E,{style,make})` for club, beach, studio, space and menu. `LOOK` = light per world, `BUILD` = objects, `SKY`/`FLOOR` = backdrop and
  ground shaders, `crowd` = instanced visitors (all motion in the vertex shader), `dress` = new surface for existing characters. Everything of its own is
  unlit by the scene; the older scenery is masked by layer and restored exactly.
- `index.html`: `kidsUltraOn`, `anyUltra` (renderer, ladder and remembered level shared with Adult), `renderKidsUltraGame`, `kidsBystanders`.
  If Ultra fails in Kids it falls back to Detailed, like Adult.

## M13 The Foundry, the new Metal (2026-12-25)

- `ultra-metal.js`: `mount(E)`, same pattern as `ultra-ibiza.js` (built on first use, older hall masked by layer, restored exactly). Side parts hang on
  the `neon-sidewall` groups, which follow the shape of the screen. One shader for brick, steel, stripes and speaker cloth (`iron`), lit by `HALL`:
  torches, furnace, key light. `jetLevel(phase, energy)` decides when the jets fire.

## M12 Cala, the new Ibiza (2026-12-25)

- `ultra-ibiza.js`: `mount(E)` builds on first use, masks the older venue by layer and restores it exactly. Theme `cala` in `ultra-neon.js`.
- The sky plane stands 42 units further back, but is composed as on the old plane, so the sun stays beside the DJ in every camera.
- `shared.uNight` (0 evening, 1 night) is set by `sunsetSky` and read by deck, sails, sand, palms and booth.

## M11 The singer listens, club walls and beach bars (2026-12-25, requested by the owner)

- `vocals.js` (limits, smoothing, stage plan, demo songs) and `vocals/worker.js` (network in WASM SIMD). Hooks in `index.html`: `startVocals`, `singerCue`.
  `singAct` in `ultra-band.js` reads `BBVocals.stage`; null gives the fixed plan. Model, method and measurements: `tools/vocals/README.md`.
- `ultra-sides.js`: `metal` (procedural poster wall, hung on `neon-sidewall`) and `ibiza` (instanced beach bars). Built on first use.
- `pace()` in `ultra.js` with `songPace()` in `index.html`: half tempo and smaller movement for calm songs, stage only.
- Ladders: crowd before resolution, `nextLevel` with several steps, `remembered` level per device and resolution setting (`bb_ultraLevel`).

## M10 Hits, streaks and even motion (2026-12-25)

- `ultra-lane.js`: hit effect and four streak steps. `accent()` in `ultra-performer.js`: beat motion without jumps (test-ultra-motion).
- `listener()` in `ultra.js` with `performersPlay()` in `index.html`: the band rests in silence. `stageClock()`: evened clock, count-in included.
- Ladders end at 30 Hz, start level for built-in graphics, balcony facing the stage, LED looks, floor lines, closer camera.

## M01 Architecture (2026-12-25)

- Ultra (3D) as a third, optional profile with mobile, desktop and TV ladders and fallback to Detailed.
- HDR chain: MSAA, bloom, highlight shoulder, grade, dither. Floor reflection, air dust and stage-lit crowd.
- First part of the visual remake, Neon "Prism": new stage, booth, players, mixer, speakers, moving heads, LED wall and hall.
- First version of the performer from CC0 MakeHuman data: 53 bones, arm IK, seven DJ actions, settles when the music stops.
- Screenshots before and after: `docs/ultra/`.
- Tools: parallel tests, capture, benchmark, performer builder, previews, roadmap generator, packaging.

Not done: Ibiza, Metal and Kids are not rebuilt. Distant crowd cards, balconies and menu sign in Neon are still the Detailed models.
