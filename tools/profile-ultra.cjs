// Where a venue picture's cost comes from: draw calls, triangles per object, CPU time per function and relative GPU time per pass.
// Software WebGL: times only rank the parts against each other. CPU function times are real JavaScript time on this computer.
//   node tools/profile-ultra.cjs style[:act] level [detailed] [phone] [parts]   (parts: what the picture costs without each object)
'use strict';
const U=require('./ultra-page.cjs');
const [scene='neon',level='0',...flags]=process.argv.slice(2),[style,act]=scene.split(':'),kids=['club','beach','studio','space'].includes(style);
(async()=>{const app=await U.open(),phone=flags.includes('phone'),ultra=!flags.includes('detailed');
 const {p,errors}=await U.page(app,{ultra,...(kids?{theme:'kids',env:style}:{adultStyle:style,...(act?{metalAct:act}:{})})},phone?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:undefined);
 await U.play(p);await p.waitForTimeout(1500);
 const hold=setInterval(()=>p.evaluate(n=>window.__bb.setUltraLevel(n),+level).catch(()=>{}),200);await p.waitForTimeout(1500);
 if(flags.includes('parts')){const r=await p.evaluate(async()=>{const R=window.__bb.R,gl=R.getContext(),real=R.render,px=new Uint8Array(4);let res=null;
   R.render=function(s,c){real.call(R,s,c);const t=R.getRenderTarget();if(res||!t||R.info.render.calls<30||t.width<400)return;res={};
     const time=()=>{const a=performance.now();real.call(R,s,c);gl.finish();const f=gl.getParameter(gl.FRAMEBUFFER_BINDING);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,f);return performance.now()-a};
     const med=n=>{const v=Array.from({length:n},time).sort((a,b)=>a-b);return v[n>>1]},by=new Map(),mask=c.layers.mask;
     (function walk(o,path){if(!o.visible)return;const q=o.name?path+'/'+o.name:path;if((o.isMesh||o.isPoints||o.isSprite)&&(o.layers.mask&mask)){const k=q.slice(-64)+' ['+(o.material?.name||o.material?.type||'multi')+(o.material?.transparent?' transparent':'')+']';(by.get(k)||by.set(k,[]).get(k)).push(o)}for(const x of o.children)walk(x,q)})(s,'');
     time();let base=med(5);const out=[],end=performance.now()+45000;for(const [k,list] of by){if(performance.now()>end)break;base=Math.min(time(),time(),time());const m=list.map(o=>o.layers.mask);list.forEach(o=>o.layers.mask=0);const v=Math.min(time(),time(),time());list.forEach((o,i)=>o.layers.mask=m[i]);out.push([k,list.length,+(base-v).toFixed(1)])}
     res={base,again:med(3),tested:out.length+'/'+by.size,out:out.sort((a,b)=>b[2]-a[2]).slice(0,24)}};
   while(!res?.out)await new Promise(r=>setTimeout(r,100));R.render=real;return res});
   console.log(scene,'level',level,flags.join(' '),'picture',r.base.toFixed(0),'ms, again',r.again.toFixed(0),'tested',r.tested);for(const [k,n,ms] of r.out)console.log(String(ms).padStart(7),String(n).padStart(3),k);clearInterval(hold);await app.close();return}
 const cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});
 await cdp.send('Profiler.start');const f0=await p.evaluate(()=>window.__bb.R.info.render.frame);await p.waitForTimeout(6000);const {profile}=await cdp.send('Profiler.stop');
 const frames=await p.evaluate(()=>window.__bb.R.info.render.frame)-f0;
 const passes=await p.evaluate(async()=>{const R=window.__bb.R,gl=R.getContext(),real=R.render,log=[];const px=new Uint8Array(4);
  const done=()=>{gl.finish();const f=gl.getParameter(gl.FRAMEBUFFER_BINDING);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,f)};
  R.render=function(s,c){done();const t=R.getRenderTarget(),a=performance.now();real.call(R,s,c);const cpu=performance.now()-a;done();log.push([t?t.width+'x'+t.height:'screen',R.info.render.calls,R.info.render.triangles,performance.now()-a,cpu])};
  await new Promise(r=>setTimeout(r,5000));R.render=real;
  const by={};for(const [t,c,n,ms,cpu] of log){const k=t+(t==='screen'?(c>1?' lane':' copy'):c>1?' scene':' pass');const o=by[k]||=({n:0,calls:0,tris:0,ms:0,cpu:0});o.n++;o.calls+=c;o.tris+=n;o.ms+=ms;o.cpu+=cpu}
  return Object.entries(by).map(([k,o])=>({pass:k,n:o.n,calls:Math.round(o.calls/o.n),ktris:Math.round(o.tris/o.n/1000),ms:+(o.ms/o.n).toFixed(1),cpu:+(o.cpu/o.n).toFixed(1)}))});
 const parts=await p.evaluate(()=>{const g=window.__bb.gameScene,out=[];(function walk(o,path){if(!o.visible)return;const q=o.name?path+'/'+o.name:path;if((o.isMesh||o.isPoints||o.isLine)&&o.geometry){const ge=o.geometry,n=(ge.index?Math.min(ge.index.count,ge.drawRange.count):Math.min(ge.attributes.position?.count||0,ge.drawRange.count))/3*(o.isInstancedMesh?o.count:ge.instanceCount>0&&isFinite(ge.instanceCount)?ge.instanceCount:1);out.push([q.slice(-70)+' ['+(o.material?.name||o.material?.type||'multi')+']',Math.round(n)])}for(const c of o.children)walk(c,q)})(g,'');
  const by={};for(const [k,n] of out){const o=by[k]||=[0,0];o[0]++;o[1]+=n}return Object.entries(by).map(([k,v])=>[k,...v]).sort((a,b)=>b[2]-a[2]).slice(0,16)});
 clearInterval(hold);
 const self={},dt=profile.timeDeltas,id=new Map(profile.nodes.map(n=>[n.id,n]));let busy=0;profile.samples.forEach((s,i)=>{const n=id.get(s).callFrame,k=n.functionName+' '+n.url.split('/').pop()+':'+(n.lineNumber+1);if(/^\((idle|program|garbage)/.test(k)&&!/garbage/.test(k))return;busy+=dt[i];self[k]=(self[k]||0)+dt[i]});
 console.log(JSON.stringify({scene,level,flags,frames,status:await p.evaluate(()=>window.__bb.renderStats()),busyMs:Math.round(busy/1000)}));
 console.table(passes);console.table(parts);console.log(Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,v])=>(v/1000).toFixed(0).padStart(5)+' ms  '+k).join('\n'));console.log(errors);await app.close()})().catch(e=>{console.error(e);process.exit(1)});
