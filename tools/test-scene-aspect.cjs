#!/usr/bin/env node
// Exercise the real world geometry, perspective cameras and touch hit-testing
// with the bundled Three.js. Canvas drawing is stubbed; no GPU or DOM needed.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../app/src/main/assets/www');
const THREE=require(path.join(root,'three.min.js'));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function slice(a,b){const start=html.indexOf(a),end=html.indexOf(b,start);assert(start>=0&&end>start,a);return html.slice(start,end)}
const noop=()=>{},gradient={addColorStop:noop};
const canvas=()=>({width:1,height:1,getContext:()=>new Proxy({
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
  measureText:t=>({width:String(t).length*20}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
},{get:(o,k)=>k in o?o[k]:noop})});
const context={THREE,document:{createElement:t=>t==='canvas'?canvas():{},body:{classList:{add:noop}}},
  window:{matchMedia:()=>({matches:false})},matchMedia:()=>({matches:false}),performance:{now:()=>20000},
  console,innerWidth:1280,innerHeight:720,devicePixelRatio:1,
  S:{theme:'adult',adultStyle:'neon',env:'club',lang:'en',input:'virtual',letters:false,mirror:false,menuMusic:true},
  game:{on:true,mode:'game',paused:false,failed:false,beatR:.5,beat0R:0,lastSt:20,durReal:218,meter:.78,groove:false,hype:.7,combo:72,score:28450,free:false,rec:false,calRun:false,notes:[],next:0},
  MB:{on:false},ctx:null,R:{capabilities:{isWebGL2:true}},$:()=>({textContent:'',hidden:false}),
  T:x=>x,selectedTiming:()=>'pads',mbPhase:()=>0,menuSpeakerPhase:()=>-1,menuAudienceBeat:()=>0,menuCrowdJump:()=>null,
  hasExtra:()=>false,placeLaneLabels:noop,scoreNum:n=>String(n),mult:()=>4,runScoreFactor:()=>1};
vm.createContext(context);
const source=slice('const INS=','// Svårighet =')+
  slice('const cam=new THREE.PerspectiveCamera','let bombShake=null;')+
  slice('function placeGameCam()','/* ---- Startsidans scen')+
  slice('function fitPortrait()','// Fixed screen layouts:')+
  'const tmpV=new THREE.Vector3(),WIN={ok:.16};'+slice('const touchRay=new THREE.Raycaster();',"canvas.addEventListener('pointerdown'")+
  `
  globalThis.setup=(style,n,mode,mirror)=>{
    S.theme=style==='club'?'kids':'adult';S.adultStyle=style;S.env=style;S.mirror=mirror;game.mode='game';
    NL=n;LW=n===8?.8:1.1;setEnv(style);buildHighway(n,mode);
    gameScene.updateMatrixWorld(true);
  };
  globalThis.frame=(w,h)=>{innerWidth=w;innerHeight=h;cam.aspect=w/h;placeGameCam();gameScene.updateMatrixWorld(true);return {cam,E:ENVS[envNow].built,pads:Array.from({length:NL},(_,i)=>laneBlob(i).userData.top),laneX:Array.from({length:NL},(_,i)=>LX(i)),hitZ:hitZ()};};
  globalThis.laneAt=(x,y)=>touchLaneAt(x,y,20);
  globalThis.menu=style=>{S.theme='adult';S.adultStyle=style;return ensureNeonMenu();};
  globalThis.noteZ=(t,visual,speed)=>noteWorldZ(t,visual,speed,hitZ());
  `;
vm.runInContext(source,context,{filename:'scene-aspect-from-index.js'});
const views=[[320,900],[360,800],[390,844],[690,1000],[768,1024],[795,1000],[1024,768],[1280,720],[1920,1080],[3840,2160],[2560,1080],[639,682],[651,700],[390,400]];
let runs=0,rayChecks=0;
function fixed(E){
  const crowd=E.audience.mesh,mat=new THREE.Matrix4();crowd.getMatrixAt(0,mat);
  const worldScale=E.dj.getWorldScale(new THREE.Vector3()).toArray();
  const wall=[];E.g.traverse(o=>{if(o.name==='neon-sidewall')wall.push(o.position.x)});
  return {stage:E.stage.matrixWorld.elements.slice(),rig:E.rig.scale.toArray(),scenery:E.scenery?.scale.toArray(),worldScale,
    crowdScale:mat.elements.slice(0,12),walls:wall};
}
function hazeCount(E){let count=0;E.g.traverse(o=>{if(o.name==='adult-ceiling-haze'){assert(o.material.map&&o.material.transparent&&!o.material.depthWrite);count++}});return count}
for(const style of ['neon','metal','ibiza']){
  let reference;
  for(const n of [4,8])for(const mode of ['pads','line'])for(const mirror of [false,true]){
    context.setup(style,n,mode,mirror);
    const home=context.frame(1280,720);
    const invariant=fixed(home.E);reference??=invariant;assert.deepEqual(invariant,reference,style+' world proportions across lane modes');
    assert.equal(hazeCount(home.E),style==='ibiza'?0:3);
    const oldHit=home.hitZ;
    for(const [w,h] of views){
      const {cam,E,pads,hitZ}=context.frame(w,h);runs++;
      assert.deepEqual(fixed(E),invariant,style+' world proportions after resize');
      assert.equal(hitZ,oldHit);assert.equal(context.noteZ(20,20,10),hitZ);assert.equal(context.noteZ(21,20,10),hitZ-10);
      // Top of the actual animated character's model bounding box must not
      // disappear above the screen. On very narrow devices the arm tips may
      // be at the extreme side, but the centre / head remain visible.
      const bounds=new THREE.Box3().setFromObject(E.dj);
      const head=new THREE.Vector3(0,bounds.max.y,bounds.max.z).project(cam);
      assert(Math.abs(head.x)<.1&&head.y<.99&&head.y>-.6,[style,n,w,h,'head',head.toArray()]);
      for(let i=0;i<n;i++){
        const pad=pads[i],center=pad.getWorldPosition(new THREE.Vector3()).project(cam);
        assert(Math.abs(center.x)<.98&&center.y<.2&&center.y>-.98,[style,n,w,h,'pad',i,center.toArray()]);
        const x=(center.x+1)*w/2,y=(1-center.y)*h/2;
        assert(y>=h*.4,'pad within actual gameplay touch zone');
        assert.equal(context.laneAt(x,y),i,[style,n,w,h,mode,mirror,'raycast',i]);rayChecks++;
      }
    }
    const back=context.frame(1280,720);
    assert.deepEqual(fixed(back.E),invariant,'no cumulative scaling after rotations');
    assert.deepEqual(back.cam.position.toArray(),home.cam.position.toArray());
  }
  const menu=context.menu(style),crowd=menu.audience;
  assert.equal(crowd.total,21*14*2);assert.equal(crowd.mesh.count,crowd.total);
  assert(Math.max(...crowd.people.map(p=>p.z))>19,'menu crowd reaches rear dance floor');
  assert.equal(hazeCount(menu),style==='ibiza'?0:3);
}
// Kids must retain the original camera and no new ceiling smoke.
context.setup('club',4,'pads',false);
for(const [w,h] of [[390,844],[1280,720]]){const {cam,E,pads}=context.frame(w,h);assert.equal(hazeCount(E),0);assert.equal(cam.fov,w<h?60:58);for(let i=0;i<pads.length;i++){const p=pads[i].getWorldPosition(new THREE.Vector3()).project(cam);assert.equal(context.laneAt((p.x+1)*w/2,(1-p.y)*h/2),i)}}
console.log('PASS: '+runs+' viewport/mode scenarios, '+rayChecks+' real Three.js pad raycasts, fixed world proportions, hit timing, menu crowd depth, indoor-only ceiling haze and Kids fallback');
