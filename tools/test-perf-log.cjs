#!/usr/bin/env node
// The performance log: right numbers, bounded size, nothing when off, and a session that was cut short is kept.
'use strict';
const assert=require('node:assert/strict'),P=require('../app/src/main/assets/www/perf-log.js');
const mem={},writes=[];const store={get:(k,d)=>k in mem&&mem[k]!=null?JSON.parse(mem[k]):d,set:(k,v)=>{writes.push(k);mem[k]=JSON.stringify(v)}};
const make=()=>P.create({store,clock:()=>'2026-12-26T12:00:00.000Z'});let log=make(),now=1000;
const play=(key,n,ms,o={})=>{for(let i=0;i<n;i++){now+=typeof ms==='function'?ms(i):ms;log.draw(100,200000,i%2===0);log.frame(now,o.cpu??4,{key,kind:o.kind||'song',level:o.level??0,pixel:o.pixel??1.25,meta:()=>({graphics:'high3d',venue:'neon'})})}};
play('s1',500,16.67);assert.equal(writes.length,0);assert.equal(log.count().songs,0,'off: nothing');
log.set(true);play('s1',1200,16.67);play('s1',1200,i=>i%100===50?80:16.67,{level:1,pixel:1});log.gpu(9);log.gpu(11);log.end();
let f=log.file({gpu:'x'}),s=f.sessions[0];assert.equal(f.sessions.length,1);assert(Math.abs(s.fps-58)<2.5,s.fps);assert.equal(s.frame.p50,16.5);assert(s.frame.p95<17&&s.frame.p99>=16.5);assert.equal(s.frame.worst,80);assert.equal(s.longCount,12);assert.equal(s.long.length,12);assert(Math.abs(s.over.ms50-.5)<.11);
assert.deepEqual(s.level,{first:0,last:1});assert.deepEqual(s.events.map(e=>e[1]),['level','pixel']);assert.equal(s.gpu.mean,10);assert.equal(s.cpu.mean,4);assert(Math.abs(s.scene-s.fps/2)<.2);assert.equal(s.draws,100);assert.equal(s.ktri,200);assert.equal(s.rows[0].length,s.columns.length);assert(s.rows.length>=7&&s.rows.length<=9);assert.equal(s.opening.over50,0);assert.match(f.summary[0],/song high3d neon/);
// A pause is not a slow picture; a sleeping device is only noted.
log.rest();now+=60000;play('s2',600,16.67);log.rest();now+=3000;play('s2',600,16.67);now+=9000;play('s2',2,16.67);log.end();s=log.file({}).sessions[1];assert(s.frame.worst<25,'pause left out '+s.frame.worst);assert.deepEqual(s.events[0].slice(1),['gap','9017']);
// Too short to say anything.
play('s3',60,16.67);log.end();assert.equal(log.file({}).sessions.length,2);
// Cut short: the next start finds what was saved on the way.
play('s4',2000,16.67);assert(mem.perfLogNow!=='null');log=make();log.set(true);s=log.file({}).sessions[2];assert.equal(s.end,'interrupted');assert(s.seconds>=19);assert.match(log.file({}).summary[2],/INTERRUPTED/);assert.equal(mem.perfLogNow,'null');
// Bounded: many long, terrible songs and many menu visits still fit easily beside the player's data.
for(let k=0;k<60;k++){play('m'+k,200,33,{kind:'menu'});play('x'+k,9000,i=>i%3?60:200)}log.end();f=log.file({});assert.equal(f.sessions.filter(x=>x.kind==='song').length,40);assert.equal(f.sessions.filter(x=>x.kind==='menu').length,12);assert(mem.perfLog.length<900e3,'size '+mem.perfLog.length);
log.clear();assert.deepEqual(log.count(),{songs:0,menus:0,minutes:0});log.set(false);assert.equal(log.on,false);
// No graphics timer in the browser: quietly nothing.
const none=P.gpuTimer({getExtension:()=>null},()=>assert.fail());none.begin();none.end();assert.equal(none.available,false);
console.log('PASS performance log: shares, pauses, interruption, size');
