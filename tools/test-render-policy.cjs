const a=require('node:assert/strict'),P=require('../app/src/main/assets/www/render-policy.js');
for(const hz of [60,90,120,144]){let idle=P.cadence(),live=P.cadence(),count=0,active=0;for(let i=0;i<hz;i++){count+=idle(i*1000/hz,false);active+=live(i*1000/hz,true)}a(count>=29&&count<=31,`idle ${hz}: ${count}`);a.equal(active,hz);a.equal(idle(1100,false,true),false)}
function windows(ms,idle,hi=false){let b={last:null,n:0,ms:0,slow:0,ema:0},out=[];for(let t=0;t<10000;t+=ms){let v=P.sample(b,t,idle,hi);if(v!==null)out.push(v)}return out}
a(windows(1000/30,true).every(v=>!v));a(windows(50,true).every(Boolean));a(windows(16.7,false).every(v=>!v));a(windows(33.3,false).every(Boolean));
for(const hz of [60,90,120,144])a(windows(1000/hz,false,true).every(v=>!v),'stable High '+hz+' fps');
for(const hz of [45,50,52])a(windows(1000/hz,false,true).every(Boolean),'sustained High '+hz+' fps');
a(windows(1000/50,false,false).every(v=>!v),'Low tolerance unchanged');
a(windows(1000/30,true,true).every(v=>!v),'High menu cap is not slow');
a(windows(50,true,true).every(Boolean),'High menu sustained slow');
let level=0;const tiers=[];
for(let i=0;i<8;i++){const t=P.venueTier(level);tiers.push(t);level=P.nextVenueLevel(level)}
a.deepEqual(tiers.slice(0,5).map(t=>[t.hz,t.scale]),[[30,.82],[30,.70],[24,.65],[20,.58],[15,.50]]);
a.equal(level,4);a.equal(P.venueTier(-2).hz,30);a.equal(P.venueTier(100).hz,15);
console.log('PASS: idle 30 fps vs live refresh, sustained slowness, independent venue tiers');
for(const [w,h] of [[390,844],[1280,720],[1920,1080],[3840,2160]])for(const dpr of [1,1.5,2,3])for(const versus of [false,true])for(const tvPixel of [null,.6,1]){
 const options={tvPixel,versus},original=tvPixel==null?Math.min(dpr,versus?1:w*h>600000?1.25:1.6):tvPixel;
 a.deepEqual(P.resolutionPixels('standard',w,h,dpr,options),{normal:original,adult:Math.min(original,1.25)});
 a.equal(P.resolutionPixels('economy',w,h,dpr,options).normal,original*.72);
 if(versus||tvPixel!=null)a.deepEqual(P.resolutionPixels('sharp',w,h,dpr,options),P.resolutionPixels('standard',w,h,dpr,options));
}
a(P.resolutionPixels('sharp',1920,1080,1).adult>1);
a.equal(P.displayFilter({}),'none');
a.equal(P.displayFilter({brightness:200,contrast:10,saturation:-1}),'brightness(150%) contrast(70%) saturate(0%)');
console.log('PASS: exact legacy standard resolution, economy, sharp, TV and Versus caps, neutral display settings');
