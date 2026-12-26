#!/usr/bin/env node
// Every dance clip of two crowd bodies, on the beat and between beats: node tools/preview-crowd.cjs out.png [neon|ibiza|metal] [first body 0-2]
'use strict';
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),www=path.resolve(__dirname,'../app/src/main/assets/www'),[,,out,venue='neon',first='0']=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}),p=await b.newPage({viewport:{width:1960,height:1240}});p.on('pageerror',e=>console.error(String(e)));
  await p.setContent('<body style="margin:0"><canvas id=c></canvas>');for(const f of ['three.min.js','ultra-dance.js','graphics/ultra-crowd-'+venue+'.js'])await p.addScriptTag({content:fs.readFileSync(path.join(www,f),'utf8')});
  await p.evaluate(([venue,first])=>{const R=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});R.setSize(1960,1240);R.setClearColor(0x4a5060);const s=new THREE.Scene();
    s.add(new THREE.HemisphereLight(0xffffff,0x665555,.8));const l=new THREE.DirectionalLight(0xffffff,.7);l.position.set(-2,3,-3);s.add(l);
    const B=BBUltraDance.bake(BBUltraCrowd[venue]),T=B.tex.image.data,N=B.clips.length;
    for(let r=0;r<4;r++){const d=B.models[first+(r>>1)],id=d.qId.array,n=id.length/4;for(let c=0;c<N;c++){const P=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)P[i*3+k]=T[((c*5+r%2)*B.total+id[i*4])*4+k];
      if(B.clips[c]!=='phone')for(let i=n-8;i<n;i++)P.fill(0,i*3,i*3+3);
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',d.color);g.setIndex(d.index);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));m.position.set(((N-1)/2-c)*1.05,(1.5-r)*2.3-.9,0);m.rotation.y=.45;s.add(m)}}
    const w=N*.525,h=w*1240/1960,c=new THREE.OrthographicCamera(-w,w,h,-h,.1,50);c.position.set(0,.1,-20);c.lookAt(0,.1,0);R.render(s,c)},[venue,+first]);
  await p.locator('#c').screenshot({path:out});await b.close()})().catch(e=>{console.error(e);process.exit(1)});
