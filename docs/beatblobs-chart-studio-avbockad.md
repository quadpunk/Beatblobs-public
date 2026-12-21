# Etapp 5.11 – paritet för spelets editor, touch och safe-area (studio17)

Status 2026-12-19. Testat med isolerade nodetester och CSS-validering (ej webbläsare eller riktig pekskärm). Syntaxkontroll, `sync-studio.py --check` och `check_public.py` passerar; tidigare tester (WSOLA, MIDI-rundtur, loopvarv) körda om utan avvikelser.

## Jämförelse spelets editor mot Studio

Delad kärna (genereras från `index.html`): notredigering på åtta banor, pan- och markeringsläge, kopiera/klipp ut/klistra in/ta bort, ångra/gör om, snap, zoom och pinch, uppspelning med loop, testa avsnitt/hela låten, BPM och Taktstart, svårighetsnivåer, återställ, Spara som Mina noter, export av `.bbchart` och MIDI.

Bara i Studio: tempokarta och taktarter (redigering), markörer (redigering), tapptempo, uppspelning i 50 %/75 % med bevarad tonhöjd, inspelning med inräkning/metronom/latens, vågform, ljud- och chartfiler, demolåtar, analys och autogenererad nivå, nudge/align/fill/reduce, statistik, kontroller, versioner och återställning.

## Åtgärdat

- [x] **Tempokarta och markörer bevaras i spelets editor.** Tidigare skrev spelet bara `beat` och `offset` i `chartGrid` och tappade tempokartan och markörerna vid Spara, `.bbchart`-export och import (noternas tider var rätt, men rutnät och snap blev fel för låtar med tempoväxlingar). Nu lagras `tempos` och `markers` i `chartGrid`: `chartReadDocument` läser dem, `ceOpen` laddar dem (och nollställer dem för låtar utan karta), `ceSave` och `chartDocument` skriver dem, och rutnätet följer kartan. Spelets editor kan visa och bevara kartan men inte redigera den (meddelande: "Chartens tempokarta bevaras (redigeras i Studio)."). Nya hjälpare i kärnan: `chartGridTempos`, `chartGridMarkers`, `chartGridTempoList`, `chartGridMarkerList`.
- [x] **MIDI-export från låtskärmen** använder nu den sparade chartens egna tempon, markörer och Taktstart i stället för kvarlämnat editor-läge (annars kunde en tidigare redigerad låts tempokarta eller Taktstart läcka in i en annan låts MIDI).
- Verifierat: Studio-liknande chart (offset 0,25 s; 120 → 150 BPM → 7/8; två markörer) → spelets spara → `.bbchart` → återimport ger identisk grid; omöppning ger samma `tmSegs`; ogiltig indata avvisas; MIDI från en låt utan karta skriver bara ett tempo.
- [x] **Studio, pekskärm**: träffytor minst 40 px (44 px när höjden är minst 700 px, 34 px på låga tvärskärmar) för knappar, selektorer, flikar och menyer; 16 px-fält (ingen zoom i iOS); större kryssrutor; bredare sökreglage (24 px i stället för 12 px); `touch-action:manipulation`.
- [x] **Studio, safe-area**: `viewport-fit=cover` användes utan att innehållet hölls innanför hack och gestfält. Kroppen får nu `env(safe-area-inset-*)`-utfyllnad, editorhöjden räknas om och mobilmenyn respekterar sidomarginalerna.
- [x] **Rörelse**: `prefers-reduced-motion` stänger av övergångar och inspelningspulsen.
- [x] **Spelets editor, surfplattor**: pekskärmsregel (40 px knappar, 16 px fält) även för bred layout; kompaktläget hade redan 40 px.
- [x] Versioner `studio16` → `studio17`.

## Kvarstår efter 5.11

- [ ] Visuell kontroll av layouten på riktig telefon och surfplatta (liggande och stående, med hack/gestfält); jag har bara granskat koden och CSS:en.
- [ ] Lyssningstest av WSOLA med riktig musik, körtest av loopvarv i webbläsare/Android/Firefox, fysisk MIDI, kompilering av `MidiBridge.java`.
- [ ] Redigering av tempokarta direkt i spelets editor (kräver eget UI) om du vill ha den.
- [ ] `.chart` skriver fortfarande inte Taktstart.

# Etapp 5.10 – riktig musik, avbrytbar beräkning och loopvarv (studio16)

Status 2026-12-19. Testat i isolerade nodetester (ej webbläsare, Android eller fysisk MIDI). Syntaxkontroll, `sync-studio.py --check` och `check_public.py` passerar.

- [x] **WSOLA på riktig musik** (30 s ur fyra demolåtar, stereo, 44,1 kHz): alla detekterade slag återfinns i utdata med ca 1 ms medelfel (gamla varianten: 11–25 ms, och bara hälften av slagen återfanns vid 50 %). Längd exakt `ceil(längd/rate)`, inga NaN, ingen ökning av största sampelhopp. Beräkningstid ca 0,4–0,9 s per 30 s ljud (ca 3–7 s för en låt på 4 minuter, i worker). Onset-detekteringen hittade 0,7–7,8 slag/s beroende på låt. Lyssningsfiler (50 %, gammal mot ny) finns bifogade; riktig lyssning återstår.
- [x] **Beräkningen kan avbrytas**: Esc under "Förbereder … % (Esc avbryter)" stoppar workern direkt och visar "Avbrutet." (`studioStretchCancel`). Testat med en attrapp: workern termineras, cachen rörs inte och ett nytt jobb fungerar efteråt.
- [x] **Loopvarv, ångra**: simulering med den riktiga commit-/ångra-koden bekräftar ett ångringssteg per varv (3 varv → 3 steg, rätt antal noter per Ctrl+Z, tomt varv ger inget steg). Bugg funnen och rättad: ett varv där alla noter redan fanns skapade ändå ett tomt ångringssteg (Ctrl+Z gjorde ingenting och åt av de 25 stegen). `studioCommitTake` skapar nu inget steg när inga nya noter läggs till. Efter rättningen ger 30 varv med 23 nya noter 23 steg som vart och ett tar bort en not.
- [x] Versioner `studio15` → `studio16`. Ny engelsk text för Esc-meddelandet i `studio-host.js`.

## Kvarstår efter 5.10

- [ ] Lyssningstest av WSOLA med riktig musik (filer bifogade) och körtest av loopvarv i webbläsare, Android WebView och Firefox; fysiska MIDI-tester; kompilering av `MidiBridge.java`.
- [ ] `.chart` skriver fortfarande inte Taktstart (Clone Hero-fältet `Offset` har annan betydelse och används därför inte).
- [ ] Onset-tröskeln är inställd på syntetiskt material och de fyra demolåtarna; justera vid behov efter lyssning.

# Etapp 5.9 – åtgärder för kvarstående punkter (studio15)

Status 2026-12-19. Kodändringar gjorda och testade i isolerade nodetester (ej webbläsare, Android eller fysisk MIDI). Syntaxkontroll, `sync-studio.py --check` och `check_public.py` passerar.

- [x] **Transientmedveten WSOLA** (`studio-stretch.js`): ljudet delas vid detekterade onsets (energiökning i rå och differentierad signal, minst 4096 sampel mellan onsets) och varje onset förankras exakt vid `onset/rate`. Varje segment stretchas med WSOLA (fönster 1024, hopp 512, sökområde ±256, korrelationssteg 4) och mjuka övergångar (256 sampel pre-roll med fade). Mätt med syntetiskt trumliknande material:

  | Hastighet | Värsta onset-fel (5.8) | nu | Dubbla attacker (5.8) | nu |
  |---|---|---|---|---|
  | 75 % | 12,6 ms | 3,2 ms | 3/10 | 0/10 |
  | 50 % | 24,9 ms | 8,3 ms | 9/10 | 0/10 |

  Tonhöjd (440 Hz) och speltid (`ceil(längd/rate)`) är fortfarande exakta. Alla 28 slag i ett tätt stereomönster (pad + kick/virvel/hi-hat) hittades utan falska onsets på rena toner eller vitt brus; inga NaN och inga extra sampelhopp. Beräkningstiden är i samma storleksordning som förut.
