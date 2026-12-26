/* The MIDI-Beat logo: a MIDI plug whose five pins are pads, a beat, and the name with a black and a red plug for the two I:s.
 * Every letter is drawn here as a shape, so no font is needed and the logo looks the same everywhere. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BBLogo=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const PADS=[[-184,16,'#ff3d7f'],[-124,140,'#ff9f1c'],[0,191,'#ffe14a'],[123,140,'#3df58e'],[183,16,'#28d3ff']];
/* Letters on a height of 100: [width, outline]; holes run the same path and are cut out by the even-odd rule. */
const L={
  M:[153,'M0 0H53L76.5 65 100 0H153V100H120V32L93.500 100H59.500L33 32V100H0Z'],
  D:[114,'M0 0H56C92 0 114 20 114 50S92 100 56 100H0ZM34 30V70H53C70 70 79 62 79 50S70 30 53 30Z'],
  B:[110,'M0 0H74C94 0 104 9 104 25 104 36 99 43 91 46.500 103 50 110 59 110 71 110 90 98 100 76 100H0ZM34 23V38H62C68 38 71 35 71 30.500S68 23 62 23ZM34 60V77H66C73 77 77 74 77 68.500S73 60 66 60Z'],
  E:[96,'M0 0H95V27H34V37.500H91V61.500H34V73H96V100H0Z'],
  A:[133,'M44 0H89L133 100H97L90 83H43L36 100H0ZM66.500 27L54 57H79Z'],
  T:[106,'M0 0H106V30H70V100H36V30H0Z'],
  C:[120,'M120 46H86C83 34 74 28 60 28 43 28 34 36 34 50S43 72 60 72C74 72 83 66 86 56H120C117 84 95 102 60 102 23 102 0 82 0 50S23-2 60-2C95-2 117 16 120 46Z'],
  H:[112,'M0 0H34V34H78V0H112V100H78V64H34V100H0Z'],
  R:[108,'M0 0H72C94 0 104 12 104 32 104 47 97 57 82 62L108 100H69L46 66H34V100H0ZM34 26V43H60C67 43 70 40 70 34.500S67 26 60 26Z'],
  S:[108,'M105 32H71C69 26 63 23 53 23 42 23 37 25 37 29S41 35 52 36L70 38C96 41 108 50 108 68 108 90 89 102 55 102 20 102 1 90 0 67H35C37 74 44 77 56 77 68 77 73 75 73 70.500S69 65 58 64L41 62C14 59 3 50 3 32 3 10 21-2 53-2 85-2 104 10 105 32Z'],
  U:[106,'M0 0H34V54C34 66 41 72 53 72S72 66 72 54V0H106V55C106 86 87 102 53 102S0 86 0 55Z'],
  O:[122,'M61-2C98-2 122 19 122 50S98 102 61 102 0 81 0 50 24-2 61-2ZM61 28C44 28 34 36 34 50S44 72 61 72 88 64 88 50 78 28 61 28Z']};
const box=(x,y,w,h,r,a)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${a}/>`;
/** The plug alone, centred on 0,0 with a radius of 310. bold: thicker lines for small icons. */
function mark(bold=false){const k=bold?1.12:1;
  return `<circle r="290" fill="var(--logo-in,#18142b)" stroke="var(--logo-ring,#8b5cf6)" stroke-width="${bold?38:32}"/>`+box(-46,-311,92,74,13,'fill="var(--logo-ring,#8b5cf6)"')
    +`<path d="M-209-59H-125V-125H-67V-59H-28V-190H42V-59H83V-109H134V-59H209" fill="none" stroke="#fff" stroke-width="${bold?32:25}" stroke-linecap="round" stroke-linejoin="round"/>`
    +PADS.map(([x,y,c])=>{const w=98*k,i=72*k;return box(x-w/2,y-w/2,w,w,27*k,`fill="${c}"`)+box(x-w/2,y-w/2,w,w,27*k,'fill="#fff" opacity=".5"')+box(x-i/2,y-i/2,i,i,17*k,`fill="${c}"`)}).join('')}
/** For 16 to 32 pixels: only the ring and its pads can be read. */
const tiny=()=>`<circle r="280" fill="#18142b" stroke="#8b5cf6" stroke-width="58"/>`+PADS.map(([x,y,c])=>box(x*.9-66,(y-88)*1.05-66,132,132,30,`fill="${c}"`)).join('');
/** A plug standing in for an I: 46 wide, a little taller than the letters. */
function plug(x,plus){const f=plus?'#ff3547':'#3b4058',e=plus?'#ff8b90':'#c3c9e6',d=plus?'#b3152a':'#7c84a8';
  return `<g transform="translate(${x} 0)"><path d="M23-17C31-13 33-2 32 8L29 20H17L14 8C13-2 15-13 23-17Z" fill="#e6eaf6"/><path d="M23-11V17" stroke="#8d95b0" stroke-width="3"/>`
    +box(14,18,18,8,1.5,'fill="#aab1c9"')+box(4,25,38,14,4,`fill="${f}" stroke="${e}" stroke-width="2.500"`)+box(1.25,35,43.5,63.75,8,`fill="${f}" stroke="${e}" stroke-width="2.500"`)
    +box(7,43,32,5,1,`fill="${d}"`)+box(7,53,32,5,1,`fill="${d}"`)+box(12,76,22,6.5,1,'fill="#fff"')+(plus?box(19.75,68.250,6.5,22,1,'fill="#fff"'):'')+'</g>'}
function word(text,x,y,fill){let s='';let was='';for(const c of text){if(was+c==='AT')x-=14;was=c;if(c==='-'||c==='+'){s+=plug(x,c==='+');x+=46+13}else{const [w,d]=L[c];s+=`<path transform="translate(${x} 0)" fill-rule="evenodd" fill="${fill}" d="${d}"/>`;x+=w+(c==='E'?6:11)}}return {svg:`<g transform="translate(0 ${y})">${s}</g>`,end:x}}
const wrap=(w,h,inner,x=0,y=0)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" aria-hidden="true" focusable="false">${inner}</svg>`;
const MIDI='var(--logo-midi,#fff)',BEAT='var(--logo-beat,#28d3ff)';
/** The name alone on one row: MIDI, BEAT. */
const line=(one,two)=>{const a=word(one,1,0,MIDI),b=word(two,a.end+15,0,BEAT);return wrap(Math.ceil(b.end-9),122,a.svg+b.svg,0,-19)},row=()=>line('M-D+','BEAT');
/** Two rows beside a large plug. */
function stack(){const a=word('M-D+',318,0,MIDI),b=word('BEAT',318,134,BEAT);return wrap(Math.ceil(b.end-9),282,`<g transform="translate(140 108.500) scale(.448)">${mark()}</g>`+a.svg+b.svg,0,-32)}
/** Chart Studio on one row, for the header of the editor. */
const studio=()=>line('CHART','STUD+O');
/** The plug as an icon. */
const icon=(scale=1,bg='',small=false)=>wrap(640,640,(bg?`<rect x="-320" y="-320" width="640" height="640" fill="${bg}"/>`:'')+`<g transform="scale(${scale})">${small?tiny():mark(true)}</g>`,-320,-320);
/** Puts the picture beside a name that stays in the page for screen readers, and is shown as before if this file is missing. */
function place(el,svg){if(!el||el.querySelector('svg'))return;const name=document.createElement('span');name.className='logoName';name.textContent=el.textContent;el.textContent='';el.append(name);el.insertAdjacentHTML('beforeend',svg);el.classList.add('logoPic')}
return {mark,row,stack,studio,icon,place};
});
