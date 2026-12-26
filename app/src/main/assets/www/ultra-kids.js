/* MIDI-Beat Ultra: the four Kids worlds and the Kids menu, built from scratch in one toy-like style.
 * Club = a sugar disco round a giant boombox. Beach = a sunny lagoon with a sand castle. Studio = a producer's desk seen by tiny visitors.
 * Space = a party on a small moon. Original design, visual only: the older scenery is masked while Ultra is shown and comes back untouched. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltraKids=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
const THREE=root.THREE,N=root.BBUltraNeon;if(!THREE||!N?.kit)return {};
const PI=Math.PI,s=N.shared,time={uBeat:s.uBeat,uEnergy:s.uEnergy,uTime:s.uTime,uPhase:s.uPhase},F=x=>{const t=(+x).toFixed(4);return x<0?'('+t+')':t},V3=a=>'vec3('+a.map(F).join(',')+')';
const H=2.2,SZ=-27; // stage height and depth, in the venue's own space (floor = 0)
/* One light setup per world. sun: direction and colour; sky/ground: fill from above and below; spot: glow from the stage; air: haze colour and reach. */
const LOOK={
  club:{sun:[.35,.85,.55],sunC:[.62,.50,.72],sky:[.34,.27,.52],gnd:[.22,.09,.24],spot:[1.0,.42,.78],rim:[.45,.75,1.0],air:[.20,.075,.29],reach:62},
  beach:{sun:[-.55,.80,.42],sunC:[1.02,.92,.70],sky:[.38,.46,.56],gnd:[.30,.24,.17],spot:[.18,.13,.07],rim:[.55,.62,.62],air:[.62,.84,.92],reach:120},
  studio:{sun:[-.60,.78,.30],sunC:[1.02,.76,.46],sky:[.24,.25,.34],gnd:[.22,.13,.09],spot:[.32,.55,.80],rim:[.85,.62,.40],air:[.17,.11,.15],reach:85},
  space:{sun:[.62,.62,.30],sunC:[.98,.86,.88],sky:[.17,.17,.34],gnd:[.16,.09,.24],spot:[.36,.80,.90],rim:[.75,.45,1.0],air:[.075,.045,.17],reach:130}};
LOOK.menu={...LOOK.club,sunC:[1.02,.90,1.0],sky:[.46,.40,.62],gnd:[.30,.15,.30],reach:80};
const CAST={club:[[0xa77bff,5],[0xffd23f,1],[0x3ee0d0,3]],beach:[[0x3ee0d0,3],[0xffd23f,1],[0xff7ad9,6]],studio:[[0xff9a3c,5],[0x4aa8ff,0],[0x8ff07a,1]],space:[[0xff7ad9,3],[0x4aa8ff,1],[0xffd23f,5]]};
const NOISE='float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}vec3 hue(float t){return clamp(abs(fract(t+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}';
// Soft plastic: wrapped light that turns warmer and more saturated where it fades, a rim from the stage and one round highlight.
const light=L=>`uniform float uBeat,uEnergy,uTime,uPhase;uniform vec3 uStage;uniform float uU;const vec3 SUN=${V3(new THREE.Vector3(...L.sun).normalize().toArray())};
  vec3 toy(vec3 P,vec3 n,vec3 V,vec3 a,float gloss){float d=dot(n,SUN),w=max(0.,(d+.45)/1.45);vec3 c=a*mix(${V3(L.gnd)},${V3(L.sky)},n.y*.5+.5);
    c+=a*${V3(L.sunC)}*w*w;c+=a*a*${V3(L.sunC)}*.42*smoothstep(-.45,.05,d)*(1.-smoothstep(.05,.6,d));
    vec3 S=uStage-P;float q=length(S)/uU;S=normalize(S);float k=max(0.,dot(n,S)*.7+.3)*30./(30.+q*q*.22)*(.65+.5*uBeat*uEnergy);c+=a*${V3(L.spot)}*k;
    float f=pow(1.-max(0.,dot(n,V)),3.);c+=${V3(L.rim)}*f*(.12+.55*max(0.,dot(n,S)*.6+.4))*(a*.7+.3);
    float h=max(0.,dot(n,normalize(SUN+V)));c+=gloss*(${V3(L.sunC)}*.8+.1)*(smoothstep(.955,.985,h)*.42+pow(h,14.)*.16);return c;}
  vec3 air(vec3 c,vec3 P){float d=length(P-cameraPosition)/(uU*${F(L.reach)});return mix(c,${V3(L.air)},1.-exp(-d*d));}`;
const mat=(name,at,vertexShader,fragmentShader,extra={})=>new THREE.ShaderMaterial({name:'kids-'+name,toneMapped:false,extensions:{derivatives:true},uniforms:{...time,...at},vertexShader,fragmentShader,...extra});
const WORLD='varying vec3 vP;varying vec2 vU;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vU=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
/* Scenery shader for N.kit. Kinds: 0 satin, 1 metal, 2 speaker cloth, 3 light, 5 candy stripes, 6 wood, 7 sand, 8 beach-ball gores, 9 sprinkles,
 * 10 paper edges, 11 leaf, 13 speaker cap that moves with the kick. Boxes are shaded as if their edges were rounded. */
