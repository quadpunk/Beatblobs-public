# Graphics assets and licenses

Only sources with verified redistribution and modification rights are used. Existing assets are listed in `THIRD_PARTY_LICENSES.md`.

| Asset | Author and source | License | Modifications | Size | Used in |
|---|---|---|---|---|---|
| `graphics/ultra-performer-{neon,ibiza,percussion,metal,singer,vocalist,guitarist,bassist,drummer}.js` and `-lite.js`: body, targets, expression units, teeth, rig, weights, colour masks | MakeHuman Community, github.com/makehumancommunity/mpfb2, `src/mpfb/data` | CC0 1.0 (LICENSE.md section C; no attribution required, given anyway) | Shape mix, clothing shells, hair, headphones, colours, occlusion and packing by `tools/build-performer.py` | 2.6 to 2.8 MB each, about 1.2 MB compressed; phone versions 0.9 MB, about 0.4 MB compressed | Ultra |
| `graphics/ultra-crowd-{neon,ibiza,metal}.js`: crowd bodies, built by `tools/build-crowd.py`; clothes, hair and poses are original | MakeHuman Community, github.com/makehumancommunity/mpfb2, `src/mpfb/data` | CC0 1.0 (LICENSE.md section C; no attribution required, given anyway) | Shape mix, clothing shells, hair, headphones, colours, occlusion and packing by `tools/build-performer.py` | 2.6 to 2.8 MB each, about 1.2 MB compressed; phone versions 0.9 MB, about 0.4 MB compressed | Ultra |
| Dark glasses of the singers (`glasses` in `ultra-performer.js`) | Original shape, built by code; no brand or mark | Project license | None | No file |
| Prints on the band shirts (`printSheet` in `ultra-performer.js`) | Original, drawn by code while the game runs; no band logos, no lettering, no runes | Project license | None | No file |
| Face pictures inside `ultra-performer-*.js` (skin, make-up, freckles, stubble, scars, relief) | Original, painted by rules in `tools/face_paint.py`; no photographs | Project license | None | 0.03 to 0.2 MB each | Ultra |
| `music/metal-menu.mp3` | Original, synthesised by `tools/build-menu-rock.py` without samples | Project license | None | 0.6 MB | Menus, Metal |
| `fonts/saira-*.woff2` (Semi Condensed 500/700, Extra Condensed 800) | The Saira Project Authors, github.com/Omnibus-Type/Saira, webfonts from Fontsource 6.0.0 | SIL OFL 1.1 (`fonts/OFL-Saira.txt`) | None | 85 KB | Ultra menus |
| `vocals/model.bin`: vocal network of Spleeter 2stems | Deezer SA, github.com/deezer/spleeter; ONNX conversion from github.com/k2-fsa/sherpa-onnx (release `source-separation-models`) | MIT, model weights included (`vocals/LICENSE-SPLEETER.txt`) | Weights stored as 4 and 8 bit numbers | 5.1 MB, fetched at the first analysis | Ultra, Metal singer |
| `vocals.js`, `vocals/worker.js`, `tools/vocals/kernel.c` | Original | Project license | None | 28 KB | Ultra, Metal singer |
| Poster wall, stickers, slogans, beach bars | Original, drawn by `ultra-sides.js` | Project license | None | 20 KB | Ultra, Metal and Ibiza |
| Cala: stage, sails, beach, palms, flames, boats | Original, `ultra-ibiza.js` and `sunsetSky` in `ultra.js` | Project license | None | 25 KB | Ultra, Ibiza |
| Foundry: hall, furnace, melt, amplifiers, wall pieces, jets, sparks | Original, `ultra-metal.js` | Project license | None | 27 KB | Ultra, Metal |
| Kids worlds, visitors, confetti | Original, `ultra-kids.js` | Project license | None | 53 KB | Ultra, Kids |
| Menu design and icons | Original, `ultra-menu.css` | Project license | None | 20 KB | Ultra menus |
| Prism stage, booth, players, speakers, lights, hall | Original, `ultra-neon.js` | Project license | None | 30 KB | Ultra, Neon |
| Shaders and LED content | Original | Project license | None | In code | Ultra |

MPFB program code is GPLv3. Only its CC0 data files are read; no code is copied or run.
Sources checked but not used: `@pmndrs/assets` (package says CC0; individual files not verified).
New assets and models must allow free, open-source publication, commercial use included: MIT, Apache, BSD, CC0, CC BY, OFL (owner's decision, 2026-12-25).
Not under such terms, already in the game: ADTOF (CC BY-NC-SA, optional, may stay while the game is entirely free) and the menu soundtrack (own notice).
If a future asset does not allow changes, make an original one instead (owner's decision).

## Logo

The MIDI-Beat and Chart Studio logos are the owner's own design, redrawn as shapes in `brand.js`. No font file is used or included. All icons are drawn from it by `tools/build-icons.cjs`.
