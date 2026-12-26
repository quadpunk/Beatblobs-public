// Party mode in the real game: two players take turns, own level each, family stages, table, results under the right name, the own profile given back.
//   node tools/test-party-browser.cjs [OUT_PREFIX for screenshots]
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),out=process.argv[2];
function wav(seconds,bpm){const sr=44100,n=Math.round(sr*seconds),b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  const beat=60/bpm;for(let i=0;i<n;i++){const t=i/sr,u=t%beat;b.writeInt16LE(Math.round(Math.sin(2*Math.PI*(50*u+30*(1-Math.exp(-u*30))/6))*Math.exp(-u*14)*27000),44+i*2)}return b}
const inside=p=>p.evaluate(()=>[...document.querySelectorAll('.scr.on button,.scr.on select,.scr.on input,.scr.on h2')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&!e.closest('#conList,#crList')&&(b.right>innerWidth+1||b.left<-1||b.bottom>innerHeight+1||b.top<-1)}).map(e=>e.id||e.textContent||e.value));
(async()=>{const app=await open();try{
  const {ctx,p,errors}=await page(app,{graphics:'low',ultra:false,adultStyle:'neon',diff:'medium',engine:'classic'},{viewport:{width:1280,height:720}});const shot=n=>out?p.screenshot({path:out+'-'+n+'.png'}):null;
  await p.locator('#stVirt').click();await p.locator('#menu.on #bParty').click();await p.locator('#conParty').waitFor();
  assert.deepEqual(await p.locator('#conPlayers input').evaluateAll(a=>a.map(e=>e.value)),['Demo','Player 2']);
  await p.locator('#conPlus').click();assert.equal(await p.locator('.conPlayer').count(),3);await p.locator('.conPlayer').nth(2).locator('[data-p=del]').click();
  await p.locator('#conPlayers input').nth(1).fill('Bo');await p.locator('#conPlayers input').nth(1).press('Enter');await p.locator('#conPlayers select').nth(1).selectOption('hard');await p.locator('#conPlayers select').nth(0).selectOption('easy');await p.locator('#conFamily').check();
  await p.locator('#conFile').setInputFiles([{name:'Party beat.wav',mimeType:'audio/wav',buffer:wav(6,120)}]);await p.waitForFunction(()=>document.querySelectorAll('#conList .conRow[data-state=ready]').length===1);await shot('list');assert.deepEqual(await inside(p),[]);
  const before=await p.evaluate(()=>localStorage.bb_settings);await p.locator('#conGo').click();const seen=[];
  for(const [name,diff] of [['Demo','easy'],['Bo','hard']]){await p.waitForFunction(()=>__bb.concert()?.ready);assert.match(await p.locator('#cnTurn').textContent(),new RegExp(name));
    if(name==='Bo'){await p.waitForTimeout(600);assert.equal(await p.locator('#cnTable li').count(),2);await shot('next');assert.equal(await p.evaluate(()=>__bb.game.on),false,'waits for the next player')}assert.deepEqual(await inside(p),[]);
    await p.locator('#cnGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game');seen.push(await p.evaluate(()=>[__bb.S.diff,__bb.S.theme,__bb.S.challenge]));assert.deepEqual(seen.at(-1),[diff,'kids',false]);await p.waitForFunction(()=>!__bb.game.on,null,{timeout:40000})}
  await p.locator('#conRes.on').waitFor({timeout:20000});await shot('result');assert.deepEqual(await inside(p),[]);assert.equal(await p.locator('#crTable li').count(),2);
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.bb_songStatsV1).find(s=>/Party/.test(s.name)).recent.map(r=>r.nick).sort()),['Bo','Demo'],'saved under each name');
  const strip=s=>{const v=JSON.parse(s);return [v.theme,v.diff,v.challenge,v.adultStyle]};assert.deepEqual(strip(await p.evaluate(()=>localStorage.bb_settings)),strip(before));assert.equal(await p.evaluate(()=>JSON.parse(localStorage.bb_profile).nick),'Demo');
  await p.locator('#crBack').click();await p.locator('#conWho [data-w=one]').click();assert.equal(await p.locator('#conParty').isVisible(),false);assert.equal(await p.locator('#conT').textContent(),'Concert mode');
  await p.locator('#conWho [data-w=many]').click();await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);await shot('phone');assert.deepEqual(await inside(p),[]);
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS party: turns, own levels, family stages, table, names');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
