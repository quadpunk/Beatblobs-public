# MIDI-Beat – nya skärmdumpar

Den här körningen är separat från byggandet av APK och GitHub Pages. Den
ändrar inte och publicerar inte spelet, och använder en tom Playwright-profil
med smeknamnet Demo. Alla bilder tas från den riktiga WebGL-renderaren i
Chromium, inklusive de aktuella menyerna och Chart Studio.

## GitHub (rekommenderat)
Lägg ändringsfilerna i ditt privata testrepo med MIDI-Beat 5.39.
Välj Actions → Capture MIDI-Beat README screenshots → Run workflow.
Låt **update_readme** vara aktiverat (förvalt). När alla bilder har tagits och
kontrollerats commit:ar workflowen automatiskt README.md samt de nya bilderna
i docs/images till den branch där körningen startades. Ingen spelkod eller
release ändras. Om branschen har flyttats under körningen avbryts skrivningen
i stället för att skriva över nyare ändringar. Även branchskydd eller
begränsade Actions-rättigheter kan stoppa commit/push.

Artefakten MIDI-Beat-README-screenshots finns kvar efter en lyckad bildkörning,
även om commit/push misslyckas. Du kan då packa upp den manuellt. Avmarkera
update_readme om du enbart vill ha en artefakt utan commit. Kör helst i det
privata testrepot eller en separat branch innan du överför till public.

## Lokalt
I projektrepot med Node och Playwright:
```sh
npm ci --prefix tools/startup-test --ignore-scripts --no-audit --no-fund
cd tools/startup-test
npx playwright install chromium
cd ../..
```
PowerShell:
```powershell
$env:NODE_PATH = "$PWD/tools/startup-test/node_modules"
node tools/capture-readme.cjs
```
macOS/Linux:
```sh
NODE_PATH="$PWD/tools/startup-test/node_modules" node tools/capture-readme.cjs
```
Resultatet blir readme-capture/ med en färdig README.md och alla refererade
bilder. Välj en annan tom mapp med BB_README_OUTPUT om du kör igen.

Verktyget kontrollerar att High-renderaren verkligen är aktiv i High-bilderna,
att titeln är MIDI-Beat, att Chart Studio har laddat Glory Days och att alla
README-bildlänkar finns innan artefakten skapas. Bilderna får inte skapas
genom att ändra texten i en gammal skärmdump.

Bilderna kan också tas var för sig: `BB_README_OUTPUT=UT1 node tools/capture-readme.cjs --only high-metal-gameplay,metal-band`. Samla alla PNG-filer i
`UT/docs/images`, kör `BB_README_OUTPUT=UT node tools/capture-readme.cjs --finish` och sedan `python3 tools/apply-readme-capture.py UT`.
