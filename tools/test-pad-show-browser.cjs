// The light show in the real game with a pretended Launchpad X: count-in, music on free pads only, the end, and dark when it is off. No hardware involved.
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs');
(async()=>{const app=await open();try{
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,adultStyle:'neon',diff:'easy',lanes:8,challenge:false,input:'midi',led:true,devId:'novation-launchpad-x',ledPortManual:false,engine:'classic'},{viewport:{width:960,height:540}});
  await ctx.addInitScript(()=>{window.__midi=[];const port=(type)=>({id:'p-'+type,name:'Launchpad X LPX MIDI',manufacturer:'Novation',type,state:'connected',connection:'open',open(){return Promise.resolve(this)},close(){},addEventListener(){},removeEventListener(){},send(b){__midi.push([performance.now(),...b])}});
    const i=port('input'),o=port('output'),acc={inputs:new Map([[i.id,i]]),outputs:new Map([[o.id,o]]),sysexEnabled:true,onstatechange:null,addEventListener(){},removeEventListener(){}};Object.defineProperty(navigator,'requestMIDIAccess',{value:async()=>acc})});
  // The factory pads are known for this model, so the player goes straight in with the keyboard while the lamps are on.
  await p.reload();await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();
  await p.evaluate(()=>{const S=__bb.S;S.input='midi';window.mbDevices.ports(['Launchpad X LPX MIDI']);S.led=true;window.mbDevices.refresh()});await p.waitForFunction(()=>window.mbLed.active(),null,{timeout:15000});
  await p.locator('#bDemo').click({timeout:10000});await p.locator('#demo.on [data-demo="flying-temple"]').click();await p.locator('#song.on #bSongGo').waitFor({timeout:60000});await p.waitForFunction(()=>__bb.game.timeline,null,{timeout:20000});
  await p.evaluate(()=>{__midi.length=0});await p.locator('#bSongGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.3,null,{timeout:60000});const intro=await p.evaluate(()=>__midi.splice(0).filter(m=>m[1]===144));assert(intro.length>8,'intro '+intro.length);
  await p.waitForFunction(()=>!__bb.game.introPending);await p.evaluate(()=>{__midi.length=0});await p.waitForTimeout(4000);
  const run=await p.evaluate(()=>[__bb.game.lastSt,__midi.splice(0).filter(m=>m[1]===144)]),lanes=run[1].filter(m=>m[2]<=18),free=run[1].filter(m=>m[2]>18);assert(free.length>10&&free.length<=40*11,'free pads '+free.length);assert(lanes.every(m=>[5,9,7,15,11,39,47,51,55,23,0,21].includes(m[3])),'lanes only show the game');
  await p.evaluate(()=>{__bb.S.padShow=0});await p.waitForTimeout(500);await p.evaluate(()=>{__midi.length=0});await p.waitForTimeout(1500);assert.equal((await p.evaluate(()=>__midi.filter(m=>m[1]===144&&m[2]>18&&m[3]))).length,0,'off is off');
  await p.evaluate(()=>{__bb.S.padShow=1});await p.waitForTimeout(600);await p.keyboard.press('Escape');await p.waitForTimeout(400);await p.evaluate(()=>{__midi.length=0});await p.waitForTimeout(700);assert.equal((await p.evaluate(()=>__midi.filter(m=>m[1]===144&&m[2]>18&&m[3]))).length,0,'still while paused');
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS pad show in the game: intro '+intro.length+', '+free.length+' messages in 4 s, lanes free');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