- [x] **Taktstart i MIDI**: `chartMidiBytes` skriver `BBOFFSET <sekunder>` som textevent (`FF 01`) på tick 0 när Taktstart > 0; `studioReadMidi` läser tillbaka den och sätter `project.offset`. Andra program ignorerar texteventet. Roundtrip: offset 0,25 och 1,5 s återställs, 252/252 noter, max 0,15 ms tidsfel, rätt banor, tempokarta (3 segment) identisk.
- [x] **MIDI utan tempo vid tick 0**: första segmentets tempo tas nu från tempot vid tick 0 (annars standard 120 BPM) i stället för från första händelsen. Testat med fil vars enda tempo ligger vid tick 480.
- [x] **WSOLA-minne**: cachen håller nu bara en uttänjd buffert (den senast beräknade hastigheten). Byte mellan 50 % och 75 % räknar om. Spar upp till ca 113–170 MB för en stereolåt på 4 minuter (uppskattat).
- [x] Versioner `studio14` → `studio15` (`sw.js`, `editor.html`, worker-URL).
- Beslut: ångra-stackens gräns på 25 steg behålls.

## Kvarstår efter 5.9

- [ ] Lyssningstest av WSOLA (kvalitet och synk mot vågformen vid 50 % och 75 %) med riktig musik; onset-tröskeln är inställd på syntetiskt material.
- [ ] Körtest av loopvarv i webbläsare, Android WebView och Firefox; fysiska MIDI-tester; kompilering av `MidiBridge.java`.
- [ ] Beräkningen av uttänjt ljud kan inte avbrytas (UI är spärrat under beräkningen).
- [ ] `.chart` skriver fortfarande inte Taktstart (Clone Hero-fältet `Offset` har annan betydelse och används därför inte).

# Etapp 5.8 – granskning och rättningar (studio14)

(Punkterna under Kvarstår nedan har till stor del åtgärdats i etapp 5.9 ovan; WSOLA-parametrarna är ersatta av den transientmedvetna varianten.)

Status 2026-12-19. Granskning av etapp 5.7 med kodläsning och isolerade nodetester (ej webbläsare, Android eller fysisk MIDI). Syntaxkontroll, `sync-studio.py --check` och `check_public.py` passerar.

| Kontroll | Resultat |
|---|---|
| Separata ångringssteg per loopvarv | Verifierad i kod: ett `ceCommit` per varv (`studioRecordLapTick`, `ceStop`). Ej körd live. Ångra-stacken är begränsad till 25 steg. |
| WSOLA-cacheversion | OK: cache nycklas på hastighet och töms när bufferten byts. Worker-URL låg på `studio12` medan resten var `studio13` (kosmetiskt, service workern använder `ignoreSearch`). Nu synkat till `studio14`. |
| Filbyte under WSOLA-beräkning | OK i normalt UI: `ce.busy` spärrar alla vägar som byter ljud. Cachen skyddas nu även med kontroll `studioStretchSource===buf` före `set`. Beräkningen kan inte avbrytas. |
| Dubbletter i tempokartan | Import och Lägg till/Flytta OK. Bugg funnen och rättad: `ceOffset.onchange` lämnade tempon före nya taktstarten kvar i `ce.tempos` men dolda i `tmSegs()`, så index pekade fel (BPM, taktart, flytt och borttagning kunde träffa fel segment). Nu tas sådana tempon bort och ett meddelande visas. |
| MIDI-export och återimport | OK: 252/252 noter, max 0,15 ms tidsfel, rätt banor, identisk tempokarta (120→150 BPM, 7/8, enstaka 6/8). Accent/ghost bevaras via velocity. |
| WSOLA-tonhöjd och speltid | Tonhöjd (440 Hz) och speltid (`ceil(längd/rate)`) exakta. Transienter förskjuts: se nedan. |

## Rättningar i studio14

- [x] `index.html` (delad kärna, `studio-core.js` regenererad): `ceOffset.onchange` städar `ce.tempos` och sätter första segmentets `t` till nya taktstarten. Ny text `Tempon före taktstarten togs bort.` finns på engelska i `studio-host.js`.
- [x] `studio-app.js`: `studioStretchCache.set` sker bara om `studioStretchSource===buf`; worker-URL `studio-stretch.js?v=1.1.55-studio14`.
- [x] `studio-stretch.js`: fönster 1024 (var 2048), hopp 512 (var 1024), sökområde ±256 (var ±512), korrelationssteg 4 (var 8).
- [x] Versioner `studio13` → `studio14` i `sw.js` och `editor.html`.

## Mätningar WSOLA (syntetiskt trumliknande testmaterial, 44,1 kHz)

| Hastighet | Värsta onset-fel före | efter | Träffar med dubbel attack före | efter |
|---|---|---|---|---|
| 75 % | 23,5 ms | 12,6 ms | 2/10 | 3/10 |
| 50 % | 51,8 ms | 24,9 ms | 5/10 | 9/10 |

- Onset-felet är negativt (attacken hamnar tidigt). Tonhöjd och speltid oförändrat exakta.
- Amplitudrippel på 60–110 Hz-toner är i stort sett oförändrad (ca 2–4,5 %). Fönster 512 gav ännu mindre tidsfel men märkbart mer rippel på bas (upp till 6,8 %), därför valdes 1024.
- Dubbla attacker vid 50 % beror på att varje källsegment spelas två gånger. Åtgärd kräver transientmedveten metod (ej gjord).
- Beräkningstiden är ungefär dubbel mot förut (ca 0,1 s per 6 s ljud i test).

## Kvarstår

- [ ] Lyssningstest av WSOLA (kvalitet och synk mot vågformen vid 50 % och 75 %) och körtest av loopvarv i webbläsare, Android WebView och Firefox.
- [ ] Fysiska MIDI-tester och kompilering av `MidiBridge.java`.
- [ ] Taktstart (`ce.offset`) skrivs inte i MIDI: rutnätets fas och taktstreck skiftar vid återimport (noternas tider stämmer).
- [ ] MIDI från andra program utan tempohändelse vid tick 0: segment 0 får första händelsens tempo.
- [ ] Ångra-stackens gräns på 25 steg; minnesåtgång för cachade WSOLA-buffertar (ca 170 MB vid 50 % och 113 MB vid 75 % för en stereolåt på 4 minuter, uppskattat).
- [ ] Transientmedveten WSOLA (dubbla attacker vid 50 %).

# Etapp 5.7 – aktuell komplettering (studio13)

F1: Varje autosave-plats lagrar nu dokument och metadata atomärt i samma localStorage-nyckel. Äldre format läses fortfarande. Versionslistan rekonstrueras från platserna. Vid kvotfel bevaras tidigare versioner. Separat metadata är endast ett kompatibilitetsindex. Node-test: `node tools/test-studio-autosave.cjs` (simulerad lagring, ej webbläsare). Övriga statuspunkter och kvarstående praktiska tester från 5.6 gäller fortfarande.

# Överlämning – Chart Studio, etapp 5.6

Status 2026-12-19 (uppdaterad efter etapp 5.3). Originalspecifikationen följer nedan med status vid varje F-avsnitt. Avbockat betyder att funktionen har införts i kod, inte att samtliga acceptanskriterier är verifierade.

## Aktuell status – etapp 5.6 (cache studio12)

Senare granskning och rättningar: se etapp 5.8 överst i dokumentet.

Denna status ersätter äldre etappstatus nedan, som behålls som historik och originalspecifikation.

| Punkt | Implementation | Verifiering |
|---|---|---|
| F1 | Autosave, ring, återställning; ingen avsiktlig evakuering vid kvotfel | Praktiskt kvottest återstår |
| F2 | WSOLA; hastighetsbyte spärrat under inspelning | Ljudtest återstår |
| F3 | Metronom och taktarter | Uppspelningstest återstår |
| F4 | Genvägar | Fokus- och mobiltest återstår |
| F5 | Tangentbord, MIDI, inräkning, latens och loopvarv; fördröjd commit | Fysisk MIDI och looptest återstår |
| F6 | Markering och tempomedveten nudge | Funktionstest återstår |
| F7 | NPS, kontroller, reducering; separat rörlig markör | Visuellt test återstår |
| F8 | Tempokarta, taktarter, Shift-dragning | Regressionstest återstår |
| F9 | Markörer inklusive MIDI | Roundtrip återstår |
| F10 | Exportmeny, Clone Hero med förlustvarning | Formatet är inte förlustfritt |

- [x] Syntaxkontroll, sync-studio --check och check_public.
- [ ] Webbläsare, Android, fysisk MIDI och fullständig acceptanstestning.

