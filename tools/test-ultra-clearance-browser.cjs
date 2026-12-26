#!/usr/bin/env node
// Nothing of the metal hall may stand or hang where the band moves: from the knees to above a jump, an arm's width around each head.
'use strict';
const assert=require('node:assert/strict'),U=require('./ultra-page.cjs');
(async()=>{const app=await U.open();try{
  const ctx=await app.browser.newContext({viewport:{width:640,height:360},locale:'en-US',serviceWorkers:'block'});await ctx.addInitScript(p=>{localStorage.setItem('bb_settings',JSON.stringify(p));localStorage.setItem('bb_profile',JSON.stringify({nick:'Demo'}))},{lang:'en',input:'virtual',graphics:'high',ultra:true,theme:'adult',adultStyle:'metal',env:'club',cameraMode:'1',lanes:4,diff:'medium'});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on #stVirt').waitFor();
  await p.evaluate(()=>{const R=__bb.R,r=R.render;R.render=function(s,c){if(s.getObjectByName?.('ultra-performer-guitarist'))window.shownScene=s;return r.call(this,s,c)}});await U.play(p,true);await p.waitForFunction(()=>window.shownScene?.getObjectByName('ultra-foundry'));
  const got=await p.evaluate(()=>{const s=shownScene,V=THREE.Vector3,hits=[],b=new THREE.Box3(),M=new THREE.Matrix4(),q=new THREE.Matrix4();let checked=0;s.updateMatrixWorld(true);
    const room=['guitarist','bassist','singer'].map(n=>{const h=s.getObjectByName('ultra-performer-'+n).skeleton.bones.find(x=>x.name==='head').getWorldPosition(new V());return {n,box:new THREE.Box3(new V(h.x-1.2,h.y-2.6,h.z-1),new V(h.x+1.2,h.y+1.5,h.z+1))}});
    s.traverse(m=>{if(!m.isMesh||!m.name.startsWith('ultra-foundry'))return;m.geometry.boundingBox||m.geometry.computeBoundingBox();for(let i=0;i<(m.isInstancedMesh?m.count:1);i++){M.copy(m.matrixWorld);if(m.isInstancedMesh){m.getMatrixAt(i,q);M.multiply(q)}b.copy(m.geometry.boundingBox).applyMatrix4(M);if(b.getSize(new V()).length()>40)continue;checked++;for(const r of room)if(b.intersectsBox(r.box))hits.push(r.n+' '+m.name+' '+b.min.toArray().map(v=>v.toFixed(1))+' .. '+b.max.toArray().map(v=>v.toFixed(1)))}});return {checked,hits}});
  assert(got.checked>200,'parts of the hall checked: '+got.checked);assert.deepEqual(got.hits,[]);assert.deepEqual(errors,[]);console.log('PASS clearance: '+got.checked+' parts, none where the band moves');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
