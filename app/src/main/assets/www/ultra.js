/* MIDI-Beat Ultra (3D): optional graphics layered on the Detailed venue.
 * Visual only. No input, audio, chart, score or timing state is read or written here.
 * Everything it adds is reversible, so Performance and Detailed keep their exact appearance. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltra=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
/* ---------- 1. Quality ladder ----------
 * One step per entry, in the order the visuals may be given up: volumetrics, particles, reflections, crowd
 * geometry, then background resolution. The owner's floor: lane at 60, venue never below 25 updates a second. 30 is the lowest step because 25 is uneven on a 60 Hz display.
 * The note lane is never part of the ladder.
 * msaa: samples; bloom: pyramid depth; vol/dust: 0..1; mirror: reflection size (share of the venue target), 0 = off;
 * mirrorEvery: venue updates per reflection update; crowd: 3D people; far: share of the picture height below which a person gets the distant body (x .5). */
const step=(hz,scale,o)=>Object.freeze({hz,scale,...o});
// The audience gives way before the artist (owner's rule): simpler and fewer people first, picture sharpness last.
const desktop=Object.freeze([
  step(30,1.00,{msaa:4,bloom:5,vol:1,  dust:1,  mirror:.50,mirrorEvery:1,crowd:380,far:.34}),
  step(30,1.00,{msaa:4,bloom:5,vol:.5, dust:1,  mirror:.50,mirrorEvery:1,crowd:380,far:.46}),
  step(30,1.00,{msaa:0,bloom:4,vol:.5, dust:.4, mirror:.33,mirrorEvery:2,crowd:300,far:.56}),
  step(30,1.00,{msaa:0,bloom:4,vol:.5, dust:.4, mirror:.33,mirrorEvery:2,crowd:230,far:.66}),
  step(30,1.00,{msaa:0,bloom:4,vol:.35,dust:.25,mirror:.25,mirrorEvery:3,crowd:180,far:.72}),
  step(30,.95, {msaa:0,bloom:3,vol:.35,dust:0,  mirror:0,  mirrorEvery:3,crowd:140,far:.72}),
  step(30,.80, {msaa:0,bloom:3,vol:0,  dust:0,  mirror:0,  mirrorEvery:3,crowd:120,far:.72}),
  step(30,.50, {msaa:0,bloom:3,vol:0,  dust:0,  mirror:0,  mirrorEvery:3,crowd:100,far:.72})]);
// Phones, tablets and TV: same scene and art direction from a smaller starting budget.
const mobile=Object.freeze([
  step(30,.90,{msaa:0,bloom:4,vol:.6, dust:.5, mirror:.33,mirrorEvery:2,crowd:300,far:.46}),
  step(30,.90,{msaa:0,bloom:4,vol:.35,dust:.25,mirror:.25,mirrorEvery:3,crowd:240,far:.56}),
  step(30,.90,{msaa:0,bloom:4,vol:.35,dust:.25,mirror:0,  mirrorEvery:3,crowd:200,far:.66}),
  step(30,.88,{msaa:0,bloom:3,vol:.35,dust:0,  mirror:0,  mirrorEvery:3,crowd:170,far:.72}),
  step(30,.80,{msaa:0,bloom:3,vol:.35,dust:0,  mirror:0,  mirrorEvery:3,crowd:140,far:.72}),
  step(30,.70,{msaa:0,bloom:3,vol:0,  dust:0,  mirror:0,  mirrorEvery:3,crowd:120,far:.72}),
  step(30,.60,{msaa:0,bloom:3,vol:0,  dust:0,  mirror:0,  mirrorEvery:3,crowd:100,far:.72}),
  step(30,.50,{msaa:0,bloom:3,vol:0,  dust:0,  mirror:0,  mirrorEvery:3,crowd:90, far:.72})]);
const ladders=Object.freeze({desktop,mobile});
const clampLevel=(p,n)=>Math.max(0,Math.min(ladders[p].length-1,Number(n)|0));
const tier=(p,n)=>ladders[p][clampLevel(p,n)];
/* over: measured picture time against the goal. Far too slow means several steps at once, so a song never spends its first
 * quarter-minute walking down one step at a time. */
const nextLevel=(p,n,over=1)=>clampLevel(p,clampLevel(p,n)+(over>2.2?3:over>1.5?2:1));
// Only picks the starting ladder; measured frame times decide everything after that.
function profile({tv=false,coarse=false,native=false}={}){return tv||coarse||native?'mobile':'desktop'}
// Graphics built into the processor share its memory and power: begin at a level they can hold instead of stumbling down to it.
const shared=name=>/swiftshader|llvmpipe|microsoft basic/i.test(name)||/intel/i.test(name)&&!/arc(\(tm\))? *[ab]\d/i.test(name)||/radeon/i.test(name)&&!/\b(rx|pro|r[579]) ?[a-z]*\d{3}|\bvii\b/i.test(name);
/* Is the band playing? Fed with the music's level (0-1) and the time in seconds. A part counts as quiet when it is
 * nearly silent or far below the loudest recent music, and has been so for GAP seconds: gaps between hits never stop anyone. */
function listener({floor=.003,share=.07,GAP=.7}={}){let loudest=0,heard=0,last=-1e9,before=null,on=false;
  return (level,now)=>{if(before!==null&&now<before){loudest=0;last=-1e9;on=false;before=null}
    const dt=before===null?.03:Math.min(.2,now-before);before=now;loudest=Math.max(level,loudest*Math.exp(-dt/45));const loud=level>Math.max(floor,loudest*share);
    heard+=((loud?1:0)-heard)*(1-Math.exp(-dt/.25));if(loud)last=now;if(!on&&heard>.2)on=true;else if(on&&now-last>GAP){on=false;heard=0}return on}}
/* How fast do people move to this song? Tempo estimates often count a calm song twice as fast as it feels: 70 comes out as 140. The
 * snare tells: it normally falls on every second felt beat, so one on every fourth counted beat means the count is double. Very quick
 * songs are also danced at half speed, as at a real concert. vigor: calm songs with few hits get smaller movements.
 * beat: seconds per counted beat as heard; hits and snares: times in seconds as heard. Movement only, never notes or timing. */
function pace({beat=.5,hits=[],snares=[]}={}){
  const bpm=60/beat,span=hits.length>1?hits[hits.length-1]-hits[0]:0;if(!(span>5))return {clock:1,vigor:1};
  const gaps=snares.slice(1).map((t,i)=>t-snares[i]).filter(g=>g>.15&&g<8).sort((a,b)=>a-b),gap=gaps.length>=6?gaps[gaps.length>>1]/beat:0,rate=hits.length/span;
  const clock=bpm>=150||bpm>=94&&(gap>=3.3||!gap&&rate*beat<.9)?.5:1,felt=bpm*clock;
  return {clock,vigor:Math.max(.5,Math.min(1,.5+.5*Math.max((rate-1.2)/3,(felt-75)/45)))};
}
/* Every scene starts low, where nearly every device keeps up, and climbs while there is room: a picture that grows better is
 * hardly noticed, one that stutters its way down is. */
const startLevel=(p,name='')=>/swiftshader|llvmpipe|microsoft basic/i.test(name)?6:p==='desktop'&&!shared(name)?4:5;
/* After every change the new sizes and shaders need a moment. Hitches in that time say nothing about the new level. */
const SETTLE=Object.freeze({song:1500,change:900,trial:350});
/* Which level each scene runs at (they differ a lot in weight, so none inherits another's). saved: {scene:{level,blocked,rest}} from last time.
 * A step up is a trial: if the pictures falter right after it, it is taken back at once and that level rests for some songs.
 * room(): the graphics chip's own time per picture when the browser tells it, which mostly avoids trying in vain. */
