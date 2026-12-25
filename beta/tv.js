/* SPDX-License-Identifier: MIT — Android TV input, focus and presentation adapter. */
(function(){
'use strict';
const bridge=window.BBTV, WEB_MODE_KEY='bb_webTvModeV1';
function webMode(){try{const m=localStorage.getItem(WEB_MODE_KEY);return m==='on'||m==='off'?m:'auto'}catch(e){return 'auto'}}
function detectWebTv(ua){return /Android TV|GoogleTV|Smart[ -]?TV|HbbTV|webOS.TV|BRAVIA|AFT[A-Z0-9]+/i.test(String(ua||''))}
let enabled=false;
try{enabled=bridge?bridge.isEnabled()===true:webMode()==='on'||webMode()==='auto'&&detectWebTv(navigator.userAgent)}catch(e){}
const DIR={12:'up',13:'down',14:'left',15:'right'};
const KEYS={12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'};
const LABELS=['A','B','X','Y','L1','R1','L2','R2','Select','Start','L3','R3','↑','↓','←','→','Mode'];
const buttonLabel=n=>LABELS[n]||'B'+(n-16);
const padCode=n=>'Pad'+n;
const isPadCode=code=>/^Pad(?:[0-9]|[12][0-9]|3[0-2])$/.test(code||'');
const starterKeys=['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'];
const resolution=(w,h,dpr)=>Math.min(dpr||1,1,1280/Math.max(1,w,h),720/Math.max(1,Math.min(w,h)));
function mode(){try{return bridge?bridge.getMode()||'auto':webMode()}catch(e){return 'auto'}}
function setMode(m){
  if(!['auto','on','off'].includes(m)||m===mode())return;
  if(bridge)bridge.setMode(m);
  else{try{localStorage.setItem(WEB_MODE_KEY,m);location.reload()}catch(e){return false}}
  return true
}
function controllers(){
  if(!enabled)return [];
  if(!bridge){try{return Array.from(navigator.getGamepads?.()||[])}catch(e){return []}}
  try{
    const a=JSON.parse(bridge.controllers()),out=[];
    for(const g of a)if(Number.isInteger(g.index)&&g.index>=0&&g.index<64)out[g.index]={index:g.index,id:String(g.name),buttons:Array.from({length:33},()=>({pressed:false}))};
    return out;
  }catch(e){return []}
}
// Prefer candidates in the requested direction and same row/column. A diagonal fallback
// makes all real controls reachable, including menus with asymmetric layouts.
function directional(rect,rects,dir){
  if(!rect)return rects.length?0:-1;
  const horiz=dir==='left'||dir==='right',sign=dir==='left'||dir==='up'?-1:1;
  const center=(r,x)=>(x?r.left+r.right:r.top+r.bottom)/2;
  const origin=center(rect,horiz),cross=center(rect,!horiz);
  let best=-1,score=Infinity;
  rects.forEach((r,i)=>{
    const d=(center(r,horiz)-origin)*sign;if(d<=1)return;
    const c=Math.abs(center(r,!horiz)-cross);
    const overlap=horiz?Math.min(rect.bottom,r.bottom)-Math.max(rect.top,r.top):Math.min(rect.right,r.right)-Math.max(rect.left,r.left);
    const cost=d+c*(overlap>0?.35:2.4)+(overlap>0?0:Math.min(90,c*.6));
    if(cost<score){best=i;score=cost}
  });
  return best;
}
function create(host){
  if(!enabled)return null;
  let focus=null,scope=null,pending=false,edit=null,typing=null,armed=false,calNav=false,lastScreen='',observer=null,stampOffset=0;
  let focusIndex=0,activationPending=0,activationFallbackAt=-Infinity;
  const held=new Set(),webHeld=new Map();
  const ui=document.createElement('div');ui.id='bbTvHint';ui.setAttribute('role','status');ui.hidden=true;document.body.append(ui);
  const local=(sv,en)=>host.lang()==='sv'?sv:en;
  function syncClock(){if(!bridge)return;try{const a=performance.now(),native=Number(bridge.uptimeMillis()),b=performance.now();if(Number.isFinite(native))stampOffset=(a+b)/2-native}catch(e){}}
  syncClock();
  // Native timestamps use uptime rather than wall time. Calibrated game scoring still owns its offsets.
  function perf(t){const now=performance.now(),p=Number(t)+stampOffset;return Number.isFinite(p)&&p<=now+3&&p>=now-1500?Math.min(p,now):now}
  function state(){return host.state()}
  function screen(){return state().screen}
  function activeScope(){
    const s=state(),v=document.getElementById('bbVersusRoot');
    if(s.versus?.active&&v&&!v.hidden){
      if(s.versus.phase==='running')return null;
      const overlay=v.querySelector('.vsOverlay');
      if(overlay&&!overlay.hidden)return overlay;
      const setup=v.querySelector('.vsSetup');return setup&&!setup.hidden?setup:null;
    }
    const root=document.querySelector('.scr.on');
    return root&&root.id!=='hud'?root:null;
  }
  function visible(el){
    if(!el||el.disabled||el.hidden||el.closest('[hidden],[aria-hidden="true"],[inert]')||el.type==='hidden'||el.type==='file')return false;
    const r=el.getBoundingClientRect(),css=getComputedStyle(el);
    return r.width>0&&r.height>0&&css.visibility!=='hidden'&&css.display!=='none'&&css.pointerEvents!=='none';
  }
  function items(root=scope){return root?[...root.querySelectorAll('button,select,input:not([type=file]):not([type=hidden]),textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter(visible):[]}
  const textInput=e=>!!e&&(/^(TEXTAREA)$/.test(e.tagName)||e.tagName==='INPUT'&&['text','search','email','url','tel','password'].includes(e.type));
  const adjustable=e=>!!e&&(e.tagName==='SELECT'||e.tagName==='INPUT'&&['range','number'].includes(e.type));
  function hint(){
    const s=state();
    if(edit)ui.textContent=(edit.el.tagName==='SELECT'?(edit.el.options[edit.el.selectedIndex]?.textContent||''):edit.el.value)+' · '+local('Pilar: ändra  •  OK: spara  •  Bakåt: avbryt','Arrows: adjust  •  OK: save  •  Back: cancel');
    else if(typing)ui.textContent=local('Skriv med tangentbordet  •  Bakåt: stäng','Type using the keyboard  •  Back: close');
    else if(s.versus?.capture)ui.textContent=local('Tryck önskad knapp  •  Start/Bakåt: avsluta inlärning','Press the desired button  •  Start/Back: cancel learning');
    else if(armed)ui.textContent=local('Tryck önskad knapp  •  Start/Bakåt: avsluta inlärning','Press the desired button  •  Start/Back: stop learning');
    else if(s.screen==='cal'&&s.calCapture&&!calNav)ui.textContent=local('Tryck i takt  •  Start: navigera i menyn','Tap to the beat  •  Start: navigate menu');
    else if(scope&&!s.versus?.active)ui.textContent=local('Pilar: välj  •  OK/A: bekräfta  •  Bakåt/B: tillbaka','Arrows: move  •  OK/A: select  •  Back/B: return');
    else if(scope)ui.textContent=local('Pilar: välj  •  OK/A: bekräfta','Arrows: move  •  OK/A: select');
    else ui.textContent='';
    ui.hidden=!ui.textContent;
  }
  function endText(){
    if(!typing)return;
    const el=typing;typing=null;try{bridge?.setTextEditing(false);bridge?.hideKeyboard()}catch(e){}
    el.blur?.();hint();
  }
  function mark(el,scroll=true){
    if(focus===el)return;
    focus?.classList.remove('bb-tv-focus');
    focus=el||null;
    if(!focus)return;
    focus.classList.add('bb-tv-focus');
    // Do not open the soft keyboard when merely navigating across text inputs.
    if(!textInput(focus))focus.focus?.({preventScroll:true});
    else if(document.activeElement!==focus)document.activeElement?.blur?.();
    if(scroll)focus.scrollIntoView?.({block:'nearest',inline:'nearest'});
  }
  function watchRoot(root){
    if(observer)observer.disconnect();
    if(root&&typeof MutationObserver==='function'){
      observer=new MutationObserver(records=>{
        if(records.some(r=>r.type==='childList'||r.attributeName!=='class'||!r.target.classList?.contains('bb-tv-focus')))refresh();
      });
      observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','disabled','aria-hidden']});
    }
  }
  function update(){
    pending=false;const s=state(),next=activeScope();
    if(lastScreen!==s.screen){if(s.screen!=='keywiz')armed=false;if(s.screen!=='cal')calNav=false;lastScreen=s.screen}
    if(armed&&s.learnDone){armed=false;mark(null);focusIndex=999}
    if(next!==scope){
      if(edit)endEdit(false);if(typing)endText();mark(null);scope=next;focusIndex=0;watchRoot(scope);
    }
    if(!scope){hint();return}
    const a=items();if(!a.includes(focus)){
      const preferred=focusIndex===999?scope.querySelector('#keyWizDone'):scope.querySelector('[data-tv-primary]');
      mark(a.includes(preferred)?preferred:a[Math.min(focusIndex,a.length-1)]||null);
      focusIndex=Math.max(0,a.indexOf(focus))
    }
    const b=document.getElementById('tvLearnB');
    if(b&&s.screen==='keywiz'){
      const label=armed?local('Avsluta inlärning','Stop learning'):local('Lär in knappar','Learn buttons');
      if(b.textContent!==label)b.textContent=label;
    }
    hint();
  }
  function refresh(){if(!pending){pending=true;requestAnimationFrame(update)}}
  function move(dir){
    update();const a=items();if(!a.length)return;
    if(!a.includes(focus)){mark(a[0]);return}
    const candidates=a.filter(x=>x!==focus),i=directional(focus.getBoundingClientRect(),candidates.map(x=>x.getBoundingClientRect()),dir);
    if(i>=0){mark(candidates[i]);focusIndex=a.indexOf(focus)}
  }
  function changeValue(dir){
    if(!edit)return;
    const el=edit.el,d=dir==='left'||dir==='up'?-1:1;
    if(el.tagName==='SELECT'){
      let i=el.selectedIndex+d;
      while(i>=0&&i<el.options.length&&el.options[i].disabled)i+=d;
      if(i>=0&&i<el.options.length)el.selectedIndex=i;
    }else{
      const step=Number(el.step)||1,min=el.min===''?-Infinity:Number(el.min),max=el.max===''?Infinity:Number(el.max);
      el.value=String(Math.max(min,Math.min(max,Math.round((Number(el.value)+d*step)*1e6)/1e6)));
    }
    hint();
  }
  function endEdit(commit){
    if(!edit)return false;
    const {el,original}=edit;edit=null;el.classList.remove('bb-tv-edit');
    if(!commit)el.value=original;
    else if(el.value!==original){el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}
    refresh();return true
  }
  function activate(){
    update();if(edit){endEdit(true);return}
    if(typing){endText();return}
    if(!focus)return;
    if(adjustable(focus)){edit={el:focus,original:focus.value};focus.classList.add('bb-tv-edit');hint();return}
    if(textInput(focus)){
      typing=focus;typing.focus();try{bridge?.setTextEditing(true);bridge?.showKeyboard()}catch(e){}hint();return
    }
    focus.click?.();refresh()
  }
  function arm(){
    if(screen()!=='keywiz')return false;
    armed=!armed;refresh();return true
  }
  function goBack(inNative=false){
    if(edit)return endEdit(false);
    if(typing){endText();return true}
    const s=state();
    if(armed){armed=false;refresh();return true}
    if(s.versus?.capture&&host.cancelVersusCapture()){refresh();return true}
    if(s.screen==='pause'){host.resume();refresh();return true}
    if(s.screen==='cal'&&!calNav&&s.calCapture){calNav=true;refresh();return true}
    if(inNative)return false; // physical Android Back then runs the existing navigation and exit logic
    host.back();refresh();return true
  }
  function wantsKeys(s){
    return s.screen==='hud'||s.screen==='keywiz'&&armed||s.screen==='cal'&&s.calCapture&&!calNav;
  }
  function native(kind,device,button,down,repeat,timestamp){
    const s=state(),t=perf(timestamp),id=kind+':'+device+':'+button;
    const isPad=kind==='pad',code=isPad?padCode(button):KEYS[button];
    if(!down){
      held.delete(id);
      // A release may arrive after pause or menu transition, and must not stick.
      if(s.versus?.active)host.versusInput(kind,device,button,false,t,code);
      else if(code)host.key(code,false,t,isPad?buttonLabel(button):code);
      return
    }
    const duplicate=held.has(id);held.add(id);
    if(typing){if(isPad&&button===1&&!repeat&&!duplicate)endText();return}
    if(button===9||button===16){
      if(repeat||duplicate)return;
      if(armed){armed=false;refresh();return}
      if(s.versus?.capture){host.cancelVersusCapture();refresh();return}
      if(s.screen==='cal'&&!s.versus?.active){calNav=!calNav;refresh();return}
      if(s.screen==='hud'||s.versus?.phase==='running'){host.pause();return}
      if(s.screen==='pause'){host.resume();return}
      if(s.versus?.phase==='paused'){host.back();return}
      if(s.screen==='keywiz'){arm();return}
      return
    }
    if(s.versus?.active&&(s.versus.phase==='running'||s.versus.capture&&(s.versus.capture==='gamepad'&&isPad||s.versus.capture==='keyboard'&&!isPad))){
      if(!repeat&&!duplicate)host.versusInput(kind,device,button,true,t,code);return
    }
    if(!s.versus?.active&&wantsKeys(s)){
      if(!repeat&&!duplicate&&code){host.key(code,true,t,isPad?buttonLabel(button):code);if(s.screen!=='hud')refresh()}
      else if(!repeat&&!duplicate&&button===0&&s.screen==='hud')host.pause();
      return
    }
    if(DIR[button]){if(edit)changeValue(DIR[button]);else move(DIR[button]);return}
    if(repeat||duplicate)return;
    if(button===0){
      // Dispatch a native Enter into WebView so file picker/audio activation occurs in a trusted key event.
      if(bridge?.activateFocused){
        try{
          if(activationPending)return;
          activationPending=1;bridge.activateFocused();
          // Some older WebViews consume synthetic Enter. Keep the menu usable if that happens.
          setTimeout(()=>{if(activationPending){activationPending=0;activationFallbackAt=performance.now();activate()}},180);
          return;
        }catch(e){activationPending=0}
      }
      activate();return
    }
    if(button===1&&isPad)goBack()
  }
  function dom(e,down){
    const s=state();
    if(typing){
      if(down&&!e.repeat&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation?.();endText();return true}
      return false
    }
    if(s.versus?.active&&s.versus.phase==='running'||!s.versus?.active&&s.screen==='hud')return false;
    if(s.versus?.capture==='keyboard'||!s.versus?.active&&wantsKeys(s)){
      if(down&&e.key==='Escape'&&(armed||s.versus?.capture||s.screen==='cal')){e.preventDefault();e.stopImmediatePropagation?.();goBack();return true}
      // Reserved remote Start still lets the player leave binding capture.
      return false
    }
    if(!down)return false;
    if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return false;
    const key=e.key&&e.key!=='Unidentified'?e.key:e.code||({13:'Enter',27:'Escape',32:' ',37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown'})[e.keyCode];
    const dir=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'})[key];
    if(dir){e.preventDefault();e.stopImmediatePropagation?.();if(edit)changeValue(dir);else move(dir);return true}
    if(key==='Enter'||key===' '||key==='Space'){
      e.preventDefault();e.stopImmediatePropagation?.();
      if(key==='Enter'){const delayed=!activationPending&&performance.now()-activationFallbackAt<450;activationPending=0;if(delayed)return true}
      if(!e.repeat)activate();return true
    }
    if(key==='Escape'){
      e.preventDefault();e.stopImmediatePropagation?.();if(!e.repeat)goBack();return true
    }
    if(s.screen==='keywiz')return true; // TV mapping is explicitly armed, unlike the usual keyboard wizard.
    return false
  }
  const screens=[...document.querySelectorAll('.scr')];
  if(typeof MutationObserver==='function'){
    const top=new MutationObserver(refresh);
    screens.forEach(root=>top.observe(root,{attributes:true,attributeFilter:['class']}));
    const v=document.getElementById('bbVersusRoot');if(v)top.observe(v,{subtree:true,attributes:true,attributeFilter:['hidden']});
  }
  document.addEventListener('focusin',e=>{if(scope?.contains(e.target)&&visible(e.target)&&!typing){focus?.classList.remove('bb-tv-focus');focus=e.target;focus.classList.add('bb-tv-focus')}});
  document.addEventListener('focusout',e=>{if(typing===e.target)endText()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){held.clear();if(typing)endText();if(edit)endEdit(false)}else{syncClock();refresh()}});
  window.addEventListener('resize',refresh);
  window.__bbTvNative=native;
  // Browser TV mode uses Web Gamepad where the TV browser actually implements it.
  // Native Android is event-driven instead, so there is no double triggering.
  function pollWeb(){
    const now=performance.now(),seen=new Set();
    if(!document.hidden)for(const g of controllers()){
      if(!g)continue;
      g.buttons.forEach((b,button)=>{
        const id=g.index+':'+button,old=webHeld.get(id),down=!!b.pressed;seen.add(id);
        if(down&&!old){webHeld.set(id,{next:now+420});native('pad',g.index,button,true,false,now)}
        else if(!down&&old){webHeld.delete(id);native('pad',g.index,button,false,false,now)}
        else if(down&&DIR[button]&&now>=old.next){old.next=now+120;native('pad',g.index,button,true,true,now)}
      });
    }
    for(const id of webHeld.keys())if(!seen.has(id)){const [g,b]=id.split(':').map(Number);webHeld.delete(id);native('pad',g,b,false,false,now)}
    requestAnimationFrame(pollWeb)
  }
  if(!bridge)requestAnimationFrame(pollWeb);
  refresh();
  return {refresh,dom,back:()=>goBack(true),arm,isArmed:()=>armed};
}
window.BBTVUI={enabled,mode,setMode,detectWebTv,controllers,resolution,directional,padCode,isPadCode,buttonLabel,starterKeys,create};
})();
