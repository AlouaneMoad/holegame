const keys=new Set(),joy={id:null,x:0,y:0,ox:0,oy:0};
let activePad=null,padPrevious=[],heldDir='',repeatAt=0;
function setDevice(next){
  if(device===next)return;
  device=next;updatePrompts();
}
const orbit={id:null,button:0,lastX:0,lastY:0,moved:0};
function releasePointer(e){
  if(orbit.id!==null&&(!e||e.pointerId===orbit.id)){
    const id=orbit.id,wasClick=orbit.button===2&&orbit.moved<6;
    orbit.id=null;
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    // A right click without dragging still fires Gravity Pulse in 3D.
    if(wasClick&&e&&state==='playing')gravityPulse();
  }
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
  if(state==='lost'||state==='report'){sfx.click();restart();return}
  if(state==='won')return;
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
    if(!navDirections[k]&&!['Escape','KeyP','KeyF','KeyM','KeyR','KeyQ','KeyE','KeyV','Enter','NumpadEnter','Space','Backspace'].includes(k))return;
    setDevice('keyboard');
    if((k==='Enter'||k==='NumpadEnter'||k==='Space')&&e.target?.matches?.('button:focus-visible')&&state!=='playing'){
      if(e.repeat)e.preventDefault();
      return;
    }
    e.preventDefault();
    if(!e.repeat)unlockAudio();
    // Buffer a confirm pressed during the short finish beat so it fires the result action.
    if(state==='closing'){
      if(!e.repeat&&(k==='Enter'||k==='NumpadEnter'||k==='Space'))queuedConfirm=true;
      return;
    }
    if(k==='KeyV'&&!e.repeat){toggleViewMode();return}
    if(k==='KeyF'&&!e.repeat){fullscreen();return}
    if(k==='KeyM'&&!e.repeat){setMute(!save.muted);if(state==='settings')settings(settingsFrom,index);return}
    if(k==='KeyR'&&!e.repeat){
      if(['playing','paused','lost','report','won'].includes(state)){sfx.click();restart();}
      return;
    }
    if(k==='Escape'||k==='Backspace'||k==='KeyP'){
      if(!e.repeat&&(k!=='KeyP'||['playing','paused'].includes(state)))cancel();
      return;
    }
    if(state==='playing'){
      if(k==='Space'&&!e.repeat)gravityPulse();
      if(navDirections[k]||k==='KeyQ'||k==='KeyE')keys.add(k);
    }else if(navDirections[k]){
      if(!e.repeat||!['KeyW','KeyA','KeyS','KeyD'].includes(k))menuMove(navDirections[k]);
    }else if(!e.repeat)confirmOption();
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{resetInput();pauseGame()});
  addEventListener('focus',()=>resumeAudio());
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
    if(state!=='playing'||joy.id!==null||orbit.id!==null)return;
    // 3D Orbit: mouse drags orbit the camera (left or right button). A right click
    // without dragging still fires Gravity Pulse on release.
    if(viewMode==='3d'&&e.pointerType==='mouse'&&(e.button===0||e.button===2)){
      unlockAudio();e.preventDefault();
      orbit.id=e.pointerId;orbit.button=e.button;orbit.lastX=e.clientX;orbit.lastY=e.clientY;orbit.moved=0;
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    if(e.button===2){gravityPulse();return}
    if(e.button!==0)return;
    unlockAudio();e.preventDefault();
    joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;
    canvas.setPointerCapture(e.pointerId);
    const el=$('joystick');el.style.left=joy.ox+'px';el.style.top=joy.oy+'px';
    el.firstElementChild.style.transform='none';el.hidden=false;
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId===orbit.id){
      const dx=e.clientX-orbit.lastX,dy=e.clientY-orbit.lastY;
      orbit.lastX=e.clientX;orbit.lastY=e.clientY;
      orbit.moved+=Math.abs(dx)+Math.abs(dy);
      if(viewMode==='3d')orbitCamera(dx,dy);
      return;
    }
    if(e.pointerId!==joy.id)return;
    const x=e.clientX-joy.ox,y=e.clientY-joy.oy,mag=Math.hypot(x,y);
    const R=clamp(Math.min(innerWidth,innerHeight)*.1,48,84),dead=6;
    const eff=Math.max(0,mag-dead)/R;
    if(mag<.001||eff<=0){joy.x=joy.y=0;}
    else{const m=Math.min(1,eff);joy.x=x/mag*m;joy.y=y/mag*m;}
    $('joystick').firstElementChild.style.transform=`translate(${joy.x*R*.7}px,${joy.y*R*.7}px)`;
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
let padX=0,padY=0,padYaw=0;
function pollPad(now){
  padX=padY=padYaw=0;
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
  const rx=p.axes[2]||0;
  padYaw=Math.abs(rx)>.22?clamp((Math.abs(rx)-.22)/.6,-1,1)*Math.sign(rx):0;
  // In 3D Orbit the bumpers also turn the camera.
  if(state==='playing'&&viewMode==='3d'&&!padYaw){
    if(pressed(4))padYaw=1;else if(pressed(5))padYaw=-1;
  }
  const x=Math.abs(padX),y=Math.abs(padY);
  const dir=Math.max(x,y)<.51?'':x>y?(padX>0?'right':'left'):(padY>0?'down':'up');
  const anyPress=buttons.some((b,i)=>b&&!padPrevious[i]);
  if(dir||anyPress){setDevice('pad');unlockAudio();}
  if(state==='closing'){
    if(pressed(0)||pressed(9))queuedConfirm=true;
  }else if(pressed(9)){
    if(state==='playing')pauseGame();
    else if(state==='paused')resumeGame();
    else if(['home','won','lost','report'].includes(state))confirmOption();
  }else if(pressed(1))cancel();
  else if(pressed(3)&&['paused','lost','report'].includes(state)){restart();}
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
