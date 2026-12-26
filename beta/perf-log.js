/* MIDI-Beat performance log. Off by default; switched on under Settings > Look. It writes down how the picture flows on this device, song by song,
 * so that it can be exported and compared. Everything stays on the device until the player saves the file. No names, songs, scores or sounds. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BBPerfLog=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const FORMAT='MIDI-Beat performance log',VERSION=1,ROW=5000,LIMITS=Object.freeze({song:40,menu:12,rows:240,long:60,events:60}),SAVE=20000;
const r1=x=>Math.round(x*10)/10;
/* Picture times in half-millisecond steps: exact shares and percentiles without keeping every picture. */
function histogram(){
  const bins=new Uint32Array(501);let n=0,sum=0,worst=0;
  return {add(ms){bins[Math.min(500,Math.max(0,Math.round(ms*2)))]++;n++;sum+=ms;if(ms>worst)worst=ms},get n(){return n},get mean(){return n?sum/n:0},get worst(){return worst},
    at(share){let left=share*n;for(let i=0;i<501;i++){left-=bins[i];if(left<=0&&n)return i/2}return 0},
    over(ms){let c=0;for(let i=Math.floor(ms*2)+1;i<501;i++)c+=bins[i];return n?c/n:0}}
}
const share=x=>Math.round(x*1000)/10;
/* store: {get(name),set(name,value)} for finished sessions ("perfLog") and the running one ("perfLogNow"). */
function create({store,clock=()=>new Date().toISOString()}){
  let on=false,list=null,s=null,last=null;
  const all=()=>{if(!list){const v=store.get('perfLog',[]);list=Array.isArray(v)?v.filter(x=>x&&typeof x==='object'&&x.kind):[];
    // A session that never ended: the app was closed, or it crashed. Its last twenty seconds may be missing.
    const cut=store.get('perfLogNow',null);if(cut?.kind){list.push({...cut,end:'interrupted'});trim();store.set('perfLogNow',null);store.set('perfLog',list)}}return list};
  const trim=()=>{for(const kind of ['song','menu']){let extra=list.filter(x=>x.kind===kind).length-LIMITS[kind];if(extra>0)list=list.filter(x=>x.kind!==kind||extra--<=0)}};
  const bucket=()=>({ms:0,n:0,worst:0,cpu:0,gpu:0,gpuN:0,draws:0,drawN:0,tris:0,scene:0});
  function row(){const b=s.b;if(!b.n)return;if(s.rows.length<LIMITS.rows&&s.kind==='song')s.rows.push([Math.round(s.ms/1000),r1(b.n*1000/b.ms),Math.round(b.worst),r1(b.cpu/b.n),b.gpuN?r1(b.gpu/b.gpuN):null,r1(b.scene*1000/b.ms),s.level,s.pixel,b.drawN?Math.round(b.draws/b.drawN):0,b.drawN?Math.round(b.tris/b.drawN/1000):0]);s.b=bucket()}
  function snapshot(end){
    const f=s.f,c=s.c,g=s.g;return {kind:s.kind,start:s.start,...s.meta,seconds:r1(s.ms/1000),frames:f.n,fps:s.ms?r1(f.n*1000/s.ms):0,
      frame:{p50:f.at(.5),p95:f.at(.95),p99:f.at(.99),worst:Math.round(f.worst)},over:{ms20:share(f.over(20)),ms34:share(f.over(34)),ms50:share(f.over(50))},
      cpu:{mean:r1(c.mean),p95:c.at(.95)},gpu:g.n?{mean:r1(g.mean),p95:g.at(.95),samples:g.n}:null,scene:s.ms?r1(s.scene*1000/s.ms):0,
      level:{first:s.level0,last:s.level},pixel:{first:s.pixel0,last:s.pixel},draws:s.drawN?Math.round(s.draws/s.drawN):0,ktri:s.drawN?Math.round(s.tris/s.drawN/1000):0,
      opening:s.opening,longCount:s.longCount,long:s.long,events:s.events,...(s.rows.length?{columns:['s','fps','worst','cpu','gpu','scene','level','pixel','draws','ktri'],rows:s.rows}:{}),end}
  }
  function end(why='done'){last=null;if(!s)return;const was=s;row();if(was.ms>=5000){all().push(snapshot(why));trim();store.set('perfLog',list)}s=null;store.set('perfLogNow',null)}
  return {
    get on(){return on},get running(){return !!s},
    set(v){if(!!v===on)return;if(on)end('switched off');on=!!v;if(on)all()},
    /* One displayed picture. cpu: the game's own work for it in ms. x: {key,kind,level,pixel,meta()}. A new key starts a new session. */
    frame(now,cpu,x){
      if(!on)return;if(!s||s.key!==x.key){end();s={key:x.key,kind:x.kind,start:clock(),meta:x.meta(),ms:0,f:histogram(),c:histogram(),g:histogram(),b:bucket(),scene:0,draws:0,drawN:0,tris:0,level0:x.level,level:x.level,pixel0:x.pixel,pixel:x.pixel,opening:{worst:0,over50:0},longCount:0,long:[],events:[],rows:[],saved:0}}
      const d=last===null?null:now-last;last=now;const drawn=s.drawn;s.drawn=null;if(!(d>0))return;
      if(d>5000){this.event('gap',Math.round(d));return} // the device slept
      const b=s.b;s.ms+=d;s.f.add(d);s.c.add(cpu);b.ms+=d;b.n++;b.cpu+=cpu;if(d>b.worst)b.worst=d;
      if(drawn){s.draws+=drawn.calls;s.tris+=drawn.tris;s.drawN++;b.draws+=drawn.calls;b.tris+=drawn.tris;b.drawN++;if(drawn.scene){s.scene++;b.scene++}}
      // A hitch stands out from this device's own pace; a picture that is late like all the others is seen in the shares above.
      if(d>50&&s.ms<10000)s.opening.over50++;if(d>50&&d>s.f.mean*2){s.longCount++;if(s.long.length<LIMITS.long)s.long.push([r1(s.ms/1000),Math.round(d),Math.round(cpu)])}if(s.ms<10000&&d>s.opening.worst)s.opening.worst=Math.round(d);
      if(x.level!==s.level){this.event('level',s.level+' > '+x.level);s.level=x.level}if(x.pixel!==s.pixel){this.event('pixel',s.pixel+' > '+x.pixel);s.pixel=x.pixel}
      if(b.ms>=ROW)row();if(s.ms-s.saved>=SAVE){s.saved=s.ms;store.set('perfLogNow',snapshot('running'))}
    },
    /* What was drawn for the picture that frame() reports next; scene: the venue was redrawn too. The last report of a picture is the whole of it. */
    draw(calls,tris,scene){if(on&&s)s.drawn={calls,tris,scene:!!scene||!!s.drawn?.scene}},
    gpu(ms){if(on&&s&&ms>=0&&ms<2000){s.g.add(ms);s.b.gpu+=ms;s.b.gpuN++}},
    event(type,detail=''){if(on&&s&&s.events.length<LIMITS.events)s.events.push([r1(s.ms/1000),String(type),String(detail).slice(0,160)])},
    /* Pause, hidden page, count-in: the time until the next picture says nothing. */
    rest(){last=null},
    save(){if(on&&s&&s.ms>=5000)store.set('perfLogNow',snapshot('running'))},
    end,clear(){s=null;last=null;list=[];store.set('perfLog',[]);store.set('perfLogNow',null)},
    count(){const a=all();return {songs:a.filter(x=>x.kind==='song').length+(s?.kind==='song'&&s.ms>=5000?1:0),menus:a.filter(x=>x.kind==='menu').length+(s?.kind==='menu'&&s.ms>=5000?1:0),minutes:Math.round((a.reduce((n,x)=>n+(x.seconds||0),0)+(s?s.ms/1000:0))/60)}},
    file(device){const sessions=[...all(),...(s&&s.ms>=5000?[snapshot('running')]:[])];return {format:FORMAT,version:VERSION,exported:clock(),device,summary:sessions.map(line),sessions}}
  };
}
const line=s=>`${s.start.slice(0,16)} ${s.kind} ${s.graphics||''} ${s.venue||''}: ${s.fps} fps, p95 ${s.frame.p95} ms, worst ${s.frame.worst} ms, ${s.over.ms34} % over 34 ms, cpu ${s.cpu.mean} ms${s.gpu?', gpu '+s.gpu.mean+' ms':''}, level ${s.level.first}>${s.level.last}, ${s.seconds} s${s.end==='interrupted'?', INTERRUPTED':''}`;
/* True graphics-chip time where the browser offers it. One picture in twenty is measured, so the measuring itself does not show. */
function gpuTimer(gl,report){
  let ext=null;try{ext=gl.createQuery&&gl.getExtension('EXT_disjoint_timer_query_webgl2')}catch(e){}
  if(!ext)return {available:false,begin(){},end(){}};let n=0,open=null,wait=null;
  return {available:true,
    begin(){if(wait||open||n++%21)return;try{open=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,open)}catch(e){open=null}},
    end(){if(open){try{gl.endQuery(ext.TIME_ELAPSED_EXT)}catch(e){}wait=open;open=null;return}
      if(wait&&gl.getQueryParameter(wait,gl.QUERY_RESULT_AVAILABLE)){if(!gl.getParameter(ext.GPU_DISJOINT_EXT))report(gl.getQueryParameter(wait,gl.QUERY_RESULT)/1e6);gl.deleteQuery(wait);wait=null}}};
}
return {create,histogram,gpuTimer,FORMAT,VERSION,LIMITS};
});
