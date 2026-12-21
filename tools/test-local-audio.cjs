#!/usr/bin/env node
// Run against an actual Python server (or hosted public build) with Playwright.
// BB_TEST_URL=http://localhost:8765/ BB_CHROMIUM=/path/to/chromium ...
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const url=process.env.BB_TEST_URL||'http://localhost:8000/';
const publicMode=process.env.BB_TEST_PUBLIC==='1',poison=publicMode&&process.env.BB_TEST_POISON==='1';
(async()=>{
 let browser=await chromium.launch({executablePath:process.env.BB_CHROMIUM||undefined,headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const c=await browser.newContext({viewport:{width:960,height:600},locale:'en-US',reducedMotion:'reduce'});
  await c.addInitScript(()=>{window.__played=[];const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.duration>3)window.__played.push({duration:this.buffer.duration,loop:this.loop});return start.apply(this,args)}});
  const p=await c.newPage(),errors=[],media=[];
  p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(/\.mp3$/.test(r.url()))media.push({url:r.url(),status:r.status()})});
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.locator('#nick.on #nickInput').fill('LocalAudioTest');
  if(publicMode){
   await p.evaluate(()=>navigator.serviceWorker.ready);
   await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
   if(poison)await p.evaluate(async()=>{
    const k=(await caches.keys()).find(v=>v.startsWith('beatblobs-web:'+new URL('./',location.href).href+':'));
    const cache=await caches.open(k);
    for(const asset of ['music/FutureAmbient_3.mp3','music/crowd/menu-ambience.mp3','demos/glory-days.mp3'])await cache.put(asset,new Response('<html>bad cached response</html>',{headers:{'content-type':'text/html'}}));
   });
  }else{
   assert.equal(await p.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length),0,'fresh local version does not install worker');
  }
  await p.locator('#nickOkFirst').click();await p.locator('#start.on #stVirt').click();
  await p.waitForFunction(()=>__played.some(x=>x.loop&&x.duration>20&&x.duration<25)&&__played.some(x=>x.loop&&x.duration>25&&x.duration<32),null,{timeout:30000});
  console.log('PASS: actual menu soundtrack and CC0 crowd ambience both started',await p.evaluate(()=>__played.filter(x=>x.loop)));
  await p.locator('#bDemo').click();
  for(const key of ['glory-days','flying-temple','vessels-of-eternity','starting-over','ciptuned-rock','7daysofvgm-cosmic-combatants']){
   await p.locator('#demo.on [data-demo="'+key+'"]').click();await p.locator('#song.on #bSongGo').waitFor({timeout:90000});console.log('PASS: actual recorded demo loaded through UI',key);
   if(key==='glory-days'){
    await p.locator('#bSongGo').click();await p.locator('#hud.on #pauseB').waitFor({timeout:90000});
    await p.waitForFunction(()=>__played.some(x=>!x.loop&&x.duration>200),null,{timeout:30000});
    console.log('PASS: actual recorded song AudioBufferSource started');
    await p.locator('#pauseB').click();await p.locator('#bEndNow').click();await p.locator('#res.on #bMenu2').click();
   }
   await p.locator('#song.on #bSongBack').click();
  }
  const clips=await p.evaluate(async()=>{const ctx=new AudioContext(),dur=[];try{for(const key of ['load-cheering','load-clapping','fail-boo','fail-clapping','fail-disapproval','success-applause','success-claps','menu-ambience']){const r=await fetch('music/crowd/'+key+'.mp3');dur.push((await ctx.decodeAudioData(await r.arrayBuffer())).duration)}return dur}finally{await ctx.close()}});
  assert(clips.every(d=>d>3)&&clips[7]>25);
  assert(media.every(r=>r.status===200),JSON.stringify(media.filter(r=>r.status!==200)));
  if(poison)assert(await p.evaluate(async()=>{const k=(await caches.keys()).find(v=>v.startsWith('beatblobs-web:'));const cache=await caches.open(k);return (await Promise.all(['music/FutureAmbient_3.mp3','music/crowd/menu-ambience.mp3','demos/glory-days.mp3'].map(async a=>(await cache.match(a))?.headers.get('content-type')))).every(v=>v?.startsWith('audio/'))}),'corrupt PWA audio entries repaired');
  // Simulate unpacking the local edition over the same server root/origin, so
  // the old PWA worker is genuinely active before migrating.
  if(process.env.BB_SWITCH_LINK&&process.env.BB_SWITCH_TO){
   fs.unlinkSync(process.env.BB_SWITCH_LINK);fs.symlinkSync(process.env.BB_SWITCH_TO,process.env.BB_SWITCH_LINK,'dir');
   await p.reload({waitUntil:'domcontentloaded'});
   await p.waitForFunction(async()=>!navigator.serviceWorker.controller&&!(await navigator.serviceWorker.getRegistrations()).some(r=>r.scope===new URL('./',location.href).href)&&!(await caches.keys()).some(k=>k.startsWith('beatblobs-web:'+new URL('./',location.href).href+':')),null,{timeout:30000});
   assert.match(await p.evaluate(()=>localStorage.getItem('bb_profile')),/LocalAudioTest/);
   assert.equal(await p.evaluate(async()=>(await caches.keys()).filter(k=>k.startsWith('beatblobs-web:'+new URL('./',location.href).href+':')).length),0);
   console.log('PASS: old Beat Blobs worker/cache retired after local switch; nickname retained');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: audio smoke test, all six recorded demos and eight CC0 clips, actual Python-served game');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
