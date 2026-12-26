#!/usr/bin/env node
// Automatic camera: cuts in the menu and in a song are cross-faded; a chosen camera switches at once.
'use strict';
const assert=require('node:assert/strict'),{open,page,play}=require('./ultra-page.cjs');
// Share of the old picture, one value per drawn picture, until the given condition or time runs out.
const watch=(p,go,ms)=>p.evaluate(([go,ms])=>new Promise(done=>{const f=window.__bb.cameraFade,out=[],from=performance.now();let kept=false,first=f.shot();new Function('f',go)(f);
  const step=()=>{kept||=f.ready();out.push([f.shot(),f.share()]);if(performance.now()-from<ms)requestAnimationFrame(step);else done({first,kept,out})};requestAnimationFrame(step)}),[go,ms]);
const print=r=>r.out.map(v=>v[1].toFixed(2)).filter((v,i,a)=>v!=='0.00'||a[i-1]!=='0.00').join(' ');
(async()=>{const app=await open();try{
  const {p,errors}=await page(app,{adultStyle:'neon',cameraMode:'A',menuMusic:true},{viewport:{width:480,height:270}});await p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.active);
  await p.locator('#stVirt').click();await p.locator('#menu.on #bDemo').waitFor();await p.waitForTimeout(2500);
  const menu=await watch(p,'f.cut()',6000);assert(menu.kept,'the last picture is kept before a menu cut');assert(menu.out.some(v=>v[0]!==menu.first)&&menu.out.some(v=>v[1]>.3)&&menu.out.at(-1)[1]===0,'menu fades and finishes: '+print(menu));
  await p.locator('#bStartBack').click();await play(p);await p.waitForTimeout(1200);
  const song=await watch(p,'f.cut(6)',3500);assert(song.out.at(-1)[0]===6,'new camera');assert(song.out.some(v=>v[1]>.8)&&song.out.at(-1)[1]===0,'song fades and finishes: '+print(song));
  const own=await watch(p,"f.choose('3')",1500);assert(own.out.at(-1)[0]===3&&own.out.every(v=>v[1]===0),'a chosen camera switches at once');
  assert.deepEqual(errors,[]);console.log('PASS: camera cross-fade, menu',print(menu),'| song',print(song));
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
