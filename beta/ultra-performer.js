/* MIDI-Beat Ultra performers: GPU-skinned people with two-bone arm IK. Visual only.
 * The performer reads a beat phase and an energy value; it never touches audio, input, score or timing. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltraPerformer=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
const THREE=root.THREE;if(!THREE)return {};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)};
function decode(d){
  const s=atob(d.data),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
  const n=d.vertices,g=new THREE.BufferGeometry();let o=0;const cut=(T,k)=>{const a=new T(b.buffer.slice(o,o+n*k*T.BYTES_PER_ELEMENT));o+=a.byteLength;return a};
  const q=cut(Uint16Array,3),p=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)p[i*3+k]=d.min[k]+q[i*3+k]/65535*(d.max[k]-d.min[k]);
  const pad=(a,k)=>{const r=new a.constructor(n*4);for(let i=0;i<n;i++)for(let j=0;j<k;j++)r[i*4+j]=a[i*k+j];return r};
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(pad(cut(Int8Array,3),3),4,true));
  g.setAttribute('tone',new THREE.BufferAttribute(pad(cut(Uint8Array,3),3),4,true));const m=cut(Uint8Array,1),ao=cut(Uint8Array,1),surf=new Uint8Array(n*4);for(let i=0;i<n;i++){const w=m[i]%40;surf[i*4]=w<5?m[i]-w:m[i];surf[i*4+1]=ao[i];surf[i*4+2]=w<5?w:0}
  g.setAttribute('surf',new THREE.BufferAttribute(surf,4,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(cut(Uint8Array,4),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(cut(Uint8Array,4),4,true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.buffer.slice(o,o+=d.triangles*6)),1));
  // Expressions: offsets for the head's vertices only, spread out to one attribute per expression.
  const F=d.face,fid=new Uint16Array(b.buffer.slice(o,o+F.count*2)),fd=new Int8Array(b.buffer,o+F.count*2);F.names.forEach((name,k)=>{const a=new Int8Array(n*4);for(let i=0;i<F.count;i++)for(let j=0;j<3;j++)a[fid[i]*4+j]=fd[i*F.names.length*3+k*3+j];g.setAttribute('f_'+name,new THREE.BufferAttribute(a,4,true))});
  g.boundingSphere=new THREE.Sphere(V(0,d.height*.55,0),d.height*.95);return g;
}
// One forward-lit shader for every surface: skin with soft terminator, cloth sheen, hair highlight, metal and LEDs.
function material(light){
  const L=light||{},c=v=>({value:new THREE.Color(v)}),v=(x,y,z)=>({value:V(x,y,z).normalize()});
  const u={dye:{value:[0,1,2,3,4].map(()=>V(1,1,1))},pattern:{value:new THREE.Vector4()},print:{value:null},printAt:{value:new THREE.Vector4(0,1,0,-1)},inkA:{value:V()},inkB:{value:V()},patternCol:{value:V()},paint:{value:null},paintAt:{value:V(0,1,0)},iris:{value:new THREE.Color(.2,.15,.1)},eyeR:{value:.0125},face2:{value:V()},keyDir:v(-.55,.62,.72),keyCol:c(L.key??0xffe2c8),fillDir:v(.85,.15,.50),fillCol:c(L.fill??0x5f86ff),rimLDir:v(-.72,.42,-.72),rimLCol:c(L.rimL??0xff9a4d),rimRDir:v(.75,.40,-.70),rimRCol:c(L.rimR??0x58b8ff),sky:c(L.sky??0x3a4468),ground:c(L.ground??0x2a1838),glowCol:c(L.glow??0x26d9ff),washDirA:v(-.8,.3,.5),washDirB:v(.8,.3,.5),washA:{value:V()},washB:{value:V()},keyGain:{value:1},pump:{value:1},beat:{value:0},mask:{value:1},jaw:{value:0},face:{value:new THREE.Vector4()},faceScale:{value:0},gaze:{value:new THREE.Vector2()},lowLash:{value:0},eyeL:{value:V(0,-9,0)},detail:{value:new THREE.Vector4(-9,0,0,0)},hair:{value:new THREE.Vector4(0,-1,0,0)},flow:{value:new THREE.Vector4()}};
  return new THREE.ShaderMaterial({name:'ultra performer',uniforms:u,skinning:true,extensions:{derivatives:true},side:THREE.DoubleSide,toneMapped:false,
    vertexShader:`uniform vec3 dye[5];varying float vG;uniform vec3 face2,paintAt;attribute vec3 f_grit;attribute vec3 f_sing;attribute vec3 f_smirk;varying float vF;varying vec3 vT;varying vec3 vB;uniform float jaw,faceScale,lowLash;uniform vec4 face;uniform vec2 gaze;uniform vec3 eyeL;uniform vec4 hair,flow;attribute vec3 f_smile;attribute vec3 f_blink;attribute vec3 f_brow;attribute vec3 f_frown;attribute vec3 f_jaw;attribute vec4 tone;attribute vec4 surf;varying vec3 vN;varying vec3 vP;varying vec3 vTone;varying float vM;varying float vA;varying vec3 vO;varying float vS;
      #include <skinning_pars_vertex>
      void main(){
        #include <skinbase_vertex>
        vec3 objectNormal=normal.xyz;
        #include <skinnormal_vertex>
        vec3 transformed=position;
        transformed+=(f_smile*face.x+f_blink*face.y+f_brow*face.z+f_frown*face.w+f_jaw*jaw+f_grit*face2.x+f_sing*face2.y+f_smirk*face2.z)*faceScale;
        // Glances: the eyeballs turn in their sockets.
        if(abs(surf.x*255.-160.)<20.){vec3 ec=vec3(position.x<0.?-eyeL.x:eyeL.x,eyeL.yz),r=position-ec;if(length(r)<.0185){r.xz=vec2(r.x*cos(gaze.x)+r.z*sin(gaze.x),r.z*cos(gaze.x)-r.x*sin(gaze.x));r.yz=vec2(r.y*cos(gaze.y)+r.z*sin(gaze.y),r.z*cos(gaze.y)-r.y*sin(gaze.y));transformed=ec+r;}}
        // The lower lashes of the model are a solid black band; where the picture has its own fine ones the band goes in behind the lid.
        if(lowLash>0.&&abs(surf.x*255.-120.)<1.&&position.y<eyeL.y-.0015&&length(vec3(abs(position.x),position.yz)-eyeL)<.030)transformed.z-=lowLash;
        // Loose hair trails the head: more toward the tips, never inward through the neck; the beard stays put. hair = top, bottom, axis z, amount.
        if(hair.w>0.&&abs(surf.x*255.-120.)<1.){float k=clamp((hair.x-position.y)/(hair.x-hair.y),0.,1.);k*=k*hair.w*(1.-(1.-smoothstep(.065,.085,abs(position.x)))*smoothstep(hair.z+.03,hair.z+.06,position.z));
          vec2 r=position.xz-vec2(0.,hair.z),o=normalize(r+vec2(0.,1e-5));vec3 f=flow.xyz*k;f.xz-=o*min(0.,dot(f.xz,o))*.8;f.xz+=vec2(r.y,-r.x)*flow.w*k;transformed+=f;}
        #include <skinning_vertex>
        vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);
        // Where the face picture lies: skin that looks forward, not the inside of the mouth. vT and vB carry the head's own directions for the relief.
        vF=paintAt.z*step(surf.x*255.,20.)*smoothstep(.10,.40,normal.z)*smoothstep(0.,.02,tone.g);
        #ifdef USE_SKINNING
        vT=mat3(modelMatrix)*(skinMatrix*vec4(1.,0.,0.,0.)).xyz;vB=mat3(modelMatrix)*(skinMatrix*vec4(0.,1.,0.,0.)).xyz;
        #endif
        vG=surf.z*255.;vTone=tone.rgb*dye[int(vG+.5)];vM=surf.x*255./40.;vA=surf.y;vS=surf.w;vO=position;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform vec4 pattern,face,printAt;uniform sampler2D print;uniform vec3 inkA,inkB;uniform vec3 patternCol;varying float vG;uniform sampler2D paint;uniform vec3 paintAt,iris,eyeL;uniform float eyeR;varying float vF;varying vec3 vT;varying vec3 vB;uniform vec3 keyDir,keyCol,fillDir,fillCol,rimLDir,rimLCol,rimRDir,rimRCol,sky,ground,glowCol;uniform float beat,mask,keyGain,pump;uniform vec3 washDirA,washDirB,washA,washB;uniform vec4 detail;
      varying vec3 vN;varying vec3 vP;varying vec3 vTone;varying float vM;varying float vA;varying vec3 vO;varying float vS;
      float is(float k){return max(0.,1.-abs(vM-k)*2.);}
      float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
      float ggx(vec3 N,vec3 H,vec3 Vw,float r){float a=r*r,d=max(dot(N,H),0.);d=d*d*(a*a-1.)+1.;return a*a/(3.1416*d*d)*(.25/max(.2,dot(N,Vw)));}
      void main(){
        vec3 Vw=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,Vw)<0.&&!gl_FrontFacing)N=-N;
        float skin=is(0.),cloth=is(1.),leather=is(2.),hair=is(3.),eye=is(4.),metal=is(5.),glow=is(6.);
        // Zip and LED piping are drawn per pixel, so they stay crisp at any mesh density.
        float px=fwidth(vO.y)+.0004,body=cloth*step(abs(vO.x),detail.y);vec3 vC=vTone*(1.+.68*body*step(detail.x,vO.y)*step(.05,detail.y));
        float pipe=body*(1.-smoothstep(.0028,.0028+px,abs(vO.y-detail.x)));glow=max(glow,pipe);cloth*=1.-pipe;
        float zx=cloth*step(0.,vO.z)*step(detail.z,vO.y)*step(vO.y,detail.w),zip=zx*(1.-smoothstep(.0030,.0030+fwidth(vO.x),abs(vO.x)));zip*=.65+.35*step(.5,fract(vO.y*190.));
        metal=max(metal,zip);cloth*=1.-zip;vC=mix(vC,vec3(.62,.64,.70),zip);vC*=1.-.35*zx*smoothstep(.0075,.0045,abs(vO.x))*(1.-zip);
        // The face: skin, make-up, hairs and scars from the picture's upper half, relief and sheen from the lower.
        // Both are skipped for everything that is not face or eye, so clothes and hair cost what they did before.
        vec2 fe=abs(vec2(vO.x,paintAt.x-vO.y)/paintAt.y);float fw=vF*skin*(1.-smoothstep(.84,.97,max(fe.x,fe.y))),sheen=0.;vec2 fdx=dFdx(vO.xy),fdy=dFdy(vO.xy);
        if(fw>.004){
          // A closing lid stretches the line painted along its edge over the whole eye: take the picture from a little higher up instead.
          vec2 lid=vec2(abs(vO.x)-eyeL.x,vO.y-eyeL.y);float up=min(1.,face.y*1.5)*(1.-smoothstep(.016,.024,abs(lid.x)))*smoothstep(-.002,.001,lid.y)*(1.-smoothstep(.006,.016,lid.y))*.0052;
          vec2 fu=vec2(vO.x,paintAt.x-vO.y-up)/(2.*paintAt.y)+.5;fu.y=clamp(fu.y,.004,.996)*.5;vec2 fs=vec2(.36,-.18)/paintAt.y; // a little sharper than the pixel size, so brows and lashes hold at stage distance
          #if __VERSION__>=300
          vec3 fc=textureGrad(paint,fu,fdx*fs,fdy*fs).rgb,fRel=textureGrad(paint,fu+vec2(0.,.5),fdx*fs,fdy*fs).rgb;
          #else
          vec3 fc=texture2D(paint,fu).rgb,fRel=texture2D(paint,fu+vec2(0.,.5)).rgb;
          #endif
          vC=mix(vC,fc,fw);vec2 fg=(fRel.xy-.502)*fw*2.2;N=normalize(N-normalize(vT)*fg.x-normalize(vB)*fg.y);sheen=(fRel.z-.42)*fw;
        }
        // The eye is drawn per pixel: iris with fibres and a dark ring, pupil, and shade under the upper lid.
        float catchL=0.;if(eye>.5&&abs(vO.z-eyeL.z)<eyeR*1.35){
          vec2 er=vec2(abs(vO.x)-eyeL.x,vO.y-eyeL.y)/eyeR;float el=length(er-vec2(.04,0.)),ew=(abs(fdx.x)+abs(fdy.y))/eyeR+.01;
          // Seen from the hall an eye is a few pixels: ring, pupil and lid shade would fill all of it, so they fade and the white takes over.
          float ef=min(1.,ew*1.8);if(length(er)<1.15){vec3 ec=mix(vec3(.80,.79,.80)*(1.+.42*ef),vec3(.72,.52,.48),smoothstep(.62,1.,el)*.6*(1.-ef));ec=mix(iris*1.35*(.62+.75*smoothstep(.20,.46,el)*(.72+.28*sin(atan(er.y,er.x-.04)*23.))),ec,smoothstep(.50-ew*.6,.50+ew*.6,el));ec*=1.-.75*(1.-.85*ef)*(1.-smoothstep(.0,.075+ew,abs(el-.49)));ec*=mix(smoothstep(.17-ew,.17+ew,el)*.97+.03,smoothstep(-.1,.42,el)*.75+.25,ef);
          vC=ec*mix(1.,mix(.62,.95,ef),smoothstep(-.02,.62,er.y));catchL=(1.-smoothstep(.075-ew*.5,.105+ew*.5,length(er-vec2(.17,.21))))/(1.+ew*2.);}
        }
        // The outfit's pattern on the top: 1 stripes, 2 checks, 3 acid wash, 4 pinstripes, 5 sequins. It fades to its own average when it gets finer than the picture.
        vec3 facet=vec3(0.);float sequin=0.;if(pattern.x>4.5&&vG>.5&&vG<1.5){// Small round mirrors, each hanging at its own angle. Far away several share one, so that they glitter instead of shimmering.
          float s=pattern.y,far=max(1.,1.6*max(fwidth(vO.x)+fwidth(vO.z)*.6,fwidth(vO.y))/s);s*=exp2(ceil(log2(far)-.001));vec2 q=vec2(vO.x+vO.z*.6*sign(vO.x),vO.y)/s;q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q)-.5;
          facet=fract(sin(vec3(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3)),dot(id,vec2(113.5,271.9))))*43758.5453)-.5;sequin=mix(1.,1.-smoothstep(.40,.50,length(f)),step(far,1.5));vC=mix(vC,patternCol*(.42+.58*vA)*(.70+.7*facet.z)*(1.-.45*smoothstep(.36,.52,length(f))*step(far,1.5)),pattern.z);}
        else if(pattern.x>.5&&vG>.5&&vG<1.5){float s=pattern.y,w=fwidth(vO.y)/s+fwidth(vO.x)/s+.02,fine=1.-smoothstep(.25,.6,w);vec2 q=vec2(vO.x+vO.z*.35,vO.y)/s,l=abs(fract(q)-.5)*2.;vec2 b=smoothstep(.5-w,.5+w,l);
          float a=pattern.x<1.5?mix(.5,b.y,fine):pattern.x<2.5?mix(.42,(b.x+b.y)*.5*.8+.1*step(.86,l.x)+.1*step(.86,l.y),fine):pattern.x<3.5?smoothstep(-.5,.9,sin(q.x*2.1+sin(q.y*2.7+vO.z*9.))*sin(q.y*1.9+sin(q.x*3.1)*1.3)):mix(.08,1.-smoothstep(.05,.05+w,1.-l.x),fine);
          vC=mix(vC,patternCol*(.55+.45*vA),a*pattern.z);}
        // The print on a band shirt: two inks, lying on the chest. printAt = height, half width, front of the body, which one (-1 none).
        if(printAt.w>-.5&&vG>.5&&vG<1.5&&vO.z>printAt.z){vec2 q=vec2(vO.x,printAt.x-vO.y)/printAt.y;if(max(abs(q.x),abs(q.y))<1.){
          vec2 cell=vec2(mod(printAt.w,4.),floor(printAt.w/4.+.01)),pu=(cell+q*.5+.5)*vec2(.25,.5),ps=vec2(.125,-.25)/printAt.y;
          #if __VERSION__>=300
          vec2 ink=textureGrad(print,pu,fdx*ps,fdy*ps).rg;
          #else
          vec2 ink=texture2D(print,pu).rg;
          #endif
          vC=mix(mix(vC,inkA,ink.x*.92*cloth),inkB,ink.y*.92*cloth);}}
        // Woven cloth breaks up large flat areas without a texture lookup.
        vec3 g=vO*520.;float weave=(sin(g.x+g.y)*sin(g.y-g.x*.6+g.z))*cloth*(1.-smoothstep(.4,1.6,fwidth(g.x+g.y)));vec3 alb=vC*vC*1.9*(1.+.10*weave)+vC*.10;
        float ao=mix(1.,vA,.95-.33*skin-.45*eye),wrap=.10+.17*skin;
        float k=max(0.,(dot(N,keyDir)+wrap)/(1.+wrap)),f=max(0.,(dot(N,fillDir)+.30)/1.30),rl=max(0.,dot(N,rimLDir)),rr=max(0.,dot(N,rimRDir));
        float above=1.-.74*vS;k*=above;f*=mix(1.,above,.6);ao*=mix(1.,above,.55); // the chin, the hair and the chest keep the lamps above from what is below them
        float inMouth=clamp(leather*step(.3,vTone.r)+skin*step(vTone.g,.01),0.,1.)*step(max(fe.x,fe.y),.6);k*=1.-.45*inMouth;f*=1.-.6*inMouth;rl*=1.-inMouth;rr*=1.-inMouth; // no stage light from behind reaches the teeth
        float fr=pow(1.-max(0.,dot(N,Vw)),4.),up=N.y*.5+.5;
        vec3 scatter=vec3(.16,.05,.03)*skin*smoothstep(0.,.35,k)*(1.-smoothstep(.35,.8,k));
        vec3 c=alb*(mix(mix(ground,sky,.45*skin),sky,up)*ao*1.25+keyCol*k*k*mix(1.28,1.02,skin)*keyGain*mix(.6,1.,ao)+fillCol*f*.38*ao+(rimLCol*rl+rimRCol*rr)*1.05)+alb*scatter*2.;
        // The moving lights that sweep over the audience also cross the performers: two coloured washes from the front corners.
        // On skin the two meet softly: each also lends the other side some of its light, so that no border runs down the nose.
        float wr=.08+.30*skin,wa=max(0.,dot(N,washDirA)+wr)/(1.+.75*(wr-.08)),wb=max(0.,dot(N,washDirB)+wr)/(1.+.75*(wr-.08));vec3 wash=mix(washA,washB,.20*skin)*wa*wa+mix(washB,washA,.20*skin)*wb*wb;wash*=mix(.55,1.,ao)*mix(1.,above,.85)*(1.-.7*inMouth);// On skin the features count twice, so that brows, lips and hollows hold in blue light too.
        const vec3 LW=vec3(.35,.5,.15);float aL=dot(alb,LW),aB=dot(vTone*vTone*1.9+vTone*.1,LW)+.001;aL*=mix(1.,clamp(aL/aB,.30,1.25),skin);c+=(mix(alb,vec3(aL)*1.25,mix(.35,.55,skin))+vec3(.035)*cloth)*wash*mix(1.25,1.10,skin)+vec3(.65)*catchL*step(.5,eye);
        float rough=skin*clamp(.48-.75*sheen,.2,.8)+cloth*.80+leather*.36+hair*.50+eye*.15+metal*.26+glow*.4,spec=skin*(.030+.075*max(0.,sheen))+cloth*.020+leather*.05+hair*.045+eye*.022+metal*.62+glow*.03;
        // Fine locks shrink below a pixel at stage distance: widen and dim their highlight instead of letting it sparkle.
        float far=clamp(length(fwidth(N))*1.4,0.,1.);rough=min(1.,rough+far*.6);spec*=1.-far*mix(.7,.85,hair);
        vec3 sc=mix(vec3(1.),vC*1.5,metal);
        c+=sc*spec*ao*(keyCol*ggx(N,normalize(keyDir+Vw),Vw,rough)*max(0.,dot(N,keyDir))+fillCol*.5*ggx(N,normalize(fillDir+Vw),Vw,rough)*max(0.,dot(N,fillDir))+rimLCol*1.5*ggx(N,normalize(rimLDir+Vw),Vw,rough)*rl+rimRCol*1.5*ggx(N,normalize(rimRDir+Vw),Vw,rough)*rr);
        c+=(rimLCol*step(0.,-dot(N,vec3(rimRDir.x,0.,0.)))*rl+rimRCol*rr)*fr*(1.-far*mix(.75,.9,hair))*(.55+.5*cloth+.1*hair)*ao;
        c+=metal*mix(ground,sky*2.2,smoothstep(-.3,.6,reflect(-Vw,N).y))*vC*1.2;
        if(sequin>.01){vec3 M=normalize(N+vec3(facet.xy,facet.x*facet.y)*1.15);vec3 R=reflect(-Vw,M);
          #define FLASH(D) pow(max(0.,dot(R,D)),46.)
          c+=(keyCol*1.6*FLASH(keyDir)+fillCol*.8*FLASH(fillDir)+rimLCol*1.4*FLASH(rimLDir)+rimRCol*1.4*FLASH(rimRDir)+washA*2.4*FLASH(washDirA)+washB*2.4*FLASH(washDirB))*(patternCol+.35)*above*pattern.z*sequin;}
        c=mix(c,glowCol*(.75+.9*beat),glow);
        {float pk=max(c.r,max(c.g,c.b));c*=mix(1.,(.52+.30*(1.-exp(-max(0.,pk-.52)/.30)))/max(.52,pk),skin);} // skin keeps its colour and features under strong light
        c*=mix(pump,1.,glow); // all stage light on the figure breathes with the lamps above
        c=pow(max(c,0.),vec3(.72)); // authored light is linear-ish; the venue is display-referred
        gl_FragColor=vec4(c,mix(1.,.12,mask));}`});
}
/* Shadow from above, worked out once from the shape itself: what does the light from the lamps over the stage meet first? Under the chin, on the
 * shoulders below the hair and under the chest something else is in the way. It costs a few milliseconds at load and nothing per picture.
 * The face is left out: its features are painted, and shadowed eyes read as holes from the hall. */
