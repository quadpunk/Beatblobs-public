// Chart Studio in a real browser: tabs, the sound behind the notes, level sizes and a play test in the game that leads back to the same place.
const assert=require('node:assert/strict'),{open}=require('./ultra-page.cjs'),shots=process.env.BB_STUDIO_SHOTS;
(async()=>{
  const a=await open(),errors=[];
  try{
    const ctx=await a.browser.newContext({viewport:{width:1366,height:768},locale:'sv-SE',serviceWorkers:'block'}),p=await ctx.newPage();
    await ctx.addInitScript(()=>{localStorage.setItem('bb_studio_lang','"sv"');if(!localStorage.getItem('bb_settings'))localStorage.setItem('bb_settings',JSON.stringify({graphics:'performance',theme:'adult',lang:'sv',input:'keyboard'}))});
    p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
    await p.goto(a.url+'editor.html');
    const visible=()=>p.$$eval('.pane',l=>l.filter(x=>x.offsetParent).map(x=>x.dataset.tab));
    assert.deepEqual([...new Set(await visible())],['song','grid']);
    for(const t of ['analysis','edit','check','song','grid']){await p.click(`[data-side-tab=${t}]`);assert((await visible()).includes(t),t)}
    assert.match(await p.textContent('.footer'),new RegExp(require('../version.json').name.replace(/\./g,'\\.')));
    await p.click('#studioDemo');await p.waitForFunction(()=>window.eval('studioFine')&&window.eval('ce.notes.length>100')&&!window.eval('ce.busy'),null,{timeout:60000});
    const count=await p.evaluate(()=>window.eval('({hard:ce.charts.hard.length,adv:ce.charts.adv.length,medium:ce.charts.medium.length})'));
    assert(count.adv<=count.hard*.88&&count.adv>=count.hard*.5&&count.medium<count.adv,JSON.stringify(count));
    // The classic engine used to give the same chart for Hard and Expert in this song.
    const classic=await p.evaluate(async()=>{const d=(await (await fetch('demos/glory-days-analysis.json')).json()).classic;window.__raw=Object.assign(d.raw,{weak:d.weak});return window.eval("(()=>{const g={raw:game.raw,beatDur:game.beatDur,beat0:game.beat0},t=estimateBeat(__raw);Object.assign(game,{raw:__raw,beatDur:t.P,beat0:t.ph});try{return ['hard','adv'].map(k=>buildChart(__raw,k).length)}finally{Object.assign(game,g)}})()")});
    assert(classic[1]<=classic[0]*.88&&classic[1]>=classic[0]*.7,String(classic));
    // The wave is drawn where the song is loud, and the switch takes it away again.
    await p.evaluate(()=>window.eval('ceGo(60)'));await p.waitForTimeout(200);
    const ink=()=>p.evaluate(()=>{const c=document.getElementById('ceGrid'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)n+=d[i]+d[i+1]+d[i+2];return n});
    const withWave=await ink();if(shots)await p.screenshot({path:shots+'-desktop.png'});await p.click('#studioWaveOn');await p.waitForTimeout(100);assert(withWave>await ink()*1.03,'wave');await p.click('#studioWaveOn');
    // Uncertain notes: a small share, reachable one by one; approve and remove work, undo brings back, a moved note loses its mark.
    const unsure=()=>p.evaluate(()=>window.eval('({n:studioDoubtList().length,all:ce.notes.length,sel:ce.selection.size,filled:studioDoubtList().filter(x=>studioDoubtOf(x)==="filled").length})'));
    const u0=await unsure();assert(u0.n>5&&u0.n<u0.all*.25,JSON.stringify(u0));
    await p.keyboard.press('n');await p.waitForTimeout(250);assert.equal((await unsure()).sel,1);assert(await p.isEnabled('#studioDoubtOk'));if(shots)await p.screenshot({path:shots+'-unsure.png'});
    const at=()=>p.evaluate(()=>window.eval('[...ce.selection][0]')),k1=await at();await p.click('#studioDoubtNext');const k2=await at();assert.notEqual(k1,k2);await p.click('#studioDoubtPrev');assert.equal(await at(),k1);
    await p.click('#studioDoubtOk');let u=await unsure();assert.deepEqual([u.n,u.all,u.sel],[u0.n-1,u0.all,1]);
    await p.click('#studioDoubtDel');u=await unsure();assert.deepEqual([u.n,u.all],[u0.n-2,u0.all-1]);await p.click('#ceUndo');u=await unsure();assert.deepEqual([u.n,u.all],[u0.n-1,u0.all]);
    await p.keyboard.press('n');await p.keyboard.press('Alt+ArrowUp');assert.equal((await unsure()).n,u0.n-2);await p.click('#ceUndo');await p.evaluate(()=>window.eval('ceGo(60)'));
    // Similar bars: take a note out of one bar, find the bars that still have it, copy to one and then to all; undo brings each step back.
    await p.evaluate(()=>window.eval('ceClearSelection()'));
    const twin=()=>p.evaluate(()=>window.eval('(()=>{const t=studioTwins();return {n:t.list.length,bar:t.bar&&t.bar.n,all:ce.notes.length,low:Math.min(1,...t.list.map(x=>x.like))}})()'));
    await p.evaluate(()=>window.eval(`(()=>{const bars=studioBars();let best=null;for(const b of bars){if(b.notes.length<5)continue;const same=bars.filter(x=>x!==b&&studioLikeness(b,x)===1).length;if(!best||same>best.same)best={b,same}}window.__twin=best;ceGo(tmTimeOfBeat(best.b.b)+.01);ceSelectNotes([best.b.notes[2].n]);ceDeleteNotes()})()`));
    const same=await p.evaluate(()=>window.__twin.same);assert(same>2,'the song repeats itself: '+same);await p.click('#studioTwinFind');const w0=await twin();assert(w0.n>=same&&w0.low>=.7,JSON.stringify(w0));if(shots)await p.screenshot({path:shots+'-similar.png'});
    assert(await p.isDisabled('#studioTwinHere'));await p.click('#studioTwinNext');await p.click('#studioTwinHere');const w1=await twin();assert.equal(w1.n,w0.n-1);
    await p.click('#studioTwinAll');const w2=await twin();assert.equal(w2.n,0,'all alike now');await p.click('#ceUndo');assert.deepEqual(await twin(),w1);await p.click('#ceUndo');assert.deepEqual(await twin(),w0);await p.click('#ceUndo');await p.evaluate(()=>window.eval('ceGo(60)'));
    // Play test from the cursor: the game shows the chart, saves nothing, and Esc leads back.
    const before=await p.evaluate(()=>[window.eval('ce.cursor'),JSON.stringify(Object.entries(localStorage).filter(([k])=>!k.startsWith('bb_studio')).sort())]);
    await p.click('#studioTest');
    const frame=await (await p.waitForSelector('#studioTry iframe')).contentFrame();
    await frame.waitForFunction(()=>window.__bb?.game.mode==='game'&&window.__bb.game.lastSt>.3,null,{timeout:90000});
    const run=await frame.evaluate(()=>({n:__bb.game.notes.length,a:__bb.game.seg.a,chartTest:__bb.game.chartTest,diff:__bb.S?.diff}));
    assert(run.chartTest&&run.n>50&&Math.abs(run.a-before[0])<.01,JSON.stringify(run));if(shots)await p.screenshot({path:shots+'-try.png'});
    await p.keyboard.press('Escape');await p.waitForFunction(()=>document.getElementById('studioTry').hidden);
    const after=await p.evaluate(()=>[window.eval('ce.cursor'),JSON.stringify(Object.entries(localStorage).filter(([k])=>!k.startsWith('bb_studio')).sort())]);
    assert.deepEqual(after,before);
    await p.keyboard.press('t');await p.waitForFunction(()=>!document.getElementById('studioTry').hidden);await frame.waitForFunction(()=>window.__bb.game.mode==='game',null,{timeout:60000});
    await p.waitForTimeout(500);await p.keyboard.press('Escape');await p.waitForFunction(()=>document.getElementById('studioTry').hidden);
    // Narrow phone: nothing runs off the side.
    await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);if(shots)await p.screenshot({path:shots+'-phone.png',fullPage:true});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'phone width');
    assert.deepEqual(errors,[]);console.log('PASS studio: tabs, wave, levels',JSON.stringify(count),'uncertain',JSON.stringify(u0),'play test and back');
  }finally{await a.close()}
})().catch(e=>{console.error(e);process.exit(1)});
