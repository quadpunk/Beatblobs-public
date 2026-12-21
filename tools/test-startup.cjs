#!/usr/bin/env node
// Run ALL the shipped scripts in document order, not excerpted functions.
// jsdom supplies the real HTML/DOM; GPU/audio/network are mocked.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm');
const {JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'../app/src/main/assets/www');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const noop=()=>{},gradient={addColorStop:noop};
const canvasContext=(canvas)=>new Proxy({canvas,
 createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
 measureText:t=>({width:String(t).length*12}),
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),
 getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h})
},{get:(o,k)=>k in o?o[k]:noop});
async function launch(input,failOnce=false){
 let dropped=false;
 const errors=[],frames=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>{if(!/Not implemented: (HTMLMediaElement|window.alert|window.scrollTo)/.test(e.message))errors.push(e)});
 const dom=new JSDOM(input,{url:'http://beatblobs.test/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc});
 const w=dom.window,d=w.document,evalScript=code=>vm.runInContext(code,dom.getInternalVMContext());const originalAppend=d.head.appendChild.bind(d.head);
 w.console.warn=(...v)=>{if(/Menu render|High graphics disabled|Optional high graphics assets unavailable|Graphic cleanup|Kids High renderer unavailable|Split Kids High unavailable/.test(String(v[0])))errors.push(v[1]||v[0])};
 w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
 w.HTMLCanvasElement.prototype.getContext=function(){return canvasContext(this)};
 w.matchMedia=()=>({matches:false,addEventListener:noop,removeEventListener:noop,addListener:noop,removeListener:noop});
 w.ResizeObserver=class{observe(){}disconnect(){}};
 w.requestAnimationFrame=f=>{frames.push(f);return frames.length};w.cancelAnimationFrame=noop;
 w.requestIdleCallback=()=>0;w.cancelIdleCallback=noop;w.scrollTo=noop;
 w.fetch=async url=>{
   const name=new URL(String(url),w.location.href).pathname.slice(1);
   const p=path.join(root,name);if(!fs.existsSync(p)||!fs.statSync(p).isFile())return {ok:false,status:404};
   const b=fs.readFileSync(p);return {ok:true,json:async()=>JSON.parse(b),text:async()=>b.toString(),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
 };
 w.confirm=()=>{throw Error('Unexpected graphics confirmation')};w.alert=noop;
 d.head.appendChild=function(el){
  const ans=originalAppend(el);
  if(el.tagName==='SCRIPT'&&el.src){queueMicrotask(()=>{if(failOnce&&!dropped&&el.src.includes('/graphics/')){dropped=true;el.onerror?.();return}try{evalScript(fs.readFileSync(path.join(root,new URL(el.src).pathname.slice(1)),'utf8'));el.onload?.()}catch(e){errors.push(e);el.onerror?.()}})}
  return ans;
 };
 let renders=0;
 try{
  for(const script of d.querySelectorAll('script')){
   if(script.type&&script.type!=='text/javascript'&&script.type!=='application/javascript')continue;
   const src=script.getAttribute('src');evalScript(src?fs.readFileSync(path.join(root,src),'utf8'):script.textContent);
   if(src==='three.min.js'){
    w.THREE.WebGLRenderer=class{
     constructor({canvas}){this.domElement=canvas;this.capabilities={isWebGL2:true};this.ratio=1;this.width=1;this.height=1;this.info={render:{calls:0,triangles:0}};this.shadowMap={}}
     setPixelRatio(n){this.ratio=n}getPixelRatio(){return this.ratio}setSize(x,y){this.width=x;this.height=y}
     getDrawingBufferSize(v){return v.set(this.width*this.ratio,this.height*this.ratio)}
     render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);renders++}
     clearDepth(){}clear(){}setRenderTarget(t){this.target=t}getRenderTarget(){return this.target}compile(){}initTexture(){}dispose(){}
    }
   }
  }
  assert.equal(typeof d.getElementById('startGraphicsB').onclick,'function','main script finished binding its UI');
  assert(d.querySelector('#nick.on'),'fresh profile opens nickname');
  assert.equal(d.querySelector('#nickGraphicsChoice [data-graphics=low]').getAttribute('aria-pressed'),'true');
  d.querySelector('#nickLangB').click();
  assert.equal(d.querySelector('#nickGraphicsChoice [data-graphics=high]').textContent,'Hög');
  assert.equal(d.querySelector('#themeSeg [data-t=adult]').textContent,'Vuxen');
  assert.equal(d.querySelector('#themeSeg2 [data-t=kids]').textContent,'Barn');
  assert.equal(d.querySelector('#startGraphicsB').textContent,'Grafik: Låg');
  d.querySelector('#nickLangB').click();
  assert.equal(d.querySelector('#nickGraphicsChoice [data-graphics=high]').textContent,'High');
  assert.equal(d.querySelector('#themeSeg [data-t=adult]').textContent,'Adult');
  assert.equal(d.querySelector('#themeSeg2 [data-t=kids]').textContent,'Kids');
  assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: Low');
  d.querySelector('#nickInput').value='StartupTest';d.querySelector('#nickOkFirst').click();assert(d.querySelector('#start.on'),'name form reaches start');
  const firstFrame=frames.find(f=>f.name==='frame');assert(firstFrame,'actual animation loop scheduled');firstFrame(w.performance.now());assert(renders>0,'actual scene renderer was invoked');
  // Camera buttons must not expose alternate views in Low.
  const cameraButton=d.querySelector('#cameraStartB');
  assert(cameraButton.hidden);
  cameraButton.querySelector('[data-camera="4"]').click();
  assert.equal(JSON.parse(w.localStorage.getItem('bb_settings')).cameraMode,'1');
  // Kids High must work with zero downloaded Adult model scripts.
  d.querySelector('#themeSeg [data-t=kids]').click();
  d.querySelector('#startGraphicsChoice [data-graphics=high]').click();
  assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: High');
  firstFrame(w.performance.now()+600);
  assert(w.__bb.graphicsStatus().kidsMenu);
  assert.equal(w.__bb.graphicsStatus().adultAssets,0);
  assert.equal(w.__bb.menuScene.children.filter(o=>o.userData?.inner).length,8);
  d.querySelector('#startGraphicsB').click();
  assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: Low');
  assert.equal(w.__bb.graphicsStatus().kidsMenu,false);
  d.querySelector('#themeSeg [data-t=adult]').click();
  d.querySelector('#startGraphicsChoice [data-graphics=high]').click();
  if(failOnce){
   for(let i=0;i<30&&d.querySelector('#startGraphicsB').textContent!=='Graphics: Low';i++)await new Promise(r=>setImmediate(r));
   assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: Low');
   assert(!d.querySelector('#graphicsNotice').hidden,'visible fallback notice');
   assert.equal(errors.length,1);errors.length=0;
   d.querySelector('#startGraphicsB').click();
  }
  for(let i=0;i<30&&d.querySelector('#startGraphicsB').textContent!=='Graphics: High';i++)await new Promise(r=>setImmediate(r));
  assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: High','all High assets loaded');assert.equal(d.querySelector('#startGraphicsChoice [data-graphics=high]').getAttribute('aria-pressed'),'true');
  firstFrame(w.performance.now()+120);assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: High','High frame did not fall back: '+errors.map(String).join('; '));
  assert(!cameraButton.hidden);
  for(const id of ['cameraStartB','cameraMenuB'])assert.deepEqual([...d.querySelector('#'+id).querySelectorAll('button')].map(b=>b.textContent),['A','1','2','3','4']);
  assert.deepEqual([...d.querySelector('#cameraModeB').querySelectorAll('button')].map(b=>b.textContent),['A','1','2','3','4','5']);
  for(const mode of ['2','3','4','A','1']){
    const b=cameraButton.querySelector('[data-camera="'+mode+'"]');b.click();
    assert.equal(b.getAttribute('aria-pressed'),'true');
    assert.equal(cameraButton.querySelectorAll('[aria-pressed="true"]').length,1);
    assert.equal(JSON.parse(w.localStorage.getItem('bb_settings')).cameraMode,mode);
    firstFrame(w.performance.now()+120);
  }
  evalScript('setCameraMode("5")'); // simulate the gameplay preference returning to the menu
  for(const id of ['cameraStartB','cameraMenuB'])assert.equal(d.querySelector('#'+id+' [aria-pressed="true"]').dataset.camera,'1');
  assert.equal(d.querySelector('#cameraModeB [aria-pressed="true"]').dataset.camera,'5');
  assert.equal(evalScript('selectedMenuCamera()'),1);
  firstFrame(w.performance.now()+120);
  d.querySelector('#startGraphicsB').click();assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: Low');
  assert(cameraButton.hidden);assert.equal(JSON.parse(w.localStorage.getItem('bb_settings')).cameraMode,'5');
  assert.match(w.localStorage.getItem('bb_profile'),/StartupTest/);
  assert.deepEqual(errors.map(String),[]);
 }finally{dom.window.close()}
}
(async()=>{
 // Reintroduce the old ordering in memory: prove the full startup test detects it.
 const bad=html.replace(/\/\/ BEGIN HIGH GRAPHICS STATE[\s\S]*?\/\/ END HIGH GRAPHICS STATE/,m=>'').replace('const highSources=',html.match(/let highAssetsReady[^\n]+/)[0]+'\nconst highSources=');
 await assert.rejects(launch(bad),/Cannot access 'highGame' before initialization/);
 await launch(html);await launch(html,true);
 console.log('PASS: whole shipped script in original order; old TDZ regression fails; profile, Low/High, visible fallback and retry, menu frame start');
})().catch(err=>{console.error(err);process.exitCode=1});