const ABOVE=[0,.86,.51];
function shadeFromAbove(g,d){
  const P=g.attributes.position.array,M=g.attributes.surf.array,B=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,I=g.index.array,n=P.length/3,[,uy,uz]=ABOVE,S=.007,NX=128,NV=200,near=new Float32Array(NX*NV).fill(-9),core=d.bones.map(b=>/^(spine|neck|head|pelvis|clavicle)/.test(b.name)),body=d.bones.map(b=>/^(spine|neck|clavicle|pelvis)/.test(b.name)),chin=d.eyes[0][1]-.098;
  const main=i=>{let b=0;for(let k=1;k<4;k++)if(W[i*4+k]>W[i*4+b])b=k;return B[i*4+b]},v0=chin*uz-NV*S*.55;
  // Seen from the lamps: x across, v along the picture, w toward the lamps.
  const put=(x,y,z)=>{const a=Math.round(x/S)+NX/2,b=Math.round((y*uz-z*uy-v0)/S),w=y*uy+z*uz;if(a>=0&&a<NX&&b>=0&&b<NV&&w>near[b*NX+a])near[b*NX+a]=w};
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];if(!core[main(a)]||M[a*4]===160)continue;const at=(k,l,m)=>put(P[a*3]*k+P[b*3]*l+P[c*3]*m,P[a*3+1]*k+P[b*3+1]*l+P[c*3+1]*m,P[a*3+2]*k+P[b*3+2]*l+P[c*3+2]*m);at(1,0,0);at(0,1,0);at(0,0,1);at(.5,.5,0);at(0,.5,.5);at(.5,0,.5);at(.34,.33,.33)}
  for(let i=0;i<n;i++){const y=P[i*3+1];let own=0;for(let k=0;k<4;k++)if(body[B[i*4+k]])own+=W[i*4+k];own=own/(W[i*4]+W[i*4+1]+W[i*4+2]+W[i*4+3]);const fade=Math.min(1,(chin-y)/.018)*Math.min(1,own*1.25); // no edge where the head goes over into the neck
    if(!(fade>0)||M[i*4]===120)continue;const x=P[i*3],z=P[i*3+2],a=x/S+NX/2,b=(y*uz-z*uy-v0)/S,w=y*uy+z*uz;let sum=0,all=0;
    // How far the surface itself climbs toward the lamps from one cell to the next.
    const N=g.attributes.normal.array,nx=N[i*4]/127,ny=N[i*4+1]/127,nz=N[i*4+2]/127,nw=Math.max(.22,ny*uy+nz*uz),gx=-nx/nw,gv=-(ny*uz-nz*uy)/nw;
    for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++){const A=Math.round(a)+q,C=Math.round(b)+r;if(A<0||A>=NX||C<0||C>=NV)continue;const k=1/(1+(q*q+r*r)*.18),over=near[C*NX+A]-w;all+=k;sum+=k*Math.min(1,Math.max(0,(over-(q*S*gx+r*S*gv)-.009)/.020))}
    M[i*4+3]=all?Math.round(255*fade*sum/all):0}
}
/* Fewer triangles for a small figure: vertices closer together than about a pixel share one of the originals. The body keeps its
 * vertices, bones and shader; only the list of triangles changes. The eyes and their lids stay open: they keep a fine mesh, and the lashes,
 * which would grow into black patches, are left to the picture of the face. Parts that move apart (fingers, sleeves, materials, front and back) never merge. */
