#!/usr/bin/env node
// Testar smeknamnslogiken i index.html (blocket PROFILE-BEGIN … PROFILE-END) utan webbläsare: node tools/test-nickname.cjs
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','app/src/main/assets/www/index.html'),'utf8');
const m=html.match(/\/\* PROFILE-BEGIN \*\/([\s\S]*?)\/\* PROFILE-END \*\//);
assert(m,'PROFILE-blocket hittades inte i index.html');
function sandbox({lang='sv',storage={},stats=[],ach={days:[],unlocked:{}},role=0}={}){
  const mem=new Map(Object.entries(storage));
  const ctx={VS_ROLE:role,versusDisplayName:"",S:{lang},console,crypto:{getRandomValues:a=>{for(let i=0;i<a.length;i++)a[i]=Math.floor(Math.random()*2**32);return a}},
    localStorage:{getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,String(v)),get length(){return mem.size},key:i=>[...mem.keys()][i]??null},
    T:(s,...a)=>a.reduce((t,v,i)=>t.split('{'+i+'}').join(v),s),readSongStats:()=>stats,readAchievements:()=>ach,refreshProfileUI(){}};
  vm.createContext(ctx);vm.runInContext(m[1]+';this.api={cleanNick,nickError,validProfile,readProfile,writeProfile,getNick,randomNick,deviceHasProgress,profileFromBackup,NICK_WORDS};',ctx);
  ctx.mem=mem;return ctx;
}
let n=0;const ok=(c,msg)=>{assert(c,msg);n++};
{ const {api}=sandbox();
  for(const [v,err] of [['',true],['a',true],['ab',false],['x'.repeat(16),false],['x'.repeat(17),true],['  Kalle   Anka ',false],['Åsa-Lena_2.0',false],['<b>',true],['a\u202eb',false],['-start',true],['😀😀',true],['Ünïcode',false]])
    ok(!!api.nickError(v)===err,`nickError(${JSON.stringify(v)}) ska ${err?'ge fel':'vara ok'}`);
  ok(api.cleanNick('  Kalle   Anka  ')==='Kalle Anka','cleanNick komprimerar mellanslag');
  ok(api.cleanNick('a\u200bb\u202ec')==='abc','cleanNick tar bort osynliga/riktningstecken');
  ok(api.validProfile({nick:'Okej',created:5})&&!api.validProfile({nick:'a'})&&!api.validProfile(null)&&!api.validProfile([])&&!api.validProfile({nick:'Okej',created:'x'}),'validProfile');
}
for(const lang of ['sv','en']){
  const {api}=sandbox({lang});let last='';
  for(let i=0;i<3000;i++){const r=api.randomNick(last);ok(!api.nickError(r)&&[...r].length<=16&&r!==last,'slumpnamn giltigt: '+r);last=r}
  const words=api.NICK_WORDS[lang];ok(words.a.length>=10&&words.n.length>=10,'tillräckligt många ord');
}
{ const s=sandbox();ok(!s.api.readProfile()&&s.api.getNick()==='','ingen profil från början');
  ok(s.api.writeProfile({v:1,nick:'Kalle',created:1,changed:1})&&s.api.getNick()==='Kalle'&&JSON.parse(s.mem.get('bb_profile')).nick==='Kalle','skriv/läs');
  const bad=sandbox({storage:{bb_profile:JSON.stringify({nick:'x'})}});ok(bad.api.getNick()==='','ogiltig lagrad profil ignoreras');
  const broken=sandbox({storage:{bb_profile:'{trasig'}});ok(broken.api.getNick()==='','trasig JSON ignoreras');
}
const P=nick=>JSON.stringify({v:1,nick,created:100,changed:100});
{ // ny enhet utan framsteg övertar backupens namn
  const s=sandbox({storage:{bb_profile:P('Tillfällig')}});
  const note=s.api.profileFromBackup({v:1,nick:'Veteran',created:50},s.api.deviceHasProgress());
  ok(s.api.getNick()==='Veteran'&&/Veteran/.test(note),'ny enhet övertar namnet');
  ok(JSON.parse(s.mem.get('bb_profile')).created===50,'created behåller det äldsta datumet');
  // enhet med framsteg behåller sitt namn
  const t=sandbox({storage:{bb_profile:P('Lokal')},stats:[{id:'x'}]});
  const n2=t.api.profileFromBackup({v:1,nick:'Veteran'},t.api.deviceHasProgress());
  ok(t.api.getNick()==='Lokal'&&/Lokal/.test(n2)&&/Veteran/.test(n2),'enhet med framsteg behåller namnet och berättar det');
  const u=sandbox({storage:{bb_profile:P('Lokal'),bb_best_x:'1234'}});ok(u.api.deviceHasProgress(),'bb_best_* räknas som framsteg');
  const v=sandbox({storage:{bb_profile:P('Lokal')},ach:{days:[1],unlocked:{}}});ok(v.api.deviceHasProgress(),'achievement-dagar räknas som framsteg');
  const w=sandbox({storage:{bb_profile:P('Lokal')},ach:{days:[],unlocked:{a:1}}});ok(w.api.deviceHasProgress(),'upplåsta achievements räknas som framsteg');
  ok(!sandbox().api.deviceHasProgress(),'tom enhet har inga framsteg');
  // samma namn, saknat/ogiltigt namn i backup
  const x=sandbox({storage:{bb_profile:P('Samma')},stats:[1]});ok(x.api.profileFromBackup({v:1,nick:'Samma'},true)==='','samma namn: ingen rad');
  ok(x.api.profileFromBackup(undefined,true)===''&&x.api.profileFromBackup({nick:'a'},true)===''&&x.api.getNick()==='Samma','gammal/ogiltig backup rör inte namnet');
  const y=sandbox();ok(y.api.profileFromBackup({v:1,nick:'Första'},false)&&y.api.getNick()==='Första','enhet utan profil får backupens');
}
{const x=sandbox({lang:'en',role:2,storage:{bb_profile:P('Primary')}});ok(x.api.getNick()==='Guest','guest has distinct nickname');ok(!x.api.writeProfile({v:1,nick:'Guest',created:1})&&JSON.parse(x.mem.get('bb_profile')).nick==='Primary','guest cannot replace primary profile');}
console.log(`OK: ${n} kontroller`);
