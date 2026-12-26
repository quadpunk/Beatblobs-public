/* MIDI-Beat Ultra: the metal band. Singer, guitarist, bassist and drummer with original instruments. Visual only.
 * Every movement is a function of the song's beat phase, so sticks land and strings are struck on the beat. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BBUltraBand=api})(typeof globalThis!=='undefined'?globalThis:this,root=>{
'use strict';
const THREE=root.THREE;if(!THREE)return {};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{ease,clamp,accent}=root.BBUltraPerformer||{},side={l:1,r:-1},TOP=1.10,RISER=.34;
const fract=x=>x-Math.floor(x);
/* Resting (count-in, silence, after the song): weight from foot to foot and a look around, never frozen.
 * Shared body language: beat nod, sway, breathing and a stance that keeps the feet planted. */
function mover(d,{stance=.12,y=0,turn=0,seated=false,prop=null}={}){
  let last=null;const c={live:0,e:.5,bang:0,jump:0,prop:0,low:0,sway:.03,yaw:0,pitch:.05,lean:.05};
  /* Both shoes stay where they were put, whatever the hips do; the hips come down as far as the longer leg needs. In a jump the feet follow, toes down. */
  const feet={l:V(),r:V()},P=d.group.position,mid=d.info.pelvis.head;d.feet=feet;d.air=0;
  function stand(air){const cy=Math.cos(turn),sy=Math.sin(turn),need={};d.air=air;
    for(const q of 'lr'){const A=d.info['foot_'+q].head,G=d.legs[q],x=A.x+side[q]*(G.l1+G.l2)*Math.sin(stance)-mid.x,z=A.z-mid.z,F=feet[q].set(d.homeX+mid.x+x*cy+z*sy,A.y+y+air*1.25,mid.z-x*sy+z*cy),H=d.local(d.bones['thigh_'+q],V()).add(P),R=(G.l1+G.l2)*.990;
      // The left shoe goes up on the monitor in an arc and stays there, sole flat against its slope.
      if(q==='l'&&prop&&c.prop>0){const k=ease(clamp((c.prop-.22)/.78)),h=ease(clamp(c.prop/.66));F.x+=(prop[0]-F.x)*k;F.y+=(prop[1]-F.y)*h+.07*Math.sin(Math.PI*k);F.z+=(prop[2]-F.z)*k} // up first, then forward
      need[q]=H.y-F.y-Math.sqrt(Math.max(.01,R*R-(H.x-F.x)**2-(H.z-F.z)**2))}
    const m=(need.l+need.r+Math.sqrt((need.l-need.r)**2+.0002))/2;P.y-=(m+Math.sqrt(m*m+.00005))/2+.085*c.low;
    for(const q of 'lr')d.plant(q,feet[q].clone().sub(P),turn+side[q]*.10,air*3.2-(q==='l'?.62*ease(clamp((c.prop-.25)/.55)):0))}
  return {c,step(ph,e,t,moving,w){const dt=last===null?0:clamp(t-last,0,.12);last=t;const k=1-Math.exp(-dt*3.4),mix=(a,b)=>a+(b-a)*(dt?k:0);
    c.live=mix(c.live,moving?1:0);for(const n of ['yaw','pitch','lean','bang'])c[n]=mix(c[n],w[n]||0);c.sway=mix(c.sway,w.sway??.03);c.e=mix(c.e,clamp(e));c.jump+=((w.jump&&moving?1:0)-c.jump)*(1-Math.exp(-dt*(w.jump?7:9)));
    c.prop=clamp(c.prop+(w.prop&&moving?dt/.90:-dt/.80));c.low+=((w.low&&moving?1:0)-c.low)*(1-Math.exp(-dt*3.4));
    // Jumping: up between the beats, down on them, as the DJs do.
    const air=c.jump*.125*Math.pow(Math.abs(Math.sin(Math.PI*ph)),1.6); // the knees take the landing
    const L=c.live*(.5+.5*c.e),idle=1-c.live,look=c.yaw+idle*.30*Math.sin(t*.55+d.homeX*2),drop=accent(ph),bang=c.bang*L,sway=c.sway*Math.sin(ph*Math.PI*.5)*L+idle*.022*Math.sin(t*.9+d.homeX*3),breath=Math.sin(t*1.5)*.007,bob=seated?0:.018*drop*L,nod=bang*(drop*.55-.16);
    d.group.position.x=d.homeX+sway;d.group.position.y=y-bob*(1-.4*c.jump)+air;
    d.turn('pelvis',0,turn+sway*.8,-sway);d.turn('spine_01',c.lean*.4,c.yaw*.1,sway*.7);d.turn('spine_02',c.lean*.35+breath+nod*.25,c.yaw*.12,sway*.7);d.turn('spine_03',c.lean*.25+breath+nod*.35,c.yaw*.13,sway*.4);
    d.turn('neck_01',c.pitch*.4+nod*.55,look*.3,-sway);d.turn('head',c.pitch*.6+nod*.85,look*.45,-sway);
    if(!seated)stand(air);
    d.bones.Root.updateMatrixWorld(true);return L}};
}
/* A hand that leaves the instrument for a moment (see moments() in ultra-performer.js): wrist, finger direction, back of the hand, elbow, fingers.
 * The clap meets exactly on the beat. */
const FREE={clap:'lr',fist:'r',horns:'r',hair:'r',wind:'r'};
function raised(d,q,what,ph){const s=side[q],k=d.info.upperarm_l.head.y/1.475,hit=accent(ph,5);
  if(what==='clap')return {p:V(s*(.045+.17*Math.pow(Math.sin(Math.PI*ph),2)),1.80*k,.17),d:V(-s*.10,.98,.10),b:V(s*.96,.10,.10),o:V(s,-.3,-.1),c:[.08,.09,.11,.14],t:.2};
  if(what==='hair'){const u=ease(clamp(((ph%4+4)%4-.8)/2)),h=d.local(d.bones.head,V());return {p:h.add(V(s*(.165+.02*u),.07+.03*Math.sin(u*Math.PI),.15-.13*u)),d:V(-s*.62,.70,-.25),b:V(s*.62,.30,.72),o:V(s,-.35,.10),c:[.22,.24,.27,.32],t:.2}}
  // The DJ's winding arm: a turn a beat over the shoulder, highest as the feet leave the floor.
  if(what==='wind'){const a=ph*Math.PI*2;return {p:V(s*(.45+.18*Math.sin(a)),(1.60-.17*Math.cos(a))*k,.22+.05*Math.cos(a)),d:V(s*(.10+.45*Math.sin(a)),.95,.15),b:V(0,.15,-1),o:V(s,-.3,-.1),c:[1.25,1.28,1.30,1.32],t:1.1}}
  if(what==='horns')return {p:V(s*.40,(1.72+.07*hit)*k,.14),d:V(s*.08,.98,.14),b:V(s*.10,0,-1),o:V(s,-.3,0),c:[.04,.92,.92,.05],t:.75};
  return {p:V(s*.36,(1.60+.18*hit)*k,.16),d:V(s*.05,1,.12),b:V(s*.1,0,-1),o:V(s,-.2,0),c:[.95,.95,.95,.95],t:.7}}
