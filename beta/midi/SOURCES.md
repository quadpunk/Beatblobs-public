# Manufacturer research index

These links are starting points; model-specific citations remain to be collected.

- Novation: https://downloads.novationmusic.com/
- Elektron: https://elektron.se/support
- Akai: https://www.akaipro.com/
- Arturia: https://www.arturia.com/support
- Native Instruments: https://support.native-instruments.com/
- Korg: https://www.korg.com/
- Roland: https://www.roland.com/
- Alesis: https://www.alesis.com/
- Yamaha: https://www.yamaha.com/
- Ableton: https://www.ableton.com/en/manual/
- PreSonus: https://www.presonus.com/
- M-Audio: https://www.m-audio.com/
- Keith McMillen: https://www.keithmcmillen.com/
- Nektar: https://nektartech.com/

- Supplied `mpc-sample-lab-main.zip`, `docs/control-surface-protocol.en.md`, sections 3–5 and 8: internal ALSA raw MIDI, channel 10 pad order, RGB SysEx. External USB transport not established.
- Supplied `mpd-utils-master.zip`: MPD/MPK/LPD preset utilities and MPC Touch reverse-engineering material; not evidence of working external LED or screen support in MIDI-Beat.

## Checked for the setup guides and LED profiles (December 2026)

Facts only (note numbers, message bytes, button names). No code was copied.

- Ableton, Push 2 MIDI and Display Interface Manual (github.com/Ableton/push-interface): User mode SysEx, port behaviour, palette entries 122–127. Ableton Help, Push User Mode.
- DrivenByMoss (github.com/git-moss/DrivenByMoss): port names, pad notes and colour messages of Launchpad, Launchkey, Push 1, APC mini, APC40 mkII, Fire, BeatStep.
- giezu/LaunchkeyMiniMK3: DAW mode and drum mode. prabhuchira/minilab3-pad-visualizer and MaksPV/minilab3-mixxx-config: MiniLab 3 pad colours and notes.
- bcrowe306/MPC-Studio-Mk2-Midi-Sysex-Charts, john-kuan/lpd8mk2sysex, nimblemachines/akai-lpd8, EMATech/AtomCtrl, producer456hub/atomsq.
- Read as search excerpts only, not in full: Novation user guides (Circuit Tracks, Circuit Rhythm, Launchkey MK4, Launchpad settings menus), Native Instruments "Switching Your Controller To MIDI Mode", Akai support (MPC Key 37 as controller, MPC Sample MIDI Configuration, APC mini mk2 FAQ, MPK mini mk3 manual), Arturia (BeatStep manual, MiniLab 3 DAW integration), Roland support (TD-17, SPD-SX note maps), Alesis Nitro Mesh guide, PreSonus ATOM manual.

## Read in full from the manufacturers' own sites (26 December 2026)

Facts only. No manual text or file is included in the game.

- Novation: Launchpad X, Mini MK3, Pro MK3, MK2 and Pro programmer's references (mode SysEx and layouts match the LED profiles), Launchkey MK2 programmer's reference (lamps: channel 16 on the InControl port) and user guide (pads: channel 10), Circuit user guide v1.6 (drum pads are steps, Expanded Note View is Shift + Note), FLkey Mini and FLkey 37 user guides (no pad mode for other programs than FL Studio except Custom), Launchpad Mini Ableton guide.
- Akai: MPD218, MPD226, MPD232, MPK mini IV, LPD8 mk2, APC64, Force v3.3, MPC Standalone OS v3.10 (states that MPC Live III and MPC XL have their own guide), MPC Renaissance/Studio v2.8.
- Alesis: Nitro, Nitro Max, Strike Pro SE, SamplePad Pro. M-Audio: Oxygen MKIV, MKV, Oxygen Pro.
- Arturia: BeatStep Pro, KeyStep, KeyStep 37, KeyStep Pro, MiniLab MkII, KeyLab Essential and mk3, KeyLab MkII and mk3.
- Elektron: Octatrack MKI and MKII. Roland: TD-02, SP-404MK2 v5.50, TR-8S chart and reference. Yamaha: DTX402 MIDI reference and owner's manual.
- Nektar Impact LX+: official guide read as search excerpts only; the PDF address no longer works.
- Not read: Korg (its download page requires accepting a licence for product owners), Native Instruments and Novation's online guides (refuse automated reading), older MPCs with MIDI sockets, MPD18, LPD8 (first version), DTX6/8/10, Aura, Xjam, Lightpad Block, LinnStrument, first-generation Launch Control. These keep the notice that the exact buttons are not confirmed.
