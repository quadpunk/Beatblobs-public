#!/usr/bin/env node
// TV navigation and event routing without a browser or physical controllers.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.resolve(__dirname,'../app/src/main/assets/www/tv.js'),'utf8');
function make({native=null,ua='Mozilla/5.0 Chrome/132',mode='auto'}={}){
  const mem=new Map([['bb_webTvModeV1',mode]]),w={BBTV:native,addEventListener(){}},
    ctx={window:w,navigator:{userAgent:ua,getGamepads:()=>[]},localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)},location:{reload(){}},console};
  vm.createContext(ctx);vm.runInContext(src,ctx);return {ctx,w,ui:w.BBTVUI,mem}
}
assert.equal(make().ui.enabled,false);
assert.equal(make({ua:'Mozilla/5.0 Android TV'}).ui.enabled,true);
assert.equal(make({ua:'GoogleTV',mode:'off'}).ui.enabled,false);
assert.equal(make({ua:'Mobile',mode:'on'}).ui.enabled,true);
assert.equal(make({native:{isEnabled:()=>false},mode:'on',ua:'Android TV'}).ui.enabled,false);
assert.equal(make({native:{isEnabled:()=>true}}).ui.enabled,true);
const normal=make();normal.ui.setMode('on');assert.equal(normal.mem.get('bb_webTvModeV1'),'on');
assert.equal(normal.ui.resolution(3840,2160,1),1/3);
assert.equal(normal.ui.resolution(1280,720,2),1);
const box=(x,y,w=100,h=40)=>({left:x,right:x+w,top:y,bottom:y+h,width:w,height:h});
assert.equal(normal.ui.directional(box(0,0),[box(130,100),box(140,0),box(-150,0)],'right'),1);
assert.equal(normal.ui.directional(box(0,0),[box(130,100),box(0,100)],'down'),1);
assert.equal(normal.ui.directional(box(0,0),[box(-100,0)],'right'),-1);
let now=1000,raf=[],timeouts=[],handlers={},doc,screenId='menu',learnDone=false,calCapture=false,vs=null,keys=[],vsEvents=[],pause=0,resume=0,back=0,cancels=0;
class El{
 constructor(id,tagName='BUTTON',rect=box(0,0)){
   this.id=id;this.tagName=tagName;this.rect=rect;this.children=[];this.hidden=false;this.disabled=false;this.type=tagName==='INPUT'?'number':'';
   this.events=[];this.clicked=0;this.value='0';this.min='0';this.max='10';this.step='1';
   const classes=new Set();this.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)};
 }
 append(e){this.children.push(e)} querySelectorAll(){return this.children} querySelector(s){
   if(s==='[data-tv-primary]')return this.children.find(x=>x.primary)||null;
   if(s==='#keyWizDone')return this.children.find(x=>x.id==='keyWizDone')||null;
   return null
 }
 contains(e){return this.children.includes(e)} closest(){return this.hidden?this:null}
 getBoundingClientRect(){return this.rect} focus(){doc.activeElement=this} blur(){if(doc.activeElement===this)doc.activeElement=null}
 scrollIntoView(){} click(){this.clicked++} dispatchEvent(e){this.events.push(e.type)} setAttribute(){}
}
const menu=new El('menu','DIV'),a=new El('first','BUTTON',box(0,0)),b=new El('second','BUTTON',box(130,0)),
  hidden=new El('hidden','BUTTON',box(80,0)),number=new El('number','INPUT',box(130,70));
hidden.hidden=true;a.primary=true;menu.children=[a,hidden,b,number];
const wiz=new El('keywiz','DIV'),learn=new El('tvLearnB','BUTTON',box(0,0)),save=new El('keyWizDone','BUTTON',box(0,100));learn.primary=true;wiz.children=[learn,save];
const hud=new El('hud','DIV'),pauseRoot=new El('pause','DIV');
const screens={menu,keywiz:wiz,hud,pause:pauseRoot,cal:new El('cal','DIV')};
doc={body:new El('body','BODY'),activeElement:null,hidden:false,createElement:t=>new El('',t.toUpperCase()),querySelector:()=>screens[screenId],
  querySelectorAll:()=>Object.values(screens),getElementById:id=>id==='tvLearnB'?learn:null,addEventListener:(k,fn)=>handlers[k]=fn};
