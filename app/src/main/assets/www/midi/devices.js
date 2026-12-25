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
// Learned pads and the LED choice belong to one physical device. A second device plugged in next to it changes nothing.
const family=n=>{const d=detect([n]);return d.id!=='generic'?d.id:String(n).replace(/ port \d+$/i,'')};
function swapPads(list){
  const devs=[...new Set(list.map(n=>String(n).replace(/ port \d+$/i,'')))].sort(),owner=H.S.padsOwner;
  if(!devs.length||devs.includes(owner)||owner&&devs.some(n=>family(n)===family(owner)))return;
  const saved=H.S.devPads||{},next=devs.find(n=>saved[n])||devs[0];
  if(owner){
    H.S.devPads={...saved,[owner]:{map8:H.S.map8,padOrder:H.S.padOrder,led:!!H.S.led,manual:!!H.S.ledPortManual}};
    const s=H.S.devPads[next]||{};
    H.S.map8={...s.map8};H.S.padOrder=s.padOrder?[...s.padOrder]:Array(8).fill(null);
    generation++;release();probe=null;H.S.led=!!s.led;H.S.ledOut='';H.S.ledPortManual=!!s.manual;
  }
  H.S.padsOwner=next;H.saveS();H.padsChanged?.();
}
function selectProfile(id){
  if(id!=='auto'&&!byId.has(id))return;
  if(id!==H.S.devId){generation++;release();H.S.led=false;H.S.ledOut='';H.S.ledPortManual=false;}
  H.S.devId=id;const key=portKey();if(key){H.S.devProfiles={...H.S.devProfiles,[key]:id}}
  H.saveS();connect();
}
const current=()=>(H.S.devId||'auto')==='auto'?detect(names):byId.get(H.S.devId)||byId.get('generic');
function help(d){
  if(d.id==='novation-launchpad-mk2')return L('Välj Session-layout och lär in padsen. LED-feedback är Beta.','Use Session layout and learn the pads. LED feedback is Beta.');
  if(d.id==='akai-apc-mini-mk2')return L('Välj huvudporten, inte Control. Grön träff, röd miss, orange streak.','Choose the main port, not Control. Green hit, red miss, orange streak.');
  if(LED[d.id]?.default_pads)return L('Slå på lamporna, så tänds nedersta raden. Vill du använda andra knappar lär du in dem efteråt. Lyser fel knappar, tryck på Hjälp mig med lamporna.','Turn the lights on and the bottom row lights up. To use other pads, learn them afterwards. If the wrong pads light up, press Help me with the lights.');
  if(LED[d.id]?.mode_sysex_prefix)return L('Anslut med USB. För lampor: välj enhetens MIDI-port (inte DAW) som LED-utgång och slå på LED. Spelet sätter då padden i Programmer mode. Lär sedan in padsen på nytt.','Connect by USB. For LEDs: choose the MIDI port (not DAW) as LED output and enable LEDs. The game then switches the pad to Programmer mode. Learn the pads again afterwards.');
  const hint=L(d.setup_sv,d.setup_en);
  const learn=L(' Lär in padsen en i taget.',' Learn the pads one at a time.');
  const status=d.hardware_tested?'':L(' (Ej hårdvarutestat i spelet.)',' (Not hardware-tested in the game.)');
  const port=d.id==='ableton-push-2'?L(' Välj User-porten för LED.',' Select the User port for LEDs.'):d.id.startsWith('akai-apc')?L(' Välj huvudporten.',' Select the main port.') : '';
  return hint+port+learn+status;
}
let sendError='', probe=null, cal=null, calMsg='';
// LED port check. MIDI cannot report whether a lamp lit, so each output is tried and the user confirms.
function calNote(p,i){const k=H.S.ledLayouts?.[deviceKey()]?.[i]||(p.default_pads?null:H.padKey(i));return k?+k.split(':')[1]:p.default_pads?p.default_pads[i]:p.layout==='legacy'?112+i:p.layout==='apc'?i:11+i}
function calShow(on){const o=cal.list[cal.i],p=cal.p;try{if(on)mode2(o,p,1);for(let i=0;i<8;i++)o.send([p.note_status,calNote(p,i),on?p.colors[i]:p.off]);if(!on)mode2(o,p,0)}catch(e){sendError=String(e);calMsg=sendError;return false}return true}
const mode2=(o,m,on)=>{if(m.mode_sysex_prefix)o.send([...m.mode_sysex_prefix,on?(m.mode_on??1):(m.mode_off??0),0xF7])};
function stopCal(){if(cal){calShow(false);cal=null}}
function startCal(){const d=current(),p=LED[d.id];if(!p||!access)return;
  const all=[...access.outputs.values()].filter(o=>o.state!=='disconnected'),m=all.filter(o=>detect([o.name]).id===d.id);
  const list=outs.filter(o=>!probe?.id||!/^d\d+/.test(probe.id)||String(o.id).split('#')[0]===probe.id.split('#')[0]);
  const rank=o=>/daw|control|\bdin\b/i.test(o.name+' '+(o.label||''))?2:+(String(o.id).split('#')[1]||0)===(p.led_port_index??0)?0:1;
  if(!list.length){calMsg=L('Spelet hittar ingen padda. Kontrollera USB-kabeln.','No controller found. Check the USB cable.');return render()}
  generation++;release();calMsg='';sendError='';cal={p,id:d.id,i:0,list:[...list].sort((a,b)=>rank(a)-rank(b))};calShow(true);render()}
