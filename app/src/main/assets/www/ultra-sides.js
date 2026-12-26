/* MIDI-Beat Ultra: what stands along the sides of the venues. Metal: club walls under years of posters, stickers and scrawl, behind the
 * torches and guitars that hang there. Ibiza: a row of beach bars that closes off the empty deck. Original designs, visual only;
 * Neon: balconies in the hall's own language, two bars under them, an entrance and a backstage door.
 * every name and slogan is made up for the game. Built on first use, hidden outside Ultra. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltraSides=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
const THREE=root.THREE;if(!THREE)return {};
function random(seed){return ()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const WORDS=['NO FAIL','LOUD ROOM','KICK CLUB','TOM RIOT','BEAT BOMB','STREAK 100','RUM SJU','EJ INSLÄPP','BACKSTAGE','LIVE FRE 21','MER VOLYM','SOUNDCHECK','OFFBEAT','HI-HATERS','NOISE TAX','REPLOKAL 4','SLUTSÅLT','ONE MORE','SNARE ALARM','GRÖT & GROOVE','TAPE HISS','DUNDER','BLAST BEET','ROST','FULL STACK','RATTLE','GRUS','B-SIDE','KABELBROTT','ENCORE!'];
const FACES=['"Saira Extra Condensed"','"Saira Semi Condensed"','Fredoka','Georgia','"Courier New"','Impact'];
/* Tiles without seams: everything that crosses an edge is drawn once more on the other side. */
function paint(c,W,H,seed=11){
  const r=random(seed),pick=a=>a[r()*a.length|0],R=(a,b)=>a+(b-a)*r(),u=H/1024;
  c.fillStyle='#37302a';c.fillRect(0,0,W,H);
  const wrapped=(x,y,rot,size,fn)=>{for(const dx of [0,-W,W])for(const dy of [0,-H,H]){if(x+dx<-size||x+dx>W+size||y+dy<-size||y+dy>H+size)continue;c.save();c.translate(x+dx,y+dy);c.rotate(rot);fn();c.restore()}};
  // Drawing twice must give the same picture: each item gets its own number series.
  const item=(x,y,rot,size,fn)=>{const s=r()*1e9|0;wrapped(x,y,rot,size,()=>fn(random(s)))};
  for(let i=0;i<70;i++)item(R(0,W),R(0,H),R(-.2,.2),260*u,q=>{c.fillStyle=pick2(q,['#5b4a34','#2a2622','#6d5a2c','#433b36','#1e1b1a','#58382a']);c.globalAlpha=.35+.4*q();c.beginPath();for(let k=0;k<9;k++){const a=k/9*6.283,d=(60+q()*150)*u;c.lineTo(Math.cos(a)*d*1.4,Math.sin(a)*d)}c.fill()});
  function pick2(q,a){return a[q()*a.length|0]}
  const paper=['#d9cfb8','#cfc8bd','#b9ad92','#e0dccf','#a8b7a4','#c7a94a','#b84a34','#7f9bb0','#d28aa0','#1b1a1c','#23262e','#5e7d5a'];
  const fit=(q,text,w,h,face)=>{c.font=`800 ${100*u}px ${face},sans-serif`;const m=c.measureText(text).width||1,s=Math.min(w/m,h/(80*u));c.save();c.scale(s,s);c.fillText(text,0,0);c.restore()};
  // One of a few hand-made motifs: skull, bolt, star, eye, speaker, rays.
  const motif=(q,s,fg,bg)=>{const k=q()*6|0;c.fillStyle=fg;c.strokeStyle=fg;c.lineWidth=s*.09;c.beginPath();
    if(k===0){c.ellipse(0,-s*.12,s*.42,s*.40,0,0,7);c.fill();c.fillRect(-s*.23,s*.12,s*.46,s*.30);c.fillStyle=bg;c.beginPath();c.ellipse(-s*.17,-s*.08,s*.11,s*.13,.2,0,7);c.ellipse(s*.17,-s*.08,s*.11,s*.13,-.2,0,7);c.fill();for(let i=-1;i<2;i++)c.fillRect(i*s*.13-s*.015,s*.22,s*.03,s*.2)}
    else if(k===1){for(const [x,y] of [[.12,-.5],[-.30,.08],[-.02,.08],[-.14,.5],[.30,-.10],[.03,-.10]])c.lineTo(x*s,y*s);c.fill()}
    else if(k===2){for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,d=i%2?.21:.5;c.lineTo(Math.cos(a)*d*s,Math.sin(a)*d*s)}c.fill()}
    else if(k===3){c.ellipse(0,0,s*.48,s*.26,0,0,7);c.stroke();c.beginPath();c.arc(0,0,s*.17,0,7);c.fill();for(let i=0;i<7;i++){const a=-2.6+i*.35;c.beginPath();c.moveTo(Math.cos(a)*s*.48,Math.sin(a)*s*.32);c.lineTo(Math.cos(a)*s*.62,Math.sin(a)*s*.48);c.stroke()}}
    else if(k===4){c.arc(0,0,s*.45,0,7);c.stroke();c.beginPath();c.arc(0,0,s*.27,0,7);c.stroke();c.beginPath();c.arc(0,0,s*.11,0,7);c.fill()}
    else{for(let i=0;i<14;i++){const a=i*Math.PI/7;c.moveTo(0,0);c.lineTo(Math.cos(a)*s*.55,Math.sin(a)*s*.55);c.lineTo(Math.cos(a+.2)*s*.55,Math.sin(a+.2)*s*.55)}c.fill()}};
  const poster=(x,y,w,h)=>item(x,y,R(-.10,.10),Math.max(w,h),q=>{const bg=pick2(q,paper),dark=/^#(1|2)/.test(bg),fg=dark?pick2(q,['#e6dcc4','#e8b43a','#d8452c']):pick2(q,['#141315','#141315','#7c1d16','#1d3556']);
    c.globalAlpha=.94;c.fillStyle=bg;c.beginPath();const e=()=>(q()-.5)*7*u;c.moveTo(-w/2+e(),-h/2+e());for(let i=1;i<=6;i++)c.lineTo(-w/2+w*i/6,-h/2+e());if(q()<.35){c.lineTo(w/2,h*.2);c.lineTo(w*.2,h/2)}else c.lineTo(w/2+e(),h/2+e());for(let i=5;i>=0;i--)c.lineTo(Math.min(-w/2+w*i/6,w*.2),h/2+e());c.fill();
    c.save();c.clip();c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';const f=pick2(q,FACES);
    c.save();c.translate(0,-h*.34);fit(q,pick2(q,WORDS),w*.88,h*.20,f);c.restore();c.save();c.translate(0,h*.02);motif(q,Math.min(w,h)*.52,fg,bg);c.restore();
    if(q()<.6){c.save();c.translate(0,h*.33);fit(q,pick2(q,WORDS),w*.80,h*.11,f);c.restore()}for(let i=0;i<3;i++)c.fillRect(-w*.35,h*(.41+i*.025),w*(.4+.3*q()),h*.008);
    // Print wear and folds
    c.globalAlpha=.18;c.fillStyle=dark?'#fff':'#4a3a22';for(let i=0;i<16;i++)c.fillRect((q()-.5)*w,(q()-.5)*h,q()*w*.3,q()*h*.02);c.globalAlpha=.28;c.fillStyle='#000';c.fillRect(-w/2,-1*u,w,2*u);c.restore();
    if(q()<.6){c.globalAlpha=.55;c.fillStyle=pick2(q,['#d9cf9e','#c9c9c9','#26241f']);for(const s of [-1,1]){c.save();c.translate(s*w*.46,-h*.47);c.rotate(s*.7);c.fillRect(-22*u,-7*u,44*u,14*u);c.restore()}}c.globalAlpha=1});
  const sticker=(x,y,s)=>item(x,y,R(-.55,.55),s*2,q=>{const bg=pick2(q,['#d8d4c8','#c33a24','#e0a92e','#17171a','#2f6f8f','#4d8a4a','#c65b8b','#e6e2d6','#17171a','#7d4aa0']),fg=/17171a|c33a24|2f6f8f|4d8a4a|7d4aa0/.test(bg)?pick2(q,['#efe8d6','#f0c23c']):'#151416',k=q();c.globalAlpha=.95;c.fillStyle=k<.5?'#dcd8cc':bg;
    if(k<.42){const w=s*(1.5+q()),h=s*.62;c.fillRect(-w/2-3*u,-h/2-3*u,w+6*u,h+6*u);c.fillStyle=bg;c.fillRect(-w/2,-h/2,w,h);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';fit(q,pick2(q,WORDS),w*.86,h*.72,pick2(q,FACES))}
    else if(k<.75){c.beginPath();c.arc(0,0,s*.60,0,7);c.fill();c.fillStyle=bg;c.beginPath();c.arc(0,0,s*.55,0,7);c.fill();motif(q,s*.8,fg,bg)}
    else{c.fillRect(-s*.55,-s*.55,s*1.1,s*1.1);c.fillStyle=bg;c.fillRect(-s*.5,-s*.5,s,s);motif(q,s*.8,fg,bg)}
    c.globalAlpha=1});
  const scrawl=(x,y,s,col,w)=>item(x,y,R(-.25,.25),s*3,q=>{c.strokeStyle=col;c.lineCap=c.lineJoin='round';c.lineWidth=w;c.globalAlpha=.88;
    if(q()<.45){c.font=`700 ${s}px ${pick2(q,FACES)},cursive`;c.textAlign='center';c.lineWidth=w*.7;c.strokeText(pick2(q,WORDS).toLowerCase(),0,0)}
    else{c.beginPath();let px=-s*1.2,py=0;c.moveTo(px,py);for(let i=0;i<7;i++){const nx=px+s*(.2+.3*q()),ny=(q()-.5)*s*1.3;c.bezierCurveTo(px+s*(q()-.2),py-s*q(),nx-s*q()*.6,ny+s*q(),nx,ny);px=nx;py=ny}c.stroke()}
    // Paint runs
    if(w>5*u)for(let i=0;i<3;i++){const dx=(q()-.5)*s*1.8;c.lineWidth=w*.35;c.beginPath();c.moveTo(dx,0);c.lineTo(dx,s*(.4+q()*1.2));c.stroke()}c.globalAlpha=1});
  const torn=()=>item(R(0,W),R(0,H),R(-.3,.3),120*u,q=>{c.fillStyle=pick2(q,['#cfc6b2','#b7ab90','#8d8574']);c.globalAlpha=.75;c.beginPath();for(let k=0;k<11;k++){const a=k/11*6.283,d=(18+q()*52)*u;c.lineTo(Math.cos(a)*d*1.3,Math.sin(a)*d)}c.fill();c.globalAlpha=1});
  const spray=['#0d0c0d','#0d0c0d','#d9d3c4','#b3261a','#c99a1e','#3b7d8c'];
  for(let i=0;i<26;i++)scrawl(R(0,W),R(0,H),R(60,130)*u,pick(spray),R(5,11)*u);
  for(let i=0;i<60;i++)torn();
  for(let i=0;i<64;i++){const w=R(95,165)*u;poster(R(0,W),R(0,H),w,w*R(1.25,1.5))}
  for(let i=0;i<30;i++)scrawl(R(0,W),R(0,H),R(45,100)*u,pick(spray),R(3,9)*u);
  for(let i=0;i<230;i++)sticker(R(0,W),R(0,H),R(22,58)*u);
  for(let i=0;i<40;i++)scrawl(R(0,W),R(0,H),R(20,55)*u,pick(['#0d0c0d','#e8e2d4','#0d0c0d']),R(2,4)*u);
  // Smoke, damp and hands: one brown-black film over everything ties the colours together.
  c.globalCompositeOperation='multiply';c.fillStyle='#b9a688';c.fillRect(0,0,W,H);
  for(let i=0;i<90;i++)item(R(0,W),R(0,H),0,190*u,q=>{const d=(60+q()*130)*u,g=c.createRadialGradient(0,0,0,0,0,d);g.addColorStop(0,'rgba(52,40,30,.55)');g.addColorStop(1,'rgba(52,40,30,0)');c.fillStyle=g;c.fillRect(-d,-d,2*d,2*d)});
  c.globalCompositeOperation='source-over';
}
const cache={},F=v=>'('+v.toFixed(2)+')'; // brackets: a minus sign may stand in front

