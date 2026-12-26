/* SPDX-License-Identifier: MIT
 * Generated from index.html by tools/sync-studio.py. Do not edit by hand.
 * ADTOF and its model are loaded separately under their own license.
 */

const INS=[
 {k:'K',name:'Kick',blob:'Bumm',col:0xff5b5b,css:'#ff5b5b'},
 {k:'S',name:'Virvel',blob:'Pang',col:0xffd23f,css:'#ffd23f'},
 {k:'C',name:'Clap',blob:'Klapp',col:0xff9a3c,css:'#ff9a3c'},
 {k:'H',name:'Hi-hat',blob:'Tiss',col:0x3ee0d0,css:'#3ee0d0'},
 {k:'O',name:'Öppen hat',blob:'Tsss',col:0x4aa8ff,css:'#4aa8ff'},
 {k:'L',name:'Låg tom',blob:'Bonk',col:0xa77bff,css:'#a77bff'},
 {k:'T',name:'Hög tom',blob:'Plonk',col:0xff7ad9,css:'#ff7ad9'},
 {k:'X',name:'Crash',blob:'Krasch',col:0x8ff07a,css:'#8ff07a'}];
const IDX=Object.fromEntries(INS.map((x,i)=>[x.k,i]));
// 4 banor: kick | virvel+clap | hats+crash | toms
const GROUP4=[0,1,1,2,2,3,3,2],COL4=[0,1,3,5],COL4NAME=['Kick','Virvel\n+ clap','Hi-hat\n+ crash','Toms'];
// Svårighet = vilka ljud som är med. null = tas bort, annars slås ihop med det ljudet
const FOLD={veryeasy:[0,1,1,3,3,5,5,3],easy:[0,1,1,3,3,5,5,3],medium:[0,1,1,3,3,5,5,3],adv:[0,1,2,3,4,5,6,7],hard:[0,1,2,3,4,5,6,7]};
// Lätt/Mellan/Svår förenklar Expert-noterna med regler inlärda ur hur Clone Hero-charters gör sina lägre nivåer (thinChart)
const DIFF={veryeasy:{thr:.5,gap:.3,glob:.16,spd:.72,hint:'Mycket lätt: en not i taget, aldrig samtidiga slag.'},easy:{thr:.5,gap:.3,glob:.16,spd:.85,hint:'Lätt: bara på taktslagen, oftast en not i taget. Virvel, hi-hat, toms och kick på ettan och trean.'},
            medium:{thr:.4,gap:.12,glob:.07,spd:1,hint:'Mellan: taktslagen och lite åttondelar. Kick, virvel, hi-hat och toms.'},
            adv:{thr:.3,gap:.1,glob:.06,spd:1.1,hint:'Svår: alla 8 ljud, men utan de snabbaste sextondelarna.'},
            hard:{thr:.3,gap:.1,glob:.06,spd:1.15,hint:'Expert: alla upptäckta slag. Om nivån inte har fler spelbara noter än Svår går noterna automatiskt snabbare.'}};
// Inlärt ur 22 Clone Hero-låtar (Expert jämfört med Hard/Medium/Easy): vilka slag charters behåller på varje nivå,
// beroende på ljud, plats i takten (slag/åttondel/sextondel/triol), om kicken sammanfaller med virveln och låtens tempo.
// Färdiga notlistor och låtstatistik cachas här och inte som egenskaper på analysen: de egenskaperna följde annars med när låten
// sparades i Mina låtar, så en gammal notlista kunde komma tillbaka trots att läge eller svårighet bytts
const CCm=new WeakMap(),CC=o=>{let c=CCm.get(o);if(!c)CCm.set(o,c={});return c};
function thinChart(notes,lvl,b0,P,bpmIn){if(lvl==='hard'||!P||notes.length<8)return notes;
  // plats i takten. Två sätt att hitta slagen, och det som lägger flest slag på sextondelsrutnätet vinner:
  // A) ett rutnät som följer pulsen (bra för jämnt tempo), B) fasen skattad lokalt varje sekund (bra för levande trummor som drar i tempot)
  const L=notes.map(n=>Object.assign({},n)).sort((a,b)=>a.t-b.t),st=P/4,W=(game.fixP&&game.fixP.phW)||3;
  const on=L.filter(n=>n.ins<=2),sn=on.filter(n=>n.ins).map(n=>n.t);
  const isFill=n=>{if(!n.ins)return false;const i=sn.indexOf(n.t),a=i>0?n.t-sn[i-1]:9,b=i<sn.length-1?sn[i+1]-n.t:9;return Math.min(a,b)<st*1.5};
  const shiftOf=posOf=>{const c=[0,0,0,0];for(const n of on){if(isFill(n))continue;const q=Math.round(posOf(n.t)*4);c[((q%4)+4)%4]+=1}let bi=0;for(let i=1;i<4;i++)if(c[i]>c[bi])bi=i;return c[bi]>c[0]*1.3?bi/4:0};
  const label=posOf=>{const sh=shiftOf(posOf),out=[];let good=0;
    for(const n of L){const x=posOf(n.t)-sh,k=Math.floor(x),f=x-k,tol=Math.min(.035,P*.08);
      const q4=Math.round(f*4),d4=Math.abs(f*4-q4)*P/4,q3=Math.round(f*3),d3=Math.abs(f*3-q3)*P/3;
      const pc=d4<=tol?(q4%4===0?'b':q4===2?'e':'s'):d3<=tol&&q3%3?'t':'o';if(pc!=='o'&&pc!=='t')good++;out.push([k+(q4===4?1:0),pc])}
    return {out,good}};
  // A) rutnät
  const G=[];{let t=b0;while(t>L[0].t)t-=P;const end=L[L.length-1].t+P,ons=on.map(n=>n.t);let j=0,p=P;
    while(t<end+P){while(j<ons.length&&ons[j]<t-p*.15)j++;let best=null;for(let k=j;k<ons.length&&ons[k]<=t+p*.15;k++)if(best==null||Math.abs(ons[k]-t)<Math.abs(best-t))best=ons[k];
      if(best!=null){const e=best-t;t+=e*.35;p+=e*.05;p=Math.max(P*.96,Math.min(P*1.04,p))}G.push(t);t+=p}}
  let gk=0;const posA=t=>{while(gk>0&&G[gk]>t)gk--;while(gk<G.length-2&&G[gk+1]<=t)gk++;return gk+(t-G[gk])/(G[gk+1]-G[gk])};
  // B) lokal fas
  const t0=L[0].t,t1=L[L.length-1].t,ph=[];let prev=null;
  for(let c=t0;c<=t1+1;c+=1){let x=0,y=0;for(const n of on){if(n.t<c-W)continue;if(n.t>c+W)break;const w=(n.ins?1.5:1)*(1-Math.abs(n.t-c)/(W+1)),a=2*Math.PI*n.t/P;x+=w*Math.cos(a);y+=w*Math.sin(a)}
    let f=x||y?Math.atan2(y,x)/(2*Math.PI)*P:(prev==null?b0:prev);
    for(let it=0;it<2&&(x||y);it++){let sw=0,sd=0;for(const n of on){if(n.t<c-W)continue;if(n.t>c+W)break;const d=n.t-f-Math.round((n.t-f)/P)*P;if(Math.abs(d)<P/10){const w=n.ins?1.5:1;sw+=w;sd+=w*d}}if(sw)f+=sd/sw}
    if(prev!=null){while(f-prev>P/2)f-=P;while(prev-f>P/2)f+=P}else{while(f-b0>P/2)f-=P;while(b0-f>P/2)f+=P}ph.push(f);prev=f}
  const posB=t=>{const k=Math.max(0,Math.min(ph.length-1,t-t0)),i=Math.floor(k),u=k-i,f=i+1<ph.length?ph[i]*(1-u)+ph[i+1]*u:ph[i];return (t-f)/P};
  const A=label(posA);gk=0;const Bm=label(posB),win=Bm.good>A.good*1.03?Bm:A;
  L.forEach((n,i)=>{n._b=win.out[i][0];n._pc=win.out[i][1]});
  if(lvl==='dbg')return L;
  // osäkert rutnät (många slag mellan rutorna): förenkla försiktigare – Svår behåller allt, de andra behåller "övriga" slag
  const unsure=L.filter(n=>n._pc==='o').length/L.length>(game.fixP&&game.fixP.gridU||.1);if(unsure&&lvl==='adv')return notes;
  // bakslag (2 och 4) = den paritet där virveln oftast ligger på slaget
  let ev=0,od=0;for(const n of L)if((n.ins===1||n.ins===2)&&n._pc==='b'){if(n._b%2)od++;else ev++}const back=od>=ev?1:0;
  const bpm=bpmIn||60/P,tb=bpm<100?'slow':bpm<130?'mid':'fast',cat=i=>i===0?'k':i<=2?'s':i<=4?'c':i===7?'x':'t';
  const grp=[];for(const n of L){const g=grp[grp.length-1];if(g&&n.t-g[0].t<.015)g.push(n);else grp.push([n])}
  const out=[];
  for(const g of grp){const has=c=>g.some(n=>cat(n.ins)===c),snr=has('s');let keep=[];
    for(const n of g){const c=cat(n.ins),pc=n._pc,strong=(((n._b%2)+2)%2)!==back;let k=0;
      if(lvl==='adv')k=pc==='o'||(c==='k'?pc!=='s':c==='s'?pc!=='e'&&pc!=='s':c==='c'?pc==='b'||(pc==='e'&&tb!=='fast'):pc==='b'||pc==='e');
      else if(lvl==='medium')k=c==='k'?pc==='b'&&(!snr||strong):c==='s'?pc==='b':c==='c'?pc==='b'||(pc==='e'&&tb==='slow'):c==='x'?pc==='b':pc==='b'||(pc==='e'&&tb==='slow');
      else k=pc==='b'&&(c!=='k'||!snr);
      if(k)keep.push(n)}
    if(lvl==='easy'&&keep.length>1){const pr={s:0,x:1,c:2,t:3,k:4};keep=keep.filter(n=>n.ins!==0).sort((a,b)=>pr[cat(a.ins)]-pr[cat(b.ins)]||b.s-a.s).slice(0,2)}
    else if(keep.length>2){const hands=keep.filter(n=>n.ins!==0).sort((a,b)=>b.s-a.s),kk=keep.filter(n=>n.ins===0);keep=kk.concat(hands.slice(0,lvl==='medium'&&kk.length?1:2))}
    for(const n of keep){delete n._b;delete n._pc;out.push(n)}}
  return out}
function singleNotes(notes,gap=.16){
  const sorted=notes.slice().sort((a,b)=>a.t-b.t),out=[];
  const priority=[6,7,5,2,2,4,4,3];
  for(let i=0;i<sorted.length;){
    const first=sorted[i],end=first.t+gap;let best=first,j=i+1;
    for(;j<sorted.length&&sorted[j].t<end;j++){
      const n=sorted[j];
      if(n.t-first.t<=.045&&(priority[n.ins]||0)>(priority[best.ins]||0))best=n;
    }
    if(!out.length||best.t-out[out.length-1].t>=gap-1e-8)out.push(best);
    i=j;
  }
  return out;
}
function foldNotes(notes,dk){const f=FOLD[dk],out=[],seen=new Set();for(const n of notes){const ins=f[n.ins];if(ins==null)continue;const k=ins+'|'+n.t.toFixed(3);if(seen.has(k))continue;seen.add(k);out.push(Object.assign({},n,{ins,sourceIns:n.sourceIns??n.ins}))}return out}

const LESSONS=[
 {name:'Four on the floor',bpm:120,d:'House och techno. Kicken på varje slag, clap på 2 och 4, öppen hat mellan slagen.',
  p:[{K:'x...x...x...x...',C:'....x.......x...',O:'..x...x...x...x.'}],steps:['K','KO','KOC']},
 {name:'Grundrock',bpm:100,d:'Kick på 1 och 3, virvel på 2 och 4, hi-hat på åttondelar.',
  p:[{K:'x.......x.......',S:'....x.......x...',H:'x.x.x.x.x.x.x.x.'}],steps:['H','HK','HKS']},
 {name:'Disco',bpm:116,d:'Four on the floor med stängd hat på slagen och öppen hat emellan.',
  p:[{K:'x...x...x...x...',S:'....x.......x...',H:'x...x...x...x...',O:'..x...x...x...x.'}],steps:['K','KO','KOS','KOSH']},
 {name:'Boom bap',bpm:90,d:'Klassisk hiphop. Kicken studsar på ”ett-och”.',
  p:[{K:'x......x..x.....',S:'....x.......x...',H:'x.x.x.x.x.x.x.x.'}],steps:['KS','KSH']},
 {name:'Eurodance',bpm:140,d:'90-talsdans: four on the floor, clap, öppna hats och snabba sextondelar.',
  p:[{K:'x...x...x...x...',C:'....x.......x...',O:'..x...x...x...x.',H:'.x.x.x.x.x.x.x.x'}],steps:['K','KC','KCO','KCOH']},
 {name:'Reggaeton',bpm:95,d:'Dembow-rytmen: kick rakt igenom och virveln som haltar.',
  p:[{K:'x...x...x...x...',S:'...x..x....x..x.',H:'x.x.x.x.x.x.x.x.'}],steps:['K','KS','KSH']},
 {name:'Drum & bass',bpm:170,d:'Snabbt tvåsteg. Börja gärna på 70 % tempo.',
  p:[{K:'x.........x.....',S:'....x.......x...',H:'x.x.x.x.x.x.x.x.'}],steps:['KS','KSH']},
 {name:'Fill med toms',bpm:96,d:'En takt rock, sedan en fill över hög och låg tom, och crash på ettan.',
  p:[{K:'x.......x.x.....',S:'....x.......x...',H:'x.x.x.x.x.x.x.x.',X:'x...............'},{K:'x.......',S:'....x...',H:'x.x.x.x.',T:'........x.x.....',L:'............x.x.'}],steps:['KSH','KSHTL','KSHTLX']},
 {name:'Betoningar',bpm:96,d:'Stora noter ska slås hårdare, små noter mjukt. Kräver pads som känner av styrka.',
  p:[{K:'x.......x.......',S:'....X.......X...',H:'X.x.X.x.X.x.X.x.'}],steps:['H','HK','HKS']},
 {name:'Funk med spökslag',bpm:90,d:'Spökslag är små, mjuka virvelslag mellan de stora. De ger groove.',
  p:[{K:'x.....x...x.....',S:'....X..o.o..X..o',H:'x.x.x.x.x.x.x.x.'}],steps:['KS','KSH']},
 // ---- nya banor ----
 {name:'Sextondels-hats',cat:'Grund',st:'pop',bpm:92,d:'Hi-hat på alla sextondelar med betoning på slagen. Bygger uthållighet och jämnhet.',
  p:[{K:'x.......x.......',S:'....x.......x...',H:'X.x.X.x.X.x.X.x.'.replace(/\./g,'x')}],steps:['H','HK','HKS']},
 {name:'Soul backbeat',cat:'Grund',st:'funk',bpm:104,d:'Virveln på alla fyra slag som i 60-talssoul, kicken på ettan och trean.',
  p:[{K:'x.......x.......',S:'x...x...x...x...',H:'x.x.x.x.x.x.x.x.'}],steps:['KS','KSH']},
 {name:'Crash på ettan',cat:'Grund',st:'rock',bpm:100,d:'Rock där varannan takt börjar med crash i stället för hi-hat.',
  p:[{K:'x.......x.x.....',S:'....x.......x...',H:'..x.x.x.x.x.x.x.',X:'x...............'},{K:'x.......x.x.....',S:'....x.......x...',H:'x.x.x.x.x.x.x.x.'}],steps:['KSH','KSHX']},
 {name:'Linjär funk',cat:'Teknik',st:'funk',bpm:92,d:'Inga två ljud samtidigt – händer och fot turas om. Kräver koll på varje sextondel.',
  p:[{K:'x..x....x.x....x',S:'....x.......x...',H:'..x...xx.x.x.x..'}],steps:['KS','KSH']},
 {name:'Tom-groove',cat:'Teknik',st:'latin',bpm:108,d:'Stamgroove där tomsen bär rytmen och kicken går rakt.',
  p:[{K:'x...x...x...x...',L:'x..x..x...x..x..',T:'..x...x...x...x.'}],steps:['KL','KLT']},
 {name:'Dubbelkick',cat:'Rock & metal',st:'metal',bpm:110,d:'Sextondelar på kicken, virvel på 2 och 4 och crash på slagen. Börja på 70 %.',
  p:[{K:'xxxxxxxxxxxxxxxx',S:'....x.......x...',X:'x...x...x...x...'}],steps:['K','KS','KSX']},
 {name:'Punk',cat:'Rock & metal',st:'rock',bpm:170,d:'Snabbt och rakt: kick och virvel växlar på åttondelar.',
  p:[{K:'x...x...x...x...',S:'..x...x...x...x.',H:'x.x.x.x.x.x.x.x.'}],steps:['KS','KSH']},
 {name:'Halvtempo-rock',cat:'Rock & metal',st:'rock',bpm:130,d:'Tungt halvtempo: virveln bara på trean.',
  p:[{K:'x.....x.........',S:'........x.......',H:'x.x.x.x.x.x.x.x.'}],steps:['KS','KSH']},
 {name:'Techno',cat:'Dans',st:'techno',bpm:130,d:'Rak kick, öppen hat mellan slagen och sextondelar på hi-hat.',
  p:[{K:'x...x...x...x...',O:'..x...x...x...x.',H:'.x.x.x.x.x.x.x.x'}],steps:['K','KO','KOH']},
 {name:'Trance',cat:'Dans',st:'house',bpm:138,d:'Four on the floor med clap på 2 och 4 och driv i hatsen.',
  p:[{K:'x...x...x...x...',C:'....x.......x...',O:'..x...x...x...x.',H:'xx.xxx.xxx.xxx.x'}],steps:['K','KC','KCO','KCOH']},
 {name:'UK garage',cat:'Dans',st:'house',bpm:132,d:'Tvåsteg: kicken hoppar över trean, hatsen ligger efter slagen.',
  p:[{K:'x.........x.....',S:'....x.......x...',H:'..x...x...x...x.'}],steps:['KS','KSH']},
 {name:'Trap',cat:'Hiphop & urban',st:'trap',bpm:140,d:'Halvtempo med clap på trean och snabba hi-hat-rullar.',
  p:[{K:'x......x..x.....',C:'........x.......',H:'x.x.x.x.x.xxx.x.'},{K:'x......x..x...x.',C:'........x.......',H:'x.x.x.x.xxxxx.xx'}],steps:['KC','KCH']},
 {name:'Lo-fi hiphop',cat:'Hiphop & urban',st:'hiphop',bpm:80,d:'Lugnt och släpigt med spökslag på virveln.',
  p:[{K:'x.....x...x..x..',S:'....X.....o.X...',H:'x.x.x.x.x.x.x.x.'}],steps:['KS','KSH']},
 {name:'Dubstep',cat:'Hiphop & urban',st:'dnb',bpm:140,d:'Halvtempo: kick på ettan, virvel på trean, mycket luft emellan.',
  p:[{K:'x.........x.....',S:'........x.......',H:'x.x.x.x.x.x.x.x.'}],steps:['KS','KSH']},
 {name:'Breakbeat',cat:'Hiphop & urban',st:'dnb',bpm:150,d:'Synkoperad break med virvelslag som studsar.',
  p:[{K:'x.x.......x.....',S:'....x..x.x..x..x',H:'x.x.x.x.x.x.x.x.'}],steps:['KS','KSH']},
 {name:'Reggae one drop',cat:'Latin & värld',st:'reggae',bpm:76,d:'Ettan är tom – kick och virvel landar tillsammans på trean.',
  p:[{K:'........x.......',S:'........x.......',H:'x.x.x.x.x.x.x.x.'}],steps:['KS','KSH']},
 {name:'Bossa nova',cat:'Latin & värld',st:'latin',bpm:130,d:'Kick i bossamönster, clap som kantslag och hi-hat rakt.',
  p:[{K:'x..xx..xx..xx..x',C:'x..x..x...x..x..',H:'x.x.x.x.x.x.x.x.'}],steps:['KH','KHC']},
 {name:'Afrobeat',cat:'Latin & värld',st:'funk',bpm:110,d:'Rullande kick, virvel som svarar och öppen hat på åttondelen.',
  p:[{K:'x.......x..x....',S:'....x..x....x...',H:'x.xxx.xxx.xxx.xx',O:'.x...x...x...x..'}],steps:['KS','KSH','KSHO']},
 {name:'Cumbia',cat:'Latin & värld',st:'latin',bpm:95,d:'Kick på slagen, virveln på baksidan och hi-hat på efterslagen.',
  p:[{K:'x...x...x...x...',S:'..x...x...x...x.',H:'.x.x.x.x.x.x.x.x'}],steps:['KS','KSH']},
 {name:'Baião',cat:'Latin & värld',st:'latin',bpm:100,d:'Brasiliansk rytm: kick på ett, ett-och-tre och tre.',
  p:[{K:'x..x....x..x....',S:'....x.......x...',H:'x.x.x.x.x.x.x.x.'}],steps:['K','KS','KSH']},
];
LESSONS.forEach(L=>{if(!L.cat)L.cat=/Four|Disco|Eurodance/.test(L.name)?'Dans':/Boom|Reggaeton|Drum/.test(L.name)?(L.name==='Reggaeton'?'Latin & värld':'Hiphop & urban'):/Fill|Betoning|Funk/.test(L.name)?'Teknik':'Grund';
  if(!L.st)L.st={Dans:'house','Hiphop & urban':'hiphop','Latin & värld':'latin',Teknik:'funk',Grund:'rock'}[L.cat]});
