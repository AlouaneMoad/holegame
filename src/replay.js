// Record transforms rather than video during play. Keep a three-second window
// plus the highest-ranked moment. No second physics run, XP awards or input.
let film=null,highlight=null,screening=null;
const SHOT_LENGTH=3,SHOT_HZ=24,POSE_SIZE=10;
function registerFilmObject(mesh){
  if(!film||!mesh||film.nodes.includes(mesh))return;
  film.nodes.push(mesh);
}
function startFilm(carry=false){
  if(!carry)highlight=null;
  film={root:levelRoot,nodes:[],frames:[],time:0,next:0,rank:-1,
    backdrop:scene.background,sky:cityNight.value,markers,crowd:crowdGroup,trail:chaos?.ribbon,
    instanced:humanParts?Object.values(humanParts).filter(m=>m?.isInstancedMesh):[],pending:0,title:curCfg.name};
  for(const o of objects)registerFilmObject(o.group);
  for(const r of rivals)registerFilmObject(r.wellMesh);
  for(const s of spinners)registerFilmObject(s.mesh);
  registerFilmObject(well);
  if(chaos){
    for(const block of levelInfo.blocksArr)registerFilmObject(block.slab);
    const rig=chaos.rig;
    for(const node of [rig.root,rig.body,...rig.joints,...rig.fins,chaos.aura])registerFilmObject(node);
  }
  sampleFilm(0,true);
}
function markMoment(rank,title){
  if(!film)return;
  film.pending=Math.max(film.pending,rank);
  if(rank<=(highlight?.rank||0)||rank<=film.rank)return;
  film.rank=rank;film.title=title;
  film.stop=Math.max(SHOT_LENGTH,film.time+1.07);
}
function capturePose(source){
  const data=new Float32Array(POSE_SIZE*source.nodes.length);
  for(let i=0;i<source.nodes.length;i++){
    const m=source.nodes[i],j=i*POSE_SIZE;
    m.position.toArray(data,j);
    data[j+3]=m.rotation.x;data[j+4]=m.rotation.y;data[j+5]=m.rotation.z;
    m.scale.toArray(data,j+6);data[j+9]=+m.visible;
  }
  const ribbon=source.trail?.geometry;
  return {data,stamp:source.time,field:field.value.clone(),pulse:wellMat.uniforms.pulse.value,
    hue:chaos?.power,clock:lightClock.value,angle:yaw,height:worldHeight,
    ribbon:ribbon?.attributes.position.array.slice(0,(ribbon.drawRange.count/6+1)*6),
    humans:source.instanced.map(m=>m.instanceMatrix.array.slice()),
    impact:source.pending};
}
function sampleFilm(dt,force=false){
  if(!film||film.root!==levelRoot)return;
  const f=film;
  f.time+=dt;
  if(!force&&f.time<f.next)return;
  f.next=Math.max(f.time,f.next+1/SHOT_HZ);
  const pose=capturePose(f);f.pending=0;
  f.frames.push(pose);
  while(f.frames.length>2&&f.frames[1].stamp<f.time-SHOT_LENGTH)f.frames.shift();
  if(f.stop&&f.time>=f.stop)preserveShot();
}
function preserveShot(){
  const f=film;
  if(f&&f.frames.length>1&&(!highlight||f.rank>highlight.rank)){
    highlight={...f,frames:f.frames.slice(),nodes:f.nodes.slice()};
  }
  if(f)f.stop=0;
}
function archiveDistrict(){
  // CPU geometry remains available after clearLevel releases GPU allocations.
  // Only the best district's reference survives.
  preserveShot();film=null;
}
function finishFilm(){
  sampleFilm(0,true);
  preserveShot();
  if(highlight&&highlight.root===levelRoot){
    // Fractures created after this shot must stay hidden in earlier frames.
    highlight.nodes=film.nodes.slice();
  }
}
function discardFilm(){
  if(screening)stopReplay(false);
  if(highlight&&highlight.root!==levelRoot){
    highlight.root.removeFromParent();
    highlight.root.traverse(m=>{
      if(m.geometry&&m.geometry!==well.geometry)m.geometry.dispose();
      if(m.material&&m.material!==cityMaterial&&m.material!==wellMat)m.material.dispose();
      if(m.isInstancedMesh)m.dispose();
    });
  }
  highlight=null;film=null;
}
function applyPose(f,a,b,t){
  for(let i=0;i<f.nodes.length;i++){
    const node=f.nodes[i],j=i*POSE_SIZE;
    if(!a.data[j+9]){node.visible=false;continue}
    node.visible=true;
    const v=k=>lerp(a.data[j+k],b.data[j+k]??a.data[j+k],t);
    node.position.set(v(0),v(1),v(2));node.rotation.set(v(3),v(4),v(5));node.scale.set(v(6),v(7),v(8));
  }
  for(let i=0;i<f.instanced.length;i++){
    const m=f.instanced[i];
    m.instanceMatrix.array.set(a.humans[i]);m.instanceMatrix.needsUpdate=true;
  }
  if(f.trail){
    const g=f.trail.geometry;
    g.attributes.position.array.set(a.ribbon);g.attributes.position.needsUpdate=true;
    g.setDrawRange(0,Math.max(0,a.ribbon.length-6));
  }
  field.value.lerpVectors(a.field,b.field,t);lightClock.value=lerp(a.clock,b.clock,t);
  wellMat.uniforms.pulse.value=lerp(a.pulse,b.pulse,t);
  wellMat.uniforms.pull.value=field.value.w;
  if(a.hue)setHoleUniforms(wellMat.uniforms,rivalColors(mutations[a.hue].color,1.25));else applyHoleSkin(save.skin);
}
function recordFormat(){
  if(!window.MediaRecorder?.isTypeSupported||!HTMLCanvasElement.prototype.captureStream)return;
  return ['video/webm;codecs=vp8','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
}
// Some browsers stall between the first few encoded frames while initializing
// video capture. Warm the encoder once during playback with a blank, silent
// canvas. No gameplay or audio enters a recorder until the player chooses Save.
let encoderReady;
function prepareEncoder(mimeType){
  if(encoderReady)return;
  encoderReady=new Promise(resolve=>{
    let stream,rec,timer;
    const done=()=>{
      clearTimeout(timer);
      if(rec?.state==='recording')rec.stop();
      stream?.getTracks().forEach(t=>t.stop());
      resolve();
    };
    try{
      const blank=document.createElement('canvas');
      blank.width=32;blank.height=18;
      stream=blank.captureStream(1);
      rec=new MediaRecorder(stream,{mimeType});
      rec.onerror=done;
      rec.start();
      blank.getContext('2d').fillRect(0,0,32,18);
      timer=setTimeout(done,2300);
    }catch(e){done()}
  });
}
function openReplay(back){
  if(!highlight||screening)return;
  const f=highlight;
  const restore=capturePose(film);
  const hidden=[markers,shards,chaos?.beacon,chaos?.threat?.visual,...shockwaves.map(s=>s.mesh)].filter(Boolean);
  const visible=hidden.map(m=>m.visible);
  const actions=[choice('playFilm','replay','Play again',restartFilm)];
  const format=recordFormat();
  if(format){
    prepareEncoder(format);
    actions.push(choice('saveFilm','download','Save clip',exportFilm));
  }
  actions.push(choice('exitFilm','arrow','Results',()=>stopReplay()));
  panel('replay','Highlight',`<p>${f.title}</p><div class="playhead"><i id="playhead"></i></div><div id="movieNote" role="status"></div>`,actions,()=>stopReplay());
  const start=f.frames[0].stamp,end=f.frames.at(-1).stamp;
  screening={restore,hidden,visible,back,background:scene.background,sky:cityNight.value,
    start,end,span:Math.max(.001,end-start),running:true,play:0,i:0,prev:0,recorder:null};
  if(f.root!==levelRoot){levelRoot.visible=false;scene.add(f.root)}
  scene.background=f.backdrop;cityNight.value=f.sky;
  f.markers.visible=false;hidden.forEach(g=>g.visible=false);
  if(f.crowd&&!f.crowd.parent)f.root.add(f.crowd);
  restartFilm();
}
function restartFilm(){
  const s=screening;if(!s||s.recorder)return;
  s.play=0;s.running=true;s.prev=0;s.i=0;s.lastImpact=-1;
  $('movieNote').textContent='';needsRepaint=true;
}
function playFilm(now){
  const s=screening,f=highlight;
  if(!s||!f||(!s.running&&!needsRepaint))return;
  needsRepaint=false;
  const elapsedFrame=s.prev?Math.max(0,(now-s.prev)/1000):0;s.prev=now;
  s.play=Math.min(1,s.play+Math.min(.14,elapsedFrame)/SHOT_LENGTH);
  // A gentle slow-down over the impact, followed by a return to real speed.
  const t=s.play,u=t+Math.sin(t*TAU)*.054;
  const stamp=s.start+s.span*u;
  while(s.i<f.frames.length-2&&f.frames[s.i+1].stamp<stamp)s.i++;
  const a=f.frames[s.i],b=f.frames[s.i+1],q=clamp((stamp-a.stamp)/(b.stamp-a.stamp||1),0,1);
  applyPose(f,a,b,q);
  // A slow device may advance several samples in one frame. Keep the strongest hit.
  if(s.i!==s.lastImpact){
    let impact=0;
    while(s.lastImpact<s.i)impact=Math.max(impact,f.frames[++s.lastImpact].impact);
    if(impact>=1400)playDropSound();
    else if(impact>0)tone(196+Math.min(410,impact),.13,'sine',.11,0,159);
  }
  const pos=field.value,angle=a.angle+(save.reduced?0:(t-.5)*.69),pitch=save.reduced?.8:.69-.08*Math.sin(t*Math.PI);
  camera.aspect=viewW/viewH;
  camera.fov=36;
  const h=Math.max(8.5,a.height*.83)*(save.reduced?1:1-.095*Math.sin(Math.PI*t)),d=h*.5/Math.tan(Math.PI/10);
  const dirX=Math.sin(angle),dirZ=Math.cos(angle);
  camera.position.set(pos.x+d*Math.cos(pitch)*dirX,.42+d*Math.sin(pitch),pos.y+d*Math.cos(pitch)*dirZ);
  camera.lookAt(pos.x,.51,pos.y);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  cutRay.value.set(dirX,dirZ).multiplyScalar(1/Math.tan(pitch));
  scene.fog.near=d*1.28;scene.fog.far=d*4;
  renderScene();
  $('playhead').style.transform='scaleX('+t+')';
  if(s.recorder){
    const ctx=s.ctx;
    ctx.drawImage(canvas,0,0,ctx.canvas.width,ctx.canvas.height);
    ctx.save();ctx.font='800 '+Math.round(ctx.canvas.height*.036)+'px Race';ctx.textBaseline='bottom';
    ctx.shadowColor='#170b27';ctx.shadowBlur=5;ctx.shadowOffsetY=2;ctx.fillStyle='#ffdc4d';
    ctx.fillText('HOLE CITY   /   '+f.title.toUpperCase(),ctx.canvas.width*.04,ctx.canvas.height*.955,ctx.canvas.width*.86);
    ctx.restore();
  }
  if(s.play>=1){
    s.running=false;
    if(s.recorder?.state==='recording')s.recorder.stop();
  }
}
function stopReplay(returnToPanel=true){
  const s=screening;if(!s)return;
  screening=null;
  if(s.recorder?.state==='recording')s.recorder.stop();
  if(highlight.root!==levelRoot){highlight.root.removeFromParent();levelRoot.visible=true}
  scene.background=s.background;cityNight.value=s.sky;
  applyPose(film,s.restore,s.restore,0);
  s.hidden.forEach((node,i)=>node.visible=s.visible[i]);
  if(returnToPanel){
    updateGameCamera(0,true);renderScene();s.back();
  }
}
async function exportFilm(){
  const s=screening,mimeType=recordFormat();
  if(!s||s.recorder||s.preparing||!mimeType)return;
  s.preparing=true;
  $('saveFilm').disabled=$('playFilm').disabled=true;
  $('exitFilm').querySelector('span').textContent='Cancel';
  $('movieNote').textContent='Preparing clip…';
  focusOption(options.length-1,false,device!=='touch');
  await encoderReady;
  if(screening!==s)return;
  s.preparing=false;
  const out=document.createElement('canvas'),limit=Math.min(1,1280/Math.max(canvas.width,canvas.height));
  out.width=Math.max(2,2*Math.floor(canvas.width*limit/2));out.height=Math.max(2,2*Math.floor(canvas.height*limit/2));
  const chunks=[];
  let stream,tap,finished=false;
  const finish=()=>{
    if(finished)return;
    finished=true;
    if(tap)master.disconnect(tap);
    stream?.getTracks().forEach(track=>track.stop());
    s.recorder=null;
    if(s===screening){
      $('saveFilm').disabled=$('playFilm').disabled=false;
      $('exitFilm').querySelector('span').textContent='Results';
      $('movieNote').textContent='';
      focusOption(1,false,device!=='touch');
    }
  };
  const failed=()=>{
    finish();
    if(screening===s)notify('Video capture unavailable. You can still replay the highlight.');
  };
  try{
    s.ctx=out.getContext('2d',{alpha:false});
    stream=out.captureStream(30);
    if(actx&&!save.muted){
      tap=actx.createMediaStreamDestination();master.connect(tap);
      stream.addTrack(tap.stream.getAudioTracks()[0]);
    }
    restartFilm();
    const rec=s.recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:4800000});
    rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
    rec.onerror=failed;
    rec.onstop=()=>{
      if(finished)return;
      if(screening!==s){finish();return}
      if(!chunks.length||s.play<1){failed();return}
      finish();
      const url=URL.createObjectURL(new Blob(chunks,{type:mimeType}));
      const link=document.createElement('a');
      link.href=url;link.download='Hole-City-'+Date.now()+(mimeType.startsWith('video/mp4')?'.mp4':'.webm');
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      $('movieNote').textContent='Clip ready · check downloads';
    };
    rec.start();$('movieNote').textContent='Recording…';
  }catch(e){failed()}
}