function texture(size){if(cache[size])return cache[size];const e=root.document.createElement('canvas');e.width=size*2;e.height=size;paint(e.getContext('2d'),size*2,size);const t=new THREE.CanvasTexture(e);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return cache[size]=t}
const shared=()=>root.BBUltraNeon.shared;
/* The wall is lit by what hangs on it: torches every nine units and red light from the stage end. */
function wallMaterial(size,{z0,torchY,first,scale,back=false}){return new THREE.ShaderMaterial({name:'ultra-graffiti',toneMapped:false,uniforms:{uBeat:shared().uBeat,uEnergy:shared().uEnergy,uTime:shared().uTime,map:{value:texture(size)}},
  vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform sampler2D map;uniform float uBeat,uEnergy,uTime;varying vec3 vP;
  void main(){float a=${back?'vP.x':'vP.z*sign(vP.x)'},y=vP.y;vec2 q=vec2(a,y)/vec2(${F((21*scale))},${F((10.5*scale))});float row=floor(q.y);
    // Each row is shifted, so the pattern does not repeat straight above itself.
    vec2 uv=vec2(q.x+row*.37,q.y);vec3 c=texture2D(map,uv).rgb;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.86)*1.05;
    float board=abs(fract(a/${F((4.5*scale))})-.5);c*=.35+.65*smoothstep(.5,.488,board);c+=vec3(.05,.045,.04)*smoothstep(.484,.488,board)*(1.-smoothstep(.488,.493,board));
    vec3 l=vec3(.17,.175,.20);float pulse=.72+.28*uBeat*(.4+.6*uEnergy);
    ${back?`float g=exp(-pow((abs(vP.x)-9.)/6.5,2.))*exp(-pow((y-6.)/6.,2.));l+=vec3(.62,.36,.30)*g*pulse+vec3(.50,.49,.50)*exp(-pow(vP.x/7.,2.)-pow((y-9.)/5.,2.))*.6;`
    :`float k=clamp(floor((vP.z-${F(first)})/9.+.5),0.,5.),dz=vP.z-${F(first)}-k*9.,dy=y-${F(torchY)},f=.92+.08*sin(uTime*7.4+k*2.7+sign(vP.x));
    l+=vec3(.92,.80,.66)*f*exp(-(dz*dz+dy*dy*.8)/${F((11*scale*scale))})+vec3(.46,.30,.28)*pulse*exp(-max(0.,vP.z-${F(z0)})/11.)*.55;`}
    l*=(.25+.75*smoothstep(-.5,${F((4*scale))},y))*(1.-.80*smoothstep(${F((9*scale))},${F((19*scale))},y));gl_FragColor=vec4(c*l*${back?'.95':'1.55'},1.);}`})}
function metal(E,menu){
  const g=new THREE.Group(),dz=menu?-6.1:-49;g.name='ultra-graffiti';const small=(root.innerWidth||1280)*(root.devicePixelRatio||1)<1100||root.matchMedia?.('(pointer: coarse)')?.matches,size=small?512:1024;
  const walls=[],parts=[g];E.g.traverse(o=>{if(o.name==='neon-sidewall')walls.push(o)});E.g.updateMatrixWorld(true);
  const h=menu?16:30,scale=menu?.72:1,mat=wallMaterial(size,{z0:dz,torchY:(menu?4.7:6.25)-.35,first:dz-4+3.15,scale});
  // In front of the raised panels, behind everything that hangs there.
  // Hung on the walls themselves, which follow the shape of the screen.
  for(const w of walls){const s=Math.sign(w.position.x),m=new THREE.Mesh(new THREE.PlaneGeometry(70,h),mat);m.name='ultra-graffiti-side';m.position.set(-s*.455,h/2-(menu?0:6),dz+22);m.rotation.y=-s*Math.PI/2;w.add(m);parts.push(m)}
  if(!menu){const old=E.g.getObjectByName('lab-metal-industrial-backdrop');const m=new THREE.Mesh(new THREE.PlaneGeometry(37,18),wallMaterial(size,{z0:dz,torchY:0,first:0,scale:.9,back:true}));m.position.set(0,10.2,-53.30);if(old)m.renderOrder=old.renderOrder;g.add(m)}
  E.g.add(g);return {set visible(v){for(const p of parts)p.visible=v}};
}
/* ---------- Ibiza: beach bars ---------- */
function straw(){return new THREE.ShaderMaterial({name:'ultra-thatch',toneMapped:false,side:THREE.DoubleSide,uniforms:{uBeat:shared().uBeat,uEnergy:shared().uEnergy},
  vertexShader:'varying vec2 vUv;varying vec3 vN;varying float vT;void main(){vUv=uv;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vT=fract(instanceMatrix[3].z*.37);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float uBeat,uEnergy;varying vec2 vUv;varying vec3 vN;varying float vT;float h(float x){return fract(sin(x*91.7)*4375.5);}
  void main(){float n=floor(vUv.x*220.),s=h(n),y=vUv.y;if(y<.10*s)discard;float layer=fract(y*4.+.12*h(n+7.)),v=.55+.45*h(n*1.7+floor(y*4.));
    vec3 c=mix(vec3(.33,.22,.12),vec3(.62,.45,.24),v)*(.55+.45*smoothstep(0.,.35,layer));float sun=max(0.,dot(normalize(vN),normalize(vec3(-.24,.30,-.93))));
    vec3 l=vec3(.23,.21,.28)+vec3(.95,.52,.30)*sun;if(!gl_FrontFacing)l=vec3(.95,.52,.24)*(.55+.15*uBeat*uEnergy);gl_FragColor=vec4(c*l*(.9+.2*vT),1.);}`})}