const CELLS=Object.freeze([0,.008,.013,.021]); // metres
function coarser(g,cell,eye=null){
  const P=g.attributes.position.array,N=g.attributes.normal.array,M=g.attributes.surf.array,B=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,n=P.length/3,src=g.index.array,groups=new Map(),of=new Uint32Array(n);
  let id=0;const sum=[],atEye=i=>eye&&Math.hypot(Math.abs(P[i*3])-eye[0],P[i*3+1]-eye[1],(P[i*3+2]-eye[2])*.7)<.027,lash=i=>M[i*4]===120&&atEye(i);
  for(let i=0;i<n;i++){let b=0;for(let k=1;k<4;k++)if(W[i*4+k]>W[i*4+b])b=k;const near=atEye(i),size=near?Math.min(cell,.0045):cell,at=v=>Math.floor(v/size)+512;
    const key=(((at(P[i*3])*1024+at(P[i*3+1]))*1024+at(P[i*3+2]))*8+(N[i*4]<0?1:0)+(N[i*4+1]<0?2:0)+(N[i*4+2]<0?4:0))*256+B[i*4+b]+(near?.5:0),m=M[i*4];
    let byMat=groups.get(key);if(!byMat)groups.set(key,byMat=[]);let c=byMat.find(x=>x[0]===m);if(!c){byMat.push(c=[m,id++]);sum.push([0,0,0,0,-1,1e9])}
    const s=sum[c[1]];of[i]=c[1];s[0]+=P[i*3];s[1]+=P[i*3+1];s[2]+=P[i*3+2];s[3]++}
  for(let i=0;i<n;i++){const s=sum[of[i]],d=(P[i*3]-s[0]/s[3])**2+(P[i*3+1]-s[1]/s[3])**2+(P[i*3+2]-s[2]/s[3])**2;if(d<s[5]){s[5]=d;s[4]=i}}
  const out=new Uint16Array(src.length);let o=0;for(let i=0;i<src.length;i+=3){if(eye&&lash(src[i])&&lash(src[i+1])&&lash(src[i+2]))continue;const a=sum[of[src[i]]][4],b=sum[of[src[i+1]]][4],c=sum[of[src[i+2]]][4];if(a!==b&&b!==c&&a!==c){out[o++]=a;out[o++]=b;out[o++]=c}}
  return new THREE.BufferAttribute(out.slice(0,o),1);
}
/** Which list to use when one pixel covers this many metres of the figure. Keeps the current one near a border. */
const fitting=(metres,now=0)=>{let k=0;while(k+1<CELLS.length&&CELLS[k+1]<=metres*(k+1<=now?1.65:1.5))k++;return k};
/* hideBelow: metres; nothing under this height is drawn (a DJ's legs, which the booth hides from every camera). */
/* Prints for the band shirts: old rock and saga motifs, drawn here from scratch. No real band's logo, no lettering, no runes.
 * Eight in one picture, shared by everybody; red is the first ink, green the second. */
const PRINTS=['hammer','skull','bolt','sword','ram','guitars','wolf','bat'];let prints=null;
function printSheet(){
  if(prints||typeof document==='undefined')return prints;const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const x=cv.getContext('2d');if(!x)return null;
  const A='#f00',B='#0f0',O='#000';x.fillStyle=O;x.fillRect(0,0,1024,512);x.lineJoin='miter';x.lineCap='round';
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const shape=(p,c,w)=>{x.beginPath();p.forEach((v,i)=>v.length===2?i?x.lineTo(...v):x.moveTo(...v):x.quadraticCurveTo(...v));if(w){x.lineWidth=w;x.strokeStyle=c;x.stroke()}else{x.closePath();x.fillStyle=c;x.fill()}};
  const both=f=>{f();x.save();x.scale(-1,1);f();x.restore()},disc=(a,b,q,c,s=1)=>{x.beginPath();x.ellipse(a,b,q,q*s,0,0,7);x.fillStyle=c;x.fill()},ring=(a,b,q,w,c)=>{x.beginPath();x.arc(a,b,q,0,7);x.lineWidth=w;x.strokeStyle=c;x.stroke()};
  // The unreadable, thorny name every metal band has: strokes and thorns, the same on both sides.
  const thorns=(y,c)=>both(()=>{shape([[0,y-.05],[.40,y-.09,.92,y-.20],[.52,y+.02,.0,y+.03]],c);for(let i=0;i<6;i++){const a=.05+i*.125,h=.10+.07*rnd(),l=.05*(rnd()-.3);shape([[a-.022,y+.07],[a+l,y-h-.03],[a+.030,y+.06],[a+.012+l,y+.12+.05*rnd()]],c)}shape([[.70,y-.12],[.86,y+.10],[.80,y-.14]],c)});
  const flames=(y,h,c)=>{for(let i=-4;i<=4;i++){const a=i*.17,k=h*(1-Math.abs(i)*.13)*(.8+.4*rnd());shape([[a-.12,y],[a-.13,y-k*.5,a+.05*(rnd()-.5),y-k],[a+.02,y-k*.45,a+.12,y]],c)}};
  const skull=(y,k)=>{x.save();x.translate(0,y);x.scale(k,k);disc(0,-.12,.40,A,.92);shape([[-.27,.10],[.27,.10],[.22,.46],[.0,.52,-.22,.46]],A);both(()=>{shape([[.07,-.08],[.20,-.20,.31,-.10],[.33,.08,.19,.09],[.09,.08,.07,-.08]],O);shape([[.27,.08],[.42,.05],[.25,.22]],A)});shape([[0,.05],[.06,.18],[0,.15],[-.06,.18]],O);for(let i=-2;i<=2;i++)shape([[i*.075,.29],[i*.072,.47]],O,.018);shape([[-.20,.30],[0,.34,.20,.30]],O,.016);shape([[.10,-.47],[.05,-.36],[.12,-.30],[.08,-.22]],O,.016);x.restore()};
  const draw={
    hammer(){thorns(-.72,B);
      shape([[-.46,-.22],[-.38,-.38],[.38,-.38],[.46,-.22],[.46,.06],[.30,.20],[-.30,.20],[-.46,.06]],A);shape([[-.075,.18],[.075,.18],[.06,.72],[-.06,.72]],A);ring(0,.80,.075,.045,A);
      shape([[-.36,-.18],[-.31,-.29],[.31,-.29],[.36,-.18],[.36,.03],[.25,.12],[-.25,.12],[-.36,.03]],O,.022);
      both(()=>{shape([[0,-.08],[.10,-.30,.21,-.08],[.10,.14,0,-.08]],O,.030);shape([[.10,-.08],[.21,-.27,.31,-.08],[.21,.10,.10,-.08]],O,.022)});for(let i=0;i<5;i++)shape([[-.065,.27+i*.09],[.065,.32+i*.09]],O,.022);
      both(()=>{shape([[.56,-.40],[.74,-.16],[.66,-.13],[.88,.22],[.70,.0],[.76,-.02]],B)})},
    skull(){both(()=>shape([[-.70,.72],[.62,-.02],[.70,.05],[-.62,.80]],A));shape([[0,0]],A);skull(.02,1.02);thorns(-.74,B);flames(.96,.26,B)},
    bolt(){ring(0,.10,.66,.05,A);ring(0,.10,.55,.018,A);for(let i=0;i<24;i++){const a=i*Math.PI/12,c=Math.cos(a),s=Math.sin(a),l=i%2?.80:.90;shape([[c*.70-s*.05,.10+s*.70+c*.05],[c*l,.10+s*l],[c*.70+s*.05,.10+s*.70-c*.05]],A)}shape([[.20,-.62],[-.34,.16],[-.04,.14],[-.20,.80],[.36,-.04],[.05,-.02]],O,.09);shape([[.20,-.62],[-.34,.16],[-.04,.14],[-.20,.80],[.36,-.04],[.05,-.02]],B)},
    sword(){shape([[-.075,-.32],[.075,-.32],[.055,.70],[0,.94],[-.055,.70]],A);shape([[0,-.28],[0,.72]],O,.018);shape([[-.40,-.44],[0,-.34,.40,-.44],[.36,-.30],[0,-.24,-.36,-.30]],A);shape([[-.05,-.40],[.05,-.40],[.05,-.76],[-.05,-.76]],A);disc(0,-.83,.085,A);
      const w=[];for(let i=0;i<=40;i++){const v=i/40;w.push([Math.sin(v*Math.PI*3.5)*(.30-.10*v),-.16+v*.92])}shape(w,O,.15);shape(w,B,.095);shape([[0,-.10],[-.10,-.30,.06,-.34],[.22,-.30,.17,-.12]],B);disc(.07,-.24,.022,O);shape([[-.075,-.05],[.075,-.05],[.066,.22],[-.066,.22]],A);shape([[0,-.05],[0,.22]],O,.018)},
    ram(){both(()=>{shape([[.13,-.36],[.60,-.72,.82,-.22],[.88,.22,.52,.24],[.30,.18,.40,-.04],[.46,.10,.58,.02],[.66,-.20,.48,-.28],[.30,-.32,.16,-.12]],A);for(let i=0;i<5;i++){const a=-1.9+i*.62;shape([[.55+Math.cos(a)*.13,-.14+Math.sin(a)*.16],[.55+Math.cos(a)*.27,-.14+Math.sin(a)*.34]],O,.020)}});
      shape([[-.22,-.36],[0,-.46,.22,-.36],[.25,-.10],[.13,.30],[.10,.62],[0,.72,-.10,.62],[-.13,.30],[-.25,-.10]],A);both(()=>{shape([[.07,-.08],[.21,-.18],[.19,.02],[.12,.04]],O);shape([[.02,.46],[.07,.40],[.06,.58]],O)});shape([[0,-.34],[-.03,-.14],[.03,-.02],[0,.16]],O,.016);thorns(-.76,B);flames(.98,.22,B)},
    guitars(){flames(.70,.95,B);both(()=>{x.save();x.rotate(.62);shape([[-.045,-.72],[.045,-.72],[.045,.30],[-.045,.30]],O,.05);shape([[-.040,-.72],[.040,-.72],[.040,.30],[-.040,.30]],A);shape([[-.06,-.94],[.09,-.88],[.05,-.70],[-.05,-.70]],A);const b=[[-.05,.20],[-.30,.02],[-.20,.42],[-.36,.86],[0,.66],[.36,.86],[.20,.42],[.30,.02],[.05,.20]];shape(b,O,.06);shape(b,A);shape([[0,-.68],[0,.55]],O,.014);shape([[-.09,.36],[.09,.36]],O,.04);shape([[-.09,.50],[.09,.50]],O,.04);x.restore()})},
    wolf(){both(()=>{shape([[0,-.34],[.22,-.44],[.46,-.88],[.56,-.30],[.74,-.02],[.58,.04],[.68,.26],[.48,.26],[.50,.48],[.30,.42],[.16,.72],[0,.80]],A);shape([[.36,-.44],[.45,-.66],[.47,-.34]],O);shape([[.12,-.04],[.38,-.20],[.32,.0],[.18,.04]],O);shape([[.20,-.03],[.33,-.12],[.28,-.01]],B);shape([[.05,.36],[.13,.30],[.10,.44],[0,.50],[0,.36]],O);shape([[0,.58],[.20,.50],[.30,.30]],O,.022);shape([[.10,.56],[.125,.68],[.16,.52]],O);shape([[.10,.10],[.07,.32]],O,.016);shape([[.40,.08],[.50,.20]],O,.02)});shape([[0,-.30],[0,-.04]],O,.018);thorns(.92,B)},
    bat(){disc(0,-.02,.52,B);both(()=>shape([[0,-.10],[.10,-.12],[.14,-.34],[.20,-.16],[.42,-.42],[.98,-.40],[.80,-.10],[.82,.20],[.62,.06],[.52,.32],[.36,.14],[.20,.40],[.08,.30],[0,.52]],O,.05));both(()=>{shape([[0,-.10],[.05,-.12],[.09,-.30],[.14,-.10],[.42,-.42],[.98,-.40],[.80,-.10],[.82,.20],[.62,.06],[.52,.32],[.36,.14],[.20,.40],[.08,.30],[0,.52]],A);shape([[.42,-.38],[.62,.04]],O,.016);shape([[.42,-.38],[.36,.12]],O,.016);shape([[.44,-.38],[.80,.16]],O,.016);disc(.045,-.02,.020,B)});thorns(-.74,A)}};
  PRINTS.forEach((n,i)=>{x.save();x.beginPath();x.rect(i%4*256,Math.floor(i/4)*256,256,256);x.clip();x.translate(i%4*256+128,Math.floor(i/4)*256+128);x.scale(116,116);draw[n]();
    // Washed many times: the ink has cracked.
    for(let k=0;k<420;k++){const a=rnd()*2.2-1.1,b=rnd()*2.2-1.1;x.globalAlpha=.25+.5*rnd();disc(a,b,.004+.011*rnd()*rnd(),O,.5+rnd())}x.globalAlpha=1;x.restore()});
  prints=new THREE.CanvasTexture(cv);prints.flipY=false;prints.anisotropy=2;return prints}
