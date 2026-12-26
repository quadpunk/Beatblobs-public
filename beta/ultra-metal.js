/* MIDI-Beat Ultra: the Foundry, the Metal venue. A disused ironworks: brick piers and riveted columns, a gantry crane under a steel roof,
 * a furnace that breathes behind the drummer, two streams of melt, flame jets and a concrete floor. The poster walls (ultra-sides.js)
 * hang between the piers. Original design, visual only; built on first use, the older hall is masked and comes back untouched. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltraMetal=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
const THREE=root.THREE,I=root.BBUltraIbiza;if(!THREE||!I?.flames)return {};
const RETIRED=['neon-hall-floor','metal-backdrop','metal-scenery','metal-wall-decor','metal-highway-props','high-crowd-pool-rig','lab-metal-finish-12','lab-arena-08','lab-arena-rig','lab-arena-beams','dj-rig','lab-stage-fan','lab-practical-light-15','lab-metal-guitarist','lab-guitarist-riser','high-menu-stage-detail','adult-ceiling-haze'];
const KEEP=['dj-score-display','ultra-performance','ultra-podium','ultra-band-set','ultra-graffiti','ultra-graffiti-side'];
const NOISE='float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}';
/* Everything in the hall is lit by the same few sources: torches on the walls every nine units, furnace and melt at the stage, and a
 * little cold light through the roof. uA: stage z, first torch z, torch height, unit. */
const HALL=`uniform vec4 uA;uniform float uWall;
  vec3 hall(vec3 P,vec3 N,float beat){float u=uA.w,pit=9.*u,k=clamp(floor((P.z-uA.y)/9.+.5),0.,5.),s=sign(P.x);vec3 T=vec3(s*(uWall-1.2*u),uA.z,uA.y+k*9.)-P;float d=length(T)/u;
    vec3 l=vec3(.20,.21,.265)*(.75+.4*N.y)+vec3(.20,.24,.34)*max(0.,N.y)*.45;
    l+=vec3(1.25,.74,.40)*max(0.,dot(N,normalize(T))*.7+.3)*(5.4/(1.+d*d*.34))*(.93+.07*sin(uTime*7.4+k*2.7+s));
    vec3 F=vec3(0.,6.5*u,uA.x-3.*u)-P;float f=length(F)/u;l+=vec3(1.15,.36,.12)*max(0.,dot(N,normalize(F))*.8+.2)*(34./(26.+f*f*.30))*(.75+.45*beat);
    // White key light from the bar over the band
    l+=vec3(.80,.80,.86)*max(0.,dot(N,normalize(vec3(-P.x*.4,9.*u,uA.x+9.*u-P.z))))*exp(-pow((P.z-uA.x+1.*u)/(5.*u),2.))*.55;return l;}`;