function ibiza(E,menu){
  const N=root.BBUltraNeon,g=new THREE.Group();g.name='ultra-beach-bars';const surf=board(),k=N.kit(g,N.THEMES.cala),S=menu?.60:1,n=menu?5:7,pitch=11.5,roofs=[],r=random(5),X=22.5,z0=menu?-9:-46;
  const pole=0x64492c,dark=0x3a2a1e,plank=0x4a3220,warm=0x18d8ff; // the theme turns the first LED colour into amber
  g.scale.setScalar(S);
  const cloth=[0x83392a,0x215c5a,0x9c742e,0xa0957e],glass=[0x2f8f6a,0xb5762c,0x3f7fa0,0xc9c2a8,0x9a3c30];
  for(const s of [-1,1]){
    for(let i=0;i<n;i++){const kind=(i+(s>0?1:0))%3,z=(z0/S)+i*pitch,y0=menu?0:E.groundAt?.(z)??0; // on the ground, which falls toward the stage
      k.at([s*X,y0,z],[0,-s*Math.PI/2+(r()-.5)*.10,0],()=>{
        for(const px of [-3.7,3.7])for(const pz of [-2.1,2.1])k.cyl([px,2.9,pz],.13,5.8,pole,0,[0,0,(r()-.5)*.05]);
        for(const pz of [-2.1,2.1])k.cyl([0,5.55,pz],.10,8.0,pole,0,[0,0,Math.PI/2]);
        // Back wall of split bamboo: closes the view to the open deck.
        for(let q=0;q<19;q++)k.box([-3.6+q*.40,2.35+.10*r(),-2.15],[.33,4.7+.2*r(),.09],q%3?0x4c3822:0x3c2b1a,0);
        k.box([0,.10,0],[8.1,.20,5.0],dark,0);
        if(kind===0){ // bar with shelves of bottles
          k.box([0,1.35,1.7],[7.2,2.3,.55],plank,0);k.box([0,2.56,1.75],[7.7,.14,1.0],0x70502e,0);for(let q=0;q<13;q++)k.box([-3.3+q*.55,1.35,1.99],[.40,2.1,.06],q%2?0x563e24:0x46311c,0);
          for(const y of [2.7,3.7]){k.box([0,y,-1.85],[6.4,.09,.5],plank,0);for(let q=0;q<13;q++){const h=.36+.26*r();k.cyl([-2.9+q*.48,y+.05+h/2,-1.82],.085,h,glass[r()*5|0],0)}}
          k.box([0,2.62,-1.95],[6.2,.04,.04],warm,3,[0,0,0],r());for(const q of [-2.4,-.8,.8,2.4]){k.cyl([q,1.55,2.75],.34,.14,0x70502e,0);k.cyl([q,.80,2.75],.06,1.4,dark,0)}
        }else if(kind===1){ // lounge: day beds, cushions and curtains
          k.box([0,.75,-1.0],[6.8,.55,1.9],plank,0);k.box([0,1.12,-1.0],[6.6,.26,1.8],0x968a70,0);for(let q=0;q<6;q++)k.box([-2.7+q*1.08,1.55,-1.65],[.85,.72,.26],cloth[(q+i)%4],0,[-.25,0,(r()-.5)*.2]);
          for(const q of [-1,1])for(let w=0;w<3;w++)k.box([q*(3.45-w*.18),2.9,2.15],[.15,5.0-w*.5,.10],0x8d7f62,0,[0,0,q*w*.05]);k.cyl([0,.95,1.2],.75,.12,0x70502e,0);k.cyl([0,.5,1.2],.10,.9,dark,0);
        }else{ // boards for hire
          for(let q=0;q<5;q++){const c=cloth[(q+i)%4],h=4.2+.5*r();k.at([-2.7+q*1.35,h/2+.2,-1.75],[-.10,0,(r()-.5)*.08],()=>{k.mesh(surf,[0,0,0],c,0)})}k.box([0,3.3,-1.6],[7.0,.12,.16],pole,0);
          k.box([1.6,.95,1.5],[3.4,1.5,.9],plank,0);k.box([1.6,1.75,1.5],[3.7,.12,1.1],0x70502e,0);for(let q=0;q<4;q++)k.box([.5+q*.75,1.93,1.5],[.5,.24,.7],cloth[q],0);
        }
        // Sign board and hanging lanterns
        k.box([0,5.15,2.35],[3.4,.75,.12],0x33231a,0);k.box([0,5.15,2.42],[2.9,.05,.03],warm,3,[0,0,0],i*.17);for(const q of [-2.6,0,2.6]){k.cyl([q,4.75,.6],.012,1.0,dark,0);k.ball([q,4.15,.6],.24,warm,3)}});
      roofs.push([s*X,5.55+y0,z,1.0+.10*r(),i]);
      if(i<n-1){for(let q=0;q<9;q++)k.cyl([s*(X+1.9),y0+1.55+.12*r(),z+4.5+q*.34],.10,3.1,q%2?pole:0x4e3a22,0);
        // String lights sag between the roofs
        for(let q=1;q<8;q++){const t=q/8;k.ball([s*(X-3.1),y0+6.1-Math.sin(t*Math.PI)*1.3,z+t*pitch],.10,warm,3)}}
    }
  }
  k.build('ultra-beach-bar',{round:6,ball:[7,5]});
  const cone=new THREE.ConeGeometry(1,1,4,1,true).rotateY(Math.PI/4),m=new THREE.InstancedMesh(cone,straw(),roofs.length*2),o=new THREE.Object3D();
  roofs.forEach(([x,y,z,w],i)=>{o.rotation.set(0,Math.PI/2,0);o.position.set(x,y+1.35,z);o.scale.set(6.9*w,3.3,4.9);o.updateMatrix();m.setMatrixAt(i*2,o.matrix);o.position.y=y+2.55;o.scale.set(4.3*w,2.5,3.0);o.updateMatrix();m.setMatrixAt(i*2+1,o.matrix)});
  m.name='ultra-thatch';m.frustumCulled=false;g.add(m);E.g.add(g);return g;
}
function board(){const s=new THREE.Shape();s.moveTo(0,-2.1);s.bezierCurveTo(.62,-1.7,.62,1.0,0,2.2);s.bezierCurveTo(-.62,1.0,-.62,-1.7,0,-2.1);return new THREE.ExtrudeGeometry(s,{depth:.10,bevelEnabled:false,curveSegments:8})}
/* ---------- Neon: balconies, bars and doors ---------- */
/* The guests keep their places (index.html, makeCinema07): three steps from x 15, 1.17 deep and .72 high, in three sections. Only what they
 * stand on is new: folded fascias with a light seam like the ribs of the hall, slanted balusters and hexagonal brackets. */
