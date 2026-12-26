/* MIDI device profiles, setup help and LED feedback. SPDX-License-Identifier: MIT */
(()=>{
const list=window.MB_DEVICE_DB.devices,byId=new Map(list.map(d=>[d.id,d]));
// SysEx model byte. Only models checked against Novation's programmer references.
const LED=Object.fromEntries(window.MB_DEVICE_DB.led_profiles.filter(p=>p.enabled).map(p=>[p.device_id,p.commands]));
const GUIDES=window.MB_DEVICE_DB.guides;
const count=()=>H.laneCount?.()===4?4:8;
const norm=s=>String(s||'').toLowerCase().replace(/\+/g,'plus').replace(/[^a-z0-9]/g,'');
const keysOf=d=>[...(d.match_model===false?[]:[norm(d.model)]),...(d.port_names||[]).map(norm)];
// Lane colours in the game: eight lanes use all, four lanes use kick, snare, hi-hat and toms.
const LANE4=[0,1,3,5],laneIndex=(i,n=count())=>n===4?LANE4[i]:i;
const LANE_CSS=['#ff5b5b','#ffd23f','#ff9a3c','#3ee0d0','#4aa8ff','#a77bff','#ff7ad9','#8ff07a'];
const lampOf=(p,i,n=count())=>p.palette==='rgb'?p.colors[laneIndex(i,n)]:p.colors[i],dimOf=(p,i,n=count())=>p.palette==='rgb'?p.dim[laneIndex(i,n)]:p.dim[i];
// ---- LED messages. One place turns (pad, colour) into bytes, for one player and for Versus. ----
// Colours are palette numbers of the Novation/Akai kind; pads that want RGB get them translated here.
const RGB={0:[0,0,0],3:[110,110,110],5:[127,0,0],7:[24,0,0],9:[127,50,0],11:[24,9,0],13:[127,110,0],15:[24,20,0],21:[0,127,0],23:[0,24,0],37:[0,100,127],39:[0,18,24],45:[0,20,127],47:[0,4,24],49:[70,0,127],51:[13,0,24],53:[127,0,90],55:[24,0,17]};
const frames=new Map(),nextSend=new Map();
const needsSysex=p=>!!p.mode_sysex_prefix||/^sysex/.test(p.encoder||'');
// A pad is addressed by its note. Where the light follows the learned channel, the channel is part of the address.
const address=(p,key)=>{const [ch,n]=String(key).split(':').map(Number);return p.learned_channel?ch*128+n:n};
function validPad(p,a){const n=a%128;return p.layout==='any'?a>=0:p.layout==='list'?p.notes.includes(n):p.layout==='legacy'?n>=0&&n<=119&&n%16<8:p.layout==='apc'?n>=0&&n<=63:p.layout==='push'?n>=36&&n<=99:n>=11&&n<=88&&n%10>=1&&n%10<=8}
function encode(p,a,color,portId=''){
  if(!p.encoder)return [[p.learned_channel?144+(Math.floor(a/128)+15)%16:p.note_status,a%128,color]];
  const i=p.notes.indexOf(a),rgb=RGB[color]||RGB[0];
  if(p.encoder==='atom')return [[145,a,rgb[0]],[146,a,rgb[1]],[147,a,rgb[2]],[144,a,color===p.off?0:127]];
  if(p.encoder==='sysex_color')return [[...p.sysex_prefix,p.first_id+i,color,0xF7]];
  if(p.encoder==='sysex_rgb')return [[...p.sysex_prefix,p.first_id+i,...rgb,0xF7]];
  const f=frames.get(portId)||Array(p.notes.length).fill(RGB[0]);f[i]=rgb;frames.set(portId,f);
  return [[...p.sysex_prefix,...f.flatMap(c=>c.flatMap(v=>[0,v])),0xF7]]}
function emit(o,p,a,color){for(const m of encode(p,a,color,o.id||o.name)){
  if(!p.gap_ms){o.send(m);continue}
  const k=o.id||o.name,now=performance.now(),at=Math.max(now,nextSend.get(k)||0);nextSend.set(k,at+p.gap_ms);at>now?o.send(m,at):o.send(m)}}
function detect(names){
  let best=null,len=0,tie=false;
  for(const d of list){if(d.id==='generic')continue;
    for(const k of keysOf(d))for(const n of names.map(norm)){
      if(!n.includes(k))continue;
      if(k.length>len){best=d;len=k.length;tie=false}else if(k.length===len&&best!==d)tie=true}}
  return best&&!tie?best:byId.get('generic');
}
// The port name is often shorter than the model ("Launchpad Mini", "Nitro"). Then the player picks among the models it can be.
function candidates(names){
  if(detect(names).id!=='generic')return [];
  const makers=[...new Set(list.map(d=>norm(d.manufacturer)).filter(Boolean))],found=new Set();
  for(const raw of names){let n=norm(String(raw).replace(/\b(usb|midi|port|in|out|input|output)\b|\b\d+$/gi,' '));for(const m of makers)n=n.replace(m,'');
    if(n.length<4)continue;for(const d of list)if(d.id!=='generic'&&d.match_model!==false&&norm(d.model).includes(n))found.add(d)}
  return [...found].slice(0,8);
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
  H.saveS();autoLight();connect();
}
const current=()=>(H.S.devId||'auto')==='auto'?detect(names):byId.get(H.S.devId)||byId.get('generic');
const guideOf=d=>GUIDES[d.guide]||GUIDES.generic;
const PADTEXT={pads:(g)=>{const {rows,cols}=g.picture;return cols>=8?L('nedersta raden, från vänster till höger','the bottom row, from left to right'):L('nedersta raden från vänster, sedan raden ovanför','the bottom row from the left, then the row above')},
  keys:()=>L('vita tangenter bredvid varandra, från vänster till höger','white keys next to each other, from left to right'),
  kit:()=>L('1 bastrumma, 2 virvel, 3 ride, 4 hi-hat, 5 mellantom, 6 golvtom, 7 hög tom, 8 crash','1 kick, 2 snare, 3 ride, 4 hi-hat, 5 mid tom, 6 floor tom, 7 high tom, 8 crash')};
// Short numbered steps: cable, mode on the device, which pads to use.
function guideSteps(d,n=count()){
  const g=guideOf(d),name=d.id==='generic'?L('enheten','the device'):d.model;
  const cable={usb:L('Koppla {0} med USB till mobilen eller datorn. En mobil kan behöva en OTG-adapter.','Connect {0} by USB to the phone or computer. A phone may need an OTG adapter.'),
    power:L('Sätt på {0} och koppla den med USB till mobilen eller datorn. En mobil kan behöva en OTG-adapter.','Turn on {0} and connect it by USB to the phone or computer. A phone may need an OTG adapter.'),
    din:L('{0} skickar inte MIDI via USB. Koppla MIDI OUT till ett USB-MIDI-interface och interfacet till mobilen eller datorn. Välj modellen själv i listan.','{0} does not send MIDI over USB. Connect MIDI OUT to a USB-MIDI interface, and the interface to the phone or computer. Pick the model yourself in the list.')}[g.connect].replace('{0}',name);
  const pads=L('Använd pad 1–'+n+' som på bilden: ','Use pads 1–'+n+' as in the picture: ')+(n===4&&g.picture.type==='pads'?L('de fyra första längst ner till vänster','the first four at the bottom left'):n===4&&g.picture.type==='kit'?L('1 bastrumma, 2 virvel, 3 hi-hat, 4 tom','1 kick, 2 snare, 3 hi-hat, 4 tom'):PADTEXT[g.picture.type](g))+'.';
  return [cable,...(H.S.lang==='en'?g.steps_en:g.steps_sv),pads];
}
function guideNote(d){const g=guideOf(d);
  return g.basis==='general'&&d.id!=='generic'?L('Vi har inte kunnat bekräfta de exakta knapparna för den här modellen. Stämmer något inte, titta i manualen.','We could not confirm the exact buttons for this model. If something does not match, check its manual.'):''}
function help(d){return [...guideSteps(d),guideNote(d)].filter(Boolean).join(' ')}
// Simple drawing of the device with the pads to use numbered in the lane colours of the game.
function picture(d,n=count()){
  const g=guideOf(d),p=g.picture,esc=t=>t.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),out=[];let y=8;const caps0=(g.press||[]).reduce((s,t)=>s+34+t.length*7.4,0),w=Math.max(caps0,p.type==='pads'?Math.min(300,p.cols*(p.rows>4?22:44)+16):290);
  const col=i=>LANE_CSS[laneIndex(i,n)],num=(i,x,y2,size)=>`<text x="${x}" y="${y2}" font-size="${size}" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="#1b1030">${i+1}</text>`;
  if(g.press?.length){let x=0;const caps=g.press.map((t,i)=>{const cw=16+t.length*7.4,o=(i?`<text x="${x+9}" y="${y+13}" font-size="14" text-anchor="middle" dominant-baseline="central" fill="#fff">+</text>`:'')+`<rect x="${x+=i?18:0}" y="${y}" width="${cw}" height="24" rx="6" fill="#fff"/><text x="${x+cw/2}" y="${y+13}" font-size="12" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="#2a1450">${esc(t)}</text>`;x+=cw;return o}).join('');
    out.push(`<g class="mbPress" transform="translate(${(w-x)/2} 0)">${caps}</g>`);y+=36}
  if(p.type==='pads'){
    if(p.knobs)for(let r=0;r<p.knobs;r++,y+=20)for(let c=0;c<8;c++)out.push(`<circle cx="${w/2+(c-3.5)*(w-12)/8}" cy="${y+8}" r="7" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>`);
    const cell=Math.min(p.rows>4?22:44,(w-12)/p.cols),x0=(w-cell*p.cols)/2;
    for(let r=0;r<p.rows;r++)for(let c=0;c<p.cols;c++){const i=(p.rows-1-r)*p.cols+c,x=x0+c*cell,yy=y+r*cell,on=i<n;
      out.push(`<rect x="${x+1.5}" y="${yy+1.5}" width="${cell-3}" height="${cell-3}" rx="${cell/7}" fill="${on?col(i):'#fff'}" fill-opacity="${on?1:.14}"/>`);if(on)out.push(num(i,x+cell/2,yy+cell/2+.5,Math.min(16,cell*.62)))}
    y+=cell*p.rows}
  else if(p.type==='keys'){const cw=22,x0=(w-cw*12)/2;for(let i=0;i<12;i++){const on=i<n;out.push(`<rect x="${x0+i*cw+.75}" y="${y}" width="${cw-1.5}" height="74" rx="3" fill="${on?col(i):'#fff'}" fill-opacity="${on?1:.6}"/>`);if(on)out.push(num(i,x0+i*cw+cw/2,y+60,14))}
    for(let i=0;i<11;i++)if(![2,6,9].includes(i))out.push(`<rect x="${x0+(i+1)*cw-6}" y="${y}" width="12" height="44" rx="2" fill="#160b28"/>`);y+=74}
  else{const at=[[150,92,26],[92,84,20],[48,62,17],[122,42,18],[176,42,18],[214,84,22],[84,24,20],[232,26,22]];
    // Eight lanes: the drums take the lane that sounds most like them, as with the factory notes.
    at.forEach(([x,yy,r],k)=>{const i=n===8?[0,1,3,6,4,5,7,2][k]:k,on=i<n;out.push(i===0?`<rect x="${x-r}" y="${y+yy-r}" width="${r*2}" height="${r*2}" rx="8" fill="${on?col(i):'#fff'}" fill-opacity="${on?1:.14}"/>`:`<circle cx="${x}" cy="${y+yy}" r="${r}" fill="${on?col(i):'#fff'}" fill-opacity="${on?1:.14}"/>`);if(on)out.push(num(i,x,y+yy+.5,16))});y+=120}
  const label=L('Bild: pad 1 till ','Picture: pads 1 to ')+n+L(' på ',' on ')+d.model;
  return `<svg viewBox="0 0 ${w} ${Math.ceil(y+8)}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${out.join('')}</svg>`;
}
const TROUBLE=()=>[
  L('Ingen enhet hittas: byt USB-kabel (en del kan bara ladda), stäng andra musikprogram och tryck på Sök efter enhet igen.','No device found: change the USB cable (some only charge), close other music programs and press Detect device again.'),
  L('Enheten syns men padsen svarar inte: den skickar troligen CC. Byt läge eller förval så att den skickar noter.','The device shows up but the pads do not respond: it probably sends CC. Change mode or preset so it sends notes.'),
  L('Fel pad svarar: tryck på Koppla pads och slå på dem i ordning. Byt inte läge, bank eller oktav efteråt.','The wrong pad responds: press Connect pads and strike them in order. Do not change mode, bank or octave afterwards.'),
  L('Dubbla ljud: sänk volymen på enheten.','Double sounds: turn down the volume on the device.')];
let guideOpen=true,moreLight=false;
function renderGuide(box,d,compact){
  const g=guideOf(d),tip=L(g.tip_sv,g.tip_en),note=guideNote(d);
  const pic=el('div',{className:'mbPic',innerHTML:picture(d)}),ol=el('ol',{className:'mbSteps'},...guideSteps(d).map(t=>el('li',{textContent:t})));
  if(compact&&!guideOpen)box.append(pic);
  const wrap=el('details',{className:'mbGuide',open:compact?guideOpen:true},el('summary',{textContent:L('Så ställer du in ','How to set up ')+(d.id==='generic'?L('din enhet','your device'):d.model)}),el('div',{className:'mbGuideRow'},...(compact&&!guideOpen?[]:[pic]),ol),...(note?[el('p',{className:'small',textContent:note})]:[]),
    el('details',{className:'mbTrouble'},el('summary',{textContent:L('Fungerar det inte?','Not working?')}),el('ul',{},...[tip,...TROUBLE()].filter(Boolean).map(t=>el('li',{textContent:t})))));
  box.append(wrap);
}
function renderFound(box,d){
  const auto=(H.S.devId||'auto')==='auto',many=auto?candidates(names):[];
  box.append(el('p',{className:'mbFound',textContent:!names.length?L('Ingen MIDI-enhet är ansluten än.','No MIDI device is connected yet.'):auto?(d.id==='generic'?L('Vi ser ”','We see "')+names[0]+L('” men känner inte igen modellen. ','" but do not recognise the model. ')+(many.length?L('Är det någon av de här?','Is it one of these?'):L('Välj den i listan eller följ den allmänna guiden.','Pick it in the list or follow the general guide.')):L('Hittad: ','Detected: ')+d.manufacturer+' '+d.model):L('Vald: ','Selected: ')+(d.manufacturer?d.manufacturer+' ':'')+d.model}));
  if(many.length)box.append(el('div',{className:'mbPick'},...many.map(c=>el('button',{type:'button',className:'alt',textContent:c.model,onclick:()=>selectProfile(c.id)}))));
}
let sendError='', probe=null, cal=null, calMsg='';
// LED port check. MIDI cannot report whether a lamp lit, so each output is tried and the user confirms.
function calNote(p,i){const k=H.S.ledLayouts?.[deviceKey()]?.[i]||(p.default_pads?null:H.padKey(i));return k?address(p,k):suggested(p,i)}
const suggested=(p,i)=>{if(p.default_pads)return p.default_pads[i];const s=current().start_pads;return s?address(p,s.channel+':'+s.notes[i]):null};
function calShow(on){const o=cal.list[cal.i],p=cal.p;try{if(on)mode2(o,p,1);for(let i=0;i<8;i++){const n=calNote(p,i);if(n!=null&&validPad(p,n))emit(o,p,n,on?lampOf(p,i):p.off)}if(!on)mode2(o,p,0)}catch(e){sendError=String(e);calMsg=sendError;return false}return true}
const mode2=(o,m,on)=>{if(m.mode_sysex_prefix)o.send([...m.mode_sysex_prefix,on?(m.mode_on??1):(m.mode_off??0),0xF7]);for(const b of (on?m.mode_on_messages:m.mode_off_messages)||[])o.send([...b])};
// Which outputs may carry lights. Most pads want the plain MIDI port; a few want their DAW or User port.
const portNo=o=>{const m=String(o.id).match(/#(\d+)$/);if(m)return +m[1];const n=String(o.name).match(/(?:port\s*|midi(?:out)?\s?)(\d+)/i);return n?+n[1]-1:null};
const portText=o=>o.name+' '+(o.label||'');
function usable(o,p){const t=portText(o);if(/\bdin\b|private/i.test(t))return false;if(p.port_role==='user')return /user/i.test(t)||!/live/i.test(t)&&portNo(o)===1;if(p.port_role==='daw')return /daw|incontrol/i.test(t)||portNo(o)===1;return !/daw|(?:^|[\s_-])control\s*$/i.test(t.replace(/launch control/i,''))}
function stopCal(){if(cal){calShow(false);cal=null}}
function startCal(){const d=current(),p=LED[d.id];if(!p||!access)return;
  const all=[...access.outputs.values()].filter(o=>o.state!=='disconnected'),m=all.filter(o=>detect([o.name]).id===d.id);
  const list=outs.filter(o=>!probe?.id||!/^d\d+/.test(probe.id)||String(o.id).split('#')[0]===probe.id.split('#')[0]);
  const rank=o=>!usable(o,p)?2:+(String(o.id).split('#')[1]||0)===(p.led_port_index??0)?0:1;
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
const modeSafe=l=>{const p=LED[current().id];return !p?.mode_sysex_prefix||!!p.same_notes||!!p.default_pads||!!l?.led};
const hasPads=()=>!!(H.S.padOrder?.some(Boolean)||Object.keys(H.S.map8||{}).length);
// Models whose factory notes are known can light up before the pads have been connected one by one.
// Two of the same model: wait for the first press, which shows which one belongs to the player.
let twins=false;
const factory=()=>{const d=current(),p=LED[d.id];return !!p&&!twins&&(!!p.default_pads||!hasPads()&&!!d.start_pads&&(!p.mode_sysex_prefix||!!p.same_notes))};
const ready=()=>!!H&&(!H.requireLearn||(!!learned()?.complete&&modeSafe(learned()))||factory()); // no H in the two Versus player frames

const mode=(m,on)=>{if(m&&out)try{mode2(out,m,on)}catch(e){sendError=String(e);if(!releasing)scheduleRecovery()}};
const put=(a,color)=>{try{if(!out||!outModel)return false;emit(out,outModel,a,color);return true}catch(e){sendError=String(e);if(!releasing)scheduleRecovery();return false}};
const layoutKeys=()=>out&&outModel?.default_pads?(H.S.ledLayouts?.[deviceKey()]||H.S.ledLayouts?.[current().id]||outModel.default_pads.map(n=>'1:'+n)):null;
function pad(lane,color){const p=outModel,k=layoutKeys()?.[lane]||(p?.default_pads?null:H.padKey(lane)||(factory()?window.mbDevices.startKey(lane):null));if(!out||!k||!p||color==null)return;const a=address(p,k);if(!validPad(p,a)||lane>=count())return;put(a,color);lit.add(a)}
const idle=()=>{if(!ready())return;clear();for(let i=0;i<count();i++)pad(i,outModel&&dimOf(outModel,i))};
function flash(lane,color,ms){if(!out||!ready()||lane>=count())return;pad(lane,color);clearTimeout(timers[lane]);timers[lane]=setTimeout(()=>pad(lane,outModel&&dimOf(outModel,lane)),ms)}
let waveTimers=[],waveNotes=new Set(),waveUntil=0;
function stopWave(){waveUntil=0;for(const t of waveTimers)clearTimeout(t);waveTimers=[];if(out&&outModel)for(const n of waveNotes)put(n,outModel.off);waveNotes.clear()}
function clear(){showDark();stopWave();for(const t of Object.values(timers))clearTimeout(t);timers={};if(out&&outModel)for(const note of lit)put(note,outModel.off);lit.clear()}
let releasing=false;
function release(){releasing=true;cancelRecovery();try{stopCal();clear();if(out)mode(outModel,0);out=null;outModel=null}finally{releasing=false}}
let watched=null,learning=false;
function watch(){const a=access,prev=a.onstatechange,handler=e=>{prev?.(e);if(out?.state==='disconnected'){out=null;outModel=null;lit.clear()}connect()};a.onstatechange=handler;watched={a,prev,handler}}
function unwatch(){if(watched&&watched.a.onstatechange===watched.handler)watched.a.onstatechange=watched.prev;watched=null}
// A pad that was just plugged in or switched mode may drop the first messages, so set it up once more.
let settle=[],retries=0,recovery=null;
function cancelRecovery(){settle.forEach(clearTimeout);settle=[];clearTimeout(recovery);recovery=null}
function scheduleRecovery(){if(recovery!==null||!H?.S.led||vsActive||cal||retries>=8)return;recovery=setTimeout(()=>{recovery=null;if(!H.S.led||vsActive||cal)return;if(performance.now()<waveUntil){scheduleRecovery();return}retries++;if(out){sendError='';mode(outModel,1);idle();if(!sendError){retries=0;return}}scheduleRecovery();if(!out)connect()},800)}
function reassertSingle(){if(!H?.S.led||vsActive||cal)return;if(performance.now()<waveUntil){scheduleRecovery();return}if(!out)return connect();sendError='';mode(outModel,1);if(learning)paintLearn();else idle();if(sendError)scheduleRecovery()}
function resync(){settle.forEach(clearTimeout);settle=[300,1500,4000,8000].map(ms=>setTimeout(reassertSingle,ms))}
// While the pads are being connected, the lights show the way: the next pad shines, the ones already done glow.
let learnState={step:0,keys:[]};
function paintLearn(){
  if(!out||!outModel||!learning)return;clear();const p=outModel,n=count(),show=(a,c)=>{if(a!=null&&validPad(p,a)){put(a,c);lit.add(a)}};
  const used=learnState.keys.map(k=>k?address(p,k):null);used.forEach((a,i)=>show(a,dimOf(p,i)));
  if(learnState.step<n){const a=suggested(p,learnState.step);if(!used.includes(a))show(a,lampOf(p,learnState.step))}
}
// Lights are on by default for models that have them. Turning them off is remembered for that model.
function autoLight(){const d=current(),p=LED[d.id];if(!p||!names.length||H.S.led||H.S.ledPref?.[d.id]===false)return false;
  // Leave a chosen "sound back" alone, also in the guide: the lights would silence it. Outside the guide, also leave pads learned in a mode that the lights would change.
  if(H.S.fb&&H.S.fb!=='off')return false;
  if(!learning&&(p.mode_sysex_prefix&&!p.same_notes&&hasPads()&&!learned()?.led))return false;
  if(learning&&before)before.auto=true;
  H.S.led=true;H.saveS();return true}
// Earlier versions noted only that the lights had been offered. Off after that means the player turned them off.
function migrateLight(){if(!H.S.ledAsked)return;const id=H.S.padsOwner?family(H.S.padsOwner):H.S.devId;
  if(H.S.ledAsked[id]&&!H.S.led)H.S.ledPref={...H.S.ledPref,[id]:false};delete H.S.ledAsked;H.saveS()}
// What the pad guide may change, as it was when the guide opened. Leaving the guide without saving puts it back.
let before=null;
const usablePad=v=>/^1:[1-8][1-8]$/.test(v||'');
// Pads 5-8 when only four are connected: as they were, else as the player's ordinary mapping has them, else the factory's.
function keepRest(keys,from){
  const S0=before||H.S,old=S0.ledLayouts?.[deviceKey()]||S0.ledLayouts?.[current().id],led=(S0.ledInputs?.[deviceKey()]||S0.ledInputs?.[current().id])?.led;
  return Array.from({length:8},(_,i)=>{if(i<from)return keys[i]||null;
    const v=old?old[i]||(led&&usablePad(H.S.padOrder?.[i])?H.S.padOrder[i]:null):'1:'+outModel.default_pads[i];return v&&!keys.includes(v)?v:null})}
async function connect(){
  if(vsActive)return;
  if(cal&&H.S.led&&current().id===cal.id)return;
  const token=++generation,d=current(),p=LED[d.id];
  if(!H.S.led||!p){retries=0;release();outs=[];return render()}
  const sysex=needsSysex(p);
  try{if(!access||sysex&&!sysexAccess){const a=await navigator.requestMIDIAccess({sysex});if(token!==generation)return;unwatch();access=a;sysexAccess=sysex;watch()}}catch(e){if(token!==generation)return;release();H.S.led=false;H.saveS();return render(L('MIDI-åtkomst nekades.','MIDI access denied.'))}
  if(token!==generation)return;
  const manual=(H.S.devId||'auto')!=='auto';
  const all=[...access.outputs.values()].filter(o=>o.state!=='disconnected');
  const matching=all.filter(o=>detect([o.name]).id===d.id);
  outs=(matching.length?matching:manual?all:[]).filter(o=>usable(o,p));
  const unit=o=>String(o.id??'').split('#')[0];twins=outs.some((a,i)=>outs.some((b,j)=>j>i&&a.name===b.name&&unit(a)!==unit(b)));
  const input=probe||learned();
  const sameDevice=input?.id&&/^d\d+(?:#\d+)?$/.test(input.id)?outs.filter(o=>String(o.id).split('#')[0]===input.id.split('#')[0]):[];
  const pool=sameDevice.length?sameDevice:outs;
  const named=pool.filter(o=>/\b(user|standalone|main|midi)\b/i.test(o.name));
  const matchingInput=input&&pool.filter(o=>o.name===input.name);
  const preferred=pool.length===1?pool[0]:p.led_port_index!=null?(named.length===1?named[0]:pool.find(o=>portNo(o)===p.led_port_index)||pool[p.led_port_index]||null):matchingInput?.length===1?matchingInput[0]:named.length===1?named[0]:null;
  const saved=H.S.ledPorts?.[deviceKey()];
  const selected=pool.find(o=>o.id===H.S.ledOut);
  const remembered=saved&&pool.find(o=>o.id===saved.id&&o.name===saved.name)||saved&&pool.filter(o=>o.name===saved.name).length===1&&pool.find(o=>o.name===saved.name);
  const next=(!ready()&&!probe&&!learning)?null:H.S.ledPortManual?selected||remembered||null:remembered||preferred||null;
  if(!next||!out||(next.id??next.name)!==(out.id??out.name)||outModel!==p){release();out=next;outModel=next?p:null;if(out){sendError='';mode(p,1);if(sendError){out=null;outModel=null;scheduleRecovery()}else{retries=0;if(ready()){idle();resync()}else if(learning){paintLearn();resync()}}}}else out=next;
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
    );
  options(sel,'');renderFound(box,d);renderGuide(box,d,true);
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
  renderFound(box,d);renderGuide(box,d,false);
  if(note)box.append(el('p',{className:'small',textContent:note}));
  renderLED(box,d,style);
}
function renderLED(box,d,style){
  if(!LED[d.id]){
    const fb=el('select',{style,onchange:()=>{H.S.fb=fb.value;H.saveS();H.fbChanged?.()}},...[['off',L('Av','Off')],['quiet',L('Tyst – bara lampor','Quiet – lights only')],['loud',L('Med ljud från enheten','With sound from the device')]].map(([value,textContent])=>el('option',{value,textContent})));fb.value=H.S.fb||'off';
    box.append(el('label',{className:'f'},L('Ljus och ljud tillbaka till padsen','Light and sound back to the pads'),fb),el('p',{className:'small',textContent:L('Spelet skickar tillbaka noterna du ska spela. Många enheter tänder då rätt pad av sig själva. Hör du dubbla ljud, välj Tyst eller Av.','The game sends back the notes you should play. Many devices then light the right pad by themselves. If you hear double sounds, choose Quiet or Off.')}));return}
  const cb=el('input',{type:'checkbox',checked:!!H.S.led,onchange:()=>{H.S.led=cb.checked;H.S.ledPref={...H.S.ledPref,[d.id]:cb.checked};H.saveS();connect()}});
  box.append(el('label',{},cb,L(' Lampor på padsen (LED, Beta)',' Pad lights (LED, Beta)')),el('p',{className:'small',textContent:L('Varje pad lyser i samma färg som sin bana. Grönt = träff, rött = miss.','Each pad glows in the colour of its lane. Green = hit, red = miss.')+(H.S.led&&learning&&out?L(' Tryck på padden som lyser starkast.',' Press the pad that shines brightest.'):'')+L(' Inte testat på riktig hårdvara än.',' Not tested on real hardware yet.')}));
  if(H.S.led&&window.BBPadShow){
    const amount=el('select',{style,onchange:()=>{H.S.padShow=+amount.value;H.saveS();if(!H.S.padShow)showStop();render()}},...[[0,L('Av','Off')],[1,L('Lugn','Calm')],[2,L('Full','Full')]].map(([value,textContent])=>el('option',{value,textContent})));amount.value=String(H.S.padShow??1);
    const same=el('input',{type:'checkbox',checked:H.S.padStage!==false,disabled:H.S.padShow===0,onchange:()=>{H.S.padStage=same.checked;H.saveS()}});
    box.append(el('label',{className:'f'},L('Ljusshow på padsen','Light show on the pads'),amount),el('label',{},same,L(' Samma färger som scenen',' Same colours as the stage')),el('p',{className:'small',textContent:L('Inräkning, musik, streak och slutet av låten. Under låten används bara pads som inte är banor.','Count-in, music, streaks and the end of the song. While playing, only pads that are not lanes are used.')}))}
  if(H.S.fb&&H.S.fb!=='off')box.append(el('p',{className:'small',textContent:H.S.led?L('Ljud tillbaka till padsen är pausat medan lamporna är på.','Sound back to the pads is paused while the lights are on.'):L('Du har valt ljud tillbaka till padsen. Slår du på lamporna pausas det.','You chose sound back to the pads. Turning the lights on pauses it.')}));
  if(!H.S.led)return;
  const more=el('details',{className:'mbTrouble',open:!!cal||!!calMsg||moreLight,ontoggle:()=>{moreLight=more.open}},el('summary',{textContent:L('Lyser fel pad, eller ingen?','Wrong pad lit, or none?')}));box.append(more);box=more;
  const btn=(text,fn)=>el('button',{type:'button',className:'alt',style,textContent:text,onclick:fn});
  if(cal){box.append(el('p',{className:'small',textContent:L('Försök ','Try ')+(cal.i+1)+L(' av ',' of ')+cal.list.length+L('. Titta på din padda. Lyser knapparna du spelar på (oftast nedersta raden) i olika färger?','. Look at your controller. Are the pads you play on (usually the bottom row) lit in different colours?')}),btn(L('Ja, det ser rätt ut','Yes, that looks right'),()=>answerCal(true)),btn(L('Nej, prova ett annat sätt','No, try another way'),()=>answerCal(false)));return}
  box.append(btn(L('Hjälp mig med lamporna','Help me with the lights'),startCal));
  if(calMsg)box.append(el('p',{className:'small',textContent:calMsg}));
  if(!ready())box.append(el('p',{className:'small',textContent:L('Lär in padsen för att aktivera LED. Första trycket identifierar porten.','Learn pads to enable LEDs. First press identifies the port.')}));
  const os=el('select',{style,onchange:()=>{H.S.ledOut=os.value;H.S.ledPortManual=!!os.value;const chosen=outs.find(o=>o.id===os.value||o.name===os.value);H.S.ledPorts={...H.S.ledPorts};if(chosen)H.S.ledPorts[deviceKey()]={id:chosen.id,name:chosen.name};else delete H.S.ledPorts[deviceKey()];H.saveS();connect()}},el('option',{value:'',textContent:L('Auto / välj LED-utgång…','Auto / choose LED output…')}),...outs.map(o=>el('option',{value:o.id||o.name,textContent:portLabel(o)})));
  os.value=H.S.ledPortManual?(out?.id||outs.find(o=>o.id===H.S.ledOut||o.name===H.S.ledOut)?.id||H.S.ledOut||''):'';
  box.append(os,el('p',{className:'small',textContent:(out?L('LED-utgång: ','LED output: ')+portLabel(out):L('Ingen LED-utgång','No LED output'))+(sendError?' — '+sendError:'')}),el('button',{type:'button',className:'alt',style,textContent:L('Testa lamporna (pad 1–8 i färg)','Test LEDs (pads 1–8 in colour)'),onclick:()=>{for(let i=0;i<count();i++)flash(i,outModel&&lampOf(outModel,i),1500)}}));
}
// ---- Light show (pad-show.js). Only what the pads need to show the notes is more important than this, so it gets few messages and never a lane
// while a song is played. Pads without a known place in the grid are left dark. ----
const PLACE={grid:n=>[n%10-1,Math.floor(n/10)-1],legacy:n=>[n%16,7-Math.floor(n/16)],apc:n=>[n%8,n>>3],push:n=>[(n-36)%8,(n-36)>>3]};
function stagePads(p,d,lanes){
  const cells=[],seen=new Set(),add=(a,x,y)=>{seen.add(a);cells.push({a,x,y,lane:lanes.indexOf(a)})};
  if(PLACE[p.layout]){for(let a=0;a<128;a++)if(validPad(p,a)&&(p.layout!=='grid'||a<=88))add(a,...PLACE[p.layout](a))}
  else if(p.layout==='list'){const pic=guideOf(d).picture,cols=pic.type==='pads'?pic.cols:Math.min(8,p.notes.length),rows=Math.ceil(p.notes.length/cols),first=p.notes.indexOf(d.start_pads?.notes[0]??p.notes[0]),flip=rows>1&&first>=p.notes.length-cols;
    p.notes.forEach((a,i)=>{const y=Math.floor(i/cols);add(a,i%cols,flip?rows-1-y:y)})}
  lanes.forEach((a,i)=>{if(a!=null&&!seen.has(a))cells.push({a,x:i,y:0,lane:i})});return cells}
const showBudget=(p,n)=>Math.max(1,Math.floor(n/(p.encoder==='atom'?4:p.encoder==='sysex_rgb_all'?8:p.gap_ms?3:1)));
const showColour=(p,c,level)=>level===2?p.colors[c]:level===1?p.dim[c]:p.off;
let show=null,showAt=0,showStreak=0;
const showPads=()=>JSON.stringify([current().id,count(),layoutKeys()||Array.from({length:count()},(_,i)=>H.padKey(i)||(factory()?window.mbDevices.startKey(i):null))]);
function showDark(){if(!show)return;if(out&&outModel===show.p)for(const c of show.play.shown)if(c.lane<0)put(c.a,show.p.off);const lanes=show.lanes;show=null;return lanes}
function showStop(){if(showDark())idle()}
/** state: see pad-show.js, or null for dark. At most ten times a second. → messages used. */
function showState(state){
  if(!window.BBPadShow||vsActive||cal||learning||!out||!outModel||!ready())return 0;const strength=H.S.padShow??1;
  if(!state||!strength){showStop();return 0}
  const now=performance.now();if(now-showAt<95)return 0;showAt=now;const key=showPads();
  if(!show||show.key!==key||show.p!==outModel){showDark();const p=outModel,keys=JSON.parse(key)[2],cells=stagePads(p,current(),keys.slice(0,count()).map(k=>k?address(p,k):null));
    show={key,p,cells,free:cells.filter(c=>c.lane<0),lanes:false,wide:Math.max(...cells.map(c=>c.x),0)>=4&&Math.max(...cells.map(c=>c.y),0)>=4};
    show.play=window.BBPadShow.player((c,colour,level)=>{const v=showColour(p,colour,level);if(c.lane<0)return put(c.a,v);if(!show.lanes)return true;put(c.a,v);lit.add(c.a);return true})}
  // Lanes join in only when there is nothing to play: before the first note on small devices, and after the last one.
  const lanes=state.kind==='intro'||!show.wide&&state.kind==='count'||['win','lose','end'].includes(state.kind);
  if(show.lanes&&!lanes){show.lanes=false;for(let i=0;i<count();i++)pad(i,dimOf(outModel,i));show.play.lanes?.()}else if(lanes&&!show.lanes){show.lanes=true;show.play.lanes?.()}
  const u=(now-showStreak)/600;return show.play.show({...state,strength,stage:H.S.padStage===false?null:state.stage,streak:u<1?u:null},show.cells,showBudget(outModel,state.kind==='play'?strength===2?20:10:32))}
// Versus owns MIDI outputs in the parent window; never guess between identical devices.
const vsLights=new Map();let vsGeneration=0,vsActive=false;
function vsStop(restore=true){vsGeneration++;for(const v of vsLights.values()){clearTimeout(v.retry);for(const t of v.timers.values())clearTimeout(t);for(const n of new Set([...v.notes,...v.extra]))try{emit(v.o,v.p,n,v.p.off)}catch(e){console.warn(e)}try{mode2(v.o,v.p,0)}catch(e){console.warn(e)}}vsLights.clear();vsActive=false;if(restore&&H?.S.led)connect()}
async function vsStart(configs){vsStop(false);vsActive=true;generation++;release();const token=vsGeneration;if(!H.S.led&&!configs.some(c=>c.led===true))return;
 let a;try{a=await navigator.requestMIDIAccess({sysex:true})}catch(e){console.warn('Versus LED access',e);return}if(token!==vsGeneration)return;
 const used=new Set();for(let i=0;i<configs.length;i++){const c=configs[i],b=c.maps?.midi||[];if(!(c.led??H.S.led)||c.mode!=='midi'||b.length!==4||!b[0]?.device||b[0].device==='*'||!b.every(x=>x.device===b[0].device))continue;
 const input=a.inputs.get(b[0].device);if(!input)continue;const d=detect([input.name]),p=LED[d.id];if(!p)continue;
 const key=d.id+'@'+input.id,saved=H.S.ledPorts?.[key],all=[...a.outputs.values()].filter(o=>o.state!=='disconnected'&&detect([o.name]).id===d.id&&usable(o,p));
 const group=/^d\d+(?:#\d+)?$/.test(input.id)?all.filter(o=>String(o.id).split('#')[0]===input.id.split('#')[0]):[];
 const pool=/^d\d+(?:#\d+)?$/.test(input.id)?group:all;const sameInputs=[...a.inputs.values()].filter(x=>detect([x.name]).id===d.id);const distinct=new Set(sameInputs.map(x=>String(x.id).split('#')[0]));
 const o=pool.find(x=>x.id===c.ledOutput)||pool.find(x=>x.id===saved?.id&&x.name===saved?.name)||(group.length||distinct.size===1?pool.find(x=>/^(?:d\d+)(?:#\d+)?$/.test(x.id)&&+(String(x.id).split('#')[1]||0)===(p.led_port_index??(p.port_role?1:0)))||(pool.length===1?pool[0]:null):null);
 const notes=b.map(x=>address(p,x.note));
 if(!o||used.has(o.id)||!notes.every(n=>validPad(p,n)))continue;
 // Mode-switching profiles require pads learned with LEDs enabled; do not renumber live mappings.
 if(p.mode_sysex_prefix&&!p.same_notes&&!c.ledConfirmed&&!H.S.ledInputs?.[key]?.led)continue;
 const q=c.ledChannel&&!p.encoder&&!p.learned_channel?{...p,note_status:(p.note_status&240)|(c.ledChannel-1)}:p;
 used.add(o.id);const v={o,id:d.id,p:q,notes,timers:new Map(),extra:new Set(),retry:null,attempts:0,waveUntil:0,access:a};vsLights.set(i+1,v);vsRestore(v)
 }}
function vsRetry(v){if(v.retry!==null||v.attempts>=8||!vsActive)return;v.retry=setTimeout(()=>{v.retry=null;if(!vsActive||![...vsLights.values()].includes(v))return;if(performance.now()<v.waveUntil){vsRetry(v);return}v.attempts++;vsRestore(v)},800)}
function vsSend(v,n,color){try{emit(v.o,v.p,n,color);return true}catch(e){vsRetry(v);return false}}
function vsRestore(v){if(performance.now()<v.waveUntil){vsRetry(v);return}try{const next=v.access.outputs.get(v.o.id);if(!next||next.state==='disconnected'||next.name!==v.o.name)throw Error('LED port unavailable');v.o=next;mode2(v.o,v.p,1);for(const n of v.extra)emit(v.o,v.p,n,v.p.off);v.extra.clear();v.notes.forEach((n,j)=>emit(v.o,v.p,n,dimOf(v.p,j,4)));v.attempts=0}catch(e){vsRetry(v)}}
function vsReassert(){for(const v of vsLights.values()){v.attempts=0;vsRestore(v)}}
function vsEvent(player,kind,lane){const v=vsLights.get(player);if(!v)return;const {o,p,notes,timers}=v;
 if(kind==='hit'&&performance.now()<v.waveUntil)return;if(kind==='wave')v.waveUntil=performance.now()+700;else if(kind!=='hit')v.waveUntil=0;
 if(kind==='wave'&&(['legacy','grid'].includes(p.layout)||p.default_pads)){
 for(const t of [...timers.keys()])if(typeof t==='string'){clearTimeout(timers.get(t));timers.delete(t)}
 for(let r=0;r<8;r++)timers.set('wave'+r,setTimeout(()=>{for(let c=0;c<8;c++){const n=p.layout==='legacy'?r*16+c:(r+1)*10+c+1;if(notes.includes(n))continue;try{vsSend(v,n,p.streak);v.extra.add(n)}catch(e){console.warn(e)}}},r*35));
 timers.set('waveEnd',setTimeout(()=>{for(const n of v.extra)try{vsSend(v,n,p.off)}catch(e){console.warn(e)}v.extra.clear()},700));}
 const lanes=kind==='wave'||kind==='bomb'?[0,1,2,3]:[lane];for(const j of lanes){if(!Number.isInteger(j)||j<0||j>=notes.length)continue;clearTimeout(timers.get(j));try{vsSend(v,notes[j],kind==='hit'?p.hit:kind==='miss'||kind==='bomb'?p.miss:p.streak);timers.set(j,setTimeout(()=>{try{vsSend(v,notes[j],dimOf(p,j,4))}catch(e){console.warn(e)}},kind==='hit'?110:kind==='wave'?700:260))}catch(e){console.warn(e)}}}
/** The end of a Versus round: the winner's pads celebrate, the other player's go down. -1: a draw, both celebrate quietly. Then the lights are given back. */
function vsWinner(w){if(!vsActive)return;const token=vsGeneration,start=performance.now(),strength=H?.S.padShow??1;if(!window.BBPadShow||!strength||!vsLights.size)return vsStop();
 const all=[...vsLights].map(([n,v])=>{for(const t of v.timers.values())clearTimeout(t);v.timers.clear();clearTimeout(v.retry);v.retry=-1;const d=byId.get(v.id)||byId.get('generic'),cells=stagePads(v.p,d,v.notes);for(const n of v.notes)v.extra.add(n);
   return {v,cells,kind:w<0?'end':n===w+1?'win':'lose',play:window.BBPadShow.player((c,colour,level)=>{try{emit(v.o,v.p,c.a,showColour(v.p,colour,level));v.extra.add(c.a);return true}catch{return false}})}});
 const step=()=>{if(token!==vsGeneration)return;const u=(performance.now()-start)/2800;if(u>=1)return vsStop();for(const x of all)x.play.show({kind:x.kind,u,strength},x.cells,showBudget(x.v.p,32));setTimeout(step,100)};step()}
async function vsOptions(c){const a=await navigator.requestMIDIAccess({sysex:true});const b=c.maps?.midi?.[0],input=a.inputs.get(b?.device);if(!input)return [];const d=detect([input.name]);if(!LED[d.id])return [];return [...a.outputs.values()].filter(o=>o.state!=='disconnected'&&detect([o.name]).id===d.id&&(!/^d\d+(?:#\d+)?$/.test(input.id)||o.id.split('#')[0]===input.id.split('#')[0])).map((o,i)=>({id:o.id,name:o.name+' · '+(o.label||'Port '+(i+1))}))}
async function vsTest(c){const a=await navigator.requestMIDIAccess({sysex:true}),b=c.maps?.midi?.[0],input=a.inputs.get(b?.device),o=a.outputs.get(c.ledOutput);if(!input||!o||!(await vsOptions(c)).some(x=>x.id===o.id))throw Error('Select a matching output');const base=LED[detect([input.name]).id],n=address(base,b.note),p=c.ledChannel&&!base.encoder&&!base.learned_channel?{...base,note_status:(base.note_status&240)|(c.ledChannel-1)}:base;generation++;release();try{mode2(o,p,1);emit(o,p,n,p.hit);await new Promise(r=>setTimeout(r,450));emit(o,p,n,p.miss);await new Promise(r=>setTimeout(r,450));emit(o,p,n,p.streak);await new Promise(r=>setTimeout(r,450))}finally{try{emit(o,p,n,p.off)}finally{mode2(o,p,0)}}}
window.mbDevices={detect,startCal,answerCal,
  selectProfile,renderWizard,
  // Switch the pad's mode before the first press, so that press can count as pad 1.
  prepareLearn(){learning=true;guideOpen=true;learnState={step:0,keys:[]};if(!H)return null;before={ledLayouts:H.S.ledLayouts,ledInputs:H.S.ledInputs,auto:false};const on=autoLight(),was=out;const done=connect().then(()=>{if(was&&out===was)reassertSingle()});if(on)render();return done},
  // The wizard tells which pad comes next, so that pad can shine.
  learnStep(step,keys){if(!learning)return;learnState={step,keys:[...keys]};if(step>0&&guideOpen){guideOpen=false;renderWizard()}paintLearn()},
  // Versus: the same guide for the device behind one player, always four pads.
  vsGuide(name){const d=name?detect([name]):current();return H?{title:L('Så ställer du in ','How to set up ')+(d.id==='generic'?L('din enhet','your device'):d.model),svg:picture(d,4),steps:guideSteps(d,4),note:guideNote(d)}:null},
  picture:id=>picture(byId.get(id)||byId.get('generic')),steps:id=>guideSteps(byId.get(id)||byId.get('generic')),candidates,
  // Factory notes of the model in use, until the player has connected the pads.
  startKey(lane){if(!H)return null;const s=current().start_pads;return s?s.channel+':'+s.notes[lane]:null},
  isKit:()=>!!H&&guideOf(current()).picture.type==='kit',
  async learnInput(port){if(!H||!port)return false;const d=current(),p=LED[d.id];if(!p)return false;const next={id:String(port.id||''),name:String(port.name||''),complete:false,led:!!H.S.led};if(!next.id)return false;const old=probe||learned();if(old?.id===next.id&&(probe||old.complete&&!!old.led===!!H.S.led))return false;const switched=learning&&!!out&&outModel===p;probe=next;await connect();return !switched&&!!(H.S.led&&p.mode_sysex_prefix&&!p.same_notes)},
  finishLearn(){learning=false;if(!probe)return;H.S.ledInputs={...H.S.ledInputs,[current().id]:{...probe,complete:true},[deviceKey()]:{...probe,complete:true}};probe=null;H.saveS();connect();idle()},
  cancelLearn(){learning=false;probe=null;
    if(before){const b=before;before=null;for(const k of ['ledLayouts','ledInputs'])if(b[k])H.S[k]=b[k];else delete H.S[k];
      if(b.auto&&!ready())H.S.led=false; // the guide switched the lights on, but these pads were learned without them
      H.saveS()}
    connect()},
  needsLearn:()=>!!H?.S.led&&!ready(),

  layoutSlot:(ch,note)=>{const keys=layoutKeys();return keys?keys.indexOf(ch+':'+note):null},
  saveLayout:(keys,from=8)=>{if(!outModel?.default_pads)return false;const k=keepRest(keys,from);if(k.some(v=>v&&!/^1:[1-8][1-8]$/.test(v))||new Set(k.filter(Boolean)).size!==k.filter(Boolean).length)return false;H.S.ledLayouts={...H.S.ledLayouts,[deviceKey()]:k,[current().id]:k};H.saveS();idle();return true},
  // Choosing sound back is the newer wish, so it replaces the lights.
  soundBack(){if(!H?.S.led||!H.S.fb||H.S.fb==='off')return false;H.S.led=false;H.saveS();connect();return true},
  resetLayout:()=>{if(!outModel?.default_pads)return;const layouts={...H.S.ledLayouts};delete layouts[deviceKey()];delete layouts[current().id];H.S.ledLayouts=layouts;H.saveS();idle()},
  setupHelp:()=>H?help(current()):'',
  defaultPadSlot:(ch,note)=>{const s=H&&current().start_pads;return s?s.notes.indexOf(note):null},
  init(h){generation++;release();unwatch();access=null;H=h;names=[];migrateLight();render();if(!pagehideBound){addEventListener('pagehide',()=>{vsStop(false);release()});pagehideBound=true}},
  ports(n){if(!H||String(n)===String(names))return;if(!cal){release()}const old=portKey();names=n;const key=portKey();
    if(key&&key!==old){const saved=H.S.devProfiles?.[key];
      if(saved||old||Object.keys(H.S.devProfiles||{}).length){const next=saved||(detect(names).id===H.S.devId?H.S.devId:'auto');if(next!==H.S.devId){generation++;release();H.S.led=false;H.S.ledOut='';H.S.ledPortManual=false;}H.S.devId=next;H.saveS()}
      else if(H.S.devId&&H.S.devId!=='auto'){H.S.devProfiles={[key]:H.S.devId};H.saveS()}}
    swapPads(n);autoLight();
    render();if(H.S.led)connect()},
  relang(){if(H)render()},
  refresh(){if(H){if(H.S.input==='midi')H.scan();render();if(H.S.led)connect()}}};
window.mbLed={reassert(){if(vsActive){vsReassert();return}reassertSingle();if(out)resync()},vsOptions,vsTest,vsStart,vsStop,vsEvent,vsWinner,show:showState,active:()=>!!out&&ready(),clear,idle,
  hit:lane=>{if(performance.now()>waveUntil)flash(lane,outModel?.hit,110)},miss:lane=>flash(lane,outModel?.miss,220),
  wave:color=>{if(!out||!ready())return;stopWave();waveUntil=color===5?0:performance.now()+700;for(let i=0;i<count();i++)flash(i,color===5?outModel?.miss:outModel?.streak,color===5?260:700);
    if(color!==5)showStreak=performance.now();
    if(color===5||show||!current().id.startsWith('novation-launchpad'))return;
    const p=outModel,active=new Set(Array.from({length:count()},(_,i)=>+(layoutKeys()?.[i]||H.padKey(i)||':-1').split(':')[1]));
    for(let r=0;r<8;r++)waveTimers.push(setTimeout(()=>{if(outModel!==p)return;for(let c=0;c<8;c++){const n=p.layout==='legacy'?r*16+c:(r+1)*10+c+1;if(active.has(n))continue;put(n,p.streak);waveNotes.add(n)}},r*35));
    waveTimers.push(setTimeout(stopWave,700));}};
})();