/* ---------- instruments ---------- */
function outline(points,depth,bevel){const s=new THREE.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});g.translate(0,0,-depth/2);return g}
/* Local frame: +x along the neck, +y up across the strings, +z out of the face. Metres. Original body shape. */
function guitar(kit,theme,bass=false){
  const g=new THREE.Group(),X=x=>bass&&x>.14?.14+(x-.14)*1.32:x,mid=(a,z)=>(X(a)+X(z))/2,len=(a,z)=>X(z)-X(a),N=bass?4:6,gap=bass?.0112:.0068;g.name=bass?'ultra-bass':'ultra-guitar';const k=kit(g,theme);
  // The bass has its own rounder body with two long horns, a longer neck and four heavier strings.
  const body=bass?[[.17,.035],[.15,.085],[.235,.165],[.215,.205],[.12,.185],[.02,.135],[-.10,.140],[-.22,.175],[-.315,.150],[-.345,.060],[-.330,-.060],[-.355,-.150],[-.270,-.200],[-.150,-.175],[-.03,-.135],[.07,-.150],[.155,-.175],[.170,-.135],[.125,-.080],[.17,-.030]]
    :[[.17,.035],[.12,.075],[.17,.205],[.10,.155],[-.02,.125],[-.12,.135],[-.30,.235],[-.215,.06],[-.235,-.02],[-.33,-.20],[-.13,-.150],[.00,-.130],[.09,-.150],[.135,-.215],[.12,-.075],[.17,-.030]];
  k.mesh(outline(body,.026,.006),[0,0,0],0x16171b,0);k.mesh(outline(body.map(([x,y])=>[x*.86-.008,y*.84]),.004,.002),[0,0,.021],bass?0xb9b2a4:0x7a1410,0);
  k.box([mid(.14,.58),0,.017],[len(.14,.58),.046,.020],0x2a1a12,0);k.box([mid(.14,.58),0,.029],[len(.14,.58),.044,.006],0x120d0b,0);for(let i=1;i<17;i++)k.box([X(.58-.40*(1-Math.pow(2,-i/12))*1.62),0,.033],[.0025,.042,.002],0xc8ccd4,1);
  const hx=X(.58)-.58;k.mesh(outline([[.575,-.024],[.575,.024],[.66,.050],[.755,.020],[.70,-.005],[.735,-.050]].map(([x,y])=>[x+hx,y]),.012,.003),[0,0,.012],0x16171b,0);for(let i=0;i<N;i++)k.cyl([.610+hx+i*(bass?.030:.018),.040-i*.003,.022],bass?.009:.006,.022,0xc8ccd4,1,[Math.PI/2,0,0]);
  for(const x of [-.045,.055])k.box([x,0,.032],[.034,.078,.014],0x0a0a0c,0);k.box([-.125,0,.034],[.022,.086,.014],0xc8ccd4,1);k.box([-.185,0,.032],[.016,.080,.012],0xc8ccd4,1);
  for(let i=0;i<N;i++)k.box([mid(-.185,.585),(i-(N-1)/2)*gap,.0405],[len(-.185,.585),(bass?.0022:.0011)+.00018*i,bass?.0022:.0011],0xe6e8ee,1);for(let i=0;i<3;i++)k.cyl([-.15-i*.030,-.085-i*.016,.036],.012,.018,0xc8ccd4,1,[Math.PI/2,0,0]);
  k.build('ultra-guitar');return g;
}
function microphone(kit,theme){const g=new THREE.Group(),k=kit(g,theme);k.cyl([0,-.075,0],.0135,.15,0x17181c,0);k.cyl([0,.004,0],.020,.016,0x8d9098,1);k.ball([0,.030,0],.027,0x9a9da6,2);k.cyl([0,.022,0],.0275,.006,0xc8ccd4,1);k.build('ultra-mic');return g}
/* Kit positions relative to the drummer's stool (metres, floor at 0, audience toward +z). Drummer's right hand is at -x. */
const KIT={hat:[.40,.86,.42],snare:[.20,.67,.44],tom1:[.13,.90,.66],tom2:[-.19,.90,.66],floor:[-.44,.68,.40],crash1:[.56,1.17,.72],crash2:[-.52,1.20,.76],ride:[-.66,.96,.44]};
function drums(kit,theme){
  const g=new THREE.Group();g.name='ultra-drums';const k=kit(g,theme),shell=0x5a0f0d,chrome=0xc8ccd4,skin=0xd8d2c6,X=Math.PI/2;
  const drum=(p,r,h,rot=[0,0,0])=>k.at(p,rot,()=>{k.cyl([0,-h/2,0],r,h,shell,0);k.cyl([0,-.004,0],r*1.02,.014,chrome,1);k.cyl([0,-h+.004,0],r*1.02,.014,chrome,1);k.cyl([0,.001,0],r*.95,.008,skin,0);for(let i=0;i<8;i++){const a=i*Math.PI/4;k.box([Math.cos(a)*r*1.015,-h/2,Math.sin(a)*r*1.015],[.012,h*.80,.012],chrome,1)}});
  const stand=(x,z,h)=>{k.cyl([x,h/2,z],.010,h,chrome,1);for(let i=0;i<3;i++){const a=i*2.094+.4;k.beam([x,.17,z],[x+Math.cos(a)*.20,.01,z+Math.sin(a)*.20],.013,.013,chrome,1)}};
  // Twin kick drums facing the audience, each with an original ember-ring emblem.
  for(const x of [.27,-.31])k.at([x,.29,.86],[X,0,0],()=>{k.cyl([0,0,0],.275,.40,shell,0);for(const y of [-.19,.19])k.cyl([0,y,0],.288,.026,chrome,1);k.cyl([0,.202,0],.262,.008,0x131316,0);k.torus([0,.208,0],.165,.012,0xff4a22,3);for(let i=0;i<5;i++){const a=i*1.2566-X;k.beam([Math.cos(a)*.155,.208,Math.sin(a)*.155],[Math.cos(a+2.513)*.155,.208,Math.sin(a+2.513)*.155],.007,.006,0xd8dce4,3)}});
  drum(KIT.snare,.178,.14,[.10,0,0]);drum(KIT.tom1,.150,.20,[.34,0,-.10]);drum(KIT.tom2,.165,.22,[.34,0,.10]);drum(KIT.floor,.205,.38);for(const a of [0,2.1,4.2])k.box([KIT.floor[0]+Math.cos(a)*.21,.24,KIT.floor[2]+Math.sin(a)*.21],[.012,.48,.012],chrome,1);stand(.20,.44,.52);
  const cym=(p,r,tilt)=>{stand(p[0],p[2]+.02,p[1]-.01);k.at(p,tilt,()=>{k.cyl([0,0,0],r,.005,0xc89a48,1);k.cyl([0,.004,0],r*.62,.005,0xd8ac58,1);k.cyl([0,.011,0],r*.22,.018,0xd8ac58,1);k.cyl([0,.03,0],.012,.024,0x17181c,0)})};
  cym(KIT.crash1,.225,[.26,0,.16]);cym(KIT.crash2,.235,[.26,0,-.16]);cym(KIT.ride,.265,[.16,0,-.18]);cym(KIT.hat,.175,[0,0,0]);k.cyl([KIT.hat[0],KIT.hat[1]-.022,KIT.hat[2]],.175,.005,0xc89a48,1);
  k.cyl([0,.48,-.02],.17,.09,0x141416,0);k.cyl([0,.22,-.02],.018,.44,chrome,1);
  k.build('ultra-drums');return g;
}
/* ---------- performances ---------- */
/* The voice in the song decides (BBVocals.stage, see vocals.js): microphone up from just before the first word to the end of the phrase,
 * short breaths included; lowered in instrumental parts, where the singer headbangs, claps, holds the microphone out to the crowd or
 * catches breath. Without an analysis the fixed two-bar plan runs as before. */