Autosave prioriterar befintliga versioner framför automatisk radering vid kvotfel. Metadata och dokument är separata localStorage-nycklar; återställning vid metadatafel är best effort. Loopcommit väntar på den maximala accepterade MIDI-åldern plus positiv latens och 50 ms marginal. Signaler efter stopp fångas inte. Clone Hero-varningen rekommenderar .bbchart för fullständig information.

## Historik (äldre statusuppgifter, inte aktuell checklista)

## Etapp 5.5 – rättningar efter granskning (delresultat, cache `studio11`)

Status: kodändringar gjorda och syntaxkontrollerade (`node --check`, `sync-studio.py --check`, `check_public.py`). **Inte körtestade i webbläsare/jsdom ännu** (testharnessen i jsdom kom inte längre än till att starta sidan).

- [x] F1: autosparning städar metadata (skadad/stale), läser om metadata från andra flikar, raderar inte äldre versioner när ett dokument ändå inte ryms, speglar det som faktiskt finns kvar efter kvotfel, felchipet nollställs efter lyckad manuell sparning, manuell sparning som misslyckas visar fel, återställning av saknad version hanteras.
- [x] F3: metronomen klickar per taktartens nämnare (6/8, 7/8, 2/2 m.fl.) med accent på varje takt; inräkningen är en hel takt i aktuell taktart.
- [x] F5: `midiStop()` i `MidiBridge.java` + frånkoppling i Studio (Android och Web MIDI); inspelningslatens räknas i verklig tid (rätt vid 50/75 %); noter märks med loopvarv så att de aldrig hamnar i fel tagning; snappade noter hålls inom inspelat område.
- [x] F6: Nudge, `,`/`.` och gruppdragning följer tempokartan (förflyttning i slag, inte sekunder).
- [x] F7: Reducera körs per tempo-segment med segmentets eget tempo och start.
- [x] F8: klick på tempoflagga väljer segment, Shift-dra flyttar tempots start (snappar till slag i föregående segment), ny knapp "Flytta tempo till markör" för touch/tangentbord.
- [x] F9: MIDI-export skriver markörer (`FF 06`); MIDI- och `.chart`-import läser tillbaka markörer.
- [x] F10: enda segment i annan taktart än 4/4 skrivs nu i MIDI och `.bbchart` och läses tillbaka vid MIDI/`.chart`-import.
- [ ] Körtest av ovanstående (roundtrip MIDI/.chart/.bbchart, kvotfel, metronom i 3/4, 6/8, 7/8, Shift-drag, loop-inspelning).
- [ ] Kompilering av `MidiBridge.java` (ingen Android SDK i miljön).

## Etapp 5.4 – F5 MIDI

- [x] Anslut/koppla från MIDI på begäran, status för ingångar, GM-mappning, Note On med positiv velocity, tidsstämpelkompensation och befintlig inspelningsbuffert. Android använder BBNative och befintliga callbacks.
- [x] Cache studio10, syntaxkontroll, sync-studio och check_public.
- [ ] Praktiska MIDI-tester i webbläsare och Android.

## Etapp 5.3 – F8 tempokarta (modell, rutnät, UI, .bbchart v3, MIDI och .chart)

- [x] Datamodell: `ce.tempos=[{t,bpm,num,den}]`. Segment 0 styrs fortfarande av `ce.offset`/`ce.beat` (fälten BPM/Taktstart), så spelet och alla övriga ställen som läser dem är oförändrade. Hjälpfunktioner `tmBuild/tmSegs/tmSegAt/tmSegOfBeat/tmBeatAt/tmTimeOfBeat` ligger i `index.html` (delad kärna, synkad till `studio-core.js`). Taktarten styr taktlängd (`num*4/den` slag).
- [x] Rutnät: slag- och taktstreck, taktnummer och slagsiffror ritas per segment. `chartSnap` (och därmed Snap, Quantize, klick, Fill beat) snappar mot tempokartan när det finns fler än ett segment.
- [x] UI i panelen Rutnät: Tap (4+ tryck, visar ≈ BPM och "Använd"), "+ Tempo vid markör" (snappar till närmaste slag), taktartsval, tempolista (klick hoppar dit, ✕ tar bort). Fältet BPM redigerar segmentet vid markören. Tempoflaggor `♩=140` ritas i rutnätet.
- [x] Metronom, inräkning och Fill beat följer tempokartan; ettan i takten följer taktarten.
- [x] `.bbchart` version 3 (`tempos`) skrivs bara när det finns fler än ett segment, annars förblir filen byte-identisk med version 2. `bpm`/`beatOffset` beskriver första segmentet. Läsaren accepterar version 1–3. Spelet läser filen och använder första segmentet (README uppdaterad).
- [x] `.chart`-export skriver hela `SyncTrack` (`B` och `TS` per segment, `TS` med log2 av nämnaren).
- [x] MIDI-export skriver tempohändelse (`FF 51`) och taktartshändelse (`FF 58`) per segment på rätt tick. Med ett enda segment är MIDI-filen byte-identisk med tidigare version.
- [x] Import: MIDI (tempo + taktart) och `.chart` (`SyncTrack`) bygger nu en tempokarta i stället för att plattas ut till ett tempo. Nästan identiska segment (<0,01 BPM, samma taktart) slås ihop; max 200 segment, tempon utanför 30–400 BPM ignoreras.
- Testat (headless Chromium): enkelt tempo ger pixelidentiskt rutnät mot föregående version i 8 scenarier (zoom 1/16 slag–8 takter, snap fri/1/4/1/16) och identisk snap; två segment 120→140 BPM vid 30 s: beat↔tid inverterbara, snap/Fill beat/Quantize landar på slag efter 30 s, `.bbchart` v3 skrivs och läses tillbaka, taktart 3/4, ta bort tempo, `.chart` roundtrip (9 noter ±1,5 ms).
- Testat även: MIDI-roundtrip med tre segment (120 → 150 BPM vid 20 s, 7/8 vid 40 s): tempokarta identisk, 50/50 noter, max tidsfel 0,1 ms, lanes oförändrade; `.chart`-roundtrip: tempokarta identisk, max tidsfel 1,25 ms (192 ticks/slag); laddning av importerad karta i editorn.
- Ej klart i F8: Shift-dra av tempomarkör i rutnätet och klick på flaggan för att välja segment (välj via listan eller genom att flytta markören dit). Ej testat: Firefox, Android WebView, telefonlayout, riktig musik med flytande tempo.

## Etapp 5.2 – markörer, loop-inspelning, .chart-export

- [x] F9: panelen Markörer (namn + "Lägg till vid markör", lista med hopp vid klick, dubbelklick byter namn, ✕ tar bort, "Sätt A–B från markör till nästa"). Flaggor ritas i rutnätet och som ticks i översikten. Markörer sparas som extra fält `markers` i `.bbchart` (version förblir 2 – äldre läsare ignorerar fältet, kontrollerat i `chartReadDocument`), följer med i autosave/utkast och skrivs som `[Events]`-sektioner i `.chart`. Allt ligger i `studio-app.js`/`editor.html`/`studio.css`/`studio-host.js`; `index.html` och `studio-core.js` är orörda.
- [x] F5 (del): inspelning i loop committas nu per varv (ett Ctrl+Z per varv) utan att uppspelningen stoppas. Stopp committar resten som förut.
- [x] F10 (del): `.chart`-skrivaren är en ren funktion (`studioChartText`) och banmappningen är verifierad mot importen i ett nodetest (alla 8 banor, ±1,5 ms). `[Events]` med sektionsnamn tillagt.
- Cacheversion `studio9` (editor.html, sw.js, worker-URL).
- Kvar att känna till: MIDI-export skriver inte markörer (`FF 06`) – kräver ändring i `chartExport` i `index.html`. Hi-hat och hög tom på samma tick kolliderar fortfarande i `.chart` (och clap blir virvel).
- Testat: `node --check`, `sync-studio.py --check`, `check_public.py`, nodetest för `.chart`/markörer, och röktest i headless Chromium (lägga/läsa/ta bort markörer, `.bbchart`-roundtrip, språkbyte, loop-inspelning med två varv → två ångrasteg, uppspelningen fortsätter). Inte testat: Firefox, Android WebView, riktigt ljud, ritningen i rutnätet på telefon.

## Etapp 5.1 – rättningar efter granskning

