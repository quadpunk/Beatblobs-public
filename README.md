![Beat Blobs — your music, your drums.](docs/images/banner.png)

# Beat Blobs

**Turn your own music into a rhythm game.** Play drum parts to your favourite
songs, build streaks and chase a high score with a touchscreen, computer
keyboard or connected MIDI controller.

Beat Blobs is available as an Android app and a browser/PWA game. This public
source edition is based on version **1.1.17** and contains no third-party
commercial song chart collections.

[Play in your browser](#run-the-web-version) ·
[Build for Android](#build-android) ·
[Game features](#game-features) ·
[Licensing](#licensing)

## Two ways to play

| Adult | Kids |
| :---: | :---: |
| ![Adult neon DJ stage with four touch pads](docs/images/adult-gameplay.png) | ![Kids disco stage with colourful dancing Blobs](docs/images/kids-gameplay.png) |
| Neon lights, a BPM-reactive DJ and speakers. | A colourful disco with animated characters. |

*Gameplay previews rendered from the current game scene; the HUD was reconstructed
for these stills.*

## Game features

- **Your music:** import local songs, analyse drum parts with the classic detector
  or optional ADTOF AI, import MIDI drum tracks and chart files, or record your
  own notes.
- **Your controls:** four or eight pads, touchscreen play, assignable keyboard
  keys or MIDI controls.
- **Your timing:** choose On Line or On Touch, adjust note speed and calibrate
  input timing.
- **Your difficulty:** Easy, Medium, Hard and Expert, with Practice and Challenge
  modes. Change difficulty before playing or from the pause menu.
- **Your sounds:** play the song's drums, use built-in drum samples or load
  your own samples.
- **Rhythm and feedback:** scores, multipliers, streak effects and haptics
  on supported platforms.
- **Ready to play:** Short Demo, Long Demo (the original song *Beat my guitar*)
  and practice tracks.
- **Languages:** English and Swedish, with local storage of songs and settings.

## Getting started

1. Open Beat Blobs and select a demo, or import your own audio file.
2. Select your visual style, controls, difficulty and timing target.
3. Start the song and hit the corresponding pads as the notes reach the target.
4. Keep your streak alive and improve your score.

## Run the web version

The canonical web source is `app/src/main/assets/www/`. No npm
installation or web backend is required.

From this repository root, run:

```sh
python3 -m http.server 8000 --directory app/src/main/assets/www
```

Open <http://localhost:8000/>. On Windows, use `py -m http.server`
with the same arguments if that is how Python is installed. For a live
site, upload the contents of that directory to an HTTPS static web host
or configure a GitHub Pages deployment to publish that directory.
Web MIDI, vibration and PWA installation depend on the browser and device.
Do not open the HTML via `file://`.

## Build Android

Install Android Studio with JDK 17 and Android SDK 34. Open this repository
root as a Gradle project and let the sync finish.

Build a debug APK from Android Studio or use:

```sh
./gradlew assembleDebug
```

On Windows use `gradlew.bat assembleDebug`. The output is in
`app/build/outputs/apk/debug/`. The GitHub Actions workflow also builds
the installable debug APK on pushes; retrieve it from the Actions artifact.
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
| Original *Beat my guitar* recording | [Bundled demo only; other rights reserved](app/src/main/assets/www/demos/DEMO-MUSIC-LICENSE.txt) |
| Third-party graphics library, font and groove patterns | [Individual licenses and attribution](THIRD_PARTY_LICENSES.md) |

For a commercial or entirely unrestricted distribution, remove or replace
the separately licensed ADTOF component and restricted demo, and obtain
any necessary permissions. The ADTOF component lives in
`app/src/main/assets/www/adtof/`. To build without it, remove that
directory and its script tag from `index.html`. The classic engine will
be selected automatically, and the offline cache treats ADTOF as optional.
The Long Demo requires separate permission for uses beyond the bundled-demo
terms; no permission to reuse it as a standalone song is granted.

## Maintaining the public edition

Run `python3 tools/check_public.py` before publishing. The same check
runs on GitHub Actions. Keep private audio/chart collections, personal
files and signing credentials out of the repo and its history.

This archive is a clean source snapshot with no Git history. Create a new
repository, add these files, and commit them as the first revision. Do not
copy over the old private repository's .git directory or release artifacts.
