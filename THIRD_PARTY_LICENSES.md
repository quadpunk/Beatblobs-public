# License scope

The original MIDI-Beat game code uses the root MIT license. This is not
a blanket license for every file in the distribution.

The separately licensed web assets are listed in
[app/src/main/assets/www/THIRD_PARTY_LICENSES.md](app/src/main/assets/www/THIRD_PARTY_LICENSES.md),
with their license texts alongside the material. In particular, ADTOF is
CC BY-NC-SA 4.0, the six demo recordings use CC0 1.0, and the menu soundtrack has its own notice.

The included Gradle Wrapper scripts and JAR belong to the Gradle project
and use Apache License 2.0. See [licenses/Apache-2.0.txt](licenses/Apache-2.0.txt)
and https://github.com/gradle/gradle. The JAR retains its embedded license.
The Android Gradle Plugin, AndroidX WebKit and other build dependencies
are downloaded from their respective repositories and retain their own licenses.
The Windows program's Rust libraries (`windows/Cargo.toml`) likewise; `mdns-sd` and `base64`, used for Versus on two devices, are MIT or Apache-2.0.

The optional High graphics use CC0 Quaternius Modular Men/Women meshes (see embedded original license notices). All eight bundled crowd recordings are CC0 1.0, individually verified on their original Freesound pages and processed locally. See app/src/main/assets/www/music/crowd/CROWD-AUDIO-SOURCES.txt for URLs, credits and file hashes.

## Ultra performers

`graphics/ultra-performer-*.js` and `graphics/ultra-crowd-*.js` are derived from the MakeHuman base mesh, targets, rig and mask textures by the MakeHuman Community
(https://github.com/makehumancommunity/mpfb2), released under CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/).
Clothing, hair and equipment are original MIDI-Beat work. No MPFB program code is included.
