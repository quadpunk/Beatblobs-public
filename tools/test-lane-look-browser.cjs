#!/usr/bin/env node
// Notes, bombs and held notes in the real game, High and Simplified: held notes reach exactly to their end, and nothing moves or changes size with the look.
'use strict';
const U=require('./ultra-page.cjs'),assert=require('node:assert/strict');
async function look(app,high,timing){
  const {ctx,p,errors}=await U.page(app,{...(high?{}:{graphics:'low',ultra:false}),timingTarget:timing},{viewport:{width:640,height:360}});await U.play(p);
  const r=await p.evaluate(async()=>{const g=__bb.game,now=g.lastSt;let k=0;g.extraRun='hold';for(const n of g.notes){if(n.t<now+.8)continue;k++;if(k%5===0){n.bomb=true;if(n.mesh){n.mesh.visible=false;n.mesh=null}}else if(k%5===2)n.holdEnd=n.t+.3}
    let best=null;for(let i=0;i<400&&!best;i++){await new Promise(r=>setTimeout(r,25));
      const seen=g.notes.filter(n=>n.mesh?.visible),h=seen.find(n=>n.holdEnd&&n.holdViz?.tail.visible),b=seen.find(n=>n.bomb),n=seen.find(n=>!n.bomb),pair=seen.filter(n=>!n.bomb&&n.t>g.lastSt+.1); // a note waits at its pad in the pad view
      ;if(!h||!b||pair.length<2)continue;
      const [x,y]=[pair[0],pair[pair.length-1]],speed=(x.mesh.position.z-y.mesh.position.z)/(y.t-x.t),v=h.holdViz,box=m=>{m.geometry.computeBoundingBox();return m.geometry.boundingBox.max.toArray().map(q=>+q.toFixed(3))};
      best={speed,length:v.bar.scale.z,wanted:speed*(h.holdEnd-h.t),far:v.bar.position.z-v.bar.scale.z/2,tail:v.tail.position.z,bar:v.bar.material.type,note:n.mesh.children[0].material.name,noteBox:box(n.mesh.children[0]),bomb:b.mesh.children[0].material.name,spikes:b.mesh.children.length,glass:!!__bb.gameScene.getObjectByName('ultra-lane-glass')?.visible}}
    return best});
  assert.deepEqual(errors,[]);assert(r,'a held note, a bomb and two notes were seen');await ctx.close();return r}
(async()=>{const app=await U.open();try{
  const [a,b,c]=await Promise.all([look(app,true,'line'),look(app,false,'line'),look(app,true,'pads')]);
  for(const r of [a,b,c]){assert(r.wanted>1&&Math.abs(r.length-r.wanted)<.02,'as long as it is held: '+JSON.stringify(r));assert(Math.abs(r.far-r.tail)<.02,'the ring sits at the end');assert(r.spikes>=3,'a bomb has spikes')}
  assert(a.note==='ultra note'&&a.bomb==='ultra bomb'&&a.bar==='ShaderMaterial'&&a.glass);assert(b.note===''&&b.bomb===''&&b.bar==='MeshBasicMaterial'&&!b.glass,'Simplified keeps its look');
  assert(a.noteBox[0]===b.noteBox[0]&&a.noteBox[2]===b.noteBox[2]&&a.noteBox[1]===.191,'same size');assert(Math.abs(a.speed-b.speed)<.05,'same speed');
  console.log('PASS lane look: held notes to their end, notes, bombs and glass in High, plain in Simplified');
 }finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