- [x] Statuschipet visar nu rätt tillstånd (clean/dirty/saved/error) efter varje ändring, sparning och nytt projekt. Kortare chip (bara symbol) under 900 px.
- [x] 47 saknade engelska översättningar tillagda; engelskt läge visar inte längre svenska etiketter.
- [x] `.chart`-export: dubbla rader (t.ex. snare + clap på samma tick) tas bort.
- [x] Mindre avvikelser: F7-trösklar som konstanter överst, `.wide` på Reducera/Återställ version, `role="menuitem"` i exportmenyn, Rec-knapp med ikon och titel (R), versionslista `HH:MM · N noter · titel`, inräkningsklick följer volymen, cacheversion `studio6`.
- Kvar att känna till: `.chart` kan inte skilja clap från snare, eller öppen hat från låg tom på samma tick, och `ce.offset` skrivs inte (taktstreck börjar vid 0). Controls-panelen behåller de två hjälpstyckena ovanför genvägstabellen.
- Ej testat i riktig webbläsare/Android; körtest gjort i jsdom (chip, översättningar, .chart-export).

## Implementationschecklista

- [x] F1 – Implementerad i kod; återställning och kvotfel ej praktiskt testade.
- [x] F2 – Steg A och B införda, inklusive WSOLA-worker; ljudkvalitet och synk ej praktiskt testade.
- [x] F3 – Metronomen följer tempokartan och taktarten (se etapp 5.3).
- [x] F4 – Genvägar och tabell införda; praktiska konflikttester återstår.
- [x] F5 – MIDI-inspelning via Web MIDI och befintlig Android-brygga infördes i etapp 5.4. Tangentbord, inräkning, latens och loop-commit kvarstår. Fysiska MIDI-tester återstår.
- [x] F6 – Markeringspanel och transformationsverktyg införda; praktiska tester återstår.
- [x] F7 – NPS, kontroller och reducering införda; korrekthet behöver funktionstestas.
- [x] F8 – Införd (etapp 5.3): modell, rutnät, snap, UI, .bbchart v3, MIDI/.chart-export och -import. Shift-dra av tempomarkör och flaggklick återstår; praktiska tester på telefon återstår.
- [x] F9 – Införd (se etapp 5.2); MIDI-markörer (`FF 06`) och praktiska tester på telefon återstår.
- [x] F10 – Införd: exportmeny, .chart med `SyncTrack`/`[Events]`, verifierad banmappning, MIDI- och .chart-roundtrip med tempokarta. Kända begränsningar: clap blir virvel, hi-hat + hög tom på samma tick kolliderar, `ce.offset` skrivs inte.

## Verifiering vid överlämning

- [x] `node --check` för samtliga `studio*.js`.
- [x] `python3 tools/sync-studio.py --check`.
- [x] `python3 tools/check_public.py`.
- [ ] Funktionstester i Chrome och Firefox.
- [ ] Android WebView, stående och liggande.
- [ ] Samtliga acceptanskriterier i originalspecifikationen.

Projektet är etapp 5.3, inklusive etapp 1–4 och 2B. Nästa steg: MIDI-delen av F5 (kräver test av Web MIDI/`MidiBridge.java`), MIDI-markörer (`FF 06`) i F9, Shift-dra av tempomarkör, och därefter regressionstest i Firefox och Android WebView.

---

# Beat Blobs Chart Studio – förslag och implementationsspec

Gäller v1.1.55 (`Beatblobs-public-main.zip`). Allt nedan är kontrollerat mot koden i
`editor.html`, `studio.css`, `studio-app.js`, `studio-host.js`, `studio-core.js` och `tools/sync-studio.py`.
Punkter jag **inte** kunnat verifiera är samlade i avsnitt 12 ("Verifiera innan kodning").

---

# DEL 1 – Förslag

## 1.1 Redan på plats (bygg inte om)
- Import av `.bbchart`, drum-MIDI och Clone Hero `.chart` (läser tempon ur `SyncTrack`), med auto-justering mot låten
- Playtest från editorn (avsnitt/hel låt) utan att påverka high scores
- Accent/ghost (`acc` = 1 / −1 / 0), 8 banor, waveform/översikt, 5 nivåer med separat undo/redo
- Export av `.bbchart` v2 (alla nivåer) och MIDI (aktiv nivå), lokal ADTOF-analys, Align, Quantize, Fill beat
- Touch-stöd, pinch-zoom, långtryck för att dra noter

## 1.2 Förslag i prioritetsordning

| # | Förslag | Insats | Nytta | Fas |
|---|---|---|---|---|
| F1 | Autosave + versioner + återställningsbanner | Liten | Stor | 1 |
| F2 | Uppspelningshastighet 50/75/100 % (tonhöjd bibehålls) | Medel | Stor | 1 |
| F3 | Metronom | Liten | Medel | 1 |
| F4 | Fler tangentbordsgenvägar + genvägstabell | Liten | Medel–stor | 1 |
| F5 | Inspelningsläge (tangenter 1–8, senare MIDI) | Medel | Stor | 2 |
| F6 | Panelen "Selection": nudge, byt bana, accent, markera allt | Liten–medel | Medel | 2 |
| F7 | Kvalitetskontroll: NPS-graf, validering, auto-reducering | Medel | Medel–stor | 2 |
| F8 | Tempokarta (flera BPM + taktarter) + tap tempo | **Stor** | **Mycket stor** | 3 |
| F9 | Namngivna sektioner/markörer | Medel | Medel | 3 |
| F10 | Export-meny + Clone Hero `.chart`-export | Medel | Medel | 3 |

Medvetet **borttaget** från tidigare lista: "spegla banor". Banorna är instrument (kick, virvel …),
inte positioner, så en spegling har ingen musikalisk betydelse. Ersatt av "byt bana" (F6).

## 1.3 Att tänka på
- **ADTOF-licensen** (CC BY-NC-SA 4.0) är icke-kommersiell och share-alike. Avgörande om appen någonsin ska säljas.
- Utan F8 fungerar Fill beat/Quantize bara för låtar med fast tempo.

---

# DEL 2 – Implementationsspec

## 2. Arkitektur: vilka filer får redigeras för hand?

**Viktigt.** `studio-core.js` är **genererad** (`tools/sync-studio.py`, rubrik: *"Do not edit by hand"*) från
spelets `app/src/main/assets/www/index.html`. Handskrivna filer är `editor.html`, `studio.css`, `studio-app.js`, `studio-host.js`.

| Fil | Redigeras | Innehåll |
|---|---|---|
| `editor.html` | Direkt | All markup (paneler, transport, knappar) |
| `studio.css` | Direkt | Layout, komponenter, breakpoints |
| `studio-app.js` | Direkt | Uppspelning (`studioPlay`, `studioScheduleNotes`), utkast (`studioSave`), verktyg (`studioTool`), statistik, bindningar |
| `studio-host.js` | Direkt | `cePlay`, språk (`EN`-tabellen), `studioGet/studioSet` (localStorage, prefix `bb_studio_`) |
| `studio-core.js` | **Aldrig direkt** | Genereras: `ce*`-editorn, `chart*`, `chartExport`, MIDI/.chart-import, `chartEditorTick` |
| `index.html` (spelet) | Direkt, sedan `python3 tools/sync-studio.py` och `--check` | Källan till `studio-core.js` |

Regler:
1. Funktioner som bara behövs i Studio läggs i `studio-app.js` (inga synkproblem).
2. Ändringar i delad logik (rutnät, export, import, `chartEditorTick`) görs i `index.html`, och **ska vara no-op i spelet** (till exempel `const rate=ce.rate||1`).
3. Efter varje ändring i `index.html`: `python3 tools/sync-studio.py` och `python3 tools/sync-studio.py --check`.
4. Bumpa cache-versionen: `studio.css?v=…` i `editor.html` (och motsvarande för `studio-*.js`), samt cache-namnet i `sw.js` (se avsnitt 12).

## 3. Designregler (så vyn blir enhetlig och proffsig)

