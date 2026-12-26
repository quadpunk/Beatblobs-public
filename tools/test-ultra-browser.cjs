#!/usr/bin/env node
// Ultra in the real page: switching, persistence, phone profile, resource cleanup and the fallback to Detailed.
'use strict';
const assert=require('node:assert/strict'),{open,page,play}=require('./ultra-page.cjs');
const pick=(p,v)=>p.evaluate(v=>document.querySelector('#startGraphicsChoice [data-graphics="'+v+'"]').click(),v);
const small={width:640,height:360}; // software WebGL: fewer pixels, same code paths
const active=p=>p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.active);
async function switching(app){
  // A player who used Detailed: the shared profile has 3D graphics and no word about Ultra.
  const {ctx,p,errors,status}=await page(app,{ultra:undefined},{viewport:small});
  await active(p);assert.equal(await p.locator('#startGraphicsChoice [data-graphics]').count(),2,'Performance or Ultra');
  const fall=()=>p.evaluate(()=>disableUltra(Error('simulated')));
  const settled=()=>p.evaluate(()=>new Promise(r=>{let n=0;const f=()=>++n>3?r({...window.__bb.R.info.memory}):requestAnimationFrame(f);f()}));
  await pick(p,'ultra');await active(p);await settled();await fall();await p.waitForFunction(()=>!window.__bb.graphicsStatus().ultra.active);
  // The first fall fetches the older DJ; count from when the simpler 3D is really on screen.
  await p.waitForFunction(()=>{const s=window.__bb.graphicsStatus();return s.highReady&&!s.loading&&typeof DJ10_MODELS!=='undefined'});await p.waitForTimeout(500);
  const first=await settled();
  for(let i=0;i<2;i++){await pick(p,'ultra');await active(p);await settled();await fall();await p.waitForFunction(()=>!window.__bb.graphicsStatus().ultra.active)}
  const last=await settled();assert(last.textures<=first.textures&&last.geometries<=first.geometries,'switching must not accumulate GPU resources '+JSON.stringify([first,last]));
  // One menu design everywhere (owner's decision, M29); Kids keeps its own letters, and only High changes the text over a running song.
  const design=()=>p.evaluate(()=>[document.body.classList.contains('ultra-ui'),getComputedStyle(document.querySelector('#start .panel')).fontFamily.includes('BB Text')||getComputedStyle(document.getElementById('start')).fontFamily.includes('BB Text')].join());
  assert.equal(await design(),'true,true','the simpler 3D has the same menus');
  assert.equal(await p.locator('#startGraphicsB').textContent(),'Graphics: Basic 3D');assert.equal(await p.locator('#startGraphicsChoice [data-graphics="ultra"]').textContent(),'Try High again');
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__bb?.graphicsStatus().menuHigh);assert.equal((await status()).ultra.active,false,'a device where Ultra failed is not put through it at every start');
  await pick(p,'low');assert.equal(await design(),'true,true','Simplified has the same menus');assert.equal(await p.evaluate(()=>document.body.classList.contains('ultra-hud')),false,'the song view of Simplified is untouched');const place=()=>p.evaluate(()=>['startP','startLogo','stVirt','stKey','stMidi','themeSeg'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}));await p.waitForTimeout(600);const flat=await place();
  await pick(p,'ultra');await active(p);assert.equal(await design(),'true,true','Ultra menus');await p.waitForTimeout(600);assert.deepEqual(await place(),flat,'same placements in 2D and 3D');assert(await p.evaluate(()=>document.fonts.load("800 40px 'BB Title'").then(f=>f.length))>0,'title font loads');
  assert.equal(await p.locator('#stKey b').textContent(),'Gamepad');
  const theme=t=>p.evaluate(t=>document.querySelector('#themeSeg [data-t="'+t+'"]').click(),t);
  await theme('kids');assert.equal(await design(),'true,false','Kids: same menus, own letters');await theme('adult');await active(p);assert.equal(await design(),'true,true');
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('bb_settings')));assert.equal(saved.graphics,'high','Stable reads Detailed');assert.equal(saved.ultra,true);
  assert.equal(await p.locator('#startGraphicsB').textContent(),'Graphics: High (3D)');
  await p.reload({waitUntil:'domcontentloaded'});await active(p);
  await p.locator('#startGraphicsB').click();assert.equal((await status()).requested,'low');await p.locator('#startGraphicsB').click();await active(p);
  assert.deepEqual(errors.filter(e=>!e.includes('Error: simulated')),[]);await ctx.close();
}
async function phone(app){
  const {ctx,p,errors,status}=await page(app,{},{viewport:{width:390,height:844},isMobile:true,hasTouch:true});await active(p);
  assert.equal((await status()).ultra.profile,'mobile');
  for(const b of await p.locator('#startGraphicsChoice [data-graphics]').all()){if(!await b.isVisible())continue;const r=await b.boundingBox();assert(r.x>=0&&r.x+r.width<=390)}
  await play(p);await active(p);const s=await status();assert(s.split&&s.targetDefault);const i=await p.evaluate(()=>window.__bb.renderStats());assert.equal(i.venue?.msaa,0);
  assert.deepEqual(errors,[]);await ctx.close();
}
async function fallback(app){
  const {ctx,p,status}=await page(app,{},{viewport:small});await active(p);await play(p);await active(p);
  // The closer standard view belongs to Ultra: score on the HUD there, on the desk in Detailed.
  const hudScore=()=>p.evaluate(()=>document.body.classList.contains('bb-camera-alt'));await p.waitForTimeout(600);assert.equal(await hudScore(),true,'closer view in Ultra');
  // Neon balconies: 3D dancers in Ultra, the painted cards in Detailed, never both.
  const balcony=()=>p.evaluate(()=>new Promise(d=>{const R=window.__bb.R,own=Object.prototype.hasOwnProperty.call(R,'render'),r=R.render;R.render=function(s,c){const g=s.getObjectByName?.('lab-gallery-audience');if(g){if(own)R.render=r;else delete R.render;const u=s.getObjectByName('ultra-gallery');d({cards:g.layers.mask,dancers:u?.visible?u.children.reduce((n,m)=>n+(m.visible?m.count:0),0):0})}return r.call(this,s,c)}}));
  const upstairs=await balcony();assert(upstairs.cards===0&&upstairs.dancers>40,'balcony dancers '+JSON.stringify(upstairs));
  // They look at the stage, not at the wall (the bodies face -z), and their buffers stay untouched from frame to frame.
  const seats=()=>p.evaluate(()=>new Promise(d=>{const R=window.__bb.R,own=Object.prototype.hasOwnProperty.call(R,'render'),r=R.render;R.render=function(s,c){const g=s.getObjectByName?.('ultra-gallery');if(g){if(own)R.render=r;else delete R.render;let away=0,uploads=0;for(const m of g.children){if(!m.visible)continue;uploads+=m.instanceMatrix.version;for(let i=0;i<m.count;i++){const a=m.instanceMatrix.array,o=i*16;if(-a[o+8]*-a[o+12]-a[o+10]*(-30-a[o+14])<=0)away++}}d({away,uploads})}return r.call(this,s,c)}}));
  const before=await seats();await p.waitForTimeout(500);const after=await seats();assert.equal(before.away,0,'balcony faces the stage');assert.equal(after.uploads,before.uploads,'still balcony crowd');
  const lane=()=>p.evaluate(()=>{const f=laneFxReady();if(!f)return null;const t=performance.now()/1000;f.tick(t,.016,0);f.hit(0,0);f.tick(t+.05,.016,0);return f.hits.visible&&f.group.visible});assert.equal(await lane(),true,'hit effect in Ultra');
  await p.evaluate(()=>{BBUltra.PostFX.prototype.render=()=>{throw Error('simulated GPU failure')}});
  assert.equal(await p.evaluate(()=>typeof DJ10_MODELS),'undefined','the older DJ is not downloaded for Ultra');
  await p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.failed);await p.waitForFunction(()=>{const s=window.__bb.graphicsStatus();return !s.loading&&s.highReady&&s.split},null,{timeout:30000});await p.waitForTimeout(800);assert.equal(await p.evaluate(()=>window.__bb.gameScene.getObjectByName('lab-model-dj').visible&&window.__bb.gameScene.getObjectByName('lab-model-dj').children.some(o=>o.visible)),true,'the older DJ arrives when he is needed');const s=await status();
  assert.equal(await lane(),null,'Detailed keeps its own hits');assert.equal(s.requested,'high');assert(s.split&&s.targetDefault,'Detailed continues');assert.equal(await hudScore(),false,'original view and desk score in Detailed');const cardsBack=await balcony();assert(cardsBack.cards===1&&cardsBack.dancers===0,'balcony cards back in Detailed '+JSON.stringify(cardsBack));
  const t=await p.evaluate(()=>window.__bb.game.lastSt);await p.waitForTimeout(700);assert(await p.evaluate(()=>window.__bb.game.on&&!window.__bb.game.paused&&window.__bb.game.lastSt)>t,'song keeps playing');
  await ctx.close();
}
(async()=>{const app=await open();try{await switching(app);await Promise.all([phone(app),fallback(app)]);console.log('PASS: Ultra for everybody with 3D, switching, persistence, cleanup, phone profile and in-song fallback to Detailed')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
