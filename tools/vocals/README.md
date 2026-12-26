# Singing detection

Finds when somebody sings in a song, for the singer on Ultra's Metal stage. Runs on the player's device only.

## Model

The vocal network of [Spleeter](https://github.com/deezer/spleeter) 2stems by Deezer: MIT licence, model weights included. It was made to separate
voices from mixed music, which is the question asked here. The file is built from the ONNX conversion published by
[sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (`sherpa-onnx-spleeter-2stems-fp16.tar.bz2`); all 54 weight groups were compared with Deezer's own checkpoint and match.

Tried and rejected: YAMNet (Apache-2.0). Its singing classes stay close to zero when a band plays along.

## Build

```bash
python3 tools/vocals/build.py path/to/vocals.fp16.onnx
```

Writes `vocals/model.bin` and puts the compiled `kernel.c` into `vocals/worker.js`. Needs clang with wasm32, numpy and onnx.

## Method

1. Spectrum of both channels, 0 to 5.5 kHz, 11.9 seconds at a time; the network gives the share of voice in every point.
2. Energy of mix and voice per tenth of a second, 86 to 4300 Hz.
3. `segments()` in `vocals.js`: separate start and stop limits, short averaging, joining of short gaps, removal of short or weak finds.
4. `plan()`: microphone up 0.30 s before the voice, held in pauses under 2.8 s, down 0.45 s after the last word.

## Measured (2026-12-25)

79 songs with known word times ([JamendoLyrics](https://github.com/f90/jamendolyrics), used for measuring only, not included). Limits were chosen on one half and checked on the other.

| | |
|---|---|
| Right state, share of time (short breaths count as singing) | 92 % |
| Found singing that is singing / singing that was found | 93 % / 95 % |
| Start of a phrase within one second | 71 %, median 0.13 s early |
| Microphone raises per minute | 1.3 |
| One minute of music, desktop processor in a cloud container | about 3.4 s |
| Memory while analysing | about 87 MB plus the sound |
| Phone | not measured |

Known mistakes: lead synths taken for voices (two of the six demo songs); the singer then performs to the melody.
