const fs=require('fs'),vm=require('vm'),assert=require('assert');
const www=__dirname+'/../app/src/main/assets/www/midi/';
let now=0;const sent=[];const port=n=>({id:n,name:n,state:'connected',send:b=>sent.push([...b])});
const MIDI='LPMiniMK3 LPMiniMK3 LM',DAW='LPMiniMK3 LPMiniMK3 DA';
const access={outputs:new Map(),inputs:new Map(),onstatechange:null};const plug=(...n)=>{access.outputs=new Map(n.map(x=>[x,port(x)]))};
const node=()=>({append(){},appendChild(c){return c},setAttribute(){},style:{}});
const ctx={window:{},performance:{now:()=>now},setTimeout:()=>0,clearTimeout(){},addEventListener(){},console,document:{getElementById:()=>null,createElement:node},navigator:{requestMIDIAccess:async()=>access}};
vm.createContext(ctx);for(const f of ['devices-data.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),ctx);
const {mbDevices:d,mbLed:l}=ctx.window,tick=()=>new Promise(r=>setImmediate(r));
const S={input:'midi',devId:'novation-launchpad-mini-mk3',led:true,map8:{'1:81':0},padOrder:Array(8).fill(null),lang:'sv'};
(async()=>{
  let gameCalls=0;access.onstatechange=()=>gameCalls++;
  d.init({S,saveS(){},laneCount:()=>4,padKey:i=>S.padOrder[i]});
  plug(MIDI,DAW);d.ports([MIDI,DAW]);await tick();
  assert(l.active(),'LED output selected');
  assert(d.saveLayout(['1:81','1:82','1:83','1:84']));
  access.onstatechange({});assert.equal(gameCalls,1,'game handler still called');
  plug();d.ports([]);await tick();assert(!l.active());
  sent.length=0;
  plug(DAW);d.ports([DAW]);await tick();
  plug(MIDI,DAW);d.ports([MIDI,DAW]);await tick();
  assert.equal(S.led,true,'LED stays on');assert.equal(S.devId,'novation-launchpad-mini-mk3');
  assert.equal(d.layoutSlot(1,81),0,'chosen top pads kept');
  assert(sent.some(b=>b[0]===0xF0&&b.at(-2)===1),'programmer mode sent again');
  l.wave(21);sent.length=0;now=200;l.hit(0);assert.equal(sent.length,0,'hit does not cut the streak');
  now=900;l.hit(0);assert.deepEqual(sent[0],[0x90,81,21]);
  const F={...S,led:true,ledInputs:{},ledLayouts:{},ledPorts:{},map8:{},ledOut:'',ledPortManual:false};
  plug();d.init({S:F,saveS(){},requireLearn:true,laneCount:()=>4,padKey:()=>null});plug(MIDI,DAW);d.ports([MIDI,DAW]);await tick();
  sent.length=0;
  await d.prepareLearn();assert(sent.some(b=>b[0]===0xF0&&b.at(-2)===1),'mode switched before first press');
  assert.equal(await d.learnInput({id:MIDI,name:MIDI}),false,'first press counts as pad 1');
  d.finishLearn();
  // Leaving the pad guide without saving also puts the lights' mapping back.
  {const top=['1:81','1:82','1:83','1:84','1:71','1:72','1:73','1:74'],low=['1:11','1:12','1:13','1:14'],copy=x=>JSON.parse(JSON.stringify(x));
  const G={...S,led:true,ledInputs:{},ledLayouts:{},ledPorts:{},map8:{},padOrder:[...top],ledOut:'',ledPortManual:false};
  const start=async()=>{plug();d.init({S:G,saveS(){},requireLearn:true,laneCount:()=>4,padKey:i=>G.padOrder[i]});plug(MIDI,DAW);d.ports([MIDI,DAW]);await tick()};
  await start();await d.prepareLearn();await d.learnInput({id:MIDI,name:MIDI});assert(d.saveLayout(top));d.finishLearn();await tick();const inputs=copy(G.ledInputs);
  await d.prepareLearn();await d.learnInput({id:MIDI,name:MIDI});assert(d.saveLayout(low,4));assert.equal(d.layoutSlot(1,11),0);
  d.cancelLearn();await tick();assert.deepEqual(top.map(k=>d.layoutSlot(1,+k.slice(2))),[0,1,2,3,4,5,6,7],'old lights are back');assert.equal(d.layoutSlot(1,11),-1);assert.deepEqual(copy(G.ledInputs),inputs);
  // The same when the last pad was already pressed.
  await d.prepareLearn();d.saveLayout(low,4);d.finishLearn();d.cancelLearn();await tick();assert.equal(d.layoutSlot(1,81),0,'back after the last pad');
  // Connecting four pads keeps pads 5-8.
  await d.prepareLearn();assert(d.saveLayout(low,4));d.finishLearn();await tick();assert.deepEqual([...low,...top.slice(4)].map(k=>d.layoutSlot(1,+k.slice(2))),[0,1,2,3,4,5,6,7],'pads 5-8 stay');
  await d.prepareLearn();assert(d.saveLayout(['1:71','1:12','1:13','1:14'],4));assert.equal(d.layoutSlot(1,71),0);assert.equal(d.layoutSlot(1,72),5,'a pad moved to 1-4 leaves its old place, the others stay');d.cancelLearn();await tick();
  // An earlier version wiped 5-8: the player's ordinary mapping brings them back.
  G.ledLayouts={'novation-launchpad-mini-mk3':[...low,null,null,null,null]};for(const k in G.ledInputs)G.ledInputs[k].led=true;await start();await d.prepareLearn();assert(d.saveLayout(low,4));assert.equal(d.layoutSlot(1,71),4,'5-8 restored');d.cancelLearn();await tick();
  // Never connected before: the factory's pads 5-8.
  G.ledLayouts={};G.padOrder=Array(8).fill(null);await start();await d.prepareLearn();assert(d.saveLayout(['1:81','1:82','1:83','1:84'],4));assert.equal(d.layoutSlot(1,81),0);assert.equal([11,12,13,14,15,16,17,18,21,22,23,24].filter(n=>d.layoutSlot(1,n)>=4).length,4);d.cancelLearn();await tick();
  // A chosen sound back is not silenced by the guide; choosing it later replaces the lights.
  G.led=false;G.fb='loud';await start();sent.length=0;await d.prepareLearn();await tick();assert.equal(G.led,false,'the guide leaves sound back alone');assert.equal(sent.length,0);d.cancelLearn();
  G.fb='off';await d.prepareLearn();await tick();assert.equal(G.led,true);d.cancelLearn();G.fb='quiet';G.led=true;assert.equal(d.soundBack(),true);assert.equal(G.led,false);G.fb='off';G.led=true;assert.equal(d.soundBack(),false);assert.equal(G.led,true);}
  console.log('midi reconnect tests OK');
})().catch(e=>{console.error(e.message);process.exit(1)});
