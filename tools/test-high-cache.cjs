const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const www=path.resolve(__dirname,'../app/src/main/assets/www'),html=fs.readFileSync(path.join(www,'index.html'),'utf8');
const sizes=JSON.parse(html.split('const highSourceBytes=')[1].split(';')[0]);
for(const [file,size] of Object.entries(sizes))assert.equal(fs.statSync(path.join(www,'graphics',file)).size,size,'update High download sizes when changing models');
const scope='https://example.test/beatblobs/',handlers={},cached=new Map(),preloads=[];
let fetches=0,offline=false,badGraphics=false,lastFetchOptions;
const cache={
 addAll:async list=>{const files=list.map(r=>{assert.equal(r.cache,'reload','installation goes past the browser cache');return r.file});preloads.push(...files);for(const file of files)cached.set(new URL(file,scope).href,{url:file,ok:true})},
 match:async request=>cached.get(typeof request==='string'?new URL(request,scope).href:request.url),
 put:async(request,response)=>cached.set(typeof request==='string'?new URL(request,scope).href:request.url,response),
 delete:async request=>cached.delete(new URL(request,scope).href)
};
const context={URL,Response,Request:function(file,o){return {file,...o}},console,self:{registration:{scope},addEventListener:(name,h)=>handlers[name]=h,skipWaiting:()=>Promise.resolve(),clients:{claim:()=>Promise.resolve()}},caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},fetch:async (r,options)=>{
 fetches++;lastFetchOptions=options;if(offline)throw Error('offline');return {ok:true,status:200,headers:{get:()=> r.url.includes('/graphics/')?(badGraphics?'text/html':'application/javascript'):'audio/mpeg'},url:r.url,clone(){return {...this}}};
}};
vm.createContext(context);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../app/src/main/assets/www/sw.js'),'utf8'),context);
(async()=>{
 let pending,background=[];const waitUntil=p=>background.push(p);const settled=async()=>{await Promise.all(background);background=[]};handlers.install({waitUntil:p=>pending=p});await pending;
 assert(preloads.includes('index.html'));assert(preloads.includes('crowd-audio.js'));assert(!preloads.some(p=>p.startsWith('graphics/')),'Low installs no optional High data');
 const req={method:'GET',url:scope+'graphics/quaternius-data.js',mode:'no-cors'};
 handlers.fetch({request:req,respondWith:p=>pending=p,waitUntil});assert((await pending).ok);await settled();assert.equal(fetches,1);assert(cached.has(req.url));
 offline=true;handlers.fetch({request:req,respondWith:p=>pending=p,waitUntil});assert((await pending).ok);assert.equal(fetches,1,'High works offline after first use');
 offline=false;
 const bad={ok:true,status:200,headers:{get:()=> 'text/html'}};
 cached.set(req.url,bad);badGraphics=true;
 handlers.fetch({request:req,respondWith:p=>pending=p,waitUntil});assert.equal((await pending).status,502);assert.equal(cached.get(req.url),bad);
 badGraphics=false;handlers.fetch({request:{...req,url:req.url+'?v=1.1.74&bb-retry=1',cache:'reload'},respondWith:p=>pending=p,waitUntil});assert((await pending).ok);
 await settled();assert.equal(lastFetchOptions.cache,'reload');assert.notEqual(cached.get(req.url),bad);
 assert.equal(fetches,3);offline=true;
 handlers.fetch({request:{...req,url:req.url+'?v=1.1.74'},respondWith:p=>pending=p,waitUntil});assert((await pending).ok);assert.equal(fetches,3,'repaired asset available offline');
 offline=false;
 const audio={method:'GET',url:scope+'music/FutureAmbient_3.mp3',mode:'cors',cache:'default'};
 cached.set(audio.url,{bad:true});handlers.fetch({request:audio,respondWith:p=>pending=p,waitUntil});assert((await pending).bad);
 handlers.fetch({request:{...audio,cache:'reload'},respondWith:p=>pending=p,waitUntil});assert((await pending).ok);
 assert.equal(fetches,4);assert(!cached.get(audio.url).bad,'reload replaced corrupt audio cache');
 offline=true;handlers.fetch({request:audio,respondWith:p=>pending=p,waitUntil});assert((await pending).ok);assert.equal(fetches,4);
 console.log('PASS: Low installs no High assets; High cached offline; invalid High response rejected and repaired; audio reload repairs stale cached data');
})().catch(e=>{console.error(e);process.exitCode=1});
