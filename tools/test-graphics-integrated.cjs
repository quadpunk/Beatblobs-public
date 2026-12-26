#!/usr/bin/env node
// Exercise the real world geometry, perspective cameras and touch hit-testing
// with the bundled Three.js. Canvas drawing is stubbed; no GPU or DOM needed.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../app/src/main/assets/www');
const THREE=require(path.join(root,'three.min.js'));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function slice(a,b){const start=html.indexOf(a),end=html.indexOf(b,start);assert(start>=0&&end>start,a);return html.slice(start,end)}
// Startup regression guard: buildHighway() is called while the main script is still running, so the High state
// must be declared before that call (a later let would be in its temporal dead zone and stop the whole game).
assert(html.indexOf('// BEGIN HIGH GRAPHICS STATE')>0&&html.indexOf('let highAssetsReady=false,highAssetsLoading=null,highAssetError=false,highFx=null,highGame=null')>0&&html.indexOf('let highAssetsReady=false,highAssetsLoading=null,highAssetError=false,highFx=null,highGame=null')<html.indexOf('resize();buildHighway(S.lanes);'),'High graphics state must be declared before the startup buildHighway() call');
const noop=()=>{},gradient={addColorStop:noop};
const canvas=()=>({width:1,height:1,getContext:()=>new Proxy({
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
  measureText:t=>({width:String(t).length*20}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
},{get:(o,k)=>k in o?o[k]:noop})});
const context={THREE,document:{createElement:t=>t==='canvas'?canvas():{},body:{classList:{add:noop,toggle:noop,remove:noop}}},
  window:{matchMedia:()=>({matches:false}),BBRenderPolicy:require(path.join(root,'render-policy.js'))},matchMedia:()=>({matches:false}),performance:{now:()=>20000},
  console,innerWidth:1280,innerHeight:720,devicePixelRatio:1,
  S:{theme:'adult',adultStyle:'neon',env:'club',lang:'en',input:'virtual',letters:false,mirror:false,menuMusic:true},
  game:{on:true,mode:'game',paused:false,failed:false,beatR:.5,beat0R:0,lastSt:20,durReal:218,meter:.78,groove:false,hype:.7,combo:72,score:28450,free:false,rec:false,calRun:false,notes:[],next:0},
  MB:{on:false},ctx:null,R:{capabilities:{isWebGL2:true}},$:()=>({textContent:'',hidden:false,setAttribute:noop}),setTimeout:noop,clearTimeout:noop,
  T:x=>x,selectedTiming:()=>'pads',mbPhase:()=>0,menuSpeakerPhase:()=>-1,menuAudienceBeat:()=>0,menuCrowdJump:()=>null,
  hasExtra:()=>false,placeLaneLabels:noop,scoreNum:n=>String(n),mult:()=>4,runScoreFactor:()=>1};
const warnings=[]; context.console={log:console.log,warn:(...a)=>warnings.push(a),error:console.error};
context.VS_ROLE=0;context.saveS=noop;context.scheduleMenuFit=noop;
const renderer={capabilities:{isWebGL2:true},target:null,draws:0,getDrawingBufferSize(v){return v.set(context.innerWidth,context.innerHeight)},setRenderTarget(t){this.target=t},clearDepth(){this.depthClears=(this.depthClears||0)+1},clear:noop,render(scene,camera){if(this.failNextVenue&&scene===this.failNextVenue){this.failNextVenue=null;throw Error('test target render failure')}if(scene.autoUpdate!==false)scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);this.draws++;if(this.trace)this.trace.push({scene,camera,target:this.target,position:camera.position.toArray(),bg:scene.background?.getHex?.(),rear:scene.getObjectByName('camera-rear-blackout')?.visible,highway:scene.children.find(o=>o.userData?.timingTarget)?.visible,crowd:scene.getObjectByName('kids-crowd-lod')?.visible});}};
context.R=renderer;context.visualBudget={venueLevel:0};
vm.createContext(context);
for(const f of ['quaternius-data.js','quaternius-metal-data.js','quaternius-ibiza-data.js','dj-data-v10.js','guitarist-data-v13.js'])vm.runInContext(fs.readFileSync(path.join(root,'graphics',f),'utf8'),context,{filename:f});
const source=slice('const INS=','// Svårighet =')+
  slice('const cam=new THREE.PerspectiveCamera','let bombShake=null;')+
  slice('function placeGameCam()','/* ---- Startsidans scen')+
  slice('const menuDeco=','/* ================= Spel-logik')+
  slice('function fitPortrait()','// Fixed screen layouts:')+
  slice('// BEGIN HIGH GRAPHICS STATE','// END HIGH GRAPHICS STATE')+
  slice('// BEGIN OPTIONAL HIGH GRAPHICS','// END OPTIONAL HIGH GRAPHICS')+`
  highAssetsReady=true;
  globalThis.guitarGate=guitarGameMotion;
  globalThis.menuGuitarGate=guitarMenuMotion;
  globalThis.jumpClock=highJumpClock;
  globalThis.crowdStep=highCrowdStep;
  globalThis.cameraStep=(E,mode,sec,asp,reduced=false)=>{
    cam.aspect=asp;setPerformerShotScale(E,mode);const shot=adultMenuCameraPose(mode,sec,asp,reduced,E);
    setShotCamera(cam,shot);E.g.updateMatrixWorld(true);E.cameraShot=mode;E.cameraZ=cam.position.z-E.g.position.z;
    syncVenueCameraDecor(E,mode);
    if(asp>1.25){const w=1280,h=w/asp,free=w*.62-16,ox=w/2-free/2-8;cam.setViewOffset(w,h,ox+(mode===4?w*.035:0),0,w,h);cam.updateProjectionMatrix();}
    const sign=E.g.getObjectByName('club-blob-neon-sign');
    const signBounds=sign?[-1,1].flatMap(x=>[-1,1].map(y=>sign.localToWorld(new THREE.Vector3(x*3.3,y*6.6*320/2048,0)).project(cam).toArray())):null;
    const occlusion=[];if(sign&&mode>1){
      const ray=new THREE.Raycaster(),objects=[];
      function select(o){if(!o.visible)return;if(o!==sign&&o.isMesh&&!o.isInstancedMesh&&!o.material?.transparent)objects.push(o);o.children.forEach(select)}select(E.g);
      for(const x of [-2.5,0,2.5])for(const y of [-.65,0,.65]){const pt=sign.localToWorld(new THREE.Vector3(x,y,0)),dir=pt.clone().sub(cam.position);ray.set(cam.position,dir.clone().normalize());ray.far=dir.length()-.02;const hit=ray.intersectObjects(objects,false)[0];if(hit)occlusion.push(hit.object.name||hit.object.parent?.name||hit.object.geometry.type);}
    }
    const actor=E.performerStage.localToWorld(new THREE.Vector3(0,E.stageFloorY+2.7,-1.85)).project(cam);
    return {shot,actor:actor.toArray(),signBounds,occlusion,same:ensureNeonMenu()===E};
  };
  globalThis.autoShot=autoGameShot;globalThis.autoMenu=autoMenuShot;globalThis.menuSelected=selectedMenuCamera;
  globalThis.gameSnapshot=()=>({E:ENVS[envNow].built,cam,venueCam,world:gameScene,hw:hwGroup,projection:Array.from({length:NL},(_,i)=>laneBlob(i).userData.top.getWorldPosition(new THREE.Vector3()).project(cam).toArray()),hit:hitZ()});
  globalThis.testTime=3;globalThis.renderGame=(at)=>{testTime=at??testTime+.05;highRender(gameScene,testTime);};
  globalThis.splitState=()=>({cache:highVenueCache,disabled:highSplitDisabled});
  globalThis.kidsState=()=>({pack:kidsHighGame,menu:kidsHighMenu,disabled:kidsSplitDisabled,available:kidsHighAvailable(),adultAssets:highAssetsReady});
  globalThis.setAdultAssets=on=>{highAssetsReady=on};
  globalThis.kidsMenu=(high)=>{S.theme='kids';S.graphics=high?'high':'low';game.on=false;game.mode='menu';renderKidsMenu(3,4);return {scene:menuScene,actors:menuBlobs,pack:kidsHighMenu}};

  globalThis.resetSplit=()=>{highSplitDisabled=false;highVenueCache?.release();};
  globalThis.renderMenu=()=>highRender(neonMenuScene,3);

  globalThis.motionTick=(E,pack,ph,mode='menu',move=null)=>{
    game.on=mode==='game';game.mode=mode;game.paused=false;
    Object.assign(djFx,{move,start:0,end:move==='spread'?8:4,side:1,sad:-Infinity});
    tickDJ(E.dj,0,ph,.04);pack.tick(ph,.85);
    return E.dj.userData.pose;
  };

  globalThis.setup=(style,n,mode,high)=>{
    S.graphics=high?'high':'low';S.theme=['club','studio','beach','space'].includes(style)?'kids':'adult';if(S.theme==='adult')S.adultStyle=style;S.env=style;game.on=true;game.mode='game';game.failed=false;game.paused=false;
    buildHighway(n,mode);setEnv(style);cam.aspect=innerWidth/innerHeight;placeGameCam();highRender(gameScene,3);
    return {E:ENVS[envNow].built,pads:Array.from({length:NL},(_,i)=>laneBlob(i).userData.top.getWorldPosition(new THREE.Vector3()).toArray()),hit:hitZ(),high:highGame?.dj.selected||'original',p:highGame};
  };
  globalThis.menu=(style,high)=>{
    S.graphics=high?'high':'low';S.theme='adult';S.adultStyle=style;game.on=false;game.mode='menu';const E=ensureNeonMenu();cam.aspect=innerWidth/innerHeight;E.cameraShot=1;setShotCamera(cam,adultMenuCameraPose(1,0,cam.aspect,false));highRender(neonMenuScene,3);return {E,pack:E.highPack,children:neonMenuScene.children.length};
  };
  `;
