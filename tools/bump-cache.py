#!/usr/bin/env python3
from pathlib import Path
import re,time,os
p=Path(__file__).resolve().parents[1]/'app/src/main/assets/www/sw.js'
s=p.read_text();stamp=f'{time.time_ns()}-{os.environ.get("GITHUB_RUN_ID","local")}-{os.environ.get("GITHUB_RUN_ATTEMPT","1")}'
s,n=re.subn(r"(const V=PREFIX\+'[^']+?)(?:-build-[^']+)?';",lambda m:m[1]+'-build-'+stamp+"';",s)
assert n==1;p.write_text(s)
# The same stamp in the addresses of the graphics files (assetQuery in index.html).
q=p.with_name('index.html');h,m=re.subn(r"const ASSET_REV='[^']*'",f"const ASSET_REV='{stamp}'",q.read_text(encoding='utf-8'));assert m==1;q.write_text(h,encoding='utf-8')
print('Cache build:',stamp)
