/* SPDX-License-Identifier: MIT — independent Studio project lifecycle, local audio and overview. */
'use strict';
let studioImportedDuration=null,studioAudioLabel='',studioWavePeaks=null,studioDensity=null,studioCountRef=null,studioWaveDrag=null;
let studioNodes=new Set(),studioNoteSchedule=null,studioNoise=null,studioMasterGain=null;
const AUDIO_MAX=256*1024*1024,CHART_MAX=16*1024*1024,DRAFT_KEY='draft';
let studioHasDraft=!!studioGet(DRAFT_KEY);
const STUDIO_NAMES={sv:['Kick','Virvel','Clap','Hat','Öppen','Låg tom','Hög tom','Crash'],en:['Kick','Snare','Clap','Hat','Open hat','Low tom','High tom','Crash']};
function studioMessage(key,...args){ceMessage(T(key,...args))}
function studioIsDirty(){return ce.dirty}
function studioReplaceAllowed(){return !studioIsDirty()||studioConfirm(T('Vill du ersätta det aktuella notarket? Osparade ändringar försvinner.'))}
function studioBusy(flag){if(flag){ceCancelDrag();ceStop()}ce.busy=flag;document.body.setAttribute('aria-busy',String(flag));ceSync()}
function studioProgress(p,label){
  const progress=$('studioProgress');progress.hidden=false;progress.value=Math.max(0,Math.min(100,p*100));
  if(label!=null)$('studioAnalysisStatus').textContent=label
}
function studioSync(){
  const blocked=ce.busy||chartFileBusy;
  for(const id of ['studioAudioButton','studioChartButton','studioNew','studioDemo','studioTitle','studioDuration','studioCursor','studioEngine','studioDiff','studioProfile','studioRestore','studioZoomIn','studioZoomOut','studioClicks','studioVolume'])$(id).disabled=blocked;
  $('studioDuration').disabled=blocked||!!game.buf;$('studioAnalyze').disabled=blocked||!game.buf;$('studioAnalyzeOnly').disabled=blocked||!game.buf;
  $('studioAlign').disabled=blocked||!game.raw||!ce.notes.length;$('ceRestore').disabled=blocked||!game.raw;
  $('ceSave').disabled=blocked;$('ceBack').disabled=blocked;
  $('cePlay').disabled=blocked||(!game.buf&&!ce.notes.length);
  $('ceTestRange').disabled=blocked||(!game.buf&&!ce.notes.length)||ce.b<=ce.a+.01;
  $('ceTestAll').disabled=blocked||(!game.buf&&!ce.notes.length);
  $('ceExport').disabled=$('ceMidi').disabled=blocked||!ce.notes.length;
  $('studioRestore').disabled=blocked||!studioHasDraft;
  $('studioTitle').value=game.song;$('studioDuration').value=String(Math.round(game.dur*1000)/1000);
  $('studioCursor').max=String(game.dur);
  if(document.activeElement!==$('studioCursor'))$('studioCursor').value=ce.cursor.toFixed(3);
  $('studioAudioName').textContent=studioAudioLabel||T('Ingen ljudfil laddad');
  $('studioViewLabel').textContent=mmss(ce.start)+' – '+mmss(ce.start+ce.span);
  studioStats()
}
function studioStats(){
  if(studioCountRef===ce.notes&&$('studioStats').dataset.lang===S.lang)return;
  studioCountRef=ce.notes;$('studioStats').dataset.lang=S.lang;studioDensity=null;
  const counts=Array(8).fill(0);for(const n of ce.notes)counts[n.ins]++;
  const max=Math.max(1,...counts),root=$('studioStats');root.replaceChildren();
  STUDIO_NAMES[S.lang].forEach((name,i)=>{
    const row=document.createElement('div'),label=document.createElement('span'),meter=document.createElement('span'),fill=document.createElement('i'),count=document.createElement('output');
    row.className='stat-row';label.textContent=name;label.style.color='#'+ADULT_LANE_COLORS[i].toString(16).padStart(6,'0');meter.className='meter';fill.style.width=(counts[i]/max*100)+'%';fill.style.background=label.style.color;meter.appendChild(fill);count.textContent=String(counts[i]);row.append(label,meter,count);root.appendChild(row)
  })
}
function studioApplyLang(){
  document.documentElement.lang=S.lang;document.title='Beat Blobs · Chart Studio';
  for(const el of document.querySelectorAll('[data-t]'))el.textContent=T(el.dataset.t);
  $('studioLang').textContent=S.lang==='sv'?'EN':'SV';$('studioLang').setAttribute('aria-label',S.lang==='sv'?'Switch to English':'Byt till svenska');
  if(!window.BBAdtof){$('studioEngine').value='classic';$('studioEngine').options[0].disabled=true}
  ceSyncZoom();ceSync();ceDraw()
}
function studioBuildPeaks(buf){
  if(!buf){studioWavePeaks=null;return}
  const bins=2048,lo=new Float32Array(bins),hi=new Float32Array(bins),len=buf.length,channels=Array.from({length:Math.min(2,buf.numberOfChannels)},(_,i)=>buf.getChannelData(i));
  for(let i=0;i<bins;i++){let low=1,high=-1;const a=Math.floor(i/bins*len),b=Math.max(a+1,Math.floor((i+1)/bins*len)),step=Math.max(1,Math.floor((b-a)/160));
    for(let k=a;k<b&&k<len;k+=step)for(const channel of channels){const v=channel[k];if(v<low)low=v;if(v>high)high=v}
    lo[i]=Math.min(0,low);hi[i]=Math.max(0,high)
  }
  studioWavePeaks={lo,hi}
}
function studioDrawOverview(){
  const cv=$('studioWave');if(!cv||!cv.clientWidth||!cv.clientHeight)return;
  const W=Math.round(cv.clientWidth),H=Math.round(cv.clientHeight),dpr=Math.min(devicePixelRatio||1,2);
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);x.fillStyle='#0a111d';x.fillRect(0,0,W,H);
  const pos=t=>Math.max(0,Math.min(W,t/game.dur*W));
  if(ce.b>ce.a){x.fillStyle='rgba(92,185,221,.12)';x.fillRect(pos(ce.a),0,pos(ce.b)-pos(ce.a),H)}
  if(studioWavePeaks){const {lo,hi}=studioWavePeaks;x.fillStyle='#547a94';for(let i=0;i<W;i++){const j=Math.min(lo.length-1,Math.floor(i/W*lo.length));const y1=H/2-hi[j]*H*.44,y2=H/2-lo[j]*H*.44;x.fillRect(i,y1,1,Math.max(1,y2-y1))}}
  else {if(!studioDensity){const bins=new Float32Array(512);for(const n of ce.notes)bins[Math.max(0,Math.min(511,Math.floor(n.t/game.dur*512)))]++;studioDensity={bins,max:Math.max(1,...bins)}}const {bins,max}=studioDensity;x.fillStyle='#667baf';for(let i=0;i<W;i++){const h=bins[Math.min(511,Math.floor(i/W*512))]/max*(H-8);if(h)x.fillRect(i,H-3-h,1,h)}}
  const a=pos(ce.start),b=pos(ce.start+ce.span);x.fillStyle='rgba(92,219,235,.16)';x.fillRect(a,0,Math.max(2,b-a),H);x.strokeStyle='#6ddce8';x.lineWidth=1.5;x.strokeRect(a+.5,1,Math.max(2,b-a-1),H-2);
  x.fillStyle='#f0f8ff';x.fillRect(pos(ce.cursor),0,1.5,H);$('studioViewLabel').textContent=mmss(ce.start)+' – '+mmss(ce.start+ce.span)
}
function studioWaveSeek(e){
  const r=$('studioWave').getBoundingClientRect(),t=Math.max(0,Math.min(game.dur,(e.clientX-r.left)/Math.max(1,r.width)*game.dur));
  ceGo(t,false);ce.start=ceBoundStart(t-ce.span/2);ceSync();ceDraw()
}
function studioResetView(beat=.5,offset=0){
  ceCancelDrag();ce.beat=beat;ce.offset=offset;game.beatDur=beat;game.beat0=offset;ce.span=ceLimitSpan(beat*16);ce.start=0;ce.cursor=0;
  $('ceBpm').value=(60/beat).toFixed(2);$('ceOffset').value=offset.toFixed(3);ceSyncZoom();ceSetRange(0,Math.min(game.dur,ce.span));ceSetLaneView('all');ceSetPan(false);ceSetSelect(false)
}
function studioResetChart(notes,meta){
  const clean=chartClean(notes,studioDuration(meta.duration),true);
  ceCancelDrag();ceStop();game.song=meta.title||T('Namnlöst notark');game.dur=meta.duration;game.raw=meta.raw||null;game.buf=meta.buf||null;
  studioAudioLabel=meta.audioLabel||'';studioImportedDuration=meta.exactDuration??null;studioBuildPeaks(game.buf);
  S.diff=DIFF[meta.diff]?meta.diff:'hard';$('studioDiff').value=$('ceDiff').value=S.diff;
  ce.notes=clean;ce.selection.clear();ce.noteCopy=ce.copy=null;ce.undo=[];ce.redo=[];ce.dirty=!!meta.dirty;
  studioDensity=null;studioCountRef=null;studioResetView(meta.beat||.5,meta.offset||0);$('studioClicks').checked=!game.buf;
  $('studioAnalysisStatus').textContent='';$('studioProgress').hidden=true;ceSync();ceDraw()
}
function studioDuration(d){if(!Number.isFinite(d)||d<.5||d>7200)throw Error(T('Längden måste vara mellan 0,5 sekunder och 2 timmar.'));return d}
function studioGrid(meta,duration){return Number.isFinite(meta?.bpm)&&meta.bpm>=30&&meta.bpm<=400&&Number.isFinite(meta?.beatOffset)&&meta.beatOffset>=0&&meta.beatOffset<=duration?{beat:60/meta.bpm,offset:meta.beatOffset}:{beat:.5,offset:0}}
function studioAudioFits(buf,notes=ce.notes){if(notes.some(n=>n.t>=buf.duration))throw Error(T('Ljudet är kortare än de befintliga noterna. Inget har ändrats.'));if(studioImportedDuration!=null&&Math.abs(buf.duration-studioImportedDuration)>.75)throw Error(T('Notfilen har en annan låtlängd. Kontrollera att du valt rätt ljudfil.'))}
async function studioLoadAudio(file){
  if(ce.busy||!file)return;studioBusy(true);studioMessage('Laddar ljudfil…');
  try{
    if(file.size>AUDIO_MAX)throw Error(T('Ljudfilen är för stor (max 256 MB).'));
    ensureCtx();let buf;try{buf=await ctx.decodeAudioData(await file.arrayBuffer())}catch{throw Error(T('Ljudformatet stöds inte eller filen är skadad.'))}
    studioDuration(buf.duration);studioAudioFits(buf);
    const keep=ce.notes.length>0,oldTitle=game.song;game.buf=buf;game.dur=buf.duration;game.raw=null;studioAudioLabel=file.name;studioBuildPeaks(buf);
    if(!keep){game.song=file.name.replace(/\.[^.]+$/,'');ce.undo=[];ce.redo=[];studioResetView();studioImportedDuration=null}
    else {game.song=oldTitle;ce.span=ceLimitSpan(ce.span);ce.start=ceBoundStart(ce.start);ce.cursor=Math.min(game.dur,ce.cursor);ceSetRange(ce.a,ce.b);ceSyncZoom()}
    studioDensity=null;$('studioClicks').checked=false;$('studioAnalysisStatus').textContent='';$('studioProgress').hidden=true;ce.dirty=true;
    studioMessage(keep?'Ljudet laddat. Befintliga noter är oförändrade.':'Ljudet laddat. Välj analys eller öppna ett notark.')
  }catch(e){studioMessage('Kunde inte läsa filen: {0}',e.message||e)}
  finally{studioBusy(false);ceDraw()}
}
function studioReadBB(text,attached){
  const d=JSON.parse(text),length=studioDuration(d.duration);
  if(attached&&Math.abs(attached.duration-length)>.75)throw Error(T('Notfilen har en annan låtlängd. Kontrollera att du valt rätt ljudfil.'));
  const duration=attached?.duration??length,decoded=chartReadDocument(text,length);
  if(decoded.notes.some(n=>n.t>=duration))throw Error(T('Notfilen innehåller noter utanför ljudfilens längd. Inget har ändrats.'));
  return {notes:decoded.notes,duration,title:String(d.song||T('Namnlöst notark')).slice(0,160),...studioGrid(d,length),diff:d.difficulty,exactDuration:length}
}
function studioReadMidi(data,attached,title){
  const m=readMidi(data);if(!m.div||m.div>32767)throw Error(T('Ogiltig notfil'));
  const tempos=m.tracks.flatMap(t=>t.ev.filter(e=>e.tempo&&e.tempo>0)),tt=tickTimer(tempos,m.div),rb=m.tracks.find(t=>/PART DRUMS$/i.test(t.name.trim()));
  const raw=rb?rbDrums(rb,tt):gmDrums(m.tracks,tt),beat=tempos.length?Math.max(.15,Math.min(2,tempos.sort((a,b)=>a.tick-b.tick)[0].tempo/1e6)):.5;
  return studioImportedNotes(raw,attached,title,beat)
}
function studioImportedNotes(raw,attached,title,beat=.5){
  if(!raw?.length)throw Error(T('hittade inga trumnoter i filen'));
  const notes=raw.map(n=>({t:n.t,ins:n.ins,acc:n.vel>=110?1:n.vel&&n.vel<=45?-1:0,s:1})).sort((a,b)=>a.t-b.t);
  const end=notes[notes.length-1].t,duration=studioDuration(attached?.duration??Math.max(.5,end+beat*4));
  if(notes.some(n=>n.t>=duration||n.t<0))throw Error(T('Notfilen innehåller noter utanför ljudfilens längd. Inget har ändrats.'));
  return {notes:chartClean(notes,duration,true),duration,title,beat,offset:0,diff:S.diff,exactDuration:null}
}
async function studioLoadChart(file){
  if(ce.busy||!file||!studioReplaceAllowed())return;studioBusy(true);
  try{
    if(file.size>CHART_MAX)throw Error(T('Notfilen är för stor.'));
    const name=file.name.replace(/\.[^.]+$/,'').slice(0,160),attached=game.buf;
    let project;if(/\.bbchart$/i.test(file.name))project=studioReadBB(await file.text(),attached);
    else if(/\.chart$/i.test(file.name)){const text=await file.text(),tempo=Number(text.match(/^\s*\d+\s*=\s*B\s+(\d+)/m)?.[1])||120000;project=studioImportedNotes(parseChartText(text),attached,name,Math.max(.15,Math.min(2,60000/tempo)))}
    else if(/\.midi?$/i.test(file.name))project=studioReadMidi(await file.arrayBuffer(),attached,name);
    else throw Error(T('Ogiltig notfil'));
    const raw=game.raw,oldBeat=game.beatDur,oldOffset=game.beat0;studioResetChart(project.notes,{...project,buf:attached,audioLabel:studioAudioLabel,raw,dirty:true});
    if(raw){game.beatDur=oldBeat;game.beat0=oldOffset}
    studioMessage('{0} noter importerade.',ce.notes.length)
  }catch(e){studioMessage('Kunde inte läsa filen: {0}',e.message||e)}
  finally{studioBusy(false);ceDraw()}
}
async function studioAnalyze(replace=true){
  if(ce.busy||!game.buf)return;if(game.dur>1200){studioMessage('Analysen stöder ljud upp till 20 minuter. Du kan fortfarande editera längre notark.');return}
  if(replace&&ce.notes.length&&!studioConfirm(T('Vill du generera ett nytt notark? Det aktuella ersätts, men kan återställas med Ångra.')))return;
  studioBusy(true);studioProgress(0,T('Analysen kan ta en stund.'));
  const oldSettings={diff:S.diff,cmode:S.cmode},oldAnalysis={raw:game.raw,beatDur:game.beatDur,beat0:game.beat0};
  try{
    let ai=null,usedAI=false,fallback=false;
    S.diff=$('studioDiff').value;S.cmode=$('studioProfile').value;
    if($('studioEngine').value==='ai'){
      if(window.BBAdtof){studioProgress(.02,T('ADTOF analyserar trummorna…'));try{ai=await window.BBAdtof.aiTranscribe(game.buf,p=>studioProgress(.02+p*.78));usedAI=true}catch(e){console.warn('ADTOF',e);fallback=true;studioProgress(.02,T('ADTOF kunde inte köras. Använder klassisk analys.'))}}
      else {fallback=true;studioProgress(.02,T('ADTOF saknas.'))}
    }
    studioProgress(usedAI?.8:.03,T('Klassisk trumdetektering…'));const raw=await analyze(game.buf,p=>studioProgress(usedAI?.8+p*.16:p*.9),ai);raw.weak=ai?.weak||null;
    studioProgress(.96,T('Letar tempo och takt…'));await new Promise(r=>setTimeout(r,0));
    const timing=estimateBeat(raw);
    game.raw=raw;game.beatDur=timing.P;game.beat0=timing.ph;
    if(replace){
      const built=chartClean(buildChart(raw,S.diff),game.dur);
      // Undo must remain available, even though the analysis controls are busy.
      ce.busy=false;ceCommit(built);ce.busy=true;
      ce.beat=timing.P;ce.offset=timing.ph;$('ceBpm').value=(60/ce.beat).toFixed(2);$('ceOffset').value=ce.offset.toFixed(3);$('ceDiff').value=S.diff;
      ce.span=ceLimitSpan(ce.span);ce.start=ceBoundStart(ce.start);ceSyncZoom();
      studioMessage('Analys klar: {0} BPM · {1} noter.',(60/timing.P).toFixed(1),built.length)
    }else{
      S.diff=oldSettings.diff;studioMessage('Analys klar: {0} BPM. Befintliga noter är oförändrade.',(60/timing.P).toFixed(1))
    }
    studioProgress(1,(usedAI?'ADTOF AI':'Classic')+(fallback?' · '+T('ADTOF kunde inte köras. Använder klassisk analys.'):'')+' · '+(60/timing.P).toFixed(1)+' BPM')
  }catch(e){Object.assign(S,oldSettings);Object.assign(game,oldAnalysis);studioMessage('Analysen misslyckades: {0}',e.message||e);$('studioAnalysisStatus').textContent=''}
  finally{studioBusy(false);ceDraw()}
}
function studioAlign(){
  if(ce.busy||!game.raw||!ce.notes.length){studioMessage('Analysera ljudet först (utan att ersätta noter).');return}
  const a=alignChart(ce.notes,game.raw);
  if(!Number.isFinite(a.off)||a.score<.35){studioMessage('Låg träffsäkerhet. Ingen automatisk förskjutning utförd.');return}
  const notes=ce.notes.map(n=>({...n,t:n.t+a.off}));
  if(notes.some(n=>n.t<0||n.t>=game.dur)){studioMessage('Förskjutningen går utanför låtens längd. Ingen ändring utförd.');return}
  const ms=Math.round(a.off*1000);if(!studioConfirm(T('Förskjut alla noter {0} ms? AI-matchning: {1} %. Kontrollera timingen efteråt.',ms,Math.round(a.score*100))))return;
  ceCommit(notes);studioMessage('Notarket justerat {0} ms.',ms)
}
function studioSave(){
  if(ce.busy)return;const doc=chartDocument(ce.notes,game,ce);
  if(studioSet(DRAFT_KEY,doc)){studioHasDraft=true;ce.dirty=false;studioMessage('Utkast sparat i den här webbläsaren.');ceSync()}
  else studioMessage('Kunde inte spara utkastet. Exportera .bbchart istället.')
}
function studioRestoreDraft(){
  if(ce.busy||!studioReplaceAllowed())return;
  const data=studioGet(DRAFT_KEY);if(!data){studioMessage('Inget sparat utkast.');return}
  try{const p=studioReadBB(JSON.stringify(data),null);studioResetChart(p.notes,{...p,dirty:false});studioMessage('Utkast återställt. Ljudet behöver väljas på nytt.')}
  catch(e){studioMessage('Kunde inte läsa filen: {0}',e.message||e)}
}
async function studioDemo(){
  if(ce.busy||!studioReplaceAllowed())return;studioBusy(true);studioMessage('Laddar demo…');
  try{
    ensureCtx();const [a,b]=await Promise.all([fetch('demos/glory-days.mp3'),fetch('demos/glory-days-analysis.json')]);if(!a.ok||!b.ok)throw Error(T('Kunde inte läsa eller spara lokala filer.'));
    const [buf,analysis]=await Promise.all([ctx.decodeAudioData(await a.arrayBuffer()),b.json()]);
    studioDuration(buf.duration);const raw=analysis.classic?.raw??analysis.classic?.onsets??analysis.onsets??(Array.isArray(analysis.classic)?analysis.classic:null);if(!Array.isArray(raw))throw Error(T('Ogiltig notfil'));
    raw.weak=analysis.classic?.weak||null;const bt=estimateBeat(raw);
    const previous={raw:game.raw,beatDur:game.beatDur,beat0:game.beat0};Object.assign(game,{raw,beatDur:bt.P,beat0:bt.ph});
    let notes;try{notes=chartClean(buildChart(raw,S.diff),buf.duration)}catch(e){Object.assign(game,previous);throw e}
    studioResetChart(notes,{title:'Glory Days',duration:buf.duration,beat:bt.P,offset:bt.ph,diff:S.diff,buf,audioLabel:'Glory Days · Tricks & Traps (CC0)',raw,dirty:false});studioMessage('Demolåt laddad.')
  }catch(e){studioMessage('Kunde inte läsa filen: {0}',e.message||e)}
  finally{studioBusy(false);ceDraw()}
}
// Listen to the recording and/or a local synthesized percussion preview.
function studioStopSounds(){
  studioNoteSchedule=null;try{studioMasterGain?.disconnect()}catch{}studioMasterGain=null;
  for(const node of studioNodes){try{node.stop()}catch{}try{node.disconnect()}catch{}}
  studioNodes.clear()
}
function studioHit(n,at,level){
  if(!studioMasterGain||level<=0)return;const noise=[1,2,3,4,7].includes(n.ins),duration=[.11,.075,.075,.045,.15,.13,.11,.21][n.ins],g=ctx.createGain(),src=noise?ctx.createBufferSource():ctx.createOscillator();
  const loud=level*(n.acc>0?1.18:n.acc<0?.45:1)*(noise?.095:.15);g.gain.setValueAtTime(Math.max(.0001,loud),at);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  if(noise){if(!studioNoise){studioNoise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.25),ctx.sampleRate);const data=studioNoise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1}src.buffer=studioNoise;const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=n.ins>=3?5500:900;src.connect(f);f.connect(g)}
  else {src.type='sine';const freq=n.ins===0?135:n.ins===5?180:265;src.frequency.setValueAtTime(freq,at);src.frequency.exponentialRampToValueAtTime(freq*.38,at+duration);src.connect(g)}
  g.connect(studioMasterGain);studioNodes.add(src);src.onended=()=>{studioNodes.delete(src);try{src.disconnect();g.disconnect()}catch{}};src.start(at);src.stop(at+duration+.01)
}
function studioScheduleNotes(){
  const q=studioNoteSchedule;if(!q||!ce.src||!ctx)return;
  const now=ctx.currentTime,until=now+.11,span=ce.playEnd-ce.playStart,notes=ce.notes;
  // Absolute transport clock also handles loops without drifting.
  if(q.idx>=notes.length||notes[q.idx].t>=ce.playEnd){if(!ce.loop)return;q.idx=chartLowerBound(notes,ce.playStart);q.cycle++;if(q.idx>=notes.length||notes[q.idx].t>=ce.playEnd)return}
  let count=0;while(count++<256&&q.idx<notes.length){
    const n=notes[q.idx];if(n.t>=ce.playEnd){if(!ce.loop)break;q.idx=chartLowerBound(notes,ce.playStart);q.cycle++;if(q.idx>=notes.length||notes[q.idx].t>=ce.playEnd)break;continue}
    const at=ce.playClock+q.cycle*span+n.t-ce.playStart;if(at>until)break;
    if(at>=now-.025&&($('studioClicks').checked||!game.buf))studioHit(n,Math.max(now+.004,at),Number($('studioVolume').value)||0);
    q.idx++
  }
}
function studioPlay(a,b,loop=false){
  if(ce.busy||(!game.buf&&!ce.notes.length)){studioMessage('Inget att spela upp.');return}
  a=Math.max(0,Math.min(game.dur,a));b=Math.max(a,Math.min(game.dur,b));if(b-a<.02)return;
  ceCancelDrag();ceStop();
  try{
    ensureCtx();const bus=ctx.createGain();bus.gain.value=Number($('studioVolume').value)||0;bus.connect(ctx.destination);
    // A silent oscillator drives the clock if no source audio was attached.
    const src=game.buf?ctx.createBufferSource():ctx.createOscillator();
    if(game.buf){src.buffer=game.buf;src.connect(bus);if(loop){src.loop=true;src.loopStart=a;src.loopEnd=b}}
    else {const mute=ctx.createGain();mute.gain.value=0;src.connect(mute);mute.connect(bus)}
    const preview=ctx.createGain();preview.gain.value=1;preview.connect(ctx.destination);studioMasterGain=preview;
    ce.src=src;ce.bus=bus;ce.playStart=a;ce.playEnd=b;ce.playClock=ctx.currentTime+.035;ce.loop=loop;ce.cursor=a;ce.start=ceBoundStart(a);ceSync();ceDraw();
    studioNoteSchedule={idx:chartLowerBound(ce.notes,a),cycle:0};src.onended=()=>{if(ce.src===src){ceStop();ce.cursor=b;ceSync();ceDraw()}try{preview.disconnect()}catch{}};
    if(game.buf){if(loop)src.start(ce.playClock,a);else src.start(ce.playClock,a,b-a)}
    else {src.start(ce.playClock);if(!loop)src.stop(ce.playClock+b-a)}
    if(!game.buf)studioMessage('Ingen ljudfil – förhandslyssning med syntetiska notljud.')
  }catch(e){ceStop();studioMessage('Kunde inte spela upp låten.')}
}
function studioTick(now){if(ce.src){studioScheduleNotes();chartEditorTick(now);if(document.activeElement!==$('studioCursor'))$('studioCursor').value=ce.cursor.toFixed(3)}requestAnimationFrame(studioTick)}
// Project and playback bindings. Shared editor bindings live in studio-core.js.
$('studioAudioButton').onclick=()=>$('studioAudioFile').click();
$('studioChartButton').onclick=()=>$('studioChartFile').click();
$('studioAudioFile').onchange=e=>{const f=e.target.files?.[0];e.target.value='';studioLoadAudio(f)};
$('studioChartFile').onchange=e=>{const f=e.target.files?.[0];e.target.value='';studioLoadChart(f)};
$('studioTitle').onchange=e=>{game.song=e.target.value.trim()||T('Namnlöst notark');ce.dirty=true;ceSync()};
$('studioDuration').onchange=e=>{if(game.buf)return;try{const d=studioDuration(+e.target.value);if(ce.notes.some(n=>n.t>=d))throw Error(T('Längden är kortare än den sista noten.'));ceStop();game.dur=d;studioImportedDuration=null;ce.span=ceLimitSpan(ce.span);ce.start=ceBoundStart(ce.start);ce.cursor=Math.min(d,ce.cursor);ceSetRange(ce.a,ce.b);ceSyncZoom();studioDensity=null;ce.dirty=true;ceSync();ceDraw()}catch(e){ceSync();studioMessage('Kunde inte läsa filen: {0}',e.message||e)}};
$('studioCursor').onchange=e=>ceGo(Math.max(0,Math.min(game.dur,+e.target.value||0)));
$('studioNew').onclick=()=>{if(!ce.busy&&studioReplaceAllowed()){studioResetChart([],{title:T('Namnlöst notark'),duration:120,beat:.5,offset:0,diff:'hard',dirty:false});studioMessage('Ny tom chart.')}};
$('studioDemo').onclick=studioDemo;$('studioAnalyze').onclick=()=>studioAnalyze(true);$('studioAnalyzeOnly').onclick=()=>studioAnalyze(false);
$('studioAlign').onclick=studioAlign;$('ceSave').onclick=studioSave;$('studioRestore').onclick=studioRestoreDraft;
$('studioZoomIn').onclick=()=>ceZoomAt(ce.span/1.35);$('studioZoomOut').onclick=()=>ceZoomAt(ce.span*1.35);
$('ceTestRange').onclick=()=>studioPlay(ce.a,ce.b,$('ceLoop').checked);$('ceTestAll').onclick=()=>studioPlay(0,game.dur,$('ceLoop').checked);
$('studioVolume').oninput=e=>{S.mix.music=+e.target.value;if(ce.bus)ce.bus.gain.value=S.mix.music};
$('studioLang').onclick=()=>{S.lang=S.lang==='sv'?'en':'sv';studioSet('lang',S.lang);studioApplyLang()};
$('ceBack').onclick=()=>{if(studioReplaceAllowed()){ce.dirty=false;ceStop();location.href='./'}};
$('studioWave').addEventListener('pointerdown',e=>{if(ce.busy)return;e.preventDefault();studioWaveDrag=e.pointerId;try{$('studioWave').setPointerCapture(e.pointerId)}catch{}studioWaveSeek(e)});
$('studioWave').addEventListener('pointermove',e=>{if(e.pointerId===studioWaveDrag)studioWaveSeek(e)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('studioWave').addEventListener(type,e=>{if(e.pointerId===studioWaveDrag)studioWaveDrag=null});
addEventListener('beforeunload',e=>{if(ce.dirty){e.preventDefault();e.returnValue=''}});
if(typeof ResizeObserver==='function'){const ob=new ResizeObserver(()=>studioDrawOverview());ob.observe($('studioWave'))}
game.song=T('Namnlöst notark');studioResetView();studioApplyLang();requestAnimationFrame(studioTick);
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
