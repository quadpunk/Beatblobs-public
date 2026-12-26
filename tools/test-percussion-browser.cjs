#!/usr/bin/env node
// Ibiza in a real browser: the percussionist plays beside the DJ with the song's own drums, and a failed download leaves the DJ alone without stopping High.
'use strict';
const assert=require('node:assert/strict'),U=require('./ultra-page.cjs');
const find=p=>p.evaluate(()=>{const g=window.__bb.gameScene.getObjectByName('ultra-percussion'),dj=window.__bb.gameScene.getObjectByName('ultra-performance');let on=!!g;for(let o=g;o;o=o.parent)on&&=o.visible;return {there:on,dj:!!dj?.visible,active:window.__bb.graphicsStatus().ultra.active,drums:!!window.BBUltraNeon.song.drums}});
(async()=>{const app=await U.open();try{
  const run=async broken=>{const {ctx,p,errors}=await U.page(app,{ultra:true,adultStyle:'ibiza'},{viewport:{width:640,height:360}});
    if(broken){await ctx.route(/ultra-performer-percussion/,r=>r.abort());await p.reload()}
    await U.play(p);await p.waitForTimeout(1500);const s=await find(p);assert.equal(s.there,!broken,'percussionist '+JSON.stringify(s));assert(s.dj&&s.active,'DJ and High '+JSON.stringify(s));
    if(!broken){const pose=()=>p.evaluate(()=>{const out=[];window.__bb.gameScene.getObjectByName('ultra-percussion').traverse(o=>{if(/^(upper|lower)arm_/.test(o.name))out.push(...o.quaternion.toArray())});return out}),a=await pose();await p.waitForTimeout(400);assert.notDeepEqual(await pose(),a,'the arms move');assert(s.drums,'the drums of the song reach the player')}
    assert.deepEqual((errors||[]).filter(e=>!/percussion|ERR_FAILED/i.test(String(e))),[]);await ctx.close()};
  await Promise.all([run(false),run(true)]);console.log('PASS percussionist beside the DJ, DJ alone when the file is missing')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
