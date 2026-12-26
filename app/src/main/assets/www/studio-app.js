/* SPDX-License-Identifier: MIT — independent Studio project lifecycle, local audio and overview. */
'use strict';
let studioMarkers=[],studioMarkersKey='',studioImportedDuration=null,studioAudioLabel='',studioWavePeaks=null,studioDensity=null,studioCountRef=null,studioWaveDrag=null;
let studioHistories={},studioNodes=new Set(),studioNoteSchedule=null,studioNoise=null,studioMasterGain=null;
const AUDIO_MAX=256*1024*1024,CHART_MAX=32*1024*1024,DRAFT_KEY='draft';
// Kvalitetskontroll (F7): trösklar på ett ställe.
const STUDIO_MAX_SIMUL=3,STUDIO_NEAR_S=.02,STUDIO_LOWER_WINDOW_S=4,STUDIO_NPS_CAP=[2,3,5,7.5,Infinity];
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
  const charts=Object.fromEntries(CHART_LEVELS.map(k=>[k,chartClean(buildChart(raw,k),game.dur)]));studioDoubt={raw,keys:studioFindDoubt(charts,raw)};return charts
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
  studioStats();studioExtraSync();studioNewSync()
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
  document.documentElement.lang=S.lang;document.title='MIDI-Beat · Chart Studio';
  for(const el of document.querySelectorAll('[data-t]'))el.textContent=T(el.dataset.t);
  $('studioLang').textContent=S.lang==='sv'?'EN':'SV';$('studioLang').setAttribute('aria-label',S.lang==='sv'?'Switch to English':'Byt till svenska');
  $('studioRec').title=T('Spela in')+' (R)';$('studioTest').title=T('Provspela härifrån i spelet')+' (T)';$('studioTest').setAttribute('aria-label',T('Provspela härifrån i spelet'));$('studioRec').setAttribute('aria-label',T('Spela in')+' (R)');
  if(!window.BBAdtof){$('studioEngine').value='classic';$('studioEngine').options[0].disabled=true}
  ceSyncZoom();ceSync();ceDraw()
}
function studioBuildPeaks(buf){
  if(!buf){studioWavePeaks=null;studioFine=null;return}
  const bins=2048,lo=new Float32Array(bins),hi=new Float32Array(bins),len=buf.length,channels=Array.from({length:Math.min(2,buf.numberOfChannels)},(_,i)=>buf.getChannelData(i));
  for(let i=0;i<bins;i++){let low=1,high=-1;const a=Math.floor(i/bins*len),b=Math.max(a+1,Math.floor((i+1)/bins*len)),step=Math.max(1,Math.floor((b-a)/160));
    for(let k=a;k<b&&k<len;k+=step)for(const channel of channels){const v=channel[k];if(v<low)low=v;if(v>high)high=v}
    lo[i]=Math.min(0,low);hi[i]=Math.max(0,high)
  }
  studioWavePeaks={lo,hi};studioBuildFine(buf)
}
/* The sound behind the notes: loudness every three milliseconds, and how suddenly it rises. A drum hit shows as a step, so a note that lies wrong is seen at once. */
let studioFine=null,studioWaveOn=studioGet('wave',true)!==false;
function studioBuildFine(buf){
  studioFine=null;if(!buf?.length)return;
  const hop=Math.max(64,Math.round(buf.sampleRate*.003),Math.ceil(buf.length/600000)),n=Math.ceil(buf.length/hop),level=new Float32Array(n),rise=new Float32Array(n),A=buf.getChannelData(0),B=buf.numberOfChannels>1?buf.getChannelData(1):A;
  for(let i=0;i<n;i++){let e=0,k=0;for(let j=i*hop,end=Math.min(buf.length,j+hop);j<end;j+=2){const v=(A[j]+B[j])*.5;e+=v*v;k++}level[i]=Math.sqrt(e/Math.max(1,k))}
  const sorted=Float32Array.from({length:Math.min(n,4000)},(_,i)=>level[Math.floor(i*n/Math.min(n,4000))]).sort(),top=Math.max(1e-4,sorted[Math.floor(sorted.length*.98)]);
  let slow=0;for(let i=0;i<n;i++){const v=Math.min(1,level[i]/top);rise[i]=Math.max(0,v-slow*1.15);slow+=(v-slow)*(v>slow?.22:.06);level[i]=v}
  // Only the peak of every rise is kept, so that a hit is one line and not a smear.
  const mark=new Float32Array(n);for(let i=2;i<n-2;i++){const r=rise[i];if(r>.16&&r>=rise[i-1]&&r>rise[i+1]&&r>=rise[i-2]&&r>rise[i+2])mark[Math.max(0,i-1)]=Math.min(1,r*1.5)}
  studioFine={level,mark,step:hop/buf.sampleRate}
}
function studioDrawWave(x,g){
  if(!studioWaveOn||!studioFine)return;
  const {level,mark,step}=studioFine,right=g.W-6,mid=(g.left+right)/2,half=(right-g.left)/2*.94;
  const hits=[];x.fillStyle='rgba(110,205,245,.24)';
  for(let y=Math.floor(g.top);y<g.bottom;y++){const a=Math.max(0,Math.floor(g.at(y+1)/step)),b=Math.min(level.length,Math.max(a+1,Math.ceil(g.at(y)/step)));let v=0,m=0;
    for(let i=a;i<b;i++){if(level[i]>v)v=level[i];if(mark[i]>m)m=mark[i]}
    const w=Math.max(1,half*v);if(v>.01)x.fillRect(mid-w,y,w*2,1);if(m)hits.push(y,m,w)}
  // The start of every hit, as a brighter edge of the wave. It never reaches the sides, where it could be taken for a bar line.
  for(let i=0;i<hits.length;i+=3){x.fillStyle='rgba(190,240,255,'+(.16+.40*hits[i+1]).toFixed(3)+')';x.fillRect(mid-hits[i+2],hits[i],hits[i+2]*2,1)}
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
  x.fillStyle='#ffd23f';for(const m of studioMarkers)x.fillRect(0,pos(m.t),7,1.5);x.fillStyle='#f0f8ff';x.fillRect(0,pos(ce.cursor),W,1.5);$('studioViewLabel').textContent=mmss(ce.start)+' – '+mmss(ce.start+ce.span)
}
function studioWaveSeek(e){
  const r=$('studioWave').getBoundingClientRect(),t=Math.max(0,Math.min(game.dur,(1-(e.clientY-r.top)/Math.max(1,r.height))*game.dur));
  ceGo(t,false);ce.start=ceBoundStart(t-ce.span/2);ceSync();ceDraw()
}
function studioResetView(beat=.5,offset=0){
  ceCancelDrag();ce.beat=beat;ce.offset=offset;ce.tempos=studioCleanTempos(null,game.dur,offset,beat);game.beatDur=beat;game.beat0=offset;ce.span=ceLimitSpan(beat*16);ce.start=0;ce.cursor=0;
  $('ceBpm').value=(60/beat).toFixed(2);$('ceOffset').value=offset.toFixed(3);ceSyncZoom();ceSetRange(0,Math.min(game.dur,ce.span));ceSetLaneView('all');ceSetPan(false);ceSetSelect(false)
}
function studioResetChart(notes,meta){
  const clean=chartClean(notes,studioDuration(meta.duration),true);
  ceCancelDrag();ceStop();game.song=meta.title||T('Namnlöst notark');game.dur=meta.duration;game.raw=meta.raw||null;game.buf=meta.buf||null;
  studioAudioLabel=meta.audioLabel||'';studioImportedDuration=meta.exactDuration??null;studioBuildPeaks(game.buf);
  S.diff=DIFF[meta.diff]?meta.diff:'hard';$('studioDiff').value=$('ceDiff').value=S.diff;
  ce.charts=meta.charts?Object.fromEntries(Object.entries(meta.charts).map(([k,n])=>[k,chartClean(n,game.dur,true)])):{[S.diff]:clean};
  ce.notes=ce.charts[S.diff]||clean;studioHistories={};ce.selection.clear();ce.noteCopy=ce.copy=null;ce.undo=[];ce.redo=[];ce.dirty=!!meta.dirty;ce.tool='select';studioSavedAt=0;studioEditGen++;studioMarkers=studioCleanMarkers(meta.markers,game.dur);
  studioDensity=null;studioCountRef=null;studioResetView(meta.beat||.5,meta.offset||0);if(meta.tempos)ce.tempos=studioCleanTempos(meta.tempos,game.dur,ce.offset,ce.beat);$('studioClicks').checked=!game.buf;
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
  return {notes:decoded.notes,charts:decoded.charts,duration,title:String(d.song||T('Namnlöst notark')).slice(0,160),...studioGrid(d,length),diff:decoded.diff,exactDuration:length,markers:studioCleanMarkers(d.markers,duration),tempos:Array.isArray(d.tempos)?d.tempos:null}
}
function studioReadMidi(data,attached,title){
  const m=readMidi(data);if(!m.div||m.div>32767)throw Error(T('Ogiltig notfil'));
  const tempos=m.tracks.flatMap(t=>t.ev.filter(e=>e.tempo&&e.tempo>0)),tt=tickTimer(tempos,m.div),rb=m.tracks.find(t=>/PART DRUMS$/i.test(t.name.trim()));
  const raw=rb?rbDrums(rb,tt):gmDrums(m.tracks,tt),beat=tempos.length?Math.max(.15,Math.min(2,(tempos.filter(e=>e.tick===0).at(-1)?.tempo||500000)/1e6)):.5;
  const project=studioImportedNotes(raw,attached,title,beat),map=studioTempoMap(tempos,m.tracks.flatMap(t=>t.ev.filter(e=>e.num)),tt);
  if(studioMapUseful(map))project.tempos=map;
  const bo=m.tracks.flatMap(t=>t.ev).map(e=>typeof e.text==='string'&&e.text.match(/^BBOFFSET (\d+(?:\.\d+)?)$/)).find(Boolean);
  if(bo&&+bo[1]>0&&+bo[1]<project.duration)project.offset=+bo[1];
  const marks=m.tracks.flatMap(t=>t.ev.filter(e=>typeof e.marker==='string'&&e.marker.trim()));
  if(marks.length)project.markers=studioCleanMarkers(marks.map(e=>({t:tt(e.tick),name:e.marker.trim()})),project.duration);
  return project
}
// En tempokarta behövs när den har flera segment eller när enda segmentet inte är 4/4 (annars tappas taktarten).
function studioMapUseful(map){return map.length>1||(map.length===1&&(map[0].num!==4||map[0].den!==4))}
// Tempokarta från importerade tempo-/taktarthändelser (tick → sekunder via tt). Nästan identiska segment slås ihop.
function studioTempoMap(tempos,sigs,tt){
  const T=[...tempos].sort((a,b)=>a.tick-b.tick),G=[...sigs].sort((a,b)=>a.tick-b.tick),ticks=[...new Set([0,...T.map(e=>e.tick),...G.map(e=>e.tick)])].sort((a,b)=>a-b),out=[];
  for(const k of ticks){
    const te=T.filter(e=>e.tick<=k).at(-1),sg=G.filter(e=>e.tick<=k).at(-1),bpm=6e7/(te?.tempo||500000),num=sg?.num||4,den=sg?.den||4,prev=out.at(-1);
    if(prev&&Math.abs(prev.bpm-bpm)<.01&&prev.num===num&&prev.den===den)continue;
    out.push({t:tt(k),bpm,num,den})
  }
  return out
}
function studioChartParts(text){
  const res=+(text.match(/^\s*Resolution\s*=\s*(\d+)/m)?.[1])||192,sync=text.match(/\[SyncTrack\]\s*\{([^}]*)\}/)?.[1]||'',tempos=[],sigs=[];
  for(const l of sync.split(/\r?\n/)){const b=l.match(/^\s*(\d+)\s*=\s*B\s+(\d+)/),t=l.match(/^\s*(\d+)\s*=\s*TS\s+(\d+)(?:\s+(\d+))?/);if(b)tempos.push({tick:+b[1],tempo:6e10/(+b[2]||120000)});else if(t)sigs.push({tick:+t[1],num:+t[2],den:2**(t[3]==null?2:+t[3])})}
  return {res,tempos,sigs}
}
function studioReadChartSync(text){const {res,tempos,sigs}=studioChartParts(text);return studioTempoMap(tempos,sigs,tickTimer(tempos,res))}
// Sektioner ur [Events]: E "section Namn" (så som Clone Hero och vår egen export skriver dem).
function studioReadChartMarkers(text,dur){
  const {res,tempos}=studioChartParts(text),tt=tickTimer(tempos,res),ev=text.match(/\[Events\]\s*\{([^}]*)\}/)?.[1]||'',out=[];
  for(const l of ev.split(/\r?\n/)){const m=l.match(/^\s*(\d+)\s*=\s*E\s+"?section\s+([^"\r\n]*?)"?\s*$/i);if(m&&m[2].trim())out.push({t:tt(+m[1]),name:m[2].trim()})}
  return studioCleanMarkers(out,dur)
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
    else if(/\.chart$/i.test(file.name)){const text=await file.text(),tempo=Number(text.match(/^\s*\d+\s*=\s*B\s+(\d+)/m)?.[1])||120000;project=studioImportedNotes(parseChartText(text),attached,name,Math.max(.15,Math.min(2,60000/tempo)));const map=studioReadChartSync(text);if(studioMapUseful(map))project.tempos=map;const mk=studioReadChartMarkers(text,project.duration);if(mk.length)project.markers=mk}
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
      ce.beat=timing.P;ce.offset=timing.ph;ce.tempos=studioCleanTempos(null,game.dur,ce.offset,ce.beat);$('ceBpm').value=(60/ce.beat).toFixed(2);$('ceOffset').value=ce.offset.toFixed(3);$('ceDiff').value=S.diff;
      ce.span=ceLimitSpan(ce.span);ce.start=ceBoundStart(ce.start);ceSyncZoom();
      studioMessage('Analys klar: {0} BPM · {1} svårighetsgrader klara.',(60/timing.P).toFixed(1),CHART_LEVELS.length)
    }else{
      studioGenerateAll(raw); // only for the marks on uncertain notes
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
  if(studioSet(DRAFT_KEY,doc)){studioHasDraft=true;studioSet("draft_time",Date.now());studioSavedAt=Date.now();studioSavedGen=studioEditGen;studioSaveError=false;ce.dirty=false;studioMessage('Utkast sparat i den här webbläsaren.');ceSync()}
  else{studioSaveError=true;studioExtraSync();studioMessage('Kunde inte spara utkastet. Exportera .bbchart istället.')}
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
    studioDuration(buf.duration);const preset=analysis.ai?.raw?.length?analysis.ai:analysis.classic,raw=preset?.raw??analysis.classic?.raw??analysis.classic?.onsets??analysis.onsets??(Array.isArray(analysis.classic)?analysis.classic:null);if(!Array.isArray(raw))throw Error(T('Ogiltig notfil'));
    raw.weak=preset?.weak||null;const bt=estimateBeat(raw);
    const previous={raw:game.raw,beatDur:game.beatDur,beat0:game.beat0};Object.assign(game,{raw,beatDur:bt.P,beat0:bt.ph});
    let notes,charts;try{const priorDur=game.dur;game.dur=buf.duration;try{charts=studioGenerateAll(raw);notes=charts[S.diff]}finally{game.dur=priorDur}}catch(e){Object.assign(game,previous);throw e}
    studioResetChart(notes,{charts,title:'Glory Days',duration:buf.duration,beat:bt.P,offset:bt.ph,diff:S.diff,buf,audioLabel:'Glory Days · Tricks & Traps (CC0)',raw,dirty:false});studioMessage('Demolåt laddad.')
  }catch(e){studioMessage('Kunde inte läsa filen: {0}',e.message||e)}
  finally{studioBusy(false);ceDraw()}
}
// Listen to the recording and/or a local synthesized percussion preview.
function studioStopSounds(){
  studioMetroState=null;studioNoteSchedule=null;try{studioMasterGain?.disconnect()}catch{}studioMasterGain=null;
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
  studioScheduleMetro();
  const q=studioNoteSchedule;if(!q||!ce.src||!ctx)return;
  const now=ctx.currentTime,until=now+.11,span=ce.playEnd-ce.playStart,notes=ce.notes;
  // Absolute transport clock also handles loops without drifting.
  if(q.idx>=notes.length||notes[q.idx].t>=ce.playEnd){if(!ce.loop)return;q.idx=chartLowerBound(notes,ce.playStart);q.cycle++;if(q.idx>=notes.length||notes[q.idx].t>=ce.playEnd)return}
  let count=0;while(count++<256&&q.idx<notes.length){
    const n=notes[q.idx];if(n.t>=ce.playEnd){if(!ce.loop)break;q.idx=chartLowerBound(notes,ce.playStart);q.cycle++;if(q.idx>=notes.length||notes[q.idx].t>=ce.playEnd)break;continue}
    const at=ce.playClock+(q.cycle*span+n.t-ce.playStart)/(ce.rate||1);if(at>until)break;
    if(at>=now-.025&&($('studioClicks').checked||!game.buf))studioHit(n,Math.max(now+.004,at),Number($('studioVolume').value)||0);
    q.idx++
  }
}
let studioStretchSource=null,studioStretchCache=new Map(),studioPreparing=false,studioStretchJob=null;
function studioStretch(buf,rate){
 if(studioStretchSource!==buf){studioStretchSource=buf;studioStretchCache.clear()}
 if(studioStretchCache.has(rate))return Promise.resolve(studioStretchCache.get(rate));
 return new Promise((resolve,reject)=>{
  const worker=new Worker('studio-stretch.js?v=1.1.55-studio19');
  const job=studioStretchJob={worker,reject};
  worker.onerror=e=>{worker.terminate();if(studioStretchJob===job)studioStretchJob=null;reject(Error(e.message||'Worker failed'))};
  worker.onmessage=({data})=>{worker.terminate();if(studioStretchJob===job)studioStretchJob=null;try{if(data.error)throw Error(data.error);const b=ctx.createBuffer(buf.numberOfChannels,data.channels[0].length,buf.sampleRate);data.channels.forEach((v,i)=>b.copyToChannel(v,i));if(studioStretchSource===buf){studioStretchCache.clear();studioStretchCache.set(rate,b)}resolve(b)}catch(e){reject(e)}};
  const channels=Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i).slice());worker.postMessage({channels,rate},channels.map(v=>v.buffer));
 });
}
// Esc avbryter en pågående uttänjning (workern stoppas direkt).
function studioStretchCancel(){const j=studioStretchJob;if(!j)return;studioStretchJob=null;j.worker.terminate();j.reject(Error('cancel'))}
addEventListener('keydown',e=>{if(studioPreparing&&e.code==='Escape'){e.preventDefault();studioStretchCancel()}});
async function studioPlay(a,b,loop=false, resumeAt=a){
  if(ce.busy||(!game.buf&&!ce.notes.length)){studioMessage('Inget att spela upp.');return}
  a=Math.max(0,Math.min(game.dur,a));b=Math.max(a,Math.min(game.dur,b));if(b-a<.02)return;
  ceCancelDrag();ceStop();
  ce.rate=studioRate;
  try{
    ensureCtx();let audio=game.buf,scale=1;
    if(audio&&ce.rate!==1){const original=audio;studioPreparing=true;ce.busy=true;ceSync();studioMessage('Förbereder {0} % … (Esc avbryter)',ce.rate*100);try{audio=await studioStretch(original,ce.rate);scale=ce.rate}finally{studioPreparing=false;ce.busy=false;ceSync()}if(game.buf!==original)return;studioMessage('')}
    const bus=ctx.createGain();bus.gain.value=Number($('studioVolume').value)||0;bus.connect(ctx.destination);
    // A silent oscillator drives the clock if no source audio was attached.
    const src=game.buf?ctx.createBufferSource():ctx.createOscillator();
    if(game.buf){src.buffer=audio;src.playbackRate.value=1;src.connect(bus);if(loop){src.loop=true;src.loopStart=a/scale;src.loopEnd=b/scale}}
    else {const mute=ctx.createGain();mute.gain.value=0;src.connect(mute);mute.connect(bus)}
    const preview=ctx.createGain();preview.gain.value=1;preview.connect(ctx.destination);studioMasterGain=preview;
    ce.src=src;ce.bus=bus;ce.playStart=a;ce.playEnd=b;ce.playClock=ctx.currentTime+.035-(resumeAt-a)/ce.rate+(studioArmed&&$('studioCountIn').checked?studioCountInfo(resumeAt).dur/ce.rate:0);ce.loop=loop;ce.cursor=resumeAt;ce.start=ceBoundStart(resumeAt);ceSync();ceDraw();
    studioMetroState={t:studioClickFirst(resumeAt),cycle:0};studioNoteSchedule={idx:chartLowerBound(ce.notes,resumeAt),cycle:0};src.onended=()=>{if(ce.src===src){ceStop();ce.cursor=b;ceSync();ceDraw()}try{preview.disconnect()}catch{}};
    if(studioArmed){studioRecording=true;studioSpeedSync();studioRecBuf=[];studioRecLap=0;studioRecRange={a:ce.playStart,b:ce.playEnd};if($('studioCountIn').checked){const ci=studioCountInfo(resumeAt);for(let i=0;i<ci.n;i++){const at=ce.playClock+(resumeAt-a)/ce.rate-(ci.n-i)*ci.gap/ce.rate,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=i?1600:2400;g.gain.setValueAtTime(Math.max(.0001,(Number($('studioVolume').value)||0)*.6),at);g.gain.exponentialRampToValueAtTime(.0001,at+.03);o.connect(g);g.connect(preview);studioNodes.add(o);o.onended=()=>{studioNodes.delete(o);o.disconnect();g.disconnect()};o.start(at);o.stop(at+.03)}}}
    if(game.buf){if(loop)src.start(ce.playClock+(resumeAt-a)/ce.rate,resumeAt/scale);else src.start(ce.playClock+(resumeAt-a)/ce.rate,resumeAt/scale,(b-resumeAt)/scale)}
    else {src.start(ce.playClock+(resumeAt-a)/ce.rate);if(!loop)src.stop(ce.playClock+(b-a)/ce.rate)}
    if(!game.buf)studioMessage('Ingen ljudfil – förhandslyssning med syntetiska notljud.')
  }catch(e){ceStop();studioMessage(e&&e.message==='cancel'?'Avbrutet.':'Kunde inte spela upp låten.')}
}
function studioTick(now){if(ce.src){studioRecordLapTick();studioScheduleNotes();chartEditorTick(now);if(document.activeElement!==$('studioCursor'))$('studioCursor').value=ce.cursor.toFixed(3)}studioNpsCursor();requestAnimationFrame(studioTick)}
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
  const interval=Number($('studioFillBeat').value),segs=tmSegs();
  if(!Number.isFinite(interval)||interval<=0)return;
  a=Math.max(0,a);b=Math.min(game.dur,b);if(b<=a)return;
  lo=Math.max(0,Math.min(7,lo));hi=Math.max(lo,Math.min(7,hi));
  if(S.diff==='veryeasy')hi=lo;
  const additions=[];
  // Align to the actual beat offset, not the current viewport or click time.
  const k0=Math.ceil(tmBeatAt(a,segs)/interval-1e-8),k1=Math.ceil(tmBeatAt(b,segs)/interval-1e-8);
  if((k1-k0)*(hi-lo+1)>CHART_LIMIT){studioMessage('För många noter i fyllningen.');return}
  for(let k=k0;k<k1;k++){
    const t=tmTimeOfBeat(k*interval,segs);if(t<0||t>=game.dur)continue;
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
const studioRates=[.5,.75,1];
let studioRate=Number(studioGet('speed',1));if(!studioRates.includes(studioRate))studioRate=1;
function studioSpeedSync(){const el=$('studioSpeed');el.title=T('Tonhöjden bibehålls')+' · [ / ]';el.setAttribute('aria-label',T('Uppspelningshastighet'));for(const b of el.querySelectorAll('button')){b.disabled=ce.busy||studioRecording;b.textContent=studioPreparing&&+b.dataset.speed===studioRate?'…':Math.round(+b.dataset.speed*100)+'%';b.setAttribute('aria-pressed',String(+b.dataset.speed===studioRate))}}
function studioChangeSpeed(rate){if(ce.busy||studioRecording||!studioRates.includes(rate)||rate===studioRate)return;const playing=!!ce.src,loop=ce.loop,end=ce.playEnd,start=ce.playStart;let cursor=playing?start+Math.max(0,ctx.currentTime-ce.playClock)*(ce.rate||1):ce.cursor;if(playing&&loop)cursor=start+(cursor-start)%(end-start);cursor=Math.min(end||game.dur,cursor);studioRate=rate;studioSet('speed',rate);studioSpeedSync();if(playing){ceStop();studioPlay(loop?start:cursor,end,loop,cursor)}}
for(const b of $('studioSpeed').querySelectorAll('button'))b.onclick=()=>studioChangeSpeed(+b.dataset.speed);
let studioSavedAt=0,studioSaveError=false,studioMetroState=null,studioEditGen=0,studioSavedGen=0;
// Metadata kan vara skadad eller peka på versioner som en annan flik/webbläsaren rensat: städa vid inläsning.
function studioRaw(slot){try{return localStorage.getItem('bb_studio_autosave_'+slot)}catch{return null}}
// Each slot contains its own metadata and chart in one atomic localStorage write.
function studioSlot(slot){try{const v=JSON.parse(studioRaw(slot));if(v?.doc?.format==='BeatBlobsChart'&&Number.isFinite(v.time))return v;if(v?.format==='BeatBlobsChart')return {doc:v};}catch{}return null}
function studioMetaClean(m){const items=[];for(let slot=0;slot<10;slot++){const v=studioSlot(slot);if(!v)continue;const old=Array.isArray(m?.items)?m.items.find(x=>x?.slot===slot):null;const doc=v.doc;items.push({slot,time:v.time??(Number.isFinite(old?.time)?old.time:0),notes:v.notes??Object.values(doc.charts||{legacy:doc.notes||[]}).reduce((n,a)=>n+(Array.isArray(a)?a.length:0),0),title:String(v.title??doc.song??''),hash:v.hash??old?.hash})}items.sort((a,b)=>a.time-b.time||a.slot-b.slot);const free=Array.from({length:10},(_,i)=>i).find(i=>!items.some(x=>x.slot===i));return {next:free??items[0]?.slot??0,items}}

let studioAutoMeta=studioMetaClean(studioGet('autosave_meta'));

function studioExtraSync(){
 const chip=$('studioSaveState');if(!chip)return;studioSpeedSync();
 const state=studioSaveError?'error':(studioSavedAt&&studioSavedGen===studioEditGen)?'saved':ce.dirty?'dirty':'clean';
 const label=state==='error'?T('Autospar misslyckades. Exportera .bbchart istället.'):state==='saved'?T('Autosparat {0}',new Date(studioSavedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})):T(state==='dirty'?'Osparade ändringar':'Inga ändringar'),mark=state==='saved'?'✓':state==='error'?'!':'●';
 chip.dataset.state=state;
 if(chip.dataset.label!==mark+label){chip.dataset.label=mark+label;const m=document.createElement('span'),t=document.createElement('span');m.textContent=mark;m.setAttribute('aria-hidden','true');t.className='txt';t.textContent=' '+label;chip.replaceChildren(m,t);chip.title=label;chip.setAttribute('aria-label',label)}
 for(const id of ['studioAutoOn','studioVersions','studioMetro'])$(id).disabled=ce.busy;
 $('studioRestoreVersion').disabled=ce.busy||!$('studioVersions').value;
}
function studioVersionsRefresh(){const el=$('studioVersions'),prev=el.value;el.replaceChildren();let chars=0;for(const item of [...studioAutoMeta.items].sort((a,b)=>b.time-a.time)){const o=document.createElement('option');o.value=item.slot;const d=new Date(item.time),today=d.toDateString()===new Date().toDateString(),hm=d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});o.textContent=(today?hm:d.toLocaleDateString()+' '+hm)+' · '+item.notes+' '+T('noter')+' · '+item.title;el.append(o);chars+=(studioRaw(item.slot)||'').length}if([...el.options].some(o=>o.value===prev))el.value=prev;$('studioStorageInfo').textContent=T('Använt ca {0} kB av webbläsarens lagring.',Math.round(chars*2/1024));studioExtraSync()}
function studioAutosave(){
  if(ce.busy||!$('studioAutoOn').checked||!studioTotalNotes())return;
  studioRemember();const doc=chartDocument(ce.notes,game,ce),raw=JSON.stringify(doc);let hash=2166136261;for(let i=0;i<raw.length;i++)hash=Math.imul(hash^raw.charCodeAt(i),16777619);
  // En annan flik kan ha sparat sedan sist: läs om metadata så att vi inte skriver över dess versioner.
  studioAutoMeta=studioMetaClean(studioGet('autosave_meta',studioAutoMeta));
  const newest=studioAutoMeta.items.at(-1);
  if(newest?.hash===hash&&JSON.stringify(studioSlot(newest.slot)?.doc)===raw){studioSavedAt=newest.time;studioSavedGen=studioEditGen;studioSaveError=false;studioExtraSync();return}
  const slot=studioAutoMeta.next,time=Date.now(),entry={time,notes:studioTotalNotes(),title:game.song,hash,doc};
  // One atomic write: metadata is recoverable from the slot even after a crash.
  if(studioSet('autosave_'+slot,entry)){
    studioAutoMeta=studioMetaClean(studioAutoMeta);studioSet('autosave_meta',studioAutoMeta);
    studioSavedAt=time;studioSavedGen=studioEditGen;studioSaveError=false;studioVersionsRefresh();return
  }
  studioAutoMeta=studioMetaClean(studioAutoMeta);
  studioSaveError=true;studioVersionsRefresh();studioMessage('Autospar misslyckades. Exportera .bbchart istället.')
}
function studioRestoreAuto(slot){
  if(ce.busy)return;slot=+slot;const data=studioSlot(slot)?.doc;
  if(!data){studioMessage('Versionen finns inte längre.');studioAutoMeta=studioMetaClean({...studioAutoMeta,items:studioAutoMeta.items.filter(x=>x.slot!==slot)});studioSet('autosave_meta',studioAutoMeta);studioVersionsRefresh();$('studioRecover').hidden=true;return}
  if(!studioReplaceAllowed())return;
  try{const p=studioReadBB(JSON.stringify(data),null);studioResetChart(p.notes,{...p,dirty:true});$('studioRecover').hidden=true}catch(e){studioMessage('Kunde inte läsa filen: {0}',e.message||e)}
}
$('studioAutoOn').checked=studioGet('auto_on',true);$('studioAutoOn').onchange=()=>studioSet('auto_on',$('studioAutoOn').checked);$('studioVersions').onchange=studioExtraSync;$('studioRestoreVersion').onclick=()=>studioRestoreAuto($('studioVersions').value);
$('studioMetro').checked=studioGet('metro',false);$('studioMetro').onchange=()=>studioSet('metro',$('studioMetro').checked);
// Metronom (F3): ett klick per taktartens nämnare (4/4 = fjärdedelar, 6/8 och 7/8 = åttondelar, 2/2 = halvnoter).
// Första klicket i varje takt (och i varje nytt tempo-/taktartssegment) får det höga ljudet.
function studioClickFirst(t0,segs=tmSegs()){const i=segs.indexOf(tmSegAt(t0,segs)),s=segs[i],u=4/s.den,k=Math.ceil((tmBeatAt(t0,segs)-s.b)/u-1e-8),t=tmTimeOfBeat(s.b+k*u,segs),nx=segs[i+1];return nx&&t>=nx.t-1e-9?nx.t:t}
function studioClickNext(t,segs=tmSegs()){const n=studioClickFirst(t+1e-6,segs);return n>t?n:t+1e-3}
function studioClickAccent(t,segs=tmSegs()){const s=tmSegAt(t+1e-9,segs),r=(tmBeatAt(t,segs)-s.b)/s.bl;return Math.abs(r-Math.round(r))<1e-6}
// Inräkning: en hel takt i aktuell taktart (n klick med ett klicks mellanrum).
function studioCountInfo(t){const s=tmSegAt(t),gap=4/s.den*60/s.bpm;return {n:s.num,gap,dur:s.num*gap}}
function studioScheduleMetro(){
  if(!ce.src||!ctx||!studioMasterGain)return;const span=ce.playEnd-ce.playStart;if(span<=0)return;
  const segs=tmSegs(),loopFirst=studioClickFirst(ce.playStart,segs),q=studioMetroState||(studioMetroState={t:loopFirst,cycle:0});
  for(let i=0;i<128;i++){
    if(q.t>=ce.playEnd){if(!ce.loop||loopFirst>=ce.playEnd)return;q.t=loopFirst;q.cycle++;continue}
    const at=ce.playClock+(q.cycle*span+q.t-ce.playStart)/(ce.rate||1);if(at>ctx.currentTime+.11)return;
    if(at>=ctx.currentTime-.025&&$('studioMetro').checked){const a=Math.max(ctx.currentTime+.004,at),o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=studioClickAccent(q.t,segs)?2400:1600;g.gain.setValueAtTime(Math.max(.0001,+$('studioVolume').value*.6),a);g.gain.exponentialRampToValueAtTime(.0001,a+.03);o.connect(g);g.connect(studioMasterGain);studioNodes.add(o);o.onended=()=>{studioNodes.delete(o);o.disconnect();g.disconnect()};o.start(a);o.stop(a+.03)}
    q.t=studioClickNext(q.t,segs)
  }
}
addEventListener('keydown',e=>{if(game.mode!=='chartedit'||ce.busy||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||'')||e.target?.isContentEditable)return;const mod=e.ctrlKey||e.metaKey;let handled=true;if(mod&&e.code==='KeyS')studioSave();else if(mod&&e.code==='KeyA')ceSelectNotes(ce.notes);else if(!mod&&/^Digit[1-8]$/.test(e.code)){const ins=+e.code.slice(-1)-1;if(e.altKey)ceSelectNotes(ce.notes.filter(n=>n.ins===ins));else if(!e.repeat){const t=chartSnap(ce.cursor,ceStep(),ce.offset,game.dur),old=ce.notes.find(n=>n.ins===ins&&Math.abs(n.t-t)<.0005);ceCommit(old?ce.notes.filter(n=>n!==old):[...ce.notes,{t,ins,acc:0,s:1}])}}else if(!mod&&['BracketLeft','BracketRight'].includes(e.code))studioChangeSpeed(studioRates[Math.max(0,Math.min(2,studioRates.indexOf(studioRate)+(e.code==='BracketLeft'?-1:1)))]);else if(!mod&&e.code==='KeyM')$('studioMetro').click();else if(!mod&&e.code==='KeyL')$('ceLoop').click();else if(e.code==='Home')ceGo(0);else if(['Comma','Period'].includes(e.code)){const sg=tmSegs();ceGo(Math.max(0,tmTimeOfBeat(tmBeatAt(ce.cursor,sg)+(e.code==='Comma'?-1:1)*studioStepBeats(),sg)))}else if(e.key==='?'){studioTab('check');const p=document.querySelector('.shortcuts');p.open=true;p.scrollIntoView({block:'nearest'})}else if(!mod&&!e.altKey&&e.code==='KeyN'){studioTab('check');studioDoubtGo(e.shiftKey?-1:1)}else if(!mod&&!e.altKey&&e.code==='KeyY')studioDoubtDone(false);else if(!mod&&!e.altKey&&e.code==='KeyT')studioTest();else if(!mod&&!e.altKey&&e.code==='KeyW')$('studioWaveOn').click();else handled=false;if(handled)e.preventDefault()});
setInterval(studioAutosave,20000);document.addEventListener('visibilitychange',()=>{if(document.hidden)studioAutosave()});addEventListener('pagehide',studioAutosave);
let studioArmed=false,studioRecBuf=[],studioRecording=false,studioRecLap=0,studioRecRange=null;
const studioLevelOrder=['veryeasy','easy','medium','adv','hard'];
function studioToggleRec(){if(ce.busy)return;if(studioRecording){ceStop();return}studioArmed=!studioArmed;studioNewSync()}
// Inspelning: tid i låten = tid sedan start (inräkningen ger negativ tid). Latensen räknas i verklig tid, därför före hastighetsskalningen.
// Varje not märks med varv, så att en not strax efter loopens början aldrig hamnar i föregående varvs tagning.
function studioCapture(ins,age=0){
  if(!studioRecording||!ce.src||!ctx)return false;
  const span=ce.playEnd-ce.playStart,rate=ce.rate||1,lat=Number($('studioInputLatency').value||0)/1000;
  const el=(ctx.currentTime-age-lat-ce.playClock)*rate;if(span<=0||el<0)return true;
  const lap=ce.loop?Math.floor(el/span):0,t=ce.playStart+(ce.loop?el-lap*span:el);if(t>=ce.playEnd)return true;
  if(!studioRecBuf.some(n=>n.ins===ins&&n._lap===lap&&Math.abs(n.t-t)<.03))studioRecBuf.push({t,ins,acc:0,s:1,_lap:lap});
  studioMessage('Spelar in … {0} noter',studioRecBuf.length);return true
}
// MIDI is opt-in; use the existing Android bridge instead of requesting Web MIDI twice.
let studioMidiAccess=null,studioMidiEnabled=false,studioMidiPending=false,studioMidiNames=[];
function studioMidiUi(){
  $('studioMidiConnect').disabled=ce.busy||studioMidiPending;
  $('studioMidiConnect').setAttribute('aria-pressed',String(studioMidiEnabled));
  $('studioMidiConnect').textContent=T(studioMidiEnabled?'Koppla från MIDI':'Anslut MIDI');
  $('studioMidiStatus').textContent=studioMidiEnabled?(studioMidiNames.join(', ')||T('Inga MIDI-ingångar')):T('MIDI frånkopplat');
}
function studioMidiNote(status,note,velocity,age=0){
  if(!studioMidiEnabled||ce.busy||(status&240)!==144||velocity<=0||!Object.prototype.hasOwnProperty.call(GM,note))return;
  studioCapture(GM[note],Math.max(0,Math.min(.5,age)));
}
function studioMidiRefresh(){
  if(!studioMidiAccess)return;
  studioMidiNames=[];
  for(const port of studioMidiAccess.inputs.values()){
    port.onmidimessage=studioMidiEnabled?e=>studioMidiNote(e.data[0],e.data[1],e.data[2],(performance.now()-e.timeStamp)/1000):null;
    if(port.state!=='disconnected')studioMidiNames.push(port.name||port.id);
  }
  studioMidiUi();
}
window.__bbMidiDevices=json=>{if(!studioMidiEnabled)return;try{studioMidiNames=JSON.parse(json).filter(d=>d.in).map(d=>d.name||d.id);studioMidiUi()}catch{}};
window.__bbMidiIn=(id,status,note,velocity,ts)=>{let age=0;try{age=(Number(window.BBNative.nanoNow())-Number(ts))/1e9}catch{}studioMidiNote(status,note,velocity,age)};
async function studioMidiToggle(){
  if(ce.busy||studioMidiPending)return;
  if(studioMidiEnabled){studioMidiEnabled=false;studioMidiNames=[];try{window.BBNative?.midiStop?.()}catch{}studioMidiRefresh();if(studioMidiAccess)studioMidiAccess.onstatechange=null;studioMidiUi();return}
  studioMidiPending=true;studioMidiUi();
  try{
    if(window.BBNative?.midiStart){studioMidiEnabled=true;window.BBNative.midiStart()}
    else{if(!navigator.requestMIDIAccess)throw Error('unsupported');studioMidiAccess=await navigator.requestMIDIAccess({sysex:false});studioMidiEnabled=true;studioMidiAccess.onstatechange=studioMidiRefresh;studioMidiRefresh()}
  }catch{studioMidiEnabled=false;studioMessage('MIDI kunde inte anslutas.')}
  finally{studioMidiPending=false;studioMidiUi()}
}
$('studioMidiConnect').onclick=studioMidiToggle;
const studioOriginalStop=ceStop;
// En tagning slås ihop med befintliga noter utan att ersätta dem och blir ett enda ångrasteg.
function studioCommitTake(take,keepPlaying){
  if(!take?.length)return false;const next=ce.notes.slice(),lo=studioRecRange?.a??0,hi=studioRecRange?.b??game.dur;
  let added=0;
  for(const {_lap,...n} of take){const t=Math.min(hi-1e-6,Math.max(lo,chartSnap(n.t,ceStep(),ce.offset,game.dur)));if(!next.some(x=>x.ins===n.ins&&Math.abs(x.t-t)<.0005)){next.push({...n,t});added++}}
  if(!added)return false; // inga nya noter: inget tomt ångringssteg
  if(!keepPlaying)return ceCommit(next);
  const src=ce.src;ce.src=null;let ok;try{ok=ceCommit(next)}finally{ce.src=src}return ok
}
// Vid loop: varje varv committas för sig (ett Ctrl+Z per varv) medan uppspelningen fortsätter.
function studioRecordLapTick(){
  if(!studioRecording||!ce.loop||!ce.src||!ctx)return;
  const span=ce.playEnd-ce.playStart;if(span<=0)return;
  const elapsed=Math.max(0,ctx.currentTime-ce.playClock)*(ce.rate||1),grace=.5+Math.max(0,Number($('studioInputLatency').value||0)/1000)+.05,lap=Math.floor(Math.max(0,elapsed-grace*(ce.rate||1))/span);
  if(lap<=studioRecLap)return;
  studioRecLap=lap;const take=studioRecBuf.filter(n=>n._lap<lap);studioRecBuf=studioRecBuf.filter(n=>n._lap>=lap);
  if(studioCommitTake(take,true)&&studioNoteSchedule)studioNoteSchedule.idx=chartLowerBound(ce.notes,ce.playStart+elapsed%span)
}
ceStop=function(){const take=studioRecording?studioRecBuf:null;studioRecording=false;studioRecBuf=[];if(take)studioArmed=false;studioOriginalStop();if(take?.length){for(const lap of [...new Set(take.map(n=>n._lap))].sort((a,b)=>a-b))studioCommitTake(take.filter(n=>n._lap===lap),false)}studioSpeedSync()};
const studioOriginalCommit=ceCommit,studioOriginalUndo=ceUndo;
ceCommit=function(...a){studioEditGen++;const ok=studioOriginalCommit.apply(this,a);if(!ok)studioEditGen--;return ok};
ceUndo=function(...a){const before=ce.notes;studioEditGen++;const r=studioOriginalUndo.apply(this,a);if(ce.notes===before)studioEditGen--;return r};
$('studioTitle').addEventListener('change',()=>{studioEditGen++;studioExtraSync()});$('studioDuration').addEventListener('change',()=>{studioEditGen++;studioExtraSync()});
// Förflyttning i tid sker i slag, inte sekunder: varje not hamnar då rätt även när tempot ändras mellan noterna.
function studioStepBeats(){const s=ceStep();return s?s/ce.beat:1/16}
function studioTransform(dt,di,acc,db=0){
  if(ce.busy||!ce.selection.size)return;
  const chosen=ceSelected(),rest=ce.notes.filter(n=>!ce.selection.has(ceKey(n))),segs=db?tmSegs():null;
  const moved=chosen.map(n=>({...n,t:Math.max(0,Math.min(game.dur-.000001,db?tmTimeOfBeat(tmBeatAt(n.t,segs)+db,segs):n.t+dt)),ins:n.ins+di,...(acc==null?{}:{acc})}));
  if(moved.some(n=>n.ins<0||n.ins>7)||moved.some((n,i)=>[...rest,...moved.slice(0,i)].some(x=>x.ins===n.ins&&Math.abs(x.t-n.t)<.0005))){studioMessage('Notgruppen överlappar befintliga noter. Välj en annan position.');return}
  ceCommit([...rest,...moved],moved)
}
function studioNudge(dir){studioTransform(0,0,undefined,dir*studioStepBeats())}
function studioNpsCursor(){const marker=$('studioNpsCursor');if(marker)marker.style.left=(100*Math.max(0,Math.min(1,ce.cursor/(game.dur||1))))+'%'}
function studioQuality(){studioDoubtSync();studioTwinSync();const cv=$('studioNps'),w=Math.max(1,cv.clientWidth),h=56;if(cv.width!==w)cv.width=w;const g=cv.getContext('2d');g.clearRect(0,0,w,h);const bins=new Array(Math.max(1,Math.ceil(game.dur))).fill(0);for(const n of ce.notes)bins[Math.floor(n.t)]++;const max=Math.max(1,...bins);g.fillStyle='#65dce8';g.globalAlpha=.55;bins.forEach((v,i)=>g.fillRect(i*w/bins.length,h-v/max*h,Math.max(1,w/bins.length),v/max*h));g.globalAlpha=1;studioNpsCursor();const root=$('studioChecks');root.replaceChildren();const groups=new Map(),last=Array(8).fill(-Infinity),over=[],near=[],dense=[],lower=[];for(const n of ce.notes){const k=Math.round(n.t*1000);groups.set(k,(groups.get(k)||0)+1);if(n.t-last[n.ins]<STUDIO_NEAR_S)near.push(n.t);last[n.ins]=n.t}for(const [k,v] of groups)if(v>STUDIO_MAX_SIMUL)over.push(k/1000);const cap=STUDIO_NPS_CAP[studioLevelOrder.indexOf(S.diff)];bins.forEach((v,i)=>{if(v>cap)dense.push(i)});const idx=studioLevelOrder.indexOf(S.diff),higher=ce.charts?.[studioLevelOrder[idx+1]];if(higher){const a=new Map(),b=new Map();for(const n of ce.notes){const k=Math.floor(n.t/STUDIO_LOWER_WINDOW_S);a.set(k,(a.get(k)||0)+1)}for(const n of higher){const k=Math.floor(n.t/STUDIO_LOWER_WINDOW_S);b.set(k,(b.get(k)||0)+1)}for(const [k,v] of a)if(v>(b.get(k)||0))lower.push(k*STUDIO_LOWER_WINDOW_S)}for(const [arr,key] of [[over,'{0} ställen med fler än 3 samtidiga noter'],[dense,'{0} sekunder över rekommenderad täthet'],[near,'{0} nästan överlappande noter'],[lower,'{0} avsnitt där lägre nivå är tätare än högre']])if(arr.length){const li=document.createElement('li'),b=document.createElement('button');b.textContent='⚠ '+T(key,arr.length);b.onclick=()=>ceGo(arr[0]);li.append(b);root.append(li)}if(!root.children.length)root.textContent='✓ '+T('Inga problem')}
let studioQualityTimer;
// Reducering (F7): thinChart antar ett jämnt tempo, så varje tempo-segment reduceras för sig med sitt eget tempo och sin egen start.
function studioReduceNotes(source,target){
  const segs=tmSegs(),out=[];
  segs.forEach((s,i)=>{const lo=i?s.t:-Infinity,hi=i+1<segs.length?segs[i+1].t:Infinity,part=source.filter(n=>n.t>=lo&&n.t<hi);if(part.length)out.push(...thinChart(part,target,s.t,60/s.bpm,s.bpm))});
  return out.sort((a,b)=>a.t-b.t)
}
function studioNewSync(){if(!$('studioRec'))return;studioMidiUi();const busy=ce.busy;studioMarkersSync();studioTempoSync();$('studioRec').disabled=busy||(!game.buf&&!ce.notes.length);$('studioRec').setAttribute('aria-pressed',String(studioArmed));$('studioCountWrap').hidden=!studioArmed;$('studioInputLatency').disabled=busy||studioRecording;$('studioSelInfo').textContent=T('{0} markerade',ce.selection.size);for(const id of ['studioNudgeEarlier','studioNudgeLater','studioLaneLeft','studioLaneRight','studioAccent'])$(id).disabled=busy||!ce.selection.size;for(const id of ['studioSelAll','studioSelLane'])$(id).disabled=busy;$('studioReduce').disabled=busy||ce.b<=ce.a;$('studioExportChart').disabled=busy||!ce.notes.length;$('studioExportBtn').disabled=busy||!studioTotalNotes();clearTimeout(studioQualityTimer);studioQualityTimer=setTimeout(studioQuality,150)}
$('studioRec').onclick=studioToggleRec;$('studioInputLatency').value=studioGet('input_latency',0);$('studioInputLatency').onchange=()=>{const v=Math.max(-200,Math.min(400,Number($('studioInputLatency').value)||0));$('studioInputLatency').value=v;studioSet('input_latency',v)};
$('studioNudgeEarlier').onclick=()=>studioNudge(-1);$('studioNudgeLater').onclick=()=>studioNudge(1);$('studioLaneLeft').onclick=()=>studioTransform(0,-1);$('studioLaneRight').onclick=()=>studioTransform(0,1);$('studioAccent').onchange=e=>{if(e.target.value!=='')studioTransform(0,0,+e.target.value);e.target.value=''};$('studioSelAll').onclick=()=>ceSelectNotes(ce.notes);$('studioSelLane').onchange=e=>{if(e.target.value!=='')ceSelectNotes(ce.notes.filter(n=>n.ins===+e.target.value));e.target.value=''};$('studioNps').onclick=e=>ceGo((e.clientX-e.currentTarget.getBoundingClientRect().left)/e.currentTarget.clientWidth*game.dur);
$('studioReduce').onclick=()=>{const target=$('ceDiff').value;if(studioLevelOrder.indexOf(target)>=studioLevelOrder.indexOf(S.diff)){studioMessage('Välj en lägre nivå.');return}if(!studioConfirm(T('Ersätt det markerade avsnittet på målnivån?')))return;const a=ce.a,b=ce.b,source=ce.notes.filter(n=>n.t>=a&&n.t<b),reduced=studioReduceNotes(source,target);studioSwitchLevel(target);ceCommit(chartReplace(ce.notes,reduced,a,b,game.dur))};
const studioMenu=$('studioExportMenu'),studioMenuList=studioMenu.querySelector('.menu-list');function studioMenuOpen(open){studioMenuList.hidden=!open;$('studioExportBtn').setAttribute('aria-expanded',String(open));if(open)studioMenuList.querySelector('button:not(:disabled)')?.focus()}
$('studioExportBtn').onclick=()=>studioMenuOpen(studioMenuList.hidden);document.addEventListener('click',e=>{if(!studioMenu.contains(e.target)||e.target.closest('.menu-list button'))studioMenuOpen(false)});studioMenu.addEventListener('keydown',e=>{if(e.key==='Escape'){studioMenuOpen(false);$('studioExportBtn').focus();e.stopPropagation()}if(!studioMenuList.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){const a=[...studioMenuList.querySelectorAll('button:not(:disabled)')];a[(a.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:a.length-1))%a.length]?.focus();e.preventDefault();e.stopPropagation()}});
// Ren funktion (testbar): Clone Hero .chart från aktiv nivå. Fast tempo tills F8 finns.
function studioChartSegs(){const s=tmSegs();return tmBuild([{...s[0],t:0},...s.slice(1)])}
function studioChartText(notes,segs,markers=[],res=192){
  const map=[[0],[1],[1],[2,66],[3,67],[3],[2],[4,68]],seen=new Set(),events=[],tick=t=>Math.max(0,Math.round(tmBeatAt(t,segs)*res));
  for(const n of notes){const k0=tick(n.t);for(const lane of map[n.ins]){const k=k0+':'+lane;if(seen.has(k))continue;seen.add(k);events.push([k0,lane])}}
  events.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const sections=markers.map(m=>[tick(m.t),String(m.name).replace(/["\r\n]/g,' ')]).sort((a,b)=>a[0]-b[0]);
  const sync=segs.flatMap(s=>{const k=Math.round(s.b*res);return [k+' = B '+Math.round(s.bpm*1000),k+' = TS '+s.num+(s.den===4?'':' '+Math.log2(s.den))]});
  return '[Song]\n{\n'+(chartExportNick()?'  Charter = \"'+chartExportNick()+'\"\n':'')+'  Resolution = '+res+'\n}\n[SyncTrack]\n{\n'+sync.map(l=>'  '+l).join('\n')+'\n}\n'+(sections.length?'[Events]\n{\n'+sections.map(([t,n])=>'  '+t+' = E "section '+n+'"').join('\n')+'\n}\n':'')+'[ExpertDrums]\n{\n'+events.map(([t,n])=>'  '+t+' = N '+n+' 0').join('\n')+'\n}\n'
}
$('studioExportChart').onclick=async()=>{if(!studioConfirm(T('Clone Hero kan slå ihop instrument och ändra taktstarten. Exportera .bbchart för att bevara alla detaljer. Fortsätta?')))return;ceStop();const text=studioChartText(ce.notes,studioChartSegs(),studioMarkers),name='MIDI-Beat-'+S.diff+'.chart';try{const writer=await bbWriter(name,'Clone Hero chart','text/plain');await writer.write(new TextEncoder().encode(text));await writer.close();studioMessage('Clone Hero .chart sparad: {0}',name)}catch(e){studioMessage('Kunde inte spara notfilen: {0}',e.message)}};
addEventListener('keydown',e=>{if(ce.busy||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||'')||e.target?.isContentEditable)return;if(studioMenu.contains(e.target)&&!studioMenuList.hidden)return;let handled=true;if(e.code==='KeyR'&&!e.ctrlKey&&!e.metaKey)studioToggleRec();else if(studioRecording&&/^Digit[1-8]$/.test(e.code)&&!e.altKey&&!e.ctrlKey&&!e.metaKey){if(!e.repeat)studioCapture(+e.code.slice(-1)-1)}else if(e.altKey&&['ArrowUp','ArrowDown'].includes(e.code))studioNudge(e.code==='ArrowUp'?1:-1);else if(['ArrowLeft','ArrowRight'].includes(e.code))studioTransform(0,e.code==='ArrowLeft'?-1:1);else handled=false;if(handled){e.preventDefault();e.stopImmediatePropagation()}},true);

// Sektionsmarkörer (F9). Sparas som extra fält `markers` i .bbchart (äldre läsare ignorerar det) och som [Events] i .chart.
const STUDIO_MARKERS_MAX=200;
function studioCleanMarkers(list,dur){
  if(!Array.isArray(list))return [];
  const out=list.filter(m=>m&&Number.isFinite(m.t)&&m.t>=0&&m.t<dur).slice(0,STUDIO_MARKERS_MAX).map(m=>({t:m.t,name:String(m.name??'').slice(0,40)}));
  return out.sort((a,b)=>a.t-b.t)
}
const studioOriginalDocument=chartDocument;
chartDocument=function(...a){const d=studioOriginalDocument.apply(this,a);if(studioMarkers.length)d.markers=studioMarkers.map(({t,name})=>({t,name}));const segs=tmSegs();if(segs.length>1||segs[0].num!==4||segs[0].den!==4){d.tempos=segs.map(({t,bpm,num,den})=>({t,bpm,num,den}));if(d.charts)d.version=3}return d};
// MIDI-exporten (delad kärna) hämtar sektionsmarkörer härifrån och skriver dem som markörhändelser (FF 06).
chartMarkers=function(){return studioMarkers.map(({t,name})=>({t,name}))};
function studioMarkersChanged(){ce.dirty=true;studioEditGen++;studioMarkersKey='';ceSync();ceDraw()}
function studioMarkerAdd(){
  if(ce.busy)return;if(studioMarkers.length>=STUDIO_MARKERS_MAX){studioMessage('För många markörer.');return}
  const t=ce.cursor,name=$('studioMarkerName').value.trim()||T('Sektion {0}',studioMarkers.length+1),near=studioMarkers.find(m=>Math.abs(m.t-t)<.001);
  if(near)near.name=name;else studioMarkers=[...studioMarkers,{t,name}].sort((a,b)=>a.t-b.t);
  $('studioMarkerName').value='';studioMarkersChanged()
}
function studioMarkerRemove(m){if(ce.busy)return;studioMarkers=studioMarkers.filter(x=>x!==m);studioMarkersChanged()}
function studioMarkerRename(m,li,btn){
  const input=document.createElement('input');input.value=m.name;input.maxLength=40;input.setAttribute('aria-label',T('Namn'));
  let done=false;const finish=save=>{if(done)return;done=true;if(save&&input.value.trim()&&input.value.trim()!==m.name){m.name=input.value.trim();studioMarkersChanged()}else{studioMarkersKey='';studioMarkersSync()}};
  input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')finish(true);else if(e.key==='Escape')finish(false)};input.onblur=()=>finish(true);
  btn.replaceWith(input);input.focus();input.select()
}
function studioMarkerRange(){
  if(ce.busy)return;const eps=1e-6,before=studioMarkers.filter(m=>m.t<=ce.cursor+eps).at(-1),after=studioMarkers.find(m=>m.t>ce.cursor+eps);
  const a=before?before.t:0,b=after?after.t:game.dur;if(b-a<.01)return;ceSetRange(a,b);ceDraw()
}
function studioMarkersSync(){
  const busy=ce.busy;for(const id of ['studioMarkerName','studioMarkerAdd','studioMarkerRange'])$(id).disabled=busy;
  const key=S.lang+'|'+busy+'|'+studioMarkers.map(m=>m.t+':'+m.name).join('|');if(key===studioMarkersKey)return;studioMarkersKey=key;
  const root=$('studioMarkers');root.replaceChildren();
  if(!studioMarkers.length){const li=document.createElement('li');li.className='muted tiny';li.textContent=T('Inga markörer');root.append(li);return}
  for(const m of studioMarkers){
    const li=document.createElement('li'),go=document.createElement('button'),del=document.createElement('button'),name=document.createElement('span'),time=document.createElement('span');
    go.type=del.type='button';go.className='marker-go';name.textContent=m.name;time.textContent=mmss(m.t);time.className='muted';go.append(name,time);go.disabled=del.disabled=busy;
    go.title=m.name+' · '+mmss(m.t);go.onclick=()=>ceGo(m.t);go.ondblclick=()=>studioMarkerRename(m,li,go);
    del.textContent='✕';del.className='marker-del';del.setAttribute('aria-label',T('Ta bort markör'));del.title=T('Ta bort markör');del.onclick=()=>studioMarkerRemove(m);
    li.append(go,del);root.append(li)
  }
}
let studioFlagHits=[],studioFlagDrag=null;
function studioDrawMarkers(){
  studioFlagHits=[];
  const g=ce.geom,cv=$('ceGrid'),segs=tmSegs();if(!g||!cv||(!studioMarkers.length&&segs.length<2))return;
  const x=cv.getContext('2d'),dpr=Math.min(devicePixelRatio||1,1.5),end=ce.start+ce.span;
  x.save();x.setTransform(dpr,0,0,dpr,0,0);x.beginPath();x.rect(g.left,g.top,g.W-g.left,g.lh);x.clip();x.font='11px system-ui';x.textAlign='left';
  for(const m of studioMarkers){
    if(m.t<ce.start-.001||m.t>end+.001)continue;const y=Math.round(g.tx(m.t))+.5;
    x.strokeStyle='rgba(255,210,63,.7)';x.lineWidth=1;x.setLineDash([5,3]);x.beginPath();x.moveTo(g.left,y);x.lineTo(g.W-6,y);x.stroke();x.setLineDash([]);
    const label='⚑ '+m.name,w=Math.min(g.W-g.left-12,x.measureText(label).width+8);x.fillStyle='rgba(12,14,24,.85)';x.fillRect(g.left+2,y-14,w,14);x.fillStyle='#ffd23f';x.fillText(label,g.left+6,y-3,w-6)
  }
  if(segs.length>1)segs.forEach((s,k)=>{
    if(s.t<ce.start-.001||s.t>end+.001)return;const y=Math.round(g.tx(s.t))+.5,label='♩='+Math.round(s.bpm*100)/100+(s.num!==4||s.den!==4?' '+s.num+'/'+s.den:'');
    x.strokeStyle='rgba(132,229,239,.85)';x.lineWidth=1;x.beginPath();x.moveTo(g.left,y);x.lineTo(g.W-6,y);x.stroke();x.textAlign='right';
    const w=x.measureText(label).width;x.fillStyle='rgba(12,14,24,.85)';x.fillRect(g.W-12-w,y-14,w+8,14);x.fillStyle='#84e5ef';x.fillText(label,g.W-8,y-3);
    studioFlagHits.push({k,x0:g.W-12-w,x1:g.W-4,y0:y-14,y1:y+3})
  });
  x.restore()
}
// Klick på en tempoflagga väljer segmentet (flyttar markören dit). Shift-drag flyttar segmentets start; den snappar till närmaste slag i föregående segment.
function studioFlagAt(e){if(!ce.geom||ce.busy||game.mode!=='chartedit')return null;const p=cePoint(e);return studioFlagHits.find(h=>p.x>=h.x0&&p.x<=h.x1&&p.y>=h.y0&&p.y<=h.y1)||null}
function studioMoveTempo(k,t){
  const segs=tmSegs(),prev=segs[k-1],next=segs[k+1];if(ce.busy||k<1||k>=segs.length||!ce.tempos[k])return false;
  const nt=prev.t+Math.round((t-prev.t)*prev.bpm/60)*60/prev.bpm,hi=(next?next.t:game.dur)-.001;
  if(!(nt>prev.t+.001&&nt<hi)||Math.abs(nt-segs[k].t)<1e-6)return false;
  ce.tempos[k]={...ce.tempos[k],t:nt};studioTempoChanged(false);return true
}
{const host=$('ceGrid').parentElement,grid=$('ceGrid');
 host.addEventListener('pointerdown',e=>{
  if(e.target!==grid||e.button!==0)return;const h=studioFlagAt(e);if(!h)return;e.preventDefault();e.stopPropagation();
  const s=tmSegs()[h.k];if(e.shiftKey&&h.k>0){studioFlagDrag={id:e.pointerId,k:h.k};try{grid.setPointerCapture(e.pointerId)}catch{}}else ceGo(s.t,false)
 },true);
 host.addEventListener('pointermove',e=>{
  if(!studioFlagDrag||e.pointerId!==studioFlagDrag.id)return;e.stopPropagation();if(!ce.geom)return;studioMoveTempo(studioFlagDrag.k,ce.geom.at(cePoint(e).y))
 },true);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(type,e=>{if(studioFlagDrag&&e.pointerId===studioFlagDrag.id){e.stopPropagation();studioFlagDrag=null;try{grid.releasePointerCapture(e.pointerId)}catch{}}},true)}
// Tangentbords-/touchalternativ till Shift-drag: flytta det valda tempot (inte det första) till markören.
function studioTempoMove(){const {i}=studioActiveSeg();if(i<1){studioMessage('Välj ett tempo efter det första.');return}if(!studioMoveTempo(i,ce.cursor))studioMessage('Tempot kunde inte flyttas hit.');else studioMessage('Tempot flyttades.')}
$('studioMarkerAdd').onclick=studioMarkerAdd;$('studioMarkerRange').onclick=studioMarkerRange;$('studioMarkerName').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')studioMarkerAdd()};
const studioOriginalDraw=ceDraw;ceDraw=function(...a){studioOriginalDraw.apply(this,a);if(game.mode==='chartedit')studioDrawMarkers()};

// Tempokarta (F8). Modellen (tm*) ligger i den delade kärnan; här finns UI och redigering.
// Segment 0 styrs av ce.offset/ce.beat (fälten BPM/Taktstart); övriga segment ligger i ce.tempos.
const STUDIO_TEMPOS_MAX=200,STUDIO_SIGS=['2/4','3/4','4/4','5/4','6/8','7/8','12/8'];
let studioTempoKey='',studioTaps=[],studioTapBpm=0;
function studioCleanTempos(list,dur,offset,beat){
  const src=Array.isArray(list)?list:[],ok=s=>s&&Number.isFinite(s.t)&&Number.isFinite(s.bpm)&&s.bpm>=30&&s.bpm<=400;
  const sig=s=>({num:Number.isInteger(s?.num)&&s.num>=1&&s.num<=16?s.num:4,den:[2,4,8,16].includes(s?.den)?s.den:4});
  const out=[{t:offset,bpm:60/beat,...sig(src[0])}];
  for(const s of src.slice(1).filter(ok).filter(s=>s.t>offset+1e-6&&s.t<dur).sort((a,b)=>a.t-b.t).slice(0,STUDIO_TEMPOS_MAX))out.push({t:s.t,bpm:s.bpm,...sig(s)});
  return out
}
function studioTempoChanged(zoom){ce.dirty=true;studioEditGen++;studioTempoKey='';if(zoom)$('ceZoom').onchange();ceSync();ceDraw()}
function studioActiveSeg(){const segs=tmSegs(),seg=tmSegAt(ce.cursor,segs);return {segs,seg,i:segs.indexOf(seg)}}
function studioSetActiveBpm(value){
  if(ce.busy)return;const bpm=Math.min(400,Math.max(30,+value||120)),{i}=studioActiveSeg();
  if(i===0){ce.beat=60/bpm;ce.tempos[0]={...ce.tempos[0],bpm}}else ce.tempos[i]={...ce.tempos[i],bpm};
  studioTempoChanged(i===0)
}
function studioSetActiveSig(text){
  if(ce.busy||!STUDIO_SIGS.includes(text))return;const [num,den]=text.split('/').map(Number),{i}=studioActiveSeg();
  ce.tempos[i]={...ce.tempos[i],num,den};studioTempoChanged(false)
}
function studioTempoAdd(){
  if(ce.busy)return;const segs=tmSegs();if(segs.length>=STUDIO_TEMPOS_MAX)return;
  const t=tmTimeOfBeat(Math.round(tmBeatAt(ce.cursor,segs)),segs);
  if(t<=ce.offset+.001||t>=game.dur){studioMessage('Tempot måste ligga efter första taktstarten.');return}
  if(segs.some(s=>Math.abs(s.t-t)<.001)){studioMessage('Det finns redan ett tempo här.');return}
  const cur=tmSegAt(t,segs);ce.tempos=[...ce.tempos,{t,bpm:cur.bpm,num:cur.num,den:cur.den}].sort((a,b)=>a.t-b.t);
  ceGo(t,false);studioTempoChanged(false)
}
function studioTempoRemove(i){if(ce.busy||i<1||i>=ce.tempos.length)return;ce.tempos=ce.tempos.filter((_,k)=>k!==i);studioTempoChanged(false)}
function studioTap(){
  const now=performance.now();if(studioTaps.length&&now-studioTaps.at(-1)>2000)studioTaps=[];
  studioTaps=[...studioTaps,now].slice(-9);
  if(studioTaps.length>=4){studioTapBpm=Math.min(400,Math.max(30,60000/((studioTaps.at(-1)-studioTaps[0])/(studioTaps.length-1))));$('studioTapOut').textContent='≈ '+studioTapBpm.toFixed(1)+' BPM';$('studioTapUse').hidden=false}
  else{studioTapBpm=0;$('studioTapUse').hidden=true;$('studioTapOut').textContent=T('{0} tryck',studioTaps.length)}
}
function studioTempoSync(){
  if(!$('studioTempoList'))return;const busy=ce.busy;
  if(Array.isArray(ce.tempos)&&ce.tempos.some((s,i)=>i&&s.t<=ce.offset+1e-6))ce.tempos=ce.tempos.filter((s,i)=>!i||s.t>ce.offset+1e-6);
  for(const id of ['studioTap','studioTempoAdd','studioTimeSig','studioTapUse'])$(id).disabled=busy;$('studioTempoMove').disabled=busy||studioActiveSeg().i<1;
  const {segs,seg,i}=studioActiveSeg();
  if(document.activeElement!==$('ceBpm'))$('ceBpm').value=seg.bpm.toFixed(2);
  $('studioTimeSig').value=seg.num+'/'+seg.den;
  const key=S.lang+'|'+busy+'|'+i+'|'+segs.map(s=>s.t+':'+s.bpm+':'+s.num+'/'+s.den).join('|');if(key===studioTempoKey)return;studioTempoKey=key;
  const root=$('studioTempoList');root.replaceChildren();
  segs.forEach((s,k)=>{
    const li=document.createElement('li'),go=document.createElement('button');go.type='button';go.className='marker-go';go.disabled=busy;go.setAttribute('aria-pressed',String(k===i));if(k===i)go.style.color='var(--primary)';
    const a=document.createElement('span'),b=document.createElement('span');a.textContent=T('Takt {0}',s.bar0+1)+' · '+(Math.round(s.bpm*100)/100);b.textContent=s.num+'/'+s.den;b.className='muted';go.append(a,b);go.title=mmss(s.t);go.onclick=()=>ceGo(s.t);li.append(go);
    if(k){const del=document.createElement('button');del.type='button';del.className='marker-del';del.textContent='✕';del.disabled=busy;del.setAttribute('aria-label',T('Ta bort tempo'));del.title=T('Ta bort tempo');del.onclick=()=>studioTempoRemove(k);li.append(del)}
    root.append(li)
  })
}
$('ceBpm').onchange=e=>{studioSetActiveBpm(e.target.value);e.target.value=studioActiveSeg().seg.bpm.toFixed(2)};
$('studioTempoMove').onclick=studioTempoMove;$('studioTimeSig').onchange=e=>studioSetActiveSig(e.target.value);$('studioTempoAdd').onclick=studioTempoAdd;$('studioTap').onclick=studioTap;
$('studioTapUse').onclick=()=>{if(studioTapBpm){studioSetActiveBpm(studioTapBpm);studioTaps=[];studioTapBpm=0;$('studioTapOut').textContent='';$('studioTapUse').hidden=true}};

/* ---- Notes the analysis was unsure about ----
   A note is marked when the drum it stands for was heard only just above the engine's limit, or was not heard at all but filled in from a repeated passage.
   The marks belong to this analysis: a note that is moved, added or approved by hand has none, and nothing about them is written to the chart. */
const STUDIO_FLOOR=[.26,.28,.38,.43,.50],STUDIO_UNSURE=.07,STUDIO_CLASS=[[0],[1],[1,2],[3],[3,4],[2],[2],[4]];
function studioFindDoubt(charts,raw){
  const keys=new Map();if(!raw?.length)return keys;const T0=raw.map(o=>o.t);
  for(const notes of Object.values(charts))for(const n of notes){const k=Math.round(n.t*1000)+'|'+n.ins;if(keys.has(k))continue;
    let lo=0,hi=T0.length;while(lo<hi){const m=lo+hi>>1;if(T0[m]<n.t-.045)lo=m+1;else hi=m}
    let near=false,best=-1;for(let i=lo;i<raw.length&&T0[i]<=n.t+.045;i++){const ai=raw[i].ai;near=true;if(!ai){best=1;continue}for(const c of STUDIO_CLASS[n.ins])if(ai[c]!=null)best=Math.max(best,ai[c]-STUDIO_FLOOR[c])}
    keys.set(k,!near||best<0?'filled':best<STUDIO_UNSURE?'weak':null)}
  for(const [k,v] of keys)if(!v)keys.delete(k);return keys;
}
let studioDoubt={raw:null,keys:new Map()};
const studioDoubtKey=n=>Math.round(n.t*1000)+'|'+n.ins,studioDoubtOf=n=>game.raw&&studioDoubt.raw===game.raw?studioDoubt.keys.get(studioDoubtKey(n)):undefined;
const studioDoubtList=()=>ce.notes.filter(n=>studioDoubtOf(n));
function studioDrawDoubt(x,n,nx,y,w,h){if(!studioDoubtOf(n))return;x.strokeStyle='#ffd23f';x.lineWidth=1.5;x.setLineDash([4,3]);x.strokeRect(nx-3,y-h/2-3,w+6,h+6);x.setLineDash([]);if(w>26){x.fillStyle='#ffd23f';x.textAlign='left';x.font='bold 12px system-ui';x.fillText('?',nx+w+5,y+4)}}
function studioDoubtSync(){
  const list=studioDoubtList(),has=game.raw&&studioDoubt.raw===game.raw,one=ce.selection.size===1?list.find(n=>ce.selection.has(ceKey(n))):null;
  $('studioDoubtInfo').textContent=!has?T('Analysera låten för att se vilka noter som är osäkra.'):one?T(studioDoubtOf(one)==='filled'?'{0} av {1}: hördes inte, ifylld från en likadan passage.':'{0} av {1}: hördes svagt.',list.indexOf(one)+1,list.length):list.length?T('{0} osäkra noter på den här nivån.',list.length):T('Inga osäkra noter kvar på den här nivån.');
  for(const id of ['studioDoubtPrev','studioDoubtNext'])$(id).disabled=ce.busy||!list.length;for(const id of ['studioDoubtOk','studioDoubtDel'])$(id).disabled=ce.busy||!one;
}
/** Selects the next (or previous) marked note, places the cursor a little before it, and starts over at the end. */
function studioDoubtGo(dir=1,from=null){
  if(ce.busy)return;const list=studioDoubtList();if(!list.length){studioDoubtSync();return}
  if(from===null){const s=ce.selection.size===1&&ce.notes.find(n=>ce.selection.has(ceKey(n)));if(s){const i=list.indexOf(s);if(i>=0){studioDoubtShow(list[(i+dir+list.length)%list.length]);return}from=s.t}else from=ce.cursor}
  studioDoubtShow(dir>0?list.find(n=>n.t>=from-1e-6)||list[0]:list.findLast(n=>n.t<=from+1e-6)||list.at(-1));
}
function studioDoubtShow(n){ceGo(Math.max(0,n.t-ce.beat));ceSelectNotes([n]);studioDoubtSync()}
function studioDoubtDone(remove){
  const n=ce.selection.size===1&&ce.notes.find(x=>ce.selection.has(ceKey(x)));if(ce.busy||!n||!studioDoubtOf(n))return;
  if(remove)ceDeleteNotes();else{studioDoubt.keys.delete(studioDoubtKey(n));ceClearSelection()}
  if(studioDoubtList().length)studioDoubtGo(1,n.t);else{studioDoubtSync();ceDraw()}
}
/* Similar bars: a correction made once can be copied to the other bars that play nearly the same. Works on the active level, from its notes alone. */
const STUDIO_TWIN=.7,STUDIO_EARLY=1/16; // beats: a hit just before the bar line belongs to the bar that follows
/** Bars of the song: beat where each starts and ends, and its notes as beats from the start. */
function studioBars(notes=ce.notes,segs=tmSegs(),dur=game.dur){
  const out=[];segs.forEach((s,i)=>{const end=i+1<segs.length?segs[i+1].b:tmBeatAt(dur,segs);for(let b=s.b;b<end-1e-6;b+=s.bl)out.push({n:out.length+1,b,e:Math.min(end,b+s.bl),bl:s.bl,notes:[]})});
  let k=0;for(const n of notes){const b=tmBeatAt(n.t,segs)+STUDIO_EARLY;while(k<out.length-1&&b>=out[k].e)k++;if(out[k]&&b>=out[k].b&&b<out[k].e)out[k].notes.push({n,at:b-STUDIO_EARLY-out[k].b})}
  return out;
}
/** 0..1: the share of notes that have a partner on the same lane, no more than a sixteenth of a beat away. */
function studioLikeness(a,b){
  if(Math.abs(a.bl-b.bl)>1e-6||Math.abs((a.e-a.b)-(b.e-b.b))>1e-6||!a.notes.length||!b.notes.length)return 0;const used=new Set();let hit=0;
  for(const x of a.notes){let best=-1,d=1/16+1e-6;b.notes.forEach((y,i)=>{const q=Math.abs(x.at-y.at);if(y.n.ins===x.n.ins&&!used.has(i)&&q<=d){d=q;best=i}});if(best>=0){used.add(best);hit++}}
  return 2*hit/(a.notes.length+b.notes.length);
}
let studioTwinFrom=null;
const studioBarAt=(t,bars)=>{const b=tmBeatAt(t)+1e-6;return bars.find(x=>b>=x.b&&b<x.e)};
/** The chosen bar and the bars that are like it without being the same. */
function studioTwins(){
  if(studioTwinFrom===null)return {bar:null,list:[]};const bars=studioBars(),bar=bars.find(x=>Math.abs(x.b-studioTwinFrom)<1e-6);if(!bar||bar.notes.length<3)return {bar,list:[]};
  return {bar,list:bars.filter(x=>x!==bar).map(x=>({...x,like:studioLikeness(bar,x)})).filter(x=>x.like>=STUDIO_TWIN&&x.like<1-1e-9)};
}
function studioTwinSync(){
  const {bar,list}=studioTwins(),b=tmBeatAt(ce.cursor)+1e-6,here=list.find(x=>b>=x.b&&b<x.e);
  $('studioTwinInfo').textContent=!bar?T('Rätta en takt, ställ markören i den och hitta takterna som liknar den.'):bar.notes.length<3?T('Takten har för få noter för att jämföras.'):here?T('Takt {0} liknar takt {1} till {2} %.',here.n,bar.n,Math.min(99,Math.round(here.like*100))):list.length?T('Takt {0}: {1} liknande takter skiljer sig.',bar.n,list.length):T('Takt {0}: inga liknande takter skiljer sig.',bar.n);
  $('studioTwinFind').disabled=ce.busy;for(const id of ['studioTwinPrev','studioTwinNext','studioTwinAll'])$(id).disabled=ce.busy||!list.length;$('studioTwinHere').disabled=ce.busy||!here;
}
function studioTwinGo(dir){
  const {list}=studioTwins();if(ce.busy||!list.length)return;const b=tmBeatAt(ce.cursor)+1e-6,to=dir>0?list.find(x=>x.b>b)||list[0]:list.findLast(x=>x.e<=b)||list.at(-1);
  ceGo(Math.max(0,tmTimeOfBeat(to.b)));ceSelectNotes(to.notes.map(x=>x.n));
}
function studioTwinCopy(all){
  const {bar,list}=studioTwins(),b=tmBeatAt(ce.cursor)+1e-6,to=all?list:list.filter(x=>b>=x.b&&b<x.e);if(ce.busy||!bar||!to.length)return;
  const gone=new Set(to.flatMap(x=>x.notes.map(y=>y.n))),segs=tmSegs(),fresh=to.flatMap(x=>bar.notes.map(({n,at})=>({...n,t:tmTimeOfBeat(x.b+at,segs)}))).filter(n=>n.t>=0&&n.t<game.dur);
  if(ceCommit([...ce.notes.filter(n=>!gone.has(n)),...fresh],fresh))studioMessage('{0} takter fick samma noter som takt {1}.',to.length,bar.n);
}
$('studioTwinFind').onclick=()=>{const x=studioBarAt(ce.cursor,studioBars());studioTwinFrom=x?x.b:null;studioTwinSync()};
$('studioTwinPrev').onclick=()=>studioTwinGo(-1);$('studioTwinNext').onclick=()=>studioTwinGo(1);$('studioTwinHere').onclick=()=>studioTwinCopy(false);$('studioTwinAll').onclick=()=>studioTwinCopy(true);
$('studioDoubtPrev').onclick=()=>studioDoubtGo(-1);$('studioDoubtNext').onclick=()=>studioDoubtGo(1);$('studioDoubtOk').onclick=()=>studioDoubtDone(false);$('studioDoubtDel').onclick=()=>studioDoubtDone(true);

// A checkbox ticked with the mouse or a finger must not keep the keyboard: the shortcuts go on working. With the Tab key the focus stays.
document.addEventListener('click',e=>{if(e.detail>0&&e.target.type==='checkbox')e.target.blur()});

/* ---- Side panels as tabs ---- */
const STUDIO_TABS={song:'left',analysis:'left',grid:'right',edit:'right',check:'right'};
function studioTab(id,save=true){
  const side=STUDIO_TABS[id];if(!side)return;
  for(const b of document.querySelectorAll('[data-side-tab]'))if(STUDIO_TABS[b.dataset.sideTab]===side){const on=b.dataset.sideTab===id;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1}
  for(const p of document.querySelectorAll('.pane[data-tab]'))if(STUDIO_TABS[p.dataset.tab]===side)p.hidden=p.dataset.tab!==id;
  if(save)studioSet('tab_'+side,id);if(id==='check')requestAnimationFrame(()=>{studioCountRef=null;studioStats();studioQuality()})
}
for(const b of document.querySelectorAll('[data-side-tab]')){
  b.onclick=()=>studioTab(b.dataset.sideTab);
  b.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();const all=[...b.parentNode.children],n=all[(all.indexOf(b)+d+all.length)%all.length];studioTab(n.dataset.sideTab);n.focus()}
}
studioTab(STUDIO_TABS[studioGet('tab_left')]==='left'?studioGet('tab_left'):'song',false);studioTab(STUDIO_TABS[studioGet('tab_right')]==='right'?studioGet('tab_right'):'grid',false);
$('studioWaveOn').checked=studioWaveOn;$('studioWaveOn').onchange=e=>{studioWaveOn=e.target.checked;studioSet('wave',studioWaveOn);ceDraw()};

/* ---- Try the chart in the game ----
   The game runs in a frame on top of Studio and reads audio and notes straight from here. It saves nothing, and Esc leads back to the same place. */
const studioTry={frame:null,ready:null,go:null,on:false};
window.__bbStudioTest={
  accept:w=>!!studioTry.frame&&studioTry.frame.contentWindow===w,
  ready:()=>studioTry.go?.(),
  done:msg=>{if(!studioTry.on)return;studioTry.on=false;$('studioTry').hidden=true;game.mode='chartedit';studioBusy(false);$('studioTest').focus();studioMessage(msg||'Tillbaka från provspelningen.');ceSync();requestAnimationFrame(ceDraw)}
};
async function studioTest(){
  if(ce.busy||studioTry.on)return;const from=ce.cursor<game.dur-1?ce.cursor:0;
  if(!ce.notes.some(n=>n.t>=from)){studioMessage('Inga noter att spela härifrån.');return}
  ceCancelDrag();ceStop();studioTry.on=true;studioBusy(true);$('studioTry').hidden=false;$('studioTryWait').hidden=false;
  if(!studioTry.frame){const f=studioTry.frame=document.createElement('iframe');f.title=T('Provspela');f.allow='autoplay; midi; fullscreen; gamepad';
    studioTry.ready=new Promise((ok,no)=>{studioTry.go=ok;setTimeout(()=>no(Error('timeout')),60000)});studioTry.ready.catch(()=>{});f.src='index.html?studio=1';$('studioTry').prepend(f)}
  try{await studioTry.ready;if(!studioTry.on)return;
    $('studioTryWait').hidden=true;game.mode='charttest';const w=studioTry.frame.contentWindow,sg=tmSegAt(from,tmSegs());w.focus();
    await w.__bbStudioPlayer.start({buf:game.buf,dur:game.dur,title:game.song,notes:ce.notes.map(({t,ins,acc,s})=>({t,ins,acc,s})),diff:S.diff,from,beat:60/sg.bpm,offset:Math.max(0,sg.t)});w.focus()
  }catch(e){console.error(e);studioTry.frame?.remove();studioTry.frame=null;window.__bbStudioTest.done('Kunde inte starta provspelningen.')}
}
$('studioTest').onclick=studioTest;
$('studioTryCancel').onclick=()=>window.__bbStudioTest.done('');

game.song=T('Namnlöst notark');ce.charts={[S.diff]:ce.notes};ce.tool='select';studioResetView();studioApplyLang();requestAnimationFrame(studioTick);
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});

studioVersionsRefresh();const studioLatest=studioAutoMeta.items.at(-1);if(studioLatest&&studioLatest.time>studioGet('draft_time',0)&&!studioTotalNotes()){$('studioRecover').hidden=false;$('studioRecoverText').textContent=T('Hittade en automatiskt sparad version från {0} ({1} noter).',new Date(studioLatest.time).toLocaleString(),studioLatest.notes);$('studioRecoverYes').onclick=()=>studioRestoreAuto(studioLatest.slot);$('studioRecoverNo').onclick=()=>{$('studioRecover').hidden=true}}
