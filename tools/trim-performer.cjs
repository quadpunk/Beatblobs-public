#!/usr/bin/env node
/* Remove the triangles of an Ultra performer that nobody can ever see: skin inside the clothes, scalp under the hair, the insides of shoes and
 * collars. Nothing is guessed: the performer plays through its own movements with every triangle in its own colour, seen from all around, and
 * whatever never shows (with the neighbours of everything visible kept as a margin) is taken out together with its vertices.
 *   node tools/trim-performer.cjs neon neon-lite singer ... [--dry]     run after tools/build-performer.py */
'use strict';
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),files=process.argv.slice(2).filter(a=>!a.startsWith('--')),dry=process.argv.includes('--dry');
async function seen(browser,file,d){
  const id=file.replace('-lite',''),p=await browser.newPage({viewport:{width:64,height:64}});p.on('pageerror',e=>console.error(String(e)));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,900))});
  await p.setContent('<canvas id=c></canvas>');for(const f of ['three.min.js','ultra-neon.js','ultra-performer.js','ultra-band.js'])await p.addScriptTag({content:fs.readFileSync(path.join(www,f),'utf8')});
  await p.addScriptTag({content:fs.readFileSync(path.join(www,'graphics/ultra-performer-'+file+'.js'),'utf8')});
  return new Set(await p.evaluate(([id,dj])=>{
    const N=BBUltraNeon,P=BBUltraPerformer,all=BBUltraPerformers;let d,step;
    if(dj){d=P.create(id);const a=P.djAct(d,N.GEAR);step=(ph,t)=>a.tick(ph,.8,t,true)}
    else if(id==='percussion'){const b=BBUltraBand.percussion({kit:N.kit,theme:N.THEMES.cala});d=b.d;step=(ph,t)=>b.tick(ph,.8,t,true)}
    else{for(const k of ['singer','guitarist','bassist','drummer'])all[k]||=all[id];const b=BBUltraBand.create({kit:N.kit,screen:N.screen,theme:N.THEMES.metal,lead:id==='vocalist'?id:'singer'});d=b.players[id==='vocalist'?'singer':id];step=(ph,t)=>b.tick(ph,.8,t,true)}
    const g0=d.mesh.geometry,ix=d.mesh.userData.full.array,n=ix.length,g=new THREE.BufferGeometry(),hits=new Uint8Array(n/3);
    for(const [k,a] of Object.entries(g0.attributes)){const s=a.itemSize,o=new a.array.constructor(n*s);for(let i=0;i<n;i++)for(let j=0;j<s;j++)o[i*s+j]=a.array[ix[i]*s+j];g.setAttribute(k,new THREE.BufferAttribute(o,s,a.normalized))}
    const c=new Uint8Array(n*4);for(let i=0;i<n;i++){const v=(i/3|0)+1;c[i*4]=v&255;c[i*4+1]=v>>8&255;c[i*4+2]=v>>16;c[i*4+3]=255}g.setAttribute('triId',new THREE.BufferAttribute(c,4,true));
    const m=d.mesh.material;m.vertexShader=m.vertexShader.replace('void main(){','attribute vec4 triId;flat varying vec4 vI;void main(){vI=triId;');m.fragmentShader='flat varying vec4 vI;void main(){gl_FragColor=vI;}';m.needsUpdate=true;
    d.mesh.geometry=g;d.mesh.onBeforeRender=()=>{};let top=d.group;while(top.parent)top=top.parent;top.traverse(o=>{if((o.isMesh||o.isPoints)&&o!==d.mesh)o.visible=false});
    const W=1000,R=new THREE.WebGLRenderer({canvas:document.getElementById('c')});R.setClearColor(0,1);const t=new THREE.WebGLRenderTarget(W,W,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),px=new Uint8Array(W*W*4),px32=new Uint32Array(px.buffer),s=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,.01,30),at=new THREE.Vector3(),h=new THREE.Vector3();s.add(top);
    const FACES=[{},{smile:1,jaw:1},{frown:1,blink:1},{brow:1,jaw:.6},{grit:1},{sing:1,jaw:.7},{smirk:1},{smile:1,grit:.8}];let ph=640,time=0,views=0;const dirs=[];for(const el of [-.35,.12,.75])for(let k=0;k<8;k++)dirs.push([k*Math.PI/4+el,el]);
    for(let pose=0;pose<8;pose++){for(let k=0;k<60;k++)step(ph+=.29,time+=.1);d.express(time,FACES[pose]);for(let k=0;k<20;k++)d.express(time+=.1,FACES[pose]);
      top.updateMatrixWorld(true);d.mesh.skeleton.update();d.bones.head.getWorldPosition(h);d.bones.spine_02.getWorldPosition(at);
      dirs.forEach(([a,e],q)=>{if((q+pose)%2)return;for(const [o,r] of [[at,1.12],[h,.24],[at,.42]]){cam.left=cam.bottom=-r;cam.right=cam.top=r;cam.updateProjectionMatrix();cam.position.set(o.x+8*Math.sin(a)*Math.cos(e),o.y+(r>1?-.25:r<.3?.08:0)+8*Math.sin(e),o.z+8*Math.cos(a)*Math.cos(e));cam.lookAt(o.x,o.y+(r>1?-.25:r<.3?.08:0),o.z);
        R.setRenderTarget(t);R.clear();R.render(s,cam);R.readRenderTargetPixels(t,0,0,W,W,px);views++;for(let i=0;i<px32.length;i++){const v=px32[i]&0xffffff;if(v)hits[v-1]=1}}})}
    const out=[];hits.forEach((v,i)=>{if(v)out.push(i)});return out},[id,['neon','ibiza','metal'].includes(id)]).finally(()=>p.close()));
}
function trim(text,d,keep){
  const b=Buffer.from(d.data,'base64'),n=d.vertices,T=d.triangles,sizes=[6,3,3,1,1,4,4],F=d.face;let o=0;const cols=sizes.map(s=>{const r=b.subarray(o,o+n*s);o+=n*s;return r});
  const ix=new Uint16Array(b.buffer.slice(b.byteOffset+o,b.byteOffset+o+T*6));o+=T*6;const fid=new Uint16Array(b.buffer.slice(b.byteOffset+o,b.byteOffset+o+F.count*2));o+=F.count*2;const step=F.names.length*3,fd=b.subarray(o,o+F.count*step);
  // Vertices at the same place count as one, so the margin also crosses seams.
  const same=new Map(),spot=new Uint32Array(n);for(let i=0;i<n;i++){const k=cols[0].toString('latin1',i*6,i*6+6);if(!same.has(k))same.set(k,i);spot[i]=same.get(k)}
  let use=new Uint8Array(T);for(const t of keep)use[t]=1;const found=keep.size;
  for(let ring=0;ring<1;ring++){const near=new Uint8Array(n);for(let t=0;t<T;t++)if(use[t])for(let k=0;k<3;k++)near[spot[ix[t*3+k]]]=1;for(let t=0;t<T;t++)if(near[spot[ix[t*3]]]||near[spot[ix[t*3+1]]]||near[spot[ix[t*3+2]]])use[t]=1}
  const map=new Int32Array(n).fill(-1),old=[],tri=[];for(let t=0;t<T;t++)if(use[t])for(let k=0;k<3;k++){const v=ix[t*3+k];if(map[v]<0){map[v]=old.length;old.push(v)}tri.push(map[v])}
  const pick=(a,s)=>{const r=Buffer.alloc(old.length*s);old.forEach((v,i)=>a.copy(r,i*s,v*s,v*s+s));return r},f=[...fid.keys()].filter(i=>map[fid[i]]>=0);
  const data=Buffer.concat([...cols.map((c,i)=>pick(c,sizes[i])),Buffer.from(Uint16Array.from(tri).buffer),Buffer.from(Uint16Array.from(f,i=>map[fid[i]]).buffer),...f.map(i=>fd.subarray(i*step,i*step+step))]);
  const next={...d,vertices:old.length,triangles:tri.length/3,trimmed:T-tri.length/3+(d.trimmed||0),face:{...F,count:f.length},data:data.toString('base64')},head=text.slice(0,text.indexOf(']=')+2);
  return {next,found,text:head+JSON.stringify(next)+';\n'};
}
(async()=>{const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});try{for(const f of files){
  const file=path.join(www,'graphics/ultra-performer-'+f+'.js'),text=fs.readFileSync(file,'utf8'),d=JSON.parse(text.slice(text.indexOf(']=')+2).replace(/;\s*$/,''));if(d.trimmed&&!dry){console.log(f,'already trimmed');continue}
  const t0=Date.now(),r=trim(text,d,await seen(browser,f,d));console.log(f.padEnd(15),d.triangles,'→',r.next.triangles,'triangles ('+(100-100*r.next.triangles/d.triangles).toFixed(0)+' % never seen),',d.vertices,'→',r.next.vertices,'vertices,',(Buffer.byteLength(text)/1e6).toFixed(2),'→',(Buffer.byteLength(r.text)/1e6).toFixed(2),'MB,',((Date.now()-t0)/1000).toFixed(0)+' s');
  if(!dry)fs.writeFileSync(file,r.text)}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
