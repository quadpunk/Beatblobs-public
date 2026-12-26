# Graphics architecture

- `index.html`: game, Performance and Detailed renderers. `highRender()` draws the venue through `HighVenueCache` at the venue's own
  rate, then the lane at display rate. The lane therefore does not slow down with the venue.
- Settings: Ultra is `S.graphics='high'` plus `S.ultra=true`, so Stable reads the same profile as Detailed.
- `ultra.js` (`BBUltra`): quality ladders, HDR post chain, floor mirror, dust, crowd light, `makeVenue()`.
- `ultra-performer.js` (`BBUltraPerformer`): mesh decoder, GPU skinning, performer shader, arm IK (`reach`), fingers (`hand`), `djAct`.
- `ultra-neon.js` (`BBUltraNeon`): `booth`, `stage`, `room` and `mount`. `kit()` gathers parts into one instanced draw per base shape.
- `graphics/ultra-performer-*.js`: baked data, loaded only when Ultra is chosen.

`mount()` hides the Detailed set through `layers.mask`, not `visible`, because Detailed code keeps writing `visible`. Names are in
`RETIRED`; exceptions in `KEEP` (score display, crowd galleries, barrier, haze). `set(false)` restores every mask.

Units: `ultra-neon.js` uses metres in the performer's space. The adult stage is scaled non-uniformly, so Z is compensated by
`stage.scale.x / stage.scale.z`. The booth front is placed just behind the score display.

Colour: materials write display-referred colour, values above 1 feed bloom and the shoulder. Alpha .12 marks the performer for the post chain.

Failure path: any Ultra exception calls `disableUltra()` and returns to Detailed. Missing performer data keeps the Detailed stage.