vm.runInContext(source,context,{filename:'graphics-integration.js'});
// Check actual speaker geometry and both extreme morph poses. Cabinet bounds
// are in the speaker's own coordinate system, independent of its rotation
// or the camera. The two intentional sound-wave effects are not cabinet parts.
let kidsCabinets=0,adultPanels=0;
function checkKidsSpeakers(root,expected){
  root.updateMatrixWorld(true);const speakers=[];root.traverse(o=>{if(o.name==='kids-speaker')speakers.push(o)});
  assert.equal(speakers.length,expected);
  for(const s of speakers){
    const l=s.userData.speakerLayout,{w,h}=s.userData.speakerSize;
    for(let i=0;i<l.drivers.length;i++){
      const d=l.drivers[i];assert(d.outer<=l.halfW+1e-6&&d.y+d.outer<=l.high+1e-6);
      assert(d.y-d.outer>=l.portY+l.portR+l.gap-1e-6,'driver/port overlap');
      if(i){const a=l.drivers[i-1];assert(d.y-d.outer>=a.y+a.outer+l.gap-1e-6,'driver/driver overlap');}
    }
    assert(l.portY-l.portR>=.085+l.gap-1e-6,'port/LED overlap');
    assert(w*.30+l.portR<=l.halfW+1e-6,'port extends outside baffle');
    const woof=l.drivers.filter(d=>d.kind==='woofer');
    assert.equal(s.userData.cones.length,woof.length);
    for(const [i,c] of s.userData.cones.entries()){
      const d=woof[i];assert(Math.abs(c.position.y-d.y)<1e-6);
      assert.equal(c.children.length,3);const face=c.getObjectByName('speaker-membrane');
      assert(face?.material.morphTargets&&face.morphTargetInfluences.length===1);
      const ring=c.children[0].geometry.parameters;
      assert(Math.abs(ring.radius+ring.tube-d.outer)<1e-6);
      for(const a of [face.geometry.attributes.position,...face.geometry.morphAttributes.position]){
        for(let j=0;j<a.count;j++){
          const r=Math.hypot(a.getX(j)*face.scale.x,a.getY(j)*face.scale.y);
          assert(r<=d.r*.90+1e-6,'pulsing cone escapes fixed surround');
        }
      }
    }
    // Real merged static meshes cover the cabinet, baffle, tweeter, ports
    // and rails. None may stick out beyond the narrow outer metal frame.
    const inv=new THREE.Matrix4().copy(s.matrixWorld).invert(),v=new THREE.Vector3(),m=new THREE.Matrix4();
    s.traverse(o=>{
      if(!o.isMesh||o.name==='speaker-wave')return;
      m.multiplyMatrices(inv,o.matrixWorld);
      const a=o.geometry.attributes.position;
      for(let j=0;j<a.count;j++){v.fromBufferAttribute(a,j).applyMatrix4(m);
        assert(Math.abs(v.x)<=w/2+.031&&v.y>=-.031&&v.y<=h+.031,'actual cabinet geometry outside frame: '+v.toArray());
      }
    });
    kidsCabinets++;
  }
}
function checkAdultSpeakers(E){
  for(const name of ['dj-speaker-left','dj-speaker-right']){
    const tower=E.rig.getObjectByName(name);assert(tower);const cabs=tower.children.filter(o=>o.name==='speaker-cabinet'),mems=[];
    tower.traverse(o=>{if(o.name==='speaker-membrane'||o.name==='speaker-side-membrane')mems.push(o)});
    assert.equal(cabs.length,2);assert.equal(mems.length,6);
    for(const m of mems){
      const cab=cabs.find(c=>Math.abs(c.position.y-m.position.y)<1e-6);assert(cab,'grille must belong to exactly one cabinet');
      const p=cab.geometry.parameters,side=m.name==='speaker-side-membrane',geo=m.geometry.parameters;
      assert(Math.abs(geo.width-((side?p.depth:p.width)-.285))<1e-6);
      assert(Math.abs(geo.height-(p.height-.265))<1e-6);
      assert(m.material.morphTargets,'all Low/High grille materials retain bass pulse');
      // Both base and full pressure stay within the rectangular frame.
      for(const a of [m.geometry.attributes.position,...m.geometry.morphAttributes.position]){
        for(let i=0;i<a.count;i++){assert(Math.abs(a.getX(i))<=geo.width/2+1e-6);assert(Math.abs(a.getY(i))<=geo.height/2+1e-6);}
      }
      // Grille stands just ahead of backing panel, not coplanar with it.
      assert(Math.abs(m.position.z-(side?.069:p.depth/2+.069))<1e-6);
      adultPanels++;
    }
  }
}
let count=0;
for(const style of ['neon','metal','ibiza']){
 for(const [w,h] of [[360,800],[1280,720],[1920,1080]]){
   context.innerWidth=w;context.innerHeight=h;
   for(const n of [4,8])for(const mode of ['pads','line']){
     const low=context.setup(style,n,mode,false),high=context.setup(style,n,mode,true);
     assert.equal(low.E.highVisual,false);assert.equal(high.E.highVisual,true,warnings.map(x=>String(x[1])).join(' | '));assert.notEqual(high.high,'original',warnings.map(x=>String(x[1])).join('\n'));
     assert.notEqual(high.high,'silhouette');
     assert.deepEqual(high.pads,low.pads);assert.equal(high.hit,low.hit);
     if(w===1280&&n===4&&mode==='pads'){checkAdultSpeakers(low.E);checkAdultSpeakers(high.E);}
     assert.equal(high.E.audience.people.length,1764);assert.equal(high.E.performerStage.scale.x,.85);assert.equal(high.E.rig.parent,high.E.performerStage);
     assert(high.p.visuals.quaternius09.count>0);
     if(style==='neon'){
       const eq=high.E.g.getObjectByName('high-wall-equalizer');
       assert(eq?.visible);assert.equal(eq.getObjectByName('high-eq-led-segments').count,14*18*12);
       assert.equal(low.E.g.getObjectByName('high-wall-equalizer'),undefined);
       assert(low.E.g.getObjectByName('neon-game-equalizer').visible);
     }else assert.equal(high.E.g.getObjectByName('high-wall-equalizer'),undefined);
     const lowAgain=context.setup(style,n,mode,false);assert.equal(low.E,lowAgain.E);assert.equal(lowAgain.high,'original');assert.deepEqual(lowAgain.pads,low.pads);
     count++;
   }
   const a=context.menu(style,false),b=context.menu(style,true);
   assert.equal(a.E.highVisual,false);assert.equal(b.E.highVisual,true);if(w===1280)checkAdultSpeakers(b.E);assert(b.pack,warnings.map(x=>String(x[1])).join('\n'));
   assert.notEqual(b.pack.modelDJ.selected,'silhouette');assert.equal(b.E.performerStage.scale.x,.85);assert.equal(a.E.audience.total,588);assert.equal(b.E.audience.total,918);
   assert(b.pack.q.count>0);assert(b.E.audience.uniforms.uLabNearZ.value>=9);
   if(style==='metal')assert(b.pack.guitar.root.visible);
   if(style==='neon'){
     assert(b.pack.wallEQ?.root.visible);assert.equal(b.pack.wallEQ.leds.count,2*24*12);
     assert(a.E.g.getObjectByName('neon-menu-equalizer').visible);
     assert(!b.E.g.getObjectByName('neon-menu-equalizer').visible);
     const colors=b.pack.wallEQ.leds.instanceColor.array.slice();
     b.pack.wallEQ.tick(2.2,.9,true);assert.notDeepEqual(b.pack.wallEQ.leds.instanceColor.array,colors);
   }else assert.equal(b.pack.wallEQ,null);
   const c=context.menu(style,false);assert.equal(a.E,c.E);assert.equal(c.children,a.children);if(w===1280)checkAdultSpeakers(c.E);
   count++;
 }
}
// Actual Low pose drives the High model in both menu and gameplay.
// Exercise every gesture and all costumes, not just the static initial scene.
for(const style of ['neon','ibiza','metal']){
  const {E,pack}=context.menu(style,true),dj=pack.modelDJ,v=dj.active;
  assert(E.dj.userData.noDraw);assert(v.rig.arms.every(a=>a.verts.length>100&&a.L1>.1&&a.L2>.1));
  assert.equal(v.m.geometry.attributes.djW.count,v.p.length/3);
  let deepest=0;const initial=v.p.slice();
  for(let ph=0;ph<32;ph+=.32)context.motionTick(E,dj,ph);
  assert.notDeepEqual(v.p,initial);
  for(const move of ['listen','laptop','deck','flick','shuffle','wave','open','lift','spread']){
    for(let ph=0;ph<(move==='spread'?8:4);ph+=.16){
      context.motionTick(E,dj,ph,'game',move);
      assert(v.p.every(Number.isFinite)&&v.n.every(Number.isFinite),style+' '+move+' nonfinite mesh');
      for(let i=2;i<v.p.length;i+=3)deepest=Math.min(deepest,v.p[i]);
      // Baked bounds cover the arm/body motions; feet are not modified by the CPU arm rig.
      for(let i=0;i<v.p.length;i+=3)if(v.d.poses[0].p[i+1]<.1){
        assert(Math.abs(v.p[i]-v.d.poses[0].p[i])<1e-6);
        assert(Math.abs(v.p[i+1]-v.d.poses[0].p[i+1])<1e-6);
      }
    }
  }
  assert(dj.material.depthWrite&&dj.material.depthTest&&!dj.material.transparent&&!dj.material.premultipliedAlpha);
  assert(dj.backlight.position.z<dj.root.position.z+deepest*dj.root.scale.z-.08);
  // Gameplay enlarges the stage nonuniformly: its rear halo must not
  // intersect the actual animated arms even at the deepest sampled pose.
  context.setup(style,4,'pads',true);
  const gp=context.gameSnapshot().E.highPack.dj;
  assert(gp.backlight.position.z<gp.root.position.z+deepest*gp.root.scale.z-.12);
  assert(gp.backlight.material.opacity<.60);
  context.menu(style,true);context.game.on=false;context.game.mode='menu';
  // Inspect the actual shader integration and shared live uniforms.
  const sh={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  dj.material.onBeforeCompile(sh);
  assert(sh.vertexShader.includes('attribute vec4 djW'));assert(sh.vertexShader.includes('transformed.x+=djBody.x'));
  assert.equal(sh.uniforms.dj13FrontStrength.value,1);assert(sh.fragmentShader.includes('dj13Shoulder'));assert(sh.fragmentShader.includes('mix(diffuseColor.a,.12,dj13Mask)'));
  const live=context.motionTick(E,dj,1.3,'game','wave');
  assert(Math.abs(sh.uniforms.djBody.value.x-live.sway*.0045)<1e-8);
  assert(Math.abs(sh.uniforms.djRot.value.x-Math.cos(-live.lean))<1e-8);
  // Grounded audience matrices are identical throughout the bounce; only
  // per-instance morph weights change. No extra vertically translated bodies.
  const q=pack.q;
  function crowdFrame(phase,motion){
    q.update(phase,.95,motion,true);
    const matrices=[],hops=[],flights=[];
    for(const b of q.batches)for(let j=0;j<b.m.count;j++){
      const mat=new THREE.Matrix4();b.m.getMatrixAt(j,mat);matrices.push(mat.elements.join(','));
      hops.push(b.hop.getX(j));flights.push(b.hop.getY(j));
    }
    return {matrices:matrices.sort(),hops,flights};
  }
  const grounded=crowdFrame(0,true),bounce=crowdFrame(.85,true);
  assert(grounded.matrices.length>0);assert.deepEqual(grounded.matrices,bounce.matrices);
  assert(bounce.hops.some(h=>h>.05)&&bounce.hops.some(h=>h<-.05));
  assert(crowdFrame(0,false).hops.every(h=>h===0));
  // Real bass-triggered jump timing: at peak at least some visitors are airborne,
  // others stay on the ground, and after landing everyone's flight is zero.
  context.menuCrowdJump=()=>({age:.31,phase:3});
  const airborne=crowdFrame(.85,true);
  assert(airborne.flights.some(h=>h>.025),style+' no airborne crowd');
  assert(airborne.flights.some(h=>h===0),style+' no grounded crowd');
  assert.deepEqual(airborne.matrices,grounded.matrices);
  context.menuCrowdJump=()=>({age:.16,phase:3});
  assert(crowdFrame(.85,true).flights.every(h=>h===0),'prelaunch');
  context.menuCrowdJump=()=>({age:.6,phase:3});
  assert(crowdFrame(.85,true).flights.every(h=>h===0),'landed');
  assert(crowdFrame(.85,false).flights.every(h=>h===0),'reduced motion');
  context.menuCrowdJump=()=>null;
  // Four menu perspectives of the identical cached scene at six aspect ratios.
  for(const asp of [.45,390/844,.75,1,1280/720,2.4]){
    for(const mode of [1,2,3,4]){
      const v=context.cameraStep(E,mode,12,asp);
      assert(v.same&&v.actor.every(Number.isFinite));
      assert.equal(E.audience.uniforms.uLabBillboard.value,mode===1?0:1);
      if(v.signBounds&&mode>1){
        assert(v.signBounds.every(pt=>Math.abs(pt[0])<.98&&Math.abs(pt[1])<.98),'Neon sign in frame '+[asp,mode,JSON.stringify(v.signBounds)]);
        assert.deepEqual(Array.from(v.occlusion),[],'Neon sign not blocked by ceiling rig '+[asp,mode]);
        assert.equal(E.g.getObjectByName('neon-menu-front-truss').visible,mode===4);
      }
      assert(Math.abs(v.actor[0])<.9&&Math.abs(v.actor[1])<.9&&Math.abs(v.actor[2])<1,'target clipped '+style+' '+asp+' '+mode+' '+v.actor);
    }
    assert(context.cameraStep(E,2,12,asp).shot.y>7);
    assert(context.cameraStep(E,3,23,asp).shot.x<-5&&context.cameraStep(E,3,23,asp).shot.y>4);
    assert.equal(context.cameraStep(E,1,23,asp,true).shot.y,3.6);
  }
  context.cameraStep(E,3,23,1.78);q.update(1,.8,true,true);
  assert(q.count>0&&q.count<400);
  const oldBackground=E.g.parent.background;
  renderer.trace=[];context.renderMenu();assert(renderer.trace.some(x=>x.scene===E.g.parent&&!x.rear));renderer.trace=null;
  assert.equal(E.g.parent.background,oldBackground);assert(!E.reverseWall?.visible);
  context.cameraStep(E,1,0,1.78);q.update(1,.8,true,true);
  const qsh={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  q.material.onBeforeCompile(qsh);assert(qsh.vertexShader.includes('attribute vec2 qHop'));assert(qsh.vertexShader.includes('transformed.z-=qCrouch'));assert(qsh.vertexShader.includes('transformed.y+=qHop.y'));
  // Returning to Low restores the hidden silhouette and its texture updates.
  dj.setQuality('original');assert.equal(E.dj.userData.noDraw,false);assert(E.dj.userData.figure.visible);
  const low=context.menu(style,false);assert.notEqual(low.E,E);assert(!low.E.dj.userData.noDraw);assert(low.E.dj.userData.figure.visible);
}
// Each playing camera leaves the actual note/pad projection untouched.
const frameHeights=new Map();
for(const style of ['neon','metal','ibiza'])for(const high of [false,true])for(const [w,h] of [[390,844],[800,800],[1280,720]])for(const lanes of [4,8]){
  context.innerWidth=w;context.innerHeight=h;context.S.cameraMode='1';
  const base=context.setup(style,lanes,'pads',high),before=context.gameSnapshot();
  const baselineBG=before.world.background,baselineFog=before.world.fog;
  const fixedStage=before.E.stage.matrixWorld.elements.slice();
  const pivot=before.E.stage.localToWorld(new THREE.Vector3(0,before.E.stageFloorY,0));
  const setupScale=before.E.rig.getWorldScale(new THREE.Vector3());
  for(const mode of ['2','3','4','6','5','A','1']){
    context.S.cameraMode=mode;renderer.trace=[];const depth=renderer.depthClears||0;
    context.renderGame();const after=context.gameSnapshot(),trace=renderer.trace.filter(x=>x.scene===before.world);renderer.trace=null;
    assert.equal(after.E,before.E);assert.equal(after.cam,before.cam);assert.deepEqual(after.projection,before.projection);assert.equal(after.hit,before.hit);
    assert.deepEqual(after.E.stage.matrixWorld.elements,fixedStage);
    if(high){
      const size=after.E.cameraShot===1?.85:.70,group=after.E.performerStage;
      assert.deepEqual(group.scale.toArray(),[size,size,size]);
      assert(group.localToWorld(new THREE.Vector3(0,after.E.stageFloorY,0)).distanceTo(pivot)<1e-8,'setup remains anchored');
      assert(after.E.rig.getWorldScale(new THREE.Vector3()).distanceTo(setupScale.clone().multiplyScalar(size/.85))<1e-6,'full rig world scale');
      assert.equal(after.E.highPack.dj.root.parent,group);assert.equal(after.E.highPack.dj.backlight.parent,group);
      assert(after.E.highPack.visuals.accents.lights.every(o=>o.parent===group));
      if(after.E.cameraShot!==5&&mode!=='A'){
        // Screen-space height of the actual head above the work surface,
        // not absolute world scale. The close camera has room to stay close
        // without making the DJ disproportionately large.
        const camera=after.E.cameraShot===1?after.cam:after.venueCam;
        const dj=after.E.highPack.dj.root;
        const head=dj.localToWorld(new THREE.Vector3(0,2.09317,0)).project(camera);
        const deck=group.localToWorld(new THREE.Vector3(0,after.E.stageDeckY,-1.85)).project(camera);
        const span=(head.y-deck.y)/2;
        assert(span>.055&&span<.22,'performer framing '+[style,w,lanes,mode,span]);
        const values=frameHeights.get(mode)||[];values.push(span);frameHeights.set(mode,values);
        if(mode==='2'||mode==='3')assert(span<.19);
      }

      if(style==='metal')assert.equal(after.E.highPack.visuals.guitarist.root.parent,group);
    }else assert.equal(after.E.performerStage,after.E.stage);
    assert.equal(trace.length,!high?1:2,style+' '+high+' '+mode);
    if(high){assert.equal(trace[0].camera,after.E.cameraShot===1?before.cam:before.venueCam);assert.equal(trace[1].camera,before.cam);assert.equal(renderer.depthClears,depth+1);assert.equal(trace[1].bg,undefined);}
    else {assert.equal(trace[0].camera,before.cam);assert.equal(after.E.cameraShot,1);assert(!trace[0].rear);}
    if(high){
      assert.equal(after.E.audience.uniforms.uLabBillboard.value,after.E.cameraShot===1?0:1,'alternate venue billboard state');
      const shader={uniforms:{},vertexShader:THREE.ShaderLib.basic.vertexShader,fragmentShader:THREE.ShaderLib.basic.fragmentShader};
      after.E.audience.mesh.material.onBeforeCompile(shader);
      assert(shader.vertexShader.includes('cameraPosition.xz-center.xz')&&shader.vertexShader.includes('vec3(0.,transformed.y*length(axisY),0.)'));
      assert(shader.vertexShader.includes('transformed.x*length(axisX)*mirror')&&shader.uniforms.uLabBillboard===after.E.audience.uniforms.uLabBillboard);
    }
    if(high&&['2','3','4','5','6'].includes(mode)){
      const v=after.venueCam,dir=v.getWorldDirection(new THREE.Vector3());
      const pitch=Math.asin(-dir.y)*180/Math.PI;
      assert(Math.abs(pitch-({2:30,3:28,4:23,5:38,6:33}[mode]))<.01);
      if(mode==='2'||mode==='3'){
        const deck=after.E.performerStage.localToWorld(new THREE.Vector3(0,after.E.stageDeckY+.03,0)).project(v);
        const head=after.E.performerStage.localToWorld(new THREE.Vector3(0,after.E.stageHeadY,-1.85)).project(v);
        const laneTop=new THREE.Vector3(0,0,-44).project(before.cam).y;
        assert(Math.abs(deck.x)<.001);assert(Math.abs(deck.y-laneTop)<.12,[style,w,mode,deck.y,laneTop]);
        assert(head.y>deck.y&&head.y<.99&&Math.abs(head.x)<.9,[style,w,mode,head.toArray()]);
      }
      if(mode==='6'){ // close, from above: the head of the performer and the desk are in the picture, over the lane
        const deck=after.E.performerStage.localToWorld(new THREE.Vector3(0,after.E.stageDeckY+.03,0)),head=after.E.performerStage.localToWorld(new THREE.Vector3(0,after.E.stageHeadY,-1.85)).project(v);
        assert(v.position.distanceTo(deck)<34&&v.position.y>after.E.performerStage.localToWorld(new THREE.Vector3(0,after.E.stageHeadY,-1.85)).y,[style,w,v.position.toArray()]);assert(head.y<.99&&head.y>0&&Math.abs(head.x)<.9,[style,w,mode,head.toArray()]);
      }
      if(mode==='2')assert(Math.abs(v.position.x)<5&&v.fov>=65&&v.fov<=70);
      if(mode==='3')assert(v.position.x<-15&&v.fov>=65&&v.fov<=70);
      if(mode==='4')assert(v.position.x>10&&v.fov<=74);
      if(mode==='4')assert(dir.z<0&&v.position.y>3);
      if(mode==='5'){
        assert(dir.z>0&&v.position.z>after.E.stage.position.z+2);
        // Actual audience body/head positions, not an imaginary point in
        // the lane, must appear in frame when looking out from the booth.
        const crowd=after.E.audience,mt=new THREE.Matrix4(),pt=new THREE.Vector3();let visible=0;
        for(let i=0;i<crowd.people.length;i++){
          crowd.mesh.getMatrixAt(i,mt);pt.set(0,1.35,0).applyMatrix4(mt).applyMatrix4(crowd.mesh.matrixWorld).project(v);
          if(Math.abs(pt.x)<.95&&Math.abs(pt.y)<.95&&Math.abs(pt.z)<1)visible++;
        }
        assert(visible>20,'actual crowd visible '+style+' '+w+' '+visible);
      }
    }
    if(high&&mode==='5'){assert(trace[0].rear);assert.equal(trace[0].bg,0x05050d);assert.equal(after.E.reverseWall.visible,false);}
    assert.equal(after.world.background,baselineBG);assert.equal(after.world.fog,baselineFog);assert(after.hw.visible&&after.E.g.visible);
  }
}
console.log('PASS: projected DJ height (above worktop) '+[...frameHeights].map(([m,v])=>m+': '+(Math.min(...v)*100).toFixed(1)+'–'+(Math.max(...v)*100).toFixed(1)+'% of viewport').join('; '));
context.S.cameraMode='5';context.S.graphics='high';context.S.theme='adult';
assert.equal(context.menuSelected(),1,'saved gameplay camera 5 falls back only in menus');assert.equal(context.S.cameraMode,'5');
context.S.cameraMode='A';
context.MB.on=true;context.MB.src={};context.ctx={state:'running',currentTime:20};
assert.equal(context.menuSelected(),1);context.ctx.currentTime=32.99;assert.equal(context.menuSelected(),1);
context.ctx.currentTime=33;assert.equal(context.menuSelected(),2);context.ctx.currentTime=41.99;assert.equal(context.menuSelected(),2);
context.ctx.currentTime=42;assert.equal(context.menuSelected(),1);
context.MB.on=false;assert.equal(context.menuSelected(),1);context.MB.src=null;context.ctx=null;context.S.cameraMode='1';
// The cuts that events give are checked with the regular tour held back; the tour has its own check below.
const events=o=>Object.defineProperty(o,'calm',{get:()=>Infinity,set(){}});
const d=events({run:null,lastCombo:0,lastGroove:false,until:-Infinity,next:-Infinity,shot:1});
const g={on:true,runId:1,lastSt:0,combo:0,durReal:120,groove:false};
function cue(t,c,groove=false){Object.assign(g,{lastSt:t,combo:c,groove});return context.autoShot(g,d,false)}
assert.equal(cue(0,0),1);assert.equal(cue(7,50),2);assert.equal(cue(14.99,51),2);assert.equal(cue(15,55),1);
assert.equal(cue(20,100),1);assert.equal(cue(28,118,true),3);assert.equal(cue(35.99,122,true),3);assert.equal(cue(36,125,true),1);
assert.equal(cue(49,200),4);assert.equal(cue(58.99,202),4);assert.equal(cue(59,203),1);
assert.equal(cue(114,300),1,'not enough time at end of song');
g.paused=true;assert.equal(context.autoShot(g,d,false),1);g.paused=false;
assert.equal(context.autoShot(g,d,true),1);
for(let epoch=0;epoch<8;epoch++){
  assert.equal(context.autoMenu(epoch*22+12.99),1);
  assert.equal(context.autoMenu(epoch*22+13),[2,3,4,6][epoch%4]);
  assert.equal(context.autoMenu(epoch*22+21.99),[2,3,4,6][epoch%4]);
  assert.equal(context.autoMenu((epoch+1)*22),1);
}
// The safe empty-lane interval excludes upcoming display time and holds.
const breakGame={on:true,runId:2,lastSt:8,combo:0,durReal:80,notes:[{t:1},{t:7},{t:25},{t:50}]},director=events({run:null});
assert.equal(context.autoShot(breakGame,director,false,3,true,true),1);
assert.equal(context.autoShot(breakGame,director,false,3,false,true),5);
assert.equal(director.until,18);breakGame.lastSt=17.9;assert.equal(context.autoShot(breakGame,director,false,3,false,true),5);
breakGame.lastSt=18;assert.equal(context.autoShot(breakGame,director,false,3,false,true),1);
breakGame.lastSt=26;assert.equal(context.autoShot(breakGame,director,false,3,false,false),2);assert.equal(director.until,34);
breakGame.lastSt=27;assert.equal(context.autoShot(breakGame,director,false,23,false,false),1);
const short={...breakGame,runId:3,lastSt:8,notes:[{t:7},{t:15}]};
assert.equal(context.autoShot(short,{run:null},false,3,false,true),1);
{ // The song lifts after a quiet passage: one cut to the stage, then back, and no second cut while the same lift lasts.
  const s={...short,durReal:200,notes:Array.from({length:380},(_,i)=>({t:i*.5})),lastHoldEnd:0,combo:0,groove:false,lastSt:20},q=events({run:null}),at=(t,rise)=>{s.lastSt=t;return context.autoShot(s,q,false,3,false,false,rise)};
  assert.equal(at(20,false),1);assert.equal(at(21,true),4);assert.equal(at(28.9,true),4);assert.equal(at(29.1,true),1);assert.equal(at(60,true),1);assert.equal(at(61,false),1);assert.equal(at(62,true),4);
  assert.equal(context.autoShot(s,q,true,3,false,false,true),1,'reduced motion never cuts')}

{ // Nothing special happens in the song: Automatic still visits every view, always by way of the standard one, and never near the end.
  const s={on:true,runId:9,lastSt:0,combo:0,groove:false,durReal:200,notes:Array.from({length:398},(_,i)=>({t:i*.5}))},q={run:null},seen=[];
  for(let t=0;t<200;t+=.1){s.lastSt=t;const c=context.autoShot(s,q,false);if(seen.at(-1)?.[0]!==c)seen.push([c,t])}
  assert.deepEqual([...new Set(seen.map(x=>x[0]))].sort(),[1,2,3,4,6]);assert(seen.every((x,i)=>i%2?x[0]!==1:x[0]===1));assert(seen[1][1]>=18&&seen[1][1]<18.2);
  assert(seen.slice(1,-1).every((x,i)=>seen[i+2][1]-x[1]>=7.9),'every view stays for a while');assert(seen.at(-1)[0]===1&&seen.at(-1)[1]<195);
  assert.equal(context.autoShot({...s,lastSt:100},{run:null},true),1,'reduced motion never cuts')}

// Render the real High scene on a simulated 60 Hz display, without a GPU.
// Every refresh still renders the foreground, but only ~30 render the venue
// and its 4 post effects. This checks work submission, NOT measured FPS.
context.S.cameraMode='1';context.innerWidth=1280;context.innerHeight=720;
context.setup('neon',4,'pads',true);context.resetSplit();
const split=context.gameSnapshot();let backgrounds=0,lanes=0,postPasses=0;
for(let i=0;i<60;i++){
  renderer.trace=[];context.renderGame(100+i/60);
  const trace=renderer.trace;renderer.trace=null;
  lanes+=trace.filter(x=>x.scene===split.world&&x.bg===undefined&&x.target===null).length;
  backgrounds+=trace.filter(x=>x.scene===split.world&&x.target!==null).length;
  postPasses+=trace.filter(x=>x.scene!==split.world).length;
  assert.equal(split.E.g.visible,true);assert.equal(split.world.autoUpdate,true);
  assert.deepEqual(context.gameSnapshot().projection,split.projection);
}
assert.equal(lanes,60);assert(backgrounds>=29&&backgrounds<=31,'background renders '+backgrounds);
assert.equal(postPasses,60+4*backgrounds);
const cache=context.splitState().cache;assert.equal(cache.cached.width,Math.floor(1280*.82));
assert.equal(cache.cached.height,Math.floor(720*.82));assert(cache.fx.final.fragmentShader.includes('mix(1.,.20,performer)'));assert.equal(cache.fx.final.uniforms.djMaskEnabled.value,1);
context.S.cameraMode='5';renderer.trace=[];context.renderGame(101);
assert(renderer.trace.some(x=>x.scene===split.world&&x.rear&&x.target!==null),'camera cut refreshes cached venue immediately');
renderer.trace=null;assert.equal(split.E.reverseWall.visible,false);
context.S.cameraMode='1';context.renderGame(101.01);
const oldCache=cache.cached;context.innerWidth=360;context.innerHeight=800;context.renderGame(101.012);
assert.notEqual(cache.cached,oldCache,'resize invalidates target immediately');
assert.equal(cache.cached.width,Math.floor(360*.82));
context.innerWidth=1280;context.innerHeight=720;
const oldRun=context.game.runId;context.game.runId=99;renderer.trace=[];context.renderGame(101.013);
assert(renderer.trace.some(x=>x.scene===split.world&&x.target!==null),'new run invalidates');
renderer.trace=null;context.game.runId=oldRun;
assert.equal(context.splitState().disabled,false);
// Independent adaptation: at the lowest tier the scene refreshes just 15
// times per second while all 60 foreground submissions are retained.
context.visualBudget.venueLevel=4;context.resetSplit();let lowBg=0,lowLane=0;
for(let i=0;i<60;i++){
  renderer.trace=[];context.renderGame(110+i/60);
  lowBg+=renderer.trace.filter(x=>x.scene===split.world&&x.target!==null).length;
  lowLane+=renderer.trace.filter(x=>x.scene===split.world&&x.target===null).length;
  renderer.trace=null;
}
assert.equal(lowLane,60);assert(lowBg>=14&&lowBg<=16);
assert.equal(context.splitState().cache.cached.width,640);
assert.deepEqual(context.gameSnapshot().projection,split.projection);
context.visualBudget.venueLevel=0;context.resetSplit();
// Losing the separate target must not disable High or leave a hidden world.
// Fallback uses the same proven single-pass graphics path from v5.28.
renderer.failNextVenue=split.world;context.renderGame(112);
assert.equal(context.splitState().disabled,true);assert.equal(context.S.graphics,'high');
assert.equal(split.world.autoUpdate,true);assert(split.hw.visible&&split.E.g.visible);
assert.equal(renderer.target,null);assert.match(String(warnings.pop()[0]),/Split High renderer unavailable/);
context.resetSplit();
console.log('PASS: High split workload at 60 simulated frames: '+backgrounds+' environment updates, '+lanes+' lane updates, '+postPasses+' post/copy passes; 15 Hz tier: '+lowBg+' environment updates, '+lowLane+' lane updates; render failure fallback');

// Verify the real Metal highRender caller stops and restores the guitar
// whenever audio is absent, suspended, paused, silent or past the end.
const gRun=context.setup('metal',4,'pads',true),guitar=gRun.p.visuals.guitarist;
context.ctx={state:'running',currentTime:20};
context.game.src={};context.game.startAt=0;context.game.lastSt=20.17;context.game.durReal=60;
let amplitude=.03;context.analyser={fftSize:256,getFloatTimeDomainData:b=>b.fill(amplitude)};
context.renderGame();
const playing=guitar.p.slice(),rest=guitar.poses[0].p;
assert(context.guitarGate());
assert(playing.some((v,i)=>Math.abs(v-rest[i])>.001),'actual strumming');
amplitude=0;context.ctx.currentTime=20.1;assert(context.guitarGate(),'short musical gap');
context.ctx.currentTime=20.4;context.renderGame();
assert(!context.guitarGate());assert(guitar.p.every((v,i)=>Math.abs(v-rest[i])<1e-6),'silence returns to rest');
amplitude=.03;context.renderGame();assert(context.guitarGate(),'resume after silence');
for(const [key,val] of [['paused',true],['failed',true],['free',true],['counting',true],['src',null],['durReal',10]]){
  const old=context.game[key];context.game[key]=val;context.renderGame();
  assert(guitar.p.every((v,i)=>Math.abs(v-rest[i])<1e-6),'stop on '+key);
  context.game[key]=old;context.renderGame();
}
context.ctx.state='suspended';context.renderGame();
assert(guitar.p.every((v,i)=>Math.abs(v-rest[i])<1e-6),'suspended audio');
context.ctx.state='running';context.game.src=null;
const gMenu=context.menu('metal',true).pack.guitar;const buf=new Float32Array(48000).fill(.025);
context.MB.on=true;context.MB.src={};context.MB.buf={length:buf.length,sampleRate:48000,numberOfChannels:1,getChannelData:()=>buf};context.MB.t0=19;
assert(context.menuGuitarGate(true));
buf.fill(0);assert(!context.menuGuitarGate(true));
buf.fill(.025);assert(!context.menuGuitarGate(false));
context.MB.src=null;assert(!context.menuGuitarGate(true));context.MB.on=false;context.MB.buf=null;context.ctx=null;
// Different jump epochs pick different people and real flight returns to 0.
const visitors=Array.from({length:100},(_,i)=>({phase:i/100,rank:(i*17%100)/100}));
function jumpSet(seed){return visitors.map((p,i)=>{const a=[0,0];context.crowdStep(.6,{age:.31,seed,duration:.5},p,.9,.9,a);return a[1]>0?i:-1}).filter(i=>i>=0)}
assert(jumpSet(0).length>5&&jumpSet(0).length<75);assert.notDeepEqual(jumpSet(0),jumpSet(1));
// Kids High works without any Adult model data and keeps the SAME scene,
// models, geometry, animations, note projections and pad-hit coordinates.
context.setAdultAssets(false);context.S.cameraMode='1';
let kidsCases=0;
for(const style of ['club','studio','beach','space'])for(const [w,h] of [[360,800],[1280,720]])for(const lanes of [4,8]){
 context.innerWidth=w;context.innerHeight=h;
 const low=context.setup(style,lanes,'pads',false),before=context.gameSnapshot(),models=[],originals=[];
 low.E.g.traverse(o=>{if(o.userData?.inner)models.push(o);if(o.isMesh)originals.push([o,o.geometry,o.material])});
 assert(models.length>0,style+' original character models');
 const high=context.setup(style,lanes,'pads',true),after=context.gameSnapshot(),k=context.kidsState(),pack=k.pack;
 assert(k.available&&!k.adultAssets);assert.equal(context.S.graphics,'high');assert.equal(low.E,high.E);
 assert.equal(high.high,'original','no Adult DJ model');assert(pack.active&&pack.root.visible);
 if(w===1280&&lanes===4)checkKidsSpeakers(high.E.g,style==='club'?4:style==='space'?0:2);
 assert.deepEqual(high.pads,low.pads);assert.equal(high.hit,low.hit);assert.deepEqual(after.projection,before.projection);
 for(const [o,geo] of originals)assert.equal(o.geometry,geo);
 for(const o of models)assert(o.parent&&o.userData.inner);
 assert(pack.materials.length>0&&pack.materials.some(({o,m})=>o.material===m));
 const indoor=style==='club'||style==='studio';
 assert.equal(pack.casters.length,indoor?4:0);assert.equal(pack.haze.length,indoor?3:0);
 assert.equal(!!pack.eq,indoor);assert.equal(!!pack.water,style==='beach');
 if(pack.water){pack.tick(7,3,.8,true);assert.equal(pack.water.material.uniforms.time.value,7);}
 if(pack.eq){const before=pack.eq.leds.instanceColor.array.slice();pack.tick(7,4.7,.9,true);assert.notDeepEqual(pack.eq.leds.instanceColor.array,before);}
 if(style==='space')assert(pack.root.getObjectByName('kids-high-nebula'));
 renderer.trace=[];context.renderGame(150+kidsCases);const trace=renderer.trace.filter(x=>x.scene===after.world);renderer.trace=null;
 assert.equal(trace.length,2);
 assert.equal(trace[0].highway,false);assert.equal(trace[1].highway,true);
 if(style==='club'||style==='beach'){assert.equal(trace[0].crowd,true);assert.equal(trace[1].crowd,false);}
 const again=context.setup(style,lanes,'pads',false);assert.equal(again.E,low.E);assert.equal(pack.root.visible,false);assert.equal(again.E.kidsVenueObjects,null);
 for(const [o,geo,mat] of originals)if(o!==pack.root&&!o.name.startsWith('kids-high-')){assert.equal(o.geometry,geo);assert.equal(o.material,mat);}
 assert.equal(again.E.g.children.filter(o=>o.name==='kids-high-'+style).length,1);
 if(w===1280&&lanes===4)checkKidsSpeakers(again.E.g,style==='club'?4:style==='space'?0:2);
 kidsCases++;
}
context.innerWidth=1280;context.innerHeight=720;context.setup('club',4,'pads',true);
const kidRun=context.gameSnapshot();let kidBg=0,kidLane=0;
for(let i=0;i<60;i++){renderer.trace=[];context.renderGame(220+i/60);
  const trace=renderer.trace.filter(x=>x.scene===kidRun.world);renderer.trace=null;
  kidBg+=trace.filter(x=>x.target!==null).length;kidLane+=trace.filter(x=>x.target===null).length;
  assert(trace.filter(x=>x.target===null).every(x=>x.crowd===false));
}
assert.equal(kidLane,60);assert(kidBg>=29&&kidBg<=31);
renderer.failNextVenue=kidRun.world;context.renderGame(222);
assert(context.kidsState().disabled);assert(!context.splitState().disabled);assert.equal(context.S.graphics,'high');assert.equal(kidRun.world.autoUpdate,true);
assert.match(String(warnings.pop()[0]),/Split Kids High unavailable/);
const lowMenu=context.kidsMenu(false),highMenu=context.kidsMenu(true);
assert(highMenu.pack.active&&highMenu.pack.root.visible&&highMenu.pack.eq);
assert.equal(lowMenu.scene,highMenu.scene);assert.equal(highMenu.actors.length,8);
assert.equal(lowMenu.actors,highMenu.actors);assert(!context.kidsState().adultAssets);
checkKidsSpeakers(highMenu.scene,4);
context.kidsMenu(false);assert(!highMenu.pack.active&&!highMenu.pack.root.visible);checkKidsSpeakers(lowMenu.scene,4);
console.log('PASS: '+kidsCabinets+' Kids cabinets and '+adultPanels+' Adult grille panels: geometry, non-overlap, fixed boundaries and morph materials');
console.log('PASS: '+kidsCases+' Kids High scene/viewport/lane combinations; original meshes and pad projections, isolated crowd pass, indoor/outdoor effects, menu and Low restoration without Adult assets');
context.setAdultAssets(true);

assert.equal(warnings.length,0,warnings.map(x=>String(x[1])).join('\n'));
console.log('PASS: '+count+' actual high/low scene and menu combinations across devices, modes and styles; original pad coordinates and scene reuse; all DJ gestures, shared pose, grounded/airborne crowd, camera shots, audio-aware guitarist and render-controller checks');
