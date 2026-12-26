# Graphics tests

## M46: menus on a small phone (2026-12-26, software Chromium)

- New `test-menu-small-browser`: every menu and tab at 320x568, 360x640 and 640x360. No text under 8.7 px (it was down to 3.6), and the last button can always be reached. The goal in MENU-04 was 10 px; labels of tabs are 9 to 10.

## M45: lyrics by themselves, scene in the main menu (2026-12-26, software WebGL)

- `test-lyrics-browser`: found during the building of the song and saved, off means no questions, no connection, nothing found and not asked again, names without meaning are not sent, removed by hand stays removed; scene and artist changed in the main menu with High, Simplified and Kids. The service is replaced by the test; one real search was made by hand.
- Not tested: the Android app, whose own search is unchanged.

## M44: a tank top for the Metal singer (2026-12-26, software WebGL)

- Seen from eight sides in all four looks: no gap at the neckline, nothing through the cloth, prints whole.
- Run: base suite, performers, footing, stage, moments, motion, and the Ultra, venues, clearance and startup browser tests.

## M43: floor monitors (2026-12-26, software WebGL)

- `test-ultra-footing` now measures every shoe against the monitors for a whole song part, with both singers: at most 12 mm into the surface on the way up or down, resting within 22 mm (measured 0 to 4 mm), knee bent, and all three in front do it.
- Run: base suite, stage, moments, motion, hands, and the Ultra, venues, clearance and startup browser tests.

## M42: room for the band (2026-12-26, software WebGL)

- New `test-ultra-clearance-browser`: measures in a running song that no part of the metal hall is within the space where the singer and the guitarists lean and jump. It names the four lamp frame parts on M41's code and passes now.
- The winding arm (`wind`) is the one move of the plan in which the striking hand leaves the strings; two beats later it must be back. `test-ultra-moments` found a hand that snapped when one gesture followed another, now corrected.
- Light on the performers: 1.24 on the beat, 0.74 between (68 % apart), within the same limit against flashing as before.
- Run: base suite, Ultra, venues, startup, clearance, neon room, recovery, versus, menu music and concert browser tests. After the light change: base suite, moments and Ultra again.
- The DJ seen in the club in three outfits, and from all sides in the preview. Skin under the cloth is left out of the model, so none can show through.

## M41: mosh pits and horns (2026-12-26, software WebGL)

- `test-ultra-crowd`: pits only in Metal and only at high groove; steps and turns stay small, runners keep apart, feet follow the sloping floor, nobody gets near the fence, everybody returns. The streak test counts `horns` as a cheer in Metal.
- `preview-crowd.cjs` read the vertex numbers wrongly since they became four values and showed torn bodies; corrected (the game itself was never affected).
- Seen in the game from the Standard and Near stage cameras and from above.

## M40: three stage moves (2026-12-26, software WebGL)

- `test-ultra-stage`, `-footing`, `-moments`, `-motion`: in the windmill the hand goes over the head and is on the strings on every second beat; in all other moves it never leaves them. In a jump only sideways movement of the hips is measured, because a jump is quick by nature. All three moves are played.
- Run on the final code: the base suite and the Ultra, venues, startup, Studio and update browser tests. The other browser tests were run on M39; only the band's movements changed since.

## M39: the male singer, eyes, pulse, feet and grip (2026-12-26, software WebGL)

- `tools/test-ultra-footing.cjs`: 32 bars by both bands. The soles stay within 0.1 mm of the floor when nobody jumps (before: up to 48 mm above it), feet never jump from place to place, the wrist of the fretting hand is below and behind the neck and the fingertip on the strings, all new poses are played, no shadow on a face. The striking thumb is on the strings and the fingers below it, the drummer's sticks leave the hands by the thumb, and the glasses fit both singers and come up in about half of 400 draws.
- `tools/test-ultra-moments.cjs`: the light on the performers swells 1.3 to 1.8 times on the beat, never in steps, and is steady without music. Both singers leave the floor and wind the arm on the drop, and the microphone follows the one who sings.
- `tools/test-ultra-stage.cjs`, `-motion`, `-hands`: run with both singers.
- `tools/test-ultra-venues.cjs`: the three choices in Metal, one download each, stored so that an older version still reads them.
- `test-midi-led-profiles.cjs` failed once while three suites ran at the same time and passed three times out of three alone; nothing it tests was changed.
- All 25 runs (base suite and browser tests) pass on the final code.
- Seen: eyes open, half closed and closed, near and at stage distance; the shirts; the poses; the microphone from two sides. Not measured on a physical GPU.

## M37: the Neon room, the logo and the laptop (2026-12-26, software WebGL)