function iron(at){const s=root.BBUltraNeon.shared;return new THREE.ShaderMaterial({name:'ultra-foundry',toneMapped:false,extensions:{derivatives:true},uniforms:{uBeat:s.uBeat,uEnergy:s.uEnergy,uTime:s.uTime,uPhase:s.uPhase,...at},
  vertexShader:`attribute vec2 aKind;varying vec3 vN,vP,vC,vL,vS,vO;varying vec2 vK;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vP=w.xyz;vC=instanceColor;vK=aKind;vL=position;vO=normal;vS=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz));vN=normalize(mat3(m)*(normal/max(vS*vS,vec3(1e-6))));gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 vN,vP,vC,vL,vS,vO;varying vec2 vK;uniform float uBeat,uEnergy,uTime,uPhase;${NOISE}${HALL}
  void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);float beat=uBeat*uEnergy,u=uA.w;
    if(vK.x>2.5&&vK.x<3.5){gl_FragColor=vec4(vC*(.75+.6*beat),1.);return;}
    // Face coordinates in hall units, so bricks and stripes keep their size on every part.
    vec2 q=(abs(vO.y)>.6?vL.xz*vS.xz:abs(vO.x)>.6?vL.zy*vS.zy:vL.xy*vS.xy)/u;vec3 a=vC;float gloss=.25;
    if(vK.x>4.5&&vK.x<5.5){float row=floor(q.y/.34);vec2 b=vec2(q.x/.95+.5*mod(row,2.),q.y/.34),id=vec2(floor(b.x),row),e=abs(fract(b)-.5);float fw=fwidth(b.y),j=1.-smoothstep(.40,.46,max(e.x+.06,e.y))*(1.-smoothstep(.5,1.3,fw));
      a=mix(vec3(.20,.18,.165),mix(vec3(.30,.115,.075),vec3(.40,.19,.12),h1(id+vP.z*0.)),j);a*=.70+.45*ns(q*.8);a=mix(a,vec3(.045),smoothstep(.55,.95,ns(q*vec2(.35,.12)+7.))*.7);gloss=.05;}
    else if(vK.x>1.5&&vK.x<2.5){vec2 w=q*9.;float fw=max(fwidth(w.x),fwidth(w.y)),weave=mix(.75+.25*sin(w.x*6.28)*sin(w.y*6.28),.8,smoothstep(.3,1.,fw));vec2 b=fract(vL.xy+.5)*2.,o=(fract(b)-.5);float r=length(o);a=vC*weave;a*=1.-.50*smoothstep(.43,.40,r);a+=vec3(.05,.052,.058)*smoothstep(.030,.012,abs(r-.415));a+=vec3(.07)*smoothstep(.12,.05,r);gloss=.03;}
    else if(vK.x>5.5){float st=fract((q.x+q.y)*.55);a=mix(vec3(.62,.41,.05),vec3(.03),smoothstep(.48,.52,st));a*=.6+.5*ns(q*2.);}
    else{float rust=smoothstep(.45,.80,ns(q*vec2(.7,.5)+vP.z*.1)*.6+ns(q*3.1)*.4);a=mix(a,vec3(.23,.095,.04),rust*(vK.x>.5?.35:.62));gloss=mix(.45,.08,rust);
      // Rivets along the edges of larger plates
      vec2 h=(abs(vO.y)>.6?vS.xz:abs(vO.x)>.6?vS.zy:vS.xy)/u*.5,g=h-abs(q);float m=min(g.x,g.y);if(min(h.x,h.y)>.28&&vK.x<.5){float along=g.x<g.y?q.y:q.x;vec2 c=vec2((fract(along/.75)-.5)*.75,m-.13);float r=length(c);a*=1.-.35*smoothstep(.10,.05,r);a+=vec3(.12)*smoothstep(.055,.03,length(c-vec2(-.015,.02)));}}
    vec3 l=hall(vP,N,beat),c=a*l;vec3 F=normalize(vec3(0.,6.5*u,uA.x-3.*u)-vP),H=normalize(F+V);c+=gloss*vec3(1.,.42,.18)*pow(max(0.,dot(N,H)),22.)*(.35+.4*beat);
    vec3 e=(.5-abs(vL))*vS/u+abs(vO)*9.;float ed=min(e.x,min(e.y,e.z));c+=(1.-smoothstep(0.,.02+fwidth(ed),ed))*a*l*.9;gl_FragColor=vec4(c,1.);}`})}