function answerCal(yes){if(!cal)return;const o=cal.list[cal.i],id=cal.id;const failed=sendError;calShow(false);
  if(yes&&(failed||sendError)){calMsg=failed||sendError;return render()}
  if(yes){H.S.ledOut=o.id;H.S.ledPortManual=true;H.S.ledPorts={...H.S.ledPorts,[deviceKey()]:{id:o.id,name:o.name}};H.saveS();cal=null;calMsg=L('Klart! Spelet kommer ihåg det här.','Done! The game will remember this.');return connect()}
  if(++cal.i<cal.list.length){sendError='';calShow(true);return render()}
  cal=null;calMsg=L('Vi hittade inte rätt. Dra ur USB-kabeln, sätt i den igen och försök en gång till. Kontrollera också att rätt modell är vald.','That did not work. Unplug the USB cable, plug it in again and retry. Also check that the right model is selected.');connect()}
const deviceKey=()=>{const id=probe?.id||H.S.ledInputs?.[current().id]?.id;return id?current().id+'@'+id:current().id};
const learned=()=>H.S.ledInputs?.[deviceKey()]||H.S.ledInputs?.[current().id];
const portLabel=o=>o.name+(o.label?' ['+o.label+']':'')+(outs.filter(x=>x.name===o.name).length>1?' – Port '+(outs.indexOf(o)+1):'');
// A profile that switches the pad's mode renumbers the pads, so notes learned with lights off do not count there.
const modeSafe=l=>{const p=LED[current().id];return !p?.mode_sysex_prefix||!!p.default_pads||!!l?.led};
const ready=()=>!H.requireLearn||!!learned()?.complete&&modeSafe(learned());

