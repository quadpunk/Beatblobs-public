const fs=require('fs'),vm=require('vm'),assert=require('assert');
const node=()=>({append(){},setAttribute(){},focus(){}});
const ctx={window:{},MutationObserver:class{observe(){}},document:{documentElement:{},head:node(),createElement:node,getElementById:node}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/../app/src/main/assets/www/help.js','utf8'),ctx);
const {rank,SYN,keys}=ctx.window.bbHelpSearch;
const missing=keys.join(' ').split(' ').filter(w=>!['inte','not','in'].includes(w)&&!SYN.some(g=>g.some(x=>w.startsWith(x)||(w.length>=4&&x.startsWith(w)))));
assert.deepEqual([...new Set(missing)],[],'keywords without synonyms');
for(const [q,want] of [['det är tyst','Jag hör inget ljud'],['ljudlös','Jag hör inget ljud'],['segt','Spelet hackar eller är långsamt'],['airpods','Ljudet är fördröjt med mina hörlurar'],['sladd','Hur kopplar jag in min trumpad?'],['trummaskinen syns inte','Spelet hittar inte min enhet'],['belysning','Hur får jag lamporna att lysa?'],['raderat','Mina låtar har försvunnit']]){
  const got=rank(q,false).slice(0,3).map(f=>f[1]);assert(got.includes(want),q+' -> '+got.join(' | '))}
console.log('help search tests OK');
