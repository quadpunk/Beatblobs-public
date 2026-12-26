# MIDI-enheter och LED-feedback

Under **Pads & inställningar → Styrning** och i **Koppla pads steg för steg** visas samma ruta: vald enhet, bild med pad 1–4 eller 1–8 i banornas färger, korta steg och felsökning. Versus visar guiden för varje spelares enhet.

- **Auto** (standard): modellen väljs när portnamnet passar en enda modell. Passar det flera visas knappar att välja mellan. Annars Generic.
- **Lampor**: 26 modeller (Beta). På från start för modeller med stöd (`autoLight`). Modeller med kända fabriksnoter lyser direkt, övriga när padsen kopplats. Av sparas per modell (`ledPref`). Två likadana enheter: ingen lyser förrän första trycket visar vilken som är spelarens. Valt "ljud tillbaka" och pads inlärda i ett läge som lamporna skulle ändra lämnas i fred tills guiden öppnas.
- **Utan lampprofil**: valet Ljus och ljud tillbaka till padsen skickar noterna till enheten (samma inställning som Feedback till padsen).
- **Innan padsen kopplats**: kända modeller använder fabriksnoterna, så pad 1–8 spelar bana 1–8. Trumset följer General MIDI.

## Status och begränsningar
- **Inget är testat på fysisk hårdvara.** Portnamn, steg och lampor behöver bekräftas på riktiga enheter.
- `basis` i `guides.json` visar hur säkra stegen är. Vid `general` säger spelet själv att knapparna inte är bekräftade.
- Enheter utan USB-MIDI (äldre MPC, Octatrack) kan inte kännas igen genom ett interface och väljs i listan.
- Maschine kräver Native Instruments drivrutin på dator. MPC Studio, Renaissance, Element och Touch är gjorda för datorprogrammet.
- Safari på iPhone och iPad saknar MIDI.

## Underhåll
Se `app/src/main/assets/www/midi/README.md`. Tester: `test-midi-devices`, `test-midi-led-profiles`, `test-midi-reconnect` och `test-midi-guide-browser`.

## Identifiering efter återanslutning
Android använder USB-serienumret när enheten rapporterar ett unikt sådant. Annars, och i webbläsare/Windows, kan padsen behöva läras in igen.