- **Inga nya färger.** Använd tokens i `studio.css`: `--base #0c0e18`, `--panel #141824`, `--surface #191f2e`, `--line #30384a`, `--fg`, `--muted`, `--aqua #65dce8`, `--primary #84e5ef`, `--focus #bcf9ff`, `--radius 9px`. Status: ok = `--aqua`, varning = `#ffd23f`, fel/rec = `#ff5b5b` (finns redan som banfärger).
- **En `.primary`-knapp per rad.** Idag: *Listen* (transport) och *Export* (topbar). Inga fler.
- **Komponenter återanvänds:** `details.pane > summary + .pane-body`, `.split` (2 kolumner), `.wide` (full bredd), `label.inline` (kryssruta), `.muted.tiny` (hjälptext), `.tool-button` (ikon + text).
- **Ikoner:** inline-SVG, `viewBox 0 0 24 24`, `stroke="currentColor" stroke-width="1.7"`, round caps/joins, `width/height 18` (samma som verktygsraden).
- **Målstorlek:** min-höjd 28 px (transport, desktop), 30 px (verktyg), 36 px under 900 px bredd.
- **Fokus:** `:focus-visible` med `--focus`. Alla toggles har `aria-pressed`; kryssrutor har riktiga `<label>`.
- **Alla funktioner stängs av när `ce.busy`** (samma mönster som i `ceSync`, `studio-core.js` ~rad 675–680). Nya id:n läggs till i den listan, eller i en egen `studioSyncUi()` som anropas efter `ceSync()`.
- **Alla redigeringar är en enda ångringsbar `ceCommit(next, selectedKeys)`.**
- **Meddelanden** via `studioMessage('svensk nyckel', …)` → `#ceStatus` under rutnätet. Aldrig `alert()`.
- **Språk:** svenska är nyckel. Markup: `data-t="Svensk text">English text`. Engelska läggs i `Object.assign(EN,{…})` i `studio-host.js`. Alla nya texter finns i avsnitt 11.

## 4. Layoutkarta (nuvarande + nytt märkt med ★)

```
┌ topbar ───────────────────────────────────────────────────────────────────────────────┐
│ [logo] BEAT BLOBS  CHART STUDIO        [Project panel][Tools panel][SV][Back to game][★ Export ▾] │
└───────────────────────────────────────────────────────────────────────────────────────┘
┌ LEFT  .project-sidebar ┐ ┌ CENTER .editor-main ──────────────────────────┐ ┌ RIGHT .edit-sidebar ┐
│ ▸ Project              │ │ ★ #studioRecover  (banner, bara vid fynd)      │ │ ▸ Grid              │
│ ▸ Drum analysis        │ │ .editor-head: titel+ceSong | .icon-tools       │ │     Snap | Zoom     │
│ ▸ Local draft          │ │   [Select][Pan][Copy][Cut][Paste][Delete][Fill]│ │     BPM | Offset    │
│     ★ Autosave-ruta    │ │   .history: [Undo][Redo] ★ #studioSaveState    │ │     ★ Tap + Input   │
│     ★ Versions         │ │ .transport:                                    │ │       latency       │
│     Save / Restore     │ │   [▶ Listen][★ ● Rec][‹][›] 0:00 / 2:00        │ │ ▸ Section           │
│                        │ │   ★ Speed [50][75][100]                        │ │ ★ ▸ Selection       │
│                        │ │   ☐ Loop ☐ ★Metronome ☐ Note sounds  Volume    │ │ ▸ Note statistics   │
│                        │ │   [8 lanes ▾]                                  │ │   ★ NPS + Checks    │
│                        │ │ .level-row: [VE][E][M][H][Expert]  [−][+]      │ │ ▸ Controls          │
│                        │ │ .grid-workspace: canvas #ceGrid | overview     │ │   ★ genvägstabell   │
│                        │ │ #ceStatus                                      │ │                     │
└────────────────────────┘ └────────────────────────────────────────────────┘ └─────────────────────┘
```
Tidsaxeln i rutnätet går **nerifrån och upp**; banorna ligger som kolumner (vänster→höger = lane 1→8).

Banordning (`INS` i koden, index 0–7): **1 Kick · 2 Virvel · 3 Clap · 4 Hi-hat · 5 Öppen hat · 6 Låg tom · 7 Hög tom · 8 Crash**.

---

## 5. FAS 1

### F1 – Autosave, versioner och återställning

**Status:** Implementerad i kod; återställning och kvotfel ej praktiskt testade.

**Placering**
1. **Statuschip** i `.history`-gruppen, direkt efter Redo-knappen: `<span id="studioSaveState" class="save-chip" data-state="clean" role="status"></span>`.
2. **Panelen "Local draft"** (vänster): ersätt innehållet med raderna nedan i den ordningen.
3. **Återställningsbanner** som första barn i `section.editor-main`, ovanför `.editor-head`: `<div id="studioRecover" class="banner" hidden>`.

**Markup – Local draft**
```html
<details class="pane" open><summary data-t="Lokalt utkast">Local draft</summary><div class="pane-body">
  <label class="inline"><input id="studioAutoOn" type="checkbox" checked><span data-t="Autospara var 20:e sekund">Autosave every 20 s</span></label>
  <label><span data-t="Versioner">Versions</span><select id="studioVersions"></select></label>
  <button id="studioRestoreVersion" class="wide" data-t="Återställ vald version">Restore selected version</button>
  <div class="split"><button id="ceSave" data-t="Spara utkast">Save draft</button><button id="studioRestore" data-t="Öppna utkast">Restore draft</button></div>
  <p id="studioStorageInfo" class="muted tiny"></p>
  <p class="muted tiny" data-t="Bara notdata sparas i webbläsaren. Exportera notarket för en permanent kopia.">Only chart data is stored in this browser. Export the chart for a permanent copy.</p>
</div></details>
```
Behåll id:n `ceSave` och `studioRestore` (befintliga bindningar, `studio-app.js` ~rad 336).

**Statuschip – fyra tillstånd** (`data-state`)

| data-state | Visas | Färg |
|---|---|---|
| `clean` | `● Inga ändringar` | `--muted` |
| `dirty` | `● Osparade ändringar` | `#ffd23f` |
| `saved` | `✓ Autosparat 14:32` | `--aqua` |
| `error` | `! Autospar misslyckades – exportera` | `#ff5b5b` |

Chipet är en rundad pill (`border:1px solid var(--line); padding:2px 8px; font-size:11px; border-radius:99px`). Under 900 px visas bara punkten/ikonen, texten flyttas till `title`.

**Banner**: text `Hittade en automatiskt sparad version från {0} ({1} noter).` + knapparna `[Återställ]` (`.primary`-stil är **inte** tillåten här → vanlig knapp) och `[Ignorera]`. Visas bara vid sidladdning om autosave är nyare än manuellt utkast och `ce.notes` är tomt/orört. Raden är `display:flex; gap:8px; padding:8px 10px; background:var(--surface); border:1px solid var(--line); border-radius:var(--radius)`.

**Logik (i `studio-app.js`)**
- Lagring: `localStorage` via `studioSet/studioGet`. Ring med 10 platser: nycklar `autosave_0`…`autosave_9` + metadata `autosave_meta = {next:int, items:[{slot,time,notes,title,hash}]}`. Dokumentet är `chartDocument(ce.notes, game, ce)` (samma som `studioSave`, rad ~208).
- Trigger: `setInterval(…, 20000)`, plus `visibilitychange` (hidden) och `pagehide`. Hoppa över om `ce.busy`, inga noter, eller autospar avstängt.
- Hoppa över om `hash` (enkel strängsumma av `JSON.stringify(doc)`) är lika med senaste sparade → undviker slitage och falska "dirty".
- Autosave **ändrar inte** `ce.dirty` (utlämningsvarningen "Lämna editorn utan att spara?" ska finnas kvar tills man exporterat).
- Kvotfel (`setItem` kastar): ta bort äldsta versionen och försök igen, tills det går eller listan är tom. Om det fortfarande misslyckas → chip `error` + `studioMessage('Autospar misslyckades. Exportera .bbchart istället.')`.
- `#studioVersions` fylls med `14:32 · 1 243 noter · <titel>` (nyast överst). `#studioStorageInfo`: `Använt ca {0} kB av webbläsarens lagring.`
- Manuell `Save draft` fungerar som idag och sätter chip till `saved`.

**Acceptanskriterier**
- Ändra en not, vänta 20 s → chip blir `✓ Autosparat HH:MM`. Ladda om sidan → banner visas, "Återställ" laddar exakt samma noter på alla fem nivåer.
- Fyll lagringen artificiellt → inget kraschar, chip blir `error`.
- Inget autospar sker medan analys pågår (`ce.busy`).

---

### F2 – Uppspelningshastighet

**Status:** Steg A och B införda, inklusive WSOLA-worker; ljudkvalitet och synk ej praktiskt testade.

