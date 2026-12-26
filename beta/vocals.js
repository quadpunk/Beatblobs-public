/* MIDI-Beat: when does somebody sing, and what does that mean for the singer on stage? Pure functions plus one background
 * worker. Nothing here touches the sound, the chart, the score or the clock, and nothing leaves the device. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBVocals=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{'use strict';
const VERSION=1;
/* Confidence limits in decibels, voice energy against the whole mix. Starting a phrase needs a clear voice (ON); it lasts until the
 * voice is well below that (OFF). QUIET: far below the song's own loudest singing is leakage, not a voice. PEAK: every phrase must
 * at some point be this clear. Measured on 80 songs with known word times, see tools/vocals/README.md. */
const LIMITS=Object.freeze({ON:-10,OFF:-17,QUIET:-24,PEAK:-6,SMOOTH:2,JOIN:.5,SHORTEST:.45,SHARE:.03});
function segments({mix,voice,step,start=0},opt={}){
  const o={...LIMITS,...opt},n=mix.length;if(!n)return [];
  const loud=Float32Array.from(voice).sort()[Math.min(n-1,Math.floor(n*.95))]+1e-6,db=(a,b)=>10*Math.log10((a+1e-6)/(b+1e-2)),out=[];
  let cur=null;const r=new Float32Array(n);
  // Energies are averaged over a short window, so one loud tenth of a second cannot switch the state.
  for(let i=0;i<n;i++){let a=0,b=0;for(let k=Math.max(0,i-o.SMOOTH);k<=Math.min(n-1,i+o.SMOOTH);k++){a+=voice[k];b+=mix[k]}r[i]=db(a,b);
    const level=10*Math.log10((a/(2*o.SMOOTH+1)+1e-6)/loud),on=r[i]>(cur?o.OFF:o.ON)&&level>(cur?o.QUIET-4:o.QUIET);
    if(on){if(!cur)cur={a:i,b:i,peak:-99};cur.b=i;cur.peak=Math.max(cur.peak,r[i])}else if(cur){out.push(cur);cur=null}}
  if(cur)out.push(cur);
  const kept=[];for(const s of out){const a=start+s.a*step,b=start+(s.b+1)*step,p=kept[kept.length-1];
    if(p&&a-p.b<o.JOIN){p.b=b;p.peak=Math.max(p.peak,s.peak)}else kept.push({a,b,peak:s.peak})}
  const list=kept.filter(s=>s.b-s.a>=o.SHORTEST&&s.peak>=o.PEAK),total=list.reduce((x,s)=>x+s.b-s.a,0);
  // A few stray seconds in a whole song are far more often an instrument than a singer.
  return total<n*step*o.SHARE?[]:list.map(s=>[+Math.max(0,s.a).toFixed(2),+s.b.toFixed(2)]);
}
/* On stage. LEAD: the microphone starts moving this long before the voice. HOLD: a pause shorter than this is only a breath, so the
 * microphone stays up. TAIL: how long it stays after the last word. All in seconds as heard, also at a slower practice speed. */
const STAGE=Object.freeze({LEAD:.30,HOLD:2.8,TAIL:.45});
/* From song time to the time since the run began: chosen part, practice speed and loops. */
function plan(list,{a=0,b=Infinity,rate=1,loops=1}={}){
  const voice=[],L=b-a;for(let n=0;n<loops;n++)for(const [x,y] of list){const p=Math.max(x,a),q=Math.min(y,b);if(q-p>.05)voice.push([(p-a+(n?n*L:0))/rate,(q-a+(n?n*L:0))/rate]);if(!Number.isFinite(L)&&n)break}
  const raised=[];for(const [x,y] of voice){const p=raised[raised.length-1];if(p&&x-p[1]<STAGE.HOLD)p[1]=y;else raised.push([x,y])}
  return {voice,raised:raised.map(([x,y])=>[x-STAGE.LEAD,y+STAGE.TAIL])};
}
const before=(list,t)=>{let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if(list[m][0]<=t)lo=m+1;else hi=m}return lo-1};
/* What the singer needs to know at time t: is the microphone up, is there a voice right now, since when, and how long until next time. */
function at(p,t){const i=before(p.raised,t),j=before(p.voice,t),up=i>=0&&t<p.raised[i][1],next=p.raised[i+1];
  return {mic:up,voice:j>=0&&t<p.voice[j][1],since:i<0?Infinity:t-p.raised[i][up?0:1],left:next?next[0]-t:Infinity,phrase:i}}
