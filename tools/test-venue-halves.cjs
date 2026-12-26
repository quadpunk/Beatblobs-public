// The venue picture in two halves: when it is used, that the halves add up to the whole, and that rate and order hold.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/www/index.html'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>0&&j>i,a);return html.slice(i,j)};
function setup(hz=30,msaa=0){
  const log=[],c={R:null,cam:{aspect:2},hwGroup:{id:1},game:{runId:1},S:{resolution:'standard'},VS_ROLE:null,ultraProfile:'desktop',on:true,CAMERA_FADE:500,
    LAB_SHADERS:{vertex:''},cameraFade:()=>0,cameraMode:()=>'1',ADULT:()=>true,anyUltra:()=>c.on,venueEye:()=>({}),renderLaneOnly:()=>log.push('lane'),recordRenderStats(){},renderVenueOnly:(r,w,e,E,shot,part)=>log.push('scene'+part),
    THREE:{ShaderMaterial:function(o){this.uniforms=o.uniforms},Vector2:function(){this.x=960;this.y=540},WebGLRenderTarget:function(w,h){this.width=w;this.height=h;this.texture={};this.dispose=()=>{}},LinearFilter:1}};
  c.LabPostFX=class{setMode(){}release(){}pass(){}render(w,e,draw,s,o,part){draw();log.push('old');return {calls:1,triangles:1}}};
  c.window={BBRenderPolicy:{venueTier:()=>({hz:30,scale:.8})},BBUltra:{tier:()=>({hz,scale:1,msaa}),PostFX:class{passes=11;setLevel(){}release(){}pass(){}render(w,e,draw,s,o,part=0){draw({});if(part!==1)log.push('finish');return {calls:1,triangles:1}}}}};
  vm.createContext(c);vm.runInContext(cut('class HighVenueCache{','/* Kids High: reversible finish')+';this.H=HighVenueCache',c);
  const E={g:{id:7}},h=new c.H({getDrawingBufferSize(){},getRenderTarget:()=>null});let anim=0;
  return {c,log,h,frame(ms,shot=1){log.length=0;const plan=h.check(E,shot,ms/1000,4);if(plan.update)anim+=plan.elapsed;h.render({},E,shot,plan);return log.join(' ')},get anim(){return anim}};
}
{ // 60 Hz screen: after a short look at the pace, never both halves in one update, 30 new pictures a second
  const t=setup(),seen=[];for(let i=0;i<240;i++)seen.push(t.frame(i*1000/60));
  assert.equal(seen[0],'scene0 finish lane','the first picture is whole');const late=seen.slice(60);
  assert(late.every(x=>['scene1 lane','scene2 finish lane'].includes(x)),[...new Set(late)].join('|'));assert.equal(late.filter(x=>x.startsWith('scene1')).length,90);assert.equal(late.filter(x=>x.includes('finish')).length,90);
  late.forEach((x,i)=>{if(i)assert.notEqual(x,late[i-1])});assert(Math.abs(t.anim-4)<.08,'movement keeps time '+t.anim);
}
for(const [ms,name] of [[33.4,'30 pictures a second'],[45,'22 pictures a second']]){const t=setup(),seen=[];for(let i=0;i<120;i++)seen.push(t.frame(i*ms));assert(seen.every(x=>x==='scene0 finish lane'),name+': whole pictures, never half the rate')}
{const t=setup(),n=[];for(let i=0;i<600;i++)n.push(t.frame(i*1000/120));const late=n.slice(120);assert.equal(late.filter(x=>x==='lane').length,240);assert.equal(late.filter(x=>x==='scene1 lane').length,120,'120 Hz screens too')}
{const t=setup(60,4);for(let i=0;i<120;i++)assert.equal(t.frame(i*1000/60),'scene0 finish lane','multisampled 60 Hz levels stay whole')}
{ // a cut, a pause or a hiccup between the halves gives a whole picture at once
  const t=setup();let i=0;while(i<100||!t.h.pending)t.frame(i++*1000/60);assert.equal(t.frame(i++*1000/60,4),'scene0 finish lane');assert.equal(t.h.pending,null);
  while(!t.h.pending)t.frame(i++*1000/60,4);t.c.game.paused=true;assert.equal(t.frame(i++*1000/60,4),'scene0 finish lane');
  while(!t.h.pending)t.frame(i++*1000/60,4);assert.equal(t.frame(i*1000/60+900,4),'scene0 finish lane');
}
{const t=setup();t.c.on=false;for(let i=0;i<60;i++)assert(['scene0 old lane','lane'].includes(t.frame(i*1000/60).replace('undefined','0')),'Detailed is unchanged')}
{ // every visible object belongs to exactly one half, and masks come back
  const c={};vm.createContext(c);vm.runInContext(cut('function venueHalf(','function renderVenueOnly(')+';this.v=venueHalf',c);
  const o=(material,...children)=>({visible:true,layers:{mask:material?.mask??1},material,children}),solid=o({}),glass=o({transparent:true}),person=o({}),smoke=o({transparent:true}),kid=o({}),off=o({}),own=o({mask:4}),crowd=o(null,person,smoke),kids=Object.assign(o(null,kid),{name:'kids-ultra-crowd'});off.visible=false;
  const E={g:o(null,solid,glass,crowd,kids,off,own),audience:{group:crowd}},all={solid,glass,person,smoke,kid,own},on=()=>Object.keys(all).filter(k=>all[k].layers.mask).join();
  let back=c.v(E,1);assert.equal(on(),'solid,own');back();assert.equal(own.layers.mask,4);back=c.v(E,2);assert.equal(on(),'glass,person,smoke,kid');back();assert.equal(on(),'solid,glass,person,smoke,kid,own');
}
console.log('venue in two halves OK');
