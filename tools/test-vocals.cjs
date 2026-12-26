// Singing detection: limits and smoothing, the plan for the stage, the network file and the background worker's hold.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),V=require(path.join(www,'vocals.js')),K=require(path.join(www,'vocals/worker.js'));

// 1. Energies to sung segments. share(t): how much of the sound is voice.
const step=.1,make=(secs,share,level=()=>1)=>{const n=Math.round(secs/step),mix=new Float32Array(n),voice=new Float32Array(n);for(let i=0;i<n;i++){const t=i*step;mix[i]=level(t)*100;voice[i]=mix[i]*share(t)}return {mix,voice,step}};
const near=(a,b,d=.35)=>assert(Math.abs(a-b)<=d,`${a} is not near ${b}`);
let s=V.segments(make(60,t=>t>=10&&t<20||t>=30&&t<41?.5:.001));assert.equal(s.length,2);near(s[0][0],10);near(s[0][1],20);near(s[1][0],30);near(s[1][1],41);
assert.equal(V.segments(make(60,()=>.004)).length,0,'an instrumental song has no singer');
assert.equal(V.segments(make(60,t=>t>=10&&t<10.2||t>=30&&t<31?.6:.001)).length,0,'a few stray moments are not a singer');
assert.deepEqual(V.segments({mix:[],voice:[],step}),[]);
// A voice that wavers around the start limit gives one phrase, not a flicker.
s=V.segments(make(60,t=>t>=10&&t<40?(t<12?.5:Math.floor(t*10)%2?.30:.06):.001));assert.equal(s.length,1,'no flapping around the limit');
for(const l of Object.values(V.DEMOS))for(let i=0;i<l.length;i++){assert(l[i][1]>l[i][0]);if(i)assert(l[i][0]>=l[i-1][1])}

// 2. The microphone: up 300 ms before the voice, stays up in breaths, down in long instrumental parts.
const P=V.plan([[10,14],[15.5,20],[40,45]]);
assert.equal(P.raised.length,2,'a short pause keeps the microphone up');assert(Math.abs(P.raised[0][0]-9.7)<1e-9&&Math.abs(P.raised[1][0]-39.7)<1e-9);
assert(!V.at(P,9.6).mic&&V.at(P,9.75).mic&&!V.at(P,9.75).voice&&V.at(P,11).voice);assert(V.at(P,14.8).mic&&!V.at(P,14.8).voice);
const q=V.at(P,25);assert(!q.mic&&Math.abs(q.left-14.7)<1e-9&&q.since>4);assert.equal(V.at(P,50).left,Infinity);assert(!V.at(V.plan([]),5).mic);
// Chosen part, slower practice and loops: always 300 ms as heard.
const R=V.plan([[10,14],[40,45]],{a:8,b:20,rate:.5,loops:3});assert.equal(R.voice.length,3);assert.deepEqual(R.voice[0],[4,12]);assert.deepEqual(R.voice[1],[28,36]);assert(Math.abs(R.raised[0][0]-3.7)<1e-9);
// Quick changes cannot make the arm flap: raises are always at least HOLD-LEAD-TAIL apart.
const many=V.plan(Array.from({length:200},(_,i)=>[i*2,i*2+.5+(i%5)*.3]));assert(many.raised.length<3);

// 3. The network file and the engine: right format, stated licence, sensible answer.
const raw=fs.readFileSync(path.join(www,'vocals/model.bin')),file=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length);
assert(raw.length<5.5e6,'the model stays a small download');assert.match(fs.readFileSync(path.join(www,'vocals/LICENSE-SPLEETER.txt'),'utf8'),/MIT License[\s\S]*Deezer SA/);
const net=K.engine(file,K.wasmBytes());assert.throws(()=>K.engine(new ArrayBuffer(64),K.wasmBytes()));
const rate=44100,len=rate*12,L=new Float32Array(len);let seed=7;for(let i=0;i<len;i++){seed=seed*16807%2147483647;const b=(i%(rate/2))/rate;L[i]=.5*Math.exp(-b*18)*Math.sin(6.283*55*b)+.12*Math.exp(-b*40)*(seed/1073741823-1)}
let steps=0,it=K.measure(net,L,L),r;while(!(r=it.next()).done)steps++;assert(steps>200,'work is cut in many small pieces, so a hold takes effect at once');
assert(r.value.mix.length>100&&r.value.mix.every(Number.isFinite)&&r.value.voice.every((v,i)=>v>=0&&v<=r.value.mix[i]*1.001));assert.equal(V.segments(r.value).length,0,'drums alone are not a singer');

// 4. The worker stands still while a song is played, and goes on afterwards. Uses a tiny clock of our own.
const src=fs.readFileSync(path.join(www,'vocals/worker.js'),'utf8'),posted=[],timers=[];let now=0;
const box={WebAssembly,Uint8Array,Int8Array,Uint16Array,Float32Array,Float64Array,DataView,TextDecoder,Math,String,JSON,Error,atob,performance:{now:()=>now+=5},postMessage:m=>posted.push(m),setTimeout:f=>timers.push(f),clearTimeout(){},console};box.self=box;box.globalThis=box;
vm.createContext(box);vm.runInContext(src,box);const say=d=>box.onmessage({data:d}),turn=n=>{for(let i=0;i<n&&timers.length;i++)timers.shift()()};
say({hold:true});say({model:file,L:L.slice(0,rate*12),R:L.slice(0,rate*12)});turn(50);assert.equal(posted.filter(m=>m.done).length,0);assert.equal(timers.length,0,'nothing is planned during play');
say({hold:false});turn(4);say({hold:true});turn(10);assert.equal(timers.length,0,'stops at once when play begins');say({hold:false});turn(1e5);
assert.equal(posted.filter(m=>m.error).length,0,JSON.stringify(posted.find(m=>m.error)));assert.equal(posted.filter(m=>m.done).length,1);

// Parts arrive while the work goes on, and together they are the whole.
{const parts=posted.filter(m=>'progress' in m),done=posted.find(m=>m.done);let n=0;for(const x of parts){assert.equal(x.from,n);assert.equal(x.mix.length,x.voice.length);n+=x.mix.length}assert.equal(n,done.mix.length);assert.deepEqual(parts.flatMap(x=>[...x.voice]),[...done.voice]);assert.equal(parts[0].step,done.step);assert.equal(parts[0].start,done.start)}
// Not analysed yet: no singing over an opening without drums, whatever a stray hit or a short fill says.
const drums=[3,17.2,17.4,...Array.from({length:120},(_,i)=>33+i*.5)],B=V.band(drums);assert.deepEqual(B,[[33,92.5]]);assert.deepEqual(V.band([]),[]);
{const c=V.at(V.plan(B),10);assert(!c.mic&&!c.voice&&c.left>20);assert(V.at(V.plan(B),50).mic)}

// 5. The game never sends sound anywhere and never analyses during play.
const code=fs.readFileSync(path.join(www,'vocals.js'),'utf8')+src;assert(!/https?:\/\/|XMLHttpRequest|sendBeacon|WebSocket/.test(code));assert.equal((code.match(/fetch\(/g)||[]).length,1);
assert.match(fs.readFileSync(path.join(www,'index.html'),'utf8'),/busy:\(\)=>game\.on\|\|game\.mode==='load'/);
console.log('PASS singing detection: phrases, microphone lead, breaths, loops and practice speed, model file, hold during play');