const send=bytes=>{try{if(!out)return false;out.send(bytes);return true}catch(e){sendError=String(e);if(!releasing)scheduleRecovery();return false}};
const mode=(m,on)=>{if(m?.mode_sysex_prefix)send([...m.mode_sysex_prefix,on?(m.mode_on??1):(m.mode_off??0),0xF7])};
const layoutKeys=()=>out&&outModel?.default_pads?(H.S.ledLayouts?.[deviceKey()]||H.S.ledLayouts?.[current().id]||outModel.default_pads.map(n=>'1:'+n)):null;
function pad(lane,color){const p=outModel,k=layoutKeys()?.[lane]||(p?.default_pads?null:H.padKey(lane));if(!out||!k||!p)return;const note=+k.split(':')[1];const valid=p.layout==='legacy'?note>=0&&note<=119&&note%16<8:p.layout==='apc'?note>=0&&note<=63:p.layout==='push'?note>=36&&note<=99:note>=11&&note<=88&&note%10>=1&&note%10<=8;if(!valid)return;if(lane>=count())return;send([p.note_status,note,color]);lit.add(note)}
const idle=()=>{if(!ready())return;clear();for(let i=0;i<count();i++)pad(i,outModel?.dim[i])};
function flash(lane,color,ms){if(!out||!ready()||lane>=count())return;pad(lane,color);clearTimeout(timers[lane]);timers[lane]=setTimeout(()=>pad(lane,outModel?.dim[lane]),ms)}
let waveTimers=[],waveNotes=new Set(),waveUntil=0;
function stopWave(){waveUntil=0;for(const t of waveTimers)clearTimeout(t);waveTimers=[];if(out&&outModel)for(const n of waveNotes)send([outModel.note_status,n,outModel.off]);waveNotes.clear()}
function clear(){stopWave();for(const t of Object.values(timers))clearTimeout(t);timers={};if(out&&outModel)for(const note of lit)send([outModel.note_status,note,outModel.off]);lit.clear()}
let releasing=false;
function release(){releasing=true;cancelRecovery();try{stopCal();clear();if(out)mode(outModel,0);out=null;outModel=null}finally{releasing=false}}
let watched=null,learning=false;
function watch(){const a=access,prev=a.onstatechange,handler=e=>{prev?.(e);if(out?.state==='disconnected'){out=null;outModel=null;lit.clear()}connect()};a.onstatechange=handler;watched={a,prev,handler}}
function unwatch(){if(watched&&watched.a.onstatechange===watched.handler)watched.a.onstatechange=watched.prev;watched=null}
// A pad that was just plugged in or switched mode may drop the first messages, so set it up once more.
let settle=[],retries=0,recovery=null;
function cancelRecovery(){settle.forEach(clearTimeout);settle=[];clearTimeout(recovery);recovery=null}
function scheduleRecovery(){if(recovery!==null||!H?.S.led||vsActive||cal||retries>=8)return;recovery=setTimeout(()=>{recovery=null;if(!H.S.led||vsActive||cal)return;if(performance.now()<waveUntil){scheduleRecovery();return}retries++;if(out){sendError='';mode(outModel,1);idle();if(!sendError){retries=0;return}}scheduleRecovery();if(!out)connect()},800)}
function reassertSingle(){if(!H?.S.led||vsActive||cal)return;if(performance.now()<waveUntil){scheduleRecovery();return}if(!out)return connect();sendError='';mode(outModel,1);idle();if(sendError)scheduleRecovery()}
function resync(){settle.forEach(clearTimeout);settle=[300,1500,4000,8000].map(ms=>setTimeout(reassertSingle,ms))}
async function connect(){
  if(vsActive)return;
  if(cal&&H.S.led&&current().id===cal.id)return;
  const token=++generation,d=current(),p=LED[d.id];
  if(!H.S.led||!p){retries=0;release();outs=[];return render()}
  const sysex=!!p.mode_sysex_prefix;
  try{if(!access||sysex&&!sysexAccess){const a=await navigator.requestMIDIAccess({sysex});if(token!==generation)return;unwatch();access=a;sysexAccess=sysex;watch()}}catch(e){if(token!==generation)return;release();H.S.led=false;H.saveS();return render(L('MIDI-åtkomst nekades.','MIDI access denied.'))}
  if(token!==generation)return;
  const manual=(H.S.devId||'auto')!=='auto';
  const all=[...access.outputs.values()].filter(o=>o.state!=='disconnected');
  const matching=all.filter(o=>detect([o.name]).id===d.id);
  outs=(matching.length?matching:manual?all:[]).filter(o=>!/(daw|(?:^|[\s_-])control\s*$|\bdin\b)/i.test(o.name+' '+(o.label||''))&&(d.id!=='ableton-push-2'||/user/i.test(o.name)));
  const portIndex=o=>{const m=String(o.id).match(/#(\d+)$/);if(m)return +m[1];const n=o.name.match(/(?:port\s*|midiout)(\d+)/i);return n?+n[1]-1:null};
  const input=probe||learned();
  const sameDevice=input?.id&&/^d\d+(?:#\d+)?$/.test(input.id)?outs.filter(o=>String(o.id).split('#')[0]===input.id.split('#')[0]):[];
  const pool=sameDevice.length?sameDevice:outs;
  const named=pool.filter(o=>/\b(user|standalone|main|midi)\b/i.test(o.name));
  const matchingInput=input&&pool.filter(o=>o.name===input.name);
  const preferred=pool.length===1?pool[0]:p.led_port_index!=null?(named.length===1?named[0]:pool.find(o=>portIndex(o)===p.led_port_index)||pool[p.led_port_index]||null):matchingInput?.length===1?matchingInput[0]:named.length===1?named[0]:null;
  const saved=H.S.ledPorts?.[deviceKey()];
  const selected=pool.find(o=>o.id===H.S.ledOut);
  const remembered=saved&&pool.find(o=>o.id===saved.id&&o.name===saved.name)||saved&&pool.filter(o=>o.name===saved.name).length===1&&pool.find(o=>o.name===saved.name);
  const next=(!ready()&&!probe&&!learning)?null:H.S.ledPortManual?selected||remembered||null:remembered||preferred||null;
  if(!next||!out||(next.id??next.name)!==(out.id??out.name)||outModel!==p){release();out=next;outModel=next?p:null;if(out){sendError='';mode(p,1);if(sendError){out=null;outModel=null;scheduleRecovery()}else{retries=0;if(ready()){idle();resync()}}}}else out=next;
  if(!out&&next)scheduleRecovery();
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
    el('div',{className:'small',textContent:LED[d.id]?L('Aktivera LED före inlärning.','Enable LED before learning.'):L('Ingen verifierad LED-profil.','No verified LED profile.')}));
  options(sel,'');
  renderLED(box,d,style);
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
  renderLED(box,d,style);
}
function renderLED(box,d,style){
  if(!LED[d.id]){box.append(el('label',{},el('input',{type:'checkbox',disabled:true}),L(' LED Feedback (saknar profil)',' LED Feedback (no profile)')));return;}
  const cb=el('input',{type:'checkbox',checked:!!H.S.led,onchange:()=>{H.S.led=cb.checked;H.saveS();connect()}});
  box.append(el('label',{},cb,L(' LED Feedback (Beta)',' LED Feedback (Beta)')));
  if(!H.S.led)return;
  const btn=(text,fn)=>el('button',{type:'button',className:'alt',style,textContent:text,onclick:fn});
  if(cal){box.append(el('p',{className:'small',textContent:L('Försök ','Try ')+(cal.i+1)+L(' av ',' of ')+cal.list.length+L('. Titta på din padda. Lyser knapparna du spelar på (oftast nedersta raden) i olika färger?','. Look at your controller. Are the pads you play on (usually the bottom row) lit in different colours?')}),btn(L('Ja, det ser rätt ut','Yes, that looks right'),()=>answerCal(true)),btn(L('Nej, prova ett annat sätt','No, try another way'),()=>answerCal(false)));return}
  box.append(btn(L('Hjälp mig med lamporna','Help me with the lights'),startCal));
  if(calMsg)box.append(el('p',{className:'small',textContent:calMsg}));
  if(!ready())box.append(el('p',{className:'small',textContent:L('Lär in padsen för att aktivera LED. Första trycket identifierar porten.','Learn pads to enable LEDs. First press identifies the port.')}));
  const os=el('select',{style,onchange:()=>{H.S.ledOut=os.value;H.S.ledPortManual=!!os.value;const chosen=outs.find(o=>o.id===os.value||o.name===os.value);H.S.ledPorts={...H.S.ledPorts};if(chosen)H.S.ledPorts[deviceKey()]={id:chosen.id,name:chosen.name};else delete H.S.ledPorts[deviceKey()];H.saveS();connect()}},el('option',{value:'',textContent:L('Auto / välj LED-utgång…','Auto / choose LED output…')}),...outs.map(o=>el('option',{value:o.id||o.name,textContent:portLabel(o)})));
  os.value=H.S.ledPortManual?(out?.id||outs.find(o=>o.id===H.S.ledOut||o.name===H.S.ledOut)?.id||H.S.ledOut||''):'';
  box.append(os,el('p',{className:'small',textContent:(out?L('LED-utgång: ','LED output: ')+portLabel(out):L('Ingen LED-utgång','No LED output'))+(sendError?' — '+sendError:'')}),el('button',{type:'button',className:'alt',style,textContent:L('Testa lamporna (pad 1–8 i färg)','Test LEDs (pads 1–8 in colour)'),onclick:()=>{for(let i=0;i<count();i++)flash(i,outModel?.colors[i],1500)}}));
}
// Versus owns MIDI outputs in the parent window; never guess between identical devices.
const vsLights=new Map();let vsGeneration=0,vsActive=false;
function vsStop(restore=true){vsGeneration++;for(const v of vsLights.values()){clearTimeout(v.retry);for(const t of v.timers.values())clearTimeout(t);for(const n of new Set([...v.notes,...v.extra]))try{v.o.send([v.p.note_status,n,v.p.off])}catch(e){console.warn(e)}try{mode2(v.o,v.p,0)}catch(e){console.warn(e)}}vsLights.clear();vsActive=false;if(restore&&H?.S.led)connect()}
async function vsStart(configs){vsStop(false);vsActive=true;generation++;release();const token=vsGeneration;if(!H.S.led&&!configs.some(c=>c.led===true))return;
 let a;try{a=await navigator.requestMIDIAccess({sysex:true})}catch(e){console.warn('Versus LED access',e);return}if(token!==vsGeneration)return;
 const used=new Set();for(let i=0;i<configs.length;i++){const c=configs[i],b=c.maps?.midi||[];if(!(c.led??H.S.led)||c.mode!=='midi'||b.length!==4||!b[0]?.device||b[0].device==='*'||!b.every(x=>x.device===b[0].device))continue;
 const input=a.inputs.get(b[0].device);if(!input)continue;const d=detect([input.name]),p=LED[d.id];if(!p)continue;
 const key=d.id+'@'+input.id,saved=H.S.ledPorts?.[key],all=[...a.outputs.values()].filter(o=>o.state!=='disconnected'&&detect([o.name]).id===d.id&&!/daw|\bdin\b|control$/i.test(o.name+' '+(o.label||'')));
 const group=/^d\d+(?:#\d+)?$/.test(input.id)?all.filter(o=>String(o.id).split('#')[0]===input.id.split('#')[0]):[];
 const pool=/^d\d+(?:#\d+)?$/.test(input.id)?group:all;const sameInputs=[...a.inputs.values()].filter(x=>detect([x.name]).id===d.id);const distinct=new Set(sameInputs.map(x=>String(x.id).split('#')[0]));
 const o=pool.find(x=>x.id===c.ledOutput)||pool.find(x=>x.id===saved?.id&&x.name===saved?.name)||(group.length||distinct.size===1?pool.find(x=>/^(?:d\d+)(?:#\d+)?$/.test(x.id)&&+(String(x.id).split('#')[1]||0)===(p.led_port_index??0))||(pool.length===1?pool[0]:null):null);
 const notes=b.map(x=>+x.note.split(':')[1]);const valid=n=>p.layout==='legacy'?n>=0&&n<=119&&n%16<8:p.layout==='apc'?n>=0&&n<=63:p.layout==='push'?n>=36&&n<=99:n>=11&&n<=88&&n%10>=1&&n%10<=8;
 if(!o||used.has(o.id)||!notes.every(valid))continue;
 // Mode-switching profiles require pads learned with LEDs enabled; do not renumber live mappings.
 if(p.mode_sysex_prefix&&!c.ledConfirmed&&!H.S.ledInputs?.[key]?.led)continue;
 const q=c.ledChannel?{...p,note_status:(p.note_status&240)|(c.ledChannel-1)}:p;
 used.add(o.id);const v={o,p:q,notes,timers:new Map(),extra:new Set(),retry:null,attempts:0,waveUntil:0,access:a};vsLights.set(i+1,v);vsRestore(v)
 }}
function vsRetry(v){if(v.retry!==null||v.attempts>=8||!vsActive)return;v.retry=setTimeout(()=>{v.retry=null;if(!vsActive||![...vsLights.values()].includes(v))return;if(performance.now()<v.waveUntil){vsRetry(v);return}v.attempts++;vsRestore(v)},800)}
function vsSend(v,bytes){try{v.o.send(bytes);return true}catch(e){vsRetry(v);return false}}
function vsRestore(v){if(performance.now()<v.waveUntil){vsRetry(v);return}try{const next=v.access.outputs.get(v.o.id);if(!next||next.state==='disconnected'||next.name!==v.o.name)throw Error('LED port unavailable');v.o=next;mode2(v.o,v.p,1);for(const n of v.extra)v.o.send([v.p.note_status,n,v.p.off]);v.extra.clear();v.notes.forEach((n,j)=>v.o.send([v.p.note_status,n,v.p.dim[j]]));v.attempts=0}catch(e){vsRetry(v)}}
function vsReassert(){for(const v of vsLights.values()){v.attempts=0;vsRestore(v)}}
function vsEvent(player,kind,lane){const v=vsLights.get(player);if(!v)return;const {o,p,notes,timers}=v;
 if(kind==='hit'&&performance.now()<v.waveUntil)return;if(kind==='wave')v.waveUntil=performance.now()+700;else if(kind!=='hit')v.waveUntil=0;
 if(kind==='wave'&&(['legacy','grid'].includes(p.layout)||p.default_pads)){
 for(const t of [...timers.keys()])if(typeof t==='string'){clearTimeout(timers.get(t));timers.delete(t)}
 for(let r=0;r<8;r++)timers.set('wave'+r,setTimeout(()=>{for(let c=0;c<8;c++){const n=p.layout==='legacy'?r*16+c:(r+1)*10+c+1;if(notes.includes(n))continue;try{vsSend(v,[p.note_status,n,p.streak]);v.extra.add(n)}catch(e){console.warn(e)}}},r*35));
 timers.set('waveEnd',setTimeout(()=>{for(const n of v.extra)try{vsSend(v,[p.note_status,n,p.off])}catch(e){console.warn(e)}v.extra.clear()},700));}
 const lanes=kind==='wave'||kind==='bomb'?[0,1,2,3]:[lane];for(const j of lanes){if(!Number.isInteger(j)||j<0||j>=notes.length)continue;clearTimeout(timers.get(j));try{vsSend(v,[p.note_status,notes[j],kind==='hit'?p.hit:kind==='miss'||kind==='bomb'?p.miss:p.streak]);timers.set(j,setTimeout(()=>{try{vsSend(v,[p.note_status,notes[j],p.dim[j]])}catch(e){console.warn(e)}},kind==='hit'?110:kind==='wave'?700:260))}catch(e){console.warn(e)}}}
async function vsOptions(c){const a=await navigator.requestMIDIAccess({sysex:true});const b=c.maps?.midi?.[0],input=a.inputs.get(b?.device);if(!input)return [];const d=detect([input.name]);if(!LED[d.id])return [];return [...a.outputs.values()].filter(o=>o.state!=='disconnected'&&detect([o.name]).id===d.id&&(!/^d\d+(?:#\d+)?$/.test(input.id)||o.id.split('#')[0]===input.id.split('#')[0])).map((o,i)=>({id:o.id,name:o.name+' · '+(o.label||'Port '+(i+1))}))}
async function vsTest(c){const a=await navigator.requestMIDIAccess({sysex:true}),b=c.maps?.midi?.[0],input=a.inputs.get(b?.device),o=a.outputs.get(c.ledOutput);if(!input||!o||!(await vsOptions(c)).some(x=>x.id===o.id))throw Error('Select a matching output');const p=LED[detect([input.name]).id],n=+b.note.split(':')[1],status=c.ledChannel?((p.note_status&240)|(c.ledChannel-1)):p.note_status;generation++;release();try{mode2(o,p,1);o.send([status,n,p.hit]);await new Promise(r=>setTimeout(r,450));o.send([status,n,p.miss]);await new Promise(r=>setTimeout(r,450));o.send([status,n,p.streak]);await new Promise(r=>setTimeout(r,450))}finally{try{o.send([status,n,p.off])}finally{mode2(o,p,0)}}}
window.mbDevices={detect,startCal,answerCal,
  selectProfile,renderWizard,
  // Switch the pad's mode before the first press, so that press can count as pad 1.
  prepareLearn(){learning=true;return H?connect():null},
  async learnInput(port){if(!H||!port)return false;const d=current(),p=LED[d.id];if(!p)return false;const next={id:String(port.id||''),name:String(port.name||''),complete:false,led:!!H.S.led};if(!next.id)return false;const old=probe||learned();if(old?.id===next.id&&(probe||old.complete&&!!old.led===!!H.S.led))return false;const switched=learning&&!!out&&outModel===p;probe=next;await connect();return !switched&&!!(H.S.led&&p.mode_sysex_prefix)},
  finishLearn(){learning=false;if(!probe)return;H.S.ledInputs={...H.S.ledInputs,[current().id]:{...probe,complete:true},[deviceKey()]:{...probe,complete:true}};probe=null;H.saveS();connect();idle()},
  cancelLearn(){learning=false;probe=null;connect()},
  needsLearn:()=>!!H?.S.led&&!ready(),

  layoutSlot:(ch,note)=>{const keys=layoutKeys();return keys?keys.indexOf(ch+':'+note):null},
  saveLayout:keys=>{if(!outModel?.default_pads)return false;const k=Array.from({length:8},(_,i)=>keys[i]||null);if(k.some(v=>v&&!/^1:[1-8][1-8]$/.test(v))||new Set(k.filter(Boolean)).size!==k.filter(Boolean).length)return false;H.S.ledLayouts={...H.S.ledLayouts,[deviceKey()]:k,[current().id]:k};H.saveS();idle();return true},
  resetLayout:()=>{if(!outModel?.default_pads)return;const layouts={...H.S.ledLayouts};delete layouts[deviceKey()];delete layouts[current().id];H.S.ledLayouts=layouts;H.saveS();idle()},
  setupHelp:()=>H?help(current()):'',
  defaultPadSlot:(ch,note)=>{if(!H||current().id!=='akai-mpc-sample')return null;return current().internal_surface.pad_notes.indexOf(note)},
  init(h){generation++;release();unwatch();access=null;H=h;names=[];render();if(!pagehideBound){addEventListener('pagehide',()=>{vsStop(false);release()});pagehideBound=true}},
  ports(n){if(!H||String(n)===String(names))return;if(!cal){release()}const old=portKey();names=n;const key=portKey();
    if(key&&key!==old){const saved=H.S.devProfiles?.[key];
      if(saved||old||Object.keys(H.S.devProfiles||{}).length){const next=saved||(detect(names).id===H.S.devId?H.S.devId:'auto');if(next!==H.S.devId){generation++;release();H.S.led=false;H.S.ledOut='';H.S.ledPortManual=false;}H.S.devId=next;H.saveS()}
      else if(H.S.devId&&H.S.devId!=='auto'){H.S.devProfiles={[key]:H.S.devId};H.saveS()}}
    swapPads(n);
    render();if(H.S.led)connect()},
  relang(){if(H)render()},
  refresh(){if(H){if(H.S.input==='midi')H.scan();render();if(H.S.led)connect()}}};
window.mbLed={reassert(){if(vsActive){vsReassert();return}reassertSingle();if(out)resync()},vsOptions,vsTest,vsStart,vsStop,vsEvent,active:()=>!!out&&ready(),clear,idle,
  hit:lane=>{if(performance.now()>waveUntil)flash(lane,outModel?.hit,110)},miss:lane=>flash(lane,outModel?.miss,220),
  wave:color=>{if(!out||!ready())return;stopWave();waveUntil=color===5?0:performance.now()+700;for(let i=0;i<count();i++)flash(i,color===5?outModel?.miss:outModel?.streak,color===5?260:700);
    if(color===5||!current().id.startsWith('novation-launchpad'))return;
    const p=outModel,active=new Set(Array.from({length:count()},(_,i)=>+(layoutKeys()?.[i]||H.padKey(i)||':-1').split(':')[1]));
    for(let r=0;r<8;r++)waveTimers.push(setTimeout(()=>{if(outModel!==p)return;for(let c=0;c<8;c++){const n=p.layout==='legacy'?r*16+c:(r+1)*10+c+1;if(active.has(n))continue;send([p.note_status,n,p.streak]);waveNotes.add(n)}},r*35));
    waveTimers.push(setTimeout(stopWave,700));}};
})();
