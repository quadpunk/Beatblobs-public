"""Copy the exact checked-in game into the desktop bundle; don't alter web/Android."""
from pathlib import Path
import json
import re
import shutil

here = Path(__file__).resolve().parent
root = here.parent
source = root / 'app/src/main/assets/www'
dest = here / 'dist'
version = json.loads((root / 'version.json').read_text())['name']
conf = json.loads((here / 'src-tauri/tauri.conf.json').read_text())
cargo = (here / 'src-tauri/Cargo.toml').read_text()
if conf['version'] != version or not re.search(r'^version = "' + re.escape(version) + r'"$', cargo, re.M):
    raise SystemExit('Desktop version must match version.json')
for path in source.rglob('*'):
    if path.name in {'mididb', 'charts-db.json'} or path.suffix.lower() in {'.mid', '.midi', '.sng', '.chart', '.jks', '.keystore'}:
        raise SystemExit(f'Private asset cannot be bundled: {path}')
if dest.exists():
    shutil.rmtree(dest)
shutil.copytree(source, dest)
shutil.copyfile(here / 'desktop-bridge.js', dest / 'desktop-bridge.js')
for name in ['index.html', 'editor.html']:
    p = dest / name
    html = p.read_text(encoding='utf-8')
    # No service worker: application files are versioned and embedded in the EXE.
    html = re.sub(r'<link\s+rel="manifest"[^>]*>\s*', '', html, count=1)
    assert html.count('<head>') == 1
    html = html.replace('<head>', '<head>\n<script src="desktop-bridge.js"></script>', 1)
    p.write_text(html, encoding='utf-8')
(dest / 'sw.js').unlink(missing_ok=True)
print(f'Staged MIDI-beat {version}: {sum(p.stat().st_size for p in dest.rglob("*") if p.is_file()):,} bytes')
