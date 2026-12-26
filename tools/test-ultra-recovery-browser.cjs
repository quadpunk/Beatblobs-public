#!/usr/bin/env node
// Ultra when things go wrong: the device takes the graphics away mid-song, and the second start happens without a network.
'use strict';
const assert=require('node:assert/strict'),{open,page,play}=require('./ultra-page.cjs');
const viewport={width:640,height:360};
async function lost(app,name,settings,running){
  const {ctx,p,errors}=await page(app,settings,{viewport});await play(p);await p.waitForFunction(running,null,{timeout:60000});await p.waitForTimeout(1200);
  const shot=async()=>(await p.screenshot({clip:{x:0,y:0,width:640,height:200}})).length,before=await shot();
  await p.evaluate(()=>{window.lose=window.__bb.R.getContext().getExtension('WEBGL_lose_context');window.lose.loseContext()});
  await p.waitForFunction(()=>window.__bb.game.paused);assert.equal(await p.locator('#pause.on #pauseInfo').isVisible(),true,name+': the pause says why');
  const at=await p.evaluate(()=>window.__bb.game.lastSt);await p.waitForTimeout(700);assert.equal(await p.evaluate(()=>window.__bb.game.lastSt),at,name+': the song waits');
  await p.evaluate(()=>window.lose.restoreContext());await p.waitForFunction(()=>!window.__bb.R.getContext().isContextLost());await p.locator('#pauseInfo').waitFor({state:'hidden'});
  await p.locator('#bRes').click();await p.waitForFunction(t=>!window.__bb.game.paused&&!window.__bb.game.counting&&window.__bb.game.lastSt>t+1,at,{timeout:30000});
  assert.equal(await p.evaluate(running),true,name+': Ultra is still on');const after=await shot();
  assert(after>before*.6,name+': the venue is back ('+before+' to '+after+' bytes of picture)');
  assert.deepEqual(errors.filter(e=>!/Context (Lost|Restored)/.test(e)),[],name);await ctx.close();
}
async function offline(app){
  const ctx=await app.browser.newContext({locale:'en-US',viewport});
  await ctx.addInitScript(()=>{if(!localStorage.getItem('bb_settings')){localStorage.setItem('bb_settings',JSON.stringify({lang:'en',input:'virtual',graphics:'high',ultra:true,theme:'adult',adultStyle:'metal',lanes:4,diff:'medium'}));localStorage.setItem('bb_profile',JSON.stringify({nick:'Demo'}))}});
  const ready=p=>p.waitForFunction(()=>window.__bb?.graphicsStatus().ultra.active,null,{timeout:60000});
  // First visit installs the worker; the second fetches the performers through it.
  let p=await ctx.newPage();await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:60000});await p.reload({waitUntil:'domcontentloaded'});await ready(p);
  const kept=()=>p.evaluate(async()=>{let n=0;for(const k of await caches.keys())for(const r of await (await caches.open(k)).keys())if(/graphics\/ultra-/.test(r.url))n++;return n});
  for(let i=0;i<40&&await kept()<5;i++)await p.waitForTimeout(250);assert(await kept()>=5,'the crowd and the band are kept');await p.close();
  await ctx.setOffline(true);p=await ctx.newPage();const failed=[];p.on('requestfailed',r=>failed.push(r.url()));
  await p.goto(app.url,{waitUntil:'domcontentloaded'});await ready(p);await play(p);
  assert.equal(await p.evaluate(()=>window.__bb.graphicsStatus().ultra.active&&!!window.__bb.gameScene.getObjectByName('ultra-band-set')?.visible),true,'the band plays offline');
  assert.deepEqual(failed.filter(u=>/graphics\/|ultra/.test(u)),[],'nothing in Ultra needs the network');await ctx.close();
}
(async()=>{const app=await open();try{
  await Promise.all([lost(app,'Metal',{adultStyle:'metal'},()=>window.__bb.graphicsStatus().ultra.active),lost(app,'Kids',{theme:'kids',env:'beach'},()=>kidsUltraOn())]);
  console.log('PASS: losing the graphics pauses the song and Ultra comes back');await offline(app);console.log('PASS: Ultra starts and plays without a network after the first visit');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
