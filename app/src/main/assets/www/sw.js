// Beat Blobs PWA – isolera offlinecachen per installation och versionsnummer.
const PREFIX='beatblobs-web:'+self.registration.scope+':';
const V=PREFIX+'1.1.17-public';
const FILES=["./","index.html","three.min.js","grooves.json","demos/beat-my-guitar.mp3","demos/long-demo-analysis.json","manifest.webmanifest","fonts/fonts.css","fonts/fredoka-latin-400-normal.woff2","fonts/fredoka-latin-600-normal.woff2","fonts/fredoka-latin-700-normal.woff2","fonts/fredoka-latin-ext-400-normal.woff2","fonts/fredoka-latin-ext-600-normal.woff2","fonts/fredoka-latin-ext-700-normal.woff2","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png"];
// The separately licensed AI module is optional; the classic engine must still install offline.
const OPTIONAL=['adtof/engine.js','adtof/adtof-f16.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(async c=>{
  await c.addAll(FILES);try{await c.addAll(OPTIONAL)}catch(err){console.info('Optional ADTOF component not cached')}
}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,url=new URL(r.url),scope=new URL(self.registration.scope);
  if(r.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  const entry=url.pathname===scope.pathname||url.pathname===scope.pathname+'index.html';
  if(r.mode==='navigate'&&entry){
    e.respondWith(caches.open(V).then(async c=>{
      try{
        const res=await fetch(r);
        if(res.ok)await c.put('index.html',res.clone());
        return res;
      }catch(err){
        const hit=await c.match('index.html');
        if(hit)return hit;throw err;
      }
    }));return;
  }
  e.respondWith(caches.open(V).then(async c=>(await c.match(r,{ignoreSearch:true}))||fetch(r)));
});