/* Before anything is known: where the drums play for a while, somebody may sing. An opening without drums is left to the instruments. */
function band(times,{GAP=4,LONG=8}={}){
  const out=[];let a=null,b=0,n=0;const close=()=>{if(a!==null&&b-a>=LONG&&n>=(b-a)*.8)out.push([a,b])};
  for(const t of times.slice().sort((x,y)=>x-y)){if(a===null||t-b>GAP){close();a=t;n=0}b=t;n++}close();return out}
/* The built-in songs, analysed beforehand with the same code (tools/vocals/README.md). Their lead synths are what the singer sings to. */
const DEMOS=Object.freeze({
  'ciptuned-rock':[[31.3,35.9],[56.7,57.8],[88.1,91.6],[96.2,101.4],[106.5,111.8]],
  '7daysofvgm-cosmic-combatants':[],
  'glory-days':[[69.2,77.2],[81.4,90.7],[91.4,109.3],[111.2,119.1],[121,132.5],[133,135.6],[138.1,150.7],[173.7,181.4],[183.2,202.2],[204.1,215.3]],
  'flying-temple':[],
  'vessels-of-eternity':[[12.8,25.1],[26,30],[31.8,42.3],[45.7,56.9],[93.7,96],[166.4,178.6],[180.2,210.2],[212.2,217.5],[257.1,262.1],[264.1,266.6],[267.4,268.7]],
  'starting-over':[[104.3,109.7],[125.9,131],[135,139.5],[190.2,190.9],[244.9,249.1],[266.4,270.3],[273.4,274.6],[276.1,279.2],[281.9,282.6]]});
/* ---------- background work ---------- */
let file=null;const model=()=>file||=root.fetch('vocals/model.bin').then(r=>{if(!r.ok)throw new Error('vocal model '+r.status);return r.arrayBuffer()}).catch(e=>{file=null;throw e});
/* Two channels at 44.1 kHz without touching the song's own buffer. */
async function channels(buf){let b=buf;
  if(buf.sampleRate!==44100){const o=new root.OfflineAudioContext(Math.min(2,buf.numberOfChannels),Math.ceil(buf.duration*44100),44100),s=o.createBufferSource();s.buffer=buf;s.connect(o.destination);s.start();b=await o.startRendering()}
  return [0,1].map(c=>b.getChannelData(Math.min(c,b.numberOfChannels-1)).slice())}
/* One song at a time. busy() is asked five times a second; while it says true (somebody is playing) the worker stands still. */
function analyse(buf,{busy=()=>false,progress=()=>{}}={}){
  let worker=null,timer=0,over=false,settle=null,part=null,list=null,seen=0;const stop=()=>{over=true;root.clearInterval(timer);worker?.terminate();worker=null};
  const promise=(async()=>{const wait=async()=>{while(!over&&busy())await new Promise(r=>root.setTimeout(r,200))};
    await wait();const weights=await model();await wait();if(over)return null;const [L,R]=await channels(buf);await wait();if(over)return null;
    return await new Promise((res,rej)=>{let held=false;worker=new root.Worker('vocals/worker.js?v='+VERSION);
      settle=res;worker.onerror=e=>rej(new Error(e.message||'vocal worker'));
      worker.onmessage=({data:d})=>{if(d.error)rej(new Error(d.error));else if(d.done)res(segments(d));else{if(d.mix){part||={mix:[],voice:[],step:d.step,start:d.start};part.mix.push(...d.mix);part.voice.push(...d.voice)}progress(d.progress)}};
      const watch=()=>{const h=!!busy();if(h!==held)worker?.postMessage({hold:held=h})};timer=root.setInterval(watch,200);
      worker.postMessage({model:weights,L,R},[L.buffer,R.buffer]);watch()})})().finally(stop);
  /* What is known so far: phrases, and up to which second. The last second is left out, a word there may not be finished. */
  const known=()=>{if(!part)return {list:[],until:0};if(seen!==part.mix.length){seen=part.mix.length;list=segments(part)}return {list,until:Math.max(0,part.start+seen*part.step-1)}};
  return {promise,known,stop(){stop();settle?.(null)}};
}
/* stage: set by the game for every venue picture; null means "not known", and the singer follows the fixed plan. */
return {VERSION,LIMITS,STAGE,DEMOS,segments,plan,at,band,analyse,stage:null};
});
