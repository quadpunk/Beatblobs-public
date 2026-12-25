// Guards the LED profile contract (tools/test-midi-led-profiles.cjs).
// Checks every enabled profile: data sanity, reachability with explicit selection, SysEx bytes, lane limit,
// DAW/Control port exclusion, stable reconnect, re-init after unplug, and release.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const www=__dirname+'/../app/src/main/assets/www/midi/';
const DB=JSON.parse(fs.readFileSync(www+'devices.json','utf8')),LP=JSON.parse(fs.readFileSync(www+'led-profiles.json','utf8')).profiles;
const ids=new Set(DB.devices.map(d=>d.id)),on=LP.filter(p=>p.enabled);
// ---- data sanity -------------------------------------------------------------------------------------------
assert(on.length>0);
for(const p of LP){assert(ids.has(p.device_id),'unknown device '+p.device_id);
  const dev=DB.devices.find(d=>d.id===p.device_id);assert.equal(dev.led_profile,p.device_id,'devices.json led_profile mismatch for '+p.device_id)}
for(const p of on){const c=p.commands,n=p.device_id;
  for(const k of ['colors','dim'])assert(c[k].length===8&&c[k].every(v=>Number.isInteger(v)&&v>=0&&v<=127),n+' '+k);
  for(const k of ['hit','miss','streak','off'])assert(Number.isInteger(c[k])&&c[k]>=0&&c[k]<=127,n+' '+k);
  assert([144,145,146,147,148,149,150].includes(c.note_status),n+' note_status');
  if(c.layout==='legacy')for(const v of [...c.colors,...c.dim,c.hit,c.miss,c.streak,c.off])
    assert((v&12)===12&&(v&0xC0)===0,n+' legacy velocity '+v+' must carry the Clear+Copy flags (12) and fit 16*G+R+12');
  if(c.mode_sysex_prefix)assert(c.mode_sysex_prefix[0]===0xF0&&c.mode_sysex_prefix.every(b=>b>=0&&b<=0xF0),n+' sysex prefix');
  assert.equal(p.hardware_tested,false,n+' must stay hardware_tested=false until someone tests it')}
// ---- behaviour ---------------------------------------------------------------------------------------------
const PORT={ // plausible OS names; the pad note is the first grid pad of the profile's layout
 'novation-launchpad-original':['Launchpad',0],'novation-launchpad-s':['Launchpad S',0],'novation-launchpad-mini-mk1':['Launchpad Mini',0],
 'novation-launchpad-mini-mk2':['Launchpad Mini',0],'novation-launchpad-mk2':['Launchpad MK2',11],'novation-launchpad-pro-mk1':['Launchpad Pro Standalone Port',11],
 'novation-launchpad-mini-mk3':['LPMiniMK3 MIDI',11],'novation-launchpad-x':['LPX MIDI',11],'novation-launchpad-pro-mk3':['LPProMK3 MIDI',11],'akai-apc-mini-mk2':['APC mini mk2',0]};
