#!/usr/bin/env node
// README capture, using the shipped game HTML and genuine WebGL canvas.
// Run only in a disposable Playwright context, never against a player's profile.
'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const project=path.resolve(__dirname,'..'),root=path.join(project,'app/src/main/assets/www');
const output=path.resolve(process.env.BB_README_OUTPUT||path.join(project,'readme-capture'));
const imgs=path.join(output,'docs/images');
const version=JSON.parse(fs.readFileSync(path.join(project,'version.json'),'utf8')).name;
const startMarker='<!-- README-SCREENSHOTS:START -->',endMarker='<!-- README-SCREENSHOTS:END -->';
function screenshotBounds(readme){
 const a=readme.indexOf(startMarker),b=readme.indexOf(endMarker);
 assert(a>=0&&b>a+startMarker.length&&readme.lastIndexOf(startMarker)===a&&readme.lastIndexOf(endMarker)===b,'README screenshot markers missing, duplicated or out of order');
 return [a+startMarker.length,b];
}
screenshotBounds(fs.readFileSync(path.join(project,'README.md'),'utf8'));
if(fs.existsSync(output)&&!process.argv.includes('--finish'))throw Error('Choose a new, empty BB_README_OUTPUT path: '+output);
fs.mkdirSync(imgs,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://127.0.0.1').pathname;
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
});
// --only a,b captures just those pictures (several can run side by side); --finish then writes the README. Without either: everything.
const arg=n=>{const i=process.argv.indexOf(n);return i<0?null:process.argv[i+1]||''},only=arg('--only')?.split(','),finishOnly=process.argv.includes('--finish');
const desk={width:1120,height:700},portrait={width:390,height:844},landscape={width:844,height:390};
let browser,url;
async function context(prefs={},viewport=desk){
 const ctx=await browser.newContext({viewport,locale:'en-US',serviceWorkers:'block',reducedMotion:'reduce'});
 await ctx.addInitScript(p=>localStorage.setItem('bb_settings',JSON.stringify({lang:'en',input:'virtual',graphics:'high',theme:'adult',adultStyle:'neon',env:'club',cameraMode:'1',resolution:'standard',lanes:4,diff:'medium',...p})),prefs);
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{const t=m.text();if(/Menu render|High graphics disabled|Optional high graphics assets unavailable|THREE\.WebGLProgram:|Graphic cleanup/i.test(t))errors.push(t)});
 page.setDefaultTimeout(60000);
 return {ctx,page,errors};
}
async function shot(page,name){
 await page.evaluate(()=>document.fonts.ready);
 // Let the real rendering loop settle after UI transitions or viewport changes.
 await page.waitForTimeout(600);
 await page.screenshot({path:path.join(imgs,name+'.png'),timeout:60000});
 console.log('Captured '+name);
}
async function openGame(page,prefs){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('#nick.on #nickInput').fill('Demo');
 assert.equal(await page.title(),'MIDI-Beat');
 await page.locator('#nickOkFirst').click();
 await page.locator('#start.on #stVirt').waitFor();
 const high=prefs.graphics==='high';
 await page.waitForFunction(high=>document.querySelector('#startGraphicsB')?.getAttribute('aria-pressed')===String(high),high,{timeout:90000});
 if(high)await page.waitForFunction(kids=>kids?window.__bb.graphicsStatus().kidsMenu:window.__bb.graphicsStatus().menuHigh,prefs.theme==='kids',{timeout:90000});
 assert.equal(await page.locator('#startLogo').textContent(),'MIDI-Beat');
}
async function demoSong(page){
 await page.locator('#menu.on #bDemo').click();
 await page.locator('#demo.on [data-demo="short"]').click();
 await page.locator('#song.on #bSongGo').waitFor({timeout:90000});
}
const scenes=[
 {theme:'adult',adultStyle:'neon',graphics:'high',gameImage:'high-neon-gameplay',menuImage:'high-neon-menu',start:true},
 {theme:'adult',adultStyle:'ibiza',graphics:'high',gameImage:'high-ibiza-gameplay',menuImage:'high-ibiza-menu'},
 {theme:'adult',adultStyle:'metal',graphics:'high',gameImage:'high-metal-gameplay',menuImage:'high-metal-menu'},
 {theme:'adult',adultStyle:'metal',graphics:'high',cameraMode:'4',gameImage:'metal-band'},
 {theme:'adult',adultStyle:'neon',graphics:'high',cameraMode:'4',gameImage:'neon-dj'},
 {theme:'adult',adultStyle:'ibiza',graphics:'high',cameraMode:'4',gameImage:'ibiza-dj'},
 {theme:'adult',adultStyle:'neon',graphics:'low',gameImage:'adult-gameplay'},
 {theme:'adult',adultStyle:'ibiza',graphics:'low',gameImage:'ibiza-gameplay'},
 {theme:'adult',adultStyle:'metal',graphics:'low',gameImage:'metal-gameplay'},
 {theme:'kids',env:'club',graphics:'high',gameImage:'kids-gameplay'},
 {theme:'kids',env:'studio',graphics:'high',gameImage:'kids-studio-gameplay'},
 {theme:'kids',env:'beach',graphics:'high',gameImage:'kids-beach-gameplay'},
 {theme:'kids',env:'space',graphics:'high',gameImage:'kids-space-gameplay'},
 {theme:'adult',adultStyle:'neon',graphics:'low',gameImage:'results',results:true},
 {theme:'adult',adultStyle:'neon',graphics:'high',gameImage:'chart-editor-desktop',editor:true}
];
// Plays along: one key press per note when it reaches the line, judged by the game like any other key press.
const playAlong=page=>page.evaluate(()=>{const keys=__bb.S.keyMaps[4].map(k=>k.code);setInterval(()=>{const g=__bb.game;if(!g.on||g.paused)return;const t=__bb.songTime();for(const n of g.notes)if(!n.st&&!n.bomb&&!n.__pressed&&n.t<=t+.004){n.__pressed=1;for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{code:keys[n.lane],key:'x',bubbles:true}))}},4)});
async function captureScene(scene){
 const {ctx,page,errors}=await context({...scene,input:'keyboard'});
 try{
  await openGame(page,scene);
  if(scene.start){
   await shot(page,'high-neon-start');
   await page.setViewportSize(portrait);await shot(page,'high-neon-start-portrait');await page.setViewportSize(desk);
  }
  await page.locator('#stVirt').click();await page.evaluate(()=>{__bb.S.input='keyboard';updateInputUI()});
  await page.locator('#menu.on #bDemo').waitFor();
  assert.equal(await page.locator('#logoTxt').textContent(),'MIDI-Beat');
  if(scene.menuImage)await shot(page,scene.menuImage);
  await demoSong(page);
  if(scene.editor){
   await page.locator('#song-tab-notes').click();
   await page.locator('#bChartEdit').click();
   await page.locator('#chartedit.on #ceGrid').waitFor();
   await shot(page,'chart-editor-desktop');
   await page.locator('#ceZoom').selectOption('16');
   await page.waitForTimeout(400);
   await page.locator('#ceGrid').screenshot({path:path.join(imgs,'chart-editor-time-ruler.png')});
   await page.locator('#ceZoom').selectOption('2');
   await page.setViewportSize(portrait);await shot(page,'chart-editor-mobile');
   await page.setViewportSize(landscape);await shot(page,'chart-editor-landscape');
   return;
  }
  await page.locator('#song-tab-play').click();
  await page.locator('#songModeSeg [data-m="0"]').click();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('#bSongGo').click();
  await page.locator('#hud.on #pauseB').waitFor({timeout:90000});await playAlong(page);
  if(scene.results){await page.locator('#res.on').waitFor({timeout:150000});await page.waitForTimeout(6000)}
  else{await page.waitForFunction(()=>window.__bb.game.on&&!window.__bb.game.paused&&window.__bb.game.lastSt>9&&window.__bb.game.lastSt<30,null,{timeout:90000});
   if(scene.graphics==='high')assert(await page.evaluate(()=>window.__bb.graphicsStatus().split),'Expected active High split renderer');
   // A computer without a graphics card lowers the quality until the picture is a blur. Hold the level a graphics card gets.
   if(scene.graphics==='high'&&scene.theme!=='kids'){await page.evaluate(()=>{setInterval(()=>window.__bb.setUltraLevel(1),200)});await page.waitForTimeout(2500)}}
  await shot(page,scene.gameImage);
  assert.deepEqual(errors,[],'Browser/rendering errors during '+scene.gameImage);
 }finally{await ctx.close()}
}
// The banner: the name beside a picture of the game itself.
async function captureBanner(){
 const {ctx,page}=await context({},{width:1600,height:600});
 try{
  const pic='data:image/png;base64,'+fs.readFileSync(path.join(imgs,'high-metal-gameplay.png')).toString('base64');
  await page.setContent(`<style>body{margin:0;background:#0b0d1c;width:1600px;height:600px;overflow:hidden;font-family:sans-serif;position:relative}img{position:absolute;right:0;top:-20px;width:1050px}
   .f{position:absolute;inset:0;background:linear-gradient(90deg,#0b0d1c 34%,#0b0d1ce0 40%,#0b0d1c00 58%)}h1{position:absolute;left:64px;top:150px;margin:0;width:640px}p{position:absolute;left:72px;top:462px;margin:0;font:34px sans-serif;color:#e8ecff;border-top:5px solid #55d6e8;padding-top:22px}</style>
   <img src="${pic}"><div class=f></div><h1>${require(path.join(root,'brand.js')).stack()}</h1><p>Your music. Your drums.</p>`);
  await shot(page,'banner');
 }finally{await ctx.close()}
}
async function captureStudio(){
 const {ctx,page,errors}=await context({}, {width:1440,height:900});
 try{
  await page.goto(url+'editor.html',{waitUntil:'domcontentloaded',timeout:60000});
  assert.equal(await page.title(),'MIDI-Beat · Chart Studio');
  await page.locator('#studioDemo').click();
  await page.waitForFunction(()=>document.querySelector('#ceSong').textContent.includes('Glory Days')&&!document.querySelector('#studioDemo').disabled,null,{timeout:90000});
  await shot(page,'chart-studio-desktop');
  assert.deepEqual(errors,[],'Chart Studio errors');
 }finally{await ctx.close()}
}
function finalize(){
 let readme=fs.readFileSync(path.join(project,'README.md'),'utf8');
 readme=readme.replace(/Some earlier screenshots below still show the previous[^\n]*?\.(?=\n)/,'The screenshots below were captured from the actual MIDI-Beat preview in Chromium with WebGL.');
 const [a,b]=screenshotBounds(readme);
 const img=(n,alt)=>'!['+alt+'](docs/images/'+n+'.png)';
 let section='\n\n### Adult — High (3D)\n\n| Neon | Ibiza | Metal |\n| :---: | :---: | :---: |\n';
 section+='| '+['neon','ibiza','metal'].map(n=>img('high-'+n+'-gameplay','High (3D) '+n+' gameplay')).join(' | ')+' |\n';
 section+='| '+[['neon-dj','Neon DJ from the near camera'],['ibiza-dj','Ibiza DJ from the near camera'],['metal-band','Metal band from the near camera']].map(n=>img(...n)).join(' | ')+' |\n';
 section+='| '+['neon','ibiza','metal'].map(n=>img('high-'+n+'-menu','High (3D) '+n+' menu')).join(' | ')+' |\n\n';
 section+='### Kids — High (3D)\n\n| Club | Studio |\n| :---: | :---: |\n| '+img('kids-gameplay','Kids club gameplay')+' | '+img('kids-studio-gameplay','Kids studio gameplay')+' |\n\n';
 section+='| Beach | Space |\n| :---: | :---: |\n| '+img('kids-beach-gameplay','Kids beach gameplay')+' | '+img('kids-space-gameplay','Kids space gameplay')+' |\n\n';
 section+='### Adult — Simplified (2D)\n\n| Neon | Ibiza | Metal |\n| :---: | :---: | :---: |\n| '+['adult-gameplay','ibiza-gameplay','metal-gameplay'].map(n=>img(n,'Simplified (2D) gameplay')).join(' | ')+' |\n\n';
 section+='### Menus\n\n| Start | Results | Phone |\n| :---: | :---: | :---: |\n| '+img('high-neon-start','Start screen')+' | '+img('results','Results')+' | '+img('high-neon-start-portrait','Start screen on a phone')+' |\n\n';
 readme=readme.slice(0,a)+section+readme.slice(b);
 readme=readme.replace('Overview of the note grid at 12.5 bars, with absolute 0:10, 0:20 and 0:30 time labels','Note grid shown at 16 bars with absolute time labels');
 readme=readme.replace('Chart editor on a phone in portrait and landscape, showing the touch-friendly layout','Chart editor on a phone in portrait');
 readme=readme.replace(/\*Editor previews \(v1\.1\.44\)[\s\S]*?for these images\.\*/,'![Chart editor on a phone in landscape](docs/images/chart-editor-landscape.png)\n\n*Actual in-game editor screenshots from the MIDI-Beat preview.*');
 if(!readme.includes('(docs/images/chart-studio-desktop.png)'))readme=readme.replace('## Chart Studio (desktop)\n','## Chart Studio (desktop)\n\n![MIDI-Beat Chart Studio with Glory Days loaded](docs/images/chart-studio-desktop.png)\n');
 // The artifact is self-contained: no broken relative image references.
 for(const m of readme.matchAll(/\]\((docs\/images\/[^)]+)\)/g))assert(fs.existsSync(path.join(output,m[1])),'Missing image '+m[1]);
 fs.writeFileSync(path.join(output,'README.md'),readme);
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port+'/';
 try{
  browser=await chromium.launch({executablePath:process.env.BB_CHROMIUM||undefined,headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  if(!finishOnly)for(const scene of scenes)if(!only||only.includes(scene.gameImage))await captureScene(scene);
  if(only?only.includes('chart-studio-desktop'):!finishOnly)await captureStudio();
  if(only)return console.log('Captured only '+only);
  await captureBanner();finalize();console.log('PASS: new README and all real screenshots in '+output);
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(err=>{console.error(err);process.exitCode=1});
