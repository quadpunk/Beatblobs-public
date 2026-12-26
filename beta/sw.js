// MIDI-Beat PWA – isolera offlinecachen per installation och versionsnummer.
const PREFIX='beatblobs-web:'+self.registration.scope+':';
const V=PREFIX+'1.1.99-public-build-1798326973260801009-52023025870-1';
const FILES=["./","index.html","brand.js","versus.js","lan.js","concert.js","input-clock.js","perf-log.js","help.js","tips.js","versus.css","tv.js","tv.css","editor.html","studio.css","studio-host.js","studio-core.js","studio-app.js","studio-stretch.js","three.min.js","ultra.js","ultra-performer.js","ultra-neon.js","ultra-band.js","ultra-dance.js","ultra-lane.js","ultra-sides.js","ultra-ibiza.js","ultra-metal.js","ultra-kids.js","vocals.js","lyrics.js","timeline.js","vocals/worker.js","ultra-menu.css","grooves.json","manifest.webmanifest","fonts/fonts.css","fonts/fredoka-latin-400-normal.woff2","fonts/fredoka-latin-600-normal.woff2","fonts/fredoka-latin-700-normal.woff2","fonts/fredoka-latin-ext-400-normal.woff2","fonts/fredoka-latin-ext-600-normal.woff2","fonts/fredoka-latin-ext-700-normal.woff2","fonts/saira-semi-condensed-latin-500-normal.woff2","fonts/saira-semi-condensed-latin-ext-500-normal.woff2","fonts/saira-semi-condensed-latin-700-normal.woff2","fonts/saira-semi-condensed-latin-ext-700-normal.woff2","fonts/saira-extra-condensed-latin-800-normal.woff2","fonts/saira-extra-condensed-latin-ext-800-normal.woff2","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/favicon.ico","icons/icon-16.png","icons/icon-32.png","icons/icon-48.png","icons/apple-touch-icon.png","music/metal-menu.mp3","music/FutureAmbient_3.mp3","demos/glory-days.mp3","demos/glory-days-analysis.json","demos/flying-temple.mp3","demos/flying-temple-analysis.json","demos/vessels-of-eternity.mp3","demos/vessels-of-eternity-analysis.json","demos/starting-over.mp3","demos/starting-over-analysis.json","crowd-audio.js","midi/devices-data.js","midi/pad-show.js","midi/devices.js","render-policy.js","music/crowd/fail-boo.mp3","music/crowd/fail-clapping.mp3","music/crowd/fail-disapproval.mp3","music/crowd/load-cheering.mp3","music/crowd/load-clapping.mp3","music/crowd/menu-ambience.mp3","music/crowd/success-applause.mp3","music/crowd/success-claps.mp3","demos/7daysofvgm-cosmic-combatants.mp3","demos/ciptuned-rock.mp3","demos/ciptuned-rock-analysis.json","demos/7daysofvgm-cosmic-combatants-analysis.json"];
// The separately licensed AI module is optional; the classic engine must still install offline.
const OPTIONAL=['adtof/engine.js','adtof/adtof-f16.json'];
// Fetched when the first song is analysed, then kept for offline use.
const ON_USE=['vocals/model.bin'];
const HIGH=["graphics/quaternius-data.js", "graphics/quaternius-metal-data.js", "graphics/quaternius-ibiza-data.js", "graphics/dj-data-v10.js", "graphics/guitarist-data-v13.js", "graphics/ultra-performer-neon.js", "graphics/ultra-performer-neon-lite.js", "graphics/ultra-performer-ibiza.js", "graphics/ultra-performer-ibiza-lite.js", "graphics/ultra-performer-percussion.js", "graphics/ultra-performer-percussion-lite.js", "graphics/ultra-performer-metal.js", "graphics/ultra-performer-metal-lite.js", "graphics/ultra-performer-singer.js", "graphics/ultra-performer-vocalist.js", "graphics/ultra-performer-vocalist-lite.js", "graphics/ultra-performer-singer-lite.js", "graphics/ultra-performer-guitarist.js", "graphics/ultra-performer-guitarist-lite.js", "graphics/ultra-crowd-neon.js", "graphics/ultra-crowd-ibiza.js", "graphics/ultra-crowd-metal.js", "graphics/ultra-performer-bassist.js", "graphics/ultra-performer-bassist-lite.js", "graphics/ultra-performer-drummer.js", "graphics/ultra-performer-drummer-lite.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(async c=>{
  // Past the browser's own cache: a new version must never be put together from old files.
  const fresh=list=>c.addAll(list.map(f=>new Request(f,{cache:'reload'})));
  await fresh(FILES);try{await fresh(OPTIONAL)}catch(err){console.info('Optional ADTOF component not cached')}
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
  e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;const res=await fetch(r);
    if(res.status===200&&ON_USE.includes(relative)){const copy=res.clone();e.waitUntil(c.put(relative,copy).catch(()=>{}))}return res}));
});
