/* SPDX-License-Identifier: MIT — DOM, language, download and audio host for the shared Studio core. */
'use strict';
const $=id=>document.getElementById(id);
const EN={
  'Till spelet':'Play game','Projekt':'Project','Låtnamn':'Song title','Öppna ljudfil':'Open audio','Öppna noter':'Open chart',
  'Längd (s)':'Duration (s)','Position (s)':'Position (s)','Nytt tomt notark':'New blank chart',
  'Trumanalys':'Drum analysis','Motor':'Engine','Klassisk (snabb)':'Classic (fast)','Svårighetsgrad':'Difficulty','Tolkning':'Interpretation',
  'Mycket lätt':'Very easy','Lätt':'Easy','Mellan':'Medium','Svår':'Hard','Analysera & skapa noter':'Analyze & generate chart',
  'Analysera utan att ersätta noter':'Analyze without replacing notes','Justera noter mot ljudet':'Align chart to audio',
  'Lokalt utkast':'Local draft','Spara utkast':'Save draft','Öppna utkast':'Restore draft',
  'Bara notdata sparas i webbläsaren. Exportera notarket för en permanent kopia.':'Only chart data is stored in this browser. Export the chart for a permanent copy.',
  'Notljud':'Note sounds','Volym':'Volume','Låtöversikt':'Song overview','Avsnitt':'Section','Kopiera avsnitt':'Copy range',
  'Lyssna på avsnitt':'Play range','Lyssna på hela låten':'Play full','Notstatistik':'Note statistics','Kontroller':'Controls',
  'Dubbeltryck: växla not. Långtryck: markera. Dra tom yta: flytta vy.':'Double-click: toggle note. Hold: select. Drag empty space: pan.',
  'Mushjul eller nyp: zooma. Shift + hjul: flytta vy.':'Wheel or pinch: zoom. Shift + wheel: pan.',
  'Spela/stoppa':'Play/stop','All ljudanalys sker lokalt. Inget ljud laddas upp.':'All audio analysis runs locally. No audio is uploaded.',
  'noter':'notes','Nedladdning startad: {0}. Kontrollera att filen har sparats.':'Download started: {0}. Check that the file has been saved.','ingen MIDI-fil':'Not a MIDI file','Ogiltig notfil':'Invalid chart file','Inga noter att exportera.':'No notes to export.',
  'hittade inga trumnoter i filen':'No supported drum notes found in the file','Ingen ljudfil laddad':'No audio loaded',
  'Namnlöst notark':'Untitled chart','Öppna demo':'Open demo','En ljudfil krävs för analys.':'An audio file is required for analysis.',
  'Laddar ljudfil…':'Loading audio…','Ljudfilen är för stor (max 256 MB).':'Audio file is too large (max 256 MB).',
  'Längden måste vara mellan 0,5 sekunder och 2 timmar.':'Duration must be between 0.5 seconds and 2 hours.',
  'Notfilen är för stor.':'Chart file is too large.','Notfilen innehåller noter utanför ljudfilens längd. Inget har ändrats.':'The chart contains notes outside the audio duration. Nothing was changed.',
  'Ljudet är kortare än de befintliga noterna. Inget har ändrats.':'The audio is shorter than the existing notes. Nothing was changed.',
  'Ljudformatet stöds inte eller filen är skadad.':'Unsupported or damaged audio file.',
  'Vill du ersätta det aktuella notarket? Osparade ändringar försvinner.':'Replace the current chart? Unsaved edits will be lost.',
  'Ersätt det markerade avsnittet med analysen?':'Replace the selected range with the analysis?',
  'Radera alla noter i avsnittet?':'Delete every note in the selected range?',
  'Ersätt alla noter i målområdet?':'Replace all notes in the destination range?',
  'Vill du generera ett nytt notark? Det aktuella ersätts, men kan återställas med Ångra.':'Generate a new chart? It will replace the current notes, but you can undo it.',
  'Analysen kan ta en stund.':'Analysis may take a while.',
  'ADTOF analyserar trummorna…':'ADTOF is transcribing the drums…',
  'Klassisk trumdetektering…':'Classic drum detection…',
  'ADTOF kunde inte köras. Använder klassisk analys.':'ADTOF failed. Using classic analysis.',
  'ADTOF saknas.':'ADTOF is unavailable.',
  'Letar tempo och takt…':'Estimating tempo and beats…',
  'Analys klar: {0} BPM · {1} noter.':'Analysis complete: {0} BPM · {1} notes.',
  'Analys klar: {0} BPM. Befintliga noter är oförändrade.':'Analysis complete: {0} BPM. Existing notes are unchanged.',
  'Analysen stöder ljud upp till 20 minuter. Du kan fortfarande editera längre notark.':'Analysis supports audio up to 20 minutes. Longer charts can still be edited.',
  'Analysen misslyckades: {0}':'Analysis failed: {0}',
  'Ljudet laddat. Välj analys eller öppna ett notark.':'Audio loaded. Choose analysis or open a chart.',
  'Ljudet laddat. Befintliga noter är oförändrade.':'Audio loaded. Existing notes are unchanged.',
  '{0} noter importerade.':'Imported {0} notes.',
  'Kunde inte läsa filen: {0}':'Could not read the file: {0}',
  'Notfilen har en annan låtlängd. Kontrollera att du valt rätt ljudfil.':'The chart has a different duration. Check that you selected the correct audio file.',
  'Utkast sparat i den här webbläsaren.':'Draft saved in this browser.',
  'Inget sparat utkast.':'No draft saved.',
  'Utkast återställt. Ljudet behöver väljas på nytt.':'Draft restored. Select the audio file again.',
  'Kunde inte spara utkastet. Exportera .bbchart istället.':'Could not save the draft. Export .bbchart instead.',
  'Längden är kortare än den sista noten.':'The duration is shorter than the last note.',
  'Analysera ljudet först (utan att ersätta noter).':'Analyze the audio first (without replacing notes).',
  'Förskjut alla noter {0} ms? AI-matchning: {1} %. Kontrollera timingen efteråt.':'Shift all notes by {0} ms? Audio match: {1}%. Verify timing afterwards.',
  'Låg träffsäkerhet. Ingen automatisk förskjutning utförd.':'Low alignment confidence. No automatic shift applied.',
  'Förskjutningen går utanför låtens längd. Ingen ändring utförd.':'The shift would exceed the song duration. No change applied.',
  'Notarket justerat {0} ms.':'Chart shifted by {0} ms.',
  'Ny tom chart.':'New blank chart.',
  'Kunde inte spela upp låten.':'Could not play audio.',
  'Ingen ljudfil – förhandslyssning med syntetiska notljud.':'No audio file — preview with synthesized note sounds.',
  'Inget att spela upp.':'Nothing to play.',
  'Laddar demo…':'Loading demo…',
  'Demolåt laddad.':'Demo loaded.',
  'Avbrutet.':'Cancelled.',
  'Kunde inte läsa eller spara lokala filer.':'Could not read or save local files.'
};
function studioGet(k,fallback=null){try{const v=localStorage.getItem('bb_studio_'+k);return v===null?fallback:JSON.parse(v)}catch{return fallback}}
function studioSet(k,v){try{localStorage.setItem('bb_studio_'+k,JSON.stringify(v));return true}catch{return false}}
const S={lang:studioGet('lang',(navigator.language||'en').toLowerCase().startsWith('sv')?'sv':'en'),diff:'hard',cmode:'accurate',fix:true,mix:{music:.8}};
if(!['sv','en'].includes(S.lang))S.lang='en';
const game={mode:'chartedit',dur:120,buf:null,song:'Untitled chart',raw:null,beat0:0,beatDur:.5,useCustom:true,songRec:null};
let ctx=null;
const mmss=s=>Math.floor(Math.max(0,s)/60)+':'+String(Math.floor(Math.max(0,s)%60)).padStart(2,'0');
function T(key,...args){let out=S.lang==='sv'?key:(EN[key]??key);args.forEach((v,i)=>out=out.split('{'+i+'}').join(String(v)));return out}
function ensureCtx(){if(!ctx){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error(T('Ljudformatet stöds inte eller filen är skadad.'));ctx=new Audio()}if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx}
function studioConfirm(message){return typeof confirm!=='function'||confirm(message)}
function scheduleMenuFit(){} // Studio uses a full-size responsive CSS grid, not the game's scaling menu.
function mbStop(){} // No game soundtrack or 3D engine is loaded in Studio.
function cePlay(){if(ce.src){ceStop();ceDraw();return}const loop=$('ceLoop').checked&&ce.b>ce.a+.01;studioPlay(loop?ce.a:ce.cursor,loop?ce.b:game.dur,loop)}
async function bbWriter(name,description,mime){
  // Browser download only. No server interaction and no audio in the payload.
  let buffer=null;return {download:true,async write(bytes){buffer=bytes},async close(){if(buffer===null)throw Error(T('Kunde inte läsa eller spara lokala filer.'));const url=URL.createObjectURL(new Blob([buffer],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)},async abort(){buffer=null}}
}
