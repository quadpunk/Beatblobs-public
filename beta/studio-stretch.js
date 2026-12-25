/* WSOLA time stretching, original MIT implementation. Runs off the UI thread.
 * Transient-aware: the audio is cut at detected onsets and every onset is anchored at onset/rate,
 * so drum attacks stay single and land at the right time (plain WSOLA smears and doubles them). */
function detectOnsets(channels){
 const length=channels[0].length,HOP=128,FR=256,C=channels.length,nf=Math.max(0,Math.floor((length-FR)/HOP)+1);
 if(nf<12)return [];
 const e1=new Float64Array(nf),e2=new Float64Array(nf);
 for(let n=0;n<nf;n++){let a=0,b=0;const s=n*HOP;for(let i=s;i<s+FR;i++){let x=0,xp=0;for(let c=0;c<C;c++){x+=channels[c][i];xp+=i?channels[c][i-1]:0}x/=C;xp/=C;a+=x*x;const d=x-xp;b+=d*d}e1[n]=a;e2[n]=b}
 let m1=0,m2=0;for(let n=0;n<nf;n++){m1+=e1[n];m2+=e2[n]}m1/=nf;m2/=nf;
 const out=[];let last=-1e9;
 for(let n=8;n<nf;n++){
  let a1=0,a2=0;for(let k=n-8;k<n;k++){a1+=e1[k];a2+=e2[k]}a1/=8;a2/=8;
  if(!((e1[n]>4*a1+.1*m1&&e1[n]>.5*m1)||(e2[n]>4*a2+.1*m2&&e2[n]>.5*m2)))continue;
  const o=Math.max(0,n*HOP-HOP);if(o-last<4096)continue;out.push(o);last=o;
 }
 return out;
}
function stretch(channels,rate){
 const W=1024,H=512,R=256,SP=4,SJ=4,PR=256,C=channels.length,length=channels[0].length,size=Math.ceil(length/rate);
 const out=channels.map(()=>new Float32Array(size));
 const bounds=[0,...detectOnsets(channels).filter(o=>o>PR+8&&length-o>4096),length];
 for(let k=0;k+1<bounds.length;k++){
  const s=bounds[k],e=bounds[k+1],qs=k?Math.round(s/rate):0,qe=k+2===bounds.length?size:Math.round(e/rate);
  if(qe<=qs)continue;
  if(k){const a=Math.max(0,qs-PR),n0=qs-a;for(let c=0;c<C;c++)for(let j=0;j<n0;j++){const f=(j+1)/(n0+1),v=channels[c][s-n0+j]||0;out[c][a+j]=out[c][a+j]*(1-f)+v*f}}
  for(let x=0;qs+x<qe;x+=H){
   const pos=qs+x;let best;
   if(x===0)best=s;
   else{
    const exp=s+Math.round(x*rate),lo=Math.max(s,exp-R),hi=Math.min(e-W,exp+R);
    if(hi<lo)best=Math.min(Math.max(s,exp),Math.max(s,e-W));
    else{best=Math.min(hi,Math.max(lo,exp));let score=-Infinity;
     for(let p=lo;p<=hi;p+=SP){let xy=0,xx=0,yy=0;for(let j=0;j<H&&pos+j<qe;j+=SJ){let a=0,b=0;for(let c=0;c<C;c++){a+=out[c][pos+j];b+=channels[c][p+j]}xy+=a*b;xx+=a*a;yy+=b*b}
      const sc=xy/Math.sqrt(xx*yy+1e-12)-Math.abs(p-exp)*.000002;if(sc>score){score=sc;best=p}}}
   }
   for(let c=0;c<C;c++)for(let j=0;j<W&&pos+j<qe&&best+j<e;j++){const v=channels[c][best+j],f=x===0?1:(j<H?j/H:1);out[c][pos+j]=out[c][pos+j]*(1-f)+v*f}
  }
  if(k+2<bounds.length){const a=Math.max(qs,qe-PR),n0=qe-a;for(let c=0;c<C;c++)for(let j=0;j<n0;j++)out[c][a+j]*=1-(j+1)/(n0+1)}
 }
 return out;
}
self.onmessage=({data:{channels,rate}})=>{
 try{const out=stretch(channels,rate);self.postMessage({channels:out},out.map(x=>x.buffer))}
 catch(e){self.postMessage({error:String(e)})}
};
