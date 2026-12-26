/* Ultra effects on the note lane: every hit, and streaks that grow in four steps (10, 25, 50, 100 in a row).
   Two draws, and one for the glass. A hit writes a few numbers to a ring buffer; all motion happens in the shader, so idle frames cost nothing.
   Only draws: score, timing and note positions are never read back or changed. */
(function(root){
'use strict';
const CAP=128,RING=0,PILLAR=1,WAVE=2,SPARK=3,HIT_TIME=.24;
/* What each step adds. Pure, so that it can be tested: every step has more of everything than the one before. */
const STEPS=Object.freeze([null,
  {waves:1,pads:0,sparks:0, pillar:0,  surge:.7,glow:1},   // 10: light runs along the rails towards the stage
  {waves:1,pads:1,sparks:0, pillar:0,  surge:.8,glow:2},   // 25: every pad answers with a ring
  {waves:2,pads:1,sparks:12,pillar:1.5,surge:.9,glow:3},   // 50: pillars of light and sparks from the rails
  {waves:3,pads:2,sparks:28,pillar:2.6,surge:.95,glow:4}].map(x=>x&&Object.freeze(x))); // 100: all lane colours at once
const level=combo=>combo>=100?4:combo>=50?3:combo>=25?2:combo>=10?1:0;
/* Notes, bombs, held notes and the glass over the lanes. Same outline, height and lane colours as the ordinary ones; only the surface is new.
   One small shader without scene lights, so a note costs less than the ordinary material. A note is two draws, as before: the body, and the light it throws on the lane. */
const FOG='uniform vec3 fogColor;uniform float fogNear,fogFar;varying float vFog;',NOTE_R=.44;
function profile(T,points,n=40){return new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),n)}
function noteGeometry(T){
  // Collar, shoulder, a turned groove, a gently dished face and a raised hub.
  const g=profile(T,[[0,0],[.345,0],[.409,.012],[.438,.035],[.44,.058],[.430,.084],[.405,.108],[.372,.126],[.352,.128],[.340,.119],[.326,.119],[.314,.131],[.24,.137],[.168,.135],[.158,.128],[.147,.133],[.143,.166],[.126,.184],[.102,.191],[0,.191]]);
  const q=new T.PlaneGeometry(2,2);q.rotateX(-Math.PI/2);return {body:g,glow:q};
}
function noteLook(time){
  const T=root.THREE,geo=noteGeometry(T),fog=()=>T.UniformsUtils.clone(T.UniformsLib.fog);
  const body=bomb=>new T.ShaderMaterial({name:bomb?'ultra bomb':'ultra note',fog:true,uniforms:{...fog(),uC:{value:new T.Color()},uTime:time},
    vertexShader:'varying vec3 vP,vN,vV;varying float vFog;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=cameraPosition-w.xyz;vec4 m=viewMatrix*w;vFog=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader:`uniform vec3 uC;uniform float uTime;varying vec3 vP,vN,vV;${FOG}
      float band(float x,float a,float w){float d=(x-a)/w;return exp(-d*d);}
      void main(){vec3 N=normalize(vN),V=normalize(vV);float r=length(vP.xz),ang=atan(vP.z,vP.x),hub=smoothstep(.150,.144,r)*step(.12,vP.y),face=step(.10,vP.y)*(1.-hub);
        vec3 H=normalize(V+normalize(vec3(-.25,.9,-.55)));float key=.62+.38*max(0.,N.y),spec=pow(max(0.,dot(N,H)),38.),rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
        // Turned metal: two bright wedges that follow the eye, and the finest rings, which fade before they can flicker.
        float wedge=pow(abs(cos(ang-atan(V.z,V.x)*.5-.5)),14.)*face*smoothstep(.15,.24,r),near=clamp(1.5-length(vV)/9.,0.,1.),turn=1.+.05*sin(r*230.)*face*near;
        ${bomb?`float beat=.5+.5*sin(uTime*7.),hot=1.-smoothstep(.10,.30,r),seam=band(r,.333,.020)*step(.09,vP.y);
        vec3 steel=vec3(.23,.245,.28)*key*turn+vec3(.55,.58,.64)*(spec*.8+wedge*.25+rim*.35);vec3 fire=mix(vec3(1.,.20,.04),vec3(1.,.80,.42),hub*(.45+.55*beat));
        vec3 c=mix(steel,fire*(.75+.45*beat),clamp(hub+seam*.95,0.,1.))+vec3(1.,.22,.04)*hot*(.16+.16*beat)*(1.-hub);`:
        `float groove=band(r,.333,.013)*step(.10,vP.y),collar=smoothstep(.085,.045,vP.y);
        vec3 c=uC*(key*1.04*turn+.10)*(1.-.50*groove);c=mix(c,uC*.55+.62,collar*.62);c+=mix(uC,vec3(1.),.55)*(wedge*.17+spec*.42*(1.-hub))+uC*rim*.35;
        vec3 satin=vec3(.80,.82,.86)*(key*.92+.06)+spec*.5+rim*.12;c=mix(c,satin,hub);`}
        gl_FragColor=vec4(mix(min(c,vec3(1.25)),fogColor,smoothstep(fogNear,fogFar,vFog)),1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`});
  const light=bomb=>new T.ShaderMaterial({name:'ultra note light',uniforms:{uC:{value:new T.Color(bomb?0xff3a10:0)},uA:{value:bomb?.55:.42}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 vC;void main(){vC=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*.86,-.045,position.z*.86,1.);}',
    fragmentShader:'uniform vec3 uC;uniform float uA;varying vec2 vC;void main(){float r=length(vC),a=1.-r;if(a<=0.)discard;gl_FragColor=vec4(uC*uA*a*a*1.6,1.);}'});
  const bodies=[],lights=[],bombs={body:body(true),light:light(true)};
  /* The ribbon ends exactly where the plain bar ends: the same box, drawn as a dark core between two bright edges, with light running to the player. */
  const hold=()=>new T.ShaderMaterial({name:'ultra hold',uniforms:{uC:{value:new T.Color()},uOn:{value:0},uLong:{value:1},uTime:time},transparent:true,depthWrite:false,
    vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 uC;uniform float uOn,uLong,uTime;varying vec3 vP;
      void main(){float x=abs(vP.x)*2.,z=(vP.z+.5)*uLong,edge=smoothstep(.62,.86,x),run=pow(.5+.5*cos(6.2832*(z*.55+x*.35-uTime*(.9+1.3*uOn))),6.),stop=smoothstep(.10,.0,z);
        vec3 c=uC*(.46+.16*uOn)+uC*run*(.34+.5*uOn)*(1.-edge)+mix(uC,vec3(1.),.30+.45*uOn)*edge*.85+stop*.5;gl_FragColor=vec4(min(c,vec3(1.2)),mix(.88,.97,max(edge,uOn)));}`});
  return {geo,bombs,hold,
    /* Materials for a lane, in its colour. */
    of(lane,color){if(!bodies[lane]){bodies[lane]=body(false);lights[lane]=light(false)}bodies[lane].uniforms.uC.value.setHex(color);lights[lane].uniforms.uC.value.setHex(color);return {body:bodies[lane],light:lights[lane]}}};
}
/* Dark glass over the lanes: thin bright bevels between them and two soft reflections of the stage light far up. Adds light only, and never more than
   a tenth, so that the notes stand out as before. */
function glass(T,time){
  const geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);
  const u={uSize:{value:new T.Vector2(4.4,46)},uLanes:{value:4},uA:{value:new T.Color(0x39c8ff)},uB:{value:new T.Color(0xff4fd0)},uTime:time,uLift:{value:0}};
  const m=new T.Mesh(geo,new T.ShaderMaterial({name:'ultra lane glass',uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 vU;varying float vD;void main(){vU=vec2(position.x+.5,.5-position.z);vec4 v=modelViewMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader:`uniform vec2 uSize;uniform float uLanes,uTime,uLift;uniform vec3 uA,uB;varying vec2 vU;varying float vD;
      void main(){float l=vU.x*uLanes,f=abs(fract(l)-.5)*2.,edge=smoothstep(.93,.985,f)*clamp(1.3-vD/26.,0.,1.),z=vU.y*uSize.y,far=smoothstep(.05,.75,vU.y);
        float s=uTime*.10,a=exp(-pow((vU.x-.27-.05*sin(s))/.10,2.)),b=exp(-pow((vU.x-.73-.05*sin(s*1.3+2.))/.10,2.)),break_=.72+.28*sin(z*1.7+sin(z*.6+s*3.)*1.4);
        vec3 c=(uA*a+uB*b)*break_*far*(.050+.045*uLift)+mix(uA,uB,vU.x)*edge*.075+vec3(.012,.014,.020)*(1.-f*f)*(1.-far);gl_FragColor=vec4(c,1.);}`}));
  m.name='ultra-lane-glass';m.renderOrder=-1;m.position.y=.009;return m;
}
function create(){
  const T=root.THREE,group=new T.Group(),time={value:0},far={value:30},geo=new T.InstancedBufferGeometry();group.name='ultra-lane-fx';
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));geo.setIndex([0,1,2,0,2,3]);geo.instanceCount=CAP;
  const at=()=>new T.InstancedBufferAttribute(new Float32Array(CAP*4),4).setUsage(T.DynamicDrawUsage),pos=at(),act=at(),col=at();for(let i=0;i<CAP;i++)act.array[i*4]=-99;
  geo.setAttribute('iPos',pos);geo.setAttribute('iAct',act);geo.setAttribute('iCol',col);
  const mat=new T.ShaderMaterial({name:'ultra lane hit',uniforms:{uTime:time,uFar:far},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,
    vertexShader:`uniform float uTime,uFar;attribute vec4 iPos,iAct,iCol;varying vec2 vC;varying float vT,vK;varying vec4 vCol;
      void main(){vC=position.xy;vK=iAct.z;vCol=iCol;float t=(uTime-iAct.x)/iAct.y;vT=t;vec3 p=iPos.xyz;float s=iPos.w;
        if(t<0.||t>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        if(vK<.5)p+=vec3(vC.x,0.,-vC.y)*s;
        else if(vK<1.5)p+=vec3(vC.x*.42,(vC.y*.5+.5)*(.5+1.5*(1.-(1.-t)*(1.-t)))*s,0.);
        else if(vK<2.5){p.x+=vC.x*s;p.z+=-uFar*t*(.30+.70*t)+vC.y*(.8+1.6*t);}
        else{float a=iAct.w*6.2832,T=t*iAct.y;p+=vec3(cos(a)*3.4,3.2+3.4*fract(iAct.w*7.3),sin(a)*2.2)*s*T-vec3(0.,6.*T*T,0.);p.xy+=vC*.075*(1.-.5*t);}
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 vC;varying float vT,vK;varying vec4 vCol;
      void main(){float t=vT,o=1.-t,a=0.;vec3 c=vCol.rgb;float r=length(vC);
        if(vK<.5){float R=.30+.62*(1.-o*o*o),d=(r-R)/.055,ring=exp(-d*d),spill=exp(-r*r*5.5),ang=atan(vC.y,vC.x),ray=pow(abs(cos(ang*4.)),30.)*smoothstep(R-.30,R,r)*step(r,R+.07);
          a=(ring*.95+ray*.55+spill*.42)*o*step(r,1.);c=mix(c,vec3(1.),clamp(vCol.a*exp(-r*r*26.)*o*1.6+ring*.25,0.,1.));}
        else if(vK<1.5){float y=vC.y*.5+.5;a=exp(-vC.x*vC.x*7.)*smoothstep(0.,.14,y)*(1.-y)*(1.-y)*o*o*(1.-vC.x*vC.x)*1.15*vCol.a;c=mix(c,vec3(1.),.25);}
        // A wave stays faint over the notes and bright on the rails.
        else if(vK<2.5){float e=abs(vC.x);a=exp(-vC.y*vC.y*7.)*(1.-vC.y*vC.y)*mix(.20,1.5,smoothstep(.80,.93,e))*o;if(vCol.a>1.5){float h=vC.x*2.+2.;c=h<1.?vec3(.24,.86,.52):h<2.?vec3(1.,.30,.37):h<3.?vec3(1.,.82,.25):vec3(.25,.55,1.);}}
        else a=smoothstep(1.,.1,r)*min(1.,o*2.)*1.5;c=mix(c,vec3(1.),.45*o);
        gl_FragColor=vec4(c*a,1.);}`});
  let lo=CAP,hi=0;const hits=new T.Mesh(geo,mat);hits.frustumCulled=false;hits.renderOrder=8;hits.name='ultra-lane-hits';hits.onAfterRender=()=>{lo=CAP;hi=0}; // changes are kept until they have really been drawn
  group.add(hits);
  const rail={uTime:time,uGlow:{value:0},uSurge:{value:-9},uPower:{value:0},uFar:far},rgeo=new T.BufferGeometry(),railMat=new T.ShaderMaterial({name:'ultra lane rails',uniforms:rail,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,
    vertexShader:'attribute vec2 aR;varying vec2 vR;void main(){vR=aR;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float uTime,uGlow,uSurge,uPower,uFar;varying vec2 vR;
      vec3 tone(float g){vec3 a=vec3(.10,.75,1.),b=vec3(.78,.26,1.),c=vec3(1.,.55,.12);vec3 all=.55+.45*cos(6.2832*(vR.y*.035+uTime*.25+vec3(0.,.33,.67)));return g<2.?mix(a,b,clamp(g-1.,0.,1.)):g<3.?mix(b,c,g-2.):mix(c,all*1.15,clamp(g-3.,0.,1.));}
      void main(){float across=exp(-vR.x*vR.x*4.5)*(1.-vR.x*vR.x),flow=pow(.5+.5*cos(6.2832*(vR.y*.11-uTime*(.35+.22*uGlow))),7.),s=(uTime-uSurge)/.85,head=uFar*s*(.30+.70*s),d=vR.y-head;
        float surge=s>0.&&s<1.?(exp(-d*d*.5)+step(d,0.)*exp(d*.16)*.6)*(1.-s*.5)*uPower:0.;
        float a=across*(uGlow*.13+flow*uGlow*.20+surge*1.9)*(1.-smoothstep(uFar*.6,uFar,vR.y));gl_FragColor=vec4(mix(tone(max(uGlow,.6)),vec3(1.),surge*.35)*a,1.);}`});
  const rails=new T.Mesh(rgeo,railMat);rails.frustumCulled=false;rails.renderOrder=7;rails.name='ultra-lane-rails';group.add(rails);
  const pane=glass(T,time);pane.visible=false;group.add(pane);const look=noteLook(time);
  let next=0,key='',L=null,want=0,busy=-9;
  function put(kind,x,y,z,size,start,dur,color,extra=0,seed=0){const i=next*4;next=(next+1)%CAP;pos.array.set([x,y,z,size],i);act.array.set([start,dur,kind,seed],i);col.array.set([(color>>16&255)/255,(color>>8&255)/255,(color&255)/255,extra],i);lo=Math.min(lo,i/4);hi=Math.max(hi,i/4+1);busy=Math.max(busy,start+dur)}
  function layout(l){const k=[l.width,l.front,l.back].join();L=l;const g=pane.material.uniforms;pane.visible=!!l.glass;if(l.glass){g.uA.value.setHex(l.glass[0]);g.uB.value.setHex(l.glass[1])}if(k===key)return;key=k;far.value=l.front-l.back;
    pane.scale.set(l.width,1,l.front-l.back);pane.position.z=(l.front+l.back)/2;g.uSize.value.set(l.width,l.front-l.back);g.uLanes.value=l.lanes;const p=[],r=[],ix=[];
    for(const s of [-1,1]){const x=s*(l.width/2+.24),b=p.length/3;for(const [u,z] of [[-1,l.front],[1,l.front],[1,l.back],[-1,l.back]]){p.push(x+u*.40,.05,z);r.push(u,l.front-z)}ix.push(b,b+1,b+2,b,b+2,b+3)}
    rgeo.setAttribute('position',new T.Float32BufferAttribute(p,3));rgeo.setAttribute('aR',new T.Float32BufferAttribute(r,2));rgeo.setIndex(ix)}
  return {group,layout,put,look,pane,
    /* quality: 0 perfect, 1 good, 2 nearly. Over within a quarter of a second, before the next fast note needs the space. */
    hit(lane,quality){if(!L)return;const now=time.value,x=L.x(lane),c=L.color(lane),y=L.y,z=L.z,s=L.lane*(quality===0?1.10:quality===1?.92:.74);
      put(RING,x,y,z,s,now,HIT_TIME,c,quality===0?1:0);if(quality<2){if(!quality)put(PILLAR,x,y,z,L.lane*.62,now,HIT_TIME,c,1);for(let i=0;i<(quality?3:6);i++)put(SPARK,x,y,z,L.lane*.62,now,HIT_TIME,c,0,(i+Math.random())/(quality?3:6))}},
    streak(step,calm=false){const s=STEPS[step];if(!s||!L||calm)return;const now=time.value,tones=[0,0x2fd0ff,0xc65cff,0xffa53a,0xffffff],c=tones[step];
      rail.uSurge.value=now;rail.uPower.value=s.surge;
      for(let i=0;i<s.waves;i++)put(WAVE,0,.07,L.front,L.width/2+.5,now+i*.16,.85,c,step===4?2:0);
      for(let k=0;k<s.pads;k++)for(let l=0;l<L.lanes;l++){const from=now+k*.18+Math.abs(l-(L.lanes-1)/2)*.045;put(RING,L.x(l),L.y,L.z,L.lane*(1.05+.2*k),from,.42,step===4?L.color(l):c,0);if(s.pillar)put(PILLAR,L.x(l),L.y,L.z,L.lane*s.pillar,from,.6,step===4?L.color(l):c,1)}
      for(let i=0;i<s.sparks;i++){const side=i%2?1:-1;put(SPARK,side*(L.width/2+.3),.1,L.front-1.2-(i>>1)*(step===4?.75:1.1),1.5,now+(i>>1)*.035,.75,step===4?L.color(i%L.lanes):c,0,Math.random())}},
    tick(now,dt,combo,calm=false){time.value=now;want=calm?0:level(combo);pane.material.uniforms.uLift.value=rail.uGlow.value/4;const g=rail.uGlow.value,w=want;rail.uGlow.value=Math.abs(w-g)<.01?w:g+(w-g)*(1-Math.exp(-dt*(w>g?4:7)));
      if(hi>lo){for(const a of [pos,act,col]){a.updateRange.offset=lo*4;a.updateRange.count=(hi-lo)*4;a.needsUpdate=true}}
      hits.visible=now<busy;rails.visible=rail.uGlow.value>.01||now-rail.uSurge.value<.85},
    clear(){busy=-9;rail.uSurge.value=-9;rail.uGlow.value=0;act.array.forEach((_,i)=>{if(i%4===0)act.array[i]=-99});lo=0;hi=CAP},
    get glow(){return rail.uGlow.value},hits,rails};
}
const api={create,STEPS,level,HIT_TIME,noteGeometry,NOTE_R};root.BBUltraLane=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
