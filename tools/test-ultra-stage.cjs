#!/usr/bin/env node
// Ultra performer and Prism stage: reach, joints, stop behaviour, and that the Detailed set is restored exactly.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),c=vm.createContext({console,atob,performance});c.window=c;c.self=c;c.globalThis=c;
for(const f of ['three.min.js','ultra-performer.js','ultra-neon.js','ultra-band.js'])vm.runInContext(fs.readFileSync(path.join(www,f),'utf8'),c,{filename:f});
const T=c.THREE,P=c.BBUltraPerformer,N=c.BBUltraNeon,seen=new Set(),pictures=new Set();let draws=0;
for(const id of ['neon','ibiza','metal'])for(const lite of ['','-lite']){
vm.runInContext(fs.readFileSync(path.join(www,`graphics/ultra-performer-${id}${lite}.js`),'utf8'),c);const data=c.BBUltraPerformers[id];
assert(data.vertices<65536&&data.triangles<(lite?45000:125000),'performer budget');
assert(data.face.count>500&&['smile','blink','brow','frown','jaw','grit','sing','smirk'].every((n,i)=>data.face.names[i]===n),'expressions');
{ // The face picture: a real JPEG of the right size (colour above, relief below), and not the same face for everyone.
  const b=Buffer.from(data.paint.picture,'base64');assert(b[0]===255&&b[1]===216&&b.length<(lite?60e3:260e3),'face picture '+b.length);let i=2;while(b[i+1]!==0xC0)i+=2+b.readUInt16BE(i+2);assert.deepStrictEqual([b.readUInt16BE(i+7),b.readUInt16BE(i+5)],lite?[256,512]:[512,1024]);assert(!pictures.has(data.paint.picture));pictures.add(data.paint.picture)}
const d=P.create(id),a=P.djAct(d,N.GEAR),g=d.mesh.geometry,w=g.attributes.skinWeight;
for(let i=0;i<w.count;i+=97)assert.strictEqual(w.array[i*4]+w.array[i*4+1]+w.array[i*4+2]+w.array[i*4+3],255,'normalised weights');
const pos=n=>d.local(d.bones[n],new T.Vector3()),len=(x,y)=>pos(x).distanceTo(pos(y));
const arms={};for(const s of 'lr')arms[s]=[len('upperarm_'+s,'lowerarm_'+s),len('lowerarm_'+s,'hand_'+s)];
let t=0,prev={};
for(let ph=0;ph<80;ph+=.05){t+=.025;a.tick(ph,.8,t,true);seen.add(a.current);
  for(const s of 'lr'){assert(Math.abs(len('upperarm_'+s,'lowerarm_'+s)-arms[s][0])<1e-4&&Math.abs(len('lowerarm_'+s,'hand_'+s)-arms[s][1])<1e-4,'bones never stretch');
    const h=pos('hand_'+s);assert([h.x,h.y,h.z].every(Number.isFinite));assert(h.y>N.GEAR.top-.02,'hands never sink into the booth: '+a.current+' '+h.y);
    if(prev[s])assert(h.distanceTo(prev[s])<.12,'no hand jumps: '+a.current+' '+h.distanceTo(prev[s]));prev[s]=h}
  const e=pos('hand_l'),q=pos('hand_r');assert(e.distanceTo(q)>.05,'hands keep apart: '+a.current)}
assert.strictEqual(seen.size,new Set(a.plan).size,'every action is played');
// Music stops: the performer settles instead of dancing on or freezing mid-gesture.
for(let i=0;i<200;i++){t+=.025;a.tick(80,0,t,false)}const s0=pos('hand_r');for(let i=0;i<40;i++){t+=.025;a.tick(80,0,t,false)}assert(pos('hand_r').distanceTo(s0)<.02,'settles when the music stops');
// Mount in a stand-in venue and restore it.
const M=(n,p)=>{const o=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());o.name=n;p.add(o);return o},G=new T.Group(),st=new T.Group(),ps=new T.Group(),dj=new T.Group();st.scale.set(4.8,4.8,1);G.add(st);st.add(ps);ps.add(dj);
const deck=M('deck',st),rig=M(id==='neon'?'dj-rig':'dj-bench',ps),score=M('dj-score-display',rig),old=new T.Group();old.name='lab-model-dj';ps.add(old);const crowd=M('crowd',G);
const m=N[id==='neon'?'mount':'mountPerformer']({style:id,g:G,stage:st,performerStage:ps,dj,stageFloorY:.5},{});m.set(true,{vol:1});m.tick(1,.5,1,true);const late=M('lab-dj-hoodie',old);m.tick(1.1,.5,1.1,true);
assert.deepStrictEqual([deck,rig,late,score,crowd].map(o=>o.layers.mask),[id==='neon'?0:1,0,0,1,1],'old set masked; score and crowd kept');
draws=0;G.traverse(o=>{if(o.isMesh&&/^ultra/.test(o.name||o.material.name))draws++});assert(draws<48,'draw budget '+draws);
m.set(false);assert.deepStrictEqual([deck,rig,late,score,crowd].map(o=>o.layers.mask),[1,1,1,1,1],'Detailed restored exactly');
{ // Outfits: four, changed by everybody at once, never the same twice in a row, and outfit 0 is the model's own colours.
  const U=d.mesh.material.uniforms,look=()=>JSON.stringify([U.dye.value,U.pattern.value]),looks=[0,1,2,3].map(n=>{P.restyle(n);return look()});assert.strictEqual(new Set(looks).size,4,'four outfits '+id);
  P.restyle(0);assert(U.dye.value.every(v=>v.x===1&&v.y===1&&v.z===1)&&U.pattern.value.x===0);for(let i=0;i<40;i++){const o=P.outfit;assert.notStrictEqual(P.restyle(),o)}
  const s=g.attributes.surf.array,parts=new Set();for(let i=2;i<s.length;i+=4)parts.add(s[i]);assert.deepStrictEqual([...parts].sort(),[0,1,2,3,4],'garments marked')}
