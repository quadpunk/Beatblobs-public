#!/usr/bin/env python3
"""Edit version.json then run this tool; CI verifies all release version stamps."""
import argparse, json, pathlib, re
root=pathlib.Path(__file__).resolve().parents[1]
a=argparse.ArgumentParser();a.add_argument('--check',action='store_true');args=a.parse_args()
v=json.loads((root/'version.json').read_text());name=v['name'];code=v['code']
if not re.fullmatch(r'\d+\.\d+\.\d+',name) or type(code) is not int or code<1: raise SystemExit('Invalid version.json')
rules={
 'app/build.gradle':[(r'(?m)^([ \t]*versionCode )\d+',rf'\g<1>{code}'),(r"(?m)^([ \t]*versionName )'[^']+'",rf"\g<1>'{name}-public'")],
 'app/src/main/assets/www/index.html':[(r"const BUILD='[^']+';",f"const BUILD='v{name}-public';"),(r'manifest\.webmanifest\?v=[^"]+',f'manifest.webmanifest?v={name}')],
 'app/src/main/assets/www/editor.html':[(r'MIDI-Beat · \d+\.\d+\.\d+',f'MIDI-Beat · {name}')],
 'app/src/main/assets/www/sw.js':[(r"const V=PREFIX\+'[^']+';",lambda m: f"const V=PREFIX+'{name}-public" + (m[0].split("-build-",1)[1].split("'",1)[0].join(["-build-", ""]) if "-build-" in m[0] else "") + "';")]}
changed=[]
for file,fixes in rules.items():
 p=root/file;old=p.read_text();new=old
 for pattern,replacement in fixes:
  new,n=re.subn(pattern,replacement,new)
  if n!=1: raise SystemExit(f'Expected exactly one version stamp: {file}: {pattern}')
 if new!=old:
  changed.append(file)
  if not args.check:p.write_text(new)
if args.check and changed:raise SystemExit('Version mismatch: '+', '.join(changed))
print(f'PASS: version {name} / {code}')
