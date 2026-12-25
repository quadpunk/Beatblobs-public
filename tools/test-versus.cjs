#!/usr/bin/env node
// Run without WebGL: shared-clock, input routing, state transitions and conflict guards.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.resolve(__dirname,'../app/src/main/assets/www/versus.js'),'utf8');
class Element {
  constructor(tag='DIV'){this.tagName=tag.toUpperCase();this.children=[];this.hidden=false;this.disabled=false;this.selectors=new Map();
    const flags=new Set();this.classList={add:k=>flags.add(k),remove:k=>flags.delete(k),contains:k=>flags.has(k)}}
  querySelector(k){if(!this.selectors.has(k))this.selectors.set(k,new Element());return this.selectors.get(k)}
  append(...a){this.children.push(...a)} replaceChildren(...a){this.children=a} blur(){}
}
const body=new Element('body'),events={},local=new Map(),created=[],controllers=[];
let time=10,scheduled=[],audioSources=[],hostReturn=0;
const audio={
  get currentTime(){return time},destination:{},createGain(){return {gain:{value:0},connect(){},disconnect(){}}},
  createBufferSource(){let s={playbackRate:{},connect(){},disconnect(){},start(...a){this.started=a},stop(...a){this.stopped=a}};audioSources.push(s);return s}
};
const window={addEventListener:(k,fn)=>events[k]=fn};
function player(i){return {inputs:[],prep:[],beginCount:0,paused:false,
  prepare(data,c){this.prep.push([data,c]);this.paused=false},begin(){this.beginCount++},
  input(...a){this.inputs.push(a)},suspend(){this.paused=true},resume(){this.paused=false},
  finish(){window.__bbVersus.done(i,{score:i===1?150:80,acc:50,failed:false})},dispose(){this.disposed=true}
}}
const doc={body,activeElement:null,createElement(tag){const e=new Element(tag);created.push(e);
  if(tag==='iframe'){e.contentWindow={};Object.defineProperty(e,'src',{set(url){const i=Number(new URL(url).searchParams.get('bbvs'));assert(window.__bbVersus.accept(i,e.contentWindow));const p=player(i);controllers[i-1]=p;window.__bbVersus.ready(i,p)}})}
  return e},addEventListener(){}};
const context={window,parent:window,document:doc,console,URL,URLSearchParams,location:{href:'https://test.local/index.html',search:''},navigator:{getGamepads:()=>[]},
  performance:{now:()=>time*1000},requestAnimationFrame:()=>1,cancelAnimationFrame(){},
  localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},setTimeout:(fn,ms)=>{scheduled.push(fn);return scheduled.length},clearTimeout(){}};
vm.createContext(context);vm.runInContext(src,context);const BB=window.BBVersus;
const mk=(mode,keys)=>({mode,diff:'medium',offset:0,maps:{keyboard:keys,midi:keys,gamepad:keys}});
const ks=['KeyD','KeyF','KeyJ','KeyK'];
assert.equal(BB.validate([mk('keyboard',ks),mk('keyboard',['KeyQ','KeyW','KeyE','KeyR'])]),null);
assert.equal(BB.validate([mk('keyboard',ks),mk('keyboard',['KeyQ','KeyW','KeyE','KeyD'])]).reason,'shared');
assert.equal(BB.validate([mk('keyboard',ks),mk('keyboard',['KeyQ','KeyW','KeyE','KeyE'])]).reason,'duplicate');
const midi=(device)=>[36,38,40,41].map(n=>({device,note:'1:'+n}));
assert.equal(BB.validate([mk('midi',midi('a')),mk('midi',midi('b'))]),null);
assert.equal(BB.validate([mk('midi',midi('*')),mk('midi',midi('b'))]).reason,'shared');
const gamepad=(device)=>[0,1,2,3].map(button=>({device,button}));
assert.equal(BB.validate([mk('gamepad',gamepad(0)),mk('gamepad',gamepad(1))]),null);
assert.equal(BB.validate([mk('gamepad',gamepad(0)),mk('gamepad',gamepad(0))]).reason,'shared');
assert.equal(BB.validate([mk('virtual',[]),mk('virtual',[])]),null);
const host={settings:()=>({lang:'en',input:'keyboard',diff:'medium',keyMaps:{4:ks.map(code=>({code}))}}),profile:()=>'Alice',mode:()=>'song',chartMine:()=>false,audio:()=>audio,output:()=>({}),heard:()=>time,stopMenu(){},readyAudio:async()=>true,
  song:async()=>({song:{seg:{a:0,b:20,rate:1,loops:1}},buffer:{duration:20}}),valid:()=>true,returned:()=>hostReturn++,keyboardCode:e=>e.code,validKey:()=>true,keyboardLabel:k=>k,midiDefault:()=>['1:36','1:38','1:40','1:41'],translate:k=>k};
