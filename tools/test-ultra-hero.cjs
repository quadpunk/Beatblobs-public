#!/usr/bin/env node
// Menu portrait camera: the performers land inside the free part of the screen in every size, move evenly, and give way when there is no room.
'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),www=path.resolve(__dirname,'../app/src/main/assets/www');
const T=globalThis.THREE=require(path.join(www,'three.min.js')),U=require(path.join(www,'ultra.js'));
const venue=name=>{const s=new T.Group(),g=new T.Group();g.name=name;s.scale.setScalar(.85);g.scale.set(1.15,1.15,1.15);g.position.set(0,1.6,1);s.add(g);s.updateWorldMatrix(true,true);return {performerStage:s,g}};
const cam=(p,W,H)=>{const c=new T.PerspectiveCamera(p.fov,W/H,.1,200);c.position.set(p.x,p.y,p.z);c.lookAt(p.aimX,p.aimY,p.aimZ);c.setViewOffset(W,H,p.ox,p.oy,W,H);c.updateProjectionMatrix();c.updateMatrixWorld(true);return c};
let n=0;
for(const name of ['ultra-performance','ultra-band-set'])for(const [W,H,f] of [[1280,720,{x:0,y:64,w:695,h:584}],[1920,1080,{x:0,y:64,w:1050,h:900}],[1024,768,{x:0,y:64,w:520,h:620}],[1280,720,{x:0,y:64,w:330,h:584}],[390,844,{x:0,y:64,w:390,h:270}]]){
  const E=venue(name),h=U.heroCamera(),box=name==='ultra-band-set'?[1.6,1.1,2.95,-.55]:[.45,.95,1.75,.15];
  for(let t=0;t<120;t+=2.5){const p=h.pose(E,[f],W,H,t,false);assert(p,'a pose '+name);const c=cam(p,W,H);
    for(const x of [-box[0],box[0]])for(const y of [box[1],box[2]]){const v=new T.Vector3(x,y,box[3]).applyMatrix4(E.g.matrixWorld).project(c),X=(v.x+1)/2*W,Y=(1-v.y)/2*H;assert(X>f.x-2&&X<f.x+f.w+2&&Y>f.y-26&&Y<f.y+f.h,`${name} inside ${W}x${H}: ${X.toFixed(0)},${Y.toFixed(0)}`);n++}}
}
// A new screen glides: no jump between two pictures; reduced motion stands still.
{const E=venue('ultra-performance'),h=U.heroCamera();h.pose(E,[{x:0,y:64,w:695,h:584}],1280,720,0,false);let last=null;for(let i=1;i<90;i++){const p=h.pose(E,[{x:0,y:64,w:330,h:584}],1280,720,i/30,false);if(last)assert(Math.abs(p.ox-last.ox)<30,'even glide');last=p}assert(Math.abs(last.ox-(640-165))<3,'arrives');
 const a=h.pose(E,[{x:0,y:64,w:695,h:584}],1280,720,5,true),b=h.pose(E,[{x:0,y:64,w:695,h:584}],1280,720,9,true);assert.deepEqual(a,b,'reduced motion')}
assert.equal(U.heroCamera().pose(venue('ultra-performance'),[{x:0,y:64,w:12,h:300},{x:0,y:64,w:390,h:40}],390,844,0,false),null,'no room, no portrait');
assert.equal(U.heroCamera().pose(venue('something-else'),[{x:0,y:0,w:900,h:600}],1280,720,0,false),null,'no performers, no portrait');
console.log('PASS: performers framed in the free area,',n,'points');
