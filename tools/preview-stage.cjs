#!/usr/bin/env node
// Neon stage set on its own, for design review: node tools/preview-stage.cjs out.png
'use strict';
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),www=path.resolve(__dirname,'../app/src/main/assets/www');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}),p=await b.newPage({viewport:{width:1600,height:900}});
  p.on('pageerror',e=>console.error(String(e)));p.on('console',m=>{if(!/ReadPixels/.test(m.text()))console.log(m.text().slice(0,900))});
  await p.setContent('<body style="margin:0"><canvas id=c></canvas>');for(const f of ['three.min.js','graphics/ultra-performer-neon.js','ultra-performer.js','ultra-neon.js','ultra.js'])await p.addScriptTag({content:fs.readFileSync(path.join(www,f),'utf8')});
  await p.evaluate(()=>{const R=new THREE.WebGLRenderer({canvas:document.getElementById('c'),preserveDrawingBuffer:true});R.setSize(1600,900);const s=new THREE.Scene();s.background=new THREE.Color(0x05060c);const N=BBUltraNeon,d=BBUltraPerformer.create('neon'),a=BBUltraPerformer.djAct(d,N.GEAR);s.add(d.group);N.booth(s);const st=N.stage(s);
    for(let i=0;i<50;i++){a.tick(4+i*.02,.8,i*.1,true);st.heads.tick(4+i*.02,.1,1)}N.tick(5.02,.8,5,true);const fx=new BBUltra.PostFX(R);
    const out=document.createElement('canvas');out.width=1600;out.height=900;const g=out.getContext('2d'),view=(x,y,w,h,eye,at,fov)=>{R.setSize(w,h);const c=new THREE.PerspectiveCamera(fov,w/h,.05,60);c.position.set(...eye);c.lookAt(new THREE.Vector3(...at));fx.render(s,c);g.drawImage(R.domElement,x,y,w,h)};
    view(0,0,1000,900,[0,1.5,9.5],[0,2.0,0],40);view(1000,0,600,450,[1.5,1.62,2.0],[0,1.12,.35],38);view(1000,450,600,450,[-1.5,2.1,-1.6],[.1,.95,.55],42);document.body.innerHTML='';document.body.append(out);window.calls=R.info.render.calls});
  await p.screenshot({path:process.argv[2]});await b.close()})().catch(e=>{console.error(e);process.exit(1)});
