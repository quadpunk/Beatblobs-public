/* Light show on MIDI pads (decoration only). SPDX-License-Identifier: MIT
 * draw(state, cells) says which colour every cell should have; player(send) sends the difference, a few messages at a time. The lights that show the
 * notes come first: while a song is played the show only uses pads that are not lanes. No clock, no MIDI access and no game state in here. */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;root.BBPadShow=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// Colours are numbers of the game's eight lane colours: 0 red, 1 yellow, 2 orange, 3 cyan, 4 blue, 5 purple, 6 pink, 7 green. Levels: 0 off, 1 glow, 2 lit.
const STAGE={neon:[3,5,6,4],ibiza:[2,1,6,3],metal:[0,2,0,1],kids:[3,6,1,7]},LANES=[0,2,1,7,3,4,5,6];
const DIGITS={1:['010','110','010','010','111'],2:['111','001','111','100','111'],3:['111','001','011','001','111']};
const KINDS=['play','count','intro','win','lose','end'];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mod=(a,n)=>((a%n)+n)%n;
/** cells: [{x,y,lane}] with whole columns and rows, y 0 at the bottom, lane -1 for a free pad.
 *  state: {kind, u 0-1 through it, n for count, beat, bands [bass,middle,treble] 0-1, streak 0-1 since a streak or null, build, since, look, stage, strength 1|2}
 *  → for each cell 0 (off) or 1 + colour + 8 * (level - 1). */
function draw(s,cells){
  const X=cells.reduce((m,c)=>Math.max(m,c.x),0)+1,Y=cells.reduce((m,c)=>Math.max(m,c.y),0)+1,strong=s.strength===2,pal=STAGE[s.stage]||LANES,at=(colour,level)=>level?1+colour+8*(level-1):0,u=clamp(s.u||0),wide=X>=5&&Y>=5;
  const pick=(x,k=0)=>pal[mod(Math.floor(x/X*pal.length)+k,pal.length)];
  const base=s.kind==='play'?cells.reduce((m,c)=>c.lane<0?Math.min(m,c.y):m,Y-1):0,H=Y-base; // the music stands on the first free row
  return cells.map(c=>{
    if(s.kind==='count'){
      if(wide){const g=DIGITS[s.n],x=c.x-Math.floor((X-3)/2),row=Math.floor(Y/2)+2-c.y;return g&&g[row]?.[x]==='1'?at(pal[mod(s.n,pal.length)],2):0}
      return c.x+c.y*X<s.n?at(pal[mod(s.n,pal.length)],2):0}
    if(s.kind==='intro'){const d=Math.abs(c.x+.5-X/2)/(X/2)*.6+c.y/Y*.4,w=u*1.6-d;return w<0||w>.6?0:at(pick(c.x),w<.22?2:1)}
    if(s.kind==='win'){const w=mod(c.y+(c.x%2?.5:0)-u*Y*3,Y)/Y;return at(w>.6?1:7,w>.75||w<.12?2:strong||w>.4?1:0)}
    if(s.kind==='lose'||s.kind==='end'){const top=(1-u)*Y;return c.y<top?at(s.kind==='lose'?4:pick(c.x),c.y>top-1.2?2:1):0}
    if(s.kind!=='play'||c.y<base)return 0;
    // A streak: one ring runs outwards. A drop: everything lit for a beat, then falling back.
    const r=Math.hypot(c.x+.5-X/2,c.y+.5-Y/2)/Math.hypot(X/2,Y/2);
    if(s.streak!=null&&Math.abs(r-s.streak*1.2)<.2)return at(1,2);
    if(s.since<1.6&&strong){const k=s.since/1.6;return at(pick(c.x,s.look),c.y/Y<1-k?2:k<.8?1:0)}
    if(s.build>0){const n=Math.ceil(s.build*H),y=c.y-base;return y<n?at(pal[0],s.build>.75&&mod(s.beat,1)<.5||y===n-1?2:1):0}
    const b=s.bands;let h;if(b){const p=X>1?c.x/(X-1)*2:0,i=Math.min(1,Math.floor(p));h=b[i]+(b[i+1]-b[i])*(p-i);h*=.75+.25*(1-mod(s.beat,1))}else h=.15+.55*(1-mod(s.beat,1))*(mod(Math.floor(s.beat)+c.x,2)?1:.6);
    const top=h*H*(strong?1:H<4?.8:.6),y=c.y-base;return y+.5<top?at(pick(c.x,s.look),strong&&y+1.5>=top?2:1):0;
  });
}
/** Keeps what the pads show and sends only what changed. send(cell,colour,level) → false stops. Bright pads first, so that a tight budget still reads. */
function player(send){
  let last=null,cells=null,turn=0;
  return {lanes(){if(last)cells.forEach((c,i)=>{if(c.lane>=0)last[i]=0})},get shown(){return last?cells.filter((c,i)=>last[i]>0):[]},
    show(state,list,budget){
      if(list!==cells){cells=list;last=null}last ||= new Array(cells.length).fill(0);const goal=state?draw(state,cells):new Array(cells.length).fill(0),todo=[];
      for(let i=0;i<cells.length;i++)if(goal[i]!==last[i]&&!(state?.kind==='play'&&cells[i].lane>=0))todo.push(i);
      if(todo.length>budget){turn++;todo.sort((a,b)=>(goal[b]>8)-(goal[a]>8)||mod(a*7+turn,cells.length)-mod(b*7+turn,cells.length));todo.length=budget}
      let n=0;for(const i of todo){const v=goal[i];if(send(cells[i],v?(v-1)%8:0,v?1+Math.floor((v-1)/8):0)===false)break;last[i]=v;n++}return n}};
}
return {draw,player,KINDS,STAGE,LANES};
});
