/* MIDI-Beat Ultra: Cala, the Ibiza venue. A timber deck at the water's edge under two sails that the sun shines through, a sand beach
 * with a boardwalk, palms in the wind, torches and festoon lights. Original design, visual only. Built on first use; the older venue
 * is masked by layer while this one is shown and comes back untouched. Lengths are metres times S. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltraIbiza=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
const THREE=root.THREE;if(!THREE)return {};
const RETIRED=['ibiza-scenery','audience-overhead-truss','high-crowd-pool-rig','neon-hall-floor','ibiza-highway-props','lab-stage-fan','lab-practical-light-15','dj-rig','lab-arena-rig','lab-arena-beams'];
const KEEP=['dj-score-display','ibiza-backdrop','ultra-performance','ultra-podium'];
const night=root.BBUltraNeon?.shared.uNight||{value:0},NOISE='float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}';
const LIGHT='uniform float uNight,uBeat,uTime,uEnergy;const vec3 SUN=vec3(-.13,.12,-.984);vec3 sunCol(){return mix(vec3(1.60,.86,.46),vec3(.16,.15,.30),uNight);}vec3 airCol(){return mix(vec3(.25,.235,.335),vec3(.075,.090,.18),uNight);}';
const uniforms=(x={})=>{const s=root.BBUltraNeon.shared;return {uTime:s.uTime,uBeat:s.uBeat,uEnergy:s.uEnergy,uNight:night,...x}};
/* Sand with ripples and trodden paths, a boardwalk down the aisle, and small waves that run up at the shoreline. */
function beach(y,shore,near,u,stageZ,ground=null){
  // The sand follows the ground the audience stands on: it falls toward the stage. A flat one buried their legs.
  const long=near-shore+14*u,mid=(near+shore-14*u)/2,g=new THREE.PlaneGeometry(240*u,long,1,ground?48:1).rotateX(-Math.PI/2);if(ground){const P=g.attributes.position;for(let i=0;i<P.count;i++)P.setY(i,ground(P.getZ(i)+mid)-y);P.needsUpdate=true}
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra-sand',toneMapped:false,extensions:{derivatives:true},uniforms:uniforms({uShore:{value:shore},uU:{value:u},uStage:{value:stageZ}}),
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 vW;uniform float uShore,uU,uStage;${LIGHT}${NOISE}
    void main(){vec2 p=vW.xz/uU;float d=length(cameraPosition-vW)/uU,z=(vW.z-uShore)/uU,far=1.-smoothstep(18.,70.,d);
      // The waterline wanders along the beach and breathes with the swell.
      float swell=.5+.5*sin(uTime*.55+ns(vec2(p.x*.05,2.))*5.),edge=(ns(vec2(p.x*.09,uTime*.05))-.5)*5.+swell*2.6,w=z-edge;if(w<-2.2)discard;
      float rip=ns(vec2(p.x*.55+ns(p*.35)*2.2,p.y*2.3)),grain=h1(floor(p*26.)),tread=ns(p*1.35)*.6+ns(p*3.1)*.4,crowd=smoothstep(2.6,5.,abs(p.x))*(1.-smoothstep(15.,21.,abs(p.x)))*smoothstep(uStage/uU+2.,uStage/uU+8.,p.y);
      float hgt=mix(rip,tread,.30+.70*crowd);vec2 gr=vec2(dFdx(hgt),dFdy(hgt));float slope=clamp((dFdy(hgt)*uU)*9.*far,-1.,1.);
      vec3 sand=mix(vec3(.52,.44,.35),vec3(.74,.64,.51),hgt)*(.93+.14*grain*far);float wet=1.-smoothstep(.6,5.5,w);sand*=mix(1.,.42,wet);
      vec3 V=normalize(cameraPosition-vW),l=airCol()*1.15+sunCol()*(.24+.34*slope)*(1.-.55*crowd);vec3 c=sand*l;
      // Wet sand mirrors the low sky; the sun lays a path across it.
      float path=exp(-pow((p.x+6.+(p.y-uShore/uU)*.12)/5.5,2.));c+=wet*(airCol()*.55+sunCol()*path*(.30+.35*ns(p*vec2(1.2,7.)+vec2(0.,uTime*.2))));
      // Stage light on the sand in front of the deck
      float spill=exp(-max(0.,p.y-uStage/uU-5.)/9.)*exp(-p.x*p.x/260.);c+=sand*vec3(1.05,.55,.26)*spill*(.22+.20*uBeat*uEnergy);
      // Boardwalk
      float walk=1.-smoothstep(3.55,3.62,abs(p.x));if(walk>0.&&z>7.){float b=p.y*1.25,id=floor(b),gap=smoothstep(.5,.44,abs(fract(b)-.5)),n=ns(vec2(p.x*.9+id*7.,id*3.));vec3 t=mix(vec3(.30,.205,.135),vec3(.45,.33,.225),n)*(.8+.35*h1(vec2(id,4.)));
        t*=.80+.25*ns(vec2(p.x*7.,b*9.));vec3 k=t*(airCol()*1.2+sunCol()*.26)+t*vec3(1.05,.55,.26)*spill*.4;c=mix(c,mix(k*.18,k,mix(.85,gap,far)),walk*(1.-.55*smoothstep(.55,.75,ns(p*.5+9.))*smoothstep(2.3,3.5,abs(p.x))));}
      // Foam: a bright lip at the edge and lace behind it
      float lace=ns(vec2(p.x*1.4,w*2.4-uTime*.35))*.6+ns(vec2(p.x*3.3,w*5.+uTime*.2))*.4,lip=smoothstep(-.1,.18,w)*(1.-smoothstep(.18,.75,w)),film=(1.-smoothstep(-1.9,.1,w));
      vec3 sea=mix(vec3(.42,.20,.18),vec3(.035,.05,.105),uNight)+sunCol()*path*.35*ns(p*vec2(1.,5.)+uTime*.3);c=mix(c,sea,smoothstep(.15,-.25,w));
      vec3 foam=(airCol()*2.+sunCol()*.42);c=mix(c,foam,clamp(lip*(.55+.6*lace)+smoothstep(.52,.72,lace)*(1.-smoothstep(-.1,.3,w))*(1.-film)*.7,0.,.92));
      // Darker toward the rear of the crowd, as at a real evening show
      c*=mix(1.,.42,smoothstep(14.,52.,p.y-uStage/uU));gl_FragColor=vec4(c,1.);}`}));
  m.position.set(0,y,mid);m.name='ultra-sand';m.renderOrder=8;m.frustumCulled=false;return m;
}
/* A sail between corner points: curved edges, sagging belly, seams. The sun shines through the cloth; at night the fixtures colour it. */
function sail(corners,belly,seed){
  const n=18,pos=[],uv=[],ix=[],[A,B,C,D]=corners.map(c=>new THREE.Vector3(...c)),mid=new THREE.Vector3().add(A).add(B).add(C).add(D).multiplyScalar(.25),p=new THREE.Vector3(),q=new THREE.Vector3();
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const s=i/n,t=j/n;p.copy(A).lerp(B,s);q.copy(D).lerp(C,s);p.lerp(q,t);
    // Edges curve inward between the corners, as cloth under tension does.
    const e=Math.max(4*s*(1-s)*(1-2*Math.min(t,1-t))**3,4*t*(1-t)*(1-2*Math.min(s,1-s))**3);p.lerp(mid,.20*e);p.y-=belly*16*s*(1-s)*t*(1-t);pos.push(p.x,p.y,p.z);uv.push(s,t)}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;ix.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra-sail',side:THREE.DoubleSide,toneMapped:false,uniforms:uniforms({uSeed:{value:seed},uPhase:root.BBUltraNeon.shared.uPhase}),
    vertexShader:'uniform float uTime,uSeed;varying vec2 vUv;varying vec3 vN,vW;void main(){vUv=uv;vec3 p=position;float f=uv.x*(1.-uv.x)*uv.y*(1.-uv.y)*16.;p+=normal*f*(.035*sin(uTime*1.3+uv.x*7.+uSeed)+.022*sin(uTime*2.3+uv.y*11.));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform float uSeed,uPhase;varying vec2 vUv;varying vec3 vN,vW;${LIGHT}${NOISE}
    void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);if(dot(N,V)<0.)N=-N;float back=max(0.,-dot(N,SUN)),front=max(0.,dot(N,SUN));
      float weave=.94+.06*ns(vUv*vec2(420.,420.)),seam=smoothstep(.47,.495,abs(fract(vUv.x*6.)-.5)),hem=1.-smoothstep(.0,.022,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y))),fold=ns(vec2(vUv.x*5.+uSeed,vUv.y*13.));
      vec3 cloth=vec3(.88,.85,.78)*weave;float through=.22+.78*pow(max(0.,dot(-V,SUN)),3.);
      vec3 c=cloth*(airCol()*1.05+sunCol()*(front*.45))+vec3(.92,.74,.55)*sunCol()*(back*.06+through*through*.62)*(.62+.62*fold);c*=mix(vec3(1.),vec3(.62,.60,.80),smoothstep(.05,.9,vUv.x)*.85);
      // Uplight from the deck: warm by day, teal and coral at night, in slow waves with the music.
      float low=exp(-vUv.y*2.1),wv=.5+.5*sin(uPhase*.39+vUv.x*3.+uSeed);vec3 up=mix(vec3(1.,.50,.26),mix(vec3(.10,.72,.66),vec3(1.,.30,.24),wv),.25+.75*uNight);c+=cloth*up*low*(.16+.74*uNight)*(.55+.55*uBeat*uEnergy);
      float rope=smoothstep(.40,.5,abs(fract(vUv.y*3.)-.5))*.10;c*=1.-.42*seam-rope;c*=1.-.30*hem;c*=.80+.30*fold;gl_FragColor=vec4(c,1.);}`}));
  m.name='ultra-sail';m.frustumCulled=false;return m;
}
/* Palms: one bent trunk and one crown, instanced. Crowns nod, trunks give at the top. */
function palms(list){
  const T={p:[],n:[],u:[],i:[]},F={p:[],n:[],u:[],i:[]},bend=h=>[.55*h*h,h,0]; // height 1
  const sides=7,seg=9;for(let j=0;j<=seg;j++){const h=j/seg,c=bend(h),r=.030*(1-.50*h)+(h<.08?.016*(1-h/.08):0);for(let k=0;k<=sides;k++){const a=k/sides*6.2832;T.p.push(c[0]+Math.cos(a)*r,c[1],Math.sin(a)*r);T.n.push(Math.cos(a),0,Math.sin(a));T.u.push(k/sides,h)}}
  for(let j=0;j<seg;j++)for(let k=0;k<sides;k++){const a=j*(sides+1)+k;T.i.push(a,a+sides+1,a+1,a+1,a+sides+1,a+sides+2)}
  const top=bend(1),N=17,L=9;for(let f=0;f<N;f++){const a=f*2.39996,up=.75-1.05*(f/N),len=.44+.09*((f*7)%5)/5,dx=Math.cos(a),dz=Math.sin(a),b=F.p.length/3;
    for(let j=0;j<=L;j++){const t=j/L,out=len*(t*.98-.10*t*t),y=len*(up*t-(.95+.25*up)*t*t),w=.105*Math.pow(Math.sin(Math.PI*Math.min(1,.06+t*.94)),.55);for(const e of [-1,0,1]){F.p.push(top[0]+dx*out-dz*w*e,top[1]+y-Math.abs(e)*w*.55,top[2]+dz*out+dx*w*e);F.n.push(-dz*e*.5,.85,dx*e*.5);F.u.push(e,t+f)}}
    for(let j=0;j<L;j++)for(const e of [0,1]){const q=b+j*3+e;F.i.push(q,q+3,q+1,q+1,q+3,q+4)}}
  const geo=o=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));g.setIndex(o.i);return g};
  const vs='uniform float uTime;varying vec2 vUv;varying vec3 vN,vW;void main(){vUv=uv;vec3 p=position;vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float g=sin(uTime*.7+o.x*.3+o.z*.17)*.6+sin(uTime*1.7+o.z)*.25;p.x+=.030*g*p.y*p.y;LEAF vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
  const make=(g,leaf)=>{const m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({name:leaf?'ultra-palm-crown':'ultra-palm-trunk',toneMapped:false,side:leaf?THREE.DoubleSide:THREE.FrontSide,extensions:{derivatives:true},uniforms:uniforms(),
      vertexShader:vs.replace('LEAF',leaf?'{float t=fract(uv.y+.0001);p.y+=.030*t*t*sin(uTime*1.9+uv.y*2.7+o.x);}':''),
      fragmentShader:`varying vec2 vUv;varying vec3 vN,vW;${LIGHT}
      void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);${leaf?`float t=fract(vUv.y),e=abs(vUv.x),q=t*30.+e*4.5,fw=fwidth(q),cut=abs(fract(q)-.5);if(e>.06&&cut<(.05+.33*e)*(1.-smoothstep(.35,.9,fw)))discard;
        vec3 a=mix(vec3(.085,.115,.045),vec3(.20,.21,.075),t);if(e<.06)a=vec3(.26,.20,.09);float through=pow(max(0.,dot(-V,SUN)),4.);vec3 c=a*(airCol()*1.5+sunCol()*(.20+.35*abs(dot(N,SUN))))+vec3(.30,.32,.07)*sunCol()*through*.22;`
        :`float ring=.72+.28*smoothstep(.0,.35,fract(vUv.y*26.));vec3 a=vec3(.27,.19,.125)*ring,c=a*(airCol()*1.3+sunCol()*(.10+max(0.,dot(N,SUN))*.8));float rim=pow(1.-max(0.,dot(N,V)),3.);c+=sunCol()*rim*.16*max(0.,dot(-V,SUN));`}
        // Warm light from below: torches and the deck
        c+=a*vec3(1.,.48,.20)*(.10+.42*uNight)*(1.-smoothstep(0.,1.,${leaf?'.35+t*.4':'vUv.y'}));gl_FragColor=vec4(c,1.);}`}),list.length),o=new THREE.Object3D();
    list.forEach(([x,y,z,h,a],i)=>{o.position.set(x,y,z);o.rotation.set(0,a,0);o.scale.set(h,h,h);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.name=m.material.name;m.frustumCulled=false;return m};
  return [make(geo(T),false),make(geo(F),true)];
}
/* Flames: upright cards that turn to the camera. */
function flames(list,s){
  const g=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);g.setAttribute('aPos',new THREE.InstancedBufferAttribute(new Float32Array(list.flat()),3));g.instanceCount=list.length;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra-flame',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:uniforms({uS:{value:s}}),
    vertexShader:'attribute vec3 aPos;uniform float uS;varying vec2 vUv;varying float vI;void main(){vUv=uv;vI=aPos.x*3.7+aPos.z*1.3;vec4 v=modelViewMatrix*vec4(aPos,1.);float k=length(modelMatrix[1].xyz)*uS;v.xy+=vec2(position.x*1.3,position.y*2.+.62)*k;gl_Position=projectionMatrix*v;}',
    fragmentShader:`varying vec2 vUv;varying float vI;${LIGHT}${NOISE}
    void main(){vec2 p=vec2(vUv.x-.5,vUv.y);float t=uTime*2.4+vI,n=ns(vec2(p.x*5.+vI,p.y*3.4-t))-.5,n2=ns(vec2(p.x*11.,p.y*8.-t*1.7))-.5;p.x+=(n*.30+n2*.12)*p.y;
      float w=.17*(1.-p.y)*(smoothstep(.02,.24,p.y)),d=abs(p.x)/max(w,.001),f=(1.-smoothstep(.35,1.,d))*(1.-smoothstep(.55,.95,p.y+n*.35)),core=1.-smoothstep(.0,.55,d+p.y*.9);
      vec3 c=mix(vec3(1.,.27,.04),vec3(1.,.78,.32),core)*f*1.7+vec3(1.,.36,.10)*exp(-dot(vUv-vec2(.5,.30),vUv-vec2(.5,.30))*16.)*.30*(1.-smoothstep(.34,.5,length(vUv-.5)));gl_FragColor=vec4(c*(.85+.25*uBeat),1.);}`}));
  m.name='ultra-flame';m.frustumCulled=false;return m;
}
/* Fireworks over the bay for the last part of a song. One draw call: every spark is an instance and all motion is in the vertex shader.
 * Shells rise for two beats and burst exactly on a beat. They are composed on the same plane as the painted sky (sunsetSky), so they stand
 * over the horizon in every view, and a second, squeezed set is the reflection in the sea. */
