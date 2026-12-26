#!/usr/bin/env python3
"""Complete cumulative owner package: python3 tools/package-milestone.py --name M01-Architecture [--out DIR]
Contains the committed files, without the working files in PRIVATE unless --handover is given, plus DELIVERY.md. Written outside the repository; an existing package is never overwritten."""
import argparse,hashlib,json,re,subprocess,sys,zipfile
from pathlib import Path
R=Path(__file__).resolve().parents[1];a=argparse.ArgumentParser();a.add_argument('--name',required=True);a.add_argument('--out',default=str(R.parent/'delivery'));a.add_argument('--base',default='0aad11a');a.add_argument('--handover',action='store_true',help='include the working files for a new agent or developer');A=a.parse_args()
git=lambda *x:subprocess.run(['git','-C',str(R),*x],check=True,capture_output=True).stdout
assert re.fullmatch(r'M\d\d-[A-Za-z0-9-]+',A.name),'Name like M02-Lighting'
if git('status','--porcelain').strip():sys.exit('Commit first: the package is built from committed files.')
log=git('log',A.base+'..HEAD','--format=%an <%ae>|%cn <%ce>|%B').decode()
assert not re.search(r'co-authored-by|anthropic\.com|claude\.ai',log,re.I),'AI attribution found in local commits'
out=Path(A.out).resolve();assert R not in [out,*out.parents],'The delivery directory must be outside the repository'
version=json.loads((R/'version.json').read_text());version=version['name'];top=f'MIDI-Beat-v{version}-Ultra-{A.name}';dst=out/(top+'.zip')
if dst.exists():sys.exit(f'{dst} exists; packages are never overwritten')
PRIVATE=re.compile(r'(?!)' if A.handover else r'^(\.claude/|(CLAUDE|AGENTS|GRAPHICS_NEXT)\.md$)') # only when the owner asks for a handover
files=[f for f in git('ls-files','-z').decode().split('\0') if f and not PRIVATE.search(f)]
bad=[f for f in files if re.search(r'(^|/)(\.env|.*\.(jks|keystore|p12|pem|apk|aab)$|key\.properties|local\.properties|node_modules/)',f)]
assert not bad,bad
body=b''.join((R/f).read_bytes() for f in files if (R/f).suffix in('.js','.json','.py','.cjs','.md','.yml','.html','.gradle','.properties'))
assert not re.search(rb'gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|sk-ant-[A-Za-z0-9-]{20,}',body),'Possible secret'
ch={'A':[],'M':[],'D':[]}
for l in git('diff','--name-status','--no-renames',A.base,'HEAD').decode().splitlines():k,f=l.split('\t');PRIVATE.search(f) or ch[k].append(f)
sec=lambda t,l:f'\n## {t} ({len(l)})\n\n'+('\n'.join('- `'+f+'`' for f in l) or 'None')+'\n'
note=f'''# {top}

Complete project, commit `{git('rev-parse','--short','HEAD').decode().strip()}`. Compared with Beta commit `{A.base}`.

- Test in a browser: `python3 tools/start-local.py`, open the address it prints, choose Graphics: High (3D).
- Test on Android: build with `./gradlew assembleDebug` or your manual APK workflow.
- Progress `GRAPHICS_PROGRESS.md`, roadmap `GRAPHICS_ROADMAP.md`, tests `GRAPHICS_TESTS.md`, known issues `GRAPHICS_KNOWN_ISSUES.md`,
  licenses `GRAPHICS_ASSETS.md`, Android status and performance `GRAPHICS_BENCHMARKS.md`, screenshots `docs/ultra/`.
- Warning: pushing this to `main` publishes Beta automatically.
'''+sec('Added',ch['A'])+sec('Modified',ch['M'])+sec('Deleted',ch['D'])
out.mkdir(parents=True,exist_ok=True);tmp=dst.with_suffix('.part')
with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for f in files:
        i=zipfile.ZipInfo(top+'/'+f,(2026,1,1,0,0,0));i.external_attr=(0o100755 if (R/f).stat().st_mode&0o100 else 0o100644)<<16;i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,(R/f).read_bytes())
    z.writestr(top+'/DELIVERY.md',note)
with zipfile.ZipFile(tmp) as z:
    assert z.testzip() is None and len(z.namelist())==len(files)+1
    for f in files:assert z.read(top+'/'+f)==(R/f).read_bytes(),f
tmp.rename(dst);h=hashlib.sha256(dst.read_bytes()).hexdigest();(out/(top+'.zip.sha256')).write_text(f'{h}  {dst.name}\n')
print(dst,round(dst.stat().st_size/1e6,1),'MB',len(files)+1,'files, sha256',h,{k:len(v) for k,v in ch.items()})