if(LESSONS.find(L=>L.name==='Drum & bass'))LESSONS.find(L=>L.name==='Drum & bass').st='dnb';



function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
  for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);
    for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const p=i+k,q=p+len/2,tr=re[q]*cr-im[q]*ci,ti=re[q]*ci+im[q]*cr;
      re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}}
// Sex frekvensband. Varje anslag hittas först, sedan klassas det på sin frekvensprofil och hur länge diskanten ringer.
const FB=[[35,120],[120,300],[300,800],[800,1600],[1600,5000],[7000,16000]];
const TH={k0:.45,k1:.5,sn4:.8,snr:1.15,sn5:.4,cl3:.45,clM:.3,cl5:.35,h5:.45,open:.45,x4:.55,x5:.6,xs:.5,t2:.5,t1:.35,tlow:.9,tomHz:100,hiHz:180};
function classify(o){
  const [b0,b1,b2,b3,b4,b5]=o.f,out=[];
  if(o.ai){ // ADTOF-klasser: 0 kick, 1 virvel, 2 tom, 3 hi-hat, 4 cymbal
    const S2=a=>Math.min(1.5,a*1.6+.1),A=o.ai,lc=o.lc8||0;
    if(A[0]!=null)out.push({ins:0,s:S2(A[0])});
    if(A[1]!=null)out.push({ins:o.susM>=.33&&b5<.3&&b1<.5?2:1,s:S2(A[1])});
    if(A[2]!=null)out.push({ins:lc>=TH.hiHz?6:5,s:S2(A[2])});
    if(A[3]!=null)out.push({ins:o.sus1>=TH.open?4:3,s:S2(A[3])});
    if(A[4]!=null)out.push({ins:7,s:S2(A[4])});
    return out;
  }
  const crash=b5>=TH.x5&&b4>=TH.x4&&o.sus3>=TH.xs;
  const snare=!crash&&b4>=TH.sn4&&b4>=b3*TH.snr&&b5>=TH.sn5&&b3>=.45;            // brus högt upp
  const clap=!crash&&!snare&&b3>=TH.cl3&&b4>=.6&&o.susM>=TH.clM&&b5<TH.cl5;     // mellanregister som klingar kvar
  const lc=o.lc8||0;                                                      // tonhöjd i djupbasen strax efter slaget
  const tom=!clap&&!snare&&lc>=TH.tomHz&&(b1>=TH.t1||b2>=TH.t2)&&b2>=.4&&b5<.35;
  if(b0>=TH.k0&&b1>=TH.k1&&(lc<TH.tomHz||b0>=.95))out.push({ins:0,s:b0});
  if(crash)out.push({ins:7,s:b5});
  if(snare)out.push({ins:1,s:b4});
  if(clap)out.push({ins:2,s:b3});
  if(!crash&&b5>=TH.h5&&!(snare&&b5<b4*1.1))out.push({ins:o.sus1>=TH.open?4:3,s:b5});
  if(tom)out.push({ins:lc<TH.hiHz?5:6,s:Math.max(b1,b2)});
  return out;
}
async function analyze(buf,prog,ai){
  const sr=buf.sampleRate,N=1024,hop=Math.round(sr*.01),len=buf.length;
  const mono=new Float32Array(len);for(let c=0;c<buf.numberOfChannels;c++){const d=buf.getChannelData(c);for(let i=0;i<len;i++)mono[i]+=d[i]/buf.numberOfChannels}
  const frames=Math.max(0,Math.floor((len-N)/hop));
  const win=new Float32Array(N);for(let i=0;i<N;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/(N-1));
  const bin=f=>Math.max(1,Math.min(N/2-1,Math.round(f*N/sr)));
  const E=FB.map(()=>new Float32Array(frames)),C=new Float32Array(frames),C2=new Float32Array(frames); // C = tyngdpunkt 70-500 Hz (låg/hög tom)
  const re=new Float32Array(N),im=new Float32Array(N),cA=bin(70),cB=bin(500);
  for(let fr=0;fr<frames;fr++){
    const o=fr*hop;for(let i=0;i<N;i++){re[i]=mono[o+i]*win[i];im[i]=0}
    fft(re,im);
    FB.forEach(([a,b],k)=>{const A=bin(a),B=bin(b);let s=0;for(let q=A;q<=B;q++)s+=Math.hypot(re[q],im[q]);E[k][fr]=Math.log1p(40*s/(B-A+1))});
    let w=0,ws=0;for(let q=cA;q<=cB;q++){const m=Math.hypot(re[q],im[q]);w+=m;ws+=m*q*sr/N}C[fr]=w?ws/w:0;
    // tonhöjd i djupbasen (35-300 Hz): kick glider ner mot ~45 Hz, golvtom ligger kvar högre
    let w2=0,ws2=0;for(let q=bin(35);q<=bin(300);q++){const m=re[q]*re[q]+im[q]*im[q];w2+=m;ws2+=m*q*sr/N}C2[fr]=w2?ws2/w2:0;
    if(fr%1500===0){prog(.1+.75*fr/frames);await new Promise(r=>setTimeout(r,0))}
  }
  const F=E.map(e=>{const o=new Float32Array(frames);for(let i=3;i<frames;i++)o[i]=Math.max(0,e[i]-Math.max(e[i-1],e[i-2],e[i-3]));
    const s=Array.from(o).filter(v=>v>0).sort((a,b)=>a-b);const n=s.length?s[Math.floor(s.length*.97)]||1:1;for(let i=0;i<frames;i++)o[i]/=n;return o});
  const O=new Float32Array(frames);for(let i=0;i<frames;i++){let s=0;for(const f of F)s+=f[i];O[i]=s}
  const pre=new Float64Array(frames+1);for(let i=0;i<frames;i++)pre[i+1]=pre[i]+O[i];
  const out=[],W=15,E5=E[5];
  const feat=(i,t,aiv)=>{
    const f=F.map(x=>Math.max(x[i-1],x[i],x[i+1],x[i+2],x[i+3]));
    const sus=(e,a,b)=>{let base=1e9,pk=0;for(let k=1;k<=8;k++)base=Math.min(base,e[i-k]);for(let k=0;k<=4;k++)pk=Math.max(pk,e[i+k]);
      const rng=pk-base;return rng<.25?[0,0]:[(e[i+a]-base)/rng,(e[i+b]-base)/rng]};
    const [s1,s3]=sus(E5,9,25),[m1]=sus(E[3],10,10);
    const lo=(C[i+1]+C[i+2]+C[i+3])/3; // Hz
    const o={t,f,sus1:s1,sus3:s3,susM:m1,lo:lo>0?190/lo:1,lc8:(C2[i+8]+C2[i+10])/2};if(aiv)o.ai=aiv;return o};
  if(ai){ // AI-motorn bestämmer var och vad; spelets mått delar upp i 8 ljud
    for(const e of ai){const i=Math.round((e.t*sr-N*.5)/hop);if(i<8||i>=frames-40)continue;out.push(feat(i,e.t,e.ai))}
  }else for(let i=8;i<frames-40;i++){
    const v=O[i];if(v<.6)continue;
    let peak=true;for(let k=-3;k<=3;k++)if(k&&(O[i+k]>v||(k<0&&O[i+k]===v))){peak=false;break}
    if(!peak)continue;
    const a=Math.max(0,i-W),b=Math.min(frames,i+W+1);if(v<(pre[b]-pre[a])/(b-a)*1.3)continue;
    out.push(feat(i,(i*hop+N*.5)/sr+.002));
  }
  prog(.95);
  return out;
}
// Bygger noter för vald svårighet: klassa, filtrera på styrka, glesa ut
// Mönsterbibliotek: kärntakter ur Groove MIDI Dataset (8 ljud × 16 sextondelar, 32 hex-tecken per takt) + spelets egna banor
const GMD_LIB="818008080000aaaa0000000000000000808808080000aaaa0000000000000000818408180000aaa000040000000000000000000000008a8a00000000000000008888ffff00002222000000000000000088880808000000000000bbbb00000000888808080000000000000000bbbb0000802108080000aaaa0000000000000000808008080000ab6b0000000000000000916508080000ffff00000000000000000000000000008888000000000000000080a008080000f7f70000000000000000802208080000aaaa0000000000000000801208480000aaaa00000000000000000000ffff000000000000000000000000808008080000faaa0000000000000000888832320000aaaa0000000000000000888875700000222200000a0f808000008282080000008aaa0000000000000000916008080000aa8a0020000000000000906509080000ffff0000000000000000902409080000ffff00000000000000008165080800000fff0000000000000000802008080000aaaa0000000000000000822008080000aaaa0000000000000000926508080000ffff0000000000000000a02009490000aa8a002000000000000088c812120000a2a20808000000000000898000080000220a002000000000000095100808000088800008000000000000909408080000f7f70000000000000000808008080000aaaa00000000000000008888080800008888000000000000000000000a09000000800000000000000000a020894b0000aaaa0000000000000000802109480000aaaa0000000000000000916048090000aa8a0020000000000000906469490000ffff0000000000000000808008080000ab680002000000000000d02409490000ffff0000000000000000806008080000aaaa0000000000000000a42409490000fffb0000000000000000924825a3000022220000000000000000888809490000aaaa0000000000000000900024a10000baaa00000000000000009020616d0000baaa0000000000000000909000000202eeee0002000000000000929201090000eeee0000000000000000101000400000afbb0000000000000000121215640000abbb0000000000000000080800000800aaea0000000000000000a02009590000fffb0000000000000000888800000808ffff00000000000000008002008000008888000000000000000080004484000089990000000000000000999900000000eaee0000000000000000a03040410000fffa0000000000000000999911910000eeee000000000000000090106d4d0000abab000000000000000000000040000089880000000000000000800001000000898900000000000000000000000000008989000000000000000090104d6d0000abba0000000000000000800800000000090900000000000000008888191900008989000000000000000000000101000089890000000000000000000008a0000008080000000000000000888810020200aaaa0000000000000000800009220000aaaa0000000000000000808008200000aa9a0000000000000000909008020000aae20000000000000000000101020000881800000000000000008000000000009dc80000000000000000888822220000aaaa000000000000000012000000000099a80000000000000000818008080000dddd0000000000000000a8aa08080000c9c90000000000000000404000008888cfdf0000000000000000084800000080cec800000000000000008c94a222000000000000000000000000848422220000aaaa00000000000000008808bbfb00000000000000000000000080808a8a0000000000000000000000008808bfef00000000000000000000000020a049090000a2aa0000000000000000888849490000aaaa0000000096b600009000e70f000088880000000000000000888800003313eeee0000000000000000909043000000b6be000000000000000088800808000000000000aaaa0000000080a00808000000000000000000000000000000000000ffff000000000000000080a000000000ffff0000000000000000888810000000eeee0000000000000000a2a208080000008000000000000000008080000000000808000088880000000080800a8a000008080000000000000000000000000000bbbb0000000000000000888808080000d7cc0020000000000000888800000000dddd332300000000000080800808000008980000000000000000a0a0480800000a8a000000000000000080000000000010000000888800000000000000000000999900000000000000008888080800001818808000000000000080800800000010000000000000000000808088aa0000100000000000000000000001008000008008000000000000000080a0080800000000888800000000000080a049490000a8aa0000000000000000080000200000822a0000000080000000292908080000eaea00000000818100008888bbf7000000000000000000000000802208080000aaa80000000000000000800208080000aaaa000000000000000088880808000000008888000000000000902208080000aaa800000000000000000000faff00000000000000000000000088880000000000000000fffd00000000888800000000ccdc0000000000000000801208080000aaaa00000000000000008888fbfb00000000000000000000000080000808000001c22225000000000000000000000000bbaa0000000000000000803209480000aaaa0000000000000000803009480000aaaa0000000000000000802009480000aaaa0000000000000000802009480000aa2a0000000000000000888000080000aaba0000000000000000818008080000efcd0000000000000000919108080000ddfd0000000000000000918008080000dddd00000000000000009190080800009d9d0000000000000000802408080000aa8a0000000000000000802008000000aa880020000000000000000000000000cecc0000084c0000800081000000000080000000000000008080818100000808fdcf0000000000080000802008080000b7cf0020000000008000a000080900002aff8000000000000000849032080000aaa80000000000000000818108080000fddd000800000000800091520a080000aaa80000000000008000000000000000edd0000000000000000080800808000088880000000000000000828008080000aaaa0000000000000000028008080000aaaa0000000000000000908008080000aaaa000000000000000011a048080000aa0a0000000000000000888822220000000000000000000000008a208208000000000000000000000000888833370000808200000800808000008080aaaa000000000000000000000000f2b2cbea000088aa000000000000000088881ba00000000000008000000f0000a03049490000aaaa0000000000000000802108090000aaaa00000000000000008160682d0000aaaa0000000000000000808008080000b3620000000000000000912408080000feff0100000000000000812e08080000aaaa000000000000000080200c890000aaaa0000000000000000802108280000aaaa0000000000000000828200000000aaaa0000000000000000888835700000222200000a0f00000000888852520000aaaa0000000000000000121255540000abaa0000000000000000902049490000aaaa0000000000000000c22049490000aaaa0000000000000000919108080000dddd000000000000000090004c84000094480000000000000000828025090000aaaa00000000000000009090fffd0000222200000000000000009999f7f60001222200000808000000009999f7f70000222200000808000000009998f7f70000222200000808000000008a45fdff8200222200000000000000008a00ffff0000888800000000000000008888120000002aaa0000000200050000d0d0494d0000aaaa000000000000000080a069490000aaaa000000000000000092204d4d0000aaaa0000000000000000800000800000ee5c00000000000000008000008000005c490000000000000000999900010000fffe00000000000000009999ffff000022220000000000000000999920400000baba0000850a000000000a0a00400000aade00000000000000000a08549d0000aaaa00000000000000000b08d6dd0000aaee0000000000000000080ad5560000aeaa40000000000000001212ffdf080088880000000000000000121255550000aaa800000000000000000a0854950000aaaa000000000000000000800001000089980000000000000000888800900000888800200000000000008020faef020088880000000000000000020200008888aaaa00000000000000009292ffff000022220000000000000000a0a0494900002aaa0000000000000000800022240000baba0000000000000000900049510000aaaa0000000000000000009049490000a82a0000000000000000a0000808000023e200800000000000008120080800000880000000000000000020a208080000888000000000000000002082080800000080000000000000000090a008080000aaaa0000000000000000902008090000aaaa0000000000000000a030094b0000aaaa0000000000000000c02009480000aaaa0000000000000000808008080000a3600002000000000000808008080000a3630000000000000000916a08000000ffe00000000000000000818008180000aaa00004000000000000208208080000aa8a000000000000000002020808000088880000aaaa00000000822008080000a8a8000000000000000030b04d4d0000abab1000000000000000b0304d4d0000abab000000000000000000000001000088890000000000000000000001000000888800000000000000006291000c0000ffeb00000000000000002000000c0000ffeb0000000000000000228000040000dfe100000000000000002480000c0000ffea00000000000000000258d55400002aaa00000000000000002580554d0000aaa200000000000000000000003c000000420000000000000000800800080000ffff0000000000000000888800080000ffff0000000000000000008000000000fd7f00000000000000008000008000000a3c0000000000008000880000800000ff29000000000000000022a20808000088a80000000000000000a22048080000aaaa0000000000000000a0800808000088080000000000000000a22008080000aaaa00000000000000008280080000008aa800000000000000009000000c00007fe300000000000000008000100800006fe100000000000000009200000c00007ff300000000000000008200554c0000aabb0000000000000000000000800000aaaa0000000000000000a03002490000088800000000000000008220090a0000888800000000000088888202080800000808000088a800000000a222080800008888000000000000aaaaa2a2098800000808000000000000aaaa818008080000ffff0000000000000000818028080000fffe0000000000000000818008000000f7ff000000000000000082820808000080880000000000000000a2a2080a000008080000aaaa00a00000a2a208080000aaaa0000000000000000a22208080000aaaa00000000000000008202080a000008080000a8880000000082a2090800002aaa0000000000008000802288880000aaaa0000000000000000800088880000aaab0000000000000000828208080000aaaa0000000000000000a0204d4d00008b8b202000000000000020215f5b0000aaaa0000000000000000a0204d4d00008bab20000000000000008030094800008888000000000000000080000949000022220000000000000000905508080000ffff0000000000000000924008080000ffff0000000000000000888000800000aabb00000000000000008888008000008aba0000000000000000906508080000ffff0000000000000000906008080000ffff00000000000000009261081d000080003ef4000000000000922008080000f7f60000000000000000926008080000f7b700400000000000008200080800008aa80000000000000000922008080000f7c70000000000000000922008080000f7f400000000000000008200000c0000fffb00000000000000009200000c0000fbfb0000000000000000a0a009410800abab000000000000000080a04b4d00008baa200000000000000088884a4a0000ab83000000000000000088884a4a0000abab000000000000000088884a4a00008b8a2020000000000000888808080000abab00000000000000008888094800002aa20000000000008000888809070000a2800020000000000000820008080000888800000000000000008200082800008aaa0000000000000000926408080000fffe0000000000000000906408080000ffff0000000000000000926108080000bffa0000000000000000a02001410800aaa800000000000000002020495f0000aaa00000000000000000802009820000aaa80000000000000000a020094900008a8a20200000000000008800befb0000222200000000000000008088fffd0000a222000000000000000092650808000000003fff000000000000a0300d4b0000aaaa0000000000000000c02209480000aaaa0000000000000000916a08020000ff800000000000000000908008080000aa8a002000000000000095ba924a0000ffb0800a000000000000959093ca0000bea8000a0000000000008000000008109d4800000101000000008000000008008c480000000200000000a0a009420000aaaa000000000000000080a00942000088a20000000000000000a0a04f4f00008a8a000000000000000080204d5300008b8a0020000000000000808008080000aa880020000000000000888808080000844000000000000000008888082800008440000800000000000080a0034300008aaa000000000000000081800808000022220000000000000000850008490000aaaa00000000000000008500080800008a880000000000000000928c35330000aaea0000000000008000888800002da0aaaa00000012d2000000888808080000a2220000000000000000b60208080000eece2222000000000000b60208080000eccc2222000000000000b60208080000cccc2222000000000000a06409120000fffe0002000000000000806409120000faec00020000000000009090cf4f0000abaa0000000000000000a180080800008aaa0000000000000000944008080000ffff0000000000000000944008080000bffe0000000000000000812408080000aaaa1000000000000000812408080000abab1000000000000000a324084900008bae2000000000000000a324084800008b2420000000000000009999ffff0000a22a0000000a000000009090cf4f0000aaaa00000000000000009999f7ff000022220000000a000000009040150d0000aaaa0000000000000000809008080000ddcd0000000000000000809008080000cdcd0000000000000000984935120000aee2000800000000000098483d5200003ee2800800000000000088aa531300002222000020600604000088885313000022220000206006040000a0a00d570000aaaa000000000000000080c0100c0000aaaa000000000000000080c0170d0000aaaa0000000000000000020300800000fc7c0000000000000000020300800000bc780000000000000000929235750000aaaa0000000000000000929235640000aaaa0000000000000000121200001100bdad000000000000000091910808000033630000000000000000919108080000b3620000000000000000b28044080000aaba0000000000000000a2a40d7300002aaa8000000000000000b28044090000aaba00000000000000008888d2d20000afae00000000000000008888f2d20000afaa000000000000000091920fd80000fffe000000000000000091804fd50000bfbe0000000000000000905802020000fcf80008000000000000905802020000b8f80000000000000000a18108080000aaaa0000000000000000820008080000aaaa0000000000000000d0448d380000aaaa0000000000000000212208880000aaaa000000000000000092020c080000aaaa000000000000000090b2694900000000aaaa00000000800080000000000000000000a8ab0140000084001200000000000000aaaa00000000800209080000aaaa0000000000000000800009080000aa00000000000000000080a208080000aaaa0000000000000000911208080000aaaa0000000000000000800009960000aa80000000000000000088aa22230000bbbb00000000000000008aa8277d00003bba00000080000080008020090800002aa80000000000000000aaaa22270000bbbb0000000000000000a0a008080000ffff040000000000000092b208080000aaaa0000000000000000801409890000aaaa0000000000000000a0a408880000aaaa00000000000000008c8cffff0000aaaa04000000000000000000000000001010910900000000000011000a91000020000000000000000000014008200000b4909509000000000000";
const libCache={};
// Groove-lexikon ur MIDI-samlingen (vanliga 1-taktsmönster, räknat en gång per låt). Används som "grammatik": AI:ns svaga,
// osäkra slag tas med där vanliga grooves har ett slag – aldrig slag som inte hörs alls.
let GROOVES=null;const grvCache={};
fetch('grooves.json').then(r=>r.ok?r.json():null).then(j=>{if(j&&j.p){GROOVES=j;for(const k in grvCache)delete grvCache[k]}}).catch(()=>{});
function grooveSets(dk){if(grvCache[dk])return grvCache[dk];if(!GROOVES)return [];const fold=FOLD[dk],out=[],seen=new Set();
  for(let n=0;n<GROOVES.n;n++){const rows=[];for(let k=0;k<8;k++)rows.push(parseInt(GROOVES.p.substr(n*32+k*4,4),16));
    for(const r of [0,4,8,12]){const set=new Set();rows.forEach((m,i)=>{const f=fold[i];if(f==null)return;for(let p=0;p<16;p++)if(m>>(15-p)&1)set.add(f*16+((p-r+16)%16))});
      if(set.size<3)continue;const key=[...set].sort((a,b)=>a-b).join(',');if(seen.has(key))continue;seen.add(key);set.w=Math.log(1+GROOVES.w[n])*(r?.6:1);out.push(set)}}
  return grvCache[dk]=out}