const SONG=['verse','point','verse','raise'],SOLO=['bang','horns','cheer','bang','clap','fist','groove','ahead'],LOWERED=new Set(['jump','ahead','bang','horns','rest','clap','cheer','fist','groove','hair']);
function singAct(d,mic,voice=()=>root.BBVocals?.stage||null){
  // Two-bar phrases: verse, scream over the crowd, crowd point, headbang, scream with the free arm thrown out.
  const plan=['verse','point','verse','bang','scream','raise','verse','bang'],m=mover(d,{stance:.17,y:0,prop:[.13,.276,.380]}),h={p:V(.25,1.0,.2),d:V(.2,-1,.2),b:V(1,0,0),o:V(1,-.6,-.4),c:.4},mo=d.info.mouth;let last=null,lift=1,jaw=0,open=0,clapping=0,winding=0;
  // Where the microphone hangs when it is not at the lips: position and direction of the handle.
  const moment=root.BBUltraPerformer.moments('singer'),low={p:V(-.34,1.02,.26),d:V(-.15,-.75,.60)},tmp=V(),q=new THREE.Quaternion(),kh=d.info.upperarm_l.head.y/1.475;
  return {plan,current:'verse',get lift(){return 1-ease(lift)},tick(ph,e,t,moving){const dt=last===null?0:clamp(t-last,0,.12),first=last===null;last=t;const v=moving?voice():null,block=Math.floor(Math.max(0,ph)/8),k=1-Math.exp(-dt*5);
    // A long, loud phrase gets its scream in the fourth block; a pause of under a bar is just a lowered hand.
    // In the instrumental parts the song's own quiet and lift choose what the free hand does.
    // On the drop, and while the song lifts after a quiet passage, the singer jumps with the DJ's winding arm.
    const N=root.BBUltraNeon,m0=moment(ph,moving),extra=moving&&N?.song?.live&&N.song.since<4.5&&N.song.since>=0?'rise':m0,own=!moving?'rest':!v?plan[block%plan.length]:v.mic?(block%8===7&&e>.55&&v.voice?'scream':SONG[block%SONG.length]):v.since<1.2||v.left<.9?'groove':SOLO[block%SOLO.length],name=this.current=moving&&extra&&(LOWERED.has(own)||!v&&own!=='scream')&&(!v||v.left>1.2)?extra==='rise'?'jump':extra:own;
    const pose={verse:{pitch:-.04,yaw:.22*Math.sin(ph*.39),lean:.10,bang:.35},point:{pitch:-.10,yaw:.35,lean:.12,bang:.25},bang:{pitch:.22,yaw:0,lean:.24,bang:.95},scream:{pitch:-.34,yaw:0,lean:-.10,bang:.15},raise:{pitch:-.16,yaw:-.12,lean:.02,bang:.4},rest:{pitch:.06,yaw:.1,lean:.03},
      clap:{pitch:-.10,yaw:.20*Math.sin(ph*.2),lean:.02,bang:.30,sway:.05},cheer:{pitch:-.05,yaw:-.18,lean:.16,bang:.20,sway:.04},fist:{pitch:-.08,yaw:.12,lean:.06,bang:.50},groove:{pitch:.05,yaw:.55*Math.sin(ph*.13+1),lean:.05,bang:.35,sway:.06},hair:{pitch:.04,yaw:.18,lean:.02,bang:.05,sway:.04},horns:{pitch:-.08,yaw:-.10,lean:.08,bang:.45},jump:{pitch:-.02,yaw:.06,lean:.05,bang:.20,jump:1,sway:.01},ahead:{pitch:-.06,yaw:.14,lean:.13,bang:.30,sway:.03}}[name];
    // Every fourth part one shoe goes up on the monitor, like a captain at the rail.
    if(moving&&STEADY.has(name)&&Math.floor(Math.max(0,ph)/8)%4===2){pose.prop=1;pose.lean=(pose.lean||0)+.07;pose.sway=.02}
    const L=m.step(ph,e,t,moving,pose);
    // The hand travels at a steady pace and eases in and out: quick up (in place as the word comes), unhurried down.
    const goal=LOWERED.has(name)?1:0;lift=first?goal:goal<lift?Math.max(goal,lift-dt/.36):Math.min(goal,lift+dt/.70);const out=ease(lift);
    // Syllables on the eighths while the microphone is up; held open on the scream; closed between the words when the voice is known.
    open+=((!v||v.voice?1:0)-open)*(first?1:1-Math.exp(-dt*16));const sing=(name==='scream'?.95:Math.max(0,Math.sin(fract(ph*2)*Math.PI))*(.45+.4*(Math.floor(ph*2)%3===0)))*open;const word=(1-out)*open*L;jaw=moving&&!v?.hush?Math.max(sing*(1-out)*L,name==='cheer'||name==='fist'?.30*accent(ph)*L:0):0;
    d.express(t,{...{verse:{frown:.22,brow:.25*Math.max(0,Math.sin(ph*.8))},point:{smile:.45,brow:.45},bang:{frown:.55,blink:.5},scream:{frown:.8,blink:.30},raise:{smile:.60,brow:.50},rest:{smile:.40},clap:{smile:.65,brow:.40},cheer:{smile:.55,brow:.60},fist:{frown:.35,smile:.30},groove:{smile:.35,brow:.10},hair:{smile:.35,brow:.15},horns:{smirk:.45,brow:.12},jump:{smile:.45,brow:.35},ahead:{smile:.30,brow:.40,smirk:.2}}[name],jaw:jaw*.42,sing:moving&&!v?.hush?word*(name==='scream'?.62:.18+.30*sing+.12*e):0,smirk:name==='rest'||name==='groove'?.45:0});
    const beat=.05*Math.cos(ph*Math.PI*2)*L,hit=accent(ph,5)*L;
    // Overhead clap: the hands meet exactly on the beat. The swing is added after the easing, so it never lags.
    clapping+=((name==='clap'?1:0)-clapping)*(first?1:k);winding+=((name==='jump'?1:0)-winding)*(first?1:k);const turn=ph*Math.PI*2,wind=winding*L;const swing=.17*Math.pow(Math.sin(Math.PI*ph),2)*clapping*L;
    // Microphone in the right hand: its head rides just in front of the lips, whatever the head does.
    const H=d.bones.head,hp=d.local(H,V()),hq=d.worldQ(H,q).clone(),lips=V(mo[0],mo[1],mo[2]).sub(d.info.head.head).applyQuaternion(hq).add(hp),fwd=V(0,0,1).applyQuaternion(hq);
    // Lowered, the arm hangs and the fist closes round the microphone as round a rail: thumb and head of the microphone forward, wrist straight.
    // The first three numbers are the head of the microphone, the last three point to its tail.
    const lowTo={clap:[-.075,1.92,.12,0,-.55,.83],cheer:[-.30,(1.46+beat*.4)*kh,.60,0,-.80,-.60],fist:[-.31,1.00*kh,.31,0,-.66,-.75],groove:[-.31,(1.00+beat*.3)*kh,.31,0,-.66,-.75],jump:[-.34,(1.16+beat*.6)*kh,.41,0,-.94,-.34],ahead:[-.31,.98*kh,.31,0,-.60,-.80]}[name]||[-.31,.90*kh,.28,0,-.45,-.89],lk=first?1:k;
    low.p.lerp(tmp.set(lowTo[0],lowTo[1],lowTo[2]),lk);low.d.lerp(tmp.set(lowTo[3],lowTo[4],lowTo[5]),lk).normalize();
    const down=V(-.36,-.62,.70).applyQuaternion(hq).normalize(),head=lips.clone().addScaledVector(fwd,.038);head.lerp(low.p,out);head.x-=swing*out;down.lerp(low.d,out).normalize();
    const grip=head.clone().addScaledVector(down,.115),back=V(-.85,.05,.45).lerp(tmp.set(-1,0,.05),out);back.addScaledVector(down,-back.dot(down)).normalize();const dir=back.clone().cross(down).normalize();
    d.reach('r',grip.clone().addScaledVector(dir,-.088).addScaledVector(back,.030),V(-.85,-.8,-.1).lerp(tmp.set(-.60,-.35,-1+.9*clapping),out),dir,back);d.hand('r',[.78,.80,.84,.88],.75);
    mic.position.copy(head);mic.quaternion.setFromUnitVectors(tmp.set(0,-1,0),down);
    const w={verse:{p:V(.40,1.02+beat*.5,.30),d:V(.15,.10,1),b:V(.35,.9,-.1),o:V(1,-.8,-.3),c:.32},point:{p:V(.50,1.42+beat,.44),d:V(.35,.30,1),b:V(.2,1,-.3),o:V(1,-.5,0),c:.12},bang:{p:V(.30,.94,.20),d:V(-.2,-.75,.6),b:V(.8,.2,.5),o:V(1,-.2,-.6),c:.45},scream:{p:V(.56,1.10+beat,-.02),d:V(.55,-.62,.45),b:V(.45,.25,-.85),o:V(.3,-.4,-1),c:.10},raise:{p:V(.36,1.86+beat,.12),d:V(.08,1,.05),b:V(.1,0,-1),o:V(1,-.2,0),c:.92},rest:{p:V(.28,.92,.08),d:V(.05,-1,.12),b:V(1,0,.1),o:V(.8,-.4,-.7),c:.30},
      clap:{p:V(.045,1.74,.17),d:V(-.10,.98,.10),b:V(.96,.10,.10),o:V(1,-.3,-.1),c:.10},cheer:{p:V(.27,1.52,.06),d:V(-.42,.86,.12),b:V(.45,.30,-.80),o:V(1,-.2,-.2),c:.22},fist:{p:V(.30,1.60+.20*hit,.16),d:V(.05,1,.12),b:V(.1,0,-1),o:V(1,-.2,0),c:.95},groove:{p:V(.29,.93+beat*.4,.10),d:V(.05,-1,.14),b:V(1,0,.1),o:V(.8,-.4,-.7),c:.30},jump:{p:V(.40,1.60*kh,.22),d:V(.10,.95,.15),b:V(0,.15,-1),o:V(1,-.35,-.1),c:1.0},ahead:{p:V(.27,1.43*kh+beat*.5,.60),d:V(.04,.06,1),b:V(-.10,1,-.10),o:V(1,-.6,0),c:.12},hair:name==='hair'?raised(d,'l','hair',ph):null,horns:name==='horns'?raised(d,'l','horns',ph):null}[name];if(name==='hair')w.c=.26;if(name==='horns')w.c=.5;
    const r=dt?1-Math.exp(-dt*(name==='fist'?11:5)):1;h.p.lerp(w.p,r);h.d.lerp(w.d,r).normalize();h.b.lerp(w.b,r).normalize();h.o.lerp(w.o,r);h.c+=(w.c-h.c)*r;d.reach('l',tmp.copy(h.p).add(V(swing+.21*Math.sin(turn)*wind,-.17*Math.cos(turn)*wind,.05*Math.cos(turn)*wind)),h.o,h.d.clone().add(V(.45*Math.sin(turn)*wind,0,0)).normalize(),h.b);d.hand('l',name==='point'||name==='ahead'?[.05,.78,.86,.9]:name==='horns'?[.04,.92,.92,.05]:h.c,.3+h.c*.5,.2);
  }};
}
const CLOSE=1.3;
function guitarAct(d,gtr,bass=false){
  // The strap runs from the upper horn over the left shoulder and down the back, following spine and guitar.
  const SEG=30,geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(SEG*6),3),idx=[];for(let i=0;i<SEG-1;i++)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
  geo.setAttribute('position',pos);geo.setIndex(idx);const belt=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x1d120d,side:THREE.DoubleSide,fog:false}));belt.name='ultra-strap';belt.frustumCulled=false;d.group.add(belt);
  const rest=[[.06,1.27,.185],[.105,1.42,.165],[.125,1.545,.075],[.115,1.565,-.02],[.06,1.45,-.15],[-.08,1.25,-.17],[-.20,1.09,-.10]].map(p=>V(p[0],p[1],bass&&p[2]>0?p[2]+.045:p[2]).multiplyScalar(d.info.upperarm_l.head.y/1.475)),pts=[V(),...rest.map(()=>V()),V()],curve=new THREE.CatmullRomCurve3(pts,false,'centripetal'),bp=V(),bq=new THREE.Quaternion();
  function strap(at){const B=d.bones.spine_03,h=d.info.spine_03.head;d.local(B,bp);d.worldQ(B,bq);pts[0].copy(at(bass?.205:.150,.185,-.012));rest.forEach((r,i)=>pts[i+1].copy(r).sub(h).applyQuaternion(bq).add(bp));pts[pts.length-1].copy(at(bass?-.33:-.285,bass?.12:.205,-.015));
    for(let i=0;i<SEG;i++){const u=i/(SEG-1),c=curve.getPoint(u),t=curve.getTangent(u),o=V(c.x-bp.x,0,c.z-bp.z),w=t.cross(o).normalize().multiplyScalar(.024);pos.setXYZ(i*2,c.x+w.x,c.y+w.y,c.z+w.z);pos.setXYZ(i*2+1,c.x-w.x,c.y-w.y,c.z-w.z)}pos.needsUpdate=true}
  const m=mover(d,{stance:.20,turn:-.10,prop:[bass?.31:.15,.276,.410]}),plan=bass?['groove','walk','low','bang','prop','leap','walk','high']:['riff','high','wind','bang','lead','lean','prop','low'],moment=root.BBUltraPerformer.moments(bass?'bassist':'guitarist'),off={l:0,r:0},doing={l:null,r:null},was={l:null,r:null},over={l:1,r:1};let last=null,ride=0,fret=.34,tilt=.36,center=V();
  // Hand q between its place on the strings and a moment in the air: out in front of the instrument and up, never through it.
  const hand=(q,dt,what,ph,p,o,dir,back,curl,th,spread=0)=>{const on=!!what&&FREE[what]?.includes(q);if(on&&doing[q]!==what){was[q]=off[q]>0?doing[q]:null;doing[q]=what;over[q]=0}over[q]=clamp(over[q]+dt/.50);off[q]=clamp(off[q]+(on?dt/.55:-dt/.50));const w=ease(off[q]);if(w>0){const g=raised(d,q,doing[q],ph);if(was[q]&&over[q]<1){const a=raised(d,q,was[q],ph),v=1-ease(over[q]);for(const k of 'pdbo')g[k].lerp(a[k],v);g.c=g.c.map((x,i)=>x+(a.c[i]-x)*v);g.t+=(a.t-g.t)*v} // from one gesture straight into the next
    p.lerp(g.p,w);p.z+=.15*Math.sin(Math.PI*w);p.x+=side[q]*.06*Math.sin(Math.PI*w);o.lerp(g.o,w);dir.lerp(g.d.normalize(),w).normalize();back.lerp(g.b.normalize(),w);back.addScaledVector(dir,-back.dot(dir)).normalize();curl=curl.map((c,i)=>c+(g.c[i]-c)*w);th+=(g.t-th)*w;spread*=1-w}d.reach(q,p,o,dir,back);d.hand(q,curl,th,spread)};
  return {plan,current:'riff',tick(ph,e,t,moving){const dt=last===null?0:clamp(t-last,0,.12);last=t;const extra=moment(ph,moving),name=!moving?'rest':extra==='rise'?(bass?'leap':'wind'):plan[Math.floor(Math.max(0,ph)/8)%plan.length],free=extra&&extra!=='rise'?extra:name==='wind'?name:null;this.current=free||name;
    const inward=bass?1:-1,L=m.step(ph,e,t,moving,free?{clap:{pitch:-.10,yaw:inward*.10,lean:.02,bang:.25,sway:.06},hair:{pitch:.04,yaw:-inward*.15,lean:.02,bang:.05,sway:.04},horns:{pitch:-.10,yaw:0,lean:.06,bang:.40},look:{pitch:.04,yaw:inward*.85,lean:.06,bang:.35,sway:.05},wind:{pitch:-.02,yaw:.06,lean:.05,bang:.20,sway:.01,jump:1}}[free]:{groove:{pitch:.12,yaw:-.22,lean:.06,bang:.45,sway:.05},walk:{pitch:.24,yaw:.30,lean:.02,bang:.30,sway:.06},riff:{pitch:.20,yaw:.22,lean:.10,bang:.55},lead:{pitch:.30,yaw:.38,lean:-.06,bang:.12,sway:.05},bang:{pitch:.20,yaw:0,lean:.26,bang:1.1},rest:{pitch:.10,yaw:.1,lean:.04},
      // One shoe on the monitor; the neck of the instrument high; low and wide with the hair flying.
      prop:{pitch:.12,yaw:-.10,lean:.16,bang:.55,sway:.03,prop:1},high:{pitch:-.12,yaw:.20,lean:-.10,bang:.12,sway:.04},low:{pitch:.26,yaw:0,lean:.30,bang:.95,low:1,sway:.02},
      // The leap: off the floor between the beats. The lean: far back, the neck almost upright, slowly from side to side.
      leap:{pitch:.06,yaw:0,lean:.10,bang:.25,sway:.01,jump:1},lean:{pitch:-.16,yaw:.16*Math.sin(ph*.39),lean:-.38,bang:.10,sway:.075}}[name]);
    d.express(t,free?{clap:{smile:.75,brow:.40},hair:{smile:.35,brow:.15},horns:{smirk:.45,brow:.12},look:{smile:.80,brow:.35},wind:{smile:.45,brow:.35}}[free]:{riff:{frown:.40,grit:bass?0:.30*accent(ph),smirk:bass?.55:0,gy:-.08},lead:{grit:.45+.40*Math.max(0,Math.sin(ph*.35)),brow:.45,blink:.45+.35*Math.sin(ph*.7)},bang:{frown:.35,grit:.80},groove:bass?{smirk:.85,brow:.10}:{smile:.45,brow:.12},walk:{smile:.12,smirk:bass?.6:.2,frown:.20,gy:-.14},rest:bass?{smirk:.6}:{smile:.30},prop:{grit:.45,brow:.25,smirk:.3},high:{brow:.50,grit:.30+.35*Math.max(0,Math.sin(ph*.35)),blink:.40},low:{frown:.45,grit:.65},leap:{smile:.40,brow:.35},lean:{brow:.45,blink:.45,grit:.25*Math.max(0,Math.sin(ph*.35))}}[name]);
    // The guitar hangs from the body: it follows the lower spine, so hands and strings always move together.
    const S=d.bones.spine_01,sp=d.local(S,V()),sq=d.worldQ(S,new THREE.Quaternion()).clone(),n=V(.905,tilt+=(({lead:.52,high:.86,lean:1.0,prop:.46,low:.24}[name]||.36)-tilt)*(dt?1-Math.exp(-dt*4):1),.06).normalize(),f=V(-.02,.14,1);f.addScaledVector(n,-f.dot(n)).normalize();const u=f.clone().cross(n).normalize();
    for(const v of [n,f,u])v.applyQuaternion(sq);ride+=((name==='lean'?1:0)-ride)*(dt?1-Math.exp(-dt*3.4):1);center.copy(sp).add(V(bass?-.12:-.05-.03*ride,bass?.020:.022+.055*ride,bass?.195:.205).applyQuaternion(sq));gtr.position.copy(center);gtr.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(n,u,f));
    const at=(x,y,z)=>center.clone().addScaledVector(n,x).addScaledVector(u,y).addScaledVector(f,z);
    // Left hand: chord shapes change every other beat; the lead part climbs the neck.
    const steps=[.44,.38,.49,.34],goal=bass?(moving?(name==='walk'?[.47,.42,.37,.32][Math.floor(ph)%4]:[.47,.47,.40,.44][Math.floor(ph/2)%4]):.45):name==='lead'||name==='high'||name==='lean'?.24+.10*(.5+.5*Math.sin(ph*Math.PI*.5)):moving?steps[Math.floor(ph/2)%4]:.42;fret+=(goal-fret)*(dt?1-Math.exp(-dt*14):1);
    // The palm lies under and behind the neck, thumb behind it; the fingers come round from below and press the strings from the front.
    const dd=f.clone().multiplyScalar(.95).addScaledVector(u,.28).addScaledVector(n,-.14).normalize(),db=u.clone().multiplyScalar(-1).addScaledVector(f,.28);db.addScaledVector(dd,-db.dot(dd)).normalize();
    const wig=.06*L*Math.sin(ph*Math.PI*(name==='lead'||name==='high'?4:2)),grip=[.52+wig,.55-wig*.5,.57+wig*.4,.62];d.hand('l',grip,.10,.30);
    hand('l',dt,free,ph,at(fret,-.001,.049).sub(d.held('l',d.tip('l','middle'),dd,db)),V(.75,-1,-.05),dd,db,grip,.10,.30);
    // Right hand: down on each eighth, up between, with a harder accent on the beat.
    const s=Math.cos(ph*Math.PI*4),amp=(bass?.010:.040+.018*accent(ph))*L,rd=u.clone().multiplyScalar(-.46).addScaledVector(n,.87).addScaledVector(f,-.12).normalize(),rb=f.clone().addScaledVector(u,.10);rb.addScaledVector(rd,-rb.dot(rd)).normalize();
    // The thumb strikes the strings, down on each eighth and up between; the other fingers lie stretched and loose below them.
    const roll=.10*s*L,pick=[.13-roll*.3,.12,.15,.20],th=.22+roll;d.hand('r',pick,th,CLOSE);
    hand('r',dt,free,ph,at(.05,s*amp,.054).sub(d.held('r',d.tip('r','thumb'),rd,rb)),V(-1,-.15,-.50),rd,rb,pick,th,CLOSE);
    strap(at);
  }};
}
/* One bar of sixteenths per hand; every eighth bar ends in a tom fill. */
const GROOVE={r:'h.h.h.h.h.h.h.h.',l:'....s.......s...'},DRIVE={r:'d.d.d.d.d.d.d.d.',l:'....s.......s..s'},FILL={r:'h.h.h.h.s.t.u.f.',l:'....s....s.t.u.f'},MAP={h:'hat',s:'snare',t:'tom1',u:'tom2',f:'floor',c:'crash1',k:'crash2',d:'ride'};
function hits(bar,hand){const b=bar%8,p=(b===7?FILL:b>=4?DRIVE:GROOVE)[hand].split('');if(hand==='r'&&(b===0||b===4))p[0]=b?'k':'c';return p}
function around(ph,hand){ // previous and next stroke of one hand around the phase
  const s=ph*4,i=Math.floor(s),get=j=>hits(Math.floor(j/16),hand)[((j%16)+16)%16];let a=i,b=i+1;while(get(a)==='.')a--;while(get(b)==='.')b++;return {from:MAP[get(a)],to:MAP[get(b)],a,b,u:(s-a)/(b-a),gap:(b-a)/4}}