/* Cast concrete: joints, cracks, old paint, damp patches that mirror the furnace, and a steel grating down the aisle. */
function floorPlane(y,at,u,near,far,ground=null){
  // Falls toward the stage exactly as the ground the audience stands on.
  const g=new THREE.PlaneGeometry(90*u,near-far,1,ground?48:1).rotateX(-Math.PI/2);if(ground){const P=g.attributes.position;for(let i=0;i<P.count;i++)P.setY(i,ground(P.getZ(i)+(near+far)/2)-y);P.needsUpdate=true}
  const s=root.BBUltraNeon.shared,m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra-concrete',toneMapped:false,extensions:{derivatives:true},uniforms:{uBeat:s.uBeat,uEnergy:s.uEnergy,uTime:s.uTime,...at},
    vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 vP;uniform float uBeat,uEnergy,uTime;${NOISE}${HALL}
    void main(){float u=uA.w,beat=uBeat*uEnergy;vec2 p=vP.xz/u;vec3 V=normalize(cameraPosition-vP);float d=length(cameraPosition-vP)/u,far=1.-smoothstep(16.,55.,d);
      float big=ns(p*.23),mid=ns(p*1.1),fine=ns(p*6.);vec3 a=vec3(.155,.150,.148)*(.62+.45*big+.22*mid+.16*fine*far);
      vec2 j=abs(fract(p/6.)-.5)*6.;a*=1.-.55*smoothstep(2.94,2.98,max(j.x,j.y))*far;float cr=abs(ns(p*.62+ns(p*2.)*.35)-.5);a*=1.-.5*(1.-smoothstep(.002,.014,cr))*far*step(.45,big);
      float line=smoothstep(.16,.13,abs(abs(p.x)-6.6));a=mix(a,vec3(.46,.31,.05),line*smoothstep(.35,.6,mid*.6+fine*.4)*.7);
      float damp=smoothstep(.56,.70,ns(p*.17+3.)*.7+mid*.3);a*=1.-.5*damp;vec3 c=a*hall(vP,vec3(0.,1.,0.),beat)*1.5;
      // Mirror of furnace and melt in the damp patches and the polished walk
      vec3 R=reflect(-V,normalize(vec3((mid-.5)*.05,1.,(fine-.5)*.05)));float t=(uA.x-3.2*u-vP.z)/min(-.001,R.z);vec3 hit=(vP+R*t)/u;float y0=vP.y/u;
      float fire=exp(-pow((length(vec2(hit.x,hit.y-6.5))-2.5)/2.6,2.))*.8+exp(-pow((abs(hit.x)-13.6)/.55,2.))*step(hit.y,11.)*1.2,fr=.06+.94*pow(1.-max(0.,V.y),5.);
      c+=vec3(1.3,.42,.12)*fire*fr*(.18+.9*damp)*(.6+.5*beat);
      float walk=1.-smoothstep(3.3,3.36,abs(p.x));if(walk>0.){vec2 g=p*vec2(2.6,1.3),e=abs(fract(g)-.5);float fw=max(fwidth(g.x),fwidth(g.y)),bar=mix(smoothstep(.34,.40,max(e.x,e.y)),.45,smoothstep(.35,1.,fw));
        vec3 under=vec3(1.1,.30,.07)*(.10+.16*ns(vec2(p.x*.8,p.y*.45-uTime*.5)))*(.6+.7*beat);c=mix(c,mix(under,vec3(.11,.105,.10)*hall(vP,vec3(0.,1.,0.),beat)*2.,bar),walk);}
      c*=mix(1.,.38,smoothstep(12.,46.,(vP.z-uA.x)/u));gl_FragColor=vec4(c,1.);}`}));
  m.position.set(0,y,(near+far)/2);m.name='ultra-concrete';m.renderOrder=8;m.frustumCulled=false;return m;
}
/* The furnace mouth: melt behind slowly turning blades. It swells with the kick and glows low when the music rests. */
function furnace(R){const s=root.BBUltraNeon.shared;const m=new THREE.Mesh(new THREE.CircleGeometry(R,48),new THREE.ShaderMaterial({name:'ultra-furnace',toneMapped:false,extensions:{derivatives:true},uniforms:{uBeat:s.uBeat,uEnergy:s.uEnergy,uTime:s.uTime,uPhase:s.uPhase},
  vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vU;uniform float uBeat,uEnergy,uTime,uPhase;${NOISE}
  void main(){float r=length(vU),a=atan(vU.y,vU.x),beat=uBeat*(.35+.65*uEnergy);vec2 q=vU*3.2;float n=ns(q+vec2(0.,-uTime*.55)+ns(q*1.7+uTime*.2)*1.3)*.62+ns(q*3.1-vec2(uTime*.3,uTime*1.1))*.38;
    float heat=n*(1.10-.40*r)*(.82+.45*beat);vec3 c=mix(vec3(.055,.008,.003),vec3(.80,.13,.025),smoothstep(.10,.36,heat));c=mix(c,vec3(1.5,.66,.15),smoothstep(.32,.62,heat));
    // Behind the drummer it stays a little dimmer
    c*=.80+.35*r;
    // Seven blades and a hub in front of the glow
    float b=abs(fract((a+uPhase*.06+r*.55)/6.2832*7.)-.5),w=fwidth(b)*1.2+.002,blade=smoothstep(.20-w,.20+w,b);b=mix(1.,.10,blade);if(r<.24)b=.06;float ring=smoothstep(.030,.018,abs(r-.62))+smoothstep(.030,.018,abs(r-.25));c*=b*(1.-.92*clamp(ring,0.,1.));
    c+=vec3(.75,.17,.04)*exp(-abs(r-.25)*18.)*.35*(.5+beat);gl_FragColor=vec4(c*smoothstep(1.,.93,r)*.92,1.);}`}));m.name='ultra-furnace';return m}
/* Falling melt with a hot core, and the spray where it lands. */
function melt(list,h,w){const s=root.BBUltraNeon.shared,g=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);g.setAttribute('aPos',new THREE.InstancedBufferAttribute(new Float32Array(list.flat()),3));g.instanceCount=list.length;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra-melt',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{uBeat:s.uBeat,uEnergy:s.uEnergy,uTime:s.uTime,uH:{value:h},uW:{value:w}},
    vertexShader:'attribute vec3 aPos;uniform float uH,uW;varying vec2 vUv;varying float vI;void main(){vUv=uv;vI=aPos.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(aPos+vec3(position.x*uW,(position.y-.5)*uH,0.),1.);}',
    fragmentShader:`varying vec2 vUv;varying float vI;uniform float uBeat,uEnergy,uTime;${NOISE}
    void main(){float x=(vUv.x-.5)*2.,y=vUv.y,t=uTime*1.5;float wob=(ns(vec2(y*5.+t*2.,vI))-.5)*.10,w=.10+.035*(1.-y)+.03*ns(vec2(y*9.+t*5.,vI+4.)),d=abs(x+wob*(1.-y))/w,core=1.-smoothstep(.2,1.,d);
      vec3 c=mix(vec3(1.,.24,.03),vec3(1.5,.95,.40),core)*(1.-smoothstep(.7,1.25,d))*(.8+.35*ns(vec2(x*6.,y*8.+t*5.)));c+=vec3(1.,.26,.05)*exp(-abs(x)*5.)*.26*(.8+.4*uBeat*uEnergy);
      float foot=exp(-length(vec2(x*1.1,y*7.))*2.);c+=vec3(1.1,.42,.10)*foot*(.7+.5*uBeat*uEnergy);gl_FragColor=vec4(c*smoothstep(1.,.985,y)*smoothstep(1.,.8,abs(x)),1.);}`}));m.name='ultra-melt';m.frustumCulled=false;return m}
