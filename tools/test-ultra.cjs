#!/usr/bin/env node
// Ultra (3D): ladder rules, recovery, preference compatibility and reversibility. CPU only.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),read=f=>fs.readFileSync(path.join(www,f),'utf8');
const html=read('index.html'),src=read('ultra.js');
const ctx={THREE:require(path.join(www,'three.min.js'))};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);const U=ctx.BBUltra,THREE=ctx.THREE;

// 1. Each step costs no more than the one before, and effects go before resolution and rate.
for(const [name,l] of Object.entries(U.ladders)){
  for(let i=1;i<l.length;i++){
    for(const k of ['hz','scale','msaa','bloom','vol','dust','mirror','crowd'])assert(l[i][k]<=l[i-1][k],`${name} step ${i}: ${k} must not rise`);
    assert(l[i].mirrorEvery>=l[i-1].mirrorEvery);assert.notDeepEqual({...l[i]},{...l[i-1]},'every step must change something');
  }
  const first=k=>l.findIndex((s,i)=>i&&s[k]<l[i-1][k]);
  assert.equal(first('vol'),1,'volumetrics are reduced first');assert(first('dust')<=first('mirror')&&first('mirror')<=first('crowd'),'particles, reflections, crowd');
  assert(l.every(s=>s.hz>=30)&&l.at(-1).scale>=.5);assert.equal(U.nextLevel(name,l.length-1),l.length-1);assert.equal(U.tier(name,99),l.at(-1));assert.equal(U.tier(name,-4),l[0]);
}
assert(U.ladders.mobile.every(s=>s.hz<=30&&s.msaa===0),'mobile starts from a mobile budget');
assert.equal(U.profile({}),'desktop');for(const o of [{tv:true},{coarse:true},{native:true}])assert.equal(U.profile(o),'mobile');

// Every scene starts low, where nearly every device keeps up, and climbs from there.
for(const n of ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x0000A7A0) Direct3D11 vs_5_0 ps_5_0, D3D11)','Intel(R) UHD Graphics 620','ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)','AMD Radeon Vega 8 Graphics'])assert.equal(U.startLevel('desktop',n),5,n);
for(const n of ['','NVIDIA GeForce RTX 3060','ANGLE (AMD, AMD Radeon RX 6600 XT Direct3D11)','Intel(R) Arc(TM) A770 Graphics','Apple M2'])assert.equal(U.startLevel('desktop',n),4,n);
{ // the band rests when the music does
  const ear=U.listener(),run=(a,z,f)=>{const o=[];for(let t=a;t<z;t+=1/30)o.push(ear(f(t),t));return o},drums=t=>.4*Math.exp(-(t%.5)*14);
  assert(!run(0,1,()=>0).some(Boolean),'rests before the music');const song=run(1,20,drums);assert(song.slice(20).every(Boolean),'gaps between drum hits never stop the band');
  const gap=run(20,22,()=>.004);assert(gap[10]&&!gap.at(-1),'stops in a quiet part, after a moment');const back=run(22,23,drums);assert(back.slice(12).every(Boolean),'returns with the music');
  assert(!run(23,26,()=>0).at(-1),'rests when the song is over');assert(run(0,2,()=>.02).at(-1),'a new, quieter song is judged by itself')}
assert.equal(U.startLevel('mobile','Adreno (TM) 740'),5);assert.equal(U.startLevel('desktop','Google SwiftShader'),6);
for(const l of Object.values(U.ladders))assert(l.every(s=>s.hz===30),'everything but the lane runs at 30 (owner\'s rule)');assert(U.ladders.desktop.slice(1).every((s,i)=>JSON.stringify(s)!==JSON.stringify(U.ladders.desktop[i])),'every step saves something');

