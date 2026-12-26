#!/usr/bin/env node
// Everybody in the menu moves to an even beat: no slow motion between the bass attacks, and none where the tune starts again.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.resolve(__dirname,'../app/src/main/assets/www/index.html'),'utf8'),take=re=>{const m=html.match(re);assert(m,String(re));return m[0]};
const c=vm.createContext({Math});vm.runInContext(take(/const MB_TRACKS=.*;/)+take(/function menuAudienceBeat\(\)\{.*\}/)+'var ctx={currentTime:0},MB={on:true,buf:{},t0:2,P:1};this.T=MB_TRACKS;this.set=(t,P,on=true)=>{ctx.currentTime=t;MB.P=P;MB.on=on;return menuAudienceBeat()}',c);
for(const [name,bpm,length] of [['future',100,24],['metal',132,64*60/132]]){const P=c.T[name].P;assert(Math.abs(60/P-bpm)<1e-9,name);assert(Math.abs(length/P-Math.round(length/P))<1e-6,name+' starts again on a beat');
  let last=c.set(2,P);assert.equal(last,0);for(let t=2+1/60;t<62;t+=1/60){const b=c.set(t,P),rate=(b-last)*60*60;assert(Math.abs(rate-bpm)<.01,name+' slows down at '+t+': '+rate);last=b}}
assert.equal(c.set(9,.6,false),0,'no tune, no beat');console.log('PASS even beat in the menu');
