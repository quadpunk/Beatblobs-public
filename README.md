![Beat Blobs — your music, your drums.](docs/images/banner.png)

# Beat Blobs

**Turn your own music into a rhythm game.** Play drum parts to your favourite
songs, build streaks and chase a high score with a touchscreen, computer
keyboard, a gamepad mapped to keyboard keys, or connected MIDI controller.

Beat Blobs is available as an Android app and a browser/PWA game. This public
source edition is based on version **1.1.55** and contains no third-party
commercial song chart collections.

## [▶ Play Beat Blobs online](https://quadpunk.github.io/Beatblobs-public/)

Play directly in your browser, without downloading an APK or creating an
account. On supported browsers, Beat Blobs can also be installed as a PWA.

## [Open Beat Blobs Chart Studio](https://quadpunk.github.io/Beatblobs-public/editor.html)

A separate, full-size desktop editor with local AI drum analysis, chart import,
editing and export. Open Chart Studio directly beside the language selector in the game and use Back to game to return. No game session or account required.

[Source on GitHub](https://github.com/quadpunk/Beatblobs-public) ·
**[Download Android APK](https://github.com/quadpunk/Beatblobs-public/releases/tag/Beatblobs)** ·
[Android builds (CI)](https://github.com/quadpunk/Beatblobs-public/actions) ·
[Run locally](#run-the-web-version) ·
[Game features](#game-features) ·
[Chart editor](#chart-editor) ·
[Share charts](#share-charts) ·
[Licensing](#licensing)

## Environments

### Adult

| Neon | Ibiza | Metal |
| :---: | :---: | :---: |
| ![Neon DJ stage with a raised catwalk, crowd and eight pads](docs/images/adult-gameplay.png) | ![Ibiza sunset festival with palm trees, boats and four pads](docs/images/ibiza-gameplay.png) | ![Metal stage with guitars, torches, pentagrams and eight pads](docs/images/metal-gameplay.png) |
| The original neon nightclub. | A sunset beach party. | A heavy metal-inspired stage. |

### Kids

| Club | Beach |
| :---: | :---: |
| ![Club Blob with a colourful audience on either side of the eight-pad catwalk](docs/images/kids-gameplay.png) | ![Kids beach stage with Blobs watching the four-pad catwalk](docs/images/kids-beach-gameplay.png) |

*Offline scene previews rendered from v1.1.42 using the actual game geometry and
a generated demo chart. In-game HUD overlays are not included.*

## Chart editor

![Desktop chart editor showing the note grid, transport, timing and section tools](docs/images/chart-editor-desktop.png)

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

![Overview of the note grid at 12.5 bars, with absolute 0:10, 0:20 and 0:30 time labels](docs/images/chart-editor-time-ruler.png)

![Chart editor on a phone in portrait and landscape, showing the touch-friendly layout](docs/images/chart-editor-mobile.png)

*Editor previews (v1.1.44) illustrate the desktop and mobile layouts with the game's actual
rendered note grid; the surrounding interface is reconstructed for these images.*

## Chart Studio (desktop)

Open [Chart Studio](https://quadpunk.github.io/Beatblobs-public/editor.html) directly.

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
  In Beat Blobs, import the file for a matching song and choose **My notes**;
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
- Export .bbchart or MIDI to use in Beat Blobs or share with another player.
  Save a local draft if desired; the draft contains note data, not the audio.

For developers: the Studio core is generated from the same analysis and chart
editor code as the game. After editing those functions in index.html, run
`python3 tools/sync-studio.py` and `python3 tools/sync-studio.py --check`.

## Share charts

1. **Export:** open a song's **Notes → Open chart editor**, then choose
   **Export .bbchart** (recommended for Beat Blobs) or **Export MIDI**.
2. **Import:** on the receiving device, open the same version of the recording
   and finish its analysis. In **Notes**, select **Import chart (Beat Blobs,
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
- **Ready to play:** Demo menu: Short Demo and four tracks by Tricks & Traps (Glory Days, Flying Temple, Vessel of Eternity and Starting Over)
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
- **Menu soundtrack:** the supplied FutureAmbient_3 MP3 plays in a continuous loop across the menus and fades out for gameplay or calibration. Android attempts playback at startup;
  browsers that block autoplay start the loop after the first permitted interaction. Speakers also pulse to the measured bass attacks of the menu music; the Neon / Kids menu wall features a changing localized message.
- **Fretboard icon:** four color-coded notes and pads on the game highway, shared by browser tabs, installed web apps and Android launchers.
- **Keyboard mappings:** saving the wizard activates its selected pad count. Unless configured independently, four-pad play uses the first four learned eight-pad keys. Physical keys always control their displayed lane.
- **Adult crowd:** about 25% dance gently from the start, with more people joining as the groove meter rises.
- **Responsive menus:** landscape start and main menus use columns, song and settings use tabs, and primary controls fit without scrolling the whole panel. Return buttons stay in the lower-right corner. Only item collections such as song lists and statistics have their own bounded scroll area.
- **Adult themes:** Neon (default), Ibiza (sunset beach party and palms), and Metal (industrial rock stage with guitars and road cases). Select on the first screen or in Settings. Adult is preselected for new installs; existing style choices are preserved. Themes only change the visual environment.
- **Languages:** English and Swedish, with a language switch on both the first screen and main menu. Use Back from the main menu to return to the Kids/Adult selector without remapping your controls.

## Getting started

1. Open Beat Blobs and select a demo, or import your own audio file.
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
current settings. The file is processed locally; Beat Blobs does not upload it.
If you deliberately choose a cloud-backed file location, that provider manages
the file. Keep a copy and verify it before uninstalling. Very large backups may
be limited by browser memory or free disk space.

## Run the web version

### Play online

Open [quadpunk.github.io/Beatblobs-public](https://quadpunk.github.io/Beatblobs-public/).
The GitHub Pages link becomes available once the Pages deployment has succeeded.
Web MIDI, vibration and PWA installation depend on the browser and device.

### Run locally

**Android:** [Download the APK from the Beatblobs release](https://github.com/quadpunk/Beatblobs-public/releases/tag/Beatblobs) once it has been published, and install it on your Android device.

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

### Host your own fork with GitHub Pages

The game is a static HTML, CSS and JavaScript application. No server or npm
build is needed.

1. Fork the [public repository](https://github.com/quadpunk/Beatblobs-public).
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

Prefer a ready-to-install app? Find the APK on the [Beatblobs release page](https://github.com/quadpunk/Beatblobs-public/releases/tag/Beatblobs) once it has been uploaded.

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
configured. Download the `BeatBlobs-Public-release` artifact from the
[Actions tab](https://github.com/quadpunk/Beatblobs-public/actions).

**Publisher:** [One-time Android signing setup](docs/ANDROID-SIGNING.md)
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

The original game code is [MIT-licensed](LICENSE). Other components retain
their own terms. This is a mixed-license distribution, **not an
unrestricted MIT license for the entire game and all media**:

| Component | Terms |
| --- | --- |
| Original game code | [MIT](LICENSE) |
| ADTOF model and separate adapter | [CC BY-NC-SA 4.0](app/src/main/assets/www/adtof/LICENSE-ADTOF.txt), noncommercial |
| Four Tricks & Traps demo recordings | [CC0 1.0 (Public Domain)](app/src/main/assets/www/demos/DEMO-MUSIC-LICENSE.txt) |
| FutureAmbient_3 menu soundtrack | [Bundled soundtrack; other rights reserved](app/src/main/assets/www/music/MENU-MUSIC-LICENSE.txt) |
| Third-party graphics library, font and groove patterns | [Individual licenses and attribution](THIRD_PARTY_LICENSES.md) |

For a commercial or entirely unrestricted distribution, remove or replace
the separately licensed ADTOF component and restricted music, and obtain
any necessary permissions. The ADTOF component lives in
`app/src/main/assets/www/adtof/`. To build without it, remove that
directory and its script tag from `index.html`. The classic engine will
be selected automatically, and the offline cache treats ADTOF as optional.
The four recorded demos are from [Free Rhythm Game Music Pack 1](https://opengameart.org/content/free-rhythm-game-music-pack-1), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## Maintaining the public edition

Run `python3 tools/check_public.py` before publishing. The same check
runs on GitHub Actions. Keep private audio/chart collections, personal
files and signing credentials out of the repo and its history.

The public project is hosted at
[github.com/quadpunk/Beatblobs-public](https://github.com/quadpunk/Beatblobs-public).
Do not copy the private repository's Git history or release artifacts into
the public repository.

- Neon stage: four subtle wall-mounted moving beams sweep across the ceiling.
- Hit and streak feedback uses perspective-safe side areas instead of covering notes.
- Automatic Count in for long intros: countdown ends when the first note enters the highway.
