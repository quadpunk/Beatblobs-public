# Benchmarks

## M25: performers

Triangles never seen from any direction in eight poses, removed by `tools/trim-performer.cjs`: neon 17 %, ibiza 9 %, metal 21 %, singer 20 %, guitarist 23 %, bassist 21 %, drummer 10 %; phone versions 5 to 10 %.
Skeleton and movement of the whole band in JavaScript: 0.16 ms per update on this computer, so fewer finger or arm updates would give nothing measurable.

New faces, two performers alone at 640x640, software WebGL, two rounds: with faces and outfits: stage distance 75 to 91 ms (+22 %), close 69-74 to 84-86 ms (+13 to 23 %). This is relative cost for the performers only, not for a
whole picture, and says nothing about a real GPU. All 14 files together grew from 23.5 to 25.7 MB (seven are used per device type).

## M19: Ultra against Detailed (software WebGL, only to rank the rows, two runs at a time)

| View | Scene | Detailed | Ultra first level | Middle | Lowest |
|---|---|---|---|---|---|
| mobile | Metal | 139 ms, 813 draws | 152 ms, 111 draws | 139 ms | 96 ms |
| mobile | Neon | 172 ms, 643 draws | 159 ms, 192 draws | 128 ms | 79 ms |
| desktop | Ibiza | 168 ms, 797 draws | 245 ms, 96 draws | 178 ms (level 3) | 96 ms |
| desktop | Metal | 190 ms, 800 draws | 337 ms, 115 draws | 214 ms (level 3) | 130 ms |

On phones Ultra starts at about the cost of Detailed; on computers it starts higher and comes down to it. The lowest level costs 31 to 54 % less. These are whole pictures: the split
into two halves needs a lane above 40 fps and is therefore never active here.

Scene picture at level 4, 960x540, before and after M19: Metal 233/205 to 149 ms, Ibiza 141/139 to 97/99 ms, Neon 151 (second reading) to 132 ms. Neon at level 0 with
reflection: 387 to 287 ms. Metal went from 619k to 367k triangles at 1280x720.

Measure with `tools/profile-ultra.cjs scene level [parts]`.

## Owner's laptop, before M10 (the only physical reading so far)

Intel 1360P with Iris Xe, 16 GB, on battery, standard resolution, Neon, camera 1. Read from the game's overlay in the owner's picture:
58 fps, worst 34 ms, 110+3.8 draws, 161k triangles, lane at 1.25x, venue 20 Hz at 55 % (the lowest step then).
A video of Metal from the owner (30 pictures a second) shows the stage unchanged in every third picture, which agrees with 20 Hz.
M10 has not been measured on that computer.

Closer standard camera (12 m, about 30 %), software WebGL, 640x360, level 4: Neon 167 to 150 ms and 557k to 518k triangles (one round);
Metal 217-233 to 233 ms, no gain. Moving closer is mainly a visual choice.

## Software WebGL

The times below come from software WebGL on a server CPU. They only rank settings against each other and say nothing about real frame rate.

## Before the new stage (HDR chain on the old Neon venue, camera 1)

| View | Mode | Mean ms | p95 ms | Draws | Triangles (k) |
|---|---|---|---|---|---|
| desktop | detailed | 265.3 | 300 | 643 | 345 |
| desktop | ultra L0 | 566.7 | 683.3 | 1130 | 613 |
| desktop | ultra L2 | 400 | 416.7 | 650 | 534 |
| desktop | ultra L3 | 379.1 | 433.3 | 636 | 530 |
| desktop | ultra L6 | 271.2 | 316.6 | 624 | 527 |
| desktop | ultra L8 | 213.1 | 250.1 | 634 | 529 |
| mobile | detailed | 237.2 | 300 | 650 | 345 |
| mobile | ultra L0 | 333.3 | 400 | 650 | 534 |
| mobile | ultra L3 | 256.1 | 283.4 | 649 | 533 |
| mobile | ultra L7 | 163.9 | 200 | 640 | 532 |

Samples per row: 12, 5, 8, 8, 11, 14, 13, 9, 11, 18. With so few frames, treat small differences as noise.

## Scene size with Prism (desktop, level 0, from captures)

| Scene | Draws | Triangles (k) |
|---|---|---|
| game-desktop-cam1 | 200 | 718 |
| game-desktop-cam4 | 196 | 794 |
| game-desktop-cam3 | 200 | 797 |
| game-desktop-cam5 | 177 | 794 |
| game-landscape-cam1 | 169 | 587 |
| game-portrait-cam1 | 163 | 587 |
| menu-desktop-cam1 | 63 | 440 |
| menu-desktop-cam3 | 63 | 645 |

## With Prism (new stage and DJ, camera 1)

| View | Mode | Mean ms | p95 ms | Draws | Triangles (k) | Frames |
|---|---|---|---|---|---|---|
| desktop | detailed | 262.1 | 300 | 643 | 345 | 11 |
| desktop | ultra L0 | 486.1 | 599.9 | 200 | 718 | 6 |
| desktop | ultra L2 | 385.4 | 516.7 | 161 | 583 | 8 |
| desktop | ultra L3 | 313.3 | 400 | 151 | 579 | 10 |
| desktop | ultra L6 | 213.1 | 249.9 | 145 | 578 | 14 |
| desktop | ultra L8 | 195.5 | 250 | 146 | 578 | 15 |
| mobile | detailed | 193.3 | 233.3 | 646 | 345 | 15 |
| mobile | ultra L0 | 269.7 | 366.6 | 157 | 581 | 11 |
| mobile | ultra L3 | 226.9 | 283.3 | 156 | 581 | 13 |
| mobile | ultra L7 | 175.5 | 216.6 | 152 | 580 | 17 |

Prism needs about 80 % fewer draws than the first Ultra version at level 0. At full level Ultra costs more than Detailed; at the lowest levels it costs less. Triangles are too high for phones until PERF-02 is done.

## Needed from a physical device

Model, Android and WebView version, average and 1 % low frame rate at each level, 30-minute temperature behaviour, memory after five songs.

## Android status

Pending. No APK has been built or tested with Ultra in this environment.
