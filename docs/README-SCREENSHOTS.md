# MIDI-beat – nya skärmdumpar

Den här körningen är separat från byggandet av APK och GitHub Pages. Den
ändrar inte och publicerar inte spelet, och använder en tom Playwright-profil
med smeknamnet Demo. Alla bilder tas från den riktiga WebGL-renderaren i
Chromium, inklusive de aktuella menyerna och Chart Studio.

## GitHub (rekommenderat)
Lägg ändringsfilerna i ditt privata testrepo med MIDI-beat 5.39.
Välj Actions → Capture MIDI-beat README screenshots → Run workflow.
När körningen är grön: hämta artefakten MIDI-beat-README-screenshots.
Packa upp artefakten i projektets rot (README.md och docs/images).
Granska gärna bilderna innan du överför till public. Ingen skrivning till
repot eller publicering görs av screenshot-workflowen.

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
att titeln är MIDI-beat, att Chart Studio har laddat Glory Days och att alla
README-bildlänkar finns innan artefakten skapas. Bilderna får inte skapas
genom att ändra texten i en gammal skärmdump.
