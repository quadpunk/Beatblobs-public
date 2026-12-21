const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const script = fs.readFileSync(require('node:path').join(__dirname, '../desktop-bridge.js'), 'utf8');
async function main() {
  let sink, sent = [], fullscreen = 0, events = {}, time = 1000;
  class Channel { constructor() { sink = this; } }
  const context = {
    console, Uint8Array, Map, Set, Promise, Error, Number, Math, Array,
    performance:{now:()=>time}, navigator:{}, setInterval:()=>1, clearInterval:()=>{},
    setTimeout, clearTimeout, __TAURI__:{core:{Channel,invoke:async (name,args)=>{
      if(name==='midi_clock')return 100;
      if(name==='midi_start')args.events.onmessage({kind:'ports',ports:[
        {id:'in:1',name:'Circuit',type:'input'}, {id:'out:1',name:'Circuit',type:'output'}
      ]});
      if(name==='midi_send')sent.push(args);
      if(name==='toggle_fullscreen')fullscreen++;
    }}}, addEventListener:(name,cb)=>events[name]=cb
  };
  context.window=context;context.top=context;
  vm.runInNewContext(script,context);
  const a=await context.navigator.requestMIDIAccess({sysex:false});
  assert.equal(a.inputs.size,1); assert.equal(a.outputs.size,1);
  assert.equal(await context.navigator.requestMIDIAccess(),a);
  let midi, changes=0; a.onstatechange=()=>changes++;
  const input=a.inputs.get('in:1');
  input.onmidimessage=e=>midi=e;
  time=1010;
  sink.onmessage({kind:'message',id:'in:1',data:[0x90,36,99],at:105});
  assert.deepEqual([...midi.data],[0x90,36,99]);
  assert.equal(midi.timeStamp,1005);assert.equal(midi.target,input);
  sink.onmessage({kind:'ports',ports:[{id:'in:1',name:'Circuit',type:'input'},{id:'out:1',name:'Circuit',type:'output'}]});
  assert.equal(a.inputs.get('in:1'),input);
  a.outputs.get('out:1').send([0x90,36,1],1050);
  assert.equal(sent[0].at,150);assert.equal(sent[0].id,'out:1');
  const output=a.outputs.get('out:1');
  sink.onmessage({kind:'ports',ports:[]});
  assert.equal(input.state,'disconnected');assert.equal(a.inputs.size,0);assert.equal(changes,2);
  output.send([0x90,36,1]);assert.equal(sent.length,1);
  events.keydown({code:'F11',repeat:false,preventDefault(){}});
  assert.equal(fullscreen,1);
  await assert.rejects(context.navigator.requestMIDIAccess({sysex:true}),/SysEx/);
  const native=()=>{}, normal={navigator:{requestMIDIAccess:native}};
  normal.window=normal;
  vm.runInNewContext(script,normal);
  assert.equal(normal.navigator.requestMIDIAccess,native);
  console.log('PASS: desktop isolation, MIDI clock, note data, feedback time, hot plug, fullscreen');
}
main().catch(e=>{console.error(e);process.exit(1)});
