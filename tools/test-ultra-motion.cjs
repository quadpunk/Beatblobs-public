#!/usr/bin/env node
// Performers move evenly at 30 pictures a second: no head, hip or guitar jump on the beat or when the act changes.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),c=vm.createContext({console,atob,performance});c.window=c;c.self=c;c.globalThis=c;
const load=f=>vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c,{filename:f});['three.min.js','ultra-performer.js','ultra-neon.js','ultra-band.js'].forEach(load);
const T=c.THREE,N=c.BBUltraNeon,only=process.argv.includes('--report'),FPS=30,BPM=124,out={};
// Largest head turn (degrees) and hip step (mm) between two pictures. The energy value jitters as real music does.
function run(name,d,tick,extra){let last=null,air=false,m={turn:0,at:0,hip:0,tilt:0};const q=new T.Quaternion(),loc=n=>d.local(d.bones[n],new T.Vector3());
  for(let i=0;i<FPS*36;i++){const t=i/FPS,ph=t*BPM/60;tick(ph,.6+.35*Math.sin(i*2.4),t,t<30||t>33);const now={h:d.worldQ(d.bones.head,q).clone(),p:loc('pelvis').add(d.group.position),x:extra?.quaternion.clone()};
    if(last&&t>1){const a=now.h.angleTo(last.h)*57.3;if(a>m.turn){m.turn=a;m.at=ph}{const hop=now.p.clone().sub(last.p);if(d.air>0||air)hop.y=0;air=d.air>0;m.hip=Math.max(m.hip,hop.length()*1000)};if(extra)m.tilt=Math.max(m.tilt,now.x.angleTo(last.x)*57.3)}last=now}
  out[name]=m;console.log(name.padEnd(10),'head',m.turn.toFixed(1)+'°/picture at beat',m.at.toFixed(2),'hip',m.hip.toFixed(1)+' mm',extra?'instrument '+m.tilt.toFixed(1)+'°':'')}
for(const id of ['neon','ibiza']){load(`graphics/ultra-performer-${id}-lite.js`);const d=c.BBUltraPerformer.create(id),a=c.BBUltraPerformer.djAct(d,N.GEAR);run('dj '+id,d,(...x)=>a.tick(...x))}
const everyone=[...N.BAND,'vocalist'];for(const id of everyone)load(`graphics/ultra-performer-${id}-lite.js`);
for(const id of everyone){const solo=N.LEADS.includes(id),b=c.BBUltraBand.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal,lead:solo?id:'singer'});run(id,b.players[solo?'singer':id],b.tick,id==='guitarist'?b.gtr:id==='bassist'?b.low:null)}
if(!only){for(const [n,m] of Object.entries(out)){assert(m.turn<15,n+' head turns evenly');assert(m.hip<12,n+' hips move evenly');assert(m.tilt<8,n+' instrument moves evenly')}console.log('PASS: performers move, stop and start without jumps')}
