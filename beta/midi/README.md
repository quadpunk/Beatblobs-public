# MIDI-beat device database

Automatic detection is the default. A port name that fits several models gives buttons with the possible models; unknown devices use Generic. A manual choice overrides detection.

| File | Holds |
| --- | --- |
| `devices.json` | One entry per model: name, `port_names` (extra names used by the ports), `guide`, optional `start_pads` (factory channel and notes of pads 1–8) |
| `guides.json` | Setup guide per device family: cable type, short steps in Swedish and English, drawing, buttons to press, tip, and `basis` |
| `led-profiles.json` | How to light the pads |

`basis` tells how sure the steps are: `official` (maker's manual or support page), `community` (published protocol work) or `general` (normal way of working; the game says that the exact buttons are not confirmed).

LED profiles: 25 beta profiles, none tested on real hardware. `encoder` is left out for plain notes, or `sysex_rgb`, `sysex_rgb_all`, `sysex_color`, `atom`. `port_role` picks the DAW or User port where the device needs it. `same_notes` means that the mode switch does not renumber the pads. `learned_channel` lights the channel that was learned.

After an edit run `python3 tools/build-midi-db.py`, then `node tools/test-midi-devices.cjs` and `node tools/test-midi-led-profiles.cjs`. Record source and hardware results before claiming verification.