function plastic(L,at){return mat('toy',at,`attribute vec2 aKind;attribute float aBox;uniform float uBeat,uEnergy;varying vec4 vC,vL,vS;varying vec3 vP,vO,vA,vB,vD;
  void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vS=vec4(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz),aBox);vC=vec4(instanceColor,aKind.x);vL=vec4(position,aKind.y);vO=normal;
    vA=m[0].xyz/vS.x;vB=m[1].xyz/vS.y;vD=m[2].xyz/vS.z;if(aKind.x>12.5)w.z+=.16*vS.x*uBeat*uEnergy;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  `varying vec4 vC,vL,vS;varying vec3 vP,vO,vA,vB,vD;${NOISE}${light(L)}
  void main(){float kd=vC.w;vec3 a=vC.rgb,p=vL.xyz*vS.xyz/uU,h=.5*vS.xyz/uU,o=normalize(vO/vS.xyz);
    if(kd>2.5&&kd<3.5){float c=.5+.5*sin(uPhase*3.1416-vL.w*6.2832);gl_FragColor=vec4(a*(.62+.55*c*(.35+uBeat*(.4+.6*uEnergy))),1.);return;}
    if(vS.w>.5){float r=min(.22,.7*min(h.x,min(h.y,h.z)));vec3 q=max(abs(p)-(h-r),0.);o=normalize(q*sign(p)+vO*.0001);}
    vec3 n=normalize(vA*o.x+vB*o.y+vD*o.z),V=normalize(cameraPosition-vP);float gl=.45;
    vec2 q=vS.w>.5?(abs(vO.y)>.6?p.xz:abs(vO.x)>.6?p.zy:p.xy):vec2(atan(vL.z,vL.x)*max(h.x,.01),p.y);
    if(kd>.5&&kd<1.5){float e=reflect(-V,n).y;a=a*(.55+.9*smoothstep(-.1,.75,e)-.4*smoothstep(.12,.0,abs(e-.05)));gl=1.2;}
    else if(kd>1.5&&kd<2.5){vec2 g=(vS.w>.5?q:p.xz)*5.;float fw=fwidth(g.x)+fwidth(g.y);a*=mix(1.25-.8*smoothstep(.42,.28,length(fract(g)-.5)),.88,smoothstep(.4,1.4,fw));gl=.05;}
    else if(kd>4.5&&kd<5.5){float t=vS.w>.5?(q.x+q.y)*.5:atan(vL.z,vL.x)/6.2832*3.+p.y*.32,x=abs(fract(t)-.5),fw=fwidth(t)+.004;a=mix(vec3(.96,.93,.90),a,smoothstep(.25-fw,.25+fw,x));gl=.9;}
    else if(kd>5.5&&kd<6.5){float g=ns(vec2(q.x*.6,q.y*7.))*.6+ns(vec2(q.x*2.,q.y*22.))*.4;a*=.72+.5*g;gl=.2;}
    else if(kd>6.5&&kd<7.5){float g=ns(q*9.),b=ns(q*1.3);a*=.80+.18*g+.14*b;vec2 j=vec2(q.x/1.5+.5*mod(floor(q.y/.75),2.),q.y/.75);j=abs(fract(j)-.5);a*=1.-.10*smoothstep(.44,.49,max(j.x,j.y))*(1.-smoothstep(.2,.8,fwidth(q.x)));gl=.02;}
    else if(kd>7.5&&kd<8.5){float t=(atan(vL.z,vL.x)/6.2832+.5)*8.,x=fract(t*.5);a=x<.5?a:vec3(.97,.95,.92);gl=.7;}
    else if(kd>8.5&&kd<9.5){vec2 g=q*1.5,i=floor(g),f=fract(g)-.5;float r=h1(i)*6.28;vec2 u=vec2(cos(r)*f.x+sin(r)*f.y,cos(r)*f.y-sin(r)*f.x);float m=1.-smoothstep(.07,.10,length(vec2(max(abs(u.x)-.16,0.),u.y)));a=mix(a,.35+.65*hue(h1(i+4.)),m);gl=.8;}
    else if(kd>9.5&&kd<10.5){a*=.82+.18*mix(step(.5,fract(q.y*11.)),.5,smoothstep(.3,1.,fwidth(q.y*11.)));gl=.05;}
    else if(kd>10.5&&kd<11.5){a*=.70+.55*smoothstep(-.5,.5,vL.x)+.12*sin(vL.x*60.);a=mix(a,a*1.35+vec3(.05,.06,0.),smoothstep(.06,.02,abs(vL.z)));if(dot(n,V)<0.)n=-n;gl=.3;}
    gl_FragColor=vec4(air(toy(vP,n,V,a,gl),vP),1.);}`,{side:THREE.FrontSide})}
/* The visitors. One round body with hands, feet and nine pieces of headgear in one mesh; each visitor shows its own. All motion is in the vertex shader. */
function visitorShape(fine){
  const P=[],A=[],Nn=[],I=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  const add=(g,part,tone,p,sc=[1,1,1],r=[0,0,0])=>{m.compose(new THREE.Vector3(...p),q.setFromEuler(e.set(...r)),new THREE.Vector3(...sc));g.applyMatrix4(m);const o=P.length/3,a=g.attributes;P.push(...a.position.array);Nn.push(...a.normal.array);for(let i=0;i<a.position.count;i++)A.push(part,tone);for(const i of g.index.array)I.push(i+o);g.dispose()};
  const b=(w,h)=>new THREE.SphereGeometry(1,w,h),c=(a,z,h,n)=>new THREE.CylinderGeometry(a,z,h,n),lo=fine?[7,5]:[4,3],n=fine?10:5;
  add(fine?b(18,12):b(9,7),0,0,[0,1,0],[1,.93,1]);
  for(const x of [-1,1]){add(b(...lo),x<0?1:2,0,[0,0,0],[.25,.25,.25]);add(b(...lo),3,1,[x*.46,.10,.22],[.30,.16,.38])}
  for(const x of [-1,1])add(b(...lo),10,0,[x*.55,1.80,0],[.24,.40,.16],[0,0,-x*.35]);
  add(c(.035,.035,.55,5),11,3,[0,2.12,0]);add(b(...lo),11,1,[0,2.45,0],[.17,.17,.17]);
  add(c(.02,.44,.95,n),12,1,[.12,2.28,0],[1,1,1],[0,0,-.12]);add(b(...lo),12,2,[.18,2.78,0],[.15,.15,.15]);
  add(fine?new THREE.SphereGeometry(1,14,5,0,PI*2,0,PI/2):new THREE.SphereGeometry(1,7,3,0,PI*2,0,PI/2),13,1,[0,1.36,-.02],[.92,.72,.92]);add(c(.62,.62,.07,n),13,1,[0,1.44,.78],[1,1,.8],[.16,0,0]);
  add(new THREE.TorusGeometry(1.03,.09,fine?5:3,fine?12:6,PI),14,3,[0,1.12,0]);for(const x of [-1,1])add(c(.34,.34,.24,n),14,1,[x*1.03,1.08,0],[1,1,1],[0,0,PI/2]);
  for(const x of [-1,1])add(new THREE.ConeGeometry(.27,.50,n),15,1,[x*.24,2.02,0],[1,1,.6],[0,0,x*PI/2]);add(b(...lo),15,2,[0,2.02,0],[.14,.14,.14]);
  for(let i=0;i<3;i++)add(new THREE.ConeGeometry(.14,.55,5),16,0,[(i-1)*.2,2.05-.05*Math.abs(i-1),0],[1,1,1],[0,0,(1-i)*.45]);
  add(fine?new THREE.SphereGeometry(1,14,5,0,PI*2,0,PI/2):new THREE.SphereGeometry(1,7,3,0,PI*2,0,PI/2),17,1,[0,1.40,0],[.90,.86,.90]);add(c(.95,.95,.22,n),17,2,[0,1.44,0]);add(b(...lo),17,2,[0,2.32,0],[.20,.20,.20]);
  add(c(1.25,1.32,.06,n+4),18,2,[0,1.62,0]);add(c(.62,.72,.46,n),18,2,[0,1.86,0]);add(c(.735,.735,.13,n),18,1,[0,1.70,0]);
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('aA',new THREE.Float32BufferAttribute(A,2));g.setIndex(I);return g;
}
const MOVE=`attribute vec4 aT;attribute vec4 aP;attribute vec3 aS;uniform float uBeat,uEnergy,uTime,uPhase,uPlay,uHands;
  // hop, lean, squash, twist for one visitor; x of aP = delay, y = how it dances, z = headgear, w = how easily it joins in
  float joins(){return uPlay*smoothstep(-.10,.06,uEnergy*.85+.22-aP.w);}
  vec4 dance(float on){float p=uPhase+aP.x*.22,b=fract(p),up=sin(3.1416*b),hit=exp(-b*5.)+exp(-(1.-b)*9.);vec4 d=vec4(0.);float e=.55+.45*uEnergy;
    if(aP.y<1.)d=vec4(up*.62*e,0.,.16*hit,0.);else if(aP.y<2.)d=vec4(.06*abs(sin(3.1416*p)),.24*sin(3.1416*p*.5+1.5708),.05*hit,.18*sin(3.1416*p*.5));
    else if(aP.y<3.)d=vec4(0.,.05*sin(3.1416*p),.20*hit*e,0.);else if(aP.y<4.)d=vec4(up*.16,0.,.08*hit,.55*sin(3.1416*p));else{float q=fract(p*.25);d=vec4(max(0.,sin(3.1416*min(1.,q*4.)))*.95*e,.10*sin(3.1416*p*.5),.10*hit,0.);}
    d*=on;d.z+=.018*sin(uTime*1.9+aP.x*20.);d.y+=.03*sin(uTime*.7+aP.x*30.);return d;}`;
function crowdMat(L,at,dim){return mat('visitor',at,`${MOVE}attribute vec2 aA;attribute vec3 aCol;attribute vec3 aAcc;varying vec3 vP,vN,vL,vC;varying vec3 vK;
  void main(){float on=joins();vec4 d=dance(on);vec3 p=position,n=normal;float part=aA.x;
    if(part>9.5&&abs(part-10.-aP.z)>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
    if(part>.5&&part<2.5){float x=part<1.5?-1.:1.,g=fract(uPhase+aP.x*.22),up=on*step(aP.w,uHands*.75);vec3 rest=vec3(x*1.08,.72+.05*sin(uTime*2.+aP.x*9.),.30),high=vec3(x*(.95-.55*step(2.,aP.y)*step(aP.y,3.)*pow(sin(3.1416*g),3.)),1.72+.30*sin(3.1416*g),.30);p+=mix(rest,high,up);}
    if(part>2.5&&part<3.5)p.y-=d.x*.0;p.y*=1.-d.z;p.xz*=1.+d.z*.55;
    float cl=cos(d.y),sl=sin(d.y);p.xy=vec2(p.x*cl+p.y*sl,p.y*cl-p.x*sl);n.xy=vec2(n.x*cl+n.y*sl,n.y*cl-n.x*sl);p.y+=d.x;
    float yaw=aT.w+d.w,c=cos(yaw),k=sin(yaw);p=vec3(p.x*c+p.z*k,p.y,p.z*c-p.x*k);n=vec3(n.x*c+n.z*k,n.y,n.z*c-n.x*k);
    vL=position;if(part>.5&&part<2.5)vL.y=1.1;vN=n;vK=vec3(part,aS.y,aS.z);vC=aA.y<.5?aCol:aA.y<1.5?aAcc:aA.y<2.5?vec3(.95,.92,.88):vec3(.10,.07,.16);if(part>2.5&&part<3.5)vC=aCol*.72;
    vec4 w=modelMatrix*vec4(aT.xyz+p*aS.x,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  `varying vec3 vP,vN,vL,vC;varying vec3 vK;${NOISE}${light(L)}
  void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP),a=vC;float g=.55;
    if(vK.x<.5){vec3 o=normalize(vec3(vL.x,(vL.y-1.)/.93,vL.z));a=mix(a,a*.55+.45,smoothstep(.50,.30,length(vec2(o.x,(o.y+.38)*1.1)))*step(0.,o.z)*.75);
      if(vK.y>1.5)a=mix(a,a*.62+.05,smoothstep(.02,-.02,abs(fract(o.y*2.4+.2)-.5)-.22)*step(o.z,.35));else if(vK.y>.5){vec2 u=vec2(atan(o.x,-o.z)*2.2,o.y*2.4),i=floor(u);a=mix(a,a*.5+.48,smoothstep(.30,.26,length(fract(u)-.5))*step(.35,h1(i+vK.z*9.))*step(o.z,.3));}
      if(o.z>.3){vec2 e=vec2(abs(o.x)-.34,o.y-.16);float w=1.-smoothstep(.150,.165,length(e*vec2(1.,.9))),b=1.-smoothstep(.095,.108,length(e*vec2(1.,.9)-vec2(0.,-.01)));a=mix(a,vec3(1.),w);a=mix(a,vec3(.07,.04,.13),b);a+=(1.-smoothstep(.025,.035,length(e-vec2(.03,.045))))*1.2;
        a=mix(a,vec3(1.,.42,.60),(1.-smoothstep(.06,.13,length(vec2(abs(o.x)-.56,o.y+.06))))*.6);float m=length(vec2(o.x,(o.y+.02)));a=mix(a,vec3(.10,.05,.15),smoothstep(.030,.018,abs(m-.13))*step(o.y,-.04));g*=1.-w*.5;}}
    vec3 c=toy(vP,n,V,a,g);c*=.52+.48*smoothstep(-.1,1.1,vL.y);
    // The show is on the stage: visitors get a little darker the further they stand from it
    c*=mix(1.,${F(dim)},smoothstep(10.,30.,length(uStage.xz-vP.xz)/uU));gl_FragColor=vec4(air(c,vP),1.);}`)}
// Bubble helmets for the moon party: only the rim and a window reflection are drawn.
function helmets(L,at,geo,fine){const b=new THREE.SphereGeometry(1.42,fine?18:10,fine?12:7),g=new THREE.InstancedBufferGeometry();g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('normal',b.attributes.normal);for(const k of ['aT','aP','aS'])g.setAttribute(k,geo.attributes[k]);g.instanceCount=geo.instanceCount;
  return new THREE.Mesh(g,mat('helmet',at,`${MOVE}varying vec3 vP,vN;void main(){vec4 d=dance(joins());vec3 p=position;p.y+=1.12;p.y*=1.-d.z;p.xy=vec2(p.x*cos(d.y)+p.y*sin(d.y),p.y*cos(d.y)-p.x*sin(d.y));p.y+=d.x;vN=normal;vec4 w=modelMatrix*vec4(aT.xyz+p*aS.x,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    'varying vec3 vP,vN;void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP);float f=pow(1.-max(0.,dot(n,V)),2.6),h=max(0.,dot(n,normalize(vec3(.62,.62,.30)+V)));gl_FragColor=vec4(vec3(.42,.72,.95)*f*.62*smoothstep(46.,12.,length(cameraPosition-vP))+vec3(.9)*smoothstep(.965,.985,h)*.5,1.);}',{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}))}
function crowd(L,at,style,ground){
  const N0=style==='studio'?150:style==='menu'?46:style==='space'?185:210,g=new THREE.Group(),list=[];g.name='kids-ultra-crowd';let r=41;const rnd=()=>(r=(r*16807)%2147483647)/2147483647,pal=[0xff5b87,0xffcf3a,0x2fd6c4,0x9d6bff,0xff8f45,0x6fdc7c,0xff6fd0,0x3f9dff];
  // Loose rows on both sides of the free aisle; a few stand close together, a few talk to a friend instead of watching.
  for(let i=0;i<N0;i++){const k=(i+.5)/N0,side=i%2?1:-1,row=Math.floor(rnd()*13),near=1-row/13;list.push({side,u:Math.pow(rnd(),.85),row,jx:rnd()-.5,jz:rnd()-.5,s:.60+rnd()*.30,turn:rnd()<.13?(rnd()<.5?1.5:-1.5):0,p:[rnd(),Math.floor(rnd()*5),Math.floor(rnd()*10),0],pat:rnd()<.30?1:rnd()<.3?2:0,c:pal[Math.floor(rnd()*8)],a:pal[Math.floor(rnd()*8)],seed:rnd(),near,k})}
  list.map((p,i)=>i).sort(()=>rnd()-.5).forEach((i,j)=>{list[i].p[3]=(j+.5)/list.length});
  const split=[list.filter(p=>p.row<3),list.filter(p=>p.row>=3)],m=crowdMat(L,at,style==='beach'?.86:.70),sets=split.map((l,j)=>{const geo=visitorShape(j===0),n=l.length,att=(name,size)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*size),size);geo.setAttribute(name,a);return a};
    const T=att('aT',4),P=att('aP',4),S=att('aS',3),C=att('aCol',3),A=att('aAcc',3),c=new THREE.Color();l.forEach((p,i)=>{P.setXYZW(i,...p.p);S.setXYZ(i,p.s,p.pat,p.seed);c.setHex(p.c);C.setXYZ(i,c.r,c.g,c.b);c.setHex(p.a===p.c?0xffffff:p.a);A.setXYZ(i,c.r,c.g,c.b)});geo.instanceCount=n;const mesh=new THREE.Mesh(geo,m);mesh.name='kids-visitors-'+j;mesh.frustumCulled=false;g.add(mesh);return {l,geo,T,n}});
  // Soft shadows, one quad each
  const q=new THREE.PlaneGeometry(2.9,2.6).rotateX(-PI/2),shade=mat('shade',at,`${MOVE}varying vec2 vU;varying float vH;void main(){vU=uv*2.-1.;vH=dance(joins()).x;vec4 w=modelMatrix*vec4(aT.xyz+position*aS.x*(1.-.25*vH)+vec3(0.,.035,0.),1.);gl_Position=projectionMatrix*viewMatrix*w;}`,`varying vec2 vU;varying float vH;void main(){float r=length(vU);gl_FragColor=vec4(${V3(L.gnd.map(x=>x*.18))},smoothstep(1.,.25,r)*(.86-.35*vH));}`,{transparent:true,depthWrite:false});
  const shades=sets.map(x=>{const geo=new THREE.InstancedBufferGeometry();geo.index=q.index;geo.setAttribute('position',q.attributes.position);geo.setAttribute('uv',q.attributes.uv);for(const k of ['aT','aP','aS'])geo.setAttribute(k,x.geo.attributes[k]);geo.instanceCount=x.n;const o=new THREE.Mesh(geo,shade);o.name='kids-shades';o.frustumCulled=false;o.renderOrder=-1;g.add(o);return geo});
  const hats=style==='space'?sets.map((x,j)=>{const o=helmets(L,at,x.geo,j===0);o.name='kids-helmets';o.frustumCulled=false;o.renderOrder=2;g.add(o);return o.geometry}):[];
  let width=-1;
  return {group:g,count:list.length,layout(w){if(w===width)return;width=w;for(const x of sets){x.l.forEach((p,i)=>{const X=p.side*(w+1.15+p.u*(style==='studio'?8.2:19-w)+p.jx*.5),z=2.2-p.row*1.62-p.jz*1.5;x.T.setXYZW(i,X,ground(X,z),z,Math.atan2(-X*.75,SZ-z)+p.turn)});x.T.needsUpdate=true}},
    share(v){sets.forEach((x,i)=>{const n=Math.max(1,Math.round(x.n*Math.min(1,v)));x.geo.instanceCount=shades[i].instanceCount=n;if(hats[i])hats[i].instanceCount=n})}};
}
/* ---------- Backdrops and floors ---------- */
const SKY={
  // Velvet drapes with a scalloped edge of light bulbs
  club:`float a=atan(d.x,-d.z),y=d.y;float f=sin(a*46.+sin(a*9.)*1.2),fold=.5+.5*f;vec3 c=mix(vec3(.17,.045,.27),vec3(.52,.11,.46),fold*.75);c*=.45+.75*smoothstep(-.05,.35,y);
    float u=a*7.,sc=.265-.045*sqrt(max(0.,1.-pow(abs(fract(u)-.5)*2.,2.)));float over=smoothstep(sc-.004,sc+.004,y);c=mix(c,mix(vec3(1.,.42,.62),vec3(1.,.78,.40),mod(floor(u),2.))*(.42+.35*smoothstep(.2,.5,y)),over);
    c*=1.-.45*smoothstep(sc,sc-.035,y)*(1.-over);vec2 b=vec2(fract(a*28.)-.5,(y-(sc-.004))*36.);float on=.45+.55*step(.5,fract(floor(a*28.)*.5+floor(uPhase)*.5));c+=vec3(1.,.82,.45)*exp(-dot(b,b)*9.)*1.5*on*(.7+.5*uBeat);
    vec2 g=vec2(a*13.+uTime*.05,y*13.-uTime*.03),i=floor(g);c+=hue(h1(i))*smoothstep(.20,.05,length(fract(g)-.5))*step(.80,h1(i+3.))*.20*(1.-over);`,
  // Clean summer sky with soft clouds, the sun and a rainbow over the castle
  beach:`float y=max(0.,d.y);vec3 c=mix(vec3(.74,.93,.96),vec3(.16,.52,.88),pow(smoothstep(0.,.55,y),.7));vec3 L=normalize(vec3(-.42,.20,-.9));float q=max(0.,dot(d,L));c+=vec3(1.,.86,.50)*(pow(q,26.)*.30+smoothstep(.9965,.9978,q)*1.0);
    vec2 p=vec2(atan(d.x,-d.z)*3.2+uTime*.006,y*9.);float n=fb(p*1.15),k=smoothstep(.50,.60,n+.10*sin(p.x*2.)-.28*smoothstep(.2,2.6,p.y));float under=fb(p*1.15+vec2(.10,-.22));c=mix(c,mix(vec3(.72,.84,.94),vec3(1.,.99,.96),smoothstep(-.10,.10,n-under+.02)),k*.92);
    float r=length(vec2(atan(d.x,-d.z)*1.02,d.y+.10)),t=(r-.40)/.085;if(t>0.&&t<1.)c=mix(c,.35+.65*hue(.80*t+.02+(t>.8?.0:0.)),.42*smoothstep(0.,.12,t)*smoothstep(1.,.88,t)*(1.-k*.6));`,
  // A warm room out of focus: wallpaper, a window at dusk and fairy lights
  studio:`float a=atan(d.x,-d.z),y=d.y;vec3 c=mix(vec3(.13,.075,.115),vec3(.30,.17,.19),smoothstep(-.15,.5,y));c+=.018*sin(a*60.);vec2 w=vec2(a-.62,y-.17);float m=smoothstep(.27,.25,abs(w.x))*smoothstep(.17,.15,abs(w.y));vec3 dusk=mix(vec3(.95,.48,.42),vec3(.24,.24,.55),smoothstep(-.14,.16,w.y));dusk*=1.-.75*smoothstep(.02,.012,abs(w.x))*1.;c=mix(c,dusk*.75,m);
    for(int i=0;i<3;i++){float f=float(i);vec2 g=vec2(a*(7.+f*2.)+f*.37,(y-.18-.05*f-.025*cos(a*9.+f))*(7.+f*2.));vec2 id=floor(g);float z=length(vec2(fract(g.x)-.5,g.y));c+=mix(vec3(1.,.70,.32),vec3(1.,.42,.50),step(.6,h1(id.xx+f)))*smoothstep(.17,.13,z)*(.16+.10*sin(uPhase*3.1416+id.x*2.)*uBeat);}`,
  // Nebula in candy colours with three sizes of stars
  space:`vec2 p=vec2(atan(d.x,-d.z)*2.4,d.y*2.8);float n=fb(p*1.3+vec2(uTime*.004,0.)),m=fb(p*2.1+n*1.6+5.);vec3 c=vec3(.030,.018,.085);c+=vec3(.55,.13,.62)*smoothstep(.36,.85,n)*.75;c+=vec3(.05,.42,.60)*smoothstep(.45,.85,m)*.62;c+=vec3(1.,.50,.42)*smoothstep(.62,.95,n*m*1.9)*.50;c*=.55+.75*m;
    for(int i=0;i<3;i++){vec2 g=p*(14.+13.*float(i)),id=floor(g);float h=h1(id+float(i)*7.),r=length(fract(g)-.5-.28*(vec2(h1(id+1.),h1(id+2.))-.5)*2.);c+=mix(vec3(.75,.85,1.),vec3(1.,.80,.65),h1(id+5.))*step(.80,h)*smoothstep(.13-.02*float(i),.0,r)*(.55+.45*sin(uTime*(1.+h*2.)+h*40.))*1.2;}`};
SKY.menu=SKY.club;
function sky(style,at,R,cy){const m=new THREE.Mesh(new THREE.SphereGeometry(R,40,24),mat('sky',at,'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',`varying vec3 vD;uniform float uBeat,uEnergy,uTime,uPhase;${NOISE}void main(){vec3 d=normalize(vD);${SKY[style]}gl_FragColor=vec4(c,1.);}`,{side:THREE.BackSide,depthWrite:false}));m.name='kids-sky';m.position.set(0,cy,0);m.renderOrder=9;m.frustumCulled=false;return m} // behind everything and drawn last, so covered sky costs nothing
const PLANKS='float pl(vec2 p,out float s){float i=floor(p.y/1.1);s=h1(vec2(i,3.));float e=abs(fract(p.y/1.1)-.5);return 1.-smoothstep(.455,.485,e);}';
const FLOOR={
  // Light tiles: a new figure every four beats, brightest near the stage
  club:`vec2 t=p/2.2,i=floor(t),f=abs(fract(t)-.5);float fw=fwidth(t.x)+fwidth(t.y),tile=1.-smoothstep(.43,.46+fw*.4,max(f.x,f.y));float b=floor(uPhase),w=mod(floor(b*.25),3.),k=w<.5?mod(i.x+i.y+b,4.):w<1.5?mod(floor(length(i-vec2(0.,-11.)))-b,4.):mod(abs(i.x)+b,4.);float on=(1.-smoothstep(.5,.6,k))*(.35+.65*exp(-fract(uPhase)*1.6));
    vec3 h=hue(h1(i*.37+floor(b*.25))*.55+.72);vec3 a=mix(vec3(.10,.05,.16),mix(vec3(.24,.13,.38),h*.55+.12,.35),tile);c=toy(vP,vec3(0.,1.,0.),V,a,.0);c+=h*tile*on*(.20+.50*uEnergy)*(.65+.35*smoothstep(.5,.1,length(fract(t)-.5)));
    vec3 R=reflect(-V,vec3(0.,1.,0.));float z=(uStage.z-3.*uU-vP.z)/min(-.01,R.z);vec2 q=(vP+R*z).xy/uU;float fr=.05+.7*pow(1.-V.y,5.);c+=vec3(1.,.40,.62)*exp(-pow(length(vec2(abs(q.x)-8.3,q.y-5.4))/3.6,2.))*fr*(1.+uBeat)*tile;
    vec2 m=p*.42+vec2(uTime*.5,uTime*.2);vec2 mi=floor(m);c+=vec3(.95,.88,1.)*smoothstep(.17,.05,length(fract(m)-.5))*step(.55,h1(mi))*.16;`,
  // Raked sand, a boardwalk down the middle, wet sand and foam at the water's edge, then the lagoon
  beach:`float shore=-36.+2.2*sin(p.x*.13)+1.2*sin(p.x*.31+1.)-.05*abs(p.x),wv=.55*sin(uTime*.55)+.25*sin(p.x*.5+uTime*.4),e=p.y-shore-wv;
    float g=ns(p*5.),r=sin(p.y*3.4+sin(p.x*.55)*2.2+ns(p*.4)*5.),far=1.-smoothstep(10.,34.,length(cameraPosition-vP)/uU);vec3 a=vec3(.93,.76,.50)*(.86+.13*g*far+.05*r*far+.10*ns(p*.3));vec3 n=normalize(vec3(.05*cos(p.x*2.)*far,1.,.16*cos(p.y*3.4+sin(p.x*.55)*2.2+ns(p*.4)*5.)*far));
    a=mix(a,vec3(.62,.46,.30),smoothstep(3.4,.2,e));
    if(abs(p.x)<uAisle+.35){float sd,k=pl(p,sd);a=mix(vec3(.30,.19,.12),vec3(.78,.55,.36)*(.78+.3*sd)*(.86+.22*ns(vec2(p.x*.7,p.y*9.))),k);n=vec3(0.,1.,0.);a*=smoothstep(uAisle+.35,uAisle+.25,abs(p.x))*.6+.4;}
    c=toy(vP,n,V,a,.05);
    if(e<0.){float q=-e;vec3 w=mix(vec3(.42,.90,.84),vec3(.05,.52,.74),smoothstep(0.,26.,q));w=mix(w,vec3(.06,.36,.66),smoothstep(20.,80.,q));float ca=abs(ns(p*.55+uTime*.13)-ns(p*.6-uTime*.11+4.));w+=vec3(.30,.34,.26)*smoothstep(.07,.0,ca)*exp(-q*.05);
      float sp=ns(vec2(p.x*1.6,p.y*.55)+uTime*vec2(.3,.6))*ns(vec2(p.x*2.3,p.y*.8)-uTime*vec2(.5,.2));w+=vec3(1.,.96,.80)*smoothstep(.46,.62,sp)*(.35+.9*exp(-pow((p.x+18.-q*.45)/14.,2.)));c=w;
      float fo=smoothstep(1.3,.2,q+ns(p*1.6+uTime*.3)*1.1)+.75*smoothstep(.35,.05,abs(q-3.6-1.3*sin(uTime*.55+1.)+ns(p*.9)*1.6));c=mix(c,vec3(.98,1.,.98),clamp(fo,0.,1.)*.9);}`,
  // The desk: oiled wood with a felt mat whose guide lines glow faintly
  studio:`float i=floor(p.x/5.2),g=ns(vec2(p.x*2.6+i*7.,p.y*.22))*.6+ns(vec2(p.x*9.,p.y*.7+i*3.))*.4;vec3 a=mix(vec3(.36,.185,.095),vec3(.66,.385,.205),g);a*=1.-.5*smoothstep(.47,.495,abs(fract(p.x/5.2)-.5));float gl=.12;
    vec2 q=abs(p-vec2(0.,-7.))-vec2(11.8,17.);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-1.4;a*=.55+.45*smoothstep(0.,1.1,d);
    if(d<0.){a=vec3(.085,.24,.27)*(.80+.35*ns(p*9.)*(1.-smoothstep(15.,40.,length(cameraPosition-vP)/uU)));vec2 l=abs(fract(p/3.)-.5),fw=fwidth(p)/3.;float w=max(smoothstep(.492-fw.x,.5,l.x),smoothstep(.492-fw.y,.5,l.y));a+=vec3(.10,.30,.30)*w*.7;a=mix(a,vec3(.95,.72,.30),smoothstep(.10,.04,abs(d+.45)));gl=.0;}
    c=toy(vP,vec3(0.,1.,0.),V,a,gl);if(d<0.){vec2 id=floor(p/3.);float k=step(.86,h1(id+floor(uPhase*.5)));c+=vec3(.10,.55,.55)*k*exp(-fract(uPhase*.5)*2.)*uEnergy*.55;}
    c+=vec3(1.,.70,.36)*.30*exp(-pow(length(p-vec2(-6.,-17.))/9.,2.));`,
  // Moon dust with craters of two sizes
  space:`vec3 n=normalize(vN);float far=1.-smoothstep(14.,46.,length(cameraPosition-vP)/uU);vec2 g=vec2(0.);float rim=0.,bowl=0.;
    for(int j=0;j<2;j++){float z=j==0?5.2:1.7;vec2 t=p/z+float(j)*3.7,id=floor(t),f=fract(t)-.5-.18*(vec2(h1(id),h1(id+9.))-.5)*2.;float R=(.14+.17*h1(id+4.))*step(.35,h1(id+6.)),r=length(f)/max(R,.001);if(R>0.){float sl=(smoothstep(.45,.85,r)-1.7*smoothstep(.85,1.0,r)+.7*smoothstep(1.,1.35,r))*(j==0?1.:far);g-=normalize(f+1e-4)*sl*.62;bowl+=(1.-smoothstep(.5,.9,r))*(j==0?1.:far);rim+=smoothstep(.2,0.,abs(r-.95))*(j==0?1.:far*.6);}}
    n=normalize(n+vec3(g.x,0.,g.y));vec3 a=mix(vec3(.50,.40,.72),vec3(.70,.55,.84),fb(p*.25))*(.86+.20*ns(p*4.)*far);a=mix(a,a*vec3(.62,.55,.80),clamp(bowl,0.,1.)*.75);a+=.10*rim;c=toy(vP,n,V,a,.0);
    float e=abs(abs(p.x)-uAisle-.5),l=abs(fract(p.y/2.2)-.5);vec2 q=vec2(e,l*2.2);float k=.5+.5*cos(floor(p.y/2.2)*1.0472+uPhase*3.1416);c+=mix(vec3(.25,.95,1.),vec3(1.,.40,.85),step(0.,p.x))*(exp(-dot(q,q)*26.)*1.6+exp(-dot(q,q)*1.6)*.24)*(.30+.9*k*(.4+.6*uEnergy))*step(-23.,p.y);`};
FLOOR.menu=FLOOR.club;
function floorMesh(style,L,at,geo){const m=new THREE.Mesh(geo,mat('floor',at,WORLD,`varying vec3 vP,vN;varying vec2 vU;uniform float uAisle;${NOISE}${light(L)}${PLANKS}void main(){vec3 V=normalize(cameraPosition-vP),c;vec2 p=vP.xz/uU;${FLOOR[style]}gl_FragColor=vec4(air(c,vP),1.);}`));m.name='kids-floor';m.renderOrder=8;m.frustumCulled=false;return m}
/* ---------- Shared pieces ---------- */
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),half=(R,t,arc=PI,seg=40)=>new THREE.TorusGeometry(R,t,10,seg,arc);
function speaker(k,x,y,z,r,rim,cone=0x2a2036){k.at([x,y,z],[PI/2,0,0],()=>{k.cyl([0,0,0],r,.5,cone,0);k.torus([0,.28,0],r*.96,r*.16,rim,0);k.cyl([0,.24,0],r*.80,.16,cone,2);k.torus([0,.34,0],r*.58,r*.12,0x4b3d5e,0)});k.ball([x,y,z+.30],r*.36,rim,13);}
function lollipop(k,x,z,h,r,c,y=0){k.cyl([x,y+h/2,z],.16,h,0xf7f1ea,0);k.at([x,y+h+r*.8,z],[PI/2,0,0],()=>{k.cyl([0,0,0],r,.55,c,0);for(let i=0;i<26;i++){const a=i*.62,b=a+.64,q=r*.92*(1-i/27),w=r*.92*(1-(i+1)/27);k.beam([Math.cos(a)*q,.29,Math.sin(a)*q],[Math.cos(b)*w,.29,Math.sin(b)*w],.13+.12*(1-i/26),.10,0xfff6ee,0)}});}
/* Light cones from above: soft at the edges and gone before they reach the floor. */
function cones(list,at){const b=new THREE.ConeGeometry(1,1,20,1,true).translate(0,-.5,0),g=new THREE.InstancedBufferGeometry();g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);const n=list.length,a=new Float32Array(n*4),c=new Float32Array(n*4),k=new THREE.Color();list.forEach((o,i)=>{a.set([o.p[0],o.p[1],o.p[2],o.tilt],i*4);k.setHex(o.c);c.set([k.r,k.g,k.b,o.len],i*4)});g.setAttribute('aO',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('aC',new THREE.InstancedBufferAttribute(c,4));g.instanceCount=n;
  const gain={value:1},m=new THREE.Mesh(g,mat('cones',{...at,uGain:gain},`attribute vec4 aO,aC;uniform float uPhase,uU;varying vec3 vC,vN,vP;varying float vY;void main(){vC=aC.rgb;vY=-position.y;vec3 p=position*vec3(aC.w*.17,aC.w,aC.w*.17);float t=aO.w+.26*sin(uPhase*.3927+aO.x),q=.35+.16*cos(uPhase*.3+aO.x*2.),c=cos(t),s=sin(t);p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c);float cq=cos(q),sq=sin(q);p.yz=vec2(p.y*cq-p.z*sq,p.y*sq+p.z*cq);vec3 n=vec3(position.x,.17,position.z);n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);n.yz=vec2(n.y*cq-n.z*sq,n.y*sq+n.z*cq);vN=n;vec4 w=modelMatrix*vec4(aO.xyz+p,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    'varying vec3 vC,vN,vP;varying float vY;uniform float uBeat,uEnergy,uGain;void main(){float f=abs(dot(normalize(vN),normalize(cameraPosition-vP)));gl_FragColor=vec4(vC*pow(f,1.7)*(1.-vY)*smoothstep(0.,.04,vY)*(.20+.16*uBeat*uEnergy)*uGain,1.);}',{transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));m.name='kids-cones';m.frustumCulled=false;return {mesh:m,gain}}
/* Paper confetti from two cannons beside the stage. Fired by streaks and by a full groove meter; the flight is computed on the GPU. */
function confetti(at,x,z,u){const n=260,b=new THREE.PlaneGeometry(.30,.20),g=new THREE.InstancedBufferGeometry(),a=new Float32Array(n*4);let r=99;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<n*4;i++)a[i]=rnd();g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;const age={value:99};
  const m=new THREE.Mesh(g,mat('confetti',{...at,uAge:age,uX:{value:new THREE.Vector3(x,H,z)}},`attribute vec4 aR;uniform float uAge,uU;uniform vec3 uX;varying vec3 vC;${NOISE}void main(){float s=aR.x<.5?-1.:1.,t=max(0.,uAge-aR.w*.35),k=1.-exp(-t*1.7);vec3 v=vec3(-s*(1.+aR.y*13.),7.+aR.z*7.5,3.+fract(aR.x*17.)*13.),p=vec3(s*uX.x,uX.y,uX.z)+v*k*vec3(1.,1.25,1.);p.y-=t*(1.5+aR.y*.9);p.x+=.5*sin(t*3.+aR.z*20.);float a=t*(4.+aR.y*6.)+aR.z*9.,c=cos(a),q=sin(a);vec3 l=position*uU*1.;l=vec3(l.x*cos(aR.x*9.)-l.y*q*sin(aR.x*9.),l.y*c,l.x*sin(aR.x*9.)+l.y*q*cos(aR.x*9.));vC=(.30+.70*hue(fract(aR.x*5.3)))*(.72+.35*abs(c));vec4 w=modelMatrix*vec4(p+l/uU,1.);float on=step(.001,t)*step(uAge,6.5)*step(-.1,p.y);gl_Position=on>.5?projectionMatrix*viewMatrix*w:vec4(2.,2.,2.,1.);}`,'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}',{side:THREE.DoubleSide}));m.name='kids-confetti';m.frustumCulled=false;m.visible=false;return {mesh:m,age}}
/* ---------- The worlds. k: instanced kit, g: group for one-off meshes ---------- */
const BUILD={
  club(k,g,at,L,menu){
    g.add(floorMesh('club',L,at,new THREE.PlaneGeometry(90,80).rotateX(-PI/2).translate(0,0,-14)));
    // The boombox: rounded body, two big cones, tape window, buttons and a handle
    const z=SZ-5,by=H-.4;k.box([0,by+4.9,z],[27,9.2,3.6],0xff5c93,0);k.box([0,by+9.75,z],[25.5,.9,3.0],0xffe3b8,0);k.box([0,by+4.7,z+1.75],[26,8.2,.3],0xff86ae,0);
    for(const x of [-1,1]){speaker(k,x*8.3,by+4.6,z+2.0,3.35,0x34d6c8);k.box([x*12.2,by+13.0-1.2,z],[1.0,2.9,1.1],0xffe3b8,0);for(let i=0;i<4;i++)k.ball([x*(3.9)+.0,by+1.6+i*.95,z+2.0],.30,[0xffd23f,0x34d6c8,0xffffff,0xa77bff][i],0)}
    k.box([0,by+13.1,z],[25.4,1.05,1.2],0xffe3b8,0);k.box([0,by+6.9,z+2.0],[6.2,3.2,.3],0x3a1c4e,0);k.box([0,by+6.9,z+2.2],[5.0,2.1,.2],0xffcf70,3,[0,0,0],.2);for(const x of [-1.25,1.25])k.at([x,by+6.9,z+2.38],[PI/2,0,0],()=>{k.cyl([0,0,0],.62,.16,0xffffff,0);k.cyl([0,.06,0],.26,.16,0x3a1c4e,0)});
    for(let i=0;i<13;i++)k.box([(i-6)*1.9,by+9.75,z+1.56],[1.2,.34,.16],[0xff5c93,0xffd23f,0x34d6c8,0xa77bff][i%4],3,[0,0,0],i/6.5);
    // Layer-cake stage with icing and bulbs
    for(const [r,y,h,c,kd] of [[12.6,.55,1.1,0xffa7c8,0],[11.6,1.55,1.0,0xfff0dc,9]]){k.at([0,y,SZ-.6],[0,0,0],()=>{k.mesh(new THREE.CylinderGeometry(r,r+.15,h,56),[0,0,0],c,kd)})}
    k.mesh(new THREE.CylinderGeometry(11.7,11.7,.24,56),[0,H-.1,SZ-.6],0xff86b4,0);for(let i=0;i<44;i++){const a=i/44*PI*2,c=Math.cos(a),q=Math.sin(a);if(q<-.35)continue;k.ball([c*11.75,H-.12-.16*(i%3),SZ-.6+q*11.75],.42+.10*(i%2),0xff86b4,0);k.ball([c*12.75,1.12,SZ-.6+q*12.75],.20,i%2?0xffd98a:0xff9fd0,3,[0,0,0]);}
    k.at([0,H,SZ+3.1],[0,0,0],()=>{k.box([0,.75,0],[8.6,1.5,2.0],0x7a45d8,0);k.box([0,1.56,0],[9.2,.24,2.4],0xffe3b8,0);for(let i=0;i<9;i++)k.box([(i-4)*.9,.75,1.03],[.62,.9,.1],[0x34d6c8,0xffd23f,0xff5c93][i%3],3,[0,0,0],Math.abs(i-4)/9);for(const x of [-2.9,2.9]){k.cyl([x,1.74,0],.95,.14,0x241634,0);k.cyl([x,1.83,0],.34,.06,0xff86b4,0)}});
    for(const x of [-1,1]){lollipop(k,x*16.2,-21,5.2,2.3,x<0?0xff4f86:0x8f5cff);lollipop(k,x*19.8,-14.5,4.4,1.9,x<0?0x25c4b8:0xff9a3c);
      // Candy canes
      for(const [X,Z,h,c] of [[14.6,-25.5,6.5,0xff3f6e],[23,-19,6,0x25c4b8]]){k.cyl([x*X,h/2,Z],.42,h,c,5);for(let i=0;i<7;i++){const a=i/7*PI,b=(i+1)/7*PI,R=1.25;k.beam([x*(X-R+Math.cos(a)*R),h+Math.sin(a)*R,Z],[x*(X-R+Math.cos(b)*R),h+Math.sin(b)*R,Z],.80,.80,i%2?0xfff6ee:c,0)}}
      for(let i=0;i<9;i++){const Z=-4-i*3.4,X=x*(14+(i*37%7)),Y=8.6+(i*53%5)*.9;k.ball([X,Y,Z],1.05+.2*(i%3),[0xff5c93,0xffd23f,0x34d6c8,0xa77bff,0xff9a3c][i%5],0);k.cyl([X,Y-3.0,Z],.025,3.8,0xe8d8f0,0)}}
    // Rainbow gates over the aisle
    if(!menu)for(let j=0;j<2;j++)[[17.4,0xc03a70],[16.8,0xc08a2c],[16.2,0x259a90]].forEach(([R,c])=>k.mesh(half(R,.13),[0,-3.6,-20.5+j*7],c,3));
    const ball=new THREE.Mesh(new THREE.SphereGeometry(1.7,36,24),mat('mirror',at,WORLD,`varying vec3 vP,vN;varying vec2 vU;uniform float uBeat,uTime;${NOISE}void main(){vec2 g=vec2(vU.x*30.+uTime*.6,vU.y*16.),i=floor(g),f=abs(fract(g)-.5);float h=h1(vec2(mod(i.x,30.),i.y));vec3 c=mix(vec3(.30,.26,.44),vec3(.95,.92,1.),pow(h1(i+floor(uTime*3.)),3.));c=mix(c,hue(h)*.8+.2,.35);c*=1.-.65*smoothstep(.42,.48,max(f.x,f.y));gl_FragColor=vec4(c*(.62+.6*max(0.,vN.y*.5+.5)),1.);}`));ball.name='kids-mirror-ball';ball.position.set(0,menu?14:12.2,-16);g.add(ball);k.cyl([0,18,-16],.05,9,0xe8d8f0,0);
    const list=[];for(let i=0;i<8;i++){const x=(i-3.5)*4.6;list.push({p:[x,17,-19-3*(i%2)],tilt:-x*.018,c:[0xff6fb0,0x59d8ff,0xffc860,0xa77bff][i%4],len:22})}return cones(list,at)},
  beach(k,g,at,L){
    g.add(floorMesh('beach',L,at,new THREE.PlaneGeometry(260,200,1,1).rotateX(-PI/2).translate(0,0,-85)));
    const sand=0xe9c07c,z=SZ-1.2;k.box([0,H/2,z],[21,H,11],sand,7);k.box([0,H*.28,z],[24,H*.56,13],0xdfb26c,7);
    const tower=(x,Z,r,h,c,y=0)=>{k.cyl([x,y+h/2,Z],r,h,sand,7);k.cyl([x,y+h+.12,Z],r*1.18,.5,0xf2cf90,7);for(let i=0;i<8;i++){const a=i/8*PI*2;k.box([x+Math.cos(a)*r*1.02,y+h+.75,Z+Math.sin(a)*r*1.02],[r*.42,.8,r*.42],0xf2cf90,7,[0,-a,0])}
      k.mesh(new THREE.ConeGeometry(r*1.02,r*2.3,20),[x,y+h+.5+r*1.15,Z],c,8);k.cyl([x,y+h+r*2.8+.9,Z],.06,1.9,0xfff6ee,0);k.box([x+.68,y+h+r*2.8+1.5,Z],[1.3,.75,.06],c,0,[0,.25,0]);k.box([x,y+h*.62,Z+r*.93],[r*.5,r*.85,.4],0x6b4326,0)};
    tower(-8.6,z-2.5,2.1,5.6,0xff5b6e,H*.3);tower(8.6,z-2.5,2.1,5.6,0x2fa8ff,H*.3);tower(-3.9,z-4.6,1.45,6.6,0xffc83a,H*.4);tower(3.9,z-4.6,1.45,6.6,0x2fd0b8,H*.4);
    for(let i=0;i<9;i++)k.box([(i-4)*1.9,H+3.0,z-3.9],[1.0,.9,.8],0xf2cf90,7);k.box([0,H+1.3,z-3.9],[17,2.7,.8],sand,7);
    // Shells and bucket turrets along the front of the stage
    const pail=new THREE.CylinderGeometry(.62,.82,1.1,16);for(let i=0;i<9;i++){const x=(i-4)*2.45;k.mesh(pail,[x,H*.56+.5,z+6.0],0xf2cf90,7);if(i%2)k.ball([x+1.2,H*.56+.2,z+6.3],.34,[0xffb3a0,0xfff1df,0xf7a6c8][i%3],0)}
    // Booth: a surfboard on two striped drums
    k.at([0,H,SZ+2.6],[0,0,0],()=>{for(const x of [-2.7,2.7]){k.cyl([x,.68,0],.95,1.36,0xff6b4a,5)}k.mesh(new THREE.SphereGeometry(1,28,12).scale(5.2,.20,1.35),[0,1.50,0],0x2fd0c0,0);k.mesh(new THREE.SphereGeometry(1,24,8).scale(4.9,.205,.28),[0,1.515,0],0xfff6ee,0);for(const x of [-2.1,2.1]){k.cyl([x,1.80,0],.78,.16,0x2a2036,0);k.cyl([x,1.90,0],.28,.06,0xffc83a,0)}k.box([0,1.80,0],[1.5,.22,1.1],0xfff6ee,0)});
    // Pineapple speakers
    const fruit=new THREE.SphereGeometry(1,24,18).scale(2.35,3.3,2.2);for(const x of [-1,1]){const X=x*12.8,Z=SZ+1.2;k.at([X,3.6,Z],[0,-x*.28,0],()=>{k.mesh(fruit,[0,0,0],0xf0a42c,0);for(let r=0;r<6;r++)for(let i=0;i<9;i++){const a=(i+.5*(r%2))/9*PI*2,y=-2.4+r*.95,q=Math.sqrt(Math.max(.05,1-(y/3.3)**2));if(Math.sin(a)>.35&&Math.abs(y)<2.3)continue;k.ball([Math.cos(a)*2.35*q,y,Math.sin(a)*2.2*q],.28,0xd98218,0)}speaker(k,0,-.75,2.0,1.35,0x2fd0c0);speaker(k,0,1.45,1.75,.72,0xff6b4a);for(let i=0;i<9;i++){const a=i/9*PI*2,l=i%2?.9:.5;k.beam([Math.cos(a)*.35,3.1,Math.sin(a)*.35],[Math.cos(a)*l*1.7,4.9+.4*(i%2),Math.sin(a)*l*1.7],.62,.12,0x3fae4a,0)}})}
    // Palms with real bent leaves
    const leaf=new THREE.PlaneGeometry(1,1,10,4).rotateX(-PI/2);{const p=leaf.attributes.position;for(let i=0;i<p.count;i++){const t=p.getX(i)+.5,w=p.getZ(i)*2,q=Math.sin(PI*Math.min(1,.12+t*.88))**.7;p.setXYZ(i,t*4.6,1.15*Math.sin(t*2.1)-1.75*t*t-.28*Math.abs(w)*q,w*.62*q*(1-.10*Math.sin(t*40)))}leaf.computeVertexNormals()}
    const back=leaf.clone();{const ix=back.index.array;for(let i=0;i<ix.length;i+=3){const a=ix[i];ix[i]=ix[i+1];ix[i+1]=a}back.computeVertexNormals()}
    const palm=(x,Z,h,lean)=>{let px=x,py=0;for(let i=0;i<9;i++){const t=(i+1)/9,nx=x+lean*t*t*3,ny=h*t;k.beam([px,py-.1,Z],[nx,ny,Z],.86-.34*t,.86-.34*t,i%2?0xa8744a:0x8f5f3a,0);px=nx;py=ny}for(let i=0;i<8;i++)k.at([px,py,Z],[0,i/8*PI*2+x,0],()=>{k.mesh(leaf,[0,0,0],i%2?0x3fbf5a:0x2ea34c,11);k.mesh(back,[0,-.02,0],0x238a40,11)});for(let i=0;i<3;i++)k.ball([px+Math.cos(i*2.1)*.5,py-.35,Z+Math.sin(i*2.1)*.5],.38,0x6b4326,0)};
    for(const [x,Z,h,l] of [[-13.6,-9,7.4,-1.0],[-19.5,-17,9.0,.7],[-24,-27,9.5,-.6],[14.8,-11,7.8,1.0],[20.5,-19,8.8,-.7],[25,-28,9.8,.6]])palm(x,Z,h,l);
    // Parasols, towels, beach balls, rubber rings
    const shell=new THREE.ConeGeometry(2.7,1.25,24,1,false);for(const [x,Z,c] of [[-10.6,-14.8,0xff5b6e],[11.4,-16.6,0x2fa8ff],[-16.8,-4.6,0xffa82e],[17.6,-5.6,0xff6fc0]]){k.at([x,0,Z],[.07,0,x>0?-.10:.10],()=>{k.cyl([0,2.1,0],.08,4.2,0xfff6ee,0);k.mesh(shell,[0,4.35,0],c,8);k.ball([0,5.05,0],.15,0xfff6ee,0)});k.box([x*1.12,.05,Z+1.5],[1.7,.09,3.2],c,5,[0,.3,0])}
    for(const [x,Z,r,c] of [[-7.2,-20.4,.75,0xff5b6e],[8.2,-21.6,.9,0x2fa8ff],[-14.4,-21,1.0,0x2fd0b8]])k.ball([x,r,Z],r,c,8);
    // Sail boats and islands on the lagoon
    const hull=new THREE.SphereGeometry(1,16,8,0,PI*2,PI/2,PI/2).scale(3.2,1.3,1.2),sail=new THREE.ConeGeometry(2.1,5.2,4).scale(1,1,.12);for(const [x,Z,c] of [[-27,-62,0xff5b6e],[24,-70,0xffc83a],[41,-58,0x2fa8ff]]){k.mesh(hull,[x,1.2,Z],0xfff6ee,0);k.cyl([x,4.2,Z],.1,6.4,0x8f5f3a,0);k.mesh(sail,[x+.2,4.6,Z],c,0)}
    for(const [x,Z,r] of [[-46,-92,13],[-33,-98,8],[52,-96,12],[36,-104,7]])k.mesh(new THREE.SphereGeometry(1,20,10,0,PI*2,0,PI/2).scale(r,r*.52,r*.6),[x,-.4,Z],0x5fc47c,0);return null},
  studio(k,g,at,L){
    g.add(floorMesh('studio',L,at,new THREE.PlaneGeometry(120,80).rotateX(-PI/2).translate(0,0,-10)));
    // The computer screen behind the stage shows the song as coloured clips with a moving playhead
    const W=27,Hs=12.4,z=SZ-7.4,cy=8.2;k.box([0,cy,z-.35],[W+1.5,Hs+1.5,.7],0x2b2a33,0);k.box([0,1.0,z-1],[5,3,1],0xb9bcc6,1);k.box([0,.2,z-.3],[11,.4,5],0xb9bcc6,1);
    const scr=new THREE.Mesh(new THREE.PlaneGeometry(W,Hs),mat('screen',at,WORLD,`varying vec3 vP,vN;varying vec2 vU;uniform float uBeat,uEnergy,uPhase;${NOISE}void main(){vec2 p=vU*vec2(${F(W)},${F(Hs)});vec3 c=mix(vec3(.050,.055,.095),vec3(.085,.075,.14),vU.y);float row=floor(p.y/1.72),fy=fract(p.y/1.72),x=p.x+uPhase*.55;float beat=abs(fract(x/2.2)-.5);c+=.035*smoothstep(.485,.5,beat);
      float len=4.4,cl=floor(x/len+h1(vec2(row,2.))*1.),f=fract(x/len+h1(vec2(row,2.)));float on=step(.24,h1(vec2(cl,row)));vec2 e=vec2(min(f,1.-f)*len,min(fy,1.-fy)*1.72);float in_=smoothstep(.10,.16,min(e.x,e.y))*on;vec3 h=.30+.70*hue(row*.137+.02);c=mix(c,h*.36,in_);
      float b=floor(x*6.),v=(.18+.75*h1(vec2(b,row)))*(.45+.55*sin(b*.21+row)*sin(b*.21+row));float wv=step(abs(fy-.46),v*.36)*step(.25,fract(x*6.))*in_;c=mix(c,h*1.02,wv*.9);c+=h*in_*step(.80,fy)*.35;
      float head=abs(p.x-${F(W*.5)});c+=vec3(1.,.92,.80)*(smoothstep(.09,.03,head)+.10*exp(-head*1.8)*(1.+uBeat));if(vU.y>.905){c=vec3(.13,.12,.19);float i=floor(p.x/1.1);c=mix(c,.35+.6*hue(i*.13),step(length((vec2(fract(p.x/1.1)-.5,(vU.y-.952)*11.3))),.26)*step(i,7.));}
      c*=mix(.42,1.,smoothstep(1.5,6.5,length((p-vec2(${F(W*.5)},2.5))*vec2(1.,.8))));gl_FragColor=vec4(c*1.05,1.);}`));scr.name='kids-screen';scr.position.set(0,cy,z+.02);g.add(scr);
    for(const [x,y,c,r] of [[-12.2,14.3,0xffe066,.08],[-9.6,14.5,0xff8fb8,-.05],[12.0,14.4,0x8fe6d2,-.09]])k.box([x,y,z+.45],[2.2,2.2,.06],c,0,[-.10,0,r]);
    // Three books make the stage
    for(const [w,h,d,y,c,r] of [[24,.86,13,.43,0x2f7f9f,.02],[22,.72,12,1.22,0xe2574c,-.03],[20.5,.62,11.2,1.89,0xf2b33d,.015]])k.at([0,y,SZ-.6],[0,r,0],()=>{k.box([0,h/2-.07,0],[w,.14,d],c,0);k.box([0,-h/2+.07,0],[w,.14,d],c,0);k.box([-w/2+.09,0,0],[.18,h,d],c,0);k.box([.1,0,0],[w-.5,h-.28,d-.45],0xf3e6cf,10)});
    // Booth: a pad controller. Its pads light up with the beat
    k.at([0,H+.55,SZ+3.0],[.34,0,0],()=>{k.box([0,0,0],[9.4,1.0,3.3],0x34323d,0);for(let r=0;r<3;r++)for(let i=0;i<8;i++)k.box([(i-3.5)*.98,.56,(r-1)*.94],[.78,.22,.74],[0xff5b6e,0xffc83a,0x2fd0b8,0x59a8ff][(i+r)%4],3,[0,0,0],((i*3+r*5)%8)/8);for(const x of [-4.35,4.35])for(let r=0;r<3;r++)k.cyl([x,.62,(r-1)*.94],.22,.3,0xe8e2d8,0)});
    // Studio monitors
    for(const x of [-1,1])k.at([x*17.2,5.4,SZ-1.5],[0,-x*.36,0],()=>{k.box([0,0,0],[6.6,10.8,5.4],0x2d2b36,0);k.box([0,0,2.7],[6.0,10.2,.2],0x3b3846,0);speaker(k,0,-1.7,2.9,2.45,0xffc23f,0x24222c);speaker(k,0,3.0,2.9,1.0,0xf4efe6,0x24222c);k.box([2.2,-4.7,2.85],[.5,.2,.1],0x7dffb0,3)});
    // A key bed along each edge of the desk
    for(const x of [-1,1]){k.box([x*17.4,.42,-6.5],[6.4,.84,29],0x26242e,0);for(let i=0;i<14;i++){const Z=6.4-i*1.98;k.box([x*17.0,1.0,Z],[5.4,.56,1.86],0xfaf3e8,0);if([0,1,3,4,5].includes(i%7))k.box([x*18.2,1.48,Z-.99],[3.1,.62,1.05],0x24202c,0)}}
    // Mug, pencils, cactus, cassettes, eraser
    k.at([22.5,0,-22],[0,.5,0],()=>{k.mesh(new THREE.CylinderGeometry(2.5,2.2,5.4,28),[0,2.7,0],0x2fb8a6,0);k.mesh(new THREE.CylinderGeometry(2.25,2.25,.1,28),[0,5.36,0],0x4a2a18,0);k.mesh(half(1.5,.36,PI*1.2,20).rotateZ(-PI*.6),[3.1,2.8,0],0x2fb8a6,0);k.torus([0,5.4,0],2.38,.28,0x2fb8a6,0)});
    k.at([-23,0,-22],[0,0,0],()=>{k.mesh(new THREE.CylinderGeometry(2.3,2.1,4.6,24),[0,2.3,0],0xff7a59,0);[[0xffc83a,-.16,.10],[0x59a8ff,.14,-.05],[0x8ff07a,.02,.20],[0xff6fc0,-.06,-.18]].forEach(([c,a,b],i)=>k.at([a*4,4.3,b*4],[b,0,-a],()=>{k.mesh(new THREE.CylinderGeometry(.42,.42,6.4,6),[0,1.6,0],c,0);k.mesh(new THREE.ConeGeometry(.42,1.0,6),[0,5.3,0],0xf3d3a4,0);k.ball([0,5.72,0],.13,c,0)}))});
    k.at([-14.9,0,-18.2],[0,0,0],()=>{k.mesh(new THREE.CylinderGeometry(1.35,1.0,1.9,20),[0,.95,0],0xe2703a,0);k.torus([0,1.9,0],1.3,.24,0xe2703a,0);k.mesh(new THREE.SphereGeometry(1,20,16).scale(1.0,1.7,1.0),[0,3.2,0],0x4fb866,8);for(const x of [-1,1])k.mesh(new THREE.SphereGeometry(1,12,10).scale(.42,.75,.42),[x*1.15,3.3+.4*x,0],0x4fb866,0);k.ball([.2,4.95,.3],.32,0xff6fc0,0)});
    const tape=(x,y,Z,r,c,t=0)=>k.at([x,y,Z],[t,r,0],()=>{k.box([0,0,0],[4.6,.62,2.9],c,0);k.box([0,.32,-.15],[3.9,.05,1.7],0xfaf0de,0);k.box([0,.36,-.15],[2.3,.05,.72],0x2a2430,0);for(const x of [-.72,.72])k.cyl([x,.40,-.15],.26,.08,0xffffff,0)});tape(13.6,.32,-19.4,.5,0xff5b6e);tape(13.9,.96,-19.6,.2,0x59a8ff);tape(14.6,1.85,-17.7,-.35,0xffc83a,1.15);
    // Desk lamp reaching in from the left, and headphones hung over the right monitor
    k.beam([-27,0,-19],[-22,13,-21],.42,.42,0xf4efe6,0);k.beam([-22,13,-21],[-13.5,14.6,-19],.42,.42,0xf4efe6,0);k.ball([-22,13,-21],.6,0xffc83a,0);k.at([-12.4,13.6,-18.8],[.12,0,.42],()=>{k.mesh(new THREE.ConeGeometry(2.5,2.9,28,1,false),[0,0,0],0xffc83a,0);k.cyl([0,-1.47,0],2.2,.06,0xfff0c4,3);k.cyl([0,1.6,0],.5,.7,0xf4efe6,0)});
    k.at([17.2,10.6,SZ-1.2],[0,-.36,0],()=>{k.mesh(half(3.75,.34),[0,.6,0],0x8f5cff,0);for(const x of [-1,1])k.at([x*3.75,-.4,0],[0,0,PI/2],()=>{k.cyl([0,0,0],1.5,.9,0x8f5cff,0);k.cyl([0,x*-.55,0],1.35,.4,0x2a2430,0)})});
    const c=cones([{p:[-12,12.5,-18.6],tilt:.40,c:0xffc27a,len:19},{p:[-12,12.5,-18.6],tilt:.40,c:0xffb060,len:16}],at);return c},
  space(k,g,at,L){
    const R=70,cz=-12;g.add(floorMesh('space',L,at,new THREE.SphereGeometry(R,72,40,0,PI*2,0,PI*.36).translate(0,-R,cz)));
    const y0=GROUND.space(0,SZ);
    // Candy planet with a ring, and two small moons
    const pl=new THREE.Mesh(new THREE.SphereGeometry(15,48,32),mat('planet',at,WORLD,`varying vec3 vP,vN;varying vec2 vU;${NOISE}${light(L)}void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP);vec2 q=vec2(atan(n.x,n.z)*1.6+uTime*.02,n.y*3.4-n.x*.7);float w=fb(q*vec2(1.2,.8))*.9,b=q.y+w,t=fract(b*.62);vec3 a=mix(vec3(1.,.55,.66),vec3(1.,.80,.56),smoothstep(.2,.45,t));a=mix(a,vec3(.86,.40,.78),smoothstep(.55,.72,t)*smoothstep(1.,.86,t));a=mix(a,vec3(1.,.93,.84),smoothstep(.05,.0,abs(t-.5)));float d=dot(n,normalize(vec3(.75,.42,.50)));vec3 c=a*(.10+1.02*smoothstep(-.25,.9,d));c+=vec3(.95,.45,.95)*pow(1.-max(0.,dot(n,V)),3.)*(.25+.65*smoothstep(-.4,.5,d));gl_FragColor=vec4(c,1.);}`));pl.name='kids-planet';pl.position.set(-34,11,-88);g.add(pl);
    const ring=new THREE.Mesh(new THREE.RingGeometry(19,29,96,1),mat('ring',at,WORLD,`varying vec3 vP,vN;varying vec2 vU;uniform float uTime;${NOISE}varying vec3 vQ;void main(){float r=length(vP-vec3(-34.,9.85,-88.));float t=(r-19.)/10.;float b=.35+.65*ns(vec2(t*26.,1.));vec3 c=mix(vec3(1.,.82,.52),vec3(.72,.55,1.),t)*b;gl_FragColor=vec4(c,smoothstep(0.,.06,t)*smoothstep(1.,.92,t)*(.30+.65*b)*step(.12,abs(t-.62)+.10));}`.replace('varying vec3 vQ;',''),{side:THREE.DoubleSide,transparent:true,depthWrite:false}));ring.name='kids-ring';ring.position.copy(pl.position);ring.rotation.set(-1.22,.30,0);g.add(ring);
    k.ball([31,17,-78],5.2,0x3fd0c8,0);k.torus([31,17,-78],5.4,.5,0xd8fff6,0);k.ball([45,9,-84],2.6,0xffb04a,0);
    // A landed saucer is the stage
    k.at([0,y0,SZ-.8],[0,0,0],()=>{const Y=H-y0;k.mesh(new THREE.SphereGeometry(1,48,20).scale(13.2,1.5,9.2),[0,Y-1.15,0],0xc9c4e8,1);k.mesh(new THREE.CylinderGeometry(9.6,11.2,.9,48).scale(1,1,.72),[0,Y-.45,0],0x7d5cf0,0);k.mesh(new THREE.CylinderGeometry(9.7,9.7,.18,48).scale(1,1,.72),[0,Y-.06,0],0xf2ecff,0);
      for(let i=0;i<30;i++){const a=i/30*PI*2,q=Math.sin(a);if(q<-.4)continue;k.ball([Math.cos(a)*12.8,Y-1.12,q*8.95],.42,[0xffd23f,0x59e8ff,0xff7ad9][i%3],3)}for(const a of [.5,1.2,1.94,2.64])k.beam([Math.cos(a)*9,Y-1.6,Math.sin(a)*6],[Math.cos(a)*11,-.4,Math.sin(a)*7.6],.42,.42,0xe6e2f8,1);
      // Half of the glass dome stands open behind the crew as a rainbow frame
      [[8.6,0xff7ad9],[8.0,0xffc83a],[7.4,0x59e8ff]].forEach(([r,c])=>k.mesh(half(r,.20,PI,44),[0,Y-.1,-3.2],c,3));});
    k.at([0,H,SZ+2.8],[0,0,0],()=>{k.box([0,.70,0],[7.6,1.4,1.9],0xf2ecff,0);k.box([0,1.46,0],[8.2,.2,2.3],0x7d5cf0,0);k.box([0,.70,.98],[6.6,.75,.1],0x59e8ff,3);for(const x of [-2.6,2.6]){k.cyl([x,1.62,0],.85,.14,0x2a2036,0);k.cyl([x,1.70,0],.3,.06,0xff7ad9,0)}});
    // Rockets as speaker towers
    const lathe=(l,n)=>new THREE.LatheGeometry(l.map(p=>new THREE.Vector2(...p)),n),hullR=lathe([[0,0],[1.5,0],[2.3,1.6],[2.6,4.2],[2.3,7.2],[1.35,9.6],[0,11.4]],28),nose=lathe([[1.72,8.7],[1.40,9.7],[.70,10.8],[0,11.6]],24);for(const x of [-1,1]){const X=x*16.6,Z=SZ-1,Y=GROUND.space(X,Z);k.at([X,Y,Z],[0,-x*.25,x*.04],()=>{k.mesh(hullR,[0,1.2,0],0xfaf3ff,0);k.mesh(nose,[0,1.2,0],x<0?0xff5b87:0x36c9e8,0);speaker(k,0,3.9,2.45,1.55,x<0?0xff5b87:0x36c9e8);speaker(k,0,7.3,2.35,.95,0xffd23f);for(let i=0;i<3;i++){const a=PI/2+(i-1)*2.1+PI;k.beam([Math.cos(a)*2.2,3.6,Math.sin(a)*2.2],[Math.cos(a)*3.7,.2,Math.sin(a)*3.7],1.5,.35,x<0?0xff5b87:0x36c9e8,0)}k.cyl([0,.8,0],1.2,.9,0x4a4260,1)})}
    // Glowing crystals, flags and drifting ring-shaped rocks
    const gem=new THREE.OctahedronGeometry(1,0);for(const [x,Z,h,c] of [[-21,-19,2.3,0x59e8ff],[-23,-12,1.6,0xff7ad9],[22,-20,2.5,0xff7ad9],[24.5,-13,1.7,0xffd23f],[-20.5,-4,1.3,0xa77bff],[21,-5,1.4,0x59e8ff]]){const y=GROUND.space(x,Z);for(let i=0;i<3;i++)k.at([x+(i-1)*1.05,y,Z+(i%2)*.7],[.1*i,i,(1-i)*.34],()=>k.mesh(gem,[0,h*(i===1?1:.55),0],c,i===1?1:0))}
    [[-13,11.6,-34,2.0,.5,0xffa7c8],[14,12.6,-37,1.7,1.1,0x9d6bff],[-22,9,-30,1.5,.9,0x34d6c8],[25,10.5,-33,2.1,.3,0xffb04a],[-9,14.4,-46,1.8,1.3,0xffd23f]].forEach(([x,y,Z,r,t,c])=>k.at([x,y,Z],[t,t*2,t*.6],()=>k.mesh(new THREE.TorusGeometry(r,r*.44,14,28),[0,0,0],c,9)));
    return null}
};
BUILD.menu=(k,g,at,L)=>BUILD.club(k,g,at,L,true);
const GROUND={space:(x,z)=>Math.sqrt(70*70-x*x-(z+12)**2)-70},flat=()=>0;
/* Give an existing character the new surface. Eyes, cheeks and mouth keep theirs; the pale belly plate is drawn by the new body instead. */
function dress(blobs,L,at){
  const gloves=[],swaps=[],made=new Map(),get=(c,body)=>{const key=c+(body?'b':'');if(!made.has(key)){const m=mat('host',{...at,uC:{value:new THREE.Color(c)}},'varying vec3 vP,vN,vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vL=position;vec3 s=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vN=normalize(mat3(modelMatrix)*(normal/(s*s)));gl_Position=projectionMatrix*viewMatrix*w;}',
    `varying vec3 vP,vN,vL;uniform vec3 uC;${light(L)}void main(){vec3 a=uC,V=normalize(cameraPosition-vP);${body?'a=mix(a,a*.5+.5,smoothstep(.52,.30,length(vec2(vL.x,(vL.y+.34)*1.1)))*step(0.,vL.z)*.8);':''}vec3 c=toy(vP,normalize(vN),V,a,.7);${body?'c*=.70+.30*smoothstep(-1.,.2,vL.y);':''}gl_FragColor=vec4(air(c,vP),1.);}`);made.set(key,m)}return made.get(key)};
  for(const b of blobs)b.traverse(o=>{if(!o.isMesh||!o.material?.isMeshStandardMaterial)return;const old=o.material;if(old.transparent)swaps.push({o,old,plate:true});else swaps.push({o,old,m:get(old.color.getHex(),o===b.userData?.inner?.children?.[0])})});
  // White gloves a size up, so that the hands can be seen from the lane.
  for(const b of blobs)for(const h of b.userData?.glove?b.userData.hands||[]:[]){const x=swaps.find(q=>q.o===h);if(x){x.m=get(0xfffaf0);gloves.push([h,h.scale.x])}}
  return on=>{for(const x of swaps)if(x.plate)x.o.visible=!on;else x.o.material=on?x.m:x.old;for(const [h,k] of gloves)h.scale.setScalar(on?k*1.35:k)};
}
/* What the hosts do on stage. Eight beats per number, one list for the DJ and one for the players beside; every move is a function of the
 * song's beat, so hands land on it. pose: hands [x,y,z] (left, right), body offset, lean x/turn y/tilt z. Reactions to the player come first. */
const HOST={dj:['scratch','pump','twist','sway','scratch','hop','phones','spin'],prod:['keys','sway','clap','keys','wave','hop','keys','pump']};
function hostPose(name,p,big){
  const s=Math.sin,b=p-Math.floor(p),hit=Math.exp(-b*5)+Math.exp(-(1-b)*9),half=s(PI*p),slow=s(PI*p*.5),up=s(PI*b),o={l:[-1.1,.50,.95],r:[1.1,.50,.95],x:0,y:-.10*hit,lean:.05*hit,turn:0,tilt:0,open:1.15};
  if(name==='scratch'){const w=s(PI*p*4)*(b<.62?1:.25);o.l=[-1.05+w*.26,.46,1.12];o.r=[1.02+.22*slow,.48+.10*hit,1.02];o.x=-.16;o.turn=-.20+.05*w;o.tilt=.10;o.lean=.15+.05*hit}
  else if(name==='pump'){o.r=[1.02,1.55+.62*up,.62];o.l=[-1.02,.50+.08*hit,1.05];o.tilt=-.10+.06*slow;o.x=.10*slow;o.open=1.5}
  else if(name==='twist'){o.l=[-.62+.10*s(PI*p),.52,1.22];o.r=[.62+.10*s(PI*p+1),.52+.05*slow,1.22];o.lean=.24+.05*hit;o.tilt=.12*slow;o.x=.22*slow}
  else if(name==='sway'){o.x=.42*slow;o.tilt=-.24*slow;o.l=[-.92+.42*slow,1.85-.16*slow,.45];o.r=[.92+.42*slow,1.85+.16*slow,.45];o.open=1.4}
  else if(name==='hop'){o.y=.62*up*(.7+.3*big);o.l=[-1.22,.75+.70*up,.62];o.r=[1.22,.75+.70*up,.62];o.lean=-.05;o.open=1.6}
  else if(name==='phones'){o.l=[-1.10,1.18,.42];o.r=[1.02+.20*slow,.50+.12*hit,1.05];o.tilt=.20+.04*half;o.x=-.14;o.lean=.10+.08*hit}
  else if(name==='spin'){const q=(p%8)/8,k=q<.5?0:Math.min(1,(q-.5)*3.2),e=k*k*(3-2*k);o.turn=e*PI*2;o.y=.10*up+.55*s(PI*k);o.l=[-1.15,.70+.75*s(PI*k)+.15*up,.70];o.r=[1.15,.70+.75*s(PI*k)+.15*up,.70];o.tilt=.10*slow*(1-e);o.open=1.4}
  else if(name==='clap'){const c=Math.abs(s(PI*p*.5+PI/2)),g=.16+.60*c;o.l=[-g,1.18+.10*c,1.10];o.r=[g,1.18+.10*c,1.10];o.tilt=.10*half;o.x=.12*half}
  else if(name==='wave'){o.r=[1.05+.34*s(PI*p),1.90,.52];o.l=[-1.12,.62+.10*hit,.85];o.tilt=-.12+.08*half;o.open=1.5}
  else if(name==='keys'){o.l=[-.62+.16*slow,.50+.16*Math.abs(s(PI*p*2)),1.08];o.r=[.62+.16*slow,.50+.16*Math.abs(s(PI*p*2+PI/2)),1.08];o.tilt=.09*slow;o.x=.14*slow;o.turn=.14*slow;o.lean=.10+.05*hit}
  return o}
const KEYS=['x','y','lean','turn','tilt','open'];
function hostDance(b,i,ph,dt,{live,groove,energy,t}){
  const u=b.userData,r=u.react,age=r?performance.now()/1000-r.t0:99,busy=age<(r?.type==='happy'?1.5:r?.type==='sad'?1.8:0),shake=r?.type==='oops'&&age<.6?Math.sin(age*40)*.22*(1-age/.6):0,list=HOST[i?'prod':'dj'],p=ph+(i?i*.02:0),block=Math.floor(p/8)+i*3;
  const name=groove?['pump','hop','sway','clap'][block%4]:list[block%list.length],w=hostPose(name,p,energy),n=u.dance||(u.dance={h:[-1.1,.5,.95,1.1,.5,.95],x:0,y:0,lean:0,turn:0,tilt:0,open:1.15,name:''}),amp=live*(.72+.28*energy),breath=Math.sin(t*1.7+i);
  const rest={x:0,y:.02*breath,lean:0,turn:.10*Math.sin(t*.5+i),tilt:.02*breath,open:1.15},k=1-Math.exp(-dt*20);n.name=live>.5?name:'rest';
  // A whole turn ends where it began, so the angle is folded back instead of unwinding.
  if(name!=='spin'&&n.turn>PI)n.turn-=PI*2;
  for(const q of KEYS)n[q]+=(rest[q]+(w[q]-rest[q])*(q==='turn'&&name==='spin'?live:amp)-n[q])*k;
  const H=[...w.l,...w.r];for(const j of [0,3]){H[j+2]=Math.min(H[j+2],i?1.2:1.04);H[j+1]=Math.max(H[j+1],i?0:.60)+w.lean*H[j+2]} // the DJ's hands stay on top of the desk, however far the body leans
  const R=[-1.1,.48+.02*breath,.95,1.1,.48-.02*breath,.95];for(let j=0;j<6;j++)n.h[j]+=(R[j]+(H[j]-R[j])*live-n.h[j])*k;
  const I=u.inner;I.position.x=n.x;I.rotation.x=n.lean;I.position.y+=Math.max(-.12,n.y);if(busy)return;
  I.rotation.y=n.turn+shake;I.rotation.z+=n.tilt;u.hands[0].position.set(n.h[0],n.h[1],n.h[2]);u.hands[1].position.set(n.h[3],n.h[4],n.h[5]);u.mouth.scale.setScalar(n.open)}
/* E: the Kids environment. make: the game's own character helpers {makeBlob,addHands,headphones,hostTick,width()}. */
function mount(E,{style,make}){
  if(!LOOK[style])return null;const menu=style==='menu',L=LOOK[style],base={hosts:E.hosts,meter:E.meter};let v=null,on=false,last=null,hidden=null,combo=0,groove=false,energy=0;
  function build(){
    const u=menu?.46:1,off=menu?0:-1.15,g=new THREE.Group(),at={uStage:{value:new THREE.Vector3(0,(H+4)*u+off,(SZ+4)*u)},uU:{value:u},uAisle:{value:4},uPlay:{value:1},uHands:{value:0}};g.name='ultra-kids-'+style;
    if(menu){g.scale.setScalar(u);g.position.set(0,-.62,3.2);at.uStage.value.set(0,2.4,-7)}
    const ground=GROUND[style]||flat,k=N.kit(g,{led:[],paint:c=>c});g.add(sky(style,at,menu?74:118,style==='space'?0:menu?6:2.2));const beams=BUILD[style](k,g,at,L);
    const parts=k.build('kids-set',{round:20,ball:[11,8],material:plastic(L,at)});for(const m of parts)if(/-box$/.test(m.name))m.geometry.setAttribute('aBox',new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count).fill(1),1));
    if(beams)g.add(beams.mesh);const people=menu?null:crowd(L,at,style,ground);if(people)g.add(people.group);const paper=confetti(at,menu?9:12.5,SZ+3,u);g.add(paper.mesh);
    let hosts;if(menu){hosts=E.hosts;const pack=N.kit(g,{led:[],paint:c=>c}),q=1/u;
      // The band's own round stage, in the same cake style
      pack.at([0,.62*q,-3.2*q],[0,0,0],()=>{pack.mesh(new THREE.CylinderGeometry(4.75*q,4.9*q,.50*q,56),[0,-.27*q,0],0xfff0dc,9);pack.mesh(new THREE.CylinderGeometry(4.8*q,4.8*q,.10*q,56),[0,-.05*q,0],0xff86b4,0);for(let i=0;i<40;i++){const a=i/40*PI*2;pack.ball([Math.cos(a)*4.8*q,(-.10-.05*(i%3))*q,Math.sin(a)*4.8*q],.17*q,0xff86b4,0);pack.ball([Math.cos(a)*4.95*q,-.44*q,Math.sin(a)*4.95*q],.085*q,[0xffd98a,0x59e8ff,0xff9fd0,0xb48cff][i%4],3)}});pack.build('kids-menu-stage',{round:20,ball:[12,8],material:parts[0].material})}
    else{hosts=CAST[style].map(([c,kind],i)=>{const b=make.addHands(i?make.makeBlob(c,kind):make.headphones(make.makeBlob(c,kind),0xff5b87)),x=[0,-6.1,6.1][i];b.scale.setScalar(i?1.75:2.45);b.position.set(x,H+(i?0:.80),SZ+(i?.9:.3));b.rotation.y=-x*.03;b.userData.glove=true;g.add(b);return b})}
    E.g.add(g);return {g,at,beams,people,paper,hosts,dress:dress(hosts,L,at)};
  }
  const mask=()=>{hidden=new Map();const keep=new Set([v.g,...(menu?v.hosts:[])]);for(const c of E.g.children)if(!keep.has(c))c.traverse(o=>{if(o.layers.mask){hidden.set(o,o.layers.mask);o.layers.mask=0}})};
  return {get group(){return v?.g},get people(){return v?.people},get hosts(){return v?.hosts},get at(){return v?.at},get paper(){return v?.paper},
    set(next,level){if(next&&!v)v=build();if(!v)return;if(next){if(!menu){const w=make.width();v.at.uAisle.value=w;v.people.layout(w)}if(level){v.people?.share(level.crowd/300);if(v.beams){v.beams.gain.value=level.vol;v.beams.mesh.visible=level.vol>0}}}
      if(next===on)return;on=next;v.g.visible=on;v.dress(on);if(on){mask();if(!menu){E.hosts=v.hosts;E.meter=undefined}}else{for(const [o,m] of hidden)o.layers.mask=m;hidden=null;last=null;E.hosts=base.hosts;E.meter=base.meter}},
    /* ph: beats, e: groove meter 0..1, streak: notes in a row, party: the game's own celebration, play: is there music to move to? */
    tick(ph,e,t,{moving=true,play=true,streak=0,party=false,still=false}={}){if(!on)return;const dt=last===null?0:Math.max(0,Math.min(.1,t-last)),go=moving&&!still;last=t;energy+=(e-energy)*Math.min(1,dt*4+(dt?0:1));N.tick(go?ph:0,energy,t,go);
      const a=v.at;a.uPlay.value+=((go&&play?1:0)-a.uPlay.value)*(dt?Math.min(1,dt*3.5):1);a.uHands.value+=((party?1.4:Math.max(0,(energy-.35)*1.5))-a.uHands.value)*Math.min(1,dt*3);
      // Confetti: each new 25 notes in a row, and when the groove starts
      const step=Math.floor(streak/25);if(!still&&(step>combo||party&&!groove)){v.paper.age.value=0}combo=step;groove=party;v.paper.age.value+=go?dt:0;v.paper.mesh.visible=v.paper.age.value<6.5;
      if(!menu)v.hosts.forEach((b,i)=>{make.hostTick(b,go?dt:0,t,0,i?'prod':'dj');if(!still)hostDance(b,i,Math.max(0,ph),dt,{live:a.uPlay.value,groove:party,energy:Math.min(1,energy),t})})}};
}
return {mount,LOOK,H,SZ,HOST,hostPose};
});