function libSets(dk){if(libCache[dk])return libCache[dk];const fold=FOLD[dk],out=[],seen=new Set();
  const addPat=rows=>{for(const r of [0,4,8,12]){const set=new Set();rows.forEach((m,i)=>{const f=fold[i];if(f==null)return;for(let p=0;p<16;p++)if(m>>(15-p)&1)set.add(f*16+((p-r+16)%16))});
      if(set.size<3)continue;const key=[...set].sort((a,b)=>a-b).join(',');if(!seen.has(key)){seen.add(key);out.push(set)}}};
  for(let i=0;i<GMD_LIB.length;i+=32){const rows=[];for(let k=0;k<8;k++)rows.push(parseInt(GMD_LIB.substr(i+k*4,4),16));addPat(rows)}
  for(const L of LESSONS)for(const bar of L.p){const rows=INS.map(x=>{const st=bar[x.k];if(!st)return 0;let m=0;for(let p=0;p<16;p++)if(st[p]!=='.')m|=1<<(15-p);return m});addPat(rows)}
  return libCache[dk]=out}
// Rättning med låtens upprepningar: takter som liknar varandra jämförs, slag som finns i nästan alla likadana takter fylls i,
// enstaka slag som saknas i alla andra tas bort. Osäkra fall avgörs av mönsterbiblioteket. Rör inget om låten inte följer ett fast tempo.
function refineChart(res0,dk,weak){const dubs=res0.filter(n=>n.dub);let res=res0.filter(n=>!n.dub);
  const ARC=S.cmode!=='accurate';
  const FX=Object.assign({sim:.6,add:.75,amb:.5,lib:.6,fill:.95,del:.1,win:4,lsim:.45,ladd:.6,pll:.2,twin:.85,rare:.25,tw:.35,kmul:1.1,wk:.7,
    gj:.6,grep:.4,wtol:.035,wmin:.08,qz:.03,qzs:.75,ghost:.4},ARC?{add:.6,del:.25}:{gj:.7,grep:.5,wtol:.03,wmin:.1,qz:0,ghost:0},game.fixP||{});
  const P=game.beatDur,b0=game.beat0;game.fixInfo=null;
  if(S.fix===false||!P||res.length<32)return res0;
  const st=P/4;
  // Följ låtens puls med en mjuk fasföljare (PLL), så att levande trummor som drar lite i tempot ändå hamnar rätt i rutnätet
  let phi=0,good=0;
  for(const n of res){const x=(n.t-b0-phi)/st,q=Math.round(x),r=(x-q)*st;if(Math.abs(r)<st*.45)phi+=r*FX.pll;n._g=q;n._phi=phi;n._off=n.t-(b0+phi+q*st);if(Math.abs(n._off)<.035)good++}
  if(good/res.length<.6){game.fixInfo={skip:true};return res0}
  const mkBars=list=>{const bars=new Map();for(const n of list){const bar=Math.floor(n._g/16),k=n.ins*16+(n._g-bar*16);n._k=k;
      if(!bars.has(bar))bars.set(bar,{m:new Map(),phi:[]});const B=bars.get(bar);if(!B.m.has(k))B.m.set(k,n);B.phi.push(n._phi)}return bars};
  const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[a.length>>1]||0};
  const jac=(a,b)=>{let i=0;for(const x of a)if(b.has(x))i++;return i/((a.size+b.size-i)||1)};
  const lib=libSets(dk),best=A=>{let bj=0,bs=null;for(const L of lib){const j=jac(A,L);if(j>bj){bj=j;bs=L}}return [bs,bj]};
  const gap=DIFF[dk].gap*.9;
  const near=(arr,t)=>{let lo=0,hi=arr.length;while(lo<hi){const m=(lo+hi)>>1;if(arr[m]<t)lo=m+1;else hi=m}return Math.min(lo<arr.length?arr[lo]-t:9,lo>0?t-arr[lo-1]:9)};
  const mkNote=(bars,bar,k,src)=>{const B=bars.get(bar),ins=k>>4,pos=k&15,offs=[],ss=[];for(const b of src){const n=bars.get(b)&&bars.get(b).m.get(k);if(n){offs.push(n._off);ss.push(n.s)}}
    const g=bar*16+pos;return {t:b0+med(B.phi)+g*st+med(offs),ins,s:ss.length?med(ss):.5,fix:1,_g:g,_phi:med(B.phi),_off:med(offs)}};
  // 1) hela låten: takter som liknar varandra jämförs
  let bars=mkBars(res),keys=[...bars.keys()].sort((a,b)=>a-b),sets=keys.map(b=>new Set(bars.get(b).m.keys()));
  const add=[],del=new Set(),byIns=Array.from({length:8},()=>[]);for(const n of res)byIns[n.ins].push(n.t);
  const tryAdd=nn=>{const a=byIns[nn.ins];if(near(a,nn.t)<gap)return false;let lo=0;while(lo<a.length&&a[lo]<nn.t)lo++;a.splice(lo,0,nn.t);add.push(nn);return true};
  // En takt som har en nästan likadan "tvilling" som också saknar slaget är en avsiktlig variation (t.ex. intro) – fyll inte i.
  // Har takten ovanliga slag sent i takten (en fill) fylls ingenting i efter fillens början.
  const guard=(A,allSets,cnt,G)=>{const tw=allSets.filter(B=>B!==A&&B.size>=3&&jac(A,B)>=FX.twin);let fillFrom=16;
    if(G>=3)for(const k of A){const p=k&15;if(p>=8&&(cnt.get(k)||0)/G<FX.rare)fillFrom=Math.min(fillFrom,p)}
    return k=>{if((k&15)>=fillFrom)return false;if(!tw.length)return true;let has=0;for(const B of tw)if(B.has(k))has++;return has/tw.length>=FX.tw}};
  keys.forEach((bar,bi)=>{const A=sets[bi];if(A.size<3)return;
    const grp=[];keys.forEach((b2,j)=>{if(j!==bi&&sets[j].size>=3&&jac(A,sets[j])>=FX.sim)grp.push(j)});
    const G=grp.length,cnt=new Map();for(const j of grp)for(const k of sets[j])cnt.set(k,(cnt.get(k)||0)+1);
    const C=new Set(A);if(G>=3)for(const [k,c] of cnt)if(c/G>=.5)C.add(k);
    const [Lb,lj]=best(C),libHas=k=>lj>=FX.lib&&Lb.has(k),ok=guard(A,sets,cnt,G);
    const want=new Set();
    if(G>=3){for(const [k,c] of cnt){const r=c/G;if(!A.has(k)&&ok(k)&&(r>=FX.add||(r>=FX.amb&&libHas(k))))want.add(k)}
      if(G>=5)for(const k of A)if((cnt.get(k)||0)/G<=FX.del&&!libHas(k))del.add(bars.get(bar).m.get(k))}
    else if(lj>=FX.fill)for(const k of Lb)if(!A.has(k)&&ok(k))want.add(k);
    for(const k of want)tryAdd(mkNote(bars,bar,k,grp.map(j=>keys[j])))});
  // 2) närområdet: ett slag som saknas mitt i ett stabilt mönster fylls i om grannakterna (±FX.win) i samma avsnitt har det
  let cur=res.filter(n=>!del.has(n)).concat(add);bars=mkBars(cur);keys=[...bars.keys()].sort((a,b)=>a-b);
  const setOf=b=>bars.get(b)?new Set(bars.get(b).m.keys()):null,allS=keys.map(setOf);
  for(const bar of keys){const A=setOf(bar);if(A.size<3)continue;const nb=[];
    for(let d=-FX.win;d<=FX.win;d++){if(!d)continue;const Bs=setOf(bar+d);if(Bs&&Bs.size>=3&&jac(A,Bs)>=FX.lsim)nb.push(bar+d)}
    if(nb.length<3)continue;const cnt=new Map();for(const b of nb)for(const k of setOf(b))cnt.set(k,(cnt.get(k)||0)+1);
    const ok=guard(A,allS,cnt,nb.length);
    for(const [k,c] of cnt)if(!A.has(k)&&ok(k)&&c/nb.length>=FX.ladd)tryAdd(mkNote(bars,bar,k,nb))}
  // 3) svaga slag på ovanliga platser: ett slag som sällan förekommer på just den platsen i närliggande takter och som AI:n
  // är mycket osäkrare på än låtens säkra slag av samma ljud tas bort (typiskt basgitarr som läcker in som kick)
  cur=res.filter(n=>!del.has(n)).concat(add);bars=mkBars(cur);keys=[...bars.keys()].sort((a,b)=>a-b);
  {const pres=new Map();for(const b of keys)for(const k of bars.get(b).m.keys())pres.set(k,(pres.get(k)||0)+1);
    const strong=Array.from({length:8},()=>[]);for(const b of keys)for(const [k,n] of bars.get(b).m)if(!n.fix&&!n.dub&&pres.get(k)/keys.length>=.5)strong[n.ins].push(n.s);
    const sm=strong.map(a=>a.length>=8?med(a):0);
    for(const bar of keys){const A=setOf(bar);if(!A||A.size<3)continue;const nb=[];
      for(let d=-FX.win;d<=FX.win;d++){const Bs=setOf(bar+d);if(Bs&&Bs.size>=3&&jac(A,Bs)>=FX.lsim)nb.push(Bs)}
      if(nb.length<4)continue;
      for(const [k,n] of bars.get(bar).m){if(n.fix||!sm[n.ins])continue;let c=0;for(const B of nb)if(B.has(k))c++;
        if(c/nb.length<.5&&(n.dub||n.s<sm[n.ins]*FX.wk))del.add(n)}}}
  // osäkra kickar (samtidigt med stark virvel): behåll bara där samma plats har kick i de flesta närliggande takter
  const out=res.filter(n=>!del.has(n)).concat(add);let keptDub=0;
  if(dubs.length){let ph2=0;for(const n of dubs){const x=(n.t-b0)/st;let best=null,bd=9;for(const m of out){const dd=Math.abs(m.t-n.t);if(dd<bd){bd=dd;best=m}}
      const ph=best?best._phi:0,q=Math.round((n.t-b0-ph)/st);n._g=q;n._phi=ph;n._off=n.t-(b0+ph+q*st)}
    const all=mkBars(out.concat(dubs));const ks=[...all.keys()];
    for(const n of dubs){const bar=Math.floor(n._g/16),k=n._k;let c=0,t=0;for(let d=-FX.win;d<=FX.win;d++){if(!d)continue;const B=all.get(bar+d);if(!B||B.m.size<3)continue;t++;if(B.m.has(k))c++}
      if(t>=3&&c/t>=.6){out.push(n);keptDub++}}}
  // 4) groove-grammatik: osäkra slag (under AI:ns tröskel) tas med där låtens egna upprepningar eller vanliga grooves ur
  // MIDI-samlingen säger att ett slag hör hemma – men bara om AI:n faktiskt hörde något svagt just där.
  let wAdd=0;const fold=FOLD[dk];
  if(weak&&weak.length){const CM=[[0],[1,2],[5,6],[3,4],[7,4]],wk=Array.from({length:8},()=>[]);
    for(const w of weak){const fs=new Set();for(const i of CM[w.c]){const f=fold[i];if(f!=null)fs.add(f)}for(const f of fs)wk[f].push(w)}
    for(const L of wk)L.sort((a,b)=>a.t-b.t);
    const offs=out.map(n=>n._off).filter(x=>x!=null),gOff=offs.length?med(offs):0;
    const bars2=mkBars(out),ks=[...bars2.keys()].sort((a,b)=>a-b),sets2=ks.map(b=>new Set(bars2.get(b).m.keys())),grv=grooveSets(dk);
    const have=Array.from({length:8},()=>[]);for(const n of out)have[n.ins].push(n.t);for(const L of have)L.sort((a,b)=>a-b);
    ks.forEach((bar,bi)=>{const A=sets2[bi];if(A.size<3)return;const B=bars2.get(bar),ph=med(B.phi);
      const grp=[];ks.forEach((b2,j)=>{if(j!==bi&&sets2[j].size>=3&&jac(A,sets2[j])>=FX.sim)grp.push(j)});
      const G=grp.length,cnt=new Map();for(const j of grp)for(const k of sets2[j])cnt.set(k,(cnt.get(k)||0)+1);
      let gb=null,gs=0;for(const L of grv){const j=jac(A,L);if(j<FX.gj)continue;const sc=j+.02*L.w;if(sc>gs){gs=sc;gb=L}}
      const ok=guard(A,sets2,cnt,G),cand=new Set();
      if(gb)for(const k of gb)if(!A.has(k))cand.add(k);
      if(G>=3)for(const [k,c] of cnt)if(!A.has(k)&&c/G>=FX.grep)cand.add(k);
      for(const k of cand){if(!ok(k))continue;const ins=k>>4,g=bar*16+(k&15),tg=b0+ph+g*st+gOff,L=wk[ins];if(!L.length)continue;
        let lo=0,hi=L.length;while(lo<hi){const m=(lo+hi)>>1;if(L[m].t<tg-FX.wtol)lo=m+1;else hi=m}
        let bw=null;for(let i=lo;i<L.length&&L[i].t<=tg+FX.wtol;i++)if(L[i].a>=FX.wmin&&(!bw||L[i].a>bw.a))bw=L[i];
        if(!bw||near(have[ins],bw.t)<gap)continue;
        const n={t:bw.t,ins,s:Math.max(DIFF[dk].thr,Math.min(1.5,bw.a*1.6+.1)),fix:1,wk:1,_g:g,_phi:ph,_off:bw.t-(b0+ph+g*st)};
        out.push(n);have[ins].push(bw.t);have[ins].sort((a,b)=>a-b);wAdd++}})}
  // Arcade: spelkänsla före exakthet – slagen läggs exakt i takten, svaga spökslag på virveln tas bort och högst två händer åt gången
  let gDel=0;
  if(ARC){const offs=out.map(n=>n._off).filter(x=>x!=null),gOff=offs.length?med(offs):0;
    if(FX.ghost){const sn=out.filter(n=>n.ins===1&&!n.fix).map(n=>n.s),sm=sn.length>=16?med(sn):0;
      if(sm)for(let i=out.length-1;i>=0;i--){const n=out[i];if(n.ins===1&&n._g!=null&&(((n._g%16)+16)%16)%2===1&&n.s<sm*FX.ghost){out.splice(i,1);gDel++}}}
    // bara raka låtar: ligger för många slag mellan sextondelarna (swing, trioler) rörs inget
    if(FX.qz){const q=out.filter(n=>n._off!=null),tight=q.filter(n=>Math.abs(n._off-gOff)<.02).length/(q.length||1);
      if(tight>=FX.qzs)for(const n of q)if(Math.abs(n._off-gOff)<FX.qz)n.t=b0+n._phi+n._g*st+gOff}
    out.sort((a,b)=>a.t-b.t);
    for(let i=0;i<out.length;){let j=i;while(j<out.length&&out[j].t-out[i].t<.02)j++;
      const hands=out.slice(i,j).filter(n=>n.ins!==0).sort((a,b)=>b.s-a.s);
      if(hands.length>2){for(const n of hands.slice(2)){out.splice(out.indexOf(n),1);gDel++}j-=hands.length-2}
      i=j}}
  game.fixInfo={add:add.length+wAdd,del:del.size+dubs.length-keptDub+gDel};
  return out.sort((a,b)=>a.t-b.t)}
