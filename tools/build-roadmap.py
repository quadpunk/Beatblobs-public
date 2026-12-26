#!/usr/bin/env python3
"""GRAPHICS_ROADMAP.md is generated from the table below: edit here, run, commit both. --check verifies IDs and dependencies."""
import sys,re
from pathlib import Path
# area: (title, implementation requirements, tests, visual verification)
AREAS={
'CORE':('Profile, architecture and safety','Ultra stays optional and additive; Performance and Detailed keep look and cost.','run-tests.cjs, test-ultra.cjs, test-ultra-browser.cjs','Detailed capture unchanged'),
'REND':('Rendering and lighting','WebGL only; every effect has a cheaper step in both ladders.','test-ultra.cjs, test-ultra-browser.cjs','Before/after capture, cameras 1 and 4'),
'MENU':('Menus','Looks only: same layout rules, handlers and focus as the other profiles.','test-ultra-browser.cjs','capture-menus.cjs, every view size'),
'PERF':('Mobile performance','Measure first; report software WebGL only as relative cost.','bench-ultra.cjs','No visible loss at the default mobile level'),
'CHAR':('Characters','CC0 or original sources; fixed bone lengths; GPU skinning.','test-ultra-stage.cjs','preview-performer.cjs turnaround plus game camera 1 and 4'),
'ANIM':('Performance animation','Driven by the song phase only; settles when the music stops.','test-ultra-stage.cjs','Pose sheet of each action'),
'NEON':('Neon: Prism club','New architecture; instanced; score display stays readable.','test-ultra-stage.cjs, test-ultra-browser.cjs','capture-ultra.cjs --styles neon, all cameras'),
'IBIZ':('Ibiza: open-air beach festival','New venue, not a recoloured Neon.','test-ultra-browser.cjs','capture-ultra.cjs --styles ibiza, all cameras'),
'METL':('Metal: foundry arena','New venue, not a recoloured Neon.','test-ultra-browser.cjs','capture-ultra.cjs --styles metal, all cameras'),
'KIDS':('Kids worlds','Keep the playful identity and identical mechanics.','test-ultra-browser.cjs, run-tests.cjs','capture-ultra.cjs --styles club,beach,studio,space'),
'CRWD':('Crowd','Nobody inside the lanes; instanced; LOD.','test-crowd-visible-3d.cjs','Cameras 1, 4 and 5'),
'LANE':('Lane, notes and effects','Appearance only: note position, size on the hit line and timing are fixed.','run-tests.cjs','Notes readable in every camera'),
'CAM':('Cameras and layouts','All existing controls and poses keep working.','run-tests.cjs','Desktop, portrait, landscape, tablet, TV'),
'PLAY':('Play rules','Changed only on the owner\'s order; the same in Adult and Kids.','test-play-rules-browser.cjs','Feel on real pads'),
'CON':('Concert mode','The player\'s own settings are given back; same scores as single songs.','test-concert.cjs, test-concert-browser.cjs','Setlist, break and total, desktop and phone'),
'STU':('Chart Studio','Same chart files as before; drafts stay readable.','test-studio-browser.cjs, test-studio-autosave.cjs','Desktop and phone'),
'REL':('Releases and updates','Stable never touched; no mixed files.','test-update-browser.cjs','Owner publishes'),
'QA':('Verification, release and documentation','No fabricated results; publication belongs to the owner.','run-tests.cjs --browser','Owner review'),
}
V,I,P_,T,B,X='VERIFIED','IMPLEMENTED','IN_PROGRESS','TODO','BLOCKED','DROPPED'
# id | priority | deps | task | acceptance | status
R='''
CORE-01|P0||Third graphics choice Ultra (3D) in all three pickers|Selectable, persisted, sv/en|V
CORE-02|P0|CORE-01|Store Ultra so Stable reads it as Detailed|Stable opens a Beta profile without error|V
CORE-03|P0|CORE-01|Fall back from Ultra to Detailed on any render failure|Song continues; notice shown|V
CORE-04|P0|CORE-01|Internal mobile, desktop and TV profiles|Chosen automatically, never blocked|V
CORE-05|P0|CORE-01|Lazy-load Ultra performer data|Nothing extra downloaded in other profiles|I
CORE-06|P0|CORE-05|Keep Detailed stage if performer data is missing|Ultra still starts offline|I
CORE-07|P0|CORE-01|Mask old stage by layer and restore it exactly|Masks identical after switching back|V
CORE-08|P1|CORE-07|Stop updating masked Detailed objects|No CPU spent on hidden DJ, beams, rigs (measured: hidden objects cost under 0.5 ms a frame)|X
CORE-09|P1|CORE-07|Skip building Detailed-only stage parts in Ultra|Lower memory and load time|P
CORE-10|P0|CORE-03|Recover from WebGL context loss|Venue returns without reload|V
CORE-11|P1|CORE-01|Free Ultra geometry and targets when leaving Ultra|Memory returns to Detailed level|P
CORE-12|P1|CORE-01|Label Kids honestly until Kids Ultra exists|Label matches what is drawn|I
CORE-13|P1|CORE-05|Progress and size shown while Ultra data loads|Bytes counted in loading text|I
CORE-14|P2|CORE-05|Versus with Ultra selected|Both sides stable on the shared renderer|V
CORE-15|P2|CORE-09|Move venue modules behind one registry|Each venue mounts through the same interface (tidying only, nothing a player sees)|X
REND-01|P0|CORE-01|Half-float HDR chain with MSAA|HDR status true where supported|V
REND-02|P0|REND-01|Hue-preserving highlight shoulder and grade|No clipped neon colours|V
REND-03|P0|REND-01|Selective bloom pyramid|Notes and text not blurred|V
REND-04|P1|REND-01|Planar floor reflection with oblique clip|Reflection aligned with stage|V
REND-05|P1|REND-04|Update matrices once for reflection and main pass|One update per venue frame (measured: matrices are a few ms per second)|X
REND-06|P1|REND-01|Shared equipment shader with chamfer light|No razor-edged boxes|I
REND-07|P1|REND-06|Environment map from the venue itself|Metals reflect the real LED wall (the lamps already colour metal and performers in step with the show)|X
REND-08|P1|REND-06|Contact shadows under booth, speakers and performer|Nothing floats|T
REND-09|P1|REND-08|One key-light shadow map, desktop levels only|Stable, no acne, off on mobile default (too dear for the floor of 60 and 25 frames the owner set)|X
REND-10|P1|REND-06|Baked AO in stage and hall corners|Depth visible without lights|T
REND-11|P2|REND-07|Rect-light approximation from LED wall colour|Performer lit by screen content (done another way: washes on performers, M29)|X
REND-12|P1|REND-03|Haze volume with depth fade|Beams end softly at geometry|T
REND-13|P2|REND-12|Beam floor pools|Each beam lands on floor or crowd (pools of light in floor and crowd shaders)|I
REND-14|P2|REND-01|Per-venue grading curve|Three venues distinct in greyscale|T
REND-15|P2|REND-03|Anamorphic glint on main fixtures|Subtle; none over lanes|T
REND-16|P1|REND-01|Remove isolated sparkle pixels on crowd edges|None in five captures|T
REND-17|P2|REND-01|Banding check on OLED-dark gradients|Dither hides steps (dither in the final pass)|I
REND-18|P2|REND-07|Compressed textures (KTX2) where supported|Fallback to WebP or PNG (download is small enough since M20)|X
PERF-01|P0|CORE-04|Quality ladders with hysteresis and recovery between songs|No oscillation|V
PERF-02|P0|CHAR-01|Performer LOD for mobile, about 25k triangles|Same silhouette at camera 1|I
PERF-03|P0|PERF-02|Performer data size under 700 KB for mobile|Smaller download|I
PERF-04|P0|PERF-01|Lane rendered at display rate over cached venue|Lane never drops with venue|V
PERF-05|P1|NEON-01|Adaptive beam count and size|Overdraw reduced one step at a time (light amount is a step in the ladder)|I
PERF-06|P1|REND-09|Shadow step in ladder|Off before crowd is reduced (no shadow maps, see REND-09)|X
PERF-07|P1|CRWD-01|Crowd animation rate step|Half rate unnoticeable in the distance (measured: the crowd costs shading, not animation)|X
PERF-08|P1|CRWD-01|Crowd geometry step|Count and detail scale separately|I
PERF-09|P1|PERF-01|Relative benchmark for each ladder level|Table in GRAPHICS_BENCHMARKS.md|V
PERF-10|P0|PERF-02|Frame-time measurement on mid-range Android|Real numbers from owner device|B
PERF-11|P0|PERF-10|30-minute thermal session|No runaway heat or memory|B
PERF-12|P1|PERF-10|Android TV measurement|Menu and song stable|B
PERF-13|P1|CORE-09|Shader warm-up before the song|No hitch in first bars (M34 and M35: nothing is built after the loading cover)|I
PERF-14|P2|NEON-01|Merge booth screens into one draw|Fewer draws (two draws of sixty)|X
PERF-15|P2|CRWD-05|Cull crowd behind the camera|Camera 5 cheaper (only people in the picture are drawn)|I
PERF-16|P2|CORE-10|Battery saver honours reduced rate|Venue at 30 Hz (the venue never goes above 30)|I
PERF-17|P0|PERF-01|Crowd before resolution; several steps at once; level remembered|Stable within a few seconds|I
PERF-18|P0|PERF-04|Venue drawn over two screen updates at 30 Hz levels|Same picture, half the peak|I
PERF-19|P0|PERF-02|Performer triangles follow their size in the picture|Under 0.2 % of pixels change|I
PERF-20|P1|PERF-04|Large surfaces drawn after what covers them|Same picture|I
CORE-16|P0|PERF-18|Ultra replaces Detailed as the 3D choice; Detailed is the safety net|Existing players moved over; failure remembered|I
CHAR-01|P0||Anatomical performer from CC0 MakeHuman data|53 bones, correct proportions|I
CHAR-02|P0|CHAR-01|Performer shader: skin, cloth, leather, hair, eyes, metal|Surfaces distinguishable at camera 4|I
CHAR-03|P0|CHAR-01|Neon DJ: jacket, trousers, shoes, headphones, hair|Readable silhouette at camera 1|I
CHAR-04|P0|CHAR-03|Jacket seam and sleeve paint cleaned up|No jagged colour edges|I
CHAR-05|P1|CHAR-03|Proper sneakers in place of foot-shaped shoes|Sole, toe cap, laces|I
CHAR-06|P1|CHAR-03|Layered hair built from individual locks|No helmet look in close view|I
CHAR-07|P1|CHAR-03|Eyelids, lashes and blinking|Natural blink rhythm|I
CHAR-08|P1|CHAR-03|Facial expressions from CC0 units|Focus, smile, singing along|I
CHAR-09|P1|CHAR-01|Armpit and shoulder correction for raised arm|No light leak or pinching|T
CHAR-10|P1|CHAR-01|Wrist and forearm twist bones|No candy-wrapper twist|I
CHAR-11|P0|CHAR-01|Ibiza DJ: man in print shirt, sunglasses, swept hair|Own silhouette, not a recolour|I
CHAR-12|P0|CHAR-01|Metal band: guitarist (owner priority, replaces old guitarist)|Replaces the old guitarist in Ultra|I
CHAR-13|P0|CHAR-12|Metal band: drummer (owner priority)|New performer|I
CHAR-14|P0|CHAR-12|Metal band: singer (owner priority)|New performer|I
CHAR-23|P0|CHAR-12|Metal band: bass player with own bass (owner request)|Bass held and plucked|I
CHAR-22|P0|CHAR-01|Metal DJ: bearded, long-haired, tattooed|Used until the band replaces the DJ|I
CHAR-15|P1|CHAR-11|Ibiza live percussionist|New performer|I
CHAR-16|P1|CHAR-03|Neon keytar or synth guest|New performer|T
CHAR-17|P2|CHAR-03|Four outfits per performer, band matched (owner request)|Changed when a song loads|I
CHAR-18|P2|CHAR-06|Hair and cloth secondary motion|Follows movement, no jitter|P
CHAR-19|P1|CHAR-02|Face picture per performer: pores, lips, make-up, freckles, stubble, scars|Every face its own|I
CHAR-24|P1|CHAR-08|Eight expressions (clenched, singing, half smile added) and own bone structure|Readable in close cameras|I
CHAR-25|P1|CHAR-12|Band looks: red-black hair and choker, blond with beard, undercut with earrings and printed shirt|Three distinct silhouettes|I
CHAR-20|P2|CHAR-02|Tattoo and print decals, original art|No third-party marks|I
CHAR-21|P1|CHAR-01|Several body types and skin tones|Cast varied across venues|P
ANIM-01|P0|CHAR-01|Two-bone arm IK with elbow control|Bone lengths constant|V
ANIM-02|P0|ANIM-01|DJ action plan: EQ, fader, cue, headphones, browse, look up, lift|All seven play|V
ANIM-03|P0|ANIM-02|Settles when the music stops|Hand moves under 2 cm per second|V
ANIM-04|P0|ANIM-02|No hand jumps between actions|Under 12 cm per frame|V
ANIM-05|P1|ANIM-02|Finger contact with actual knob, fader and jog wheel|Fingertip within 1 cm|V
ANIM-06|P1|ANIM-05|Controls move with the hand|Fader and platter follow|V
ANIM-07|P1|ANIM-02|Weight shift and foot steps|Feet planted, no sliding|P
ANIM-08|P1|ANIM-02|Actions chosen from song sections|Lift on drops, cue in breaks|I
ANIM-09|P0|CHAR-12|Guitar: fretting hand follows neck, strumming on hits|Both hands on instrument|I
ANIM-10|P0|CHAR-13|Drums: sticks meet the right drum on the beat|Contact on hit frame|I
ANIM-11|P0|CHAR-14|Singer: microphone handling, stance, headbanging|Convincing instrument contact|I
ANIM-12|P1|CHAR-15|Percussion hand contact|Hands land on skins|V
ANIM-13|P2|ANIM-02|Occasional glance and wave to crowd|Rare, never at fixed interval|I
ANIM-14|P2|ANIM-02|Reaction to streak and miss|Presentation only|I
ANIM-15|P2|CHAR-07|Eye focus on hands or crowd|Eyes and head agree|I
ANIM-16|P2|ANIM-02|Pose freeze and resume on pause|No snap on resume|I
ANIM-17|P0|ANIM-11|Singer follows detected vocals; own acts in instrumental parts|Microphone up 0.3 s before the voice, no flapping|I
ANIM-18|P1|ANIM-04|Half tempo and smaller movement for calm songs|Stage only; ordinary songs unchanged|I
ANIM-19|P1|ANIM-13|Moments chosen by the sound of the song (claps, headphones, hair)|On the beat, no hand jumps|I
NEON-01|P0||Prism portal, LED wall, speaker stacks, line arrays|New stage in game and menu|I
NEON-02|P0|NEON-01|DJ booth with four players and mixer at true size|Score display fits its front|I
NEON-03|P0|NEON-01|Moving heads with programmed looks|Glide, never jump; DJ kept clear|I
NEON-04|P0|NEON-01|Hall: leaning ribs, slat walls, prism ceiling|Replaces old side walls|I
NEON-05|P1|NEON-04|New balconies in the hall's own language (still crowd, owner's choice)|Old gallery removed|I
NEON-06|P1|NEON-04|Bar, entrances and backstage doors|Room feels used|I
NEON-07|P1|NEON-01|LED wall shows several looks per song|Changes on section, centre calm|I
NEON-08|P1|NEON-01|Stage deck detail: cables, tape, monitors, flight cases|Seen in camera 4|I
NEON-09|P1|NEON-04|Floor: polished concrete with inlaid light lines|New floor material|I
NEON-10|P1|NEON-04|Crowd barrier matching the venue|Old barrier removed|I
NEON-11|P1|NEON-05|VIP tables and dancers on side podiums|Outside lanes|T
NEON-12|P2|NEON-03|Laser fan on drops|Never over the lanes; reduced-motion aware|I
NEON-13|P2|NEON-03|Cold fog on drops (M33)|Notes remain readable|I
NEON-14|P1|NEON-04|Menu composition for new hall|Sign, stage and crowd framed|P
NEON-15|P1|NEON-14|New MIDI CLUB sign for Ultra|Real tubes and mounting|T
NEON-16|P1|NEON-03|Beams not washing over the score|Contrast above 4.5|I
NEON-17|P1|NEON-04|Rear of hall for DJ-view camera|Doors, lights, bar behind crowd (that camera looks down and hardly shows the rear)|X
NEON-18|P2|NEON-01|Portrait framing of ring content|Prism visible above DJ|T
NEON-19|P0|NEON-04|Owner review of Neon as quality baseline|Approved or change list|B
NEON-20|P1|NEON-07|LED wall and booth strips show the measured spectrum|Bass left, treble right, falling peaks|I
IBIZ-01|P0|NEON-19|Concept: white timber and sailcloth stage on the beach|Sketch capture approved internally|I
IBIZ-02|P0|IBIZ-01|Stage architecture with curved sail canopies|Not a box or truss copy|I
IBIZ-03|P0|IBIZ-01|Sea with waves, foam and sun path|No tiling|I
IBIZ-04|P0|IBIZ-01|Sky: sunset to night over the song|Smooth, no banding|I
IBIZ-05|P0|IBIZ-03|Islands and coastline with depth haze|Layered silhouettes|I
IBIZ-06|P1|IBIZ-03|Boats at anchor and under way|Slow, scaled correctly|I
IBIZ-07|P1|IBIZ-04|Occasional plane and birds|Rare|I
IBIZ-08|P1|IBIZ-02|Palms with wind|Instanced, natural bend|I
IBIZ-09|P1|IBIZ-02|Sand with footprints and boardwalk|Replaces hall floor|I
IBIZ-10|P1|IBIZ-02|Driftwood DJ booth with shells and plants|Own design|I
IBIZ-11|P1|IBIZ-02|Beach bars, parasols, daybeds|Outside lanes|I
IBIZ-12|P1|IBIZ-02|Festoon lights and torches|Warm light at night|I
IBIZ-13|P1|IBIZ-02|Weatherproof line arrays and side towers|Different from Prism|I
IBIZ-14|P2|IBIZ-04|Fireworks on the final section|Behind the stage|I
IBIZ-15|P1|IBIZ-02|Ibiza lighting looks|Sun first, fixtures later|I
IBIZ-16|P1|IBIZ-02|Ibiza menu scene|Same venue, framed for panel|I
IBIZ-17|P1|IBIZ-02|Ibiza mobile ladder|Stable default level|P
IBIZ-18|P1||Beach bars close off the empty sides|Menu and game, all cameras|I
METL-01|P0|NEON-19|Concept: disused foundry turned arena|Own architecture|I
METL-02|P0|METL-01|Hall: brick piers, gantry crane, steel roof|Not Prism ribs|I
METL-03|P0|METL-01|Stage: grated deck, catwalk, amp wall|Depth for four players|I
METL-17|P0|CHAR-14|Metal stage for the band; score display gets a new home|Score readable in all cameras|I
METL-18|P0|METL-17|Setting DJ or Band in Metal, Band as default (owner)|Persisted, sv/en, Stable unaffected|I
METL-04|P0|CHAR-12|Electric guitar and bass, original designs|Correct scale, strings, hardware|I
METL-05|P0|CHAR-13|Full drum kit on riser|Usable by the drummer|I
METL-06|P1|METL-03|Amplifiers and cabinets, no brand names|Original faces|I
METL-07|P1|METL-03|Flame jets|Lit surroundings; not over lanes|I
METL-08|P1|METL-03|Spark showers|GPU particles|I
METL-09|P1|METL-03|Low smoke across the deck|Soft at geometry|I
METL-10|P1|METL-02|Tungsten blinders and hard white light|Different from neon colours (M35)|I
METL-11|P1|METL-02|Molten-metal channel as hero light|Signature of the venue|I
METL-12|P1|METL-02|Chains, hooks and banners with original art|No third-party marks|P
METL-13|P1|METL-02|Rust, soot and wet concrete materials|No flat colours|I
METL-14|P1|METL-03|Mosh pit and raised horns|Crowd differs from Neon|I
METL-15|P1|METL-02|Metal menu scene|Same venue|I
METL-16|P1|METL-02|Metal mobile ladder|Stable default level|P
METL-19|P1||Poster and sticker walls behind the torches|Original art only; seen from every camera|I
KIDS-01|P1|NEON-19|Ultra path for Kids renderer|HDR, grade and light active|I
KIDS-02|P1|KIDS-01|Club: toy-like materials and soft light|Same shapes, richer surface|I
KIDS-03|P1|KIDS-01|Beach: water, sky and palms|Playful|I
KIDS-04|P1|KIDS-01|Studio: warm practical lights|Playful|I
KIDS-05|P1|KIDS-01|Space: planets, nebula, rim light|Playful|I
KIDS-06|P1|KIDS-01|Blob characters: subsurface look, squash and stretch|Identity kept|I
KIDS-07|P1|KIDS-01|Contact shadows|Nothing floats|I
KIDS-08|P2|KIDS-01|Confetti and bubbles on streaks|Notes readable|I
KIDS-09|P1|KIDS-01|Kids mobile ladder|Stable default level|P
KIDS-10|P2|KIDS-01|Kids menu in Ultra|Matches game|I
KIDS-11|P1|KIDS-06|Kids hosts really play and dance; scenery choice in the start menu|Hands visible, moves differ|I
CRWD-01|P0|CHAR-01|New crowd bodies from CC0 data, three detail levels|Replaces old crowd in Ultra|I
CRWD-02|P0|CRWD-01|Varied build, height, skin, hair and clothes|No visible clones side by side|I
CRWD-03|P0|CRWD-01|Baked dance clips on GPU|Eight or more, offset timing|I
CRWD-04|P1|CRWD-03|Hands up, clapping, phones, cheering|Follows energy|I
CRWD-05|P1|CRWD-01|Distant layer lit like the near one|No visible seam (old flat cards gone since M32)|I
CRWD-06|P1|CRWD-02|Venue-specific clothing|Club, beach, metal|I
CRWD-07|P0|CRWD-01|Lanes and camera kept free of people|Test on every camera|P
CRWD-08|P1|CRWD-04|Reaction to drops and pauses|Calms when music stops|I
CRWD-09|P1|CRWD-01|Stage-lit crowd (existing models)|Colour from stage side|V
CRWD-10|P2|CRWD-04|Phone lights in breaks|Sparse, warm|I
CRWD-11|P1|CRWD-01|Balcony audience from new models|Matches floor crowd|I
LANE-01|P1|REND-06|Lane surface: dark glass with soft venue reflection|Notes contrast unchanged (M35)|V
LANE-02|P1|LANE-01|Lane frame rebuilt as stage hardware|Same dimensions (M35: bevels and soft light beside the lanes)|I
LANE-03|P1|LANE-01|Note material: machined pad with rim light|Same colours and size (M35)|V
LANE-04|P1|LANE-03|Hit effect: ring, sparks, light spill|Under 250 ms, no cover|I
LANE-05|P1|LANE-03|Hold trail as light ribbon|End point exact (M35)|V
LANE-06|P1|LANE-03|Bomb and extra-mode notes|Recognised instantly (M35)|V
LANE-07|P1|LANE-04|Streak escalation|Venue reacts, lane stays calm|I
LANE-08|P1|LANE-03|Accessible palette in Ultra|Distinct in simulation (M35: seen with eight lanes)|I
LANE-09|P2|LANE-04|Miss feedback|Clear, not punishing (ring turns red, MISS beside the lane)|I
CAM-01|P0|NEON-04|Game cameras 1, 3, 4 and 5 in Neon|Stage visible, nothing in front of lane|I
CAM-02|P1|NEON-04|Camera 2 and auto camera in Neon|Same standard|I
CAM-03|P0|NEON-04|Portrait phone|DJ and score readable|I
CAM-04|P0|NEON-04|Landscape phone|DJ and score readable|I
CAM-05|P1|NEON-04|Tablet and TV layouts|Checked at 4:3 and 1080p|I
CAM-06|P1|NEON-04|Balcony no longer fills side cameras|Under 15 percent of frame|I
CAM-07|P2|CAM-02|Gentle camera life on cuts|Off with reduced motion|T
CAM-08|P1|CORE-14|Versus split view|Unchanged gameplay view|V
CAM-09|P2|CAM-03|Eight-pad layouts|All cameras|I
CAM-10|P2|CAM-02|Chart Studio preview unaffected|Same as before|T
MENU-01|P1|CORE-01|Own menu design: hierarchy, type, icons, venue accents|Works in every venue|V
MENU-02|P1|MENU-01|All 12 screens in six view sizes|No cut text or controls outside|I
MENU-03|P1|MENU-01|TV remote focus and Versus menus in the new design|Focus always visible|V
MENU-06|P1|MENU-05|Camera above the stage and cross-faded automatic cuts (owner request)|Drummer and DJ hands visible; notes never fade|I
MENU-05|P1|MENU-01|Performers framed beside the menu panels|Visible on wide screens in all three venues|I
MENU-07|P1|MENU-01|Same menus and placements in Simplified, High, Adult and Kids (owner request)|Identical boxes in 2D and 3D|V
CHAR-30|P1|CHAR-01|Performers lit by the shifting stage light (owner request)|No flashes; faces readable|I
REL-20|P0|CORE-01|Updates never mix old and new files|Update test passes|V
PLAY-01|P0|CORE-01|Stray presses cost the streak and a little groove (owner request)|Play rules test passes|V
CAM-11|P1|CAM-02|Automatic camera tours all views, also when chosen mid-song (owner request)|Several views in any song|V
CHAR-31|P1|CHAR-01|Audience stands on the ground in every venue (owner report)|Legs visible from the side|V
CON-01|P1|MENU-01|Concert mode: setlists, analysis ahead, stage and level per song, total (owner request)|A whole concert passes in the browser test|V
STU-01|P1|CORE-01|Studio: waveform behind the notes, play test in the game, tabs, right version (owner request)|Studio browser test passes|V
STU-02|P1|CORE-01|Hard clearly thinner than Expert|At most 88 % of Expert in Glory Days|V
STU-03|P2|STU-01|Studio: mark uncertain notes, jump, approve, remove|Studio browser test passes|V
STU-04|P2|STU-03|Studio: find similar bars and copy a correction to them|Usable on a real song|V
CHAR-32|P1|CHAR-30|Performers change colour with the light, also in the menu (owner request)|Visible in four menu pictures per stage|V
KIDS-90|P1|CORE-01|Kids song view: Adult's places and hit effects (owner request)|Same boxes in both|V
PERF-90|P0|CORE-01|Level per scene, low start, climbs during the song (owner request)|Unit test with made-up devices|I
MENU-04|P2|MENU-01|Smallest phone: readable Graphics settings|Text at least 10 px (reached 8.7 and up, was 3.6; scrolls)|I
QA-01|P0||Parallel test runner|One command|V
QA-02|P0|CORE-01|Browser test of Ultra switching and fallback|Passes|V
QA-03|P0|CHAR-01|Performer and stage test|Passes|V
QA-04|P0|QA-01|Real capture tool for all profiles and views|Used for each milestone|V
QA-05|P0|QA-01|Milestone packaging with integrity check|ZIP outside repo, never overwritten|I
QA-06|P1|CORE-02|Stable and Beta player data check|Same profile opens in both|V
QA-07|P1|CORE-01|Swedish and English texts|Both complete|I
QA-08|P1|QA-04|Image difference check for Detailed|Threshold reported|T
QA-09|P0|PERF-02|Android debug build with Ultra|Installs and starts|B
QA-10|P0|QA-09|Pause, resume, call, screen lock|Audio and venue return|B
QA-11|P1|QA-09|Offline start with Ultra selected|Works after first load|V
QA-12|P1|CHAR-01|License records for each source|GRAPHICS_ASSETS.md complete|I
QA-13|P1|QA-01|Local-audio test: resolve old mismatch about service worker on localhost|Passes without weakening it|T
QA-14|P1|QA-04|README screenshot workflow repaired|Valid YAML; owner decides|B
QA-15|P0|NEON-19|Final owner review of all venues|Approved|B
'''
S=dict(V=V,I=I,P=P_,T=T,B=B,X=X);rows=[[c.strip() for c in l.split('|')] for l in R.strip().splitlines()];ids=[r[0] for r in rows]
assert len(set(ids))==len(ids)
for r in rows:
    assert len(r)==6,r
    assert r[0].split('-')[0] in AREAS,('no section for',r[0])
    for d in filter(None,r[2].split(',')):assert d in ids and d!=r[0],(r[0],d)
