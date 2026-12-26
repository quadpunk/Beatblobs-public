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

// ======================================================================================
// Visible-first crowd: every audience member the RENDERING camera can see at a readable size must be a
// real 3D model (never a flat card), the budget holds, and cards/models never double up.
// Run across styles, lane counts, camera shots, menu cameras and many aspect ratios, plus a
// resize while paused (no tick) and a switch back to Low.
// ======================================================================================
vm.runInContext('globalThis.menuEnv=()=>ensureNeonMenu();',context);
const BIG=.17;                      // person height as a fraction of half the screen => ~60 px at 720p
const sizes=[[1280,720],[1920,1080],[2560,1080],[844,390],[390,844],[1024,768],[800,800]];
function auditStandard(label,E,qv){
  assert(qv.active,label+' inactive');
  assert.equal(E.audience.uniforms.uLabNearFlag.value,0,label+' standard camera must use the original z window');
  assert(E.audience.nearData.every(v=>v===0),label+' no per-instance flags on the standard camera');
  assert(qv.count>0&&qv.count<400,label+' count '+qv.count);
}
function audit(label,E,camera,qv){
  if((E.cameraShot||1)===1){auditStandard(label,E,qv);return {big:0,bigFlat:0,flagged:qv.count,visible:0};}
  camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
  const flags=E.audience.nearData,arr=E.audience.mesh.instanceMatrix.array,mw=E.audience.mesh.matrixWorld;E.audience.mesh.updateWorldMatrix(true,false);
  const vp=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),a4=new THREE.Vector4(),b4=new THREE.Vector4();
  let big=0,bigFlat=0,flagged=0,flaggedUnseen=0,visible=0,minFlagged=9,maxUnflagged=0;
  for(let i=0;i<E.audience.people.length;i++){
    const isFlag=flags[i]>.5;if(isFlag)flagged++;
    const o=i*16+12,k=E.audience.people[i].k;
    a4.set(arr[o],arr[o+1],arr[o+2],1).applyMatrix4(mw).applyMatrix4(vp);b4.set(arr[o],arr[o+1]+2.3*k,arr[o+2],1).applyMatrix4(mw).applyMatrix4(vp);
    let seen=a4.w>=.3&&b4.w>=.3,size=0;
    if(seen){
      const fx=a4.x/a4.w,fy=a4.y/a4.w,hx=b4.x/b4.w,hy=b4.y/b4.w;size=Math.abs(hy-fy);
      // identical visibility rule to pickNear(): readable size and inside the screen (+6 % margin)
      seen=size>=.07&&!(Math.min(fx,hx)>1.06||Math.max(fx,hx)<-1.06||Math.min(fy,hy)>1.06||Math.max(fy,hy)<-1.06);
    }
    if(!seen){if(isFlag)flaggedUnseen++;continue;}
    visible++;if(size>=BIG){big++;if(!isFlag)bigFlat++;}
    if(isFlag)minFlagged=Math.min(minFlagged,size);else maxUnflagged=Math.max(maxUnflagged,size);
  }
  const meshes=qv.batches.reduce((s,b)=>s+b.m.count,0),budget=qv.nearInfo.budget;
  assert(qv.active,label+' quaternius inactive');
  assert.equal(E.audience.uniforms.uLabNearFlag.value,1,label+' flag uniform');
  assert.equal(meshes,flagged,label+' every hidden card has exactly one model ('+meshes+' vs '+flagged+')');
  assert.equal(qv.count,meshes,label);
  assert(flagged<=budget&&flagged<400,label+' budget '+flagged+'/'+budget);
  assert.equal(flaggedUnseen,0,label+' budget spent on people the camera cannot see');
  assert(maxUnflagged<=minFlagged*1.2+1e-6,label+' a smaller person got a model while a bigger visible one is a card ('+minFlagged.toFixed(3)+' vs '+maxUnflagged.toFixed(3)+')');
  assert(bigFlat===0||flagged===budget,label+' '+bigFlat+' large visible people are cards while budget is not used up');
  assert(E.audience.uniforms.uLabNearZ.value>=1e3&&E.audience.uniforms.uLabNearEnd.value>=1e3,label+' legacy z window parked');
  return {big,bigFlat,flagged,visible};
}
let combos=0,worst=0;const rows=[];
for(const style of ['neon','metal','ibiza'])for(const [w,h] of sizes)for(const lanes of [4,8]){
  context.innerWidth=w;context.innerHeight=h;context.S.cameraMode='1';
  context.setup(style,lanes,'pads',true);
  for(const mode of ['1','2','3','4','5','6']){
    context.S.cameraMode=mode;context.renderGame();context.renderGame();
    const s=context.gameSnapshot(),E=s.E,camera=E.cameraShot===1?s.cam:s.venueCam,qv=E.highPack.visuals.quaternius09;
    const r=audit(`${style} ${w}x${h} ${lanes}L mode${mode}(shot ${E.cameraShot})`,E,camera,qv);combos++;worst=Math.max(worst,r.bigFlat);
    if(lanes===4&&w===1280)rows.push({style,mode,shot:E.cameraShot,visible:r.visible,big:r.big,bigFlat:r.bigFlat,models:r.flagged});
    if(mode==='3'){
      // Resize while PAUSED: no tick runs, the selection must still follow the new camera.
      context.game.paused=true;
      const w2=h>w?1280:390,h2=h>w?720:844;s.cam.aspect=w2/h2;s.cam.updateProjectionMatrix();context.innerWidth=w2;context.innerHeight=h2;
      context.renderGame();const s2=context.gameSnapshot(),E2=s2.E;
      audit(`${style} paused resize ${w2}x${h2}`,E2,E2.cameraShot===1?s2.cam:s2.venueCam,E2.highPack.visuals.quaternius09);combos++;
      s2.cam.aspect=w/h;s2.cam.updateProjectionMatrix();context.innerWidth=w;context.innerHeight=h;context.game.paused=false;context.renderGame();
    }
  }
  // Turning the model crowd off (procedural style) must hand every card back, and turning it on must restore it.
  {
    const s=context.gameSnapshot(),E=s.E,vis=E.highPack.visuals;
    vis.setCrowdStyle('procedural');
    assert.equal(E.audience.uniforms.uLabNearFlag.value,0,style+' off: flag');
    assert(E.audience.nearData.every(v=>v===0),style+' off: cards restored');
    assert.equal(vis.quaternius09.count,0,style+' off: no models');
    vis.setCrowdStyle('quaternius');context.renderGame();
    audit(style+' back on',E,E.cameraShot===1?s.cam:s.venueCam,vis.quaternius09);combos++;
  }
}
// Menu cameras at six aspect ratios.
const menuE=context.menuEnv();
for(const asp of [.45,390/844,.75,1,1280/720,2.4])for(const mode of [1,2,3,4]){
  context.cameraStep(menuE,mode,12,asp);context.renderMenu();context.renderMenu();
  const camera=context.gameSnapshot().cam,qv=menuE.highPack?.q;
  if(!qv)continue;
  audit(`menu mode${mode} asp${asp.toFixed(2)}`,menuE,camera,qv);combos++;
}
// Adaptive budget and unchanged static GPU buffers on a repeated pose.
{
  const E=menuE,q=E.highPack.q;
  context.cameraStep(E,4,12,1.77);context.renderMenu();
  context.visualBudget.venueLevel=3;q.update(0,.78,false,true);
  assert.equal(q.nearInfo.budget,200);
  const versions=q.batches.map(b=>b.m.instanceMatrix.version);
  q.update(.1,.78,false,true);
  assert.deepEqual(q.batches.map(b=>b.m.instanceMatrix.version),versions);
  context.visualBudget.venueLevel=0;q.update(.2,.78,false,true);
  assert.equal(q.nearInfo.budget,320);
}
console.table(rows);
console.log(`PASS: visible-first 3D crowd — ${combos} style/size/lane/camera/menu/resize combinations; budget held, no budget spent off-screen, biggest-on-screen-first, resize while paused, model crowd off/on restores all cards`);
