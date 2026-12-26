// Performers with fewer triangles at a distance: same vertices and bones, smaller steps, full detail close up.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),www=path.join(__dirname,'../app/src/main/assets/www');
globalThis.THREE=require(path.join(www,'three.min.js'));globalThis.window=globalThis;globalThis.atob||=s=>Buffer.from(s,'base64').toString('binary');
const P=require(path.join(www,'ultra-performer.js'));
{ // a DJ behind the booth is drawn without legs, and nothing else goes missing
  require(path.join(www,'graphics/ultra-performer-ibiza-lite.js'));const count=o=>{const d=P.create('ibiza',null,o),g=d.mesh.geometry,p=g.attributes.position;let low=0,high=0;for(let i=0;i<g.index.count;i+=3){const y=Math.max(...[0,1,2].map(k=>p.getY(g.index.getX(i+k))));y>.74?high++:low++}return [low,high]};
  const all=count(),cut=count({hideBelow:.74});assert(all[0]>1500);assert.deepEqual(cut,[0,all[1]])}
for(const [id,share] of [['neon',.4],['drummer-lite',.55]]){
  require(path.join(www,'graphics/ultra-performer-'+id+'.js'));const d=P.create(id.replace('-lite',''));let mesh;d.group.traverse(o=>{if(o.isSkinnedMesh)mesh=o});d.group.updateMatrixWorld(true);
  const full=mesh.geometry.index,verts=mesh.geometry.attributes.position,cam=new THREE.PerspectiveCamera(40,16/9,.1,500),r={getRenderTarget:()=>({height:1080})};
  const at=z=>{cam.position.set(0,1,z);cam.updateMatrixWorld(true);mesh.onBeforeRender(r,null,cam);return mesh.geometry.index};
  assert.equal(at(2),full,'close up: every triangle');const n=[2,9,14,60].map(z=>at(z).count/3);for(let i=1;i<n.length;i++)assert(n[i]<n[i-1],id+' '+n);assert(n[3]<n[0]*share&&n[3]>1500,id+' '+n);
  assert.equal(mesh.geometry.attributes.position,verts);const far=at(60);assert(far.array.every(v=>v<verts.count));assert.equal(at(60),far,'list is made once');assert.equal(at(2),full,'and back');
  // The silhouette stays: extent of the used vertices within the cell size.
  const box=ix=>{const b=[9,9,9,-9,-9,-9];for(const v of ix.array)for(let k=0;k<3;k++){const x=verts.array[v*3+k];b[k]=Math.min(b[k],x);b[k+3]=Math.max(b[k+3],x)}return b},a=box(full),b=box(far);a.forEach((x,i)=>assert(Math.abs(x-b[i])<.022,'extent'));
  console.log('performer detail OK',id,n.map(Math.round).join(' > '));
}
