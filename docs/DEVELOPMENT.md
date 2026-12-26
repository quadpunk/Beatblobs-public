![MIDI-Beat — your music, your drums.](images/banner.png)

# MIDI-Beat

<p align="center">
  <a href="https://quadpunk.github.io/Midibeat/"><img src="https://img.shields.io/badge/PLAY_MIDI--BEAT-16803C?style=for-the-badge&amp;logo=googleplay&amp;logoColor=white" alt="Play MIDI-Beat" height="42"></a>
</p>

<p align="center">
  <a href="https://quadpunk.github.io/Midibeat/editor.html"><img src="https://img.shields.io/badge/OPEN_CHART_EDITOR-2563EB?style=for-the-badge&amp;logo=musicbrainz&amp;logoColor=white" alt="Open Chart Editor" height="42"></a>
</p>

<p align="center">
  <a href="https://github.com/quadpunk/Midibeat/releases/latest"><img src="https://img.shields.io/badge/DOWNLOAD_ANDROID_APP-087F5B?style=for-the-badge&amp;logo=android&amp;logoColor=white" alt="Download Android App" height="42"></a>
</p>

**Turn your own music into a rhythm game.** Play drum parts to your favourite
songs, build streaks and chase a high score with a touchscreen, computer
keyboard, a gamepad mapped to keyboard keys, or connected MIDI controller.

MIDI-Beat is available as an Android app and a browser/PWA game. This public
source edition is based on version **1.1.80** and contains no third-party
commercial song chart collections.

Adult gameplay scenes retain fixed world-space proportions across phone, tablet,
desktop, TV and Versus viewports. The camera adapts to the available display
without stretching the DJ or stage furniture; the menu audience extends across
the dance floor for portrait views. Neon and Metal also feature textured ceiling
haze; Ibiza remains an open-air stage.

**1.1.80:** The mobile main menu now places navigation, title and controls in separate layout rows. APK and Pages workflows use the renamed public repository; private test and signing guards remain in place.

## [▶ Play MIDI-Beat online](https://quadpunk.github.io/Midibeat/)

Play directly in your browser, without downloading an APK or creating an
account. On supported browsers, MIDI-Beat can also be installed as a PWA.

## [Open MIDI-Beat Chart Studio](https://quadpunk.github.io/Midibeat/editor.html)

A separate, full-size desktop editor with local AI drum analysis, chart import,
editing and export. Open Chart Studio directly beside the language selector in the game and use Back to game to return. No game session or account required.

