#!/usr/bin/env node
// The logo: drawn without fonts, offline, with the name kept in the page, and icons in the sizes the platforms ask for.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..'),www=path.join(root,'app/src/main/assets/www'),read=f=>fs.readFileSync(path.join(www,f),'utf8');
const B=require(path.join(www,'brand.js'));
for(const [n,s] of Object.entries({row:B.row(),stack:B.stack(),studio:B.studio(),icon:B.icon(),tiny:B.icon(1,'',true)})){assert(!/<text|font|undefined|NaN|<image|http(?!:\/\/www\.w3\.org)/.test(s),n+' is plain shapes');assert(/viewBox="[-\d. ]+"/.test(s)&&/aria-hidden="true"/.test(s),n);assert.equal((s.match(/<g/g)||[]).length,(s.match(/<\/g>/g)||[]).length,n+' closes')}
const box=B.row().match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);assert(box[2]/box[3]>5.5,'one low row');
assert(read('sw.js').includes('"brand.js"'),'offline');assert(read('index.html').includes('src="brand.js"')&&read('editor.html').includes('src="brand.js"'));
for(const id of ['startLogo','nickLogo','logoTxt'])assert(new RegExp(`id="${id}">MIDI-Beat<`).test(read('index.html')),id+' keeps its name in the page');
const size=f=>{const b=fs.readFileSync(f);assert.equal(b.toString('latin1',1,4),'PNG');return b.readUInt32BE(16)+'x'+b.readUInt32BE(20)},res=path.join(root,'app/src/main/res');
for(const n of [16,32,48,192,512])assert.equal(size(path.join(www,`icons/icon-${n}.png`)),`${n}x${n}`);assert.equal(size(path.join(www,'icons/maskable-512.png')),'512x512');assert.equal(size(path.join(www,'icons/apple-touch-icon.png')),'180x180');
for(const [d,n] of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192}))assert.equal(size(path.join(res,`mipmap-${d}/ic_launcher.png`)),`${n}x${n}`);assert.equal(size(path.join(res,'drawable-nodpi/ic_launcher_foreground.png')),'432x432');assert.equal(size(path.join(res,'drawable-nodpi/tv_banner.png')),'320x180');
const ico=f=>{const b=fs.readFileSync(f);return Array.from({length:b.readUInt16LE(4)},(_,i)=>b[6+i*16]).sort((x,y)=>x-y)};assert.deepEqual(ico(path.join(www,'icons/favicon.ico')),[16,32,48]);assert.deepEqual(ico(path.join(root,'windows/icon.ico')),[16,24,32,48,64,128,192]);
console.log('PASS logo and icons');
