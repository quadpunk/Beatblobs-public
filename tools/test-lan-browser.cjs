// Versus on two devices, whole way: two browsers with their own libraries, joined by the app's LanLink over real sockets.
//   node tools/test-lan-browser.cjs [screenshot directory] [--rust: the guest through the Windows program's connection]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{open,page}=require('./ultra-page.cjs'),{build,buildRust,peer}=require('./lan-peer.cjs'),args=process.argv.slice(2),dir=args.find(a=>a!=='--rust');
const b64=s=>Buffer.from(s).toString('base64'),un=s=>Buffer.from(s,'base64').toString();
// A short song of its own: clicks and thumps, as a WAV file
function wav(sec=14,sr=22050){const n=sec*sr,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  let r=1;for(let i=0;i<n;i++){const t=i/sr%.5,k=Math.floor(i/sr/.5)%2;r=(r*16807)%2147483647;b.writeInt16LE(Math.round(24000*(k?Math.exp(-t*30)*(r/1073741824-1):Math.exp(-t*18)*Math.sin(2*Math.PI*(55*t+4*(1-Math.exp(-t*40)))))),44+i*2)}return b}
(async()=>{
  const out=build(),guest=args.includes('--rust')?buildRust():out,app=await open(),two=[];let sentData=0;
  async function device(nick,lang,viewport){
    const d={nick};
    const {ctx,p,errors}=await page({browser:{newContext:async o=>{const c=await app.browser.newContext(o);
      await c.exposeFunction('__lanSay',(k,v)=>{
        if(k==='host'){d.net.next('port').then(port=>{d.port=port});d.net.say('host')}else if(k==='find')setTimeout(()=>{const h=two.find(x=>x!==d);if(h?.port)d.p.evaluate(n=>__bbLan('found',n),h.nick).catch(()=>{})},200);
        else if(k==='join')d.net.say('join',two.find(x=>x!==d).port);else if(k==='send')d.net.say('text',b64(v));else if(k==='sendData'){sentData+=v.length*.75;d.net.say('data',v)}else d.net.say(k)});
      await c.addInitScript(()=>{const f=k=>(v='')=>{__lanSay(k,String(v))};window.BBLan=Object.fromEntries(['host','find','join','joinAddress','accept','drop','stop','send','sendData'].map(k=>[k,f(k)]))});
      const make=c.newPage.bind(c);c.newPage=async()=>{await c.addInitScript(n=>localStorage.setItem('bb_profile',JSON.stringify({nick:n})),nick);return make()};return c}},url:app.url},{lang,graphics:'low',engine:'classic',diff:'easy'},{viewport});
    p.setDefaultTimeout(20000);Object.assign(d,{ctx,p,errors,net:peer(nick==='Alex'?guest:out,(t,v)=>{if(t!=='port')p.evaluate(([t,v])=>window.__bbLan?.(t,v),[t,t==='text'?un(v):v]).catch(()=>{})})});
    await p.evaluate(()=>document.getElementById('stVirt').click());await p.locator('#menu.on').waitFor();two.push(d);return d}
  const shot=async(d,n)=>{if(dir){fs.mkdirSync(dir,{recursive:true});await d.p.waitForTimeout(400);await d.p.screenshot({path:dir+'/'+n+'.png'})}};
  const st=d=>d.p.evaluate(()=>({mode:__bb.game.mode,on:__bb.game.on,paused:__bb.game.paused,st:__bb.game.lastSt,score:__bb.game.score,buf:!!__bb.game.buf,extra:__bb.game.extraRun,ch:__bb.game.challenge,songs:0}));
  const songs=d=>d.p.evaluate(()=>new Promise((y,n)=>{const r=indexedDB.databases();r.then(async l=>{let c=0;for(const {name} of l){const db=await new Promise((a,b)=>{const q=indexedDB.open(name);q.onsuccess=()=>a(q.result);q.onerror=b});for(const s of db.objectStoreNames)c+=(await new Promise(a=>{const q=db.transaction(s).objectStore(s).getAll();q.onsuccess=()=>a(q.result)})).filter(x=>x?.data||x?.parts?.length).length;db.close()}y(c)}).catch(n)}));
  const click=(d,s)=>d.p.locator(s).click(),ready=async()=>{for(const d of two)await click(d,'#lanReady')};
  try{
    const [a,b]=await Promise.all([device('Kim','en',{width:844,height:390}),device('Alex','sv',{width:390,height:844})]);two.length=0;two.push(a,b);
    await a.p.locator('#file').setInputFiles({name:'Own song.wav',mimeType:'audio/wav',buffer:wav()});await a.p.locator('#song.on').waitFor();
    await a.p.evaluate(()=>{document.querySelector('#rateSeg [data-r="0.85"]').click();document.querySelector('#songModeSeg [data-m="1"]').click()});await click(a,'#songWho [data-who=versus]');await shot(a,'song');await click(a,'#bLanHost');await a.p.locator('#lan.on').waitFor();await shot(a,'invite');
    await click(b,'#bLanJoin');await b.p.getByRole('button',{name:'Kim',exact:true}).click();
    await a.p.getByText('Alex wants to play against you').waitFor();assert.equal(sentData,0);await shot(a,'ask');await a.p.getByRole('button',{name:'Let in'}).click();
    await Promise.all(two.map(d=>d.p.locator('#lanReady').waitFor()));assert(sentData>600000);await shot(b,'lobby');
    assert.equal(await songs(a),1);assert.equal(await songs(b),0,'the guest stores nothing');
    await b.p.locator('#lanDiff').selectOption('medium');await a.p.locator('.lanSeats em',{hasText:'Medium'}).waitFor();
    await ready();await Promise.all(two.map(d=>d.p.waitForFunction(()=>__bb.game.on&&!__bb.game.paused&&__bb.game.lastSt>.6)));
    // Same moment in the song on both, whatever each one took to build its stage
    const clocks=await Promise.all(two.map(d=>d.p.evaluate(()=>performance.timeOrigin+performance.now()-__bb.game.lastSt*1000)));console.log('start apart',Math.round(Math.abs(clocks[0]-clocks[1])),'ms');assert(Math.abs(clocks[0]-clocks[1])<400);
    const s=await Promise.all(two.map(st));assert.equal(s[1].ch,true,'the host’s mode');assert.equal(s[1].extra,s[0].extra);assert.equal(await b.p.evaluate(()=>!!JSON.parse(localStorage.getItem('bb_settings')).challenge),false,'the guest’s own setting is untouched');
    await a.p.evaluate(()=>{__bb.game.life=1;__bb.game.score=4200});await b.p.locator('#lanHud',{hasText:/4.200/}).waitFor();await shot(b,'play');await shot(a,'play-wide');
    // One pauses, both pause; one continues, both continue
    await click(b,'#pauseB');await Promise.all(two.map(d=>d.p.locator('#pause.on').waitFor()));assert(!(await b.p.locator('#bRestart').isVisible()));await a.p.getByText('Alex paused').waitFor();
    await click(a,'#bRes');await Promise.all(two.map(d=>d.p.waitForFunction(()=>__bb.game.on&&!__bb.game.paused)));
    await Promise.all(two.map((d,i)=>d.p.evaluate(n=>{__bb.game.score=n},i?900:7000)));
    await a.p.evaluate(()=>{pauseGame();document.getElementById('bEndNow').click()});await a.p.locator('#lanRes',{hasText:'Waiting for Alex'}).waitFor();
    await b.p.evaluate(()=>{document.getElementById('bEndNow').click()});
    for(const d of two)await d.p.locator('#lanRes',{hasText:d===a?'Kim wins!':'Kim vinner!'}).waitFor();await shot(a,'result-wide');await shot(b,'result');
    // Again, now the guest leaves in the middle: the host plays on, and the guest has nothing left of the song
    await click(a,'#bAgain');await click(b,'#bAgain');await ready();await Promise.all(two.map(d=>d.p.waitForFunction(()=>__bb.game.on&&!__bb.game.paused&&__bb.game.lastSt>.3)));
    await b.p.evaluate(()=>{pauseGame();document.getElementById('bQuit').click()});await b.p.locator('#menu.on').waitFor();await a.p.locator('#pause.on #pauseInfo',{hasText:'Alex has left'}).waitFor();await click(a,'#bRes');await a.p.locator('#lanHud',{hasText:'disconnected'}).waitFor();
    let e=await st(b);assert.equal(e.buf,false);assert.equal(await songs(b),0);assert.equal((await st(a)).on,true);
    await a.p.evaluate(()=>{pauseGame();document.getElementById('bEndNow').click()});await a.p.locator('#lanRes',{hasText:'lost the connection'}).waitFor();await click(a,'#bMenu2');await a.p.locator('#song.on').waitFor();assert.equal((await st(a)).buf,true);
    // The guest has the same file: nothing is sent
    await b.p.locator('#file').setInputFiles({name:'Same.wav',mimeType:'audio/wav',buffer:wav()});await b.p.locator('#song.on').waitFor();await b.p.evaluate(()=>{__bb.game.mode='menu';show('menu')});sentData=0;
    await click(a,'#bLanHost');await click(b,'#bLanJoin');await b.p.getByRole('button',{name:'Kim',exact:true}).click();await a.p.getByRole('button',{name:'Let in'}).click();await Promise.all(two.map(d=>d.p.locator('#lanReady').waitFor()));assert.equal(sentData,0);
    await click(b,'#bLanBack');await a.p.locator('#song.on #lanInfo',{hasText:'Alex left'}).waitFor();assert.equal(await songs(b),1);
    // A bundled song, and a no from the host
    await a.p.evaluate(()=>{__bb.game.mode='menu';show('menu');document.getElementById('bDemo').click();document.querySelector('[data-demo=short]').click()});await a.p.locator('#song.on').waitFor();await click(a,'#bLanHost');await click(b,'#bLanJoin');await b.p.getByRole('button',{name:'Kim',exact:true}).click();
    await a.p.getByRole('button',{name:'No',exact:true}).click();await b.p.getByText('Spelaren tackade nej.').waitFor();await shot(b,'find');await b.p.getByRole('button',{name:'Kim',exact:true}).click();await a.p.getByRole('button',{name:'Let in'}).click();await b.p.locator('#lanReady').waitFor();assert.equal(sentData,0);
    // The other device disappears without a word
    b.net.close();await a.p.locator('#song.on #lanInfo',{hasText:'lost'}).waitFor();
    for(const d of two)assert.deepEqual(d.errors,[]);
    console.log('PASS two devices: temporary song, one start, shared pause, result, rematch, leaving, own copy, demo song, no, lost connection');
  }catch(e){for(const [i,d] of two.entries()){console.log(d.nick,JSON.stringify(await st(d).catch(()=>0)),await d.p.evaluate(()=>[document.querySelector('.scr.on')?.id,document.querySelector('.scr.on')?.innerText.slice(0,300)]).catch(()=>0),d.errors);await d.p.screenshot({path:(dir||require('node:os').tmpdir())+'/fail'+i+'.png'}).catch(()=>{})}throw e}
  finally{for(const d of two)d.net.close();await app.close();fs.rmSync(out,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exit(1)});
