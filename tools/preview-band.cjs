#!/usr/bin/env node
// Motion contact sheet of the metal band: node tools/preview-band.cjs out.png [singer|vocalist|guitarist|bassist|drummer] [first beat] [beats per frame]
'use strict';
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),[,,out,who='singer',from='0',step='.25',close='']=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}),p=await b.newPage({viewport:{width:1800,height:1200}});
  p.on('pageerror',e=>console.error(String(e)));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,700))});
  await p.setContent('<body style="margin:0"><canvas id=c></canvas>');
  for(const f of ['three.min.js','ultra-performer.js','ultra-neon.js','ultra-band.js',...['singer','vocalist','guitarist','bassist','drummer'].map(x=>'graphics/ultra-performer-'+x+'.js')])await p.addScriptTag({content:fs.readFileSync(path.join(www,f),'utf8')});
  await p.evaluate(async([who,from,step,close,lead])=>{const W=1800,H=1200,R=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});R.setSize(W,H);R.setClearColor(0x22252e);R.setScissorTest(true);
    const N=BBUltraNeon,s=new THREE.Scene(),band=BBUltraBand.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,light:N.STAGE_LIGHT.metal,lead:lead==='vocalist'?lead:'singer'});s.add(band.group);for(const d of Object.values(band.players))d.material.uniforms.mask.value=0;await Promise.all(Object.values(band.players).map(d=>d.ready)); // the face pictures too

    const h=band.players[who].group.parent.position,cam=new THREE.PerspectiveCamera(26,.75,.05,50),eye={singer:[.9,1.4,3.9],guitarist:[-.5,1.3,3.9],bassist:[.5,1.3,3.9],drummer:[-.9,2.4,3.0]}[who],at=who==='drummer'?.75:.95;
    for(const [n,d] of Object.entries(band.players))d.group.parent.visible=n===who;
    cam.position.set(h.x+eye[0],h.y+eye[1],h.z+eye[2]);cam.lookAt(h.x,h.y+at,h.z+(who==='drummer'?.3:0));const face=()=>{if(!close)return;const d=band.players[who],p=d.local(d.bones.head,new THREE.Vector3()).applyMatrix4(d.mesh.matrixWorld),q=new THREE.Vector3(.22,.06,1).applyQuaternion(d.worldQ(d.bones.head,new THREE.Quaternion()));band.group.updateMatrixWorld(true);cam.fov=24;cam.updateProjectionMatrix();p.y+=.07;cam.position.copy(p).addScaledVector(q,.95);cam.lookAt(p)};
    let t=0,ph=Math.max(0,from-8);const run=to=>{while(ph<to-1e-6){ph=Math.min(to,ph+1/32);t+=1/64;band.tick(ph,.85,t,true)}};
    for(let i=0;i<8;i++){run(from+i*step);const x=i%4*450,y=(1-(i>>2))*600;R.setViewport(x,y,450,600);R.setScissor(x,y,450,600);face();R.render(s,cam)}},[who==='vocalist'?'singer':who,+from,+step,close,who]);
  await p.locator('#c').screenshot({path:out});await b.close()})().catch(e=>{console.error(e);process.exit(1)});
