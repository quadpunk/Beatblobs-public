#!/usr/bin/env python3
"""Verify a completed capture and copy only README.md and its PNG images."""
import argparse
import pathlib
import re
import shutil
import struct
import zlib

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("capture", type=pathlib.Path)
parser.add_argument("--project", type=pathlib.Path, default=pathlib.Path(__file__).resolve().parents[1])
args = parser.parse_args()
capture = args.capture.resolve()
project = args.project.resolve()

def fail(msg):
    raise SystemExit(msg)

def check_png(p):
    data = p.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        fail(f"Not a PNG: {p.name}")
    pos = 8
    seen_header = seen_data = seen_end = False
    while pos + 12 <= len(data):
        size = struct.unpack_from(">I", data, pos)[0]
        end = pos + 12 + size
        if end > len(data):
            fail(f"Truncated PNG: {p.name}")
        kind = data[pos+4:pos+8]
        payload = data[pos+8:pos+8+size]
        crc = struct.unpack_from(">I", data, pos+8+size)[0]
        if zlib.crc32(kind + payload) & 0xFFFFFFFF != crc:
            fail(f"Corrupt PNG chunk: {p.name}")
        if kind == b"IHDR":
            if pos != 8 or size != 13:
                fail(f"Invalid PNG header: {p.name}")
            width, height = struct.unpack_from(">II", payload)
            if not (0 < width <= 8192 and 0 < height <= 8192):
                fail(f"Invalid screenshot size: {p.name}")
            seen_header = True
        elif kind == b"IDAT":
            seen_data = True
        elif kind == b"IEND":
            if size or end != len(data):
                fail(f"Invalid PNG end: {p.name}")
            seen_end = True
            break
        pos = end
    if not (seen_header and seen_data and seen_end):
        fail(f"Incomplete PNG: {p.name}")

readme = capture / "README.md"
if not readme.is_file() or readme.is_symlink():
    fail("Capture README.md is missing")
text = readme.read_text(encoding="utf-8")
if "# MIDI-Beat" not in text or "New MIDI-Beat menu screenshot pending" in text or "New MIDI CLUB screenshot pending" in text:
    fail("Capture README is not finalized")
refs = set(re.findall(r"\]\((docs/images/[^)]+)\)", text))
if not refs or any(not re.fullmatch(r"docs/images/[A-Za-z0-9._-]+\.png", name) for name in refs):
    fail("Invalid or missing README image references")
required = {
    "docs/images/banner.png",
    "docs/images/high-neon-start.png",
    "docs/images/high-neon-start-portrait.png",
    "docs/images/high-neon-menu.png",
    "docs/images/high-ibiza-menu.png",
    "docs/images/high-metal-menu.png",
    "docs/images/chart-studio-desktop.png",
    "docs/images/chart-editor-landscape.png",
}
if not required <= refs:
    fail("Capture is missing one or more current UI views")
for name in sorted(refs):
    p = capture / name
    if not p.is_file() or p.is_symlink() or not p.resolve().is_relative_to(capture):
        fail(f"Missing or invalid image: {name}")
    check_png(p)
# Refuse unexpected entries, and copy only after validating every image first.
actual = {p.relative_to(capture).as_posix() for p in capture.rglob("*") if p.is_file()}
if actual != refs | {"README.md"}:
    fail("Unexpected files or missing referenced images in the capture")
for name in sorted(refs) + ["README.md"]:
    dest = project / name
    if not dest.resolve().is_relative_to(project) or dest.is_symlink():
        fail(f"Invalid destination: {name}")
for name in sorted(refs) + ["README.md"]:
    dest = project / name
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(capture / name, dest)
print(f"Updated README.md and {len(refs)} verified PNGs; nothing else changed.")
