#!/usr/bin/env python3
"""Generate a standalone, cache-free, local web edition from the public tree."""
import argparse, pathlib, shutil

project = pathlib.Path(__file__).resolve().parents[1]
src = project / 'app/src/main/assets/www'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('destination', type=pathlib.Path)
args = parser.parse_args()
dst = args.destination.resolve()
if dst.exists():
    parser.error(f'Destination already exists: {dst}')
shutil.copytree(src, dst)
p = dst/'index.html'
s = p.read_text()
s = s.replace("-public';\n", "-local';\n", 1) # BUILD is the only initial version stamp
start = s.index("if(!VS_ROLE&&!window.BBNative&&'serviceWorker' in navigator")
end = s.index('\n', start)
original = s[start:end]
assert "navigator.serviceWorker.register('sw.js'" in original
s = s[:start]+"""// Local edition: no PWA registration. Retire only the previous Beat Blobs
// worker and cache for this exact scope; saved browser databases remain intact.
if(!VS_ROLE&&!window.BBNative&&'serviceWorker' in navigator){
  const scope=new URL('./',location.href).href,worker=new URL('sw.js',scope).href;
  const prefix='beatblobs-web:'+scope+':',guard='bb_local_reloaded:'+scope;
  (async()=>{
    const reg=await navigator.serviceWorker.getRegistration(scope);
    const owned=reg?.scope===scope&&[reg.active,reg.waiting,reg.installing].some(w=>w?.scriptURL===worker);
    const controlled=navigator.serviceWorker.controller?.scriptURL===worker;
    if(owned)await reg.unregister();
    if('caches' in window)for(const key of await caches.keys())if(key.startsWith(prefix))await caches.delete(key);
    // An unregistered worker can still control the current document. Reload
    // once to obtain a new uncontrolled document, without clearing site data.
    if(controlled&&(owned||!reg)&&!sessionStorage.getItem(guard)){
      sessionStorage.setItem(guard,'1');location.reload();
    }else if(!controlled)sessionStorage.removeItem(guard);
  })().catch(()=>{});
}
"""+s[end:]
# Remove the installable PWA entrypoint in the local variant, not the web icon metadata.
import re
s,n=re.subn(r'<link rel="manifest" href="manifest\.webmanifest\?v=[^"]+">\n','',s);assert n==1
assert re.search(r"const BUILD='v[\d.]+-local';",s)
p.write_text(s)
(dst/'sw.js').write_text("""// Local edition: retire only the previous Beat Blobs worker/cache for this
// exact scope. Never touch IndexedDB, localStorage or other sites' caches.
const PREFIX='beatblobs-web:'+self.registration.scope+':';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX))await caches.delete(key);
  await self.clients.claim();
  await self.registration.unregister();
})()));
// Deliberately no fetch handler; every request goes to the local server.
""")
shutil.copy2(project/'tools/start-local.py',dst/'start-local.py')
(dst/'START-BEATBLOBS.bat').write_bytes(b'@echo off\r\ncd /d "%~dp0"\r\nwhere py >nul 2>nul\r\nif not errorlevel 1 (\r\n  py -3 start-local.py %*\r\n) else (\r\n  python start-local.py %*\r\n)\r\nif errorlevel 1 pause\r\n')
(dst/'START-BEATBLOBS.sh').write_text('#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nexec python3 start-local.py "$@"\n')
(dst/'START-BEATBLOBS.sh').chmod(0o755)
(dst/'README-LOKALT.txt').write_text("""BEAT BLOBS – LOKAL VERSION
========================

Packa upp HELA ZIP-filen i en mapp. Flytta inte ut index.html ensam.
Windows: dubbelklicka START-BEATBLOBS.bat (Python 3 måste vara installerat).
macOS/Linux: kör ./START-BEATBLOBS.sh eller python3 start-local.py.
Webbläsaren öppnas på http://localhost:8000/. Låt serverfönstret vara öppet.
Chart Studio finns på http://localhost:8000/editor.html.

Alternativ: kör py -m http.server 8000 --bind 127.0.0.1 i den uppackade
mappen. Rekommenderat är startskriptet, som förhindrar HTTP-cache och
ger alla MP3-filer rätt MIME-typ. Ingen PWA/offline-cache installeras här.
All musik, analysdata och grafik ligger lokalt i mappen.

Om port 8000 redan används: stäng förra webservern. Använd samma host och
port som tidigare för att behålla lokalt sparade låtar, smeknamn osv.
Om du tidigare använt 127.0.0.1:8000, kör startskriptet med
--host 127.0.0.1. En ny port eller ett annat värdnamn har separat lagring.
Stäng tidigare Beat Blobs-flikar och ladda om vid byte från en PWA-version.
En tidigare Beat Blobs-cache för exakt den här adressen kan tas bort av
lokalversionens cache-avvecklare; låtar, resultat, badges och inställningar
i IndexedDB/localStorage rörs inte.
Ta inte bort webbplatsdata. Använd spelets fullbackup vid adressbyte.

Musiken börjar efter en användarinteraktion (t.ex. välj styrning).
Om den fortfarande är tyst: kontrollera musikknappen, mixer,
flikens ljud och att hela ZIP-paketet packats upp.
""",encoding='utf-8')
print(f'Standalone local package created: {dst}')
