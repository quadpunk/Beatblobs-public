#!/usr/bin/env python3
"""Compare performance logs exported from the game (Settings > Graphics > Performance log): read-perf-log.py FILE [FILE ...]"""
import json,sys
def verdict(s):
    f=s['frame'];gpu=s.get('gpu')
    if s['kind']=='menu' and s['fps']>=28:return 'smooth (menus stop at 30)'
    if s['fps']>=57 and s['over']['ms34']<1:return 'smooth'
    if s['cpu']['p95']>14:return 'the processor is late (cpu p95 %.0f ms)'%s['cpu']['p95']
    if gpu and gpu['mean']>14:return 'the graphics chip is late (gpu %.0f ms)'%gpu['mean']
    if s['over']['ms34']<3:return 'even, below 60'
    return 'waits outside the game code: probably the graphics chip' if s['cpu']['mean']<8 else 'mixed'
def main(files):
    for p in files:
        with open(p,encoding='utf-8') as h:d=json.load(h)
        if d.get('format')!='MIDI-Beat performance log':sys.exit(p+': not a performance log')
        v=d['device'];print(f"\n{p}\n  {v.get('model') or v['userAgent'][:90]} | {v['app']} {v['build']}{' TV' if v['tv'] else ''} | {v['gpu']} | {v['cores']} cores, {v['memoryGB']} GB | screen {v['screen']} x{v['pixelRatio']}")
        if v.get('fellBack'):print('  NOTE: High (3D) has failed on this device at some time')
        print(f"  {'':5}{'graphics':13}{'venue':8}{'sec':>5}{'fps':>7}{'p95':>7}{'p99':>7}{'worst':>7}{'>34ms':>7}{'cpu':>6}{'gpu':>6}{'scene':>7} level  verdict")
        for s in d['sessions']:
            f=s['frame'];print(f"  {s['kind']:5}{s['graphics']:13}{s['venue']:8}{s['seconds']:5.0f}{s['fps']:7.1f}{f['p95']:7.1f}{f['p99']:7.1f}{f['worst']:7}{s['over']['ms34']:6}%{s['cpu']['mean']:6.1f}{(s['gpu'] or {}).get('mean','-'):>6}{s['scene']:7.1f} {s['level']['first']}>{s['level']['last']}    {verdict(s)}{' INTERRUPTED' if s['end']=='interrupted' else ''}")
            r=s.get('rows') or []
            if len(r)>=12:
                k=len(r)//3;a,b=[sum(x[1] for x in q)/k for q in (r[:k],r[-k:])]
                if b<a*.9:print(f'       slower toward the end: {a:.0f} > {b:.0f} fps (heat?)')
            for t,kind,text in s['events']:
                if kind in('fallback','graphics lost','gap'):print(f'       {t} s: {kind} {text}')
if __name__=='__main__':
    if len(sys.argv)<2:sys.exit(__doc__)
    main(sys.argv[1:])
