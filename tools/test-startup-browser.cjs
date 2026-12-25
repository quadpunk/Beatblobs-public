#!/usr/bin/env node
// Run the entire shipped HTML in its real script order and a real WebGL renderer.
// Requires Playwright; CI uses its pinned Chromium build. For a system browser:
// BB_CHROMIUM=/usr/bin/chromium node tools/test-startup-browser.cjs
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=process.env.BB_TEST_ROOT?path.resolve(process.env.BB_TEST_ROOT):path.resolve(__dirname,'../app/src/main/assets/www');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BB_CHROMIUM||undefined,headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  const context=await browser.newContext({viewport:{width:960,height:600},locale:'en-US',serviceWorkers:'block',reducedMotion:'reduce'});
  await context.addInitScript(()=>{Object.defineProperty(navigator,'deviceMemory',{value:4,configurable:true});Object.defineProperty(navigator,'hardwareConcurrency',{value:4,configurable:true})});
  const page=await context.newPage(),errors=[];let devicePrompts=0;
  page.on('dialog',async d=>{devicePrompts++;await d.dismiss()});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{const t=m.text();if(/Menu render|High graphics disabled|Optional high graphics assets unavailable|THREE\.WebGLProgram:|Graphic cleanup/i.test(t))errors.push(t)});
  const url='http://127.0.0.1:'+server.address().port+'/';
  let finishDownload;const downloadGate=new Promise(r=>finishDownload=r);
  await page.route('**/graphics/quaternius-data.js*',async route=>{await downloadGate;await route.continue()},{times:1});
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  async function checkPickerLayout(selector){
    for(const viewport of [{width:360,height:640},{width:640,height:360}]){
      await page.setViewportSize(viewport);await page.waitForTimeout(350);
      const rect=await page.locator(selector).boundingBox();
      assert(rect&&rect.x>=-1&&rect.y>=-1&&rect.x+rect.width<=viewport.width+1&&rect.y+rect.height<=viewport.height+1,'graphics picker fits '+JSON.stringify(viewport)+' '+JSON.stringify(rect));
      for(const b of await page.locator(selector+' [data-graphics]').all()){
        assert(await b.isVisible());assert(await b.isEnabled());
      }
    }
    await page.setViewportSize({width:960,height:600});await page.waitForTimeout(350);
  }
  async function checkCameraLayout(selector){
    for(const viewport of [{width:360,height:640},{width:640,height:360},{width:960,height:600},{width:1280,height:800}]){
      await page.setViewportSize(viewport);await page.waitForTimeout(350);
      const picker=page.locator(selector+' select');assert(await picker.isVisible());assert(await picker.isEnabled());
      assert.equal(await picker.locator('option').count(),selector==='#cameraModeB'?6:5);
      const r=await picker.boundingBox();assert(r&&r.x>=-1&&r.y>=-1&&r.x+r.width<=viewport.width+1&&r.y+r.height<=viewport.height+1,'camera selector in viewport');
      if(selector==='#cameraModeB'){
        // Measure the exact two HUD layout states synchronously rather than
        // repeatedly switching live cameras during the short demo song.
        const layouts=await page.evaluate(()=>{
          const body=document.body,alt=body.classList.contains('bb-camera-alt');
          try{return [false,true].map(on=>{
            body.classList.toggle('bb-camera-alt',on);
            const pause=document.querySelector('#pauseB').getBoundingClientRect(),group=document.querySelector('#cameraModeB').getBoundingClientRect();
            return {right:pause.right,bottom:pause.bottom,groupTop:group.top};
          })}finally{body.classList.toggle('bb-camera-alt',alt)}
        });
        for(const layout of layouts){assert(layout.right>viewport.width-32,'pause stays at right edge');assert(layout.bottom<=layout.groupTop+2,'pause is above camera buttons');}
      }
    }
    await page.setViewportSize({width:960,height:600});await page.waitForTimeout(350);
  }
  await page.locator('#nick.on #nickInput').fill('StartupTest',{timeout:30000});
  const nickHigh=page.locator('#nickGraphicsChoice [data-graphics="high"]');
  const nickLow=page.locator('#nickGraphicsChoice [data-graphics="low"]');
  assert.equal(await nickLow.getAttribute('aria-pressed'),'true');
  await checkPickerLayout('#nickGraphicsChoice');
  await page.locator('#nickLangB').click();
  assert.equal(await nickHigh.textContent(),'Detaljerad (3D)');
  assert.equal(await nickLow.textContent(),'Prestanda (2D)');
  assert.equal(await page.locator('#nickGraphicsChoice .graphicsChoiceLabel').textContent(),'Grafik');
  if(process.env.BB_NICK_SCREENSHOT)await page.screenshot({path:process.env.BB_NICK_SCREENSHOT});
  await page.locator('#nickLangB').click();
  assert.equal(await nickHigh.textContent(),'Detailed (3D)');
  // Simulated weak hardware must never prevent manual High selection.
  // New players automatically request High; no click is required.
  try{
    assert.equal(await page.evaluate(()=>window.__bb.graphicsStatus().requested),'high');
    assert(await page.locator('#graphicsLoading').isVisible(),'visible download progress');
    assert.equal(await nickHigh.getAttribute('aria-pressed'),'false','High not yet active');
    assert.equal(await nickHigh.getAttribute('aria-busy'),'true');
    assert.equal(await page.locator('#startGraphicsB').textContent(),'Loading graphics…');
  }finally{finishDownload()}
  await page.waitForFunction(()=>document.querySelector('#startGraphicsB').textContent==='Graphics: Detailed (3D)',null,{timeout:60000});
  assert.equal(await nickHigh.getAttribute('aria-pressed'),'true');
  assert(await page.locator('#graphicsLoading').isHidden());
  assert.equal(devicePrompts,0);
  await page.locator('#nickOkFirst').click();
  await page.locator('#start.on #stVirt').waitFor({timeout:30000});
  await page.waitForFunction(()=>window.__bb.graphicsStatus().menuHigh,null,{timeout:60000});
  assert.match(await page.locator('#start .profileDisplay').textContent(),/StartupTest/);
  await checkPickerLayout('#startGraphicsChoice');
  await checkCameraLayout('#cameraStartB');
  assert.equal(await page.locator('#cameraStartB option[value="5"], #cameraMenuB option[value="5"]').count(),0);

  assert.equal(await page.locator('#startGraphicsChoice [data-graphics="high"]').getAttribute('aria-pressed'),'true');
  await page.locator('#startLangB').click();
  assert.equal(await page.locator('#startGraphicsB').textContent(),'Grafik: Detaljerad (3D)');
  assert.equal(await page.locator('#themeSeg [data-t="adult"]').textContent(),'Vuxen');
  assert.equal(await page.locator('#themeSeg [data-t="kids"]').textContent(),'Barn');
  assert.equal(await page.locator('#themeSeg2 [data-t="adult"]').textContent(),'Vuxen');
  assert.equal(await page.locator('#themeSeg2 [data-t="kids"]').textContent(),'Barn');
  if(process.env.BB_START_SV_SCREENSHOT)await page.screenshot({path:process.env.BB_START_SV_SCREENSHOT});
  await page.locator('#startLangB').click();
  assert.equal(await page.locator('#themeSeg [data-t="adult"]').textContent(),'Adult');
  assert.equal(await page.locator('#themeSeg [data-t="kids"]').textContent(),'Kids');
  assert.equal(await page.locator('#startGraphicsB').textContent(),'Graphics: Detailed (3D)');
  for(const mode of ['2','3','4','A','1']){
    const b=page.locator("#cameraStartB select");await b.selectOption(mode);
    assert.equal(await b.inputValue(),mode);
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(1400);
  assert.deepEqual(errors,[],'High start screen and WebGL shaders');
  if(process.env.BB_SCREENSHOT)await page.screenshot({path:process.env.BB_SCREENSHOT});
  await page.locator('#startGraphicsChoice [data-graphics="low"]').click();
  await page.waitForFunction(()=>document.querySelector('#startGraphicsB').textContent==='Graphics: Performance (2D)');
  assert(await page.locator('#cameraStartB').isHidden());
  // Kids starts with original blob models but can use the separate High look.
  await page.locator('#themeSeg [data-t="kids"]').click();
  await page.locator('#startGraphicsB').click();
  await page.waitForFunction(()=>window.__bb.graphicsStatus().kidsMenu,null,{timeout:30000});
  if(process.env.BB_KIDS_SCREENSHOT)await page.screenshot({path:process.env.BB_KIDS_SCREENSHOT});
  assert.deepEqual(errors,[],'Kids High WebGL shaders');
  await page.locator('#startGraphicsB').click();
  await page.waitForFunction(()=>!window.__bb.graphicsStatus().kidsMenu);
  await page.locator('#themeSeg [data-t="adult"]').click();
  if(process.env.BB_LOW_SCREENSHOT)await page.screenshot({path:process.env.BB_LOW_SCREENSHOT});
  const audioDurations=await page.evaluate(async()=>{const ctx=new AudioContext(),dur=[];try{for(const key of ['load-cheering','load-clapping','fail-boo','fail-clapping','fail-disapproval','success-applause','success-claps','menu-ambience']){const r=await fetch('music/crowd/'+key+'.mp3');dur.push((await ctx.decodeAudioData(await r.arrayBuffer())).duration)}return dur}finally{await ctx.close()}});
  assert(audioDurations.every(d=>d>3)&&audioDurations[7]>25,'all 8 CC0 clips decode');
  assert(await page.evaluate(()=>{try{bbValidatePrefs({future_setting:{value:1},bb_settings:{}});try{bbValidatePrefs({bb_settings:'invalid'});return false}catch(e){return true}}catch(e){return false}}),'unknown backup preferences tolerated, invalid known rejected');
  // Start screen controls are actually bound by the main script.
  await page.locator('#startGraphicsB').click();
  await page.waitForFunction(()=>document.querySelector('#startGraphicsB').textContent==='Graphics: Detailed (3D)',null,{timeout:60000});
  await page.locator('#startGraphicsB').click();
  await page.waitForFunction(()=>document.querySelector('#startGraphicsB').textContent==='Graphics: Performance (2D)');
  assert(await page.locator('#cameraStartB').isHidden());
  await page.locator('#stVirt').click();
  await page.locator('#menu.on #bDemo').waitFor({timeout:30000});
  assert.match(await page.locator('#menu .profileDisplay').first().textContent(),/StartupTest/);
  await page.locator('#bDemo').click();
  await page.locator('#demo.on [data-demo="short"]').waitFor({timeout:30000});
  await page.locator('#bDemoBack').click();
  await page.locator('#menu.on').waitFor({timeout:30000});
  await page.locator('#langB').click();
  assert.equal(await page.locator('#graphicsB').textContent(),'Grafik: Prestanda (2D)');
  await page.locator('#langB').click();
  await page.locator('#graphicsB').click();
  await page.waitForFunction(()=>document.querySelector('#graphicsB').textContent==='Graphics: Detailed (3D)',null,{timeout:60000});
  await page.waitForTimeout(1000);
  // Check real DOM wrapping and safe title clearance on mobile and desktop,
  // both when the camera dropdown is visible and when it is hidden.
  async function checkMainMenuLayout(graphics,language){
    for(const viewport of [{width:390,height:844},{width:360,height:640},{width:1280,height:720}]){
      await page.setViewportSize(viewport);await page.waitForTimeout(500);
      const rects=await page.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}};return {nav:rect('#menuNav'),logo:rect('#logo'),panel:rect('#menu .mbox'),back:rect('#bStartBack')}});
      const details=JSON.stringify({viewport,graphics,language,...rects});
      const overlap=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
      assert(!overlap(rects.nav,rects.logo),'menu title must not be covered by camera navigation '+details);
      assert(!overlap(rects.logo,rects.panel),'menu panel must not cover the title '+details);
      assert(!overlap(rects.nav,rects.panel),'menu panel must not cover the navigation '+details);
      assert(!overlap(rects.back,rects.panel),'menu panel must not cover Back '+details);
      for(const [name,r] of Object.entries(rects))assert(r.left>=-1&&r.top>=-1&&r.right<=viewport.width+1&&r.bottom<=viewport.height+1,name+' must fit the viewport '+details);
      if(viewport.width<viewport.height){
        assert(rects.nav.bottom<=rects.logo.top+1,'portrait navigation above title '+details);
        assert(rects.logo.bottom<=rects.panel.top+1,'portrait title above panel '+details);
        const overflow=await page.locator('#menu .mbox').evaluate(el=>({scroll:el.scrollHeight>el.clientHeight+1,mode:getComputedStyle(el).overflowY}));
        assert(!overflow.scroll||['auto','scroll'].includes(overflow.mode),'short portrait menu content must remain accessible '+details);
      }
    }
  }
  await checkMainMenuLayout('high','en');
  await page.locator('#langB').click();
  await checkMainMenuLayout('high','sv');
  await page.locator('#graphicsB').click();
  await page.waitForFunction(()=>document.querySelector('#graphicsB').textContent==='Grafik: Prestanda (2D)');
  await checkMainMenuLayout('low','sv');
  await page.locator('#langB').click();
  await checkMainMenuLayout('low','en');
  await page.locator('#graphicsB').click();
  await page.waitForFunction(()=>document.querySelector('#graphicsB').textContent==='Graphics: Detailed (3D)',null,{timeout:60000});
  await page.setViewportSize({width:960,height:600});await page.waitForTimeout(350);
  if(process.env.BB_MENU_SCREENSHOT)await page.screenshot({path:process.env.BB_MENU_SCREENSHOT});
  await page.locator('#bSet').click();
  await page.locator('#set-tab-style').click();
  const resolution=page.locator('#resolutionSel');
  assert.equal(await resolution.inputValue(),'standard');
  await resolution.selectOption('economy');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('bb_settings')).resolution),'economy');
  await resolution.selectOption('standard');
  await page.locator('#set-tab-info').click();
  assert(await page.locator('#bNickSet').isVisible());assert(await page.locator('#bBackupSet').isVisible());
  await page.locator('#bSetBack').click();
  // Exercise moving High meshes too (the initial startup/layout pass uses reduced motion).
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('#bDemo').click();
  await page.locator('#demo.on [data-demo="short"]').click();
  // loadDemo() renders audio and loadSong() awaits drum analysis before
  // showing the song screen. Do not equate clicking with finishing analysis.
  const playButton=page.locator('#song.on .songPrimary #bSongGo');
  try{await playButton.waitFor({state:'visible',timeout:120000})}
  catch(e){const state=await page.evaluate(()=>({screen:document.querySelector('.scr.on')?.id,loading:document.querySelector('#loadS')?.textContent,demoError:document.querySelector('#demoMsg')?.textContent}));throw Error('Short Demo did not reach Play: '+JSON.stringify(state)+'; '+errors.join('; '),{cause:e})}
  assert(await playButton.isVisible());
  await playButton.click({timeout:60000});
  await page.locator('#hud.on #pauseB').waitFor({timeout:90000});
  await page.waitForTimeout(1400);
  assert.deepEqual(errors,[],'High gameplay and shader errors');
  await checkCameraLayout('#cameraModeB');
  // Actual WebGL: the cached High venue must be active, not silently on the
  // fallback path. The default framebuffer remains the lane's output.
  assert(await page.evaluate(()=>window.__bb.graphicsStatus().split&&window.__bb.graphicsStatus().targetDefault),'split graphics pipeline');

  if(process.env.BB_GAME_SCREENSHOT)await page.screenshot({path:process.env.BB_GAME_SCREENSHOT});
  for(const mode of ['2','3','4','5','A','1']){
    const b=page.locator("#cameraModeB select");await b.selectOption(mode);
    assert.equal(await b.inputValue(),mode);
  }
  assert.deepEqual(errors,[],'alternate gameplay cameras');
  await page.locator('#cameraModeB select').selectOption('5');

  await page.locator('#pauseB').click();
  await page.locator('#pause.on').waitFor({timeout:30000});
  const pausePosition=await page.evaluate(()=>window.__bb.game.pauseSt);
  await page.locator('#pauseSoundB').click();
  assert(await page.locator('#pauseInput').isVisible());
  await page.locator('#pausePlus').click();
  assert.equal(await page.evaluate(()=>window.__bb.game.pauseSt),pausePosition);
  await page.locator('#pauseSoundB').click();
  await page.locator('#bEndNow').click();
  await page.locator('#res.on .profileDisplay').waitFor({timeout:30000});
  assert.match(await page.locator('#res .profileDisplay').textContent(),/StartupTest/);
  // A reload with persisted preferences must start again, too.
  await page.reload({waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>typeof document.querySelector('#startGraphicsB').onclick==='function');
  assert.match(await page.evaluate(()=>localStorage.getItem('bb_profile')),/StartupTest/);
  await page.waitForFunction(()=>document.querySelector('#startGraphicsChoice [data-graphics="high"]').getAttribute('aria-pressed')==='true');
  assert.equal(await page.locator('#cameraStartB select').inputValue(),'1');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('bb_settings')).cameraMode),'5');
  assert.equal(devicePrompts,0,'no automatic graphics prompts even on simulated weak hardware');
  assert.deepEqual(errors,[],'main script / browser-render errors');
  console.log('PASS: full index.html startup, actual browser/WebGL, nickname, High/Low, menu, Short Demo, pause and reload');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
