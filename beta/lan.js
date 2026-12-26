/* SPDX-License-Identifier: MIT — Versus on two devices over the local network.
 * Each device plays its own copy of the sound and judges its own hits, so the network never touches timing or score.
 * The carrier is window.BBLan (LanBridge.java); without it nothing here is shown.
 * A song the guest does not have is kept in memory only and let go when the players part. */
(function(root){
'use strict';
const V=1,CHUNK=192*1024,WINDOW=4,MAX_AUDIO=90*1024*1024,DIFFS=['veryeasy','easy','medium','adv','hard'],DIFF_NAMES=['Mycket lätt','Lätt','Mellan','Svår','Expert'];
const num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b,text=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n):'';
const cleanName=v=>[...text(v,64)].slice(0,24).join('');
/* Everything from the other device is copied field by field: only numbers, yes/no and short words get through. */
function plain(v,depth=0){
  if(v===null||typeof v==='boolean')return v;if(typeof v==='number')return Number.isFinite(v)?v:0;if(typeof v==='string')return text(v,200);
  if(depth>4||typeof v!=='object')return null;if(Array.isArray(v))return v.slice(0,60000).map(x=>plain(x,depth+1));
  const o={};for(const k of Object.keys(v).slice(0,40))if(/^\w{1,24}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k))o[k]=plain(v[k],depth+1);return o}
const notes=(v,dur,ins=true)=>{if(!Array.isArray(v)||v.length>60000)return null;const r=plain(v);return r.every(n=>n&&typeof n==='object'&&num(n.t,-1,dur+5)&&(!ins||Number.isInteger(n.ins)&&n.ins>=0&&n.ins<8))?r:null};
function readSong(s,demos){
  if(!s||typeof s!=='object'||!num(s.dur,1,3600))return null;
  const name=text(s.name,160),raw=notes(s.raw,s.dur,false),g=s.seg,r=s.rules||{};
  if(!name||!raw||!g||!num(g.a,0,s.dur)||!num(g.b,0,s.dur+1)||g.b-g.a<1||![.5,.7,.85,1].includes(g.rate)||!Number.isInteger(g.loops)||g.loops<1||g.loops>50)return null;
  let demo=null,sizes=[];if(s.demo!==null){if(!demos.includes(s.demo))return null;demo=s.demo}
  else{sizes=s.sizes;if(!Array.isArray(sizes)||!sizes.length||sizes.length>16||!sizes.every(n=>Number.isInteger(n)&&n>0)||sizes.reduce((a,b)=>a+b,0)>MAX_AUDIO||!/^[0-9a-f]{64}$/.test(s.hash))return null}
  const custom=s.custom?notes(s.custom,s.dur):null;if(s.custom&&!custom)return null;let charts=null;if(s.customCharts){charts={};for(const d of DIFFS)if(s.customCharts[d]){const n=notes(s.customCharts[d],s.dur);if(!n)return null;charts[d]=n}}
  return {name,dur:s.dur,raw,weak:s.weak?plain(s.weak):null,custom,customCharts:charts,chartGrid:s.chartGrid?plain(s.chartGrid):null,mine:!!s.mine&&!!(custom||charts),seg:{a:g.a,b:Math.min(g.b,s.dur),rate:g.rate,loops:g.loops},demo,sizes,
    names:sizes.map((_,i)=>text(s.names?.[i],80)||'part'+i),hash:sizes.length?s.hash:'',rules:{extra:text(r.extra,80)||'normal',challenge:!!r.challenge,cmode:r.cmode==='accurate'?'accurate':'arcade'}}}
