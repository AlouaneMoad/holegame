const keys=new Set(),joy={id:null,x:0,y:0,ox:0,oy:0};
let activePad=null,padPrevious=[],heldDir='',repeatAt=0;
function setDevice(next){
  if(device===next)return;
  device=next;updatePrompts();
}
function releasePointer(e){
  if(joy.id===null||(e&&e.pointerId!==joy.id))return;
  const id=joy.id;joy.id=null;joy.x=joy.y=0;
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  $('joystick').hidden=true;
}
function resetInput(){
  releasePointer();keys.clear();input.x=input.y=0;
}
function menuMove(dir){
  if(!menuStates.includes(state))return;
  const v=dir==='up'?-1:dir==='down'?1:0;
  const h=dir==='left'?-1:dir==='right'?1:0;
  if(state==='levels'){
    const wc=WORLD_LEVELS.length,count=WORLD_LEVELS[world].length;
    if(v)selectWorld((world+v+wc)%wc,'worlds');
    else if(h){
      if(mapZone==='worlds')mapZone='stages';
      else if(h===-1&&stage===0)mapZone='worlds';
      else stage=clamp(stage+h,0,count-1);
      focusMap();
    }
    tone(468,.047,'sine',.072,0,325);
    return;
  }
  if(v)focusOption(index+v,true,true);
  if(h&&['settings','rivalSetup'].includes(state)&&options[index]?.value)options[index].run(h);
}
function confirmOption(){
  unlockAudio();
  if(state==='levels')acceptStage();
  else if(menuStates.includes(state))options[index]?.run(1);
}
function cancel(){
  if(state==='playing'){pauseGame();return}
  if(backAction){sfx.click();backAction()}
}
const navDirections={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
function bindUI(){
  $('pauseBtn').onclick=pauseGame;$('pulseBtn').onclick=gravityPulse;
  $('homeSound').onclick=()=>{unlockAudio();setMute(!save.muted);sfx.click()};
  $('fullBtn').onclick=fullscreen;
  document.addEventListener('fullscreenchange',()=>{
    updateFullscreen();
    if(state==='settings')settings(settingsFrom,index);
  });
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.code;
    if(k==='Tab'){setDevice('keyboard');return}
    if(!navDirections[k]&&!['Escape','KeyP','KeyF','KeyM','Enter','NumpadEnter','Space','Backspace'].includes(k))return;
    setDevice('keyboard');
    if((k==='Enter'||k==='NumpadEnter'||k==='Space')&&e.target?.matches?.('button:focus-visible')&&state!=='playing'){
      if(e.repeat)e.preventDefault();
      return;
    }
    e.preventDefault();
    if(!e.repeat)unlockAudio();
    if(k==='KeyF'&&!e.repeat){fullscreen();return}
    if(k==='KeyM'&&!e.repeat){setMute(!save.muted);if(state==='settings')settings(settingsFrom,index);return}
    if(k==='Escape'||k==='Backspace'||k==='KeyP'){
      if(!e.repeat&&(k!=='KeyP'||['playing','paused'].includes(state)))cancel();
      return;
    }
    if(state==='playing'){
      if(k==='Space'&&!e.repeat)gravityPulse();
      if(navDirections[k])keys.add(k);
    }else if(navDirections[k]){
      if(!e.repeat||!['KeyW','KeyA','KeyS','KeyD'].includes(k))menuMove(navDirections[k]);
    }else if(!e.repeat)confirmOption();
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{resetInput();pauseGame()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      resetInput();pauseGame();
      if(actx?.state==='running')actx.suspend().catch(()=>{});
    }else resumeAudio();
    lastT=0;
  });
  window.addEventListener('pointerdown',e=>setDevice(e.pointerType==='touch'?'touch':'keyboard'),true);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(state!=='playing'||joy.id!==null)return;
    if(e.button===2){gravityPulse();return}
    if(e.button!==0)return;
    unlockAudio();e.preventDefault();
    joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;
    canvas.setPointerCapture(e.pointerId);
    const el=$('joystick');el.style.left=joy.ox+'px';el.style.top=joy.oy+'px';
    el.firstElementChild.style.transform='none';el.hidden=false;
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==joy.id)return;
    const x=e.clientX-joy.ox,y=e.clientY-joy.oy,d=Math.max(40,Math.hypot(x,y));
    joy.x=x/d;joy.y=y/d;
    $('joystick').firstElementChild.style.transform=`translate(${joy.x*38}px,${joy.y*38}px)`;
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,releasePointer);
  addEventListener('gamepaddisconnected',e=>{
    if(activePad?.index===e.gamepad.index)detachPad();
  });
  const rng=mulberry32(3993);
  for(let j=0;j<34;j++){
    const el=document.createElement('i');
    const life=5+6*rng();
    el.style.cssText=`--life:${life}s;animation-delay:-${rng()*life}s;left:${rng()*96}%;width:${1+2*rng()}px;height:${2+3*rng()}px`;
    $('embers').append(el);
  }
}
function detachPad(){
  activePad=null;padPrevious=[];heldDir='';
  if(device==='pad'){
    setDevice(isTouch?'touch':'keyboard');pauseGame();notify('Controller disconnected');
  }
}
function axes(p){
  let x=p.axes[0]||0,y=p.axes[1]||0;
  const dx=+!!p.buttons[15]?.pressed-+!!p.buttons[14]?.pressed;
  const dy=+!!p.buttons[13]?.pressed-+!!p.buttons[12]?.pressed;
  if(dx||dy){x=dx;y=dy}
  const d=Math.hypot(x,y);
  if(d<.18)return [0,0];
  const mag=Math.min(1,(d-.18)/.79)/d;
  return [x*mag,y*mag];
}
let padX=0,padY=0;
function pollPad(now){
  padX=padY=0;
  if(!navigator.getGamepads||document.hidden||!document.hasFocus())return;
  let pads;
  try{pads=navigator.getGamepads()}catch(e){return}
  const p=(activePad&&pads[activePad.index])||Array.from(pads).find(p=>p?.connected);
  if(!p){if(activePad)detachPad();return}
  if(!activePad||activePad.index!==p.index){
    padStyle=/dualshock|dualsense|playstation|054c|wireless controller/i.test(p.id)?'ps':'standard';
    padPrevious=[];setDevice('pad');updatePrompts();
  }
  activePad=p;
  const buttons=p.buttons.map(b=>b.pressed);
  const pressed=i=>buttons[i]&&!padPrevious[i];
  [padX,padY]=axes(p);
  const x=Math.abs(padX),y=Math.abs(padY);
  const dir=Math.max(x,y)<.51?'':x>y?(padX>0?'right':'left'):(padY>0?'down':'up');
  if(dir||buttons.some((b,i)=>b&&!padPrevious[i]))setDevice('pad');
  if(pressed(9)){if(state==='playing')pauseGame();else if(state==='paused')resumeGame();else if(state==='home')confirmOption()}
  else if(pressed(1))cancel();
  else if(pressed(0)||pressed(7)&&state==='playing'){
    if(state==='playing')gravityPulse();else confirmOption();
  }else if(state==='levels'&&(pressed(4)||pressed(5))){
    selectWorld((world+(pressed(4)?-1:1)+WORLD_LEVELS.length)%WORLD_LEVELS.length,'stages');
  }else if(dir&&(dir!==heldDir||now>=repeatAt)&&menuStates.includes(state)){
    menuMove(dir);repeatAt=now+(dir!==heldDir?355:145);
  }
  if(state==='playing'&&dir)repeatAt=now+340;
  heldDir=dir;padPrevious=buttons;
}
function pollInput(){
  let x=+(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft'));
  let y=+(keys.has('KeyS')||keys.has('ArrowDown'))-+(keys.has('KeyW')||keys.has('ArrowUp'));
  if(joy.id!==null){x=joy.x;y=joy.y}
  else if(!x&&!y){x=padX;y=padY}
  const mag=Math.min(1,Math.hypot(x,y));
  y/=SP;
  const scale=mag/(Math.hypot(x,y)||1);
  input.x=(x*CY+y*SY)*scale;
  input.y=(-x*SY+y*CY)*scale;
}
