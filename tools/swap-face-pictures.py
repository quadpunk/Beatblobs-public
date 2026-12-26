#!/usr/bin/env python3
"""New face pictures into the finished performers, everything else in the files untouched (so trim-performer.cjs need not run again).
   python3 tools/swap-face-pictures.py BAKED_DIR     where build-performer.py --out BAKED_DIR has written"""
import re,sys
from pathlib import Path
to=Path(__file__).resolve().parents[1]/'app/src/main/assets/www/graphics';find=re.compile(r'"picture":\s*"([A-Za-z0-9+/=]+)"')
for f in sorted(Path(sys.argv[1]).glob('ultra-performer-*.js')):
    a,b=(p.read_text() for p in (f,to/f.name));x,y=find.findall(a),find.findall(b);assert len(x)==len(y)==1,f.name
    (to/f.name).write_text(b.replace(y[0],x[0]));print(f.name,len(y[0]),'->',len(x[0]))
