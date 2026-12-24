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
function mk(devId,names,{lanes=8,ledOut,note}={}){
  let pagehideCount=0;const sent=[],ports=names.map((n,i)=>({id:'p'+i,name:n,state:'connected',send:b=>sent.push([...b])}));
  const acc={outputs:new Map(ports.map(p=>[p.id,p])),onstatechange:null},el=()=>({append(){},appendChild(x){return x},style:{}});
  const w={console,setTimeout,clearTimeout,addEventListener(name){if(name==='pagehide')pagehideCount++},document:{getElementById:()=>el(),createElement:()=>el()},navigator:{requestMIDIAccess:async()=>acc}};
  w.window=w;vm.createContext(w);for(const f of ['devices-data.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),w);
  const S={devId,led:true,ledPortManual:!!ledOut,ledOut:ledOut||ports[0].id,lang:'en'};
  w.mbDevices.init({S,saveS(){},scan(){},laneCount:()=>lanes,padKey:i=>'1:'+(note+i)});w.mbDevices.refresh();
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
  console.log('midi LED profile tests OK ('+on.length+' enabled profiles)');
})().catch(e=>{console.error(e);process.exit(1)});
