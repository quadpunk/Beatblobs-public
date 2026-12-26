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
  assert(c.encoder?['sysex_rgb','sysex_rgb_all','sysex_color','atom'].includes(c.encoder):[144,145,146,147,148,149,150,153,159].includes(c.note_status),n+' note_status');
  if(c.sysex_prefix)assert(c.sysex_prefix[0]===0xF0&&c.sysex_prefix.slice(1).every(b=>b>=0&&b<=127),n+' LED sysex prefix');
  if(c.layout==='list')assert(c.notes.length>=8&&new Set(c.notes).size===c.notes.length,n+' notes');
  if(c.layout==='legacy')for(const v of [...c.colors,...c.dim,c.hit,c.miss,c.streak,c.off])
    assert((v&12)===12&&(v&0xC0)===0,n+' legacy velocity '+v+' must carry the Clear+Copy flags (12) and fit 16*G+R+12');
  if(c.mode_sysex_prefix)assert(c.mode_sysex_prefix[0]===0xF0&&c.mode_sysex_prefix.every(b=>b>=0&&b<=0xF0),n+' sysex prefix');
  assert.equal(p.hardware_tested,false,n+' must stay hardware_tested=false until someone tests it')}
// ---- behaviour ---------------------------------------------------------------------------------------------
const PORT={ // plausible OS names; the pad note is the first grid pad of the profile's layout
 'novation-launchpad-original':['Launchpad',0],'novation-launchpad-s':['Launchpad S',0],'novation-launchpad-mini-mk1':['Launchpad Mini',0],
 'novation-launchpad-mini-mk2':['Launchpad Mini',0],'novation-launchpad-mk2':['Launchpad MK2',11],'novation-launchpad-pro-mk1':['Launchpad Pro Standalone Port',11],
 'novation-launchpad-mini-mk3':['LPMiniMK3 MIDI',11],'novation-launchpad-x':['LPX MIDI',11],'novation-launchpad-pro-mk3':['LPProMK3 MIDI',11],'akai-apc-mini-mk2':['APC mini mk2',0],
 'ableton-push':['Ableton Push User Port',36],'ableton-push-2':['Ableton Push 2 User Port',36],'akai-apc-mini':['APC MINI',0],'akai-apc40-mk2':['APC40 mkII',0],'akai-fire':['FL STUDIO FIRE',102],'akai-mpc-studio-mk2':['MPC Studio mk2 Public',42],
 'akai-lpd8-mk2':['LPD8 mk2',36],'arturia-minilab-3':['Minilab3 MIDI',36],'arturia-beatstep':['Arturia BeatStep',36],'presonus-atom':['ATOM',36],'presonus-atom-sq':['ATM SQ',36],'novation-launchkey-mini-mk3':['Launchkey Mini MK3 DAW Port',36],'novation-launchkey-mk3':['MIDIOUT2 (LKMK3 MIDI)',36],
 'novation-launchkey-mk2':['Launchkey MK2 25 InControl',36],
 'novation-launch-control':['Launch Control',9],'novation-launch-control-xl':['Launch Control XL',41]};
// Reads the lit pad and its colour back from the bytes, written from the published protocols and not from the game's own encoder.
const LIGHT={
 'novation-launchkey-mk2':m=>m.length===3&&m[0]===0x9F&&m[1]>=36&&{note:m[1],value:m[2]},
 'akai-fire':m=>m.length===12&&m.slice(0,7).join()==='240,71,127,67,101,0,4'&&{note:m[7]+54,rgb:m.slice(8,11)},
 'akai-mpc-studio-mk2':m=>m.length===12&&m.slice(0,7).join()==='240,71,71,74,101,0,4'&&{note:[37,36,42,82,40,38,46,44,48,47,45,43,49,55,51,53][m[7]],rgb:m.slice(8,11)},
 'arturia-minilab-3':m=>m.length===14&&m.slice(0,9).join()==='240,0,32,107,127,66,2,2,22'&&{note:m[9]+32,rgb:m.slice(10,13)},
 'arturia-beatstep':m=>m.length===12&&m.slice(0,9).join()==='240,0,32,107,127,66,2,0,16'&&{note:m[9]>=0x78?m[9]-0x78+36:m[9]-0x70+44,value:m[10]},
 'presonus-atom':m=>m.length===3&&m[0]===0x90&&{note:m[1],value:m[2]},'presonus-atom-sq':m=>m.length===3&&m[0]===0x90&&{note:m[1],value:m[2]}};