n={s:sum(S[r[5]]==s for r in rows) for s in S.values()}
o=['# Graphics roadmap','','Generated by `tools/build-roadmap.py`. Ultra is a visual **remake**, not a remaster: every venue, performer and prop is rebuilt.','',f'{len(rows)} tasks: '+', '.join(f'{v} {k}' for k,v in n.items())+'.','',
'Status: VERIFIED = automated check passes and it was seen in captures. IMPLEMENTED = in the game, still lacking part of its verification. BLOCKED = needs the owner or a physical device. DROPPED = decided against, with the reason in the row. Commit references: `git log --grep`, milestones in GRAPHICS_PROGRESS.md.','']
for a,(t,req,test,vis) in AREAS.items():
    o+=[f'## {a}: {t}','',f'Requirements: {req}  ',f'Tests: {test}  ',f'Visual check: {vis}','','| ID | Prio | Depends on | Task | Accepted when | Status |','|---|---|---|---|---|---|']+[f'| {r[0]} | {r[1]} | {r[2] or "none"} | {r[3]} | {r[4]} | {S[r[5]]} |' for r in rows if r[0].split('-')[0]==a]+['']
p=Path(__file__).resolve().parents[1]/'GRAPHICS_ROADMAP.md';x='\n'.join(o)
if '--check' in sys.argv:assert p.read_text()==x,'Run tools/build-roadmap.py';print('Roadmap OK',n)
else:p.write_text(x);print(len(rows),n)
