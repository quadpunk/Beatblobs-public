// Cala, the Ibiza venue: cost, exact restore of the older venue, free aisle, and that nothing is built before it is needed.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.resolve(__dirname,'../app/src/main/assets/www');
const T=globalThis.THREE=require(path.join(www,'three.min.js'));globalThis.BBUltraNeon=require(path.join(www,'ultra-neon.js'));const I=require(path.join(www,'ultra-ibiza.js'));
const named=(n,o=new T.Group())=>{o.name=n;return o},box=n=>named(n,new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial()));
function venue(menu){
  const g=new T.Group(),stage=named('dj-stage'),floor=box('neon-hall-floor'),rig=named('dj-rig'),score=box('dj-score-display'),truss=named('audience-overhead-truss'),people=box('adult-audience'),sky=box('ibiza-backdrop'),perf=named('ultra-performance'),early=box('');
  floor.position.set(0,menu?0:-1.27,-40);rig.add(box('a'),score);truss.add(box('b'));perf.add(box('dj'));early.layers.mask=0;rig.add(early);stage.add(rig,sky,box(''),perf);g.add(stage,floor,truss,people);if(!menu)stage.scale.set(4.84,4.84,1);return {E:{style:'ibiza',g,stage},floor,rig,score,truss,people,sky,perf,early}}
for(const menu of [false,true]){
  const v=venue(menu),before=new Map();v.E.g.traverse(o=>before.set(o,o.layers.mask));const count=()=>{let n=0;v.E.g.traverse(()=>n++);return n},n0=count();
  const c=I.mount(v.E,{menu});c.set(false);assert.equal(count(),n0,'nothing is built until Ultra is shown');
  c.set(true,{vol:.5});c.tick(4,1,1);c.tick(4.1,1,1.03);
  assert.equal(v.floor.layers.mask,0);assert.equal(v.truss.children[0].layers.mask,0);assert.equal(v.rig.children[0].layers.mask,0);
  for(const k of ['score','people','sky'])assert.notEqual(v[k].layers.mask,0,k+' stays');assert.notEqual(v.perf.children[0].layers.mask,0,'the new performer stays');
  let draws=0,tris=0;c.group.updateMatrixWorld(true);c.group.traverse(o=>{if(!o.isMesh)return;if(o.name==='ultra-mist'){assert(!o.visible&&!menu,'fog is drawn only just after a drop');return}draws++;const g=o.geometry;tris+=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:Number.isFinite(g.instanceCount)?g.instanceCount:1);
    for(const k of ['position','normal'])for(const x of g.attributes[k]?.array||[])assert(Number.isFinite(x),o.name+' '+k)});
  assert(draws<=16,'draws '+draws);assert(tris<45000,'triangles '+tris);
  // Solid parts stay out of the aisle that the lane runs through, and nothing hangs low over it.
  if(!menu){const m=new T.Matrix4(),p=new T.Vector3();c.group.traverse(o=>{if(!o.isInstancedMesh||/fixture|palm/.test(o.name))return;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);assert(!(Math.abs(p.x)<4&&p.z>-40&&p.y<8),o.name+' in the aisle '+p.toArray())}})}
  c.set(false);assert.equal(c.group.visible,false);for(const [o,m] of before)assert.equal(o.layers.mask,m,'restored exactly: '+o.name);
  c.set(true);c.set(true);c.set(false);for(const [o,m] of before)assert.equal(o.layers.mask,m);
  console.log('ok',menu?'menu':'game',draws,'draws',Math.round(tris),'triangles');
}
// Fireworks: only in the last part of a song, bursts on the beat, never closer than .45 s, frozen in pause, gone afterwards.
assert.equal(I.showLength(15),0,'too short a song');assert(I.showLength(200)<=26&&I.showLength(60)<10);
for(const bpm of [60,90,128,175,240]){
  const f=I.fireworks(),dur=180,dt=1/60,bursts=[];let was=f.shells.map(()=>-1),rising=0;
  for(let t=140;t<dur;t+=dt){const ph=t*bpm/60;f.tick(ph,dt,dur-t,dur);
    if(dur-t>I.showLength(dur))assert.equal(f.mesh.visible,false,'nothing before the last part');
    f.shells.forEach((s,i)=>{if(s.burst!==null&&s.age<0)rising++;if(s.burst!==null&&s.age>=0&&was[i]<0){const off=ph-s.burst;assert(off>=0&&off<=dt*bpm/60+1e-6&&Number.isInteger(s.burst),'burst on the beat');bursts.push(t)}was[i]=s.burst===null?-1:s.age})}
  assert(rising>0&&bursts.length>=8,bpm+' bpm: '+bursts.length+' bursts');for(let i=1;i<bursts.length;i++)assert(bursts[i]-bursts[i-1]>.45-dt*2,'no flicker '+bpm);
  assert(bursts.at(-1)>dur-3,'goes on to the end');f.tick(0,dt,dur,dur);assert.equal(f.mesh.visible,false,'a restart clears the sky');
}
{const f=I.fireworks(),n=v=>{f.set(v);return f.mesh.geometry.instanceCount};assert(n(1)>n(.35)&&n(.35)>n(0)&&n(0)>0,'cheaper levels');
  const v=venue(false),c=I.mount(v.E,{});c.set(true,{vol:.5});const at=(t,moving=true)=>c.tick(t*2,1,t,true,{moving,dur:200,left:200-t});for(let t=180;t<186;t+=.05)at(t);
  const sky=c.group.getObjectByName('ultra-fireworks');assert(sky.visible);const ages=()=>sky.material.uniforms.uA.value.map(a=>a.z).join();const was=ages();for(let i=0;i<20;i++)c.tick(372,1,186+i*.05,false,{moving:false,dur:200,left:14});assert.equal(ages(),was,'frozen in pause');
  c.set(false);assert.equal(sky.visible,false);c.set(true);c.tick(5,1,200,true,null);assert.equal(sky.visible,false,'none in free play or menus');console.log('ok fireworks')}
assert.equal(I.mount({style:'metal'}),null);console.log('PASS Ibiza venue: cost, free aisle, exact restore');
