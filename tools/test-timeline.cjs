#!/usr/bin/env node
// The shape of a song: quiet, build-up and drop found where they were put, the same every time, and nothing of it near the chart or the audience.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),www=path.resolve(__dirname,'../app/src/main/assets/www'),T=require(path.join(www,'timeline.js'));
function song(rate,parts){const n=Math.round(parts.reduce((s,p)=>s+p[1],0)*rate),x=new Float32Array(n);let i=0,r=7;const rnd=()=>(r=(r*16807)%2147483647)/1073741823.5-1;
  for(const [kind,secs] of parts)for(let k=0,m=Math.round(secs*rate);k<m&&i<n;k++,i++){const t=k/rate,b=t%.5,kick=Math.sin(2*Math.PI*55*b)*Math.exp(-b*9),pad=Math.sin(2*Math.PI*440*t)*.08,hat=rnd()*Math.exp(-(t%.25)*40);
    x[i]=kind==='full'?.6*kick+pad*2+.16*hat:kind==='soft'?pad*.7:kind==='build'?pad+rnd()*.004*Math.pow(20,t/secs):0}
  return x}
const measure=(chs,rate)=>{const m=T.meter(chs,rate);while(m.next(50)<1);return m.result};
const parts=[['full',30],['soft',16],['build',8],['full',30],['silent',4]],x=song(44100,parts),data=measure([x],44100),s=T.shape(data);
assert.equal(data.length,880*T.FIELDS);assert.deepEqual(measure([x],44100),data,'the same song gives the same shape');
const cut=T.meter([x],44100);let steps=0;while(cut.next(0)<1)steps++;assert(steps>100);assert.deepEqual(cut.result,data,'small pieces give the same result');
assert(s.drops.some(t=>Math.abs(t-54)<.35),'drop '+s.drops);assert(s.drops.length<=2);assert(s.quiet.some(([a,b])=>Math.abs(a-30)<1.5&&b>45&&b<=54.6),'quiet '+JSON.stringify(s.quiet));assert(s.builds.some(([a,b])=>b-a>=4&&Math.abs(b-54)<.35),'build '+JSON.stringify(s.builds));
let c=T.at(s,20);assert(!c.quiet&&c.loud&&c.build===0);c=T.at(s,38);assert(c.quiet&&!c.loud&&Math.abs(c.next-16)<.4);let last=-1;for(let t=50;t<53.5;t+=.1){c=T.at(s,t);assert(c.build>=last&&c.build<=1);last=c.build}assert(last>.8);
c=T.at(s,54.6);assert(c.since<1&&!c.quiet&&c.build===0);assert.equal(T.at(s,50,{a:40,b:52}).next,Infinity,'a drop outside the chosen part does not count');assert.equal(T.at(s,60,{a:56,b:80}).since,Infinity);
{const st=measure([song(48000,parts),song(48000,parts)],48000),q=T.shape(st);assert(q.drops.some(t=>Math.abs(t-54)<.35),'another sample rate, two channels')}
for(const p of [[['full',90]],[['silent',60]],[['full',3]]]){const q=T.shape(measure([song(44100,p)],44100));assert.deepEqual([q.drops,q.builds],[[],[]],'nothing invented in '+p)}
assert.doesNotThrow(()=>T.at(T.shape(measure([new Float32Array(200)],44100)),0));
// The drummer: what was heard, by hands that could play it.
const hits=[];for(let b=0;b<64;b++){hits.push([b,b%2?'snare':'kick']);for(const h of [0,.25,.5,.75])hits.push([b+h,'hat']);if(b%16===0)hits.push([b,'crash'])}hits.sort((a,b)=>a[0]-b[0]);
const d=T.sticks(hits,.2);assert.equal(d.l.length,32);assert(d.l.every(([b,w])=>w==='snare'&&b%2===1));assert(d.r.some(x=>x[1]==='crash1')&&d.r.some(x=>x[1]==='crash2'));for(const h of [d.r,d.l])for(let i=1;i<h.length;i++)assert(h[i][0]-h[i-1][0]>=.2);
assert.equal(T.sticks([[0,'snare'],[40,'snare']]),null,'too little to play: the ordinary beat');
// Where it may be used.
const code=fs.readFileSync(path.join(www,'timeline.js'),'utf8'),game=fs.readFileSync(path.join(www,'index.html'),'utf8');assert(!/https?:\/\/|XMLHttpRequest|fetch\(|sendBeacon|WebSocket/.test(code),'stays on the device');
for(const f of ['ultra-dance.js','ultra-crowd.js'])if(fs.existsSync(path.join(www,f)))assert(!/BBTimeline|song\.(build|since|next|power)/.test(fs.readFileSync(path.join(www,f),'utf8')),'the audience does not follow it');
assert(game.includes('busy:()=>game.on||game.mode'),'waits while somebody plays');console.log('PASS song timeline: drop, build-up, quiet, rates, pieces, drummer');
