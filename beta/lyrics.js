/* SPDX-License-Identifier: MIT
 * MIDI-Beat: synchronized lyrics. Reads them from the song file itself, from an LRC file or, as long as lyrics are switched on, from LRCLIB; says which
 * line belongs to a moment, and when somebody sings. Pure functions. Never touches sound, chart, score or clock, and never sends audio anywhere. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBLyrics=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{'use strict';
const LIMIT=Object.freeze({lines:600,text:220,file:512*1024});
/* FADE: seconds for a line to appear and to disappear. EARLY: a line is up this long before it is sung. REST: it stays this long after. */
const SHOW=Object.freeze({FADE:.3,EARLY:.35,REST:.7,MOVE:.35,LEAD:2.5,PAUSE:1.5,DIM:.44});
const tidy=s=>String(s).replace(/<\d+:\d+(?:[.:]\d+)?>/g,'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,LIMIT.text);
const silent=s=>!/[\p{L}\p{N}]/u.test(s)||/^[\[(*\s]*(instrumental|solo|intro|outro|interlude)[\])*\s]*$/i.test(s);
/** Sorted, limited and checked lines [[seconds,text]]; an empty text ends the line before it. */
function clean(list,dur=Infinity){
  const out=[];for(const x of Array.isArray(list)?list:[]){if(!Array.isArray(x)||!Number.isFinite(x[0])||x[0]<0||x[0]>=dur||typeof x[1]!=='string')continue;const t=tidy(x[1]);out.push([+x[0].toFixed(2),silent(t)?'':t])}
  out.sort((a,b)=>a[0]-b[0]);
  // Two lines at the same time are a line and its translation: the first is kept.
  return out.filter((x,i)=>!i||x[0]-out[i-1][0]>.05).filter((x,i,l)=>x[1]||i&&l[i-1][1]).slice(0,LIMIT.lines);
}
/** LRC text → lines, or null when it holds no times. [offset:+500] means half a second earlier. */
function parse(text,dur){
  if(typeof text!=='string'||text.length>LIMIT.file)return null;
  const off=Number(text.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/im)?.[1])/1000||0,out=[];
  for(const row of text.replace(/^\ufeff/,'').split(/\r\n|\r|\n/)){let s=row.trim(),m;const at=[];
    while(m=s.match(/^\[(\d{1,3}):([0-5]?\d)(?:[.:](\d{1,3}))?\]\s*/)){at.push(+m[1]*60+ +m[2]+(m[3]?+m[3]/10**m[3].length:0));s=s.slice(m[0].length)}
    for(const t of at)out.push([Math.max(0,t-off),s])}
  const l=clean(out,dur);return l.filter(x=>x[1]).length>=2?l:null;
}
/* ---------- What the song file says about itself ---------- */
const latin=b=>{let s='';for(let i=0;i<b.length;i+=4096)s+=String.fromCharCode.apply(null,b.subarray(i,i+4096));return s},utf8=b=>new TextDecoder('utf-8').decode(b);
function id3(u){
  const o={},ver=u[3],size=n=>(u[n]&127)<<21|(u[n+1]&127)<<14|(u[n+2]&127)<<7|u[n+3]&127,end=Math.min(u.length,10+size(6));let p=10;
  if(u[5]&128)return o; // unsynchronised tags are rare; leave them
  if(u[5]&64)p+=ver===4?size(p):4+((u[p]<<24|u[p+1]<<16|u[p+2]<<8|u[p+3])>>>0);
  const old=ver===2,h=old?6:10,str=(b,e)=>{if(e===0)return latin(b);if(e===3)return utf8(b);const be=e===2&&!(b[0]===255&&b[1]===254)||b[0]===254&&b[1]===255;return new TextDecoder(be?'utf-16be':'utf-16le').decode(b).replace(/^\ufeff/,'')};
  const zero=(b,e,i)=>{if(e===0||e===3){while(i<b.length&&b[i])i++;return i}while(i+1<b.length&&(b[i]||b[i+1]))i+=2;return i};
  while(p+h<=end&&u[p]){const id=latin(u.subarray(p,p+(old?3:4))),n=old?u[p+3]<<16|u[p+4]<<8|u[p+5]:ver===4?size(p+4):(u[p+4]<<24|u[p+5]<<16|u[p+6]<<8|u[p+7])>>>0;p+=h;if(!n||p+n>end)break;const b=u.subarray(p,p+n),e=b[0];p+=n;
    if(id==='TIT2'||id==='TT2')o.title=str(b.subarray(1),e);else if(id==='TPE1'||id==='TP1')o.artist=str(b.subarray(1),e);
    else if(id==='USLT'||id==='ULT'){const i=zero(b,e,4);o.text=str(b.subarray(i+(e===0||e===3?1:2)),e)}
    else if((id==='SYLT'||id==='SLT')&&b[4]===2&&b[5]<=2){ // times in milliseconds, content: lyrics or a transcription
      let i=zero(b,e,6)+(e===0||e===3?1:2);const w=e===0||e===3?1:2,parts=[];while(i<b.length){const z=zero(b,e,i);if(z+w+4>b.length)break;const s=str(b.subarray(i,z),e),q=z+w;parts.push([((b[q]<<24|b[q+1]<<16|b[q+2]<<8|b[q+3])>>>0)/1000,s]);i=q+4}
      // Often one word or syllable at a time: a line break in the text starts a new line.
      const lines=[],broken=parts.some(x=>/[\r\n]/.test(x[1]));for(const [t,s] of parts){const starts=!lines.length||!broken||/^[\r\n]/.test(s)||lines.done;if(starts)lines.push([t,s]);else lines[lines.length-1][1]+=s;lines.done=/[\r\n]$/.test(s)}o.lines=lines.map(x=>x)}}
  return o;
}
function comments(u,p,end){ // Vorbis comments: FLAC, Ogg and Opus
  const o={},n=()=>{const v=(u[p]|u[p+1]<<8|u[p+2]<<16|u[p+3]<<24)>>>0;p+=4;return v};let l=n();p+=l;if(p>end)return o;const count=Math.min(500,n());
  for(let i=0;i<count&&p+4<=end;i++){l=n();if(p+l>end)break;const s=l<LIMIT.file?utf8(u.subarray(p,p+l)):'',q=s.indexOf('='),k=s.slice(0,q).toUpperCase(),v=s.slice(q+1);p+=l;
    if(k==='TITLE')o.title||=v;else if(k==='ARTIST')o.artist||=v;else if(k==='SYNCEDLYRICS'||(k==='LYRICS'||k==='UNSYNCEDLYRICS')&&!o.text)o.text=v}
  return o;
}
function flac(u){let p=4;while(p+4<=u.length){const type=u[p]&127,last=u[p]&128,n=u[p+1]<<16|u[p+2]<<8|u[p+3];p+=4;if(type===4)return comments(u,p,Math.min(u.length,p+n));p+=n;if(last)break}return {}}
function ogg(u){ // the second packet, put together from its pages
  let p=0,packet=0,size=0;const parts=[];while(p+27<=u.length&&latin(u.subarray(p,p+4))==='OggS'&&size<LIMIT.file*2){const n=u[p+26],segs=u.subarray(p+27,p+27+n);let q=p+27+n;
    for(const s of segs){if(packet===1){parts.push(u.subarray(q,q+s));size+=s}q+=s;if(s<255&&++packet>1)break}if(packet>1)break;p=q}
  const b=new Uint8Array(size);let q=0;for(const x of parts){b.set(x,q);q+=x.length}const head=latin(b.subarray(0,8));return head==='OpusTags'?comments(b,8,size):head.slice(1,7)==='vorbis'?comments(b,7,size):{};
}
function mp4(u){const o={},d=new DataView(u.buffer,u.byteOffset,u.byteLength);
  (function walk(p,end,deep){while(p+8<=end){let n=d.getUint32(p),h=8;const k=latin(u.subarray(p+4,p+8));if(n===1&&p+16<=end){n=d.getUint32(p+8)*2**32+d.getUint32(p+12);h=16}else if(n===0)n=end-p;if(n<h||p+n>end)return;
    if(deep<6&&(k==='moov'||k==='udta'||k==='ilst'))walk(p+h,p+n,deep+1);else if(deep<6&&k==='meta')walk(p+h+4,p+n,deep+1);
    else if(['\u00a9nam','\u00a9ART','\u00a9lyr'].includes(k)&&n>h+16&&n<LIMIT.file)o[k==='\u00a9nam'?'title':k==='\u00a9ART'?'artist':'text']=utf8(u.subarray(p+h+16,p+n));p+=n}})(0,u.length,0);return o}
