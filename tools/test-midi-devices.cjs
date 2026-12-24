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
assert(ctx.window.MB_DEVICE_DB.devices.every(x=>x.setup_sv&&x.setup_en));
(async()=>{
  d.init({S:{devId:'akai-mpc-sample',lang:'sv',led:false},saveS(){}});
  assert.equal(d.defaultPadSlot(10,37),0);assert.equal(d.defaultPadSlot(10,44),7);assert.equal(d.defaultPadSlot(1,37),0);
  for(let ch=1;ch<=16;ch++){assert.equal(d.defaultPadSlot(ch,37),0);assert.equal(d.defaultPadSlot(ch,127),-1)}
  assert(d.setupHelp().includes('RGB'));
  d.init({S:{devId:'auto',led:false,ledOut:'LPX MIDI'},saveS(){},padKey:i=>i===0?'1:11':null});
  d.ports(['LPX MIDI']);assert.equal(d.detect(['LPX MIDI']).id,'novation-launchpad-x');assert.equal(sent.length,0,'no output without opt-in');
  d.init({S:{devId:'novation-launchpad-x',led:true,ledOut:'LPX MIDI'},saveS(){},padKey:i=>i===0?'1:11':null});
  d.refresh();await new Promise(r=>setImmediate(r));
  assert.deepEqual(sent[0],[0xF0,0,0x20,0x29,2,0x0C,0x0E,1,0xF7]);
  l.miss(0);assert.deepEqual(sent.at(-1),[0x90,11,5]);
  console.log('midi device tests OK');
})();
