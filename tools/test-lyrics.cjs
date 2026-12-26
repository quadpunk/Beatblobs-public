// Lyrics: LRC, tags in the four common file types, matching, timing of lines and what the singer is told.
'use strict';
const assert=require('node:assert/strict'),L=require('../app/src/main/assets/www/lyrics.js'),V=require('../app/src/main/assets/www/vocals.js');
const lrc='\ufeff[ar:Someone]\r\n[offset:+500]\n[00:10.50]First line\n[00:14.5][01:00.500]Chorus <01:00.80>again\n[00:18.00]\n[00:40]♪\n[00:42.00](Instrumental)\n';
const lines=L.parse(lrc);assert.deepEqual(lines,[[10,'First line'],[14,'Chorus again'],[17.5,''],[60,'Chorus again']]);
assert.equal(L.parse('no times at all\nhere'),null);assert.equal(L.parse('[00:01.00]only one'),null);
assert.deepEqual(L.clean([[5,'b'],[1,'a\u0000\u202e'],[5.01,'translation'],[-1,'x'],['1','x'],[9,'late']],8),[[1,'a'],[5,'b']]);
assert(L.parse(Array.from({length:3000},(_,i)=>`[${i/60|0}:${String(i%60).padStart(2,'0')}]x${i}`).join('\n')).length<=L.LIMIT.lines);
// Tags. Made here by hand, one of each kind.
const enc=new TextEncoder(),cat=(...a)=>{const b=a.map(x=>typeof x==='string'?Uint8Array.from(x,c=>c.charCodeAt(0)):Uint8Array.from(x)),o=new Uint8Array(b.reduce((n,x)=>n+x.length,0));let p=0;for(const x of b){o.set(x,p);p+=x.length}return o};
const be=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255],le=n=>be(n).reverse(),syn=n=>[n>>21&127,n>>14&127,n>>7&127,n&127],u16=s=>[255,254,...[...s].flatMap(c=>[c.charCodeAt(0)&255,c.charCodeAt(0)>>8])];
const text='[00:01.00]One å\n[00:04.00]Two\n',want=[[1,'One å'],[4,'Two']];
const id3=(ver,...frames)=>{const body=cat(...frames.map(([id,b])=>cat(id,ver===4?syn(b.length):be(b.length),[0,0],b)));return cat('ID3',[ver,0,0],syn(body.length+20),body,new Uint8Array(20),[255,251])};
for(const v of [3,4]){const r=L.read(id3(v,['TIT2',cat([1],u16('Sång'))],['TPE1',cat([0],'Band')],['USLT',cat([1],'eng',[255,254,0,0],u16(text))]).buffer);assert.deepEqual(r,{title:'Sång',artist:'Band',lines:want})}
const sylt=cat([3],'eng',[2,1,0],...[[1000,'\nHel'],[1300,'lo'],[4000,'\nWorld']].map(([t,s])=>cat(s,[0],be(t))));assert.deepEqual(L.read(id3(3,['SYLT',sylt])).lines,[[1,'Hello'],[4,'World']]);
const vc=cat(le(3),'abc',le(3),...['TITLE=T','ARTIST=A','LYRICS='+text].map(s=>{const b=enc.encode(s);return cat(le(b.length),b)})),three=n=>be(n).slice(1);
const flac=cat('fLaC',[0],three(34),new Uint8Array(34),[132],three(vc.length),vc);assert.deepEqual(L.read(flac),{title:'T',artist:'A',lines:want});
const page=b=>{const s=[];let n=b.length;while(n>=255){s.push(255);n-=255}s.push(n);return cat('OggS',new Uint8Array(22),[s.length],s,b)};assert.deepEqual(L.read(cat(page(cat('OpusHead')),page(cat('OpusTags',vc)))).lines,want);assert.deepEqual(L.read(cat(page(cat([1],'vorbis')),page(cat([3],'vorbis',vc)))).title,'T');
const atom=(k,...b)=>{const x=cat(...b);return cat(be(x.length+8),k,x)},val=s=>atom('data',be(1),be(0),enc.encode(s));
assert.deepEqual(L.read(cat(atom('ftyp','M4A '),atom('moov',atom('udta',atom('meta',be(0),atom('ilst',atom('\u00a9nam',val('T')),atom('\u00a9ART',val('A')),atom('\u00a9lyr',val(text)))))))),{title:'T',artist:'A',lines:want});
// Damaged files are read as far as they go and never throw.
let seed=7;for(const file of [flac,id3(3,['SYLT',sylt]),cat(page(cat('OpusHead')),page(cat('OpusTags',vc)))])for(let i=0;i<400;i++){const b=file.slice(0,(seed=seed*16807%2147483647)%file.length+1);b[seed%b.length]^=seed>>8&255;L.read(b)}
assert.deepEqual(L.read(new Uint8Array(0)),{title:'',artist:'',lines:null});
// Which song is it?
assert.deepEqual(L.guess('03. Some Band - A Song (Official Video)'),{title:'A Song',artist:'Some Band'});assert.deepEqual(L.guess('x',{title:'T',artist:'A'}),{title:'T',artist:'A'});assert.equal(L.query({title:'a&b',artist:'c d'}),'?track_name=a%26b&artist_name=c%20d');
const q={title:'A Song',artist:'Some Band'},ans=(o={})=>({trackName:'A Song',artistName:'Some Band',duration:200,syncedLyrics:text,...o});
assert.deepEqual(L.choose([ans({duration:190}),ans({artistName:'Other'}),ans({syncedLyrics:null}),ans({trackName:'Quite different'}),ans({duration:202}),ans({duration:200.4,trackName:'A Söng (feat. X)'})],q,200)?.lines,want);
assert.equal(L.choose([ans({duration:190}),ans({artistName:'Other'}),ans({plainLyrics:'x',syncedLyrics:''}),null,3],q,200),null);assert.equal(L.choose({error:1},q,200),null);
// Looked for by the game itself: without an artist both title and length must agree exactly, and names given by machines are not asked about.
assert(L.choose([ans()],{title:'A Song',artist:''},201,true));assert.equal(L.choose([ans()],{title:'A Song',artist:''},202,true),null);assert.equal(L.choose([ans({trackName:'A Song Again'})],{title:'A Song',artist:''},200,true),null);assert(L.choose([ans()],{title:'A Song',artist:''},202));assert(L.choose([ans({trackName:'A Song Again'})],q,202,true));
for(const [title,artist,yes] of [['Track 01','',false],['Recording 3','',false],['20240101 1200','',false],['a','',false],['Hello','',true],['99 Luftballons','',true],['1979','A Band',true]])assert.equal(L.known({title,artist}),yes,title);
// Lines on screen: never two at once, soft edges of 0.25-0.4 s, away in the long pause, right again with other speed, part and loops.
assert(L.SHOW.FADE>=.25&&L.SHOW.FADE<=.4);const p=L.plan(lines,{a:0,b:80,rate:1,loops:1},80),mid=(p,t)=>L.at(p,t)?.rows.find(r=>Math.abs(r.d)<.01)?.text??null;assert.equal(L.at(p,5),null);assert.equal(mid(p,11),'First line');assert.equal(L.at(p,11).alpha,1);assert.equal(L.at(p,30),null,'instrumental part');assert.equal(L.at(p,45),null);assert.equal(mid(p,61),'Chorus again');
// Three at a time, only the middle one clear; everything glides, nothing jumps.
{let old=new Map();for(let t=0;t<80;t+=1/60){const x=L.at(p,t),now=new Map((x?.rows||[]).map(r=>[r.i,[r.d,r.alpha*x.alpha]]));assert((x?.rows||[]).filter(r=>r.alpha>.7).length<=1);for(const i of new Set([...old.keys(),...now.keys()])){const a=old.get(i),b=now.get(i);assert(Math.abs((a?.[1]||0)-(b?.[1]||0))<.12,'jump at '+t);if(a&&b)assert(Math.abs(a[0]-b[0])<.12,'leap at '+t)}old=now}
const q=L.plan([[1,'One'],[4,'Two'],[7,'Three'],[10,'Four']],{a:0,b:20,rate:1,loops:1},20),x=L.at(q,5);assert.deepEqual(x.rows.map(r=>[r.text,Math.round(r.d),+r.alpha.toFixed(2)]),[['One',-1,L.SHOW.DIM],['Two',0,1],['Three',1,L.SHOW.DIM]].concat([]))}
const slow=L.plan(lines,{a:10,b:20,rate:.5,loops:2},80);assert.equal(mid(slow,1),'First line');assert.equal(mid(slow,9),'Chorus again');assert.equal(mid(slow,21),'First line');
for(let i=1;i<slow.length;i++)assert(slow[i].from>=slow[i-1].to-1e-9);
// The singer: up just before the first word, up through short pauses, down in the instrumental part.
const s=V.plan(L.voices(lines,80));for(const [t,up] of [[8,false],[9.8,true],[13,true],[16,true],[30,false],[59.8,true],[70,false]])assert.equal(V.at(s,t).mic,up,'microphone at '+t);
console.log('PASS: LRC, tags in MP3, FLAC, Ogg and MP4, damaged files, matching, lines and singer');
