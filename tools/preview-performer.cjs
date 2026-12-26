#!/usr/bin/env node
// Studio turnaround of an Ultra performer, for judging anatomy and materials: node tools/preview-performer.cjs out.png [dir-with-data] [pose-js]
'use strict';
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),[,,out,dir=path.join(www,'graphics'),pose='',who='neon']=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}),p=await b.newPage({viewport:{width:1600,height:900}});
  p.on('pageerror',e=>console.error(String(e)));p.on('console',m=>{if(m.type()!=='info')console.log(m.text().slice(0,700))});
  await p.setContent('<body style="margin:0"><canvas id=c></canvas>');for(const f of [path.join(www,'three.min.js'),path.join(dir,'ultra-performer-'+who+'.js'),path.join(www,'ultra-performer.js')])await p.addScriptTag({content:fs.readFileSync(f,'utf8')});
  await p.evaluate(async([pose,who])=>{const R=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});R.setSize(1600,900);R.autoClear=false;R.setClearColor(0x1c2030);R.clear();const s=new THREE.Scene(),d=BBUltraPerformer.create(who.replace('-lite',''));d.material.uniforms.mask.value=0;s.add(d.group);
    await d.ready;
    if(pose)new Function('d','THREE',pose)(d,THREE);
    const view=(x,y,w,h,eye,at,fov)=>{const c=new THREE.PerspectiveCamera(fov,w/h,.05,50);c.position.set(...eye);c.lookAt(new THREE.Vector3(...at));R.setViewport(x,y,w,h);R.setScissor(x,y,w,h);R.setScissorTest(true);R.clear();R.render(s,c)};
    view(0,0,440,900,[0,1,4.2],[0,.84,0],26);view(440,0,360,900,[2.9,1.1,2.9],[0,.84,0],26);view(800,0,360,900,[-1.6,1.3,-3.8],[0,.84,0],26);
    view(1160,450,440,450,[.12,1.52,1.15],[0,1.50,0],22);view(1160,0,440,450,[.95,1.55,.62],[0,1.50,0],22)},[pose,who]);
  await p.locator('#c').screenshot({path:out});await b.close()})().catch(e=>{console.error(e);process.exit(1)});
