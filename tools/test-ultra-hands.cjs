#!/usr/bin/env node
// The DJ's fingertips meet the controls, controls move only under a finger, and loose hair follows the head without jitter.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),c=vm.createContext({console,atob,performance});c.window=c;c.self=c;c.globalThis=c;
const load=f=>vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c,{filename:f});['three.min.js','ultra-performer.js','ultra-neon.js','ultra-band.js'].forEach(load);
const T=c.THREE,N=c.BBUltraNeon,P=c.BBUltraPerformer,FPS=30,G=N.GEAR;
const FING=['index','middle','ring','pinky','thumb'],hairWatch=d=>{let last=null,big=0,step=0;return {see(){const f=d.material.uniforms.flow.value;assert([f.x,f.y,f.z,f.w].every(Number.isFinite));const v=new T.Vector3(f.x,f.y,f.z);big=Math.max(big,v.length());if(last)step=Math.max(step,v.distanceTo(last));last=v},get big(){return big},get step(){return step},get now(){return last}}};
for(const id of ['neon','ibiza','metal'])for(const bpm of [80,124,174]){load(`graphics/ultra-performer-${id}-lite.js`);
  const d=P.create(id),a=P.djAct(d,G),hair=hairWatch(d);let worst=0,where='',touched=0,typed=0,n=0,prev=null,moved=0,lifted=false,low={y:9};
  // The controls, worked out again from the booth itself: an instanced box per moving part.
  const g=new T.Group(),b=N.booth(g),mv=g.getObjectByName('ultra-booth')?.getObjectByName('ultra-booth-controls')||g.getObjectByName('ultra-booth-controls'),M=new T.Matrix4();assert(mv,'moving controls');
  const at=i=>{mv.getMatrixAt(i,M);return new T.Vector3().setFromMatrixPosition(M)};
  for(let i=0;i<FPS*60;i++){const t=i/FPS,ph=t*bpm/60;a.tick(ph,.8,t,true);b.sync(a.desk);hair.see();
    const now=[...a.desk.fader,a.desk.cross,...a.desk.knob];
    const tips=['l','r'].map(s=>d.local(d.bones['index_03_'+s],new T.Vector3()).add(d.info['index_03_'+s].dir.clone().applyQuaternion(d.worldQ(d.bones['index_03_'+s],new T.Quaternion()))).add(d.group.position));
    ['l','r'].forEach((s,k)=>{if(a.desk.gap[s]===null)return;n++;if(a.desk.gap[s]>.004)return;touched++;
      // Nearest control: caps and pointers by position, platters by their surface, the browse dial by its top.
      const p=tips[k];let e=9;for(let j=0;j<21;j++){const q=at(j);q.y+=j<5?.016:.006;e=Math.min(e,p.distanceTo(q))}
      for(const x of [-G.jog,G.jog]){const r=Math.hypot(p.x-x,p.z-G.z+.045);e=Math.min(e,Math.hypot(Math.max(0,r-.098),p.y-G.table-.119))}
      // The laptop: the top of its keys and of the pad, inside its own edges.
      {const L=G.laptop,x=p.x-L.x,z=p.z-L.z,u=x*Math.cos(L.turn)-z*Math.sin(L.turn),v=x*Math.sin(L.turn)+z*Math.cos(L.turn);if(a.current==='laptop'&&s==='l'){typed++;assert(Math.abs(u)<.16&&v>-.11&&v<.105,'on the laptop '+u+' '+v);e=Math.min(e,Math.abs(p.y-L.y-.005))}}
      e=Math.min(e,p.distanceTo(new T.Vector3(-G.jog+G.dial[0],G.table+.113,G.z+G.dial[1])));if(e>worst){worst=e;where=a.current+' '+s}});
    for(const s of 'lr')if(a.desk.gap[s]!==null&&a.desk.gap[s]<.004)for(const f of FING){const o=d.bones[f+'_03_'+s],p=d.local(o,new T.Vector3()).add(d.info[f+'_03_'+s].dir.clone().applyQuaternion(d.worldQ(o,new T.Quaternion()))).add(d.group.position);if(p.y<low.y)low={y:p.y,w:a.current+' '+s+' '+f}}
    if(prev)now.forEach((v,j)=>{const dv=Math.abs(v-prev[j]);if(dv>1e-6){moved++;const q=j<5?at(j):at(j);assert(Math.min(...tips.map(p=>p.distanceTo(q)))<.05,'a control moved with no finger near: '+j+' in '+a.current+' '+i+' '+dv.toFixed(4)+' '+tips.map(p=>p.distanceTo(q).toFixed(3))+' gaps '+JSON.stringify(a.desk.gap))}assert(v>=0&&v<=1)});prev=now;if(a.current==='lift')lifted=true}
  console.log(id.padEnd(6),bpm,'worst contact',(worst*1000).toFixed(1)+' mm',where,'| on the control',(touched/n*100).toFixed(0)+' %','| lowest finger',((low.y-G.table)*1000).toFixed(0)+' mm above the table',low.w,'| hair',(hair.big*100).toFixed(1)+' cm, step',(hair.step*1000).toFixed(0)+' mm','| typed',typed);
  assert(worst<.0125,'fingertip on the control');assert(touched/n>.6,'hands spend their time on controls');assert(low.y>G.table+.085,'no finger through the gear');assert(moved>300,'controls move');assert(typed>25,'types on the laptop '+typed);
  // Silence: controls stop, platters coast to a halt, hair comes to rest.
  let t=60;for(let i=0;i<FPS*6;i++){t+=1/FPS;a.tick(0,0,t,false)}const j=a.desk.jog.slice(),h=d.material.uniforms.flow.value.clone();for(let i=0;i<FPS;i++){t+=1/FPS;a.tick(0,0,t,false)}
  assert(a.desk.jog.every((v,k)=>Math.abs(v-j[k])<.01),'platters stop');assert(h.sub(d.material.uniforms.flow.value).length()<.01,'hair rests');
}
// Quiet songs never get the raised arm; a clear rise does.
{const d=P.create('neon'),a=P.djAct(d,G);let up=0;for(let i=0;i<30*48;i++){a.tick(i/15,.12,i/30,true);if(a.current==='lift')up++}assert.equal(up,0,'no raised arm in a quiet song');
 const s=P.djAct(d,G);let rose=false;for(let i=0;i<30*24;i++){const ph=i/15;s.tick(ph,ph<16?.15:.9,i/30,true);if(ph>24&&ph<32)rose||=s.current==='lift'}assert(rose,'the arm goes up after a rise')}
for(const lead of N.LEADS){
for(const id of N.band(lead))load(`graphics/ultra-performer-${id}-lite.js`);
const b=c.BBUltraBand.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal,lead}),w=Object.fromEntries(Object.entries(b.players).map(([k,d])=>[k,hairWatch(d)]));
for(let i=0;i<FPS*60;i++){b.tick(i/FPS*2.1,.9,i/FPS,true);for(const x of Object.values(w))x.see()}
for(const [k,x] of Object.entries(w)){const free=b.players[k].hairAmount;console.log((k==='singer'?lead:k).padEnd(9),'hair',(x.big*100).toFixed(1)+' cm, step',(x.step*1000).toFixed(0)+' mm');if(free>.5)assert(x.big>.015,k+' hair moves')}
for(const x of Object.values(w)){assert(x.big<.25,'hair stays on the head');assert(x.step<.05,'hair moves evenly')}
}
console.log('PASS: fingers on the controls, controls under fingers, hair follows');
