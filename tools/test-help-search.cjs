const fs=require('fs'),vm=require('vm'),assert=require('assert');
const node=()=>({append(){},setAttribute(){},focus(){}});
const ctx={window:{},MutationObserver:class{observe(){}},document:{documentElement:{},head:node(),createElement:node,getElementById:node}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/../app/src/main/assets/www/help.js','utf8'),ctx);
const {rank,SYN,F,keys}=ctx.window.bbHelpSearch;
const missing=keys.join(' ').split(' ').filter(w=>!['inte','not','in'].includes(w)&&!SYN.some(g=>g.some(x=>w.startsWith(x)||(w.length>=4&&x.startsWith(w)))));
assert.deepEqual([...new Set(missing)],[],'keywords without synonyms');
for(const [q,want] of [['det är tyst','Jag hör inget ljud'],['ljudlös','Jag hör inget ljud'],['segt','Spelet hackar eller är långsamt'],['airpods','Ljudet är fördröjt med mina hörlurar'],['sladd','Hur kopplar jag in min trumpad?'],['trummaskinen syns inte','Spelet hittar inte min enhet'],['belysning','Hur får jag lamporna att lysa?'],['raderat','Mina låtar har försvunnit']]){
  const got=rank(q,false).slice(0,3).map(f=>f[1]);assert(got.includes(want),q+' -> '+got.join(' | '))}
// Ordinary questions must give the right answer first, in both languages, also when misspelt.
const first={sv:[['byta kamera','Hur byter jag kamera?'],['kamrea','Hur byter jag kamera?'],['epilepsi','Blixtar och ljus stör mig'],['bomber','Vad är bomberna?'],['party','Hur turas vi om att spela?'],['spellista','Hur spelar jag flera låtar i rad?'],['karaoke','Hur får jag låttext?'],['loopa','Hur övar jag på en svår del?'],['färgblind','Jag har svårt att se färgerna, eller är vänsterhänt'],['ta bort låt','Hur tar jag bort en låt?'],['spela in','Hur gör jag egna noter?'],['chart studio','Hur gör jag egna noter?'],['ljusshow','Vad är ljusshowen på padsen?'],['2d eller 3d','Vad är skillnaden mellan Förenklad (2D) och Hög (3D)?'],['kalibera','Mina träffar räknas för tidigt eller för sent'],['förlorar hela tiden','Vad är skillnaden mellan No Fail och Utmaning?'],['fjärrkontroll','Kan jag spela på TV?'],['fel noter','Noterna stämmer inte med låten']],
 en:[['change camera','How do I change the camera?'],['flashing lights','Flashes and lights bother me'],['setlist','How do I play several songs in a row?'],['lyrics','How do I get lyrics?'],['privacy','Are my songs or details sent anywhere?'],['nickname','How do I change language or nickname?'],['headphnes','Sound is delayed with my headphones'],['record','Where are my records and achievements?'],['same screen','Can we play against each other on one screen?'],['menu music','How do I turn off the menu music?']]};
for(const l of ['sv','en'])for(const [q,want] of first[l]){const got=rank(q,l==='en').map(f=>f[l==='en'?2:1]);assert.equal(got[0],want,q)}
assert.equal(rank('xqzw',false).length,0);
for(const f of F)assert(f[1]&&f[2]&&f[3]&&f[4]&&rank(f[1],false).slice(0,2).includes(f)&&rank(f[2],true).slice(0,2).includes(f),'its own question must find it: '+f[1]);
console.log('help search tests OK');
