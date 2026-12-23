/* MIDI device profiles, setup help and LED feedback. SPDX-License-Identifier: MIT */
(()=>{
const list=window.MB_DEVICE_DB.devices,byId=new Map(list.map(d=>[d.id,d]));
// SysEx model byte. Only models checked against Novation's programmer references.
const LED={'novation-launchpad-x':0x0C,'novation-launchpad-mini-mk3':0x0D,'novation-launchpad-pro-mk3':0x0E};
const ALIAS={'novation-launchpad-x':['lpx'],'novation-launchpad-mini-mk3':['lpminimk3'],'novation-launchpad-pro-mk3':['lppromk3']};
const COLORS=[5,13,21,45,53,9,37,49],DIM=[7,15,23,47,55,11,39,51];
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function detect(names){
  let best=null,len=0,tie=false;
  for(const d of list){if(d.id==='generic')continue;
    for(const k of [norm(d.model),...(ALIAS[d.id]||[])])for(const n of names.map(norm)){
      if(!n.includes(k))continue;
      if(k.length>len){best=d;len=k.length;tie=false}else if(k.length===len&&best!==d)tie=true}}
  return best&&!tie?best:byId.get('generic');
}
let H=null,access=null,out=null,outModel=null,query='',names=[],outs=[],timers={};
const L=(sv,en)=>H.S.lang==='en'?en:sv;
const current=()=>(H.S.devId||'auto')==='auto'?detect(names):byId.get(H.S.devId)||byId.get('generic');
function help(d){
  if(LED[d.id])return L('Anslut med USB. För lampor: välj enhetens MIDI-port (inte DAW) som LED-utgång och slå på LED. Spelet sätter då padden i Programmer mode. Lär sedan in padsen på nytt.','Connect by USB. For LEDs: choose the MIDI port (not DAW) as LED output and enable LEDs. The game then switches the pad to Programmer mode. Learn the pads again afterwards.');
  if(d.id==='generic')return L(d.setup_sv,d.setup_en);
  const unsure=L('Ej verifierat mot manualen: ','Not verified against the manual: ');
  const sv=/circuit/.test(d.id)?'Öppna en vy som spelar noter och slå på MIDI-notsändning.':/elektron/.test(d.id)?'Slå på att pads/spår skickar noter via USB MIDI.':/roland-t|alesis|yamaha/.test(d.id)?'Anslut med USB (MIDI-läge) och slå på varje trumma för att lära in den.':'Välj ett läge där padsen skickar MIDI-noter (Note On), inte bara CC.';
  return unsure+L(sv,'Choose a mode where the pads send MIDI notes. Database hint: '+(d.setup_en||'-'));
}
const send=bytes=>{try{out&&out.send(bytes)}catch(e){}};
const mode=(m,on)=>send([0xF0,0,0x20,0x29,2,m,0x0E,on,0xF7]);
function pad(lane,color){const k=H.padKey(lane);if(!out||!k)return;const note=+k.split(':')[1];if(note>=11&&note<=99)send([0x90,note,color])}
const idle=()=>{for(let i=0;i<8;i++)pad(i,DIM[i])};
function flash(lane,color,ms){pad(lane,color);clearTimeout(timers[lane]);timers[lane]=setTimeout(()=>pad(lane,DIM[lane]),ms)}
function release(){for(const t of Object.values(timers))clearTimeout(t);if(out){for(let i=0;i<8;i++)pad(i,0);mode(outModel,0)}out=null}
async function connect(){
  const d=current();
  if(!H.S.led||!LED[d.id]){release();return render()}
  try{access=access||await navigator.requestMIDIAccess({sysex:true})}catch(e){H.S.led=false;H.saveS();return render(L('SysEx nekades, så lamporna är av. Spelet fungerar ändå.','SysEx was denied, so LEDs are off. The game still works.'))}
  outs=[...access.outputs.values()];
  const next=outs.find(o=>o.name===H.S.ledOut)||null;
  if(next!==out||outModel!==LED[d.id]){release();out=next;outModel=LED[d.id];if(out){mode(outModel,1);idle()}}
  render();
}
function el(tag,props,...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}
function options(sel){
  sel.textContent='';const q=norm(query),groups={};
  sel.append(el('option',{value:'auto',textContent:L('Auto-detektera','Auto detect')}),el('option',{value:'generic',textContent:'Generic'}));
  for(const d of list){if(d.id==='generic'||!norm(d.manufacturer+d.model).includes(q))continue;
    const g=groups[d.manufacturer]||(groups[d.manufacturer]=sel.appendChild(el('optgroup',{label:d.manufacturer})));
    g.append(el('option',{value:d.id,textContent:d.model+(LED[d.id]?' (LED)':'')}))}
  sel.value=H.S.devId||'auto';
}
function render(note){
  const box=document.getElementById('mbDev');if(!box)return;const d=current(),style='width:100%;margin-top:6px';
  const sel=el('select',{size:6,style,onchange:()=>{H.S.devId=sel.value;H.saveS();connect();render()}});
  const search=el('input',{type:'search',value:query,style,placeholder:L('Sök tillverkare eller modell…','Search maker or model…'),oninput:()=>{query=search.value;options(sel)}});
  search.onkeydown=e=>e.stopPropagation();
  const again=el('button',{type:'button',className:'alt',style,textContent:L('Sök efter enhet igen','Detect device again'),onclick:async()=>{
    H.S.devId='auto';query='';H.saveS();again.disabled=true;await H.scan();
    setTimeout(()=>render(names.length?undefined:L('Ingen MIDI-enhet hittades. Kontrollera USB-kabeln och tryck igen.','No MIDI device found. Check the USB cable and try again.')),600)}});
  box.textContent='';box.append(el('b',{textContent:L('MIDI-enhet','MIDI device')}),search,sel,again);options(sel);
  if((H.S.devId||'auto')==='auto')box.append(el('p',{className:'small',textContent:L('Hittad: ','Detected: ')+(d.id==='generic'?'Generic':d.manufacturer+' '+d.model)}));
  box.append(el('p',{className:'small',textContent:note||help(d)}));
  if(!LED[d.id])return;
  const cb=el('input',{type:'checkbox',checked:!!H.S.led,onchange:()=>{H.S.led=cb.checked;H.saveS();connect()}});
  box.append(el('label',{},cb,L(' LED-lampor (Beta feature)',' LED lights (Beta feature)')));
  if(!H.S.led)return;
  const os=el('select',{style,onchange:()=>{H.S.ledOut=os.value;H.saveS();connect()}},el('option',{value:'',textContent:L('Välj LED-utgång…','Choose LED output…')}),...outs.map(o=>el('option',{value:o.name,textContent:o.name})));
  os.value=H.S.ledOut||'';
  box.append(os,el('button',{type:'button',className:'alt',style,textContent:L('Testa lamporna (pad 1–8 i färg)','Test LEDs (pads 1–8 in colour)'),onclick:()=>{for(let i=0;i<8;i++)flash(i,COLORS[i],1500)}}));
}
window.mbDevices={detect,
  init(h){H=h;render();addEventListener('pagehide',release)},
  ports(n){if(!H||String(n)===String(names))return;names=n;render();if(H.S.led)connect()},
  relang(){if(H)render()},
  refresh(){if(H){if(H.S.input==='midi')H.scan();render();if(H.S.led)connect()}}};
window.mbLed={active:()=>!!out,
  hit:lane=>flash(lane,3,110),miss:lane=>flash(lane,5,220),
  wave:color=>{for(let i=0;i<8;i++)flash(i,color,260)}};
})();
