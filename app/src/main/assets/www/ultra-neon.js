/* MIDI-Beat Ultra: "Prism", the new Neon stage. Original procedural design, visual only.
 * One unit is one metre in the performer's own space; the caller scales and places the groups. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltraNeon=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
const THREE=root.THREE;if(!THREE)return {};
const C=v=>new THREE.Color(v),PAL=[0x18d8ff,0xff3fb4,0x8a5bff,0xffb347],BLACK=0x0a0b10;
const shared={uBeat:{value:0},uTime:{value:0},uEnergy:{value:0},uPhase:{value:0},uLook:{value:0},uNight:{value:0},tSpec:{value:null},uLive:{value:0}};
/* What the song sounds like right now, measured on the music itself: 24 bands for the LED walls, and whether the song is quiet, strong or
 * just lifting, for the performers. Without a measurement (menus) song.live is false and everything follows the beat as before. */
const BANDS=24,song={live:false,quiet:false,loud:false,rise:false,level:0,seed:0,cheer:0,build:0,since:99,next:99,power:1,drums:null};
const ear={tex:null,show:new Float32Array(BANDS),peak:new Float32Array(BANDS),top:new Float32Array(BANDS).fill(.22),short:null,long:null,calm:0,lift:0,run:null};
function listen(bytes,binHz,dt,run){
  if(!ear.tex&&THREE.DataTexture){ear.tex=new THREE.DataTexture(new Uint8Array(BANDS*4),BANDS,1,THREE.RGBAFormat);ear.tex.magFilter=ear.tex.minFilter=THREE.NearestFilter;shared.tSpec.value=ear.tex}
  if(!bytes){song.live=song.quiet=song.loud=song.rise=false;song.drums=null;follow(null);shared.uLive.value=0;return song}
  if(run!==ear.run){ear.run=run;song.seed=+run||0;ear.short=ear.long=null;ear.calm=ear.lift=0;ear.top.fill(.22)}
  dt=Math.max(0,Math.min(.2,dt));let sum=0;const raw=[];
  for(let i=0;i<BANDS;i++){const a=45*Math.pow(180,i/BANDS)/binHz,z=45*Math.pow(180,(i+1)/BANDS)/binHz;let v=0;for(let k=Math.max(1,Math.round(a)),e=Math.max(k,Math.round(z)-1);k<=e&&k<bytes.length;k++)v=Math.max(v,bytes[k]);raw.push(v/=255);sum+=v;ear.top[i]=Math.max(.22,v,ear.top[i]-dt*.012)}
  const all=Math.max(...ear.top);
  for(let i=0;i<BANDS;i++){const ref=.36*all+.64*ear.top[i],y=Math.pow(Math.max(0,Math.min(1,(raw[i]/ref-.42)/.58)),1.35);ear.show[i]=Math.max(y,ear.show[i]-dt*2.6);ear.peak[i]=Math.max(ear.show[i],ear.peak[i]-dt*.55);if(ear.tex){ear.tex.image.data[i*4]=ear.show[i]*255;ear.tex.image.data[i*4+1]=ear.peak[i]*255}}
  if(ear.tex)ear.tex.needsUpdate=true;
  // Loudness in steps of the analyser's decibel scale: the last second against the last half minute.
  const now=sum/BANDS;if(ear.short===null)ear.short=ear.long=now;ear.short+=(now-ear.short)*(1-Math.exp(-dt/1.1));ear.long+=(now-ear.long)*(1-Math.exp(-dt/(now>ear.long?6:32)));
  const d=ear.short-ear.long,was=song.quiet;song.quiet=was?d<-.045:d<-.085;song.loud=d>-.012&&now>.25;ear.calm=song.quiet?ear.calm+dt:was?ear.calm:Math.max(0,ear.calm-dt);
  if(was&&!song.quiet&&ear.calm>3){ear.lift=3;ear.calm=0}ear.lift=Math.max(0,ear.lift-dt);song.rise=ear.lift>0;song.level=now;song.live=true;shared.uLive.value=1;return song}
/* What was measured beforehand (timeline.js) is surer than the ear and knows what comes: quiet, build-up (0-1), seconds since and until a drop.
 * power scales the light of the stage; null: only the ear. The audience does not read any of this. */
function follow(c){song.build=c?.build||0;song.since=Math.min(99,c?.since??99);song.next=Math.min(99,c?.next??99);const goal=c?.58+.42*Math.min(1,c.level/.8):1;song.power=c&&song.live?song.power+(goal-song.power)*.08:1;if(c){song.quiet=c.quiet;song.loud=c.loud;song.rise=c.since<3}return song}
const lively=e=>{shared.uEnergy.value=e*song.power};
/** How the lamps answer: s sideways, t toward the audience, gain, haste. null: the ordinary programme. */
function cue(f,ph,s=song){
  if(s.since<4){const k=Math.exp(-s.since*.9);return {roll:f.u*1.05+.10*Math.sin(ph*.785+f.i),tilt:.20+.42*(1-k),gain:1+.75*k,haste:9}} // thrown open on the drop
  if(s.build>0)return {roll:-f.u*.50*s.build+f.u*.42*(1-s.build),tilt:.45+.40*s.build,gain:.70+.30*s.build,haste:2.4}; // drawn together, higher and brighter
  return s.quiet?{gain:.55,haste:1.4}:null}
/* Shared equipment/architecture shader. Instance colour = paint; aKind.x: 0 powder coat, 1 metal, 2 speaker grille,
 * 3 LED (instance colour is light), aKind.y: LED phase. Three analytic stage lights instead of scene lights keep it cheap on phones. */
const THEMES={
  neon:{led:PAL,paint:c=>c,l1:[.345,.713,1.15],l2:[.85,.29,.63],l3:[.70,.49,.29],lo:[.10,.06,.17],hi:[.15,.19,.32],pal:'mix(mix(vec3(.03,.62,1.),vec3(.42,.16,1.),smoothstep(0.,.45,t)),mix(vec3(1.,.10,.55),vec3(1.,.55,.16),smoothstep(.55,1.,t)),smoothstep(.35,.7,t))'},
  // Bleached timber and brass in the evening sun
  ibiza:{led:[0xffb24a,0xff7a4d,0x35d0c0,0xffe0a0],paint:(c,k)=>k===1?0xc9a468:({[0x15171f]:0x8a6a48,[BLACK]:0x4e3a2a,[0x11131a]:0xb08a5e,[0x14161e]:0x9a7650,[0x20232d]:0x6a5038}[c]??c),l1:[1.05,.72,.42],l2:[.50,.36,.30],l3:[1.10,.62,.30],lo:[.20,.13,.10],hi:[.34,.28,.26],pal:'mix(mix(vec3(1.,.62,.18),vec3(1.,.36,.20),smoothstep(0.,.5,t)),vec3(.15,.80,.72),smoothstep(.55,1.,t))'},
  // Cala: sun-bleached grey timber, cool dusk in the shadows, the sun only as an edge from behind
  cala:{dusk:true,led:[0xffc27a,0xff8a5a,0x35d0c0,0xffe2b0],edge:[.05,.045,.06],paint:(c,k)=>k===1?0x9a8a6c:({[0x15171f]:0x86674a,[BLACK]:0x3d332a,[0x11131a]:0xa0805c,[0x14161e]:0x7d6c59,[0x20232d]:0x54473a}[c]??c),l1:[.46,.45,.52],l2:[.52,.38,.30],l3:[1.25,.66,.32],lo:[.13,.12,.17],hi:[.27,.27,.36],pal:'vec3(1.,.6,.2)'},
  // Raw black steel, white and ember red
  metal:{led:[0xff4a22,0xd8dce4,0xff7a30,0xffb060],paint:(c,k)=>k===1?((c>>16)-(c&255)>0x40?0x8a5a1c:0x5e6064):c,l1:[.78,.80,.86],l2:[.62,.24,.14],l3:[.90,.50,.28],lo:[.09,.06,.05],hi:[.18,.18,.20],pal:'mix(vec3(.85,.88,.95),vec3(1.,.20,.06),smoothstep(.05,.8,t))'}};