**Placering:** i `.transport`, **direkt efter `#ceClock`, före Loop**. Segmenterad kontroll, inte rullgardin:
```html
<div id="studioSpeed" class="seg" role="group" aria-label="Playback speed" data-t-label="Uppspelningshastighet">
  <button type="button" data-speed="0.5"  aria-pressed="false">50%</button>
  <button type="button" data-speed="0.75" aria-pressed="false">75%</button>
  <button type="button" data-speed="1"    aria-pressed="true">100%</button>
</div>
```
CSS `.seg`: `display:inline-flex; border:1px solid var(--line); border-radius:var(--radius); overflow:hidden`; knappar `min-height:28px; padding:4px 8px; border:0; border-radius:0; background:#151a28`; vald (`aria-pressed=true`) = `background:var(--surface); color:var(--primary); box-shadow:inset 0 -2px 0 var(--aqua)`. Tooltip på gruppen: `Långsammare [  ·  Snabbare ]`.
Tangenter: `[` långsammare, `]` snabbare (100→75→50 och tillbaka). Valet sparas med `studioSet('speed', rate)`.

**Viktigt om tonhöjd.** `AudioBufferSourceNode.playbackRate` ändrar *tonhöjden* med hastigheten (som en LP-skiva). "Bibehållen tonhöjd" kräver time-stretch. Specen kräver därför:
- **Steg A (levereras först):** `src.playbackRate.value = rate` → fungerar direkt, men märk kontrollen med tooltip `Tonhöjden följer hastigheten`.
- **Steg B:** förberäkna ett tidssträckt buffer (WSOLA, egen implementation, ~100 rader, i en Web Worker). Cacha högst 2 hastigheter. Under beräkning: knappen visar spinner, `studioMessage('Förbereder {0} % …')`, Listen är inaktiv. Parametrar att börja med: fönster 2048 samples, 50 % överlapp, sökområde ±512 samples (korskorrelation). Undvik LGPL-bibliotek (SoundTouch) om projektet ska förbli MIT; kontrollera annars `THIRD_PARTY_LICENSES.md`.

**Tidsmatematik – måste ändras på tre ställen** (allt i `ce`-tid, alltså låtens tid, med `rate = ce.rate`):

| Plats | Fil | Ändring |
|---|---|---|
| `studioPlay` | `studio-app.js` ~257 | Sätt `ce.rate=rate` innan start. Steg B: spela strätchad buffer med `start(clock, a/rate, (b-a)/rate)`; `loopStart=a/rate`, `loopEnd=b/rate`. |
| `studioScheduleNotes` | `studio-app.js` ~245 | `at = ce.playClock + (q.cycle*span + n.t − ce.playStart) / rate` |
| `chartEditorTick` | **index.html** → sync (`studio-core.js` 716) | `t = ce.playStart + max(0, ctx.currentTime − ce.playClock) * (ce.rate||1)` |

Byte av hastighet under uppspelning: stoppa och starta om från `ce.cursor`. Metronomen (F3) och inspelningen (F5) använder samma `rate`.

**Acceptanskriterier**
- Vid 50 % ligger noternas ljud exakt på samma ställe i musiken som vid 100 % (testa med låt + "Note sounds" på).
- Klockan (`#ceClock`) och markören följer ljudet; loop driver inte.
- Spelet (`index.html`) beter sig oförändrat (`ce.rate` odefinierat → 1).

---

### F3 – Metronom

**Status:** Implementerad för fast tempo; tempokarta återstår.

**Placering:** i `.transport`, mellan Loop och Note sounds:
`<label class="inline"><input id="studioMetro" type="checkbox"><span data-t="Metronom">Metronome</span></label>`
Genväg `M`. Sparas med `studioSet('metro', bool)`.

**Logik (`studio-app.js`, i `studioScheduleNotes`):** egen pekare `studioMetroState={j, cycle}`. För varje slag `t = ce.offset + j*ce.beat` (med F8: `tm.timeOfBeat(j)`) i `[playStart, playEnd)` schemalägg ett klick vid `at = ce.playClock + (cycle*span + t − playStart)/rate`.
Klick: 30 ms sinus, **ettan i takten 2400 Hz, övriga 1600 Hz**, gain = `studioVolume × 0.6`, exponentiell avklingning (samma teknik som `studioHit`). Använd samma `studioNodes`-uppsättning så `studioStopSounds()` rensar dem.
Takt = 4 slag tills F8 införs (sedan `num` från taktarten).

**Acceptans:** klick på slag även när Note sounds är av; följer loop och hastighet; tystnar direkt vid Stop.

---

### F4 – Genvägar och genvägstabell

**Status:** Genvägar och tabell införda; praktiska konflikttester återstår.

**Implementation:** ett **andra** `keydown`-lyssnare i `studio-app.js` (rör inte det genererade på `studio-core.js` ~913). Samma skydd: `game.mode==='chartedit'`, `!ce.busy`, ignorera `INPUT|SELECT|TEXTAREA`. Använd `e.code`. `preventDefault()` på alla hanterade.

Befintliga (behåll): `Space` Play/stop · `Ctrl/⌘ Z` ångra · `Ctrl/⌘ Y` / `Shift+Z` gör om · `Ctrl/⌘ C X V` · `Delete/Backspace` · `Esc` · `+`/`−` zoom · `↑`/`↓` panorera ett slag.

Nya:

| Tangent | Funktion |
|---|---|
| `1`–`8` | Lägg/ta bort not i bana 1–8 vid markören (snap). Under inspelning (F5): spela in. |
| `,` / `.` | Flytta markören ±1 snap-steg (`ceStep()`) |
| `←` / `→` | Flytta markerade noter en bana vänster/höger (F6) |
| `Alt+↑` / `Alt+↓` | Nudge markerade noter ±1 snap-steg i tid (F6) |
| `Ctrl/⌘ A` | Markera alla noter i aktiv nivå |
| `Alt+1`–`Alt+8` | Markera alla noter i bana N |
| `[` / `]` | Långsammare / snabbare (F2) |
| `M` / `L` | Metronom / Loop |
| `R` | Arma inspelning (F5) |
| `Home` | Markör till 0:00 |
| `Ctrl/⌘ S` | Spara utkast (hindrar webbläsarens "Spara sida") |
| `?` | Visa/dölj genvägstabellen |

**Placering – panelen "Controls"** (höger, längst ned): ersätt de två textstyckena med en tvåkolumns tabell:
```html
<table class="keys"><tbody>
  <tr><td><kbd>Space</kbd></td><td data-t="Spela/stoppa">Play/stop</td></tr>
  <!-- … en rad per tangent i tabellen ovan … -->
</tbody></table>
```
`.keys td{padding:2px 6px;font-size:12px}` `.keys td:first-child{white-space:nowrap;color:var(--muted)}`. `kbd` har redan stil.
**Acceptans:** inga genvägar fyrar när fokus är i ett inmatningsfält; `1`–`8` på en befintlig not tar bort den (samma beteende som dubbelklick).

---

## 6. FAS 2

### F5 – Inspelningsläge

**Status:** Delvis: tangentbordsinspelning, inräkning, latens och commit vid stopp. MIDI och commit per loopvarv återstår.

**Placering:** i `.transport`, **direkt till höger om Listen**:
```html
<button id="studioRec" type="button" class="rec" aria-pressed="false" title="Spela in (R)">
  <svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="6" fill="currentColor"/></svg>
  <span data-t="Spela in">Rec</span>
</button>
<label class="inline rec-only" hidden><input id="studioCountIn" type="checkbox" checked><span data-t="Inräkning">Count-in</span></label>
```
`.rec` är en vanlig knapp; **armad** (`aria-pressed=true`) → `color:#ff5b5b; border-color:#ff5b5b` och en pulserande punkt (`@keyframes` 1,2 s, endast opacity). `.rec-only` visas bara när Rec är armad. Under inspelning visas `● Spelar in … {0} noter` i `#ceStatus`.

**Inställning:** i panelen **Grid** (höger), under BPM/Offset-raden: `<label><span data-t="Inmatningsfördröjning (ms)">Input latency (ms)</span><input id="studioInputLatency" type="number" min="-200" max="400" step="1" value="0"></label>`, sparas med `studioSet`.

