/* MIDI-Beat: the shape of a song, measured once on the device and kept with it. Ten times a second: loudness, bass, middle, treble and how much is
 * new since the last step. From that: quiet passages, build-ups and drops, known before they come, so that the stage can prepare for them.
 * It finds no instruments, melodies or words and claims none. Never touches audio, chart, clock or score. */
(function(root,make){const api=make(root);if(typeof module==='object'&&module.exports)module.exports=api;root.BBTimeline=api})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const VERSION=1,STEP=.1,N=1024,FLOOR=-72,FIELDS=5; // loud, bass, middle, treble, new
const LIMIT=Object.freeze({QUIET:-6,BACK:-3.4,SHORTEST:3,JOIN:1.6,JUMP:4.6,APART:12,BUILD:8,RISE:2.2,MOST:3600});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
function fft(re,im,cos,sin){const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let len=2;len<=n;len<<=1){const h=len>>1,s=n/len;for(let i=0;i<n;i+=len)for(let k=0;k<h;k++){const c=cos[k*s],d=sin[k*s],a=i+k,b=a+h,x=re[b]*c-im[b]*d,y=re[b]*d+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y}}}
/** Step by step over the samples: next(ms) works for about that long and returns the share done. result: Uint8Array, five values a step, 0 = -72 dB, 255 = 0 dB. */
function meter(channels,rate){
  const every=Math.max(1,Math.round(rate/24000)),sr=rate/every,len=Math.floor(channels[0].length/every),hop=Math.round(sr*STEP),n=Math.min(LIMIT.MOST/STEP,Math.floor(len/hop)),out=new Uint8Array(n*FIELDS);
  const win=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),cos=Float32Array.from({length:N/2},(_,i)=>Math.cos(2*Math.PI*i/N)),sin=Float32Array.from({length:N/2},(_,i)=>-Math.sin(2*Math.PI*i/N)),re=new Float32Array(N),im=new Float32Array(N),old=new Float32Array(N/2),mag=new Float32Array(N/2);
  const bin=f=>Math.min(N/2-1,Math.round(f*N/sr)),A=[bin(30),bin(160),bin(2000),bin(Math.min(10000,sr*.47))],put=(i,k,p)=>{out[i*FIELDS+k]=Math.round(255*clamp((10*Math.log10(p+1e-12)-FLOOR)/-FLOOR))};let i=0;
  function one(i){const E=[0,0,0];let fresh=0,all=1e-6;
    for(let w=0;w<2;w++){const o=Math.min(len-N,i*hop+w*(hop>>1));for(let k=0;k<N;k++){let v=0;const at=(o+k)*every;if(at>=0)for(const c of channels)for(let e=0;e<every;e++)v+=c[at+e];re[k]=v/channels.length/every*win[k];im[k]=0}fft(re,im,cos,sin);
      for(let k=A[0];k<A[3];k++){const p=re[k]*re[k]+im[k]*im[k];E[k<A[1]?0:k<A[2]?1:2]+=p;const m=Math.sqrt(p);fresh+=Math.max(0,m-old[k]);all+=m+old[k];old[k]=m}}
    const unit=4/(N*N*.375); // a full-scale sine is about 0 dB
    put(i,0,(E[0]+E[1]+E[2])*unit/2);for(let k=0;k<3;k++)put(i,k+1,E[k]*unit/2);out[i*FIELDS+4]=Math.round(255*clamp(fresh/all))}
  return {result:out,next(ms=6){const end=performance.now()+ms;while(i<n){one(i++);if(!(i&3)&&performance.now()>end)break}return n?i/n:1}};
}
/** Quiet passages [[a,b]], drops [t] and build-ups [[a,b]] (b is the drop), all in song time. level: 0-1, eased. */
function shape(data){
  const n=data.length/FIELDS,dB=k=>Float32Array.from({length:n},(_,i)=>FLOOR+data[i*FIELDS+k]/255*-FLOOR),loud=dB(0),bass=dB(1),high=dB(3),sum=new Float64Array(n+1),out={quiet:[],drops:[],builds:[],level:new Float32Array(n)};
  if(n<80)return out;const pick=(a,q)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*q))],L=pick(loud,.72),B=pick(bass,.72);
  const s=Float32Array.from({length:n},(_,i)=>.6*Math.max(-30,loud[i]-L)+.4*Math.max(-24,bass[i]-B));for(let i=0;i<n;i++)sum[i+1]=sum[i]+s[i];
  const mean=(a,b)=>{a=clamp(Math.round(a),0,n);b=clamp(Math.round(b),0,n);return b>a?(sum[b]-sum[a])/(b-a):-30};
  let on=null;const close=i=>{const p=out.quiet[out.quiet.length-1],a=on*STEP,b=i*STEP;if(p&&a-p[1]<LIMIT.JOIN)p[1]=b;else out.quiet.push([a,b]);on=null};
  for(let i=0;i<n;i++){const m=mean(i-7,i+9);out.level[i]=clamp(1+m/14);if(on===null?m<LIMIT.QUIET:m<LIMIT.BACK){if(on===null)on=i}else if(on!==null)close(i)}if(on!==null)close(n);
  out.quiet=out.quiet.filter(([a,b])=>b-a>=LIMIT.SHORTEST);
  // A drop: the three seconds after are much stronger than the three before, and as strong as the song gets.
  const jump=Float32Array.from({length:n},(_,i)=>i<20||i>n-40||mean(i,i+30)<-3?0:mean(i,i+30)-mean(i-30,i-1)),found=[];
  for(let i=0;i<n;i++)if(jump[i]>=LIMIT.JUMP&&jump[i]>=Math.max(...jump.subarray(Math.max(0,i-15),i+16)))found.push([jump[i],i]);
  for(const [,i] of found.sort((x,y)=>y[0]-x[0]))if(out.drops.every(t=>Math.abs(t-i*STEP)>=LIMIT.APART)){let best=i,top=-1;for(let k=Math.max(1,i-5);k<=Math.min(n-1,i+5);k++){const r=s[k]-s[k-1];if(r>top){top=r;best=k}}out.drops.push(best*STEP)}
  out.drops.sort((x,y)=>x-y);
  // A build-up: treble or new sound grows steadily for some seconds before the drop.
  for(const t of out.drops){const b=Math.round(t/STEP);for(const secs of [LIMIT.BUILD,LIMIT.BUILD/2]){const w=secs/STEP,a=b-w;if(a<0)continue;const third=(arr,k,o=0)=>{let m=0,c=0;for(let i=Math.round(a+w*k/3);i<Math.round(a+w*(k+1)/3)-(k===2?2:0);i++){m+=arr(i);c++}return m/c},test=f=>{const x=third(f,0),y=third(f,1),z=third(f,2);return z-x>=LIMIT.RISE&&y>=x-.5&&z>=y-.5};
      if(test(i=>high[i])||test(i=>data[i*FIELDS+4]*.06)){out.builds.push([t-secs,t]);break}}}
  return out;
}
const before=(list,t,f=x=>x)=>{let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if(f(list[m])<=t)lo=m+1;else hi=m}return lo-1};
/** The song at song time t. from, to: the part being played; what lies outside it does not count. since, next: seconds to the drops. */
function at(s,t,{a:from=0,b:to=Infinity}={}){
  const q=s.quiet[before(s.quiet,t,x=>x[0])],i=before(s.drops,t),d=s.drops[i],e=s.drops[i+1],b=s.builds.find(x=>t>=x[0]&&t<x[1]),x=clamp(t/STEP,0,Math.max(0,s.level.length-1)),j=Math.floor(x),level=s.level.length?s.level[j]+((s.level[j+1]??s.level[j])-s.level[j])*(x-j):1;
  // A long first part at half strength is the song itself, not a pause in it.
  return {quiet:!!q&&t<q[1]&&(t-q[0]<24||level<.42),loud:level>.78,level,since:d>=from?t-d:Infinity,next:e<to?e-t:Infinity,build:b&&b[1]<to?smooth((t-b[0])/(b[1]-b[0])):0};
}
/** In small pieces between other work; busy() true (somebody is playing) makes it wait. → the data, or null when stopped. */
function analyse(buf,{busy=()=>false}={}){
  let over=false;const m=meter(Array.from({length:Math.min(2,buf.numberOfChannels)},(_,c)=>buf.getChannelData(c)),buf.sampleRate);
  const promise=new Promise((ok,no)=>{let was=performance.now();const go=()=>{if(over)return ok(null);try{if(busy())return void setTimeout(go,250);
      // On a slow device each turn waits for a long picture: then a fifth of that time, at most 30 ms.
      const t=performance.now(),ms=Math.max(6,Math.min(30,(t-was)*.2));if(m.next(ms)>=1)return ok(m.result);was=performance.now();setTimeout(go,10)}catch(e){no(e)}};go()});
  return {promise,stop(){over=true}};
}
/** The drummer's hands from the drums the game has heard. hits: [[beat, what]], what: kick snare hat ride crash tom1 tom2 floor. One list of
 * [beat,where] per hand, never faster than a hand can go; null when there is too little to play. */
function sticks(hits,gap=.2){
  const rank=w=>w==='hat'||w==='ride'?1:0; // a crash takes the place of the hi-hat struck with it
  hits=[...hits].sort((x,y)=>x[0]-y[0]||rank(x[1])-rank(y[1]));const r=[],l=[],free=(h,b)=>!h.length||b-h[h.length-1][0]>=gap;let n=0,lead=0;
  for(const [b,w] of hits){if(w==='kick')continue;const main=w==='snare'?l:w==='hat'||w==='ride'||w==='crash'?r:(lead^=1)?r:l,other=main===r?l:r,where=w==='crash'?(n++%2?'crash2':'crash1'):w;
    if(free(main,b))main.push([b,where]);else if(w!=='hat'&&w!=='ride'&&free(other,b))other.push([b,where])}
  const span=hits.length?hits[hits.length-1][0]-hits[0][0]:0;return span>8&&(r.length+l.length)/span>.6&&r.length>7&&l.length>3?{r,l}:null;
}
return {VERSION,STEP,FIELDS,LIMIT,meter,shape,at,analyse,sticks};
});