const vec=a=>'vec3('+a.map(x=>x.toFixed(3)).join(',')+')';
function surface(theme=THEMES.neon){return new THREE.ShaderMaterial({name:'ultra surface',uniforms:{...shared},toneMapped:false,extensions:{derivatives:true},
  vertexShader:`attribute vec2 aKind;varying vec3 vN;varying vec3 vP;varying vec3 vC;varying vec2 vK;varying vec3 vL;varying vec3 vS;varying vec3 vO;
    void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vP=w.xyz;vC=instanceColor;vK=aKind;vL=position;vO=normal;
      vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vN=normalize(mat3(m)*(normal/max(vS*vS,vec3(1e-6))));gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float uBeat,uTime,uEnergy,uPhase,uNight;varying vec3 vN;varying vec3 vP;varying vec3 vC;varying vec2 vK;varying vec3 vL;varying vec3 vS;varying vec3 vO;
    vec3 light(vec3 N,vec3 V,vec3 L,vec3 col,vec3 alb,float ro,float sp){vec3 H=normalize(L+V);float d=max(0.,dot(N,L)),a=ro*ro,h=max(0.,dot(N,H));h=h*h*(a*a-1.)+1.;return col*d*(alb+sp*min(6.,a*a/(3.1416*h*h)*.35));}
    void main(){
      vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
      if(vK.x>2.5&&vK.x<3.5){float chase=.62+.38*sin(uPhase*3.14159-vK.y*6.2831);gl_FragColor=vec4(vC*(.55+.35*uEnergy)*(.55+.75*chase*(.4+uBeat)),1.);return;}
      float metal=step(.5,vK.x)*step(vK.x,1.5),grille=step(1.5,vK.x)*step(vK.x,2.5),wash=step(3.5,vK.x);
      vec3 alb=vC;float ro=mix(.55,.28,metal),sp=mix(.10,.85,metal);
      // Chamfer highlight from the box's own size: real edges catch light, razor-sharp ones look like toys.
      vec3 e=(.5-abs(vL))*vS+abs(vO)*9.;float ed=min(e.x,min(e.y,e.z)),bevel=1.-smoothstep(0.,.006+fwidth(ed),ed);
      if(grille>.5){vec2 g=(abs(vO.x)>.5?vL.zy*vS.zy:vL.xy*vS.xy)*70.;float fw=fwidth(g.x)+fwidth(g.y),hole=smoothstep(.34,.46,length(fract(g+vec2(.5*mod(floor(g.y),2.),0.))-.5));alb*=mix(mix(.25,1.25,hole),.62,smoothstep(.5,1.6,fw));}
      vec3 c=alb*mix(${vec(theme.lo)},${vec(theme.hi)},N.y*.5+.5);
      c+=light(N,V,normalize(vec3(-.55,.70,.45)),${vec(theme.l1)},alb,ro,sp)+light(N,V,normalize(vec3(.65,.45,.55)),${vec(theme.l2)},alb,ro,sp)+light(N,V,normalize(vec3(.05,.55,-.83)),${vec(theme.l3)},alb,ro,sp);
      float fr=pow(1.-max(0.,dot(N,V)),5.);c+=fr*vec3(.20,.24,.44)*(.35+metal);c+=bevel*(${vec(theme.edge||[.20,.26,.36])}+alb)*.42;
      c+=metal*alb*mix(vec3(.05,.03,.10),vec3(.45,.60,.95),smoothstep(-.2,.7,reflect(-V,N).y));
      // Wall washers: coloured light climbs each side wall from the floor and falls from the ribs, breathing with the music.
      if(wash>.5){float s=step(0.,vP.x),y=max(0.,vP.y),pulse=.75+.35*uBeat*uEnergy;vec3 lo=mix(vec3(.05,.50,1.),vec3(1.,.12,.55),s),hi=vec3(.42,.20,1.);
        float face=.35+.65*max(0.,-N.x*sign(vP.x)),grain=.86+.14*sin(vP.z*1.7+uPhase*.7);c+=(lo*exp(-y*.17)*.62+hi*smoothstep(4.,20.,y)*.20)*face*grain*pulse;}
      ${theme.dusk?'c*=mix(vec3(1.),vec3(.46,.44,.58),uNight);':''}gl_FragColor=vec4(c,1.);}`})}
