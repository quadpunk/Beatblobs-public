// MIDI-Beat PWA – isolera offlinecachen per installation och versionsnummer.
const PREFIX='beatblobs-web:'+self.registration.scope+':';
const V=PREFIX+'1.1.99-public-build-1798204570109522998-51790404027-1';
const FILES=["./","index.html","versus.js","help.js","tips.js","versus.css","tv.js","tv.css","editor.html","studio.css","studio-host.js","studio-core.js","studio-app.js","studio-stretch.js","three.min.js","grooves.json","manifest.webmanifest","fonts/fonts.css","fonts/fredoka-latin-400-normal.woff2","fonts/fredoka-latin-600-normal.woff2","fonts/fredoka-latin-700-normal.woff2","fonts/fredoka-latin-ext-400-normal.woff2","fonts/fredoka-latin-ext-600-normal.woff2","fonts/fredoka-latin-ext-700-normal.woff2","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/favicon.ico","icons/icon-16.png","icons/icon-32.png","icons/icon-48.png","icons/apple-touch-icon.png","music/FutureAmbient_3.mp3","demos/glory-days.mp3","demos/glory-days-analysis.json","demos/flying-temple.mp3","demos/flying-temple-analysis.json","demos/vessels-of-eternity.mp3","demos/vessels-of-eternity-analysis.json","demos/starting-over.mp3","demos/starting-over-analysis.json","crowd-audio.js","midi/devices-data.js","midi/devices.js","render-policy.js","music/crowd/fail-boo.mp3","music/crowd/fail-clapping.mp3","music/crowd/fail-disapproval.mp3","music/crowd/load-cheering.mp3","music/crowd/load-clapping.mp3","music/crowd/menu-ambience.mp3","music/crowd/success-applause.mp3","music/crowd/success-claps.mp3","demos/7daysofvgm-cosmic-combatants.mp3","demos/ciptuned-rock.mp3","demos/ciptuned-rock-analysis.json","demos/7daysofvgm-cosmic-combatants-analysis.json"];
// The separately licensed AI module is optional; the classic engine must still install offline.
const OPTIONAL=['adtof/engine.js','adtof/adtof-f16.json'];
const HIGH=["graphics/quaternius-data.js", "graphics/quaternius-metal-data.js", "graphics/quaternius-ibiza-data.js", "graphics/dj-data-v10.js", "graphics/guitarist-data-v13.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(async c=>{
  await c.addAll(FILES);try{await c.addAll(OPTIONAL)}catch(err){console.info('Optional ADTOF component not cached')}
  // High assets are deliberately fetched and cached on first use.
}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,url=new URL(r.url),scope=new URL(self.registration.scope);
  if(url.pathname.startsWith(scope.pathname+"beta/"))return;
  if(r.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  const entry=url.pathname===scope.pathname||url.pathname===scope.pathname+'index.html'?'index.html':url.pathname===scope.pathname+'editor.html'?'editor.html':null;
  if(r.mode==='navigate'&&entry){
    e.respondWith(caches.open(V).then(async c=>{
      try{
        const res=await fetch(r);
        if(res.ok)await c.put(entry,res.clone());
        return res;
      }catch(err){
        const hit=await c.match(entry);
        if(hit)return hit;throw err;
      }
    }));return;
  }
  const relative=url.pathname.slice(scope.pathname.length);
  // High assets are optional and cached only after a real script response.
  // The explicit retry bypasses both the service-worker and HTTP caches.
  if(HIGH.includes(relative)){
    e.respondWith(caches.open(V).then(async c=>{
      const hit=await c.match(relative,{ignoreSearch:true}),repair=url.searchParams.has('bb-retry')||r.cache==='reload';
      const valid=res=>res?.ok&&res.status===200&&/(?:java|ecma)script/i.test(res.headers.get('content-type')||'');
      if(!repair&&valid(hit))return hit;
      const res=await fetch(r,(repair||hit)?{cache:'reload'}:undefined);
      if(valid(res)){
        // Return the network stream immediately. Waiting for the cache write
        // would hide real progress until the entire large file had downloaded.
        const copy=res.clone(),write=(async()=>{try{await c.delete(relative,{ignoreSearch:true});await c.put(relative,copy)}catch(err){console.info('High graphics cache unavailable',err)}})();
        e.waitUntil(write);return res;
      }
      if(!res.ok)return res;
      return new Response('Invalid High graphics response',{status:502});
    }));return;
  }
  const bundledAudio=relative.endsWith('.mp3')&&FILES.includes(relative);
  // A decode failure retries with cache:reload. Do not serve the same bad
  // cached audio twice; replace it with a successful fresh response.
  if(bundledAudio&&r.cache==='reload'){
    e.respondWith(caches.open(V).then(async c=>{
      const res=await fetch(r);const type=res.headers.get('content-type')||'';
      if(res.ok&&res.status===200&&!/text\/html|application\/(?:json|xml)/i.test(type))await c.put(relative,res.clone());
      return res;
    }));return;
  }
  e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;const res=await fetch(r);return res}));
});
