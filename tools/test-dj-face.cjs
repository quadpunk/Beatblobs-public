#!/usr/bin/env node
// The DJ's face: the head stays up while the hands work, eyes and lids follow the hands, there are glances at the audience, blinks and no scowl.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),c=vm.createContext({console,atob,performance});c.window=c;c.self=c;c.globalThis=c;
for(const f of ['three.min.js','ultra-performer.js','ultra-neon.js'])vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c,{filename:f});
const T=c.THREE,P=c.BBUltraPerformer,FPS=30,BPM=120,SECONDS=60;
for(const id of ['neon','ibiza','metal']){
  vm.runInContext(fs.readFileSync(path.join(www,`graphics/ultra-performer-${id}-lite.js`),'utf8'),c);const d=P.create(id),a=P.djAct(d,c.BBUltraNeon.GEAR),q=new T.Quaternion(),f=new T.Vector3(),u=d.material.uniforms;
  let down=0,worst=0,n=0,up=0,glances=0,was=false,blinks=0,shut=false,low=0,frown=0,open=0,grin=0;
  for(let i=0;i<FPS*SECONDS;i++){const t=i/FPS;if(i%(FPS*8)===0&&t>40)a.plan.fill('lift');a.tick(t*BPM/60,.6,t,true);f.set(0,0,1).applyQuaternion(d.worldQ(d.bones.head,q));const tilt=-Math.asin(f.y)*57.3,look=a.glance.look>.8,lid=u.face.value.y,closed=lid>.85;
    if(t<2)continue;if(look){up++;assert(tilt<14,id+' looks at the audience, '+tilt.toFixed(1))}else if(!['room','lift','jump'].includes(a.current)){down+=tilt;n++;worst=Math.max(worst,tilt);if(d.mood.gy<-.12&&!closed){low++;if(lid>.10)open++;assert(lid<1.02)}}
    if(look&&!was)glances++;was=look;if(closed&&!shut)blinks++;shut=closed;frown=Math.max(frown,u.face.value.w);grin=Math.max(grin,u.face.value.x)}
  const r={tilt:+(down/n).toFixed(1),worst:+worst.toFixed(1),glances,audience:+(up/FPS).toFixed(1),blinks,frown:+frown.toFixed(2),lowered:+(low/n).toFixed(2)};console.log(id.padEnd(6),JSON.stringify(r));
  assert(r.tilt<20&&r.worst<32,id+' does not hang over the desk');assert(glances>=4&&glances<=16&&r.audience>4&&r.audience<30,id+' looks up now and then');assert(blinks>=8&&blinks<=40,id+' blinks');
  assert(r.lowered>.4,id+' looks at the work with the eyes');assert(open/low>.95,id+' lids follow the eyes');if(id!=='metal'){assert(frown<.35,id+' does not scowl');assert(grin>.12&&grin<.48,id+' smiles without a grimace, '+grin)}}
console.log('PASS: face of the DJ');