const light=(id,m)=>LIGHT[id]?LIGHT[id](m)||null:m.length===3&&(m[0]&0xF0)===0x90&&m[0]<0x9F?{note:m[1],value:m[2]}:null;
function mk(devId,names,{lanes=8,ledOut,note,requireLearn=false}={}){
  let pagehideCount=0;const sent=[],ports=names.map((n,i)=>({id:'p'+i,name:n,state:'connected',send:b=>sent.push([...b])}));
  const acc={outputs:new Map(ports.map(p=>[p.id,p])),onstatechange:null},el=()=>({append(){},appendChild(x){return x},style:{}});
  const w={console,setTimeout,clearTimeout,addEventListener(name){if(name==='pagehide')pagehideCount++},document:{getElementById:()=>el(),createElement:()=>el()},navigator:{requestMIDIAccess:async()=>acc}};
  w.window=w;w.performance=performance;vm.createContext(w);for(const f of ['devices-data.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),w);
  const S={devId,led:true,ledPortManual:!!ledOut,ledOut:ledOut||ports[0].id,lang:'en'};
  w.mbDevices.init({S,requireLearn,saveS(){},scan(){},laneCount:()=>lanes,padKey:i=>'1:'+(note+i)});w.mbDevices.refresh();
  return {w,sent,acc,ports,S,pagehideCount:()=>pagehideCount};
}
const tick=()=>new Promise(r=>setTimeout(r,15)),single=on.filter(p=>p.commands.encoder!=='sysex_rgb_all'); // LPD8 mk2 sends all pads at once and has its own test below
const isOff=(c,x)=>x.rgb?x.rgb.every(v=>v===0):x.value===c.off;
(async()=>{
  for(const p of on)assert(PORT[p.device_id],'add a plausible port name for '+p.device_id+' to this test');
  for(const p of single){const [name,note]=PORT[p.device_id],pads=s=>s.map(m=>light(p.device_id,m)).filter(Boolean);
    const t=mk(p.device_id,[name],{note});await tick();const c=p.commands;
    assert.equal(pads(t.sent).length,8,p.device_id+': explicit selection must reach the pads');
    assert.equal(pads(t.sent)[0].note,note,p.device_id+' first idle pad');if(!c.encoder)assert.deepEqual(t.sent.find(m=>light(p.device_id,m)),[c.note_status,note,c.dim[0]],p.device_id+' first idle pad');
    for(const m of c.mode_on_messages||[])assert(t.sent.some(x=>x.join()===m.join()),p.device_id+' mode message');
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
    const tail=t.sent.slice(before);assert(tail.map(m=>light(p.device_id,m)).some(x=>x&&isOff(c,x)),p.device_id+' clears pads on release');
    if(c.mode_sysex_prefix)assert.deepEqual(tail.find(x=>x[0]===0xF0),[...c.mode_sysex_prefix,c.mode_off??0,0xF7],p.device_id+' restores mode on release');
    for(const m of c.mode_off_messages||[])assert.equal(tail.at(-1).join(),m.join(),p.device_id+' leaves the mode last');
  }
  // Launchkey MK2 programmer's reference: the lamps listen on channel 16 of the InControl port, never on the plain MIDI port.
  const lk=mk('novation-launchkey-mk2',['Launchkey MK2 25 MIDI','Launchkey MK2 25 InControl'],{ledOut:'p0',note:36});await tick();assert.equal(lk.sent.length,0,'Launchkey MK2 MIDI port must not get lamp messages');
  const lk2=mk('novation-launchkey-mk2',['Launchkey MK2 25 MIDI','Launchkey MK2 25 InControl'],{ledOut:'p1',note:36});await tick();assert.deepEqual(lk2.sent[0],[159,36,7],'Launchkey MK2 bottom left pad');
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
(async()=>{const EX={push:[36,45,54,63,64,73,82,91],any:[9,10,11,12,25,26,27,28],legacy:[112,113,114,115,116,117,118,119],grid:[81,72,63,54,45,36,27,18],apc:[56,49,42,35,28,21,14,7]};
 const mkw=(devId,led,keys)=>{const sent=[],port={id:'d1',name:PORT[devId][0],state:'connected',send:b=>sent.push([...b])},el=()=>({append(){},appendChild(x){return x},setAttribute(){},style:{}});
  const w={console,setTimeout,clearTimeout,addEventListener(){},document:{getElementById:el,createElement:el},navigator:{requestMIDIAccess:async()=>({outputs:new Map([['d1',port]])})}};
  w.window=w;w.performance=performance;vm.createContext(w);for(const f of ['devices-data.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),w);
  const S={devId,led,lang:'en'};w.mbDevices.init({S,saveS(){},scan(){},requireLearn:true,laneCount:()=>8,padKey:i=>keys[i]});w.mbDevices.refresh();return {w,S,sent,port}};
 const lit=(t,lane)=>{t.sent.length=0;t.w.mbLed.hit(lane);return t.sent.map(m=>light(t.S.devId,m)).find(Boolean)?.note};
 for(const p of single){const c=p.commands,id=p.device_id,keys=(c.layout==='list'?c.notes.slice(-8).reverse():EX[c.layout]).map(n=>'1:'+n),t=mkw(id,true,keys);
  await tick();await t.w.mbDevices.learnInput(t.port);t.w.mbDevices.finishLearn();await tick();
  for(let lane=0;lane<8;lane++){const note=lit(t,lane);
   if(c.default_pads)assert.equal(t.w.mbDevices.layoutSlot(1,note),lane,id+' lit pad must play the same lane');
   else assert.equal('1:'+note,keys[lane],id+' light must follow the learned pad')}
  if(c.mode_sysex_prefix&&!c.default_pads&&!c.same_notes){ // pads learned with lights off come from another device mode
   const u=mkw(id,false,keys);await tick();await u.w.mbDevices.learnInput(u.port);u.w.mbDevices.finishLearn();
   u.S.led=true;u.w.mbDevices.refresh();await tick();assert.equal(lit(u,0),undefined,id+' must not light notes learned in another mode');
   await u.w.mbDevices.learnInput(u.port);u.w.mbDevices.finishLearn();await tick();assert.equal('1:'+lit(u,0),keys[0],id+' lights again after relearning')}}
 console.log('pad/light match OK ('+on.length+' profiles)')})().catch(e=>{console.error(e.message);process.exit(1)});

(async()=>{const t=mk('akai-apc-mini-mk2',['APC mini mk2','APC mini mk2'],{note:0});await tick();const trace=[];t.ports.forEach((p,i)=>{p.id='d'+(i+1);p.send=b=>trace.push([p.id,[...b]])});t.acc.outputs=new Map(t.ports.map(p=>[p.id,p]));t.acc.inputs=new Map(t.ports.map(p=>[p.id,p]));const configs=t.ports.map(p=>({mode:'midi',maps:{midi:[0,1,2,3].map(n=>({device:p.id,note:'1:'+n}))}}));await t.w.mbLed.vsStart(configs);trace.length=0;t.w.mbLed.vsEvent(2,'hit',1);assert.deepEqual(trace,[['d2',[150,1,21]]]);t.w.mbLed.vsEvent(1,'miss',2);assert.deepEqual(trace.at(-1),['d1',[150,2,5]]);t.w.mbLed.vsStop(false);assert(trace.some(x=>x[0]==='d1'&&x[1][2]===0));assert(trace.some(x=>x[0]==='d2'&&x[1][2]===0));console.log('Versus LED isolation OK')})().catch(e=>{console.error(e);process.exit(1)});

// ---- exact bytes of the special encoders, wrong pads stay dark, and port choice ----
(async()=>{
  const t=mk('akai-lpd8-mk2',['LPD8 mk2'],{note:36});await tick();const last=()=>t.sent.at(-1);
  assert(t.sent.every(m=>m.length===56&&m.slice(0,7).join()==='240,71,127,76,6,0,48'&&m.at(-1)===247&&m.slice(1,-1).every(v=>v<128)));
  t.w.mbLed.hit(3);const rgb=i=>last().slice(7+i*6,13+i*6);assert.deepEqual(rgb(3),[0,0,0,127,0,0],'pad 4 green');assert(rgb(2).some(Boolean)&&rgb(2).join()!==rgb(3).join(),'other pads keep their glow');
  const far=mk('akai-lpd8-mk2',['LPD8 mk2'],{note:60});await tick();assert.equal(far.sent.length,0,'notes outside the factory preset are not guessed');
  const atom=mk('presonus-atom',['ATOM'],{note:36});await tick();atom.sent.length=0;atom.w.mbLed.miss(1);assert.deepEqual(atom.sent,[[145,37,127],[146,37,0],[147,37,0],[144,37,127]]);
  const lc=mk('novation-launch-control',['Launch Control'],{note:9});lc.w.mbDevices.init({S:lc.S,saveS(){},scan(){},laneCount:()=>8,padKey:i=>'9:'+(9+i)});lc.w.mbDevices.refresh();await tick();lc.w.mbLed.miss(2);assert.deepEqual(lc.sent.at(-1),[0x98,11,15],'light on the learned channel');
  const route=async(id,names,want)=>{const x=mk(id,names,{note:36}),log=[];x.ports.forEach((p,i)=>{p.id='d1'+(i?'#'+i:'');p.send=()=>log.push(i)});x.acc.outputs=new Map(x.ports.map(p=>[p.id,p]));await tick();assert.deepEqual([...new Set(log)],[want],id+' port');};
  await route('novation-launchkey-mini-mk3',['Launchkey Mini MK3 MIDI Port','Launchkey Mini MK3 DAW Port'],1);
  await route('novation-launchkey-mk3',['Launchkey MK3 49','Launchkey MK3 49 port 2'],1);
  await route('ableton-push-2',['Ableton Push 2 Live Port','Ableton Push 2 User Port'],1);
  await route('akai-mpc-studio-mk2',['MPC Studio mk2 Private','MPC Studio mk2 Public'],1);
  // lamps use the lane colours: in a four-lane game pad 3 is hi-hat (cyan), not clap (orange)
  const four=mk('akai-apc-mini-mk2',['APC mini mk2'],{lanes:4,note:0});await tick();assert.deepEqual(four.sent.map(m=>m[2]),[7,15,39,51]);
  // lights are on by default for a recognised model, and the pad guide lights the next pad
  const w=mk('auto',['Launchpad X LPX MIDI'],{note:11,requireLearn:true});w.S.led=false;w.w.mbDevices.ports(['Launchpad X LPX MIDI']);await tick();assert.equal(w.S.led,true,'on by default');assert.deepEqual(w.sent.filter(m=>m[0]===144).slice(0,8).map(m=>m[1]),[11,12,13,14,15,16,17,18],'the factory pads light up at once');
  w.w.mbDevices.prepareLearn();await tick();assert.equal(w.S.led,true);w.w.mbDevices.learnStep(0,[]);assert.deepEqual(w.sent.at(-1),[144,11,5],'pad 1 shines');
  w.w.mbDevices.learnStep(1,['1:81']);const tail=w.sent.slice(-2);assert.deepEqual(tail,[[144,81,7],[144,12,13]],'chosen pad glows, next one shines');
  w.w.mbDevices.cancelLearn();w.S.led=false;w.S.ledPref={'novation-launchpad-x':false};w.w.mbDevices.prepareLearn();await tick();assert.equal(w.S.led,false,'a player who turned the lights off is not overruled');
  console.log('midi LED encoders, ports and pad guide OK')})().catch(e=>{console.error(e);process.exit(1)});