- `tools/test-neon-room-browser.cjs`: a real game in cameras 1 to 4 with four lanes. The old balconies are hidden, no laser line touches the lanes on the screen (room and lanes are measured with their own cameras), lasers only after a drop, off with Streak lightning off and with reduced motion, and the old balconies come back when High fails.
- The balconies, bars and doors are 652 parts in 3 draws (11,600 triangles) instead of the 7 draws of the old balconies. Lasers and low smoke are one draw each.
- `tools/test-ultra-hands.cjs`: the DJs' fingers land on the laptop's keys and stay inside its edges at 80, 124 and 174 beats a minute.
- All 25 browser runs and the base suite. `test-menu-music-browser.cjs` timed out once waiting for the tune while three suites ran at the same time, and passed the two runs after that. After the menu beat was corrected, the base suite, menu music, startup, Ultra, venues, Kids club, studio and update were run again on the final code.
- M38 runs on the final code: base suite, Ultra, Neon room, venues, startup, hands, moments, stage, performers and crowd.
- M38, `tools/test-dj-face.cjs`: one minute of work by each DJ. The head bends 10-11 degrees on average and 19 at most, there are 8 looks at the audience and 16-17 blinks, and the lids follow the eyes. `tools/preview-face.cjs` draws a performer's face from the front, 45 degrees and the side in neutral and concert light; `docs/ultra/dj-face-before-after.jpg` was made with it (above: before, below: after; software WebGL).
- `tools/test-menu-beat.cjs`: the menu beat never slows down, nor where the tune starts again. The tempo, 100, was measured on the sound file.
- `tools/test-logo.cjs`: the logo keeps the name for screen readers, needs no font, is stored for offline use, and every icon has its right size. Seen in Neon, Ibiza, Metal and Kids, upright and sideways phone, and in Chart Studio on a computer and a phone. The Android and Windows icons are not seen on a device.
- Seen in Neon cameras 1 to 4 and Metal cameras 1 and 4. The lasers were seen with the drop held still, not in a playing song. Not measured on a physical GPU, and eight lanes were not measured for the lasers.

## M36: the percussionist (2026-12-26, software WebGL)

- `tools/test-ultra-percussion.cjs`: every stroke at 90, 124 and 150 beats a minute has the middle finger within 12 mm of a skin on the beat (measured 9 mm, the thickness of a finger), no finger goes through a skin, the drums of the song are played by the right hands, a build-up is a roll, quiet parts have claps, and the hands rest on the skins without music.
- `tools/test-percussion-browser.cjs`: she stands and moves beside the DJ in a real game; without her file the DJ plays alone.
- Seen from the standard and the near camera. Not measured: what she costs on a real phone (33,700 triangles in the phone version, fewer at a distance).

## M35: lanes and notes (2026-12-26, software WebGL)

- `tools/test-lane-look-browser.cjs`: the real game in High (both timing views) and Simplified: the bar of a held note is as long as it is held, bombs have spikes, notes keep their size and speed, Simplified keeps its look.
- `tools/test-ultra-lane.cjs`, `tools/test-ultra-metal.cjs`: outline, one material per lane, glass; lamps at most once in four beats, dark in calm music.
- The lane picture on the phone profile: 10.5 ms after, 12.6 ms before, 84 and 85 draws. One run each in software, so only: not more expensive. Not measured on a physical GPU.
- `tools/test-studio-browser.cjs`: a note taken out of a bar in Glory Days, the similar bars found, copied to one and to all, and undone step by step.
- Seen in Neon and Metal, four and eight lanes, accessible palette, cameras 1 and 4.

## M34: pad light show and Party mode (2026-12-26, software WebGL, no MIDI hardware)

- `tools/test-pad-show.cjs`: all 26 lamp profiles with a pretended port. No message to a lane while a song is played, at most ten (Calm) or twenty (Full) messages every tenth of a second, a hit goes out at once, everything as before
  afterwards. 22 profiles have pads left for a show; LPD8 mk2, MiniLab 3 and the two Launch Controls do not and only show the parts before and after a song.
- `tools/test-pad-show-browser.cjs`: the real game with a pretended Launchpad X: intro, music (about 30 messages a second in Calm), off, pause.
- `tools/test-party-browser.cjs`: two players, own levels, family stages, table, results under each name, the own profile and settings given back.
- `tools/test-help-search.cjs`: 28 ordinary questions, some misspelt, must give the right answer first in Swedish or English, and every question must find itself. Seen at phone size.
- First drop: shader programs built during a song, counted in the real game across a real drop. Before: one in Neon at the drop itself. After: none in Neon or Metal once the song has started. Real time saved not measured on a physical GPU.
- All browser suites. `test-update-browser.cjs` timed out once while four browsers ran at the same time, and passed twice when run again. Startup, Ultra, venues, update, party and pad show, and the base suite, were run on the final code;
  the others on the code before the new help and the prepared fog and flames.

## M33: song timeline and stage (2026-12-26, software WebGL)

