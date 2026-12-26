"""Synchronize Studio's shared chart/analysis implementation from the game.
Run after changing the game editor or analyzer. No proprietary UI or private song assets."""
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
web=root/'app/src/main/assets/www'
source=(web/'index.html').read_text(encoding='utf-8')
def between(a,b):
    start=source.index(a)
    return source[start:source.index(b,start)]
def line(a):
    start=source.index(a)
    return source[start:source.index('\n',start)]+'\n'
parts=[
    '/* SPDX-License-Identifier: MIT\n * Generated from index.html by tools/sync-studio.py. Do not edit by hand.\n * ADTOF and its model are loaded separately under their own license.\n */\n',
    between('const INS=[','const WIN='),
    between('const LESSONS=[','/* ================= Språk'),
    between('function fft(re,im){','/* ================= 3D'),
    between('function fineBeat(raw,P0){','function openSong(){'),
    line('const GM={'),
    line('const ADULT_LANE_COLORS='),
    between('function readMidi(buf){',"$('bImp').onclick"),
    between('const BBCHART_VERSION=2','function ceOpen(){')
]
# Shared editor uses a few UI hooks; Studio provides a lightweight host instead of game/3D.
core=parts[-1]
start=core.index('function cePlay(){')
end=core.index('function chartEditorTick(now){',start)
core=core[:start]+core[end:]
core=core.replace("ceText('ceSong',T(game.song)+' · '+ce.notes.length+' '+T('noter')+(ce.dirty?' *':''))","ceText('ceSong',game.song+' · '+ce.notes.length+' '+T('noter')+(ce.dirty?' *':''));studioSync()")
core=core.replace('const src=ce.src,bus=ce.bus;ce.src=ce.bus=null;','const src=ce.src,bus=ce.bus;ce.src=ce.bus=null;studioStopSounds();')
core=core.replace("x.fillText(ceZoomLabel()+' · ↑',W-7,bottom+15,Math.max(55,W-left-88))","x.fillText(ceZoomLabel()+' · ↑',W-7,bottom+15,Math.max(55,W-left-88));studioDrawOverview()")
core=core.replace("const {first,count}=ceLaneRange(ce.laneView),left=W<400?38:58","const {first,count}=ceLaneRange(ce.laneView),left=W<400?38:76")
# The sound itself, behind the notes.
core=core.replace("  const segs=tmSegs(),spb0=","  studioDrawWave(x,ce.geom);\n  const segs=tmSegs(),spb0=")
assert 'studioDrawWave' in core
# Notes the analysis was unsure about get a frame of their own.
core=core.replace("x.fillRect(left+(n.ins-first+.5)*lw-2,y-1,4,2)\n","x.fillRect(left+(n.ins-first+.5)*lw-2,y-1,4,2);studioDrawDoubt(x,n,nx,y,w,h)\n")
assert 'studioDrawDoubt' in core
# A full-size desktop grid needs slightly taller notes at high zoom (and larger text).
core=core.replace("(W<400?'9':'11')+'px system-ui'","(W<400?'9':'13')+'px system-ui'").replace("(W<400?'9':'10')+'px system-ui'","(W<400?'9':'12')+'px system-ui'")
core=core.replace("if(ce.busy)return false;\n  let clean;", "if(ce.busy)return false;\n  if(ce.src)ceStop();\n  let clean;")
core=core.replace("if(!src.length||ce.busy)return;\n  dst.push", "if(!src.length||ce.busy)return;\n  if(ce.src)ceStop();\n  dst.push")
parts[-1]=core
bindings=between("$('ceLaneView').onchange=", "function ceTest(all=false){")
bindings='\n'.join(l for l in bindings.splitlines() if not l.startswith("$('bChartEdit')") and not l.startswith("$('bChartExport')") and not l.startswith("$('bChartMidi')"))
# Studio adds confirmations and analysis availability checks in its host.
bindings=bindings.replace("$('ceRestore').onclick=()=>{try{","$('ceRestore').onclick=()=>{if(!game.raw||!studioConfirm(T('Ersätt det markerade avsnittet med analysen?')))return;try{")
bindings=bindings.replace("$('ceDelete').onclick=()=>ceCommit(chartReplace(ce.notes,[],ce.a,ce.b,game.dur));","$('ceDelete').onclick=()=>{if(studioConfirm(T('Radera alla noter i avsnittet?')))ceCommit(chartReplace(ce.notes,[],ce.a,ce.b,game.dur))};")
bindings=bindings.replace("$('cePaste').onclick=()=>{if(ce.copy)ceCommit", "$('cePaste').onclick=()=>{if(ce.copy&&ce.cursor+ce.copy.length<=game.dur+1e-8&&studioConfirm(T('Ersätt alla noter i målområdet?')))ceCommit")
translations='\n'.join(line(a).rstrip() for a in ["Object.assign(EN,{'Noter'", 'Object.assign(EN,{"Noteditor"', "Object.assign(EN,{'Dubbeltryck", "Object.assign(EN,{'1/4 slag'"])
output='\n'.join([*parts,translations,bindings])+'\n'
target=web/'studio-core.js'
if '--check' in sys.argv:
    if not target.is_file() or target.read_text(encoding='utf-8')!=output:
        raise SystemExit('Studio core needs updating: python3 tools/sync-studio.py')
    print('PASS: shared Studio core matches game')
else:
    target.write_text(output,encoding='utf-8')
    print('Generated',target.relative_to(root))