const SHELLS=8,SPARKS=100,PLANE=-54.1,HORIZON=[-6.1,2.3];
const SHOW=[[1.9,.62,.22],[.35,1.25,1.7],[1.75,.42,1.15],[.55,.75,2.1],[1.8,1.5,1.15]],GOLD=[1.9,1.12,.42];
/** Seconds of fireworks at the end of a song of this length. */
const showLength=dur=>dur>20?Math.min(26,dur*.16):0;
function fireworks(){
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,sparks=[];
  const add=mirror=>{for(let i=0;i<=SPARKS;i++)for(let s=0;s<SHELLS;s++){const y=1-2*rnd(),a=rnd()*Math.PI*2,r=Math.sqrt(1-y*y);sparks.push([Math.cos(a)*r,y,i?rnd():-1,s+(mirror?SHELLS:0)])}};add(false);add(true);
  const g=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);g.setAttribute('aS',new THREE.InstancedBufferAttribute(new Float32Array(sparks.flat()),4));g.instanceCount=sparks.length;
  const A=Array.from({length:SHELLS},()=>new THREE.Vector4(0,0,-9,1)),C=Array.from({length:SHELLS},()=>new THREE.Vector4(1,1,1,0));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra-fireworks',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,uniforms:{uA:{value:A},uC:{value:C}},
    // uA: place on the sky plane, age (-1..0 rising, then seconds), radius. uC: colour, kind (0 ball, 1 willow, 2 ring).
    vertexShader:`attribute vec4 aS;uniform vec4 uA[${SHELLS}],uC[${SHELLS}];varying vec2 vUv;varying vec3 vC;varying float vG;
    vec2 path(vec4 a,float kind,float t){vec2 d=kind>1.5?normalize(aS.xy+1e-4)*vec2(1.,.42)+vec2(0.,normalize(aS.xy+1e-4).x*.30):aS.xy*(.80+.20*aS.z);float slow=kind>.5&&kind<1.5?1.5:2.7;return a.xy+d*a.w*(1.-exp(-slow*t))-vec2(0.,(kind>.5&&kind<1.5?.95:.55)*t*t);}
    void main(){vUv=uv;bool mir=aS.w>${SHELLS-.5};int i=int(aS.w-(mir?${SHELLS}.:0.)+.5);vec4 a=uA[0],c=uC[0];${Array.from({length:SHELLS-1},(_,i)=>`if(i==${i+1}){a=uA[${i+1}];c=uC[${i+1}];}`).join('')}
      float t=a.z,k=c.w,life=k>.5&&k<1.5?3.:2.2,on=0.;float w=.10;vG=0.;
      a.x=7.+a.x*clamp(.10+.60*projectionMatrix[1][1]/projectionMatrix[0][0],.40,1.); // 7: straight behind the performer
      vec2 p=a.xy,q=a.xy;
      if(aS.z<0.){vG=1.;p=q=a.xy;w=a.w*1.5;on=t>=0.?exp(-t*2.6)*.30:0.;}
      else if(t<0.){if(t>-1.&&aS.z<.14){float r=1.+t-aS.z*.9;if(r>0.){float e=1.-(1.-r)*(1.-r);p=vec2(a.x+.25*sin(r*9.+a.x),a.y*e);q=p-vec2(0.,.55*(1.-r)+.12);w=.09;on=(1.-aS.z*6.5)*.9;}}}
      else if(t<life){float f=t/life;p=path(a,k,t);q=path(a,k,max(0.,t-(k>.5&&k<1.5?.34:.13)));w=mix(.17,.07,f);on=(1.-f)*(1.-f)*(1.+2.2*exp(-t*7.));if(k<.5||k>1.5)on*=f>.45?.55+.45*sin(t*38.+aS.z*60.):1.;}
      vC=c.rgb*on+vec3(1.4)*on*exp(-t*9.)*step(0.,t)*(1.-vG);
      if(mir){p.y=-p.y*.62-.3;q.y=-q.y*.62-.3;p.x+=.35*sin(p.y*3.+t*4.);w*=1.7;vC*=vG>.5?.35:.22;}
      vec2 d=p-q,n=length(d)>1e-3?normalize(d):vec2(0.,1.),s=vec2(n.y,-n.x);vec2 v=vG>.5?p+position.xy*2.*w:mix(q-n*w,p+n*w,uv.y)+s*position.x*2.*w;
      vec3 P=vec3(v*${.87.toFixed(2)}+vec2(${HORIZON.map(x=>x.toFixed(2)).join(',')}),${PLANE.toFixed(1)}),W=cameraPosition+(P-cameraPosition)*((cameraPosition.z+94.)/(cameraPosition.z-P.z));
      gl_Position=on<=.002||cameraPosition.z<P.z+4.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(W,1.);}`,
    fragmentShader:'varying vec2 vUv;varying vec3 vC;varying float vG;void main(){vec2 p=abs(vUv-.5)*2.;float a=vG>.5?pow(max(0.,1.-length(p)),2.):(1.-p.x*p.x)*smoothstep(0.,.75,vUv.y)*(1.-smoothstep(.88,1.,vUv.y));gl_FragColor=vec4(vC*a,1.);}'}));
  m.name='ultra-fireworks';m.frustumCulled=false;m.visible=false;m.renderOrder=-1;
  let next=null,last=null,count=0,seen=-9;const shells=Array.from({length:SHELLS},()=>({burst:null,age:-1}));
  const clear=()=>{next=last=null;seen=-9;for(let i=0;i<SHELLS;i++){shells[i].burst=null;A[i].z=-9}m.visible=false};
  return {mesh:m,clear,shells,set(vol){g.instanceCount=(SHELLS*(SPARKS+1))*(vol>=.5?2:1)*(vol>=.5?1:vol>0?.75:.5)|0},
    /** ph: beats. dt: seconds. left: seconds until the song ends, dur: its length. */
    tick(ph,dt,left,dur){
      if(last!==null&&(ph<last-1||ph>last+4))clear();last=ph;const span=api.showLength(dur),live=left>.4&&left<=span;
      if(live){if(next===null)next=Math.ceil(ph)+2;const bps=dt>0&&seen>0?Math.max(.5,Math.min(4,(ph-seen)/dt)):2;
        // Two beats up; every second beat, and every beat at the very end. Never closer than .45 s, so that it cannot flicker.
        if(ph>=next-2){const i=count%SHELLS,s=shells[i];if(s.burst===null){const finale=left<7,side=count%2?1:-1,mid=count%5===4;s.burst=next;s.age=-1;
            A[i].set(mid?side:side*(3+rnd()*4.5),(mid?10.5:7.5)+rnd()*3,-1,finale?4.6+rnd():3+rnd());const kind=finale?1:[0,0,2,0,1][count%5],c=kind===1?GOLD:SHOW[count%SHOW.length];C[i].set(c[0],c[1],c[2],kind);count++}
          const step=left<7?1:2;next+=step/bps>=.45?step:Math.ceil(.45*bps)}}else next=null;
      seen=ph;let any=false;for(let i=0;i<SHELLS;i++){const s=shells[i];if(s.burst===null)continue;if(s.age>=0)s.age+=dt;else if(ph>=s.burst)s.age=0;else s.age=Math.max(-1,Math.min(-.001,(ph-s.burst)/2));if(s.age>3){s.burst=null;A[i].z=-9}else{A[i].z=s.age;any=true}}
      m.visible=any}};
}
function build(E,menu){
  const N=root.BBUltraNeon,g=new THREE.Group();g.name='ultra-cala';
  const S=menu?1.30:4.73,stageZ0=-49.6,floor=menu?0:E.groundAt?.(stageZ0)??-1.27,deckY=menu?1.2:floor+.10,stageZ=menu?-5.1:stageZ0,u=menu?.42:1;
  g.add(beach(floor-(menu?.02:0),stageZ-(menu?6:13),menu?14:36,u,stageZ,menu?null:E.groundAt));
  const set=new THREE.Group();set.name='ultra-cala-stage';set.scale.setScalar(S);set.position.set(0,deckY,stageZ);g.add(set);const k=N.kit(set,N.THEMES.cala),drop=(deckY-floor)/S+.02;
  const wood=0x8c7a66,pale=0xb3a48c,dark=0x43382e,rope=0xc9bb9e,LED=0x18d8ff;let r=3;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  // Deck of long planks, curved front edge, lit rope under the nose, broad steps at both sides.
  const half=5.6;for(let i=0;i<46;i++){const x=-half+(i+.5)*half*2/46,front=1.75-.62*(x/half)**2;k.box([x,-.04,(front-2.1)/2],[half*2/46-.012,.08,front+2.1],[wood,0xa19078,0x7d6c59][i*7%3],0);
    k.box([x,-.05-.0,front+.012],[half*2/46,.10,.03],dark,0);k.box([x,-.115,front+.02],[half*2/46*.94,.022,.022],LED,3,[0,0,0],i/46);if(drop>.2)k.box([x,-drop/2-.08,front-.10],[half*2/46-.03,drop,.03],i%2?0x6a4e36:0x5a412c,0)}
  for(const s of [-1,1]){
    // Masts: two bent bundles of poles lashed with rope; the sails hang between them.
    const mast=(x0,z0,x1,y1,z1,rad)=>{for(const [a,b] of [[-1,-.6],[1,-.6],[0,1]])k.beam([x0+a*rad*1.5,-drop,z0+b*rad*1.5],[x1+a*rad*.5,y1,z1+b*rad*.5],rad*1.7,rad*1.7,b>0?pale:wood,0);for(let i=0;i<5;i++){const t=.10+i*.2;k.cyl([x0+(x1-x0)*t,-drop+(y1+drop)*t,z0+(z1-z0)*t],rad*(2.7-1.2*t),.10,rope,0)}};
    mast(s*2.05,-1.35,s*2.35,5.1,-1.15,.060);mast(s*5.75,-1.55,s*6.35,3.5,-1.9,.052);mast(s*5.9,1.35,s*6.6,2.25,1.75,.046);
    // Speakers in slatted timber: a curved hang and a sub on the deck.
    const hx=s*2.72;for(let i=0,y=3.35,z=.35,t=.02;i<6;i++){k.at([hx,y,z],[t,-s*.10,0],()=>{k.box([0,0,0],[.74,.235,.40],0x3c342d,0);k.box([0,0,.205],[.66,.200,.012],0x2c2622,2);for(const e of [-1,1])k.box([e*.352,0,.02],[.030,.236,.44],pale,0);k.box([0,.112,.212],[.70,.012,.016],0x8d97aa,1)});t+=.016+i*.011;y-=.243*Math.cos(t);z-=.243*Math.sin(t)*.5}
    k.beam([s*2.33,4.55,-1.15],[hx,3.75,.35],.07,.07,wood,0);for(const e of [-1,1])k.beam([hx+e*.25,3.74,.35],[hx+e*.25,3.44,.35],.012,.012,0x8d97aa,1);
    for(const [x,z] of [[2.72,.62],[3.62,.42]]){k.box([s*x,.40,z],[.84,.80,.66],0x453c33,0);k.box([s*x,.40,z+.336],[.74,.70,.012],0x2a2420,2);k.cyl([s*x,.40,z+.345],.30,.02,0x15110f,0,[Math.PI/2,0,0]);k.cyl([s*x,.40,z+.358],.10,.02,0x2c2825,0,[Math.PI/2,0,0]);for(const e of [-1,1])k.box([s*x+e*.40,.40,z+.02],[.035,.82,.68],pale,0);k.box([s*x,.815,z],[.88,.03,.70],pale,0)}
    // Scallop screens of driftwood beside the DJ, each blade edged with light.
    for(let i=0;i<9;i++){const a=.16+i*.125,l=1.25+.62*Math.sin((i+1)/10*Math.PI),x0=s*3.75,y0=.02,x1=x0+s*Math.sin(a)*l*1.05,y1=y0+Math.cos(a)*l;k.beam([x0+s*i*.035,y0,-.75-i*.012],[x1,y1,-.95-i*.012],.115,.035,i%2?0x6f604f:wood,0);k.beam([x0+(x1-x0)*.25+s*.03,y0+(y1-y0)*.25,-.76],[x1+s*.03,y1,-.925],.014,.014,LED,3,i*.11)}
    // Planters with agave
    for(const [x,z,q] of [[4.55,1.02,1]]){k.cyl([s*x,.17*q,z],.26*q,.34*q,0xa8623e,0);k.cyl([s*x,.345*q,z],.285*q,.04*q,0xb87048,0);for(let i=0;i<11;i++){const a=i*2.4,t=.35+.75*(i/11),l=(.55-.12*(i%3))*q;k.beam([s*x,.34*q,z],[s*x+Math.cos(a)*Math.sin(t)*l,.34*q+Math.cos(t)*l,z+Math.sin(a)*Math.sin(t)*l],.050*q,.016,i%2?0x4d6a48:0x5f7d55,0)}}
    // Torch poles along the front of the deck and down the beach
  }
  const torch=[];for(const s of [-1,1])for(const [x,y,z,h] of [[4.95,0,.95,1.25],[3.05,-.02,1.52,1.0],[6.15,-drop,2.4,1.45]]){k.cyl([s*x,y+h/2,z],.028,h,dark,0);k.cyl([s*x,y+h,z],.075,.13,0x8d97aa,1);k.cyl([s*x,y+h-.10,z],.05,.05,rope,0);torch.push([s*x,y+h+.05,z])}
  // Festoons from the masts out over the beach
  const string=(a,b,sag,n)=>{let q=null;for(let i=0;i<=n;i++){const t=i/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t];if(q)k.beam(q,p,.010,.010,0x2a2018,0);if(i&&i<n){k.cyl([p[0],p[1]-.035,p[2]],.018,.05,0x2a2018,0);k.ball([p[0],p[1]-.085,p[2]],.036,0xffb347,3)}q=p}};
  for(const s of [-1,1]){string([s*2.35,5.0,-1.15],[s*6.35,3.45,-1.9],.45,12);string([s*6.35,3.45,-1.9],[s*6.6,2.2,1.75],.30,9);string([s*6.6,2.2,1.75],[s*4.9,2.35,8],.50,14)}
  string([-2.35,5.05,-1.15],[2.35,5.05,-1.15],.35,13);string([-4.9,2.35,8],[4.9,2.35,8],.30,20);for(const s of [-1,1]){k.cyl([s*4.9,1.2-drop,8],.045,2.5+drop,wood,0);string([s*4.9,2.35,8],[s*4.9,2.35,14],.5,12);k.cyl([s*4.9,1.2-drop,14],.045,2.5+drop,wood,0)}
  k.build('ultra-cala',{round:10,ball:[8,6]});set.add(flames(torch,.42));
  // Sails: from the tall inner mast down to the outer posts.
  for(const s of [-1,1]){set.add(sail([[s*2.35,5.0,-1.12],[s*6.35,3.42,-1.88],[s*6.6,2.18,1.75],[s*3.05,3.95,1.35]],.28,s*2+3));set.add(sail([[s*2.40,3.05,-1.45],[s*2.55,.55,-1.75],[s*5.95,.35,-2.0],[s*6.25,2.85,-1.95]],-.10,s+9))}
  const rig=[];for(const s of [-1,1])for(let i=0;i<3;i++)rig.push({x:s*(1.35+i*.42),y:.17,z:-1.15-i*.12,u:s*(.35+i*.28),c:3,floor:true,size:.95});for(const s of [-1,1])rig.push({x:s*4.6,y:.17,z:.15,u:s*.9,c:0,floor:true,size:1});
  const heads=N.moving(set,rig,N.THEMES.cala),fog=menu?null:N.mist([[-3.45,.3,1.75],[-2.25,.3,1.9],[2.25,.3,1.9],[3.45,.3,1.75]],2.8);if(fog)set.add(fog.mesh);
  // Palms behind and beside the stage, then between the beach bars.
  const P=[],X=menu?9.5:19.5;for(const s of [-1,1]){for(const [x,z,h,a] of [[7.3,-1.9,3.9,.5],[8.6,-.4,4.6,-.7]])P.push([s*x*S,floor,stageZ+z*S,h*S,s>0?a:Math.PI-a]);for(let i=0;i<4;i++)if(menu||s>0||i>1)P.push([s*(X+5.2*u+(i%2)*1.5*u),menu?0:E.groundAt?.(stageZ+18+i*14.5)??0,stageZ+(menu?5:18)+i*(menu?3.4:14.5),(menu?4.2:10.5)+(i*7%3)*(menu?.5:1.4),s>0?2.6+i:.5-i])}
  for(const m of palms(P))g.add(m);
  const sky=menu?null:fireworks();if(sky)g.add(sky.mesh);
  E.g.add(g);return {g,heads,set,sky,fog};
}
function mount(E,{menu=false}={}){
  if(E.style!=='ibiza'||!root.BBUltraNeon)return null;let v=null,hidden=null,last=null,vol=1;const calm=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  const inside=(o,names)=>{for(;o;o=o.parent)if(names.includes(o.name))return true;return false};
  // Only what is visible now is noted, so objects already masked by the performer stay that performer's business.
  function mask(){const hide=o=>o.traverse(c=>{if(c.layers.mask&&!hidden.has(c)&&!inside(c,KEEP)){hidden.set(c,c.layers.mask);c.layers.mask=0}});E.g.traverse(o=>{if(RETIRED.includes(o.name))hide(o)});for(const c of E.stage.children)if(c.isMesh)hide(c);for(const c of E.g.children)if(c.isMesh&&!c.name)hide(c)}
  return {night,get group(){return v?.g},set(on,level){if(level)vol=level.vol;if(on&&!v)v=build(E,menu);if(v)v.g.visible=on;v?.sky?.set(vol);if(!on)v?.sky?.clear();if(on&&!hidden){hidden=new Map();mask()}else if(!on&&hidden){for(const [o,m] of hidden)o.layers.mask=m;hidden=null;last=null}},
    tick(ph,e,t,playing,song){if(!hidden)return;const gone=last===null?0:Math.max(0,t-last),dt=Math.min(.1,gone);last=t;v.fog?.tick(playing);v.heads.tick(ph,dt,vol*(.45+.75*night.value));
      if(v.sky){if(!song||calm?.matches)v.sky.clear();else if(song.moving)v.sky.tick(ph,Math.min(.4,gone),song.left,song.dur)}}};
}
const api={mount,night,flames,fireworks,showLength};return api;
});