/* Hard keeps nearly everything in songs whose slides or loose drumming give no clear grid, and was then the same chart as Expert. In songs with
 * plenty of notes it is thinned to about five in six: first what follows closest after another hit, cymbals before toms and kicks, soft before
 * strong. Crashes and strong snares stay, and never do two hits in a row disappear. */
const HARD_SHARE=.90,HARD_GOAL=.83;
function easeHard(notes,expert){
  if(expert.length<60||notes.length<=expert.length*HARD_SHARE)return notes;
  const span=notes[notes.length-1].t-notes[0].t;if(expert.length/Math.max(1,span)<2)return notes;
  const G=[];for(const n of notes){const g=G[G.length-1];if(g&&n.t-g.t<.015)g.n.push(n);else G.push({t:n.t,n:[n]})}
  const free=[];G.forEach((g,i)=>{const gap=i?g.t-G[i-1].t:9;for(const n of g.n){
    if(n.ins===7||(n.ins===1||n.ins===2)&&(n.acc||0)>=0)continue;
    free.push([Math.min(1,gap/.5)+(n.ins===3||n.ins===4?0:n.ins===0?.35:.5)+(n.acc<0?-.25:n.acc>0?.3:0)+(g.n.length>1?-.12:0)+i*1e-7,i,n])}});
  free.sort((a,b)=>a[0]-b[0]);const gone=new Set(),hit=new Set();let left=notes.length-Math.round(expert.length*HARD_GOAL);
  for(const [,i,n] of free){if(left<=0)break;if(hit.has(i)||hit.has(i-1)||hit.has(i+1))continue;gone.add(n);hit.add(i);left--}
  return notes.filter(n=>!gone.has(n));
}
function buildChart(onsets,diffKey){
  if(diffKey==='veryeasy'){const easy=buildChart(onsets,'easy');return singleNotes(easy.length?easy:foldNotes(buildChart(onsets,'hard'),'veryeasy'))}
  if(diffKey!=='hard'&&DIFF[diffKey]){const k2='L|'+diffKey;const base=buildChart(onsets,'hard');if(CC(onsets).cl&&CC(onsets).cl.k===k2&&CC(onsets).cl.base===base)return CC(onsets).cl.res;
    const thin=thinChart(base,diffKey,game.beat0,game.beatDur),res=foldNotes(diffKey==='adv'?easeHard(thin,base):thin,diffKey);CC(onsets).cl={k:k2,base,res};return res}
  const key=diffKey+'|'+(S.fix!==false)+'|'+(S.cmode||'arcade')+'|'+!!GROOVES+'|'+game.beatDur+'|'+game.beat0+'|'+JSON.stringify(game.fixP||0);
  if(CC(onsets).cc&&CC(onsets).cc.key===key){game.fixInfo=CC(onsets).cc.info;return CC(onsets).cc.res}
  const res=refineChart(buildChartRaw(onsets,diffKey),diffKey,onsets.weak);CC(onsets).cc={key,res,info:game.fixInfo};return res}
// Låtanpassning av AI-tolkningen: jämför med låtens egna nivåer i stället för fasta gränser.
// Kick samtidigt med stark virvel måste vara lika stark som låtens vanliga kickar (annars är det bas/gitarr som läckt in),
// och öppen hat kräver att klangen är bland de längsta i låten (distade gitarrer får annars alla hats att se öppna ut).
function songStats(onsets){if(CC(onsets).st)return CC(onsets).st;const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:0},q=(a,p)=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(a.length*p))]:0};
  const ai=onsets.filter(o=>o.ai);const kA=ai.filter(o=>o.ai[0]!=null&&(o.ai[1]||0)<.3).map(o=>o.ai[0]),hs=ai.filter(o=>o.ai[3]!=null).map(o=>o.sus1);
  // Ride: AI:ns cymbalklass tar både crash och ride. Cymbalslag som kommer tätt (grannar inom 0,7 s på båda sidor) är ride → spelas på öppen hi-hat
  const cy=ai.filter(o=>o.ai[4]!=null);for(let i=0;i<cy.length;i++){const a=i>0?cy[i].t-cy[i-1].t:9,b=i<cy.length-1?cy[i+1].t-cy[i].t:9;cy[i]._ride=a<.7&&b<.7}
  return CC(onsets).st={kick:kA.length>=16?med(kA):0,open:hs.length>=16?Math.max(TH.open,q(hs,.9)):TH.open}}
function buildChartRaw(onsets,diffKey){
  const D=DIFF[diffKey],fold=FOLD[diffKey],last=new Array(8).fill(-9),res=[],SS=songStats(onsets);
  for(const o of onsets){
    const here=[];
    for(const c0 of classify(o)){let c=c0;
      let dub=0;if(o.ai){if(c.ins===0&&(o.ai[1]||0)>=.6&&o.ai[0]<SS.kick*((game.fixP&&game.fixP.kmul)||.8))continue;if(c.ins===7&&o._ride&&!(game.fixP&&game.fixP.noride))c={ins:4,s:c.s};}const ins=fold[c.ins];if(ins==null||c.s<D.thr)continue;
      if(o.t-last[ins]<D.gap||here.some(h=>h.ins===ins))continue;here.push(dub?{t:o.t,ins,s:c.s,dub}:{t:o.t,ins,s:c.s})}
    if(!here.length)continue;
    here.sort((a,b)=>b.s-a.s);
    const maxChord=diffKey==='easy'?1:2,sure=here.filter(h=>!h.dub),keep=sure.slice(0,maxChord).concat(diffKey==='easy'?[]:here.filter(h=>h.dub).slice(0,1));if(!keep.length)continue;
    const prev=res[res.length-1];
    if(prev&&o.t-prev.t<D.glob&&o.t-prev.t>.001){if(keep[0].s>prev.s*1.3&&!res.some(r=>r.t===prev.t&&r!==prev)){res.pop();last[prev.ins]=-9}else continue}
    for(const k of keep){last[k.ins]=k.t;res.push(k)}
  }
  return res;
}


function fineBeat(raw,P0){const use=raw.filter(o=>o.ai?(o.ai[0]!=null||o.ai[1]!=null):classify(o).some(c=>c.ins<=1)).map(o=>o.t);if(use.length<16)return null;
  const R=p=>{let x=0,y=0;for(const t of use){const a=2*Math.PI*t/p;x+=Math.cos(a);y+=Math.sin(a)}return [Math.hypot(x,y),Math.atan2(y,x)]};
  let bp=P0,br=R(P0);for(let p=P0*.96;p<=P0*1.04;p+=.0002){const r=R(p);if(r[0]>br[0]){br=r;bp=p}}let ph=br[1]/(2*Math.PI)*bp;if(ph<0)ph+=bp;return {P:bp,ph}}
function estimateBeat(raw){
  let ts=raw.filter(o=>o.ai?o.ai[0]!=null:classify(o).some(c=>c.ins===0)).map(o=>o.t);if(ts.length<8)ts=raw.map(o=>o.t);if(ts.length<8)return {P:.5,ph:0};
  // grovt tempo: autokorrelation av en pulståg (kick och virvel starkast, hi-hat svagare) – tålig mot synkoper och trioler,
  // där slagets längd bekräftas av dubbla längden (en takthalva) och ett mjukt förval runt 115 BPM avgör mellan oktaver
  let P=.5;{const ev=[],sv=[];for(const o of raw){if(o.ai){const w=(o.ai[0]!=null?1:0)+(o.ai[1]!=null?1:0)+(o.ai[3]!=null?.4:0)+(o.ai[2]!=null||o.ai[4]!=null?.3:0);if(w)ev.push([o.t,w]);if(o.ai[1]!=null)sv.push([o.t,1])}else ev.push([o.t,1])}
    if(ev.length>=16){const N=Math.ceil(ev[ev.length-1][0]*100)+3,mk=E=>{const x=new Float32Array(N);for(const [t,w] of E){const i=Math.round(t*100);x[i]+=w;x[i+1]+=w*.5;if(i)x[i-1]+=w*.5}return x},
        acf=x=>{const A=new Float32Array(321);let mx=1e-9;for(let L=20;L<=320;L++){let s=0;for(let i=0;i+L<N;i++)s+=x[i]*x[i+L];A[L]=s;if(s>mx)mx=s}for(let L=20;L<=320;L++)A[L]/=mx;return A};
      const A=acf(mk(ev)),As=sv.length>=16?acf(mk(sv)):null,g=(A,L)=>{L=Math.round(L);return L>=20&&L<=320?A[L]:0};let best=-1;
      // virveln på 2 och 4 (period två slag, inte varje slag) avgör vilken oktav som är slaget; mjukt förval runt 115 BPM
      for(let L=29;L<=75;L++){const bpm=6000/L,sn=As?Math.max(0,g(As,2*L)-.5*g(As,L)):0,sc=(g(A,L)+.5*g(A,2*L)+.25*g(A,4*L)+sn)*Math.exp(-.5*Math.pow(Math.log2(bpm/115)/.8,2));if(sc>best){best=sc;P=L/100}}}
    else{const h=new Float32Array(300);for(let i=1;i<ts.length;i++){const d=ts[i]-ts[i-1];if(d>.25&&d<1.5)h[Math.round(d*200)]+=1}
      let bi=0;for(let i=1;i<299;i++){const v=h[i-1]+h[i]*2+h[i+1];if(v>(h[bi-1]||0)+h[bi]*2+(h[bi+1]||0))bi=i}
      P=bi/200||.5;while(60/P<85)P/=2;while(60/P>170)P*=2}}
  // finjustera tempot: grovsökningen ovan har bara 5 ms upplösning, vilket ger ~10 ms fel per takt. Sök det tempo där kick och virvel
  // ligger mest samlat på slagen (längsta resultantvektor), i steg om 0,1 ms.
  const tb=raw.filter(o=>o.ai?(o.ai[0]!=null||o.ai[1]!=null):classify(o).some(c=>c.ins<=1)).map(o=>o.t),use=tb.length>=16?tb:ts;
  const R=p=>{let x=0,y=0;for(const t of use){const a=2*Math.PI*t/p;x+=Math.cos(a);y+=Math.sin(a)}return [Math.hypot(x,y),Math.atan2(y,x)]};
  let bp=P,br=R(P);for(let p=P*.985;p<=P*1.015;p+=.0001){const r=R(p);if(r[0]>br[0]){br=r;bp=p}}P=bp;
  let ph=br[1]/(2*Math.PI)*P;if(ph<0)ph+=P;
  return {P,ph};
}
/* ================= Sång: när sjunger någon? =================
   Only for the singer on Ultra's Metal stage. Runs in a background thread on the device, stands still while a song is played, and is
   kept with the song. Audio, chart, clock and score are never touched. Without a result the singer follows a fixed plan. */