function event(key){return {key,code:key,preventDefault(){},stopImmediatePropagation(){}}}
let controller;
const native={isEnabled:()=>true,getMode:()=> 'auto',controllers:()=>JSON.stringify([{index:0,name:'Controller'}]),uptimeMillis:()=>now,activateFocused(){controller.dom(event('Enter'),true)}};
const c=make({native});Object.assign(c.ctx,{document:doc,performance:{now:()=>now},getComputedStyle:()=>({visibility:'visible',display:'block',pointerEvents:'auto'}),requestAnimationFrame:fn=>{raf.push(fn);return raf.length},setTimeout:fn=>{timeouts.push(fn)},Event:class{constructor(type){this.type=type}}});
controller=c.ui.create({lang:()=> 'en',state:()=>({screen:screenId,learnDone,calCapture,versus:vs}),key:(...a)=>keys.push(a),versusInput:(...a)=>vsEvents.push(a),
 cancelVersusCapture:()=>{cancels++;vs.capture=null;return true},pause:()=>pause++,resume:()=>resume++,back:()=>back++});
const flush=()=>{const q=raf;raf=[];q.forEach(f=>f(now))};
const nativeKey=(kind,button,down=true,repeat=false,dev=0)=>{now+=10;c.w.__bbTvNative(kind,kind==='pad'?dev:-1,button,down,repeat,now)};
const tap=(kind,button)=>{nativeKey(kind,button);nativeKey(kind,button,false);flush()};
flush();assert(a.classList.contains('bb-tv-focus'));
tap('remote',15);assert(b.classList.contains('bb-tv-focus'));assert(!hidden.classList.contains('bb-tv-focus'));
tap('remote',0);assert.equal(b.clicked,1);
tap('remote',13);assert(number.classList.contains('bb-tv-focus'));
tap('remote',0);assert(number.classList.contains('bb-tv-edit'));
tap('remote',15);assert.equal(number.value,'1');assert.equal(number.events.length,0);
assert(controller.back());flush();assert.equal(number.value,'0');
tap('remote',0);tap('remote',15);tap('remote',0);assert.deepEqual(number.events,['input','change']);assert.equal(number.value,'1');
// Separate in-learning and gameplay input paths. Releases are forwarded for hold notes.
screenId='keywiz';controller.refresh();flush();controller.arm();flush();
tap('pad',2);assert.equal(keys.at(-2)[0],'Pad2');assert.equal(keys.at(-2)[1],true);assert.equal(keys.at(-1)[1],false);
learnDone=true;controller.refresh();flush();assert(!controller.isArmed());assert(save.classList.contains('bb-tv-focus'));
screenId='hud';controller.refresh();flush();keys=[];
nativeKey('pad',0);nativeKey('pad',0,true,true);nativeKey('pad',0,false);assert.equal(keys.length,2);assert.equal(keys[0][0],'Pad0');
tap('remote',14);assert.equal(keys.at(-2)[0],'ArrowLeft');
tap('pad',9);assert.equal(pause,1);
screenId='pause';controller.refresh();flush();tap('pad',9);assert.equal(resume,1);
vs={active:true,phase:'running',capture:null};screenId='song';controller.refresh();flush();
tap('pad',3);assert.equal(vsEvents[0][0],'pad');assert.equal(vsEvents[0][2],3);assert.equal(vsEvents[0][3],true);
vs={active:true,phase:'setup',capture:'gamepad'};tap('pad',9);assert.equal(cancels,1);
console.log('PASS: TV detection and override, 720p render cap, spatial focus, hidden controls, adjustment commit/cancel, learning, repeat rejection, solo/Versus routing and pause');
