// Kids in Ultra in a real browser: menu, switching to Detailed and back, a song, and no shader or script errors.
'use strict';
const assert=require('node:assert/strict'),{open,page,play}=require('./ultra-page.cjs');
(async()=>{const a=await open();try{
  const env=process.argv[2]||'club',{p,errors,status}=await page(a,{theme:'kids',env},{viewport:{width:640,height:360}});
  await p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.active&&window.__bb.graphicsStatus().kidsMenu);
  // The safety net: after a failure the older Kids 3D look takes over, and Ultra can be chosen again.
  await p.evaluate(()=>disableUltra(Error('simulated')));await p.waitForFunction(()=>!window.__bb.graphicsStatus().ultra.active&&window.__bb.graphicsStatus().kidsMenu);
  await p.locator('#startGraphicsChoice [data-graphics="ultra"]').click();await p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.active);
  await play(p);await p.waitForFunction(()=>{const s=window.__bb.graphicsStatus();return s.kidsGame&&s.ultra.active&&s.split&&s.targetDefault});
  assert(await p.evaluate(()=>document.body.classList.contains('kids-ultra')&&!document.getElementById('meterW').hidden),'groove meter is shown on screen');
  const s=await status();assert.equal(s.ultra.failed,false);assert.deepEqual(errors.filter(e=>!e.includes('Error: simulated')),[]);console.log('PASS Kids Ultra in the browser:',env);
}finally{await a.close()}})().catch(e=>{console.error(e);process.exit(1)});
