#!/usr/bin/env node
// Menu music follows the scene: the rock loop for Metal, the ordinary one elsewhere, no gap at the loop point.
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs');
(async()=>{const a=await open();try{const {p,errors}=await page(a,{graphics:'low',ultra:false,theme:'adult',adultStyle:'neon'},{viewport:{width:640,height:360}});
 const wait=t=>p.waitForFunction(t=>{const m=__bb.MB;return m.on&&m.track===t&&m.src?.buffer===m.bufs[t]},t,{timeout:20000}),pick=s=>p.evaluate(s=>document.querySelector(`#adultStyleStart [data-a="${s}"]`).click(),s);
 await p.mouse.click(5,300);await wait('future');await pick('metal');await wait('metal');
 const r=await p.evaluate(()=>{const b=__bb.MB.buf,d=b.getChannelData(0),n=d.length;let typical=0;for(let i=1;i<n;i+=7)typical=Math.max(typical,Math.abs(d[i]-d[i-1]));const q=(a,z)=>{let s=0;for(let i=a;i<z;i++)s+=d[i]*d[i];return Math.sqrt(s/(z-a))};return {seconds:b.duration,seam:Math.abs(d[0]-d[n-1]),typical,end:q(n-2205,n),start:q(0,2205),all:q(0,n)}});
 assert(Math.abs(r.seconds-64*60/132)<.001,'exactly sixteen bars');assert(r.seam<r.typical,'no click');assert(r.end>r.all*.2&&r.start>r.all*.2,'music right up to the loop point on both sides '+JSON.stringify(r));
 await pick('ibiza');await wait('future');await pick('metal');await wait('metal');await p.evaluate(()=>document.querySelector('#themeSeg [data-t="kids"]').click());await wait('future');
 // Kids: the scenery can be chosen where the theme is chosen, and Settings agrees.
 await p.locator('#envStart [data-e="beach"]').click();assert.equal(await p.evaluate(()=>__bb.S.env+document.querySelector('#envSeg .sel').dataset.e),'beachbeach');assert(await p.locator('#adultStyleStartBox').isHidden());
 await p.evaluate(()=>document.querySelector('#themeSeg [data-t="adult"]').click());assert(await p.locator('#envStartBox').isHidden());
 assert.deepEqual(errors,[]);await p.context().close();
 // A tune that is slow or cannot be read the first time: the ordinary one plays meanwhile, never silence, and the rock loop still comes.
 for(const kind of ['slow','broken']){const {ctx,p}=await page(a,{graphics:'low',ultra:false,theme:'adult',adultStyle:'metal'},{viewport:{width:640,height:360}});let n=0;
  await ctx.route('**/music/metal-menu.mp3',async r=>{n++;if(kind==='slow')await new Promise(f=>setTimeout(f,7000));else if(n<=2)return r.fulfill({status:503,body:''});return r.continue()});
  const on=t=>p.waitForFunction(t=>{const m=__bb.MB;return m.on&&m.track===t&&m.src?.buffer===m.bufs[t]},t,{timeout:25000});await p.mouse.click(5,300);await on('future');await on('metal');await ctx.close()}
 console.log('Menu music and Kids scenery choice OK',r.seconds.toFixed(3)+' s');}finally{await a.close()}})().catch(e=>{console.error(e);process.exit(1)});
