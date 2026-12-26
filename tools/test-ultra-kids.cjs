// The Kids worlds of Ultra: cost, free aisle, calm when nothing plays, confetti on streaks, and exact restore of the older scenery.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.resolve(__dirname,'../app/src/main/assets/www');
const T=globalThis.THREE=require(path.join(www,'three.min.js'));globalThis.BBUltraNeon=require(path.join(www,'ultra-neon.js'));const K=require(path.join(www,'ultra-kids.js'));
const std=c=>new T.MeshStandardMaterial({color:c}),mesh=(m,n='')=>{const o=new T.Mesh(new T.SphereGeometry(1,8,6),m);o.name=n;return o};
let danced=0;const makeBlob=c=>{const g=new T.Group(),inner=new T.Group();g.add(inner);const plate=mesh(new T.MeshStandardMaterial({color:0xffffff,transparent:true}),'plate');inner.add(mesh(std(c)),plate,mesh(new T.MeshBasicMaterial(),'eye'));g.userData={inner,hands:[mesh(std(c)),mesh(std(c))],mouth:mesh(std(1))};return g};
let width=3;const make={makeBlob,addHands:b=>b,headphones:b=>b,hostTick(){danced++},width:()=>width};
for(const style of ['club','beach','studio','space','menu']){
  const g=new T.Group(),old=mesh(std(1),'old'),off=mesh(std(2),'hidden'),dj=makeBlob(0xff0000);off.layers.mask=0;g.add(old,off);if(style==='menu')g.add(dj);const meter={set(){}},hosts=[dj],E={g,hosts,meter};
  const m=K.mount(E,{style,make});m.set(false);assert.equal(g.children.length,style==='menu'?3:2,'nothing is built until Ultra is shown');
  const body=dj.userData.inner.children[0],skin=body.material;m.set(true,{crowd:380,vol:1});m.tick(640,1,1,{streak:0});m.tick(640.5,1,1.05,{streak:0});
  assert.equal(old.layers.mask,0,'older scenery rests');if(style==='menu'){assert.notEqual(body.material,skin);assert.equal(dj.userData.inner.children[1].visible,false)}else{assert.equal(E.hosts.length,3);assert.equal(E.meter,undefined)}
  g.updateMatrixWorld(true);let draws=0,tris=0;const q=new T.Matrix4(),p=new T.Vector3();
  m.group.traverse(o=>{if(!o.isMesh||!o.visible)return;draws++;const x=o.geometry,n=o.isInstancedMesh?o.count:x.isInstancedBufferGeometry?x.instanceCount:1;tris+=(x.index?x.index.count:x.attributes.position.count)/3*n;assert(o.material.isShaderMaterial||o.name===''||/eye|plate/.test(o.name),'own material');
    // Nothing solid stands in the aisle under the notes, in front of the stage.
    if(o.isInstancedMesh&&style!=='menu')for(let i=0;i<o.count;i++){o.getMatrixAt(i,q);p.setFromMatrixPosition(q);assert(p.toArray().every(Number.isFinite));if(Math.abs(p.x)<4&&p.z>-14.5&&p.z<4&&p.y<7.5){const s=new T.Vector3().setFromMatrixScale(q);assert(s.x>30,'aisle '+style+' '+p.toArray())}}});
  assert(draws<=(style==='menu'?30:44),style+' draws '+draws);assert(tris<260000,style+' triangles '+tris);
  if(style!=='menu'){
    for(const w of [2.8,5.4]){width=w;m.set(true,{crowd:380,vol:1});m.people.group.traverse(o=>{const a=o.geometry?.attributes.aT;if(a)for(let i=0;i<a.count;i++)assert(Math.abs(a.getX(i))>w+.5,'visitor on the lane')})}width=3;
    m.set(true,{crowd:140,vol:0});let few=0;m.people.group.traverse(o=>{if(/kids-visitors/.test(o.name))few+=o.geometry.instanceCount});assert(few<m.people.count*.55,'the ladder thins the crowd');
    for(let i=0;i<120;i++)m.tick(641+i/30,.2,2+i/30,{play:false});assert(m.at.uPlay.value<.02,'the crowd rests in silence');
  }
  for(let i=0;i<9;i++)m.tick(650+i,.5,10+i,{streak:24});assert.equal(m.paper.mesh.visible,false);m.tick(660,.5,20,{streak:25});assert.equal(m.paper.mesh.visible,true,'confetti at 25 in a row');for(let i=0;i<90;i++)m.tick(661+i*.2,.5,20+i*.1,{streak:26});assert.equal(m.paper.mesh.visible,false,'and it ends');
  m.tick(690,.5,40,{streak:50,still:true});assert.equal(m.paper.mesh.visible,false,'reduced motion: none');
  m.set(false);assert.equal(old.layers.mask,1);assert.equal(off.layers.mask,0);assert.equal(E.hosts,hosts);assert.equal(E.meter,meter);assert.equal(body.material,skin);assert.equal(dj.userData.inner.children[1].visible,true);assert.equal(m.group.visible,false);
  console.log('ok',style,draws,'draws',Math.round(tris),'triangles');
}
assert(danced>0);assert.equal(K.mount({g:new T.Group()},{style:'neon',make}),null);{ // The DJ really performs: hands and body travel, land on the beat, and rest when the music does
  const span=(name,f)=>{let a=1e9,b=-1e9;for(let i=0;i<160;i++){const v=f(K.hostPose(name,i/20,.7));a=Math.min(a,v);b=Math.max(b,v)}return b-a};
  for(const list of Object.values(K.HOST)){assert(new Set(list).size>=5);for(const n of list){const most=Math.max(...[0,1,2].flatMap(k=>[span(n,o=>o.l[k]),span(n,o=>o.r[k])]),span(n,o=>o.x),span(n,o=>o.turn),span(n,o=>o.y));assert(most>.25,n+' is more than a nod: '+most);
    const a=K.hostPose(n,0,.7),z=K.hostPose(n,8-1e-6,.7);for(const k of ['x','y','tilt'])assert(Math.abs(a[k]-z[k])<.05,n+' ends where it began: '+k)}}
}
console.log('PASS Kids worlds: cost, free aisle, rest, confetti, exact restore');
