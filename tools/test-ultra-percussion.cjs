#!/usr/bin/env node
// The percussionist in Ibiza: hands land on the skins on the beat, never go through a drum, follow the drums heard in the song, and rest without music.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),c=vm.createContext({console,atob,performance});c.window=c;c.self=c;c.globalThis=c;
const load=f=>vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c,{filename:f});['three.min.js','ultra-performer.js','ultra-neon.js','ultra-band.js','graphics/ultra-performer-percussion-lite.js'].forEach(load);
const T=c.THREE,N=c.BBUltraNeon,B=c.BBUltraBand,FING=['index','middle','ring','pinky'],song=N.song,data=c.BBUltraPerformers.percussion;
assert(data.vertices<65536&&data.triangles<45000,'phone budget');
const make=()=>B.percussion({kit:N.kit,theme:N.THEMES.cala,light:N.STAGE_LIGHT.ibiza});
const finger=(d,s,f)=>{const o=d.bones[f+'_03_'+s];return d.local(o,new T.Vector3()).add(d.info[f+'_03_'+s].dir.clone().applyQuaternion(d.worldQ(o,new T.Quaternion()))).add(d.group.position)};
const skin=p=>{let best=null;for(const [n,[x,y,z,r]] of Object.entries(B.HANDS)){const q=Math.hypot(p.x-x,p.z-z)-r;if(!best||q<best.out)best={n,out:q,over:p.y-y}}return best};
/* strokes = beats where each hand should be down */
function play(p,bpm,from,to,down){let worst=0,where='',low=9,step=0,n=0,last={};const seen=new Set();
  for(let i=0;i<(to-from)*24;i++){const ph=from+i/24,t=100+ph*60/bpm; // 24 pictures a beat, so every stroke is seen exactly when it falls
    p.tick(ph,.8,t,true);if(ph<from+4)continue;
    for(const s of 'lr'){for(const f of FING){const q=finger(p.d,s,f),k=skin(q);if(k.out<0)low=Math.min(low,k.over)}
      const m=finger(p.d,s,'middle');if(last[s])step=Math.max(step,m.distanceTo(last[s]));last[s]=m;
      const near=down(s,ph);if(near<1e-6){n++;const k=skin(m),e=Math.max(Math.abs(k.over),k.out);seen.add(s+k.n);if(e>worst){worst=e;where=s+' '+ph.toFixed(2)+' '+k.n}}}}
  return {worst,where,low,step,n,seen}}
const beatOf=(list,ph)=>Math.min(...list.map(b=>{const x=(((ph-b)%4)+4)%4;return Math.min(x,4-x)}));
const report=(n,r)=>console.log(n.padEnd(22),'contact within',(r.worst*1000).toFixed(1)+' mm',r.where,'| lowest finger',(r.low*1000).toFixed(1)+' mm | largest step',(r.step*1000).toFixed(0)+' mm |',r.n,'strokes on',[...r.seen].join(' '));
for(const bpm of [90,124,150]){song.live=false;song.drums=null;const p=make(),r=play(p,bpm,8,40,(s,ph)=>beatOf(B.OWN[s],ph));report('own pattern '+bpm,r);
  assert(r.n>40&&r.worst<.012,'hands on the skins '+r.where);assert(r.low>-.012,'no finger through a skin');assert(r.step<.10,'even motion')}
// The song's own drums, played by both hands.
{const drums={r:[],l:[]};for(let b=0;b<60;b+=.5)drums.r.push([b,b%8===7.5?'floor':'hat']);for(let b=1;b<60;b+=2)drums.l.push([b,b%8===7?'tom1':'snare']);song.drums=drums;const p=make(),r=play(p,120,8,40,(s,ph)=>Math.min(...drums[s].map(x=>Math.abs(x[0]-ph))));report('drums of the song',r);
  assert(r.worst<.012&&r.low>-.012,'plays what is heard '+r.where);assert(r.seen.has('rlow')&&r.seen.has('lhi')&&r.seen.has('rmid'))}
// A climb is a roll; a quiet passage brings the hands together over the head; silence puts them down.
{song.drums=null;Object.assign(song,{live:true,quiet:false,loud:false,rise:false,build:.5,cheer:0,seed:3,since:99});const p=make();for(let i=0;i<300;i++)p.tick(16+i/30,.8,i/60,true);assert.equal(p.act.current,'roll');
  Object.assign(song,{build:0,quiet:true});let clap=0;for(let i=0;i<60*80;i++){p.tick(32+i/30,.3,6+i/60,true);if(p.act.current==='clap'&&finger(p.d,'l','middle').y>1.75)clap++}assert(clap>60,'claps in quiet passages '+clap);
  song.live=false;song.quiet=false;let t=200;for(let i=0;i<240;i++)p.tick(0,0,t+=1/60,false);const a=finger(p.d,'r','middle');for(const s of 'lr'){const k=skin(finger(p.d,s,'middle'));assert(k.out<0&&Math.abs(k.over)<.02,'hands rest on the skins '+JSON.stringify(k))}
  let far=0;for(let i=0;i<120;i++){p.tick(0,0,t+=1/60,false);far=Math.max(far,finger(p.d,'r','middle').distanceTo(a))}assert(far<.02,'they stay there')}
console.log('PASS percussionist: hands on the skins, on the beat, with the song');