/* Sparks: each point runs its own short flight in the vertex shader, nothing is uploaded. */
function sparks(src,n,size){const s=root.BBUltraNeon.shared,p=new Float32Array(n*3),a=new Float32Array(n*4);let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const o=src[i%src.length];p.set(o,i*3);a.set([rnd(),rnd()*2-1,rnd(),rnd()*2-1],i*4)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aS',new THREE.BufferAttribute(a,4));const m=new THREE.Points(g,new THREE.ShaderMaterial({name:'ultra-sparks',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{uTime:s.uTime,uEnergy:s.uEnergy,uSize:{value:size},uPx:{value:600}},
    vertexShader:`attribute vec4 aS;uniform float uTime,uSize,uEnergy,uPx;varying float vH;void main(){float T=.8+aS.x*1.1,t=mod(uTime+aS.z*9.,T)/T,sec=t*T;vec3 q=position+vec3(aS.y*3.4*sec,(3.6+aS.x*4.8)*sec-6.*sec*sec,abs(aS.w)*2.8*sec)*uSize;q.y=max(q.y,position.y-.1);vH=(1.-t)*step(aS.x,.45+.55*uEnergy);vec4 v=modelViewMatrix*vec4(q,1.);gl_PointSize=clamp(uPx*uSize*.085/-v.z,1.,5.)*(.5+.5*vH);gl_Position=projectionMatrix*v;}`,
    fragmentShader:'varying float vH;void main(){float d=length(gl_PointCoord-.5);if(d>.5||vH<=0.)discard;gl_FragColor=vec4(mix(vec3(1.,.22,.03),vec3(1.6,1.,.45),vH)*vH*(1.-d*1.6),1.);}'}));m.name='ultra-sparks';m.frustumCulled=false;return m}
/* Gas jets at the stage corners: two beats of fire at the start of every sixteen, only when the music is strong. */
function jets(list,h){const s=root.BBUltraNeon.shared,g=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);g.setAttribute('aPos',new THREE.InstancedBufferAttribute(new Float32Array(list.flat()),3));g.instanceCount=list.length;const fire={value:0},high={value:h};
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra-jet',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{uTime:s.uTime,uFire:fire,uH:high},
    vertexShader:'attribute vec3 aPos;uniform float uH,uFire;varying vec2 vUv;varying float vI;void main(){vUv=uv;vI=aPos.x;vec4 v=modelViewMatrix*vec4(aPos,1.);v.xy+=vec2(position.x*uH*.42,(position.y+.5)*uH*(.25+.75*uFire));gl_Position=projectionMatrix*v;}',
    fragmentShader:`varying vec2 vUv;varying float vI;uniform float uTime,uFire;${NOISE}
    void main(){vec2 p=vec2(vUv.x-.5,vUv.y);float t=uTime*5.;p.x+=(ns(vec2(p.x*4.+vI,p.y*3.-t))-.5)*.42*p.y+(ns(vec2(p.x*9.,p.y*8.-t*1.6))-.5)*.16*p.y;float w=.035+.24*p.y*(1.-p.y*.55),d=abs(p.x)/w,f=(1.-smoothstep(.3,1.,d))*(1.-smoothstep(.62,.98,p.y+(ns(vec2(p.x*7.,p.y*5.-t))-.5)*.3));
      gl_FragColor=vec4(mix(vec3(1.,.20,.02),vec3(1.5,.82,.28),(1.-smoothstep(0.,.8,d+p.y*.7)))*f*(1.5+.9*(1.-smoothstep(0.,.45,d)))*uFire,1.);}`}));m.name='ultra-jet';m.frustumCulled=false;return {mesh:m,fire,set drop(on){high.value=h*(on?1.7:1)}}}
/* Warm white audience lamps, four to a frame, as at a real rock concert. Filament light: it swells, then cools from white to ember. One draw. */
function blinders(list,size){const g=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(2,2);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('aPos',new THREE.InstancedBufferAttribute(new Float32Array(list.flat()),3));g.instanceCount=list.length;const level={value:0};
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra-blinder',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{uOn:level,uS:{value:size}},
    vertexShader:'attribute vec3 aPos;uniform float uS;varying vec2 vC;void main(){vC=position.xy;vec4 v=modelViewMatrix*vec4(aPos,1.);v.xy+=position.xy*uS*3.4;gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying vec2 vC;uniform float uOn;void main(){float r=length(vC)*3.4,bulb=1.-smoothstep(.62,.92,r),halo=max(0.,1.-r/3.4);vec3 warm=mix(vec3(1.,.30,.06),vec3(1.,.80,.52),smoothstep(.05,.75,uOn));gl_FragColor=vec4(warm*(bulb*(.05+1.7*uOn)+halo*halo*halo*.90*uOn),1.);}'}));
  m.name='ultra-blinder';m.frustumCulled=false;m.renderOrder=3;return {mesh:m,level}}