/* Clock difference to the host from pings: the quickest answer is the most exact one. */
function clock(){let best=null;return {add(sent,theirs,now){if(!num(theirs,-1e15,1e15)||now<sent)return;const trip=now-sent;if(!best||trip<best.trip)best={trip,off:theirs+trip/2-now}},get off(){return best?best.off:null},get trip(){return best?best.trip:null}}}
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},un64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
async function hashOf(parts){const each=[];for(const p of parts)each.push(new Uint8Array(await crypto.subtle.digest('SHA-256',p)));const all=new Uint8Array(each.length*32);each.forEach((e,i)=>all.set(e,i*32));const h=each.length>1?new Uint8Array(await crypto.subtle.digest('SHA-256',all)):each[0];return [...h].map(x=>x.toString(16).padStart(2,'0')).join('')}

function create(host,net=root.BBLan){
  if(!net)return null;
  const $=id=>document.getElementById(id),tr=(a,b)=>host.lang()==='en'?b:a,now=()=>performance.now();
  /* phase: '' off · invite · ask · find · join · song · lobby · load · play · done */
  let phase='',isHost=false,peer='',song=null,ours=null,me=null,them=null,clk=null,linked=false,rx=null,tx=null,note='',rooms=[],addr='',quietNet=false,timer=0,busy=0,remote=false,goTimer=0;
  const send=(k,o={})=>{if(linked)net.send(JSON.stringify({k,...o}))},on=()=>!!phase,playing=()=>phase==='load'||phase==='play';
  const seat=()=>({diff:host.diff(),ready:false,built:false,score:0,done:null});
  function set(p,msg=''){phase=p;note=msg;render()}
  function make(tag,props={},...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(k=>k!==null&&k!==undefined));return e}
  const button=(label,click,cls='')=>make('button',{type:'button',className:cls,textContent:label,onclick:click});

  function render(){
    if(!phase||playing()||phase==='done')return hud();
    const box=$('lanBody'),keep=document.activeElement?.id;$('lanT').textContent=phase==='find'||(!isHost&&phase==='join')?tr('Anslut till spelare','Join a player'):tr('Versus på två enheter','Versus on two devices');
    const list=[],p=(t,c='')=>list.push(make('p',{className:c,textContent:t}));if(note)list.push(make('p',{className:'lanNote',textContent:note}));
    if(phase==='invite'){p(tr('Väntar på en spelare på samma wifi…','Waiting for a player on the same Wi-Fi…'),'lanBig');p(tr('På den andra enheten: huvudmenyn → Anslut till spelare.','On the other device: main menu → Join a player.'));
      if(addr)list.push(make('p',{className:'small'},tr('Hittar den inte hit? Skriv adressen ','Not found? Type the address '),make('b',{textContent:addr,translate:false})))}
    else if(phase==='ask'){p(tr('{0} vill spela mot dig','{0} wants to play against you').replace('{0}',peer),'lanBig');
      if(!song.demo)p(tr('Saknar den andra enheten låten får den en tillfällig kopia, som försvinner när ni är klara.','If the other device does not have the song it gets a temporary copy, gone when you are done.'),'small');
      list.push(make('div',{className:'row'},button(tr('Släpp in','Let in'),yes),button(tr('Nej','No'),no,'alt')))}
    else if(phase==='find'){p(rooms.length?tr('Välj vem du vill spela mot','Choose who to play against'):tr('Letar efter spelare på samma wifi…','Looking for players on the same Wi-Fi…'),'lanBig');
      list.push(make('div',{className:'lanRooms'},...rooms.map(r=>button(r,()=>join(r)))));
      if(!rooms.length)p(tr('Den andra spelaren öppnar en låt, väljer Versus och sedan Två enheter.','The other player opens a song, picks Versus and then Two devices.'));
      const input=make('input',{id:'lanAddr',type:'text',inputMode:'decimal',maxLength:21,placeholder:'192.168.1.5:41234',autocomplete:'off',value:$('lanAddr')?.value||''});input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')joinAddress(input.value)};
      const more=make('details',{open:!!$('lanAddr')?.closest('details')?.open||quietNet},make('summary',{textContent:tr('Anslut med adress','Join by address')}),make('div',{className:'row'},input,button(tr('Anslut','Join'),()=>joinAddress(input.value),'alt')));list.push(more)}
    else if(phase==='join')p(linked?tr('Väntar på att {0} släpper in dig…','Waiting for {0} to let you in…').replace('{0}',peer||tr('spelaren','the player')):tr('Ansluter…','Connecting…'),'lanBig');
    else if(phase==='song'){const t=isHost?tx:rx,f=t?.total?Math.min(1,t.done/t.total):0;p(t?.total?(isHost?tr('Skickar låten…','Sending the song…'):tr('Tar emot låten…','Receiving the song…')):tr('Förbereder låten…','Preparing the song…'),'lanBig');
      list.push(make('div',{className:'lanBar',role:'progressbar',ariaValueNow:String(Math.round(f*100)),ariaValueMin:'0',ariaValueMax:'100'},make('i',{style:'width:'+f*100+'%'})));p(Math.round(f*100)+' %','small')}
    else if(phase==='lobby'){
      p(song.name,'lanBig');const s=song.seg,bits=[];if(s.a>.5||s.b<song.dur-.5)bits.push(host.time(s.a)+'–'+host.time(s.b));if(s.rate<1)bits.push(Math.round(s.rate*100)+' %');if(s.loops>1)bits.push('loop × '+s.loops);bits.push(host.rules(song.rules));p(bits.filter(Boolean).join(' · '),'small');
      const pick=make('select',{id:'lanDiff',disabled:me.ready},...DIFFS.map((v,i)=>make('option',{value:v,textContent:host.t(DIFF_NAMES[i])})));pick.value=me.diff;pick.onchange=()=>{host.setDiff(pick.value);me.diff=pick.value;tellMe();render()};
      const state=r=>make('span',{className:r?'lanReady':'',textContent:r?tr('Redo','Ready'):tr('Väljer…','Choosing…')});
      list.push(make('div',{className:'lanSeats'},make('div',{className:'duelCard'},make('b',{textContent:host.name()}),make('label',{},tr('Svårighet','Difficulty'),pick),state(me.ready)),make('div',{className:'duelCard'},make('b',{textContent:peer}),make('label',{},tr('Svårighet','Difficulty'),make('em',{textContent:host.t(DIFF_NAMES[DIFFS.indexOf(them.diff)])})),state(them.ready))));
      const ok=host.valid(me.diff);if(!ok)p(host.t('Inga noter på denna nivå i den valda delen. Välj en annan svårighetsgrad.'),'lanNote');
      const b=button(me.ready?tr('Väntar på {0}…','Waiting for {0}…').replace('{0}',peer):tr('Jag är redo','I am ready'),()=>{me.ready=!me.ready;tellMe();render();both()});b.id='lanReady';b.disabled=!ok;list.push(b);
      p(tr('Ni spelar med egna pads och egna inställningar. Avsnitt, tempo och extra lägen är den inbjudandes.','You both use your own pads and settings. Section, tempo and extra modes are the host’s.'),'small');
      if(song.temp)p(tr('Låten finns bara här medan ni spelar.','The song is only here while you play.'),'small')}
    box.replaceChildren(...list);$('bLanBack').textContent=tr('Tillbaka','Back');if(keep&&box.contains($(keep)))$(keep).focus();
    host.show('lan');host.focus?.();
  }
  /* In the game: the other player's score, and at the end who won. */
  function hud(){
    const h=$('lanHud'),r=$('lanRes');h.hidden=!playing();r.hidden=phase!=='done';
    if(playing()){h.textContent=peer+(linked||them.done?'  '+host.num(them.done?them.done.score:them.score)+(them.done?' ✓':''):' · '+tr('frånkopplad','disconnected'))}
    if(phase==='done'){const a=me.done,b=them.done,d=b?a.score-b.score:0;
      r.className=!b?'':d>0?'won':d<0?'lost':'even';
      r.replaceChildren(make('b',{textContent:!b?(linked?tr('Väntar på {0}…','Waiting for {0}…'):tr('{0} tappade anslutningen','{0} lost the connection')).replace('{0}',peer):d?tr('{0} vinner!','{0} wins!').replace('{0}',d>0?host.name():peer):tr('Oavgjort!','Draw!')}),
        make('span',{textContent:host.name()+' '+host.num(a.score)+'  –  '+host.num(b?b.score:them.score)+' '+peer}));
      const again=$('bAgain');again.textContent=tr('Ny match','New match');again.disabled=!linked;$('bMenu2').textContent=tr('Avsluta Versus','Leave Versus')}
  }
  const tellMe=()=>send('me',{diff:me.diff,ready:me.ready});
  function both(){if(isHost&&phase==='lobby'&&me.ready&&them.ready){send('load');load()}}

  async function invite(){
    if(busy)return;busy=1;try{const s=await host.song();if(s.error){host.message(s.error);return}
      if(JSON.stringify(s.info).length>12e6){host.message(tr('Låten är för stor för att skickas.','The song is too large to send.'));return}
      isHost=true;song=s.info;ours=s.parts;song.temp=false;peer='';addr='';net.host(host.name());set('invite')}
    catch(e){console.warn('Versus on two devices',e);host.message(tr('Låten kunde inte förberedas.','The song could not be prepared.'))}finally{busy=0}
  }
  function find(msg=''){isHost=false;peer='';rooms=[];quietNet=false;net.find();set('find',msg)}
  function join(r){peer=r;set('join');net.join(r)}
  function joinAddress(a){if(!/^\s*\d{1,3}(\.\d{1,3}){3}:\d{1,5}\s*$/.test(a)){note=tr('Adressen ser ut så här: 192.168.1.5:41234','An address looks like this: 192.168.1.5:41234');render();return}peer='';set('join');net.joinAddress(a.trim())}
  function yes(){if(phase!=='ask')return;net.accept();send('welcome',{v:V,name:host.name()});them=seat();me=seat();tx=null;const {temp,...info}=song;send('song',{song:info});set('song')}
  function no(){send('no');peer='';setTimeout(()=>net.drop(),150);set('invite')}

  /* Sending: four pieces on the way at a time, so neither device has to hold more than that. */
  function pump(){while(tx&&tx.sent-tx.done<WINDOW*CHUNK&&tx.part<ours.length){const p=ours[tx.part],u=p.subarray(tx.at,tx.at+CHUNK);net.sendData(b64(u));tx.at+=u.length;tx.sent+=u.length;if(tx.at>=p.length){tx.part++;tx.at=0}}}
  async function receive(s){
    song=readSong(s,host.demos());if(!song){send('fail');return leave(tr('Låten kunde inte läsas. Har båda samma version av spelet?','The song could not be read. Do both have the same version of the game?'))}
    set('song');const mine=song,own=song.demo?[]:await host.own(song,hashOf).catch(()=>null);if(song!==mine||phase!=='song')return;
    if(own){mine.temp=false;return take(own)}
    mine.temp=true;rx={parts:mine.sizes.map(n=>new Uint8Array(n)),part:0,at:0,done:0,total:mine.sizes.reduce((a,b)=>a+b,0)};send('need');render()}
  function piece(u){
    if(!rx||isHost||phase!=='song')return;let i=0;
    while(i<u.length&&rx.part<rx.parts.length){const p=rx.parts[rx.part],n=Math.min(u.length-i,p.length-rx.at);p.set(u.subarray(i,i+n),rx.at);i+=n;rx.at+=n;rx.done+=n;if(rx.at===p.length){rx.part++;rx.at=0}}
    send('got',{n:rx.done});if(rx.done>=rx.total){const parts=rx.parts,s=song;rx=null;hashOf(parts).then(h=>{if(song!==s||phase!=='song')return;if(h!==s.hash)throw Error('hash');return take(parts)}).catch(()=>{if(song===s){send('fail');leave(tr('Låten kom inte fram hel.','The song did not arrive in one piece.'))}})}else render()}
  async function take(parts){const s=song;render();const ok=await host.take(s,parts).catch(e=>{console.warn('Versus song',e);return false});if(song!==s||!on())return;if(!ok){send('fail');return leave(tr('Låten kunde inte öppnas på den här enheten.','The song could not be opened on this device.'))}
    send('loaded');me=seat();them=seat();for(let i=0;i<8;i++)setTimeout(()=>send('ping',{t:now()}),i*120);set('lobby');tellMe()}

  /* Both build their stage, say so, and start at one agreed moment. */
  async function load(){
    me.built=them.built=false;me.done=them.done=null;them.score=0;phase='load';hud();
    const ok=await host.build();if(phase!=='load'){return}
    if(!ok){send('unready');me.ready=them.ready=false;return set('lobby',tr('Banan kunde inte starta.','The match could not start.'))}
    me.built=true;send('built');host.wait(tr('Väntar på {0}…','Waiting for {0}…').replace('{0}',peer));
    clearTimeout(goTimer);goTimer=setTimeout(()=>begin(0),45000);if(!linked)return begin(0);go()}
  function go(){if(!isHost||!me.built||!them.built||phase!=='load')return;const at=now()+900;send('go',{at});begin(at)}
  function begin(at){if(phase!=='load')return;clearTimeout(goTimer);phase='play';host.begin(Math.max(0,Math.min(3000,at-now()))/1000);clearInterval(timer);timer=setInterval(()=>{send('score',{n:host.score()});hud()},400);hud()}

  function message(m){
    if(!m||typeof m!=='object')return;const k=m.k;
    if(isHost&&phase==='invite'){if(k!=='hello')return;if(m.v!==V){send('no',{why:'version'});setTimeout(()=>net.drop(),150);return}peer=cleanName(m.name)||tr('Gäst','Guest');return set('ask')}
    if(isHost&&phase==='ask')return;
    if(!isHost&&phase==='join'){if(k==='welcome'&&m.v===V){peer=cleanName(m.name)||tr('Spelare','Player');them=seat();me=seat();clk=clock();set('song')}else if(k==='no'){net.stop();linked=false;find(m.why==='version'?tr('Den andra enheten har en annan version av spelet.','The other device has another version of the game.'):tr('Spelaren tackade nej.','The player declined.'))}return}
    if(k==='ping'){if(num(m.t,-1e15,1e15))send('pong',{t:m.t,h:now()});return}
    if(k==='pong'){clk?.add(m.t,m.h,now());return}
    if(k==='bye'){linked=false;return gone(true)}
    if(phase==='song'){
      if(isHost){if(k==='need'&&!tx&&!song.demo){tx={part:0,at:0,sent:0,done:0,total:song.sizes.reduce((a,b)=>a+b,0)};pump();render()}else if(k==='got'&&tx&&num(m.n,tx.done,tx.sent)){tx.done=m.n;pump();render()}else if(k==='loaded'){tx=null;set('lobby');tellMe()}else if(k==='fail')leave(tr('Den andra enheten kunde inte öppna låten.','The other device could not open the song.'))}
      else if(k==='song'&&!song)receive(m.song);return}
    if(k==='me'&&DIFFS.includes(m.diff)){them.diff=m.diff;them.ready=!!m.ready;if(phase==='lobby'){render();both()}return}
    if(k==='load'&&!isHost&&phase==='lobby'&&me.ready)return load();
    if(k==='unready'&&phase==='load'){host.quit();me.ready=them.ready=false;return set('lobby',tr('Banan kunde inte starta.','The match could not start.'))}
    if(k==='built'){them.built=true;return go()}
    if(k==='go'&&!isHost&&phase==='load'&&me.built)return begin(clk?.off===null||!num(m.at,-1e15,1e15)?0:m.at-clk.off);
    if(k==='score'&&num(m.n,0,1e9)){them.score=m.n;return}
    if(k==='pause'||k==='resume'){if(phase==='play'&&!me.done){remote=true;try{k==='pause'?host.pause(tr('{0} pausade','{0} paused').replace('{0}',peer)):host.resume()}finally{remote=false}}return}
    if(k==='done'&&num(m.score,0,1e9)){them.done={score:m.score};them.score=m.score;them.ready=false;return hud()}
  }
  function event(type,detail){
    if(!phase)return;
    if(type==='text'){let m=null;try{m=JSON.parse(detail)}catch(e){}message(m)}
    else if(type==='data'){try{piece(un64(detail))}catch(e){}}
    else if(type==='open'){linked=true;if(!isHost){send('hello',{v:V,name:host.name()});render()}}
    else if(type==='closed'){if(!linked)return;linked=false;if(phase==='ask'){peer='';set('invite')}else if(phase!=='invite')gone(false)}
    else if(type==='error'){if(phase==='join')find(tr('Det gick inte att ansluta.','Could not connect.'));else if(phase==='invite')leave(tr('Enheten kunde inte öppna för en annan spelare. Är wifi på?','This device could not open for another player. Is Wi-Fi on?'))}
    else if(type==='address'){addr=/^\d/.test(detail)?text(detail,24):'';if(phase==='invite')render()}
    else if(type==='hidden'){quietNet=true;if(phase==='invite'||phase==='find'){note=tr('Enheterna kan inte hitta varandra själva här. Använd adressen.','Devices cannot find each other here. Use the address.');render()}}
    else if(type==='found'&&phase==='find'){const r=String(detail);if(!rooms.includes(r)&&rooms.length<20)rooms.push(r);render()}
    else if(type==='lost'&&phase==='find'){rooms=rooms.filter(r=>r!==String(detail));render()}
  }
  /* The other one is no longer there. A song being played is played to its end. */
  function gone(left){
    if(phase==='load'&&me.built)begin(0);
    if(playing()||phase==='done'){hud();if(playing())host.message(tr('{0} är inte kvar. Du kan spela klart.','{0} has left. You can finish the song.').replace('{0}',peer));return}
    leave((left?tr('{0} lämnade.','{0} left.'):tr('Anslutningen till {0} bröts.','The connection to {0} was lost.')).replace('{0}',peer||tr('spelaren','the player')))}
  /* Out of everything. A borrowed song is let go here. */
  function leave(msg='',go=true){
    if(!phase)return;const borrowed=!isHost&&song?.temp,was=isHost;send('bye');phase='';const n=net;setTimeout(()=>{if(!phase)n.stop()},linked?150:0);linked=false;clearInterval(timer);clearTimeout(goTimer);
    song=ours=rx=tx=clk=null;them=me=null;$('lanHud').hidden=$('lanRes').hidden=true;$('lanBody').replaceChildren();
    if(!was)host.release(!!borrowed);if(go)host.left(was,msg)}
  root.__bbLan=event;
  return {invite,find,leave,render:()=>{if(phase)render()},get active(){return on()},get playing(){return playing()},get phase(){return phase},
    /* What the round is played with: the inviting player's rules, for this round only. */
    rules:()=>on()&&song?song.rules:null,
    paused(){if(phase==='play'&&!remote)send('pause')},resumed(){if(phase==='play'&&!remote)send('resume')},
    finished(score){if(!playing())return;clearInterval(timer);clearTimeout(goTimer);me.done={score};me.ready=false;send('done',{score});phase='done';hud()},
    again(){if(phase!=='done')return false;if(linked){them.ready=false;me.ready=false;set('lobby');tellMe()}return true},
    /* Another screen took over (an error, or the main menu). */
    screen(id){if(on()&&['menu','start','lib','demo'].includes(id))leave('',false)},
    back(){if(!on())return false;if(isHost||phase==='find'||phase==='lobby'||phase==='song')leave();else find();return true}}
}
root.BBLanVersus={create,readSong,clock,hashOf,cleanName};
if(typeof module!=='undefined'&&module.exports)module.exports=root.BBLanVersus;
})(typeof window!=='undefined'?window:globalThis);
