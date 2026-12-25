const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync('app/src/main/assets/www/index.html','utf8');
const code=html.slice(html.indexOf('const DJ_UPPER='),html.indexOf('function djArmOutline'));
const ctx=vm.createContext({djRad:Math.PI/180,djClamp:(x,a,b)=>Math.max(a,Math.min(b,x)),djLerp:(a,b,t)=>a+(b-a)*t,djSmooth:t=>t*t*(3-2*t)});
vm.runInContext(code,ctx);
let count=0;for(const side of [-1,1])for(let a=0;a<=120;a+=10)for(let b=-40;b<=160;b+=10)for(let r=0;r<=1;r+=.1){const p=ctx.djArmPoints([a,b,0,0,r,side*45,-194],side);assert(Math.abs(Math.hypot(p.ex-p.sx,p.ey-p.sy)-59)<1e-6);assert(Math.abs(Math.hypot(p.wx-p.ex,p.wy-p.ey)-53)<1e-6);count++;}console.log(`PASS: ${count} DJ poses preserve both bone lengths`);
