/* Sökbar hjälp/FAQ. SPDX-License-Identifier: MIT */
(()=>{
const nav=document.getElementById('menuNav');if(!nav)return;
const box=(x,y,w,t,c)=>`<rect x="${x}" y="${y}" width="${w}" height="46" rx="10" fill="#1c1440" stroke="${c||'#4de8ff'}" stroke-width="2"/><text x="${x+w/2}" y="${y+28}" text-anchor="middle">${t}</text>`;
const arrow=(x,y)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="22">→</text>`;
const svg=(h,body,alt)=>`<svg viewBox="0 0 320 ${h}" role="img" aria-label="${alt}" fill="#fff" font-size="12" style="width:100%;max-width:420px;display:block;margin:10px auto">${body}</svg>`;
const flow=(a,alt)=>svg(62,a.map((t,i)=>box(4+i*112,8,88,t)+(i<a.length-1?arrow(102+i*112,37):'')).join(''),alt);
const pics={
 usb:en=>flow(en?['Pad controller','USB / OTG','Phone or PC']:['Trumpad','USB / OTG','Mobil el. dator'],en?'Controller, cable, device':'Trumpad, kabel, enhet'),
 learn:en=>{let p='';for(let i=0;i<8;i++){const x=70+(i%4)*46,y=8+(i<4?0:46);p+=`<rect x="${x}" y="${y}" width="40" height="40" rx="7" fill="${i?'#1c1440':'#ff4da6'}" stroke="#4de8ff"/><text x="${x+20}" y="${y+25}" text-anchor="middle">${i+1}</text>`}return svg(120,p+`<text x="160" y="114" text-anchor="middle">${en?'Hit the pad you want for the lit number':'Slå på den pad du vill ha för siffran som lyser'}</text>`,en?'Eight numbered pads':'Åtta numrerade pads')},
 timing:en=>svg(112,`<path d="M20 56H300" stroke="#fff" stroke-width="2"/><path d="M160 26V86" stroke="#4de8ff" stroke-width="4"/><circle cx="90" cy="56" r="11" fill="#ffd24d"/><circle cx="230" cy="56" r="11" fill="#ff4da6"/><text x="160" y="18" text-anchor="middle">${en?'The beat':'Takten'}</text><text x="80" y="88" text-anchor="middle">${en?'Counted early':'Räknas för tidigt'}</text><text x="80" y="105" text-anchor="middle">${en?'press minus':'tryck minus'}</text><text x="240" y="88" text-anchor="middle">${en?'Counted late':'Räknas för sent'}</text><text x="240" y="105" text-anchor="middle">${en?'press plus':'tryck plus'}</text>`,en?'Early means minus, late means plus':'För tidigt minus, för sent plus'),
 backup:en=>flow(en?['MIDI-Beat','Backup file','New device']:['MIDI-Beat','Backupfil','Ny enhet'],en?'Game to file to new device':'Spelet till fil till ny enhet'),
 led:en=>flow(en?['Choose model','MIDI port','LED on']:['Välj modell','MIDI-port','LED på'],en?'Three steps for LEDs':'Tre steg för LED')};
// [kategori sv, en, fråga sv, en, svar sv, en, sökord, bild]
const G=['Kom igång','Getting started'],M=['MIDI och pads','MIDI and pads'],S=['Ljud och timing','Sound and timing'],L=['Låtar och sparade data','Songs and saved data'],P=['Problem','Problems'];
const F=[
[G,'Hur börjar jag spela?','How do I start playing?','Tryck på Demo i huvudmenyn och välj Short Demo. Du kan spela direkt på skärmen. Börja med Mycket lätt och 4 pads.','Press Demo in the main menu and pick Short Demo. You can play on the screen. Start with Very easy and 4 pads.','börja nybörjare start begin'],
[G,'Behöver jag en trumpad?','Do I need a pad controller?','Nej. Du kan spela på skärmen, med tangentbord eller gamepad. Byt med knappen Byt styrning.','No. You can play on the screen, with a keyboard or a gamepad. Use the change controls button.','touch tangentbord keyboard'],
[G,'Hur installerar jag spelet som app?','How do I install the game as an app?','I webbversionen: tryck på Installera som app om knappen visas, eller använd webbläsarens meny och välj ”Lägg till på hemskärmen”.','In the web version: press the install button if it is shown, or use the browser menu and choose “Add to Home screen”.','offline ikon install'],
[M,'Hur kopplar jag in min trumpad?','How do I connect my pad controller?','1. Koppla USB-kabeln. En mobil kan behöva en OTG-adapter.\n2. Tryck på Byt styrning och välj MIDI.\n3. Godkänn frågan om MIDI om den kommer.\n4. Tryck på Sök efter enhet igen om du kopplade in kabeln sent.','1. Plug in the USB cable. A phone may need an OTG adapter.\n2. Press change controls and choose MIDI.\n3. Allow MIDI if asked.\n4. Press Detect device again if you plugged in late.','usb kabel otg anslut connect','usb'],
[M,'Spelet hittar inte min enhet','The game does not find my device','Testa en annan kabel (vissa kablar kan bara ladda). Stäng andra musikprogram som kan använda enheten. Dra ur, koppla in och tryck på Sök efter enhet igen. Safari på iPhone och iPad stöder inte MIDI i webbläsaren.','Try another cable (some only charge). Close other music apps that may be using the device. Replug and press Detect device again. Safari on iPhone and iPad does not support MIDI in the browser.','hittas inte syns inte not found iphone ipad','usb'],
[M,'Fel pad gör fel ljud, eller inget händer','Wrong pad, wrong sound, or nothing happens','Lär in padsen: gå till Pads & inställningar → Styrning och välj Koppla pads steg för steg. Slå på en pad i taget.','Teach the pads: go to settings → Controls and choose the step-by-step pad setup. Hit one pad at a time.','lära in koppla mapping learn','learn'],
[M,'Mina pads slutade fungera efter att jag kopplat ur','My pads stopped working after unplugging','Vissa enheter får ett nytt namn internt när de kopplas in igen. Lär in padsen en gång till.','Some devices get a new internal ID when reconnected. Teach the pads once more.','återanslutning reconnect','learn'],
[M,'Hur får jag lamporna att lysa?','How do I get the pad lights working?','Välj din modell, slå på LED-lampor (Beta feature) och välj enhetens MIDI-port, inte DAW. Alla modeller har inte stöd, och funktionen är inte testad på riktig hårdvara.','Pick your model, enable LED lights (Beta feature) and choose the MIDI port, not DAW. Not all models are supported, and the feature is not tested on real hardware.','led färg light colour launchpad','led'],
[S,'Mina träffar räknas för tidigt eller för sent','My hits count as early or late','Tryck på Kalibrera timing och slå i takt med klicket. Du kan också justera själv: plus om slagen räknas som för sena, minus om de räknas som för tidiga.','Press timing calibration and hit along with the click. You can also adjust: plus if hits count as late, minus if early.','latens fördröjning lag delay','timing'],
[S,'Ljudet är fördröjt med mina hörlurar','Sound is delayed with my headphones','Bluetooth ger ofta fördröjning. Använd kabel om du kan, annars kalibrera timing med de hörlurar du spelar med.','Bluetooth often adds delay. Use a cable if possible, or calibrate with the headphones you play with.','bluetooth lag','timing'],
[S,'Jag hör inget ljud','I hear no sound','Höj volymen på enheten, kontrollera tyst läge och Mixer under inställningar. Tryck sedan en gång på skärmen, eftersom webbläsare kan vänta med ljud tills du gjort det.','Raise the volume, check silent mode and the Mixer in settings. Then tap the screen once, as browsers may hold back audio until you do.','tyst mute volym'],
[L,'Hur lägger jag till egna låtar?','How do I add my own songs?','Tryck på Mina låtar och sedan Lägg till låt. Välj en ljudfil, till exempel mp3, flac eller wav. Spelet analyserar den och gör noter.','Press My songs, then add song. Pick an audio file such as mp3, flac or wav. The game analyses it and makes notes.','importera musik import mp3'],
[L,'Hur sparar jag mina låtar och poäng?','How do I back up my songs and scores?','Gå till Säkerhetskopiering. Komplett backup tar med ljudfilerna, liten backup gör det inte. Öppna filen med Öppna backupfil på den andra enheten.','Go to Backup. The full backup includes audio files, the small one does not. Use open backup file on the other device.','backup flytta byta mobil','backup'],
[L,'Mina låtar har försvunnit','My songs have disappeared','Allt sparas på den enhet och i den webbläsare du använde. Om webbdata rensats går det bara att återställa från en backupfil. Gör därför backup då och då.','Everything is stored on the device and browser you used. If browser data was cleared, only a backup file can restore it. Back up now and then.','borta raderat lost','backup'],
[P,'Spelet hackar eller är långsamt','The game stutters or is slow','Tryck på Grafik så att det står Prestanda (2D). Stäng andra appar och flikar, och stäng av batterisparläget.','Set Graphics to Performance (2D). Close other apps and tabs, and turn off battery saver.','lagg seg slow fps'],
[P,'Jag ser inte den senaste versionen','I do not see the latest version','Stäng alla flikar med spelet och öppna det igen med internet påslaget. Rensa inte webbdata, då försvinner sparade låtar.','Close all tabs with the game and open it again while online. Do not clear site data, as that removes saved songs.','uppdatera update cache']];
// Ord som betyder ungefär samma sak (svenska, engelska och vardagsord). Början av ordet räcker.
const SYN=[
'ljud hör hörs tyst ljudlös volym högtalar audio sound hear silent mute muted volume speaker noise',
'fördröj latens latency lag delay efter sen sent late försent släpar',
'tidig early förtidigt före',
'timing takt osynk synk synch sync kalibrer calibrat rytm rhythm beat',
'hörlur lur headphone headset earbud öronsnäck bluetooth trådlös wireless airpods',
'koppla anslut inkoppl connect plug inpluggad',
'kabel sladd cable cord usb otg adapter kontakt port',
'pad pads trumpad trummaskin kontroller controller launchpad enhet device midi klaviatur keyboardcontroller',
'hittas hittar hittad syns känner upptäck found find detect detected recognis recogniz visible',
'lampa lampor lyser lys belys ljus led light lamp glow backlight',
'färg färger colour color rgb',
'spara save lagra backup säkerhetskop reserv',
'flytta överför byta byte move transfer migrate',
'kopia copy export exporter',
'återställ restore recover återfå hämta',
'borta försvunn försvinn raderat radera tappat förlorat lost missing gone delete erased',
'låt låtar musik mp3 flac wav ogg m4a song songs music track',
'importer import lägg add ladda upload egna own fil file',
'poäng resultat rekord highscore score record stats statistik',
'hack hackig seg segt långsam lagg lagga stutter slow freeze frys hänger choppy fps prestanda performance',
'grafik graphics kvalitet quality',
'uppdatera update uppgradera upgrade version ny nya senaste latest newest cache',
'installera install app appen ikon icon hemskärm homescreen offline apk',
'börja starta start begin spela play nybörjare beginner tutorial guide',
'touch skärm screen tryck finger virtuell virtual',
'tangentbord keyboard tangent key gamepad handkontroll joystick',
'mobil telefon phone surfplatta tablet android iphone ipad smartphone',
'dator computer pc laptop windows mac',
'webbläsare browser chrome safari firefox edge',
'lär inlär inställ ställ mappa mapping map setup konfigurer configur learn teach tilldela assign',
'fel wrong problem fungerar funkar trasig broken error bugg bug work works',
'återanslut reconnect urkoppl kopplat unplug replug',
'demo prova testa test try öva övning practice',
'svårighet lätt svår difficulty easy hard'].map(g=>g.split(' '));
const STOP=new Set('jag du det den en ett och att i på med min mina mitt är inte hur kan får om för till av the a an i my is not do does how can to on in of it with and'.split(' '));
const tokens=t=>t.toLowerCase().split(/[^a-z0-9åäö]+/).filter(Boolean);
const starts=(w,stem)=>w.startsWith(stem)||(w.length>=4&&stem.startsWith(w));
function rank(query,e){
  const words=tokens(query).filter(w=>!STOP.has(w));if(!words.length)return F;
  return F.map(f=>{const title=tokens(f[e?2:1]),body=tokens(f[e?4:3]+' '+f[5]);let score=0,matched=0;
    for(const w of words){
      const related=SYN.filter(g=>g.some(x=>starts(w,x))).flat();
      const has=(list,keys)=>list.some(t=>keys.some(k=>k.length<3?t===k:t.startsWith(k)));
      const pts=has(title,[w])?10:has(body,[w])?6:has(title,related)?3:has(body,related)?1:0;
      if(pts){score+=pts;matched++}}
    return {f,score,matched}}).filter(x=>x.matched>=Math.ceil(words.length/2)).sort((a,b)=>b.matched-a.matched||b.score-a.score).slice(0,6).map(x=>x.f);
}
const el=(t,p,...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const en=()=>document.documentElement.lang==='en';
document.head.append(el('style',{textContent:'#menuNav #bHelp{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));min-height:40px;padding:6px 18px;font-size:14px!important}#bbHelp{position:fixed;inset:0;z-index:1000;background:#0d0826f7;color:#fff;overflow:auto;padding:calc(12px + env(safe-area-inset-top)) 12px 24px;text-align:left}#bbHelp>div{max-width:560px;margin:auto}#bbHelp input{width:100%;box-sizing:border-box;padding:12px;margin:10px 0;font:inherit;border-radius:12px;border:2px solid #4de8ff;background:#1c1440;color:#fff}#bbHelp details{background:#1c1440;border-radius:12px;padding:10px 12px;margin:8px 0}#bbHelp summary{cursor:pointer;font-weight:600}#bbHelp p{white-space:pre-line;line-height:1.55}'}));
const open=el('button',{type:'button',className:'alt',id:'bHelp'});
const label=()=>open.textContent=en()?'Help':'Hjälp';
function show(){
  const e=en(),i=e?1:0;const list=el('div',{}),none=el('p',{textContent:e?'No matches. Try another word, such as USB or sound.':'Inga träffar. Prova ett annat ord, till exempel USB eller ljud.',hidden:true});
  const search=el('input',{type:'search',placeholder:e?'Search: USB, sound, delay…':'Sök: USB, ljud, fördröjning…'});
  const close=el('button',{type:'button',className:'alt',textContent:e?'Back':'Tillbaka'});
  const ov=el('div',{id:'bbHelp'},el('div',{},close,el('h2',{textContent:e?'Help':'Hjälp'}),search,list,none));
  const draw=()=>{const hits=rank(search.value,e);list.textContent='';let cat,n=0;
    const ranked=search.value.trim()!=='';
    for(const [c,qs,qe,as,ae,k,pic] of hits){const q=e?qe:qs,a=e?ae:as;n++;
      if(!ranked&&cat!==c){cat=c;list.append(el('h3',{textContent:c[i]}))}
      const d=el('details',{},el('summary',{textContent:q}),el('p',{textContent:a}));if(pic)d.insertAdjacentHTML('beforeend',pics[pic](e));list.append(d)}
    none.hidden=n>0};
  const shut=()=>{ov.remove();open.focus()};
  close.onclick=shut;search.oninput=draw;
  ov.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Escape')shut()});
  draw();document.body.append(ov);close.focus();
}
open.onclick=show;window.bbHelpSearch={rank,SYN,keys:F.map(f=>f[5])};
nav.append(open);label();
new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
