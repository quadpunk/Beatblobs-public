#!/usr/bin/env python3
"""Builds www/vocals/model.bin and the WebAssembly part of www/vocals/worker.js.

Source: Spleeter 2stems (Deezer, MIT), only its vocal network, read from the 16-bit ONNX conversion published by the
sherpa-onnx project (release "source-separation-models", sherpa-onnx-spleeter-2stems-fp16.tar.bz2).
  python3 build.py vocals.fp16.onnx        (needs: pip install onnx numpy, clang with wasm-ld)
"""
import base64, json, pathlib, re, struct, subprocess, sys, tempfile
import numpy as np, onnx
from onnx import numpy_helper as nh

here = pathlib.Path(__file__).resolve().parent
out = here.parents[1] / "app/src/main/assets/www/vocals"
g = {t.name: nh.to_array(t).astype(np.float32) for t in onnx.load(sys.argv[1]).graph.initializer}
for a, b in (("bn5", "bn4"), ("bn6", "bn3"), ("bn7", "bn2"), ("bn8", "bn1"), ("bn9", "bn")):  # shared statistics in the conversion
    for k in ("running_mean", "running_var"):
        g[f"{a}.{k}"] = g[f"{b}.{k}"]
index, blob = [], bytearray()

def add(name, a, bits):
    """a: [groups, values]. Whole numbers of 4 or 8 bits with one scale per group, or 32-bit floats."""
    a = a.reshape(a.shape[0], -1).astype(np.float32)
    while len(blob) % 4: blob.append(0)
    index.append([name, a.shape[0], a.shape[1], bits, len(blob)])
    if bits == 32:
        blob.extend(a.tobytes()); return
    q = 2 ** (bits - 1) - 1
    scale = np.maximum(np.abs(a).max(1), 1e-12) / q
    n = np.clip(np.round(a / scale[:, None]), -q, q).astype(np.int8)
    blob.extend(scale.astype(np.float32).tobytes())
    if bits == 4:
        n = (n.ravel() + 8).astype(np.uint8); n = n[0::2] | (n[1::2] << 4)
    blob.extend(n.tobytes())

LARGE = 4   # bits for the four layers that hold nine tenths of the numbers
for i in range(6):
    s = str(i) if i else ""
    w = g[f"conv{s}.weight"]                       # out, in, ky, kx
    add(f"d{i}w", w, LARGE if w.size > 3e5 else 8); add(f"d{i}b", g[f"conv{s}.bias"][None], 32)
    if i < 5:
        gain = g[f"bn{s}.weight"] / np.sqrt(g[f"bn{s}.running_var"] + 1e-3)
        add(f"d{i}g", gain[None], 32); add(f"d{i}s", (g[f"bn{s}.bias"] - g[f"bn{s}.running_mean"] * gain)[None], 32)
for i in range(1, 7):
    w = g[f"up{i}.weight"].transpose(1, 0, 2, 3)   # out, in, ky, kx
    add(f"u{i}w", w, LARGE if w.size > 3e5 else 8); add(f"u{i}b", g[f"up{i}.bias"][None], 32)
    n = f"bn{i + 4}"; gain = g[f"{n}.weight"] / np.sqrt(g[f"{n}.running_var"] + 1e-3)
    add(f"u{i}g", gain[None], 32); add(f"u{i}s", (g[f"{n}.bias"] - g[f"{n}.running_mean"] * gain)[None], 32)
add("lw", g["up7.weight"][:, 0].reshape(1, -1), 32); add("lb", g["up7.bias"][None], 32)
head = json.dumps({"model": "Spleeter 2stems, vocal network. Copyright (c) 2019-present, Deezer SA. MIT License, see LICENSE-SPLEETER.txt",
                   "index": index}).encode()
head += b" " * (-len(head) % 4)
out.mkdir(exist_ok=True)
(out / "model.bin").write_bytes(struct.pack("<4sI", b"MBV1", len(head)) + head + blob)
with tempfile.TemporaryDirectory() as t:
    subprocess.run(["clang", "--target=wasm32", "-O3", "-msimd128", "-ffast-math", "-nostdlib", "-Wl,--no-entry", "-Wl,--import-memory",
                    "-Wl,--strip-all", "-o", t + "/k.wasm", str(here / "kernel.c")], check=True)
    code = base64.b64encode(pathlib.Path(t + "/k.wasm").read_bytes()).decode()
js = out / "worker.js"
if js.exists():
    js.write_text(re.sub(r"const WASM='[^']*'", lambda _: f"const WASM='{code}'", js.read_text()))
print("model", (out / "model.bin").stat().st_size, "wasm", len(code) * 3 // 4)