/* The same from the drums heard in the song (BBTimeline.sticks): lists of [beat,where]. Between far strokes the stick waits where it is. */
function heard(list,ph){let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if(list[m][0]<=ph)lo=m+1;else hi=m}
  const p=list[lo-1]||[ph-8,'snare'],q=list[lo]||[ph+8,p[1]],from=Math.max(p[0],q[0]-1),u=clamp((ph-from)/Math.max(.05,q[0]-from));return {from:p[1],to:q[1],a:p[0],b:q[0],u:ph<from?0:u,gap:Math.min(1,q[0]-from)}}
function drumAct(d,sticks){
  const hip=d.info.thigh_l.head.y,m=mover(d,{seated:true,y:.60-hip}),moment=root.BBUltraPerformer.moments('drummer'),off={l:0,r:0};let last=null,doing='click';const tips={l:V(...KIT.snare),r:V(...KIT.hat)};
  return {plan:['groove'],current:'groove',tips,tick(ph,e,t,moving){const dt=last===null?0:clamp(t-last,0,.12);last=t;ph=Math.max(0,ph);
    // Quiet passages: sticks clicked together overhead; now and then one stick aimed at the crowd.
    let extra=moment(ph,moving);if(extra==='rise')extra=null;if(extra)doing=extra;this.current=extra||'groove';const fill=Math.floor(ph/4)%8===7;d.express(t,moving?{grit:fill?.85:.15*accent(ph),frown:fill?.35:.25,smile:fill?0:.25,brow:Math.floor(ph/4)%4===0?.5:0,jaw:fill?.15:.08*accent(ph),gy:-.10}:{smile:.35});
    const own=root.BBUltraNeon?.song?.drums,now=q=>own?heard(own[q],ph):around(ph,q),R=now('r'),far=R.to==='ride'||R.to==='floor'||R.to==='crash2',L=m.step(ph,e,t,moving,{pitch:.12,yaw:moving?(far?-.30:.16):0,lean:.14,bang:.5,sway:.015});
    for(const q of 'lr'){const kick=q==='r'?accent(ph,5):accent(ph+.5,5);d.turn('thigh_'+q,-1.34+.05*L*kick,side[q]*.24,side[q]*.10);d.turn('calf_'+q,1.42-.05*L*kick,0,0);d.turn('foot_'+q,-.10+.16*L*kick,0,0)}
    d.bones.Root.updateMatrixWorld(true);const y0=d.group.position.y;
    for(const q of 'lr'){const s=now(q),A=V(...KIT[s.from]),B=V(...KIT[s.to]),move=ease(clamp((s.u-.12)/.80)),rise=Math.sin(Math.PI*Math.pow(s.u,.80))*Math.min(.30,.10+.20*s.gap)*(.75+.35*m.c.e),T=A.lerp(B,move);T.y+=rise*L;
      if(m.c.live<.98){const rest=V(...KIT.snare);rest.x+=side[q]*.05;rest.y+=.03;T.lerp(rest,1-ease(m.c.live/.98))}
      off[q]=clamp(off[q]+(extra&&(extra==='click'||q==='r')?dt/.5:-dt/.4));const w=ease(off[q]),clk=doing==='click';if(w>0){const g=clk?V(side[q]*(.004+.15*Math.pow(Math.sin(Math.PI*ph),2)),1.92+y0,.34):V(-.42,1.78+y0+.05*accent(ph),.62);T.lerp(g,w);T.z+=.12*Math.sin(Math.PI*w)}
      tips[q].copy(T);T.y-=y0;T.x-=d.group.position.x-d.homeX;
      const sh=d.local(d.bones['upperarm_'+q],V()),base=V(q==='l'?Math.max(sh.x*1.35,T.x+.27):sh.x*1.35,0,sh.z+.20);base.y=T.y+.10-rise*L*.45;const s3=T.clone().sub(base).normalize();if(w>0)s3.lerp(clk?V(-side[q]*.50,.84,.20):V(-.12,.80,.58),w).normalize();const grip=T.clone().addScaledVector(s3,-.335);
      const back=V(side[q]*.55,.85,0);back.addScaledVector(s3,-back.dot(s3)).normalize();// The stick lies across the closed hand and leaves it between thumb and forefinger, never past the little finger.
      const across=back.clone().cross(s3);if(q==='r')across.negate();const dir=s3.clone().multiplyScalar(.80).addScaledVector(across,.60).normalize();back.addScaledVector(dir,-back.dot(dir)).normalize();
      if(w>0){dir.lerp(V(-side[q]*.12,.60,.80),w).normalize();back.lerp(V(side[q]*.95,.22,.05),w);back.addScaledVector(dir,-back.dot(dir)).normalize()}
      d.reach(q,grip.clone().addScaledVector(dir,-.085).addScaledVector(back,.030),V(side[q],-.55,-.35),dir,back);d.hand(q,[.74,.80,.86,.9],.7);
      sticks[q].position.copy(T);sticks[q].quaternion.setFromUnitVectors(V(0,1,0),s3)}
  }};
}
/* Stage platform: its front carries the game's score display in the place the DJ booth has. */
/* Floor monitors: wedges with the speaker side toward the players, as high as an ankle. x of each; the side view as [depth, height]. */
const WEDGE={x:[-.96,.13,1.42],w:.52,side:[[-.318,0],[-.318,.098],[-.105,.250],[-.018,.250],[-.004,.225],[-.022,0]]};
function wedges(k){
  const {x,w,side:p}=WEDGE,slope=Math.atan2(p[2][1]-p[1][1],p[2][0]-p[1][0]),mid=[(p[1][0]+p[2][0])/2,(p[1][1]+p[2][1])/2],long=Math.hypot(p[2][1]-p[1][1],p[2][0]-p[1][0]);
  for(const c of x){const s=new THREE.Shape();p.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:w-.02,bevelEnabled:true,bevelThickness:.01,bevelSize:.006,bevelSegments:1});g.rotateY(-Math.PI/2);g.translate(w/2-.01,0,0);k.mesh(g,[c,TOP+.007,0],0x1d1f25,0);
    // The grille toward the player with two speakers behind it; toward the audience a recessed handle, worn metal corners and a small lamp.
    k.at([c,TOP+.007+mid[1],mid[0]],[-slope,0,0],()=>{k.box([0,.003,0],[w-.07,.010,long-.035],0x34373f,2);for(const e of [-1,1])k.box([e*(w/2-.018),.003,0],[.016,.012,long-.01],0x6c7078,1)});
    k.box([c,TOP+.150,-.010],[.15,.045,.012],0x08080a,0);k.box([c,TOP+.156,-.002],[.13,.012,.012],0x8d9098,1);
    for(const e of [-1,1]){k.box([c+e*(w/2-.022),TOP+.240,-.012],[.046,.036,.030],0x9a9ea8,1);k.box([c+e*(w/2-.022),TOP+.028,-.020],[.046,.036,.022],0x9a9ea8,1)}
    k.box([c,TOP+.262,-.060],[w-.10,.006,.010],0x5c6068,1);k.box([c+.18,TOP+.072,-.013],[.020,.010,.008],PAL0,3)}
}
function platform(kit,theme,screen){
  const g=new THREE.Group();g.name='ultra-band-stage';const k=kit(g,theme),W=5.5,D=1.95;
  k.box([0,TOP-.03,-D/2],[W,.06,D],0x17181c,0);k.box([0,TOP/2-.03,-D/2],[W-.12,TOP-.06,D-.12],0x0c0c0f,0);k.box([0,TOP-.012,.004],[W,.034,.016],0x8d9098,1);k.box([0,.03,.02],[W,.06,.05],0x33353b,1);
  for(let i=0;i<=10;i++)k.box([-W/2+i*W/10,TOP+.002,-D/2],[.012,.004,D],0x3a3c42,1);
  for(const s of [-1,1]){for(let i=0;i<4;i++)k.box([s*(W/2-.10),.12+i*.17,.006],[.15,.10,.012],0x26282e,2);k.box([s*(W/2-.20),TOP/2,.008],[.016,TOP-.10,.014],PAL0,3)}
  k.box([0,.135,.008],[W-.50,.010,.012],PAL0,3);const led=screen(W-.60,.10,1,.018,.9,theme);led.position.set(0,.075,.010);g.add(led);
  // Drum riser with grated front, floor monitors angled at the players.
  k.box([0,TOP+RISER/2,-1.46],[2.15,RISER,1.14],0x141519,0);k.box([0,TOP+RISER,-.892],[2.15,.016,.016],0x8d9098,1);for(let i=0;i<9;i++)k.box([-.96+i*.24,TOP+RISER/2,-.885],[.18,RISER*.66,.012],0x2c2e35,2);
  wedges(k);
  k.build('ultra-band-stage');return g;
}
const PAL0=0x18d8ff,STEADY=new Set(['verse','point','raise','ahead','fist','horns','scream']);
/* The dark under the shoes, that says where somebody stands. One flat sheet for everybody on the floor: two small ovals per person and a
 * wide, faint one between them. It opens and pales while they are in the air. */
