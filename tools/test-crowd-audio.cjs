const assert=require('node:assert/strict');
const {create,gain}=require('../app/src/main/assets/www/crowd-audio.js');
const wait=()=>new Promise(r=>setImmediate(r));
const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}});
const sources=[];let deferred=null;
const ctx={state:'running',currentTime:0,destination:{},decodeAudioData:async b=>({duration:5,file:b}),createGain:()=>({gain:param(),connect(){},disconnect(){}}),createBufferSource(){let s={loop:false,connect(bus){this.bus=bus},disconnect(){},start(){this.started=true},stop(){this.stopped=true;this.onended?.()}};sources.push(s);return s}};
let now=0,state={eligible:true,reactions:true,menu:true,load:false,fail:false,win:false};
const a=create({context:()=>ctx,state:()=>state,fetcher:async url=>{if(deferred)await deferred;return {ok:true,arrayBuffer:async()=>url}},random:()=>0,clock:()=>now});
const active=()=>sources.filter(s=>s.started&&!s.stopped);
const current=()=>active().at(-1);
async function sync(){a.sync();await wait();await wait()}
(async()=>{
 await sync();assert.equal(active().length,1);assert(current().loop);assert.equal(current().bus.gain.value,gain.menu);
 assert(current().buffer.file.endsWith('menu-ambience.mp3'));await sync();assert.equal(sources.length,1);
 state.volume=.5;await sync();assert.equal(current().bus.gain.value,gain.menu*.5);state.volume=0;await sync();assert.equal(active().length,0);state.volume=1;await sync();assert(current().loop);
 state.load=true;a.request('load');await wait();assert.equal(active().length,1);assert(!current().loop);assert(current().buffer.file.endsWith('load-cheering.mp3'));
 state.load=false;state.menu=false;await sync();assert.equal(active().length,0);
 state.load=true;a.request('load');await wait();assert(current().buffer.file.endsWith('load-clapping.mp3'));state.load=false;await sync();
 state.fail=true;a.request('fail');await wait();assert(current().buffer.file.endsWith('fail-boo.mp3'));assert.equal(active().length,1);
 let n=sources.length;current().stop();await sync();assert.equal(sources.length,n,'once per failed run');
 state.fail=false;state.win=true;state.menu=true;a.request('win');await wait();assert(current().buffer.file.endsWith('success-applause.mp3'));current().stop();await sync();assert.equal(active().length,0);
 state.win=false;await sync();assert(current().loop);
 state.eligible=false;await sync();assert.equal(active().length,0);state.eligible=true;await sync();assert(current().loop);
 // Delayed decoded cue must not play after exit; current menu may resume normally.
 let resolve;deferred=new Promise(r=>resolve=r);state.win=true;a.request('win');await wait();state.win=false;state.menu=false;await sync();resolve();await wait();deferred=null;assert.equal(active().length,0,'no stale delayed applause');
 state.reactions=false;state.fail=true;a.request('fail');await sync();assert.equal(active().length,0,'muted reaction');state.fail=false;
 state.reactions=true;state.load=true;ctx.state='suspended';a.request('load');await sync();assert.equal(active().length,0);ctx.state='running';await sync();assert.equal(active().length,1,'gesture resume starts still-valid cue');
 state.load=false;await sync();state.eligible=false;await sync();assert.equal(active().length,0);
 // Failed fetch/decode should be retried after a cooldown, not cached forever.
 let attempts=0;state.eligible=true;state.menu=true;state.reactions=true;
 const retry=create({context:()=>ctx,state:()=>state,clock:()=>now,fetcher:async url=>{attempts++;return {ok:attempts>1,arrayBuffer:async()=>url}}});
 retry.sync();await wait();await wait();assert.equal(attempts,1);assert.equal(active().length,0);
 retry.sync();await wait();assert.equal(attempts,1);now+=3999;retry.sync();await wait();assert.equal(attempts,1);
 now+=1;retry.sync();await wait();await wait();assert.equal(attempts,2);assert.equal(active().length,1);assert(current().loop);retry.stop();
 console.log('PASS: menu retry after failed load, quiet menu loop, varied load cues, success/fail once, mute, suspended gesture, navigation and stale decode cleanup');
})().catch(e=>{console.error(e);process.exit(1)});
