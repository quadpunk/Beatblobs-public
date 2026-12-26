#!/usr/bin/env node
// The light show on the pads: decoration only. Lanes are never touched while a song is played, few messages, everything dark afterwards, on every profile.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),www=__dirname+'/../app/src/main/assets/www/midi/',P=require(www+'pad-show.js');
const on=JSON.parse(fs.readFileSync(www+'led-profiles.json','utf8')).profiles.filter(p=>p.enabled),DB=JSON.parse(fs.readFileSync(www+'devices.json','utf8'));
{ // The pictures themselves.
  const cells=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++)cells.push({x,y,lane:y?-1:x});const lit=s=>P.draw({beat:0,strength:2,...s},cells).map((v,i)=>v?i:-1).filter(i=>i>=0);
  assert.equal(new Set([1,2,3].map(n=>String(lit({kind:'count',n})))).size,3);const small=cells.slice(0,8);for(const n of [1,2,3])assert.equal(P.draw({kind:'count',n,strength:1},small).filter(Boolean).length,n,'small devices count with pads');
  assert(lit({kind:'play',bands:[1,1,1]}).length>lit({kind:'play',bands:[.2,.2,.2]}).length*2,'follows the music');assert(lit({kind:'play',bands:[1,1,1]}).length>lit({kind:'play',bands:[1,1,1],strength:1}).length,'strength');
  const left=lit({kind:'play',bands:[1,0,0]});assert(left.every(i=>i%8<5),'bass to the left');assert.equal(lit({kind:'lose',u:1}).length,0);assert.equal(lit({kind:'nothing'}).length,0);
  for(const kind of P.KINDS)for(let u=0;u<=1;u+=.1)for(const stage of [null,...Object.keys(P.STAGE)])for(const v of P.draw({kind,u,n:2,beat:u*9,bands:[u,.5,1-u],build:u,since:u,stage,strength:1},cells))assert(Number.isInteger(v)&&v>=0&&v<=16);
}
const NAMES={'novation-launchpad-pro-mk1':'Launchpad Pro Standalone Port','novation-launchkey-mini-mk3':'Launchkey Mini MK3 DAW Port','novation-launchkey-mk3':'Launchkey MK3 DAW','novation-launchkey-mk2':'Launchkey MK2 25 InControl','ableton-push':'Ableton Push User Port','ableton-push-2':'Ableton Push 2 User Port'};
const NOTES={legacy:[112,113,114,115,116,117,118,119],grid:[11,12,13,14,15,16,17,18],apc:[0,1,2,3,4,5,6,7],push:[36,37,38,39,40,41,42,43],any:[9,10,11,12,25,26,27,28]};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function game(p,extra={},lanes=8){
  const c=p.commands,dev=DB.devices.find(d=>d.id===p.device_id),pads=c.layout==='list'?(dev.start_pads?.notes||c.notes).slice(0,8):NOTES[c.layout],sent=[],port={id:'p0',name:NAMES[p.device_id]||dev.port_names?.[0]||dev.model,state:'connected',send:b=>sent.push([...b])};
  const el=()=>({append(){},appendChild(x){return x},setAttribute(){},style:{}}),clock={t:5000},w={console,setTimeout,clearTimeout,addEventListener(){},document:{getElementById:el,createElement:el},navigator:{requestMIDIAccess:async()=>({inputs:new Map([['p0',port]]),outputs:new Map([['p0',port]])})},performance:{now:()=>clock.t}};
  w.window=w;vm.createContext(w);for(const f of ['devices-data.js','pad-show.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),w);const S={devId:p.device_id,led:true,ledPortManual:true,ledOut:'p0',lang:'en',...extra};
  w.mbDevices.init({S,saveS(){},scan(){},laneCount:()=>lanes,padKey:i=>'1:'+pads[i]});w.mbDevices.refresh();return {w,S,sent,clock,pads:pads.slice(0,lanes),c}}
const plain=c=>!c.encoder; // a simple note message: easy to read back
(async()=>{let shown=0;const none=[];
  for(const p of on){const g=game(p),{c,sent,clock}=g;await wait(5);assert(g.w.mbLed.active(),p.device_id+' active');const dark=new Map();
    const read=()=>{for(const m of sent.splice(0))if(plain(c)&&m.length===3&&m[0]<0xF0)dark.set(m[1],m[2])};read();const idle=new Map(dark);
    const play=(state,n=30,each)=>{for(let i=0;i<n;i++){clock.t+=100;const a=sent.length;g.w.mbLed.show({beat:i*.2,bands:[.9,.7,.8],look:i>>3,stage:'neon',since:99,build:0,...state,u:i/n});each?.(sent.length-a)}};
    // While playing: lanes keep their glow, at most ten messages every tenth of a second, and a hit goes out at once.
    play({kind:'play'},40,n=>assert(n<=10,p.device_id+' messages '+n));if(sent.length)shown++;else none.push(p.device_id);if(plain(c))assert(!sent.some(m=>m.length===3&&g.pads.includes(m[1])),p.device_id+' lanes are left alone');read();
    g.w.mbLed.hit(2);assert(sent.length>=1&&(!plain(c)||sent[0][1]===g.pads[2]&&sent[0][2]===c.hit),p.device_id+' hit at once');read();
    const same=sent.length;clock.t+=10;assert.equal(g.w.mbLed.show({kind:'play',beat:1}),0,'not more often than ten times a second');assert.equal(sent.length,same);
    // Intro and the end may use the lanes; afterwards everything is as it was.
    play({kind:'intro'});play({kind:'count',n:3},5);play({kind:'play'},10);play({kind:'win'});read();await wait(130);clock.t+=100;g.w.mbLed.show(null);read();
    if(plain(c)){for(const [n,v] of dark)assert.equal(v,idle.get(n)??c.off,p.device_id+' pad '+n+' as before')}
    sent.length=0;g.S.padShow=0;clock.t+=200;play({kind:'play'},10);assert.equal(sent.length,0,'off is off');
    g.S.padShow=2;play({kind:'play'},10,n=>assert(n<=20));sent.length=0;g.w.mbLed.clear();read();
  }
  assert.deepEqual(none,['akai-lpd8-mk2','arturia-minilab-3','novation-launch-control','novation-launch-control-xl'],'only devices whose pads are all lanes, or whose places are not known, stay without one');
  { // Dark after clear, also in the middle of a show.
    const p=on.find(p=>p.device_id==='novation-launchpad-x'),g=game(p),st=new Map();await wait(5);for(let i=0;i<20;i++){g.clock.t+=100;g.w.mbLed.show({kind:'play',beat:i*.3,bands:[1,1,1],since:99})}
    g.w.mbLed.clear();for(const m of g.sent)if(m[0]===144)st.set(m[1],m[2]);assert(st.size>20&&[...st.values()].every(v=>v===0),'all pads dark');
    for(let i=0;i<20;i++){g.clock.t+=100;g.w.mbLed.show({kind:'play',beat:i*.3,bands:[1,1,1],since:99})}assert(g.sent.filter(m=>m[0]===144&&m[2]).length>40,'and the show comes back')}
  { // Versus: each player's own ending, then the lights are given back.
    const p=on.find(p=>p.device_id==='akai-apc-mini-mk2'),sent=[],el=()=>({append(){},appendChild(x){return x},setAttribute(){},style:{}}),ports=['d1','d2'].map(id=>({id,name:'APC mini mk2',state:'connected',send:b=>sent.push([id,...b])}));
    const w={console,setTimeout,clearTimeout,performance,addEventListener(){},document:{getElementById:el,createElement:el},navigator:{requestMIDIAccess:async()=>({inputs:new Map(ports.map(x=>[x.id,x])),outputs:new Map(ports.map(x=>[x.id,x]))})}};w.window=w;vm.createContext(w);
    for(const f of ['devices-data.js','pad-show.js','devices.js'])vm.runInContext(fs.readFileSync(www+f,'utf8'),w);w.mbDevices.init({S:{devId:p.device_id,led:false,lang:'en'},saveS(){},scan(){},laneCount:()=>4,padKey:()=>null});
    await w.mbLed.vsStart(ports.map(x=>({mode:'midi',led:true,maps:{midi:[0,1,2,3].map(n=>({device:x.id,note:'1:'+n}))}})));assert.equal(sent.length,8);sent.length=0;w.mbLed.vsWinner(0);await wait(1200);
    const colours=id=>new Set(sent.filter(m=>m[0]===id&&m[3]).map(m=>m[3]));assert(colours('d1').has(p.commands.colors[7]),'the winner in green');assert(!colours('d2').has(p.commands.colors[7])&&colours('d2').size,'the other player has another ending');
    await wait(2000);const last=new Map(sent.map(m=>[m[0]+m[2],m[3]]));assert([...last.values()].every(v=>v===0),'dark afterwards');const n=sent.length;await wait(250);assert.equal(sent.length,n);
    await w.mbLed.vsStart(ports.map(x=>({mode:'midi',led:true,maps:{midi:[0,1,2,3].map(n=>({device:x.id,note:'1:'+n}))}})));w.mbLed.vsWinner(-1);w.mbLed.vsStop();const k=sent.length;await wait(250);assert.equal(sent.length,k,'a new round stops the celebration')}
  console.log('PASS pad show: '+on.length+' profiles, '+shown+' with room for a show, lanes untouched while playing')})().catch(e=>{console.error(e);process.exit(1)});
