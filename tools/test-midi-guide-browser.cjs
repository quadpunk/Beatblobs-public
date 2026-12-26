// The MIDI setup box in a real page: picture, steps, model buttons and lights, in both languages and three screen shapes.
'use strict';
const assert=require('node:assert/strict'),U=require('./ultra-page.cjs'),out=process.argv[2];
(async()=>{const app=await U.open();
const cases=[['phone-sv','sv',{width:390,height:844},'Launchpad X LPX MIDI',4,11],['phone-en','en',{width:390,height:844},'Alesis Nitro',8,36],['wide-sv','sv',{width:1280,height:800},'LPD8 mk2',8,36],['side-sv','sv',{width:844,height:390},'TD-17',4,36],['wide-en','en',{width:1280,height:800},'MPC One',8,36]];
await Promise.all(cases.map(async([label,lang,viewport,port,lanes,note])=>{
 const ctx=await app.browser.newContext({locale:'en-US',serviceWorkers:'block',viewport});
 await ctx.addInitScript(([lang,port,lanes])=>{if(!localStorage.getItem('bb_settings'))localStorage.setItem('bb_settings',JSON.stringify({lang,input:'midi',graphics:'low',theme:'adult',adultStyle:'neon',lanes}));localStorage.setItem('bb_profile',JSON.stringify({nick:'Demo'}));
  window.__sent=[];const inp={id:'d1',name:port,state:'connected'},o={id:'d1',name:port,state:'connected',send:b=>window.__sent.push([...b])};window.__hit=n=>inp.onmidimessage({data:[0x90,n,100],timeStamp:performance.now(),target:inp});
  navigator.requestMIDIAccess=async()=>({inputs:new Map([['d1',inp]]),outputs:new Map([['d1',o]])})},[lang,port,lanes]);
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.goto(app.url);await p.locator('#start.on').waitFor();
 await p.locator('#stMidi').click();await p.locator('#wiz.on #wizProfile .mbSteps li').first().waitFor();await p.waitForTimeout(400);
 const see=()=>p.evaluate(()=>{const q=s=>document.querySelector(s),r=q('#wizBig').getBoundingClientRect();return {steps:document.querySelectorAll('#wizProfile .mbSteps li').length,numbers:[...document.querySelectorAll('#wizProfile svg text')].filter(t=>/^\d$/.test(t.textContent)).length,open:q('#wizProfile .mbGuide').open,pick:[...document.querySelectorAll('#wizProfile .mbPick button')].map(b=>b.textContent),sent:window.__sent.at(-1),over:document.documentElement.scrollWidth-innerWidth,seen:r.top>=0&&r.bottom<=innerHeight}});
 let v=await see();if(out)await p.screenshot({path:`${out}/${label}-1.png`});
 assert(v.steps>=3&&v.numbers===lanes&&v.open,label+JSON.stringify(v));assert(v.over<=0&&v.seen,label+' fits the screen');
 if(label==='phone-sv')assert.deepEqual(v.sent,[144,11,5],'the pad to press shines');
 if(label==='phone-en'){assert.deepEqual(v.pick,['Nitro Mesh','Nitro Max']);await p.locator('#wizProfile .mbPick button').first().click();assert.match(await p.locator('#wizProfile .mbGuide summary').first().textContent(),/Nitro Mesh/)}
 for(let k=0;k<lanes;k++){await p.evaluate(n=>window.__hit(n),note+k);await p.waitForTimeout(60)}
 v=await see();assert.equal(v.numbers,lanes,label+' picture stays while pads are connected');assert.equal(v.open,false);if(out)await p.screenshot({path:`${out}/${label}-2.png`});
 const map=await p.evaluate(()=>JSON.parse(localStorage.bb_settings).padOrder);assert.deepEqual(map.slice(0,lanes),Array.from({length:lanes},(_,i)=>'1:'+(note+i)));
 await p.locator('#wizDone').click();await p.evaluate(()=>document.querySelector('#bSet').click());await p.locator('#set.on #mbDev .mbSteps li').first().waitFor();if(out)await p.screenshot({path:`${out}/${label}-3.png`});
 if(label==='phone-sv'){ // lights are on by default; turning them off lasts, also after a restart
  const box=p.locator('#set.on #mbDev input[type=checkbox]').first();assert.equal(await box.isChecked(),true,'lights on by default');await box.uncheck();
  await p.reload();await p.locator('#start.on').waitFor();await p.waitForTimeout(700);
  assert.deepEqual(await p.evaluate(()=>[JSON.parse(localStorage.bb_settings).led,window.__sent.length]),[false,0],'stays off after a restart')}
 assert.deepEqual(errors,[]);console.log('PASS midi guide '+label);await ctx.close()}));
await app.close()})().catch(e=>{console.error(e);process.exit(1)});
