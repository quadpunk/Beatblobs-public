/* SPDX-License-Identifier: MIT — independent Studio project lifecycle, local audio and overview. */
'use strict';
let studioImportedDuration=null,studioAudioLabel='',studioWavePeaks=null,studioDensity=null,studioCountRef=null,studioWaveDrag=null;
let studioHistories={},studioNodes=new Set(),studioNoteSchedule=null,studioNoise=null,studioMasterGain=null;
const AUDIO_MAX=256*1024*1024,CHART_MAX=32*1024*1024,DRAFT_KEY='draft';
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
function studioRemember(){if(!ce.charts)ce.charts={};ce.charts[S.diff]=ce.notes;studioHistories[S.diff]={undo:ce.undo,redo:ce.redo}}
function studioTotalNotes(){return Object.values(ce.charts||{}).reduce((n,a)=>n+a.length,0)}
function studioAllNotesFit(d){studioRemember();return Object.values(ce.charts).every(a=>a.every(n=>n.t<d))}
function studioGenerateAll(raw){
  return Object.fromEntries(CHART_LEVELS.map(k=>[k,chartClean(buildChart(raw,k),game.dur)]))
}
function studioSwitchLevel(key){
  if(ce.busy||!CHART_LEVELS.includes(key)||key===S.diff)return;
  ceCancelDrag();ceStop();studioRemember();
  if(!Object.hasOwn(ce.charts,key)){ce.charts[key]=game.raw?chartClean(buildChart(game.raw,key),game.dur):[];ce.dirty=true}
  S.diff=key;ce.notes=ce.charts[key];const h=studioHistories[key]||{undo:[],redo:[]};ce.undo=h.undo;ce.redo=h.redo;ce.selection.clear();
  $('studioDiff').value=$('ceDiff').value=key;studioCountRef=null;studioDensity=null;ceMessage('');ceSync();ceDraw()
}
function studioGenerateCurrent(){
  if(ce.busy||!game.raw)return;
  if(ce.notes.length&&!studioConfirm(T('Ersätt den aktiva svårighetsgraden med analysen?')))return;
  ceStop();ceCancelDrag();ceCommit(chartClean(buildChart(game.raw,S.diff),game.dur));studioMessage('Notarket genererat från befintlig analys.')
}
function studioSync(){
  studioRemember();
  const blocked=ce.busy||chartFileBusy;
  for(const id of ['studioAudioButton','studioChartButton','studioNew','studioDemo','studioTitle','studioDuration','studioCursor','studioEngine','studioDiff','studioProfile','studioRestore','studioZoomIn','studioZoomOut','studioClicks','studioVolume'])$(id).disabled=blocked;
  $('studioDuration').disabled=blocked||!!game.buf;$('studioAnalyze').disabled=blocked||!game.buf;$('studioAnalyzeOnly').disabled=blocked||!game.buf;
  $('studioAlign').disabled=blocked||!game.raw||!ce.notes.length;$('studioGenerateLevel').disabled=blocked||!game.raw;$('ceRestore').disabled=blocked||!game.raw;
  $('ceSave').disabled=blocked;$('ceBack').disabled=blocked;
  $('cePlay').disabled=blocked||(!game.buf&&!ce.notes.length);
  $('ceTestRange').disabled=blocked||(!game.buf&&!ce.notes.length)||ce.b<=ce.a+.01;
  $('ceTestAll').disabled=blocked||(!game.buf&&!ce.notes.length);
  $('ceExport').disabled=blocked||!studioTotalNotes();$('ceMidi').disabled=blocked||!ce.notes.length;
  for(const b of document.querySelectorAll('[data-level]')){const k=b.dataset.level;b.disabled=blocked;b.setAttribute('aria-pressed',String(k===S.diff));const count=b.querySelector('small');if(count)count.textContent=Object.hasOwn(ce.charts,k)?String(ce.charts[k].length):'–'}
  for(const b of document.querySelectorAll('[data-tool]')){b.disabled=blocked||(b.dataset.tool==='paste'&&!ce.noteCopy?.length);b.setAttribute('aria-pressed',String(b.dataset.tool===(ce.panMode?'pan':ce.tool||'select')))}
  $('ceNoteCopy').disabled=blocked;$('ceNoteDelete').disabled=blocked;$('ceNotePaste').disabled=blocked||!ce.noteCopy?.length;
  $('studioFillOptions').hidden=ce.tool!=='fill'||ce.panMode;
  $('ceGrid').style.cursor=ce.panMode?'grab':ce.tool==='delete'?'not-allowed':ce.tool==='paste'?'copy':ce.tool==='fill'?'crosshair':ce.tool==='copy'?'copy':'crosshair';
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
  const dur=Math.max(.001,game.dur),pos=t=>H-Math.max(0,Math.min(H,t/dur*H)),waveW=Math.max(16,W-27);
  if(ce.b>ce.a){x.fillStyle='rgba(92,185,221,.12)';x.fillRect(0,pos(ce.b),W,pos(ce.a)-pos(ce.b))}
  if(studioWavePeaks){const {lo,hi}=studioWavePeaks;x.fillStyle='#547a94';for(let i=0;i<H;i++){const j=Math.min(lo.length-1,Math.floor((H-1-i)/H*lo.length));const x1=waveW/2+lo[j]*waveW*.46,x2=waveW/2+hi[j]*waveW*.46;x.fillRect(x1,i,Math.max(1,x2-x1),1)}}
  else {if(!studioDensity){const bins=new Float32Array(512);for(const n of ce.notes)bins[Math.max(0,Math.min(511,Math.floor(n.t/dur*512)))]++;studioDensity={bins,max:Math.max(1,...bins)}}const {bins,max}=studioDensity;x.fillStyle='#667baf';for(let i=0;i<H;i++){const h=bins[Math.min(511,Math.floor((H-1-i)/H*512))]/max*(waveW-4);if(h)x.fillRect((waveW-h)/2,i,h,1)}}
  let step=10;while(dur/step>Math.max(2,H/54))step*=2;
  x.font='9px system-ui';x.textAlign='right';x.fillStyle='#91a5bd';
  for(let t=0;t<=dur;t+=step){const y=Math.max(9,Math.min(H-3,pos(t)));x.fillRect(waveW,y-2,4,1);x.fillText(mmss(t),W-2,y)}
  const a=pos(ce.start+ce.span),b=pos(ce.start);x.fillStyle='rgba(92,219,235,.16)';x.fillRect(0,a,W,Math.max(2,b-a));x.strokeStyle='#6ddce8';x.lineWidth=1.5;x.strokeRect(.75,a+.75,W-1.5,Math.max(2,b-a-1.5));
  x.fillStyle='#f0f8ff';x.fillRect(0,pos(ce.cursor),W,1.5);$('studioViewLabel').textContent=mmss(ce.start)+' – '+mmss(ce.start+ce.span)
}
function studioWaveSeek(e){
  const r=$('studioWave').getBoundingClientRect(),t=Math.max(0,Math.min(game.dur,(1-(e.clientY-r.top)/Math.max(1,r.height))*game.dur));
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
  ce.charts=meta.charts?Object.fromEntries(Object.entries(meta.charts).map(([k,n])=>[k,chartClean(n,game.dur,true)])):{[S.diff]:clean};
  ce.notes=ce.charts[S.diff]||clean;studioHistories={};ce.selection.clear();ce.noteCopy=ce.copy=null;ce.undo=[];ce.redo=[];ce.dirty=!!meta.dirty;ce.tool='select';
  studioDensity=null;studioCountRef=null;studioResetView(meta.beat||.5,meta.offset||0);$('studioClicks').checked=!game.buf;
  $('studioAnalysisStatus').textContent='';$('studioProgress').hidden=true;ceSync();ceDraw()
}
function studioDuration(d){if(!Number.isFinite(d)||d<.5||d>7200)throw Error(T('Längden måste vara mellan 0,5 sekunder och 2 timmar.'));return d}
function studioGrid(meta,duration){return Number.isFinite(meta?.bpm)&&meta.bpm>=30&&meta.bpm<=400&&Number.isFinite(meta?.beatOffset)&&meta.beatOffset>=0&&meta.beatOffset<=duration?{beat:60/meta.bpm,offset:meta.beatOffset}:{beat:.5,offset:0}}
function studioAudioFits(buf,notes=ce.notes){if(!studioAllNotesFit(buf.duration)||notes.some(n=>n.t>=buf.duration))throw Error(T('Ljudet är kortare än de befintliga noterna. Inget har ändrats.'));if(studioImportedDuration!=null&&Math.abs(buf.duration-studioImportedDuration)>.75)throw Error(T('Notfilen har en annan låtlängd. Kontrollera att du valt rätt ljudfil.'))}
async function studioLoadAudio(file){
  if(ce.busy||!file)return;studioBusy(true);studioMessage('Laddar ljudfil…');
  try{
    if(file.size>AUDIO_MAX)throw Error(T('Ljudfilen är för stor (max 256 MB).'));
    ensureCtx();let buf;try{buf=await ctx.decodeAudioData(await file.arrayBuffer())}catch{throw Error(T('Ljudformatet stöds inte eller filen är skadad.'))}
    studioDuration(buf.duration);studioAudioFits(buf);
    const keep=studioTotalNotes()>0,oldTitle=game.song;game.buf=buf;game.dur=buf.duration;game.raw=null;studioAudioLabel=file.name;studioBuildPeaks(buf);
    if(!keep){game.song=file.name.replace(/\.[^.]+$/,'');ce.charts={[S.diff]:[]};ce.notes=ce.charts[S.diff];studioHistories={};ce.undo=[];ce.redo=[];studioResetView();studioImportedDuration=null}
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
  if(decoded.notes.some(n=>n.t>=duration)||Object.values(decoded.charts||{}).some(a=>a.some(n=>n.t>=duration)))throw Error(T('Notfilen innehåller noter utanför ljudfilens längd. Inget har ändrats.'));
  return {notes:decoded.notes,charts:decoded.charts,duration,title:String(d.song||T('Namnlöst notark')).slice(0,160),...studioGrid(d,length),diff:decoded.diff,exactDuration:length}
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
  if(replace&&studioTotalNotes()&&!studioConfirm(T('Skapa alla fem svårighetsgrader på nytt? Befintliga noter ersätts. Varje nivå kan ångras separat.')))return;
  studioBusy(true);studioProgress(0,T('Analysen kan ta en stund.'));
  const oldSettings={diff:S.diff,cmode:S.cmode},oldAnalysis={raw:game.raw,beatDur:game.beatDur,beat0:game.beat0};
  try{
    let ai=null,usedAI=false,fallback=false;
    S.cmode=$('studioProfile').value;
    if($('studioEngine').value==='ai'){
      if(window.BBAdtof){studioProgress(.02,T('ADTOF analyserar trummorna…'));try{ai=await window.BBAdtof.aiTranscribe(game.buf,p=>studioProgress(.02+p*.78));usedAI=true}catch(e){console.warn('ADTOF',e);fallback=true;studioProgress(.02,T('ADTOF kunde inte köras. Använder klassisk analys.'))}}
      else {fallback=true;studioProgress(.02,T('ADTOF saknas.'))}
    }
    studioProgress(usedAI?.8:.03,T('Klassisk trumdetektering…'));const raw=await analyze(game.buf,p=>studioProgress(usedAI?.8+p*.16:p*.9),ai);raw.weak=ai?.weak||null;
    studioProgress(.96,T('Letar tempo och takt…'));await new Promise(r=>setTimeout(r,0));
    const timing=estimateBeat(raw);
    game.raw=raw;game.beatDur=timing.P;game.beat0=timing.ph;
    if(replace){
      studioRemember();const built=studioGenerateAll(raw),previous=ce.charts;
      for(const k of CHART_LEVELS){const old=studioHistories[k]||{undo:[],redo:[]};studioHistories[k]={undo:Object.hasOwn(previous,k)?[...old.undo,previous[k]].slice(-25):[],redo:[]}}
      ce.charts=built;ce.notes=built[S.diff];ce.undo=studioHistories[S.diff].undo;ce.redo=[];ce.selection.clear();ce.dirty=true;
      ce.beat=timing.P;ce.offset=timing.ph;$('ceBpm').value=(60/ce.beat).toFixed(2);$('ceOffset').value=ce.offset.toFixed(3);$('ceDiff').value=S.diff;
      ce.span=ceLimitSpan(ce.span);ce.start=ceBoundStart(ce.start);ceSyncZoom();
      studioMessage('Analys klar: {0} BPM · {1} svårighetsgrader klara.',(60/timing.P).toFixed(1),CHART_LEVELS.length)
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
    let notes,charts;try{const priorDur=game.dur;game.dur=buf.duration;try{charts=studioGenerateAll(raw);notes=charts[S.diff]}finally{game.dur=priorDur}}catch(e){Object.assign(game,previous);throw e}
    studioResetChart(notes,{charts,title:'Glory Days',duration:buf.duration,beat:bt.P,offset:bt.ph,diff:S.diff,buf,audioLabel:'Glory Days · Tricks & Traps (CC0)',raw,dirty:false});studioMessage('Demolåt laddad.')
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
// Tool modes are deliberately separate from note toggling. Every destructive
// operation is a single undoable commit; paste never overwrites existing notes.
function studioTool(tool){
  if(ce.busy||!['select','pan','copy','paste','delete','fill'].includes(tool))return;
  if(tool==='paste'&&!ce.noteCopy?.length)return;
  ceCancelDrag();ceStop();ce.tool=tool;ce.panMode=tool==='pan';ce.selectMode=tool!=='pan';
  if(tool==='copy'&&ce.selection.size)ceCopyNotes();
  if(tool==='delete'&&ce.selection.size){ceDeleteNotes()}
  ceSync();ceDraw()
}
function studioFillBeat(a,b,lo,hi){
  const interval=Number($('studioFillBeat').value)*ce.beat;
  if(!Number.isFinite(interval)||interval<=0)return;
  a=Math.max(0,a);b=Math.min(game.dur,b);if(b<=a)return;
  lo=Math.max(0,Math.min(7,lo));hi=Math.max(lo,Math.min(7,hi));
  if(S.diff==='veryeasy')hi=lo;
  const additions=[];
  // Align to the actual beat offset, not the current viewport or click time.
  const k0=Math.ceil((a-ce.offset)/interval-1e-8),k1=Math.ceil((b-ce.offset)/interval-1e-8);
  if((k1-k0)*(hi-lo+1)>CHART_LIMIT){studioMessage('För många noter i fyllningen.');return}
  for(let k=k0;k<k1;k++){
    const t=ce.offset+k*interval;if(t<0||t>=game.dur)continue;
    const i=chartLowerBound(ce.notes,t-1e-7),same=[];
    for(let j=i;j<ce.notes.length&&ce.notes[j].t<=t+1e-7;j++)same.push(ce.notes[j]);
    for(let lane=lo;lane<=hi;lane++)if(!same.some(n=>n.ins===lane||S.diff==='veryeasy'))additions.push({t,ins:lane,acc:0,s:1})
  }
  if(!additions.length){studioMessage('Inga nya noter behövdes i avsnittet.');return}
  if(ce.notes.length+additions.length>CHART_LIMIT){studioMessage('För många noter i fyllningen.');return}
  if(ceCommit([...ce.notes,...additions],additions))studioMessage('{0} noter fylldes i.',additions.length)
}
function studioFinishTool(d){
  if(d.tool==='paste'){
    if(!d.moved&&d.cell){ce.cursor=d.cell.t;cePasteNotes();ce.tool='paste'}return
  }
  if(d.tool==='fill'){
    if(d.moved&&d.box){const {a,b,lo,hi}=d.box;studioFillBeat(a,b,lo,hi)}
    else if(d.cell){const seconds=Math.max(.1,Math.min(game.dur,Number($('studioFillDuration').value)||15));studioFillBeat(d.cell.t,d.cell.t+seconds,d.cell.ins,d.cell.ins)}
    return
  }
  const picked=d.moved?d.box?.notes||[]:d.note?[d.note]:[];
  ceSelectNotes(picked);
  if(d.tool==='copy'){if(picked.length)ceCopyNotes()}
  else if(d.tool==='delete'&&picked.length)ceDeleteNotes()
}
// Project and playback bindings. Shared editor bindings live in studio-core.js.
$('studioAudioButton').onclick=()=>$('studioAudioFile').click();
$('studioChartButton').onclick=()=>$('studioChartFile').click();
$('studioAudioFile').onchange=e=>{const f=e.target.files?.[0];e.target.value='';studioLoadAudio(f)};
$('studioChartFile').onchange=e=>{const f=e.target.files?.[0];e.target.value='';studioLoadChart(f)};
$('studioTitle').onchange=e=>{game.song=e.target.value.trim()||T('Namnlöst notark');ce.dirty=true;ceSync()};
$('studioDuration').onchange=e=>{if(game.buf)return;try{const d=studioDuration(+e.target.value);if(!studioAllNotesFit(d))throw Error(T('Längden är kortare än den sista noten.'));ceStop();game.dur=d;studioImportedDuration=null;ce.span=ceLimitSpan(ce.span);ce.start=ceBoundStart(ce.start);ce.cursor=Math.min(d,ce.cursor);ceSetRange(ce.a,ce.b);ceSyncZoom();studioDensity=null;ce.dirty=true;ceSync();ceDraw()}catch(e){ceSync();studioMessage('Kunde inte läsa filen: {0}',e.message||e)}};
$('studioCursor').onchange=e=>ceGo(Math.max(0,Math.min(game.dur,+e.target.value||0)));
$('studioNew').onclick=()=>{if(!ce.busy&&studioReplaceAllowed()){studioResetChart([],{title:T('Namnlöst notark'),duration:120,beat:.5,offset:0,diff:'hard',dirty:false});studioMessage('Ny tom chart.')}};
for(const b of document.querySelectorAll('[data-level]'))b.onclick=()=>studioSwitchLevel(b.dataset.level);
$('studioDiff').onchange=e=>studioSwitchLevel(e.target.value);
$('studioGenerateLevel').onclick=studioGenerateCurrent;
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>studioTool(b.dataset.tool);
$('studioLeft').onclick=()=>{$('chartedit').classList.toggle('left-collapsed');$('studioLeft').setAttribute('aria-expanded',String(!$('chartedit').classList.contains('left-collapsed')));requestAnimationFrame(ceDraw)};
$('studioRight').onclick=()=>{$('chartedit').classList.toggle('right-collapsed');$('studioRight').setAttribute('aria-expanded',String(!$('chartedit').classList.contains('right-collapsed')));requestAnimationFrame(ceDraw)};
$('studioDemo').onclick=studioDemo;$('studioAnalyze').onclick=()=>studioAnalyze(true);$('studioAnalyzeOnly').onclick=()=>studioAnalyze(false);
$('studioAlign').onclick=studioAlign;$('ceSave').onclick=studioSave;$('studioRestore').onclick=studioRestoreDraft;
$('studioZoomIn').onclick=()=>ceZoomAt(ce.span/1.35);$('studioZoomOut').onclick=()=>ceZoomAt(ce.span*1.35);
$('ceTestRange').onclick=()=>studioPlay(ce.a,ce.b,$('ceLoop').checked);$('ceTestAll').onclick=()=>studioPlay(0,game.dur,$('ceLoop').checked);
$('studioVolume').oninput=e=>{S.mix.music=+e.target.value;if(ce.bus)ce.bus.gain.value=S.mix.music};
$('studioLang').onclick=()=>{S.lang=S.lang==='sv'?'en':'sv';studioSet('lang',S.lang);studioApplyLang()};
$('ceBack').onclick=()=>{if(studioReplaceAllowed()){ce.dirty=false;ceStop();location.href='index.html'}};
document.querySelector('.brand')?.addEventListener('click',e=>{e.preventDefault();$('ceBack').click()});
window.__bbBack=()=>{$('ceBack').click();return 1};window.__bbPause=()=>ceStop();
$('studioWave').addEventListener('pointerdown',e=>{if(ce.busy)return;e.preventDefault();studioWaveDrag=e.pointerId;try{$('studioWave').setPointerCapture(e.pointerId)}catch{}studioWaveSeek(e)});
$('studioWave').addEventListener('pointermove',e=>{if(e.pointerId===studioWaveDrag)studioWaveSeek(e)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('studioWave').addEventListener(type,e=>{if(e.pointerId===studioWaveDrag)studioWaveDrag=null});
addEventListener('beforeunload',e=>{if(ce.dirty){e.preventDefault();e.returnValue=''}});
if(typeof ResizeObserver==='function'){const ob=new ResizeObserver(()=>studioDrawOverview());ob.observe($('studioWave'))}
game.song=T('Namnlöst notark');ce.charts={[S.diff]:ce.notes};ce.tool='select';studioResetView();studioApplyLang();requestAnimationFrame(studioTick);
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
