#!/usr/bin/env node
// Screenshots and scene-cost numbers from the real game, for before/after comparison.
//   node tools/capture-ultra.cjs --out DIR [--profiles high,ultra] [--styles neon,ibiza,metal,club,beach,studio,space]
//        [--views desktop,portrait,landscape,tablet,tv] [--cams 1,2,3,4,5] [--screens game,menu,start] [--jobs 2] [--level N] [--lanes 8]
// Writes <profile>-<style>-<screen>-<view>-cam<N>.png and stats.json. Frame times here come from software WebGL:
// use them only to compare effects with each other, never as physical GPU performance.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]};
const list=(k,d)=>arg(k,d).split(',').filter(Boolean);
const root=path.resolve(__dirname,'../app/src/main/assets/www'),out=path.resolve(arg('out','ultra-capture'));
const views={desktop:[1280,720],portrait:[390,844],landscape:[844,390],tablet:[1024,768],tv:[1920,1080]};
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((q,s)=>{const n=new URL(q.url,'http://x').pathname,f=path.resolve(root,'.'+(n==='/'?'/index.html':n));
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);s.end();return}
  s.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s)});
const stats=[];let failed=0;
async function one(browser,url,job){
  const {profile,style,screen,view,cams}=job,[width,height]=views[view],kids=!['neon','ibiza','metal'].includes(style);
  const ctx=await browser.newContext({viewport:{width,height},locale:'en-US',serviceWorkers:'block',reducedMotion:'no-preference',hasTouch:['portrait','landscape','tablet'].includes(view),isMobile:['portrait','landscape','tablet'].includes(view)});
  await ctx.addInitScript(p=>{localStorage.setItem('bb_settings',JSON.stringify(p));localStorage.setItem('bb_profile',JSON.stringify({nick:'Demo'}))},
    {lang:'en',input:'virtual',graphics:profile==='low'?'low':'high',ultra:profile==='ultra',theme:kids?'kids':'adult',adultStyle:kids?'neon':style,env:kids?style:'club',cameraMode:cams[0],resolution:'standard',lanes:Number(arg('lanes','4')),diff:'medium'});
  const page=await ctx.newPage(),errors=[];page.setDefaultTimeout(90000);
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{const t=m.text();if(/Menu render|High graphics disabled|Ultra .*(disabled|unavailable)|assets unavailable|THREE\.WebGL|Graphic cleanup|renderer unavailable/i.test(t))errors.push(t.slice(0,1500))});
  const shot=async c=>{const name=[profile,style,screen,view,'cam'+c].join('-');await page.screenshot({path:path.join(out,name+'.png')});
    const s=await page.evaluate(()=>{const g=window.__bb.graphicsStatus(),i=window.__bb.R.info;return {status:g,render:window.__bb.renderStats?.(),memory:{...i.memory},programs:i.programs?.length}});
    stats.push({name,...s});console.log('captured',name)};
  try{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('#start.on #stVirt').waitFor();
    if(profile!=='low')await page.waitForFunction(k=>k?window.__bb.graphicsStatus().kidsMenu:window.__bb.graphicsStatus().menuHigh,kids);
    if(profile==='ultra'&&!kids)await page.waitForFunction(()=>window.__bb.graphicsStatus().ultra?.active);
    const level=arg('level',null);if(level!==null)await page.evaluate(n=>window.__bb.setUltraLevel?.(n),Number(level));
    if(screen==='start'){await page.waitForTimeout(1500);await shot(cams[0]);}
    else{
      await page.locator('#stVirt').click();await page.locator('#menu.on #bDemo').waitFor();
      if(screen==='menu'){for(const c of cams){await page.evaluate(c=>{window.__bb.S.cameraMode=c},c);await page.waitForTimeout(1800);await shot(c)}}
      else{
        await page.locator('#bDemo').click();await page.locator('#demo.on [data-demo="short"]').click();await page.locator('#song.on #bSongGo').waitFor();
        await page.locator('#song-tab-play').click();await page.locator('#songModeSeg [data-m="0"]').click();await page.locator('#bSongGo').click();
        await page.waitForFunction(()=>window.__bb.game.on&&window.__bb.game.mode==='game'&&window.__bb.game.lastSt>2.5);
        for(const c of cams){await page.evaluate(c=>{window.__bb.S.cameraMode=c},c);await page.waitForTimeout(1500);await shot(c)}
      }
    }
  }catch(e){errors.push(String(e).slice(0,600));await page.screenshot({path:path.join(out,'FAILED-'+[profile,style,screen,view].join('-')+'.png')}).catch(()=>{})}
  finally{if(errors.length){failed++;console.error('ERRORS',profile,style,screen,view,errors.slice(0,4))}await ctx.close()}
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.BB_CHROMIUM||undefined,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const jobs=[];for(const profile of list('profiles','high'))for(const style of list('styles','neon'))for(const screen of list('screens','game'))for(const view of list('views','desktop')){
    const kids=!['neon','ibiza','metal'].includes(style),cams=kids?['1']:list('cams','1').filter(c=>screen==='game'||c!=='5');jobs.push({profile,style,screen,view,cams})}
  const url='http://127.0.0.1:'+server.address().port+'/';
  await Promise.all(Array.from({length:Number(arg('jobs','2'))},async()=>{while(jobs.length)await one(browser,url,jobs.shift())}));
  fs.writeFileSync(path.join(out,'stats.json'),JSON.stringify(stats.sort((a,b)=>a.name.localeCompare(b.name)),null,1));
  await browser.close();server.close();process.exitCode=failed?1:0;
})().catch(e=>{console.error(e);process.exit(1)});
