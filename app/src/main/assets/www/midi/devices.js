/* MIDI device profiles, setup help and LED feedback. SPDX-License-Identifier: MIT */
(()=>{
const list=window.MB_DEVICE_DB.devices,byId=new Map(list.map(d=>[d.id,d]));
// SysEx model byte. Only models checked against Novation's programmer references.
const LED=Object.fromEntries(window.MB_DEVICE_DB.led_profiles.filter(p=>p.enabled).map(p=>[p.device_id,p.commands]));
const ALIAS={'novation-launchpad-x':['lpx'],'novation-launchpad-mini-mk3':['lpminimk3'],'novation-launchpad-pro-mk3':['lppromk3']};
const count=()=>H.laneCount?.()===4?4:8;
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function detect(names){
  let best=null,len=0,tie=false;
  for(const d of list){if(d.id==='generic')continue;
    for(const k of [norm(d.model),...(ALIAS[d.id]||[])])for(const n of names.map(norm)){
      if(!n.includes(k))continue;
      if(k.length>len){best=d;len=k.length;tie=false}else if(k.length===len&&best!==d)tie=true}}
  return best&&!tie?best:byId.get('generic');
}
let pagehideBound=false,H=null,access=null,out=null,outModel=null,query='',names=[],outs=[],timers={},generation=0,sysexAccess=false,lit=new Set();
const L=(sv,en)=>H.S.lang==='en'?en:sv;
const portKey=()=>names.length?JSON.stringify([...names].sort()):'';
function selectProfile(id){
  if(id!=='auto'&&!byId.has(id))return;
  if(id!==H.S.devId){generation++;release();H.S.led=false;H.S.ledOut='';}
  H.S.devId=id;const key=portKey();if(key){H.S.devProfiles={...H.S.devProfiles,[key]:id}}
  H.saveS();connect();
}
const current=()=>(H.S.devId||'auto')==='auto'?detect(names):byId.get(H.S.devId)||byId.get('generic');
function help(d){
  if(d.id==='novation-launchpad-mk2')return L('Välj Session-layout och lär in padsen. LED-feedback är Beta.','Use Session layout and learn the pads. LED feedback is Beta.');
  if(d.id==='akai-apc-mini-mk2')return L('Välj huvudporten, inte Control. Grön träff, röd miss, orange streak.','Choose the main port, not Control. Green hit, red miss, orange streak.');
  if(LED[d.id]?.mode_sysex_prefix)return L('Anslut med USB. För lampor: välj enhetens MIDI-port (inte DAW) som LED-utgång och slå på LED. Spelet sätter då padden i Programmer mode. Lär sedan in padsen på nytt.','Connect by USB. For LEDs: choose the MIDI port (not DAW) as LED output and enable LEDs. The game then switches the pad to Programmer mode. Learn the pads again afterwards.');
  const hint=L(d.setup_sv,d.setup_en);
  const learn=L(' Lär in padsen en i taget.',' Learn the pads one at a time.');
  const status=d.hardware_tested?'':L(' (Ej hårdvarutestat i spelet.)',' (Not hardware-tested in the game.)');
  const port=d.id==='ableton-push-2'?L(' Välj User-porten för LED.',' Select the User port for LEDs.'):d.id.startsWith('akai-apc')?L(' Välj huvudporten.',' Select the main port.') : '';
  return hint+port+learn+status;
}
const send=bytes=>{try{out&&out.send(bytes)}catch(e){}};
const mode=(m,on)=>{if(m?.mode_sysex_prefix)send([...m.mode_sysex_prefix,on?(m.mode_on??1):(m.mode_off??0),0xF7])};
function pad(lane,color){const k=H.padKey(lane),p=outModel;if(!out||!k||!p)return;const note=+k.split(':')[1];const valid=p.layout==='legacy'?note>=0&&note<=119&&note%16<8:p.layout==='apc'?note>=0&&note<=63:p.layout==='push'?note>=36&&note<=99:note>=11&&note<=88&&note%10>=1&&note%10<=8;if(!valid)return;if(lane>=count())return;send([p.note_status,note,color]);lit.add(note)}
const idle=()=>{clear();for(let i=0;i<count();i++)pad(i,outModel?.dim[i])};
function flash(lane,color,ms){if(!out||lane>=count())return;pad(lane,color);clearTimeout(timers[lane]);timers[lane]=setTimeout(()=>pad(lane,outModel?.dim[lane]),ms)}
function clear(){for(const t of Object.values(timers))clearTimeout(t);timers={};if(out&&outModel)for(const note of lit)send([outModel.note_status,note,outModel.off]);lit.clear()}
function release(){clear();if(out)mode(outModel,0);out=null;outModel=null}
async function connect(){
  const token=++generation,d=current(),p=LED[d.id];
  if(!H.S.led||!p){release();outs=[];return render()}
  const sysex=!!p.mode_sysex_prefix;
  try{if(!access||sysex&&!sysexAccess){const a=await navigator.requestMIDIAccess({sysex});if(token!==generation)return;if(access)access.onstatechange=null;access=a;sysexAccess=sysex;access.onstatechange=()=>connect()}}catch(e){if(token!==generation)return;release();H.S.led=false;H.saveS();return render(L('MIDI-åtkomst nekades.','MIDI access denied.'))}
  if(token!==generation)return;
  const manual=(H.S.devId||'auto')!=='auto';
  outs=[...access.outputs.values()].filter(o=>o.state!=='disconnected'&&!/(daw|midiin2|midiout2|(?:^|[\s_-])control\s*$)/i.test(o.name)&&(manual||detect([o.name]).id===d.id)&&(d.id!=='ableton-push-2'||/user/i.test(o.name)));
  const next=outs.find(o=>o.id===H.S.ledOut||o.name===H.S.ledOut)||null;
  if(!next||!out||(next.id??next.name)!==(out.id??out.name)||outModel!==p){release();out=next;outModel=p;if(out){mode(p,1);idle()}}else out=next;
  render();
}

function el(tag,props,...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}
function options(sel,filter=query){
  sel.textContent='';const q=norm(filter),groups={};
  sel.append(el('option',{value:'auto',textContent:L('Auto – ','Auto – ')+detect(names).model}),el('option',{value:'generic',textContent:'Generic'}));
  for(const d of list){if(d.id==='generic'||(!norm(d.manufacturer+d.model).includes(q)&&d.id!==H.S.devId))continue;
    const g=groups[d.manufacturer]||(groups[d.manufacturer]=sel.appendChild(el('optgroup',{label:d.manufacturer})));
    g.append(el('option',{value:d.id,textContent:d.model+(LED[d.id]?' (LED)':d.input_status==='research_only'?' (Research)':'')}))}
  sel.value=H.S.devId||'auto';
}
function renderWizard(){
  const box=document.getElementById('wizProfile');if(!box)return;
  const d=current(),style='width:100%;margin-top:4px';
  const sel=el('select',{style,onchange:()=>selectProfile(sel.value)});
  sel.setAttribute?.('aria-label',L('Hårdvaruprofil','Hardware profile'));
  const search=el('input',{type:'search',style,placeholder:L('Sök tillverkare eller modell…','Search maker or model…'),oninput:()=>options(sel,search.value)});
  search.setAttribute?.('aria-label',L('Sök hårdvaruprofil','Search hardware profile'));
  search.onkeydown=e=>e.stopPropagation();
  box.textContent='';box.append(el('div',{className:'small',textContent:L('Hårdvaruprofil','Hardware profile')}),search,sel,
    el('div',{className:'small',textContent:help(d)}),
    el('div',{className:'small',textContent:LED[d.id]?L('LED-feedback (Beta) – aktiveras i MIDI-inställningar.','LED feedback (Beta) – enable in MIDI settings.'):L('Ingen verifierad LED-profil.','No verified LED profile.')}));
  options(sel,'');
}
function render(note){
  renderWizard();
  const box=document.getElementById('mbDev');if(!box)return;const d=current(),style='width:100%;margin-top:6px';
  const sel=el('select',{size:6,style,onchange:()=>{selectProfile(sel.value)}});
  const search=el('input',{type:'search',value:query,style,placeholder:L('Sök tillverkare eller modell…','Search maker or model…'),oninput:()=>{query=search.value;options(sel)}});
  search.onkeydown=e=>e.stopPropagation();
  const again=el('button',{type:'button',className:'alt',style,textContent:L('Sök efter enhet igen','Detect device again'),onclick:async()=>{
    query='';selectProfile('auto');again.disabled=true;await H.scan();
    setTimeout(()=>render(names.length?undefined:L('Ingen MIDI-enhet hittades. Kontrollera USB-kabeln och tryck igen.','No MIDI device found. Check the USB cable and try again.')),600)}});
  box.textContent='';box.append(el('b',{textContent:L('MIDI-enhet','MIDI device')}),search,sel,again);options(sel);
  if((H.S.devId||'auto')==='auto')box.append(el('p',{className:'small',textContent:L('Hittad: ','Detected: ')+(d.id==='generic'?'Generic':d.manufacturer+' '+d.model)}));
  box.append(el('p',{className:'small',textContent:help(d)}));
  if(note)box.append(el('p',{className:'small',textContent:note}));
  if(!LED[d.id])return;
  const cb=el('input',{type:'checkbox',checked:!!H.S.led,onchange:()=>{H.S.led=cb.checked;H.saveS();connect()}});
  box.append(el('label',{},cb,L(' LED-lampor (Beta feature)',' LED lights (Beta feature)')));
  if(!H.S.led)return;
  const os=el('select',{style,onchange:()=>{H.S.ledOut=os.value;H.saveS();connect()}},el('option',{value:'',textContent:L('Välj LED-utgång…','Choose LED output…')}),...outs.map(o=>el('option',{value:o.id||o.name,textContent:o.name})));
  os.value=outs.find(o=>o.id===H.S.ledOut||o.name===H.S.ledOut)?.id||H.S.ledOut||'';
  box.append(os,el('button',{type:'button',className:'alt',style,textContent:L('Testa lamporna (pad 1–8 i färg)','Test LEDs (pads 1–8 in colour)'),onclick:()=>{for(let i=0;i<count();i++)flash(i,outModel?.colors[i],1500)}}));
}
window.mbDevices={detect,
  selectProfile,renderWizard,
  setupHelp:()=>H?help(current()):'',
  defaultPadSlot:(ch,note)=>{if(!H||current().id!=='akai-mpc-sample')return null;return current().internal_surface.pad_notes.indexOf(note)},
  init(h){generation++;release();if(access)access.onstatechange=null;access=null;H=h;names=[];render();if(!pagehideBound){addEventListener('pagehide',release);pagehideBound=true}},
  ports(n){if(!H||String(n)===String(names))return;const old=portKey();names=n;const key=portKey();
    if(key&&key!==old){const saved=H.S.devProfiles?.[key];
      if(saved||old||Object.keys(H.S.devProfiles||{}).length){const next=saved||'auto';if(next!==H.S.devId){generation++;release();H.S.led=false;H.S.ledOut='';}H.S.devId=next;H.saveS()}
      else if(H.S.devId&&H.S.devId!=='auto'){H.S.devProfiles={[key]:H.S.devId};H.saveS()}}
    render();if(H.S.led)connect()},
  relang(){if(H)render()},
  refresh(){if(H){if(H.S.input==='midi')H.scan();render();if(H.S.led)connect()}}};
window.mbLed={active:()=>!!out,clear,idle,
  hit:lane=>flash(lane,outModel?.hit,110),miss:lane=>flash(lane,outModel?.miss,220),
  wave:color=>{for(let i=0;i<count();i++)flash(i,color===5?outModel?.miss:outModel?.streak,260)}};
})();
