const fs=require('fs'),vm=require('vm'),assert=require('assert');
const www=__dirname+'/../app/src/main/assets/www/midi/';
const sent=[],port={name:'LPX MIDI',send:b=>sent.push([...b])};
const node=()=>({append(){},appendChild(c){return c},style:{}});
const ctx={window:{},setTimeout:()=>0,clearTimeout(){},addEventListener(){},document:{getElementById:()=>null,createElement:node},
  navigator:{requestMIDIAccess:async()=>({outputs:new Map([['a',port]])})}};
vm.createContext(ctx);
for(const f of ['devices-data.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),ctx);
const {mbDevices:d,mbLed:l}=ctx.window;
const id=n=>d.detect([n]).id;
assert.equal(id('LPX MIDI'),'novation-launchpad-x');
assert.equal(id('Circuit Tracks MIDI'),'novation-circuit-tracks');
assert.equal(id('Launchpad Mini'),'generic');
assert.equal(id('USB MIDI Interface'),'generic');
assert.equal(id('Akai MPC Sample MIDI'),'akai-mpc-sample');
assert.equal(id('MPC Touch'),'akai-mpc-touch');
assert.equal(id('LPD8 mk2'),'akai-lpd8-mk2');
assert.equal(id('Launch Control'),'novation-launch-control');
assert.equal(id('nanoPAD2'),'korg-nanopad2');
// ---- every device has a complete guide: short steps in both languages and a drawing ----
const db=ctx.window.MB_DEVICE_DB;
for(const x of db.devices){const g=db.guides[x.guide];assert(g,x.id+' guide');
  assert(g.steps_sv.length&&g.steps_sv.length===g.steps_en.length,x.id+' same steps in Swedish and English');
  for(const t of [...g.steps_sv,...g.steps_en,g.tip_sv||'ok ok ok ok',g.tip_en||'ok ok ok ok'])assert(t.length>8&&t.length<190,x.id+' step length: '+t);
  assert(['official','community','general'].includes(g.basis)&&['usb','power','din'].includes(g.connect),x.id);
  if(x.start_pads)assert(x.start_pads.notes.length===8&&new Set(x.start_pads.notes).size===8&&x.start_pads.channel>=1&&x.start_pads.channel<=16,x.id+' start pads');
  assert.equal(x.hardware_tested,false,x.id+' stays untested until somebody tests it');
  for(const lang of ['sv','en'])for(const lanes of [4,8]){d.init({S:{devId:x.id,lang,led:false},saveS(){},laneCount:()=>lanes});
    const steps=d.steps(x.id),svg=d.picture(x.id);assert(steps.length>=3&&steps.length<=6,x.id+' 3-6 steps');assert(steps.at(-1).includes('1–'+lanes),x.id);
    for(let i=1;i<=8;i++)assert.equal(svg.includes('>'+i+'</text>'),i<=lanes,x.id+' picture numbers pad '+i);
    assert(!/undefined|NaN|\{0\}/.test(svg+steps.join()),x.id+' '+lang)}}
// ---- detection from port names seen in published integrations ----
for(const [name,want] of Object.entries({'Launchpad X LPX MIDI In':'novation-launchpad-x','MIDIIN2 (LPX MIDI)':'novation-launchpad-x','Launchpad Mini MK3 LPMiniMK3 MI':'novation-launchpad-mini-mk3','Launchpad Pro MK3 LPProMK3 MIDI':'novation-launchpad-pro-mk3','Launchpad Pro Standalone Port':'novation-launchpad-pro-mk1',
 'LKMK3 MIDI':'novation-launchkey-mk3','Launchkey Mini MK3 MIDI Port':'novation-launchkey-mini-mk3','APC MINI':'akai-apc-mini','APC mini mk2':'akai-apc-mini-mk2','APC40 mkII':'akai-apc40-mk2','FL STUDIO FIRE':'akai-fire','Arturia BeatStep':'arturia-beatstep','Arturia BeatStep Pro':'arturia-beatstep-pro','Minilab3 MIDI':'arturia-minilab-3',
 'Ableton Push User Port':'ableton-push','Ableton Push 2 User Port':'ableton-push-2','Ableton Push 3 Live Port':'ableton-push-3','Maschine MK3 Ctrl MIDI':'native-instruments-maschine-mk3','Maschine Mikro MK3':'native-instruments-maschine-mikro-mk3','Maschine JAM - 1':'native-instruments-maschine-jam','ATM SQ':'presonus-atom-sq','ATOM':'presonus-atom',
 'Xjam':'esi-xjam','MPC One MIDI':'akai-mpc-one','MPC One+ MIDI':'akai-mpc-one-plus','MPD218':'akai-mpd218','TD-17':'roland-td-17','SPD-SX':'roland-spd-sx','SPD-SX PRO':'roland-spd-sx-pro','Elektron Digitakt II':'elektron-digitakt-ii','Impact LX49+':'nektar-impact-lx','Focusrite Saffire':'generic','FireWire 410':'generic'}))assert.equal(id(name),want,name);
{const c=n=>[...d.candidates([n])].map(x=>x.id);assert(c('Launchpad Mini').includes('novation-launchpad-mini-mk2'));assert(c('Alesis Nitro').includes('alesis-nitro-mesh'));assert.equal(c('LPX MIDI').length,0);assert.equal(c('USB MIDI Interface').length,0)}
assert.equal(id('Launchkey MK2 25 InControl'),'novation-launchkey-mk2');
// ---- facts from the manufacturers' manuals (see midi/SOURCES.md) ----
for(const [x,ch,notes] of [['novation-launchkey-mk2',10,[36,37,38,39,44,45,46,47]],['arturia-keylab-essential',10,[36,37,38,39,40,41,42,43]],['alesis-nitro-max',10,[36,38,42,48,45,43,49,51]],['roland-tr-8s',10,[36,38,43,47,50,37,39,42]]]){const s=db.devices.find(q=>q.id===x);assert(s,x);assert.equal(JSON.stringify(s.start_pads),JSON.stringify({channel:ch,notes}),x+' factory notes')}
assert.equal(db.guides[db.devices.find(q=>q.id==='roland-sp-404mk2').guide].connect,'din','SP-404MK2 sends its pads on MIDI OUT only');
// ---- pads follow the device's factory order until they are connected ----
d.init({S:{devId:'akai-lpd8-mk2',lang:'sv',led:false},saveS(){}});assert.equal(d.defaultPadSlot(10,43),7);assert.equal(d.startKey(0),'10:36');
(async()=>{
  d.init({S:{devId:'akai-mpc-sample',lang:'sv',led:false},saveS(){}});
  assert.equal(d.defaultPadSlot(10,37),0);assert.equal(d.defaultPadSlot(10,44),7);assert.equal(d.defaultPadSlot(1,37),0);
  for(let ch=1;ch<=16;ch++){assert.equal(d.defaultPadSlot(ch,37),0);assert.equal(d.defaultPadSlot(ch,127),-1)}
  assert(d.setupHelp().includes('RGB'));
  d.init({S:{devId:'auto',led:false,ledOut:'LPX MIDI'},saveS(){},padKey:i=>i===0?'1:11':null});
  assert.equal(sent.length,0,'nothing is sent before a device is found');
  d.ports(['LPX MIDI']);assert.equal(d.detect(['LPX MIDI']).id,'novation-launchpad-x');await new Promise(r=>setImmediate(r));assert.deepEqual(sent[0],[0xF0,0,0x20,0x29,2,0x0C,0x0E,1,0xF7],'lights are on by default for a known model');
  // The cases where the lights stay off until the player asks for them.
  const quiet=async(S,why,port='LPX MIDI')=>{d.init({S:{devId:'auto',led:false,...S},saveS(){},laneCount:()=>8,requireLearn:true,padKey:()=>null});await new Promise(r=>setImmediate(r));sent.length=0;d.ports([port]);await new Promise(r=>setImmediate(r));assert.equal(sent.length,0,why)};
  await quiet({ledPref:{'novation-launchpad-x':false}},'turned off by the player');
  await quiet({fb:'loud'},'sound back was chosen');
  await quiet({padOrder:['1:81'],map8:{'1:81':0}},'pads learned in another mode');
  await quiet({ledAsked:{'novation-launchpad-x':1},padsOwner:'LPX MIDI'},'turned off in an earlier version');
  await quiet({},'unknown device','USB MIDI Interface');
  // Factory pads light up at once, without connecting them one by one first.
  for(const [name,first] of [['LPX MIDI',[0x90,11,7]],['Launchkey MK2 25 InControl',[0x9F,36,7]]]){await quiet({},'unknown device','USB MIDI Interface');port.name=name;
    d.init({S:{devId:'auto',led:false},saveS(){},laneCount:()=>8,requireLearn:true,padKey:()=>null});sent.length=0;d.ports([name]);await new Promise(r=>setImmediate(r));
    assert.deepEqual(sent.find(m=>m.length===3&&m[1]===first[1]),first,name+' lights its first pad');assert.equal(new Set(sent.filter(m=>m.length===3).map(m=>m[1])).size,8,name+' lights eight pads')}
  port.name='LPX MIDI';d.init({S:{devId:'auto',led:false},saveS(){}});sent.length=0;
  d.init({S:{devId:'novation-launchpad-x',led:true,ledOut:'LPX MIDI'},saveS(){},padKey:i=>i===0?'1:11':null});
  d.refresh();await new Promise(r=>setImmediate(r));
  assert.deepEqual(sent[0],[0xF0,0,0x20,0x29,2,0x0C,0x0E,1,0xF7]);
  l.miss(0);assert.deepEqual(sent.at(-1),[0x90,11,5]);
  const settings={devId:'auto',led:false,lang:'en'};
  d.init({S:settings,saveS(){}});
  d.ports(['Circuit Rhythm']);assert(d.setupHelp().includes('Note View'));
  d.selectProfile('akai-mpc-sample');assert.equal(d.defaultPadSlot(1,37),0);
  d.ports(['Circuit Tracks']);assert.equal(settings.devId,'auto');
  d.ports([]);d.ports(['Circuit Rhythm']);assert.equal(settings.devId,'akai-mpc-sample');
  d.selectProfile('auto');assert(d.setupHelp().includes('Note View'));
  console.log('midi device tests OK');
})();

// ---- each MIDI device keeps its own learned pads and LED choice ----
{const w={console,setTimeout,clearTimeout,addEventListener(){},document:{getElementById:()=>null,createElement:()=>({append(){},style:{}})},navigator:{}};
 w.window=w;vm.createContext(w);for(const f of ['devices-data.js','devices.js'])vm.runInContext(fs.readFileSync(__dirname+'/../app/src/main/assets/www/midi/'+f,'utf8'),w);
 const S={devId:'auto',led:false,map8:{},padOrder:Array(8).fill(null)};let changed=0;
 const boot=()=>w.mbDevices.init({S,saveS(){},scan(){},laneCount:()=>8,padKey:()=>null,padsChanged:()=>changed++});
 boot();w.mbDevices.ports(['Pad A']);S.map8={'1:36':0};S.padOrder[0]='1:36';
 w.mbDevices.ports([]);w.mbDevices.ports(['Pad B']);assert.equal(Object.keys(S.map8).length,0,'new device starts empty');
 S.map8={'1:60':0};w.mbDevices.ports(['Pad B','Pad A']);assert(S.map8['1:60']===0,'adding a device keeps the pads in use');
 w.mbDevices.ports(['Pad A','Pad A port 2']);assert.equal(S.map8['1:36'],0,'first device gets its pads back');assert.equal(S.padOrder[0],'1:36');
 boot();w.mbDevices.ports(['Pad B']);assert.equal(S.map8['1:60'],0,'remembered after restart');assert(changed>=3);
 console.log('midi per-device pads OK')}