async function run(){
 const controller=BB.create(host),root=body.children[0],find=k=>root.querySelector(k);
 controller.open(true);assert(controller.active);await find('.vsGo').onclick();assert(controller.active);await find('.vsGo').onclick();assert(!controller.active);assert.equal(audioSources.length,0);assert(local.has('bb_versusSettingsV1'));hostReturn=0;
 controller.open();assert(controller.active);find('.vsLayout').value='above';find('.vsLayout').onchange();assert.equal(local.get('bb_versusSettingsV1:layout'),'above');let cards=find('.vsCards');let guest=cards.children[1];
 // Select the guest keyboard and leave the primary's own four keys.
 guest.children[2].children[1].value='Bob';guest.children[2].children[1].oninput();
 guest.children[3].children[1].value='keyboard';guest.children[3].children[1].onchange();guest=cards.children[1];
 guest.children[4].children[1].value='easy';guest.children[4].children[1].onchange();
 await find('.vsGo').onclick();assert.equal(controllers.length,2);assert(find('.vsStage').classList.contains('vsAbove'));
 assert.equal(controllers[0].prep[0][1].playerName,'Alice');assert.equal(controllers[1].prep[0][1].playerName,'Bob');
 assert.equal(controllers[0].prep[0][1].diff,'medium');assert.equal(controllers[1].prep[0][1].diff,'easy');
 assert.equal(audioSources.length,1);assert.equal(audioSources[0].started[1],0);
 assert(Math.abs(window.__bbVersus.position()+2.6)<1e-8);
 time+=3.1;assert(Math.abs(window.__bbVersus.position()-.5)<1e-8);
 const key=(code,down)=>window.__bbVersus.key({code,preventDefault(){},stopImmediatePropagation(){}},down);
 key('KeyD',true);key('ArrowRight',true);key('ArrowRight',false);
 assert.equal(controllers[0].inputs.length,1);assert.equal(controllers[0].inputs[0][0],0);
 assert.equal(controllers[1].inputs.length,2);assert.equal(controllers[1].inputs[0][0],3);assert.equal(controllers[1].inputs[1][2],false);
 controller.pause();const frozen=window.__bbVersus.position();time+=4;assert.equal(window.__bbVersus.position(),frozen);assert(controllers.every(p=>p.paused));assert(audioSources[0].stopped);
 let actions=find('.vsOverlay').querySelector('.vsActions');await actions.children[0].onclick();assert.equal(audioSources.length,2);
 time+=3.1;scheduled.pop()();assert(controllers.every(p=>!p.paused));assert(Math.abs(window.__bbVersus.position()-frozen-.1)<1e-8);
 controller.pause();actions.children[2].onclick();assert(find('.vsOverlay').classList.contains('vsResult'));
 assert.equal(find('.vsOverlayTitle').textContent,'Alice wins!');assert.match(find('.vsOverlayStatus').textContent,/Bob/);
 await actions.children[0].onclick();await new Promise(r=>setImmediate(r));assert.equal(audioSources.length,3);assert(controllers.every(p=>p.prep.length===2));
 controller.pause();actions.children[3].onclick();assert(!controller.active);assert.equal(hostReturn,1);assert(controllers.every(p=>p.disposed));assert(root.hidden);
 const soloData=local.get('bb_versusSettingsV1');
 const tv=BB.create({...host,tvMode:true,settings:()=>({lang:'en',input:'keyboard',diff:'medium',keyMaps:{4:['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'].map(code=>({code}))}}),tvControllers:()=>[{index:0,buttons:Array.from({length:33},()=>({pressed:false}))}]});
 const rootTv=body.children[1],q=k=>rootTv.querySelector(k);
 tv.open();assert.equal(tv.tvState().phase,'setup');
 await q('.vsGo').onclick();assert.equal(tv.tvState().phase,'running');
 tv.tvInput('pad',0,2,true,time*1000);tv.tvInput('pad',0,2,false,time*1000);
 tv.tvInput('remote',-1,14,true,time*1000,'ArrowLeft');
 assert.equal(controllers[0].inputs.length,1);assert.equal(controllers[0].inputs[0][0],0);
 assert.equal(controllers[1].inputs.length,2);assert.equal(controllers[1].inputs[0][0],2);assert.equal(controllers[1].inputs[1][2],false);
 assert.equal(local.get('bb_versusSettingsV1'),soloData);assert(local.has('bb_tvVersusSettingsV1'));
 tv.pause();q('.vsOverlay').querySelector('.vsActions').children[3].onclick();
 assert(!tv.active);
 console.log('PASS: independent four-pad mappings, overlapping input rejection, one audio source, independent input routing, shared pause/resume, results, replay, cleanup and isolated TV Versus mappings');
}
run().catch(e=>{console.error(e);process.exitCode=1});
// The results screen has a Back button that returns to the Versus setup.
assert(src.includes("[tr('Tillbaka','Back'),toSetup]")&&src.includes('function toSetup(){close();open()}'),'results Back button');
