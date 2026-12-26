#!/usr/bin/env node
// Do the keys still work after a pause? Real key presses, before and after.
//   node tools/test-input-pause-browser.cjs            a drifted input clock, and a menu that kept the focus
//   node tools/test-input-pause-browser.cjs --wait 620 a real pause of that many seconds
'use strict';
const assert=require('node:assert/strict'),i=process.argv.indexOf('--wait'),wait=i>0?+process.argv[i+1]:0,U=require(process.env.BB_PAGE||'./ultra-page.cjs');
async function run(app,name,during,seconds=0){
 const {p,errors,ctx}=await U.page(app,{theme:'kids',graphics:'low',ultra:false});
 await p.evaluate(()=>{window.__late=0;const d=Object.getOwnPropertyDescriptor(Event.prototype,'timeStamp');Object.defineProperty(Event.prototype,'timeStamp',{get(){return d.get.call(this)-window.__late},configurable:true})});
 await p.locator('#stVirt').click();await p.evaluate(()=>{const S=__bb.S;S.input='keyboard';S.diff='easy';updateInputUI()});
 await p.locator('#menu.on #bDemo').click();await p.locator('#demo.on [data-demo="short"]').click();await p.locator('#song.on #bSongGo').waitFor();
 await p.locator('#song-tab-play').click();await p.locator('#songModeSeg [data-m="0"]').click();await p.locator('#bSongGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game'&&__bb.game.lastSt>.1);
 const keys=await p.evaluate(()=>__bb.S.keyMaps[4].map(x=>x.code));
 const hits=async n=>{let k=0;for(let j=0;j<n;j++){const lane=await p.evaluate(()=>new Promise(r=>{const f=()=>{const t=__bb.songTime(),q=__bb.game.notes.find(n=>!n.st&&!n.bomb&&n.t>t+.02);if(!q)return r(null);if(q.t-t<.05){window.__q=q;return r(q.lane)}setTimeout(f,3)};f()}));if(lane===null)break;
   const s=await p.evaluate(()=>__bb.game.score);await p.keyboard.press(keys[lane]);if(await p.evaluate(()=>__bb.game.score)>s)k++}return k};
 const before=await hits(6);await p.keyboard.press('Escape');assert(await p.evaluate(()=>__bb.game.paused));if(seconds)await p.waitForTimeout(seconds*1000);
 await p.evaluate(during);await p.locator('#pause.on #bRes').click();await p.waitForFunction(()=>!__bb.game.paused,null,{timeout:20000});
 if(name==='menu')await p.evaluate(()=>{const s=document.createElement('select');document.body.append(s);s.focus()});
 const after=await hits(6);console.log(name+': hits before',before+'/6, after',after+'/6');await ctx.close();return {before,after,errors};
}
(async()=>{const app=await U.open();try{
 const list=wait?[['real pause',()=>{},wait]]:[['drift .3 s',()=>{window.__late=300}],['drift 5 s',()=>{window.__late=5000}],['menu',()=>{}]];
 for(const a of list){const r=await run(app,...a);assert(r.before>=4&&r.after>=4,'keys must work after the pause');assert.deepEqual(r.errors,[])}
 console.log('Input after pause OK')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
