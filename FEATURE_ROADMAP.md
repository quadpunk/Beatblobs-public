# Next generation: features (owner's plan, 2026-12-26)

**Your music. Your controller. Your concert.** A concert rhythm game with the player's own songs, real MIDI controllers, performances that follow the
music, and setlists. Gameplay, charts, scoring and timing are never changed. No cooperative mode. Solo and Versus are enough.

The owner's message ended with "Use setlists" in phase 5; the owner confirmed 2026-12-26 that nothing is missing.

| Phase | Content | Status |
|---|---|---|
| 0 | Finish High (3D): `GRAPHICS_ROADMAP.md`. Android, Android TV and older hardware first; response before looks | IN_PROGRESS |
| 1 | Synchronized lyrics and the singer's behaviour | IMPLEMENTED (M32); phones and the Android app not verified |
| 2 | Intelligent concert: own timeline about every 100 ms, analysed beforehand and cached | IMPLEMENTED (M33); phones not verified |
| 3 | MIDI light shows | IMPLEMENTED (M34); no hardware tested |
| 4 | Party Mode | IMPLEMENTED (M34); TV remote not verified |
| 5 | Custom setlists: extends Concert mode (M30) | IMPLEMENTED (M30, M33) |

**Phase 1.** Sources: lyrics embedded in the file, LRC files, LRCLIB if the player wants it (title, artist and length; never audio), local cache where
allowed, light estimate of singing without AI as the last resort. Check rights, API terms and redistribution. Overlay: **three lines low at the side,
only the middle one clear (owner, 2026-12-26, replaces one line in the middle)**, fades of 250-400 ms, hidden in instrumental parts, readable with a slight shadow, no large panels, no karaoke effects, outside the lanes and the important
information, adapted to portrait, landscape, TV and Versus (one shared), saved On/Off, independent of graphics quality, never takes touches.
Singer: microphone up shortly before singing, stays up in short pauses, down in longer instrumental parts, natural movement there. A lyric time is
not an exact end: estimate the length and smooth. Works also when the text is hidden.
Built: `lyrics.js` (reading, matching, `plan`/`at`), `songLyrics` and `lyricPaint` in `index.html`, `searchLyrics` in `MainActivity.java`. Lyrics from a
search are not included in backups: LRCLIB's program is MIT, but the words belong to their authors. The estimate without AI is the older drum-based
guess (`V.band`); a better one comes with phase 2.

**Phase 2.** Bass, middle, treble, loudness, intensity, quiet parts, spectral flux, build-ups, drops, drum events, singing if known. Drives light, lasers,
fog, pyrotechnics, performers' energy, automatic camera, drummer, DJ, microphone and mouth. **The audience stays as it is and is not driven by this
analysis (owner, 2026-12-26).** Do not claim that guitar, bass or singing is transcribed; instruments without exact information play believably.
Built in M33 (`timeline.js`): quiet parts, build-ups and drops found on the song page and kept with the song. Moving lights gather in a build-up and open on
the drop, cold fog (Neon, Ibiza) and taller flames (Metal), dimmer light in quiet parts, the automatic camera, DJ and singer follow, the DJ jumps and winds
one arm (owner's wish), and the Metal drummer plays the drums heard in the song. High (3D) only; without a measurement the stage listens live as before.

**Phase 3.** Intro, outro, countdown, colours that follow the music, streak waves, decoration on unused pads, own winner animation per player in Versus,
optional sync with the stage light, adjustable strength. Lights for notes always come first. Keep profiles and mappings, avoid needless MIDI traffic.
Built in M34: `midi/pad-show.js` (pictures) and `showState`/`vsWinner` in `midi/devices.js`; the game says what is happening in `padShowState`. Off, Calm (default) or Full.

**Phase 4.** Several player profiles, rotation, own difficulty each, session leaderboard, setlists, family-friendly settings, remote and gamepad. Uses
the existing Solo and Versus.
Built in M34 on top of Concert mode (`cleanParty`, `rota`, `standings` in `concert.js`): two to eight players take turns at one controller.

**Phase 5.** Create, name, edit, duplicate and delete setlists; several own songs; reorder and remove; several saved lists; scene per song; DJ or band;
difficulty per song or shared; optional automatic scenes. No concert editor, character editor or light editor.
Built in M30; copying a list, one level for the whole list and automatic stages in M33.