function mk(devId,names,{lanes=8,ledOut,note,requireLearn=false}={}){
  let pagehideCount=0;const sent=[],ports=names.map((n,i)=>({id:'p'+i,name:n,state:'connected',send:b=>sent.push([...b])}));
  const acc={outputs:new Map(ports.map(p=>[p.id,p])),onstatechange:null},el=()=>({append(){},appendChild(x){return x},style:{}});
  const w={console,setTimeout,clearTimeout,addEventListener(name){if(name==='pagehide')pagehideCount++},document:{getElementById:()=>el(),createElement:()=>el()},navigator:{requestMIDIAccess:async()=>acc}};
  w.window=w;w.performance=performance;vm.createContext(w);for(const f of ['devices-data.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),w);
  const S={devId,led:true,ledPortManual:!!ledOut,ledOut:ledOut||ports[0].id,lang:'en'};
  w.mbDevices.init({S,requireLearn,saveS(){},scan(){},laneCount:()=>lanes,padKey:i=>'1:'+(note+i)});w.mbDevices.refresh();
  return {w,sent,acc,ports,S,pagehideCount:()=>pagehideCount};
}
const tick=()=>new Promise(r=>setTimeout(r,15)),pads=s=>s.filter(m=>m.length===3);
(async()=>{
  for(const p of on){const [name,note]=PORT[p.device_id];assert(PORT[p.device_id],'add a plausible port name for '+p.device_id+' to this test');
    const t=mk(p.device_id,[name],{note});await tick();const c=p.commands;
    assert.equal(pads(t.sent).length,8,p.device_id+': explicit selection must reach the pads');
    assert.deepEqual(pads(t.sent)[0],[c.note_status,note,c.dim[0]],p.device_id+' first idle pad');
    if(c.mode_sysex_prefix)assert.deepEqual(t.sent[0],[...c.mode_sysex_prefix,c.mode_on??1,0xF7],p.device_id+' mode SysEx');
    // 4-lane game lights four pads only
    const t4=mk(p.device_id,[name],{lanes:4,note});await tick();assert.equal(pads(t4.sent).length,4,p.device_id+' lane limit');
    // stable on a no-op state change, re-initialised after unplug/replug
    const n=t.sent.length;t.acc.onstatechange();await tick();assert.equal(t.sent.length,n,p.device_id+' state change must not reset the pad');
    t.ports[0].state='disconnected';t.acc.onstatechange();await tick();const m=t.sent.length;t.ports[0].state='connected';t.acc.onstatechange();await tick();
    assert(t.sent.length>m,p.device_id+' must re-initialise after replug');
    // re-init of the module releases: LEDs cleared and the previous mode restored
    const before=t.sent.length;t.w.mbDevices.init({S:t.S,saveS(){},scan(){},laneCount:()=>8,padKey:()=>null});await tick();
    assert.equal(t.pagehideCount(),1);
    const tail=t.sent.slice(before);assert(tail.some(x=>x.length===3&&x[2]===c.off),p.device_id+' clears pads on release');
    if(c.mode_sysex_prefix)assert.deepEqual(tail.find(x=>x[0]===0xF0),[...c.mode_sysex_prefix,c.mode_off??0,0xF7],p.device_id+' restores mode on release');
  }
  const apc=mk('akai-apc-mini-mk2',['APC mini mk2','APC mini mk2 Control'],{ledOut:'p1',note:0});await tick();assert.equal(apc.sent.length,0,'APC Control port must never be used for LEDs');
  const colors=mk('akai-apc-mini-mk2',['APC mini mk2'],{note:0});await tick();
  colors.w.mbLed.hit(0);assert.deepEqual(colors.sent.at(-1),[150,0,21]);
  colors.w.mbLed.miss(0);assert.deepEqual(colors.sent.at(-1),[150,0,5]);
  colors.w.mbLed.wave(9);assert.deepEqual(colors.sent.at(-1),[150,7,9]);
  const auto=mk('auto',['Launchpad'],{note:0});auto.w.mbDevices.ports(['Launchpad']);await tick();assert.equal(auto.sent.length,0,'auto mode needs a matching model name');
  const mini=mk('novation-launchpad-mini-mk3',['Launchpad Mini MK3','Launchpad Mini MK3 port 2'],{note:36});
  mini.ports[0].id='3';mini.ports[1].id='3#1';mini.acc.outputs=new Map(mini.ports.map(p=>[p.id,p]));
  const routed=[];for(const p of mini.ports)p.send=b=>routed.push([p.id,[...b]]);
  await tick();mini.w.mbLed.hit(0);assert.deepEqual(routed.at(-1),['3#1',[144,11,21]]);
  mini.w.mbLed.hit(5);assert.deepEqual(routed.at(-1),['3#1',[144,16,21]]);
  assert.equal(mini.w.mbDevices.layoutSlot(1,36),-1);assert.equal(mini.w.mbDevices.layoutSlot(1,16),5);
  mini.w.mbDevices.saveLayout(['1:81','1:82']);mini.w.mbLed.hit(0);assert.deepEqual(routed.at(-1),['3#1',[144,81,21]]);
  assert.equal(mini.w.mbDevices.layoutSlot(1,81),0);
  const identical=mk('novation-launchpad-mini-mk3',['Launchpad Mini MK3','Launchpad Mini MK3'],{note:11,requireLearn:true});
  const trace=[];for(const p of identical.ports)p.send=b=>trace.push([p.id,[...b]]);
  await tick();assert.equal(trace.length,0);assert.equal(identical.w.mbLed.active(),false);
  assert.equal(await identical.w.mbDevices.learnInput({id:'input2',name:'Launchpad Mini MK3'}),true);
  assert.equal(trace[0][0],'p1');assert.equal(identical.w.mbLed.active(),false);
  identical.w.mbDevices.finishLearn();await tick();identical.w.mbLed.hit(0);assert.equal(trace.at(-1)[0],'p1');assert.equal(identical.w.mbLed.active(),true);
  console.log('midi LED profile tests OK ('+on.length+' enabled profiles)');
})().catch(e=>{console.error(e);process.exit(1)});

// ---- LED port check: try each output, save the confirmed one ----
(async()=>{const log=[],ports=['p0','p0#1'].map(id=>({id,name:'Launchpad Mini MK3'+(id.includes('#')?' port 2':''),state:'connected',send:b=>log.push([id,[...b]])}));
 const el=()=>({append(){},appendChild(x){return x},style:{}}),w={console,setTimeout,clearTimeout,addEventListener(){},document:{getElementById:el,createElement:el},navigator:{requestMIDIAccess:async()=>({outputs:new Map(ports.map(p=>[p.id,p]))})}};
 w.window=w;w.performance=performance;vm.createContext(w);for(const f of ['devices-data.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),w);
 const S={devId:'novation-launchpad-mini-mk3',led:true,lang:'en'};w.mbDevices.init({S,saveS(){},scan(){},requireLearn:true,laneCount:()=>8,padKey:()=>null});w.mbDevices.refresh();await tick();
 w.mbDevices.startCal();assert.equal(log.at(-1)[0],'p0#1','profile port is tried first');
 w.mbDevices.answerCal(false);assert.equal(log.at(-1)[0],'p0','then the next one');
 w.mbDevices.answerCal(true);assert.equal(S.ledPorts[S.devId].id,'p0');assert.equal(S.ledPortManual,true);
 console.log('midi LED port check OK')})().catch(e=>{console.error(e);process.exit(1)});

// ---- invariant: the pad that lights for a lane is the pad that plays that lane, for every enabled profile ----
(async()=>{const EX={legacy:[112,113,114,115,116,117,118,119],grid:[81,72,63,54,45,36,27,18],apc:[56,49,42,35,28,21,14,7]};
 const mkw=(devId,led,keys)=>{const sent=[],port={id:'d1',name:'x',state:'connected',send:b=>sent.push([...b])},el=()=>({append(){},appendChild(x){return x},setAttribute(){},style:{}});
  const w={console,setTimeout,clearTimeout,addEventListener(){},document:{getElementById:el,createElement:el},navigator:{requestMIDIAccess:async()=>({outputs:new Map([['d1',port]])})}};
  w.window=w;w.performance=performance;vm.createContext(w);for(const f of ['devices-data.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),w);
  const S={devId,led,lang:'en'};w.mbDevices.init({S,saveS(){},scan(){},requireLearn:true,laneCount:()=>8,padKey:i=>keys[i]});w.mbDevices.refresh();return {w,S,sent,port}};
 const lit=(t,lane)=>{t.sent.length=0;t.w.mbLed.hit(lane);return t.sent.find(m=>m.length===3)?.[1]};
 for(const p of on){const c=p.commands,id=p.device_id,keys=EX[c.layout].map(n=>'1:'+n),t=mkw(id,true,keys);
  await tick();await t.w.mbDevices.learnInput(t.port);t.w.mbDevices.finishLearn();await tick();
  for(let lane=0;lane<8;lane++){const note=lit(t,lane);
   if(c.default_pads)assert.equal(t.w.mbDevices.layoutSlot(1,note),lane,id+' lit pad must play the same lane');
   else assert.equal('1:'+note,keys[lane],id+' light must follow the learned pad')}
  if(c.mode_sysex_prefix&&!c.default_pads){ // pads learned with lights off come from another device mode
   const u=mkw(id,false,keys);await tick();await u.w.mbDevices.learnInput(u.port);u.w.mbDevices.finishLearn();
   u.S.led=true;u.w.mbDevices.refresh();await tick();assert.equal(lit(u,0),undefined,id+' must not light notes learned in another mode');
   await u.w.mbDevices.learnInput(u.port);u.w.mbDevices.finishLearn();await tick();assert.equal('1:'+lit(u,0),keys[0],id+' lights again after relearning')}}
 console.log('pad/light match OK ('+on.length+' profiles)')})().catch(e=>{console.error(e.message);process.exit(1)});

(async()=>{const t=mk('akai-apc-mini-mk2',['APC mini mk2','APC mini mk2'],{note:0});await tick();const trace=[];t.ports.forEach((p,i)=>{p.id='d'+(i+1);p.send=b=>trace.push([p.id,[...b]])});t.acc.outputs=new Map(t.ports.map(p=>[p.id,p]));t.acc.inputs=new Map(t.ports.map(p=>[p.id,p]));const configs=t.ports.map(p=>({mode:'midi',maps:{midi:[0,1,2,3].map(n=>({device:p.id,note:'1:'+n}))}}));await t.w.mbLed.vsStart(configs);trace.length=0;t.w.mbLed.vsEvent(2,'hit',1);assert.deepEqual(trace,[['d2',[150,1,21]]]);t.w.mbLed.vsEvent(1,'miss',2);assert.deepEqual(trace.at(-1),['d1',[150,2,5]]);t.w.mbLed.vsStop(false);assert(trace.some(x=>x[0]==='d1'&&x[1][2]===0));assert(trace.some(x=>x[0]==='d2'&&x[1][2]===0));console.log('Versus LED isolation OK')})().catch(e=>{console.error(e);process.exit(1)});