/* The wardrobe. Outfit n of every performer belongs together, so a band always looks like one band; 0 is what the models were made in.
 * top, legs, shoes, soles as linear colours, then the pattern on the top: kind, size in metres, strength, colour. g is the print on a band shirt: which, first ink, second ink. */
const BONE=[.80,.76,.66],BLOOD=[.62,.10,.07],ICE=[.42,.66,.80],RUST=[.74,.36,.10],COAL=[.07,.065,.07];
const K=.075,WARDROBE={
 neon:[null,{top:[.42,.43,.48],legs:[.085,.085,.10],shoes:[.55,.55,.58],p:[5,.0085,1,[.46,.48,.54]]},{top:[.30,.045,.11],legs:[.13,.17,.25],shoes:[.55,.55,.58],p:[0,1,0,[0,0,0]]},{top:[.20,.10,.40],legs:[.10,.10,.12],shoes:[.10,.10,.12],p:[5,.0085,1,[.26,.13,.52]]}],
 ibiza:[null,{top:[.12,.24,.42],legs:[.50,.46,.38],shoes:[.55,.52,.46],p:[0,1,0,[0,0,0]]},{top:[.62,.30,.20],legs:[.20,.24,.30],shoes:[.52,.50,.46],p:[3,.12,.5,[.70,.50,.24]]},{top:[.16,.36,.27],legs:[.55,.50,.42],shoes:[.30,.20,.13],p:[0,1,0,[0,0,0]]}],
 percussion:[null,{top:[.42,.10,.13],legs:[.52,.49,.42],p:[0,1,0,[0,0,0]]},{top:[.46,.25,.08],legs:[.16,.22,.32],p:[0,1,0,[0,0,0]]},{top:[.24,.14,.15],legs:[.42,.36,.28],p:[0,1,0,[0,0,0]]}],
 metal:[null,{top:[.20,.035,.03],legs:[K,K,.085],p:[2,.085,.8,[.045,.043,.045]]},{top:[.13,.17,.22],legs:[.06,.06,.065],p:[3,.12,.55,[.24,.29,.35]]},{top:[.17,.17,.165],legs:[.09,.09,.08],shoes:[.13,.09,.06],p:[1,.06,.55,[.06,.06,.06]]}],
 singer:[{g:['bat',BONE,BLOOD]},{top:[.24,.03,.035],legs:[.06,.055,.06],p:[2,.07,.75,[.045,.040,.045]]},{top:[.12,.15,.20],legs:[.055,.055,.06],p:[3,.10,.6,[.25,.30,.37]],g:['ram',BONE,RUST]},{top:[.40,.39,.37],legs:[K,K,.082],p:[1,.05,.92,[.05,.048,.052]]}],
 vocalist:[{g:['hammer',BONE,ICE]},{top:[.10,.10,.105],legs:[.17,.035,.03],p:[0,1,0,[0,0,0]],g:['wolf',BONE,BLOOD]},{top:[.13,.16,.21],legs:[.055,.055,.06],p:[3,.11,.55,[.26,.31,.38]],g:['skull',BONE,BLOOD]},{top:[.36,.35,.33],legs:[K,K,.082],shoes:[.17,.11,.07],p:[0,1,0,[0,0,0]],g:['bolt',COAL,BLOOD]}],
 guitarist:[null,{top:[.07,.07,.075],legs:[.16,.035,.03],p:[2,.09,.6,[.20,.035,.03]]},{top:[.14,.18,.24],legs:[.07,.07,.075],shoes:[.17,.11,.07],p:[3,.13,.5,[.27,.32,.38]],g:['skull',BONE,RUST]},{top:[.10,.10,.10],legs:[.17,.17,.165],p:[0,1,0,[0,0,0]],g:['sword',BONE,ICE]}],
 bassist:[null,{top:[.16,.025,.035],legs:[K,K,.08],shoes:[.20,.03,.03],p:[0,1,0,[0,0,0]]},{top:[.10,.12,.17],legs:[.13,.17,.23],p:[3,.11,.45,[.20,.24,.32]]},{top:[.20,.20,.20],legs:[.06,.06,.065],p:[1,.055,.75,[.055,.053,.058]]}],
 drummer:[{g:['bolt',BONE,RUST]},{top:[.06,.058,.06],legs:[.17,.035,.03],p:[4,.05,.8,[.28,.04,.035]]},{top:[.12,.15,.20],legs:[.06,.06,.065],p:[0,1,0,[0,0,0]],g:['guitars',BONE,RUST]},{top:[.30,.29,.28],legs:[.10,.10,.095],p:[3,.12,.6,[.09,.088,.09]]}]};
const OUTFITS=4,dressed=new Set();let shadesOn=null;let outfit=Math.floor(Math.random()*OUTFITS);
/** Everybody changes into another outfit; n picks one. Called while a song loads, never in front of the audience. */
/** shades: true or false decides for everybody who has dark glasses; left out they are drawn by lot, or off when a certain outfit is asked for. */
function restyle(n,shades){shadesOn=shades===undefined?n===undefined?null:false:shades;outfit=n===undefined?(outfit+1+Math.floor(Math.random()*(OUTFITS-1)))%OUTFITS:n%OUTFITS;for(const f of dressed)f();return outfit}
/* What the lighting desk does right now; ultra.js feeds it with the same colours as the audience. */
const stageWash={on:false,phase:0,energy:.5,pulse:0,pump:1,live:0,swap:0,left:V(),right:V()};
/** Strength of the two washes and of the white front light at place x (metres), eight beats per look. The three always add up to about the
 * same amount of light, so a face never goes dark. */
function washAt(phase,x=0){const p=Math.max(0,phase),look=Math.floor(p/8)%4,r=.5+.5*Math.cos((p/4+x*.45)*Math.PI);
  const [a,b]=look===0?[.95,.22]:look===1?[.15+.80*r,.95-.80*r]:look===2?[.22,.95]:[.35+.25*r,.35+.25*(1-r)];return {a,b,key:1.0-.36*(a+b)/1.17}}
/* The desk changes gels every sixteen beats: left and right lamp, linear light. */
const GELS={neon:[[[.05,.85,1.],[1.,.10,.62]],[[.42,.16,1.],[1.,.52,.10]],[[.06,.95,.62],[.62,.16,1.]]],
  ibiza:[[[1.,.20,.36],[.06,.80,.78]],[[1.,.62,.14],[.72,.20,1.]],[[.10,.62,1.],[1.,.34,.12]]],
  metal:[[[1.,.12,.05],[.36,.58,1.]],[[1.,.50,.08],[.80,.04,.10]],[[.30,.46,1.],[1.,.30,.05]]]};
function gels(style,phase,left,right){const G=GELS[style],p=Math.max(0,phase)/16,i=Math.floor(p),k=clamp((p-i-.8)/.2,0,1),m=k*k*(3-2*k),a=G[i%G.length],b=G[(i+1)%G.length];
  for(const [o,j] of [[left,0],[right,1]])o.set(...a[j].map((v,n)=>v+(b[j][n]-v)*m))}
function light(style,colors,ph,e,t,moving){const s=stageWash,dt=s.t===undefined?0:clamp(t-s.t,0,.12);s.t=t;s.on=true;if(!GELS[style]){s.left.set(...colors[0]);s.right.set(...colors[1])}
  // Without music the lights keep drifting slowly; the phase never jumps when it starts or stops.
  const step=moving&&s.ph!==undefined&&ph>=s.ph&&ph-s.ph<1?ph-s.ph:dt*.7;s.ph=moving?ph:undefined;s.phase=(s.phase+step)%3200;s.energy+=((moving?clamp(e):.25)-s.energy)*(dt?1-Math.exp(-dt*3):1);if(GELS[style])gels(style,s.phase,s.left,s.right);s.pulse=moving?accent(ph):0;
  // The lamps over the stage swell on every beat and dim or open with the song (ultra-neon.js); the light on the performers does the same, a little softer.
  s.live+=((moving?1:0)-s.live)*(dt?1-Math.exp(-dt*4):1);s.pump=1+s.live*((.36+.27*s.energy)*(s.pulse-.58)+.30*(clamp(root.BBUltraNeon?.rig?.gain??1,.5,1.4)-1));s.swap+=((Math.floor(s.phase/32)%2)-s.swap)*(1-Math.exp(-dt*1.2))}
/* Dark glasses of the classic, square kind, thick frame and wide at the top; an own shape, no maker's mark. The singers in Metal wear them in about
 * every other song. They sit on the head bone: one small draw, and only while they are worn. */
