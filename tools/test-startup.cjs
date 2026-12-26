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
async function launch(input,failOnce=false,defaultHigh=false){
 let dropped=0,streamUpdates=0,observedProgress=[],releaseHigh,holdHigh=new Promise(r=>releaseHigh=r);
 const errors=[],frames=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>{if(!/Not implemented: (HTMLMediaElement|window.alert|window.scrollTo)/.test(e.message))errors.push(e)});
 const dom=new JSDOM(input,{url:'http://beatblobs.test/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc});
 const w=dom.window,d=w.document;if(!defaultHigh)w.localStorage.setItem('bb_settings',JSON.stringify({graphics:'low'}));const evalScript=code=>vm.runInContext(code,dom.getInternalVMContext());const originalAppend=d.head.appendChild.bind(d.head);
 w.console.warn=(...v)=>{if(/Menu render|High graphics disabled|Optional high graphics assets unavailable|Graphic cleanup|Kids High renderer unavailable|Split Kids High unavailable/.test(String(v[0])))errors.push(v[1]||v[0])};
 w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
 w.HTMLCanvasElement.prototype.getContext=function(){return canvasContext(this)};
 w.matchMedia=()=>({matches:false,addEventListener:noop,removeEventListener:noop,addListener:noop,removeListener:noop});
 w.ResizeObserver=class{observe(){}disconnect(){}};
 w.requestAnimationFrame=f=>{frames.push(f);return frames.length};w.cancelAnimationFrame=noop;
 w.requestIdleCallback=()=>0;w.cancelIdleCallback=noop;w.scrollTo=noop;
 w.fetch=async (url,options={})=>{
   const resolved=new URL(String(url),w.location.href),name=resolved.pathname.slice(1);
   const p=path.join(root,name);if(!fs.existsSync(p)||!fs.statSync(p).isFile())return {ok:false,status:404};
   const b=fs.readFileSync(p);
   if(name.startsWith('graphics/')){
     await holdHigh;
     if(failOnce===true&&dropped<2){dropped++;return {ok:false,status:503}}
     if(failOnce==='repair'&&dropped===0){dropped++;return {ok:true,status:200,headers:{get:()=> 'text/html'},text:async()=>'<html>bad cache</html>'}}
     if(dropped>0&&failOnce==='repair'&&dropped===1){assert(resolved.searchParams.has('bb-retry'));assert.equal(options.cache,'reload');dropped++}
     let off=0;
     return {ok:true,status:200,headers:{get:()=> 'application/javascript'},body:{getReader:()=>({async read(){
       observedProgress.push(d.querySelector('#graphicsLoadingBar').value);if(off>=b.length)return {done:true};const end=Math.min(b.length,off+Math.ceil(b.length/2)),value=new Uint8Array(b.subarray(off,end));off=end;streamUpdates++;return {done:false,value}
     },releaseLock(){}})}};
   }
   return {ok:true,json:async()=>JSON.parse(b),text:async()=>b.toString(),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
 };
 w.confirm=()=>{throw Error('Unexpected graphics confirmation')};w.alert=noop;
 d.head.appendChild=function(el){
  const ans=originalAppend(el);
  if(el.tagName==='SCRIPT'&&el.dataset.bbHighSource)evalScript(el.textContent);
  else if(el.tagName==='SCRIPT'&&el.src){queueMicrotask(()=>{try{evalScript(fs.readFileSync(path.join(root,new URL(el.src).pathname.slice(1)),'utf8'));el.onload?.()}catch(e){errors.push(e);el.onerror?.()}})}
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
  assert.equal(d.title,'MIDI-Beat');
  for(const id of ['nickLogo','startLogo','logoTxt'])assert.equal(d.getElementById(id).textContent,'MIDI-Beat');
  assert.match(d.querySelector('#bImp').textContent,/MIDI-Beat/);

  assert.equal(w.__bb.graphicsStatus().requested,defaultHigh?'high':'low','new profiles default to High; saved Low is retained');
  assert.equal(w.__bb.graphicsStatus().loading,defaultHigh);
  assert.equal(d.querySelector('#nickGraphicsChoice [data-graphics=low]').getAttribute('aria-pressed'),'true');
  d.querySelector('#nickLangB').click();
  assert.equal(d.querySelector('#nickGraphicsChoice [data-graphics=ultra]').textContent,'Hög (3D)');
  assert.equal(d.querySelector('#themeSeg [data-t=adult]').textContent,'Vuxen');
  assert.equal(d.querySelector('#themeSeg2 [data-t=kids]').textContent,'Barn');
  for(const id of ['midiNoteMode','wizNoteMode'])assert.match(d.getElementById(id).textContent,/Välj Note\/Keyboard-läge.*Note On.*CC/);

  assert.equal(d.querySelector('#startGraphicsB').textContent,defaultHigh?'Laddar grafik…':'Grafik: Förenklad (2D)');
  d.querySelector('#nickLangB').click();
  assert.equal(d.querySelector('#nickGraphicsChoice [data-graphics=ultra]').textContent,'High (3D)');
  assert.equal(d.querySelector('#themeSeg [data-t=adult]').textContent,'Adult');
  assert.equal(d.querySelector('#themeSeg2 [data-t=kids]').textContent,'Kids');
  for(const id of ['midiNoteMode','wizNoteMode'])assert.match(d.getElementById(id).textContent,/Select Note\/Keyboard mode.*Note On.*CC/);
  assert(d.querySelector('#midiSettings #midiNoteMode'));assert(d.querySelector('#wiz #wizNoteMode'));
  // An ordinary CC message and a zero-velocity Note On must not teach a pad.
  const midiMsg=d.querySelector('#lastMidi'),beforeMidi=midiMsg.textContent;
  const midiPacket=data=>w.__bb.onMidi({data:new w.Uint8Array(data),timeStamp:w.performance.now(),target:{id:'test'}});
  midiPacket([0xB0,36,127]);assert.equal(midiMsg.textContent,beforeMidi);
  midiPacket([0x90,36,0]);assert.equal(midiMsg.textContent,beforeMidi);
  midiPacket([0x90,36,100]);assert.match(midiMsg.textContent,/36/);

  assert.equal(d.querySelector('#startGraphicsB').textContent,defaultHigh?'Loading graphics…':'Graphics: Simplified (2D)');
  d.querySelector('#nickInput').value='StartupTest';d.querySelector('#nickOkFirst').click();assert(d.querySelector('#start.on'),'name form reaches start');
  const firstFrame=frames.find(f=>f.name==='frame');assert(firstFrame,'actual animation loop scheduled');let frameTime=w.performance.now();const drawFrame=(delta=120)=>firstFrame(frameTime=Math.max(frameTime+delta,w.performance.now()));drawFrame();assert(renders>0,'actual scene renderer was invoked');
  if(defaultHigh){
   assert(!d.querySelector('#graphicsLoading').hidden,'automatic High load has visible progress');
   releaseHigh();for(let i=0;i<30&&!w.__bb.graphicsStatus().highReady;i++)await new Promise(r=>setImmediate(r));
   assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: High (3D)');drawFrame();
   assert(w.__bb.graphicsStatus().menuHigh,'automatic High scene without clicking the toggle');
   assert(d.querySelector('#graphicsLoading').hidden);assert.deepEqual(errors.map(String),[]);return;
  }
  // jsdom does not lay out CSS. Supply measured boxes to exercise the exact
  // shipped fit routine's portrait budget, even in the non-browser smoke test.
  if(!failOnce){
    const getCSS=w.getComputedStyle,menu=d.querySelector('#menu'),panel=menu.querySelector('.mbox'),nav=d.querySelector('#menuNav'),logo=d.querySelector('#logo'),start=d.querySelector('#start');
    const before=[w.innerWidth,w.innerHeight];w.innerWidth=360;w.innerHeight=640;
    start.classList.remove('on');menu.classList.add('on');
    Object.defineProperties(menu,{clientWidth:{configurable:true,value:360},clientHeight:{configurable:true,value:640}});
    Object.defineProperties(panel,{scrollWidth:{configurable:true,value:332},scrollHeight:{configurable:true,value:510}});
    const measured=new Map();const rect=(width,height)=>({left:0,right:width,top:0,bottom:height,width,height});
    for(const el of [menu,panel,logo,nav])measured.set(el,el.getBoundingClientRect);
    menu.getBoundingClientRect=()=>rect(360,640);
    logo.getBoundingClientRect=()=>rect(332,48);
    // A panel that scrolls is as high as the limit it was given (max-height in the style sheet), otherwise as high as its content.
    panel.getBoundingClientRect=()=>rect(332*(+panel.style.zoom||1),Math.min(510,panel.dataset.scroll?parseFloat(panel.style.getPropertyValue('--scroll-h')):Infinity)*(+panel.style.zoom||1));
    w.getComputedStyle=(el,...args)=>el===menu?{paddingTop:'12px',paddingBottom:'64px',paddingLeft:'14px',paddingRight:'14px',rowGap:'10px'}:getCSS.call(w,el,...args);
    try{
      // A wrapped camera dropdown adds an entire row. Low still needs room
      // for its navigation and title even though the camera is hidden.
      for(const navHeight of [78,36]){
        nav.getBoundingClientRect=()=>rect(332,navHeight);
        evalScript('fitActiveMenu()');
        const available=640-12-64-navHeight-48-20-2;
        assert(panel.getBoundingClientRect().height<=available,'portrait fit reserves nav/title/gaps before shrinking panel');
        assert(+panel.style.zoom>0&&+panel.style.zoom<=1);
      }
    }finally{
      w.getComputedStyle=getCSS;[w.innerWidth,w.innerHeight]=before;
      for(const [el,method] of measured)el.getBoundingClientRect=method;
      delete menu.clientWidth;delete menu.clientHeight;delete panel.scrollWidth;delete panel.scrollHeight;
      panel.style.zoom='';delete panel.dataset.scroll;menu.classList.remove('on');start.classList.add('on');
    }
  }
  const change=(el,value,type='change')=>{el.value=value;el.dispatchEvent(new w.Event(type,{bubbles:true}))};
  assert.equal(d.querySelector('#stVirt').getAttribute('aria-pressed'),'true');
  assert.equal(d.querySelector('#stMidi').getAttribute('aria-pressed'),'false');
  assert(d.querySelector('#bSongGo').closest('.songPrimary'));
  for(const id of ['songTimingSeg','drumSeg'])assert(d.querySelector('#'+id).closest('#song-page-more'));
  for(const id of ['bNickSet','bBackupSet'])assert(d.querySelector('#'+id).closest('#set-page-info'));
  const resolution=d.querySelector('#resolutionSel'),getPixel=()=>w.__bb.R.getPixelRatio();
  assert.equal(resolution.value,'standard');const original=getPixel();
  change(resolution,'economy');assert(getPixel()<original);
  change(resolution,'sharp');assert(getPixel()>original);
  change(resolution,'standard');assert.equal(getPixel(),original);
  change(d.querySelector('#brightness'),'115','input');assert.match(d.querySelector('#c').style.filter,/brightness\(115%\)/);
  d.querySelector('#displayReset').click();assert.equal(d.querySelector('#c').style.filter,'none');
  // Camera selector must not expose alternate views in Low.
  const cameraButton=d.querySelector('#cameraStartB');
  assert(cameraButton.hidden);
  change(cameraButton.querySelector("select"),"4");
  assert.equal(JSON.parse(w.localStorage.getItem('bb_settings')).cameraMode,'1');
  // Kids High must work with zero downloaded Adult model scripts.
  d.querySelector('#themeSeg [data-t=kids]').click();
  d.querySelector('#startGraphicsChoice [data-graphics=ultra]').click();
  assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: High (3D)');
  drawFrame(600);
  assert(w.__bb.graphicsStatus().kidsMenu);
  assert.equal(w.__bb.graphicsStatus().adultAssets,0);
  assert.equal(w.__bb.menuScene.children.filter(o=>o.userData?.inner).length,8);
  d.querySelector('#startGraphicsB').click();
  assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: Simplified (2D)');
  assert.equal(w.__bb.graphicsStatus().kidsMenu,false);
  d.querySelector('#themeSeg [data-t=adult]').click();
  d.querySelector('#startGraphicsChoice [data-graphics=ultra]').click();
  assert(!d.querySelector('#graphicsLoading').hidden,'visible progress while High assets are delayed');
  assert.equal(d.querySelector('#startGraphicsB').textContent,'Loading graphics…');
  assert.equal(d.querySelector('#startGraphicsB').getAttribute('aria-pressed'),'false');
  assert.equal(d.querySelector('#startGraphicsChoice [data-graphics=ultra]').getAttribute('aria-busy'),'true');
  assert.equal(d.querySelector('#graphicsLoadingBar').value,0);
  assert.equal(w.__bb.graphicsStatus().highReady,false);
  releaseHigh();
  if(failOnce===true){
   for(let i=0;i<30&&d.querySelector('#startGraphicsB').textContent!=='Graphics: Simplified (2D)';i++)await new Promise(r=>setImmediate(r));
   assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: Simplified (2D)');
   assert(!d.querySelector('#graphicsNotice').hidden,'visible fallback notice');
   assert.equal(errors.length,1);errors.length=0;
   d.querySelector('#startGraphicsB').click();
  }
  for(let i=0;i<30&&d.querySelector('#startGraphicsB').textContent!=='Graphics: High (3D)';i++)await new Promise(r=>setImmediate(r));
  assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: High (3D)','all High assets loaded');assert.equal(d.querySelector('#startGraphicsChoice [data-graphics=ultra]').getAttribute('aria-pressed'),'true');
  drawFrame();assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: High (3D)','High frame did not fall back: '+errors.map(String).join('; '));
  assert(!cameraButton.hidden);assert(d.querySelector('#graphicsLoading').hidden);assert(streamUpdates>=6,'stream byte progress, two pieces for each of the three sources Ultra needs');assert.equal(evalScript('typeof DJ10_MODELS'),'undefined','older DJ not fetched');assert(observedProgress.some(n=>n>0&&n<99),'intermediate byte progress visible');assert(w.__bb.graphicsStatus().menuHigh,'actual High menu active');
  for(const id of ['cameraStartB','cameraMenuB'])assert.deepEqual([...d.querySelector('#'+id).querySelectorAll('option')].map(b=>b.value),['A','1','2','3','4','6']);
  assert.deepEqual([...d.querySelector('#cameraModeB').querySelectorAll('option')].map(b=>b.value),['A','1','2','3','4','6','5']);
  for(const mode of ['2','3','4','A','1']){
    const b=cameraButton.querySelector("select");change(b,mode);
    assert.equal(b.value,mode);
    assert.equal(JSON.parse(w.localStorage.getItem('bb_settings')).cameraMode,mode);
    drawFrame();
  }
  change(d.querySelector('#cameraModeB select'),'5'); // gameplay preference returning to the menu
  for(const id of ['cameraStartB','cameraMenuB'])assert.equal(d.querySelector('#'+id+' select').value,'1');
  assert.equal(d.querySelector('#cameraModeB select').value,'5');
  drawFrame();
  d.querySelector('#startGraphicsB').click();assert.equal(d.querySelector('#startGraphicsB').textContent,'Graphics: Simplified (2D)');
  assert(cameraButton.hidden);assert.equal(JSON.parse(w.localStorage.getItem('bb_settings')).cameraMode,'5');
  Object.assign(w.__bb.game,{on:true,paused:true,counting:false,pauseSt:12.3,pauseElapsed:12.4});
  const prefs=()=>JSON.parse(w.localStorage.getItem("bb_settings")),baseOffset=prefs().offsetMs;
  d.querySelector('#pauseSoundB').click();assert(!d.querySelector('#pauseSoundW').hidden);
  change(d.querySelector('#pauseInput'),'25','input');assert.equal(prefs().touchMs,25);
  change(d.querySelector('#pauseVideo'),'-15','input');assert.equal(prefs().videoMs,-15);
  change(d.querySelector('#pauseMusic'),'55','input');assert.equal(prefs().mix.music,.55);
  assert.equal(prefs().offsetMs,baseOffset);assert.equal(w.__bb.game.pauseSt,12.3);assert.equal(w.__bb.game.pauseElapsed,12.4);
  Object.assign(w.__bb.game,{on:false,paused:false});
  assert.match(w.localStorage.getItem('bb_profile'),/StartupTest/);
  assert.deepEqual(errors.map(String),[]);
 }finally{dom.window.close()}
}
(async()=>{
 // Reintroduce the old ordering in memory: prove the full startup test detects it.
 const bad=html.replace(/\/\/ BEGIN HIGH GRAPHICS STATE[\s\S]*?\/\/ END HIGH GRAPHICS STATE/,m=>'').replace('const highSources=',html.match(/let highAssetsReady[^\n]+/)[0]+'\nconst highSources=');
 await assert.rejects(launch(bad),/Cannot access 'highGame' before initialization/);
 await launch(html,false,true);await launch(html);await launch(html,true);await launch(html,'repair');
 console.log('PASS: whole shipped script in original order; old TDZ regression fails; profile, default High, saved Low, visible download progress, streamed assets, corrupt response recovery, fallback and retry, portrait layout budget, actual menu switch');
})().catch(err=>{console.error(err);process.exitCode=1});
