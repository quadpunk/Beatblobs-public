#!/usr/bin/env node
// Input times after a long pause: healthy stamps stay exact, drifted ones are put right.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{create}=require('../app/src/main/assets/www/input-clock.js');
let wall=0;const make=()=>create({origin:1.7e12,wall:()=>wall});
const at=(c,now,lag)=>{wall=now;return c.time(now-lag,now)};
{ // healthy: exactly the browser's own time, also on a page that stalls
  const c=make();let now=1000;for(let i=0;i<200;i++){const gap=i%40===39?400:16;now+=gap;const lag=i%40===39?380:(i*7)%16;c.frame(now-gap);assert.equal(at(c,now,lag),now-lag,'event '+i)}
  assert.equal(at(make(),5000,300),4700,'a single late event is believed when nothing contradicts it')}
{ // drift found with one event when pictures were drawn after the claimed time
  const c=make();for(let t=600000;t<601000;t+=16)c.frame(t);assert.equal(at(c,601000,350),601000);for(const extra of [3,0,9]){const now=601100+extra;c.frame(now-20);c.frame(now-4);assert(Math.abs(at(c,now,350+extra)-(now-extra))<=1,'the small real delay is kept')}}
{ // no pictures to go by: absurd at once, smaller after a few events
  const c=make();assert.equal(at(c,600000,5000),600000);const d=make();for(let i=0;i<3;i++)at(d,1000+i*100,200);assert.equal(at(d,1400,204),1396)}
{ // stamps from before the pause do not hide a drift that came during it, whether or not the page's clock ran while the computer slept
  const c=make();for(let i=0;i<12;i++)at(c,1000+i*50,4);for(let i=0;i<3;i++)at(c,700000+i*50,220);assert.equal(at(c,700200,220),700200);
  const d=make();for(let i=0;i<12;i++)at(d,1000+i*50,4);const say=(now,lag)=>{wall=now+600000;return d.time(now-lag,now)};for(let i=0;i<3;i++)say(1700+i*50,220);assert.equal(say(1900,220),1900)}
{ // other odd stamps
  const c=make();wall=9000;for(const s of [0,-4,NaN,undefined,9002,9500])assert.equal(c.time(s,9000),9000);assert.equal(c.time(1.7e12+8990,9000),8990,'epoch time')}
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/www/index.html'),'utf8'),versus=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/www/versus.js'),'utf8');
assert(!/hit\([^;]*e\.timeStamp|inTime\(e\.timeStamp|e\.timeStamp\|\|performance\.now\(\)/.test(html+versus),'every input goes through the clock');
console.log('Input clock OK');