const SHADED={singer:.5,vocalist:.5};
function glasses(d,H,u){
  const [ex,ey,ez]=d.eyes[0],P=d.tmpHead,pos=[],kind=[],nor=[],idx=[];let hw=.066;for(let i=0;i<P.pos.length/3;i++)if(P.surf[i*4]<20&&Math.abs(P.pos[i*3+1]-ey-.008)<.008&&P.pos[i*3+2]<ez-.03&&P.pos[i*3+2]>ez-.08)hw=Math.max(hw,Math.min(.082,Math.abs(P.pos[i*3])));
  const front=ez+.0285,at=x=>-(x*x)*2.9; // the front follows the face a little to the sides
  const add=(g,k,s,move)=>{const q=g.index?g.toNonIndexed():g,a=q.attributes.position,o=pos.length/3;for(let i=0;i<a.count;i++){const v=move(V(a.getX(i),a.getY(i),a.getZ(i)));pos.push(v.x*s,v.y,v.z);kind.push(k)}for(let i=0;i<a.count;i+=3)s>0?idx.push(o+i,o+i+1,o+i+2):idx.push(o+i,o+i+2,o+i+1);g.dispose()};
  // One lens, seen from the front: flat brow line rising outward, round at the bottom.
  const draw=(c,m)=>{const x0=.0095+m,x1=.0605-m,t0=.0165-m,t1=.0215-m,b=-.0215+m,r=.012-m*.5;c.moveTo(x0+.003,t0);c.lineTo(x1-.004,t1);c.quadraticCurveTo(x1+.002,t1,x1+.001,t1-.006);c.lineTo(x1-.005,b+r);c.quadraticCurveTo(x1-.008,b,x1-.008-r,b);c.lineTo(x0+.005+r,b);c.quadraticCurveTo(x0+.004,b,x0+.0025,b+r);c.lineTo(x0,t0-.004);c.quadraticCurveTo(x0,t0,x0+.003,t0);return c};
  const place=v=>V(v.x,v.y+ey+.001,v.z+front+at(v.x));
  for(const s of [1,-1]){const rim=draw(new THREE.Shape(),0);rim.holes.push(draw(new THREE.Path(),.0052));add(new THREE.ExtrudeGeometry(rim,{depth:.0042,bevelEnabled:true,bevelThickness:.0009,bevelSize:.0007,bevelSegments:1,curveSegments:5,steps:1}),0,s,place);
    add(new THREE.ShapeGeometry(draw(new THREE.Shape(),.0045),6),1,s,v=>place(v.setZ(.0022)));
    // Arms: from the outer corner back over the ear, then down behind it.
    const zf=front+at(.061),back=ez-.105,arm=(a,b,h0,h1)=>add(new THREE.BoxGeometry(1,1,1,1,1,1),0,s,v=>{const k=v.z+.5,p=a.clone().lerp(b,1-k),h=h1+(h0-h1)*k;return V(p.x+v.x*.0036,p.y+v.y*h,p.z)});
    arm(V(.0615,ey+.0165,zf+.004),V(hw+.004,ey+.0150,ez-.045),.0095,.0070);arm(V(hw+.004,ey+.0150,ez-.045),V(hw+.004,ey+.0120,back),.0070,.0055);arm(V(hw+.004,ey+.0120,back),V(hw,ey-.022,back-.020),.0055,.0045);
    add(new THREE.CircleGeometry(.0016,6),2,s,v=>place(V(v.x+.0545,v.y+.0165,.0054)))}
  add(new THREE.BoxGeometry(.022,.0058,.0050),0,1,v=>place(V(v.x,v.y+.0105-Math.abs(v.x)*.05,v.z+.0022)));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos.map((v,i)=>v-H.getComponent(i%3)),3));g.setAttribute('kind',new THREE.Float32BufferAttribute(kind,1));g.setIndex(idx);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'ultra glasses',side:THREE.DoubleSide,toneMapped:false,uniforms:{mask:u.mask,pump:u.pump,washA:u.washA,washB:u.washB,rimLCol:u.rimLCol,rimRCol:u.rimRCol,keyDir:u.keyDir,keyCol:u.keyCol},
    vertexShader:'attribute float kind;varying float vK;varying vec3 vN;varying vec3 vP;void main(){vK=kind;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
    // Black plastic and dark glass: hardly any colour of their own, but the lamps of the stage are mirrored in them.
    fragmentShader:`uniform float mask,pump;uniform vec3 washA,washB,rimLCol,rimRCol,keyDir,keyCol;varying float vK;varying vec3 vN;varying vec3 vP;void main(){vec3 E=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,E)<0.)N=-N;vec3 R=reflect(-E,N);float lens=step(.5,vK)*step(vK,1.5),pin=step(1.5,vK),fr=.05+.95*pow(1.-max(0.,dot(N,E)),4.);
      vec3 room=washA*smoothstep(-.1,-.9,R.x)+washB*smoothstep(.1,.9,R.x)+keyCol*.9*smoothstep(.25,.75,R.y);float glint=pow(max(0.,dot(R,normalize(keyDir+vec3(0.,.35,0.)))),mix(26.,60.,lens));
      vec3 c=mix(vec3(.012),mix(vec3(.030,.022,.020),vec3(.006),smoothstep(-.5,.6,R.y)),lens)+room*(fr*.55+.045+.05*lens)+keyCol*glint*mix(.30,.75,lens)+pin*vec3(.5);c*=pump;gl_FragColor=vec4(pow(max(c,0.),vec3(.72)),mix(1.,.12,mask));}`}));
  mesh.name='ultra-glasses';mesh.frustumCulled=false;return mesh;
}
function create(id,light,{hideBelow=0}={}){
  let face=null,gone=false;
  const d=root.BBUltraPerformers?.[id];if(!d)throw Error('Ultra performer missing: '+id);
  const bones=d.bones.map(b=>{const o=new THREE.Bone();o.name=b.name;return o}),by={};
  d.bones.forEach((b,i)=>{by[b.name]=bones[i];const p=b.parent<0?[0,0,0]:d.bones[b.parent].head;bones[i].position.set(b.head[0]-p[0],b.head[1]-p[1],b.head[2]-p[2]);if(b.parent>=0)bones[b.parent].add(bones[i])});
  const g=decode(d);shadeFromAbove(g,d);const m=material(light),u=m.uniforms;if(hideBelow){const P=g.attributes.position.array,I=g.index.array,out=[];for(let i=0;i<I.length;i+=3)if(Math.max(P[I[i]*3+1],P[I[i+1]*3+1],P[I[i+2]*3+1])>hideBelow)out.push(I[i],I[i+1],I[i+2]);g.setIndex(new THREE.BufferAttribute(Uint16Array.from(out),1))}if(d.detail)m.uniforms.detail.value.set(d.detail.bandY,d.detail.arm,...d.detail.zip);
  const mesh=new THREE.SkinnedMesh(g,m),group=new THREE.Group();mesh.name='ultra-performer-'+id;mesh.frustumCulled=false;mesh.add(bones[0]);group.add(mesh);
  const lists=[g.index],eye=V(),size=new THREE.Vector2();let detail=0;
  mesh.onBeforeRender=(r,scene,cam)=>{const t=r.getRenderTarget(),h=t?t.height:r.getDrawingBufferSize(size).y,e=mesh.matrixWorld.elements,far=-eye.set(e[12],e[13],e[14]).applyMatrix4(cam.matrixWorldInverse).z,unit=Math.hypot(e[4],e[5],e[6]);
    const metres=far>0?2*far/(h*cam.projectionMatrix.elements[5]*unit):0,k=fitting(metres,detail);detail=k;g.setIndex(lists[k]||=coarser(g0,CELLS[k],d.eyes[0]))};
  const g0={attributes:g.attributes,index:g.index};mesh.userData.full=g.index;
  mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));
  const head=n=>V(...d.bones.find(b=>b.name===n).head),info={};for(const b of d.bones)info[b.name]={head:V(...b.head),dir:V(...b.tail).sub(V(...b.head))};
  const q=new THREE.Quaternion(),q2=new THREE.Quaternion(),m4=new THREE.Matrix4(),a=V(),b=V(),c=V(),e=V();
  // All posing is relative to the bind pose, whose bone axes are the model axes.
  function turn(name,x=0,y=0,z=0){by[name].quaternion.setFromEuler(new THREE.Euler(x,y,z,'YXZ'))}
  function worldQ(o,out){out.identity();for(let p=o;p&&p!==mesh;p=p.parent)out.premultiply(p.quaternion);return out}
  function local(o,out){out.set(0,0,0);for(let p=o;p&&p!==mesh;p=p.parent)out.applyQuaternion(p.quaternion).add(p.position);return out}
  const base={};for(const s of 'lr'){const U=info['upperarm_'+s],F=info['lowerarm_'+s];base[s]={u:info['lowerarm_'+s].head.clone().sub(U.head),f:info['hand_'+s].head.clone().sub(F.head)};
    // Hand frame in the bind pose: along the fingers, and out of the back of the hand.
    const h=info['hand_'+s].head,mid=info['middle_01_'+s].head,ix=info['index_01_'+s].head,pk=info['pinky_01_'+s].head,x=mid.clone().sub(h).normalize(),y=ix.clone().sub(pk);let n=y.clone().cross(x).normalize();if(s==='r')n.negate();
    if(n.y<0)n.negate();base[s].x=x;base[s].n=n.addScaledVector(x,-n.dot(x)).normalize()}
  const basis=(x,n)=>{const X=x.clone().normalize(),N=n.clone().addScaledVector(X,-n.dot(X)).normalize();return new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(X,N,X.clone().cross(N)))};
  /** Place a wrist at target (model space). pole = where the elbow points; dir/back = finger direction and back of the hand. */
  function reach(s,target,pole,dir,back){
    const U=by['upperarm_'+s],F=by['lowerarm_'+s],H=by['hand_'+s],B=base[s],l1=B.u.length(),l2=B.f.length();
    const S=local(U,a.clone()),to=target.clone().sub(S),short=Math.max(0,to.length()-(l1+l2)*.985),dist=clamp(to.length(),Math.abs(l1-l2)+.01,(l1+l2)*.985);to.normalize();
    const cos=clamp((l1*l1+dist*dist-l2*l2)/(2*l1*dist),-1,1),bend=pole.clone().addScaledVector(to,-pole.dot(to)).normalize();
    const elbow=to.clone().multiplyScalar(l1*cos).addScaledVector(bend,l1*Math.sqrt(1-cos*cos)),fore=to.clone().multiplyScalar(dist).sub(elbow);
    const pq=worldQ(U.parent,q).clone().invert();
    U.quaternion.setFromUnitVectors(B.u.clone().normalize(),elbow.clone().normalize().applyQuaternion(pq));
    const uq=worldQ(U,q).clone().invert();F.quaternion.setFromUnitVectors(B.f.clone().normalize(),fore.clone().normalize().applyQuaternion(uq));
    // Split the forearm roll between forearm and wrist so the sleeve twists like a real arm instead of pinching.
    const want=basis(dir,back).multiply(basis(B.x,B.n).invert()),fq=worldQ(F,q).clone(),rel=fq.clone().invert().multiply(want),ax=B.f.clone().normalize();
    const tw=new THREE.Quaternion(ax.x*rel.dot(q2.set(ax.x,ax.y,ax.z,0)),ax.y*(rel.x*ax.x+rel.y*ax.y+rel.z*ax.z),ax.z*(rel.x*ax.x+rel.y*ax.y+rel.z*ax.z),rel.w);tw.x=ax.x*(rel.x*ax.x+rel.y*ax.y+rel.z*ax.z);tw.normalize();
    const half=new THREE.Quaternion().slerp(tw,.6);F.quaternion.multiply(half);H.quaternion.copy(worldQ(F,q).clone().invert().multiply(want));return short; // metres the arm is too short by
  }
  /** Stand on a spot: ankle at target (model space), the foot turned by yaw and tipped by pitch. The knee bends as much as it has to. */
  const legs={};for(const s of 'lr'){const T=info['thigh_'+s].head,C=info['calf_'+s].head,F=info['foot_'+s].head;legs[s]={u:C.clone().sub(T),f:F.clone().sub(C)};legs[s].l1=legs[s].u.length();legs[s].l2=legs[s].f.length();legs[s].un=legs[s].u.clone().normalize();legs[s].fn=legs[s].f.clone().normalize()}
  function plant(s,target,yaw=0,pitch=0){
    const T=by['thigh_'+s],C=by['calf_'+s],F=by['foot_'+s],{l1,l2,un,fn}=legs[s],full=(l1+l2)*.998,to=target.clone().sub(local(T,a)),dist=clamp(to.length(),.2,full);to.normalize();
    const Y=new THREE.Quaternion().setFromAxisAngle(e.set(0,1,0),yaw),back=Y.clone().invert(),cos=clamp((l1*l1+dist*dist-l2*l2)/(2*l1*dist),-1,1),bend=V(s==='l'?.22:-.22,0,1).applyQuaternion(Y);bend.addScaledVector(to,-bend.dot(to)).normalize();
    const knee=to.clone().multiplyScalar(l1*cos).addScaledVector(bend,l1*Math.sqrt(1-cos*cos)),shin=to.multiplyScalar(dist).sub(knee).normalize();
    T.quaternion.setFromUnitVectors(un,knee.normalize().applyQuaternion(back)).premultiply(Y).premultiply(worldQ(T.parent,q).invert());
    C.quaternion.setFromUnitVectors(fn,shin.applyQuaternion(back)).premultiply(Y).premultiply(worldQ(C.parent,q).invert());
    F.quaternion.setFromAxisAngle(e.set(1,0,0),pitch).premultiply(Y).premultiply(worldQ(F.parent,q).invert())}
  /** Where a fingertip sits relative to the wrist, in the hand's bind frame, for the curl set last. */
  function tip(s,f='index',out=V()){const Q=new THREE.Quaternion();out.set(0,0,0);for(let j=1;j<4;j++){const o=by[f+'_0'+j+'_'+s];out.add(c.copy(o.position).applyQuaternion(Q));Q.multiply(o.quaternion)}return out.add(c.copy(info[f+'_03_'+s].dir).applyQuaternion(Q))}
  /** Turns that offset into model space for a hand held along dir with its back toward back. */
  const held=(s,o,dir,back)=>o.applyQuaternion(basis(dir,back).multiply(basis(base[s].x,base[s].n).invert()));
  /* Hair: one damped pendulum per head. It hangs partly toward the floor, partly with the head, and lags every nod, sway and turn. */
  const H0=info.head.head,hairS=g.attributes.surf.array,hairP=g.attributes.position.array,crown=d.eyes[0][1]+.03;let hairLow=crown;for(let i=0;i<g.attributes.position.count;i++)if(hairS[i*4]===120&&hairP[i*3+1]<hairLow)hairLow=hairP[i*3+1];
  const hairLen=crown-hairLow,hairAmount=clamp((hairLen-.06)/.05),hang={x:V(),v:V(),yaw:0,yv:0,t:null};m.uniforms.hair.value.set(crown,hairLow,H0.z,hairAmount);
  // up: how much of a jump the hair does not feel, in metres.
  function flow(t,up=0){if(!hairAmount)return;const Q=worldQ(by.head,q),P=local(by.head,a).add(group.position);P.y-=up;const rest=b.set(0,-hairLen,0).applyQuaternion(Q),goal=c.set(0,-hairLen,0).lerp(rest,.5).setLength(hairLen).add(P),fw=e.set(0,0,1).applyQuaternion(Q),yaw=Math.atan2(fw.x,fw.z);
    const dt=hang.t===null?0:t-hang.t;hang.t=t;if(!(dt>0&&dt<.4)||hang.x.distanceTo(goal)>1){if(dt!==0||hang.x.lengthSq()===0){hang.x.copy(goal);hang.v.set(0,0,0);hang.yaw=yaw;hang.yv=0}}
    else{const n=Math.ceil(dt*120),h=dt/n;for(let i=0;i<n;i++){hang.v.addScaledVector(goal,150*h).addScaledVector(hang.x,-150*h).multiplyScalar(Math.exp(-9*h));hang.x.addScaledVector(hang.v,h);hang.yv=(hang.yv+(yaw-hang.yaw)*130*h)*Math.exp(-8*h);hang.yaw+=hang.yv*h}}
    const o=hang.x.clone().sub(P).sub(rest).applyQuaternion(Q.invert()),max=hairLen*.55,l=o.length();if(l>0)o.multiplyScalar(max*Math.tanh(l/max)/l);m.uniforms.flow.value.set(o.x,o.y,o.z,clamp(hang.yaw-yaw,-.6,.6))}
  const fingers=['index','middle','ring','pinky'];
  /** curl 0 = flat, 1 = fist; per finger. The curl axis lies across the palm. */
  function hand(s,curl,thumb=.3,spread=0){
    const B=base[s],axis=B.x.clone().cross(B.n).normalize().negate();
    fingers.forEach((f,i)=>{const k=Array.isArray(curl)?curl[i]:curl;for(let j=1;j<4;j++){const o=by[f+'_0'+j+'_'+s];o.quaternion.setFromAxisAngle(axis,k*(j===1?1.05:j===2?1.35:.85));if(j===1&&spread)o.quaternion.premultiply(q2.setFromAxisAngle(B.n,spread*(1.5-i)*.12*(s==='l'?1:-1)))}});
    for(let j=1;j<4;j++)by['thumb_0'+j+'_'+s].quaternion.setFromAxisAngle(axis,thumb*(j===1?.35:.65));
  }
  let ready=Promise.resolve();
  if(d.paint){const u=m.uniforms;u.iris.value.setRGB(...d.iris);let far=0;const P=g.attributes.position.array,M=g.attributes.surf.array;for(let i=0;i<d.vertices;i++)if(M[i*4]===160){const l=Math.hypot(P[i*3]-d.eyes[0][0],P[i*3+1]-d.eyes[0][1],P[i*3+2]-d.eyes[0][2]);if(l<.0185)far=Math.max(far,l)}if(far)u.eyeR.value=far;
    // The picture arrives a moment after the body; until then the simple colours of the mesh are shown.
    if(typeof Image!=='undefined')ready=(d.image||=new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('face picture'));im.src='data:image/jpeg;base64,'+d.paint.picture})).then(im=>{if(gone)return;const x=face=new THREE.Texture(im);x.flipY=false;x.anisotropy=2;x.needsUpdate=true;u.paint.value=x;u.paintAt.value.set(d.paint.y,d.paint.r,1)}).catch(e=>console.warn('Face picture unavailable',id))}
  const dress=()=>{const o=WARDROBE[id]?.[outfit],U=m.uniforms;['top','legs','shoes','soles'].forEach((k,i)=>{const to=o?.[k],from=d.wear?.[i];U.dye.value[i+1].set(...(to&&from?to.map((v,j)=>v/Math.max(.01,from[j])):[1,1,1]))});const p=o?.p;U.pattern.value.set(p?p[0]:0,p?p[1]:1,p?p[2]:0,0);if(p)U.patternCol.value.set(...p[3]);
    // A print sits on the breastbone, between the collar and the ribs; lower and smaller on the singer's tank top, clear of the neckline.
    const G=o?.g,sheet=G&&printSheet(),ch=info.spine_03.head,nk=info.neck_01.head;U.print.value=sheet||null;const low=id==='singer'?.072:0;U.printAt.value.set(nk.y-(.200+low)*nk.y/1.45,low?.118:.150,ch.z+.02,sheet?PRINTS.indexOf(G[0]):-1);if(G){U.inkA.value.set(...G[1]);U.inkB.value.set(...G[2])}};
  let shades=null;const wear=()=>{const on=SHADED[id]!==undefined&&(shadesOn??Math.random()<SHADED[id]);if(on&&!shades){d.tmpHead={pos:g.attributes.position.array,surf:g.attributes.surf.array};shades=glasses(d,info.head.head,u);delete d.tmpHead;by.head.add(shades)}if(shades)shades.visible=on};
  const change=()=>{dress();wear()};change();dressed.add(change);
  info.mouth=d.mouth;m.uniforms.faceScale.value=d.face.scale;m.uniforms.eyeL.value.set(...d.eyes[0]);if(['neon','singer','bassist','percussion'].includes(id))m.uniforms.lowLash.value=.012;
  const mood={grit:0,sing:0,smirk:0,smile:0,brow:0,frown:0,blink:0,jaw:0,gx:0,gy:0},seed=[...id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7);const gentle=['neon','ibiza','percussion'].includes(id);let faceT=null,nextBlink=1,blinkAt=-9,nextLook=0,look=[0,0],nextTic=1,tic='',ticAt=-9;const rnd=k=>{const v=Math.sin(k*12.9898+seed)*43758.5453;return v-Math.floor(v)};
  /* The stage light on this performer. Everyone shares the programme but stands in another place, so the colours pass from one to the next. */
  const lit={a:0,b:0,k:1,A:V(),B:V(),da:V(),db:V()};
  function relight(t,dt){const s=stageWash;if(!s.on)return;const x=mesh.matrixWorld.elements[12]/(Math.hypot(mesh.matrixWorld.elements[0],mesh.matrixWorld.elements[2])||1),w=washAt(s.phase,x),k=dt?1-Math.exp(-dt*1.7):1,p=.86+.14*s.pulse,g=.82+.18*s.energy;
    lit.a+=(w.a*g-lit.a)*k;lit.b+=(w.b*g-lit.b)*k;lit.k+=(w.key-lit.k)*k;const c=s.swap;u.washA.value.copy(s.left).lerp(s.right,c).multiplyScalar(lit.a*p*2.1);u.washB.value.copy(s.right).lerp(s.left,c).multiplyScalar(lit.b*p*2.1);u.keyGain.value=lit.k;u.pump.value=s.pump;
    u.washDirA.value.set(-.80+.35*Math.sin(s.phase*.39+x),.30+.22*Math.sin(s.phase*.21),.55).normalize();u.washDirB.value.set(.80+.35*Math.sin(s.phase*.33+x*.8),.30+.22*Math.cos(s.phase*.25),.55).normalize()}
  /** Facial expression, eased toward its target. Blinks and small glances run on their own clock. jaw follows directly (singing). */
  function express(t,w){const dt=faceT===null?0:clamp(t-faceT,0,.12),k=faceT===null?1:1-Math.exp(-dt*6);faceT=t;relight(t,dt);
    // Small things nobody plans: a raised brow, half a smile, a thought. One every few seconds, over before it is noticed as a pose.
    if(t>nextTic||t<nextTic-12){nextTic=t+2.4+4*rnd(t+11);tic=['brow','smirk','smile','frown','brow'][Math.floor(rnd(t+13)*5)];ticAt=t}const tq=(t-ticAt)/1.5,tw=tq<1?Math.pow(Math.sin(Math.PI*Math.max(0,tq)),2)*.45:0;
    // The friendly faces smile with the mouth nearly still: corners pulled all the way up look like a mask.
    for(const n of ['smile','brow','frown','blink','grit','smirk'])mood[n]+=(Math.min(gentle&&n==='smile'?.42:n==='smile'?.62:1.15,(w[n]||0)*(n==='blink'?1:gentle&&n==='smile'?1.0:1.65)+(n===tic?tw*(n==='frown'&&gentle?.3:1):0))-mood[n])*k;for(const n of ['jaw','sing'])mood[n]+=((w[n]||0)-mood[n])*(k?1-Math.exp(-dt*22):1);
    if(t>nextBlink||t<blinkAt){blinkAt=t;nextBlink=t+1.6+3.8*rnd(t)}if(t>nextLook||t<nextLook-9){nextLook=t+.7+2.6*rnd(t+3);look=[(rnd(t+5)-.5)*.34,(rnd(t+7)-.5)*.14]}
    const g=1-Math.exp(-dt*28);mood.gx+=((w.gx||0)+look[0]-mood.gx)*g;mood.gy+=((w.gy||0)+look[1]-mood.gy)*g;const b=(t-blinkAt)/.19,lid=b<1?Math.sin(Math.PI*Math.sqrt(clamp(b))):0,live=1+.12*Math.sin(t*.9+seed%7);
    /* The upper lid rides on the eyeball: it sinks as the eyes look down, without the squeeze of a blink. */
    const rest=clamp(-mood.gy*1.15,0,.42);m.uniforms.face.value.set(mood.smile*live,Math.max(lid,mood.blink,rest+lid*(1-rest)),mood.brow*(1+.2*Math.sin(t*1.3)),mood.frown*live);m.uniforms.jaw.value=mood.jaw-(gentle?.16*Math.min(mood.smile,.6)*Math.max(0,1-mood.jaw*8-mood.sing*4):0); // a quiet smile keeps the lips together
    m.uniforms.face2.value.set(mood.grit*live,mood.sing,mood.smirk);m.uniforms.gaze.value.set(mood.gx,mood.gy)}
  return {ready,group,mesh,material:m,bones:by,info,turn,reach,plant,legs,hand,tip,held,flow,hairAmount,local,worldQ,express,mood,height:d.height,triangles:d.triangles,setGlow(v){m.uniforms.beat.value=v},dispose(){gone=true;dressed.delete(change);shades?.geometry.dispose();shades?.material.dispose();face?.dispose();g.dispose();m.dispose();mesh.skeleton.dispose?.()}};
}
/* Accent on the beat, 1 exactly on it. The last third of the beat gathers for the next one, so that nothing
 * goes from still to full in a single picture (visible as a jerk when the venue runs at 25-30 Hz). */