**Flöde**
1. `R` eller klick på Rec armerar (knappen markeras). Listen startar uppspelning som vanligt; är Count-in på spelas en takt metronom före (`playClock` flyttas fram en takt, noter fångas först efter inräkningen).
2. Tangent `1`–`8` under uppspelning: `t = ce.playStart + (ctx.currentTime − ce.playClock)*rate − latency/1000`. Spara i `studioRecBuf=[{t,ins}]`. Ignorera dubbletter inom 30 ms i samma bana.
3. Vid stopp (eller loopvarv): kvantisera med `chartSnap(t, ceStep(), ce.offset, game.dur)` om Snap ≠ Free; sammanfoga med `ce.notes` utan att ersätta befintliga (samma kollisionsregel som Paste); **en enda `ceCommit`** → ett Ctrl+Z tar bort hela tagningen.
4. Disarma automatiskt efter stopp (skyddar mot oavsiktlig överskrivning).
5. **Fas 2b:** Web MIDI (`navigator.requestMIDIAccess`) med GM-trummapp (`GM` finns redan i koden). På Android finns `MidiBridge.java`; verifiera WebView-stödet först.

**Acceptans:** 20 slag på 4 tangenter → 20 noter på rätt snap-positioner, ett Ctrl+Z tar bort alla. Med 50 % hastighet hamnar noterna på rätt plats i låten.

---

### F6 – Panelen "Selection"

**Status:** Markeringspanel och transformationsverktyg införda; praktiska tester återstår.

**Placering:** ny panel i **högersidan, mellan "Section" och "Note statistics"**:
```html
<details class="pane" open><summary data-t="Markering">Selection</summary><div class="pane-body">
  <p id="studioSelInfo" class="muted tiny">0 markerade</p>
  <div class="split">
    <button id="studioNudgeEarlier" data-t="◀ Tidigare">◀ Earlier</button>
    <button id="studioNudgeLater"   data-t="Senare ▶">Later ▶</button>
  </div>
  <div class="split">
    <button id="studioLaneLeft"  data-t="◀ Bana">◀ Lane</button>
    <button id="studioLaneRight" data-t="Bana ▶">Lane ▶</button>
  </div>
  <label><span data-t="Betoning">Accent</span>
    <select id="studioAccent"><option value="">–</option><option value="0">Normal</option><option value="1">Accent</option><option value="-1">Ghost</option></select></label>
  <div class="split">
    <button id="studioSelAll" data-t="Markera allt">Select all</button>
    <select id="studioSelLane" aria-label="Select all in lane"><option value="">Bana…</option><!-- 1 Kick … 8 Crash --></select>
  </div>
</div></details>
```
Alla knappar är inaktiva när `ce.selection.size===0` (utom *Markera allt*).

**Logik (`studio-app.js`):** hämta `ceSelected()`, bygg ny lista, anropa `ceCommit(next, newKeys)`.
- *Nudge:* `t ± ceStep()`; i Free-läge ± 1/16 slag. Klämd till `[0, game.dur]`.
- *Byt bana:* `ins ± 1` inom 0–7. Om målet kolliderar (samma `t` och `ins`) → ingen ändring och `studioMessage('Notgruppen överlappar befintliga noter. Välj en annan position.')` (texten finns redan).
- *Betoning:* sätter `acc` till 1 / −1 / 0.
- Titelraden uppdateras med `{0} markerade` (finns redan i `EN`).

---

### F7 – Kvalitetskontroll (NPS, validering, auto-reducering)

**Status:** NPS, kontroller och reducering införda; korrekthet behöver funktionstestas.

**Placering:** inuti panelen **Note statistics**, under `#studioStats`:
```html
<canvas id="studioNps" height="56" aria-label="Notes per second"></canvas>
<ul id="studioChecks" class="checks" aria-label="Chart checks"></ul>
```
- **NPS-graf:** staplar per sekund, 56 px hög, fyllning `--aqua` med 55 % opacitet; vertikal linje för nuvarande markör; klick = flytta markören. Ritas om efter `ceCommit` (debounce 150 ms).
- **Kontroller** (varje rad: ikon · text · räknare · klick hoppar till första träffen):
  1. Fler samtidiga noter än 3 → `{0} ställen med fler än 3 samtidiga noter`
  2. NPS över nivåtak (Very Easy 2 · Easy 3 · Medium 5 · Hard 7,5 · Expert inget) → `{0} sekunder över rekommenderad täthet`
  3. Två noter i samma bana närmare än 20 ms → `{0} nästan överlappande noter`
  4. Lägre nivå har fler noter än högre inom samma 4 s → `{0} avsnitt där lägre nivå är tätare än högre`
  Tomma kontroller visas som `✓ Inga problem` i `--aqua`. Trösklarna är konstanter överst i `studio-app.js`.

**Auto-reducering (ny knapp i panelen "Section", direkt under "Replace range"):**
`<button id="studioReduce" class="wide" data-t="Reducera från aktiv nivå till vald">Reduce from active level to selected</button>` – använder samma målnivå-val som `#ceDiff`. Skiljer sig från *Replace range* som bygger från analysen: denna bygger från ditt **redigerade** diagram.
Implementering: återanvänd `thinChart(notes,lvl,b0,P,bpmIn)` (`studio-core.js` rad 30) med den redigerade aktiva nivån som indata, begränsat till `[ceA, ceB)` via `chartReplace`. Bekräftelsedialog som *Replace range*. Se avsnitt 12 (hur nivåer lagras, vad `P`/`b0` är).

---

## 7. FAS 3

### F8 – Tempokarta

**Status:** Ej implementerad.

**Datamodell** (ersätter `ce.beat` + `ce.offset`):
```js
ce.tempos = [{ t: 0.000, bpm: 120.00, num: 4, den: 4 }, { t: 63.482, bpm: 124.50, num: 4, den: 4 }, …] // sorterad på t
```
Hjälpfunktioner (ett ställe, `tm`): `beatAt(t)`, `timeOfBeat(b)`, `barAt(t)`, `snap(t,stepInBeats)`, `segmentAt(t)`.
`ce.offset` blir `ce.tempos[0].t` (första taktstart). Enkel låt = lista med ett element, och allt beter sig **exakt som idag**.

**Berörda ställen (alla i `index.html`, sedan sync):** 14 förekomster av `ce.beat` och 9 av `ce.offset` i `studio-core.js`, bland annat `ceStep()` (~643, byts från sekunder till slag), `chartSnap()` (548), rutnätsritningen i `ceDraw` (~745 och ~768), `$('ceBpm').onchange` (~903), `$('ceOffset').onchange` (~904), Quantize (~911), samt `studioFillBeat` (`studio-app.js`, använder `ce.beat`).

**Export/import**
- `.bbchart` → **version 3**: lägg till `tempos:[…]`; behåll `bpm` och `beatOffset` (första segmentet) så att spelet och v2-läsare fortfarande öppnar filen.
- MIDI (`chartExport` ~513–519): skriv en tempohändelse (`FF 51 03`) och taktartshändelse (`FF 58 04`) per segment på rätt tick, i stället för en enda.
- Import (`readMidi` ~421, `.chart` `SyncTrack` ~443): behåll tempoändringarna som segment i stället för att platta ut dem.
- Spelet: läser fortfarande bara första segmentet tills spelets egen tidsmodell uppdateras → dokumentera i README ("tempoändringar används av Studio, inte av spelet ännu").

**UI – panelen "Grid" (höger)**, under raden BPM/Offset:
```
 BPM [ 124.50 ]  Offset [ 0.412 ]      ← oförändrat; gäller aktuellt segment
 [ Tap ]                [ + Tempo vid markör ]
 Tempokarta                                    ▾
 ┌────────┬────────┬──────┬────┐
 │ Takt   │ BPM    │ Takt-│ ✕  │   ← #studioTempoList, raden för aktuellt segment markerad
 │ 1      │ 120.00 │ 4/4  │    │
 │ 33     │ 124.50 │ 4/4  │ ✕  │
 └────────┴────────┴──────┴────┘
```
- `Tap` (`#studioTap`): 4+ tryck → medelvärde, visar `≈ 123.8 BPM`; återställs efter 2 s utan tryck; `Använd` skriver värdet till BPM-fältet.
- Rutnätets ruler: tempomarkörer ritas som liten flagga med `♩=124.5` vid segmentets start (färg `--aqua`); klick väljer segmentet; Shift-dra flyttar markören och snappar till närmaste slag.
- Taktstreck och slagstreck ritas per segment; ny taktart ändrar var tjocka taktstreck hamnar.

**Acceptans**
- Regression: laddar man ett v2-diagram och exporterar utan att röra tempo blir noternas tider identiska (±0,5 ms) och MIDI-tick oförändrade.
- Två segment (120 → 140 BPM vid 30 s): rutnät, snap, Quantize och Fill beat landar på slag efter 30 s.
- Roundtrip: export MIDI → import ger samma tempokarta och noter (±1 ms).

---

### F9 – Sektioner/markörer