const STEP={x:15,y:4.36,run:1.17,rise:.72,parts:[[-44.2,-30.6],[-28.7,-15],[-13,.6]]};
function letters(k,text,h,col,at){ // tube letters from straight strokes on a grid of 2 by 4
  const F={B:[[0,0,0,4],[0,4,1.6,4],[1.6,4,2,3.2],[2,3.2,1.6,2],[0,2,1.6,2],[1.6,2,2,1],[2,1,1.6,0],[1.6,0,0,0]],A:[[0,0,1,4],[1,4,2,0],[.45,1.6,1.55,1.6]],R:[[0,0,0,4],[0,4,1.7,4],[1.7,4,2,3],[2,3,1.6,2],[1.6,2,0,2],[1,2,2,0]],E:[[2,0,0,0],[0,0,0,4],[0,4,2,4],[0,2,1.5,2]],X:[[0,0,2,4],[0,4,2,0]],I:[[1,0,1,4]],T:[[1,0,1,4],[0,4,2,4]]},u=h/4,w=text.length*2.7*u;
  [...text].forEach((c,i)=>{for(const [a,b,d,e] of F[c]||[])k.beam(at(-w/2+(i*2.7+.35+a)*u,b*u),at(-w/2+(i*2.7+.35+d)*u,e*u),h*.085,h*.085,col,3,i*.04)})}
