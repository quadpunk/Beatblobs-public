//   node tools/test-lan.cjs           the Android app's class on both sides
//   node tools/test-lan.cjs --rust    also the Windows program's: host, guest and both
// Versus on two devices: the app's network class over real sockets between two processes, and what lan.js lets in.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),net=require('node:net'),path=require('node:path'),{build,buildRust,peer}=require('./lan-peer.cjs'),L=require('../app/src/main/assets/www/lan.js');
const b64=s=>Buffer.from(s).toString('base64'),un=s=>Buffer.from(s,'base64').toString(),root=path.resolve(__dirname,'..'),later=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  // What comes from the other device
  const good={name:'Låt',dur:60,raw:[{t:1,f:[1,2],ai:{'1':.5}},{t:2}],weak:null,custom:null,customCharts:null,chartGrid:null,mine:false,seg:{a:0,b:60,rate:1,loops:1},demo:null,sizes:[1000],names:['a.mp3'],hash:'a'.repeat(64),rules:{extra:'normal',challenge:false,cmode:'arcade'}};
  assert.deepEqual(L.readSong(good,[]).raw,good.raw);assert.equal(L.readSong({...good,demo:'short',sizes:[]},['short']).demo,'short');
  for(const bad of [{dur:NaN},{dur:1e9},{raw:null},{raw:[{t:'1'}]},{raw:[{t:900}]},{name:''},{seg:{a:0,b:60,rate:9,loops:1}},{seg:{a:0,b:60,rate:1,loops:1e9}},{sizes:[]},{sizes:[1e9]},{sizes:[-1]},{sizes:Array(17).fill(1)},{hash:'x'},{demo:'nope'},{demo:'constructor'},{custom:[{t:1,ins:99}]},{customCharts:{easy:[{t:1}]}}])assert.equal(L.readSong({...good,...bad},['short']),null,JSON.stringify(bad));
  const odd=L.readSong(JSON.parse(JSON.stringify({...good,name:'A\u202eB\n<b>'}).replace('"chartGrid":null','"chartGrid":{"__proto__":{"x":1},"beat":0.5,"bad key":1}')),[]);assert.equal(odd.name,'AB<b>');assert.deepEqual(Object.keys(odd.chartGrid),['beat']);assert.equal(({}).x,undefined);
  assert.equal([...L.cleanName('😀'.repeat(60))].length,24);
  const c=L.clock();assert.equal(c.off,null);c.add(1000,51100,1200);c.add(2000,52010,2020);c.add(3000,53400,3500);assert.equal(c.off,50000);assert.equal(c.trip,20);
  // The page stays off the network and the socket class refuses addresses on the internet
  const act=fs.readFileSync(root+'/app/src/main/java/se/beatblobs/app/MainActivity.java','utf8');assert(act.includes('setBlockNetworkLoads(true)'));
  const out=build(),rust=process.argv.includes('--rust')?buildRust():null;
  for(const [hosts,guests] of rust?[[out,out],[rust,out],[out,rust],[rust,rust]]:[[out,out]]){
  const a=peer(hosts),b=peer(guests),d=peer(guests);try{
    for(const [ip,ok] of [['192.168.1.5',true],['10.0.0.2',true],['172.20.1.1',true],['169.254.3.3',true],['fd00::1',true],['fe80::1',true],['8.8.8.8',false],['2001:4860:4860::8888',false],['0.0.0.0',false],['224.0.0.251',false]]){const n=a.next('local');a.say('local',ip);assert.equal(await n,String(ok),ip)}
    let n=a.next('port');a.say('host');const port=await n;
    // Another program on the port is not a player
    const stranger=net.connect(+port,'127.0.0.1');stranger.on('error',()=>{});stranger.resume();await new Promise(r=>stranger.on('connect',r));stranger.write('GET / HTTP/1.1\r\n\r\n');await new Promise(r=>stranger.on('close',r));assert(!a.log.some(e=>e[0]==='open'));
    const [oa,ob]=[a.next('open'),b.next('open')];b.say('join',port);await oa;await ob;
    n=a.next('text');b.say('text',b64('hej åäö 😀'));assert.equal(un(await n),'hej åäö 😀');
    // One guest at a time
    n=d.next('error');d.say('join',port);await n;
    // Before the host says yes: no data and no long messages
    b.say('data',b64('early'));n=a.next('text');b.say('text',b64('still here'));await n;assert(!a.log.some(e=>e[0]==='data'));
    let ca=a.next('closed'),cb=b.next('closed');b.say('text',b64('x'.repeat(5000)));await ca;await cb;
    // The next guest gets in, and the first message to it is not lost
    const [o1,o2]=[a.next('open'),d.next('open')];d.say('join',port);await o1;await o2;n=d.next('text');a.say('text',b64('first'));assert.equal(un(await n),'first');
    a.say('accept');await later(100);const big='å'.repeat(700000);n=a.next('text');d.say('text',b64(big));assert.equal(un(await n),big);
    const bytes=require('node:crypto').randomBytes(192*1024);n=a.next('data');d.say('data',bytes.toString('base64'));assert(Buffer.from(await n,'base64').equals(bytes));
    // Quiet for longer than the pause between signs of life: still connected
    await later(4500);n=d.next('text');a.say('text',b64('late'));assert.equal(un(await n),'late');
    ca=a.next('closed');d.close();await ca;n=b.next('error');a.say('stop');await later(100);b.say('join',port);await n;
  }finally{a.close();b.close();d.close()}}
  fs.rmSync(out,{recursive:true,force:true});
  console.log('PASS two devices: received songs checked, clock, private addresses only, one guest, nothing before yes, data and reconnection over sockets'+(rust?', Android and Windows both ways':''));
})().catch(e=>{console.error(e);process.exit(1)});
