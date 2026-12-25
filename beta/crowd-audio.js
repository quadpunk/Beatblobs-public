/* Quiet independent audience bus. No timing, scoring or song gain changes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BBCrowdAudio=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const clips={load:['load-cheering','load-clapping'],fail:['fail-boo','fail-disapproval','fail-clapping'],win:['success-applause','success-claps'],menu:['menu-ambience']};
const gain={menu:.075,load:.17,fail:.17,win:.19};
function create({context,state,fetcher=url=>fetch(url),decode,random=Math.random,clock=()=>performance.now()}){
 let audio=null,cache=new Map(),retryAt=new Map(),last={},cue=null,voice=null,pending=null,generation=0;
 function stopVoice(immediate=false){generation++;pending=null;const old=voice;voice=null;if(!old)return;const t=old.ctx.currentTime;
   try{if(immediate){old.source.stop();old.source.disconnect();old.bus.disconnect()}else{old.bus.gain.cancelScheduledValues(t);old.bus.gain.setTargetAtTime(0,t,.025);old.source.stop(t+.12)}}catch(e){}
 }
 function stop(){cue=null;stopVoice(true)}
 function choose(kind){const a=clips[kind],options=a.filter(x=>x!==last[kind]);return last[kind]=options[Math.min(options.length-1,Math.floor(random()*options.length))]||a[0]}
 function request(kind){if(!clips[kind]||kind==='menu')return;cue={kind,file:choose(kind),until:clock()+((kind==='load')?16000:10000),played:false};sync()}
 function buffer(file){
  if(!cache.has(file)){
   const c=audio,entries=cache,retries=retryAt;
   const url='music/crowd/'+file+'.mp3';
   const promise=Promise.resolve().then(()=>decode?decode(c,url):Promise.resolve(fetcher(url)).then(r=>{if(!r.ok)throw Error('Crowd audio unavailable');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b))).then(b=>{retries.delete(file);return b}).catch(()=>{
    if(entries.get(file)===promise){entries.delete(file);retries.set(file,clock()+4000)}
    return null;
   });
   entries.set(file,promise)
  }
  return cache.get(file)
 }
 function sync(){
  const c=context(),s=state();if(c!==audio){stopVoice(true);audio=c;cache=new Map();retryAt=new Map()}
  const volume=Number.isFinite(s.volume)?Math.max(0,Math.min(1,s.volume)):1;
  if(!c||!s.eligible||volume===0){stop();return}
  if(voice&&voice.volume!==volume){voice.volume=volume;try{voice.bus.gain.setTargetAtTime(gain[voice.kind]*volume,c.currentTime,.035)}catch(e){}}
  if(c.state!=='running'){if(voice||pending)stopVoice(true);return}
  if(cue&&(!s[cue.kind]||!s.reactions||clock()>cue.until))cue=null;
  const want=cue?cue.played?null:cue.file:s.menu?clips.menu[0]:null;
  // A played cue may still be sounding; it is retained while valid.
  if(voice&&cue?.played&&voice.file===cue.file)return;
  if(voice&&voice.file===want||pending?.file===want)return;
  if(voice||pending)stopVoice();
  if(!want)return;
  if(clock()<(retryAt.get(want)||0)){if(cue)cue.played=true;return}
  const current=generation,kind=cue?.kind||'menu',req=cue;
  pending={file:want};
  buffer(want).then(b=>{
    if(current!==generation)return;pending=null;const now=state();
    if(!b){if(req)req.played=true;return}
    const liveVolume=Number.isFinite(now.volume)?Math.max(0,Math.min(1,now.volume)):1;
    if(context()!==c||c.state!=='running'||!now.eligible||liveVolume===0||(req?cue!==req||!now.reactions||!now[kind]||clock()>req.until:cue||!now.menu))return;
    try{const source=c.createBufferSource(),bus=c.createGain();source.buffer=b;source.loop=kind==='menu';bus.gain.value=0;source.connect(bus);bus.connect(c.destination);
      voice={source,bus,file:want,ctx:c,kind,volume:liveVolume};if(req)req.played=true;
      source.onended=()=>{try{source.disconnect();bus.disconnect()}catch(e){}if(voice?.source===source)voice=null};
      source.start();bus.gain.setTargetAtTime(gain[kind]*liveVolume,c.currentTime,.035)
    }catch(e){if(req)req.played=true;stopVoice(true)}
  })
 }
 return {request,sync,stop,get cue(){return cue?.kind||null}};
}
return {create,clips,gain};
});
