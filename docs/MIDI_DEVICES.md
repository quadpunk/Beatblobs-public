# MIDI-enheter och LED-feedback

Under **Pads & inställningar → Styrning** väljer du enhet. Sökfältet filtrerar på tillverkare och modell.

- **Auto-detektera** (standard): körs när MIDI öppnas. Knappen **Sök efter enhet igen** söker på nytt, t.ex. om USB-kabeln kopplades in efteråt. Den väljer modell om MIDI-portens namn matchar entydigt, annars Generic.
- **Generic**: fungerar som tidigare. Ett manuellt val sparas tills du byter eller söker igen.
- **LED**: nio Launchpad-modeller och APC Mini MK2 (röd testfeedback). Push 2 avaktiverad tills paletten verifierats. Välj utgång uttryckligen; manuellt val tillåter okända portnamn.

## Status och begränsningar
- Inget är testat på fysisk hårdvara. Portnamnen för auto-detektering och SysEx-bytes behöver bekräftas på riktiga enheter.
- Källor: Novations programmer's reference för Launchpad X, Mini MK3 och Pro MK3 (kontrollerade via sökutdrag, inga sidcitat insamlade).
- Övriga modeller har overifierade hjälptexter och ingen LED.
- LED och enhetsval gäller inte Versus (spelare 2 saknar egen profil).
- Android: extra utgångsportar visas som "namn port 2".
- Kvar från planen: JSON-schema, verifiering av övriga modeller, groove-puls, menyanimationer, per spelare-profiler.

## Underhåll
Redigera `app/src/main/assets/www/midi/devices.json`, kör `python3 tools/build-midi-db.py` och `node tools/test-midi-devices.cjs`.

## Identifiering efter återanslutning
Android använder USB-serienumret när enheten rapporterar ett unikt sådant. Annars, och i webbläsare/Windows, kan padsen behöva läras in igen.