// 2. The level is found per scene, by careful trials during the song, and never swings back and forth.
{ // A made-up device: the time the graphics chip needs at each level. The test plays seconds of a song against it.
  const play=(p,cost,seconds,level,timer=true)=>{let v=level,slow=0;const seen=[];
    for(let s=0;s<seconds;s++){const ms=cost[v];if(timer)for(let i=0;i<3;i++)p.chip(ms);
      if(ms>16.7){slow++;if(p.trying){let hit=false;for(let i=0;i<40&&!hit;i++)hit=p.watch(33);assert(hit,'a trial that falters is noticed within a second')}v=p.slow(v,ms/16.7)}
      else{if(p.trying)for(let i=0;i<60;i++)assert.equal(p.watch(16.7),false);v=p.even(v)}seen.push(v)}
    return {v,slow,seen}};
  const strong=[5,4,4,3,3,2,2,2],laptop=[37,30,24,19,15,12,9,8],weak=[90,80,70,60,50,40,30,15];
  let p=U.pilot('desktop',5);let r=play(p,strong,40,p.enter('neon'));assert.equal(r.v,0,'a strong computer reaches the top');assert.equal(r.slow,0);assert(r.seen.indexOf(0)<20,'within twenty seconds');
  p=U.pilot('desktop',5);r=play(p,laptop,60,p.enter('neon'));assert.equal(r.slow,0,'a chip that tells its time is never pushed too far');assert(r.v===4||r.v===5,String(r.v));
  p=U.pilot('desktop',5);r=play(p,laptop,120,p.enter('neon'),false);assert.equal(r.slow,1,'without the timer: one trial too far, then never again in that song');assert.equal(r.v,4);
  for(let i=0;i<3;i++){p.song();assert.equal(play(p,laptop,60,r.v,false).slow,0,'nor in the next songs')}
  p=U.pilot('mobile',5);r=play(p,weak,20,p.enter('neon'));assert(r.slow<=2&&r.v>=6,'a weak device goes down quickly');
  // Scenes are apart: Neon does not inherit what Space managed.
  p=U.pilot('desktop',5);play(p,strong,40,p.enter('kids-space'));assert.equal(p.enter('neon'),5);assert.equal(p.enter('kids-space'),0);
  const again=U.pilot('desktop',5,JSON.parse(JSON.stringify(p.save())));assert.equal(again.enter('kids-space'),0,'remembered until next time');assert.equal(again.enter('ibiza'),5);
  assert.equal(U.pilot('desktop',5,{neon:{level:99,rest:'x'},metal:null}).enter('neon'),U.ladders.desktop.length-1,'broken saved data does no harm')}

// 3. Preference: Stable reads the shared profile as Detailed; Ultra is never a stored graphics value or a default.
assert(!/S\.graphics\s*=\s*'ultra'/.test(html));assert(html.includes("value='high'}"));
assert(html.includes("if(S.graphics==='high'&&S.ultra!==true&&S.ultraFell!==true)S.ultra=true;"),'everybody with 3D gets Ultra, unless it failed here');
assert(!html.includes('data-graphics="high"'),'Detailed is only the safety net');assert(html.includes('S.ultra=false;S.ultraFell=true;saveS()'),'a failure is remembered');
assert.equal(html.split('data-graphics="ultra"').length-1,3,'Ultra offered in all three graphics pickers');
assert(html.includes("function highMode(){return ultraOn()?'ultra':'high'}"));
assert(JSON.parse(read('sw.js').match(/const FILES=(\[.*?\]);/)[1]).includes('ultra.js'),'available offline');
// Visual module only: it must not reach gameplay, input or audio state.
const code=src.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,'');
for(const w of ['songTime','onMidi','AudioContext','localStorage','game.','judge','addEventListener','setInterval'])assert(!code.includes(w),'ultra.js must not use '+w);

