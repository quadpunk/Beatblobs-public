#!/usr/bin/env node
// Shoes on the floor, fretting fingers on the strings from below, shadow from above and the prints on the shirts.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.join(__dirname,'../app/src/main/assets/www');
globalThis.THREE=require(path.join(www,'three.min.js'));globalThis.window=globalThis;globalThis.atob||=s=>Buffer.from(s,'base64').toString('binary');const T=THREE,V=(...a)=>new T.Vector3(...a);
const P=globalThis.BBUltraPerformer=require(path.join(www,'ultra-performer.js')),N=globalThis.BBUltraNeon=require(path.join(www,'ultra-neon.js')),B=require(path.join(www,'ultra-band.js'));
for(const i of [...N.BAND,'vocalist'])require(path.join(www,'graphics/ultra-performer-'+i+'-lite.js'));
const point=(d,j)=>{const g=d.mesh.geometry.attributes,sk=d.mesh.skeleton,o=V(),p=V().fromBufferAttribute(g.position,j),q=V(),M=new T.Matrix4();for(let z=0;z<4;z++){const w=g.skinWeight.array[j*4+z]/255,b=g.skinIndex.array[j*4+z];if(w)o.addScaledVector(q.copy(p).applyMatrix4(M.multiplyMatrices(sk.bones[b].matrixWorld,sk.boneInverses[b])),w)}return o};
// Height of the floor monitors under a point; -9 beside them.
const wedge=p=>{const {x,w,side:s}=B.WEDGE;if(!x.some(c=>Math.abs(p.x-c)<w/2)||p.z<=s[1][0]||p.z>=s[3][0])return -9;return B.TOP+.007+(p.z<s[2][0]?s[1][1]+(p.z-s[1][0])/(s[2][0]-s[1][0])*(s[2][1]-s[1][1]):s[2][1])};
for(const lead of N.LEADS){const up3={},gaps=[];
  const b=B.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal,lead}),who=['singer','guitarist','bassist'],sole={},seen=new Set();let wound=-9,props=0,worst=0,grip=0;
  for(const k of who){const p=b.players[k].mesh.geometry.attributes.position;sole[k]={l:[],r:[]};for(let i=0;i<p.count;i++)if(p.getY(i)<.012)sole[k][p.getX(i)>0?'l':'r'].push(i);assert(sole[k].l.length>5&&sole[k].r.length>5)}
  let last={},t=0;for(let i=0;i<30*64;i++){t=i/30;const ph=t*2;b.tick(ph,.8,t,true);
    for(const k of who)for(const q of 'lr'){const f=b.players[k].feet[q];if(last[k+q])assert(f.distanceTo(last[k+q])<.06,'feet travel, never jump '+k);last[k+q]=f.clone()}
    if(i%7)continue;b.group.updateMatrixWorld(true);
    for(const k of who){const d=b.players[k],air=d.air;for(const q of 'lr'){const low=Math.min(...sole[k][q].map(j=>point(d,j).y))-B.TOP;const up=d.feet[q].y-d.info['foot_'+q].head.y;
      const gap=Math.min(...sole[k][q].map(j=>{const v=point(d,j);return v.y-wedge(v)}));if(gap<5)assert(gap>-.012,`${k} shoe goes ${(-gap*1000).toFixed(0)} mm into the monitor at ${ph}`);if(q==='l'&&up>.12&&Math.abs(up-(up3[k]||0))<1e-6){gaps.push(gap);assert(gap<.022,`${k} shoe rests on the monitor, not over it: ${(gap*1000).toFixed(0)} mm`);(up3.who||=new Set()).add(k);const L=d.legs.l,H=d.local(d.bones.thigh_l,V()).add(d.group.position),bend=H.distanceTo(d.feet.l)/(L.l1+L.l2);assert(bend<.97&&bend>.70,k+' knee a little bent '+bend)}up3[k]=q==='l'?up:up3[k];
      if(air>.002)continue;if(up>.05){if(up>.11)props++;assert(low>-.005,k+' shoe above the monitor');continue}if(up<.0005){worst=Math.max(worst,Math.abs(low));assert(Math.abs(low)<.004,`${k} ${q} stands on the floor: ${(low*1000).toFixed(1)} mm at ${ph}`)}}}
    for(const [k,g,a] of [['guitarist',b.gtr,b.acts[1]],['bassist',b.low,b.acts[3]]]){seen.add(a.current);const d=b.players[k],inv=g.quaternion.clone().invert(),at=v=>v.sub(g.position).applyQuaternion(inv),w=at(d.local(d.bones.hand_l,V())),kn=at(d.local(d.bones.middle_01_l,V())),mid=d.bones.middle_03_l,end=at(d.local(mid,V()).add(d.info.middle_03_l.dir.clone().applyQuaternion(d.worldQ(mid,new T.Quaternion()))));
      if(ph<1)continue;assert(w.y<-.045&&w.z<-.012,k+' wrist below and behind the neck '+w.toArray().map(x=>x.toFixed(3)));assert(kn.y<-.022,k+' knuckles come from below '+kn.y);assert(end.z>.036&&end.z<.062&&Math.abs(end.y)<.023,k+' fingertip on the strings '+end.toArray().map(x=>x.toFixed(3)));grip++;
      if(a.current==='wind')wound=ph;if(ph-wound>2){const r1=at(d.local(d.bones.middle_01_r,V())),tipOf=n=>at(d.local(d.bones[n],V()).add(d.info[n].dir.clone().applyQuaternion(d.worldQ(d.bones[n],new T.Quaternion())))),re=tipOf('middle_03_r'),tb=tipOf('thumb_03_r'),palm=r1.clone().sub(at(d.local(d.bones.hand_r,V()))).normalize();
      assert(palm.dot(re.clone().sub(r1).normalize())>.72,k+' plays with stretched fingers '+palm.dot(re.clone().sub(r1).normalize()));assert(tb.z>.036&&tb.z<.062&&Math.abs(tb.y)<.07,k+' '+a.current+' '+ph.toFixed(2)+' thumb strikes the strings '+tb.toArray().map(x=>x.toFixed(3)));assert(re.y<tb.y-.02,k+' fingers below the thumb '+(re.y-tb.y))}}}
  for(const n of ['prop','high','low','leap','lean','wind'])assert(seen.has(n),n);assert(props>10&&grip>100);assert.equal(up3.who.size,3,'all three put a foot up');
  console.log('ok',lead,'soles within',(worst*1000).toFixed(1),'mm,',grip,'grips,',props,'pictures with a foot on the monitor');
  const d=b.players.singer,s=d.mesh.geometry.attributes.surf.array,p=d.mesh.geometry.attributes.position,eye=d.info.head.head.y;let neck=0,face=0,lit=0,all=0;
  for(let i=0;i<p.count;i++){if(p.getY(i)>eye+.06)face=Math.max(face,s[i*4+3]);if(s[i*4]===40||s[i*4]===0){all++;if(s[i*4+3]>128)neck++;if(s[i*4+3]<13)lit++}}
  assert.equal(face,0,'no shadow on the face');assert(neck>40&&lit>all*.6,'shadow under the chin only where something is above: '+neck+' '+lit/all)}
{ // Sticks leave the drummer's hands between thumb and forefinger. Glasses: only the singers, about every other song, in front of the eyes.
  const b=B.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal}),d=b.players.drummer;let n=0;
  for(let i=0;i<30*64;i++){b.tick(i/15,.8,i/30,true);if(i%5)continue;for(const q of 'lr'){const at=k=>d.local(d.bones[k],V()),s=V(0,1,0).applyQuaternion(b.sticks[q].quaternion),across=at('index_01_'+q).sub(at('pinky_01_'+q)).normalize();assert(s.dot(across)>.15,`${q} stick comes out by the thumb ${s.dot(across).toFixed(2)} at ${(i/15).toFixed(1)}`);n++}}assert(n>700);
  for(const id of N.LEADS){const e=P.create(id),worn=()=>!!e.bones.head.children.find(o=>o.name==='ultra-glasses'&&o.visible);P.restyle(0);assert(!worn());P.restyle(0,true);assert(worn());const m=e.bones.head.children.find(o=>o.name==='ultra-glasses'),g=m.geometry;g.computeBoundingBox();const x=g.boundingBox,H=e.info.head.head,eye=globalThis.BBUltraPerformers[id].eyes[0];
    assert(x.max.z+H.z>eye[2]+.020&&x.max.z+H.z<eye[2]+.045&&x.max.x<.090&&x.max.y+H.y<eye[1]+.03,'they fit the face');assert(g.index.count/3<2500,'small '+g.index.count/3);let on=0;for(let i=0;i<400;i++){P.restyle();on+=worn()}assert(on>130&&on<270,'by lot '+on);e.dispose()}
  P.restyle(0);const other=P.create('guitarist');P.restyle(0,true);assert(!other.bones.head.children.some(o=>o.name==='ultra-glasses'));P.restyle(0)}
// Outside a browser there is nothing to draw on: no print, no error. Every print asked for exists.
P.restyle(0);assert.equal(P.create('singer').material.uniforms.printAt.value.w,-1);
for(const o of Object.values(P.WARDROBE).flat())if(o?.g){assert(P.PRINTS.includes(o.g[0]),o.g[0]);assert(o.g[1].length===3&&o.g[2].length===3)}
console.log('PASS: standing on the floor, hands round the neck');
