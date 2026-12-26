/* SPDX-License-Identifier: MIT
   Concert mode: setlists of the player's own songs and the demos. Everything is analysed beforehand, every song has its own stage and level,
   and the songs follow each other with a short break between. The game keeps all rules, scores and clocks; this file only decides what comes next.
   Setlists are stored under their own key, so Stable and older versions are not affected. */
(function(root){
'use strict';
const KEY='concertsV1',LIMIT={lists:40,songs:60},DIFFS=['veryeasy','easy','medium','adv','hard'];
// Stage → the four settings behind it. '' keeps the player's own, 'random' picks one in the same world.
const SCENES={neon:{theme:'adult',adultStyle:'neon'},ibiza:{theme:'adult',adultStyle:'ibiza'},metal:{theme:'adult',adultStyle:'metal',metalAct:'band'},'metal-dj':{theme:'adult',adultStyle:'metal',metalAct:'dj'},
  club:{theme:'kids',env:'club'},studio:{theme:'kids',env:'studio'},beach:{theme:'kids',env:'beach'},space:{theme:'kids',env:'space'}};
const SCENE_NAMES={'':'Min vanliga scen',random:'Slumpad scen',neon:'Neon',ibiza:'Ibiza',metal:'Metal, band','metal-dj':'Metal, DJ',club:'Barn: Klubb',studio:'Barn: Studio',beach:'Barn: Strand',space:'Barn: Rymden'};
const DIFF_NAMES={'':'Min vanliga nivå',veryeasy:'Mycket lätt',easy:'Lätt',medium:'Mellan',adv:'Svår',hard:'Expert'};
// For the whole list: '' lets every song have its own.
const ALL_SCENES={'':'Scen per låt',auto:'Automatisk scen'},ALL_DIFFS={'':'Nivå per låt',...Object.fromEntries(DIFFS.map(d=>[d,DIFF_NAMES[d]]))};
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),text=(v,n)=>typeof v==='string'?v.slice(0,n):'';
/** Stored or imported data → only what this version understands. */
function clean(v){
  const seen=new Set();
  return (Array.isArray(v)?v:[]).filter(obj).slice(0,LIMIT.lists).map(l=>({id:/^[\w-]{1,40}$/.test(l.id)?l.id:'',name:text(l.name,40),scene:l.scene==='auto'?'auto':'',diff:DIFFS.includes(l.diff)?l.diff:'',
    songs:(Array.isArray(l.songs)?l.songs:[]).filter(s=>obj(s)&&(typeof s.id==='string'&&s.id&&s.id.length<=160||typeof s.demo==='string'&&s.demo)).slice(0,LIMIT.songs).map(s=>({...(s.demo?{demo:text(s.demo,60)}:{id:s.id}),name:text(s.name,200),dur:Number.isFinite(s.dur)?Math.max(0,s.dur):0,
      scene:Object.hasOwn(SCENE_NAMES,s.scene)?s.scene:'',diff:DIFFS.includes(s.diff)?s.diff:''})),
    best:obj(l.best)&&Number.isFinite(l.best.score)&&Number.isFinite(l.best.date)?{score:l.best.score,date:l.best.date,songs:l.best.songs|0}:null})).filter(l=>l.id&&!seen.has(l.id)&&seen.add(l.id));
}
const move=(list,i,d)=>{const j=i+d;if(i<0||j<0||i>=list.length||j>=list.length)return list;const a=list.slice();[a[i],a[j]]=[a[j],a[i]];return a};
/** The whole evening: skipped songs count for nothing, songs ended early keep their points but give no concert record. */
function total(results){
  const played=results.filter(r=>!r.skipped),hits=played.reduce((a,r)=>a+r.acc*r.notes,0),notes=played.reduce((a,r)=>a+r.notes,0);
  return {score:played.reduce((a,r)=>a+r.score,0),acc:notes?hits/notes:0,combo:played.reduce((a,r)=>Math.max(a,r.combo),0),played:played.length,full:results.length>0&&results.every(r=>!r.skipped&&!r.early&&!r.failed&&!r.auto)};
}
function sceneOf(key,theme,rnd=Math.random){
  if(key==='random'){const pool=Object.keys(SCENES).filter(k=>SCENES[k].theme===(theme==='kids'?'kids':'adult'));key=pool[Math.min(pool.length-1,Math.floor(rnd()*pool.length))]}
  return SCENES[key]||null;
}
/** Automatic stages: the busiest songs of the evening to Metal, the calmest to Ibiza, the rest to Neon (Kids: club, beach and space, studio), and
 *  never the same stage twice in a row. pace: drum hits per second, or undefined when unknown. The same list gives the same evening. */
function autoScenes(paces,theme){
  const rows=theme==='kids'?[['beach','space'],['studio','space'],['club','studio']]:[['ibiza','neon'],['neon','ibiza'],['metal','metal-dj']],known=paces.filter(Number.isFinite).sort((a,b)=>a-b),out=[];
  paces.forEach((p,i)=>{const r=!Number.isFinite(p)||known.length<2?i%3:Math.min(2,Math.floor(known.filter(x=>x<p).length/known.length*3)),last=out[i-1];out.push([...rows[r],...rows[(r+1)%3]].find(k=>k!==last&&(!last||SCENES[k].adultStyle!=='metal'||SCENES[last].adultStyle!=='metal')))});return out;
}
/* ---- Party: the same setlist for several players who take turns at one controller ---- */
const PARTY='partyV1',PLAYERS={min:2,max:8},TURNS={all:'Alla spelar varje låt',one:'En låt var, i tur och ordning'};
function cleanParty(v){v=obj(v)?v:{};const seen=new Set(),players=(Array.isArray(v.players)?v.players:[]).filter(obj).map(p=>({name:text(p.name,16).replace(/[\u0000-\u001f\u007f<>]/g,'').trim(),diff:DIFFS.includes(p.diff)?p.diff:''})).slice(0,PLAYERS.max);
  players.forEach((p,i)=>{let n=p.name,k=2;while(!n||seen.has(n.toLowerCase()))n=(p.name||'#')+' '+(p.name?k++:i+k++);p.name=n;seen.add(n.toLowerCase())});return {on:v.on===true,family:v.family===true,turns:v.turns==='one'?'one':'all',players}}
/** Who plays what, in order. Everybody plays every song (a new player begins each song), or one song each in turn. */
function rota(songs,party){const n=party.players.length;return songs.flatMap((s,i)=>(party.turns==='one'?[0]:party.players.map((_,k)=>k)).map(k=>{const p=party.players[(i+k)%n];return {...s,player:p.name,diff:p.diff||s.diff}}))}
/** The evening so far, best first. With a different number of songs each it is points per song that counts. The same points share a place. */
function standings(players,results){
  const rows=players.map(p=>{const mine=results.filter(r=>r.player===p.name&&!r.skipped),t=total(mine);return {name:p.name,score:t.score,acc:t.acc,played:mine.length,each:mine.length?t.score/mine.length:0}}),fair=rows.every(r=>r.played===rows[0].played),v=r=>fair?r.score:r.each;
  rows.sort((a,b)=>v(b)-v(a)||b.acc-a.acc);rows.forEach((r,i)=>{r.place=i&&v(r)===v(rows[i-1])?rows[i-1].place:i+1;r.points=Math.round(v(r))});return {rows,fair}}
function create(h){
  const {$,T,esc,mmss}=h;let party=cleanParty(h.store.get(PARTY,null));let lists=clean(h.store.get(KEY,[])),at=h.store.get('concertAt',''),picking=null,busy=null,live=null,wantStart=false,note='',state=new Map(),paces=new Map(),token=0;
  const num=v=>h.num(v),list=()=>lists.find(l=>l.id===at)||lists[0]||null,key=s=>s.demo?'demo:'+s.demo:s.id;
  const keepParty=()=>h.store.set(PARTY,party),many=()=>party.on&&party.players.length>=PLAYERS.min,newPlayer=()=>{let n=party.players.length+1;while(party.players.some(p=>p.name===T('Spelare {0}',n)))n++;return {name:T('Spelare {0}',n),diff:''}};
  const save=()=>{h.store.set(KEY,lists);h.store.set('concertAt',at)};
  function fresh(){let n=lists.length+1;const l={id:'c'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),name:T('Konsert {0}',n),songs:[],best:null,scene:'',diff:''};lists.push(l);at=l.id;save();return l}
  const options=(names,sel)=>Object.entries(names).map(([k,v])=>`<option value="${k}"${k===sel?' selected':''}>${esc(T(v))}</option>`).join('');
  /* ---- The setlist ---- */
  function render(){
    if(h.mode()!=='concert')return;const l=list()||fresh(),pick=!!picking,ready=l.songs.filter(s=>state.get(key(s))==='ready').length,len=l.songs.reduce((a,s)=>a+s.dur,0);
    $('conT').textContent=pick?T('Välj låtar'):party.on?'Party mode':'Concert mode';$('conWho').hidden=pick;$('conParty').hidden=pick||!party.on;if(!pick)renderParty();$('conEdit').hidden=pick;$('conList').hidden=pick;$('conSongs').hidden=!pick;$('conGo').hidden=pick||!l.songs.length;$('conDone').hidden=!pick;$('conAddRow').hidden=$('conAll').hidden=pick;
    if(pick){$('conSongs').innerHTML=picking.map((s,i)=>`<button type="button" class="conSong${s.on?' sel':''}" data-i="${i}" aria-pressed="${s.on}"><i aria-hidden="true">${s.on?s.on:'+'}</i><b>${esc(T(s.name))}</b><span>${s.dur?mmss(s.dur):''}</span></button>`).join('')||`<div class="small">${esc(T('Inga sparade låtar än. Lägg till ljudfiler i stället.'))}</div>`;
      $('conInfo').textContent=T('Tryck på låtarna i den ordning de ska spelas.');$('conBar').hidden=true;return}
    $('conPick').innerHTML=lists.map(x=>`<option value="${x.id}"${x===l?' selected':''}>${esc(x.name||T('Utan namn'))} (${x.songs.length})</option>`).join('');if(document.activeElement!==$('conName'))$('conName').value=l.name;
    $('conScene').innerHTML=options(ALL_SCENES,l.scene);$('conDiff').innerHTML=options(ALL_DIFFS,l.diff);$('conCopy').disabled=lists.length>=LIMIT.lists;const auto=l.scene==='auto'?autoScenes(l.songs.map(s=>paces.get(key(s))),h.theme()):null;
    const focus=document.activeElement?.closest?.('#conList')&&[document.activeElement.dataset.k,document.activeElement.dataset.i],scroll=$('conList').scrollTop;
    $('conList').innerHTML=l.songs.map((s,i)=>{const st=state.get(key(s)),mark=st==='ready'?T('Klar'):st==='missing'?T('Ljudfil saknas'):st==='error'?T('Kunde inte läsas'):typeof st==='number'?Math.round(st*100)+' %':T('Väntar på analys');
      return `<div class="conRow" data-state="${typeof st==='number'?'busy':st||'wait'}"><i class="conN">${i+1}</i><div class="conName"><b>${esc(T(s.name))}</b><span>${s.dur?mmss(s.dur)+' · ':''}<em>${esc(mark)}</em></span></div>
        <select data-k="scene" data-i="${i}" aria-label="${esc(T('Scen'))}"${auto?' disabled':''}>${options(SCENE_NAMES,auto?auto[i]:s.scene)}</select><select data-k="diff" data-i="${i}" aria-label="${esc(T('Svårighet'))}"${l.diff?' disabled':''}>${options(DIFF_NAMES,l.diff||s.diff)}</select>
        <div class="conMove"><button data-k="up" data-i="${i}" aria-label="${esc(T('Flytta upp'))}"${i?'':' disabled'}>▲</button><button data-k="down" data-i="${i}" aria-label="${esc(T('Flytta ner'))}"${i<l.songs.length-1?'':' disabled'}>▼</button><button data-k="del" data-i="${i}" aria-label="${esc(T('Ta bort'))}">✕</button></div></div>`}).join('')||`<div class="conEmpty">${esc(T('Lägg till låtar, välj scen och nivå för varje låt och spela dem i en följd.'))}</div>`;
    $('conList').scrollTop=scroll;if(focus)$('conList').querySelector(`[data-k="${focus[0]}"][data-i="${focus[1]}"]`)?.focus();
    const work=busy&&l.songs.some(s=>key(s)===busy.key);
    $('conInfo').textContent=note||(work?T('Analyserar i förväg: {0} av {1} klara',ready,l.songs.length):l.songs.length?T(l.songs.length===1?'{0} låt · {1}':'{0} låtar · {1}',l.songs.length,mmss(len))+(l.best?' · '+T('Bästa konsert {0}',num(l.best.score)):''):'');
    $('conBar').hidden=!work;if(work)$('conBar').firstElementChild.style.width=Math.round((ready+(typeof state.get(busy.key)==='number'?state.get(busy.key):0))/l.songs.length*100)+'%';
    $('conGo').textContent=T(wantStart?'Startar när analysen är klar…':many()?'Starta festen':'Starta konserten');$('conDel').disabled=lists.length<2&&!l.songs.length;
  }
  function renderParty(){
    for(const b of $('conWho').children)b.classList.toggle('sel',(b.dataset.w==='many')===party.on),b.setAttribute('aria-pressed',String((b.dataset.w==='many')===party.on));if(!party.on)return;
    $('conTurns').innerHTML=options(TURNS,party.turns);$('conFamily').checked=party.family;$('conPlus').disabled=party.players.length>=PLAYERS.max;
    if(!$('conPlayers').contains(document.activeElement)||document.activeElement.tagName!=='INPUT')$('conPlayers').innerHTML=party.players.map((p,i)=>`<div class="conPlayer"><input data-p="name" data-i="${i}" maxlength="16" value="${esc(p.name)}" autocomplete="off" aria-label="${esc(T('Spelarens namn'))}"><select data-p="diff" data-i="${i}" aria-label="${esc(T('Svårighet'))}">${options({...DIFF_NAMES,'':'Nivå från listan'},p.diff)}</select><button class="alt" data-p="del" data-i="${i}" aria-label="${esc(T('Ta bort'))}"${party.players.length>PLAYERS.min?'':' disabled'}>✕</button></div>`).join('');
  }
  function setParty(on){party.on=on;if(on&&!party.players.length)party.players.push({name:h.nick()||T('Spelare {0}',1),diff:''});while(on&&party.players.length<PLAYERS.min)party.players.push(newPlayer());party=cleanParty(party);keepParty();render()}
  function edit(fn){const l=list();if(!l)return;fn(l);l.songs=l.songs.slice(0,LIMIT.songs);note='';save();render();work()}
  /* ---- Analysis beforehand: one song at a time, only while the setlist is open ---- */
  async function check(l){for(const s of l.songs){const k=key(s);if(state.has(k)&&state.get(k)!=='error')continue;const r=await h.status(s);if(r.pace)paces.set(k,r.pace);if(r.dur&&Math.abs(r.dur-s.dur)>.01){s.dur=r.dur;save()}state.set(k,r.missing?'missing':r.ready?'ready':'wait')}}
  async function work(){
    if(busy||h.mode()!=='concert')return;const l=list();if(!l)return;busy={key:''};
    try{
      await check(l);render();
      for(;;){
        const cur=list(),s=h.mode()==='concert'&&cur?.songs.find(x=>{const v=state.get(key(x));return v===undefined||v==='wait'});if(!s)break;
        const k=busy.key=key(s);if(state.get(k)===undefined){await check(cur);continue}
        state.set(k,0);render();let last=0;
        try{const r=await h.prepare(s,p=>{state.set(k,Math.max(0,Math.min(.99,p)));if(performance.now()-last>250){last=performance.now();progress(k)}});if(r?.dur)s.dur=r.dur;if(r?.pace)paces.set(k,r.pace);state.set(k,'ready')}catch(e){console.warn('Concert analysis:',e);state.set(k,'error')}
        save();render();
      }
    }finally{busy=null;if(h.mode()==='concert'){render();if(wantStart){wantStart=false;start()}else singers()}}
  }
  // Only the numbers change while one song is analysed, so that a menu the player has open is left alone.
  function progress(k){const l=list();if(h.mode()!=='concert'||picking||!l)return;const rows=$('conList').children;l.songs.forEach((s,i)=>{if(key(s)===k){const e=rows[i]?.querySelector('em');if(e)e.textContent=Math.round(state.get(k)*100)+' %'}});
    const ready=l.songs.filter(s=>state.get(key(s))==='ready').length;$('conBar').firstElementChild.style.width=Math.round((ready+state.get(k))/Math.max(1,l.songs.length)*100)+'%'}
  // The singer on the metal stage needs to know where there is singing. It is a bonus: the concert never waits for it.
  async function singers(){const l=list();for(const s of l?.songs||[]){if(h.mode()!=='concert'||busy)return;if((s.scene==='metal'||l.scene==='auto')&&s.id&&state.get(key(s))==='ready')try{await h.voices(s,()=>h.mode()!=='concert'||!!busy)}catch(e){console.warn('Concert vocals:',e)}}}
  async function open(){picking=null;note='';wantStart=false;for(const [k,v] of state)if(v!=='ready')state.delete(k);if(!list())fresh();h.setMode('concert');h.show('concert');render();await work()}
  async function pick(){const l=list();picking=(await h.songs()).map(s=>({...s,on:0}));if(h.mode()!=='concert'||l!==list()){picking=null;return}render();$('conSongs').scrollTop=0}
  function picked(){const add=picking.filter(s=>s.on).sort((a,b)=>a.on-b.on);picking=null;edit(l=>{for(const {on,...s} of add)l.songs.push({...s,scene:'',diff:''})})}
  async function files(fl){
    const l=list(),bad=[];if(!l)return;let n=0;
    for(const f of fl){note=T('Läser in {0} av {1}…',++n,fl.length);render();try{const s=await h.addFile(f);if(!l.songs.some(x=>x.id===s.id))l.songs.push({...s,scene:'',diff:''});l.songs=l.songs.slice(0,LIMIT.songs);save()}catch(e){console.warn(e);bad.push(f.name)}}
    note=bad.length?T('Kunde inte läsas: {0}',bad.join(', ')):'';render();work();
  }
  /* ---- The concert ---- */
  function start(){
    const l=list();if(!l?.songs.length||live)return;
    if(l.songs.some(s=>['wait',undefined].includes(state.get(key(s)))||typeof state.get(key(s))==='number')){wantStart=!wantStart;render();work();return}
    const songs=l.songs.filter(s=>state.get(key(s))==='ready');if(!songs.length){note=T('Ingen av låtarna kan spelas.');render();return}
    const crowd=many(),kids=crowd&&party.family,auto=l.scene==='auto'||kids?autoScenes(songs.map(s=>paces.get(key(s))),kids?'kids':h.theme()):null,plan=songs.map((s,i)=>({...s,scene:auto?auto[i]:s.scene,diff:l.diff||s.diff}));
    live={list:l,party:crowd?cleanParty(party):null,songs:crowd?rota(plan,party):plan,i:-1,results:[],token:++token};h.keep();next();
  }
  async function next(){
    const c=live;if(!c)return;c.i++;if(c.i>=c.songs.length)return finish();
    const s=c.songs[c.i],my=c.token=++token,prev=c.results.at(-1);c.ready=false;c.left=c.i?9:4;h.player(s.player||'');$('cnTurn').hidden=!c.party;$('cnTable').hidden=!c.party||!prev;
    if(c.party){$('cnTurn').textContent=T('{0} spelar',s.player);if(prev)$('cnTable').innerHTML=table(standings(c.party.players,c.results))}
    h.setMode('conNext');h.show('conNext');
    $('cnPrev').hidden=!prev;if(prev)$('cnPrev').innerHTML=`<b class="cnGrade">${esc(prev.grade)}</b><div><b>${esc((prev.player?prev.player+' · ':'')+T(prev.name))}</b><span>${prev.skipped?esc(T('Kunde inte spelas')):`${num(prev.score)} · ${Math.round(prev.acc*100)} % · ${esc(T('Längsta kombo {0}',prev.combo))}`}</span></div>`;
    $('cnCount').textContent=T('Låt {0} av {1}',c.i+1,c.songs.length);$('cnT').textContent=T(s.name);$('cnMeta').textContent='';$('cnState').textContent=T('Gör scenen klar…');$('cnGo').disabled=true;$('cnBar').firstElementChild.style.width='0%';
    try{
      await h.paint();if(live!==c||c.token!==my)return;h.stage(sceneOf(s.scene,h.theme()),s.diff,c.party?.family);
      const meta=()=>{$('cnMeta').textContent=[s.dur?mmss(s.dur):'',h.sceneName(),T(DIFF_NAMES[h.diff()])].filter(Boolean).join(' · ')};meta();
      await h.load(s);if(live!==c||c.token!==my)return;
      if(h.length()&&Math.abs(h.length()-s.dur)>.01){s.dur=h.length();for(const x of c.list.songs)if(key(x)===key(s))x.dur=s.dur;save();meta()}
    }catch(e){console.warn('Concert song:',e);if(live!==c||c.token!==my)return;c.results.push({name:s.name,player:s.player,skipped:true,grade:'–',score:0,acc:0,notes:0,combo:0});return next()}
    c.ready=true;$('cnGo').disabled=false;$('cnGo').focus({preventScroll:true});
    if(c.party){$('cnState').textContent=T('Lämna över kontrollen. {0} trycker på Spela nu.',s.player);return}
    const full=c.left;while(live===c&&c.token===my&&c.left>0){$('cnState').textContent=T('Börjar om {0} s',Math.ceil(c.left));$('cnBar').firstElementChild.style.width=(1-c.left/full)*100+'%';await new Promise(r=>setTimeout(r,200));if(!document.hidden)c.left-=.2}
    if(live===c&&c.token===my)go();
  }
  function go(){const c=live;if(!c?.ready)return;c.ready=false;c.token=++token;$('cnState').textContent='';h.begin()}
  /** Called by the game's result code when a song in the concert is over. */
  function done(r){const c=live;if(!c)return false;c.results.push({name:c.songs[c.i].name,player:c.songs[c.i].player,...r});next();return true}
  const table=s=>s.rows.map(r=>`<li><i>${r.place}</i><b>${esc(r.name)}</b><span>${num(r.points)}${s.fair?'':' '+esc(T('per låt'))}</span></li>`).join('');
  function finish(){
    const c=live,t=total(c.results),l=c.list,record=!c.party&&t.full&&t.score>(l.best?.score||0);live=null;h.restore();
    if(record){l.best={score:t.score,date:Date.now(),songs:t.played};save()}
    h.setMode('conRes');h.show('conRes');
    const end=c.party?standings(c.party.players,c.results):null;$('crTable').hidden=!end;if(end)$('crTable').innerHTML=table(end);
    $('crT').textContent=l.name;$('crScore').textContent=num(t.score);$('crNote').textContent=record?T('Din bästa konsert hittills!'):l.best&&t.full?T('Bästa konsert {0}',num(l.best.score)):'';
    if(end){const first=end.rows.filter(r=>r.place===1&&r.points>0);$('crScore').textContent=first.length?T(first.length>1?'Delad seger: {0}':'{0} vinner!',first.map(r=>r.name).join(', ')):T('Ingen fick några poäng.');$('crNote').textContent=end.fair?'':T('Poäng per låt, eftersom alla inte spelat lika många.')}
    $('crMore').textContent=T('{0} av {1} låtar',t.played,c.results.length)+' · '+T('Träffsäkerhet {0} % · Längsta kombo {1}',Math.round(t.acc*100),t.combo);
    $('crList').innerHTML=c.results.map((r,i)=>`<div class="conRow"><i class="conN">${i+1}</i><div class="conName"><b>${esc((r.player?r.player+' · ':'')+T(r.name))}</b><span>${r.skipped?esc(T('Kunde inte spelas')):Math.round(r.acc*100)+' % · '+esc(r.failed?T('Publiken gick hem'):r.early?T('Avslutad i förtid'):T('Längsta kombo {0}',r.combo))}</span></div><b class="crPts">${r.skipped?'–':num(r.score)}</b><b class="crG">${esc(r.grade)}</b></div>`).join('');
    $('crAgain').focus({preventScroll:true});h.cheer();
  }
  /** Every other screen ends the concert and gives the player their own stage and level back. */
  function screen(id){if(live&&!['conNext','hud','pause','load'].includes(id)){live=null;token++;h.restore()}if(id!=='concert')wantStart=false}
  $('conPick').onchange=e=>{at=e.target.value;note='';wantStart=false;save();render();work()};
  $('conNew').onclick=()=>{if(lists.length<LIMIT.lists){fresh();note='';render();$('conName').focus();$('conName').select()}};
  $('conCopy').onclick=()=>{const l=list();if(!l||lists.length>=LIMIT.lists)return;const c={...l,id:'c'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),name:T('{0} (kopia)',l.name.slice(0,30)),songs:l.songs.map(s=>({...s})),best:null};lists.splice(lists.indexOf(l)+1,0,c);at=c.id;note='';wantStart=false;save();render();$('conName').focus();$('conName').select()};
  $('conScene').onchange=e=>edit(l=>{l.scene=e.target.value});$('conDiff').onchange=e=>edit(l=>{l.diff=e.target.value});
  let sure=0;$('conDel').onclick=()=>{const l=list();if(!l)return;if(l.songs.length&&performance.now()-sure>4000){sure=performance.now();note=T('Tryck igen för att ta bort spellistan. Låtarna finns kvar i Mina låtar.');render();return}sure=0;lists=lists.filter(x=>x!==l);at=lists[0]?.id||'';note='';if(!lists.length)fresh();save();render();work()};
  $('conName').oninput=e=>{const l=list();if(l){l.name=e.target.value.slice(0,40);save();const o=$('conPick').selectedOptions[0];if(o)o.textContent=(l.name||T('Utan namn'))+' ('+l.songs.length+')'}};
  $('conAdd').onclick=pick;$('conDone').onclick=picked;$('conFiles').onclick=()=>$('conFile').click();$('conFile').onchange=e=>{const fl=[...e.target.files];e.target.value='';if(fl.length)files(fl)};
  $('conSongs').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const s=picking[+b.dataset.i];if(s.on){for(const x of picking)if(x.on>s.on)x.on--;s.on=0}else s.on=1+picking.filter(x=>x.on).length;const y=$('conSongs').scrollTop;render();$('conSongs').scrollTop=y;$('conSongs').children[+b.dataset.i]?.focus({preventScroll:true})};
  $('conList').onchange=e=>{const {k,i}=e.target.dataset;if(k==='scene'||k==='diff')edit(l=>{l.songs[+i][k]=e.target.value})};
  $('conList').onclick=e=>{const b=e.target.closest('button[data-k]');if(!b)return;const i=+b.dataset.i;edit(l=>{if(b.dataset.k==='del')l.songs.splice(i,1);else l.songs=move(l.songs,i,b.dataset.k==='up'?-1:1)})};
  $('conWho').onclick=e=>{const b=e.target.closest('[data-w]');if(b)setParty(b.dataset.w==='many')};$('conTurns').onchange=e=>{party.turns=e.target.value;keepParty()};$('conFamily').onchange=e=>{party.family=e.target.checked;keepParty()};
  $('conPlus').onclick=()=>{if(party.players.length>=PLAYERS.max)return;party.players.push(newPlayer());party=cleanParty(party);keepParty();render();const i=$('conPlayers').querySelector('.conPlayer:last-child input');i?.focus({preventScroll:true});i?.select()};
  $('conPlayers').onkeydown=e=>{if(e.target.tagName==='INPUT'){e.stopPropagation();if(e.key==='Enter')e.target.blur()}};
  $('conPlayers').onchange=e=>{const {p,i}=e.target.dataset;if(p!=='name'&&p!=='diff')return;party.players[+i][p]=e.target.value;party=cleanParty(party);keepParty();if(p==='name')e.target.value=party.players[+i].name};
  $('conPlayers').onclick=e=>{const b=e.target.closest('button[data-p=del]');if(!b||party.players.length<=PLAYERS.min)return;party.players.splice(+b.dataset.i,1);keepParty();render()};
  $('conGo').onclick=start;$('conBack').onclick=()=>{if(picking){picking=null;render();return}h.setMode('menu');h.show('menu')};
  $('cnGo').onclick=go;$('cnBack').onclick=()=>{const c=live;if(c?.results.length){c.token=++token;finish()}else open()};
  $('crAgain').onclick=()=>{h.setMode('concert');h.show('concert');render();start()};$('crBack').onclick=open;
  return {open,party(){setParty(true);return open()},done,screen,render,get live(){return !!live},get state(){return {live:!!live,i:live?.i,results:live?.results.slice(),busy:!!busy,ready:live?.ready}}};
}
root.BBConcert={create,clean,move,total,sceneOf,autoScenes,cleanParty,rota,standings,KEY,PARTY,SCENES,SCENE_NAMES,DIFF_NAMES};
})(typeof window==='object'?window:globalThis);
if(typeof module==='object')module.exports=globalThis.BBConcert;
