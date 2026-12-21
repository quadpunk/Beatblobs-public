const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const scope='https://example.test/beatblobs/',handlers={},cached=new Map(),preloads=[];
let fetches=0,offline=false;
const cache={
 addAll:async files=>{preloads.push(...files);for(const file of files)cached.set(new URL(file,scope).href,{url:file,ok:true})},
 match:async request=>cached.get(typeof request==='string'?new URL(request,scope).href:request.url),
 put:async(request,response)=>cached.set(typeof request==='string'?new URL(request,scope).href:request.url,response)
};
const context={URL,console,self:{registration:{scope},addEventListener:(name,h)=>handlers[name]=h,skipWaiting:()=>Promise.resolve(),clients:{claim:()=>Promise.resolve()}},caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},fetch:async r=>{
 fetches++;if(offline)throw Error('offline');return {ok:true,status:200,headers:{get:()=> 'audio/mpeg'},url:r.url,clone(){return {...this}}};
}};
vm.createContext(context);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../app/src/main/assets/www/sw.js'),'utf8'),context);
(async()=>{
 let pending;handlers.install({waitUntil:p=>pending=p});await pending;
 assert(preloads.includes('index.html'));assert(preloads.includes('crowd-audio.js'));assert(!preloads.some(p=>p.startsWith('graphics/')),'Low installs no optional High data');
 const req={method:'GET',url:scope+'graphics/quaternius-data.js',mode:'no-cors'};
 handlers.fetch({request:req,respondWith:p=>pending=p});assert((await pending).ok);assert.equal(fetches,1);assert(cached.has(req.url));
 offline=true;handlers.fetch({request:req,respondWith:p=>pending=p});assert((await pending).ok);assert.equal(fetches,1,'High works offline after first use');
 offline=false;
 const audio={method:'GET',url:scope+'music/FutureAmbient_3.mp3',mode:'cors',cache:'default'};
 cached.set(audio.url,{bad:true});handlers.fetch({request:audio,respondWith:p=>pending=p});assert((await pending).bad);
 handlers.fetch({request:{...audio,cache:'reload'},respondWith:p=>pending=p});assert((await pending).ok);
 assert.equal(fetches,2);assert(!cached.get(audio.url).bad,'reload replaced corrupt audio cache');
 offline=true;handlers.fetch({request:audio,respondWith:p=>pending=p});assert((await pending).ok);assert.equal(fetches,2);
 console.log('PASS: Low installs no High assets; High cached offline; audio reload repairs stale cached data');
})().catch(e=>{console.error(e);process.exitCode=1});