function footing(n,w,h){
  const spots=Array.from({length:n*3},()=>new THREE.Vector4(0,-99,1,0)),geo=new THREE.PlaneGeometry(w,h);geo.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({name:'ultra footing',uniforms:{spots:{value:spots}},transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec4 spots[${n*3}];varying vec2 vP;void main(){float clear=1.;for(int i=0;i<${n*3};i++){vec2 q=(vP-spots[i].xy)/vec2(spots[i].z*.62,spots[i].z);float k=max(0.,1.-dot(q,q));clear*=1.-spots[i].w*k*k;}if(clear>.99)discard;gl_FragColor=vec4(0.,0.,0.,1.-clear);}`}));
  m.name='ultra-footing';m.renderOrder=1;
  return {mesh:m,put(i,d,x=0,z=0){const up=1-Math.min(1,(d.air||0)*4),L=d.feet.l,R=d.feet.r,wide=1.25-.25*up;spots[i*3].set(L.x+x,L.z+z+.055,.215*wide,.85*(.35+.65*up));spots[i*3+1].set(R.x+x,R.z+z+.055,.215*wide,.85*(.35+.65*up));spots[i*3+2].set((L.x+R.x)/2+x,(L.z+R.z)/2+z,.62,.38)}};
}
/* lead: which singer stands in front, 'singer' or 'vocalist'. Both answer to the name singer in the band. */
function create({kit,screen,theme,light,lead='singer'}){
  const P=root.BBUltraPerformer,g=new THREE.Group(),make=(id,x,z,y=TOP)=>{const d=P.create(id,light),h=new THREE.Group();h.position.set(x,y,z);h.add(d.group);g.add(h);d.homeX=0;return {d,h}};g.name='ultra-band';g.add(platform(kit,theme,screen));
  const q=make('guitarist',1.28,-.64),a=make('bassist',-1.28,-.64),low=guitar(kit,theme,true),u=make('drummer',0,-1.72,TOP+RISER),mic=microphone(kit,theme),gtr=guitar(kit,theme),set=drums(kit,theme),sticks={};
  q.d.group.add(gtr);a.d.group.add(low);set.position.copy(u.h.position);g.add(set);
  for(const n of 'lr'){const o=new THREE.Group(),k=kit(o,theme);k.cyl([0,-.20,0],.0075,.40,0xb98a56,0);k.ball([0,-.006,0],.009,0xb98a56,0);k.build('ultra-stick');u.d.group.add(o);sticks[n]=o}
  const acts=[null,guitarAct(q.d,gtr),drumAct(u.d,sticks),guitarAct(a.d,low,true)];
  // The singers share the microphone and the place in front; the one who is not chosen is built only when asked for.
  const players={singer:null,guitarist:q.d,drummer:u.d,bassist:a.d},fronts={};let s=null;
  function front(id){const now=fronts[id]||=(p=>({...p,act:singAct(p.d,mic)}))(make(id,0,-.61));if(now===s)return;if(s)s.h.visible=false;s=now;s.h.visible=true;s.d.group.add(mic);players.singer=s.d;acts[0]=s.act}
  front(lead);const floor=footing(3,5.4,1.9);floor.mesh.position.set(0,TOP+.007,-.55);g.add(floor.mesh);
  return {group:g,players,acts,front,mic,gtr,low,sticks,tick(ph,e,t,moving){for(const a of acts)a.tick(ph,e,t,moving);for(const p of [s,q,u,a])p.d.flow(t,(p.d.air||0)*.6);[s,q,a].forEach((p,i)=>floor.put(i,p.d,p.h.position.x,p.h.position.z+.55))}};
}
/* ---------- hand drums beside the Ibiza DJ ---------- */
/* Metres from the player's mark, the player's left is +x. The hands play the drums heard in the song when the game knows them
 * (BBUltraNeon.song.drums), otherwise their own two-handed pattern; a climb toward a drop is a roll. */
const HANDS={hi:[.32,.87,.37,.140],mid:[-.02,.90,.43,.150],low:[-.37,.86,.34,.160]},OWN={r:'m...m...m...m.l.',l:'..h..m..h...h.h.'},SPOT={m:'mid',h:'hi',l:'low'},PLAYS={r:{hat:'mid',ride:'mid',snare:'mid',tom1:'mid',tom2:'low',floor:'low',crash1:'low',crash2:'low'},l:{hat:'hi',ride:'hi',snare:'hi',tom1:'hi',tom2:'hi',floor:'mid',crash1:'hi',crash2:'hi'}};
function congas(kit,theme){
  const g=new THREE.Group();g.name='ultra-congas';const k=kit(g,theme),steel=0xc8ccd4;
  for(const [n,[x,y,z,r]] of Object.entries(HANDS)){const h=y-.10,wood={hi:0x9a5a2c,mid:0x7c4322,low:0x5e3019}[n],p=[[.66,0],[.80,.12],[1.02,.40],[1.10,.62],[1.06,.82],[.98,1]].map(([a,b])=>new THREE.Vector2(a*r,b*h));
    k.mesh(new THREE.LatheGeometry(p,28),[x,.08,z],wood,0);k.cyl([x,y-.012,z],r*1.0,.020,0xe2d6bd,0);k.cyl([x,y-.040,z],r*1.07,.022,steel,1);for(const b of [.16,.80])k.cyl([x,.08+h*b,z],r*(b<.5?.90:1.09),.018,steel,1);
    for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;k.beam([x+Math.cos(a)*r*1.10,y-.045,z+Math.sin(a)*r*1.10],[x+Math.cos(a)*r*1.13,y-.21,z+Math.sin(a)*r*1.13],.010,.010,steel,1)}
    for(let i=0;i<3;i++){const a=i*2.094+.5;k.beam([x+Math.cos(a)*r*.7,.14,z+Math.sin(a)*r*.7],[x+Math.cos(a)*r*1.15,.012,z+Math.sin(a)*r*1.15],.020,.020,steel,1)}}
  k.build('ultra-congas');return g;
}
/** Previous and next stroke of one hand in a repeating bar of sixteenths; step 2 plays every other sixteenth (a roll with both hands). */
function pattern(ph,q,roll){const s=ph*4,i=Math.floor(s),get=j=>{const k=((j%16)+16)%16;return roll?k%2===(q==='r'?0:1)?(q==='r'?'m':'h'):'.':OWN[q][k]};let a=i,b=i+1;while(get(a)==='.')a--;while(get(b)==='.')b++;return {from:SPOT[get(a)],to:SPOT[get(b)],u:(s-a)/(b-a),gap:(b-a)/4}}
function handAct(d){
  const m=mover(d,{stance:.13}),moment=root.BBUltraPerformer.moments('percussion'),off={l:0,r:0},tips={l:V(),r:V()},contact={l:9,r:9};let last=null,doing='clap',rolled=0;
  return {current:'play',tips,contact,tick(ph,e,t,moving){const dt=last===null?0:clamp(t-last,0,.12);last=t;ph=Math.max(0,ph);const song=root.BBUltraNeon?.song;
    let extra=moment(ph,moving);if(extra==='rise')extra=null;if(extra)doing=extra;const roll=moving&&song?.build>0;if(roll)rolled=ph;this.current=extra||(roll?'roll':'play');
    const own=!roll&&ph-rolled>.5||!rolled?song?.drums:null,now=q=>{if(!own||roll)return pattern(ph,q,roll);const s=heard(own[q],ph);return {...s,from:PLAYS[q][s.from],to:PLAYS[q][s.to]}};
    const L=m.step(ph,e,t,moving,extra==='clap'?{pitch:-.08,yaw:.20*Math.sin(ph*.2),lean:.02,bang:.25,sway:.07}:{pitch:roll?.20:.10,yaw:roll?0:.38*Math.sin(ph*.19),lean:roll?.24:.17,bang:roll?.55:.40,sway:.055});
    d.express(t,!moving?{smile:.40}:extra?{smile:.85,brow:.40}:roll?{grit:.40,frown:.20,brow:.30}:{smile:.55+.25*Math.sin(ph*.21),brow:.20,smirk:.2,gy:-.06});
    const gx=d.group.position.x-d.homeX,gy=d.group.position.y;
    for(const q of 'lr'){const s=now(q),A=HANDS[s.from],B=HANDS[s.to],u=ease(clamp((s.u-.15)/.75)),rise=Math.sin(Math.PI*Math.pow(s.u,.80))*Math.min(.20,.05+.17*s.gap)*(.70+.40*m.c.e)*L,to=(n,p)=>p[0]+side[q]*(n==='mid'?.055:-.045),x0=to(s.from,A);
      // The middle finger lands a hand's width in from the near edge; the palm stays over the rim.
      const T=V(x0+(to(s.to,B)-x0)*u,A[1]+(B[1]-A[1])*u+.009+rise,A[2]+(B[2]-A[2])*u-.010);tips[q].copy(T);contact[q]=rise;
      const on=!!extra&&(extra==='clap'||q==='r');off[q]=clamp(off[q]+(on?dt/.5:-dt/.45));const w=ease(off[q]);
      const dir=V(-side[q]*.22,-.26+rise*2.6,.95).normalize(),back=V(side[q]*.12,.95,.25);back.addScaledVector(dir,-back.dot(dir)).normalize();const pole=V(side[q],-.55,-.45);let curl=[.10,.10,.13,.18],th=.15;
      d.hand(q,curl,th,.25);const p=T.clone().sub(V(gx,gy,0)).sub(d.held(q,d.tip(q,'middle'),dir,back));
      if(w>0){const g=raised(d,q,doing,ph);p.lerp(g.p,w);p.z+=.10*Math.sin(Math.PI*w);pole.lerp(g.o,w);dir.lerp(g.d.normalize(),w).normalize();back.lerp(g.b.normalize(),w);back.addScaledVector(dir,-back.dot(dir)).normalize();curl=curl.map((c,i)=>c+(g.c[i]-c)*w);d.hand(q,curl,th+(g.t-th)*w,.25*(1-w))}
      d.reach(q,p,pole,dir,back)}
    d.flow(t)}};
}
/** Player and drums as one group, standing on the floor of whatever it is put in. */
function percussion({kit,theme,light}){const g=new THREE.Group(),d=root.BBUltraPerformer.create('percussion',light);d.homeX=0;g.name='ultra-percussion';g.add(d.group,congas(kit,theme));const act=handAct(d),floor=footing(1,1.8,1.6);floor.mesh.position.y=.007;g.add(floor.mesh);return {group:g,d,act,tick:(...a)=>{act.tick(...a);floor.put(0,d)}}}
return {create,percussion,WEDGE,HANDS,OWN:Object.fromEntries(Object.entries(OWN).map(([q,p])=>[q,[...p].flatMap((x,i)=>x==="."?[]:[i/4])])),KIT,TOP,RISER,around,hits};
});