/* Collects parts and emits one instanced draw per base shape. */
function kit(parent,theme=THEMES.neon){
  const lists={box:[],cyl:[],ball:[],torus:[]},solid=[],o=new THREE.Object3D(),stack=[new THREE.Matrix4()];
  const put=(shape,p,s,col,kind=0,rot=[0,0,0],phase=0)=>{o.position.set(...p);o.rotation.set(...rot);o.scale.set(...s);o.updateMatrix();lists[shape].push({m:stack[stack.length-1].clone().multiply(o.matrix),c:C(kind===3?theme.led[PAL.indexOf(col)]??col:theme.paint(col,kind)),k:kind,h:phase})};
  return {box:(p,s,c,k,r,h)=>put('box',p,s,c,k,r,h),cyl:(p,r,len,c,k,rot,h)=>put('cyl',p,[r*2,len,r*2],c,k,rot,h),
    ball:(p,r,c,k)=>put('ball',p,[r*2,r*2,r*2],c,k),torus:(p,r,w,c,k)=>put('torus',p,[r*2,w/.05*1,r*2],c,k),
    /* One-off shape: normalised to a unit box so it shares the instanced shader. */
    mesh(geo,p,c,k=0){const known=geo.userData.kit;if(known){put(known.key,[p[0]+known.m.x,p[1]+known.m.y,p[2]+known.m.z],[known.s.x,known.s.y,known.s.z],c,k);return}geo.computeBoundingBox();const s=geo.boundingBox.getSize(new THREE.Vector3()),m=geo.boundingBox.getCenter(new THREE.Vector3());geo.translate(-m.x,-m.y,-m.z);geo.scale(1/s.x,1/s.y,1/s.z);const key='solid'+solid.length;solid.push([key,geo]);lists[key]=[];geo.userData.kit={key,s,m};put(key,[p[0]+m.x,p[1]+m.y,p[2]+m.z],[s.x,s.y,s.z],c,k)},
    beam(a,b,w,d,c,k,h=0){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize()),m=new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),q,new THREE.Vector3(w,A.distanceTo(B),d));lists.box.push({m:stack[stack.length-1].clone().multiply(m),c:C(c),k,h})},
    at(p,rot,fn){o.position.set(...p);o.rotation.set(...rot);o.scale.set(1,1,1);o.updateMatrix();stack.push(stack[stack.length-1].clone().multiply(o.matrix));fn();stack.pop()},
    build(name,{round=28,ball=[20,14],material=null}={}){const mat=material||surface(theme),geo={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(.5,.5,1,round),ball:new THREE.SphereGeometry(.5,...ball),torus:new THREE.TorusGeometry(.5,.05,8,40).rotateX(Math.PI/2)},out=[];for(const [k,x] of solid)geo[k]=x;
      for(const k in lists){const l=lists[k];if(!l.length)continue;const m=new THREE.InstancedMesh(geo[k],mat,l.length),a=new Float32Array(l.length*2);l.forEach((x,i)=>{m.setMatrixAt(i,x.m);m.setColorAt(i,x.c);a[i*2]=x.k;a[i*2+1]=x.h});
        geo[k].setAttribute('aKind',new THREE.InstancedBufferAttribute(a,2));m.name=name+'-'+k;m.frustumCulled=false;parent.add(m);out.push(m)}return out}};
}
/* LED video content: one generative shader, drawn as real pixels with visible pitch up close and no moire far away. */
function screen(w,h,mode,pitch,gain=1,theme=THEMES.neon){
  const m=new THREE.ShaderMaterial({name:'ultra led '+mode,defines:{MODE:mode},uniforms:{...shared,uSize:{value:new THREE.Vector2(w,h)},uPitch:{value:pitch},uGain:{value:gain}},toneMapped:false,extensions:{derivatives:true},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tSpec;uniform float uLive;uniform float uBeat,uTime,uEnergy,uPhase,uLook,uPitch,uGain;uniform vec2 uSize;varying vec2 vUv;
      vec3 pal(float t){return ${theme.pal};}
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      float hex(vec2 p){p=abs(p);return max(p.x*.866+p.y*.5,p.y);}
      // Level and falling peak of band 0-23: the song's own spectrum, or a calm wave on the beat when nothing is measured.
      vec2 band(float b){b=clamp(floor(b),0.,23.);vec2 m=texture2D(tSpec,vec2((b+.5)/24.,.5)).rg;float w=.5+.30*sin(b*1.9+uPhase*1.5708)+.20*sin(b*.7-uPhase*.7854);w=(.18+.80*w)*(.45+.55*uEnergy)*(.80+.25*uBeat);return mix(vec2(w,w),m,uLive);}
      void main(){
        vec2 cell=floor(vUv*uSize/uPitch),uv=(cell+.5)*uPitch/uSize,p=(uv-.5)*uSize;float ph=uPhase;vec3 c=vec3(0.);
        #if MODE==0
          // Main wall: six looks, two of them equalisers, one per 32 beats. The next one opens as a ring of pixels from the middle during the last two beats.
          float sect=max(0.,uLook),now=floor(sect),into=smoothstep(.9375,1.,fract(sect)),reach=length(p)/length(uSize*.5),look=now+step(reach+.12*hash(cell),into*1.15);
          look=mod(look,6.);float side=clamp(.5+p.x/uSize.x*1.05,0.,1.);vec2 q=p-vec2(0.,.35);
          if(look<.5||abs(look-4.)<.5){
            // Equaliser: bass to the left, treble to the right, with falling peaks. The second time it opens from the middle line both ways.
            float mid=step(2.,look),x=uv.x*24.,b=floor(x);vec2 v=band(b);float y=mix(uv.y/.92,abs(uv.y-.52)*2.1,mid),k=.03+.95*v.x,gap=step(.14,fract(x))*step(fract(x),.94),row=step(.24,fract(y*mix(24.,14.,mid)));
            c=pal(side)*step(y,k)*gap*row*(.40+.85*y/max(k,.06));c+=mix(pal(side),vec3(.85,.90,1.),.45)*step(abs(y-(.03+.95*v.y)),mix(.016,.024,mid))*gap*.75*step(.03,v.y);c+=pal(side)*gap*row*.035;
          }else if(look<1.5){
            // Prism tunnel that travels with the bar, refracting into colour toward the sides.
            float ang=ph*.03;q=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*q;float r=hex(q),z=1.6/max(.18,r)+ph*.25,ring=pow(.5+.5*cos(z*6.2831),9.),rays=pow(.5+.5*cos(atan(q.y,q.x)*6.+ph*.35),6.);
            c=pal(side)*(ring*(.70+.80*mix(uBeat,band(1.).x,uLive))+rays*(.10+.30*mix(uEnergy,band(14.).x,uLive)))*smoothstep(.25,1.5,r)*1.25;
          }else if(look<2.5){
            // Round equaliser: the bands stand like rays around the performer, bass at the bottom, the same on both sides.
            float a=atan(abs(q.x),-q.y)/3.1416,r=length(q),x=a*24.;vec2 v=band(x);float in_=1.05+.10*band(1.).x,k=in_+.12+1.65*v.x,on=step(in_,r)*step(r,k)*step(.18,fract(x))*step(.20,fract(r*7.));
            c=pal(side)*on*(.5+.7*(r-in_)/max(.2,k-in_));c+=mix(pal(side),vec3(.85,.90,1.),.45)*step(abs(r-(in_+.17+1.65*v.y)),.035)*step(.18,fract(x))*.7*step(.03,v.y);c+=pal(side)*smoothstep(.05,.0,abs(r-in_))*(.35+.6*band(1.).x);
          }else if(look<3.5){
            // Diamond lattice, lit in waves that leave the performer on every beat.
            vec2 d=vec2(q.x+q.y,q.x-q.y)/.92,id=floor(d),f2=abs(fract(d)-.5);float edge=smoothstep(.36,.47,max(f2.x,f2.y)),wave=pow(.5+.5*cos(length(id)*1.1-ph*1.5708),4.),spark=step(.86,hash(id+floor(ph*.5)));
            c=pal(side)*(edge*.32+wave*(.75+.35*uBeat)*(1.-edge)*.75)+vec3(.9,.95,1.)*spark*(1.-edge)*uBeat*.7*uEnergy;
          }else{
            // Arrowheads sweeping outward, cut by hard dark bars.
            float v=abs(q.x)*.62+abs(q.y)*.42-ph*.35,s2=fract(v),bar=smoothstep(.0,.05,s2)*(1.-smoothstep(.34,.40,s2)),thin=smoothstep(.62,.64,s2)*(1.-smoothstep(.67,.69,s2));
            c=pal(fract(side+.12*floor(v)))*(bar*(.35+.65*s2/.4)*(.75+.4*uBeat)+thin*.8);
          }
          c+=pal(fract(side*.8+.1))*.10*(1.-smoothstep(0.,3.4,abs(p.y+.5)));
          // Dark, calm centre: the performer and the notes in front must stay readable.
          c*=mix(.16,1.,smoothstep(.55,1.9,length(p*vec2(1.,.85)-vec2(0.,-.35))));
        #elif MODE==1
          // Booth front: spectrum that breathes from the middle.
          float x=abs(p.x),b=floor(x/.07),v=.32+.30*sin(b*1.7+ph*3.1416)+.26*sin(b*.63-ph*1.5708);v=(.10+.90*clamp(v,0.,1.))*(.35+.65*uEnergy)*(.72+.45*uBeat);v=mix(v,.08+.90*band(x/(uSize.x*.5)*24.).x,uLive);
          float on=step(abs(uv.y-.5)*2.,v)*step(.16,fract(x/.07));c=pal(clamp(x/(uSize.x*.5),0.,1.))*on*(.45+.5*v);
        #elif MODE==2
          // Player displays: waveform with playhead.
          float t=floor((uv.x+ph*.06)*90.),a=(.25+.75*fract(sin(t*12.98)*43758.5))*(.35+.65*pow(.5+.5*sin(t*.39),2.));c=mix(vec3(.05,.45,1.),vec3(1.,.35,.12),a)*step(abs(uv.y-.45)*2.4,a);
          c+=vec3(.9)*step(abs(uv.x-.5),.012)+vec3(.02,.03,.05)+vec3(.10,.6,.8)*step(.86,uv.y)*step(fract(uv.x*7.),.6);
        #else
          // Vertical blades: chasing light with a hard leading edge.
          float s=fract(uv.y*.8-ph*.25+uSize.x*3.);c=mix(vec3(.05,.70,1.),vec3(1.,.16,.62),uv.y)*(.10+pow(s,5.)*(.7+.7*uBeat));
        #endif
        vec2 f=abs(fract(vUv*uSize/uPitch)-.5);float fw=fwidth(vUv.x*uSize.x/uPitch),dot_=1.-smoothstep(.30,.46,max(f.x,f.y));c*=mix(mix(.18,1.35,dot_),.93,smoothstep(.25,.8,fw));
        gl_FragColor=vec4(c*uGain,1.);}`});
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);
}
/* ---------- Booth and club gear, in true proportions ---------- */
const GEAR={top:.985,table:.90,z:.46,jog:.46,dial:[.133,.045],laptop:{x:.77,y:1.095,z:.31,turn:.50}};
function booth(parent,theme=THEMES.neon){
  const g=new THREE.Group();g.name='ultra-booth';parent.add(g);const k=kit(g,theme),W=3.94,top=GEAR.table,front=.86,back=.24;
  k.box([0,top-.02,(front+back)/2],[W-.5,.04,front-back],0x15171f,0);k.box([0,top+.004,front-.012],[W-.46,.012,.03],0x9aa4b8,1);
  k.box([0,.45,front-.05],[W-.44,.86,.06],BLACK,0);k.box([0,.03,front-.10],[W-.30,.06,.20],0x20232d,1);
  // Angled wings turn the booth into a prow rather than a table.
  for(const s of [-1,1]){k.at([s*(W/2-.02),.46,front-.24],[0,s*.62,0],()=>{k.box([0,0,0],[.62,.92,.05],0x11131a,0);k.box([0,.462,.0],[.62,.014,.07],0x9aa4b8,1);k.box([-s*.24,0,.031],[.012,.80,.012],PAL[s<0?0:1],3,[0,0,0],.1);for(let i=0;i<5;i++)k.box([s*.05,-.28+i*.14,.03],[.36,.075,.012],0x1d212b,2)});
    k.box([s*(W/2-.32),.45,(front+back)/2-.05],[.05,.86,front-back-.05],0x14161e,0)}
  k.box([0,.835,front-.015],[W-.62,.010,.012],PAL[2],3,[0,0,0],.3);k.box([0,.425,front-.015],[W-.62,.010,.012],PAL[2],3,[0,0,0],.6);
  const led=screen(W-.62,.30,1,.016,1.15,theme);led.position.set(0,.245,front-.016);led.name='ultra-booth-led';g.add(led);
  // Three players and a laptop around a mixer. Jog wheels, screens, pads, knobs and faders at the size a hand expects.
  const screens=[];
  function player(x){k.at([x,top,GEAR.z],[0,0,0],()=>{
    k.box([0,.045,0],[.325,.085,.41],0x171a22,0);k.box([0,.089,0],[.312,.004,.396],0x232833,1);k.cyl([0,.098,-.045],.108,.022,0x0c0d12,0);k.cyl([0,.111,-.045],.098,.006,0x8d97aa,1);k.cyl([0,.1145,-.045],.076,.004,0x14161c,0);k.cyl([0,.117,-.045],.030,.003,PAL[0],3,[0,0,0],x);
    for(let i=0;i<8;i++)k.box([-.119+i*.034,.093,-.172],[.026,.007,.020],PAL[i%4],3,[0,0,0],i/8);
    k.cyl([-.128,.096,-.135],.015,.012,0x30e08a,3);k.cyl([-.128,.096,-.090],.015,.012,0xffa030,3);k.box([.139,.094,-.05],[.010,.008,.16],0x06070a,0);k.box([.139,.103,-.02],[.026,.016,.014],0xb9c2d2,1);k.cyl([GEAR.dial[0],.102,GEAR.dial[1]],.012,.022,0xb9c2d2,1);
    k.box([0,.128,.150],[.27,.012,.115],0x0c0e13,0,[.62,0,0]);});
    const s=screen(.235,.094,2,.0022,1.1,theme);s.position.set(x,top+.1365,GEAR.z+.1455);s.rotation.set(-Math.PI/2+.62,0,Math.PI);g.add(s);screens.push(s)}
  for(const x of [-.86,-GEAR.jog,GEAR.jog])player(x);
  // The laptop on its stand, turned to the performer. The audience sees the lid with the plug of the logo (brand.js).
  const Q=GEAR.laptop,view=new THREE.Group();k.at([Q.x,Q.y,Q.z],[0,Q.turn,0],()=>{
    k.box([0,-.009,0],[.335,.016,.232],0x8d97aa,1);k.box([0,.0005,-.004],[.325,.003,.218],0x59616f,0);for(let i=0;i<5;i++)k.box([0,.003,.092-i*.021],[.292-(i===4?.14:0),.004,.017],0x0c0d12,0);k.box([0,.0025,-.068],[.112,.002,.066],0x343a48,1);
    for(const s of [-1,1]){k.beam([s*.135,-.020,.095],[s*.135,-.180,-.03],.014,.014,0x2a2e38,1);k.beam([s*.135,-.180,-.09],[s*.135,-.180,.095],.014,.014,0x2a2e38,1)}k.box([0,-.024,.02],[.284,.010,.20],0x2a2e38,1);
    k.at([0,.004,.112],[.30,0,0],()=>{k.box([0,.108,.005],[.335,.218,.009],0x8d97aa,1);k.box([0,.108,-.0005],[.325,.208,.002],0x06070a,0);
      k.cyl([0,.112,.0100],.050,.003,PAL[2],3,[Math.PI/2,0,0]);k.cyl([0,.112,.0140],.042,.004,0x14161e,0,[Math.PI/2,0,0]);k.box([0,.158,.0130],[.016,.014,.007],PAL[2],3);for(let i=0;i<5;i++){const a=Math.PI*(1+i/4);k.box([Math.cos(a)*.027,.112+Math.sin(a)*.027,.0185],[.012,.012,.006],[0xff3d7f,0xff9f1c,0xffe14a,0x3df58e,0x28d3ff][i],3,[0,0,0],i/5)}k.box([0,.124,.0185],[.046,.004,.006],0xffffff,3)})});
  {const s=screen(.312,.192,2,.0024,1.15,theme);s.position.set(0,.108,-.002);s.rotation.y=Math.PI;const lid=new THREE.Group();lid.position.set(0,.004,.112);lid.rotation.x=.30;lid.add(s);view.add(lid);view.position.set(Q.x,Q.y,Q.z);view.rotation.y=Q.turn;view.name='ultra-laptop';g.add(view);screens.push(s)}
  k.at([0,top,GEAR.z],[0,0,0],()=>{k.box([0,.05,0],[.41,.095,.42],0x1a1d26,0);k.box([0,.099,0],[.398,.004,.406],0x2a303d,1);
    for(let c=0;c<4;c++){const x=-.135+c*.09;for(let r=0;r<4;r++){k.cyl([x,.112,.145-r*.052],.0125,.024,0x0b0c10,0);k.cyl([x,.1245,.145-r*.052],.0095,.003,r===3?PAL[c]:0xd6deea,r===3?3:1)}
      k.box([x,.1015,-.125],[.007,.004,.092],0x040507,0);for(let i=0;i<7;i++)k.box([x+.030,.102,-.05+i*.013],[.006,.004,.008],i>5?0xff4040:i>4?0xffc040:0x38e08a,3,[0,0,0],i/9+c*.2)}
    k.box([0,.1015,-.193],[.112,.004,.007],0x040507,0)});
  // Booth monitors on stands, angled in at the performer.
  for(const s of [-1,1])k.at([s*1.36,top,.42],[0,s*2.55,0],()=>{k.box([0,.23,0],[.27,.42,.25],0x15171e,0);k.box([0,.23,.127],[.25,.40,.006],0x3a404e,2);k.cyl([0,.16,.132],.085,.012,0x0b0c10,0,[Math.PI/2,0,0]);k.cyl([0,.16,.140],.036,.016,0x8d97aa,1,[Math.PI/2,0,0]);k.cyl([0,.335,.132],.032,.010,0x9aa4b8,1,[Math.PI/2,0,0])});
  k.build('ultra-booth');
  // Everything a hand can move, in one draw: channel faders, crossfader, knob pointers and a mark on each platter.
  const N=25,mv=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),surface(theme),N),kinds=new Float32Array(N*2),o=new THREE.Object3D();mv.name='ultra-booth-controls';mv.frustumCulled=false;
  for(let i=0;i<N;i++){const mark=i>20,point=i>4&&!mark;kinds[i*2]=mark?3:point?0:1;kinds[i*2+1]=i/N;mv.setColorAt(i,C(mark?theme.led[0]:theme.paint(point?0x08090c:0xe6ecf6,point?0:1)))}
  mv.geometry.setAttribute('aKind',new THREE.InstancedBufferAttribute(kinds,2));g.add(mv);
  const put=(i,x,y,z,sx,sy,sz,r=0)=>{o.position.set(x,top+y,GEAR.z+z);o.rotation.set(0,r,0);o.scale.set(sx,sy,sz);o.updateMatrix();mv.setMatrixAt(i,o.matrix)};
  function sync(D){for(let c=0;c<4;c++){const x=-.135+c*.09;put(c,x,.112,-.170+.09*D.fader[c],.026,.020,.014);for(let r=0;r<4;r++){const a=Math.PI-(D.knob[c*4+r]-.5)*4.7;put(5+c*4+r,x+.0045*Math.sin(a+Math.PI),.1268,.145-r*.052+.0045*Math.cos(a+Math.PI),.0028,.0016,.010,a)}
      const a=D.jog[c];const own=c<3?1:0;put(21+c,[-.86,-GEAR.jog,GEAR.jog,.86][c]+.053*Math.sin(a),.1172,-.045+.053*Math.cos(a),.007*own,.002*own,.038*own,a)}
    put(4,-.045+.09*D.cross,.112,-.193,.014,.020,.024);mv.instanceMatrix.needsUpdate=true}
  return {group:g,screens,led,sync};
}
/* Cold white fog from the stage front, shot up once when the song breaks loose. One draw, and none at all otherwise. */
function mist(list,h){
  const g=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(1,1),age={value:9};g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);g.setAttribute('aPos',new THREE.InstancedBufferAttribute(new Float32Array(list.flat()),3));g.instanceCount=list.length;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra-mist',transparent:true,depthWrite:false,toneMapped:false,uniforms:{uAge:age,uH:{value:h}},
    vertexShader:'attribute vec3 aPos;uniform float uH,uAge;varying vec2 vUv;varying float vI;void main(){vUv=uv;vI=aPos.x;float r=1.-exp(-uAge*3.4);vec4 v=modelViewMatrix*vec4(aPos,1.);float k=uH*length(modelMatrix[1].xyz);v.xy+=vec2(position.x*k*(.34+.20*uAge),(position.y+.5)*k*(.15+.85*r));gl_Position=projectionMatrix*v;}',
    fragmentShader:`varying vec2 vUv;varying float vI;uniform float uAge;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      void main(){vec2 p=vec2(vUv.x-.5,vUv.y);float t=uAge*4.;float q=n(vec2(p.x*6.+vI,p.y*5.-t))*.6+n(vec2(p.x*13.-vI,p.y*11.-t*1.7))*.4;float w=.05+.36*pow(p.y,.8),d=abs(p.x+(q-.5)*.12*p.y)/w;
      float cut=smoothstep(.55,1.7,uAge),a=(1.-smoothstep(.25,1.,d))*(1.-smoothstep(.60,1.,p.y+(q-.5)*.45))*(.45+.75*q)*smoothstep(cut*1.05-.15,cut*1.05+.15,p.y+.10)*(1.-smoothstep(1.3,2.3,uAge));gl_FragColor=vec4(mix(vec3(.42,.50,.66),vec3(.93,.96,1.),q*(1.-.5*d)),a*.78);}`}));
  m.name='ultra-mist';m.frustumCulled=false;m.visible=false;m.renderOrder=3;const calm=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  let warm=true; // drawn once unseen, so that the drop itself never waits for a shader
  return {mesh:m,age,tick(moving,s=song){age.value=s.since;m.visible=warm||!!moving&&s.since<2.3&&!calm?.matches;warm=false}};
}
/* Laser fans on a drop: thin green-blue lines from the top of the two speaker stacks, always outward and upward, so they never cross the
 * lanes or the score. One draw, none at all otherwise; off with reduced motion or when Streak lightning is off. */
const FAN={n:9,len:13,secs:4.2,dir:(i,s)=>{const a=.30+1.15*i/8,up=.05+.26*Math.pow(i/8,.8);return [s*Math.sin(a)*Math.cos(up),Math.sin(up),Math.cos(a)*Math.cos(up)]}};
function lasers(at){
  const P=[],U=[],I=[];for(const s of [-1,1])for(let i=0;i<FAN.n;i++){const d=FAN.dir(i,s);for(const [e,v] of [[0,-1],[0,1],[1,-1],[1,1]]){P.push(s*at[0],at[1],at[2]);U.push(...d,e*FAN.len,v,i,s)}const q=P.length/3-4;I.push(q,q+2,q+1,q+1,q+2,q+3)}
  const g=new THREE.BufferGeometry(),a=new THREE.InterleavedBuffer(new Float32Array(U),7),age={value:9};g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('aDir',new THREE.InterleavedBufferAttribute(a,3,0));g.setAttribute('aEnd',new THREE.InterleavedBufferAttribute(a,2,3));g.setAttribute('aId',new THREE.InterleavedBufferAttribute(a,2,5));g.setIndex(I);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra laser',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,uniforms:{uAge:age,uTime:shared.uTime,uPhase:shared.uPhase},
    vertexShader:`attribute vec3 aDir;attribute vec2 aEnd,aId;uniform float uAge,uPhase;varying float vE,vW,vOn;void main(){
      // The fan opens from a single line and then breathes; every line stays on its own side.
      float open=smoothstep(0.,.5,uAge)*(.86+.14*sin(uPhase*1.5708));vec3 d=normalize(mix(vec3(aId.y*.16,.10,1.),aDir,open));
      vec4 p=modelViewMatrix*vec4(position+d*aEnd.x,1.),q=modelViewMatrix*vec4(position+d*(aEnd.x+.5),1.);vec2 t=normalize(q.xy*-p.z-p.xy*-q.z+vec2(1e-6,0.));
      p.xy+=vec2(-t.y,t.x)*aEnd.y*max(.030,-p.z*.0022);vE=aEnd.x/${FAN.len.toFixed(1)};vW=aEnd.y;vOn=step(mod(aId.x+floor(uPhase),3.),1.5);gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float uAge;varying float vE,vW,vOn;void main(){float core=exp(-vW*vW*5.),fade=smoothstep(0.,.10,uAge)*(1.-smoothstep(${(FAN.secs-1.4).toFixed(1)},${FAN.secs.toFixed(1)},uAge));gl_FragColor=vec4(mix(vec3(.08,.95,.62),vec3(.55,1.,.95),core*core),core*fade*(.35+.65*vOn)*pow(1.-vE,.8));}`}));
  m.name='ultra-lasers';m.frustumCulled=false;m.visible=false;m.renderOrder=3;const calm=root.matchMedia?.('(prefers-reduced-motion: reduce)');let warm=true;
  return {mesh:m,tick(moving,s=song){age.value=s.since;m.visible=warm||!!moving&&s.since<FAN.secs&&!s.soft&&!calm?.matches;warm=false}};
}
/* Smoke that lies on the Metal stage: a few low cards between the players, thickest at the floor and gone at the knee, so nothing cuts it off. */
function lowSmoke(y,depths,w,h){
  const g=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(1,1),gain={value:1};g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);g.setAttribute('aZ',new THREE.InstancedBufferAttribute(new Float32Array(depths),1));g.instanceCount=depths.length;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra low smoke',transparent:true,depthWrite:false,toneMapped:false,uniforms:{uTime:shared.uTime,uBeat:shared.uBeat,uEnergy:shared.uEnergy,uGain:gain},
    vertexShader:`attribute float aZ;varying vec2 vUv;varying float vZ;void main(){vUv=uv;vZ=aZ;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*${w.toFixed(2)},${y.toFixed(2)}+uv.y*${h.toFixed(2)},aZ,1.);}`,
    fragmentShader:`uniform float uTime,uBeat,uEnergy,uGain;varying vec2 vUv;varying float vZ;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      void main(){vec2 p=vec2(vUv.x*${(w*1.5).toFixed(2)}+vZ*7.+uTime*(.10+.05*sin(vZ*9.)),vUv.y*1.5-uTime*.05);float q=n(p)*.62+n(p*2.3+uTime*.07)*.38,top=.28+.72*q;
        float a=(1.-smoothstep(top*.15,top,vUv.y))*smoothstep(0.,.12,vUv.x)*(1.-smoothstep(.88,1.,vUv.x))*(.30+.55*q);
        // Lit red from behind and white from the front lamps.
        float side=abs(vUv.x-.5)*2.;vec3 c=mix(vec3(1.,.40,.24),vec3(.74,.76,.86),smoothstep(.15,.9,side))*(.55+.45*uEnergy+.25*uBeat);gl_FragColor=vec4(c,a*.72*uGain);}`}));
  m.name='ultra-low-smoke';m.frustumCulled=false;m.renderOrder=2;return {mesh:m,gain};
}
/* ---------- Stage architecture ---------- */
const rig={gain:1}; // how far the lamps over the stage are open right now; the light on the performers follows it
function moving(parent,list,theme=THEMES.neon){
  // Real moving-head bodies: base, yoke arms and tilting head, plus lens and beam. Three instanced draws in total.
  const n=list.length,mat=surface(theme),o=new THREE.Object3D(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),m=new THREE.Matrix4(),a=new THREE.Matrix4(),head=new THREE.Vector3();
  const mk=(geo,per,kind,name)=>{const i=new THREE.InstancedMesh(geo,mat,n*per);geo.setAttribute('aKind',new THREE.InstancedBufferAttribute(new Float32Array(n*per*2).map((_,j)=>j%2?0:kind),2));i.name=name;i.frustumCulled=false;for(let j=0;j<n*per;j++)i.setColorAt(j,C(0x1b1e28));parent.add(i);return i};
  const bodies=mk(new THREE.BoxGeometry(1,1,1),3,0,'ultra-fixture-body'),heads=mk(new THREE.CylinderGeometry(.5,.40,1,20),1,0,'ultra-fixture-head');
  const L=9.5,bg=new THREE.CylinderGeometry(.045,.62,L,20,1,true).translate(0,-L/2,0),bu={...shared,uGain:{value:1}};
  const bm=new THREE.ShaderMaterial({name:'ultra beam',uniforms:bu,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,
    vertexShader:`varying vec3 vN;varying vec3 vP;varying vec3 vC;varying float vT;varying vec3 vL;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vP=w.xyz;vL=position;vN=normalize(mat3(m)*normal);vC=instanceColor;vT=-position.y/${L.toFixed(1)};gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float uTime,uGain,uBeat;varying vec3 vN;varying vec3 vP;varying vec3 vC;varying float vT;varying vec3 vL;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      void main(){float f=abs(dot(normalize(vN),normalize(cameraPosition-vP))),smoke=.62+.62*n(vec2(vP.x*.11+uTime*.10,vP.y*.13-uTime*.05));
        // Dense at the lens, thinning with the square of the distance as light spreads through haze.
        float a=pow(f,2.6)*smoke*(1.-smoothstep(.55,1.,vT))/(1.+vT*vT*9.);gl_FragColor=vec4(vC*(.75+.45*uBeat),a*uGain*.48);}`});
  const beams=new THREE.InstancedMesh(bg,bm,n),lens=new THREE.InstancedMesh(new THREE.CircleGeometry(.5,20),new THREE.MeshBasicMaterial({toneMapped:false,side:THREE.DoubleSide}),n);beams.name='ultra-fixture-beam';lens.name='ultra-fixture-lens';
  for(const b of [beams,lens]){b.frustumCulled=false;for(let i=0;i<n;i++)b.setColorAt(i,C(theme.led[list[i].c]));parent.add(b)}
  // Eight-beat looks, as a lighting designer would program them; positions glide, never jump.
  const looks=[(f,ph)=>[f.u*.42,.55+.12*Math.sin(ph*.39+f.i)],(f,ph)=>[-f.u*.75,.35+.10*Math.sin(ph*.785)],(f,ph)=>[Math.sin(ph*.39+f.i*.7)*.7,.42],(f,ph)=>[f.u*.95,.75-.15*Math.abs(f.u)],(f,ph)=>[(f.i%2?1:-1)*.5,.30+.25*(.5+.5*Math.sin(ph*.39))]];
  const state=list.map(()=>[0,.5]);let first=true,glow=1;
  function tick(ph,dt,vol){bu.uGain.value=vol;beams.visible=vol>0;const live=list.length?cue(list[0],ph):null,to=(live?.gain??1);glow+=(to-glow)*(first?1:1-Math.exp(-dt*(live?.haste??3.2)));bu.uGain.value=vol*glow;rig.gain=glow;const look=looks[Math.floor(Math.max(0,ph)/8)%looks.length],k=first?1:1-Math.exp(-dt*(live?.haste??3.2));first=false;
    list.forEach((f,i)=>{f.i=i;const m=cue(f,ph),w=m&&m.roll!==undefined?[m.roll,m.tilt]:look(f,ph),s=state[i];s[0]+=(w[0]-s[0])*k;s[1]+=(w[1]-s[1])*k;const up=f.floor?-1:1;
      const put=(mesh,j,p,r,sc)=>{o.position.set(...p);o.quaternion.copy(r);o.scale.set(...sc);o.updateMatrix();mesh.setMatrixAt(j,o.matrix)};const z=f.size||1;q.identity();
      put(bodies,i*3,[f.x,f.y+up*.02*z,f.z],q,[.24*z,.09*z,.20*z]);for(const e of [0,1])put(bodies,i*3+1+e,[f.x+(e?1:-1)*.105*z,f.y-up*.12*z,f.z],q,[.028*z,.22*z,.09*z]);
      // roll = sideways fan, tilt = toward the audience
      q.setFromAxisAngle(new THREE.Vector3(0,0,1),up*s[0]);q2.setFromAxisAngle(X,-up*s[1]);q.multiply(q2);if(f.floor)q.multiply(q2.setFromAxisAngle(X,Math.PI));head.set(f.x,f.y-up*.17*z,f.z);
      put(heads,i,head.toArray(),q,[.17*z,.26*z,.17*z]);const tip=new THREE.Vector3(0,-.134*z,0).applyQuaternion(q).add(head);put(beams,i,tip.toArray(),q,[z,1,z]);
      put(lens,i,tip.toArray(),q2.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(X,Math.PI/2)),[.13*z,.13*z,1])});
    for(const b of [bodies,heads,beams,lens])b.instanceMatrix.needsUpdate=true}
  return {beams,tick};
}
function stage(parent,{compact=false}={}){
  const g=new THREE.Group();g.name='ultra-stage-set';parent.add(g);const k=kit(g),W=compact?6.4:9.4,H=compact?3.9:5.0,zb=-2.6;
  // Deck: panelled riser with a lit nose and two broad steps.
  k.box([0,-.05,-.9],[W+.8,.10,4.4],0x12141b,0);k.box([0,-.012,1.302],[W+.8,.018,.012],PAL[0],3,[0,0,0],0);k.box([0,-.22,.95],[W+1.0,.24,1.0],0x0d0f15,0);
  for(let i=-6;i<=6;i++)k.box([i*(W+.6)/13,.002,-.9],[.012,.004,4.3],0x2a303e,1);
  k.box([0,.09,-1.15],[4.6,.18,1.7],0x161922,0);k.box([0,.182,-.305],[4.6,.010,.012],PAL[1],3,[0,0,0],.4);
  // What a working stage looks like up close: flight cases behind the speakers, floor monitors, cables in bundles under tape, marks for the crew.
  if(!compact)for(const s of [-1,1]){const PIPE=0x0b0c11;
    for(const [x,y,z,w,h,d,t] of [[4.15,.30,.62,.86,.56,.62,0],[4.10,.80,.60,.70,.42,.54,.08],[4.45,.26,-.25,.74,.50,.60,-.12]])k.at([s*x,y,z],[0,s*t,0],()=>{k.box([0,0,0],[w,h,d],0x1b1e29,0);for(const a of [-1,1]){for(const b of [-1,1]){k.box([a*w/2,0,b*d/2],[.028,h+.02,.028],0xb9c2d2,1);k.box([0,a*h/2,b*d/2],[w+.02,.028,.028],0xb9c2d2,1);k.ball([a*w/2,h/2*b,d/2],.030,0xb9c2d2,1)}k.box([a*w*.28,0,d/2+.006],[.10,.07,.014],0x59616f,1)}k.box([0,h*.24,d/2+.004],[w*.98,.014,.006],0x59616f,1)});
    k.at([s*2.05,.12,1.02],[-.55,-s*.35,0],()=>{k.box([0,0,0],[.52,.24,.30],0x14161e,0);k.box([0,0,.153],[.48,.20,.008],0x3a4150,2);k.box([0,.124,0],[.53,.008,.31],0x8d97aa,1)});
    for(let i=0;i<4;i++){const z=.98-i*.028,path=[[2.45,z],[3.45,z+.06*Math.sin(i)],[3.72,z-.45-i*.03],[4.6,z-.62-i*.03]];for(let j=0;j<3;j++)k.beam([s*path[j][0],.012,path[j][1]],[s*path[j+1][0],.012,path[j+1][1]],.017,.017,i===2?0x7a2050:PIPE,0)}
    for(const x of [2.75,3.25,3.95])k.box([s*x,.022,x>3.8?.44:.95],[.055,.006,.20],0xc9cfda,0);k.at([s*3.6,.026,1.16],[0,.785,0],()=>{k.box([0,0,0],[.22,.004,.035],PAL[3],0);k.box([0,.001,0],[.035,.004,.22],PAL[3],0)});
  }
  // Main LED wall in a deep frame.
  const wall=screen(W-1.2,H-.7,0,.030,1.05);wall.position.set(0,H/2+.05,zb);wall.name='ultra-led-wall';g.add(wall);k.box([0,H/2,zb-.12],[W,H+.3,.16],0x08090d,0);
  // Prism portal: three nested hexagonal truss frames stepping toward the audience.
  const frames=compact?2:3;
  for(let f=0;f<frames;f++){const rx=W*.44+f*.62,ry=H*.52+f*.42,z=zb+.35+f*.78,cy=H*.46,pts=[[-rx,cy],[-rx*.60,cy+ry],[rx*.60,cy+ry],[rx,cy],[rx*.86,-.1],[-rx*.86,-.1]];
    for(let i=0;i<5;i++){const j=[5,0,1,2,3][i],n=[0,1,2,3,4][i],a=pts[j],b=pts[n],len=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/len,ny=(b[0]-a[0])/len;
      k.beam([a[0],a[1],z],[b[0],b[1],z],.17,.24,0x191c26,0);k.beam([a[0]+nx*.10,a[1]+ny*.10,z-.10],[b[0]+nx*.10,b[1]+ny*.10,z-.10],.03,.03,0x8d97aa,1);
      // LED seam on the inside edge, broken into addressable segments.
      const seg=Math.max(3,Math.round(len/.34));for(let s=0;s<seg;s++){const u0=(s+.07)/seg,u1=(s+.93)/seg,q=u=>[a[0]+(b[0]-a[0])*u-nx*.088,a[1]+(b[1]-a[1])*u-ny*.088,z+.09];k.beam(q(u0),q(u1),.022,.040,PAL[(f+(a[0]+b[0]>0?1:0))%3],3,(i+u0)*.35+f*.33)}}}
  // Vertical LED blades and speaker stacks frame the portal.
  for(const s of [-1,1]){
    for(let i=0;i<(compact?2:4);i++){const x=s*(W/2+.25+i*.42),h=H*(.92-.13*i),b=screen(.16,h,3,.020,1.);b.position.set(x,h/2+.05,zb+.42+i*.42);b.material.uniforms.uSize.value.x=.16+i*.011;g.add(b);k.box([x,h/2+.05,zb+.36+i*.42],[.22,h+.10,.08],0x10121a,0)}
    const sx=s*(compact?2.55:2.95),sz=.30;
    for(let i=0;i<2;i++){const y=.36+i*.72;k.box([sx,y,sz],[1.12,.70,.78],0x14161e,0);k.box([sx,y,sz+.392],[1.04,.62,.012],0x323846,2);for(const e of [-1,1]){k.cyl([sx+e*.255,y,sz+.386],.235,.02,0x07080b,0,[Math.PI/2,0,0]);k.cyl([sx+e*.255,y,sz+.397],.085,.02,0x59616f,1,[Math.PI/2,0,0])}k.box([sx,y+.352,sz],[1.13,.012,.79],0x8d97aa,1)}
    k.box([sx,1.46,sz+.398],[1.04,.014,.010],PAL[s<0?0:1],3,[0,0,0],.2);
    // Curved line array: each cabinet hinged a little more than the one above it.
    let y=H*.93,z=.55,t=.02;for(let i=0;i<(compact?5:8);i++){k.at([s*(W/2-.55),y,z],[t,0,0],()=>{k.box([0,0,0],[.86,.235,.42],0x15171f,0);k.box([0,0,.213],[.80,.205,.010],0x3a4150,2);k.box([0,0,.221],[.10,.205,.008],0x8d97aa,1);for(const e of [-1,1])k.box([e*.44,0,.02],[.018,.16,.30],0x8d97aa,1)});t+=.018+i*.012;y-=.245*Math.cos(t);z-=.245*Math.sin(t)*.55}
    k.box([s*(W/2-.55),H*.93+.20,.50],[.92,.06,.50],0x8d97aa,1);for(const e of [-1,1])k.box([s*(W/2-.55)+e*.3,H*.93+.95,.50],[.018,1.5,.018],0x3a4150,1);
  }
  // Box truss with fixtures, over and behind the performer.
  const rig=[];for(const [ty,tz,n] of compact?[[H*.98,.2,7]]:[[H*1.02,.75,9],[H*.93,-1.5,7]]){const half=W/2-.3;for(const a of [-.15,.15])for(const b of [-.15,.15])k.box([0,ty+a,tz+b],[half*2,.035,.035],0x7c8698,1);const bays=Math.round(half*2/.42);for(let i=0;i<bays;i++){const x0=-half+i*half*2/bays,x1=x0+half*2/bays,u=i%2;for(const b of [-.15,.15])k.beam([x0,ty+(u?-.15:.15),tz+b],[x1,ty+(u?.15:-.15),tz+b],.018,.018,0x6b7486,1);k.beam([x0,ty-.15,tz+(u?-.15:.15)],[x1,ty-.15,tz+(u?.15:-.15)],.018,.018,0x6b7486,1)}
    for(let i=0;i<n;i++){const u=i/(n-1)*2-1;if(tz>0&&Math.abs(u)<.2)continue;rig.push({x:u*(half-.25),y:ty-.21,z:tz,u,c:[0,2,1][i%3],size:1.15})}}
  for(const s of [-1,1])for(let i=0;i<(compact?1:3);i++)rig.push({x:s*(1.95+i*.55),y:.24,z:-1.0-i*.35,u:s*(.35+i*.3),c:s<0?0:1,floor:true,size:1});
  k.build('ultra-stage');const heads=moving(g,rig);return {group:g,wall,heads,fixtures:rig.length};
}
/* The hall: leaning steel ribs with LED seams, slatted acoustic walls and a suspended prism ceiling.
 * Everything is two instanced draws, so the room costs less than the wall equalisers it replaces. */
function room(E,menu){
  const g=new THREE.Group(),k=kit(g),walls=E.g.children.filter(o=>o.name==='neon-sidewall'),half=Math.max(menu?11.5:19,...walls.map(w=>Math.abs(w.position.x))),z0=E.stage.position.z-(menu?6.5:23),len=menu?34:85,H=menu?13:27,n=menu?6:9,step=len/n,u=menu?.55:1;
  g.name='ultra-hall';g.visible=false;E.g.add(g);
  k.box([0,H*.5,z0],[half*2,H,.4],0x0a0b12,4);
  for(const s of [-1,1]){
    k.box([s*(half+.9*u),H/2-1,z0+len/2],[.3,H+2,len],0x0c0d15,4);
    for(let i=0;i<=n;i++){const z=z0+i*step,f=i/n,xf=s*half,xm=s*(half-.2*u),xt=s*(half-4.6*u);
      // Rib: upright to two thirds of the height, then leaning in to carry the ceiling.
      k.beam([xf,-1,z],[xm,H*.62,z],1.1*u,1.5*u,0x191b27,4);k.beam([xm,H*.61,z],[xt,H,z],1.1*u,1.4*u,0x191b27,4);k.box([s*(half-.10*u),H*.615,z],[1.5*u,.5*u,1.7*u],0x7c8698,1);
      const seg=menu?5:8;for(let j=0;j<seg;j++){const a=(j+.08)/seg,b=(j+.92)/seg;k.beam([xf+(xm-xf)*a-s*.58*u,H*.62*a,z+.55*u],[xf+(xm-xf)*b-s*.58*u,H*.62*b,z+.55*u],.10*u,.14*u,PAL[s<0?0:1],3,f*1.6+a*.5)}
      for(let j=0;j<4;j++){const a=(j+.08)/4,b=(j+.92)/4;k.beam([xm+(xt-xm)*a-s*.52*u,H*(.62+.38*a)-.25*u,z+.55*u],[xm+(xt-xm)*b-s*.52*u,H*(.62+.38*b)-.25*u,z+.55*u],.10*u,.14*u,PAL[2],3,f*1.6+.5+a*.4)}
      if(i===n)continue;
      // Slats of uneven depth between ribs, like a real acoustic diffuser.
      const m=menu?6:9;for(let j=0;j<m;j++){const d=.25+.5*((j*7+i*3)%5)/5;k.box([s*(half+.75*u-d*.5*u),H*.47,z+(j+1)*step/(m+1)],[d*u,H*.80,step/(m+1)*.46],j%3?0x151722:0x1d2030,4)}
      k.box([s*(half-.1*u),H*.905,z+step/2],[.05*u,.30*u,step*.9],0x9aa4b8,1);
      k.box([s*(half+.02*u),.35*u,z+step/2],[.08*u,.10*u,step*.84],PAL[s<0?0:1],3,[0,0,0],f*1.6);
    }}
  // Ceiling prisms: tilted hexagonal light frames marching from the stage over the crowd.
  const rows=menu?3:6;for(let i=0;i<rows;i++)for(const c of menu?[0]:[-1,0,1]){const R=(c?2.6:3.7)*u,x=c*half*.50,y=H-(c?3.0:2.2)*u-(menu?.5:0),z=z0+(i+1.1)*len/(rows+1);
    k.at([x,y,z],[.12,0,c*-.22],()=>{for(let e=0;e<6;e++){const a=e*Math.PI/3,b=a+Math.PI/3,p=(t,q)=>[Math.cos(t)*q,0,Math.sin(t)*q];k.beam(p(a,R),p(b,R),.22*u,.34*u,0x191b27,0);k.beam([Math.cos(a+.05)*R*.975,-.16*u,Math.sin(a+.05)*R*.975],[Math.cos(b-.05)*R*.975,-.16*u,Math.sin(b-.05)*R*.975],.08*u,.10*u,PAL[(i+(c?1:2))%3],3,i/rows*1.5+e/12)}
      for(const e of [1,3,5]){const a=e*Math.PI/3;k.box([Math.cos(a)*R,2.4*u,Math.sin(a)*R],[.04*u,4.8*u,.04*u],0x59616f,1)}})}
  for(const m of k.build('ultra-hall'))m.renderOrder=7;return g; // large surfaces after what covers them
}
/* Swaps the Detailed stage set for Prism while Ultra is active. Old objects are masked by layer, because the
 * Detailed code keeps driving their visibility; the score display, crowd, lanes and room stay untouched. */
const KEEP=['dj-score-display','lab-gallery-structure','lab-gallery-audience','lab-arena-haze','lab-concert-air'];
const RETIRED=['dj-rig','lab-model-dj','lab-original-dj-backlight','lab-stage-fan','lab-led-wall','lab-legacy-rear-truss','lab-arena-rig','lab-arena-beams','lab-arena-line-array','lab-arena-flares','lab-arena-pools','lab-arena-floor-wash','lab-curtain-drape','lab-curtain-sheen','lab-soft-beam','lab-stage-uplights','lab-adult-stage-accents','lab-practical-light-15','neon-menu-front-truss','lab-venue-02','lab-finish-04','lab-cinema-07','lab-arena-08','neon-lab-visuals','neon-sidewall','high-crowd-pool-rig','audience-overhead-truss','high-menu-back-panel','high-menu-stage-detail'];
/* Podium under the booth: performers match the crowd's scale while the deck keeps its height above the lane. */
const LIFT=(1.51-1.15)*GEAR.top;
function podium(parent,theme,K,rx,front){
  const g=new THREE.Group(),k=kit(g,theme),W=4.7,D=1.75,H=LIFT/K;g.name='ultra-podium';
  k.box([0,H/2,-D/2],[W,H,D],0x101218,0);k.box([0,H-.012,.004],[W,.030,.018],0x9aa4b8,1);k.box([0,.02,.004],[W,.04,.03],0x2a2e38,1);k.box([0,H*.5,.006],[W-.4,.012,.012],0x18d8ff,3);
  for(let i=0;i<=8;i++)k.box([-W/2+.2+i*(W-.4)/8,H*.5,.004],[.02,H*.7,.012],0x33363f,1);
  k.build('ultra-podium');g.scale.set(K,K,K*rx);g.position.z=front;parent.add(g);return g;
}
function mount(E,{menu=false}={}){
  const P=root.BBUltraPerformer,K=1.15,rx=Math.abs(E.stage.scale.x/E.stage.scale.z),perf=new THREE.Group(),set=new THREE.Group();
  const d=P.create('neon'),act=P.djAct(d,GEAR);perf.name='ultra-performance';perf.add(d.group);const desk=booth(perf);desk.sync(act.desk);
  // The booth front sits exactly behind the existing score display.
  perf.scale.set(K,K,K*rx);perf.position.set(0,E.stageFloorY+LIFT,1.70-.86*K*rx);const base=podium(E.performerStage,THEMES.neon,K,rx,1.70);base.position.y=E.stageFloorY;E.performerStage.add(perf);
  const k=menu?1.35:1.02;set.name='ultra-prism';set.scale.set(k,k,k*rx);set.position.set(0,E.stageFloorY,menu?-1.0:1.70-.98*k*rx);E.stage.add(set);const st=stage(set,{compact:false}),fog=menu?null:mist([[-3.35,.3,1.75],[-2.15,.3,1.95],[2.15,.3,1.95],[3.35,.3,1.75]],3.0);if(fog)set.add(fog.mesh);const fan=menu?null:lasers([3.05,1.62,.62]);if(fan)set.add(fan.mesh);
  const keep=new Set();E.g.traverse(o=>{if(KEEP.includes(o.name))o.traverse(c=>keep.add(c))});
  const old=E.g.getObjectByName('lab-model-dj'),hall=room(E,menu);
  let hidden=null,last=null;
  function retire(on){
    if(on&&!hidden){hidden=new Map();const hide=o=>o.traverse(c=>{if(!keep.has(c)&&!hidden.has(c)){hidden.set(c,c.layers.mask);c.layers.mask=0}});
      E.g.traverse(o=>{if(RETIRED.includes(o.name))hide(o)});hide(E.dj);
      for(const c of E.stage.children)if(c.isMesh)hide(c)}
    else if(!on&&hidden){for(const [o,m] of hidden)o.layers.mask=m;hidden=null}
  }
  return {dj:d,stage:st,set(on,level){perf.visible=base.visible=set.visible=hall.visible=on;retire(on);if(level)st.vol=level.vol},
    tick(ph,e,t,moving){if(hidden&&old)for(const c of old.children)if(!hidden.has(c)){hidden.set(c,c.layers.mask);c.layers.mask=0}
      const dt=last===null?0:Math.max(0,Math.min(.1,t-last));last=t;shared.uPhase.value=ph;shared.uLook.value=ph/32;shared.uTime.value=t%600;lively(e);shared.uBeat.value=moving?Math.exp(-((ph%1+1)%1)*3.4):.15;act.tick(ph,e,t,moving);desk.sync(act.desk);fog?.tick(moving);fan?.tick(moving);st.heads.tick(ph,dt,(st.vol??1)*(E.cameraShot===4?.62:1))}};
}
/* New performer and booth inside a venue that has not been rebuilt yet (Ibiza, Metal). */
const STAGE_LIGHT={ibiza:{key:0xffe0b8,fill:0x8fc8d0,rimL:0xffa860,rimR:0xffd090,sky:0x6a6064,ground:0x4a3226,glow:0xffa24a},metal:{key:0xf0e6dc,fill:0x8a98b8,rimL:0xff6a3a,rimR:0xdfe6ff,sky:0x3c3e46,ground:0x2c1a14,glow:0xff4a22}};
function mountBand(E,{menu=false,lead='singer'}={}){
  const K=1.15,rx=Math.abs(E.stage.scale.x/E.stage.scale.z),set=new THREE.Group(),front=menu?2.2:5.1,band=root.BBUltraBand.create({kit,screen,theme:THEMES.metal,light:STAGE_LIGHT.metal,lead});
  set.name='ultra-band-set';set.add(band.group);const smoke=lowSmoke(1.10,[-1.62,-1.05,-.62,-.24],5.3,.60);set.add(smoke.mesh);set.scale.set(K,K,K*rx);set.position.set(0,E.stageFloorY,front);E.performerStage.add(set);
  const score=E.g.getObjectByName('dj-score-display'),keep=new Set();score?.traverse(o=>keep.add(o));const scoreZ=score?.position.z,late=E.g.getObjectByName('lab-model-dj');let hidden=null;
  const hide=o=>o.traverse(c=>{if(!keep.has(c)&&!hidden.has(c)){hidden.set(c,c.layers.mask);c.layers.mask=0}});
  return {band,set(on){set.visible=on;if(on===!!hidden)return;
      if(on){hidden=new Map();E.g.traverse(o=>{if(['dj-bench','lab-model-dj','lab-original-dj-backlight','lab-metal-guitarist','lab-guitarist-riser','lab-stage-fan'].includes(o.name))hide(o)});hide(E.dj);if(score)score.position.z=front+.12}
      else{for(const [o,m] of hidden)o.layers.mask=m;hidden=null;if(score)score.position.z=scoreZ}},
    tick(ph,e,t,moving){if(hidden&&late)for(const c of late.children)if(!hidden.has(c)){hidden.set(c,c.layers.mask);c.layers.mask=0}
      shared.uPhase.value=ph;shared.uLook.value=ph/32;shared.uTime.value=t%600;lively(e);shared.uBeat.value=moving?Math.exp(-((ph%1+1)%1)*3.4):.15;band.players.singer.group.parent.visible=E.cameraShot!==5;band.tick(ph,e,t,moving)}}; // camera 5 looks out through the singer's eyes
}
/* Metal lets the player choose DJ or band. Each is built on first use; a missing download falls back to the other one. */
const BAND=['singer','guitarist','bassist','drummer'],LEADS=['singer','vocalist'],band=lead=>[lead==='vocalist'?lead:'singer',...BAND.slice(1)];
function mountMetal(E,{menu=false,act=()=>'band',lead=()=>'singer'}={}){
  const built={},has=id=>!!root.BBUltraPerformers?.[id],fronting=()=>[lead(),...LEADS].find(has),have=k=>k==='band'?BAND.slice(1).every(has)&&!!fronting()&&!!root.BBUltraBand:has('metal');let now=null,on=false;
  const pick=()=>{const w=act()==='dj'?'dj':'band',o=w==='dj'?'band':'dj';return have(w)?w:have(o)?o:null};
  return {get act(){return now},get current(){return built[now]},set(v){on=v;const k=v?pick():null;if(k==='band')built.band?.band.front(fronting());if(k===now)return;if(now)built[now].set(false);now=k;if(k){built[k] ||= k==='band'?mountBand(E,{menu,lead:fronting()}):mountPerformer(E,{menu});built[k].set(true)}},
    tick(ph,e,t,moving){if(on&&now)built[now].tick(ph,e,t,moving)}};
}
function mountPerformer(E,{menu=false}={}){
  const P=root.BBUltraPerformer,K=1.15,rx=Math.abs(E.stage.scale.x/E.stage.scale.z),perf=new THREE.Group(),d=P.create(E.style,STAGE_LIGHT[E.style],{hideBelow:.74}),act=P.djAct(d,GEAR),front=menu?1.70:2.95,look=E.style==='ibiza'?THEMES.cala:THEMES[E.style];
  perf.name='ultra-performance';perf.add(d.group);const desk=booth(perf,look);desk.sync(act.desk);perf.scale.set(K,K,K*rx);perf.position.set(0,E.stageFloorY+LIFT,front-.86*K*rx);const base=podium(E.performerStage,look,K,rx,front);base.position.y=E.stageFloorY;E.performerStage.add(perf);
  // Ibiza: hand drums beside the DJ. Without the file (an interrupted download) the DJ plays alone.
  const beside=!menu&&E.style==='ibiza'&&root.BBUltraPerformers?.percussion&&root.BBUltraBand?.percussion?root.BBUltraBand.percussion({kit,theme:look,light:STAGE_LIGHT.ibiza}):null;if(beside){beside.group.position.set(2.86,0,.16);beside.group.rotation.y=-.26;perf.add(beside.group);
    // Her own round riser, as high as the DJ's podium, with a lit edge.
    const h=LIFT/K,k=kit(beside.group,look);k.cyl([-.02,-h/2,.20],.86,h,0x8c7a66,0);k.cyl([-.02,-.012,.20],.875,.024,0xb3a48c,0);k.cyl([-.02,-h*.45,.20],.866,.014,PAL[0],3);k.build('ultra-percussion-riser')}
  const score=E.g.getObjectByName('dj-score-display'),keep=new Set();score?.traverse(o=>keep.add(o));const scoreZ=score?.position.z,old=E.g.getObjectByName('lab-model-dj'),moved=[];
  let hidden=null;
  const hide=o=>o.traverse(c=>{if(!keep.has(c)&&!hidden.has(c)){hidden.set(c,c.layers.mask);c.layers.mask=0}});
  // The guitarist steps aside for the wider booth and returns to the old mark in Detailed.
  const players=['lab-metal-guitarist','lab-guitarist-riser'].map(n=>E.g.getObjectByName(n)).filter(Boolean);
  return {dj:d,beside,set(on){perf.visible=base.visible=on;if(on===!!hidden)return;
      if(on){hidden=new Map();E.g.traverse(o=>{if(['dj-bench','lab-model-dj','lab-original-dj-backlight'].includes(o.name))hide(o)});hide(E.dj);if(score)score.position.z=front+.10;for(const p of players){moved.push([p,p.position.x]);p.position.x+=.75}}
      else{for(const [o,m] of hidden)o.layers.mask=m;hidden=null;if(score)score.position.z=scoreZ;for(const [p,x] of moved.splice(0))p.position.x=x}},
    tick(ph,e,t,moving){if(hidden&&old)for(const c of old.children)if(!hidden.has(c)){hidden.set(c,c.layers.mask);c.layers.mask=0}
      shared.uPhase.value=ph;shared.uLook.value=ph/32;shared.uTime.value=t%600;lively(e);shared.uBeat.value=moving?Math.exp(-((ph%1+1)%1)*3.4):.15;act.tick(ph,e,t,moving);desk.sync(act.desk);beside?.tick(ph,e,t,moving)}};
}
return {song,rig,listen,follow,cue,mist,lasers,FAN,lowSmoke,BANDS,booth,stage,moving,mount,mountPerformer,mountMetal,kit,screen,THEMES,STAGE_LIGHT,BAND,LEADS,band,GEAR,shared,tick(ph,e,t,moving){shared.uPhase.value=ph;shared.uLook.value=ph/32;shared.uTime.value=t%600;shared.uEnergy.value=e;shared.uBeat.value=moving?Math.exp(-((ph%1+1)%1)*3.4):.15}};
});