// 4. On/off is exactly reversible on a real scene graph, and GPU targets are released.
{
  const anchorDJ='gl_FragColor = vec4( outgoingLight, mix(diffuseColor.a,.12,dj13Mask) );',near='gl_FragColor = vec4( outgoingLight, diffuseColor.a );',cards='}else diffuseColor.rgb*=mix(body,';
  const mk=a=>{const m=new THREE.MeshBasicMaterial();m.onBeforeCompile=s=>{s.fragmentShader='X'+a+'Y'};m.customProgramCacheKey=()=>'base';return m};
  const dj=mk(anchorDJ),crowd=mk(near),card=mk(cards),g=new THREE.Group(),floor=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial());floor.name='neon-hall-floor';floor.rotation.x=-Math.PI/2;g.add(floor);
  const scene=new THREE.Scene(),lane=new THREE.Group(),tower=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());tower.name='tower';g.add(tower);scene.add(g,lane);scene.background=new THREE.Color(1);
  const E={g,style:'neon',audience:{group:new THREE.Group(),mesh:{material:card}}};g.add(E.audience.group);
  const before=[dj,crowd,card].map(m=>[m.onBeforeCompile,m.customProgramCacheKey]);
  const v=U.makeVenue(E,{dj:{material:dj},crowd:{material:crowd}});
  const compiled=m=>{const s={uniforms:{},fragmentShader:'',vertexShader:''};m.onBeforeCompile(s,{});return s.fragmentShader};
  assert.equal(compiled(dj),'X'+anchorDJ+'Y');v.set(true,U.ladders.desktop[0]);
  for(const m of [dj,crowd,card]){assert(compiled(m).includes('ultra'));assert.equal(m.customProgramCacheKey(),'base-ultra','separate GPU program')}
  assert(v.dust.mesh.visible);
  let disposed=0,seen=null;const cam=new THREE.PerspectiveCamera(50,1,.1,100);cam.position.set(1,4,9);cam.lookAt(0,1,0);
  const R={target:null,getRenderTarget(){return this.target},setRenderTarget(t){this.target=t},clear(){},info:{render:{calls:3,triangles:9}},render(w,c){seen={bg:w.background,lane:lane.visible,floor:floor.visible,crowd:E.audience.group.visible,tower:tower.visible,c}}};
  assert.equal(v.reflect(R,scene,cam,200,100).calls,3);
  assert.deepEqual([seen.bg,seen.lane,seen.floor,seen.crowd,seen.tower],[null,false,false,false,true],'only the stage is reflected');
  assert(lane.visible&&floor.visible&&E.audience.group.visible&&scene.background&&R.target===null,'scene restored after the reflection');
  assert(Math.abs(seen.c.position.y+4)<1e-6,'camera mirrored in the floor');
  // A point on the floor must land on the same column and the mirrored row in both views.
  const p=new THREE.Vector3(.7,0,2);cam.updateMatrixWorld();const a=p.clone().project(cam),b=p.clone().applyMatrix4(seen.c.matrixWorldInverse).applyMatrix4(seen.c.projectionMatrix);
  assert(Math.abs(a.x-b.x)<1e-5&&Math.abs(a.y+b.y)<1e-5,'reflection lines up with the floor');
  R.render=()=>{throw Error('lost')};v.set(true,{...U.ladders.desktop[0]});cam.position.x=2;cam.updateMatrixWorld();assert.throws(()=>v.reflect(R,scene,cam,200,100));
  assert(lane.visible&&floor.visible&&scene.background&&R.target===null,'scene restored after a failed reflection');
  v.mirror.target.addEventListener('dispose',()=>disposed++);v.set(false);
  assert.equal(disposed,1);assert(!v.mirror.mesh.visible&&!v.dust.mesh.visible);
  [dj,crowd,card].forEach((m,i)=>assert.deepEqual([m.onBeforeCompile,m.customProgramCacheKey],before[i],'original shader restored'));
  v.set(true,U.ladders.mobile[3]);assert.equal(v.reflect(R,scene,cam,200,100),null,'reflection can be switched off');
}
// People before artists: the crowd is made simpler before the picture loses sharpness, on every kind of device.
for(const [name,l] of Object.entries(U.ladders)){const crowd=l.findIndex((x,i)=>i&&x.crowd<l[0].crowd),scale=l.findIndex((x,i)=>i&&x.scale<l[0].scale);if(scale>0)assert(crowd>0&&crowd<=scale,name+': crowd first')}
// Far too slow: more than one step at a time. The level found last time is the starting point next time.
assert(U.nextLevel('desktop',0,3)-0===3&&U.nextLevel('desktop',0,1.6)===2&&U.nextLevel('desktop',0)===1);assert(U.nextLevel('desktop',U.ladders.desktop.length-2,9)<=U.ladders.desktop.length-1);
// How fast people move. A calm song counted double is danced at half speed; ordinary songs keep their beat.
{const song=(bpm,snare,per,secs=60)=>{const beat=60/bpm,hits=[],snares=[];for(let t=0;t<secs;t+=beat/per)hits.push(t);if(snare)for(let t=beat;t<secs;t+=beat*snare)snares.push(t);return U.pace({beat,hits,snares})};
  assert.equal(song(140,4,1).clock,.5,'70 counted as 140');assert(song(140,4,1).vigor<.9,'calm songs move less');
  assert.equal(song(120,2,2).clock,1);assert.equal(song(128,2,4).vigor,1);assert.equal(song(90,2,2).clock,1);assert.equal(song(174,2,2).clock,.5,'very fast songs are danced at half speed');
  assert.deepEqual({...U.pace({})},{clock:1,vigor:1});assert.deepEqual({...U.pace({beat:.5,hits:[1],snares:[]})},{clock:1,vigor:1});}
console.log('PASS: Ultra ladders, recovery, preference, isolation, reflection geometry and exact restore');
