#!/usr/bin/env python3
"""Generate midi/devices-data.js from the canonical midi/devices.json."""
import json, pathlib
d = pathlib.Path(__file__).resolve().parents[1] / 'app/src/main/assets/www/midi'
db = json.loads((d / 'devices.json').read_text(encoding='utf-8'))
ids = [x['id'] for x in db['devices']]
assert len(ids) == len(set(ids)), 'duplicate device id'
(d / 'devices-data.js').write_text('window.MB_DEVICE_DB=' + json.dumps(db, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
