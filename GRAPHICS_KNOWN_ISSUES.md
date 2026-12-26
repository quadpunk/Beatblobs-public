# Known issues

- Ultra as the only 3D choice (M19) rests on software measurements and one older laptop reading. No phone, TV or graphics card has been measured. If Ultra fails to draw,
  the older Detailed look takes over ("Basic 3D") and is remembered; a device that is only slow stays in Ultra at lower levels.
- Ultra still downloads the older crowd data (3.1 MB): the distant crowd and the safety net use it. Metal also fetches the older guitarist (1.3 MB), who stands beside the DJ.
- MIDI guide and pad lights (M18) are written from manuals and published protocols; no device has been tried. Steps marked `general` in `midi/guides.json` are the
  usual way of working and not confirmed for the model. Novation's and Akai's protocol PDFs could not be opened from the build environment.
- Singing detection: right about 92 % of the time on songs it was not tuned on. Lead synths and solo guitars can be taken for a voice, very quiet or heavily processed
  singing can be missed. It knows when somebody sings, not the words. Analysis time and memory are not measured on a phone.
- The first time an imported song is played at once, the analysis may not be ready; the singer then follows the fixed plan.
- Half tempo is a guess from the snare drum and the number of hits; unusual rhythms can be read wrong.
- Menus: small text in the Graphics settings tab on the smallest phones, because the page is scaled to fit (same in the other profiles).
- Not tested on any physical phone or TV. One reading from the owner's laptop exists from before M10 (see benchmarks). All images come from software WebGL.
- Versus shows the light 2D playfields, also when Ultra is chosen, because two Ultra venues at once are too heavy for most devices.
- Kids in Ultra has one camera, like the other Kids graphics.
- The crowd is still the most expensive part of Ultra: about 40-45 % of the frame time in software WebGL. The balconies
  use light 3D bodies (M08).
- In portrait the closer standard camera is moved forward half as far, so that the whole band fits.
- Crowd faces have almost no features; visible in camera 5.
- Neon keeps old balconies, barrier and menu sign. The balcony fills much of cameras 3 and 4.
- Menus on phones: the panel covers the performers on most screens; only the result screen has room for them.
- Clothes do not move on their own, and long hair can pass through a shoulder in fast headbanging.
- Band: the drum pattern is fixed (it follows the beat, not the song's actual drums), and camera 5 is still named "From the DJ".
- The balcony audience in Neon is now smaller than the floor crowd; it is replaced with the new crowd (CRWD-11).
- Beams can pass in front of the booth and lower score contrast for a moment.
- Hidden Detailed objects still cost some CPU time and memory in Ultra.
- WebGL context loss in Ultra has not been reviewed.
- `.github/workflows/readme-screenshots.yml` on `main` is invalid: JavaScript follows `workflow_dispatch:`. It was so before this work and is left
  unchanged. The ZIP the owner uploaded contains a valid version.
