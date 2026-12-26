#!/usr/bin/env node
// A player who has visited an older version gets the new one whole: no saved script or performer from before may be mixed into it.
// The server ships version A, then version B of the same address, with long browser caching as a careless host would set.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const www=path.resolve(__dirname,'../app/src/main/assets/www');let version='A';const asked=[];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((q,s)=>{const n=new URL(q.url,'http://x').pathname.slice(1)||'index.html',f=path.join(www,n);if(!f.startsWith(www+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);return s.end()}
  let body=fs.readFileSync(f);if(n==='index.html')body=body.toString().replace(/const ASSET_REV='[^']*'/,`const ASSET_REV='${version}'`);if(n==='sw.js')body=body.toString().replace(/(-build-)[^']+/,'$1'+version);
  if(n==='ultra-performer.js'||n==='graphics/ultra-performer-neon.js'){body=body+`\n;(self.__v||(self.__v={}))[${JSON.stringify(path.basename(n))}]='${version}';`;asked.push(version+' '+q.url)}
  s.writeHead(200,{'Content-Type':mime[path.extname(n)]||'application/octet-stream','Cache-Control':/index\.html|sw\.js/.test(n)?'no-cache':'max-age=86400'});s.end(body)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/',sys='/opt/pw-browsers/chromium',exe=process.env.BB_CHROMIUM||(fs.existsSync(sys)&&fs.statSync(sys).isFile()?sys:undefined);
  const b=await chromium.launch({executablePath:exe,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  try{const ctx=await b.newContext({viewport:{width:640,height:360}});await ctx.addInitScript(()=>{if(!localStorage.getItem('bb_settings')){localStorage.setItem('bb_settings',JSON.stringify({lang:'en',input:'virtual',graphics:'high',ultra:true,theme:'adult',adultStyle:'neon'}));localStorage.setItem('bb_profile',JSON.stringify({nick:'Demo'}))}});
    const p=await ctx.newPage(),both=v=>p.waitForFunction(v=>self.__v&&__v['ultra-performer.js']===v&&__v['ultra-performer-neon.js']===v,v,{timeout:45000});let loads=0;p.on('load',()=>loads++);
    await p.goto(url);await both('A');await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:45000});
    await p.reload();await both('A'); // now served by the service worker
    version='B';loads=0;await p.goto(url);await both('B');
    // The performer file, which is loaded separately, is new even on the very first page; the page itself needed at most one more load.
    assert(loads<=2,'one extra load at most: '+loads);assert(asked.some(x=>x.startsWith('B graphics')||x.startsWith('B /graphics')),'performer fetched again');
    const n=asked.length;await p.reload();await both('B');assert.equal(asked.filter(x=>x.includes('/graphics/')).length,asked.slice(0,n).filter(x=>x.includes('/graphics/')).length,'and then kept');
    // Under somebody's hands nothing reloads by itself.
    version='C';await p.evaluate(()=>sessionStorage.removeItem('bb_updated'));await p.goto(url);await p.mouse.click(3,3);loads=0;await p.waitForTimeout(6000);assert.equal(loads,0,'no reload after a touch');
    console.log('PASS: an update replaces every saved script and performer, reloads an untouched start screen once, and never disturbs a player');
  }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);console.error(asked);process.exit(1)});
