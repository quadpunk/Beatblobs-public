# Beat Blobs 5.22 – privat testmiljö

## Installera 5.22

Kopiera filerna i ZIP-paketet till roten av ditt privata repo quadpunk/Beatblobs.
Behåll katalogstrukturen, inklusive .github. Skriv över filerna med samma namn.
Uppdateringen innehåller startfix, High-EQ och stabilitetsändringar. Chart Studio,
låtfiler, privata databaser, sparfiler och release-nyckel ändras inte. Packa upp
över ditt existerande repo; radera inte de privata databaserna.
Publicera inte privata databaser till Beatblobs-public.

Det ursprungliga felet kommer från check_public.py: den gamla kontrollen
förbjöd charts-db.json och mididb även i det privata testrepot. Med den nya
kontrollen får exakt dessa databassökvägar vara kvar i quadpunk/Beatblobs
när GitHub eventet bekräftar att repot är privat. Alla andra kontroller gäller
fortfarande. Offentliga byggen är fortsatt strikta.

## Testa webbversionen privat

1. Öppna quadpunk/Beatblobs på GitHub.
2. Code → Codespaces → Create codespace on main (eller din testbranch).
3. I terminalen, kör:
   python3 -m http.server 8000 --bind 0.0.0.0 --directory app/src/main/assets/www
4. Öppna Ports, port 8000, Open in Browser. Behåll synligheten Private.
5. Stoppa codespace när du är färdig. Användning räknas mot din Codespaces-kvot.

På PC går det även att packa upp spelet och köra från projektroten:
    py -m http.server 8000 --bind 127.0.0.1 --directory app/src/main/assets/www
Öppna http://localhost:8000/ i Chrome.

## Testa Android

Efter push: Actions → Build Android APK → debug → Artifacts → BeatBlobs-TEST-debug.
APK:ns appnamn är Beat Blobs TEST och paket-ID se.beatblobs.app.community.test.
Den installeras bredvid den ordinarie publika appen, som fortfarande har
paket-ID se.beatblobs.app.community. Testappen har separata lokala data.
Debug-nyckeln kan vara ny per GitHub-run; om Android nekar en testuppdatering
kan testappen behöva avinstalleras. Avinstallera inte originalspelet.
För att behålla testdatat mellan byggen krävs en separat beständig testsigneringsnyckel.
Ingen sådan nyckel ingår eller används automatiskt i uppdateringen.

## När testet är godkänt

Från 5.23 är samtliga åtta publikljud ersatta med verifierade CC0-ljud. Se CROWD-AUDIO-SOURCES.txt. Testa fortfarande privat före publicering.
Överför sedan endast den rensade offentliga versionen till Beatblobs-public.
Ta också med patchfilerna; båda arbetsflöden är skyddade för samma två repos.
Pages körs enbart i publika quadpunk/Beatblobs-public på standardbranchen, och
kontrollerar innehållet innan uppladdning. Inget från privata repot publiceras.
Android release fortsätter med befintligt paket-ID, versionsnummer och
signeringskontroll. Debug/test-APK:n använder aldrig publik release-signering.
