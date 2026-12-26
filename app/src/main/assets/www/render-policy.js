/* Pure graphics policy. No input, timing, audio or saved-progress state. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BBRenderPolicy=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
function cadence(){
 let last=null,mode=null,deadline=0;
 return function(now,active,hidden=false){
  if(hidden){last=null;mode=null;return false}
  if(active){last=now;mode='active';return true}
  if(mode!=='idle'||last===null||now-last>500){mode='idle';last=now;deadline=now+1000/30;return true}
  if(now<deadline-.75)return false;
  last=now;deadline+=1000/30;if(deadline<now)deadline=now+1000/30;return true;
 }
}
function sample(b,now,idle,hi=false){
 const elapsed=b.last===null?0:now-b.last;b.last=now;const d=Math.min(elapsed,180);
 if(!(elapsed>0&&elapsed<=1000)){if(elapsed>1000){b.last=null;b.n=b.ms=b.slow=b.ema=0}return null}
 // hi: High-grafik siktar på 60 Hz (≈16,7 ms). Gränserna ligger strax över det så att ett stabilt 60-flöde aldrig
 // klassas som långsamt, men 45-52 fps gör det. Övriga lägen behåller de ursprungliga, mer tolerantta gränserna.
 const threshold=idle?40:hi?18.5:22,target=idle?39:hi?17.8:21,span=idle?2700:hi?1200:1800,share=hi&&!idle?.2:.28;
 b.ema=b.ema?b.ema*.90+d*.10:d;b.n++;b.ms+=d;if(d>threshold)b.slow++;
 if(b.ms<span||b.n<12)return null;
 const slow=b.n>=12&&b.ms/b.n>target&&b.slow/b.n>share&&b.ema>target;
 b.over=b.ms/b.n/target;b.share=b.slow/b.n;b.n=b.ms=b.slow=0;return slow;
}
// Scene cadence and render-target resolution are independent from the
// authoritative lane refresh. Never move back up a tier during a song.
const venueTiers=Object.freeze([{hz:30,scale:.82},{hz:30,scale:.70},{hz:24,scale:.65},{hz:20,scale:.58},{hz:15,scale:.50}].map(Object.freeze));
function venueTier(level){return venueTiers[Math.max(0,Math.min(venueTiers.length-1,Number(level)|0))];}
function nextVenueLevel(level){return Math.min(venueTiers.length-1,Math.max(0,Number(level)|0)+1);}
// Preserve the original render scale precisely in Standard. Sharp is a
// supersampling request, bounded by 4K pixels and the GPU's render-target size.
function resolutionPixels(mode,w,h,dpr,{tvPixel=null,versus=false,maxSize=8192}={}){
 const original=tvPixel==null?Math.min(dpr,versus?1:w*h>600000?1.25:1.6):tvPixel;
 const base=Math.min(original,1.25);
 if(mode==='economy')return {normal:original*.72,adult:base*.72};
 if(mode!=='sharp'||tvPixel!=null||versus)return {normal:original,adult:base};
 const sharp=Math.max(original,Math.min(2,Math.max(1.5,dpr),Math.sqrt(8294400/Math.max(1,w*h)),maxSize/Math.max(1,w,h)));
 return {normal:sharp,adult:sharp};
}
function displayFilter(prefs={}){
 const val=(v,lo,hi)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):100;
 const [b,c,s]=[val(prefs.brightness,70,150),val(prefs.contrast,70,150),val(prefs.saturation,0,150)];
 return b===100&&c===100&&s===100?'none':`brightness(${b}%) contrast(${c}%) saturate(${s}%)`;
}
return {cadence,sample,venueTier,nextVenueLevel,resolutionPixels,displayFilter};
});
