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
