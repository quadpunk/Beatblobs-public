// Shared helpers for the Ultra browser tools: static server, software-WebGL Chromium and a ready game page.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../app/src/main/assets/www');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2'};
async function open(){
  const server=http.createServer((q,s)=>{const n=new URL(q.url,'http://x').pathname,f=path.resolve(root,'.'+(n==='/'?'/index.html':n));
    if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);s.end();return}
    s.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s)});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const system='/opt/pw-browsers/chromium',exe=process.env.BB_CHROMIUM||(fs.existsSync(system)&&fs.statSync(system).isFile()?system:undefined);
  const browser=await chromium.launch({executablePath:exe,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  return {browser,url:'http://127.0.0.1:'+server.address().port+'/',close:async()=>{await browser.close();server.close()}};
}
async function page(app,settings={},context={viewport:{width:960,height:540}}){
  const ctx=await app.browser.newContext({locale:'en-US',serviceWorkers:'block',...context});
  await ctx.addInitScript(p=>{if(!localStorage.getItem('bb_settings')){localStorage.setItem('bb_settings',JSON.stringify(p));localStorage.setItem('bb_profile',JSON.stringify({nick:'Demo'}))}},
    {lang:'en',input:'virtual',graphics:'high',ultra:true,theme:'adult',adultStyle:'neon',env:'club',cameraMode:'1',lanes:4,diff:'medium',...settings});
  await ctx.route('https://lrclib.net/**',r=>r.fulfill({json:[]})); // tests never ask the real service; a later route takes over
  const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(/Menu render|graphics disabled|assets unavailable|THREE\.WebGL|Graphic cleanup|renderer unavailable/i.test(m.text()))errors.push(m.text().slice(0,900))});
  await p.goto(app.url,{waitUntil:'domcontentloaded'});await p.locator('#start.on #stVirt').waitFor();
  return {ctx,p,errors,status:()=>p.evaluate(()=>window.__bb.graphicsStatus())};
}
async function play(p,fromStart=true){
  if(fromStart)await p.locator('#stVirt').click();await p.locator('#menu.on #bDemo').click();await p.locator('#demo.on [data-demo="short"]').click();await p.locator('#song.on #bSongGo').waitFor();
  await p.locator('#song-tab-play').click();await p.locator('#songModeSeg [data-m="0"]').click();await p.locator('#bSongGo').click();
  await p.waitForFunction(()=>window.__bb.game.on&&window.__bb.game.mode==='game'&&window.__bb.game.lastSt>.5);
}
module.exports={open,page,play};
