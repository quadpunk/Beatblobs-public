#!/usr/bin/env node
// Loading percentage, the Solo and Versus sides of the song menu, and the results screen with new badges, in the real game.
//   node tools/test-results-browser.cjs [OUT_DIR for screenshots]
'use strict';
const assert=require('node:assert/strict'),{open,page}=require('./ultra-page.cjs'),out=process.argv[2];
const inside=(p,sel)=>p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(e=>{const b=e.getBoundingClientRect();return b.width&&(b.right>innerWidth+1||b.left<-1||b.bottom>innerHeight+1||b.top<-1)}).map(e=>e.id||e.textContent),sel);
const shot=(p,n)=>out?p.screenshot({path:out+'/'+n+'.png'}):null;
async function run(app,name,settings,viewport,reducedMotion){
  const ctx0={viewport,reducedMotion},{ctx,p,errors}=await page(app,settings,ctx0);
  await p.waitForFunction(()=>document.getElementById('sceneLoading').hidden);
  const boot=await p.evaluate(()=>+document.getElementById('sceneTrack').getAttribute('aria-valuenow'));assert(boot>=90&&boot<=100,name+' boot ended at '+boot);
  await p.evaluate(()=>{window.__seen=[];new MutationObserver(()=>__seen.push(+document.getElementById('sceneTrack').getAttribute('aria-valuenow'))).observe(document.getElementById('sceneTrack'),{attributes:true,attributeFilter:['aria-valuenow']})});
  await p.evaluate(()=>{document.getElementById('stVirt').click();document.getElementById('bDemo').click()});await p.locator('#demo.on [data-demo="short"]').click();await p.locator('#song.on #bSongGo').waitFor();
  assert.equal(await p.locator('#loadPct').textContent(),'100 %');
  // Two sides, each with its own parts; the section belongs to both.
  const tabs=()=>p.locator('#songTabs button:visible').evaluateAll(a=>a.map(e=>e.dataset.menuTab));
  assert.deepEqual(await tabs(),['play','more','notes','section']);assert.equal(await p.locator('#bDuelGo').isVisible(),false);
  await p.locator('#songWho [data-who="versus"]').click();assert.deepEqual(await tabs(),['players','section']);
  assert.deepEqual([await p.locator('#bSongGo').isVisible(),await p.locator('#songDiffSeg').isVisible(),await p.locator('#bDuelGo').isVisible(),await p.locator('.duelCard').count()],[false,false,true,2]);
  await p.locator('.duelCard').nth(1).locator('input').fill('Kim');await p.locator('.duelCard').nth(1).locator('select').nth(1).selectOption('hard');await p.waitForTimeout(500);
  assert.deepEqual(await inside(p,'#song button,#song select'),[],name);await shot(p,name+'-versus');
  assert.deepEqual(await p.evaluate(()=>{const c=JSON.parse(localStorage.bb_versusSettingsV1);return [c[1].guestName,c[1].diff]}),['Kim','hard']);
  await p.locator('#song-tab-section').click();assert.equal(await p.locator('#segCv').isVisible(),true);assert.equal(await p.locator('#bDuelGo').isVisible(),true);
  // A missing mapping keeps the full setup open and says so; back returns to the Versus side with the choice kept.
  await p.locator('#song-tab-players').click();await p.locator('.duelCard').nth(1).locator('select').nth(0).selectOption('midi');await p.locator('#bDuelGo').click();
  await p.waitForFunction(()=>document.querySelector('.vsStatus').textContent.length>5);await p.locator('.vsBack').click();assert.equal(await p.locator('.duelCard').nth(1).locator('select').nth(0).inputValue(),'midi');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.bb_versusSettingsV1)[1].mode),'virtual','an unfinished setup is not stored');
  await p.locator('#songWho [data-who="solo"]').click();await p.locator('#songModeSeg [data-m="0"]').click();
  await p.evaluate(()=>{__seen.length=0});await p.locator('#bSongGo').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game'&&__bb.game.lastSt>.1);
  const seen=await p.evaluate(()=>__seen);assert(seen.length>=2&&seen.slice(1).every((v,i)=>v>=seen[i])&&seen.at(-1)>=90,name+' song loading '+seen);
  // Finish the song as played perfectly: the notes are judged and moved to the start, the game ends by itself.
  const perfect=async()=>{await p.evaluate(()=>{const g=__bb.game,ns=g.notes.filter(n=>!n.demo&&!n.bomb);g.cnt=[ns.length,0,0,0];ns.forEach((n,i)=>{n.st=1;n.t=0;n.d=0;g.hits.push({ins:n.ins,d:(i%7-3)*4})});g.maxCombo=ns.length;g.score=80000});await p.locator('#res.on').waitFor()};
  await perfect();await p.waitForTimeout(3300);await shot(p,name+'-results');
  const r=await p.evaluate(()=>{const d=document.querySelector('.resultsDetails').getBoundingClientRect(),show=e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return b.top>=d.top-1&&b.bottom<=d.bottom+1&&s.opacity==='1'};
    return {feat:document.querySelector('.resFeat.perfect')!==null,big:[...document.querySelectorAll('.resBadge')].length,seen:[...document.querySelectorAll('.resMedal')].every(show),small:document.querySelectorAll('.resMinis>span').length,next:document.querySelectorAll('.resNext').length,rec:document.getElementById('resRec').className,score:document.getElementById('resScore').textContent.replace(/\D/g,''),bar:document.querySelectorAll('.resBar i').length,days:document.querySelectorAll('.resDays i.on').length}});
  assert.deepEqual({...r,small:r.small>0,next:r.next>0},{feat:true,big:4,seen:true,small:true,next:true,rec:'new',score:'80000',bar:4,days:1},name);
  assert.deepEqual(await inside(p,'#res button,#res .resHero>*'),[],name);
  // The second time nothing is new: no badges are shown again.
  await p.locator('#bAgain').click();await p.waitForFunction(()=>__bb.game.on&&__bb.game.mode==='game'&&__bb.game.lastSt>.1);await perfect();
  assert.equal(await p.locator('.resBadge').count()<4,true,name);assert.equal(await p.locator('.resDays').count(),0);assert.equal(await p.locator('#resRec.new').count(),0);
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS '+name);
}
(async()=>{const app=await open();try{
  await Promise.all([run(app,'phone',{},{width:390,height:844}),run(app,'wide-sv',{lang:'sv',adultStyle:'metal'},{width:844,height:390},'reduce')]);
  await Promise.all([run(app,'desktop',{adultStyle:'ibiza'},{width:1280,height:720}),run(app,'kids',{theme:'kids',ultra:false,graphics:'low'},{width:390,height:844})]);
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
