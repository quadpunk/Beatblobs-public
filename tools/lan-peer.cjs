// Builds the app's LanLink with the test's small program and starts one as a separate process.
'use strict';
const {execFileSync,spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),root=path.resolve(__dirname,'..');
function build(){const out=fs.mkdtempSync(path.join(os.tmpdir(),'mb-lan-'));execFileSync('javac',['-d',out,path.join(root,'app/src/main/java/se/beatblobs/app/LanLink.java'),path.join(__dirname,'lan-test/LanPeer.java')],{stdio:['ignore','ignore','pipe']});return out}
/* The Windows program's side of the same connection. Needs Rust; the first build downloads two small libraries. */
function buildRust(){const dir=process.env.CARGO_TARGET_DIR||path.join(os.tmpdir(),'mb-lan-rust');execFileSync('cargo',['build','--quiet','--manifest-path',path.join(__dirname,'lan-test/rust/Cargo.toml')],{stdio:['ignore','ignore','inherit'],env:{...process.env,CARGO_TARGET_DIR:dir}});return path.join(dir,'debug/lan-peer')}
function peer(out,on){ // out: a directory from build(), or the program from buildRust()
  const p=spawn(...(fs.statSync(out).isDirectory()?['java',['-cp',out,'LanPeer']]:[out,[]]),{stdio:['pipe','pipe','ignore']}),log=[],wait=[];let rest='';
  p.stdout.setEncoding('utf8');p.stdout.on('data',d=>{const lines=(rest+d).split('\n');rest=lines.pop();for(const l of lines){const i=l.indexOf(' '),e=[l.slice(0,i),l.slice(i+1)];log.push(e);on?.(...e);for(const w of wait.slice())if(w.type===e[0]){wait.splice(wait.indexOf(w),1);w.done(e[1])}}});
  // The test ends a peer on purpose while the page may still be sending: only an error before that is a fault.
  let closed=false;p.stdin.on('error',e=>{if(!closed)throw e});
  return {log,say:(c,v='')=>p.stdin.write(c+(v===''?'':' '+v)+'\n'),
    next:(type,ms=15000)=>new Promise((done,fail)=>{const t=setTimeout(()=>fail(Error('no '+type)),ms);wait.push({type,done:v=>{clearTimeout(t);done(v)}})}),close:()=>{closed=true;p.kill()}}}
module.exports={build,buildRust,peer};