const RISE=.38;function accent(ph,decay=3.4){const f=ph-Math.floor(ph),low=Math.exp(-(1-RISE)*decay);return f<1-RISE?Math.exp(-f*decay):low+(1-low)*(.5-.5*Math.cos(Math.PI*(f-1+RISE)/RISE))}
/* DJ performance. A bar-based plan of real booth work (EQ, faders, cueing, browsing, headphones, reading the room);
 * hands follow damped targets, so every change of action, tempo or a stop of the music blends naturally. */
/* Small human moments, chosen by the song itself (BBUltraNeon.song measures it): hands together over the head in a quiet passage, headphones put
 * right, a hand through the hair, a look at a band mate; the lift after a quiet passage always wins. A moment starts on a two-bar border, so it
 * is on the beat, and some passages bring the whole band together. Nothing measured (menus, tests): no moments, the plans run as before. */
const MOMENTS={dj:{quiet:['adjust','clap','adjust','point'],loud:['point','jump','adjust'],cheer:'point',all:.62,few:.20},singer:{quiet:['horns','clap','fist','ahead','hair','bang','cheer'],loud:['jump','horns','ahead','hair'],all:.8,few:.15},guitarist:{quiet:['clap','hair','clap','look'],loud:['look','horns','hair'],cheer:'horns',all:.55,few:.24},bassist:{quiet:['clap','look','hair'],loud:['look','horns'],cheer:'horns',all:.45,few:.22},drummer:{quiet:['click','click','aim'],loud:['aim'],cheer:'aim',all:.40,few:.08},percussion:{quiet:['clap','clap','hair'],loud:['clap'],cheer:'clap',all:.6,few:.10}},BRIEF={adjust:6,hair:4,horns:4,aim:4,point:6,ahead:6};
const chance=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233)*43758.5453;return x-Math.floor(x)};
function moments(role,song=()=>root.BBUltraNeon?.song){
  const R=MOMENTS[role],salt=Object.keys(MOMENTS).indexOf(role)+1;let block=null,now=null,calm=false,last=null,cheer=null,until=-1;
  return (ph,moving)=>{const s=song();if(!moving||!s?.live){now=null;block=null;return null}
    // Fifty more in a row: the stage salutes the player. A lost streak is met with nothing at all.
    const c=s.cheer||0;if(cheer!==null&&c===cheer+1&&R.cheer)until=ph+5;cheer=c;
    if(s.rise){now=null;return 'rise'}if(ph<until&&until-ph<=5)return R.cheer;
    // The song climbs toward a drop that is already known: hands on the filters, the singer brings the hands of the audience together.
    if(s.build>0){now=null;block=null;return role==='dj'?'eq':role==='singer'&&s.build>.25?'clap':null}
    const b=Math.floor(Math.max(0,ph)/8);
    if(b!==block){block=b;calm=s.quiet;const key=s.seed*7+b;now=null;
      if(b>0){const together=calm&&role!=='drummer'&&chance(key,.5)<.34,list=calm?R.quiet:s.loud?R.loud:null;
        if(together)now='clap';else if(list&&chance(key,salt)<(calm?R.all:R.few)){now=list[Math.floor(chance(key,salt+20)*list.length)];if(now===last)now=list[(list.indexOf(now)+1)%list.length]}}
      if(now)last=now}
    // The song came back without a clear lift: hands return to the instrument within the moment.
    if(now&&calm&&s.loud)now=null;
    return now&&ph-b*8<(BRIEF[now]||8)?now:null};
}
function djAct(d,gear){
  const moment=moments('dj'),tall=d.height/1.80;
  const plan=['eq','cue','fader','phones','laptop','eq','room','browse','laptop','lift'],y=gear.top,z=gear.z,S={l:{p:V(-.2,y+.10,z),d:V(0,-.4,1),b:V(0,1,.3),pole:V(-1,-.5,-.3)},r:{p:V(.2,y+.10,z),d:V(0,-.4,1),b:V(0,1,.3),pole:V(1,-.5,-.3)}};
  // MakeHuman's left side is +x.
  const side={l:1,r:-1},cur={nod:0,yaw:0,pitch:.18,lean:.10,sway:0,e:.7,curl:{l:[.3,.35,.4,.45],r:[.3,.35,.4,.45]},th:{l:.3,r:.3}};let last=null,init=false;
  /* The desk's controls move only under a finger. Rows of knobs are 0-3 from the audience side; decks are numbered along x.
   * Positions are booth coordinates (metres) and mirror booth() in ultra-neon.js. */
  const desk={knob:Array.from({length:16},(_,i)=>i%4===3?.5:.42+.16*((i*7)%4)/3),fader:[0,1,2,3].map(c=>.5*((c*7)%3)/2+.2),cross:.5,jog:[0,1.3,2.6,.7],spin:0,gap:{l:null,r:null}},SPIN=3.49;
  const table=gear.table,small=Math.max(0,1.80-d.height)*.8; // a shorter performer leans in further
  const spot={knob:(c,r)=>V(-.135+c*.09,table+.133,z+.145-r*.052),fader:c=>V(-.135+c*.09,table+.128,z-.170+.09*desk.fader[c]),cross:()=>V(-.045+.09*desk.cross,table+.128,z-.193),jog:(i,a)=>V([-.86,-gear.jog,gear.jog,.86][i]+.066*Math.sin(a),table+.125,z-.045-.066*Math.cos(a)),dial:()=>V(-gear.jog+gear.dial[0],table+.120,z+gear.dial[1])};
  /* Typing: a new key every half beat, and now and then the pad under the keys. x and z are on the laptop, up is how far the finger is off it. */
  const lap=gear.laptop,typed=ph=>{const n=Math.floor(ph*2),f=ph*2-n,go=ease((f-.45)/.45),pad=i=>i%16>10,key=i=>pad(i)?[.030*Math.sin(i*1.3),-.068+.018*Math.cos(i*2.1)]:[-.11+.20*chance(i,3),.008+.021*Math.floor(4*chance(i,5))],a=key(n),b=key(n+1),x=a[0]+(b[0]-a[0])*go,q=a[1]+(b[1]-a[1])*go,up=(pad(n)&&pad(n+1)?.003:.024)*Math.sin(Math.PI*go);
    return {up,at:V(lap.x+x*Math.cos(lap.turn)+q*Math.sin(lap.turn),lap.y+.005+up,lap.z-x*Math.sin(lap.turn)+q*Math.cos(lap.turn))}};
  const mixer=s=>({d:V(-side[s]*.20,-.55,.82),b:V(side[s]*.10,.80,.60)}),flat=s=>({d:V(side[s]*.05,-.30,.95),b:V(0,.95,.30)});
  /* What a hand does in an action. at = the control under the index finger; use(share) moves that control while the finger is on it. */
  function want(name,s,ph,block){
    const w=Math.sin(ph*Math.PI*.5),slow=Math.sin(ph*Math.PI*.25),lead=s==='r',pinch=[.42,.55,.70,.76],knob=(c,r,to)=>{const i=c*4+r;return {...mixer(s),at:spot.knob(c,r),use:k=>desk.knob[i]+=(to-desk.knob[i])*k,lean:(desk.knob[i]-.5)*.3,c:pinch,t:.55}};
    const slide=(c,to)=>({...mixer(s),at:spot.fader(c),use:k=>desk.fader[c]+=(to-desk.fader[c])*k,c:[.40,.46,.66,.74],t:.5});
    const wide=side[s],rest={p:V(wide*.36,y+.055,z-.17),d:V(-wide*.25,-.12,.95),b:V(0,.98,.12),c:[.25,.28,.32,.38],t:.2};
    if(name==='eq')return lead?knob(block%2,1+block%2,.5+.42*w):knob(3,1+(block>>1)%2,.5+.30*slow);
    if(name==='fader')return lead?slide(block%2,.5+.45*slow):{...flat(s),at:spot.jog(2,.10*w),scratch:[2,.10*w],c:[.16,.20,.26,.34],t:.2};
    if(name==='cue')return lead?{...flat(s),at:spot.jog(1,.42*Math.sin(ph*Math.PI)),scratch:[1,.42*Math.sin(ph*Math.PI)],c:[.16,.18,.26,.34],t:.15}:slide(3,.55+.40*w);
    if(name==='laptop'){if(lead)return knob(2+block%2,2,.5+.25*slow);const k=typed(ph);return {d:V(.42,-.46,.78),b:V(.10,.86,.50),at:k.at,raise:k.up+Math.max(0,Math.abs(cur.step-.23-small*.9)-.03),c:[.34,.44,.52,.60],t:.35}}
    if(name==='browse')return lead?{...mixer(s),at:spot.dial(),use:()=>{},lean:.12*w,c:pinch,t:.45}:rest;
    if(name==='phones')return s==='l'?{ear:true,c:[.30,.32,.38,.45],t:.15}:{...mixer(s),at:spot.cross(),use:k=>desk.cross+=(.5+.42*slow-desk.cross)*k,c:[.40,.46,.66,.74],t:.5};
    if(name==='adjust')return {ear:true,c:[.30,.32,.38,.45],t:.15};
    if(name==='clap')return {p:V(wide*(.045+.17*Math.pow(Math.sin(Math.PI*ph),2)),1.80*tall,.17),d:V(-wide*.10,.98,.10),b:V(wide*.96,.10,.10),c:[.08,.09,.11,.14],t:.15,up:true};
    if(name==='point')return lead?{p:V(wide*.40,(1.42+.04*Math.cos(ph*Math.PI*2))*tall,.46),d:V(wide*.25,.22,1),b:V(-wide*.1,1,-.2),c:[.05,.78,.86,.9],t:.6,up:true}:slide(3,.55+.40*w);
    // Jumping on the beat: one arm winds round, a turn a beat, highest as the feet leave the floor; the other fist drives along in front.
    if(name==='jump'){const a=ph*Math.PI*2;return lead?{p:V(wide*(.40+.21*Math.sin(a)),(1.60-.17*Math.cos(a))*tall,.22+.05*Math.cos(a)),d:V(wide*(.10+.45*Math.sin(a)),.95,.15),b:V(0,.15,-1),c:[1.25,1.28,1.30,1.32],t:1.1,up:true}:{p:V(wide*.33,(1.17+.05*Math.cos(a))*tall,.36),d:V(-wide*.25,.75,.60),b:V(wide*.35,.55,-.75),c:[1.25,1.28,1.30,1.32],t:1.1,up:true}}
    if(name==='room')return s==='l'?rest:knob(0,3,.5+.3*slow);
    // One arm up with the beat; the other rides the filter.
    return s==='r'?{p:V(wide*.40,1.70+.055*Math.cos(ph*Math.PI*2),.20),d:V(wide*.12,.97,.20),b:V(0,.2,-1),c:[.10,.12,.16,.22],t:.1,up:true}:knob(3,3,.5+.45*Math.sin(ph*Math.PI*.125));
  }
  /* Work is concentrated, not stern: the mouth stays closed and a little pleased, the brows relaxed. The big smile belongs to the big moments. */
  const face={eq:{smile:.12,brow:.24},cue:{smirk:.24,brow:.24},fader:{smile:.20,brow:.20},phones:{smile:.26,brow:.26},browse:{smirk:.14,brow:.22},laptop:{smile:.08,brow:.24},room:{smile:.42,brow:.26},lift:{smile:.85,brow:.50,jaw:.11},adjust:{smile:.14,brow:.12},clap:{smile:.70,brow:.42},point:{smile:.60,brow:.42,smirk:.2},jump:{smile:.85,brow:.55,jaw:.11}};
  // The head bends a little and the eyes do the rest: a face that hangs straight down shows the audience a forehead.
  const head={eq:[.11,-.05],cue:[.14,-.34],fader:[.12,.10],phones:[.09,.26],browse:[.14,-.36],laptop:[.13,.52],room:[-.04,.28],lift:[-.10,-.10],adjust:[.13,-.10],clap:[-.10,.10],point:[-.06,-.24],jump:[-.02,.06]};
  /* Now and then the DJ looks up at the audience for a moment and smiles; the hands keep working. look: 0 the work, 1 the audience. */
  const WORK=['eq','cue','fader','phones','browse','laptop','adjust'],eyesAt=V(),hp=V(),toWork=new THREE.Quaternion(),glance={look:0,from:3,until:4.4};
  const go={l:{key:null,miss:1,R:V(),v:V(),p:V(),pv:V()},r:{key:null,miss:1,R:V(),v:V(),p:V(),pv:V()}},scr={l:0,r:0},grip=[0,0,0,0],W=7.5;let block=-1,sum=0,n=0,before=null,chosen='eq';
  /* The plan sets the work; the song overrules it: a clear rise brings the arm up, a quiet passage never does. */
  function choose(bar,energy){if(bar!==block){const avg=n?sum/n:null,jump=avg!==null&&before!==null&&bar===block+1?avg-before:0;before=avg;block=bar;sum=n=0;const p=plan[bar%plan.length];chosen=jump>.22&&chosen!=='lift'?'lift':p==='lift'&&avg!==null&&avg<.30?'phones':p}sum+=energy;n++;return chosen}
  return {plan,desk,glance,current:'eq',tick(ph,energy,t,moving){
    const dt=last===null?0:clamp(t-last,0,.12);last=t;const bar=Math.floor(Math.max(0,ph)/8),planned=moving?choose(bar,energy):'room',extra=moment(ph,moving),burst=moving&&(extra==='rise'||extra!=='eq'&&root.BBUltraNeon?.song?.live&&root.BBUltraNeon.song.since<4.5),name=burst?'jump':extra||planned;this.current=name;
    const k=init?1-Math.exp(-dt*(name==='lift'||name==='jump'?6:4.2)):1,k2=init?1-Math.exp(-dt*7):1,mix=(a,b,r)=>a+(b-a)*r,e=cur.e=mix(cur.e,moving?.45+.55*clamp(energy):0,k);init=true;
    // Nod lands on the beat and rebounds; breathing continues when the music stops.
    const works=moving&&WORK.includes(name);if(t>glance.until||t<glance.from-14){glance.from=t+3.6+4.2*chance(Math.floor(t*7),31);glance.until=glance.from+1.3+1.1*chance(Math.floor(t*7),32)}
    glance.look=mix(glance.look,works&&t>glance.from?1:0,init?1-Math.exp(-dt*5.5):1);const up=glance.look,mimic=face[name];
    // Where the eyes go: the hand that does the work, seen from the head as it was held a moment ago.
    let gx=0,gy=0;if(works){eyesAt.copy(S[name==='laptop'||name==='fader'?'l':'r'].p);d.local(d.bones.head,hp);eyesAt.sub(hp);eyesAt.y-=.09;eyesAt.applyQuaternion(d.worldQ(d.bones.head,toWork).invert());gx=clamp(Math.atan2(eyesAt.x,eyesAt.z),-.30,.30)*(1-up);gy=clamp(Math.atan2(eyesAt.y,Math.hypot(eyesAt.x,eyesAt.z)),-.34,.10)*(1-up)+.10*up}
    d.express(t,moving?{...mimic,smile:(mimic.smile||0)+.20*up,brow:mimic.brow+.12*up,gx,gy}:{smile:.28,brow:.18});const nod=e*(.10*accent(ph)-.03),breath=Math.sin(t*1.45)*.006,[pitch0,yaw0]=head[name],pitch=mix(pitch0,-.05,up*.85),yaw=mix(yaw0,0,up*.6);
    cur.pitch=mix(cur.pitch,pitch,k*.7);cur.yaw=mix(cur.yaw,yaw+(name==='room'?.25*Math.sin(t*.35):0),k*.6);cur.lean=mix(cur.lean,({browse:.27,laptop:.20,cue:.17,eq:.21,lift:.02,clap:.03,point:.12,jump:.05}[name]??.10)+(name==='browse'||name==='laptop'||name==='eq'?small:0),k*.6);
    cur.sway=mix(cur.sway,moving?Math.sin(ph*Math.PI*.5)*.028*e:.020*Math.sin(t*.9),k2);cur.jump=mix(cur.jump||0,name==='jump'?1:0,1-Math.exp(-dt*(name==='jump'?7:9)));
    // Up between the beats, down on them, with knees that take the landing.
    const air=cur.jump*.125*Math.pow(Math.abs(Math.sin(Math.PI*ph)),.85),land=cur.jump*.050*Math.pow(Math.abs(Math.cos(Math.PI*ph)),8),s=cur.sway*(1-.6*cur.jump),bob=e*.016*accent(ph)*(1-cur.jump)+land;
    // A step to the side brings the laptop within reach; the hands still find every control, because their targets are on the table.
    {const w=2.4,to=name==='laptop'?.23+small*.9:0,x=(cur.step||0)-to,v=cur.stepV||0,q=Math.exp(-w*dt),A=v+w*x;cur.step=to+(x+A*dt)*q;cur.stepV=(v-w*A*dt)*q}d.group.position.set(s+cur.step,air-bob,0);d.turn('pelvis',.0,s*.8,-s*1.3);d.turn('spine_01',cur.lean*.35,cur.yaw*.08,s*.9);d.turn('spine_02',cur.lean*.35+breath,cur.yaw*.10,s*.9);d.turn('spine_03',cur.lean*.30+breath+nod*.22,cur.yaw*.12,s*.5);
    // The neck takes back part of the lean of the body, as anybody's does.
    const level=cur.lean*.55;d.turn('neck_01',cur.pitch*.35-level*.5+nod*.4,cur.yaw*.30,-s*.8);d.turn('head',cur.pitch*.55-level*.5+nod*.6,cur.yaw*.45,-s*1.1);
    // Knees give with the bob so the feet stay planted.
    for(const q of 'lr'){d.turn('thigh_'+q,-bob*2.4-air*1.6,0,s*1.2);d.turn('calf_'+q,bob*4.8+air*4.4,0,0);d.turn('foot_'+q,-bob*2.4+air*2.6,0,0);d.turn('clavicle_'+q,0,0,(name==='lift'||name==='jump')&&q==='r'?-.22:0)}
    d.bones.Root.updateMatrixWorld(true);const hold=[0,0,0,0];
    for(const q of 'lr'){
      const a=want(name,q,moving?ph:0,moving?bar:0),h=S[q],g=go[q],off=d.group.position;
      if(a.ear){const E=d.local(d.bones.head,V()),o=V(side[q]*.155,.045,.02).applyQuaternion(d.bones.head.quaternion);a.p=E.add(o).add(V(side[q]*.035,-.085,.045));a.d=V(-side[q]*.12,.95,-.25);a.b=V(side[q],.12,.15);a.pole=V(side[q]*.75,-.75,.25)}
      const b=a.up?V(side[q]*1,-.35,-.1):a.pole||V(side[q]*.80,-.75,-.45);if(a.lean){a.d.x+=a.lean;a.b.addScaledVector(a.d,-a.b.dot(a.d)/a.d.lengthSq())}
      h.d.lerp(a.d,k).normalize();h.b.lerp(a.b,k).normalize();h.pole.lerp(b,k);
      for(let i=0;i<4;i++)cur.curl[q][i]=mix(cur.curl[q][i],a.c[i],k);cur.th[q]=mix(cur.th[q],a.t,k);d.hand(q,cur.curl[q],cur.th[q],.35);
      // A finger on a control places the wrist: exact contact, whatever the body does. Gear stands still while the performer sways.
      const goal=a.at?a.at.clone().sub(off).sub(d.held(q,d.tip(q),h.d,h.b)):a.up||a.ear?a.p:a.p.clone().sub(off);
      // The way there is a critically damped glide that keeps its speed when the task changes, lifted clear of the gear in between.
      const key=moving?name+bar:'rest';if(g.key!==key){if(g.key!==null){g.R.copy(g.p).sub(goal);g.v.copy(g.pv)}g.key=key}
      if(dt){const x=Math.exp(-W*dt),A=g.v.clone().addScaledVector(g.R,W);g.R.addScaledVector(A,dt).multiplyScalar(x);g.v.addScaledVector(A,-W*dt).multiplyScalar(x)}
      const p=goal.add(g.R);if(dt)g.pv.copy(p).sub(g.p).divideScalar(dt).clampLength(0,2.5);g.p.copy(p);h.p.copy(p);h.p.y+=.05*Math.tanh(5*Math.hypot(g.R.x,g.R.z));
      const gap=g.R.length()+g.miss+(a.raise||0),on=a.at?1-ease((gap-.008)/.022):0;desk.gap[q]=a.at?gap:null;if(moving&&on&&a.use)a.use((1-Math.exp(-dt*5))*on);
      if(a.scratch){const [i,x]=a.scratch;hold[i]=on;if(on===1)desk.jog[i]-=x-scr[q];scr[q]=x}
      g.miss=d.reach(q,h.p,h.pole,h.d,h.b);
    }
    // Platters turn while the song runs, stop under a hand and coast to a halt afterwards.
    desk.spin+=((moving?SPIN:0)-desk.spin)*(1-Math.exp(-dt*2.5));for(let i=0;i<4;i++){grip[i]+=((hold[i]||0)-grip[i])*(1-Math.exp(-dt*14));desk.jog[i]=(desk.jog[i]+desk.spin*dt*(1-grip[i]))%(Math.PI*2)}
    d.flow(t);
    d.setGlow(moving?accent(ph,3)*e:.15);
  }};
}
return {restyle,WARDROBE,PRINTS,OUTFITS,get outfit(){return outfit},create,decode,djAct,ease,clamp,accent,moments,MOMENTS,light,washAt,gels,GELS,stageWash};
});
