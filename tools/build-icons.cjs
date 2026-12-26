// Draws every icon of the app from the logo in brand.js: web, Android, TV banner and Windows.
// node tools/build-icons.cjs   (Chromium through Playwright; Python with Pillow packs the .ico files)
'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),www=path.join(root,'app/src/main/assets/www'),res=path.join(root,'app/src/main/res'),B=require(path.join(www,'brand.js')),BG='#14102C';
(async()=>{
  const browser=await chromium.launch(),page=await browser.newPage(),tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'icons-'));
  const draw=async(file,w,h,body,bg)=>{await page.setViewportSize({width:w,height:h});await page.setContent(`<style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${bg||'transparent'};display:grid;place-items:center}svg{display:block}</style>${body}`);await page.screenshot({path:file,omitBackground:!bg})};
  const icon=(file,n,scale=1,bg='')=>draw(file,n,n,`<div style="width:${n}px;height:${n}px">${B.icon(scale,'',n<=32)}</div>`,bg);
  for(const n of [16,32,48,192,512])await icon(path.join(www,'icons',`icon-${n}.png`),n);
  await icon(path.join(www,'icons/maskable-512.png'),512,.74,BG);await icon(path.join(www,'icons/apple-touch-icon.png'),180,.86,BG);
  for(const [d,n] of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192}))await icon(path.join(res,`mipmap-${d}/ic_launcher.png`),n);
  await icon(path.join(res,'drawable-nodpi/ic_launcher_foreground.png'),432,.64); // inside the circle every launcher keeps
  await draw(path.join(res,'drawable-nodpi/tv_banner.png'),320,180,`<div style="width:276px">${B.stack()}</div>`,BG);
  const all=[16,24,32,48,64,128,192];for(const n of all)await icon(path.join(tmp,n+'.png'),n);
  await browser.close();
  execFileSync('python3',['-I','-c',`
import sys
from PIL import Image
t,web,win=sys.argv[1:]
def pack(out,sizes):
    im=[Image.open(f'{t}/{n}.png').convert('RGBA') for n in sizes]
    im[-1].save(out,sizes=[(n,n) for n in sizes],append_images=im[:-1])
pack(web,[16,32,48]);pack(win,[16,24,32,48,64,128,192])`,tmp,path.join(www,'icons/favicon.ico'),path.join(root,'windows/icon.ico')]);
  fs.rmSync(tmp,{recursive:true});console.log('Icons drawn');
})().catch(e=>{console.error(e);process.exit(1)});
