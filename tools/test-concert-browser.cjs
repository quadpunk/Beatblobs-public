// A whole concert in the real game: files added and analysed beforehand, own stage and level per song, played in a row, total, settings given back.
//   node tools/test-concert-browser.cjs [OUT_PREFIX for screenshots]
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),out=process.argv[2];
function wav(seconds,bpm){const sr=44100,n=Math.round(sr*seconds),b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  const beat=60/bpm;let seed=1;for(let i=0;i<n;i++){const t=i/sr,k=Math.floor(t/beat),u=t-k*beat;seed=(seed*16807)%2147483647;const noise=seed/1073741823-1;const v=k%2?noise*Math.exp(-u*28)*.7:Math.sin(2*Math.PI*(50*u+30*(1-Math.exp(-u*30))/6))*Math.exp(-u*14)*.9;b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*30000),44+i*2)}return b}
const inside=p=>p.evaluate(()=>[...document.querySelectorAll('.scr.on button,.scr.on select,.scr.on h2')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&!e.closest('#conList,#conSongs,#crList')&&(b.right>innerWidth+1||b.left<-1||b.bottom>innerHeight+1||b.top<-1)}).map(e=>e.id||e.textContent));
(async()=>{const app=await open();try{
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,adultStyle:'neon',diff:'medium',engine:'classic',challenge:false},{viewport:{width:1280,height:720}});
  const shot=n=>out?p.screenshot({path:out+'-'+n+'.png'}):null,saved=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.bb_settings);return [s.theme,s.adultStyle,s.metalAct,s.env,s.diff]});
  await p.locator('#stVirt').click();const before=await saved();await p.locator('#menu.on #bConcert').click();await p.locator('#concert.on').waitFor();
  assert.equal(await p.locator('#conGo').isVisible(),false);
  await p.locator('#conName').fill('Friday');
  // Two files at once and one demo; they are analysed without opening them.
  await p.locator('#conFile').setInputFiles([{name:'First beat.wav',mimeType:'audio/wav',buffer:wav(9,120)},{name:'Second beat.wav',mimeType:'audio/wav',buffer:wav(8,100)}]);
  await p.waitForFunction(()=>document.querySelectorAll('#conList .conRow[data-state=ready]').length===2);
  await p.locator('#conAdd').click();await p.locator('#conSongs button').first().waitFor();assert.deepEqual((await p.locator('#conSongs b').allTextContents()).slice(0,2).sort(),['First beat','Second beat']);
  await p.locator('#conSongs button',{hasText:'Second beat'}).click();await shot('pick');assert.deepEqual(await inside(p),[]);await p.locator('#conDone').click();
  assert.equal(await p.locator('#conList .conRow').count(),3);await p.locator('#conList .conRow').nth(2).locator('[data-k=del]').click();
  await p.locator('#conList .conRow').nth(1).locator('[data-k=up]').click();assert.deepEqual(await p.locator('#conList b').allTextContents(),['Second beat','First beat']);
  await p.locator('#conList select[data-k=scene]').nth(0).selectOption('metal');await p.locator('#conList select[data-k=diff]').nth(0).selectOption('hard');
  await p.locator('#conList select[data-k=scene]').nth(1).selectOption('beach');await p.locator('#conList select[data-k=diff]').nth(1).selectOption('easy');
  // A copy with one level and automatic stages for all; the original keeps its choices.
  await p.locator('#conCopy').click();assert.equal(await p.locator('#conPick option').count(),2);await p.locator('#conScene').selectOption('auto');await p.locator('#conDiff').selectOption('medium');
  assert.deepEqual(await p.locator('#conList select[data-k=diff]').evaluateAll(a=>a.map(e=>[e.value,e.disabled])),[['medium',true],['medium',true]]);const auto=await p.locator('#conList select[data-k=scene]').evaluateAll(a=>a.map(e=>e.value));assert(auto[0]&&auto[1]&&auto[0]!==auto[1],String(auto));await shot('auto');assert.deepEqual(await inside(p),[]);
  await p.locator('#conDel').click();await p.locator('#conDel').click();assert.equal(await p.locator('#conName').inputValue(),'Friday');assert.deepEqual(await p.locator('#conList select').evaluateAll(a=>a.map(e=>e.value)),['metal','hard','beach','easy']);
  await shot('list');assert.deepEqual(await inside(p),[]);
  const lib=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('beatblobs',1);q.onsuccess=()=>{const g=q.result.transaction('songs').objectStore('songs').getAll();g.onsuccess=()=>r(g.result.map(x=>[x.name,!!x.onsets?.length,x.eng]))}}));
  assert.deepEqual(lib.sort(),[['First beat',true,'cl'],['Second beat',true,'cl']]);
  await p.locator('#conGo').click();await p.waitForFunction(()=>__bb.concert()?.ready);await shot('next1');assert.deepEqual(await inside(p),[]);
  assert.match(await p.locator('#cnMeta').textContent(),/Metal.*Expert/);await p.locator('#cnGo').click();
  await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game'&&__bb.game.song==='Second beat');
  assert.deepEqual(await p.evaluate(()=>[document.body.dataset.adultStyle,__bb.game.notes.length>5]),['metal',true]);assert.deepEqual(await saved(),before,'the own settings stay as they were');
  // The first song runs out by itself; the second starts after the break without a press.
  await p.waitForFunction(()=>__bb.concert().i===1&&__bb.concert().ready,null,{timeout:60000});await shot('next2');assert.deepEqual(await inside(p),[]);assert.match(await p.locator('#cnPrev').textContent(),/Second beat/);
  await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game'&&__bb.game.song==='First beat',null,{timeout:60000});
  assert.equal(await p.evaluate(()=>document.body.classList.contains('adult')),false);
  await p.locator('#conRes.on').waitFor({timeout:60000});await shot('result');assert.deepEqual(await inside(p),[]);
  assert.equal(await p.locator('#crList .conRow').count(),2);assert.deepEqual(await saved(),before);assert.equal(await p.evaluate(()=>document.body.classList.contains('adult')&&document.body.dataset.adultStyle),'neon');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.bb_songStatsV1).filter(s=>/beat/.test(s.name)).length),2,'every song has its own score');
  // Leaving from the pause menu ends the concert and gives the settings back.
  await p.locator('#crAgain').click();await p.waitForFunction(()=>__bb.concert()?.ready);await p.locator('#cnGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.lastSt>.2);
  await p.keyboard.press('Escape');await p.locator('#pause.on #bQuit').click();await p.locator('#menu.on').waitFor();
  assert.deepEqual(await p.evaluate(()=>[__bb.concert().live,document.body.dataset.adultStyle]),[false,'neon']);assert.deepEqual(await saved(),before);
  // The setlist is still there after a restart, and a phone shows it without cut buttons.
  await p.setViewportSize({width:390,height:844});await p.reload();await p.locator('#stVirt').click();await p.locator('#bConcert').click();await p.waitForFunction(()=>document.querySelectorAll('#conList .conRow[data-state=ready]').length===2);
  assert.equal(await p.locator('#conName').inputValue(),'Friday');await p.waitForTimeout(400);await shot('phone');assert.deepEqual(await inside(p),[]);
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS concert: two files analysed ahead, two stages, played in a row, settings given back');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
