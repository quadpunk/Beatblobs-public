![Beat Blobs — your music, your drums.](docs/images/banner.png)

# Beat Blobs

**Turn your own music into a rhythm game.** Play drum parts to your favourite
songs, build streaks and chase a high score with a touchscreen, computer
keyboard or connected MIDI controller.

Beat Blobs is available as an Android app and a browser/PWA game. This public
source edition is based on version **1.1.36** and contains no third-party
commercial song chart collections.

## [▶ Play Beat Blobs online](https://quadpunk.github.io/Beatblobs-public/)

Play directly in your browser, without downloading an APK or creating an
account. On supported browsers, Beat Blobs can also be installed as a PWA.

[Source on GitHub](https://github.com/quadpunk/Beatblobs-public) ·
**[Download Android APK](https://github.com/quadpunk/Beatblobs-public/releases/tag/Beatblobs)** ·
[Android builds (CI)](https://github.com/quadpunk/Beatblobs-public/actions) ·
[Run locally](#run-the-web-version) ·
[Game features](#game-features) ·
[Licensing](#licensing)

## Two ways to play

| Adult | Kids |
| :---: | :---: |
| ![Adult neon DJ stage with four touch pads](docs/images/adult-gameplay.png) | ![Kids disco stage with colourful dancing Blobs](docs/images/kids-gameplay.png) |
| Neon, Ibiza and Metal environments, a BPM-reactive DJ and speakers. | A colourful disco with animated characters. |

*Gameplay previews rendered from the current game scene; the HUD was reconstructed
for these stills.*

## Game features

- **Your music:** import local songs, analyse drum parts with the classic detector
  or optional ADTOF AI, import MIDI drum tracks and chart files, or record your
  own notes.
- **Your controls:** four or eight pads, touchscreen play, assignable keyboard
  keys or MIDI controls.
- **Your timing:** choose On Line or On Pads, adjust note speed and calibrate
  input timing.
- **Your difficulty:** Easy, Medium, Hard and Expert, with Practice and Challenge
  modes. Change difficulty before playing or from the pause menu.
- **Your sounds:** play the song's drums, use built-in drum samples or load
  your own samples.
- **Rhythm and feedback:** scores, multipliers, streak effects and haptics
  on supported platforms. The Groove boost countdown pauses through gaps
  without playable notes.
- **Ready to play:** Demo menu: Short Demo and four tracks by Tricks & Traps (Glory Days, Flying Temple, Vessel of Eternity and Starting Over)
  and practice tracks. New installations default to the song's drums, On Pads
  timing and a metronome for practice tracks; saved selections are respected.
- **Local high scores & timing analytics:** personal records for full songs,
  filtered by difficulty, pads, game mode and chart type. See recent runs,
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
  feedback, Blind Mode hides notes shortly before the hit target, No Fail
  uses the existing Practice rules, and Humanize varies runtime note targets
  by up to 12 ms without altering the audio or saved chart. Extra training
  results have their own records rather than standard records. Hold Notes (experimental) adds
  sustained notes in clear gaps: press at the head and keep the pad down
  until the tail reaches the target. MIDI pads must send Note Off on release;
  MIDI feedback is disabled in this mode to avoid echoed release messages.
  Quick Notes increases visual scroll speed by 50% without changing hit timing.
  Extra modes add 10% or 20% to scores; the No Fail extra mode subtracts 20%.
  Full-song records are tracked separately for each extra mode.
- **MIDI permission:** requested only after choosing MIDI controls or MIDI
  calibration, not during startup or touchscreen/keyboard play.
- **Challenge warnings:** visual grayscale when the crowd meter falls to 25%, with color restored at 40%. A failed song ends with a short vinyl-style slowdown, animated crowd message and automatic audio cleanup. Practice and No Fail are unaffected.
- **Live audience:** Neon, Ibiza and Metal feature a dense, opaque crowd whose beat-synced movement progressively follows the groove meter. EQ bars sit along the raised highway edges. Kids scenes are unchanged.
- **Adult scenery:** Metal features guitar mounts, pentagram medallions and flickering wall torches; Ibiza has distant islands and boats silhouetted against the sunset horizon.
- **Performance:** Adult audience animations use prewarmed sprite atlases (no per-frame texture uploads), batched wall ornaments, and a graphics-only adaptive render scale after sustained slow frames. Input judgment and song time are unchanged.
- **Adult notes:** low-profile colored tokens with a small gray cap, matching open-ring pads, subtle beat lines, and consistent four/eight-lane colors. Chest-height Adult catwalk with full-body spectator clearance; Ibiza has a denser audience with forward/backward caps in its prewarmed crowd atlases.
- **Menu soundtrack:** the supplied FutureAmbient_3 MP3 plays in a continuous loop across the menus and fades out for gameplay or calibration.
- **Fretboard icon:** four color-coded notes and pads on the game highway, shared by browser tabs, installed web apps and Android launchers.
- **Keyboard mappings:** saving the wizard activates its selected pad count. Unless configured independently, four-pad play uses the first four learned eight-pad keys. Physical keys always control their displayed lane.
- **Adult crowd:** about 25% dance gently from the start, with more people joining as the groove meter rises.
- **Responsive menus:** landscape start and main menus use columns, song and settings use tabs, and primary controls fit without scrolling the whole panel. Only item collections such as song lists and statistics have their own bounded scroll area.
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

Open <http://localhost:8000/>. On Windows, use `py -m http.server`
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
**Settings → Pages**. This publishes only the browser game, not the Android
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
the installable debug APK on pushes; retrieve it from the
[Actions tab](https://github.com/quadpunk/Beatblobs-public/actions).
Production release signing and distribution are the publisher's responsibility;
no signing key is included.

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