function neon(E,menu){
  const N=root.BBUltraNeon,g=new THREE.Group(),old=[];g.name='ultra-balconies';E.g.traverse(o=>{if(o.name==='lab-gallery-structure')old.push([o,o.layers.mask])});
  const api={set visible(v){g.visible=v;for(const [o,m] of old)o.layers.mask=v?0:m},group:g};if(menu||!old.length)return api;
  const k=N.kit(g),r=random(8),PAL=[0x18d8ff,0xff3fb4,0x8a5bff,0xffb347],dark=0x191b27,panel=0x12141d,steel=0x7c8698,ground=z=>E.groundAt?.(z)??-1;
  for(const s of [-1,1]){const glow=PAL[s<0?0:1];
    for(const [z0,z1] of STEP.parts){const len=z1-z0,zc=(z0+z1)/2;
      for(let i=0;i<3;i++){const x=STEP.x+i*STEP.run,y=STEP.y+i*STEP.rise;k.box([s*x,y-.10,zc],[STEP.run+.02,.20,len],0x222634,4);k.box([s*(x+.10),y-.50,zc],[STEP.run,.62,len],panel,4);k.box([s*(x-STEP.run/2+.01),y-.05,zc],[.05,.05,len],steel,1)}
      // Folded fascia: leans out from the soffit to the edge, then back in under the rail. The seam runs in the fold.
      k.beam([s*14.95,3.42,z0],[s*14.95,3.42,z1],.10,.10,steel,1);
      k.at([s*14.62,3.80,zc],[0,0,s*.52],()=>k.box([0,0,0],[.12,.86,len],dark,4));k.at([s*14.42,4.36,zc],[0,0,-s*.12],()=>k.box([0,0,0],[.12,.42,len],0x1f2230,4));
      const n=Math.round(len/1.5);for(let i=0;i<n;i++){const a=z0+(i+.06)*len/n,b=z0+(i+.94)*len/n;k.beam([s*14.36,4.14,a],[s*14.36,4.14,b],.07,.055,glow,3,i/n*.8);if(i%2)k.at([s*14.545,3.80,(a+b)/2],[0,0,s*.52],()=>k.box([0,0,0],[.05,.44,(b-a)*.72],0x323846,2))}
      // Rail: a flat steel hand rest on slanted twin balusters with three tight wires.
      k.box([s*14.40,5.18,zc],[.20,.06,len],steel,1);k.box([s*14.40,5.135,zc],[.05,.02,len-.3],PAL[2],3,[0,0,0],.3);for(const y of [4.66,4.82,4.98])k.box([s*14.41,y,zc],[.018,.018,len],0x8d97aa,1);
      for(let i=0;i<=n;i++){const z=z0+.08+i*(len-.16)/n;k.beam([s*14.42,4.45,z-.12],[s*14.42,5.16,z+.12],.045,.07,dark,0);k.beam([s*14.42,4.45,z+.12],[s*14.42,5.16,z-.12],.045,.07,dark,0)}
      // Soffit with sunken light lines, carried by half hexagons that grow out of the wall.
      k.box([s*16.9,3.40,zc],[4.1,.10,len],panel,4);for(const x of [15.7,17.4])k.box([s*x,3.335,zc],[.07,.03,len-1.2],PAL[2],3,[0,0,0],x*.1);
      for(const z of [z0+2.1,zc,z1-2.1]){const p=[[18.95,.6],[18.35,1.9],[16.9,3.15],[15.0,3.36]];for(let i=0;i<3;i++)k.beam([s*p[i][0],p[i][1],z],[s*p[i+1][0],p[i+1][1],z],.30,.34,dark,4);k.beam([s*18.06,2.0,z+.19],[s*16.75,3.13,z+.19],.05,.04,glow,3,.5)}
    }
    // Stairs between the sections: lit edges and a gate.
    for(const z of [-29.65,-14]){for(let i=0;i<3;i++){const x=STEP.x+i*STEP.run,y=STEP.y+i*STEP.rise;k.box([s*x,y-.12,z],[STEP.run,.23,1.9],0x222634,4);k.box([s*(x-.585),y-.02,z],[.03,.03,1.5],PAL[3],3,[0,0,0],i*.2)}k.box([s*14.42,4.0,z],[.10,.75,1.9],dark,4)}
  }
  // Bars under the balconies, one a side at different places, with lit shelves, bottles and hanging lamps.
  const glass=[0x2f8f6a,0xb5762c,0x3f7fa0,0xc9c2a8,0x9a3c50];
  for(const [s,zc] of [[-1,-35.5],[1,-23.5]]){const y0=ground(zc),L=11,tint=s<0?0x0b3450:0x4a0f36;
    k.box([s*18.55,(y0+3.3)/2,zc],[.30,3.3-y0,L+.6],0x0c0d14,0);for(let i=0;i<5;i++)k.box([s*18.38,y0+2.75,zc+(i-2)*L/5],[.03,1.9,L/5-.22],tint,3,[0,0,0],i*.13);
    for(const y of [y0+1.95,y0+2.75]){k.box([s*18.12,y,zc],[.50,.05,L-.3],steel,1);for(let i=0;i<24;i++){if(r()<.16)continue;const h=.36+.26*r();k.cyl([s*(18.05+.14*r()),y+.025+h/2,zc-L/2+.5+i*(L-1)/23],.075,h,glass[r()*5|0],0)}}
    k.box([s*16.35,y0+1.12,zc],[.80,2.24,L],0x171a24,0);k.box([s*16.30,y0+2.28,zc],[1.12,.09,L+.3],0x1c2130,0);k.box([s*15.735,y0+2.28,zc],[.03,.10,L+.32],steel,1);k.box([s*15.92,y0+2.10,zc],[.04,.045,L-.2],PAL[s<0?0:1],3,[0,0,0],.2);for(let i=0;i<9;i++)k.at([s*15.93,y0+1.05,zc+(i-4)*L/9],[i%2?.5:-.5,0,0],()=>k.box([0,0,0],[.05,1.7,.05],steel,1));
    for(let i=0;i<4;i++){const z=zc+(i-1.5)*L/4;k.cyl([s*16.35,3.10,z],.012,.5,0x2a2e38,1);k.ball([s*16.35,2.78,z],.15,PAL[3],3)}
    letters(k,'BAR',.62,PAL[3],(a,b)=>[s*15.6,2.62+b,zc-s*0+(s>0?a:-a)]);k.beam([s*15.63,3.3,zc-.8],[s*15.63,3.3,zc+.8],.03,.03,steel,1)}
  // Entrance and backstage door in the walls opposite.
  const door=(s,z,w,h,col,sign)=>{const y0=ground(z),x=18.72;k.box([s*x,y0+h/2,z],[.22,h+.5,w+.7],0x232736,0);for(const e of [-1,1]){k.box([s*(x-.13),y0+h/2,z+e*w/4],[.08,h,w/2-.06],0x0f1118,0);k.box([s*(x-.18),y0+h*.46,z+e*.22],[.05,.55,.05],0xb9c2d2,1);k.cyl([s*(x-.18),y0+h*.72,z+e*w/4],.26,.03,0x8d97aa,1,[0,0,Math.PI/2]);k.cyl([s*(x-.20),y0+h*.72,z+e*w/4],.20,.03,col,3,[0,0,Math.PI/2],.1)}
    k.box([s*(x-.14),y0+.03,z],[.10,.05,w],col,3);if(sign){k.box([s*(x-.35),y0+h+.18,z],[.10,.50,1.7],0x10141a,0);letters(k,sign,.30,0x38e08a,(a,b)=>[s*(x-.43),y0+h+.03+b,z+(s>0?a:-a)])}};
  door(1,-38.5,3.4,3.3,PAL[2],'EXIT');door(-1,-20.5,3.8,3.3,PAL[0],'EXIT');door(1,-9,3.4,3.3,PAL[1],'');door(-1,-7,3.4,3.3,PAL[2],'');
  k.build('ultra-balcony',{round:10,ball:[10,7]});E.g.add(g);return api;
}
function mount(E,{menu=false}={}){const make={neon,metal,ibiza}[E.style];if(!make||!root.BBUltraNeon)return null;let g=null;return {get group(){return g},set(on){if(on&&!g)g=make(E,menu);if(g)g.visible=on}}}
return {mount,paint,WORDS};
});
