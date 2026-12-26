#!/usr/bin/env node
// The performance log in the real game: switched on in the settings, a song logged, exported as a file and still there after a restart.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{open,page,play}=require('./ultra-page.cjs');
(async()=>{const app=await open();try{
  const {ctx,p,errors}=await page(app,{lang:'en',nick:'Demo'});await p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.active);
  await p.evaluate(()=>{window.showSaveFilePicker=undefined});
  const click=id=>p.evaluate(id=>document.getElementById(id).click(),id),settings=async()=>{await click('bSet');await p.locator('#set.on').waitFor();await p.locator('#set-tab-style').click();await p.locator('#perfLogSel').waitFor()};
  await p.locator('#stVirt').click();await p.locator('#menu.on').waitFor();await settings();
  assert.equal(await p.evaluate(()=>window.__bb.perfLog.on),false,'off by default');assert.equal(await p.evaluate(()=>document.querySelector('#perfLogBox').hidden),true);
  await p.locator('#perfLogSel').selectOption('1');assert.equal(await p.evaluate(()=>document.querySelector('#perfLogBox').hidden),false);
  assert.match(await p.locator('#perfLogBox').textContent(),/Measures how smoothly/);assert.equal(await p.evaluate(()=>window.__bb.perfLog.on),true);
  if(process.argv[3])await p.locator('#perfLogBox').scrollIntoViewIfNeeded().then(()=>p.screenshot({path:process.argv[3]}));
  await click('bSetBack');await p.locator('#menu.on').waitFor();await play(p,false);await p.waitForFunction(()=>window.__bb.game.lastSt>8);await p.locator('#pauseB').click();await p.waitForTimeout(1500);
  await click('bQuit');await p.waitForTimeout(700);await settings();assert.match(await p.locator('#perfLogInfo').textContent(),/1 songs/);
  const got=p.waitForEvent('download');await p.locator('#perfLogExport').click();const d=await got;assert.match(d.suggestedFilename(),/^MIDI-Beat-performance-[\w-]+\.json$/);
  const text=fs.readFileSync(await d.path(),'utf8'),f=JSON.parse(text),s=f.sessions.find(x=>x.kind==='song');if(process.argv[2])fs.writeFileSync(process.argv[2],text);
  assert.equal(f.format,'MIDI-Beat performance log');assert(f.device.gpu&&f.device.userAgent&&f.device.screen);assert.equal(s.graphics,'high3d');assert.equal(s.venue,'neon');assert(s.seconds>=5&&s.fps>0&&s.cpu.mean>0&&s.scene>0&&s.draws>0,JSON.stringify(s).slice(0,400));
  assert(!/Demo|short/i.test(text),'no name and no song');assert(s.frame.worst<5000,'the pause is not a slow picture');
  await p.reload({waitUntil:'domcontentloaded'});await p.locator('#start.on #stVirt').waitFor();assert.equal(await p.evaluate(()=>window.__bb.perfLog.on),true,'stays on');assert(await p.evaluate(()=>window.__bb.perfLog.count().songs)>=1,'kept');
  assert.deepEqual(errors,[]);console.log('PASS performance log in the game:',f.summary.find(x=>/song/.test(x)));await ctx.close();
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
