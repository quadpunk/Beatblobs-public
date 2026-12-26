/* When did a key, pad or touch really happen? Browsers stamp every input, and the stamp is better than the time the page got it.
 * After a long pause, sleep or battery saving the clock behind the stamps can drift from the page's own clock (seen on Windows),
 * and every hit is then judged as if it came long ago: the game looks deaf. This notices it and takes the difference away.
 * No effect on healthy stamps: those are returned untouched. One clock per source, because MIDI has its own. */
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.BBInputClock=make()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const KEEP=12,SURE=4,LATE=80,STALL=150,ABSURD=1000,GAP=10000;
function create({origin=0,wall=()=>Date.now()}={}){
  let lags=[],last=null,lastWall=0,f0=null,f1=null;
  const reset=()=>{lags=[];last=null};
  return {reset,
    /** Once per picture. An input is never delivered long after pictures that were drawn later than it. */
    frame(now){f1=f0;f0=now},
    time(stamp,now){
      let t=Number(stamp);if(t>1e12)t-=origin; // some WebViews use epoch time
      // The clocks can slip while the computer sleeps, so older observations do not count.
      const w=wall();if(last!==null&&(now-last>GAP||Math.abs(w-lastWall-(now-last))>2000))lags=[];last=now;lastWall=w;
      if(!Number.isFinite(t)||t<=0||t>now+1)return now;
      const lag=now-t,impossible=lag>ABSURD||f1!==null&&now-f0<STALL&&t<f1-STALL;
      lags.push(lag);if(lags.length>KEEP)lags.shift();
      if(!impossible&&lags.length<SURE)return t;
      const least=Math.min(...lags);if(least>LATE)return Math.min(now,t+least);
      return impossible?now:t;
    }};
}
return {create};
});