- `tools/test-timeline.cjs`: a made-up song with a known quiet part, build-up and drop; the drop is found within 0.35 s, also at another sample rate and in stereo. Nothing is invented in an even or silent song. Hands of the drummer never faster than allowed.
- The six bundled demos: 112-281 ms of work for 132-341 s of music in Node on this machine. Not measured on a phone.
- `tools/test-ultra-moments.cjs`: the jump leaves the floor and lands, the arm goes round once a beat, no jerks; lamps gather and open.
- Seen in the real game at a real drop (Vessel of Eternity, 4:28) in Neon, Ibiza and Metal at a high level: lights, fog, flames, jump. Not seen on a physical GPU, phone or TV.
- `tools/test-concert.cjs`, `tools/test-concert-browser.cjs`: copy, shared level, automatic stages.

## M32: lyrics and faces (2026-12-26, software WebGL)

- `tools/test-lyrics.cjs`: LRC, tags in MP3, FLAC, Ogg and MP4, damaged files, matching, three lines without jumps, the singer. Pass.
- `tools/test-lyrics-browser.cjs`: LRC file with the song, search with a made-up LRCLIB answer, saved, five screens beside the lanes, takes no touches, pauses, setting, Versus both ways, High cameras 1 and 3. Pass.
- `tools/test-menu-music-browser.cjs`: also a slow and a twice failing Metal tune. Pass.
- Faces compared before and after in the real menu at about 50 pixels: band, Neon, Ibiza.
- All browser suites in `run-tests.cjs --browser`. One failure, `test-studio-browser.cjs`: the lyrics buttons had followed the shared code into Chart Studio and stopped it. Moved out, and the suite passes again. The base suite was run on the final code.
- Live answer from lrclib.net (2026-12-26, one search, outside the game page): open to web pages (CORS `*`), 15 of 15 synchronized answers read and matched by `lyrics.js`, wrong length refused. Its documentation page gave no terms that could be read by script.
- Not verified: the Android pass-through (not compiled), phone, TV, real graphics chip.

## Results for M30 Concert mode and Chart Studio (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 19 suites (the 17 of M29, the Studio test and the concert test) | Pass. The results and helper checks first failed on mistakes in the new help text; corrected and run again |
| `test-concert-browser.cjs` (new): two audio files added at once and analysed ahead, order, stage and level per song, played in a row without a press, own scores, total, the player's settings unchanged in storage and on screen, left from the pause menu, setlist kept after a restart, phone width | Pass |
| `test-concert.cjs` (new): damaged stored data, order, random stage in the right world, when a total counts as a record | Pass |
| `test-studio-browser.cjs` (new): tabs, waveform, level sizes in Glory Days (classic engine: Expert 940, Hard 780, before 940; AI engine: 1413 and 891, unchanged), uncertain notes (143 of 1413) with next, approve, remove and undo, play test from the cursor and back twice, nothing stored by the test, version, phone width | Pass |
| `test-ultra-moments.cjs`: the stronger light on performers first broke the limit against flashes; the light now moves more slowly, the limit is unchanged | Pass |
| Viewed: Studio on desktop and phone, play test, five concert views, a concert in High from Metal to Ibiza, main menu in eight sizes and styles, performers in four lights per stage | Viewed |
| Concerts with long real songs on a phone, analysis time and memory there; pads in the play test; a listener's opinion of the new Hard charts | Not done |

