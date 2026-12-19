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

**Placering:** i `.transport`, mellan Loop och Note sounds:
`<label class="inline"><input id="studioMetro" type="checkbox"><span data-t="Metronom">Metronome</span></label>`
Genväg `M`. Sparas med `studioSet('metro', bool)`.

**Logik (`studio-app.js`, i `studioScheduleNotes`):** egen pekare `studioMetroState={j, cycle}`. För varje slag `t = ce.offset + j*ce.beat` (med F8: `tm.timeOfBeat(j)`) i `[playStart, playEnd)` schemalägg ett klick vid `at = ce.playClock + (cycle*span + t − playStart)/rate`.
Klick: 30 ms sinus, **ettan i takten 2400 Hz, övriga 1600 Hz**, gain = `studioVolume × 0.6`, exponentiell avklingning (samma teknik som `studioHit`). Använd samma `studioNodes`-uppsättning så `studioStopSounds()` rensar dem.
Takt = 4 slag tills F8 införs (sedan `num` från taktarten).

**Acceptans:** klick på slag även när Note sounds är av; följer loop och hastighet; tystnar direkt vid Stop.

---

### F4 – Genvägar och genvägstabell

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
