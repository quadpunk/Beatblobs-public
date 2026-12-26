#!/usr/bin/env node
// Versus in the real page (two player frames, one song) and the TV remote through the Ultra menus.
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs');
const box=(p,s)=>p.locator(s).first().boundingBox();
async function song(p){await p.evaluate(()=>document.getElementById('stVirt').click());await p.evaluate(()=>document.getElementById('bDemo').click());await p.locator('#demo.on [data-demo="short"]').click();await p.locator('#song.on #bSongGo').waitFor()}
const openVersus=p=>p.evaluate(()=>document.querySelector('[id*=ersus i]:is(button)').click());
const frames=p=>p.frames().filter(f=>/bbvs=/.test(f.url()));
async function versus(app,name,settings,layout,viewport){
  const {ctx,p,errors}=await page(app,settings,{viewport});await song(p);await openVersus(p);await p.locator('.vsSetup .vsGo').waitFor();
  await p.locator('.vsLayout').selectOption(layout);await p.locator('.vsGo').click();
  await p.waitForFunction(()=>document.querySelector('.vsOverlay').hidden||/could not/i.test(document.querySelector('.vsOverlayTitle').textContent),null,{timeout:90000});
  assert.equal(await p.locator('.vsOverlay').isHidden(),true,name+': both players start, not "'+await p.locator('.vsOverlayTitle').textContent()+' '+await p.locator('.vsOverlayStatus').textContent()+'"');
  const both=frames(p);assert.equal(both.length,2,name);
  for(const f of both)await f.waitForFunction(()=>window.__bb.game.on&&window.__bb.game.lastSt>.5,null,{timeout:60000});
  assert.deepEqual(await Promise.all(both.map(f=>f.evaluate(()=>window.__bb.graphicsStatus().ultra.active))),[false,false],name+': two light playfields');
  await p.locator('.vsPause').click();await p.locator('.vsOverlay').waitFor();const at=await both[0].evaluate(()=>window.__bb.game.lastSt);await p.waitForTimeout(500);assert.equal(await both[0].evaluate(()=>window.__bb.game.lastSt),at,name+': paused');
  await p.locator('.vsOverlay>.vsPanel .vsActions button').first().click();await p.locator('.vsOverlay').waitFor({state:'hidden'});await both[1].waitForFunction(t=>window.__bb.game.lastSt>t+.5,at,{timeout:30000});
  await p.locator('.vsPause').click();await p.locator('.vsOverlay>.vsPanel .vsActions button').nth(2).click();await p.locator('.vsOverlay.vsResult').waitFor();
  const strip=await box(p,'.vsResult>.vsPanel');for(const n of [0,1]){const f=await p.locator('.vsFrames iframe').nth(n).boundingBox();assert(f.y+f.height<=strip.y+1||f.y>=strip.y+strip.height-1,name+': the result does not cover player '+(n+1))}
  assert(strip.y+strip.height<=viewport.height+1,name+': buttons on screen');assert.deepEqual(errors,[],name);await ctx.close();console.log('PASS versus',name);
}
async function tv(app){
  const ctx=await app.browser.newContext({viewport:{width:960,height:540},serviceWorkers:'block'});
  await ctx.addInitScript(()=>{localStorage.bb_webTvModeV1='on';if(!localStorage.bb_tvSettingsV1)localStorage.bb_tvSettingsV1=JSON.stringify({lang:'en',input:'keyboard',graphics:'high',ultra:true,theme:'adult',adultStyle:'ibiza',lanes:4});localStorage.bb_profile=JSON.stringify({nick:'Demo'})});
  const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(String(e)));await p.goto(app.url);await p.locator('#start.on').waitFor();await p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.active);
  // The focused control has the thick frame (menus shrink to fit 960x540, where a TV has two pixels per point), is on screen and nothing lies on top of it.
  const check=async name=>{await p.keyboard.press('ArrowDown');await p.waitForFunction(()=>{const e=document.querySelector('.bb-tv-focus');return e&&parseFloat(getComputedStyle(e).outlineWidth)>=2},null,{timeout:5000}).catch(()=>{});await p.waitForTimeout(250);const r=await p.evaluate(()=>{const e=document.querySelector('.bb-tv-focus');if(!e)return 'no focus';const b=e.getBoundingClientRect(),h=document.getElementById('bbTvHint')?.getBoundingClientRect(),c=getComputedStyle(e);if(parseFloat(c.outlineWidth)<2||c.outlineStyle!=='solid')return 'thin frame '+c.outline+' '+e.id+' '+devicePixelRatio;if(b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight)return 'outside '+(e.id||e.textContent);if(h?.width&&b.right>h.left&&b.left<h.right&&b.bottom>h.top&&b.top<h.bottom)return 'hint covers '+(e.id||e.textContent);return ''});assert.equal(r,'',name)};
  await check('start');for(const id of ['menu','demo','extra','pause']){await p.evaluate(id=>show(id),id);await p.waitForTimeout(300);for(let i=0;i<4;i++)await check(id+' '+i)}
  await p.evaluate(()=>show('menu'));await song(p);await check('song');await openVersus(p);await p.locator('.vsSetup .vsGo').waitFor();await check('versus');await check('versus');
  const wide=await p.evaluate(()=>[...document.querySelectorAll('#start .stBig b')].filter(e=>e.scrollWidth>e.parentElement.clientWidth).map(e=>e.textContent));assert.deepEqual(wide,[]);
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS TV remote focus');
}
(async()=>{const app=await open();try{
  await Promise.all([versus(app,'side by side, Metal',{adultStyle:'metal'},'side',{width:844,height:390}),tv(app)]);
  await Promise.all([versus(app,'face to face, Ibiza',{adultStyle:'ibiza'},'above',{width:390,height:844}),versus(app,'Kids',{theme:'kids',env:'beach'},'side',{width:844,height:390})]);
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