[Source on GitHub](https://github.com/quadpunk/Midibeat) ·
**[Download Android APK](https://github.com/quadpunk/Midibeat/releases/latest)** ·
[Android builds (CI)](https://github.com/quadpunk/Midibeat/actions) ·
[Run locally](#run-the-web-version) ·
[Game features](#game-features) ·
[Chart editor](#chart-editor) ·
[Share charts](#share-charts) ·
[Licensing](#licensing)

## Environments

### Adult — High graphics

| Neon | Ibiza | Metal |
| :---: | :---: | :---: |
| ![High neon gameplay](images/high-neon-gameplay.png) | ![High ibiza gameplay](images/high-ibiza-gameplay.png) | ![High metal gameplay](images/high-metal-gameplay.png) |
| ![MIDI-Beat High neon menu](images/high-neon-menu.png) | ![MIDI-Beat High ibiza menu](images/high-ibiza-menu.png) | ![MIDI-Beat High metal menu](images/high-metal-menu.png) |

![MIDI-Beat start screen in High Neon](images/high-neon-start.png)

![MIDI-Beat start screen on a portrait display](images/high-neon-start-portrait.png)

### Adult — Low graphics

| Neon | Ibiza | Metal |
| :---: | :---: | :---: |
| ![Low graphics gameplay](images/adult-gameplay.png) | ![Low graphics gameplay](images/ibiza-gameplay.png) | ![Low graphics gameplay](images/metal-gameplay.png) |

### Kids — High graphics

| Club | Beach |
| :---: | :---: |
| ![Kids club gameplay](images/kids-gameplay.png) | ![Kids beach gameplay](images/kids-beach-gameplay.png) |

*Actual screenshots from MIDI-Beat 1.1.81, captured with Chromium and software WebGL. Each image uses the game itself, not a reconstruction.*

## Chart editor

![Desktop chart editor showing the note grid, transport, timing and section tools](images/chart-editor-desktop.png)

Edit notes with beat snapping, move them between lanes, rebuild selected
sections from the analysis, and playtest any section without losing your edits.

- Double-click or double-tap a note/cell to remove or add a note. A single click selects a note without editing it. Hold a note for about 420 ms to select it and drag it.
- Mouse: drag empty space to box-select, drag selected notes to move the group, or Shift-click to toggle notes in the selection. Right-drag, middle-drag, the timeline, or Pan moves through the song without editing.
- Touch: drag empty space to pan; use Select to draw a selection rectangle. Shift + mouse wheel or a horizontal wheel gesture pans.
- Pinch with two fingers to zoom and pan around the midpoint, or use the mouse
  wheel to zoom around the pointer. The zoom range is 1/4 beat to 32 bars,
  limited by song length. The snap setting is independent (up to 1/64).
- The ruler shows highlighted absolute song-time ticks at ten-second intervals
  alongside beat/bar lines; labels are spaced out only if they would overlap.
- Select: draw a rectangle to select notes across lanes and beats. Drag a selected
  note to move the whole group, with relative timing preserved.
- Copy or Cut a selection, navigate to another time, tap the time ruler or an
  empty cell in Select or Pan mode, then Paste. Existing notes are not replaced.
  Delete removes only the selection. Ctrl/Cmd+C, X, V and Delete also work.
- The separate Section tools still support replacing entire time ranges.
  Undo/Redo works for group moves, paste, cut and deletion.

![Note grid shown at 16 bars with absolute time labels](images/chart-editor-time-ruler.png)

![Chart editor on a phone in portrait](images/chart-editor-mobile.png)

![Chart editor on a phone in landscape](images/chart-editor-landscape.png)

*Actual in-game editor screenshots from the MIDI-Beat preview.*

## Chart Studio (desktop)

![MIDI-Beat Chart Studio with Glory Days loaded](images/chart-studio-desktop.png)

Open [Chart Studio](https://quadpunk.github.io/Midibeat/editor.html) directly.

- Analyze once to generate Very Easy, Easy, Medium, Hard and Expert. Switch
  between levels using the tabs without re-analysis. Each level keeps its notes
  and independent undo/redo history.
- Select a tool: Select, Pan, Copy, Cut, Paste, Delete or Fill beat. Copy/Delete
  can act on a selection or note/rectangle. Paste places copied notes at the
  clicked time. Fill beat adds missing notes on the chosen rhythmic interval
  (including one per bar); drag over lanes and time or click to fill a
  configurable duration (15 seconds by default).
- Expand/collapse individual panels or hide an entire sidebar. The vertical
  song overview follows the same time direction as the note grid; drag it to
  navigate the song.
- **Export all levels** saves one version-2 .bbchart containing the five note
  charts and shared tempo grid. MIDI export uses only the active level.
  In MIDI-Beat, import the file for a matching song and choose **My notes**;
  selecting a difficulty selects its corresponding chart. If a level has no
  custom notes, the game generates its automatic chart instead. Version-1
  single-chart files are still supported. No audio is included.


- Open your own audio file, run ADTOF AI or Classic drum analysis, and generate
  a chart at the chosen difficulty. Analysis and decoding take place locally.
- Open a .bbchart, drum MIDI or compatible drum .chart without audio, or attach
  the matching recording. Check timing, BPM and beat offset.
- Use the large eight-lane grid, song overview, zoom, snap, group selection,
  copy/paste, section editing, and undo/redo. Listen to the full song or loop a range.
- Analyze without replacing existing notes to enable alignment and rebuilding ranges.
- Export .bbchart or MIDI to use in MIDI-Beat or share with another player.
  Save a local draft if desired; the draft contains note data, not the audio.

For developers: the Studio core is generated from the same analysis and chart
editor code as the game. After editing those functions in index.html, run
`python3 tools/sync-studio.py` and `python3 tools/sync-studio.py --check`.

## Share charts

1. **Export:** open a song's **Notes → Open chart editor**, then choose
   **Export .bbchart** (recommended for MIDI-Beat) or **Export MIDI**.
2. **Import:** on the receiving device, open the same version of the recording
   and finish its analysis. In **Notes**, select **Import chart (MIDI-Beat,
   MIDI or .chart)** and choose the shared file.
3. **Play or edit:** the imported chart becomes **My notes**. Any existing custom
   chart is replaced only after confirmation; the original automatic analysis
   remains available.

The `.bbchart` format keeps the exact note timestamps and editor beat grid. Charts with a tempo map are saved as version 3 (`tempos` plus section `markers`); `bpm` and `beatOffset` still describe the first segment. Tempo changes and section markers are used by Chart Studio, not by the game yet. The game opens these files and uses the first segment.
Supported third-party drum MIDI and compatible drum `.chart` files are
automatically aligned to the song when possible; check the alignment before
playing and adjust it in the editor if needed. Use the same audio recording
and version, since different edits or intros can change the timing.

Only note data is shared: **no audio is included in chart exports**. Songs,
imported charts and edits remain on the device unless you explicitly share them.

## Game features

- **Your music:** import local songs, analyse drum parts with the classic detector
  or optional ADTOF AI, import MIDI drum tracks and chart files, or record your
  own notes.
- **Chart editor and note export:** after analysis, open the Notes tab and the
  editor. Edit all eight instrument lanes with a beat grid, zoom, snap
  (1/2–1/64 or free timing), drag notes between times and instruments, undo/redo,
  listen or playtest the selected range/the full song, copy and replace sections,
  quantize a range, or rebuild a range using the automatic chart from any
  difficulty. The original analysis is preserved; Save stores a separate
  custom chart. Playtests retain the unsaved editor and do not write high scores.
  On smaller screens the editor switches to dedicated Notes, Grid, Section and Test & save pages. In portrait and landscape, focus on all eight lanes or just lanes 1–4 / 5–8 for wider touch targets; Pan lets you drag the entire grid to navigate, and 1-beat / half-bar zoom helps with precise placement. Rotation preserves your draft and selection.
  Export the entire selected chart to a note-only `.bbchart` JSON file (exact
  timestamps, accents and editor grid) or standard channel-10 drum MIDI. Import
  `.bbchart` into the matching song without automatic alignment. The exports contain no audio.
- **Your controls:** four or eight pads, touchscreen play, assignable keyboard
  keys (including controllers mapped to keyboard keys) or MIDI controls.
- **Your timing:** choose On Line or On Pads, adjust note speed and calibrate
  input timing.
- **Your difficulty:** Very Easy (one hit at a time), Easy, Medium, Hard and Expert,
  with synchronized No Fail and Challenge selectors on the song and Extra modes pages. Practice tracks always use No Fail. Expert automatically uses 50% faster note
  scroll if there are no more playable notes than Hard in the selected section.
  Change difficulty before playing or from the pause menu.
- **Your sounds:** play the song's drums, use built-in drum samples or load
  your own samples.
- **Rhythm and feedback:** scores, multipliers, streak effects and haptics
  on supported platforms. Groove increases on hits and decreases only on missed notes or bomb hits, even while the boost is active.
- **Bombs (Hard / Expert):** on by default, optional on the song screen. Dodge grey spiked tokens safely placed between drum hits. Hitting one resets the streak and removes 40 percentage points of Groove. Passing a bomb safely is not a miss; bomb statistics and records are tracked separately. Bombs are not part of exported charts.
- **Ready to play:** Demo menu: Short Demo, four tracks by Tricks & Traps (Glory Days, Flying Temple, Vessel of Eternity and Starting Over), Ciptuned Rock tune by bertsz and Cosmic Combatants (7DaysofVGM) by LemonheadVGM
  and practice tracks. New installations default to the song's drums, On Pads
  timing and a metronome for practice tracks; saved selections are respected.
- **Local high scores & timing analytics:** personal records for full songs,
  filtered by difficulty, pads, game mode, chart type and bomb setting. See recent runs,
  weighted accuracy, timing consistency, mean offset, mean absolute timing error,
  a timing distribution and instrument-by-instrument statistics. No online account
  or upload is required.
- **Backup & restore:** save a full local backup of your music, custom charts,
  samples, practice patterns, settings and scores, or a smaller backup without
  audio. Restore on Android or in the browser; relink original audio files as
  needed. Keep the backup file outside the app (Documents or Downloads).
- **Archive songs:** remove audio to regain storage while retaining your own
  charts and score history. Reimport a matching recording to reuse your data.
- **Nickname:** the first time you start the game you choose a nickname (or roll a
  random one, as many times as you like) next to a language toggle. It is stored
  on the device and shown with your achievements, high scores and in Settings,
  where you can change it. It is local only and not unique across devices.
- **Achievements and daily streak:** finish a full song on consecutive local
  calendar days. Earn Perfect Run, Full Combo, combo milestones, single-song
  hit-count milestones and timing achievements. Progress is local and included
  in both backup types.
- **Extra modes:** Auto Practice suggests the hardest eight-bar passage
  (three repeats at 85% tempo), Timing Trainer displays live signed timing
  feedback, Blind Mode leaves notes visible until the last ~338 ms before the hit target, and Humanize varies runtime note targets
  by up to 12 ms without altering the audio or saved chart. Extra training
  results have their own records rather than standard records. Hold Notes (experimental) adds
  sustained notes in clear gaps: press at the head and keep the pad down
  until the tail reaches the target. MIDI pads must send Note Off on release;
  MIDI feedback is disabled in this mode to avoid echoed release messages.
  Quick Notes increases visual scroll speed by 50% without changing hit timing.
  Extra modes add 10% or 20% to scores. No Fail is a shared play-mode selector and multiplies scores by 0.8, also when another extra mode is selected. Auto Practice always has No Fail and retains its separate training bonus (+10%). Combined score factors have separate high-score records, preserving earlier records.
  Full-song records are tracked separately for each extra mode.
- **MIDI permission:** requested only after choosing MIDI controls or MIDI
  calibration, not during startup or touchscreen/keyboard play.
- **Challenge warnings:** visual grayscale when the crowd meter falls to 25%, with color restored at 40%. A failed song ends with a short vinyl-style slowdown, animated crowd message and automatic audio cleanup. Practice and No Fail are unaffected.
- **Live audience:** Neon, Ibiza and Metal feature a dense, opaque crowd whose beat-synced movement progressively follows the groove meter. Occasional raised phones and changing colored rim lights add concert atmosphere, with a smaller crowd in the Adult start menus. Kids Club and Beach have a colorful crowd of 350 Blobs facing the far end of the catwalk, with three levels of detail. About 25% dance at the start; more bounce and cheer as Groove increases. The simpler distant Blobs have no arms. EQ bars sit along the raised highway edges.
- **Adult scenery:** Metal features guitar mounts, pentagram medallions and flickering wall torches; Ibiza has distant islands and boats silhouetted against the sunset horizon.
- **Performance:** Adult audience animations use a GPU-driven instanced mesh of about 1,000–1,260 spectators, a shared pose atlas, beat-synced hopping and swaying, slow rim-light palette changes (no per-frame instance/texture uploads), batched wall ornaments, and a graphics-only adaptive render scale after sustained slow frames. Kids uses the same adaptive render scale in crowd scenes: simplified middle-distance 3D Blobs are instanced and updated at 15 Hz, and the distant crowd uses pre-baked beat-synchronised sprite poses. Input judgment and song time are unchanged.
- **Notes in both Kids and Adult:** low-profile colored tokens with a small gray cap, matching open-ring pads, subtle beat lines, and consistent four/eight-lane colors. Raised catwalk with full-body spectator clearance in both modes; Ibiza has a denser audience with forward/backward caps in its prewarmed crowd atlases.
- **Performers:** `tools/build-performer.py` bakes body, hair, clothes, expressions and the face picture (`tools/face_paint.py`); run `tools/trim-performer.cjs` on the result, full and `-lite`.
- **Input time:** `input-clock.js` compares event time stamps with the game's clock and corrects them only when they have clearly drifted.
- **Menu music by scene:** `MB_TRACKS` in `index.html`; Metal plays `metal-menu.mp3`, all others the soundtrack below.
- **Menu soundtrack:** the supplied FutureAmbient_3 MP3 plays in a continuous loop across the menus and fades out for gameplay or calibration. Android attempts playback at startup;
  browsers that block autoplay start the loop after the first permitted interaction. Speakers also pulse to the measured bass attacks of the menu music; the Neon / Kids menu wall features a changing localized message.
- **Fretboard icon:** four color-coded notes and pads on the game highway, shared by browser tabs, installed web apps and Android launchers.
- **Keyboard mappings:** saving the wizard activates its selected pad count. Unless configured independently, four-pad play uses the first four learned eight-pad keys. Physical keys always control their displayed lane.
- **Adult crowd:** about 25% dance gently from the start, with more people joining as the groove meter rises.
- **Responsive menus:** landscape start and main menus use columns, song and settings use tabs, and primary controls fit without scrolling the whole panel. Return buttons stay in the lower-right corner. Only item collections such as song lists and statistics have their own bounded scroll area.
- **Adult themes:** Neon (default), Ibiza (sunset beach party and palms), and Metal (industrial rock stage with guitars and road cases). Select on the first screen or in Settings. Adult is preselected for new installs; existing style choices are preserved. Themes only change the visual environment.
- **Languages:** English and Swedish, with a language switch on both the first screen and main menu. Use Back from the main menu to return to the Kids/Adult selector without remapping your controls.

## Getting started

1. Open MIDI-Beat and select a demo, or import your own audio file.
2. Select your visual style, controls, difficulty and timing target.
3. Start the song and hit the corresponding pads as the notes reach the target.
4. Keep your streak alive and improve your score.

## Back up your library

Open **My songs → Backup & restore**, or find it in Settings. Choose a full or
small backup and save the `.bbbackup` file somewhere you control. A full backup
includes the original audio, including imported stems and custom samples.
A small backup contains the library, notes and scores, but not audio or samples.

On a new installation or device, open the same screen, select the backup file
and review the preview before restoring. Existing songs and samples are
preserved, matching records retain the best score, and backup settings replace
current settings. The file is processed locally; MIDI-Beat does not upload it.
The nickname is part of both backup types. Restoring onto a device with no
progress yet adopts the backup's nickname; a device that already has scores or
achievements keeps its own nickname and tells you which one the backup held.
Backups made after the nickname was introduced cannot be opened by older
versions of the app.
If you deliberately choose a cloud-backed file location, that provider manages
the file. Keep a copy and verify it before uninstalling. Very large backups may
be limited by browser memory or free disk space.

## Run the web version

### Play online

Open [quadpunk.github.io/Midibeat](https://quadpunk.github.io/Midibeat/).
The GitHub Pages link becomes available once the Pages deployment has succeeded.
Web MIDI, vibration and PWA installation depend on the browser and device.

### Run locally

**Android:** [Download the APK from the latest MIDI-Beat release](https://github.com/quadpunk/Midibeat/releases/latest) and install it on your Android device.

**Web:** The canonical web source is `app/src/main/assets/www/`. No npm
installation or web backend is required.

From this repository root, run:

```sh
python3 -m http.server 8000 --directory app/src/main/assets/www
```

Open <http://localhost:8000/> for the game or
<http://localhost:8000/editor.html> for Chart Studio. On Windows, use `py -m http.server`
with the same arguments if that is how Python is installed.
Do not open the HTML via `file://`.

For local testing without the PWA cache, generate the standalone web edition
with `python3 tools/make-local.py ../MIDI-Beat-local` (the destination must
not already exist), then run `python3 ../MIDI-Beat-local/start-local.py`.
On Windows, double-click START-MIDI-BEAT.bat in that folder.
The launcher binds only to loopback, serves MP3s as audio/mpeg and uses
no-store. The standalone edition retires a previous MIDI-Beat worker/cache
for that exact scope, without touching saved songs, scores or settings.
Use the same hostname and port as before to retain the same browser storage.
Do not clear site data; export a full backup before changing origins.

Public PWA audio stays available offline; a failed bundled MP3 decode retries
the server once and repairs the media cache if the response is valid.

### Host your own fork with GitHub Pages

The game is a static HTML, CSS and JavaScript application. No server or npm
build is needed.

1. Fork the [public repository](https://github.com/quadpunk/Midibeat).
2. In your fork, go to **Settings → Pages** and choose **GitHub Actions**
   as the deployment source.
3. Configure the **Static HTML** workflow (or edit the existing Pages workflow).
4. Set the upload artifact path to the web game directory:

   ```yaml
   path: 'app/src/main/assets/www'
   ```

5. Commit the workflow and check the deployment in the **Actions** tab.

With the Static HTML workflow enabled, pushes to the configured default branch
publish the web game automatically. Your fork's Pages URL will be shown under
**Settings → Pages**. This publishes both the browser game and Chart Studio, not the Android
source or project documentation.

## Build Android

Prefer a ready-to-install app? Find the APK on the [MIDI-Beat release page](https://github.com/quadpunk/Midibeat/releases/latest).

Install Android Studio with JDK 17 and Android SDK 34. Open this repository
root as a Gradle project and let the sync finish.

Build a debug APK from Android Studio or use:

```sh
./gradlew assembleDebug
```

On Windows use `gradlew.bat assembleDebug`. The output is in
`app/build/outputs/apk/debug/`. The GitHub Actions workflow also builds
a debug test APK on forks and non-default branches. The publisher's default
branch builds a verified, consistently signed **Release APK** once signing is
configured. Download the `MIDI-Beat-Public-release` artifact from the
[Actions tab](https://github.com/quadpunk/Midibeat/actions).

**Publisher:** [One-time Android signing setup](ANDROID-SIGNING.md)
explains how to create and back up your own signing key and configure GitHub
Actions secrets with `tools/setup-signing.ps1`. No signing keys are included.
Save an in-game backup before migrating from the old debug APK to the first
signed release. Future signed releases can be installed as normal updates.

The public Android app has its own ID (`se.beatblobs.app.community`),
so it can coexist with the original private edition. Existing private app
songs and settings are not automatically copied.

## Music and privacy

No account or backend is required. Imported audio, notes and samples are
handled on-device and stored locally in the browser or Android app.
The repository contains no third-party commercial song chart library.
Only import audio, charts and samples you are authorised to use.

## Licensing

The original game code is [MIT-licensed](../LICENSE). Other components retain
their own terms. This is a mixed-license distribution, **not an
unrestricted MIT license for the entire game and all media**:

| Component | Terms |
| --- | --- |
| Original game code | [MIT](../LICENSE) |
| ADTOF model and separate adapter | [CC BY-NC-SA 4.0](../app/src/main/assets/www/adtof/LICENSE-ADTOF.txt), noncommercial |
| Four Tricks & Traps demo recordings | [CC0 1.0 (Public Domain)](../app/src/main/assets/www/demos/DEMO-MUSIC-LICENSE.txt) |
| FutureAmbient_3 menu soundtrack | [Bundled soundtrack; other rights reserved](../app/src/main/assets/www/music/MENU-MUSIC-LICENSE.txt) |
| Metal menu loop (`metal-menu.mp3`) | Original, made by `tools/build-menu-rock.py`; same license as the code |
| Third-party graphics library, font and groove patterns | [Individual licenses and attribution](../THIRD_PARTY_LICENSES.md) |

For a commercial or entirely unrestricted distribution, remove or replace
the separately licensed ADTOF component and restricted music, and obtain
any necessary permissions. The ADTOF component lives in
`app/src/main/assets/www/adtof/`. To build without it, remove that
directory and its script tag from `index.html`. The classic engine will
be selected automatically, and the offline cache treats ADTOF as optional.
The first four recorded demos are from [Free Rhythm Game Music Pack 1](https://opengameart.org/content/free-rhythm-game-music-pack-1), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The additional demos are [Ciptuned Rock tune](https://opengameart.org/content/ciptuned-rock-tune) and [Cosmic Combatants](https://opengameart.org/content/7daysofvgm-free-asset-pack), also CC0. The eight bundled crowd recordings are also CC0 1.0; their individually verified source pages are listed in the crowd source notice.

## Graphics Low / High
Use the **Graphics: Low / High** button beside the language selector on the start screen or main menu.
High is the default for new players; existing installations keep their saved graphics choice. Low is the original graphics pipeline.
High enables the optional adult scene upgrade in Neon, Metal and Ibiza, including their menu rooms:
denser human crowd models, animated DJs, a strumming Metal guitarist, enhanced stage materials,
lighting and subtle bloom. Neon High also restores animated segmented LED wall equalizers
with the High material and shader treatment, in the gameplay room and menu.
High DJs now use the original beat-synchronised Low DJ pose for body sway, head movement and arm gestures, with restrained front fill. The High crowd bends its knees and rises onto its toes, with a rotating subset taking short beat-synchronised airborne jumps and landing with bent knees. The Metal guitarist stops strumming when the backing music is paused, muted, silent or finished. Adult High gameplay has a named camera selector with six options: **A** (automatic), **1** (original, default), **2** (balcony looking down 30°), **3** (side view looking down 28°), **4** (closer right-side stage view looking down 23°), **5** (from the DJ booth toward the crowd, looking down 38°, with a dark rear boundary). The start screen and menus offer A/1/2/3/4 only; a saved gameplay view 5 displays view 1 in menus. Automatic prefers 8–10 second cuts in long note-free breaks and returns before the next notes enter the highway; 8–10 second streak/Groove cuts are also retained. Reduced motion uses the standard view in Auto. Low always uses the original camera and hides the camera controls; switching back to High restores the saved selection. The 3D note lane, pad projection and hit timing stay fixed during all cuts. The selected mode is saved locally. Kids, Versus and calibration retain their original views.

**High performance:** During Adult and Kids solo gameplay the original moving lane, pads,
notes and hit effects are drawn at display-refresh cadence. The concert venue,
performers, crowd and bloom/FXAA are rendered to an independent cached background
at up to 30 Hz and 82% linear resolution. On sustained slowdowns the venue
steps down (30 Hz / 70%, 24 Hz / 65%, 20 Hz / 58%, 15 Hz / 50%) before lane
resolution is reduced. The music clock and input judgment are unchanged.
High scene bloom remains on the venue; the foreground uses its original
materials. The performance overlay reports overall FPS, average draw work, and
actual/target venue Hz and resolution. A failed split pipeline falls back to
the full High renderer. Low, Versus and the editor do not use the split
pipeline. Actual FPS depends on the device.

**Kids High (first edition):** The same Graphics Low/High selection now
also upgrades the Kids band and all four Kids venues without replacing the
existing blob DJs, producers, audience, astronauts or instruments. Club gains
a bounded concert room, LED panels, soft beams and ceiling haze; Studio adds
warm/cool stage lighting, acoustic-room lighting and LED panels; Beach adds
textured sand, sunset glow and animated sea glints; Space adds a layered
nebula/star backdrop, planet material shading and colored rim light. The
original Kids menu band gains soft stage lights, LED wall panels and contact
shadows. Indoor haze is confined to indoor rooms. The gentler Kids
bloom/colour grade uses the shared High renderer, with separate performance
budgets and no download of the Adult models. Low restores the original
scene/materials. Kids retains its original camera and control geometry.


Two-player Versus retains the original renderer. Kids supports both Low and High in solo play.

**Speaker fit (1.1.70):** Kids Club, Studio, Beach and the start menu now use cabinet-aware driver placement. The metal surround rings, tweeters, ports and LED strips stay inside their own front panels with clear separation. Adult front/side grilles remain framed at full bass pressure, including the High menu material.
High is opt-in, locally saved and may need more GPU resources. The note positions,
input, audio clock, chart editor, scoring and achievements are unchanged by this option.
The model data is bundled locally and loaded on demand, with an original-renderer fallback
and a visible notice on failure. PWA installations fetch High graphics only when needed.
See [Graphics integration checklist](GRAPHICS-HIGH.md).

Quiet crowd effects use a separate audio bus: loading cheers/claps, failure reactions,
completion applause and a low ambient crowd loop under menu music. The UI sound option controls reactions; the menu music switch controls the background loop. A separate Crowd sound on/off and volume setting controls both. Versus does not
duplicate these effects. The new two CC0 demos include precomputed AI and Classic analyses.

All eight audience effects have been replaced with individually verified CC0 1.0 recordings. See [source and license notice](../app/src/main/assets/www/music/crowd/CROWD-AUDIO-SOURCES.txt).

**Performance:** High is the default for new installations and both Low and High can be chosen freely on the nickname screen, start screen, and in the main menu. The selected quality is saved. There is no RAM/CPU threshold, device warning or automatic downgrade for low FPS. During sustained slowness, resolution can adapt separately in the menu and game without switching graphics modes. A genuine graphics loading/rendering error still falls back safely to Low. Menus, pause and results are capped at 30 fps; gameplay and the chart editor are not.

## Maintaining the public edition

Edit `version.json` and run `python3 tools/set-version.py` to update Android, the in-game version, manifest query and PWA cache together. Run `python3 tools/check_public.py` before publishing. The same check
runs on GitHub Actions. Keep private audio/chart collections, personal
files and signing credentials out of the repo and its history.

The public project is hosted at
[github.com/quadpunk/Midibeat](https://github.com/quadpunk/Midibeat).
Do not copy the private repository's Git history or release artifacts into
the public repository.

- Neon stage: four subtle wall-mounted moving beams sweep across the ceiling.
- Hit and streak feedback uses perspective-safe side areas instead of covering notes.
- Automatic Count in for long intros: countdown ends when the first note enters the highway.

## Local Versus (two players)

Open any playable song and choose **Versus** beside Play and Extra modes. Two independent four-pad gameplay views use the same song, section, tempo, loop and audio clock. Each player selects Touch, Keyboard, Gamepad or MIDI, their own difficulty and automatic/custom chart, and can learn four individual pad mappings and calibrate timing. Two players can use the same keyboard or MIDI controller only with distinct input bindings; separate MIDI devices and gamepads are supported. Landscape is recommended on phones.

Pause, resume and restart are shared. Players have separate notes, streaks, groove, scores and challenge failure; the winner is decided by completion (a surviving player beats a failed player), then raw score. Difficulty and chart choice are not handicapped. Only player 1's results and achievements are recorded under the active nickname. The guest's settings can be reused, but guest progress is not persisted. The shared recording plays once; in Song drums mode it plays without per-player drum-stem attenuation. Samples and custom sample hits are independent. Hardware haptics and outgoing MIDI lighting are disabled in Versus to avoid conflicting feedback between the players. Solo play and Chart Studio remain separate.

## Android TV and optional TV mode in the web app

The same APK supports phone/tablet and Android TV/Google TV (Android 8 or later). It declares the TV launcher and a 320×180 banner; a touchscreen is not required. The game recognizes Android TV via the system UI mode and TV hardware features. To force the mode on a box that is not detected, open **Pads & settings → Info → TV mode → On**. The setting is also available in the web app; on browsers where TV identification is reliable, Automatic enables it. Ordinary phones, tablets and desktop browsers remain in the regular mode unless selected explicitly.

- Use the remote/gamepad D-pad to move the highlighted focus, OK/A to activate, and Back/B to return. For lists, ranges and number fields, select the field, adjust with the arrows and press OK to confirm.
- **Remote control** on the first screen maps four pads to Left/Down/Up/Right. The remote's OK or Back pauses play.
- Select Keyboard/Gamepad to learn four or eight game buttons. In TV mode, use **Learn buttons**, press the intended buttons in order, and save. Start (or Back) leaves the learning capture; Start also pauses/resumes playback. In the timing calibration, Start switches between tapping and navigation.
- Android TV uses native D-pad and gamepad key events, hat axes and digital/analog triggers; MIDI uses the existing Android MIDI bridge. The web TV mode uses browser keyboard events and Web Gamepad where implemented. Web MIDI, WebGL, audio decoding and access to local files depend on the TV browser.
- Versus supports separate controller mappings, shared playback and two four-pad playfields. TV solo and TV Versus settings are saved separately from their normal-mode equivalents and included in a MIDI-Beat backup. Songs, charts, nickname, results and achievements are still shared within the installation.
- TV-only presentation adds safe margins, prominent focus and caps the render buffer at 1280×720-equivalent resolution (with adaptive reduction for slower devices). The display itself stays fullscreen. No Chart Studio files were changed; a keyboard/mouse is recommended for chart editing.
- On Android TV, the system document picker is preferred for local songs, samples and backups; a GET_CONTENT fallback is used for imports. USB media must be exposed by the box's system/file manager. Some boxes and web browsers lack a compatible file picker. In a browser, a trusted remote/keyboard/mouse action may be required to open file selection.
- Calibrate timing on the actual TV/audio system, preferably with the TV's low-latency game mode enabled. HDMI, Bluetooth, WebView and box GPU performance vary by model. Physical TV/MIDI/gamepad verification is still required for this first TV revision.

Automated local checks: `python3 tools/check_public.py`, `node tools/test-tv.cjs`, `node tools/test-versus.cjs`, `node tools/test-nickname.cjs`, and `node tools/test-studio-autosave.cjs`.

**Camera and performer refinement (1.1.71):** The DJ backlight is placed behind the animated mesh (including the deepest arm poses). The High post-process reuses the already allocated RGBA target to soften rim highlights, reduce bloom bleed inside the opaque DJ silhouette and preserve its detail without a separate higher-resolution render or more draw calls. The Neon High gameplay and menu floors have slightly darker tints. Low/Kids keep their previous look. Shader source, animation bounds and camera geometry are regression-tested; visual GPU verification on a real device remains recommended.

**Camera framing (1.1.72):** Adult High scales the entire DJ setup (DJ/guitarist, booth, speakers and attached lights) uniformly to 85% of the prior size in view 1 and 70% in views 2–5, anchored at the original stage floor. The stage architecture, crowd, highway geometry and standard note camera do not change. The closer camera 4 also pulls back modestly and uses a wider lens, reducing apparent performer size relative to the other views. Pause stays at the upper right, above the camera selector. Auto alternates 13 seconds of the standard menu view with 9-second alternate views while menu music plays; gameplay cuts last 8–10 seconds when safe. Pause/fail/unsafe note arrivals can interrupt a cut. Low, Kids, Versus and calibration keep their existing camera behavior.

**Menu camera and CI (1.1.73):** The DJ-to-audience camera 5 is exclusive to Adult High solo gameplay. Menu Auto alternates 13 seconds in view 1 with 9-second cuts through views 2, 3 and 4 only. The saved gameplay choice 5 uses view 1 outside gameplay. CI pins all jobs to Ubuntu 24.04 for the locked Playwright 1.56.1 browser dependencies; tests and signing checks remain mandatory.

**High download progress (1.1.74):** Adult High loads approximately 9 MB on first web use (including the first launch with High selected by default). A byte-based progress bar stays visible during the download, and the High selection activates after the assets have loaded. The web loader retries stalled/invalid graphics requests using fresh cache requests; an unsuccessful load restores Low with a notice. Starting a song waits for Adult High assets instead of silently starting in Low. Native uses bundled assets, and Kids High does not load Adult assets. High cache entries must be valid script responses; graphics updates do not clear songs or saved progress.


**Camera framing and audience (1.1.76):** All three Adult High venues use a shallower balcony (30°), distinct side view (28°) and closer right-side shot (23°), with narrower 65–74° game lenses (view 1 and gameplay-only reverse view 5 are unchanged). High distant crowd planes face the active cinematic camera horizontally in the existing instanced vertex shader, retaining foot positions, size, mirroring and animation. Neon menu views 2/3 hide the obstructing front truss assembly; menu view 3 reframes the Club Blob sign on narrow portrait screens, and view 4 aims higher and moves the stage left of the menu in landscape. The measured menu layout reserves room below wrapped camera buttons for the title and panel. Geometry checks cover all Adult styles in portrait and landscape, including 390×844 and 1280×720, with unchanged lane/pad projections, plus projected sign bounds and unobstructed rays. The browser test checks title/navigation overlap and shader rendering when run in CI.

**Graphics and menu controls (1.1.77):** Settings → Graphics offers independent Low/High scene quality, three render-resolution profiles and brightness/contrast/saturation (default 100%, reset available). Standard is the exact previous render-resolution policy, including dynamic resolution and the High venue tiers. Economy starts at 72% of that pixel scale; Sharp requests supersampling on capable hardware and a full-scale initial High venue, with adaptive tiers still active. TV and Versus retain their original upper limits. Additional Sharp supersampling is bounded by the render-target dimensions and 4K pixel budget; a pre-existing Standard scale above that limit is not reduced by choosing Sharp. The current render dimensions are shown in settings. Picture adjustments apply to the game canvas rather than text/UI; they do not alter timing or chart geometry. The song screen keeps a prominent Play button directly beneath difficulty, with timing, drum mode, sample editing and recording in More options. The last-used input is highlighted on the start screen. Nickname and Backup & restore are in Settings → Info (Profile). Camera mode is a single named selector, with the original available views preserved. During solo pause, Sound & sync provides music, hit and crowd volume, plus manual per-input and visual timing corrections without moving the audio playback position. The full calibration wizard remains outside active runs; Versus has its existing separate pause behavior. All preferences are local. Tests cover legacy render-scale parity, preference bindings, unchanged pause position, existing chart/scene/input policies and whole-script startup. Real browser layout and GPU verification are included in CI; real-device performance remains to be measured.

**Name-change preview (1.1.78):** MIDI-Beat replaces the player-facing Beat Blobs name in the menus, browser/PWA, Android app, Chart Studio, export filenames, TV banner and README artwork. The instrument-highway launcher icon already contains no text and remains unchanged. The Android package ID, signing requirements, service-worker scope and cache-key prefix, application storage keys, indexed databases, nickname and achievement data, backup format, .bbchart schema and legacy MIDI-track identifier stay compatible with the earlier name. The repository was renamed to Midibeat; the earlier release remains available and new signed APKs are published under versioned tags. The Android document-export bridge accepts both old and new filename prefixes. The name-change preview was the basis for this public release.

## Versus on two devices

`windows/src/lan.rs` is the Windows program's version of the two Java files below; change the protocol in both. `LanLink.java` is the connection (sockets only, no Android classes), `LanBridge.java` finds devices with Android's service
discovery and carries messages, `lan.js` is the game's side. The page sees `window.BBLan`; without it nothing is shown.

- Order: hello → the host says yes → song (notes, section, rules, size and SHA-256 of the audio) → have / need → audio in 192 KB
  pieces, four on the way → lobby → both ready → both build their stage → the host names a start time → play.
- The start time is converted with the quickest of eight pings. After the start no clock is shared: a pause pauses both,
  and each device continues from its own position.
- Everything received is copied field by field in `readSong`. Extend that function when a message gets a new field, and raise `V` when
  old and new versions cannot play together.
- A received song has no library id, so nothing about its audio is stored. `release` in `index.html` lets go of it.
- The connection is not encrypted. Only private addresses are accepted, one guest at a time, and nothing is sent before the host says yes.
- `setBlockNetworkLoads(true)` keeps the web page itself off the network although the app now has the permission.
- With target SDK 36 or later, check Android's rules for local network access before raising it.
- Tests: `tools/test-lan.cjs` (Java sockets, received data) and `tools/test-lan-browser.cjs` (two browsers through the same Java class).
  Both take `--rust` for Android against Windows; that needs `cargo` and downloads `mdns-sd` and `base64`, so it is not in the default run.
  Android's own device discovery needs two real Android devices.