const WINDOWS={known:3,unknown:6,trial:.55},REST=4;
function pilot(p,first,saved=null){
  let scenes={},name=null,s=null,calm=0,trial=null,chip=[];
  const top=()=>s.rest>0?s.blocked+1:0,fresh=()=>{calm=0;trial=null;chip=[]};
  for(const k in saved||{}){const v=saved[k];if(v&&Number.isInteger(v.level))scenes[k]={level:clampLevel(p,v.level),blocked:Number.isInteger(v.blocked)?v.blocked:-1,rest:v.rest>0?Math.min(REST,v.rest|0):0}}
  const mean=()=>chip.length>=6?chip.reduce((a,b)=>a+b,0)/chip.length:null;
  return {
    get scene(){return name},get trying(){return !!trial},save(){return scenes},
    enter(k){if(k!==name){name=k;s=scenes[k]||={level:first,blocked:-1,rest:0};fresh()}return s.level},
    song(){if(s?.rest>0)s.rest--;fresh()},
    chip(ms){if(ms>0&&ms<500){chip.push(ms);if(chip.length>16)chip.shift()}},
    /** The pictures have been too slow. During a trial: back to where it was. */
    slow(level,over=1){const back=trial&&trial.from;if(trial){s.blocked=level;s.rest=REST}s.level=back??nextLevel(p,level,over);fresh();return s.level},
    /** Pictures right after a step up, counted from when it has settled; true when they falter. */
    watch(ms){if(!trial||trial.n>=60)return false;trial.n++;if(ms>25)trial.bad++;return trial.n>=20&&trial.bad/trial.n>.3},
    /** One more even stretch (about a second). Returns the level to use now. */
    even(level){s.level=level;if(trial&&trial.n>=60)trial=null;if(trial||level<=top())return level;const ms=mean();calm++;
      if(ms!==null?calm<WINDOWS.known||ms>11.5:calm<WINDOWS.unknown)return level;
      const by=ms!==null&&ms<6.5&&level-2>=top()?2:1;fresh();trial={from:level,n:0,bad:0};s.level=level-by;return s.level}
  };
}

const THREE=root.THREE;
if(!THREE)return {ladders,tier,nextLevel,profile,startLevel,SETTLE,pilot,listener,pace};

/* ---------- 2. HDR post chain ----------
 * Same interface as LabPostFX. A half-float scene target keeps stacked additive light above 1.0, which the
 * final filmic shoulder rolls off instead of clipping to flat white. 8-bit fallback when unsupported. */
