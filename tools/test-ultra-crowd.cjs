#!/usr/bin/env node
// The Ultra crowd dances: mixed moves, own reach, close to the beat, phones, jumps and streak reactions.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),www=path.resolve(__dirname,'../app/src/main/assets/www');
const c=vm.createContext({console,Math,Uint8Array,Int16Array,Uint16Array,Float32Array,atob:t=>Buffer.from(t,'base64').toString('binary')});c.globalThis=c;c.self=c;c.window=c;
for(const f of ['three.min.js','ultra-dance.js',...['neon','ibiza','metal'].map(v=>'graphics/ultra-crowd-'+v+'.js')])vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c,{filename:f});
const {THREE,BBUltraDance:D,BBUltraCrowd:data}=c;let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
for(const venue of ['neon','ibiza','metal']){
  const b=D.bake(data[venue]);assert(b.clips.includes('phone')&&b.clips.includes('jump')&&b.clips.length>=12);
  for(const m of b.models){assert(m.triangles<2700);for(const id of [m.qId.array[0],m.qId.array.at(-9)])for(let r=0;r<b.clips.length*5;r++)for(let k=0;k<3;k++)assert(Math.abs(b.tex.image.data[(r*b.total+id)*4+k])<2.8)}
  const people=Array.from({length:360},(_,i)=>({i,p:{variant:i%12,rank:rnd(),z:-3+i*.04,k:2}})),d=D.create({list:data[venue],people,material:new THREE.MeshStandardMaterial(),palette:Array.from({length:12},()=>[1,1,1]),style:venue});
  assert(b.models.every(m=>m.far.count/3<620&&m.far.count/3>250),"distant bodies");const mats=new Float32Array(360*16),cols=new Float32Array(360*3);
  const run=(from,to,energy,combo,each)=>{for(let t=from;t<to;t+=.1){d.begin(t,energy,combo,true);for(const {p,i} of people)d.add(p,i,mats,cols,i%3===0);d.end();each?.(t)}};
  const tally=()=>{const n={};for(const x of d.now){const k=d.clips[x];n[k]=(n[k]||0)+1}return n};
  const calm=()=>{const n=tally();return ['sway','bounce','claplow','groove','nod','phone'].reduce((s,k)=>s+(n[k]||0),0)};
  run(0,20,.1,0);assert(calm()>300,'calm at low groove');const ph=tally().phone;assert(ph>40&&ph<110,'phones in calm parts: '+ph);
  run(20,40,1,0);const hot=tally();assert(calm()<150,'high moves at full groove');assert(Object.keys(hot).length>=10,'mixed moves '+JSON.stringify(hot));assert(Math.max(...Object.values(hot))<120,'no move dominates '+JSON.stringify(hot));
  const before=d.now.slice();run(40,56,1,0);const moved=before.filter((x,i)=>x!==d.now[i]).length;assert(moved>120&&moved<340,'people change moves: '+moved);
  // Dressed and standing differently: hats on some, several tops and trousers, feet never all alike.
  const L=people.map(x=>D.look(venue,x.i)),kinds=k=>new Set(L.map(x=>x[k])).size,hats=L.filter(x=>x.hat).length;assert(hats>55&&hats<120,'hats '+hats);assert(kinds('top')>=4&&kinds('lower')>=6&&kinds('hair')>=6);
  const spread=k=>{const v=L.map(x=>x[k]).sort((a,b)=>a-b);return v[320]-v[40]};assert(spread('step')>.18&&spread('wide')>.05&&spread('out')>.25,'stances differ');assert(new Set(L.map(x=>[x.top,x.lower,x.hair,x.hat,x.sleeves].join())).size>200,'outfits');
  // Same body, different reach and timing. Timing stays near the beat or exactly one beat away.
  const reach=[...d.sets].flatMap(s=>Array.from({length:s.n},(_,j)=>s.qA.array[j*4+2]));assert(Math.max(...reach)/Math.min(...reach)>1.7,'reach varies');
  // Continuous motion: outside a change of move the clip clock never jumps, and the change itself is blended.
  let last=null;run(56,60,1,0,()=>{const cur=[];for(const s of d.sets)for(let j=0;j<s.n;j++)cur.push([s.qA.array[j*4],s.qA.array[j*4+1],s.qA.array[j*4+3]]);if(last)cur.forEach((x,i)=>{const y=last[i];if(x[0]===y[0]){const step=((x[1]-y[1])%4+4)%4;assert(step<.35,'smooth clock '+step)}else assert(x[2]<.3,'blend starts from the old move')});last=cur});
  // A streak of 50 makes nearly everybody jump or cheer; losing it calms half of them. Jumps leave the floor and land on the beat.
  run(60,60.2,.5,49);let top=0;run(60.2,64,.5,50,()=>{for(const s of d.sets)for(let j=0;j<s.n;j++)top=Math.max(top,s.qB.array[j*4+2])});const s50=tally();assert((s50.jump||0)+(s50.cheer||0)+(s50.horns||0)>290,'streak 50 '+JSON.stringify(s50));assert(top>.12&&top<.26,'jump height '+top);
  run(64,75,.5,50);run(75,77,.5,0);assert((tally().jump||0)<60);
  // Reduced motion and stopped music: nothing moves.
  d.begin(77,.5,0,false);for(const {p,i} of people)d.add(p,i,mats,cols);d.end();assert([...d.now].every(x=>x===0)&&d.sets.every(s=>Array.from({length:s.n},(_,j)=>s.qB.array[j*4+2]).every(x=>x===0)),'still with reduced motion');
  console.log(venue,JSON.stringify(hot));
}
// The mosh pits: only Metal, only while the groove is high, on the floor, without jumps, and everybody goes home.
{
  const people=[],seat=new Float32Array(360*16),cols=new Float32Array(360*3);let i=0;for(let z=-16;z>-41;z-=2)for(const s of [-1,1])for(let x=5;x<16;x+=2){people.push({i,p:{variant:i%12,rank:rnd(),z,k:2}});const k=2.2;seat.set([k,0,0,0,0,k,0,0,0,0,k,0,s*x+(rnd()-.5),(z+16)*.1,z+(rnd()-.5),1],i*16);i++}
  const make=v=>D.create({list:data[v],people,material:new THREE.MeshStandardMaterial(),palette:Array.from({length:12},()=>[1,1,1]),style:v});
  const d=make('metal'),neon=make('neon'),at=()=>{const o=[];for(const {p,i} of people)o[i]=null;const used=d.sets.map(()=>0);for(const {p,i} of people){const s=p.variant%4,j=used[s]++,A=d.sets[s].m.instanceMatrix.array;o[i]={x:A[j*16+12],y:A[j*16+13],z:A[j*16+14],yaw:Math.atan2(-A[j*16+2],A[j*16]),c:d.clips[d.now[i]]}}return o};
  let last=null,t=0;const go=(to,energy,look)=>{for(;t<to;t+=1/16){d.begin(t,energy,0,true);for(const {p,i} of people)d.add(p,i,seat,cols);d.end();const o=at();
    if(last)o.forEach((a,i)=>{const b=last[i],step=Math.hypot(a.x-b.x,a.z-b.z);assert(step<.2,'nobody jumps to a new place '+step);const w=Math.abs(Math.atan2(Math.sin(a.yaw-b.yaw),Math.cos(a.yaw-b.yaw)));assert(w<.16,'nobody spins '+w)});last=o;look?.(o)}},off=o=>Math.max(...o.map((a,i)=>Math.hypot(a.x-seat[i*16+12],a.z-seat[i*16+14])));
  go(12,.2,o=>assert(off(o)===0&&!o.some(a=>a.c==='mosh'),'no pit in calm music'));go(18,1);assert(d.open===1);let turns=0;
  go(60,1,o=>{const R=[...d.pit].filter(([,m])=>m.run>=0);assert(R.length===10);let floor=0;for(const [i,m] of d.pit){const a=o[i],cx=m.side*D.PIT.x,r=Math.hypot(a.x-cx,a.z-D.PIT.z);if(m.run>=0){assert(a.c==='mosh'&&r<2.4&&r>1.4);turns=Math.max(turns,Math.abs(a.yaw))}else assert(r>2.9&&r<4.6,'ring '+r+' '+m.r);assert(Math.abs(a.x)>5.2,'clear of the fence');floor=Math.max(floor,Math.abs(a.y-(a.z+16)*.1))}assert(floor<.09,'feet on the floor '+floor);
    for(const [i,m] of R)for(const [j,n] of R)if(i<j&&m.side===n.side)assert(Math.hypot(o[i].x-o[j].x,o[i].z-o[j].z)>1.4,'nobody runs through anybody')});assert(turns>3,'they run all the way round');
  go(72,.1);assert(off(last)===0&&last.every(a=>Math.abs(a.yaw)<1e-6&&a.c!=='mosh'),'everybody is home again');
  go(80,1);d.begin(80,1,0,false);for(const {p,i} of people)d.add(p,i,seat,cols);d.end();assert(off(at())===0,'no pit with reduced motion');
  for(let b=0;b<20;b+=.25){neon.begin(b,1,0,true);for(const {p,i} of people)neon.add(p,i,seat,cols);neon.end()}assert(neon.open===0&&!neon.pit.size,'no pit in Neon');
  assert(data.metal[0].clips.includes('horns')&&!data.neon[0].clips.includes('horns')&&!data.ibiza[0].clips.includes('horns'));
}
assert(D.flight(0)===0&&D.flight(1)===0&&D.flight(.5)>.99);
console.log('PASS ultra crowd: mixed moves, reach, timing, phones, jumps, streaks, mosh pits');
