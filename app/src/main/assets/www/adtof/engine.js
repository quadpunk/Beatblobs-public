/* SPDX-License-Identifier: CC-BY-NC-SA-4.0
   ADTOF adapter: see LICENSE-ADTOF.txt in this directory. */
(function(){
/* ================= AI-trummotor (ADTOF) =================
   Trumdetektering med ADTOF-modellen (M. Zehren, M. Alunno, P. Bientinesi; CC BY-NC-SA 4.0),
   viktkonvertering från ADTOF-pytorch (X. Riley). Nätet körs i egen JavaScript, fördelat på Web Workers. */
const ADTOF_MAN=[["c00w",[32,1,3,3]],["c00b",[32]],["c00s",[32]],["c00t",[32]],["c03w",[32,32,3,3]],["c03b",[32]],["c03s",[32]],["c03t",[32]],["c10w",[64,32,3,3]],["c10b",[64]],["c10s",[64]],["c10t",[64]],["c13w",[64,64,3,3]],["c13b",[64]],["c13s",[64]],["c13t",[64]],["g0fWi",[180,640]],["g0fWh",[180,60]],["g0fbi",[180]],["g0fbh",[180]],["g0bWi",[180,640]],["g0bWh",[180,60]],["g0bbi",[180]],["g0bbh",[180]],["g1fWi",[180,120]],["g1fWh",[180,60]],["g1fbi",[180]],["g1fbh",[180]],["g1bWi",[180,120]],["g1bWh",[180,60]],["g1bbi",[180]],["g1bbh",[180]],["g2fWi",[180,120]],["g2fWh",[180,60]],["g2fbi",[180]],["g2fbh",[180]],["g2bWi",[180,120]],["g2bWh",[180,60]],["g2bbi",[180]],["g2bbh",[180]],["ow",[5,120]],["ob",[5]]];
/* Beat Blobs trummotor: JavaScript-version av ADTOF Frame_RNN (Zehren m.fl., ADTOF, CC BY-NC-SA 4.0,
   via ADTOF-pytorch). Ljud 44,1 kHz mono -> 84-bands log-spektrogram (100 fps) -> CNN + 3x BiGRU -> 5 klasser. */
/* Beat Blobs trummotor: JavaScript-version av ADTOF Frame_RNN (Zehren m.fl., ADTOF, CC BY-NC-SA 4.0,
   via ADTOF-pytorch). Ljud 44,1 kHz mono -> 84-bands log-spektrogram (100 fps) -> CNN + 3x BiGRU -> 5 klasser. */
function adtofCore(){
 function createADTOF(buf,manifest){
  // --- vikter (float16) ---
  const u16=new Uint16Array(buf),Wt={};let off=0;
  const h2f=(h)=>{const s=(h&0x8000)?-1:1,e=(h>>10)&31,f=h&1023;return e===0?s*f*5.960464477539063e-8:e===31?(f?NaN:s*Infinity):s*Math.pow(2,e-15)*(1+f/1024)};
  for(const [n,sh] of manifest){const len=sh.reduce((a,b)=>a*b,1),a=new Float32Array(len);for(let i=0;i<len;i++)a[i]=h2f(u16[off+i]);off+=len;Wt[n]=a}
  // --- WebAssembly SIMD-kärna för faltning och projektion (reserv: ren JS) ---
  let WA=null;
  try{if(typeof WebAssembly==='object'&&!(typeof self!=='undefined'&&self.ADTOF_NO_WASM)){
    const bytes=Uint8Array.from(atob('AGFzbQEAAAABGAJgCn9/f39/f39/f38AYAd/f39/f39/AAIPAQNlbnYGbWVtb3J5AgABAwMCAAEHGAMEY29udgAABHByb2oAAQZtZW1vcnkCAAqGCAK0BgITexB/IANBAmpBAnQiJSACQQJqbCEmIAFBJGwhIgNAIAggIEoEQCAEICAgImxqIicgImoiKCAiaiIpICJqISogIEECdCIdIAVqIh79CQIAIQ4gHkEEav0JAgAhDyAeQQhq/QkCACEQIB5BDGr9CQIAIREgBiAdaiIe/QkCACEVIB5BBGr9CQIAIRYgHkEIav0JAgAhFyAeQQxq/QkCACEYIAcgHWoiHf0JAgAhGSAdQQRq/QkCACEaIB1BCGr9CQIAIRsgHUEMav0JAgAhHEEAIR4DQCACIB5KBEBBACEhA0AgAyAhSgRAIA4hCiAPIQsgECEMIBEhDSAAIB4gJWwgIUECdGpqIStBACEdQQAhIwNAIAEgI0oEQCArICMgJmxqIR9BACEkA0AgJEEDSARAIAogH/0ABAAiEiAdICdqIiz9CQIA/eYBIB/9AAQEIhMgLEEEav0JAgD95gH95AEgH/0ABAgiFCAsQQhq/QkCAP3mAf3kAf3kASEKIAsgEiAdIChqIiz9CQIA/eYBIBMgLEEEav0JAgD95gH95AEgFCAsQQhq/QkCAP3mAf3kAf3kASELIAwgEiAdIClqIiz9CQIA/eYBIBMgLEEEav0JAgD95gH95AEgFCAsQQhq/QkCAP3mAf3kAf3kASEMIA0gEiAdICpqIiz9CQIA/eYBIBMgLEEEav0JAgD95gH95AEgFCAsQQhq/QkCAP3mAf3kAf3kASENIB1BDGohHSAfICVqIR8gJEEBaiEkDAELCyAjQQFqISMMAQsLIAkgAiAgbCAeaiADbCAhakECdGoiHSAK/QwAAAAAAAAAAAAAAAAAAAAA/ekBIBX95gEgGf3kAf0LBAAgAiADbEECdCIfIB1qIAv9DAAAAAAAAAAAAAAAAAAAAAD96QEgFv3mASAa/eQB/QsEACAdIB9BAXRqIAz9DAAAAAAAAAAAAAAAAAAAAAD96QEgF/3mASAb/eQB/QsEACAdIB9BA2xqIA39DAAAAAAAAAAAAAAAAAAAAAD96QEgGP3mASAc/eQB/QsEACAhQQRqISEMAQsLIB5BAWohHgwBCwsgIEEEaiEgDAELCwvNAQIGfwF7A0AgASAISgRAIAAgAiAIbEECdGohCkEAIQcDQCAFIAdKBEAgAyACIAdsQQJ0aiEL/QwAAAAAAAAAAAAAAAAAAAAAIQ1BACEJA0AgAiAJSgRAIA0gCiAJQQJ0Igxq/QAEACALIAxq/QAEAP3mAf3kASENIAlBBGohCQwBCwsgBiAFIAhsIAdqQQJ0aiAEIAdBAnRqKgIAIA39HwCSIA39HwGSIA39HwKSIA39HwOSOAIAIAdBAWohBwwBCwsgCEEBaiEIDAELCws='),c=>c.charCodeAt(0)),mem=new WebAssembly.Memory({initial:64});
    const ex=new WebAssembly.Instance(new WebAssembly.Module(bytes),{env:{memory:mem,abort(){}}}).exports;
    // vikter läggs först i minnet
    const names=['c00w','c00b','c00s','c00t','c03w','c03b','c03s','c03t','c10w','c10b','c10s','c10t','c13w','c13b','c13s','c13t'];
    for(const l of [0,1,2])for(const d of ['f','b'])names.push(`g${l}${d}Wi`,`g${l}${d}bi`);
    let p=0;const at={};const need=names.reduce((s,n)=>s+Wt[n].length*4+16,0);
    const grow=bytes=>{const cur=mem.buffer.byteLength;if(bytes>cur)mem.grow(Math.ceil((bytes-cur)/65536))};
    grow(need+65536);for(const n of names){at[n]=p;new Float32Array(mem.buffer,p,Wt[n].length).set(Wt[n]);p+=Math.ceil(Wt[n].length*4/16)*16}
    WA={ex,mem,at,base:p,grow};
  }}catch(e){WA=null}
  // --- ljudförberedelse (som ADTOF-pytorch/librosa) ---
  const SR=44100,NFFT=2048,HOP=441,NB=NFFT/2;
  function filterbank(){
    const fr=[];let f=20;const k=Math.pow(2,1/12);while(f<=20000*(1+1e-12)){fr.push(f);f*=k}
    const ff=new Float64Array(NB);for(let i=0;i<NB;i++)ff[i]=i*SR/NFFT;
    let bins=fr.map(x=>{let bi=0,bd=1e9;for(let i=0;i<NB;i++){const d=Math.abs(ff[i]-x);if(d<bd){bd=d;bi=i}}return bi});
    const u=[];let last=-1;for(const b of bins)if(b>last){u.push(b);last=b}bins=u;
    const nf=bins.length-2,fb=[];
    for(let i=0;i<nf;i++){const l=bins[i],c=bins[i+1],r=bins[i+2],row=new Float32Array(NB);
      if(r-l<2){if(l>=0&&l<NB)row[l]=1}else{for(let b=l;b<c;b++)row[b]=(b-l)/(c-l);if(c>=0&&c<NB)row[c]=1;for(let b=c+1;b<Math.min(r,NB);b++)row[b]=(r-b)/(r-c)}
      let s=0;for(let b=0;b<NB;b++)s+=row[b];if(s===0)s=1;let lo=NB,hi=0;for(let b=0;b<NB;b++){row[b]/=s;if(row[b]){lo=Math.min(lo,b);hi=Math.max(hi,b)}}
      fb.push({lo,hi,w:row.slice(lo,hi+1)})}
    return fb;
  }
  const FB=filterbank(),NBIN=FB.length; // 84
  function fftc(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
    for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a),h=len>>1;
      for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<h;k++){const p=i+k,q=p+h,tr=re[q]*cr-im[q]*ci,ti=re[q]*ci+im[q]*cr;re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}}
  function spectrogram(x){
    const T=1+Math.floor(x.length/HOP),out=new Float32Array(T*NBIN),win=new Float32Array(NFFT),re=new Float64Array(NFFT),im=new Float64Array(NFFT),mag=new Float32Array(NB);
    for(let i=0;i<NFFT;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/(NFFT-1));
    for(let t=0;t<T;t++){const st=t*HOP-NFFT/2;
      for(let i=0;i<NFFT;i++){const k=st+i;re[i]=(k>=0&&k<x.length?x[k]:0)*win[i];im[i]=0}
      fftc(re,im);for(let b=0;b<NB;b++)mag[b]=Math.hypot(re[b],im[b]);
      for(let f=0;f<NBIN;f++){const {lo,w}=FB[f];let s=0;for(let j=0;j<w.length;j++)s+=w[j]*mag[lo+j];out[t*NBIN+f]=Math.log10(1+s)}}
    return {T,spec:out};
  }
  function specFrames(x,xOff,a,b){ // rutor a..b-1, x börjar på sampel xOff
    const out=new Float32Array((b-a)*NBIN),win=new Float32Array(NFFT),re=new Float64Array(NFFT),im=new Float64Array(NFFT),mag=new Float32Array(NB);
    for(let i=0;i<NFFT;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/(NFFT-1));
    for(let t=a;t<b;t++){const st=t*HOP-NFFT/2-xOff;
      for(let i=0;i<NFFT;i++){const k=st+i;re[i]=(k>=0&&k<x.length?x[k]:0)*win[i];im[i]=0}
      fftc(re,im);for(let q=0;q<NB;q++)mag[q]=Math.hypot(re[q],im[q]);
      for(let f=0;f<NBIN;f++){const {lo,w}=FB[f];let s=0;for(let j=0;j<w.length;j++)s+=w[j]*mag[lo+j];out[(t-a)*NBIN+f]=Math.log10(1+s)}}
    return out;
  }
  // --- CNN (bitvis i tid med 4 rutors marginal = exakt) ---
  // faltning som matrismultiplikation (im2col), fyra utkanaler i taget
  let colBuf=new Float32Array(0);
  function conv3(inp,C,T,F,w,b,O,sc,sh){
    const P=T*F,K=C*9;if(colBuf.length<K*P)colBuf=new Float32Array(K*P);const X=colBuf;
    for(let c=0;c<C;c++)for(let ki=0;ki<3;ki++)for(let kj=0;kj<3;kj++){const xb=((c*3+ki)*3+kj)*P,dt=ki-1,df=kj-1,ib=c*P;
      for(let t=0;t<T;t++){const ts=t+dt,row=xb+t*F;
        if(ts<0||ts>=T){X.fill(0,row,row+F);continue}
        const ir=ib+ts*F+df;for(let f=0;f<F;f++){const fs=f+df;X[row+f]=fs<0||fs>=F?0:inp[ir+f]}}}
    const out=new Float32Array(O*P);
    for(let o=0;o<O;o+=4){const n=Math.min(4,O-o),o0=o*P,o1=o0+P,o2=o1+P,o3=o2+P;
      out.fill(b[o],o0,o0+P);if(n>1)out.fill(b[o+1],o1,o1+P);if(n>2)out.fill(b[o+2],o2,o2+P);if(n>3)out.fill(b[o+3],o3,o3+P);
      for(let k=0;k<K;k++){const w0=w[o*K+k],w1=n>1?w[(o+1)*K+k]:0,w2=n>2?w[(o+2)*K+k]:0,w3=n>3?w[(o+3)*K+k]:0,xb=k*P;
        if(n===4){for(let p=0;p<P;p++){const x=X[xb+p];out[o0+p]+=w0*x;out[o1+p]+=w1*x;out[o2+p]+=w2*x;out[o3+p]+=w3*x}}
        else for(let p=0;p<P;p++){const x=X[xb+p];out[o0+p]+=w0*x;if(n>1)out[o1+p]+=w1*x;if(n>2)out[o2+p]+=w2*x}}}
    for(let o=0;o<O;o++){const s=sc[o],tt=sh[o],ob=o*P;for(let i=ob;i<ob+P;i++){const v=out[i];out[i]=(v>0?v:0)*s+tt}}
    return out;
  }
  function conv3w(inp,C,T,F,name,O){ // samma som conv3 men i WASM
    const Fp=F+2,inB=C*(T+2)*Fp*4,outB=O*T*F*4,pIn=WA.base,pOut=pIn+Math.ceil(inB/16)*16;WA.grow(pOut+outB+16);
    const buf=WA.mem.buffer,pad=new Float32Array(buf,pIn,C*(T+2)*Fp);pad.fill(0);
    for(let c=0;c<C;c++)for(let t=0;t<T;t++){const src=(c*T+t)*F;pad.set(inp.subarray(src,src+F),(c*(T+2)+t+1)*Fp+1)}
    const a=WA.at;WA.ex.conv(pIn,C,T,F,a[name+'w'],a[name+'b'],a[name+'s'],a[name+'t'],O,pOut);
    return new Float32Array(WA.mem.buffer,pOut,O*T*F).slice();
  }
  function pool3(x,C,T,F){const o=Math.floor((F+2)/3),pad=Math.max(0,(o-1)*3+3-F),l=pad>>1,y=new Float32Array(C*T*o);
    for(let c=0;c<C;c++)for(let t=0;t<T;t++){const ib=(c*T+t)*F,ob=(c*T+t)*o;for(let k=0;k<o;k++){let m=-Infinity;for(let j=0;j<3;j++){const f=k*3+j-l;const v=f<0||f>=F?0:x[ib+f];if(v>m)m=v}y[ob+k]=m}}
    return {y,F:o};
  }
  function cnnChunk(spec,T0,T1,Ttot){ // returnerar [T1-T0][640]
    const H=4,a=Math.max(0,T0-H),b=Math.min(Ttot,T1+H),T=b-a;let x=new Float32Array(T*NBIN);x.set(spec.subarray(a*NBIN,b*NBIN));
    // [T][F] -> [1][T][F]
    let C=1,F=NBIN;
    for(let k=0;k<2;k++){const O=k?64:32;
      if(WA){x=conv3w(x,C,T,F,`c${k}0`,O);C=O;x=conv3w(x,C,T,F,`c${k}3`,O)}else{
      x=conv3(x,C,T,F,Wt[`c${k}0w`],Wt[`c${k}0b`],O,Wt[`c${k}0s`],Wt[`c${k}0t`]);C=O;
      x=conv3(x,C,T,F,Wt[`c${k}3w`],Wt[`c${k}3b`],O,Wt[`c${k}3s`],Wt[`c${k}3t`])}
      const p=pool3(x,C,T,F);x=p.y;F=p.F}
    const n=T1-T0,out=new Float32Array(n*F*C);
    for(let t=0;t<n;t++){const tt=t+T0-a;for(let f=0;f<F;f++)for(let c=0;c<C;c++)out[t*F*C+f*C+c]=x[(c*T+tt)*F+f]}
    return out;
  }
  // --- GRU ---
  const sig=v=>1/(1+Math.exp(-v));
  function projN(x,T,I,name,O){ // WASM-projektion med vikter som redan ligger i minnet
    const pX=WA.base,pY=pX+Math.ceil(T*I*4/16)*16;WA.grow(pY+T*O*4+16);new Float32Array(WA.mem.buffer,pX,T*I).set(x.subarray(0,T*I));
    WA.ex.proj(pX,T,I,WA.at[name+'Wi'],WA.at[name+'bi'],O,pY);return new Float32Array(WA.mem.buffer,pY,T*O).slice();
  }
  function projW(x,T,I,name,O){return WA?projN(x,T,I,name,O):proj(x,T,I,Wt[name+'Wi'],Wt[name+'bi'],O)}
  function proj(x,T,I,Wm,bias,O){const y=new Float32Array(T*O);for(let t=0;t<T;t++){const xb=t*I,yb=t*O;for(let o=0;o<O;o++){let s=bias[o];const wb=o*I;for(let i=0;i<I;i++)s+=Wm[wb+i]*x[xb+i];y[yb+o]=s}}return y}
  function gruRun(gi,T,Wh,bh,rev,out,outOff,outStride){const H=60,h=new Float32Array(H),gh=new Float32Array(3*H);
    for(let s=0;s<T;s++){const t=rev?T-1-s:s,g=t*180;
      for(let o=0;o<180;o++){let v=bh[o];const wb=o*H;for(let i=0;i<H;i++)v+=Wh[wb+i]*h[i];gh[o]=v}
      for(let j=0;j<H;j++){const r=sig(gi[g+j]+gh[j]),z=sig(gi[g+H+j]+gh[H+j]),n=Math.tanh(gi[g+2*H+j]+r*gh[2*H+j]);h[j]=(1-z)*n+z*h[j];out[t*outStride+outOff+j]=h[j]}}}
  // --- toppletning (som madmom NotePeakPickingProcessor) ---
  const THR=[.22,.24,.32,.36,.40]; // trimmat mot 42 Clone Hero/Rock Band-charts (22 pop + 20 rock)
  function peaks(act,T,c,thr){const pa=10,po=1,pm=2,qm=1,comb=2,proc=new Float32Array(T),res=[];
    for(let t=0;t<T;t++){let s=0;for(let k=-pa;k<=po;k++){const i=Math.min(T-1,Math.max(0,t+k));s+=act[i*5+c]}proc[t]=Math.max(0,act[t*5+c]-s/(pa+po+1))}
    const pk=[];for(let t=0;t<T;t++){let m=-1;for(let k=-pm;k<=qm;k++){const i=Math.min(T-1,Math.max(0,t+k));if(proc[i]>m)m=proc[i]}if(proc[t]>=m&&proc[t]>=thr)pk.push(t)}
    if(!pk.length)return res;let grp=[pk[0]];
    const flush=()=>{let b=grp[0];for(const i of grp)if(proc[i]>proc[b])b=i;res.push({t:b/100,a:act[b*5+c]})};
    for(let k=1;k<pk.length;k++){if(pk[k]-grp[grp.length-1]<=comb)grp.push(pk[k]);else{flush();grp=[pk[k]]}}flush();return res}
  async function transcribe(x,prog=()=>{},yieldFn=()=>Promise.resolve()){
    const {T,spec}=spectrogram(x);prog(.15);await yieldFn();
    const CH=100,gi=[new Float32Array(T*180),new Float32Array(T*180)];
    for(let t0=0;t0<T;t0+=CH){const t1=Math.min(T,t0+CH),c=cnnChunk(spec,t0,t1,T),n=t1-t0;
      gi[0].set(projW(c,n,640,'g0f',180),t0*180);gi[1].set(projW(c,n,640,'g0b',180),t0*180);prog(.15+.6*t1/T);await yieldFn()}
    let y=new Float32Array(T*120);
    for(let l=0;l<3;l++){
      if(l>0){gi[0]=projW(y,T,120,`g${l}f`,180);gi[1]=projW(y,T,120,`g${l}b`,180);y=new Float32Array(T*120)}
      gruRun(gi[0],T,Wt[`g${l}fWh`],Wt[`g${l}fbh`],false,y,0,120);gruRun(gi[1],T,Wt[`g${l}bWh`],Wt[`g${l}bbh`],true,y,60,120);prog(.75+.08*(l+1));await yieldFn()}
    const act=new Float32Array(T*5);for(let t=0;t<T;t++)for(let c=0;c<5;c++){let s=Wt.ob[c];for(let i=0;i<120;i++)s+=Wt.ow[c*120+i]*y[t*120+i];act[t*5+c]=sig(s)}
    const onsets=[0,1,2,3,4].map(c=>peaks(act,T,c,THR[c]));prog(1);
    return {T,spec,act,onsets}; // klasser: 0 kick,1 snare,2 tom,3 hihat,4 cymbal
  }
  return {wasm:!!WA,transcribe,spectrogram,specFrames,cnnChunk,proj,projW,gruRun,peaks,Wt,NBIN,THR,HOP,NFFT};
 }
 return {createADTOF};
}
let aiPool=null,aiMain=null;
async function aiInit(){
  if(aiPool)return aiPool;
  const r=await fetch('adtof/adtof-f16.json');if(!r.ok)throw new Error('ADTOF model file missing');const j=await r.json();
  const bin=atob(j.b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);const buf=u8.buffer;
  aiMain=adtofCore().createADTOF(buf.slice(0),ADTOF_MAN);
  const src=adtofCore.toString()+`
let M=null;onmessage=e=>{const d=e.data;try{
 if(d.type==='init'){M=adtofCore().createADTOF(d.buf,d.man);postMessage({id:d.id});return}
 if(d.type==='chunk'){const a=Math.max(0,d.t0-4),b=Math.min(d.T,d.t1+4),sp=M.specFrames(d.x,d.xOff,a,b),c=M.cnnChunk(sp,d.t0-a,d.t1-a,b-a),n=d.t1-d.t0;
   const g0=M.projW(c,n,640,'g0f',180),g1=M.projW(c,n,640,'g0b',180);postMessage({id:d.id,g0,g1},[g0.buffer,g1.buffer]);return}
 if(d.type==='gru'){const k=d.dir?'b':'f',gi=d.l===0?d.x:M.projW(d.x,d.T,120,'g'+d.l+k,180),out=new Float32Array(d.T*60);
   M.gruRun(gi,d.T,M.Wt['g'+d.l+k+'Wh'],M.Wt['g'+d.l+k+'bh'],!!d.dir,out,0,60);postMessage({id:d.id,out},[out.buffer]);return}
}catch(err){postMessage({id:d.id,err:String(err)})}};`;
  const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
  const n=Math.max(2,Math.min(8,navigator.hardwareConcurrency||4)),ws=[];
  for(let i=0;i<n;i++){const w=new Worker(url);w.cb=new Map();w.onmessage=e=>{const f=w.cb.get(e.data.id);w.cb.delete(e.data.id);f&&f(e.data)};ws.push(w)}
  let nid=0;const call=(w,msg,tr)=>new Promise((res,rej)=>{const id=++nid;w.cb.set(id,d=>d.err?rej(new Error(d.err)):res(d));w.postMessage(Object.assign({id},msg),tr||[])});
  await Promise.all(ws.map(w=>call(w,{type:'init',buf:buf.slice(0),man:ADTOF_MAN})));
  aiPool={ws,call};return aiPool;
}
// Ljud till 44,1 kHz mono (som modellen vill ha)
async function toMono44k(buf){
  if(buf.sampleRate===44100&&buf.numberOfChannels===1)return buf.getChannelData(0);
  const oc=new OfflineAudioContext(1,Math.ceil(buf.duration*44100),44100),s=oc.createBufferSource();s.buffer=buf;s.connect(oc.destination);s.start();
  return (await oc.startRendering()).getChannelData(0);
}
async function aiTranscribe(buf,prog){
  const {ws,call}=await aiInit();prog(.03);
  const x=await toMono44k(buf),HOP=441,T=1+Math.floor(x.length/HOP),CH=400,g0=new Float32Array(T*180),g1=new Float32Array(T*180);
  const jobs=[];for(let t0=0;t0<T;t0+=CH)jobs.push([t0,Math.min(T,t0+CH)]);let done=0,next=0;
  await Promise.all(ws.map(async w=>{while(next<jobs.length){const [t0,t1]=jobs[next++],a=Math.max(0,t0-4),b=Math.min(T,t1+4);
    const s0=Math.max(0,a*HOP-1024),s1=Math.min(x.length,(b-1)*HOP+1024),r=await call(w,{type:'chunk',x:x.slice(s0,s1),xOff:s0,t0,t1,T});
    g0.set(r.g0,t0*180);g1.set(r.g1,t0*180);prog(.05+.75*(++done)/jobs.length)}}));
  let y=null;
  for(let l=0;l<3;l++){const [f,b]=await Promise.all([0,1].map(d=>call(ws[d],{type:'gru',l,dir:d,T,x:l===0?(d?g1:g0):y})));
    y=new Float32Array(T*120);for(let t=0;t<T;t++){y.set(f.out.subarray(t*60,t*60+60),t*120);y.set(b.out.subarray(t*60,t*60+60),t*120+60)}prog(.8+.06*(l+1))}
  const W=aiMain.Wt,act=new Float32Array(T*5);for(let t=0;t<T;t++)for(let c=0;c<5;c++){let s=W.ob[c];for(let i=0;i<120;i++)s+=W.ow[c*120+i]*y[t*120+i];act[t*5+c]=1/(1+Math.exp(-s))}
  const ons=[0,1,2,3,4].map(c=>aiMain.peaks(act,T,c,aiMain.THR[c]));prog(1);
  // slå ihop klasser som slår samtidigt (inom 20 ms) till ett anslag
  const ev=[];ons.forEach((L,c)=>L.forEach(o=>ev.push({t:o.t,c,a:o.a})));ev.sort((p,q)=>p.t-q.t);
  const out=[];for(const e of ev){const last=out[out.length-1];if(last&&e.t-last.t<=.02){last.ai[e.c]=Math.max(last.ai[e.c]||0,e.a)}else out.push({t:e.t,ai:{[e.c]:e.a}})}
  // svaga kandidater (under tröskeln) sparas separat – groove-grammatiken får välja bland dem
  const weak=[];ons.forEach((L,c)=>{const st=L.map(o=>o.t);for(const o of aiMain.peaks(act,T,c,.06)){if(!st.some(t=>Math.abs(t-o.t)<=.03))weak.push({t:o.t,c,a:+o.a.toFixed(3)})}});
  out.weak=weak.sort((p,q)=>p.t-q.t);
  return out;
}



window.BBAdtof={aiTranscribe,toMono44k};
})();