const quadVertex='varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}';
const shaders={
  bright:`uniform sampler2D source;uniform vec2 pixel;varying vec2 vUV;
    vec3 tap(vec2 o){return min(texture2D(source,vUV+pixel*o).rgb,vec3(6.));}
    void main(){vec3 a=tap(vec2(-1.,-1.)),b=tap(vec2(1.,-1.)),c=tap(vec2(-1.,1.)),d=tap(vec2(1.,1.));
      // Karis weights: single very bright pixels must not flicker in the bloom.
      float wa=1./(1.+max(a.r,max(a.g,a.b))),wb=1./(1.+max(b.r,max(b.g,b.b))),wc=1./(1.+max(c.r,max(c.g,c.b))),wd=1./(1.+max(d.r,max(d.g,d.b)));
      vec3 s=(a*wa+b*wb+c*wc+d*wd)/(wa+wb+wc+wd);float v=max(s.r,max(s.g,s.b));
      float k=clamp(v-.52,0.,.5);k=k*k/2.;gl_FragColor=vec4(s*max(k,v-.77)/max(v,.0001),1.);}`,
  down:`uniform sampler2D source;uniform vec2 pixel;varying vec2 vUV;
    void main(){vec3 s=texture2D(source,vUV).rgb*4.;
      s+=texture2D(source,vUV+pixel*vec2(-1.,-1.)).rgb+texture2D(source,vUV+pixel*vec2(1.,-1.)).rgb+texture2D(source,vUV+pixel*vec2(-1.,1.)).rgb+texture2D(source,vUV+pixel*vec2(1.,1.)).rgb;
      gl_FragColor=vec4(s*.125,1.);}`,
  up:`uniform sampler2D source;uniform vec2 pixel;uniform float gain;varying vec2 vUV;
    void main(){vec3 s=(texture2D(source,vUV+pixel*vec2(-1.,1.)).rgb+texture2D(source,vUV+pixel).rgb+texture2D(source,vUV-pixel).rgb+texture2D(source,vUV+pixel*vec2(1.,-1.)).rgb)*2.;
      s+=texture2D(source,vUV+pixel*vec2(-2.,0.)).rgb+texture2D(source,vUV+pixel*vec2(2.,0.)).rgb+texture2D(source,vUV+pixel*vec2(0.,-2.)).rgb+texture2D(source,vUV+pixel*vec2(0.,2.)).rgb;
      gl_FragColor=vec4(s*gain/12.,1.);}`,
  final:`uniform sampler2D source;uniform sampler2D bloom;uniform vec2 pixel;uniform float amount;uniform float aa;uniform float time;varying vec2 vUV;
    float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
    vec3 roll(vec3 c){ // hue-preserving shoulder: linear to .74, asymptotic to 1
      float p=max(c.r,max(c.g,c.b));if(p<=.74)return c;
      float q=.74+.26*(1.-exp(-(p-.74)/.40));vec3 t=c*(q/p);
      return mix(t,vec3(q),.42*smoothstep(1.1,3.2,p));}
    vec3 scene(vec3 m){
      if(aa<.5)return m;
      vec3 nw=roll(texture2D(source,vUV+pixel*vec2(-1.,1.)).rgb),ne=roll(texture2D(source,vUV+pixel).rgb),sw=roll(texture2D(source,vUV-pixel).rgb),se=roll(texture2D(source,vUV+pixel*vec2(1.,-1.)).rgb);
      float a=luma(nw),b=luma(ne),c=luma(sw),d=luma(se),l=luma(m),mn=min(l,min(min(a,b),min(c,d))),mx=max(l,max(max(a,b),max(c,d)));
      if(mx-mn<max(.04,mx*.125))return m;
      vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d));v=clamp(v/(min(abs(v.x),abs(v.y))+max((a+b+c+d)*.03125,.0078125)),vec2(-6.),vec2(6.))*pixel;
      vec3 e=.5*(roll(texture2D(source,vUV-v*.166667).rgb)+roll(texture2D(source,vUV+v*.166667).rgb));
      vec3 f=e*.5+.25*(roll(texture2D(source,vUV-v*.5).rgb)+roll(texture2D(source,vUV+v*.5).rgb));
      return luma(f)<mn||luma(f)>mx?e:f;}
    void main(){
      vec4 raw=texture2D(source,vUV);float performer=clamp((1.-raw.a)/.88,0.,1.);
      vec3 c=scene(roll(raw.rgb));vec3 glow=texture2D(bloom,vUV).rgb*amount*mix(1.,.35,performer);
      c=roll(c+glow*(1.-c*.45));
      float l=luma(c);
      c=mix(vec3(l),c,1.12);
      // Cool shadows, warm highlights, slightly deeper contrast. Kept restrained for note readability.
      c+=vec3(-.006,.004,.022)*(1.-smoothstep(0.,.42,l))+vec3(.022,.009,-.012)*smoothstep(.45,.95,l);
      c=mix(c,c*c*(3.-2.*c),.20);
      c*=1.-.17*smoothstep(.34,.82,length((vUV-vec2(.5,.5))*vec2(.95,.76)));
      // Dither: dark haze gradients band visibly in 8 bits otherwise.
      c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+time*5.588,vec2(.06711056,.00583715))))-.5)/255.;
      gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
};
class PostFX{
  constructor(renderer){
    this.r=renderer;this.w=this.h=0;this.key='';this.mode='ultra';this.level=desktop[0];this.main=null;this.chain=[];
    this.scene=new THREE.Scene();this.camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const mat=(f,u,extra)=>new THREE.ShaderMaterial({vertexShader:quadVertex,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,...extra});
    const tex=()=>({value:null}),v2=()=>({value:new THREE.Vector2()});
    this.bright=mat(shaders.bright,{source:tex(),pixel:v2()});this.down=mat(shaders.down,{source:tex(),pixel:v2()});
    this.up=mat(shaders.up,{source:tex(),pixel:v2(),gain:{value:1}},{blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
    this.final=mat(shaders.final,{source:tex(),bloom:tex(),pixel:v2(),amount:{value:.5},aa:{value:1},time:{value:0}});
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.final);this.quad.frustumCulled=false;this.scene.add(this.quad);this.size=new THREE.Vector2();
    // Half-float colour targets need WebGL2 plus a colour-buffer extension; Android WebViews vary.
    this.hdr=!!(renderer.capabilities?.isWebGL2&&(renderer.extensions?.has?.('EXT_color_buffer_float')||renderer.extensions?.has?.('EXT_color_buffer_half_float')));
  }
  setMode(){}
  setLevel(level){this.level=level}
  release(){this.main?.dispose();for(const t of this.chain)t.dispose();this.main=null;this.chain=[];this.key='';}
  ensure(scale=1){
    this.r.getDrawingBufferSize(this.size);const w=Math.max(2,this.size.x*scale|0),h=Math.max(2,this.size.y*scale|0),l=this.level;
    const msaa=l.msaa&&this.r.capabilities?.isWebGL2&&THREE.WebGLMultisampleRenderTarget?l.msaa:0,key=[w,h,msaa,l.bloom].join('/');
    if(this.main&&key===this.key)return;
    this.release();this.key=key;this.w=w;this.h=h;
    const opt=depthBuffer=>({minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:this.hdr?THREE.HalfFloatType:THREE.UnsignedByteType,depthBuffer,stencilBuffer:depthBuffer}); // r128 gives 16-bit depth without a stencil, 24-bit with one: skin showed through clothes at a distance
    this.main=msaa?new THREE.WebGLMultisampleRenderTarget(w,h,opt(true)):new THREE.WebGLRenderTarget(w,h,opt(true));if(msaa)this.main.samples=msaa;
    this.final.uniforms.aa.value=msaa?0:1;
    for(let i=0,x=w,y=h;i<l.bloom;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);this.chain.push(new THREE.WebGLRenderTarget(x,y,opt(false)))}
  }
  pass(material,target){this.quad.material=material;this.r.setRenderTarget(target);this.r.render(this.scene,this.camera);}
  get passes(){return 2+this.level.bloom*2}
  /* part: 0 the whole picture, 1 only draws into the scene target, 2 adds the rest and finishes. */
  render(world,camera,draw=null,scale=1,output=null,part=0){
    this.ensure(scale);const r=this.r,c=this.chain;
    r.setRenderTarget(this.main);const extra=draw?draw(r):null;if(!draw)r.render(world,camera);
    const i=r.info?.render,stats=i?{calls:i.calls,triangles:i.triangles}:null;if(part===1)return stats;
    if(!output&&typeof root.recordRenderStats==='function')root.recordRenderStats(r,this.passes,extra);
    const run=(m,src,sw,sh,to)=>{m.uniforms.source.value=src.texture;m.uniforms.pixel.value.set(1/sw,1/sh);this.pass(m,to)};
    run(this.bright,this.main,this.w,this.h,c[0]);
    for(let k=1;k<c.length;k++)run(this.down,c[k-1],c[k-1].width,c[k-1].height,c[k]);
    const auto=r.autoClear;r.autoClear=false;
    try{for(let k=c.length-1;k>0;k--){this.up.uniforms.gain.value=k===1?.72:.92;run(this.up,c[k],c[k].width,c[k].height,c[k-1])}}finally{r.autoClear=auto}
    const f=this.final.uniforms;f.source.value=this.main.texture;f.bloom.value=c[0].texture;f.pixel.value.set(1/this.w,1/this.h);
    f.amount.value=2.5/this.level.bloom;f.time.value=(f.time.value+1)%64;
    this.pass(this.final,output);return stats;
  }
}

/* ---------- 3. Venue finish ---------- */
// Adds light to an existing Detailed material only while Ultra is active; off restores the exact original program.
function wrapMaterial(material,uniforms,anchor,code,header){
  const compile=material.onBeforeCompile,cacheKey=material.customProgramCacheKey;let on=false;
  function lit(sh,r){compile.call(material,sh,r);Object.assign(sh.uniforms,uniforms);
    if(sh.fragmentShader.split(anchor).length!==2)throw Error('Ultra lighting: shader anchor missing');
    sh.fragmentShader=header+'\n'+sh.fragmentShader.replace(anchor,()=>code+anchor);}
  return {set(next){if(next===on)return;on=next;material.onBeforeCompile=on?lit:compile;material.customProgramCacheKey=on?()=>cacheKey.call(material)+'-ultra':cacheKey;material.needsUpdate=true},get on(){return on}};
}
// Front key light, so the performer reads as a person and not a silhouette.
function performerKey(material,warm,cool){
  const u={ultraKey:{value:new THREE.Color(warm)},ultraCool:{value:new THREE.Color(cool)},ultraPulse:{value:0}};
  const w=wrapMaterial(material,u,'gl_FragColor = vec4( outgoingLight, mix(diffuseColor.a,.12,dj13Mask) );',`
      { vec3 uL=normalize(mat3(viewMatrix)*vec3(-.52,.62,.78)),uF=normalize(mat3(viewMatrix)*vec3(.80,.20,.55));
        float uK=max(0.,(dot(dj13N,uL)+.22)/1.22),uC=max(0.,(dot(dj13N,uF)+.35)/1.35);
        float uS=pow(max(0.,dot(dj13N,normalize(uL+dj13V))),26.);
        vec3 uAlb=max(dj13Base,vec3(.055,.058,.072));
        outgoingLight+=uAlb*(ultraKey*uK*uK*(1.12+.16*ultraPulse)+ultraCool*uC*.50)+ultraKey*uS*.06;
        float uP=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        outgoingLight*=min(1.,(.72+.20*(1.-exp(-max(0.,uP-.72)/.30)))/max(.001,uP)); }
      `,'uniform vec3 ultraKey;uniform vec3 ultraCool;uniform float ultraPulse;');
  return {set:w.set,get on(){return w.on},pulse(v){u.ultraPulse.value=v}};
}
/* The stage is the crowd's light source: warm in the middle, coloured at the sides, fading with distance.
 * From the hall people get lit edges; from the DJ camera the same light falls on their faces. */
// Last value: how much of the Detailed venue light remains (open sunset sky versus dark halls).
const CROWD_LIGHT={neon:[0xffa45e,0x3fa4ff,0xd45cff,1.25],ibiza:[0xffb878,0xff9a70,0x7fd8d0,1.12],metal:[0xff8a52,0xd8482e,0xb9c8e6,.76]};
function crowdLight(E,near,cards,stageZ){
  const c=CROWD_LIGHT[E.style]||CROWD_LIGHT.neon,u={ultraWarm:{value:new THREE.Color(c[0])},ultraLeft:{value:new THREE.Color(c[1])},ultraRight:{value:new THREE.Color(c[2])},ultraStageZ:{value:stageZ},ultraBeat:{value:0},ultraAmbient:{value:c[3]},ultraSpan:{value:Math.abs(stageZ)}};
  const head=`uniform vec3 ultraWarm;uniform vec3 ultraLeft;uniform vec3 ultraRight;uniform float ultraStageZ;uniform float ultraBeat;uniform float ultraSpan;uniform float ultraAmbient;
    vec3 ultraStage(vec2 p){float x=clamp(p.x/13.,-1.,1.),f=1.-smoothstep(.05,1.15,(p.y-ultraStageZ)/ultraSpan);
      return mix(ultraWarm,x<0.?ultraLeft:ultraRight,smoothstep(.12,.85,abs(x)))*(.42+.95*f)*(.86+.22*ultraBeat);}`;
  const list=[];
  if(near)list.push(wrapMaterial(near,u,'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`
      { vec3 uN=normalize(normal),uV=normalize(vViewPosition),uS=ultraStage(vCrowdWorld.xz);
        vec3 uTo=normalize(mat3(viewMatrix)*vec3(-vCrowdWorld.x*.6,7.-vCrowdWorld.y,ultraStageZ-vCrowdWorld.z-4.));
        float uD=max(0.,dot(uN,uTo)),uE=pow(1.-clamp(dot(uN,uV),0.,1.),2.2),uH=smoothstep(.25,1.5,vCrowdWorld.y);
        outgoingLight=outgoingLight*mix(.68,1.,uH)*ultraAmbient+uS*(diffuseColor.rgb*uD*1.25+uD*uE*1.7)*mix(.25,1.,uH); }
      `,head));
  if(cards)list.push(wrapMaterial(cards,u,'}else diffuseColor.rgb*=mix(body,',`
          { vec3 uS=ultraStage(vCrowdXZ);float uH=smoothstep(.12,.85,vLY);
            diffuseColor.rgb=diffuseColor.rgb*mix(.62,1.,uH)*ultraAmbient+uS*(stageRim*mix(.62,.16,smoothstep(12.,38.,vDepth))+neutral*.12)*uH*uLabVisual; }
        `,head));
  return {set(on){for(const w of list)w.set(on)},pulse(v){u.ultraBeat.value=v}};
}
/* Polished-floor reflection. One small mirrored render of the stage and lighting (no crowd: people are the
 * expensive part and their reflections would be hidden between their own feet), blurred by distance. */
function mirrorFloor(E,floor,tint){
  const pulse=root.BBUltraNeon?.shared||{uBeat:{value:0},uPhase:{value:0},uEnergy:{value:0}};
  const target={value:null},matrix={value:new THREE.Matrix4()},gain={value:1},texel={value:new THREE.Vector2()};
  const mat=new THREE.ShaderMaterial({uniforms:{uBeat:pulse.uBeat,uPhase:pulse.uPhase,uEnergy:pulse.uEnergy,mirror:target,mirrorMatrix:matrix,gain,texel,tint:{value:new THREE.Color(tint)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false,
    vertexShader:`uniform mat4 mirrorMatrix;varying vec4 vM;varying vec3 vW;
      void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vM=mirrorMatrix*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform sampler2D mirror;uniform float gain,uBeat,uPhase,uEnergy;uniform vec2 texel;uniform vec3 tint;varying vec4 vM;varying vec3 vW;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      void main(){
        if(vM.w<=0.)discard;vec3 V=cameraPosition-vW;float d=length(V),fres=.42+.58*pow(1.-clamp(V.y/d,0.,1.),2.4);
        // Large panels with their own slight polish, plus fine wear that fades before it can shimmer.
        vec2 cell=vW.xz/2.4,seam=abs(fract(cell)-.5);float polish=.72+.28*h(floor(cell));
        float wear=n(vW.xz*.9)*.6+n(vW.xz*3.7)*.4,near=1.-smoothstep(14.,42.,d);
        vec2 uv=vM.xy/vM.w+(vec2(n(vW.xz*2.1),n(vW.xz*2.1+19.))-.5)*.0035*near;
        float r=mix(1.2,4.2,wear)*(1.+.4*(1.-near));vec3 c=vec3(0.);
        // Vertical stretch is what makes a rough floor read as wet or polished rather than as a mirror.
        c+=texture2D(mirror,uv).rgb*.22;
        c+=(texture2D(mirror,uv+texel*vec2(0.,1.6)*r).rgb+texture2D(mirror,uv-texel*vec2(0.,1.6)*r).rgb)*.17;
        c+=(texture2D(mirror,uv+texel*vec2(.8,3.6)*r).rgb+texture2D(mirror,uv-texel*vec2(.8,3.6)*r).rgb)*.12;
        c+=(texture2D(mirror,uv+texel*vec2(-1.1,6.)*r).rgb+texture2D(mirror,uv-texel*vec2(-1.1,6.)*r).rgb)*.10;
        float line=smoothstep(.485,.497,max(seam.x,seam.y))*near;
        c=c/(1.+.35*c);
        // Light lines set into the concrete: arrows toward the stage every fourth panel, with a pulse that runs there each bar.
        float ax=abs(vW.x),run=(vW.z+ax*.55)/9.6,w=.030+.0016*d,across=abs(fract(run)-.5)*9.6,inlay=1.-smoothstep(w,w*2.2,abs(across-4.8+w));
        float pulse=pow(.5+.5*cos(6.2831*(run*.25+uPhase*.25)),6.);vec3 lit=mix(vec3(.10,.62,1.),vec3(1.,.16,.62),step(0.,vW.x));
        c+=lit*inlay*(.35+(.6+.6*uBeat)*pulse*uEnergy)*(1.-smoothstep(30.,62.,d));
        gl_FragColor=vec4(c*tint*fres*polish*(1.-.55*wear)*(1.-.7*line)*gain*(1.-smoothstep(60.,105.,d)),1.);}`});
  const mesh=new THREE.Mesh(floor.geometry,mat);mesh.name='ultra-floor-reflection';mesh.position.copy(floor.position);mesh.rotation.copy(floor.rotation);mesh.scale.copy(floor.scale);
  mesh.position.y+=.012;mesh.renderOrder=-1;mesh.visible=false;E.g.add(mesh);
  const cam=new THREE.PerspectiveCamera(),plane=new THREE.Plane(),q=new THREE.Vector4(),clip=new THREE.Vector4(),up=new THREE.Vector3(0,1,0),org=new THREE.Vector3(),dir=new THREE.Vector3(),look=new THREE.Vector3();
  let rt=null,age=1e9,last=null;
  const hidden=()=>{const out=[mesh,floor,E.audience?.group];for(const o of E.g.children)if(/crowd|contact|mezzanines|haze|reflection|ultra-dust/.test(o.name))out.push(o);
    for(const n of ['lab-mezzanines','lab-arena-pools','lab-arena-floor-wash','lab-original-lane-eq','lab-lane-spectrum','lab-all-crowd-contact'])out.push(E.g.getObjectByName(n));return out.filter(Boolean)};
  let hide=null;
  function render(renderer,world,camera,level,w,h){
    const on=level.mirror>0;mesh.visible=on;if(!on){release();return null}
    const tw=Math.max(64,w*level.mirror|0),th=Math.max(64,h*level.mirror|0);
    if(!rt||rt.width!==tw||rt.height!==th){release();rt=new THREE.WebGLRenderTarget(tw,th,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,stencilBuffer:false});target.value=rt.texture;texel.value.set(1/tw,1/th);mesh.visible=true;age=1e9}
    camera.updateMatrixWorld();const moved=!last||last.some((v,i)=>Math.abs(v-camera.matrixWorld.elements[i])>1e-4);
    if(!moved&&++age<level.mirrorEvery)return null;age=0;last=[...camera.matrixWorld.elements];
    const y=E.g.position.y+floor.position.y;
    org.setFromMatrixPosition(camera.matrixWorld);dir.set(0,0,-1).transformDirection(camera.matrixWorld);look.copy(org).add(dir);
    up.set(0,1,0).transformDirection(camera.matrixWorld);
    // Mirrored position and view with an upright camera. The image is therefore flipped vertically, so an
    // off-centre projection (menus shift the view) must be flipped with it.
    cam.position.set(org.x,2*y-org.y,org.z);look.y=2*y-look.y;cam.up.set(-up.x,up.y,-up.z);cam.lookAt(look);
    cam.near=camera.near;cam.far=camera.far;cam.updateMatrixWorld();cam.projectionMatrix.copy(camera.projectionMatrix);cam.projectionMatrix.elements[9]*=-1;
    matrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // Oblique near plane: nothing below the floor may enter the reflection.
    plane.setFromNormalAndCoplanarPoint(dir.set(0,1,0),look.set(0,y+.01,0)).applyMatrix4(cam.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const e=cam.projectionMatrix.elements;q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q));
    e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    hide||=hidden();const off=[],bg=world.background;
    for(const o of hide)if(o.visible){off.push(o);o.visible=false}
    for(const o of world.children)if(o!==E.g&&!o.isLight&&o.visible){off.push(o);o.visible=false}
    const before=renderer.getRenderTarget?.()??null;
    try{world.background=null;renderer.setRenderTarget(rt);renderer.clear(true,true,true);renderer.render(world,cam);const i=renderer.info?.render;return i?{calls:i.calls,triangles:i.triangles}:null}
    finally{world.background=bg;for(const o of off)o.visible=true;renderer.setRenderTarget(before)}
  }
  function release(){rt?.dispose();rt=null;target.value=null;last=null;age=1e9;mesh.visible=false}
  return {mesh,render,release,gain,get target(){return rt}};
}
// Slow dust in the light beams: a single GPU-animated Points draw.
function airDust(E,box,colors){
  const N=900,p=new Float32Array(N*3),c=new Float32Array(N*3),s=new Float32Array(N*2);let seed=99173;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},col=new THREE.Color();
  for(let i=0;i<N;i++){for(let k=0;k<3;k++)p[i*3+k]=box[k][0]+rnd()*(box[k][1]-box[k][0]);col.setHex(colors[rnd()*colors.length|0]);c.set([col.r,col.g,col.b],i*3);s[i*2]=.5+rnd()*rnd()*1.6;s[i*2+1]=rnd()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aColor',new THREE.BufferAttribute(c,3));g.setAttribute('aData',new THREE.BufferAttribute(s,2));
  const u={uTime:{value:0},uH:{value:720},uGain:{value:.5}},size=new THREE.Vector2();
  const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    vertexShader:`attribute vec3 aColor;attribute vec2 aData;uniform float uTime;uniform float uH;varying vec4 vC;
      void main(){float a=aData.y*6.2831;vec3 q=position+vec3(sin(uTime*.11+a)*.9,sin(uTime*.07+a*3.)*.6,cos(uTime*.09+a*2.)*.9);
        vec4 v=modelViewMatrix*vec4(q,1.);float d=max(.1,-v.z),px=aData.x*.11*projectionMatrix[1][1]*uH*.5/d;
        // Fade rather than shrink below a pixel, and never let a mote cover the view.
        gl_PointSize=clamp(px,2.5,12.);vC=vec4(aColor,min(1.,px*px/9.)*smoothstep(3.,9.,d)*(.45+.55*sin(uTime*(.4+aData.y)+a)));gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform float uGain;varying vec4 vC;void main(){vec2 p=gl_PointCoord*2.-1.;float k=max(0.,1.-dot(p,p));gl_FragColor=vec4(vC.rgb,max(0.,vC.a)*k*k*uGain);}`});
  const o=new THREE.Points(g,m);o.name='ultra-dust';o.frustumCulled=false;o.visible=false;o.onBeforeRender=r=>{r.getDrawingBufferSize(size);u.uH.value=r.getRenderTarget?.()?.height||size.y};E.g.add(o);
  return {mesh:o,set(share){o.visible=share>0;g.setDrawRange(0,N*share|0)},tick(t,e){u.uTime.value=t;u.uGain.value=.20+.2*e},dispose(){E.g.remove(o);g.dispose();m.dispose()}};
}
// Club smoke among the people: soft drifting billboards that take the colour of the stage lights. They stand where people stand and
// never reach over the lane. haze is the free part, blended into the dancers by ultra-dance.js.
const SMOKE={neon:{tint:0x4a4f86,a:.60,haze:.86,dark:.50,floor:.80},metal:{tint:0x4c3f42,a:.60,haze:.86,dark:.46,floor:.84},ibiza:{tint:0x8a4a52,a:.40,haze:.58,dark:.54,floor:.70,sun:[1.65,.68,.24],sky:[.20,.15,.30]}};
function crowdSmoke(E,menu){
  const a=E.audience,look=SMOKE[E.style];if(!a?.mesh||!a.uniforms?.uCrowdPools||!look)return null;
  const N=44,S=64,px=new Uint8Array(S*S*4);let seed=4711;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const grids=[4,8,16,32].map(n=>({n,v:Float32Array.from({length:n*n},rnd)})),ease=x=>x*x*(3-2*x);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let s=0,amp=.5;for(const {n,v} of grids){const fx=x/S*n,fy=y/S*n,ix=fx|0,iy=fy|0,u=ease(fx-ix),q=ease(fy-iy),at=(i,j)=>v[(j%n)*n+i%n];s+=amp*((at(ix,iy)*(1-u)+at(ix+1,iy)*u)*(1-q)+(at(ix,iy+1)*(1-u)+at(ix+1,iy+1)*u)*q);amp*=.5}px.fill(s/.9375*255|0,(y*S+x)*4,(y*S+x)*4+3);px[(y*S+x)*4+3]=255}
  const tex=new THREE.DataTexture(px,S,S,THREE.RGBAFormat);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
  const g=new THREE.InstancedBufferGeometry(),pos=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),sd=new THREE.InstancedBufferAttribute(Float32Array.from({length:N},rnd),1);
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aPos',pos);g.setAttribute('aSeed',sd);g.instanceCount=0;
  const u={uTime:{value:0},uGain:{value:look.a},uTint:{value:new THREE.Color(look.tint)},tNoise:{value:tex},uCrowdPools:a.uniforms.uCrowdPools,uCrowdColors:a.uniforms.uCrowdColors};
  const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`attribute vec4 aPos;attribute float aSeed;uniform float uTime;uniform vec4 uCrowdPools[12];uniform vec3 uCrowdColors[12];varying vec2 vP;varying vec3 vL;varying vec3 vD;
      void main(){vP=position.xy;float s=aSeed*6.2831;vec3 q=aPos.xyz+vec3(0.,aPos.w*.42,sin(uTime*.05+s)*aPos.w*.5);q.x+=sign(q.x)*(.5+.5*sin(uTime*.07+s*2.))*aPos.w*.35;
        vec4 wp=modelMatrix*vec4(q,1.);vL=vec3(0.);for(int i=0;i<12;i++){vec2 d=(wp.xz-uCrowdPools[i].xy)/max(uCrowdPools[i].zw,vec2(.1));vL+=uCrowdColors[i]*exp(-1.4*dot(d,d));}vL=min(vL,vec3(1.));
        vec4 v=viewMatrix*wp;vD=vec3(smoothstep(2.5,9.,-v.z),aSeed,uTime);v.xy+=position.xy*aPos.w*vec2(1.,.62);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform sampler2D tNoise;uniform float uGain;uniform vec3 uTint;varying vec2 vP;varying vec3 vL;varying vec3 vD;
      void main(){float r=max(0.,1.-dot(vP,vP));vec2 q=vP*.22+vec2(vD.y*7.,vD.y*3.);float n=texture2D(tNoise,q+vec2(vD.z*.012,-vD.z*.007)).r*.6+texture2D(tNoise,q*2.1-vec2(vD.z*.009,vD.z*.013)).r*.4;
        gl_FragColor=vec4(uTint*.40+vL*.38,r*r*smoothstep(.22,.66,n)*uGain*vD.x);}`});
  const o=new THREE.Mesh(g,m);o.name='ultra-crowd-smoke';o.frustumCulled=false;o.visible=false;o.renderOrder=3;a.group.add(o);let version=-1;
  // The denser the crowd, the less light gets down between people: a density map darkens the floor and the lower bodies.
  const DW=48,DH=96,dens=new Float32Array(DW*DH),dp=new Uint8Array(DW*DH*4),shadeTex=new THREE.DataTexture(dp,DW,DH,THREE.RGBAFormat);shadeTex.minFilter=shadeTex.magFilter=THREE.LinearFilter;
  const shade={tex:{value:shadeTex},box:{value:new THREE.Vector4(0,0,1,1)}},su={tShade:shade.tex,uBox:shade.box,uMax:{value:look.floor}};
  const sg=new THREE.PlaneGeometry(1,1,1,24);sg.rotateX(-Math.PI/2);
  const sm=new THREE.ShaderMaterial({uniforms:su,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    vertexShader:'uniform vec4 uBox;varying vec2 vS;void main(){vec4 p=modelMatrix*vec4(position,1.);vS=(p.xz-uBox.xy)*uBox.zw;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:'uniform sampler2D tShade;uniform float uMax;varying vec2 vS;void main(){gl_FragColor=vec4(0.,0.,0.,texture2D(tShade,vS).r*uMax);}'});
  const floorShade=new THREE.Mesh(sg,sm);floorShade.name='ultra-crowd-shade';floorShade.frustumCulled=false;floorShade.visible=false;floorShade.renderOrder=2;a.group.add(floorShade);
  function shadeFrom(people){
    const pad=3,xs=people.map(p=>p.x),zs=people.map(p=>p.z),x0=Math.min(...xs)-pad,x1=Math.max(...xs)+pad,z0=Math.min(...zs)-pad,z1=Math.max(...zs)+pad,w=x1-x0,h=z1-z0,s=menu?1.1:1.9;dens.fill(0);
    for(const p of people){const cx=(p.x-x0)/w*DW,cz=(p.z-z0)/h*DH,rx=Math.ceil(2.4*s/w*DW),rz=Math.ceil(2.4*s/h*DH);
      for(let j=Math.max(0,cz-rz|0);j<=Math.min(DH-1,cz+rz|0);j++)for(let i=Math.max(0,cx-rx|0);i<=Math.min(DW-1,cx+rx|0);i++){const dx=((i+.5)/DW*w+x0-p.x)/s,dz=((j+.5)/DH*h+z0-p.z)/s;dens[j*DW+i]+=Math.exp(-dx*dx-dz*dz)}}
    // No shade on the edge texels (clamping would smear it) nor beside the lane.
    const lane=menu?-1:Math.min(...xs.map(Math.abs))-1.3;
    for(let j=0;j<DH;j++)for(let i=0;i<DW;i++){const x=(i+.5)/DW*w+x0,off=menu?1:Math.max(0,Math.min(1,(Math.abs(x)-lane)/1.6)),rim=i&&j&&i<DW-1&&j<DH-1?1:0,v=Math.min(1,dens[j*DW+i]/2.6)*off*rim;dp.fill(v*255|0,(j*DW+i)*4,(j*DW+i)*4+4)}
    shadeTex.needsUpdate=true;const P=sg.attributes.position,ys=[...people].sort((p,q)=>p.z-q.z);
    for(let i=0;i<P.count;i++){const row=(i>>1)/24,z=z0+row*h;let y=ys[0].y;for(const p of ys){if(p.z>z)break;y=p.y+.04*p.k}P.setXYZ(i,i&1?x1:x0,y+.03,z)}P.needsUpdate=true;
    a.group.updateWorldMatrix(true,false);const m=a.group.matrixWorld.elements;shade.box.value.set(x0+m[12],z0+m[14],1/w,1/h);
  }
  function place(){const M=a.mesh.instanceMatrix;if(M.version===version)return;version=M.version;
    const people=a.people.map((p,i)=>({k:p.k,x:M.array[i*16+12],y:M.array[i*16+13],z:M.array[i*16+14]})).filter(p=>p.k>0);if(!people.length)return;shadeFrom(people);
    const edge=menu?0:Math.min(...people.map(p=>Math.abs(p.x)))-.4;seed=90210;
    for(let i=0;i<N;i++){const p=people[rnd()*people.length|0],R=(menu?1.5:2.5)*(1+.7*rnd()),x=Math.abs(p.x)+(rnd()-.5)*1.5;pos.setXYZW(i,(p.x<0?-1:1)*(menu?x:Math.max(x,edge+R)),p.y,p.z,R)}
    pos.needsUpdate=true}
  return {mesh:o,look:{...look,shade},floor:floorShade,refresh:place,set(share,on){floorShade.visible=on;if(on)place();o.visible=share>0;g.instanceCount=Math.round(N*Math.min(1,share));if(share>0)place()},tick(t,e){place();u.uTime.value=t;u.uGain.value=look.a*(.8+.35*e)}};
}
// Ibiza at sunset: a low sun over the sea as the main light. Replaces the painted backdrop while Ultra is on and puts the palms against the light.
function sunsetSky(E,menu,haze){
  const sky=E.stage?.getObjectByName('ibiza-backdrop');if(!sky)return null;
  // The horizon is at eye level; x places the sun just beside the performer.
  const at=menu?[-1.35,2.2,.42]:[-6.1,2.3,.87];
  const u={uTime:{value:0},uNight:{value:0},uBeat:{value:0},uHor:{value:new THREE.Vector3(at[0],at[1],1/at[2])},uPlane:{value:menu?-11.1:-54.1}},FAR=menu?26:42;let home=null;
  const m=new THREE.ShaderMaterial({uniforms:u,toneMapped:false,fog:false,side:sky.material.side,
    vertexShader:'varying vec3 vR;void main(){vec4 p=modelMatrix*vec4(position,1.);vR=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform float uPlane;varying vec3 vR;vec3 vW;uniform float uTime;uniform float uNight;uniform float uBeat;uniform vec3 uHor;
      float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
      float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
      float fbm(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*8.7)*.08;}
      vec3 eve(float y){vec3 c=mix(vec3(.98,.50,.21),vec3(.66,.25,.26),smoothstep(0.,.22,y));c=mix(c,vec3(.30,.13,.31),smoothstep(.16,.48,y));c=mix(c,vec3(.095,.065,.225),smoothstep(.40,.80,y));return mix(c,vec3(.022,.026,.085),smoothstep(.75,1.5,y));}
      vec3 late(float y){vec3 c=mix(vec3(.34,.17,.24),vec3(.105,.085,.23),smoothstep(0.,.20,y));c=mix(c,vec3(.030,.036,.125),smoothstep(.15,.60,y));return mix(c,vec3(.010,.013,.050),smoothstep(.5,1.3,y));}
      vec3 air(float y){return mix(eve(y),late(y),uNight);}
      void main(){
        // The sky hangs far behind the stage, but is composed as seen on a plane just behind the performer: the sun stays beside the DJ in every view.
        vW=cameraPosition+(vR-cameraPosition)*((cameraPosition.z-uPlane)/(cameraPosition.z-vR.z));vec2 p=(vW.xy-uHor.xy)*uHor.z;float glow=1.-.90*smoothstep(.35,.95,uNight);vec2 s=p-vec2(0.,3.4-7.6*uNight);float d=length(s),y=p.y/21.;vec3 c;
        if(p.y>0.){
          c=air(y);float side=smoothstep(6.,60.,abs(p.x));c=mix(c,c*vec3(.42,.44,.86),side*.85);
          vec2 sg=p*1.1,si=floor(sg);float st=h1(si+3.);c+=vec3(.75,.80,1.)*step(.955,st)*(1.-smoothstep(.03,.12,length(fract(sg)-.5-.3*vec2(sin(st*900.),cos(st*700.)))))*smoothstep(mix(.55,.10,uNight),mix(1.,.45,uNight),y)*.8;
          c+=vec3(1.,.46,.14)*(exp(-d*.10)*.42+exp(-d*.30)*.80)*glow;
          // Long cloud banks, lit from below near the sun and violet further away.
          vec2 q=vec2(p.x*.055+uTime*.0022,p.y*.30);float n=y>.02&&y<1.25?fbm(q+fbm(q*1.7)*.5):0.,k=smoothstep(.50,.74,n)*smoothstep(.02,.16,y)*(1.-smoothstep(.75,1.25,y)),low=smoothstep(.50,.62,n)-smoothstep(.60,.78,n);
          vec3 dark=mix(vec3(.24,.10,.21),vec3(.045,.038,.12),smoothstep(.2,.8,y))*(1.-.55*uNight),fire=vec3(1.25,.48,.22)*exp(-d*.055)*glow;c=mix(c,dark+fire*(.25+.75*low),k*.72);
          float sun=1.-smoothstep(3.0,3.22,d);c=mix(c,mix(vec3(2.1,1.02,.36),vec3(2.5,1.75,.85),smoothstep(-3.,3.,s.y)),sun*(1.-.55*k));
          // Birds, now and then, in loose order across the light.
          float bt=mod(uTime*.6,95.)-34.;if(p.y>6.&&p.y<14.&&uNight<1.)for(int i=0;i<5;i++){float k=float(i);vec2 b=p-vec2(bt+k*1.9-abs(k-2.)*.7,9.5+sin(k*4.+uTime*.35)*.8+k*.35);float w=.42+.05*k,q=abs(b.x)/w,wing=(.16+.20*sin(uTime*5.+k*2.1))*q-.10*q*q;c=mix(c,vec3(.10,.05,.10),(1.-smoothstep(.035,.09,abs(b.y-wing*w*2.)))*step(q,1.)*.85*(1.-uNight));}
          // Two island ridges in the haze.
          float r1=max(0.,(fbm(vec2(p.x*.055+4.,1.))-.36)*8.)*smoothstep(5.,18.,abs(p.x+1.)),r2=max(0.,(fbm(vec2(p.x*.10+31.,5.))-.42)*9.)*smoothstep(18.,46.,abs(p.x-6.));
          c=mix(c,(vec3(.50,.20,.21)+vec3(.35,.13,.03)*exp(-abs(p.x)*.05))*mix(vec3(1.),vec3(.16,.20,.42),uNight),(1.-smoothstep(r1-.12,r1+.12,p.y))*step(.05,r1)*.80);c=mix(c,vec3(.20,.09,.16)*mix(vec3(1.),vec3(.12,.18,.36),uNight),(1.-smoothstep(r2-.10,r2+.10,p.y))*step(.05,r2)*.90);
        }else{
          float dep=-p.y,z=dep/34.;c=mix(mix(vec3(.58,.27,.22),vec3(.055,.085,.15),smoothstep(0.,.55,z)),mix(vec3(.10,.085,.17),vec3(.012,.022,.060),smoothstep(0.,.5,z)),uNight);c=mix(c,c*vec3(.45,.55,.85),smoothstep(10.,70.,abs(p.x))*.7);
          float persp=1./(dep+1.2);vec2 q=vec2(p.x*persp*3.4,persp*62.);float wv=ns(q*vec2(1.6,1.)+vec2(0.,uTime*.55))*.6+ns(q*vec2(4.,2.2)-vec2(uTime*.22,-uTime*.7))*.4;c*=.72+.56*wv;
          float path=exp(-pow(abs(p.x)/(3.2+dep*.42),2.)),gl=smoothstep(.60-.12*path,.80,wv);c+=mix(vec3(1.55,.70,.24),vec3(.20,.13,.20),uNight)*path*(.20+1.15*gl)*(1.-.45*smoothstep(0.,1.,z))+mix(vec3(.55,.22,.12),vec3(.10,.12,.26),uNight)*gl*.22*(1.-path);
          c=mix(mix(vec3(1.05,.52,.22),vec3(.30,.16,.22),uNight)*(.45+.55*exp(-abs(p.x)*.05)),c,smoothstep(0.,.7,dep));
        }
        // Boats at anchor: hull, mast, furled or set sail, and a light at the masthead after sunset.
        if(p.y>-5.&&p.y<5.5)for(int i=0;i<4;i++){float k=float(i),s=i==0?1.25:i==1?.85:i==2?1.0:.62;vec2 b=(p-vec2(i==0?15.5+sin(uTime*.021)*2.:i==1?-20.:i==2?27.:-9.5+uTime*.012-floor(uTime*.012/60.)*60.,(i==0?-.55:i==2?-.40:-.18)+.05*sin(uTime*.8+k*2.)))/s;float roll=.02*sin(uTime*.7+k);b.x+=b.y*roll;
          float hull=step(abs(b.x+.10*b.y),1.15+.55*b.y)*step(-.12,b.y)*step(b.y,.28+.10*b.x*b.x),mast=(1.-smoothstep(.03,.07,abs(b.x)))*step(0.,b.y)*step(b.y,3.3),set=i==0||i==3?1.:0.;
          float sailA=set*step(.06,b.x)*step(b.x,(3.1-b.y)*.42)*step(.42,b.y),sailB=set*step(b.x,-.06)*step(-(2.7-b.y)*.36,b.x)*step(.42,b.y);vec3 dark=mix(vec3(.14,.065,.10),vec3(.02,.025,.06),uNight);
          c=mix(c,mix(vec3(.74,.36,.24),vec3(.10,.11,.20),uNight),max(sailA,sailB)*.9);c=mix(c,dark,max(hull,mast)*.95);float refl=step(abs(b.x),1.1)*step(b.y,-.12)*exp(min(0.,b.y*1.6))*.45*ns(vec2(b.x*2.,b.y*9.+uTime));c=mix(c,dark,refl);
          c+=vec3(1.,.72,.40)*exp(-length(b-vec2(0.,3.3))*9.)*uNight*1.6+vec3(1.,.55,.22)*exp(-length((b-vec2(.4,.22))*vec2(1.,2.))*7.)*(.15+uNight);}
        gl_FragColor=vec4(c*(1.+.03*uBeat),1.);}`});
  const order=sky.renderOrder;let on=false,saved=null,palms=null,drawn=-1;const tint=new THREE.Color(.40,.34,.36),look=SMOKE.ibiza,mix=(a,b,n)=>a.map((v,i)=>v+(b[i]-v)*n);
  // Evening to night over the song: sky and sea in the shader, people, palms, rig and floor by colour.
  function dusk(n,shade){u.uNight.value=n;if(root.BBUltraIbiza)root.BBUltraIbiza.night.value=n;if(Math.abs(n-drawn)<.004)return;drawn=n;
    if(palms)for(const [k,c] of palms){const f=k===floorMat?[1-.55*n,1-.50*n,1-.30*n]:[tint.r*(1-.55*n),tint.g*(1-.45*n),tint.b*(1-.15*n)];k.color.setRGB(c.r*f[0],c.g*f[1],c.b*f[2])}
    haze({...look,shade,tint:new THREE.Color(look.tint).lerp(new THREE.Color(0x3a3c66),n),sun:mix(look.sun,[.16,.10,.20],n),sky:mix(look.sky,[.13,.16,.34],n)})}
  let floorMat=null;
  return {set(v){on=v;sky.renderOrder=v?9:order;if(v&&home===null){home=sky.position.z;sky.position.z-=FAR/(E.stage.scale.z||1)}if(!v){if(home!==null){sky.position.z=home;home=null}if(root.BBUltraIbiza)root.BBUltraIbiza.night.value=0;if(saved&&sky.material===m)sky.material=saved;saved=null;drawn=-1;if(palms)for(const [k,c] of palms)k.color.copy(c);palms=null}},
    tick(t,beat,done=0,shade){if(!on)return;const q=Math.max(0,Math.min(1,(done-.12)/.76));u.uTime.value=t%3600;u.uBeat.value=beat;if(sky.material!==m){saved=sky.material;sky.material=m;
        if(palms)for(const [k,c] of palms)k.color.copy(c);palms=new Map();E.g.traverse(o=>{let a=o;while(a&&a.name!=='ibiza-palm'&&a.name!=='audience-overhead-truss')a=a.parent;if(a&&o.material?.color&&!o.material.transparent&&!palms.has(o.material)){palms.set(o.material,o.material.color.clone())}});
        floorMat=E.g.getObjectByName('neon-hall-floor')?.material;if(floorMat?.color)palms.set(floorMat,floorMat.color.clone());drawn=-1}
      dusk(q*q*(3-2*q),shade)}};
}
// Crowd barriers along the open aisle and in front of the first row: they explain why the floor there is empty. One instanced draw of
// galvanised sections (2.3 x 1.1 m, scaled with the crowd), a little uneven, always between the people and the lane.
function crowdFence(E,menu){
  const a=E.audience,f=menu?1.25:2.2,W=2.3*f,H=1.1*f;if(!a?.mesh||!a.uniforms?.uCrowdPools)return null;
  const P=[],N=[],I=[];
  const tube=(p,q,rad,n)=>{const d=new THREE.Vector3().subVectors(q,p).normalize(),u=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),s=new THREE.Vector3().crossVectors(d,u).normalize(),t=new THREE.Vector3().crossVectors(d,s),b=P.length/3;
    for(const c of [p,q])for(let i=0;i<n;i++){const g=i/n*Math.PI*2,x=s.clone().multiplyScalar(Math.cos(g)).addScaledVector(t,Math.sin(g));N.push(x.x,x.y,x.z);x.multiplyScalar(rad).add(c);P.push(x.x,x.y,x.z)}
    for(let i=0;i<n;i++){const j=(i+1)%n;I.push(b+i,b+j,b+n+j,b+i,b+n+j,b+n+i)}},v=(x,y,z)=>new THREE.Vector3(x*f,y*f,z*f);
  tube(v(-1.13,1.08,0),v(1.13,1.08,0),.024*f,6);tube(v(-1.13,.17,0),v(1.13,.17,0),.02*f,5);
  for(const x of [-1.13,1.13])tube(v(x,.02,0),v(x,1.08,0),.024*f,6);
  for(let i=1;i<15;i++)tube(v(-1.13+i*2.26/15,.17,0),v(-1.13+i*2.26/15,1.08,0),.0095*f,4);
  for(const x of [-.8,.8]){tube(v(x,.025,-.3),v(x,.025,.3),.022*f,5);tube(v(x,.02,0),v(x,.17,0),.02*f,5)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);
  const m=new THREE.ShaderMaterial({uniforms:{uCrowdPools:a.uniforms.uCrowdPools,uCrowdColors:a.uniforms.uCrowdColors,uSteel:{value:new THREE.Color(E.style==='ibiza'?0xb89a86:E.style==='metal'?0x8d8688:0x8590b4)},uH:{value:H}},side:THREE.DoubleSide,toneMapped:false,
    vertexShader:`uniform vec4 uCrowdPools[12];uniform vec3 uCrowdColors[12];uniform float uH;varying vec3 vL;varying vec3 vN;varying vec3 vE;varying float vY;
      void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vL=vec3(0.);for(int i=0;i<12;i++){vec2 d=(w.xz-uCrowdPools[i].xy)/max(uCrowdPools[i].zw,vec2(.1));vL+=uCrowdColors[i]*exp(-1.8*dot(d,d));}vL=min(vL,vec3(1.15));
        vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vE=cameraPosition-w.xyz;vY=position.y/uH;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform vec3 uSteel;varying vec3 vL;varying vec3 vN;varying vec3 vE;varying float vY;
      void main(){vec3 n=normalize(vN),e=normalize(vE);float up=.12+.88*smoothstep(.05,1.,vY),key=max(0.,dot(n,normalize(vec3(0.,.75,-.66)))),sp=pow(max(0.,dot(reflect(-e,n),normalize(vec3(0.,.5,-.87)))),18.);
        float far=1.-.45*smoothstep(12.,45.,length(vE));gl_FragColor=vec4((uSteel*(.11+.46*key)+vL*(.10+.50*key+.9*sp)+uSteel*sp*.35)*up*far,1.);}`});
  const MAX=48,o=new THREE.InstancedMesh(g,m,MAX);o.name='ultra-crowd-fence';o.frustumCulled=false;o.visible=false;o.count=0;a.group.add(o);
  const d=new THREE.Object3D(),wob=(i,k)=>{const x=Math.sin(i*37.7+k*11.3)*9173.1;return x-Math.floor(x)-.5};let version=-1;
  function place(){const M=a.mesh.instanceMatrix;if(M.version===version)return;version=M.version;const A=M.array;let edge=1e9,x1=0,z0=1e9,z1=-1e9,n=0;const feet=[];
    a.people.forEach((p,i)=>{if(!(p.k>0))return;const x=Math.abs(A[i*16+12]),z=A[i*16+14];edge=Math.min(edge,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);feet.push([z,A[i*16+13]+.04*p.k])});
    if(x1<=0)return;feet.sort((p,q)=>p[0]-q[0]);
    // The hall floor slopes: take the height from the people standing at the same depth.
    const ground=z=>{let i=0;while(i<feet.length-1&&feet[i+1][0]<z)i++;const [za,ya]=feet[i],[zb,yb]=feet[Math.min(feet.length-1,i+1)];return zb>za?ya+(yb-ya)*Math.max(0,Math.min(1,(z-za)/(zb-za))):ya};
    const x0=edge-.36*f,front=z0-.55*f,put=(x,z,turn)=>{if(n>=MAX)return;const y=ground(z),tilt=turn?Math.atan2(ground(z+W/2)-ground(z-W/2),W):0;d.position.set(x+wob(n,1)*.05*f,y,z+wob(n,2)*.05*f);d.rotation.set(0,turn+wob(n,3)*.035,-tilt);d.updateMatrix();o.setMatrixAt(n++,d.matrix)};
    if(menu)for(let x=-x1-W/2;x<x1+W;x+=W*1.01)put(x,front,0);
    else for(const s of [-1,1]){for(let x=x0+W/2;x<x1+W*.6;x+=W*1.01)put(s*x,front,0);for(let z=front+W/2;z<z1+W;z+=W*1.01)put(s*x0,z,Math.PI/2)}
    o.count=n;o.instanceMatrix.needsUpdate=true}
  return {mesh:o,place,set(on){o.visible=on;if(on)place()}};
}
// The adult stage is built several times life size; these keep the crowd in proportion to the performers.
/* Menu portrait: the performers fill whatever part of the screen the menu panel leaves free. Boxes are in the performers' own metres. */
const HERO={'ultra-performance':{c:[0,1.30,.15],w:1.34,h:.86},'ultra-band-set':{c:[0,1.98,-.55],w:2.0,h:1.22}};
function heroCamera(){
  const S=new THREE.Vector3(),k=new THREE.Vector3(),now={x:0,y:0,p:0,on:false};let last=null;
  /** free = largest empty areas [{x,y,w,h}] in CSS pixels. Returns a camera pose and view offset, or null when nothing useful fits. */
  return {now,pose(E,free,W,H,t,still){
    const g=E.performerStage?.children.find(o=>o.visible&&HERO[o.name]);if(!g){now.on=false;return null}const B=HERO[g.name];
    g.updateWorldMatrix(true,false);k.setFromMatrixScale(g.matrixWorld);S.set(...B.c).applyMatrix4(g.matrixWorld);const hw=B.w*Math.abs(k.x),hh=B.h*Math.abs(k.y);
    let best=null;for(const f of free){const p=Math.min(f.w/(2*hw),f.h/(2*hh));if(!best||p>best.p)best={p,x:f.x+f.w/2,y:f.y+f.h*.42}}
    if(!best||best.p*2*hh<105){now.on=false;return null}
    // A new screen glides into place; the first one is simply there.
    const dt=last===null?0:Math.max(0,Math.min(.1,t-last)),e=now.on&&!still?1-Math.exp(-dt*3.6):1;last=t;for(const n of ['x','y','p'])now[n]+=(best[n]-now[n])*e;now.on=true;
    const m=still?0:t,D=17,yaw=.13*Math.sin(m*.16)+.05*Math.sin(m*.071+1),up=-.022+.010*Math.sin(m*.11+2),fov=Math.max(9,Math.min(62,2*Math.atan(H/(2*D*now.p*(1+.03*Math.sin(m*.13))))*180/Math.PI));
    return {x:S.x+Math.sin(yaw)*Math.cos(up)*D,y:S.y+Math.sin(up)*D,z:S.z+Math.cos(yaw)*Math.cos(up)*D,aimX:S.x,aimY:S.y,aimZ:S.z,fov,ox:W/2-now.x,oy:H/2-now.y,hw,hh};
  }};
}
const CROWD_SCALE={game:2.2,menu:1.25};
function makeVenue(E,{dj,arena,crowd,menu=false,act,lead}={}){
  const floor=E.g.getObjectByName('neon-hall-floor'),neon=E.style==='neon',ibiza=E.style==='ibiza';
  const key=dj?performerKey(dj.material,ibiza?0xffdcb4:neon?0xffe4cc:0xa88672,neon?0x86a8ff:ibiza?0x9fdcdc:0xb9c6e0):null;
  // Neon first (GRAPHICS_ROADMAP.md): Ibiza and Metal get HDR, grading and performer light, not venue changes yet.
  if(floor&&!floor.material.transparent)floor.renderOrder=8; // after what stands on it
  const mirror=neon&&floor?mirrorFloor(E,floor,0xdfe8ff):null;
  const dust=neon?airDust(E,menu?[[-10,10],[3.2,8],[-7,5]]:[[-17,17],[3.6,13],[-48,-6]],[0x9fd0ff,0xcfe0ff,0xffc48a,0xc79bff]):null;
  const smoke=crowdSmoke(E,menu);
  const fence=crowdFence(E,menu);
  const sides=root.BBUltraSides?.mount(E,{menu});
  const hall=ibiza?root.BBUltraIbiza?.mount(E,{menu}):E.style==='metal'?root.BBUltraMetal?.mount?.(E,{menu}):null;
  const sunset=ibiza&&root.BBUltraNeon?sunsetSky(E,menu,l=>crowd?.setHaze?.(l)):null;
  const people=crowdLight(E,crowd?.material,E.audience?.mesh?.material,menu?-6:-49);
  let active=false,level=desktop[0];const wash=(CROWD_LIGHT[E.style]||CROWD_LIGHT.neon).slice(1,3).map(c=>new THREE.Color(c).toArray());
  const remake=root.BBUltraNeon&&E.style==='metal'?root.BBUltraNeon.mountMetal(E,{menu,act,lead}):root.BBUltraNeon&&root.BBUltraPerformers?.[E.style]?root.BBUltraNeon[neon?'mount':'mountPerformer'](E,{menu}):null;remake?.set(false);
  return {mirror,dust,smoke,fence,key,remake,get active(){return active},
    set(on,next){active=on;if(next)level=next;key?.set(on);remake?.set(on,level);people.set(on);crowd?.setModels?.(on&&remake?root.BBUltraCrowd?.[E.style]:null);E.audience?.setScale?.(on&&remake?CROWD_SCALE[menu?'menu':'game']:1);dust?.set(on?level.dust:0);smoke?.set(on&&remake?level.vol*1.5:0,!!(on&&remake));fence?.set(!!(on&&remake));sides?.set(!!(on&&remake));hall?.set(!!(on&&remake),level);sunset?.set(!!(on&&remake));if(on&&smoke)crowd?.setHaze?.(smoke.look);if(!on)mirror?.release()},
    tick(ph,e,t,moving=true,done=0,playing=moving,dur=0){if(!active)return;remake?.tick(ph,e,t,moving&&playing);hall?.tick(ph,e,t,moving&&playing,done>0&&dur>0?{moving,dur,left:dur*(1-done)}:null);const pulse=Math.pow(1-((ph%1+1)%1),3);key?.pulse(pulse);people.pulse(pulse*e);root.BBUltraPerformer?.light?.(E.style,wash,ph,e,t,moving&&playing);sunset?.tick(t,pulse*e,done,smoke?.look.shade);dust?.tick(t,e);if(smoke?.floor.visible){smoke.refresh();fence?.place()}if(smoke?.mesh.visible)smoke.tick(t,e);if(mirror)mirror.gain.value=1.5+.3*e;
      // Beam strength is owned by the Detailed venue; scale what it just wrote.
      const b=arena?.beamUniforms;if(b)b.uGain.value*=.55+.75*level.vol;},
    reflect(renderer,world,camera,w,h){return active&&mirror?mirror.render(renderer,world,camera,level,w,h):null}};
}
return {heroCamera,ladders,tier,nextLevel,profile,startLevel,SETTLE,pilot,listener,pace,PostFX,makeVenue};
});
