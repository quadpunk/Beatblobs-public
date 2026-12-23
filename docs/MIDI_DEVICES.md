# MIDI-enheter och LED-feedback

Under **Pads & inställningar → Styrning** väljer du enhet. Sökfältet filtrerar på tillverkare och modell.

- **Auto-detektera** (standard): körs när MIDI öppnas. Knappen **Sök efter enhet igen** söker på nytt, t.ex. om USB-kabeln kopplades in efteråt. Den väljer modell om MIDI-portens namn matchar entydigt, annars Generic.
- **Generic**: fungerar som tidigare. Ett manuellt val sparas tills du byter eller söker igen.
- **LED**: endast Launchpad X, Mini MK3 och Pro MK3. Slå på LED, välj enhetens MIDI-port (inte DAW) och lär in padsen på nytt i Programmer mode. Lamporna visar banans färg, blinkar vid träff, rött vid miss och bomb, grönt vid streak.

## Status och begränsningar
- Inget är testat på fysisk hårdvara. Portnamnen för auto-detektering och SysEx-bytes behöver bekräftas på riktiga enheter.
- Källor: Novations programmer's reference för Launchpad X, Mini MK3 och Pro MK3 (kontrollerade via sökutdrag, inga sidcitat insamlade).
- Övriga modeller har overifierade hjälptexter och ingen LED.
- LED och enhetsval gäller inte Versus (spelare 2 saknar egen profil).
- Android: extra utgångsportar visas som "namn port 2".
- Kvar från planen: JSON-schema, verifiering av övriga modeller, äldre Launchpads/MK2, groove-puls, menyanimationer, per spelare-profiler.

## Underhåll
Redigera `app/src/main/assets/www/midi/devices.json`, kör `python3 tools/build-midi-db.py` och `node tools/test-midi-devices.cjs`.