console.log('ok',id+lite,data.vertices,'vertices,',data.triangles,'triangles');}
// The metal band: instruments are really held and really hit, for both the full and the phone models.
const B=c.BBUltraBand;
for(const lite of ['','-lite'])for(const lead of N.LEADS){
  for(const id of N.band(lead)){vm.runInContext(fs.readFileSync(path.join(www,`graphics/ultra-performer-${id}${lite}.js`),'utf8'),c);const q=c.BBUltraPerformers[id];assert(q.vertices<65536&&q.triangles<(lite?45000:125000),'band budget '+id)}
  const b=B.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal,lead}),[sing,gtr,drum]=b.acts,loc=(d,n)=>d.local(d.bones[n],new T.Vector3());let t=0,strokes=0,close=9,blinks=0,wound=-9,top=-9,low=9;const acts=new Set(),last={};
  const arm=d=>['l','r'].map(s=>loc(d,'lowerarm_'+s).distanceTo(loc(d,'hand_'+s))),rest=Object.values(b.players).map(arm);
  for(let i=0;i<=64*32;i++){const ph=i/32;t+=1/64;b.tick(ph,.8,t,true);acts.add('s:'+sing.current).add('g:'+gtr.current);
    Object.values(b.players).forEach((d,n)=>arm(d).forEach((v,k)=>assert(Math.abs(v-rest[n][k])<1e-4,'band bones never stretch')));
    for(const [n,d] of Object.entries(b.players))for(const s of 'lr'){const h=loc(d,'hand_'+s),k=n+s;assert([h.x,h.y,h.z].every(Number.isFinite));if(last[k])assert(h.distanceTo(last[k])<.22,'no hand jumps: '+k+' '+h.distanceTo(last[k]).toFixed(3)+' at '+ph);last[k]=h}
    assert(loc(b.players.singer,'hand_r').distanceTo(b.mic.position)<.30,'microphone stays in the hand');
    if(sing.current==='verse')close=Math.min(close,loc(b.players.singer,'head').distanceTo(b.mic.position));
    const g=b.gtr.position,axis=new T.Vector3(1,0,0).applyQuaternion(b.gtr.quaternion),hand=loc(b.players.guitarist,'hand_l').sub(g);assert(hand.clone().addScaledVector(axis,-hand.dot(axis)).length()<.24,'fretting hand on the neck');{const hr=loc(b.players.guitarist,'hand_r'),up=hr.y-loc(b.players.guitarist,'head').y;if(gtr.current==='wind'){wound=ph;if(ph%8>1.5&&ph%8<7){top=Math.max(top,up);low=Math.min(low,up)}}else if(ph-wound>2)assert(hr.distanceTo(g)<.34,'picking hand at the strings')}
    const lb=b.low.position,la=new T.Vector3(1,0,0).applyQuaternion(b.low.quaternion),lh=loc(b.players.bassist,'hand_l').sub(lb);assert(lh.clone().addScaledVector(la,-lh.dot(la)).length()<.24&&loc(b.players.bassist,'hand_r').distanceTo(lb)<.36,'bass is held and plucked');
    for(const d of Object.values(b.players)){const f=d.material.uniforms.face.value;assert([f.x,f.y,f.z,f.w].every(v=>v>-.01&&v<1.4));if(f.y>.9)blinks++}
    if(i>64&&i%8===0)for(const h of 'lr'){const key=B.hits(Math.floor(ph/4),h)[(i/8)%16];if(key==='.')continue;const m={h:'hat',s:'snare',t:'tom1',u:'tom2',f:'floor',c:'crash1',k:'crash2',d:'ride'}[key];assert(drum.tips[h].distanceTo(new T.Vector3(...B.KIT[m]))<.05,'stick lands on '+m+' '+drum.tips[h].distanceTo(new T.Vector3(...B.KIT[m])));strokes++}}
  assert(blinks>10,'eyes blink');assert(top>.07&&top-low>.25&&low>-.45,'the arm winds round beside the head '+[top,low]);assert(strokes>150&&close<.22,'strokes '+strokes+' mouth distance '+close);assert.strictEqual(acts.size,new Set(sing.plan).size+new Set(gtr.plan).size,'every band action is played');
  for(let i=0;i<300;i++){t+=.02;b.tick(64,0,t,false)}const p0=Object.values(b.players).map(d=>loc(d,'hand_l'));for(let i=0;i<40;i++){t+=.02;b.tick(64,0,t,false)}Object.values(b.players).forEach((d,i)=>assert(loc(d,'hand_l').distanceTo(p0[i])<.02,'band settles when the music stops'));
  console.log('ok band'+lite,lead,strokes,'strokes on target')}
console.log('PASS ultra stage:',draws,'new draws,',seen.size,'DJ actions');
