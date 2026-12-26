// The Foundry, the Metal venue: cost, free aisle, exact restore, and jets that fire only with strong music.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.resolve(__dirname,'../app/src/main/assets/www');
const T=globalThis.THREE=require(path.join(www,'three.min.js'));globalThis.BBUltraNeon=require(path.join(www,'ultra-neon.js'));globalThis.BBUltraIbiza=require(path.join(www,'ultra-ibiza.js'));const M=require(path.join(www,'ultra-metal.js'));
const named=(n,o=new T.Group())=>{o.name=n;return o},box=n=>named(n,new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial()));
for(const menu of [false,true]){
  const g=new T.Group(),stage=named('dj-stage'),floor=box('neon-hall-floor'),score=box('dj-score-display'),rig=named('dj-rig'),band=named('ultra-band-set'),people=box('adult-audience'),walls=[-1,1].map(s=>{const w=named('neon-sidewall');w.position.x=s*(menu?11.5:21.9);const poster=box('ultra-graffiti-side'),decor=named('metal-wall-decor');decor.add(box('old'));w.add(box(''),decor,poster);return w});
  floor.position.set(0,menu?0:-1.27,-40);rig.add(box('a'),score);band.add(box('b'));stage.add(rig,band);g.add(stage,floor,people,...walls);const E={style:'metal',g,stage};
  const before=new Map();g.traverse(o=>before.set(o,o.layers.mask));const m=M.mount(E,{menu});m.set(false);assert.equal(m.parts.length,0,'nothing is built until Ultra is shown');
  m.set(true,{vol:.5});m.tick(1,1,1,true);m.tick(1.05,1,1.03,true);assert.equal(floor.layers.mask,0);assert.equal(rig.children[0].layers.mask,0);for(const w of walls){assert.equal(w.children[1].children[0].layers.mask,0);assert.notEqual(w.children[2].layers.mask,0,'poster walls stay')}
  for(const o of [score,people,band.children[0]])assert.notEqual(o.layers.mask,0,o.name+' stays');
  g.updateMatrixWorld(true);let draws=0,tris=0;const q=new T.Matrix4(),p=new T.Vector3();
  for(const part of m.parts)part.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;draws++;if(o.isPoints)return;const x=o.geometry;tris+=(x.index?x.index.count:x.attributes.position.count)/3*(o.isInstancedMesh?o.count:Number.isFinite(x.instanceCount)?x.instanceCount:1);
    if(o.isInstancedMesh&&!/fixture/.test(o.name)){for(let i=0;i<o.count;i++){o.getMatrixAt(i,q);p.setFromMatrixPosition(q).applyMatrix4(o.matrixWorld);assert(p.toArray().every(Number.isFinite));if(!menu)assert(!(Math.abs(p.x)<4&&p.z>-43&&p.y<8),o.name+' in the aisle '+p.toArray())}}});
  assert(draws<=22,'draws '+draws);assert(tris<60000,'triangles '+tris);
  // Fire stands beside the stage, never over the lanes.
  for(const part of m.parts)part.traverse(o=>{if(o.name==='ultra-jet')for(let i=0;i<2;i++)assert(Math.abs(o.geometry.attributes.aPos.getX(i))>(menu?6:12))});
  m.set(false);for(const part of m.parts)assert.equal(part.visible,false);for(const [o,k] of before)assert.equal(o.layers.mask,k,'restored exactly: '+o.name);
  console.log('ok',menu?'menu':'game',draws,'draws',Math.round(tris),'triangles');
}
{let up=0,was=0,last=-9,least=99,most=0;for(let i=0;i<6400;i++){const ph=i/100,l=M.blinderLevel(ph,1);assert(l>=0&&l<=1);if(l>.1&&was<=.1){least=Math.min(least,ph-last);last=ph;up++}was=l;most=Math.max(most,l);assert.equal(M.blinderLevel(ph,.4),0,'calm music: dark')}
 assert(up===4&&least>=4&&most<.7,'one swell in four bars');assert.equal(M.blinderLevel(1,1,{quiet:true}),0);assert(M.blinderLevel(9,1,{since:.3})>.9&&M.blinderLevel(9,1,{since:2.3})<.1,'the drop is the brightest, and it cools')}
let on=0,big=0;for(let i=0;i<1600;i++){const ph=i/100,l=M.jetLevel(ph,1);assert(l>=0&&l<=1);if(l>.02)on++;big=Math.max(big,l);assert.equal(M.jetLevel(ph,.3),0,'calm music: no fire')}
assert(on/1600<.18&&big>.9,'short bursts');assert.equal(M.mount({style:'ibiza'}),null);console.log('PASS Metal venue: cost, free aisle, jets, exact restore');