/* How bright are they? On a drop, and on the first beat of every fourth bar in strong music: never more than one swell in four beats, and none for players who asked for less motion. */
function blinderLevel(ph,e,s){if(s?.since<2.4&&e>.2)return Math.min(1,s.since*6)*Math.exp(-Math.max(0,s.since-.35)*1.5);if(s?.quiet||s?.build>0||s?.next<6||e<.6)return 0;const b=((ph%16)+16)%16;return b>3.5?0:Math.min(1,b*7)*Math.exp(-Math.max(0,b-.2)*1.6)*.62*Math.min(1,(e-.6)/.2)}
function build(E,menu){
  const N=root.BBUltraNeon,parts=[],g=new THREE.Group(),u=menu?.52:1,dz=menu?-6.1:-49,hall=0,floor=menu?0:E.groundAt?.(-49)??-1.27,back=menu?-10.6:-53.0,walls=[];g.name='ultra-foundry';E.g.traverse(o=>{if(o.name==='neon-sidewall')walls.push(o)});
  const plaqueY=menu?4.7:6.25,at={uA:{value:new THREE.Vector4(dz,dz-.85,plaqueY-.1,u)},uWall:{value:menu?11.5:19}},mat=iron(at),theme={led:[0xff5a24,0xffffff,0xffa040,0xffb060],paint:c=>c},steel=0x2b2d31,bare=0x54575c,dark=0x17181b;
  const top=(menu?8.6:13.2),n=menu?5:7,add=(p,o)=>{p.add(o);parts.push(o);return o};
  for(const w of walls){const s=Math.sign(w.position.x)||1,side=new THREE.Group(),k=N.kit(side,theme),x=v=>-s*(.5+v*u);side.name='ultra-foundry-side';
    for(let i=0;i<=n;i++){const z=dz+.5+(i-1)*9*(menu?.86:1)+(menu?1.2:0);
      // Brick pier with stone cap, and a riveted column with flanges that carries the crane rail
      k.box([x(.45),hall+top*.36,z],[1.5*u,top*.72,1.9*u],0xffffff,5);k.box([x(.50),hall+top*.735,z],[1.75*u,.42*u,2.2*u],0x4b4640,0);k.box([x(.50),hall+.45*u+floor/2,z],[1.8*u,.9*u-floor,2.25*u],0x3a3632,0);
      k.box([x(.55),hall+top*.87,z],[.30*u,top*.26,1.1*u],steel,0);for(const e of [-1,1])k.box([x(.55),hall+top*.87,z+e*.55*u],[1.0*u,top*.26,.12*u],steel,0);
      k.beam([x(.9),hall+top*.80,z],[x(3.0),hall+top*.985,z],.26*u,.30*u,steel,0);
      if(i<n){// Warning lamp between the piers, high up
        k.box([x(.42),hall+top*.80,z+4.4*u],[.5*u,.22*u,1.5*u],dark,0);k.box([x(.44),hall+top*.80-.13*u,z+4.4*u],[.36*u,.05*u,1.2*u],0xffa040,3)}}
    k.box([x(1.25),hall+top*1.005,dz+26*u],[.55*u,.75*u,78*u],steel,0);k.box([x(1.25),hall+top*1.005+.46*u,dz+26*u],[.24*u,.18*u,78*u],bare,1);k.box([x(.16),hall+1.05*u,dz+26*u],[.20*u,.30*u,78*u],0xffffff,6);
    // Wall pieces in forged steel where the old ones hung: ring stars, axes made of guitars, torches
    const fl=[];for(let i=0;i<(menu?5:6);i++){const z0=dz-4+i*9,first=!i,z=first?back+(menu?1.60:1.35):z0,y=plaqueY,X=x(first&&!menu?1.62:.62);
      // The one beside the stage stands out on brackets: otherwise the rear wall cuts one side of it and the brick pier hides the other.
      if(first&&!menu)for(const e of [-1,1])for(const o of [-1,1])k.beam([x(.05),y+o*.95,z+e*.90],[X,y+o*.95,z+e*.90],.09,.09,steel,0);
      if(i%2===0){const R=1.35*(menu?.8:1),P=[];for(let j=0;j<20;j++){const a=j*Math.PI/10,b=a+Math.PI/10+.02;k.beam([X,y+Math.sin(a)*R,z+Math.cos(a)*R],[X,y+Math.sin(b)*R,z+Math.cos(b)*R],.16,.12,0x8d9094,1)}for(let j=0;j<5;j++){const a=Math.PI/2+j*Math.PI*.4;P.push([X,y+Math.sin(a)*R*.95,z+Math.cos(a)*R*.95])}for(let j=0;j<5;j++)k.beam(P[j],P[(j+2)%5],.12,.09,0xa4a7ab,1)}
      else for(const e of [-1,1]){const c=Math.cos(.62),q=Math.sin(.62)*e,p=(l,o)=>[X+(e>0?-s*.10:0),y+l*c-o*q,z+l*q+o*c],f=menu?.8:1;k.beam(p(-1.35*f,0),p(1.45*f,0),.09,.13,0x6b4526,0);k.beam(p(1.40*f,0),p(1.78*f,.10*f),.10,.26,0x15161a,0);for(const o of [-1,1]){k.beam(p(-.35*f,.10*o*f),p(-1.65*f,.62*o*f),.13,.34*f,e>0?0x7c1a14:0x1c1e24,0)}for(const o of [-.55,-.85])k.beam(p(o*f,-.17*f),p(o*f,.17*f),.17,.07,0xb7babf,1)}
      const tz=z0+3.15,ty=y-.65;k.beam([x(.05),ty-.75,tz],[x(.95),ty-.10,tz],.13,.13,dark,0);k.cyl([x(.95),ty,tz],.24*(menu?.75:1),.42*(menu?.75:1),bare,1);k.box([x(.08),ty-.72,tz],[.10,.75,.42],dark,0);fl.push([x(.95),ty+.18,tz])}
    k.build('ultra-foundry-side',{round:12,ball:[7,5],material:mat});side.add(I.flames(fl,menu?.95:1.35));add(w,side)}
  const k=N.kit(g,theme),H=hall+top*1.10;
  // Roof: trussed girders with purlins; the crane bridge hangs over the crowd with its hook.
  const span=27*u;for(let i=0;i<=n;i++){const z=dz+3+(i-.5)*9*u*(menu?1.6:1);k.box([0,H+2.5*u,z],[span*2,.32*u,.42*u],steel,0);k.box([0,H+.9*u,z],[span*2,.26*u,.36*u],steel,0);const b=18;for(let j=0;j<b;j++){const a=-span+j*span*2/b,c=a+span*2/b,o=j%2;k.beam([a,H+(o?2.4:1.)*u,z],[c,H+(o?1.:2.4)*u,z],.16*u,.16*u,steel,0)}}
  for(let i=-6;i<=6;i++)k.box([i*4.3*u,H+2.8*u,dz+26*u],[.20*u,.22*u,80*u],dark,0);
  {const z=dz+(menu?8:19),y=hall+top*1.05;for(const e of [-1,1]){k.box([0,y+.55*u,z+e*1.1*u],[span*1.55,1.15*u,.34*u],0xffffff,6);k.box([0,y+1.2*u,z+e*1.1*u],[span*1.55,.14*u,.75*u],steel,0)}k.box([5.4*u,y+1.5*u,z],[2.8*u,1.0*u,2.9*u],0x8a5a10,0);for(const e of [-.35,.35])k.box([(5.4+e)*u,y-.6*u,z],[.05*u,3.3*u,.05*u],bare,1);k.box([5.4*u,y-2.4*u,z],[.95*u,.75*u,.55*u],0x8a5a10,0);for(let j=0;j<7;j++){const a=-.3+j*.62,b=a+.64,R=.42*u;k.beam([5.4*u+Math.sin(a)*R,y-3.15*u-Math.cos(a)*R,z],[5.4*u+Math.sin(b)*R,y-3.15*u-Math.cos(b)*R,z],.16*u,.16*u,bare,1)}}
  // Rear wall in brick, seen beside and above the posters
  k.box([0,floor+15*u,back-1.0*u],[span*2,34*u,.6*u],0xffffff,5);
  // Furnace front behind the stage: plated ring with bolts, pipes, hoppers, and ladles that pour.
  const fy=menu?6.4:6.5,R=menu?2.7:5.1,rz=back+.25;const f=furnace(R);f.position.set(0,fy,rz);g.add(f);
  for(let j=0;j<28;j++){const a=j*Math.PI/14,b=a+Math.PI/14+.015,q=(t,r)=>[Math.cos(t)*r,fy+Math.sin(t)*r,rz+.16*u];k.beam(q(a,R*1.07),q(b,R*1.07),.50*u,R*.17,j%2?steel:0x33353a,0);k.cyl([Math.cos(a)*R*1.07,fy+Math.sin(a)*R*1.07,rz+.44*u],.12*u,.12*u,bare,1,[Math.PI/2,0,0])}
  for(const s of [-1,1]){for(const [x,r] of [[7.3,.55],[8.7,.34]]){k.cyl([s*x*u*(menu?1:1),floor+top*.5,rz-.1],r*u,top*1.4,x>8?0x3a2a22:steel,0);for(let j=0;j<5;j++)k.cyl([s*x*u,floor+1.5*u+j*top*.27,rz-.1],r*1.22*u,.26*u,bare,1)}
    k.beam([s*7.3*u,fy+R*1.2,rz],[s*2.2*u,fy+R*1.45,rz],.75*u,.75*u,steel,0);
    const lx=s*13.6*u,ly=floor+(menu?6.3:11.6);for(let j=0;j<10;j++){const a=j*Math.PI/5;k.box([lx+Math.cos(a)*1.25*u,ly+.9*u,rz+.4*u+Math.sin(a)*.75*u],[.86*u,2.0*u,.26*u],0x34302e,0,[0,-a+Math.PI/2,0])}k.box([lx,ly+.35*u,rz+1.25*u],[.75*u,.35*u,.95*u],0x3a3532,0);k.box([lx,ly+1.95*u,rz+.4*u],[3.0*u,.22*u,1.9*u],steel,0);for(const e of [-1,1])k.box([lx+e*1.5*u,ly+3.2*u,rz+.4*u],[.16*u,3.4*u,.16*u],bare,1);
    k.box([lx,floor+.35*u,rz+1.4*u],[3.4*u,.7*u,1.9*u],steel,0);k.box([lx,floor+.74*u,rz+1.4*u],[2.9*u,.06*u,1.4*u],0xff7a24,3);
    // Jet nozzles
    k.box([s*12.4*u,floor+.45*u,dz+5.2*u],[.8*u,.9*u,.8*u],dark,0);k.cyl([s*12.4*u,floor+1.0*u,dz+5.2*u],.16*u,.35*u,bare,1);k.box([s*12.4*u,floor+.12*u,dz+5.2*u],[1.5*u,.24*u,1.5*u],0xffffff,6)}
  // Amplifier wall: two stacks of head and two cabinets a side, with worn corners and a lit panel; no maker's name.
  for(const s of [-1,1])for(let c=0;c<2;c++){const X=s*(7.5+c*3.15)*u,Z=back+(2.0-.25*c)*u,b0=floor+1.5*u;k.box([X,floor+.75*u,Z],[3.05*u,1.5*u,1.7*u],0x26282c,0);
    for(let r=0;r<2;r++){const y=b0+(1.47+r*2.98)*u;k.box([X,y,Z],[2.90*u,2.90*u,1.35*u],0x141416,1);k.box([X,y,Z+.69*u],[2.62*u,2.62*u,.05*u],0x3d3b39,2);for(const a of [-1,1])for(const e of [-1,1])k.box([X+a*1.38*u,y+e*1.38*u,Z+.60*u],[.20*u,.20*u,.22*u],bare,1);k.box([X,y+1.36*u,Z+.71*u],[2.66*u,.045*u,.03*u],0xb9a67c,1)}
    const y=b0+6.62*u;k.box([X,y,Z-.05*u],[2.75*u,1.05*u,1.1*u],0x141416,1);k.box([X,y+.16*u,Z+.51*u],[2.45*u,.46*u,.04*u],0x2f2d2b,2);k.box([X,y-.27*u,Z+.52*u],[2.45*u,.26*u,.05*u],0xb58a3a,1);for(let j=0;j<7;j++)k.cyl([X+(j-3.6)*.30*u,y-.27*u,Z+.57*u],.065*u,.08*u,0x0c0c0d,1,[Math.PI/2,0,0]);k.box([X+1.05*u,y-.27*u,Z+.56*u],[.10*u,.10*u,.04*u],0xff5a24,3)}
  // Lighting bar above the band
  const by=hall+(menu?7.4:12.1),bz=dz+(menu?1.2:4.2);for(const a of [-.32,.32])for(const b of [-.32,.32])k.box([0,by+a*u,bz+b*u],[24*u,.10*u,.10*u],bare,1);for(let j=0;j<24;j++){const a=(-12+j)*u,o=j%2?.32:-.32;for(const b of [-.32,.32])k.beam([a,by-o*u,bz+b*u],[a+u,by+o*u,bz+b*u],.05*u,.05*u,bare,1)}
  const lamps=[];if(!menu)for(const x of [-10.4,-6.4,6.4,10.4]){const y=11.6,z=dz-.5;// above and behind the band: heads and jumps need the room below
    k.box([x,y,z-.16],[1.85,1.85,.22],dark,0);for(const e of [-1,1])k.box([x+e*.8,(y+by)/2+.4,z-.2],[.07,by-y-.8,.07],bare,1);
    for(const a of [-1,1])for(const b of [-1,1]){k.cyl([x+a*.43,y+b*.43,z-.02],.40,.10,bare,1,[Math.PI/2,0,0]);lamps.push([x+a*.43,y+b*.43,z+.08])}}
  const blind=lamps.length?blinders(lamps,.40):null;if(blind)g.add(blind.mesh);
  k.build('ultra-foundry',{round:14,ball:[7,5],material:mat});
  const S=menu?1.25:2.6,set=new THREE.Group();set.scale.setScalar(S);set.position.set(0,by,bz);g.add(set);const rig=[];for(let i=0;i<8;i++){const q=i/7*2-1;rig.push({x:q*11*u/S,y:-.18,z:0,u:q,c:i%3===1?0:1,size:1.05})}const heads=N.moving(set,rig,N.THEMES.metal);
  // Warm haze between furnace and band: lifts the players off the wall
  const haze=new THREE.Mesh(new THREE.PlaneGeometry(46*u,24*u),new THREE.ShaderMaterial({name:'ultra-furnace-haze',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{uBeat:N.shared.uBeat,uEnergy:N.shared.uEnergy,uTime:N.shared.uTime},vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vU;uniform float uBeat,uEnergy,uTime;${NOISE}void main(){vec2 p=vU*vec2(1.9,1.);float r=length(p),n=ns(p*2.6+vec2(uTime*.05,-uTime*.09))*.6+ns(p*5.5-uTime*.07)*.4,f=exp(-r*r*2.1)*(.45+.8*n)*smoothstep(1.,.6,max(abs(vU.x),abs(vU.y)));gl_FragColor=vec4(vec3(.62,.215,.085)*f*(.40+.22*uBeat*uEnergy),1.);}`}));
  haze.name='ultra-furnace-haze';haze.position.set(0,fy-.4*u,rz+2.4*u);g.add(haze);
  g.add(floorPlane(floor-.01,at,u,menu?16:22,back-2,menu?null:E.groundAt));
  const mz=rz+1.35*u,my=floor+(menu?6.3:11.6)+.30*u;g.add(melt([[-13.6*u,my,mz],[13.6*u,my,mz]],my-floor-.75*u,3.6*u));g.add(sparks([[-13.6*u,floor+.8*u,mz],[13.6*u,floor+.8*u,mz],[-13.6*u,floor+.8*u,mz],[13.6*u,floor+.8*u,mz],[0,fy-R*.8,rz+.6*u]],240,1.5*u));
  const jet=jets([[-12.4*u,floor+2.6*u,dz+5.2*u],[12.4*u,floor+2.6*u,dz+5.2*u]],8.5*u);g.add(jet.mesh);
  add(E.g,g);return {parts,heads,jet,blind,at,walls};
}
/* When do the jets fire? Phase in beats, energy 0..1. Up fast, out softly; never without strong music. */
function jetLevel(ph,e,s){if(s?.since<2.2&&e>.2)return Math.min(1,s.since*7)*(1-Math.max(0,(s.since-1.2)/1));if(s?.quiet||s?.build>0||s?.next<6)return 0;const b=((ph%16)+16)%16;if(e<.45||b>2.4)return 0;return Math.min(1,b*6)*(1-Math.max(0,(b-1.5)/.9))*(.7+.3*Math.cos(b*Math.PI*2)**2)}
function mount(E,{menu=false}={}){
  if(E.style!=='metal'||!root.BBUltraNeon)return null;const calm=root.matchMedia?.('(prefers-reduced-motion: reduce)');let v=null,hidden=null,last=null,vol=1;
  const inside=(o,names)=>{for(;o;o=o.parent)if(names.includes(o.name))return true;return false};
  function mask(){const hide=o=>o.traverse(c=>{if(c.layers.mask&&!hidden.has(c)&&!inside(c,KEEP)){hidden.set(c,c.layers.mask);c.layers.mask=0}});E.g.traverse(o=>{if(RETIRED.includes(o.name))hide(o)});for(const c of E.stage.children)if(c.isMesh)hide(c);for(const c of E.g.children)if(c.isMesh&&!c.name)hide(c);E.g.traverse(o=>{if(o.name==='neon-sidewall')for(const c of o.children)if(c.isMesh&&!c.name)hide(c)})}
  return {jetLevel,get parts(){return v?.parts||[]},set(on,level){if(level)vol=level.vol;if(on&&!v)v=build(E,menu);if(v)for(const p of v.parts)p.visible=on;if(on&&!hidden){hidden=new Map();mask()}else if(!on&&hidden){for(const [o,m] of hidden)o.layers.mask=m;hidden=null;last=null}},
    tick(ph,e,t,playing=true){if(!hidden)return;const dt=last===null?0:Math.max(0,Math.min(.1,t-last));last=t;v.at.uWall.value=Math.abs(v.walls[0]?.position.x||v.at.uWall.value);v.jet.fire.value=playing?jetLevel(ph,e,root.BBUltraNeon.song):0;v.jet.drop=root.BBUltraNeon.song.since<2.2;v.jet.mesh.visible=!v.lit||v.jet.fire.value>.01;v.lit=true;if(v.blind)v.blind.level.value=playing&&!calm?.matches&&!root.BBUltraNeon.song.soft?blinderLevel(ph,e,root.BBUltraNeon.song):0;v.heads.tick(ph,dt,vol*.95)}};
}
return {mount,jetLevel,blinderLevel};
});
