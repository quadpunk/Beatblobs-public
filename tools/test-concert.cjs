// Setlist rules without a browser: stored data, order, stages and the total.
const assert=require('node:assert/strict'),C=require('../app/src/main/assets/www/concert.js');
assert.deepEqual(C.clean(null),[]);
const l=C.clean([{id:'a',name:'x'.repeat(99),songs:[{id:'s1',name:'One',dur:3,scene:'metal-dj',diff:'hard'},{demo:'short',scene:'nowhere',diff:'constructor'},{name:'no id'},null],best:{score:5,date:1}},{id:'a',songs:[]},{id:'<b>',songs:[]},7]);
assert.equal(l.length,1);assert.equal(l[0].name.length,40);assert.deepEqual(l[0].songs.map(s=>[s.id||s.demo,s.scene,s.diff]),[['s1','metal-dj','hard'],['short','','']]);assert.deepEqual([l[0].scene,l[0].diff],['','']);
{const q=C.clean([{id:'q',scene:'auto',diff:'hard',songs:[]},{id:'w',scene:'metal',diff:'x'}]);assert.deepEqual(q.map(x=>[x.scene,x.diff]),[['auto','hard'],['','']])}
{const a=C.autoScenes([2,9,5,8.5,1],'adult');assert.deepEqual(a,C.autoScenes([2,9,5,8.5,1],'adult'));assert.equal(a[0],'ibiza');assert.equal(a[1],'metal');
  for(const th of ['adult','kids'])for(const list of [[],[3],[undefined,undefined,undefined,undefined],[4,4,4,4,4],[1,9,9,9,1,1,undefined,5]]){const s=C.autoScenes(list,th);assert.equal(s.length,list.length);s.forEach((k,i)=>{assert.equal(C.SCENES[k].theme,th);assert(!i||s[i-1]!==k,'no stage twice in a row')})}}assert.equal(l[0].best.score,5);
assert.deepEqual(C.clean(l),l,'stable when read again');
assert.deepEqual(C.move([1,2,3],0,1),[2,1,3]);assert.deepEqual(C.move([1,2,3],0,-1),[1,2,3]);assert.deepEqual(C.move([1,2,3],2,1),[1,2,3]);
const r=(score,acc,notes,o={})=>({score,acc,notes,combo:score/10,...o});
let t=C.total([r(100,1,10),r(200,.5,30)]);assert.deepEqual([t.score,t.acc,t.combo,t.played,t.full],[300,.625,20,2,true]);
t=C.total([r(100,1,10),{skipped:true}]);assert.deepEqual([t.score,t.acc,t.played,t.full],[100,1,1,false]);
for(const o of [{early:true},{failed:true},{auto:true}])assert.equal(C.total([r(1,1,1,o)]).full,false);
assert.equal(C.total([]).full,false);
assert.equal(C.sceneOf('','adult'),null);assert.equal(C.sceneOf('metal-dj').metalAct,'dj');
for(let i=0;i<1;i+=.05){assert.equal(C.sceneOf('random','kids',()=>i).theme,'kids');assert.equal(C.sceneOf('random','adult',()=>i).theme,'adult')}
for(const k of Object.keys(C.SCENE_NAMES))assert(k===''||k==='random'||C.SCENES[k],k);
{ // Party: who plays what, and the table.
  const p=C.cleanParty({on:true,players:[{name:'Anna',diff:'hard'},{name:'anna'},{name:'<b>Bo</b>\u0001',diff:'x'},{name:''},7,null]});
  assert.equal(p.turns,'all');assert.equal(p.players.length,4);assert.equal(new Set(p.players.map(x=>x.name.toLowerCase())).size,4,'every name once');assert(p.players.every(x=>x.name&&!/[<>\u0001]/.test(x.name)));assert.deepEqual(C.cleanParty(p),p);assert.deepEqual(C.cleanParty(null).players,[]);
  const three={turns:'all',players:[{name:'A',diff:'easy'},{name:'B',diff:''},{name:'C',diff:'hard'}]},songs=[{id:'x',diff:'medium'},{id:'y',diff:''}],all=C.rota(songs,three);
  assert.deepEqual(all.map(s=>s.id+s.player+s.diff),['xAeasy','xBmedium','xChard','yB','yChard','yAeasy']);assert.deepEqual(C.rota([{id:'1'},{id:'2'},{id:'3'},{id:'4'}],{...three,turns:'one'}).map(s=>s.player),['A','B','C','A']);
  let t=C.standings(three.players,[r(100,1,10,{player:'A'}),r(300,.9,10,{player:'B'}),r(300,.9,10,{player:'C'})]);assert.deepEqual(t.rows.map(x=>[x.name,x.place]),[['B',1],['C',1],['A',3]]);assert.equal(t.fair,true);
  t=C.standings(three.players,[r(100,1,10,{player:'A'}),r(100,1,10,{player:'A'}),r(150,1,10,{player:'B'}),{skipped:true,player:'C'}]);assert.equal(t.fair,false);assert.deepEqual(t.rows.map(x=>[x.name,x.points]),[['B',150],['A',100],['C',0]],'points per song when not all have played equally many');
}
console.log('PASS concert rules');
