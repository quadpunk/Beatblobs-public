## 1.1.90

- Searchable hardware profile selector in the pad learning wizard.
- Manual override remembered by connected input names; profile changes disable LED output until explicitly re-enabled.
- Localized setup hints and LED availability in the wizard.

# Changelog

## 0.1
Initial candidate inventory; no certified hardware profiles.

## 0.2 (game 1.1.86)
Auto with Generic fallback; three opt-in beta LED profiles; generated registry and CI checks. Hardware testing pending.

## 0.3
Ten enabled beta profiles; Push 2 pending palette verification. Port IDs, reconnect handling, per-profile palettes and lane limits.

## 0.4 (game 1.1.88)
MPC Sample, MPC Touch and LPD8 input profiles; bilingual setup hints across the registry. MPC Sample default pad order is based on the documented internal channel-10 surface, not verified on external USB. Manual MIDI Learn overrides it. Internal RGB protocol recorded as research only; no external SysEx sent.

## 1.1.89
APC mini mk2 hit/miss/streak 21/5/9 (user-supplied palette correction); MPC Sample fallback accepts all MIDI channels. Added 33 research-only registry entries, including LPD8 MK2; no new LED outputs enabled. Linked research sources and recorded Launchpad S X-Y layout evidence; other legacy models still require model-specific confirmation. Narrowed Control suffix filter, detached old MIDI access callback on init, and registered pagehide once. Added LED profile regression suite to Android, Windows and Pages CI. Hardware testing and full source extraction remain outstanding.

## 1.1.91
Modern Launchpad LED port auto-selection with manual override; separate Programmer-mode pad mapping and green/red/orange feedback. MIDI-only small hit burst. Simulated regression tests; hardware validation pending.

## 1.1.92
Combined Launchpad lane palettes from 1.1.90 with 1.1.91 profile selection, automatic routing and custom Programmer layouts. Reset restores default layout. Hardware testing pending.
