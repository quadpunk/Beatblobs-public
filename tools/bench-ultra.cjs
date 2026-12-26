#!/usr/bin/env node
// Relative cost of Detailed and each Ultra level at a fixed level (adaptive control paused). About one minute per view: node tools/bench-ultra.cjs [desktop|mobile] [neon|ibiza|metal].
// Software WebGL: valid only for comparing rows with each other, never as physical GPU performance.
'use strict';
const {open,page,play}=require('./ultra-page.cjs');
(async()=>{const app=await open();try{
  for(const [name,context,levels] of [['desktop',{viewport:{width:960,height:540}},[-1,0,2,3,6,8]],['mobile',{viewport:{width:844,height:390},isMobile:true,hasTouch:true},[-1,0,3,7]]]){
    if(process.argv[2]&&process.argv[2]!==name)continue;
    const {ctx,p}=await page(app,{adultStyle:process.argv[3]||'neon'},context);await p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.active);
    await p.evaluate(()=>{BBRenderPolicy.sample=()=>null});await play(p);
    for(const level of levels){
      const r=await p.evaluate(level=>new Promise(done=>{const b=window.__bb;b.S.ultra=level>=0;b.setUltraLevel(Math.max(0,level));const t=[];let warm=performance.now()+900,last=0;
        const f=now=>{if(now>warm){if(last)t.push(now-last);last=now}if(now<warm+3000)requestAnimationFrame(f);else{t.sort((a,b)=>a-b);const s=b.renderStats(),q=k=>+t[Math.min(t.length-1,t.length*k|0)].toFixed(1);
          done({n:t.length,mean:+(t.reduce((a,b)=>a+b,0)/t.length).toFixed(1),p50:q(.5),p95:q(.95),p99:q(.99),calls:s.calls,ktri:Math.round(s.triangles/1000),textures:b.R.info.memory.textures,programs:b.R.info.programs.length})}};requestAnimationFrame(f)}),level);
      console.log(JSON.stringify({view:name,mode:level<0?'detailed':'ultra L'+level,...r}));
    }
    await ctx.close();
  }}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