let vocalJob=null;
function vocalInfo(text=''){const e=$('vocalInfo'),on=!!text&&ultraOn()&&adultStyle()==='metal'&&metalAct()==='band';e.hidden=!on;e.textContent=on?text:''}
function vocalFound(buf,list){if(game.buf!==buf)return;game.vocals={buf,list,run:null,plan:null};vocalInfo(list.length?T('Sångaren på scenen följer sången i låten.'):T('Ingen sång hittades. Sångaren peppar publiken i stället.'))}
async function startVocals(){
  startTimeline();
  const V=window.BBVocals,buf=game.buf,rec=game.songRec;
  if(vocalJob&&vocalJob.buf!==buf){vocalJob.api?.stop();vocalJob=null}
  if(buf&&rec&&!VS_ROLE){await songLyrics(buf,rec);if(game.buf!==buf)return}
  if(!V||!buf||!rec||VS_ROLE||!ultraOn()){vocalInfo();return}
  if(game.lyrics?.lines){if(vocalJob){vocalJob.api?.stop();vocalJob=null}vocalFound(buf,BBLyrics.voices(game.lyrics.lines,buf.duration));game.vocals.lyrics=true;vocalInfo(T('Sångaren på scenen följer låttexten.'));return}
  if(game.vocals?.buf===buf){vocalFound(buf,game.vocals.list);return}
  vocalInfo();if(vocalJob)return;
  const demo=rec.demo?V.DEMOS[rec.demoKey]:null;if(demo){vocalFound(buf,demo);return}
  const job=vocalJob={buf,api:null};
  try{
    const saved=rec.id?(await lib.get(rec.id))?.vocals:null;if(vocalJob!==job)return;
    if(saved?.v===V.VERSION&&Array.isArray(saved.list)){vocalFound(buf,saved.list);return}
    if(navigator.deviceMemory<3)return; // too little memory for a network beside the game
    job.api=V.analyse(buf,{busy:()=>game.on||game.mode==='load',progress:p=>{if(vocalJob===job&&game.buf===buf)vocalInfo(T('Lyssnar efter sången, till sångaren på scenen… {0} %',Math.round(p*100)))}});
    const list=await job.api.promise;if(!list||vocalJob!==job)return;
    vocalFound(buf,list);if(rec.id)await lib.patch(rec.id,{vocals:{v:V.VERSION,list}});
  }catch(e){console.warn('Vocal analysis unavailable',e);if(vocalJob===job)vocalInfo()}
  finally{if(vocalJob===job)vocalJob=null}
}
/* What the singer should do in this picture; null = unknown. */
// The menu music has no vocals: hands and hair only, mouth closed.
const MENU_CUE=Object.freeze({mic:false,voice:false,since:99,left:99,hush:true});
function singerCue(){
  const V=window.BBVocals,run=game.playback;if(!V||game.free||game.calRun||game.lesson||!run)return null;
  const t=Number.isFinite(game.vClk)?game.vClk:game.lastSt||0;
  if(game.vocals?.buf===game.buf){const v=game.vocals;if(v.run!==game.runId){v.run=game.runId;v.plan=V.plan(v.list,run)}return V.at(v.plan,t)}
  // The analysis stands still during play. What it had time for is used; after that the singer rests while there are no drums and otherwise follows the fixed plan.
  if(!Array.isArray(game.raw))return null;
  let g=singerGuess;if(g?.run!==game.runId||g.buf!==game.buf){const k=vocalJob?.buf===game.buf&&vocalJob.api?.known()||{list:[],until:0};
    g=singerGuess={run:game.runId,buf:game.buf,until:k.until,plan:V.plan(k.list,run),band:V.plan(V.band(game.raw.map(n=>n.t)),run)}}
  const L=run.b-run.a,at=run.a+(L>0?(Math.max(0,t)*run.rate)%L:0);if(at<g.until)return V.at(g.plan,t);
  const c=V.at(g.band,t);return c.mic?null:c;
}
let singerGuess=null;
/* The first time a song is played with the singer on stage: a short wait, so the beginning is known. Saved with the song afterwards. */
async function waitVocals(limit=6000){
  if(!vocalJob||vocalJob.buf!==game.buf||!ultraOn()||adultStyle()!=='metal'||metalAct()!=='band')return;
  const job=vocalJob,g=game.seg,goal=Math.min(g.b,g.a+75),end=performance.now()+limit;$('sceneLoadingLabel').textContent=T('Lyssnar efter sången…');
  while(vocalJob===job&&game.mode==='song'&&performance.now()<end){const u=job.api?.known().until||0;if(u>=goal)break;sceneStep(.2+.4*Math.min(1,u/goal));await new Promise(r=>setTimeout(r,120))}
  if(!$('sceneLoading').hidden)$('sceneLoadingLabel').textContent=T('Förbereder låten…');
}

const GM={35:0,36:0,38:1,40:1,37:1,39:2,42:3,44:3,46:4,41:5,43:5,45:5,47:6,48:6,50:6,49:7,51:7,52:7,55:7,57:7,59:7};

const ADULT_LANE_COLORS=Object.freeze([0x42df64,0xf34d5a,0xffd947,0x459bff,0xff973d,0xaf82ff,0x3cddd4,0xff75ca]);

function readMidi(buf){const d=new DataView(buf);let p=0;const str=n=>{let r='';for(let i=0;i<n;i++)r+=String.fromCharCode(d.getUint8(p+i));p+=n;return r};
  const u32=()=>{const v=d.getUint32(p);p+=4;return v},u16=()=>{const v=d.getUint16(p);p+=2;return v},vlq=()=>{let v=0,b;do{b=d.getUint8(p++);v=(v<<7)|(b&127)}while(b&128);return v};
  if(str(4)!=='MThd')throw new Error(T('ingen MIDI-fil'));const hl=u32(),fmt=u16(),nt=u16(),div=u16();p=8+hl;const tracks=[];
  for(let t=0;t<nt&&p<d.byteLength;t++){if(str(4)!=='MTrk')break;const len=u32(),end=p+len;let tick=0,run=0,name='';const ev=[];
    while(p<end){tick+=vlq();let st=d.getUint8(p);if(st<128)st=run;else{p++;if(st<240)run=st}
      if(st===255){const ty=d.getUint8(p++),l=vlq();if(ty===6){let x='';try{x=new TextDecoder('utf-8').decode(new Uint8Array(d.buffer,d.byteOffset+p,l))}catch(_){}ev.push({tick,marker:x})}if(ty===3||ty===1){let x='';for(let i=0;i<l;i++)x+=String.fromCharCode(d.getUint8(p+i));if(ty===3)name=x;else ev.push({tick,text:x})}if(ty===81)ev.push({tick,tempo:(d.getUint8(p)<<16)|(d.getUint8(p+1)<<8)|d.getUint8(p+2)});if(ty===88&&l>=2)ev.push({tick,num:d.getUint8(p),den:2**d.getUint8(p+1)});p+=l}
      else if(st===240||st===247){p+=vlq()}
      else{const c=st&240,ch=st&15,a=d.getUint8(p),b=(c===192||c===208)?0:d.getUint8(p+1);p+=(c===192||c===208)?1:2;
        if(c===144&&b>0)ev.push({tick,on:a,ch,vel:b});else if(c===128||(c===144&&b===0))ev.push({tick,off:a,ch})}}
    p=end;tracks.push({name,ev})}
  return {div,tracks}}
function tickTimer(tempos,div){tempos=tempos.slice().sort((a,b)=>a.tick-b.tick);if(!tempos.length||tempos[0].tick>0)tempos.unshift({tick:0,tempo:500000});
  const seg=[];let sec=0;for(let i=0;i<tempos.length;i++){seg.push({tick:tempos[i].tick,sec,spt:tempos[i].tempo/1e6/div});if(i+1<tempos.length)sec+=(tempos[i+1].tick-tempos[i].tick)*tempos[i].tempo/1e6/div}
  return tick=>{let s=seg[0];for(const x of seg)if(x.tick<=tick)s=x;else break;return s.sec+(tick-s.tick)*s.spt}}
// Rock Band/Clone Hero: expert 96 kick (95 = dubbelkick), 97 virvel, 98 gul, 99 blå, 100 grön; tom-markörer 110–112 gör gul/blå/grön till tom
// "Disco flip" ([mix 3 drumsNd]): i de avsnitten byter röd (virvel) och gul (hi-hat) plats i Rock Band-charts
function rbDrums(tr,tt){const ev=tr.ev,marks={110:[],111:[],112:[]},open={},flips=[];let fs=null;
  for(const e of ev){if(e.text==null)continue;const m=e.text.match(/mix\s*3\s*drums\d+(d?)/);if(!m)continue;if(m[1]==='d'){if(fs==null)fs=e.tick}else if(fs!=null){flips.push([fs,e.tick]);fs=null}}
  if(fs!=null)flips.push([fs,Infinity]);const flip=t=>flips.some(([a,b])=>t>=a&&t<b);
  for(const e of ev){if(e.on>=110&&e.on<=112)open[e.on]=e.tick;if(e.off>=110&&e.off<=112&&open[e.off]!=null){marks[e.off].push([open[e.off],e.tick]);open[e.off]=null}}
  const isTom=(n,t)=>marks[n].some(([a,b])=>t>=a&&t<b),out=[];
  for(const e of ev){if(e.on==null||e.on<95||e.on>100)continue;const t=tt(e.tick);let ins;
    if(e.on<=96)ins=0;else if(e.on===97)ins=flip(e.tick)?3:1;else if(e.on===98)ins=isTom(110,e.tick)?6:flip(e.tick)?1:3;else if(e.on===99)ins=isTom(111,e.tick)?5:4;else ins=isTom(112,e.tick)?5:7;
    out.push({t,ins,vel:e.vel})}return out}
