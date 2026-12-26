/* Tips på laddningsskärmarna. SPDX-License-Identifier: MIT */
(()=>{
const TIPS=[
['På pads som stöds kan du få ljus i pådsen. Se LED i inställningarna (Beta).','On supported pads you can have the pads light up. See LED in settings (Beta).'],
['Utmana en kompis! Prova Versus från låtens sida.','Challenge a friend! Try Versus from the song screen.'],
['Touch fungerar också. Öva på bussen!','Touch works too. Practise on the bus!'],
['Känns timingen fel? Tryck på Kalibrera timing i huvudmenyn.','Timing feels off? Press Calibrate timing in the main menu.'],
['Spelet hackar? Byt Grafik till Förenklad (2D).','Game stuttering? Switch Graphics to Simplified (2D).'],
['Kopplade du in USB sent? Tryck på Sök efter enhet igen.','Plugged in USB late? Press Detect device again.'],
['Fel pad? Lär in padsen på nytt under Styrning.','Wrong pad? Teach your pads again under Controls.'],
['Fastnat? Hjälp i huvudmenyn är sökbar.','Stuck? Help in the main menu is searchable.'],
['Du kan spela till din egen musik via Mina låtar.','Play along to your own music with My songs.'],
['Ta en backup då och då, så överlever dina låtar och poäng.','Back up now and then to keep your songs and scores safe.'],
['Komplett backup tar med ljudfilerna. Den lilla gör det inte.','The full backup includes audio files. The small one does not.'],
['Ny här? Börja med Mycket lätt och 4 pads.','New here? Start with Very easy and 4 pads.'],
['Redo för mer? Prova 8 pads.','Ready for more? Try 8 pads.'],
['Övningsbanorna är ett bra sätt att värma upp.','Practice tracks are a great way to warm up.'],
['Vill du bara trumma fritt? Välj Fritt spel.','Just want to drum? Choose Free play.'],
['Trådlösa hörlurar kan ge fördröjning. Prova med sladd.','Wireless headphones can add delay. Try a cable.'],
['Du kan spela med gamepad eller datorns tangenter också.','You can also play with a gamepad or computer keys.'],
['Skapa egna noter i noteditorn, på en kopia av analysen.','Make your own notes in the note editor, on a copy of the analysis.'],
['Jaga nya rekord under High scores.','Chase new records under High scores.'],
['Flera låtar i rad? Bygg en spellista i Concert mode.','Several songs in a row? Build a setlist in Concert mode.'],
['Är ni fler? I Party mode turas ni om och får en topplista.','More players? Take turns in Party mode and get a leaderboard.'],
['Låttext finns under Fler val på låtens sida.','Lyrics are under More options on the song screen.'],
['Svår del? Sänk tempot och loopa den under Avsnitt.','Hard part? Lower the tempo and loop it under Section.'],
['Spela lite varje dag och håll din streak vid liv.','Play a little every day and keep your streak alive.']];
TIPS[0][0]=TIPS[0][0].replace('pådsen','paddarna');
let last=-1;
const en=()=>{try{const l=JSON.parse(localStorage.getItem('bb_settings')||'{}').lang;if(l)return l==='en'}catch(e){}return !(navigator.language||'').toLowerCase().startsWith('sv')};
function watch(screen,host,visible){
  if(!screen||!host)return;
  const p=document.createElement('p');p.className='bbTip';p.style.cssText='max-width:340px;margin:18px auto 0;padding:0 12px;font-size:14px;line-height:1.5;color:#dce5ff';host.append(p);
  let timer=null;
  const next=()=>{let n;do n=Math.floor(Math.random()*TIPS.length);while(n===last);last=n;const e=en();p.textContent=(e?'Tip: ':'Tips: ')+TIPS[n][e?1:0]};
  const update=()=>{if(visible()){if(!timer){next();timer=setInterval(next,6000)}}else{clearInterval(timer);timer=null}};
  new MutationObserver(update).observe(screen,{attributes:true,attributeFilter:['hidden','class']});update();
}
const boot=document.getElementById('sceneLoading'),load=document.getElementById('load');
watch(boot,boot?.firstElementChild,()=>!boot.hidden);
watch(load,load?.querySelector('.panel'),()=>load.classList.contains('on'));
window.BB_TIPS=TIPS;
})();
