#!/usr/bin/env node
// In the real game, Adult and Kids alike: a pad pressed where there is no note costs the streak and a little groove, the groove meter stands in the
// same place, High graphics answers a hit on the lane, and Automatic camera shows several views however late it was chosen.
'use strict';
const assert=require('node:assert/strict'),{open,page,play}=require('./ultra-page.cjs');
async function rules(app,theme){
  const {ctx,p,errors}=await page(app,{theme,env:'space'});await play(p);
  const r=await p.evaluate(()=>{ // time is given by hand, so the speed of this computer does not matter
    const g=window.__bb.game,{judge,holdInputs,laneFx}=window.__bb.rules,keep={notes:g.notes,next:g.next,grace:g.graceT},out={},T=30;
    const set=(notes,combo=20)=>{g.notes=notes;g.next=0;g.graceT=2;g.combo=combo;g.meter=.6;g.laneHitAt=[];g.strays=0;holdInputs.clear?.()},n=(t,lane,x={})=>({t,lane,ins:0,v:1,...x});
    const press=(lane,t)=>{judge(0,t,100,'t','touch',lane);return {combo:g.combo,meter:+g.meter.toFixed(3),strays:g.strays}};
    set([n(T,0),n(T+2,0)]);out.between=press(0,T+1);
    set([n(T,0),n(T+2,0)]);out.wrongPad=press(1,T);
    set([n(T,0),n(T+2,0)]);out.hit=press(0,T+.02);out.bounce=press(0,T+.06);out.again=press(0,T+.3);
    set([n(T,0),n(T+2,0)]);out.lateNote=press(0,T+.2);
    set([n(T,0)]);out.grace=press(1,1);
    set([n(T,0,{demo:true}),n(T+2,0)]);out.shown=press(0,T+.1);
    set([n(T,0)]);g.free=true;out.free=press(1,T);g.free=false;
    set([n(T,0,{bomb:true}),n(T+2,0)]);press(0,T);const s=g.strays;judge(0,T+.05,100,'t','touch',0);out.bomb=g.strays-s;
    Object.assign(g,{notes:keep.notes,next:keep.next,graceT:keep.grace,combo:0,meter:.6});
    laneFx()?.hit(0,0);const fx=window.__bb.gameScene.getObjectByName('ultra-lane-fx');out.fx=!!fx;
    const b=document.getElementById('meterW').getBoundingClientRect();out.place=[b.x,b.y,b.width].map(Math.round);return out});
  const lost=x=>assert(x.combo===0&&x.meter<.6&&x.meter>=.5&&x.strays===1,theme+' '+JSON.stringify(x));
  lost(r.between);lost(r.wrongPad);
  assert(r.hit.combo===21&&r.bounce.combo===21&&r.bounce.strays===0,'the bounce of a pad is forgiven');assert(r.again.combo===0&&r.again.strays===1,'an extra press is not');
  for(const k of ['lateNote','grace','shown','free'])assert.equal(r[k].strays,0,theme+' '+k);assert.equal(r.bomb,0,'nor the bounce after a bomb');
  assert(r.fx,theme+': the lane answers hits');await p.waitForFunction(()=>window.__bb.gameScene.getObjectByName('ultra-lane-fx').visible);
  if(theme==='adult'){ // Automatic chosen in the middle of the song, from another view
    const shots=await p.evaluate(()=>{const {setCameraMode,autoGameShot,cameraDirector}=window.__bb.rules,seen=[],g={runId:7,on:true,combo:0,groove:false,lastSt:40,durReal:200,notes:Array.from({length:400},(_,i)=>({t:i*.5,lane:0}))};
      setCameraMode('3');setCameraMode('A');Object.assign(cameraDirector,{run:7,next:41.5,calm:41.5});for(let t=40;t<190;t+=.1){g.lastSt=t;const s=autoGameShot(g,cameraDirector,false);if(seen.at(-1)?.[0]!==s)seen.push([s,+t.toFixed(1)])}return seen});
    const kinds=new Set(shots.map(s=>s[0]));assert(kinds.size>=5,'several views: '+JSON.stringify(shots));assert(shots.some(s=>s[0]!==1&&s[1]<45),'soon after it was chosen');
    assert(shots.slice(0,-1).every((s,i)=>shots[i+1][1]-s[1]>=2||i===0),'no flicker');
    await p.evaluate(()=>{const {setCameraMode}=window.__bb.rules;setCameraMode('3');setCameraMode('A')});await p.waitForFunction(()=>window.__bb.rules.cameraDirector.shot!==1,null,{timeout:20000});
  }
  assert.deepEqual(errors,[]);await ctx.close();return r.place;
}
(async()=>{const app=await open();try{const [a,k]=await Promise.all([rules(app,'adult'),rules(app,'kids')]);assert.deepEqual(k,a,'the groove meter stands in the same place');
  console.log('PASS: stray presses, groove meter place, hit answers and automatic camera, Adult and Kids')}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
