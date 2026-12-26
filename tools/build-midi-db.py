#!/usr/bin/env python3
"""Generate midi/devices-data.js from midi/devices.json, midi/guides.json and midi/led-profiles.json."""
import json, pathlib, sys
d = pathlib.Path(__file__).resolve().parents[1] / 'app/src/main/assets/www/midi'
db = json.loads((d / 'devices.json').read_text(encoding='utf-8'))
ids = [x['id'] for x in db['devices']]
assert len(ids) == len(set(ids)), 'duplicate device id'
db['led_profiles'] = json.loads((d / 'led-profiles.json').read_text())['profiles']
assert all(p['device_id'] in ids for p in db['led_profiles'])
db['guides'] = json.loads((d / 'guides.json').read_text(encoding='utf-8'))
assert {x['guide'] for x in db['devices']} == set(db['guides']), 'guide missing or unused'
output = 'window.MB_DEVICE_DB=' + json.dumps(db, ensure_ascii=False, separators=(',', ':')) + ';\n'
target = d / 'devices-data.js'
if '--check' in sys.argv:
    assert target.read_text(encoding='utf-8') == output, 'stale MIDI database'
else:
    target.write_text(output, encoding='utf-8')