**Status:** Ej implementerad.

**Placering:** ny panel i högersidan **ovanför "Section"**: `Markers`.
```
 Markers                          ▾
 [ Namn…                 ] [ + Lägg till vid markör ]
 ┌──────────┬────────┬──┐
 │ Verse 1  │ 0:12.4 │✕ │   ← klick = hoppa dit, dubbelklick = byt namn
 └──────────┴────────┴──┘
 [ Sätt A–B från markör till nästa ]
```
Markörerna ritas som flaggor i ruler-kolumnen i rutnätet (samma plats som tempomarkörer, tempo uppåt, sektion nedåt) och som ticks i översikten. Lagras i `.bbchart` v3 som `markers:[{t,name}]`; exporteras som MIDI-meta `FF 06` (marker). Knappen "Sätt A–B …" fyller `#ceA`/`#ceB` så *Play range* och *Replace range* fungerar på en hel sektion.

### F10 – Export-meny + Clone Hero-export

**Status:** Delvis: exportmeny och .chart-skrivare införda; tempokarta, exakt mappning och roundtrip återstår.

**Placering:** i topbaren ersätts de två knapparna *Export all levels* (`#ceExport`) och *Export MIDI* (`#ceMidi`) av **en** primär meny-knapp längst till höger. **Behåll id:n `ceExport` och `ceMidi` på menyvalen** så att `ceSync()` (inaktivering) och befintliga `onclick` fortsätter fungera.
```html
<div class="menu" id="studioExportMenu">
  <button id="studioExportBtn" class="primary" aria-haspopup="menu" aria-expanded="false" data-t="Exportera">Export ▾</button>
  <div class="menu-list" role="menu" hidden>
    <button id="ceExport" role="menuitem">.bbchart – <span data-t="alla nivåer">all levels</span></button>
    <button id="ceMidi" role="menuitem">MIDI – <span data-t="aktiv nivå">active level</span></button>
    <button id="studioExportChart" role="menuitem">Clone Hero .chart – <span data-t="aktiv nivå">active level</span></button>
  </div>
</div>
```
`.menu{position:relative}` `.menu-list{position:absolute;right:0;top:calc(100% + 4px);min-width:240px;background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:4px;z-index:20}` menyval: `width:100%; text-align:left; background:transparent; border:0`. Stäng på `Esc`, klick utanför och efter val. Piltangenter navigerar, Enter väljer. På mobil (<520 px) fyller menyn skärmbredden.
`.chart`-skrivaren (`studioExportChart`, i `studio-app.js`): `Resolution = 192`, `[SyncTrack]` från `ce.tempos`, `[ExpertDrums]`. Banmappning = **omvänd** mot importen (`studio-core.js` ~440–450); testa med roundtrip. Visa `studioMessage('Clone Hero .chart sparad: {0}')`.

---

## 8. Breakpoints och responsivitet (befintliga i `studio.css`: 1600 / 1450 / 1180 / 900 / 520)

| Bredd | Regel för nya element |
|---|---|
| ≥ 1450 px | Allt synligt; transporten får plats på en rad |
| 1180–1450 px | Samma; `.volume` döljs redan |
| 900–1180 px | `#studioSpeed` behåller 3 knappar (font 11 px); `Rec`-texten döljs, bara ikon; `studioSaveState` visar punkt + kort text |
| 521–900 px | Transporten bryts till två rader (`flex-wrap`); sidopanelerna ligger i 2 kolumner (befintligt) → nya paneler följer samma flöde |
| ≤ 520 px | Alla nya knappar min-höjd 36 px; `#studioSpeed` full bredd (`flex:1 0 100%`); `Selection`-panelen och menyn öppnas som fullbredd; recover-bannern staplar knapparna under texten |

## 9. Tillstånd för nya kontroller

| Kontroll | Inaktiv när |
|---|---|
| `#studioSpeed`, `#studioMetro`, `#studioRec` | `ce.busy` |
| `#studioRec` | Ingen ljudfil **och** inga noter (inget att spela) |
| Selection-knappar | `ce.busy` eller tom markering |
| `#studioReduce` | `ce.busy` eller `ceB ≤ ceA` |
| `#studioRestoreVersion` | Ingen version vald |
| `#studioExportChart`, `#ceMidi`, `#ceExport` | `ce.busy` eller inga noter (som idag) |

## 10. Genomförandeordning (en PR per rad)

1. **PR 1:** F1 autosave + F3 metronom + F4 genvägar (bara `editor.html`, `studio.css`, `studio-app.js`, `studio-host.js`).
2. **PR 2:** F2 steg A (`playbackRate`) – inkl. liten ändring i `index.html` (`ce.rate`) + sync. Därefter F2 steg B (time-stretch).
3. **PR 3:** F5 inspelning, F6 Selection.
4. **PR 4:** F7 kvalitetskontroll + auto-reducering.
5. **PR 5:** F10 export-meny + `.chart`-export.
6. **PR 6 (stor):** F8 tempokarta. Egen gren, egen testplan (avsnitt 7), uppdatera spelets README.
7. **PR 7:** F9 markörer (kräver `.bbchart` v3 från PR 6).

Varje PR: kör `python3 tools/sync-studio.py --check`, `python3 tools/check_public.py` (finns i `tools/`), bumpa cache-version, testa i desktop (Chrome/Firefox) och en telefon i stående + liggande.

## 11. Nya texter (svenska = nyckel → engelska)

| Svenska (nyckel) | English |
|---|---|
| Autospara var 20:e sekund | Autosave every 20 s |
| Versioner | Versions |
| Återställ vald version | Restore selected version |
| Inga ändringar / Osparade ändringar | No changes / Unsaved changes |
| Autosparat {0} | Autosaved {0} |
| Autospar misslyckades. Exportera .bbchart istället. | Autosave failed. Export .bbchart instead. |
| Hittade en automatiskt sparad version från {0} ({1} noter). | Found an autosaved version from {0} ({1} notes). |
| Återställ / Ignorera | Restore / Dismiss |
| Uppspelningshastighet | Playback speed |
| Tonhöjden följer hastigheten | Pitch follows speed |
| Förbereder {0} % … | Preparing {0}% … |
| Metronom | Metronome |
| Spela in / Inräkning | Rec / Count-in |
| Inmatningsfördröjning (ms) | Input latency (ms) |
| Spelar in … {0} noter | Recording … {0} notes |
| Markering / Markera allt | Selection / Select all |
| ◀ Tidigare / Senare ▶ | ◀ Earlier / Later ▶ |
| ◀ Bana / Bana ▶ | ◀ Lane / Lane ▶ |
| Betoning | Accent |
| Inga problem | No issues |
| Reducera från aktiv nivå till vald | Reduce from active level to selected |
| Tempokarta / + Tempo vid markör | Tempo map / + Tempo at cursor |
| Markörer / Lägg till vid markör | Markers / Add at cursor |
| Exportera / alla nivåer / aktiv nivå | Export / all levels / active level |

## 12. Verifiera innan kodning (jag har inte kunnat bekräfta detta)

1. **Time-stretch och `AudioBufferSourceNode.start(when, offset, duration)`:** duration/offset-semantik tillsammans med `playbackRate` och `loopStart/loopEnd` – testa i Chrome, Firefox och Android WebView.
2. **Hur de fem nivåerna lagras** i `studio-app.js`/core (vilken variabel håller de inaktiva nivåernas noter?) – avgör F6, F7 (ghost/jämförelse) och `studioReduce`.
3. **`thinChart(notes,lvl,b0,P,bpmIn)`**: vad `P` och `b0` är (puls och första slag) och om funktionen går att anropa på redigerade noter.
4. **`sw.js`**: cache-namn och vilka filer som förcachas (så nya filer och ny version får genomslag).
5. **`ceSync()`-mönstret** (listan med id:n som inaktiveras) – lägg nya id:n där eller anropa `studioSyncUi()` efter `ceSync()`.
6. **Kvoten i localStorage** i Android-appen (WebView) – 5 MB räcker troligen, men mät `chartDocument`-storleken på en lång låt.
7. **Web MIDI i Android WebView** (F5 steg 2b) – eventuellt via `MidiBridge.java` i stället.
8. **`ce.record`** finns i state-objektet men verkar oanvänd – bekräfta att den inte krockar med F5 innan du återanvänder namnet.
9. **Spelet och `.bbchart` v3:** bekräfta att spelets importkod ignorerar okända fält (`tempos`, `markers`) i stället för att avvisa filen.
