#!/usr/bin/env node
// Ultra lane effects: four growing streak steps, short hits, no growth of buffers, calm mode. CPU only.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.join(__dirname,'../app/src/main/assets/www');
globalThis.window=undefined;const T=globalThis.THREE=require(path.join(www,'three.min.js'));const L=require(path.join(www,'ultra-lane.js'));
assert.deepEqual([0,9,10,24,25,49,50,99,100,350].map(L.level),[0,0,1,1,2,2,3,3,4,4]);
for(let i=2;i<=4;i++){const a=L.STEPS[i-1],b=L.STEPS[i],k=Object.keys(b);assert(k.every(x=>b[x]>=a[x])&&k.some(x=>b[x]>a[x]),'step '+i+' is bigger than the one before')}
assert(L.HIT_TIME<=.25,'a hit is over before the next fast note');
const fx=L.create(),lay={lanes:4,lane:1.1,width:4.4,x:i=>(i-1.5)*1.1,color:()=>0x33ff88,y:.05,z:2.35,front:4,back:-44};fx.layout(lay);
const act=fx.hits.geometry.attributes.iAct,live=()=>{let n=0;for(let i=0;i<act.count;i++)if(act.array[i*4]>-90)n++;return n};
fx.tick(10,.016,0);assert.equal(fx.hits.visible,false,'nothing is drawn before the first hit');assert.equal(fx.rails.visible,false);
const sizes=[2,1,0].map(q=>{const a=live();fx.hit(1,q);return live()-a});assert(sizes[0]<sizes[1]&&sizes[1]<sizes[2],'a better hit gives more');fx.tick(10.01,.016,1);assert.equal(fx.hits.visible,true);fx.tick(10.3,.016,1);assert.equal(fx.hits.visible,false,'idle again after a quarter of a second');
let before=live();fx.streak(4,true);assert.equal(live(),before,'reduced motion: no waves');fx.tick(11,1,100,true);assert(fx.glow<.01);
let last=0;for(const c of [10,25,50,100]){for(let i=0;i<20;i++)fx.tick(12,.1,c);assert(fx.glow>last+.5,'rails brighter at '+c);last=fx.glow}
for(let i=0;i<500;i++)fx.hit(i%4,0);assert.equal(act.count,128,'fixed buffer');for(let i=0;i<40;i++)fx.tick(13,.1,0);assert(fx.glow<.01,'a lost streak goes dark');
fx.clear();fx.tick(14,.016,0);assert(!fx.hits.visible&&!fx.rails.visible);assert([...act.array].every(Number.isFinite));
// Notes keep the outline of the ordinary ones, share one material per lane, and take the chosen colours.
{const b=L.noteGeometry(T).body;b.computeBoundingBox();const m=b.boundingBox;assert(Math.abs(m.max.x-L.NOTE_R)<.002&&Math.abs(m.max.y-.191)<1e-6&&m.min.y===0);
 const one=fx.look.of(2,0xff0000),two=fx.look.of(2,0x00ff00);assert.equal(one.body,two.body);assert.equal(two.body.uniforms.uC.value.getHex(),0x00ff00);assert.equal(one.light.uniforms.uC.value.getHex(),0x00ff00);assert.notEqual(fx.look.bombs.body,one.body);
 assert.equal(fx.pane.visible,false,'no glass unless asked for');fx.layout({...lay,glass:[1,2]});assert(fx.pane.visible&&fx.pane.scale.x===lay.width&&fx.pane.scale.z===48);fx.layout(lay);assert(!fx.pane.visible)}
console.log('PASS: Ultra hit effect, four growing streak steps, calm mode and fixed buffers');
