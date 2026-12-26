// The Neon room in a real game: new balconies in place of the old ones, a balcony crowd that costs nothing per frame,
// lasers that never cross the lanes, and the old balconies back when High falls back to Detailed.
'use strict';
const assert=require('node:assert/strict'),U=require('./ultra-page.cjs');
(async()=>{
  const app=await U.open();
  const one=async cam=>{
    const {ctx,p,errors}=await U.page(app,{cameraMode:cam},{viewport:{width:640,height:360}});await U.play(p);
    await p.waitForFunction(()=>window.__bb.gameScene.getObjectByName('ultra-balconies')?.visible);await p.waitForTimeout(700);
    // The room and the lanes are drawn in separate passes, each with its own camera: take both, then compare on the screen.
    const got=await p.evaluate(()=>new Promise((done,fail)=>{setTimeout(()=>fail(Error('the room and the lanes were never drawn')),20000);
      const R=window.__bb.R,own=Object.prototype.hasOwnProperty.call(R,'render'),r=R.render,V=THREE.Vector3,shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};let room=null,lane=null;
      R.render=function(s,c){const f=s.getObjectByName?.('ultra-lasers');let hw=null;if(f)for(const o of s.children)if(o.userData.timingTarget)hw=o;
        if(!f||!hw)return r.call(this,s,c);const view=c.projectionMatrix.clone().multiply(c.matrixWorldInverse),scr=v=>{const q=new THREE.Vector4(v.x,v.y,v.z,1).applyMatrix4(view);return q.w<.1?null:{x:q.x/q.w,y:q.y/q.w}};
        if(shown(f.parent)&&!room){f.updateWorldMatrix(true,false);const F=BBUltraNeon.FAN,P=f.geometry.attributes.position,old=[];s.traverse(o=>{if(o.name==='lab-gallery-structure')old.push(o.layers.mask)});room={pts:[],old};
          // Every line, along its length and while the fan opens.
          for(const [side,k] of [[-1,0],[1,F.n*4]])for(let i=0;i<F.n;i++)for(let open=0;open<=1;open+=.25){const o=new V().fromBufferAttribute(P,k),d=new V(side*.16,.10,1).lerp(new V(...F.dir(i,side)),open).normalize();
            for(let t=0;t<=F.len;t+=.25){const q=scr(f.localToWorld(o.clone().addScaledVector(d,t)));if(q&&Math.abs(q.x)<=1&&Math.abs(q.y)<=1)room.pts.push(q)}}}
        else if(shown(hw)&&!shown(f.parent)&&!lane){const {center,length}=hw.userData;lane=[];for(let z=center+length/2;z>=center-length/2;z-=.4){const a=scr(new V(-2.2,0,z)),b=scr(new V(2.2,0,z));if(a&&b)lane.push([a.y,a.x,b.x])}}
        if(room&&lane){if(own)R.render=r;else delete R.render;let hits=0;for(const q of room.pts)for(let j=1;j<lane.length;j++){const [y0,a0,b0]=lane[j-1],[y1,a1,b1]=lane[j];if((q.y-y0)*(q.y-y1)<=0&&q.x>Math.min(a0,a1)&&q.x<Math.max(b0,b1)){hits++;break}}
          done({old:room.old,seen:room.pts.length,hits,rows:lane.length,top:Math.max(...lane.map(x=>x[0])),low:Math.min(...room.pts.map(q=>q.y))})}
        return r.call(this,s,c)}}));
    assert(got.old.length>3&&got.old.every(m=>m===0),'old balconies hidden '+JSON.stringify(got.old));assert(got.seen>50&&got.rows>20,'measured something '+JSON.stringify(got));assert.equal(got.hits,0,'camera '+cam+': lasers over the lanes '+JSON.stringify(got));
    if(cam==='1'){
      const rule=await p.evaluate(()=>{const l=BBUltraNeon.lasers([3,1.6,.6]),see=(on,s)=>{l.tick(on,s);return l.mesh.visible};see(false,{since:99});return [see(true,{since:1}),see(true,{since:9}),see(true,{since:1,soft:true}),see(false,{since:1})]});assert.deepEqual(rule,[true,false,false,false],'only after a drop, and off with Streak lightning');
      await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.evaluate(()=>{const l=BBUltraNeon.lasers([3,1.6,.6]);l.tick(false,{since:99});l.tick(true,{since:1});return l.mesh.visible}),false,'reduced motion');
      await p.evaluate(()=>{BBUltra.PostFX.prototype.render=()=>{throw Error('simulated GPU failure')}});await p.waitForFunction(()=>window.__bb.graphicsStatus().ultra.failed);
      await p.waitForFunction(()=>{const m=[];window.__bb.gameScene.traverse(o=>{if(o.name==='lab-gallery-structure')m.push(o.layers.mask)});return m.length>3&&m.every(x=>x===1)&&!window.__bb.gameScene.getObjectByName('ultra-balconies')?.visible},null,{timeout:30000});
    }
    if(cam!=='1')assert.deepEqual(errors,[]);await ctx.close();console.log('camera '+cam+' ok',JSON.stringify(got));
  };
  await Promise.all([one('1'),one('2')]);await Promise.all([one('3'),one('4')]);await app.close();console.log('Neon room OK');
})().catch(e=>{console.error(e);process.exit(1)});
