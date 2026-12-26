/* Ultra crowd. Every person has a favourite move, own reach and timing, and changes move now and then.
   Clips are baked to one float texture; eight instanced draws show everybody (near and distant bodies share poses and clothes). Reads the beat, groove and streak; never writes game state. */
(function(root){
'use strict';
const KEYS=4,ROWS=KEYS+1,WIDTH=2048,SLOW={sway:.5,swing:.5,phone:.5},FADE=.45;
const hash=(a,b=0)=>{const x=Math.sin(a*127.1+b*311.7+17.3)*43758.5453;return x-Math.floor(x)};
/* What person i wants to do. Pure, so that it can be tested. level: 0 calm .. 1 full groove; rank: the person's own threshold. */
function choose(clips,i,rank,beat,level,high,react){
  const lows=clips.indexOf('phone'),highs=clips.length-lows-1-(clips.includes('mosh')?1:0),horns=clips.indexOf('horns'); // mosh: only in the pit
  if(react?.kind==='cheer'&&horns>0&&hash(i,react.id+90)<.45)return horns;
  if(react?.kind==='cheer')return clips.indexOf(hash(i,react.id)<.68?'jump':'cheer');
  if(react?.kind==='sigh')return 1+(hash(i,3)*(lows-1)|0);
  const len=hash(i,1)<.5?8:16,part=Math.floor((beat+hash(i,2)*len)/len),roll=hash(i,part+20);
  if(roll<(high?.06:.20))return lows;                                   // phone in the air, mostly in calm parts
  if(high&&roll>.86)high=false;                                         // somebody always takes it easy
  const own=hash(i,part+50)<.45,h=own?hash(i,4):hash(i,part+80);
  return high?lows+1+Math.min(highs-1,h*highs|0):1+Math.min(lows-2,h*(lows-1)|0);
}
/* Height of a jump that lands on the beat, metres. */
const flight=beat=>{const f=((beat%1)+1)%1;if(f<.2||f>.8)return 0;const g=(f-.2)/.6;return 4*g*(1-g)};
/* The mosh pits of the metal club, one on each side of the lane. While the groove is high the people in it make room: most step back
   to a ring, a few run round inside and shove their neighbours on the beat. Pure: from home places [{i,x,y,z,k}] to who does what. */
const PIT={x:10,z:-30,r:4.4,run:5};
function pits(homes){
  const out=new Map();
  for(const side of [-1,1]){
    const near=homes.map(h=>({...h,dx:h.x-side*PIT.x,dz:h.z-PIT.z})).map(h=>({...h,r:Math.hypot(h.dx,h.dz)})).filter(h=>h.r<PIT.r).sort((a,b)=>a.r-b.r);
    if(near.length<PIT.run+3)continue;
    // The floor slopes: a line through where these people stand gives the height of any place in the pit.
    const n=near.length,mz=near.reduce((s,h)=>s+h.dz,0)/n,my=near.reduce((s,h)=>s+h.y,0)/n,vz=near.reduce((s,h)=>s+(h.dz-mz)**2,0),slope=vz>.01?near.reduce((s,h)=>s+(h.dz-mz)*(h.y-my),0)/vz:0;
    const run=near.slice(0,PIT.run).sort((a,b)=>Math.atan2(a.dz,a.dx)-Math.atan2(b.dz,b.dx));
    near.forEach(h=>{const j=run.indexOf(h);out.set(h.i,{dx:h.dx,dz:h.dz,r:h.r,slope,side,run:j,of:run.length,a0:Math.atan2(run[0].dz,run[0].dx)})});
  }
  return out;
}
/* Step from the own place at this beat; open 0..1. */
function shove(m,beat,open,out){
  let x,z;
  if(m.run>=0){const a=m.a0+Math.PI*2*m.run/m.of+m.side*beat*Math.PI/5,r=1.9+.34*Math.sin(Math.PI*beat+m.run*Math.PI);x=Math.cos(a)*r;z=Math.sin(a)*r;out.x=(x-m.dx)*open;out.z=(z-m.dz)*open;out.face=Math.atan2(m.side*Math.sin(a),-m.side*Math.cos(a))}
  else{const r=3.35+.25*(m.r/PIT.r)+m.r*.18,k=(r-m.r)/Math.max(.2,m.r)*open;out.x=m.dx*k;out.z=m.dz*k;out.face=null}
  out.y=out.z*m.slope;return out;
}
/* How person i is dressed and stands. part ids: 0 skin, 1 arms, 2 legs, 3 top, 4 trousers, 5 shoes, 6 hair, 7 hat, 8 eyes, 9 phone. */
const LOOK={
  neon:{tops:[0,0,1,2,2,3,3,4],lower:[0x15161c,0x232a3a,0x3a4666,0x5a6070,0x4b2f58,0x6b5a48,0xb9b6ae],long:.35,legs:0},
  ibiza:{tops:[0,0,1,1,2,3,5,5],lower:[0xd8c9ab,0xc8693f,0x2f7f86,0x24324f,0xe6e1d6,0x8a9a5b,0xd9a441],long:.10,legs:.18},
  metal:{tops:[0,2,2,2,4,4,3,1],lower:[0x0d0d0f,0x15171d,0x1d2433,0x2b2b2e,0x3a2020,0x33352a],long:.32,legs:0}};
const HAIR=[0x17110e,0x17110e,0x2a1a11,0x3d2514,0x5c3a1f,0x8b6236,0xc39a5c,0x6e2316],HATS=[0x141518,0xe9e6df,0xb3272d,0x23447c,0x2f5a3c,0xd8b13a];
const pick=(list,h)=>list[Math.min(list.length-1,h*list.length|0)];
function look(style,i){const L=LOOK[style]||LOOK.neon,h=k=>hash(i,k);
  return {top:pick(L.tops,h(30)),lower:pick(L.lower,h(31)),hair:pick(HAIR,h(32)),hat:h(33)<.24,hatColor:pick(HATS,h(34)),sleeves:h(35)<L.long,legs:h(36)<L.legs,skin:h(37),
    // Feet: apart (metres to each side), one in front of the other, toes turned out, one knee eased.
    wide:-.035+.15*h(40)*h(41)+.03*h(42),step:(h(43)-.5)*.34,out:.05+.42*h(44),knee:(h(45)<.5?-1:1)*(h(46)<.6?h(47):0)}}
const baked=new Map();
function bin(t,A){const q=atob(t),u=new Uint8Array(q.length);for(let i=0;i<q.length;i++)u[i]=q.charCodeAt(i);return new A(u.buffer)}
function bake(list){
  if(baked.has(list))return baked.get(list);
  const T=root.THREE,total=list.reduce((n,d)=>n+d.vertices+8,0),clips=list[0].clips,height=Math.ceil(total*clips.length*ROWS/WIDTH),data=new Float32Array(WIDTH*height*4);let first=0;
  const models=list.map(d=>{
    const n=d.vertices+8,P=new Float32Array(n*3),q=bin(d.p,Int16Array),B=new Uint8Array(n*4),w=new Float32Array(n*4),C=new Float32Array(n*3).fill(.9),ids=new Float32Array(n*4),part=bin(d.part,Uint8Array),alt=bin(d.alt,Uint16Array);
    for(let i=0;i<q.length;i++)P[i]=q[i]/32767*2.6;
    B.set(bin(d.b,Uint8Array));bin(d.w,Uint8Array).forEach((v,i)=>w[i]=v/255);bin(d.c,Uint8Array).forEach((v,i)=>C[i]=v/255);
    // A small lit phone in the right hand; folded away in every other clip.
    const {at,up,side,bone}=d.hand,o=[up[1]*side[2]-up[2]*side[1],up[2]*side[0]-up[0]*side[2],up[0]*side[1]-up[1]*side[0]];
    for(let c=0;c<8;c++){const v=d.vertices+c,a=c&1?.043:-.043,b=c&2?.13:-.045,e=c&4?.007:-.007;for(let k=0;k<3;k++)P[v*3+k]=at[k]+side[k]*a+up[k]*b+o[k]*e;B[v*4]=bone;w[v*4]=1}
    const F=Array.from(bin(d.i,Uint16Array)),v=d.vertices;for(const f of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])F.push(v+f[0],v+f[1],v+f[2],v+f[0],v+f[2],v+f[3]);
    const M=bin(d.m,Int16Array),X=new Float32Array(n*3),N=new Float32Array(n*3),mean=new Float32Array(n*4);let rest=null,restN=null;
    const put=(row,x,nn)=>{for(let i=0;i<n;i++){const s=(Math.abs(nn[i*3])+Math.abs(nn[i*3+1])+Math.abs(nn[i*3+2]))||1;let a=nn[i*3]/s,b=nn[i*3+1]/s;if(nn[i*3+2]<0){const t=a;a=(1-Math.abs(b))*(t<0?-1:1);b=(1-Math.abs(t))*(b<0?-1:1)}
      const j=(row*total+first+i)*4;data[j]=x[i*3];data[j+1]=x[i*3+1];data[j+2]=x[i*3+2];data[j+3]=Math.round((a*.5+.5)*4095)*4096+Math.round((b*.5+.5)*4095)}};
    for(let c=0;c<clips.length;c++){const avg=new Float32Array(n*3);
      for(let k=0;k<KEYS;k++){const base=(c*KEYS+k)*d.bones*12;X.fill(0);N.fill(0);
        for(let i=0;i<n;i++)for(let h=0;h<4;h++){const g=w[i*4+h]/32767*4;if(!g)continue;const m=base+B[i*4+h]*12,x=P[i*3],y=P[i*3+1],z=P[i*3+2];for(let r=0;r<3;r++)X[i*3+r]+=g*(M[m+r*4]*x+M[m+r*4+1]*y+M[m+r*4+2]*z+M[m+r*4+3])}
        for(let f=0;f<F.length;f+=3){const a=F[f]*3,b=F[f+1]*3,e=F[f+2]*3,ux=X[b]-X[a],uy=X[b+1]-X[a+1],uz=X[b+2]-X[a+2],vx=X[e]-X[a],vy=X[e+1]-X[a+1],vz=X[e+2]-X[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const j of [a,b,e]){N[j]+=nx;N[j+1]+=ny;N[j+2]+=nz}}
        put(c*ROWS+k,X,N);for(let i=0;i<avg.length;i++)avg[i]+=X[i]/KEYS;if(!rest){rest=X.slice();restN=N.slice();for(let i=0;i<n;i++){const l=Math.hypot(restN[i*3],restN[i*3+1],restN[i*3+2])||1;for(let k=0;k<3;k++)restN[i*3+k]/=l}}}
      put(c*ROWS+KEYS,avg,N)}
    for(let i=0;i<n;i++)ids.set([first+i,part[i]===3?1:0,i<d.vertices?part[i]:9,first+(i<d.vertices?alt[i]:i)],i*4);first+=n;const at3=(x,s)=>new T.BufferAttribute(x,s);
    return {triangles:F.length/3,far:new T.BufferAttribute(Uint16Array.from([...bin(d.far,Uint16Array),...F.slice(-36)]),1),index:new T.BufferAttribute(Uint16Array.from(F),1),position:at3(rest,3),normal:at3(restN,3),color:at3(C,3),qId:at3(ids,4)};
  });
  const tex=new T.DataTexture(data,WIDTH,height,T.RGBAFormat,T.FloatType);tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
  const out={models,tex,total,height,clips};baked.set(list,out);return out;
}
/* still: the crowd on the balconies. Buffers are filled once per view; the graphics card alone sways each person and swings the arms between two
 * neighbouring poses, from one number for all of them (uBob: beat, strength). */
function material(base,b,style,haze,still){
  const m=base.clone();m.vertexColors=true;m.onBeforeCompile=sh=>{base.onBeforeCompile(sh);sh.uniforms.tDance={value:b.tex};sh.uniforms.uSmoke=haze;sh.uniforms.uBob=haze.bob;sh.uniforms.uDark=haze.dark;sh.uniforms.uSun=haze.sun;sh.uniforms.uSky=haze.sky;sh.uniforms.tShade=haze.tex;sh.uniforms.uShadeBox=haze.box;
    const swap=(t,x,y)=>{if(!t.includes(x))throw Error('Crowd shader anchor missing: '+x);return t.replace(x,y)};
    if(still)sh.vertexShader='uniform vec2 uBob;\n'+swap(sh.vertexShader,'#include <project_vertex>',`{float hT=clamp(transformed.y/1.7,0.,1.2),bT=uBob.x+qA.w*.16;transformed.x+=uBob.y*qA.z*.085*hT*hT*sin(3.14159*bT);transformed.y-=uBob.y*.045*hT*(.5+.5*cos(6.28318*bT));}
#include <project_vertex>`);
    // At most 16 attributes are guaranteed, so several values share one. qId: vertex, is top, part, vertex to use under a hat.
    sh.vertexShader=swap(sh.vertexShader,'attribute vec3 qNextPosition; attribute vec3 qNextNormal; attribute float qMix; attribute float qCloth; attribute vec3 qTint; attribute vec2 qHop;','');
    sh.vertexShader=`uniform highp sampler2D tDance; attribute vec4 qId; attribute vec4 qA; attribute vec4 qB; attribute vec4 qStance; attribute vec4 qLook; attribute vec3 qTint; varying float vLamp; varying vec4 vWear;
#define qCloth qId.y
#define qHop vec2(0.,qB.z)
float dBit(float b){return mod(floor(qLook.w/b),2.);}
vec3 dRGB(float c){return vec3(floor(c/65536.),mod(floor(c/256.),256.),mod(c,256.))/255.;}
vec4 dRow(float r){float i=r*${b.total}.+(dBit(1.)>.5?qId.w:qId.x),y=floor(i/${WIDTH}.);return texture2D(tDance,(vec2(i-y*${WIDTH}.,y)+.5)/vec2(${WIDTH}.,${b.height}.));}
vec3 dNorm(float w){float a=floor(w/4096.);vec2 e=vec2(a,w-a*4096.)/4095.*2.-1.;vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x<0.?-1.:1.,v.y<0.?-1.:1.);return normalize(v);}
void dance(vec3 q,out vec3 p,out vec3 n){float b=q.x*${ROWS}.,k=floor(q.y),s=q.y-k;s=s*s*(3.-2.*s);vec4 a=dRow(b+k),c=dRow(b+mod(k+1.,${KEYS}.));vec3 m=dRow(b+${KEYS}.).xyz;p=m+(mix(a.xyz,c.xyz,s)-m)*q.z;n=mix(dNorm(a.w),dNorm(c.w),s);}
`+sh.vertexShader;
    sh.vertexShader=swap(sh.vertexShader,'objectNormal=normalize(mix(normal,qNextNormal,qMix));',still?`vec4 dR=dRow(qA.x*${ROWS}.+qA.y);vec3 dP=mix(dR.xyz,dRow(qA.x*${ROWS}.+mod(qA.y+1.,${KEYS}.)).xyz,uBob.y*(.5+.5*sin(3.14159*(uBob.x+qA.w*.16)))),dN=dNorm(dR.w);objectNormal=dN;`:`vec3 dP,dN;dance(qA.xyz,dP,dN);if(qA.w<1.){vec3 oP,oN;dance(vec3(qB.xy,qA.z),oP,oN);dP=mix(oP,dP,qA.w);dN=mix(oN,dN,qA.w);}objectNormal=normalize(dN);`);
    sh.vertexShader=swap(sh.vertexShader,'transformed=mix(position,qNextPosition,qMix);',`transformed=dP;vLamp=step(8.5,qId.z);if(vLamp>.5&&mod(qB.w,2.)<.5||abs(qId.z-7.)<.5&&dBit(1.)<.5)transformed=vec3(0.,.02,0.);
vWear=vec4(position,abs(qId.z-3.)<.5?qLook.x:-1.);
float legs=(abs(qId.z-2.)<.5||abs(qId.z-4.)<.5||abs(qId.z-5.)<.5)?1.:0.,down=clamp(1.-transformed.y/.90,0.,1.),sd=clamp(position.x/.05,-1.,1.),turn=-sd*qStance.z*smoothstep(0.,.6,down);
if(legs>.5){vec2 r=transformed.xz-vec2(transformed.x-position.x+sd*.13,.0);transformed.xz+=vec2(r.x*cos(turn)-r.y*sin(turn),r.x*sin(turn)+r.y*cos(turn))-r;
transformed.x+=sd*qStance.x*down;transformed.z+=sd*qStance.y*down-max(0.,sd*qStance.w)*.085*sin(3.14159*clamp(down*1.05,0.,1.));}`);
    // Clothes: colours by part in the vertex shader, patterns from the resting position in the fragment shader.
    sh.vertexShader=swap(sh.vertexShader,'vColor.rgb=mix(vColor.rgb,qFabric,qCloth);',`vColor.rgb=mix(vColor.rgb,qFabric,qCloth);
if(qId.z<2.5)vColor.rgb*=mix(vec3(.72,.68,.66),vec3(1.14,1.14,1.15),fract(qLook.w));
if(abs(qId.z-1.)<.5&&dBit(2.)>.5)vColor.rgb=qFabric*.94;
if(abs(qId.z-4.)<.5||abs(qId.z-2.)<.5&&dBit(4.)>.5&&position.y>.11)vColor.rgb=dRGB(qLook.y)*(.75+.5*qLuma);
if(abs(qId.z-6.)<.5)vColor.rgb=dRGB(qLook.z)*(.7+1.2*qLuma);
if(abs(qId.z-7.)<.5)vColor.rgb=dRGB(floor(qB.w/2.));`);
    sh.fragmentShader=swap('varying vec4 vWear;\n'+sh.fragmentShader,'#include <color_fragment>',`#include <color_fragment>
{float w=floor(vWear.w+.5),near=clamp(1.6-length(vViewPosition)/26.,0.,1.);vec3 q=vWear.xyz,base=diffuseColor.rgb;float lum=dot(base,vec3(.3,.59,.11));vec3 other=lum>.42?base*.38:base*.5+.42;
if(w==1.)diffuseColor.rgb=mix(base,other,smoothstep(-.18,.18,sin(q.y*82.))*near);
else if(w==2.){vec2 e=vec2(q.x,q.y-1.27);float ring=1.-smoothstep(.006,.014,abs(length(e*vec2(1.,1.25))-.062)),bars=step(abs(e.x),.10)*step(abs(e.y+.105),.011);float star=1.-smoothstep(.030,.036,abs(e.x)+abs(e.y));diffuseColor.rgb=mix(base,other,clamp(ring+bars+star,0.,1.)*near);}
else if(w==3.){float open=.022+max(0.,1.30-q.y)*.16;if(q.z<-.11&&abs(q.x)<open)diffuseColor.rgb=other;else if(q.y>1.385)diffuseColor.rgb=base*.62;else if(q.y<1.0)diffuseColor.rgb=base*.72;}
else if(w==4.){float a=smoothstep(-.2,.2,sin(q.y*70.)),b=smoothstep(-.2,.2,sin((q.x+q.z*.6)*70.));diffuseColor.rgb=base*mix(1.,.36+.42*(a+b),near);}
else if(w==5.){vec2 g=vec2(q.x+q.z*.7,q.y)*15.;vec2 id=floor(g);vec2 f=fract(g)-.5+.28*vec2(sin(id.y*2.4),sin(id.x*3.1));diffuseColor.rgb=mix(base,other,(1.-smoothstep(.17,.25,length(f*vec2(1.,1.35))))*near);}}`);
    sh.fragmentShader=swap('uniform vec3 uSun;uniform vec3 uSky;uniform vec4 uSmoke;uniform float uDark;uniform sampler2D tShade;uniform vec4 uShadeBox;varying float vLamp;\n'+sh.fragmentShader,'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`// Smoke between the camera and the person: thicker with distance and towards the floor, lit by the same pools.
float smokeD=length(vViewPosition),smokeA=uSmoke.w*clamp(.10+.72*smoothstep(7.,34.,smokeD)+.34*(1.-smoothstep(0.,3.2,vCrowdWorld.y))*smoothstep(3.,14.,smokeD),0.,1.);
// A dark floor: light reaches heads, arms and shoulders, legs sink into the dark and the far rows dissolve in the smoke.
float dense=texture2D(tShade,(vCrowdWorld.xz-uShadeBox.xy)*uShadeBox.zw).r,back=smoothstep(8.,40.,smokeD);
float up=smoothstep(.45+.35*dense,1.62+.10*dense,vWear.y);up*=1.-.45*back;outgoingLight=outgoingLight*uDark*(mix(.20,.03,dense)*(1.-.6*back)+.84*up)+pool*castEdge*(.10+.90*up)*.75;
// Open air: a low sun behind the stage draws a warm edge, the evening sky fills from above. Both are black indoors.
{vec3 sN=normalize(normal),sL=normalize(mat3(viewMatrix)*vec3(-.24,.26,-.93));float sD=max(0.,dot(sN,sL)),sE=pow(1.-clamp(dot(sN,normalize(vViewPosition)),0.,1.),2.4),sU=.5+.5*dot(sN,normalize(mat3(viewMatrix)*vec3(0.,1.,0.)));
outgoingLight+=(uSun*(diffuseColor.rgb*sD*.55+sD*sE*.85+sE*.10)+uSky*diffuseColor.rgb*sU*1.1)*(.06+.94*up);}
outgoingLight=mix(outgoingLight,(uSmoke.rgb*.42+pool*.34)*(mix(.35,.10,dense)+.65*up)*(1.-.35*back),smokeA);outgoingLight=mix(outgoingLight,vec3(1.55,1.65,1.8),step(.5,vLamp));gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
  };m.customProgramCacheKey=()=>'ultra-dance-'+(still?'still-':'')+style+b.total+'-'+b.height;return m;
}
function create({list,people,material:base,palette,style,still=false}){
  const T=root.THREE,b=bake(list),{clips}=b,smoke={value:new T.Vector4(.3,.3,.4,0),bob:{value:new T.Vector2()},dark:{value:1},sun:{value:new T.Vector3()},sky:{value:new T.Vector3()},tex:{value:null},box:{value:new T.Vector4(0,0,1,1)}},mat=material(base,b,style,smoke,still),group=new T.Group(),jump=clips.indexOf('jump'),phone=clips.indexOf('phone');group.name='ultra-crowd';
  const sets=[0,1].flatMap(lod=>b.models.map((d,k)=>{const cap=Math.max(1,people.filter(x=>x.p.variant%4===k).length),g=new T.BufferGeometry(),dyn=n=>new T.InstancedBufferAttribute(new Float32Array(cap*n),n).setUsage(T.DynamicDrawUsage);const idx=lod?d.far:d.index;g.setIndex(idx);
    for(const x of ['position','normal','color','qId'])g.setAttribute(x,d[x]);const qA=dyn(4),qB=dyn(4),qStance=dyn(4),qLook=dyn(4),qTint=dyn(3);for(const [x,v] of Object.entries({qA,qB,qStance,qLook,qTint}))g.setAttribute(x,v);
    const m=new T.InstancedMesh(g,mat,cap);m.name='ultra-crowd-'+k+(lod?'-far':'');m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor=dyn(3);m.count=0;group.add(m);return {m,qA,qB,qStance,qLook,qTint,n:0,triangles:idx.count/3}}));
  const N=Math.max(...people.map(x=>x.i))+1,now=new Int16Array(N).fill(-1),was=new Int16Array(N),since=new Float32Array(N),excited=new Uint8Array(N),looks=people.reduce((o,{i})=>(o[i]=look(style,i),o),[]),nearZ=Math.min(...people.map(x=>x.p.z));
  const mosh=still?-1:clips.indexOf('mosh'),spot={x:0,y:0,z:0,face:null},yaw=new Float32Array(N);let pit=new Map(),pitKey='',open=0,wide=false;
  let ph=0,pitAt=0,pitStep=0,checked=false,level=0,on=true,last=0,lastCombo=0,event=null,count=0,triangles=0,serial=0;
  /* The pit follows the places people have now (they change with the number of lanes). */
  function findPit(M){const key=people.reduce((s,{i})=>i%29?s:s+M[i*16+12]*(1+i%7)+M[i*16+14],0).toFixed(2);if(key===pitKey)return;pitKey=key;pit=pits(people.filter(x=>x.p.k).map(({i})=>({i,x:M[i*16+12],y:M[i*16+13],z:M[i*16+14]})));yaw.fill(0)}
  return {list,group,clips,sets,now,get pit(){return pit},get open(){return open},
    haze(l){const c=new T.Color(l.tint);smoke.value.set(c.r,c.g,c.b,l.haze);smoke.dark.value=l.dark*(still?.72:1);smoke.sun.value.fromArray(l.sun||[0,0,0]);smoke.sky.value.fromArray(l.sky||[0,0,0]);if(l.shade){smoke.tex.value=l.shade.tex.value;smoke.box.value=l.shade.box.value}},
    bob(phase,energy,motion){smoke.bob.value.set(((phase%64)+64)%64,motion?.45+.55*Math.min(1,energy):0)},
    turn:i=>(hash(i,6)-.5)*.75*hash(i,7), // most face the stage, a few are turned to a friend
    begin(phase,energy,combo,motion){
      ph=phase;on=motion;if(ph<last-.5||ph>last+8){now.fill(-1);event=null}last=ph;
      if(combo!==lastCombo){if(combo&&Math.floor(combo/10)>Math.floor(lastCombo/10))event={kind:'cheer',at:ph,len:combo%50===0?8:4,share:combo%50===0?.92:.6,id:++serial};else if(combo<lastCombo&&lastCombo>=10)event={kind:'sigh',at:ph,len:3,share:.5,id:++serial};lastCombo=combo}
      level=Math.max(0,Math.min(1,energy+.3*Math.min(1,combo/50)));if(event&&ph>event.at+event.len+2)event=null;
      if(mosh>0){const was=wide;wide=on&&level>(was?.50:.62);const db=Math.max(0,Math.min(1,ph-pitAt));pitAt=ph;open=on?Math.max(0,Math.min(1,open+(wide?db/3:-db/4))):0;pitStep=db}
      count=triangles=0;checked=false;for(const s of sets)s.n=0;
    },
    add(p,i,matrices,colors,far=false){
      const s=sets[p.variant%4+(far?4:0)],j=s.n++,own=.12+.62*p.rank;excited[i]=level>own+(excited[i]?-.05:.02)?1:0;
      let want=0,beat=ph;if(mosh>0&&!checked){checked=true;findPit(matrices)}const mate=mosh>0?pit.get(i):null,runs=mate&&mate.run>=0;
      if(on){const t=event?ph-event.at-(p.z-nearZ)*.05:-1,joins=event&&t>=0&&t<event.len&&hash(i,event.id+200)<event.share;want=choose(clips,i,p.rank,ph,level,!!excited[i],joins?event:null);if(runs&&open>.25)want=mosh;
        beat=ph-.03+(hash(i,8)+hash(i,9)-1)*.13+(hash(i,10)<.22?1:0)} // on the beat within about an eighth of a beat; some sway the other way
      if(now[i]<0||!on){now[i]=was[i]=want;since[i]=ph-1}else if(want!==now[i]&&ph-since[i]>FADE){was[i]=now[i];now[i]=want;since[i]=ph}
      if(still){now[i]=choose(clips,i,p.rank,hash(i,13)*64,.6,hash(i,14)<.55,null)}
      const reach=(.62+.6*hash(i,11))*(.8+.2*level),key=c=>(((beat*(SLOW[clips[c]]||1)*2)%KEYS)+KEYS)%KEYS,f=Math.max(0,Math.min(1,(ph-since[i])/FADE)),c=now[i],o=was[i];
      s.qA.array.set([c,on?key(c):0,reach,f*f*(3-2*f)],j*4);const l=looks[i],fly=on?flight(beat)*(.10+.13*hash(i,12))*((c===jump?f:0)+(o===jump?1-f:0)):0;
      const e=open*open*(3-2*open);
      if(still)s.qA.array.set([c,hash(i,15)*KEYS|0,(hash(i,10)<.22?-1:1)*(.6+.6*hash(i,11)),hash(i,8)-.5],j*4);
      s.qB.array.set([o,on?key(o):0,fly,l.hatColor*2+((f<.5?o:c)===phone?1:0)],j*4);s.qStance.array.set([l.wide,l.step,l.out,l.knee],j*4);
      s.qLook.array.set([l.top,l.lower,l.hair,(l.hat?1:0)+(l.sleeves?2:0)+(l.legs?4:0)+l.skin*.98],j*4);
      const A=s.m.instanceMatrix.array,at=j*16;A.set(matrices.subarray(i*16,i*16+16),at);
      if(mate&&(e>0||yaw[i])){shove(mate,ph,e,spot);A[at+12]+=spot.x;A[at+13]+=spot.y;A[at+14]+=spot.z;
        if(runs){let d=(wide||e>.6?spot.face:0)-yaw[i];d-=Math.PI*2*Math.round(d/(Math.PI*2));const most=pitStep*2.4;yaw[i]+=Math.max(-most,Math.min(most,d));const C=Math.cos(yaw[i]),D=Math.sin(yaw[i]);for(const q of [0,4,8]){const x=A[at+q],z=A[at+q+2];A[at+q]=x*C+z*D;A[at+q+2]=z*C-x*D}}}
      if(runs&&!on)yaw[i]=0;
      s.m.instanceColor.array.set(colors.subarray(i*3,i*3+3),j*3);s.qTint.array.set(palette[p.variant],j*3);
      count++;triangles+=s.triangles;
    },
    end(){for(const s of sets){s.m.count=s.n;s.m.visible=s.n>0;for(const a of [s.m.instanceMatrix,s.m.instanceColor,s.qA,s.qB,s.qStance,s.qLook,s.qTint]){a.updateRange.offset=0;a.updateRange.count=s.n*a.itemSize;a.needsUpdate=true}}},
    get count(){return count},get triangles(){return triangles},get event(){return event}};
}
const api={create,choose,pits,shove,PIT,look,flight,bake};root.BBUltraDance=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