/** A song file's bytes → {title,artist,lines}; whatever is missing or damaged is left out. */
function read(data){
  let o={};try{const u=data instanceof ArrayBuffer?new Uint8Array(data):new Uint8Array(data.buffer,data.byteOffset,data.byteLength),h=latin(u.subarray(0,12));
    o=h.startsWith('ID3')?id3(u):h.startsWith('fLaC')?flac(u):h.startsWith('OggS')?ogg(u):h.slice(4,8)==='ftyp'?mp4(u):{}}catch(e){o={}}
  const t=s=>typeof s==='string'?tidy(s.split('\u0000')[0]).slice(0,120):'',lines=o.lines?clean(o.lines):parse(o.text||'');
  return {title:t(o.title),artist:t(o.artist),lines:lines?.filter(x=>x[1]).length>=2?lines:null};
}
/* ---------- LRCLIB (lrclib.net): only title and artist are sent, only while lyrics are switched on ---------- */
/** "03. Artist - Title (Official Video)" → {artist,title}. Tags in the file win. */
function guess(name,tags={}){
  let s=String(name||'').replace(/_/g,' ').replace(/^\s*\d{1,2}\s*[.\-)]\s+/,'').replace(/\s*[\[(][^\])]*(official|video|audio|lyric|remaster|hd|hq|visuali[sz]er)[^\])]*[\])]/gi,'').trim();
  const m=s.match(/^(.+?)\s+[-–—]\s+(.+)$/);return {title:tags.title||(m?m[2]:s).trim(),artist:tags.artist||(m?m[1]:'').trim()};
}
const query=q=>'?track_name='+encodeURIComponent(q.title)+(q.artist?'&artist_name='+encodeURIComponent(q.artist):'');
const plain=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/\b(feat|ft)\b.*$/,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
/** Is there a title worth asking about? Not for recordings named by a machine. */
const known=q=>{const t=plain(q.title);return q.artist?!!t:t.length>1&&!/^(new |img|vid|dsc|untitled|unknown|audio|track|recording|voice|sound|file|output|mix|inspelning|ljud|spar|rec|aud|ptt|whatsapp)?[a-z]{0,2} ?[\d ]*$/.test(t)};
/** The best answer that fits in title and length, or null. Another length means another recording, whose times do not fit. */
function choose(answers,q,dur,sure=false){
  let best=null;for(const a of Array.isArray(answers)?answers.slice(0,100):[]){if(!a||typeof a.syncedLyrics!=='string'||!Number.isFinite(a.duration))continue;const off=Math.abs(a.duration-dur),x=plain(a.trackName),y=plain(q.title);if(off>3||!x||!(x===y||x.includes(y)||y.includes(x)))continue;
    const who=plain(a.artistName),me=plain(q.artist);if(me&&who&&!who.includes(me)&&!me.includes(who))continue;
    // Nobody has looked at this answer: without an artist to compare, title and length must agree exactly.
    if(sure&&!me&&(x!==y||off>1.5))continue;const lines=parse(a.syncedLyrics,dur);if(!lines)continue;const score=off+(x===y?0:.8);if(!best||score<best.score)best={score,lines,title:tidy(a.trackName),artist:tidy(a.artistName||'')}}
  return best;
}
/* ---------- When is it sung, when is it shown ---------- */
/** How long a line takes to sing is a guess from its length; the next line is the limit. [[from,to,text]] in song time. */
const phrases=(lines,dur=Infinity)=>lines.flatMap(([t,s],i)=>{if(!s)return [];const next=lines[i+1]?.[0]??dur,sung=Math.max(1.1,Math.min(7,.7+.075*[...s].length));return [[t,Math.min(next,dur,next-t<sung+1.1?next:t+sung),s]]});
/** For the singer (BBVocals.plan does the rest: early, over short pauses, down in long ones). */
function voices(lines,dur){const out=[];for(const [a,b] of phrases(lines,dur)){const p=out[out.length-1];if(p&&a-p[1]<.5)p[1]=Math.max(p[1],b);else out.push([a,b])}return out.map(([a,b])=>[+a.toFixed(2),+b.toFixed(2)])}
/** From song time to the time since the run began: chosen part, practice speed and loops. */
function plan(lines,{a=0,b=Infinity,rate=1,loops=1}={},dur=Infinity){
  const out=[],L=b-a;for(let n=0;n<loops&&(!n||Number.isFinite(L));n++)for(const [x,y,s] of phrases(lines,dur)){const p=Math.max(x,a),q=Math.min(y,b);if(q-p>.25&&out.length<5000)out.push([(p-a+(n?n*L:0))/rate,(q-a+(n?n*L:0))/rate,s])}
  // An empty entry stands for every pause, so that a line which has been sung leaves the middle even when the next one is far away.
  const rows=[{from:-1e9,to:-1e9,text:''}];
  out.forEach(([x,y,s],i)=>{const next=(out[i+1]?.[0]??Infinity)-SHOW.EARLY,from=x-SHOW.EARLY,to=Math.max(from+.2,Math.min(y+SHOW.REST,next));rows.push({from,to,text:s});if(next-to>SHOW.PAUSE)rows.push({from:to,to,text:''})});return rows;
}
const ease=k=>(k=Math.max(0,Math.min(1,k)),k*k*(3-2*k));
/** What is seen at time t: {alpha,rows:[{i,text,d,alpha}]} or null in long pauses. d is the distance in lines from the middle: the line being sung
 * lies at 0 and is clear, the one before and the one after are faint, and they glide one step when the next line begins. */
function at(p,t){
  let lo=0,hi=p.length;while(lo<hi){const m=(lo+hi)>>1;if(p[m].from<=t)lo=m+1;else hi=m}const c=Math.max(0,lo-1);let alpha=0;
  for(let i=Math.max(0,c-1);i<=c+1&&i<p.length;i++)if(p[i].text)alpha=Math.max(alpha,Math.min(ease((t-p[i].from+SHOW.LEAD)/SHOW.FADE),ease((p[i].to+SHOW.FADE-t)/SHOW.FADE)));
  if(alpha<=0)return null;const pos=c-1+ease((t-p[c].from)/SHOW.MOVE),rows=[];
  for(let i=Math.max(0,c-2);i<=c+1&&i<p.length;i++){const d=i-pos,a=Math.abs(d);if(p[i].text&&a<2)rows.push({i,text:p[i].text,d,alpha:a<1?1-(1-SHOW.DIM)*a:SHOW.DIM*(2-a)})}
  return {alpha,rows};
}
return {LIMIT,SHOW,clean,parse,read,guess,query,known,choose,phrases,voices,plan,at};
});
