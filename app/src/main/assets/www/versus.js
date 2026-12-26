/* SPDX-License-Identifier: MIT — local split-screen coordinator. */
(function(){
'use strict';
const BASE_KEY='bb_versusSettingsV1';
const overlap=(a,b)=>a&&b&&(a.device===b.device||a.device==='*'||b.device==='*')&&a.note===b.note;
const modeNames={virtual:['Touch','Touch'],keyboard:['Datortangenter','Computer keys'],gamepad:['Handkontroll','Gamepad'],midi:['MIDI','MIDI']};
const diffs=['veryeasy','easy','medium','adv','hard'];
const diffNames=['Mycket lätt','Lätt','Mellan','Svår','Expert'];
function role(){
  const n=Number(new URLSearchParams(location.search).get('bbvs'));
  try{return (n===1||n===2)&&parent!==window&&parent.__bbVersus?.accept(n,window)?n:0}catch(e){return 0}
}
function validBinding(mode,b){
  if(mode==='keyboard')return typeof b==='string'&&b.length>0;
  if(mode==='gamepad')return b&&Number.isInteger(b.device)&&b.device>=0&&Number.isInteger(b.button)&&b.button>=0;
  if(mode==='midi')return b&&typeof b.device==='string'&&/^\d+:\d+$/.test(b.note);
  return true;
}
function conflict(mode,a,b){
  if(mode==='keyboard')return a===b;
  if(mode==='gamepad')return a.device===b.device&&a.button===b.button;
  if(mode==='midi')return overlap(a,b);
  return false
}
function validate(configs){
  for(const [i,c] of configs.entries()){
    if(!c||!['virtual','keyboard','gamepad','midi'].includes(c.mode)||!diffs.includes(c.diff)||!Number.isFinite(c.offset)||Math.abs(c.offset)>500)return {player:i,reason:'config'};
    if(c.mode==='virtual')continue;
    const k=c.maps?.[c.mode];
    if(!Array.isArray(k)||k.length!==4||!k.every(v=>validBinding(c.mode,v)))return {player:i,reason:'mapping'};
    for(let n=0;n<4;n++)for(let m=0;m<n;m++)if(conflict(c.mode,k[n],k[m]))return {player:i,reason:'duplicate'};
  }
  const [a,b]=configs;
  if(a.mode===b.mode&&a.mode!=='virtual'&&a.maps[a.mode].some(x=>b.maps[b.mode].some(y=>conflict(a.mode,x,y))))return {player:1,reason:'shared'};
  return null
}
function create(host){
  const tvMode=host.tvMode===true,KEY=tvMode?'bb_tvVersusSettingsV1':BASE_KEY;
  let draft=null,setupOnly=false,setupStep=0,layout='side',active=false,phase='closed',configs=[],data=null,frames=[],players=[],results=[],learn=null,cal=null,
    source=null,sourceGain=null,startAt=0,frozen=-2.5,serial=0,raf=0,padDown=new Map(),resumeTimer=0,lockMidi=false;
  const en=()=>host.settings().lang==='en',tr=(sv,english)=>en()?english:sv, t=host.translate;
  const cleanGuest=v=>typeof v==='string'?Array.from(v.replace(/[\x00-\x1f\x7f]/g,'').trim()).slice(0,16).join(''):'';
  const name=i=>i===0?host.profile()||tr('Spelare 1','Player 1'):cleanGuest(configs[1]?.guestName)||tr('Gäst','Guest');
  const root=document.createElement('section');root.id='bbVersusRoot';root.hidden=true;
  root.innerHTML='<div class="vsSetup"><div class="vsPanel"><h2>Versus</h2><p class="vsIntro"></p><label class="vsField vsLayoutRow"><span class="vsLayoutLabel"></span><select class="vsLayout"><option value="side">Side-by-side</option><option value="above">Above-below</option></select></label><div class="vsCards"></div><p class="vsStatus" role="status" aria-live="polite"></p><div class="vsActions"><button class="alt vsBack"></button><button class="vsGo"></button></div></div></div><div class="vsStage" hidden><div class="vsBar"><b class="vsName1"></b><span class="vsTitle">Versus</span><button class="alt vsPause"></button><b class="vsName2"></b></div><div class="vsFrames"></div><div class="lyric vsLyric" aria-hidden="true" hidden></div><div class="vsOverlay" hidden><div class="vsMirror"></div><div class="vsPanel"><h2 class="vsOverlayTitle"></h2><p class="vsOverlayStatus"></p><div class="vsActions"></div></div></div></div>';
  document.body.append(root);
  const el=s=>root.querySelector(s), setup=el('.vsSetup'),stage=el('.vsStage'),cards=el('.vsCards'),status=el('.vsStatus'),overlay=el('.vsOverlay'),overlayActions=overlay.querySelector('.vsActions'),frameBox=el('.vsFrames'),lyric=el('.vsLyric');
  function stopAudio(){if(source){try{source.stop()}catch(e){}try{source.disconnect()}catch(e){}source=null}if(sourceGain){try{sourceGain.disconnect()}catch(e){}sourceGain=null}}
  function position(perf){
    if(phase==='running'||phase==='resume')return host.heard(perf)-startAt;
    return frozen;
  }
  function audioStart(elapsed,delay){
    stopAudio();
    const ctx=host.audio(),seg=data.song.seg,span=seg.b-seg.a,rate=seg.rate||1,total=span*seg.loops;
    startAt=ctx.currentTime+delay-elapsed;
    const pos=Math.max(0,elapsed)*rate;
    if(pos>=total)return;
    const s=source=ctx.createBufferSource(),g=sourceGain=ctx.createGain();s.buffer=data.buffer;s.playbackRate.value=rate;
    g.gain.value=1;s.connect(g);g.connect(host.output());
    const when=Math.max(ctx.currentTime+delay,startAt),offset=pos%span;
    if(seg.loops>1){s.loop=true;s.loopStart=seg.a;s.loopEnd=seg.b;s.start(when,seg.a+offset);s.stop(when+(total-pos)/rate)}
    else s.start(when,seg.a+offset,span-offset);
  }
  function makeConfig(i){
    const s=host.settings(),primaryPad=tvMode&&s.input==='keyboard'&&s.keyMaps[4].every(k=>/^Pad\d+$/.test(k.code)),mode=i===0?(primaryPad?'gamepad':tvMode&&s.input==='virtual'?'keyboard':s.input):(tvMode?'gamepad':'virtual'),off=mode==='virtual'?(s.touchMs??s.offsetMs):(mode==='keyboard'||mode==='gamepad')?(s.keyMs??s.offsetMs):(s.offsetMs||0)+(s.padMs||0);
    return {mode,led:!!s.led,diff:s.diff,mine:!!host.chartMine(),offset:i===0?Math.round(off||0):0,maps:{
      keyboard:i===0?(tvMode&&s.keyMaps[4].some(k=>/^Pad\d+$/.test(k.code))?['ArrowLeft','ArrowDown','ArrowUp','ArrowRight']:s.keyMaps[4].map(k=>k.code)):['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'],
      midi:i===0?host.midiDefault().map(note=>note?{device:'*',note}:null):[null,null,null,null],
      gamepad:Array.from({length:4},(_,button)=>({device:tvMode&&i===1&&!primaryPad?0:i,button:primaryPad&&i===0?Number(s.keyMaps[4][button].code.slice(3)):button}))
    }}
  }
  function saved(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
  function loadConfigs(){
    const x=saved(),a=makeConfig(0),b=makeConfig(1);
    // Keep both Versus configurations separate from solo settings.
    if(x?.[1]&&x[1].maps&&modeNames[x[1].mode]&&diffs.includes(x[1].diff)&&Number.isFinite(x[1].offset)&&Object.keys(b.maps).every(k=>Array.isArray(x[1].maps[k])&&x[1].maps[k].length===4))Object.assign(b,x[1],{maps:{...b.maps,...x[1].maps}});
    if(x?.[0]&&x[0].maps&&modeNames[x[0].mode]&&diffs.includes(x[0].diff)&&Number.isFinite(x[0].offset)&&Object.keys(a.maps).every(k=>Array.isArray(x[0].maps[k])&&x[0].maps[k].length===4))Object.assign(a,x[0],{maps:{...a.maps,...x[0].maps}});
    if(tvMode){if(a.mode==='virtual')a.mode='keyboard';if(b.mode==='virtual')b.mode='gamepad'}
    b.guestName=cleanGuest(b.guestName);return [a,b]
  }
  function bindingLabel(mode,b){
    if(!b)return '—';
    if(mode==='keyboard')return host.keyboardLabel(b);
    if(mode==='gamepad')return 'G'+(b.device+1)+' · '+(tvMode&&host.tvButtonLabel?host.tvButtonLabel(b.button):'B'+(b.button+1));
    return (b.name?b.name+' · ':b.device==='*'?'':b.device+' · ')+b.note
  }
  function message(s){status.textContent=s}
  function render(){
    cards.replaceChildren();
    configs.forEach((c,i)=>{
      if(setupOnly&&i!==setupStep)return;
      const card=document.createElement('div');card.className='vsCard';
      const title=document.createElement('h3');title.textContent=(i+1)+' · '+name(i);card.append(title);
      const note=document.createElement('small');note.textContent=i?tr('Gästresultatet sparas inte','Guest results are not saved'):tr('Resultat sparas på ditt smeknamn','Results are saved to your nickname');card.append(note);
      function row(label,control){const r=document.createElement('label');r.className='vsField';const x=document.createElement('span');x.textContent=label;r.append(x,control);card.append(r)}
      function select(opts,val,change){const s=document.createElement('select');for(const [v,label] of opts){const o=document.createElement('option');o.value=v;o.textContent=label;s.append(o)}s.value=val;s.onchange=()=>change(s.value);return s}
      if(i===1){const input=document.createElement('input');input.type='text';input.maxLength=32;input.value=c.guestName||'';input.placeholder=tr('Gäst','Guest');input.oninput=()=>{c.guestName=cleanGuest(input.value);title.textContent=(i+1)+' · '+name(i)};input.onchange=()=>{input.value=c.guestName};row(tr('Smeknamn','Nickname'),input)}
      row(tr('Styrning','Controls'),select(Object.entries(modeNames).filter(([v])=>!tvMode||v!=='virtual').map(([v,n])=>[v,n[en()?1:0]]),c.mode,v=>{c.mode=v;cancelCal();learn=null;message('');render();if(v==='midi')connectMidi()}));
      row(tr('Svårighet','Difficulty'),select(diffs.map((v,n)=>[v,t(diffNames[n])]),c.diff,v=>{c.diff=v}));
      row(tr('Noter','Chart'),select([['auto',tr('Automatiska','Automatic')],['mine',tr('Egna (om finns)','Custom (if available)')]],c.mine?'mine':'auto',v=>{c.mine=v==='mine'}));
      if(c.mode!=='virtual'){
        const group=document.createElement('div');group.className='vsBindings';
        for(let lane=0;lane<4;lane++){
          const b=document.createElement('button');b.type='button';b.className='alt';b.textContent=(lane+1)+' · '+bindingLabel(c.mode,c.maps[c.mode][lane]);
          if(learn?.i===i&&learn.lane===lane)b.classList.add('vsLearning');
          b.onclick=()=>{cancelCal();learn={i,lane};if(c.mode==='midi')connectMidi();render();message(tr('Aktivera pad ','Press pad ')+(lane+1));document.activeElement?.blur()};group.append(b)
        }
        card.append(group);
        const b=document.createElement('button');b.type='button';b.className='alt vsLearn';b.textContent=tr('Lär in alla fyra','Learn all four');b.onclick=()=>{cancelCal();learn={i,lane:0,all:true};if(c.mode==='midi')connectMidi();render();message(tr('Aktivera pad 1','Press pad 1'));document.activeElement?.blur()};card.append(b)
      }
      if(c.mode==='midi'){
        const led=document.createElement('input');led.type='checkbox';led.checked=!!c.led;led.onchange=()=>{c.led=led.checked;render()};row(tr('Lampor på padsen (Beta)','Pad lights (Beta)'),led);
        Promise.resolve(host.midiGuide?.(c)).then(g=>{if(!g||!card.isConnected)return;const d=document.createElement('details'),s=document.createElement('summary'),pic=document.createElement('div'),ol=document.createElement('ol');d.className='mbGuide';s.textContent=g.title;pic.className='mbPic';pic.innerHTML=g.svg;ol.className='mbSteps';for(const t of [...g.steps,g.note].filter(Boolean)){const li=document.createElement('li');li.textContent=t;ol.append(li)}d.append(s,pic,ol);card.append(d)}).catch(()=>{});
        if(c.led){const port=select([['',tr('Auto','Auto')]],'',()=>{});row(tr('LED-utgång','LED output'),port);Promise.resolve(host.ledOptions?.(c)||[]).then(opts=>{if(!port.isConnected)return;for(const x of opts){const o=document.createElement('option');o.value=x.id;o.textContent=x.name;port.append(o)}port.value=c.ledOutput||'';port.onchange=()=>{c.ledOutput=port.value;c.ledConfirmed=false}}).catch(e=>message(String(e)));
        const channel=select([['0',tr('Profilstandard','Profile default')],...Array.from({length:16},(_,j)=>[String(j+1),String(j+1)])],String(c.ledChannel||0),v=>{c.ledChannel=+v;c.ledConfirmed=false});row(tr('LED-kanal','LED channel'),channel);
        const test=document.createElement('button');test.textContent=tr('Testa LED-färger','Test LED colors');test.onclick=async()=>{test.disabled=true;try{await host.ledTest(c);c.ledConfirmed=window.confirm(tr('Lyste rätt pad i tre färger?','Did the correct pad light in three colors?'));message(c.ledConfirmed?tr('LED bekräftad','LED confirmed'):tr('Prova en annan port eller kanal','Try another port or channel'))}catch(e){message(String(e))}finally{test.disabled=false}};card.append(test)}
      }
      const offset=document.createElement('input');offset.type='number';offset.min=-500;offset.max=500;offset.step=1;offset.value=c.offset;offset.onchange=()=>{c.offset=Math.max(-500,Math.min(500,Math.round(Number(offset.value)||0)));offset.value=c.offset};
      row(tr('Timing (ms)','Timing (ms)'),offset);
      const calButton=document.createElement('button');calButton.className='alt';calButton.textContent=cal?.i===i?tr('Avbryt kalibrering','Cancel calibration'):tr('Kalibrera','Calibrate');calButton.onclick=()=>cal?.i===i?(cancelCal(),render(),message('')):startCal(i);card.append(calButton);
      if(cal?.i===i&&c.mode==='virtual'){
        const pad=document.createElement('button');pad.className='vsCalPad';pad.textContent=tr('Tryck i takt','Tap to the beat');pad.onpointerdown=e=>{e.preventDefault();calTap(i,performance.now())};card.append(pad)
      }
      cards.append(card)
    })
  }
  async function connectMidi(){
    if(lockMidi)return;lockMidi=true;
    try{const a=await host.midi();if(active&&phase==='setup'&&!a?.inputs?.size)message(tr('Anslut en MIDI-enhet och tillåt MIDI.','Connect a MIDI device and allow MIDI.'))}finally{lockMidi=false}
  }
  function assign(i,mode,b){
    const l=learn;if(!l||l.i!==i||configs[i].mode!==mode)return;
    const map=configs[i].maps[mode];if(mode==='midi'){configs[i].ledConfirmed=false;if(map[l.lane]?.device!==b.device)configs[i].ledOutput=''}map[l.lane]=b;
    if(l.all&&l.lane<3){learn={...l,lane:l.lane+1};message(tr('Aktivera pad ','Press pad ')+(learn.lane+1))}
    else{learn=null;message(tr('Koppling klar.','Mapping ready.'))}
    render();
  }
  function cancelCal(){if(cal){cal.os.forEach(o=>{try{o.stop()}catch(e){}});clearTimeout(cal.timer);cal=null}}
  function startCal(i){
    learn=null;cancelCal();const c=configs[i],ctx=host.audio();if(c.mode==='midi')connectMidi();
    const first=ctx.currentTime+.8,per=.6,os=[];cal={i,first,per,taps:[],last:-Infinity,os,timer:0};
    for(let n=0;n<20;n++){
      const at=first+n*per,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=1200;g.gain.setValueAtTime(.22,at);g.gain.exponentialRampToValueAtTime(.001,at+.05);o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+.06);os.push(o)
    }
    cal.timer=setTimeout(()=>{if(cal?.i===i){cancelCal();render();message(tr('Kalibreringen tog för lång tid. Försök igen.','Calibration timed out. Try again.'))}},14000);
    render();message(tr('Slå i takt med klicken – 0/12','Tap to the clicks – 0/12'));document.activeElement?.blur();
  }
  function calTap(i,at){
    if(!cal||cal.i!==i)return;
    const elapsed=host.heard(at)-cal.first,beat=Math.round(elapsed/cal.per),d=elapsed-beat*cal.per;
    if(beat<0||beat>=20||beat<=cal.last||Math.abs(d)>.24)return;
    cal.last=beat;cal.taps.push(d*1000);
    message(tr('Slå i takt med klicken – ','Tap to the clicks – ')+cal.taps.length+'/12');
    if(cal.taps.length===12){const a=cal.taps.slice().sort((x,y)=>x-y);configs[i].offset=Math.round((a[5]+a[6])/2);cancelCal();render();message(tr('Kalibrering klar: ','Calibration complete: ')+configs[i].offset+' ms')}
  }
  function route(mode,b,down,at,id,vel){
    if(!active)return;
    if(phase==='setup'){
      if(!down)return;
      if(learn&&configs[learn.i].mode===mode){assign(learn.i,mode,b);return}
      if(cal&&configs[cal.i].mode===mode&&configs[cal.i].maps[mode].some(x=>x&&conflict(mode,x,b)))calTap(cal.i,at);
      return
    }
    if(phase!=='running')return;
    configs.forEach((c,i)=>{
      if(c.mode!==mode||results[i])return;
      const lane=c.maps[mode].findIndex(x=>x&&conflict(mode,x,b));
      if(lane>=0)players[i]?.input(lane,mode==='midi'?'midi':'key',down,at,id,vel)
    })
  }
  function key(e,down){
    if(!active)return;
    const code=host.keyboardCode(e);
    if(code==='Escape'&&down&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();back();return}
    if(!code||!host.validKey(code)||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.repeat)return;
    if(phase==='setup'&&!learn&&!cal&&/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target?.tagName))return;
    if(phase==='setup'&&learn&&configs[learn.i].mode!=='keyboard'||phase==='setup'&&cal&&configs[cal.i].mode!=='keyboard')return;
    if(configs.some(c=>c.mode==='keyboard')){e.preventDefault();e.stopImmediatePropagation();route('keyboard',code,down,performance.now(),code)}
  }
  function midi(e){
    const [s,n,v]=e.data||[],cmd=s&240;if(cmd!==128&&cmd!==144)return;
    const note=((s&15)+1)+':'+n,device=String(e.target?.id||''),b={device,note,name:String(e.target?.name||'')};
    route('midi',b,cmd===144&&v>0,host.midiTime(e),'midi:'+device+':'+note,v)
  }
  function tvInput(kind,device,button,down,at,code){
    if(!tvMode||!active)return;
    if(kind==='pad')route('gamepad',{device,button},down,at,'pad:'+device+':'+button);
    else if(code&&host.validKey(code))route('keyboard',code,down,at,code)
  }
  function tvState(){return {active,phase,capture:learn?configs[learn.i]?.mode:cal?configs[cal.i]?.mode:null}}
  function tvCancelCapture(){if(!learn&&!cal)return false;learn=null;cancelCal();render();message('');return true}
  function poll(){
    if(!active||tvMode)return;
    const now=performance.now(),seen=new Set();
    try{for(const g of navigator.getGamepads?.()||[]){if(!g)continue;g.buttons.forEach((b,button)=>{
      const id=g.index+':'+button,down=!!b.pressed;seen.add(id);
      if(padDown.get(id)!==down){padDown.set(id,down);if(down||phase==='running')route('gamepad',{device:g.index,button},down,now,'pad:'+id)}
    })}}catch(e){}
    for(const [id,down] of padDown)if(!seen.has(id)){if(down){const [device,button]=id.split(':').map(Number);route('gamepad',{device,button},false,now,'pad:'+id)}padDown.delete(id)}
    if(lyric)host.lyric?.(lyric,phase==='running'?position():null,data?.song.seg);
    raf=requestAnimationFrame(poll)
  }
  function buttons(defs){
    overlayActions.replaceChildren();
    for(const [label,fn] of defs){const b=document.createElement('button');b.textContent=label;b.onclick=fn;overlayActions.append(b)}
  }
  function overlayShow(title,desc,defs=[]){
    overlay.classList.remove('vsResult');overlay.hidden=false;el('.vsOverlayTitle').textContent=title;el('.vsOverlayStatus').textContent=desc;buttons(defs);
    const mirror=el('.vsMirror');mirror.replaceChildren();if(layout==='above'){const panel=document.createElement('div');panel.className='vsPanel';const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.className='vsMirrorStatus';p.textContent=desc;const a=document.createElement('div');a.className='vsActions';for(const [label,fn] of defs){const b=document.createElement('button');b.textContent=label;b.onclick=fn;a.append(b)}panel.append(h,p,a);mirror.append(panel)}
  }
  function destroyFrames(){for(const p of players)try{p?.dispose()}catch(e){}players=[];frames=[];frameBox.replaceChildren()}
  function close(){
    if(!active)return;serial++;host.ledStop?.();clearTimeout(resumeTimer);cancelCal();stopAudio();destroyFrames();cancelAnimationFrame(raf);padDown.clear();learn=null;active=false;phase='closed';root.hidden=true;overlay.hidden=true;data=null;
    document.body.classList.remove('bb-versus-host');host.returned()
  }
  function open(configure=false){
    if(active||(!configure&&host.mode()!=='song'))return;
    setupOnly=configure;setupStep=0;setup.classList[setupOnly?'add':'remove']('vsWizard');try{layout=localStorage.getItem(KEY+':layout')==='above'?'above':'side'}catch(e){layout='side'}
    if(tvMode)layout='side';
    el('.vsLayoutRow').hidden=tvMode||setupOnly;el('.vsLayoutLabel').textContent=tr('Spelplaner','Playfields');el('.vsLayout').value=layout;
    host.audio();active=true;phase='setup';host.stopMenu();root.hidden=false;stage.hidden=true;setup.hidden=false;configs=!setupOnly&&draft||loadConfigs();learn=null;
    el('.vsIntro').textContent=tr('Samma låt, två spelplaner med fyra pads var. Välj styrning och svårighet för varje spelare.','One song, two playfields with four pads each. Choose controls and difficulty for each player.');
    el('.vsBack').textContent=tr('Tillbaka','Back');el('.vsGo').textContent=setupOnly?tr('Nästa: spelare 2','Next: player 2'):tr('Starta Versus','Start Versus');message('');render();
    if(configs.some(c=>c.mode==='midi'))connectMidi();if(!tvMode)poll()
  }
  function waitPlayers(token){
    return new Promise((resolve,reject)=>{
      const begin=performance.now();const tick=()=>{
        if(token!==serial)return reject(Error('Cancelled'));
        if(players[0]&&players[1])return resolve();
        if(performance.now()-begin>45000)return reject(Error('Player views did not load'));
        setTimeout(tick,100)
      };tick()
    })
  }
  function badOrientation(){return layout==='above'&&typeof window.innerHeight==='number'&&window.innerHeight<520&&window.innerWidth>window.innerHeight}
  function rotationPause(){
    overlayShow(tr('Vänd enheten','Rotate device'),tr('Vänd tillbaka till stående läge för att fortsätta.','Rotate back to portrait to continue.'),[[tr('Fortsätt','Resume'),resume],[tr('Avsluta','Quit'),close]]);
  }
  function checkOrientation(){
    if(!active||!badOrientation())return;
    if(phase==='running'||phase==='resume'){pause();rotationPause()}
  }
  async function start(){
    if(phase!=='setup')return;
    if(!setupOnly&&badOrientation()){message(tr('Vänd enheten till stående läge eller välj Side-by-side.','Rotate your device to portrait or choose Side-by-side.'));return}
    if(setupOnly&&setupStep===0){cancelCal();learn=null;setupStep=1;el('.vsGo').textContent=tr('Spara kontroller','Save controls');message('');render();return}
    const err=validate(configs);
    if(err){if(setupOnly){setupStep=err.player;el('.vsGo').textContent=setupStep===0?tr('Nästa: spelare 2','Next: player 2'):tr('Spara kontroller','Save controls');render()}message(tr('Spelare ','Player ')+(err.player+1)+': '+(err.reason==='shared'?tr('Kontrollerna överlappar. Välj olika pads eller enheter.','Controls overlap. Choose separate pads or devices.'):tr('Koppla fyra olika pads och välj giltig timing.','Map four distinct pads and choose valid timing.')));return}
    if(!setupOnly&&configs.some(c=>!host.valid(c))){message(tr('En spelare har inga noter i avsnittet. Byt svårighet eller chart.','One player has no notes in this section. Change difficulty or chart.'));return}
    if(configs.some(c=>c.mode==='midi')){const a=await host.midi();if(!active||phase!=='setup')return;if(!a?.inputs?.size){message(tr('Ingen MIDI-enhet ansluten.','No MIDI device connected.'));return}
      for(const c of configs.filter(c=>c.mode==='midi'))if(c.maps.midi.some(b=>b.device!=='*'&&!a.inputs.has(b.device))){message(tr('En inlärd MIDI-enhet saknas. Lär in på nytt.','A mapped MIDI device is missing. Learn again.'));return}}
    if(configs.some(c=>c.mode==='gamepad')){const gp=tvMode?host.tvControllers():Array.from(navigator.getGamepads?.()||[]);if(configs.filter(c=>c.mode==='gamepad').some(c=>c.maps.gamepad.some(b=>!gp[b.device]?.buttons[b.button]))){message(tr('Aktivera handkontrollen och lär in fyra knappar.','Activate the gamepad and learn four buttons.'));return}}
    if(setupOnly){try{localStorage.setItem(KEY,JSON.stringify(configs))}catch(e){message(tr('Kunde inte spara','Could not save'));return}close();host.configured?.();return}
    if(layout==='above')stage.classList.add('vsAbove');else stage.classList.remove('vsAbove');
    host.audio();cancelCal();learn=null;phase='loading';const token=++serial;message('');setup.hidden=true;stage.hidden=false;document.body.classList.add('bb-versus-host');
    el('.vsName1').textContent='1 · '+name(0);el('.vsName2').textContent='2 · '+name(1);el('.vsPause').textContent=tr('Paus','Pause');el('.vsPause').disabled=true;
    overlayShow(tr('Laddar Versus…','Loading Versus…'),tr('Förbereder båda spelplanerna.','Preparing both playfields.'),[[tr('Avbryt','Cancel'),close]]);
    try{
      data=await host.song();if(token!==serial)return;
      try{localStorage.setItem(KEY,JSON.stringify(configs))}catch(e){}
      frames=[1,2].map(n=>{const f=document.createElement('iframe');f.title=tr('Spelare ','Player ')+n;return f});
      frames.forEach((f,i)=>{frameBox.append(f);const url=new URL(location.href);url.search='?bbvs='+(i+1);url.hash='';f.src=url.href});
      await waitPlayers(token);if(token!==serial)return;
      await startRound(token);
    }catch(e){if(token===serial)error(e)}
  }
  async function startRound(token){
    phase='loading';results=[];frozen=-2.5;stopAudio();
    if(!await host.readyAudio()||token!==serial||document.hidden){if(token===serial)throw Error('Audio unavailable');return}
    await host.ledStart?.(configs);if(token!==serial)return;
    players.forEach((p,i)=>{p.prepare(data,{...configs[i],playerName:name(i)})});
    if(token!==serial)return;
    audioStart(-2.5,.1);phase='running';players.forEach(p=>p.begin());overlay.hidden=true;el('.vsPause').disabled=false;checkOrientation();
  }
  function error(e){host.ledStop?.();console.error('Versus',e);stopAudio();phase='error';el('.vsPause').disabled=true;overlayShow(tr('Versus kunde inte starta','Versus could not start'),String(e?.message||e),[[tr('Tillbaka','Back'),close]])}
  function pause(){
    if(!active)return;
    if(phase==='resume'){clearTimeout(resumeTimer);stopAudio();phase='paused'}
    else if(phase==='running'){frozen=position();phase='paused';stopAudio();players.forEach(p=>p?.suspend())}
    else return;
    host.ledReassert?.();el('.vsPause').disabled=true;
    overlayShow(tr('Paus','Paused'),tr('Båda spelarna är pausade.','Both players are paused.'),[[tr('Fortsätt','Resume'),resume],[tr('Börja om','Restart'),rematch],[tr('Visa resultat','Show results'),finish],[tr('Avsluta','Quit'),close]])
  }
  async function resume(){
    if(phase!=='paused')return;
    if(badOrientation()){rotationPause();return}
    const token=++serial;phase='resume';overlayShow(tr('Fortsätter…','Resuming…'),'3');
    if(!await host.readyAudio()||token!==serial||phase!=='resume'){if(token===serial&&phase==='resume'){phase='paused';overlayShow(tr('Ljudet kunde inte starta','Audio unavailable'),tr('Försök igen.','Try again.'),[[tr('Fortsätt','Resume'),resume],[tr('Avsluta','Quit'),close]])}return}
    try{audioStart(frozen,3)}catch(e){error(e);return}
    function tick(){
      if(phase!=='resume'||token!==serial)return;
      const left=frozen-position();el('.vsOverlayStatus').textContent=String(Math.max(1,Math.ceil(left)));const mirrorStatus=el('.vsMirror').querySelector('.vsMirrorStatus');if(mirrorStatus)mirrorStatus.textContent=el('.vsOverlayStatus').textContent;
      if(left>0){resumeTimer=setTimeout(tick,40);return}
      phase='running';host.ledReassert?.();players.forEach(p=>p?.resume());el('.vsPause').disabled=false;overlay.hidden=true
    }tick()
  }
  function rematch(){
    if(!['paused','results'].includes(phase))return;
    const token=++serial;phase='loading';overlayShow(tr('Förbereder…','Preparing…'),'');
    startRound(token).catch(e=>{if(token===serial)error(e)})
  }
  function finish(){if(phase!=='paused')return;players.forEach(p=>p?.finish())}
  function done(n,r){
    if(!active||results[n-1])return;
    results[n-1]=r;
    if(!results[0]||!results[1])return;
    stopAudio();phase='results';el('.vsPause').disabled=true;
    const [a,b]=results,w=a.failed!==b.failed?(a.failed?1:0):a.score===b.score?-1:a.score>b.score?0:1;
    if(host.ledWinner)host.ledWinner(w);else host.ledStop?.();
    const headline=w<0?tr('Oavgjort!','Draw!'):name(w)+tr(' vinner!',' wins!');
    overlayShow(headline,name(0)+' '+a.score.toLocaleString()+' · '+name(1)+' '+b.score.toLocaleString(),[[tr('Spela igen','Play again'),rematch],[tr('Tillbaka','Back'),toSetup],[tr('Till låten','Back to song'),close]]);
    overlay.classList.add('vsResult');
  }
  // The Versus side of the song menu: who plays, with what and how hard. Pads and calibration stay in the full setup.
  function menu(box,fresh){
    if(fresh||!draft)draft=loadConfigs();
    const make=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
    const pick=(opts,val,change)=>{const s=make('select',{},...opts.map(([value,textContent])=>make('option',{value,textContent})));s.value=val;s.onchange=()=>change(s.value);return s};
    // An unfinished setup is kept for this song only: a stored one must always be playable.
    const keep=()=>{if(!validate(draft))try{localStorage.setItem(KEY,JSON.stringify(draft))}catch(e){}};
    try{layout=localStorage.getItem(KEY+':layout')==='above'?'above':'side'}catch(e){layout='side'}
    configs=draft;
    box.replaceChildren(...draft.map((c,i)=>{
      const title=make('b',{textContent:name(i)}),card=make('div',{className:'duelCard'},title);
      if(i){const input=make('input',{type:'text',maxLength:32,value:c.guestName||'',placeholder:tr('Gäst','Guest'),oninput:()=>{c.guestName=cleanGuest(input.value);title.textContent=name(i)},onchange:()=>{input.value=c.guestName;keep()}});input.onkeydown=e=>e.stopPropagation();title.textContent=name(i);card.append(make('label',{},tr('Smeknamn','Nickname'),input))}
      else card.append(make('small',{textContent:tr('Resultatet sparas på ditt smeknamn','The result is saved to your nickname')}));
      card.append(make('label',{},tr('Styrning','Controls'),pick(Object.entries(modeNames).filter(([v])=>!tvMode||v!=='virtual').map(([v,n])=>[v,n[en()?1:0]]),c.mode,v=>{c.mode=v;keep()})),
        make('label',{},tr('Svårighet','Difficulty'),pick(diffs.map((v,n)=>[v,t(diffNames[n])]),c.diff,v=>{c.diff=v;keep()})));
      return card}));
    if(!tvMode)box.append(make('label',{className:'duelLayout'},tr('Spelplaner','Playfields'),pick([['side',tr('Sida vid sida','Side by side')],['above',tr('Mitt emot varandra','Face to face')]],layout,v=>{layout=v;try{localStorage.setItem(KEY+':layout',v)}catch(e){}})));
  }
  // Straight into the round. If something is missing the full setup stays open and says what.
  function play(){open();if(active&&phase==='setup'&&!setupOnly)return start()}
  // One step back from the results: the Versus setup, to change controls, difficulty or layout.
  function toSetup(){close();open()}
  function back(){
    if(phase==='running'||phase==='resume')pause();
    else if(phase==='paused')resume();
    else close()
  }
  el('.vsLayout').onchange=()=>{layout=el('.vsLayout').value==='above'?'above':'side';try{localStorage.setItem(KEY+':layout',layout)}catch(e){}};
  el('.vsBack').onclick=()=>{if(setupOnly&&setupStep===1){cancelCal();learn=null;setupStep=0;el('.vsGo').textContent=tr('Nästa: spelare 2','Next: player 2');message('');render()}else close()};el('.vsGo').onclick=start;el('.vsPause').onclick=pause;
  window.addEventListener('keydown',e=>key(e,true),true);window.addEventListener('keyup',e=>key(e,false),true);
  window.addEventListener('resize',checkOrientation);
  window.addEventListener('orientationchange',checkOrientation);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause()});
  window.__bbVersus={accept:(n,w)=>active&&frames[n-1]?.contentWindow===w,audio:host.audio,output:host.output,heard:host.heard,position,
    led:(n,kind,lane)=>{if(active&&phase==='running')host.ledEvent?.(n,kind,lane)},
    ready:(n,p)=>{if(active&&frames[n-1])players[n-1]=p},key,pause,done,fail:(n,e)=>{if(active&&phase!=='error')error(Error('Player '+n+': '+e))}};
  return {get active(){return active},open,menu,play,pause,back,midi,tvState,tvInput,tvCancelCapture}
}
window.BBVersus={role,create,validate,conflict};
})();