## Results for M29 menus, light, faces, updates (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 17 suites (the 15 of M28, the update test and the play rules test) | Pass (the Wi-Fi test failed once: its helper program got a message after the test had closed it; the helper now allows that, and two later full runs passed) |
| `test-update-browser.cjs` (new): version A visited and saved, then version B at the same address with long browser caching: every script and performer new, one extra load of an untouched start screen, none after a touch | Pass |
| `test-ultra-moments.cjs` (extended): singer silent in the menu but with horns, raised hand and headbang; stage light shifts without flashes and keeps its total | Pass |
| `test-ultra-browser.cjs` (changed on the owner's order): the same menus and placements in 2D and 3D; Kids has its own letters; the song view of Simplified is untouched | Pass |
| `test-play-rules-browser.cjs` (new): stray presses and what is forgiven, Adult and Kids; groove meter in the same place; hit effect in both; automatic camera chosen mid-song | Pass |
| `test-ultra.cjs` (changed on the owner's order): low start, climbing on made-up devices with and without a chip timer, one failed trial at most in four songs, levels per scene, damaged saved data | Pass |
| `test-graphics-integrated.cjs` (extended): automatic camera visits every view in a song without events; the older rules for events unchanged | Pass |
| Viewed: audience on the ground in Ibiza, Metal and Neon from the side; Kids and Adult song view, desktop and portrait | Viewed |
| `capture-menus.cjs`: Simplified and Kids, 12 screens in desktop, portrait, landscape, small phone, tablet and TV, no layout faults; viewed | Pass |
| Viewed: menus with DJ and band in all three venues at four moments, close-ups of four performers in different light | Viewed |
| A phone, TV or real GPU; the detail level on the owner's PC | Not done |

## Results for M28 performance log (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 15 suites (the 14 of M25 and the new browser test) | Pass |
| `test-perf-log.cjs` (new): right shares and percentiles, pauses left out, interrupted session kept, size bounded | Pass |
| `test-perf-log-browser.cjs` (new): switched on in the settings, one song logged, file exported, kept after a reload, no name or song in it | Pass |
| Saving the file in the Android app (new file type in `BackupBridge.java`), the Windows program, graphics-chip time on a real GPU | Not done |

## Results for M27 auto camera and salutes (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 14 suites, as for M25 | Pass |
| Viewed: automatic camera before and during a lift in Neon and Metal, camera 2 in Neon | Viewed |
| The salute at fifty in a row seen in play, a phone, TV or real GPU | Not done |

## Results for M26 equaliser, moments, vignette (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 14 suites, as for M25 | Pass |
| `test-ultra-moments.cjs` (new): bass left and treble right on the wall, quiet and lift found, every moment played, claps meet on the beat, hands never jump, back at the instruments when the song lifts | Pass |
| Viewed: the wall's equalisers in Neon with the demo song, 16 poses of DJs and band, vignette in all three Adult venues, the Metal star from four cameras | Viewed |
| Quiet/loud limits against the owner's own songs, a phone, TV or real GPU | Not done |

## Results for M25 faces, outfits, Kids hosts, input clock (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| All 14 suites: `run-tests.cjs`, results, Kids (club, beach), Ultra, camera fade, startup, MIDI guide, two devices, Versus, venues, recovery, menu music, input after pause | Pass |
| `test-input-pause-browser.cjs` (new): six real key presses before and after a pause, with the event clock .3 s and 5 s off and with a menu that kept the focus | Pass; the old version hits 0 of 6 at .3 s |
| A real pause of 620 s in the old version, Chromium on Linux | 6 of 6 before and after: the fault did not appear by itself here, so the cause on the owner's Windows computer is likely, not proven |
| `test-menu-music-browser.cjs` (new): Metal changes to the rock loop and back, exact length, no jump at the seam, Kids scenery choice | Pass |
| `test-ultra-stage.cjs`: eight expressions, one face picture each, four outfits, garments marked | Pass |
| Viewed: faces from two sides, nine expressions of the band, four outfits of all seven, Metal and Neon in play, Kids host moves | Viewed |
| The menu loop by ear, a long pause on Windows, a phone, TV or real GPU | Not done |

## Cameras after M21 (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-camera-fade-browser` | Pass |
| Viewed: camera 2 in three venues; new cameras 3 and 4 in three venues (1280x720), Neon at 844x390, camera 3 at 390x844; eight pads in Metal with all six cameras and in Neon with cameras 1, 4 and 6 on a phone, upright and sideways | Viewed |

## Results for M21 Versus and TV (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-ultra-browser`, `test-ultra-venues`, `test-ultra-recovery-browser`, `test-camera-fade-browser`, `test-midi-guide-browser`, `test-startup-browser` | Pass |
| `test-versus-browser.cjs` (new): Versus starts, pauses, resumes and ends side by side (Metal, Kids) and face to face (Ibiza); the result covers no player; TV remote focus visible, on screen and uncovered in start, menu, demo, extra modes, pause, song and Versus setup at 960x540 | Pass |
| The same Versus start in `origin/main` and M17 | Fails there (the fault was old) |
| Viewed: tablet 1024x768 cameras 1 and 4 in all three venues, TV 1920x1080 Metal camera 1, ten TV menus at 960x540 and 1280x720, Versus at 1024x576, 844x390 and 390x844 | Viewed |
| Real TV, remote control, two gamepads or two MIDI devices in Versus | Not done |

## Results for M20 smaller download, recovery (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-ultra-browser`, `test-ultra-venues`, `test-ultra-kids-browser` (club, beach), `test-camera-fade-browser`, `test-midi-guide-browser`, `test-startup-browser` | Pass |
| `test-ultra-recovery-browser.cjs` (new): WebGL context lost and restored mid-song in Metal and Kids beach; start and play offline with the service worker | Pass |
| `test-ultra-browser.cjs`, extended: the older DJ is absent in Ultra and arrives when Ultra fails; geometry and textures do not grow over repeated switches | Pass |
| `test-startup.cjs`: the number of expected progress steps is 6 instead of 10, because three files are fetched instead of five | Changed |
| Ultra fails while the older performers cannot be downloaded: the song goes on in simpler 3D with the drawn DJ | Viewed |
| One profile opened in `origin/main`, this version, `origin/main` and this version again: settings kept, no page errors. Same storage keys and database versions. Imported songs were not carried across in the test | Pass |
| Context loss on a physical device | Not done |

## Results for M19 faster scenes, Ultra as the 3D choice (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-ultra-browser`, `test-ultra-venues`, `test-ultra-kids-browser`, `test-camera-fade-browser`, `test-midi-guide-browser`, `test-startup-browser` | Pass |
| `test-venue-halves.cjs` (new): never both halves in one screen update at 60 and 120 Hz, 30 new pictures a second, whole pictures below 40 fps, after cuts, pauses and hiccups | Pass |
| `test-ultra-performers.cjs` (new): simpler lists keep vertices and bones, get smaller step by step, and are not used close up | Pass |
| Same frozen frame drawn whole and in halves, 1280x720: Neon, Metal and club equal; Ibiza under 0.01 % of the pixels differ | Pass |
| Same frame with full and simpler performers: 0.03 % (Neon) to 0.12 % (Metal, Ibiza) of the pixels differ by more than 4 % | Viewed |
| Physical devices, two halves on a real GPU | Not done |

## Results for M24 Versus on two devices (2026-12-26)

| Check | Result |
|---|---|
| `test-lan.cjs`: the app's socket class between two processes, refused addresses, second guest, long messages before yes, received songs | Passed |
| `test-lan-browser.cjs`: two browsers with their own libraries through that class; copy, start, pause, result, rematch, leaving, lost connection | Passed |
| Start on both devices, same computer | Within 10 ms; over real Wi-Fi not measured |
| Android against Windows code (`--rust`), host and guest both ways | Passed |
| Windows code finding a host by itself between two separate network stacks | Passed |
| Java against Android 14 and the real androidx webkit, manifest linked, dex made | Passed |
| Windows program checked for `x86_64-pc-windows-msvc` | Compiles; not linked or started |
| Signed APK, Android's service discovery, real phones, a real Windows computer | Not done |

## Results for M23 results screen, Solo/Versus, loading percent, singer (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs` and all ten browser runs, new `test-results-browser.cjs` included | Passed on the final code |
| Vocal phrases from the first 36 and 75 seconds against the whole analysis, 6 demo songs and 2 of the owner's songs | Same in 100 % of the time |
| Two of the owner's songs started at once in the game (songs not included) | Microphone down in the instrumental opening |
| Real MIDI hardware, physical phone, TV or GPU | Not done |

## Results for M22 MIDI manuals, lights by default, cameras (2026-12-26, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, MIDI guide in a page, startup, Versus and TV focus | Passed on the final code |
| Ultra browser, venues, Kids club and beach, camera fade, recovery | Passed before the last MIDI light change (`midi/devices.js` only); not repeated |
| Pad lights: on by default, off survives a restart, two identical devices are not guessed | Passed (simulated ports) |
| Setup steps compared with manufacturers' manuals | 42 models; 33 named models remain unconfirmed |
| Real MIDI hardware, physical phone, TV or GPU | Not done |

## Results for M18 MIDI guide (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-ultra-browser`, `test-ultra-venues`, `test-startup-browser` | Pass |
| `test-midi-devices.cjs`, extended: every model has 3-6 steps in both languages and a drawing for 4 and 8 pads, 33 port names | Pass |
| `test-midi-led-profiles.cjs`, extended: bytes of 25 profiles read back from the published protocols, lit pad = playing pad, port choice, guide lights | Pass |
| `test-midi-guide-browser.cjs` (new): the setup box in a phone, a sideways phone and a wide window with simulated devices | Pass |
| Real MIDI hardware | Not done |

## Results for M17 fireworks (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `run-tests.cjs`, `test-ultra-browser`, `test-ultra-venues`, `test-startup-browser`, `test-camera-fade-browser` | Pass |
| `test-ultra-ibiza.cjs`, extended: bursts on the beat at 60-240 bpm, spacing, only at the end, frozen in pause, cleared on restart, cheaper levels | Pass |
| Viewed: cameras 1, 4 and 6 in landscape, camera 1 in portrait. The end of the song was simulated by shortening the reported length | Viewed |
| Full song played to its real end; physical devices | Not done |

## Results for M16 menus (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `test-ultra-hero.cjs` (new): DJ and band inside the free area in five sizes, even glide, reduced motion, gives way without room | Pass |
| `capture-menus.cjs`, cut text and controls outside: Neon desktop sv (12 screens), Metal tablet en (12), Ibiza portrait and landscape phone (6), Neon TV sv (3) | No faults after the settings panel was widened on tablets |
| Camera 6 in `test-graphics-integrated.cjs` and `test-crowd-visible-3d.cjs` (same size limits as the other cameras) | Pass |
| `test-camera-fade-browser.cjs` (new): fade in menu and song runs from 1 to 0, a chosen camera has none | Pass |
| Viewed: camera 6 in all three venues in landscape, Neon and Metal in portrait | Viewed |
| Menu draw calls in the game's own counter, before → after at 1280 x 720 | Neon 56 → 45, Metal 61 → 57, Ibiza 46 → 42 |
| `run-tests.cjs`, `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass |
| TV remote, Versus menus and frame rate on any physical device | Not checked |

## Results for M15 hands and hair (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `test-ultra-hands.cjs` (new): three DJs at 80, 124 and 174 BPM, fingertip to control | Pass, at most 12 mm from the centre of the control; on a control 72-88 % of the time the task uses one |
| Same test: controls move only near a finger, no finger through the gear, platters stop, hair rests, no raised arm in quiet songs | Pass |
| Hair movement between two pictures at 30 a second | Up to 18 mm (DJs), 48 mm (singer headbanging) |
| `run-tests.cjs`, `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass |
| Viewed: close views of the Neon and Metal DJs and the band headbanging; Neon, Ibiza and Metal in the game | Viewed |
| Frame rate on any physical device | Not checked |

## Results for M14 the Kids worlds (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, with the new `test-ultra-kids.cjs` (cost, free aisle with 4 and 8 lanes, rest, confetti, exact restore) | Pass |
| `test-ultra-kids-browser.cjs` (new: menu, Detailed and back, a song, no errors) for club, beach and space | Pass |
| `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass |
| Game's own draw-call counter, Detailed → Ultra | Club 434 → 131, beach 503 → 138, studio 350 → 136, space 190 → 139 |
| Triangles, Detailed → Ultra (top level) | Club and beach 137,000 → 256,000 and 271,000, studio 53,000 → 185,000, space 51,000 → 274,000: more geometry, far fewer calls; the ladder thins the crowd first |
| Viewed: four worlds in landscape, beach and studio in portrait, space on a landscape phone with 8 pads, menu in three sizes | Viewed |
| Versus, tablet and TV in Kids; real frame rate on any physical device | Not checked |

## Results for M13 the Foundry (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, with the new `test-ultra-metal.cjs` (cost, free aisle, jets, exact restore) | Pass |
| `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass |
| Whole picture in game, camera 1 | 59 WebGL draw calls; 503 in M12 (counted the same way, same level) |
| Jets in a running song with the groove meter held high | Fire on the first beats of sixteen |
| Viewed: cameras 1-5, menu, portrait, DJ instead of band, jets in cameras 1 and 4 | Viewed |
| Real frame rate on any physical device | Not measured |

## Results for M12 Cala (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, with the new `test-ultra-ibiza.cjs` (cost, free aisle, exact restore) | Pass. The new test found a light string hanging too low over the lane; raised |
| `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass |
| Whole picture in game, camera 1 | 52 WebGL draw calls; 554 in M11 (counted the same way, same level) |
| Viewed: cameras 1-5, menu and portrait at sunset; cameras 1, 2 and 4 at night | Viewed |
| Real frame rate on any physical device | Not measured |

## Results for M11 singer, walls and beach bars (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, with the new `test-vocals.cjs` and additions to `test-ultra.cjs` | Pass |
| `test-ultra-browser.cjs`, `test-ultra-venues.cjs`, `test-startup-browser.cjs` | Pass. The first run found the Neon balconies too empty at low quality; two of three people now stay instead of half |
| Real import in the browser (45 s, 140 s, 200 s of music): found while on the song page, stands still during play, goes on afterwards, saved with the song | Pass |
| Network requests to other hosts during import and analysis | None |
| Phrases found in the browser against the engine run directly on the same 140 s file | Identical |
| The same clip against the prepared list for the whole demo song | Mostly the same phrases, but edges differ by up to 3 s: this song has a synth lead, not a voice, close to the limit |
| Shaders built after the song has started (Metal, Ibiza) | 9 and 2 at the first picture, none later |
| Quality level after a reload | Starts where the last song ended |
| Beach bars | 5 draws, 24,000 triangles (first version 24 and 119,000) |
| Viewed: Metal cameras 1, 2, 3, 5, portrait and menu; Ibiza cameras 1-5 and menu; close pictures of every singer act | Viewed |
| Singer against a real imported song from start to end; a real calm song at half tempo | Not viewed |
| Real frame rate and analysis time on any physical device | Not measured |

## Results for M10 hits, streaks and even motion (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, with the new `test-ultra-lane.cjs` and `test-ultra-motion.cjs` | Pass |
| `node tools/test-ultra-browser.cjs`: also balcony direction and hit effect only in Ultra | Pass |
| `node tools/test-ultra-venues.cjs` | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Largest head turn between two pictures at 30 Hz: singer, guitarist, bassist | 49-52 degrees before, 15 after |
| Phase and light pulse recorded through a Metal count-in: the clock runs, the stage waits until the music starts | Pass |
| Viewed: streak steps in Neon, spot checks in Ibiza, Metal and portrait; new camera in all venues, desktop and portrait; score position at 1280x720, 740x360, 390x844 | Viewed |
| Rest in quiet parts and at the end of a song: only tested with made-up sound levels, not watched in a real song | Not viewed |
| Real frame rate of M10 on any physical device | Not measured |

## Results for M09 menus (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-venues.cjs` | Pass |
| `node tools/test-ultra-browser.cjs`: also menu design only in Ultra (not Performance, Detailed or Kids) and title font loads | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| `node tools/capture-menus.cjs`: cut text and controls outside the screen, final build, all 12 screens: Neon desktop and small phone (en), Ibiza portrait (sv), Metal landscape and tablet (sv); 6 screens at 1920x1080 (sv) | No faults |
| Viewed: all 12 screens in Neon small phone, Metal landscape and tablet; before the last corrections Neon desktop and portrait; Ibiza a selection | Viewed |
| Every venue in every view and language; Versus menus; TV remote focus in the new design; Android devices | Not viewed |

## Results for M08 Neon balconies and nightfall (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-venues.cjs`: also the Ibiza floor colour is restored in Detailed | Pass |
| `node tools/test-ultra-browser.cjs`: also balcony dancers only in Ultra, cards back after fallback | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Viewed: Neon 1, 3, 4 (1 before the side camera fix); Ibiza 1 halfway and at the end, Ibiza 5 at the end (song length faked) | Viewed |
| A whole song from sunset to night in real time; phones, tablet, TV, Android devices | Not run |

Neon, phone view, software WebGL, 12-24 frames per row (comparison only): with balcony dancers 218 ms (L0) and 133 ms (L4),
without them 184 and 119 ms. Lower levels show half of them.

## Results for M07 Ibiza at sunset (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-venues.cjs`: also sunset sky only in Ultra, palm colours unchanged in Detailed after two rounds | Pass |
| `node tools/test-ultra-browser.cjs` | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Viewed, final build: Ibiza 1, 5 and menu. Viewed before the last rig tint: Ibiza 4 | Viewed |
| Ibiza 2 and 3, portrait and landscape phone, tablet, TV, Android devices | Not viewed |

Ibiza, phone view, software WebGL, 15-22 frames per row (comparison only): with the sky 181 ms (L0) and 133 ms (L4), without it 183 and 126 ms.

## Results for M06 living crowd (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, incl. new `test-ultra-crowd.cjs` | Pass |
| `node tools/test-ultra-venues.cjs`: also barriers and floor shade only in Ultra | Pass |
| `node tools/test-ultra-browser.cjs`: also closer view in Ultra, original view after fallback to Detailed | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Viewed, final build: standard camera in Neon (streak of 50), Metal, Ibiza | Viewed |
| Viewed before the barriers were placed on the sloping floor: Neon 5, Ibiza 4, Neon menu; before the barriers: Metal portrait | Viewed |
| Camera 2, landscape phone, tablet, TV, versus, 8 pads, Kids in Ultra | Not viewed |
| `test-local-audio.cjs`, Android and physical devices | Not run |

Metal, phone view, software WebGL, 11-21 frames per row: only for comparing rows, not GPU performance.

| Level | Everything | Without crowd and smoke | Thousand triangles |
|---|---|---|---|
| L0 | 245 ms | 134 ms | 458 |
| L4 | 166 ms | not compared in this run | 435 |

M05 in the same view: 267 ms (L0) and 215 ms (L4). Runs vary by about 20 %.

## Results for M05 new crowd (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-venues.cjs`: crowd data size, new models only in Ultra, none left in Detailed, back again in Ultra | Pass |
| `node tools/test-ultra-browser.cjs`, `node tools/test-startup-browser.cjs` | Pass |
| Viewed at high groove: Ibiza 1 and 3, Metal 3 and 5, Neon 1 | Viewed |
| Viewed at low groove with an earlier hair build: Ibiza 1 and 4, Metal 1 and 4, Neon 1 and 5. Final build: Metal portrait 1, Ibiza menu | Viewed |
| Camera 2, landscape phone, tablet, TV, versus, 8 pads, Kids in Ultra | Not viewed |
| `test-local-audio.cjs`, Android and physical devices | Not run |

`node tools/bench-ultra.cjs desktop|mobile metal`, software WebGL, 7-22 frames per row: only for comparing rows, not GPU performance.

| View | Level | Mean ms | Draw calls | Thousand triangles |
|---|---|---|---|---|
| desktop | Detailed | 180 | 799 | 317 |
| desktop | Ultra L0 / L3 / L8 | 464 / 410 / 251 | 708 / 707 / 697 | 1070 / 1069 / 959 |
| mobile | Detailed | 133 | 819 | 318 |
| mobile | Ultra L0 / L3 / L7 | 235 / 224 / 168 | 724 / 719 / 722 | 791 / 701 / 659 |

## Results for M04 bass player and expressions (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs`, incl. `test-ultra-stage.cjs` (bass held and plucked, eyes blink, expressions within range, 167 strokes on target) | Pass |
| `node tools/test-ultra-venues.cjs`: four band members, DJ choice, crowd restore | Pass |
| `node tools/test-ultra-browser.cjs`, `node tools/test-startup-browser.cjs` | Pass |
| Motion sheets of all four band members and close-ups of all seven faces | Viewed |
| Game captures: Metal cameras 3 and 4, portrait 1 | Viewed |
| Neon and Ibiza in the game with the new faces; other cameras with the bass player | Not viewed |
| Benchmark, `test-local-audio.cjs`, Android and physical devices | Not run |

## Results for M03 metal band and proportions (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-stage.cjs`: now also the band, full and phone models: 167 strokes per model set land within 5 cm of the right drum, hands stay on guitar and microphone, no stretching or jumps, settles | Pass |
| `node tools/test-ultra-venues.cjs`: now also Band as default, stored DJ choice, only needed downloads, crowd scale restored exactly | Pass |
| `node tools/test-ultra-browser.cjs` | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Captures: Metal band game cameras 1 to 5, portrait 1, 4, 5, menu 1, 3; DJ in Metal; Ibiza 1, 4, portrait 1, 5; Neon 1, 4; Detailed Ibiza 4 | Viewed |
| Tablet, TV, landscape phone, versus, eight pads, Kids in Ultra | Not viewed |
| Benchmark | Not rerun: the cost of three performers is not measured |
| `node tools/test-local-audio.cjs` | Not rerun; known failure that exists in the original too |
| Android and physical devices | Not tested |

## Results for M02 DJ models (2026-12-25, same environment as M01)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` | Pass |
| `node tools/test-ultra-stage.cjs`: six DJ files, bone lengths, hands above booth, no jumps, settle, restore | Pass |
| `node tools/test-ultra-browser.cjs` | Pass |
| `node tools/test-ultra-venues.cjs`: each venue loads only its own phone-size DJ, Ultra stays active | Pass |
| `node tools/test-startup-browser.cjs` | Pass |
| Captures: Neon, Ibiza, Metal, game cameras 1 and 4 on desktop | Viewed |
| Menu, portrait, cameras 2, 3, 5 with the new DJs; phone models in the game | Not viewed |
| `node tools/test-local-audio.cjs` | Not rerun; known failure that exists in the original too |
| Benchmark | Not rerun |
| Android and physical devices | Not tested |

## Results for M01 (2026-12-25, Linux container, Chromium with software WebGL)

| Check | Result |
|---|---|
| `node tools/run-tests.cjs` (all CPU tests, incl. `test-ultra.cjs`, `test-ultra-stage.cjs`) | Pass |
| `node tools/test-ultra-browser.cjs` (switching, persistence, cleanup, phone profile, fallback in a song) | Pass |
| `node tools/test-startup-browser.cjs` (whole game: menu, demo, pause, reload; Performance and Detailed) | Pass, 163 s alone. One earlier run was stopped by a 170 s limit while other suites were running |
| `node tools/test-local-audio.cjs` with `start-local.py` | **Fails**, and fails identically on the original Beta commit `0aad11a`: it expects no service worker on localhost, but the game registers one. Not caused by Ultra; left unchanged |
| Neon captures: game cameras 1, 3, 4, 5, portrait, landscape; menu cameras 1, 3 | Viewed |
| Camera 2, tablet, TV, versus, eight pads, Kids in Ultra | Not checked |
| Ibiza and Metal after the last light tuning | Not checked |
| Android build and any physical device, TV or MIDI pad | Not tested |

The browser suites ran before the last cache-revision refresh and documentation changes; the CPU suite ran after them.

## Commands

- `node tools/run-tests.cjs --browser`: everything automated. Set `BB_CHROMIUM` if Chromium is not found.
- `node tools/capture-ultra.cjs --out DIR --profiles high,ultra --styles neon --cams 1,4 --screens game,menu`: real screenshots.
- `node tools/preview-performer.cjs out.png`, `node tools/preview-stage.cjs out.png`: studio views.
- `node tools/bench-ultra.cjs desktop` (or `mobile`): relative cost.

## Owner checklist on a real phone

1. Choose Ultra (3D), play one Neon song in each camera. Note stutter, heat, wrong colours.
2. Pause, lock the screen, answer a call, return. Sound and picture should come back.
3. Play for 30 minutes. Note temperature and whether quality drops.
4. Switch between the three graphics choices and restart the app.
