#!/usr/bin/env node
// One contact sheet per view with the menu screens of the real game, for checking the menu design and that nothing overflows.
//   node tools/capture-menus.cjs OUT_DIR [style] [desktop,portrait,landscape,tablet,tv] [lang] [ultra|high|low|kids|kids-low]   (SCREENS=start,menu for a few only)
'use strict';
const fs=require('node:fs'),path=require('node:path'),{open,page}=require('./ultra-page.cjs');
const [,,out='menu-capture',style='neon',list='desktop,portrait',lang='en',profile='ultra']=process.argv;
const views={desktop:[1280,720],portrait:[390,844],landscape:[844,390],small:[360,640],tablet:[1024,768],tv:[1920,1080]};
const ONLY=process.env.SCREENS?.split(','),SCREENS=['start','menu','demo','les','lib','song','stats','achievements','set','extra','pause','res'].filter(x=>!ONLY||ONLY.includes(x));
async function shoot(app,view){
  const [width,height]=views[view],touch=!['desktop','tv'].includes(view);let failed=0;
  const {ctx,p,errors}=await page(app,{adultStyle:style,lang,ultra:/^(ultra|kids)$/.test(profile),graphics:/low/.test(profile)?'low':'high',theme:/kids/.test(profile)?'kids':'adult'},{viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  if(!/low/.test(profile))await p.waitForFunction(k=>{const g=window.__bb.graphicsStatus();return k==='high'?g.menuHigh:k==='kids'?g.kidsMenu||g.ultra.active:g.ultra.active},profile);await p.waitForTimeout(600);
  const dir=path.join(out,[style,view,lang,profile].join('-'));fs.mkdirSync(dir,{recursive:true});
  await p.evaluate(()=>{document.getElementById('bDemo').click()});await p.locator('#demo.on [data-demo="short"]').click();await p.locator('#song.on #bSongGo').waitFor();
  for(const id of SCREENS){
    // Same handlers as the real buttons where a screen needs data; otherwise only the switch of screen.
    await p.evaluate(id=>{const b={stats:'bStats',achievements:'bAchievements',set:'bSet',les:'bLes',lib:'bFile'}[id];if(b)document.getElementById(b).click();else show(id);if(id==='set')document.getElementById('set-tab-style').click()},id);await p.waitForTimeout(450);
    // Cut text and controls outside the screen, except in areas made for scrolling.
    const bad=await p.evaluate(id=>{const r=[],W=innerWidth,H=innerHeight;for(const e of document.querySelectorAll('#'+id+' button,#'+id+' select,#'+id+' h1,#'+id+' h2')){const b=e.getBoundingClientRect();if(!b.width||!b.height)continue;let s=e.parentElement,scroll=false;while(s&&s.id!==id){const o=getComputedStyle(s);if(/auto|scroll/.test(o.overflowY+o.overflowX))scroll=true;s=s.parentElement}
      const t=(e.id||e.textContent).trim().slice(0,24);if(!scroll&&(b.left<-1||b.right>W+1||b.top<-1||b.bottom>H+1))r.push('outside '+t);if(e.tagName!=='SELECT'&&e.scrollWidth>e.clientWidth+2)r.push('cut '+t)}return r},id);
    if(bad.length){failed++;console.log(view,id,bad.slice(0,6).join(', '))}
    await p.screenshot({path:path.join(dir,id+'.png')});
  }
  if(errors.length)console.log(view,errors.slice(0,3));await ctx.close();return failed;
}
(async()=>{const app=await open();try{let failed=0;for(const v of list.split(','))failed+=await shoot(app,v);console.log('captured',style,list,'screens with layout faults:',failed)}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