function gmDrums(tracks,tt){const out=[];for(const tr of tracks)for(const e of tr.ev){if(e.on==null||e.ch!==9)continue;const ins=GM[e.on];if(ins!=null)out.push({t:tt(e.tick),ins,vel:e.vel})}return out}
function parseChartText(txt){const sec={};let cur=null;for(const line of txt.split(/\r?\n/)){const l=line.trim();const m=l.match(/^\[(.+)\]$/);if(m){cur=m[1];sec[cur]=[];continue}if(cur&&l&&l!=='{'&&l!=='}')sec[cur].push(l)}
  const res=+((sec.Song||[]).map(l=>l.match(/^Resolution\s*=\s*(\d+)/)).find(Boolean)||[0,192])[1];
  const tempos=(sec.SyncTrack||[]).map(l=>l.match(/^(\d+)\s*=\s*B\s+(\d+)/)).filter(Boolean).map(m=>({tick:+m[1],tempo:6e10/(+m[2])}));
  const tt=tickTimer(tempos,res),dr=sec.ExpertDrums||sec.HardDrums||[];const notes=[],cym=new Set();
  const flips=[];let fs=null;for(const l of dr){const e=l.match(/^(\d+)\s*=\s*E\s+"?mix[ _]3[ _]drums\d+(d?)/);if(!e)continue;if(e[2]==='d'){if(fs==null)fs=+e[1]}else if(fs!=null){flips.push([fs,+e[1]]);fs=null}}if(fs!=null)flips.push([fs,Infinity]);
  const flip=t=>flips.some(([a,b])=>t>=a&&t<b);
  for(const l of dr){const m=l.match(/^(\d+)\s*=\s*N\s+(\d+)/);if(!m)continue;const tk=+m[1],n=+m[2];if(n>=66&&n<=68)cym.add(tk+':'+(n-64));else notes.push([tk,n])}
  return notes.map(([tk,n])=>{let ins;if(n===0||n===32)ins=0;else if(n===1)ins=flip(tk)?3:1;else if(n===2)ins=cym.has(tk+':2')?(flip(tk)?1:3):6;else if(n===3)ins=cym.has(tk+':3')?4:5;else if(n===4)ins=cym.has(tk+':4')?7:5;else return null;return {t:tt(tk),ins}}).filter(Boolean)}
// Lägg notarket rätt mot ljudfilen: sök den förskjutning där flest kick/virvel-slag sammanfaller med AI:ns slag i låten
function alignChart(notes,raw){const on=raw.map(o=>o.t).sort((a,b)=>a-b),key=notes.filter(n=>n.ins<=1).map(n=>n.t);if(!key.length||!on.length)return {off:0,score:0};
  const hit=(off,tol)=>{let c=0,j=0;for(const t of key){const x=t+off;while(j<on.length&&on[j]<x-tol)j++;if(j<on.length&&Math.abs(on[j]-x)<=tol)c++}return c};
  let best=0,bs=-1;for(let off=-8;off<=8;off+=.01){const c=hit(off,.03);if(c>bs){bs=c;best=off}}
  let b2=best,s2=-1;for(let off=best-.012;off<=best+.012;off+=.001){const c=hit(off,.012);if(c>s2){s2=c;b2=off}}
  return {off:b2,score:bs/key.length}}

const BBCHART_VERSION=2,CHART_LIMIT=100000,CHART_MIDI_TRACK='MIDI-Beat Drum Chart';
const CHART_GM=[36,38,39,42,46,45,50,49];
function chartClean(notes,dur,strict=false){
  if(!Array.isArray(notes)||notes.length>CHART_LIMIT)throw Error(T('Ogiltig notfil'));
  const out=[];
  for(const n of notes){
    if(!n||!Number.isFinite(n.t)||!Number.isInteger(n.ins)||n.ins<0||n.ins>7||n.t<0||n.t>=dur){
      if(strict)throw Error(T('Ogiltig notfil'));continue
    }
    out.push({t:n.t,ins:n.ins,acc:n.acc>0?1:n.acc<0?-1:0,s:1})
  }
  out.sort((a,b)=>a.t-b.t||a.ins-b.ins);
  return out.filter((n,i)=>!i||n.ins!==out[i-1].ins||Math.abs(n.t-out[i-1].t)>1e-7)
}
const CHART_LEVELS=['veryeasy','easy','medium','adv','hard'];
function firstChartNotes(charts){if(!charts)return null;return [...CHART_LEVELS].reverse().map(k=>charts[k]).find(n=>Array.isArray(n)&&n.length)||null}
function customNotesFor(g,d){
  if(!g.useCustom)return null;
  if(g.calRun)return g.custom?.length?g.custom:null;
  if(g.songRec?.customCharts)return g.songRec.customCharts[d]?.length?g.songRec.customCharts[d]:null;
  return g.custom?.length?g.custom:null
}
function chartSource(g){return customNotesFor(g,S.diff)||buildChart(g.raw,S.diff)}
function chartProjectLevels(notes,g,grid=null){
  const stored=grid?.charts||(g.useCustom?g.songRec?.customCharts:null);
  return stored?{...stored,[S.diff]:notes}:null
}
function chartHasProjectNotes(notes,g,grid=null){
  return !!(notes.length||firstChartNotes(chartProjectLevels(notes,g,grid)))
}
function chartExportNick(){
  if(typeof getNick==='function')return getNick();
  try{const n=JSON.parse(localStorage.getItem('bb_profile')||'null')?.nick;return typeof n==='string'&&/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(n)&&[...n].length<=16?n:''}catch(e){return ''}
}
function chartDocument(notes,g,grid=null){
  const levels=chartProjectLevels(notes,g,grid);
  grid=grid||(g.useCustom?g.songRec?.chartGrid:null);
  const encode=n=>chartClean(n,g.dur).map(({t,ins,acc})=>({t,ins,acc}));
  const base={format:'BeatBlobsChart',version:levels?BBCHART_VERSION:1,song:String(g.song||''),duration:g.dur,
    bpm:60/(grid?.beat||g.beatDur||.5),beatOffset:grid?.offset??g.beat0??0,difficulty:S.diff};
  const nick=chartExportNick();if(nick)base.author=nick;
  if(levels){base.charts=Object.fromEntries(CHART_LEVELS.filter(k=>Object.hasOwn(levels,k)).map(k=>[k,encode(levels[k])]))}
  else base.notes=encode(notes);
  const tl=chartGridTempoList(grid);if(tl){base.tempos=tl.map(({t,bpm,num,den})=>({t,bpm,num,den}));if(base.charts)base.version=3}
  const ml=chartGridMarkerList(grid);if(ml?.length)base.markers=ml.map(({t,name})=>({t,name}));
  return base
}
function chartReadDocument(text,dur){
  const d=JSON.parse(text);
  if(!d||d.format!=='BeatBlobsChart'||![1,BBCHART_VERSION,3].includes(d.version)||!Number.isFinite(d.duration)||d.duration<=0)throw Error(T('Ogiltig notfil'));
  if(Math.abs(d.duration-dur)>.75)throw Error(T('Notfilen har en annan låtlängd. Kontrollera att du valt rätt ljudfil.'));
  const decode=n=>chartClean(chartClean(n,d.duration,true),dur,true);
  let charts=null,notes,diff=CHART_LEVELS.includes(d.difficulty)?d.difficulty:'hard';
  if(d.version===1)notes=decode(d.notes);
  else{
    if(!d.charts||typeof d.charts!=='object'||Array.isArray(d.charts)||Object.keys(d.charts).some(k=>!CHART_LEVELS.includes(k)))throw Error(T('Ogiltig notfil'));
    charts=Object.fromEntries(CHART_LEVELS.filter(k=>Object.hasOwn(d.charts,k)).map(k=>[k,decode(d.charts[k])]));
    if(!Object.hasOwn(charts,diff))diff=CHART_LEVELS.find(k=>Object.hasOwn(charts,k))||'hard';
    notes=charts[diff]||[];
  }
  const grid=Number.isFinite(d.bpm)&&d.bpm>=30&&d.bpm<=400&&Number.isFinite(d.beatOffset)&&d.beatOffset>=0&&d.beatOffset<=dur?{beat:60/d.bpm,offset:d.beatOffset}:null;
  if(grid){const tl=chartGridTempos(d.tempos,dur,grid.offset,grid.beat),mk=chartGridMarkers(d.markers,dur);if(tl)grid.tempos=tl;if(mk.length)grid.markers=mk}
  return {notes,grid,charts,diff}
}
function chartMarkers(){return Array.isArray(ce.markers)?ce.markers:[]} // Studio ersätter denna med sina sektionsmarkörer; spelet bevarar bara dem som följer med chartens grid.
// Tempokarta och markörer följer med chartGrid (spelets editor visar och bevarar dem, Studio redigerar dem).
const GRID_TEMPOS_MAX=64,GRID_MARKERS_MAX=200;
function chartGridTempos(list,dur,offset,beat){
  const src=Array.isArray(list)?list:[];if(!src.length)return null;
  const ok=s=>s&&Number.isFinite(s.t)&&Number.isFinite(s.bpm)&&s.bpm>=30&&s.bpm<=400;
  const sig=s=>({num:Number.isInteger(s?.num)&&s.num>=1&&s.num<=16?s.num:4,den:[2,4,8,16].includes(s?.den)?s.den:4});
  const out=[{t:offset,bpm:60/beat,...sig(src[0])}];
  for(const s of src.slice(1).filter(ok).filter(s=>s.t>offset+1e-6&&s.t<dur).sort((a,b)=>a.t-b.t).slice(0,GRID_TEMPOS_MAX))out.push({t:s.t,bpm:s.bpm,...sig(s)});
  return out.length>1||out[0].num!==4||out[0].den!==4?out:null
}
function chartGridMarkers(list,dur){
  if(!Array.isArray(list))return [];
  return list.filter(m=>m&&Number.isFinite(m.t)&&m.t>=0&&m.t<dur).slice(0,GRID_MARKERS_MAX).map(m=>({t:m.t,name:String(m.name??'').slice(0,40)})).sort((a,b)=>a.t-b.t)
}
function chartGridTempoList(grid){
  if(!grid)return null;
  if(grid===ce){const s=tmSegs();return s.length>1||s[0].num!==4||s[0].den!==4?s.map(({t,bpm,num,den})=>({t,bpm,num,den})):null}
  return Array.isArray(grid.tempos)&&grid.tempos.length?grid.tempos:null
}
function chartGridMarkerList(grid){return !grid?null:grid===ce?chartMarkers():grid.markers||null}
function chartMidiBytes(notes,dur,beat,segs=tmExportSegs(),markers=chartMarkers(),offset=ce.offset){
  const ppq=1920,tempoOf=b=>Math.max(150000,Math.min(2000000,Math.round(b*1e6))),tempo=segs?tempoOf(60/segs[0].bpm):tempoOf(beat||.5),tick=segs?t=>Math.round(tmBeatAt(t,segs)*ppq):t=>Math.round(t*ppq*1e6/tempo);
  const bytes=[],events=[],vlq=n=>{const out=[n&127];while((n=Math.floor(n/128))>0)out.unshift((n&127)|128);return out};
  const name=Array.from(CHART_MIDI_TRACK,c=>c.charCodeAt(0));
  bytes.push(0,255,3,name.length,...name,0,255,81,3,(tempo>>16)&255,(tempo>>8)&255,tempo&255);
  const nick=chartExportNick();if(nick){const credit=Array.from(new TextEncoder().encode('Chart by '+nick));bytes.push(0,255,2,...vlq(credit.length),...credit)}
  // Taktstart (rutnätets början) sparas som textevent så att den överlever återimport; andra program ignorerar den.
  const bo=Number.isFinite(offset)&&offset>.0005?Array.from('BBOFFSET '+offset.toFixed(4),c=>c.charCodeAt(0)):[];if(bo.length)bytes.push(0,255,1,bo.length,...bo);
  if(segs)segs.forEach((g,i)=>{const k=Math.round(g.b*ppq),tp=tempoOf(60/g.bpm);events.push({t:k,order:-2,data:[255,88,4,g.num,Math.round(Math.log2(g.den)),24,8]});if(i)events.push({t:k,order:-1,data:[255,81,3,(tp>>16)&255,(tp>>8)&255,tp&255]})});
  for(const m of markers||[]){const nm=Array.from(new TextEncoder().encode(String(m.name??'').slice(0,40)));if(Number.isFinite(m.t)&&m.t>=0)events.push({t:Math.max(0,tick(m.t)),order:-1,data:[255,6,...vlq(nm.length),...nm]})}
  for(const n of chartClean(notes,dur)){
    const k=CHART_GM[n.ins],on=tick(n.t),off=Math.max(on+1,tick(n.t+.022));
    events.push({t:on,order:1,data:[0x99,k,n.acc>0?120:n.acc<0?38:85]},{t:off,order:0,data:[0x89,k,0]})
  }
  events.sort((a,b)=>a.t-b.t||a.order-b.order);let last=0;
  for(const e of events){bytes.push(...vlq(e.t-last),...e.data);last=e.t}
  bytes.push(0,255,47,0);
  const h=[77,84,104,100,0,0,0,6,0,0,0,1,ppq>>8,ppq&255,77,84,114,107,(bytes.length>>>24)&255,(bytes.length>>>16)&255,(bytes.length>>>8)&255,bytes.length&255];
  const result=new Uint8Array(h.length+bytes.length);result.set(h);result.set(bytes,h.length);return result
}
let chartFileBusy=false;
async function chartExport(notes,midi=false,grid=null,statusId='impInfo'){
  if(chartFileBusy)return;chartFileBusy=true;
  const status=msg=>$(statusId).textContent=msg;let writer;
  try{
    if(midi?!notes.length:!chartHasProjectNotes(notes,game,grid))throw Error(T('Inga noter att exportera.'));
    const suffix=midi?'mid':'bbchart',label=String(game.song||'Chart').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70)||'Chart';
    const name='MIDI-Beat-'+label+'-'+(!midi&&chartProjectLevels(notes,game,grid)?'all-levels':S.diff)+'.'+suffix;
    const eg=grid||(game.useCustom?game.songRec?.chartGrid:null),tl=chartGridTempoList(eg),segs=tl?tmBuild([{...tl[0],t:0},...tl.slice(1)]):null,mOffset=Number.isFinite(eg?.offset)?eg.offset:Number.isFinite(game.beat0)?game.beat0:0;
    const bytes=midi?chartMidiBytes(notes,game.dur,eg?.beat||game.beatDur,segs,chartGridMarkerList(eg)||[],mOffset):new TextEncoder().encode(JSON.stringify(chartDocument(notes,game,grid)));
    status(T('Välj var notfilen ska sparas…'));
    writer=await bbWriter(name,midi?'MIDI drum chart':'MIDI-Beat chart',midi?'audio/midi':'application/json');await writer.write(bytes);await writer.close();
    status(T(writer.download?'Nedladdning startad: {0}. Kontrollera att filen har sparats.':'Notfil sparad: {0}',name))
  }catch(e){if(writer)try{await writer.abort()}catch(_){}status(e.name==='AbortError'?T('Avbrutet.'):T('Kunde inte spara notfilen: {0}',e.message||e))}
  finally{chartFileBusy=false;ceSync()}
}
function chartReplace(notes,replacement,a,b,dur){
  return chartClean([...notes.filter(n=>n.t<a||n.t>=b),...replacement.filter(n=>n.t>=a&&n.t<b)],dur)
}
function chartPaste(notes,copy,at,dur){
  return chartReplace(notes,copy.notes.map(n=>({...n,t:n.t+at})),at,Math.min(dur,at+copy.length),dur)
}
// Tempokarta (F8): ce.tempos=[{t,bpm,num,den}] sorterad på t. Första segmentet styrs alltid av ce.offset/ce.beat,
// så utan ce.tempos (spelet) eller med ett enda segment beter sig allt som förut.
function tmBuild(raw){const out=[];for(let i=0;i<raw.length;i++){const s=raw[i],num=s.num||4,den=s.den||4,o={t:s.t,bpm:s.bpm,num,den,bl:num*4/den,b:0,bar0:0};if(i){const p=out[i-1];o.b=p.b+(s.t-p.t)*p.bpm/60;o.bar0=p.bar0+Math.ceil((o.b-p.b)/p.bl-1e-6)}out.push(o)}return out}
function tmSegs(){const list=Array.isArray(ce.tempos)&&ce.tempos.length?ce.tempos:[{num:4,den:4}];return tmBuild(list.map((s,i)=>i?s:{...s,t:ce.offset,bpm:60/ce.beat}).filter((s,i)=>!i||s.t>ce.offset+1e-6))}
function tmSegAt(t,segs=tmSegs()){let i=0;while(i+1<segs.length&&segs[i+1].t<=t+1e-9)i++;return segs[i]}
function tmSegOfBeat(b,segs=tmSegs()){let i=0;while(i+1<segs.length&&segs[i+1].b<=b+1e-9)i++;return segs[i]}
function tmBeatAt(t,segs=tmSegs()){const s=tmSegAt(t,segs);return s.b+(t-s.t)*s.bpm/60}
function tmTimeOfBeat(b,segs=tmSegs()){const s=tmSegOfBeat(b,segs);return s.t+(b-s.b)*60/s.bpm}
// Segment för export: första tempot förlängs bakåt till tid 0 (tick 0 = 0 s i MIDI och .chart). null när det bara finns ett segment.
function tmExportSegs(){const s=tmSegs();return s.length>1||s[0].num!==4||s[0].den!==4?tmBuild([{...s[0],t:0},...s.slice(1)]):null}
function chartSnap(t,step,offset,dur){
  let x;
  if(step&&ce.tempos&&ce.tempos.length>1){const segs=tmSegs(),sb=step/ce.beat;x=tmTimeOfBeat(Math.round(tmBeatAt(t,segs)/sb)*sb,segs)}
  else x=step?offset+Math.round((t-offset)/step)*step:t;
  return Math.max(0,Math.min(Math.max(0,dur-.000001),x))
}
const ce={page:'notes',laneView:'all',panMode:false,selectMode:false,selection:new Set(),noteCopy:null,lastTap:null,notes:[],undo:[],redo:[],copy:null,dirty:false,busy:false,start:0,cursor:0,span:4,zoomBars:2,beat:.5,offset:0,a:0,b:0,src:null,bus:null,playStart:0,playEnd:0,playClock:0,loop:false,lastDraw:0,drag:null,pinch:null,touches:new Map(),geom:null,status:'',record:null};
function ceLaneRange(view){return view==='low'?{first:0,count:4}:view==='high'?{first:4,count:4}:{first:0,count:8}}
function ceShowPage(page,stop=true){
  if(!['notes','grid','range','actions'].includes(page)||ce.busy)return;
  if(stop&&page!==ce.page&&ce.src)ceStop();
  ceCancelDrag();ce.page=page;$('chartedit').dataset.ceActive=page;
  for(const b of $('chartedit').querySelectorAll('[data-ce-tab]')){const active=b.dataset.ceTab===page;b.classList.toggle('sel',active);b.setAttribute('aria-pressed',String(active))}
  if(game.mode==='chartedit'){ceSync();scheduleMenuFit();requestAnimationFrame(ceDraw)}
}
function ceSetLaneView(value){ceCancelDrag();ce.laneView=['low','high'].includes(value)?value:'all';$('ceLaneView').value=ce.laneView;ceDraw()}
function ceClearHold(d){if(d?.holdTimer!=null){clearTimeout(d.holdTimer);d.holdTimer=null}}
function ceCancelDrag(){
  const d=ce.drag,ids=new Set(ce.touches.keys());if(d)ids.add(d.id);
  ceClearHold(d);ce.drag=null;ce.pinch=null;ce.touches.clear();ce.lastTap=null;
  for(const id of ids)try{$('ceGrid').releasePointerCapture(id)}catch(_){}
}
function ceHoldNote(d){
  if(ce.drag!==d||d.moved||!d.note||game.mode!=='chartedit'||ce.busy)return;
  d.holdTimer=null;d.held=true;ce.lastTap=null;ce.panMode=false;ce.selectMode=true;
  if(!ce.selection.has(ceKey(d.note)))ce.selection=new Set([ceKey(d.note)]);
  d.kind='group';d.group=ceSelected();d.keys=new Set(d.group.map(ceKey));ce.cursor=d.note.t;ceSync();ceDraw()
}
// Pointer-based double-tap detection works on mouse, pen and touchscreen;
// a first tap only moves the cursor or selects, never mutates the chart.
function ceTap(d,e){
  if(!d.cell||d.forcedPan||d.held||d.add){ce.lastTap=null;return false}
  const target=ceKey(d.note||d.cell),now=Number.isFinite(e.timeStamp)?e.timeStamp:performance.now(),last=ce.lastTap;
  const sameTarget=last&&(last.target===target||(!ceStep()&&!d.note&&!last.note&&last.ins===d.cell.ins));
  if(sameTarget&&last.type===e.pointerType&&now-last.time>=0&&now-last.time<=380&&Math.hypot(last.x-e.clientX,last.y-e.clientY)<=(e.pointerType==='touch'?24:12)){
    ce.lastTap=null;ce.cursor=d.cell.t;
    if(d.note)ceCommit(ce.notes.filter(n=>n!==d.note));else ceCommit([...ce.notes,d.cell]);
    return true
  }
  ce.lastTap={target,note:!!d.note,ins:d.cell.ins,type:e.pointerType,time:now,x:e.clientX,y:e.clientY};ce.cursor=d.note?.t??d.cell.t;return false
}
function ceSetPan(value){ceCancelDrag();ce.panMode=!!value;if(value)ce.selectMode=false;ceSync();ceDraw()}
function ceSetSelect(value){ceCancelDrag();ce.selectMode=!!value;if(value)ce.panMode=false;ceSync();ceDraw()}
function ceKey(n){return n.ins+':'+n.t}
function ceSelected(){return ce.notes.filter(n=>ce.selection.has(ceKey(n)))}
function ceSelectNotes(notes){ce.selection=new Set(notes.map(ceKey));ceSync();ceDraw()}
function ceClearSelection(){ceSelectNotes([])}
function ceNoteClick(d){
  if(d.note){
    const key=ceKey(d.note);
    if(d.add){if(ce.selection.has(key))ce.selection.delete(key);else ce.selection.add(key)}
    else if(!ce.selection.has(key))ce.selection=new Set([key]);
    ce.cursor=d.note.t;
  }else if(d.cell){
    if(!d.add)ce.selection.clear();
    ce.cursor=d.cell.t;
  }
}
function ceNoteHeight(g,span=ce.span){return 1.5*Math.max(4,Math.min(10,g.lh*(ceStep()||ce.beat/4)/span*.58))}
// Validate a block atomically: no clipping and no accidental replacement of existing notes.
function cePlaceBlock(base,block){
  if(!block.length||base.length+block.length>CHART_LIMIT||block.some(n=>n.t<0||n.t>=game.dur||n.ins<0||n.ins>7)){ceMessage(T('Notgruppen får inte plats här.'));return false}
  for(const n of block){for(let i=chartLowerBound(base,n.t-1e-7);i<base.length&&base[i].t<=n.t+1e-7;i++){if(base[i].ins===n.ins){ceMessage(T('Notgruppen överlappar befintliga noter. Välj en annan position.'));return false}}}
  return ceCommit([...base,...block],block)
}
function ceCopyNotes(cut=false){
  if(ce.busy)return;const notes=ceSelected();if(!notes.length)return;
  const anchor=notes[0].t;ce.noteCopy=notes.map(n=>({...n,t:n.t-anchor}));
  if(cut)ceCommit(ce.notes.filter(n=>!ce.selection.has(ceKey(n))));
  ceMessage(T(cut?'{0} noter utklippta.':'{0} noter kopierade. Tryck på tidslinjalen eller en tom ruta där du vill klistra in.',notes.length));ceSync()
}
function cePasteNotes(){
  if(ce.busy||!ce.noteCopy?.length)return;
  const at=chartSnap(ce.cursor,ceStep(),ce.offset,game.dur);
  const block=ce.noteCopy.map(n=>({...n,t:n.t+at}));
  if(cePlaceBlock(ce.notes,block)){ceSetSelect(true);ceMessage(T('{0} noter inklistrade.',block.length))}
}
function ceDeleteNotes(){if(!ce.busy&&ce.selection.size)ceCommit(ce.notes.filter(n=>!ce.selection.has(ceKey(n))))}
function ceGroupPreview(d,p){
  const g=d.g,notes=d.group,step=ceStep(),minT=notes[0].t,maxT=notes[notes.length-1].t;
  let dt=(d.p.y-p.y)/g.lh*d.span,minDt=-minT,maxDt=game.dur-.000001-maxT,moveBeats=null;
  if(step&&ce.tempos&&ce.tempos.length>1){
    // Tempokarta: flytta i slag, inte sekunder, så att varje not stannar på rutnätet i sitt eget segment.
    const segs=tmSegs(),sb=step/ce.beat,b0=tmBeatAt(minT,segs),b1=tmBeatAt(maxT,segs);
    const lo=Math.ceil((tmBeatAt(0,segs)-b0)/sb-1e-9),hi=Math.floor((tmBeatAt(game.dur-.000001,segs)-b1)/sb+1e-9);
    const want=Math.round((tmBeatAt(Math.max(0,Math.min(game.dur-.000001,minT+dt)),segs)-b0)/sb);
    moveBeats=(lo<=hi?Math.max(lo,Math.min(hi,want)):0)*sb
  }
  else if(step){const lo=Math.ceil((minDt-1e-9)/step),hi=Math.floor((maxDt+1e-9)/step);dt=Math.max(lo,Math.min(hi,Math.round(dt/step)))*step}
  else dt=Math.max(minDt,Math.min(maxDt,dt));
  let minLane=7,maxLane=0;for(const n of notes){minLane=Math.min(minLane,n.ins);maxLane=Math.max(maxLane,n.ins)}
  const dl=Math.max(-minLane,Math.min(7-maxLane,Math.round((p.x-d.p.x)/g.lw)));
  if(moveBeats!=null){const segs=tmSegs();return notes.map(n=>({...n,t:Math.max(0,tmTimeOfBeat(tmBeatAt(n.t,segs)+moveBeats,segs)),ins:n.ins+dl}))}
  return notes.map(n=>({...n,t:Math.max(0,n.t+dt),ins:n.ins+dl}))
}
function ceMarquee(d,p){
  const g=d.g,clampX=x=>Math.max(g.left,Math.min(g.left+g.lw*g.count-.001,x)),clampY=y=>Math.max(g.top,Math.min(g.bottom,y));
  const x1=clampX(d.p.x),x2=clampX(p.x),y1=clampY(d.p.y),y2=clampY(p.y);
  const lane=x=>g.first+Math.floor((x-g.left)/g.lw),lo=Math.min(lane(x1),lane(x2)),hi=Math.max(lane(x1),lane(x2));
  const a=Math.min(g.at(y1),g.at(y2)),b=Math.max(g.at(y1),g.at(y2));
  return {x1,x2,y1,y2,a,b,lo,hi,notes:ce.notes.slice(chartLowerBound(ce.notes,a-1e-8),chartLowerBound(ce.notes,b+1e-8)).filter(n=>n.ins>=lo&&n.ins<=hi)}
}
function ceText(id,value){const el=$(id),e=el.querySelector?.('[data-icon-label]')||el;if(e.textContent!==value)e.textContent=value}
function ceMessage(msg){ce.status=msg;ceText('ceStatus',msg)}
function chartLowerBound(notes,t){let a=0,b=notes.length;while(a<b){const m=(a+b)>>1;if(notes[m].t<t)a=m+1;else b=m}return a}
function ceStep(){const n=+$('ceSnap').value;return n?ce.beat*4/n:0}
const CE_ZOOM_PRESETS=[.0625,.125,.25,.5,1,2,4,8,16,32];
function ceLimitSpan(span){return Math.max(Math.min(game.dur,ce.beat/4),Math.min(game.dur,ce.beat*128,span))}
function ceViewSpan(){const value=$('ceZoom').value,bars=value==='custom'?ce.zoomBars:(+value||2);return ceLimitSpan(ce.beat*4*bars)}
function ceZoomLabel(span=ce.span){
  const beats=span/ce.beat,n=beats<4?beats:beats/4,v=String(Math.round(n*100)/100);
  if(Math.abs(beats-1)<1e-6)return T('1 slag');
  if(Math.abs(beats-4)<1e-6)return T('1 takt');
  return T(beats<4?'{0} slag':'{0} takter',v)
}
function ceSyncZoom(){
  ce.zoomBars=ce.span/(ce.beat*4);
  const preset=CE_ZOOM_PRESETS.find(v=>Math.abs(v-ce.zoomBars)<1e-7),custom=$('ceZoomCustom');
  if(preset!==undefined){$('ceZoom').value=String(preset);if(!custom.hidden)custom.hidden=true}
  else {if(custom.hidden)custom.hidden=false;ceText('ceZoomCustom',ceZoomLabel());$('ceZoom').value='custom'}
  const max=Math.max(0,game.dur-ce.span);$('ceSeek').max=String(max);$('ceSeek').value=String(ce.start)
}
// Zoom only the time viewport; musical timestamps, selection, grid and undo history stay intact.
function ceZoomTo(span,anchor,fraction=.5){
  if(ce.busy||!Number.isFinite(span)||!Number.isFinite(anchor))return false;
  fraction=Math.max(0,Math.min(1,fraction));ce.span=ceLimitSpan(span);
  ce.start=ceBoundStart(anchor-fraction*ce.span);ce.lastTap=null;ceSyncZoom();ceDraw();return true
}
function ceZoomAt(span,fraction=.5){ceStop();return ceZoomTo(span,ce.start+ce.span*fraction,fraction)}
function ceTimeMarks(start,end){const marks=[];for(let t=Math.ceil(start/10-1e-8)*10;t<=end+1e-8;t+=10)marks.push(t);return marks}
function ceBoundStart(t){return Math.max(0,Math.min(Math.max(0,game.dur-ce.span),t))}
function ceSetRange(a,b){
  ce.a=Math.max(0,Math.min(game.dur,Number(a)||0));ce.b=Math.max(ce.a,Math.min(game.dur,Number(b)||0));
  $('ceA').value=ce.a.toFixed(3);$('ceB').value=ce.b.toFixed(3)
}
function ceSync(){
  if(game.mode!=='chartedit')return;
  $('ceUndo').disabled=ce.busy||!ce.undo.length;$('ceRedo').disabled=ce.busy||!ce.redo.length;
  $('cePaste').disabled=ce.busy||!ce.copy;$('ceSave').disabled=ce.busy||chartFileBusy||!ce.notes.length;
  for(const id of ['ceExport','ceMidi','ceTestRange','ceTestAll'])$(id).disabled=ce.busy||chartFileBusy||!ce.notes.length;
  $('ceBack').disabled=ce.busy||chartFileBusy;
  for(const id of ['ceLaneView','cePanMode','ceSelectMode','ceA','ceB','ceBpm','ceOffset','ceZoom','ceSnap','ceDiff','ceWindow','ceAll','ceCopy','ceDelete','ceQuantize','ceRestore','cePrev','ceNext','cePlay','ceSeek','ceLoop'])$(id).disabled=ce.busy;
  ceText('cePanMode',T('Flytta vy'));
  $('cePanMode').setAttribute('aria-pressed',String(ce.panMode));
  $('ceSelectMode').setAttribute('aria-pressed',String(ce.selectMode));
  ceText('ceSelectMode',T('Markera')+(ce.selection.size?' ('+ce.selection.size+')':''));
  $('ceSelectMode').setAttribute('aria-label',ce.selection.size?T('{0} markerade',ce.selection.size):T('Markera noter'));
  for(const id of ['ceNoteCopy','ceNoteCut','ceNoteDelete'])$(id).disabled=ce.busy||!ce.selection.size;
  $('ceNotePaste').disabled=ce.busy||!ce.noteCopy?.length;
  $('ceGrid').style.cursor=ce.drag?.kind==='pan'&&ce.drag.moved?'grabbing':ce.panMode?'grab':'crosshair';
  ceText('cePlay',T(ce.src?'Stoppa':'Spela upp'));$('ceSeek').value=String(ce.start);
  ceText('ceClock',mmss(ce.cursor)+' / '+mmss(game.dur));
  ceText('ceSong',game.song+' · '+ce.notes.length+' '+T('noter')+(ce.dirty?' *':''));studioSync()
}
function ceCommit(next,selected=[]){
  if(ce.busy)return false;
  if(ce.src)ceStop();
  let clean;try{clean=chartClean(next,game.dur)}catch(e){ceMessage(e.message);return false}ce.undo.push(ce.notes);if(ce.undo.length>25)ce.undo.shift();
  ce.notes=clean;ce.selection=new Set(selected.map(ceKey));ce.redo=[];ce.dirty=true;ceMessage('');ceSync();ceDraw();return true
}
function ceUndo(redo=false){
  const src=redo?ce.redo:ce.undo,dst=redo?ce.undo:ce.redo;if(!src.length||ce.busy)return;
  if(ce.src)ceStop();
  dst.push(ce.notes);ce.notes=src.pop();ce.selection.clear();ce.dirty=true;ceMessage('');ceSync();ceDraw()
}
function ceStop(){
  const src=ce.src,bus=ce.bus;ce.src=ce.bus=null;studioStopSounds();
  if(src){src.onended=null;try{src.stop()}catch(_){}try{src.disconnect();bus?.disconnect()}catch(_){}}
  ceSync()
}
function ceGo(t,moveView=true){
  ce.lastTap=null;ceStop();ce.cursor=Math.max(0,Math.min(game.dur,t));if(moveView)ce.start=ceBoundStart(ce.cursor);
  ceSync();ceDraw()
}
function cePan(delta){
  if(ce.busy)return;
  ce.lastTap=null;ceStop();ce.start=ceBoundStart(ce.start+delta);ce.cursor=ce.start;ceSync();ceDraw()
}
function chartEditorTick(now){
  if(!ce.src||now-ce.lastDraw<33)return;ce.lastDraw=now;
  let t=ce.playStart+Math.max(0,ctx.currentTime-ce.playClock)*(ce.rate||1);
  if(ce.loop)t=ce.playStart+(t-ce.playStart)%(ce.playEnd-ce.playStart);
  ce.cursor=Math.min(ce.playEnd,t);
  if(ce.cursor<ce.start||ce.cursor>ce.start+ce.span)ce.start=ceBoundStart(ce.cursor);
  const clock=mmss(ce.cursor)+' / '+mmss(game.dur);if($('ceClock').textContent!==clock)$('ceClock').textContent=clock;$('ceSeek').value=String(ce.start);ceDraw()
}
// Flat overhead version of the game's eight lanes, with time flowing from bottom to top.
function ceDraw(){
  if(game.mode!=='chartedit')return;
  const cv=$('ceGrid');if(!cv.clientWidth||!cv.clientHeight){ce.geom=null;return}
  const W=Math.max(100,Math.round(cv.clientWidth)),H=Math.max(85,Math.round(cv.clientHeight)),dpr=Math.min(devicePixelRatio||1,1.5);
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
  const {first,count}=ceLaneRange(ce.laneView),left=W<400?38:76,top=H<140?19:24,bottom=H-(H<140?16:21),lh=bottom-top,lw=(W-left-6)/count,end=ce.start+ce.span;
  const viewStart=ce.start,viewSpan=ce.span,tx=t=>bottom-(t-viewStart)/viewSpan*lh,at=y=>viewStart+(bottom-y)/lh*viewSpan;
  ce.geom={W,H,left,top,bottom,lw,lh,tx,at,first,count};
  x.fillStyle='#0a0e1c';x.fillRect(0,0,W,H);x.font=(W<400?'9':'13')+'px system-ui';x.textAlign='center';
  const names=S.lang==='sv'?['Kick','Virvel','Clap','Hat','Öppen','Låg','Hög','Crash']:['Kick','Snare','Clap','Hat','Open','Low','High','Crash'];
  for(let i=0;i<count;i++){const ins=first+i,c='#'+ADULT_LANE_COLORS[ins].toString(16).padStart(6,'0');
    x.fillStyle=i%2?'#151d2b':'#101725';x.fillRect(left+i*lw,top,lw,lh);x.fillStyle=c;x.fillText(names[ins],left+(i+.5)*lw,15,lw-2);
    x.fillStyle='#384052';x.fillRect(left+i*lw,top,1,lh)
  }
  x.save();x.beginPath();x.rect(left,top,W-left,lh);x.clip();
  const a=Math.max(ce.start,ce.a),b=Math.min(end,ce.b);if(b>a){x.fillStyle='rgba(53,211,228,.10)';x.fillRect(left,tx(b),W-left,tx(a)-tx(b))}
  studioDrawWave(x,ce.geom);
  const segs=tmSegs(),spb0=60/tmSegAt(ce.start,segs).bpm,stepB=(ceStep()||ce.beat/4)/ce.beat;let visB=stepB;
  while(visB<1&&visB*spb0*lh/ce.span<3)visB*=2;visB=Math.min(visB,1);
  const timeMarks=ceTimeMarks(ce.start,end);
  let k=Math.ceil(tmBeatAt(ce.start,segs)/visB-1e-6),last=Math.floor(tmBeatAt(end,segs)/visB+1e-6);
  for(;k<=last&&k<1000000;k++){
    const bt=k*visB,t=tmTimeOfBeat(bt,segs),sg=tmSegOfBeat(bt,segs),rel=(bt-sg.b)/sg.bl,whole=Math.abs(bt-Math.round(bt))<1e-5,bar=Math.abs(rel-Math.round(rel))<1e-5,y=tx(t);
    x.fillStyle=bar?'rgba(181,226,255,.75)':whole?'rgba(175,193,215,.48)':'rgba(175,193,215,.17)';x.fillRect(left,y,W-left,bar?2:1)
  }
  // Wall-clock ruler ticks are independent of BPM and beat offset.
  for(const t of timeMarks){x.fillStyle='rgba(87,218,245,.47)';x.fillRect(left,tx(t),W-left,1)}
  const drag=ce.drag,marquee=drag?.kind==='box'&&drag.moved?drag.box:null,boxKeys=marquee?new Set([...(drag.add?ce.selection:[]),...marquee.notes.map(ceKey)]):null,moving=drag?.kind==='group'&&drag.moved&&drag.preview?drag.keys:null;
  for(let i=chartLowerBound(ce.notes,ce.start-.02);i<ce.notes.length;i++){const n=ce.notes[i];if(n.t>end+.02)break;
    if(n.ins<first||n.ins>=first+count||moving?.has(ceKey(n)))continue;
    const y=tx(n.t),c='#'+ADULT_LANE_COLORS[n.ins].toString(16).padStart(6,'0'),w=Math.max(5,lw*.69),h=ceNoteHeight(ce.geom);
    const nx=left+(n.ins-first+.5)*lw-w/2;
    if((boxKeys||ce.selection).has(ceKey(n))){x.fillStyle='#eafaff';x.fillRect(nx-2,y-h/2-2,w+4,h+4)}
    x.fillStyle=c;x.fillRect(nx,y-h/2,w,h);x.fillStyle=n.acc>0?'#fff':n.acc<0?'#718095':'#222937';x.fillRect(left+(n.ins-first+.5)*lw-2,y-1,4,2);studioDrawDoubt(x,n,nx,y,w,h)
  }
  if(drag?.moved&&drag.preview){for(const n of drag.preview){
    if(n.ins<first||n.ins>=first+count)continue;
    const nx=left+(n.ins-first+.15)*lw,nh=ceNoteHeight(ce.geom),ny=tx(n.t)-nh/2;x.fillStyle='#eafaff';x.fillRect(nx-2,ny-2,lw*.7+4,nh+4);
    x.fillStyle='#'+ADULT_LANE_COLORS[n.ins].toString(16).padStart(6,'0');x.fillRect(nx,ny,lw*.7,nh)
  }}
  if(marquee){const bx=Math.min(marquee.x1,marquee.x2),by=Math.min(marquee.y1,marquee.y2),bw=Math.max(1,Math.abs(marquee.x2-marquee.x1)),bh=Math.max(1,Math.abs(marquee.y2-marquee.y1));x.fillStyle='rgba(72,218,250,.13)';x.fillRect(bx,by,bw,bh);x.strokeStyle='#7becff';x.lineWidth=1.5;x.strokeRect(bx,by,bw,bh)}
  if(ce.cursor>=ce.start&&ce.cursor<=end){x.fillStyle='#fff';x.fillRect(left,tx(ce.cursor),W-left,2)}
  x.restore();x.textAlign='right';x.fillStyle='#d5dce7';x.font=(W<400?'9':'12')+'px system-ui';
  for(let j=Math.ceil(tmBeatAt(ce.start,segs));j<1000000&&tmTimeOfBeat(j,segs)<end+.0001;j++){
    const t=tmTimeOfBeat(j,segs),sg=tmSegOfBeat(j,segs),bars=Math.floor((j-sg.b)/sg.bl+1e-6),inBar=j-sg.b-bars*sg.bl,b=sg.bar0+bars+1,y=tx(t);if(y<top-1||y>bottom+1||timeMarks.some(m=>Math.abs(tx(m)-y)<12))continue;
    if(inBar<1e-5)x.fillText(b>0?'B'+b:mmss(t),left-5,y+3);
    else if(lh*(60/sg.bpm)/ce.span>17&&Math.abs(inBar-Math.round(inBar))<1e-5)x.fillText(String(Math.round(inBar)+1),left-5,y+3)
  }
  // At extreme overview scales keep every 10-second tick, but avoid unreadable overlapping labels.
  x.textAlign='right';x.fillStyle='#7becff';let previous=Infinity;
  for(const t of timeMarks){const y=tx(t);x.fillRect(left-5,y,5,1);if(previous-y>=12){x.fillText(mmss(t),left-7,Math.max(top+3,Math.min(bottom+3,y+3)),left-9);previous=y}}
  x.textAlign='left';x.fillStyle='#a6bdc9';x.fillText(mmss(ce.start)+' – '+mmss(end),left,bottom+15);x.textAlign='right';x.fillText(ceZoomLabel()+' · ↑',W-7,bottom+15,Math.max(55,W-left-88));studioDrawOverview()
}
function cePoint(e,g=ce.geom){
  const r=$('ceGrid').getBoundingClientRect();
  return {x:(e.clientX-r.left)*g.W/Math.max(1,r.width),y:(e.clientY-r.top)*g.H/Math.max(1,r.height)}
}
function ceAt(p,g=ce.geom){if(p.y<g.top||p.y>g.bottom||p.x<g.left||p.x>=g.left+g.lw*g.count)return null;
  return {t:chartSnap(g.at(p.y),ceStep(),ce.offset,game.dur),ins:g.first+Math.max(0,Math.min(g.count-1,Math.floor((p.x-g.left)/g.lw))),acc:0,s:1}
}
const ceCanvas=$('ceGrid');
function ceCapture(e){try{ceCanvas.setPointerCapture(e.pointerId)}catch(_){}}
function cePinchPair(g,ids){
  const a=ce.touches.get(ids[0]),b=ce.touches.get(ids[1]);if(!a||!b)return null;
  const p=cePoint(a,g),q=cePoint(b,g);
  return {distance:Math.max(8,Math.hypot(p.x-q.x,p.y-q.y)),fraction:Math.max(0,Math.min(1,(g.bottom-(p.y+q.y)/2)/g.lh))}
}
function ceBeginPinch(){
  if(!ce.geom||ce.touches.size<2)return false;
  const d=ce.drag;ceClearHold(d);ce.drag=null;ce.lastTap=null;
  const g=ce.geom,ids=[...ce.touches.keys()].slice(0,2),pair=cePinchPair(g,ids);
  if(!pair)return false;
  ce.pinch={g,ids,distance:pair.distance,span:ce.span,anchor:ce.start+ce.span*pair.fraction};ceStop();ceDraw();return true
}
function ceUpdatePinch(){
  const pinch=ce.pinch;if(!pinch||pinch.suspended)return;
  const pair=cePinchPair(pinch.g,pinch.ids);if(!pair)return;
  // Midpoint translates the view; distance zooms around the same song time.
  ceZoomTo(pinch.span*pinch.distance/pair.distance,pinch.anchor,pair.fraction)
}
function ceEndTouch(e){
  if(!ce.touches.has(e.pointerId))return false;
  const pinching=!!ce.pinch;ce.touches.delete(e.pointerId);
  if(pinching){
    if(ce.touches.size>=2){if(!ce.pinch.ids.every(id=>ce.touches.has(id)))ceBeginPinch()}
    else if(ce.touches.size===1)ce.pinch={...ce.pinch,suspended:true};
    else{ce.pinch=null;ce.lastTap=null;ceSync();ceDraw();scheduleMenuFit()}
  }
  return pinching
}
ceCanvas.addEventListener('pointerdown',e=>{
  if(game.mode!=='chartedit'||ce.busy||!ce.geom||e.button>2)return;
  if(e.pointerType==='touch'){
    e.preventDefault();ce.touches.set(e.pointerId,{clientX:e.clientX,clientY:e.clientY});ceCapture(e);
    if(ce.touches.size>=2){if(!ce.pinch||ce.pinch.suspended)ceBeginPinch();return}
    if(ce.pinch)return
  }
  if(ce.drag||ce.pinch)return;e.preventDefault();ceStop();const p=cePoint(e),g=ce.geom,cell=ceAt(p);
  const touch=e.pointerType==='touch';
  // Match the visible note height instead of restricting hit tests to a fraction
  // of the snap interval: at dense zoom levels the old hit area could be too small.
  const tol=ce.span/Math.max(1,g.lh)*Math.max(touch?12:9,ceNoteHeight(g)/2+3);
  let note=null,dist=Infinity;if(cell&&(touch||Math.abs(p.x-(g.left+(cell.ins-g.first+.5)*g.lw))<=Math.max(5,g.lw*.69)/2+3))for(let i=chartLowerBound(ce.notes,g.at(p.y)-tol);i<ce.notes.length;i++){const n=ce.notes[i],d=Math.abs(n.t-g.at(p.y));if(n.t>g.at(p.y)+tol)break;if(n.ins===cell.ins&&d<dist&&d<=tol){dist=d;note=n}}
  const forcedPan=ce.panMode||!cell||e.button>0,add=!!(e.shiftKey||e.ctrlKey||e.metaKey);
  // Mouse: click selects, drag a note/group moves it, drag blank space draws a
  // selection rectangle. Touch keeps one-finger navigation unless Select is on.
  const tool=ce.tool||'select',special=!forcedPan&&['copy','paste','delete','fill'].includes(tool);
  const kind=forcedPan?'pan':special?'box':note?(!touch||ce.selectMode?'group':'pan'):(!touch||ce.selectMode?'box':'pan');
  const group=kind==='group'?(ce.selection.has(ceKey(note))?ceSelected():[note]):null;
  // Freeze the gesture geometry so the menu's responsive fit never cancels a drag.
  const d=ce.drag={id:e.pointerId,p,cell,note,kind,g,span:ce.span,start:ce.start,moved:false,preview:null,group,keys:group?new Set(group.map(ceKey)):null,add,forcedPan,tool:special?tool:null,held:false,holdTimer:null};
  if(note&&!forcedPan&&!add&&!special)d.holdTimer=setTimeout(()=>ceHoldNote(d),420);
  ceCapture(e)
});
function ceMovePointer(e){
  if(ce.touches.has(e.pointerId)){
    ce.touches.set(e.pointerId,{clientX:e.clientX,clientY:e.clientY});
    if(ce.pinch){e.preventDefault();ceUpdatePinch();return}
  }
  const d=ce.drag;if(!d||d.id!==e.pointerId||game.mode!=='chartedit')return;
  e.preventDefault();const p=cePoint(e,d.g),g=d.g;
  if(!d.moved&&Math.hypot(p.x-d.p.x,p.y-d.p.y)>6){
    d.moved=true;ceClearHold(d);ce.lastTap=null;
    if(d.kind==='group'){ce.selection=new Set(d.group.map(ceKey));ce.cursor=d.note.t;ceSync()}
  }
  if(!d.moved)return;
  if(d.kind==='pan'){ce.start=ceBoundStart(d.start+(p.y-d.p.y)/g.lh*d.span);ce.cursor=ce.start;ceSync()}
  else if(d.kind==='group')d.preview=ceGroupPreview(d,p);
  else if(d.kind==='box')d.box=ceMarquee(d,p);
  ceDraw()
}
ceCanvas.addEventListener('pointermove',ceMovePointer);
ceCanvas.addEventListener('pointerup',e=>{
  if(ce.pinch&&ce.touches.has(e.pointerId)){e.preventDefault();ceEndTouch(e);return}
  const d=ce.drag;if(!d||d.id!==e.pointerId){ceEndTouch(e);return}ceMovePointer(e);ceEndTouch(e);ceClearHold(d);ce.drag=null;
  if(d.tool&&typeof studioFinishTool==='function'){ce.lastTap=null;studioFinishTool(d);ceSync();ceDraw();return}
  if(!d.moved&&ceTap(d,e)){ceSync();ceDraw();scheduleMenuFit();return}
  if(!d.moved){
    if(d.forcedPan)ce.cursor=chartSnap(d.g.at(d.p.y),ceStep(),ce.offset,game.dur);
    else if(!d.held)ceNoteClick(d);
  }else if(d.kind==='box'&&d.box){
    const selected=d.add?[...ceSelected(),...d.box.notes]:d.box.notes;ce.selection=new Set(selected.map(ceKey));
    ce.cursor=d.cell.t;
  }else if(d.kind==='group'&&d.preview&&d.preview.some((n,i)=>n.t!==d.group[i].t||n.ins!==d.group[i].ins)){
    cePlaceBlock(ce.notes.filter(n=>!d.keys.has(ceKey(n))),d.preview);
  }
  ceSync();ceDraw();scheduleMenuFit()
});
for(const evt of ['pointercancel','lostpointercapture'])ceCanvas.addEventListener(evt,e=>{
  if(ce.pinch&&ce.touches.has(e.pointerId)){ceEndTouch(e);return}
  if(ce.drag?.id===e.pointerId){ceCancelDrag();ceSync();ceDraw();scheduleMenuFit()}
  else ceEndTouch(e)
});
ceCanvas.addEventListener('contextmenu',e=>{if(game.mode==='chartedit')e.preventDefault()});
ceCanvas.addEventListener('wheel',e=>{
  if(game.mode!=='chartedit'||!ce.geom)return;e.preventDefault();if(ce.drag||ce.pinch||ce.busy)return;
  const dy=e.deltaY||e.deltaX,scale=e.deltaMode===1?22:e.deltaMode===2?ce.geom.lh:1;
  if(!dy)return;
  if(e.shiftKey||!e.deltaY){cePan(-dy*scale/Math.max(100,ce.geom.lh)*ce.span);return}
  const point=cePoint(e),fraction=Math.max(0,Math.min(1,(ce.geom.bottom-point.y)/ce.geom.lh));
  // Cap the per-event delta so coarse wheels are still controllable.
  ceZoomAt(ce.span*Math.exp(Math.max(-300,Math.min(300,dy*scale))*.0025),fraction)
},{passive:false});

Object.assign(EN,{'Noter':'Notes','Chartens tempokarta bevaras (redigeras i Studio).':'The chart tempo map is preserved (edit it in Studio).','Testa & spara':'Test & save','Synliga banor':'Visible lanes','Flytta vy':'Pan','Redigera vy':'Edit','8 banor':'8 lanes','1 slag':'1 beat','1/2 takt':'1/2 bar','1 takt':'1 bar','2 takter':'2 bars','4 takter':'4 bars','8 takter':'8 bars','16 takter':'16 bars'});
Object.assign(EN,{"Noteditor": "Chart editor", "Öppna noteditor": "Open chart editor", "Ändra en kopia av analysen eller Mina noter.": "Edit a copy of the analysis or My notes.", "Importera notfil (MIDI-Beat, MIDI eller .chart)": "Import chart (MIDI-Beat, MIDI or .chart)", "Exportera .bbchart": "Export .bbchart", "Exportera MIDI": "Export MIDI", "Hela notarket utan ljudfil.": "Full chart, without audio.", "Ångra": "Undo", "Gör om": "Redo", "Spela upp": "Listen", "Stoppa": "Stop", "Föregående fönster": "Previous window", "Nästa fönster": "Next window", "Notrutnät": "Note grid", "Position i låten": "Song position", "Rutnät": "Grid", "Taktstart (s)": "Beat offset (s)", "Tid ↑": "Time ↑", "Tryck för att sätta eller ta bort en not. Dra en not för att flytta den. Scrolla eller dra tidslinjalen.": "Tap to add or remove a note. Drag a note to move it. Scroll or drag the time ruler.", "Start (s)": "Start (s)", "Slut (s)": "End (s)", "Synligt avsnitt": "Visible range", "Hela låten": "Whole song", "Kopiera": "Copy", "Ersätt vid markören": "Replace at cursor", "Radera avsnitt": "Delete range", "Kvantisera": "Quantize", "Bygg om från analys": "Rebuild from analysis", "Ersätt avsnitt": "Replace range", "Spara som Mina noter": "Save as My notes", "Testa avsnitt": "Test range", "Testa hela låten": "Test whole song", "Tillbaka till editorn": "Back to editor", "Avsluta provkörning": "Finish test", "Ogiltig notfil": "Invalid chart file", "Notfilen har en annan låtlängd. Kontrollera att du valt rätt ljudfil.": "The chart has a different song duration. Check that you selected the correct audio file.", "Inga noter att exportera.": "No notes to export.", "Välj var notfilen ska sparas…": "Choose where to save the chart…", "Notfil sparad: {0}": "Chart saved: {0}", "Kunde inte spara notfilen: {0}": "Could not save chart: {0}", "Kunde inte spela upp låten.": "Could not play audio.", "Lämna editorn utan att spara ändringarna?": "Leave the editor without saving your changes?", "Noterna kunde inte sparas. Exportera notfilen för att behålla ändringarna.": "Could not save notes. Export the chart to keep your changes.", "{0} noter kopierade.": "Copied {0} notes.", "Kunde inte bygga om avsnittet.": "Could not rebuild range.", "Inga noter i det valda avsnittet.": "No notes in the selected range.", "Kunde inte starta provkörningen.": "Could not start the playtest.", "Provkörning · {0} träffar, {1} missar.": "Playtest · {0} hits, {1} misses.", "Provkörning": "Playtest", "{0} noter importerade utan tidsförskjutning.": "Imported {0} notes without a time shift.", "Notfilen är för stor.": "Chart file is too large.", "Vill du ersätta dina befintliga egna noter?": "Replace your existing custom notes?", "noter": "notes"});
Object.assign(EN,{'Dubbeltryck för att lägga till eller ta bort noter. Långtryck för att markera och dra. Dra tom yta för att navigera, eller markera en grupp i markeringsläget.':'Double-tap to add or remove a note. Hold to select and drag. Drag empty space to navigate, or draw a box in Select mode.','Markera':'Select','Markera noter':'Select notes','Klipp ut':'Cut','Klistra in':'Paste','Radera':'Delete','{0} markerade':'{0} selected','{0} noter kopierade. Tryck på tidslinjalen eller en tom ruta där du vill klistra in.':'{0} notes copied. Tap the time ruler or an empty cell to position the paste.','{0} noter utklippta.':'{0} notes cut.','{0} noter inklistrade.':'{0} notes pasted.','Notgruppen får inte plats här.':'The note group does not fit here.','Notgruppen överlappar befintliga noter. Välj en annan position.':'The note group overlaps existing notes. Choose another position.','Tryck för att lägga till eller ta bort en not. Dra tom yta för att navigera. Markera flera noter genom att dra en ruta i markeringsläget.':'Tap to add or remove a note. Drag empty space to navigate. Draw a box in Select mode to select multiple notes.'});
Object.assign(EN,{'1/4 slag':'1/4 beat','1/2 slag':'1/2 beat','32 takter':'32 bars','Anpassad':'Custom','{0} slag':'{0} beats','{0} takter':'{0} bars','Dubbelklicka/dubbeltryck för att lägga till eller ta bort. Klicka eller håll en not för att markera. Mus: dra tom yta för markeringsruta, dra noter för att flytta, Shift-klick för att välja fler. Flytta vy eller högerdra för att navigera. På touch: använd Markera för markeringsruta. Nyp eller använd mushjulet för zoom.':'Double-click/tap to add or remove. Click or hold a note to select. Mouse: drag empty space to box-select, drag notes to move, Shift-click to select more. Use Pan or right-drag to navigate. Touch: use Select to box-select. Pinch or use the mouse wheel to zoom.'});
$('ceLaneView').onchange=e=>ceSetLaneView(e.target.value);
$('cePanMode').onclick=()=>ceSetPan(!ce.panMode);
$('ceSelectMode').onclick=()=>ceSetSelect(!ce.selectMode);
$('ceNoteCopy').onclick=()=>ceCopyNotes();$('ceNoteCut').onclick=()=>ceCopyNotes(true);
$('ceNotePaste').onclick=cePasteNotes;$('ceNoteDelete').onclick=ceDeleteNotes;
$('ceUndo').onclick=()=>ceUndo();$('ceRedo').onclick=()=>ceUndo(true);
$('cePlay').onclick=cePlay;$('cePrev').onclick=()=>cePan(-ce.span);$('ceNext').onclick=()=>cePan(ce.span);
$('ceSeek').oninput=e=>ceGo(+e.target.value);
$('ceSnap').onchange=ceDraw;
$('ceZoom').onchange=()=>{const span=ceViewSpan();ceCancelDrag();ceZoomAt(span,.5);ceSync()};
$('ceBpm').onchange=e=>{const bpm=Math.min(400,Math.max(30,+e.target.value||120));ce.beat=60/bpm;ce.dirty=true;e.target.value=bpm.toFixed(2);$('ceZoom').onchange()};
$('ceOffset').onchange=e=>{ce.offset=Math.max(0,Math.min(game.dur,+e.target.value||0));ce.dirty=true;
  // Tempon vid eller före den nya taktstarten skulle döljas av tmSegs() men ligga kvar i ce.tempos (index glider isär). Ta bort dem.
  if(Array.isArray(ce.tempos)&&ce.tempos.length){const keep=ce.tempos.filter((s,i)=>!i||s.t>ce.offset+1e-6);if(keep.length!==ce.tempos.length)ceMessage(T('Tempon före taktstarten togs bort.'));ce.tempos=keep.map((s,i)=>i?s:{...s,t:ce.offset})}
  e.target.value=ce.offset.toFixed(3);ceSync();ceDraw()};
for(const id of ['ceA','ceB'])$(id).onchange=()=>{ceSetRange(+$('ceA').value,+$('ceB').value);ceDraw()};
$('ceWindow').onclick=()=>{ceSetRange(ce.start,ce.start+ce.span);ceDraw()};$('ceAll').onclick=()=>{ceSetRange(0,game.dur);ceDraw()};
$('ceCopy').onclick=()=>{if(ce.b<=ce.a)return;ce.copy={length:ce.b-ce.a,notes:ce.notes.filter(n=>n.t>=ce.a&&n.t<ce.b).map(n=>({...n,t:n.t-ce.a}))};ceMessage(T('{0} noter kopierade.',ce.copy.notes.length));ceSync()};
$('cePaste').onclick=()=>{if(ce.copy&&ce.cursor+ce.copy.length<=game.dur+1e-8&&studioConfirm(T('Ersätt alla noter i målområdet?')))ceCommit(chartPaste(ce.notes,ce.copy,ce.cursor,game.dur))};
$('ceDelete').onclick=()=>{if(studioConfirm(T('Radera alla noter i avsnittet?')))ceCommit(chartReplace(ce.notes,[],ce.a,ce.b,game.dur))};
$('ceRestore').onclick=()=>{if(!game.raw||!studioConfirm(T('Ersätt det markerade avsnittet med analysen?')))return;try{ceCommit(chartReplace(ce.notes,buildChart(game.raw,$('ceDiff').value),ce.a,ce.b,game.dur))}catch(e){ceMessage(T('Kunde inte bygga om avsnittet.'))}};
$('ceQuantize').onclick=()=>{const step=ceStep();if(!step)return;ceCommit(ce.notes.map(n=>n.t>=ce.a&&n.t<ce.b?{...n,t:Math.max(ce.a,Math.min(ce.b-.000001,chartSnap(n.t,step,ce.offset,game.dur)))}:n))};
$('ceExport').onclick=()=>{ceStop();chartExport(ce.notes,false,ce,'ceStatus')};$('ceMidi').onclick=()=>{ceStop();chartExport(ce.notes,true,ce,'ceStatus')};
addEventListener('keydown',e=>{if(game.mode!=='chartedit'||ce.busy||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||''))return;
  if(e.code==='Space'){e.preventDefault();cePlay()}else if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();ceUndo(e.shiftKey)}else if((e.ctrlKey||e.metaKey)&&e.code==='KeyY'){e.preventDefault();ceUndo(true)}
  else if((e.ctrlKey||e.metaKey)&&e.code==='KeyC'&&ce.selection.size){e.preventDefault();ceCopyNotes()}
  else if((e.ctrlKey||e.metaKey)&&e.code==='KeyX'&&ce.selection.size){e.preventDefault();ceCopyNotes(true)}
  else if((e.ctrlKey||e.metaKey)&&e.code==='KeyV'&&ce.noteCopy?.length){e.preventDefault();cePasteNotes()}
  else if(e.code==='Delete'||e.code==='Backspace'){e.preventDefault();ceDeleteNotes()}
  else if(e.code==='Escape'){e.preventDefault();ceCancelDrag();ceClearSelection()}
  else if(['Equal','NumpadAdd','Minus','NumpadSubtract'].includes(e.code)){e.preventDefault();if(!ce.drag&&!ce.pinch)ceZoomAt(ce.span*(['Equal','NumpadAdd'].includes(e.code)?1/1.35:1.35))}
  else if(e.code==='ArrowUp'||e.code==='ArrowDown'){e.preventDefault();cePan((e.code==='ArrowUp'?1:-1)*ce.beat)}
});
addEventListener('resize',()=>{if(game.mode==='chartedit'){ceCancelDrag();requestAnimationFrame(ceDraw)}});
if(typeof ResizeObserver==='function'){const ceResize=new ResizeObserver(()=>{if(game.mode==='chartedit'&&!ce.drag&&!ce.pinch)requestAnimationFrame(ceDraw)});ceResize.observe(ceCanvas)}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.mode==='chartedit'){ceCancelDrag();ceStop()}});

