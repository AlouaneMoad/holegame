// The collection stores catalogue keys and counts, never meshes or arbitrary HTML.
function loadCollection(s,d){
  const bounded=v=>clamp(Math.floor(Number(v)||0),0,9999999);
  const rec=d.chaos||{},town=d.haven||{};
  for(let i=0;i<WORLD_COUNT;i++){
    if(rec.gold?.[i]===true&&bounded(rec.wins?.[i]))s.chaos.gold[i]=true;
    for(const key of ['wins','best','times']){
      const n=Number(rec[key]?.[i]);
      if(Number.isFinite(n)&&n>0)s.chaos[key][i]=key==='times'?Math.min(n,999):bounded(n);
    }
  }
  if(Number.isInteger(rec.selected))s.chaos.selected=clamp(rec.selected,0,WORLD_COUNT-1);
  if(Number.isInteger(rec.trophy)&&s.chaos.wins[rec.trophy])s.chaos.trophy=rec.trophy;
  else if(Object.keys(s.chaos.wins).length)s.chaos.trophy=Number(Object.keys(s.chaos.wins)[0]);
  // Preserve collection order so the featured landmark stays selected after a reload.
  for(const [type,count] of Object.entries(town.places||{})){
    if(Object.hasOwn(BUILDINGS,type)&&bounded(count))s.haven.places[type]=bounded(count);
  }
  s.haven.people=bounded(town.people);
  if(Number.isInteger(town.theme))s.haven.theme=clamp(town.theme,0,WORLD_COUNT-1);
  s.haven.layout=bounded(town.layout)%3;
  s.haven.focus=bounded(town.focus);
}
function registerBite(o){
  if(o.kind==='building'){
    const slots=save.haven.places;
    slots[o.type]=Math.min(9999999,(slots[o.type]||0)+1);
  }
  if(chaos)onChaosBite(o);
  scoreBite(o);
  markMoment((o.kind==='building'?100:0)+o.r*62+Math.min(streak,30)*7+(o.type==='taxi'?90:0),
    o.name+' · '+streak+' chain');
}

let showcase=null,artPointer=null,stageT=0,lastStage=0;
function disposeShowcase(){
  if(!showcase)return;
  const materials=new Set();
  showcase.scene.traverse(g=>{
    if(g.geometry)g.geometry.dispose();
    if(g.material&&g.material!==cityMaterial)materials.add(g.material);
  });
  for(const m of materials)m.dispose();
  showcase=null;artPointer=null;
}
function makeShowcase(kind){
  disposeShowcase();
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.15,135);
  const addLight=(color,strength,x,y,z)=>{
    const l=new THREE.DirectionalLight(color,strength);l.position.set(x,y,z);sc.add(l);
  };
  sc.add(new THREE.HemisphereLight('#fff4ec','#c090ff',1.65));
  addLight('#ffdfa7',2.75,-5,7,4);
  addLight('#42d7ff',3.4,4,3,-4);
  addLight('#ff7e52',3.3,-4,1,-4);
  addLight('#b278ff',1.6,0,-4,2);
  showcase={kind,scene:sc,cam,turn:0,tilt:0,zoom:1,walkers:[],dirty:true};
  return showcase;
}
function stageBoss(w){
  if(showcase?.kind==='boss'&&showcase.rig.def.world===w){showcase.dirty=true;return}
  const art=makeShowcase('boss');
  const rig=art.rig=makeBoss(BOSS_BOOK[w]);
  art.scene.add(rig.root);
  const rng=mulberry32(w+711);
  const shards=new Builder();
  for(let i=0;i<38;i++){
    const theta=i*2.4,r=2.32+.75*rng(),s=.06+rng()*.19;
    const col=M(i%3?'metal':'glow',i%3?'#463254':i%2?'#f2944d':'#c78aff');
    shards.box(col,r*Math.cos(theta),.66*r*Math.sin(theta)-.32,.19-rng()*2,s,s*.62,s*.33,theta,theta*2,theta*.5);
  }
  art.fragments=shards.build({cast:false});
  art.fragments.children[0].material=rig.suit;
  art.scene.add(art.fragments);
}
function openChaos(w=save.chaos.selected,selection=0){
  if(sceneMode==='game'){discardFilm();clearLevel();sceneMode='menu';botOn=false}
  const def=BOSS_BOOK[w]||BOSS_BOOK[3],stats=save.chaos;
  w=def.world;stats.selected=w;persistSoon();
  const best=stats.times[w],first=def.pattern[0];
  panel('chaosSetup','Chaos Mode',
    `<div class="bossCard">
      <div class="bossSwitch"><button id="bossPrev" aria-label="Previous boss">${icon('left')}</button>
        <div><strong>${def.name}</strong><span>${padded2(w+1)} / 25 · ${THEMES[w].name}</span></div>
        <button id="bossNext" aria-label="Next boss">${icon('right')}</button>
      </div>
      <div class="bossRecord">${def.hp} armor · ${fmtTime(bossTime(def))} · ${best?'Best '+best.toFixed(1)+'s':Object.keys(stats.wins).length+' of 25 defeated'}</div>
      <p>Eat <b>5 objects</b>. Circle a block and cross your trail to break one plate. Swallow the exposed core at the center.</p>
      <p><b>${attackNames[first]}</b> · ${attacks[first]} Pulse to counter.</p>
      <p class="medalGoal">${icon('star')} ${stats.gold[w]?'Gold trophy earned':'Gold trophy · No hits in '+goldTime(def)+'s or less'}</p>
    </div>`,
    [choice('fightBtn','play','Fight '+def.name,()=>startChaos(w)),
     choice('chooseBoss','levels','Change boss',d=>openChaos((w+d+WORLD_COUNT)%WORLD_COUNT,1),padded2(w+1)+' / 25'),
     choice('toCity','haven','City Below',()=>openHaven())],()=>goHome(1),selection);
  $('bossPrev').onclick=()=>openChaos((w+WORLD_COUNT-1)%WORLD_COUNT);
  $('bossNext').onclick=()=>openChaos((w+1)%WORLD_COUNT);

}
const districtsBelow=['Crescent','Terraces','Spiral'];
function openHaven(selected=0){
  if(sceneMode==='game'){discardFilm();clearLevel();sceneMode='menu';botOn=false}
  const town=save.haven,keys=Object.keys(town.places),trophies=Object.keys(save.chaos.wins).map(Number);
  const trophy=BOSS_BOOK[save.chaos.trophy];
  const oldView=showcase?.kind==='haven'?showcase:null;
  const art=makeShowcase('haven');
  if(oldView){art.turn=oldView.turn;art.tilt=oldView.tilt;art.zoom=oldView.zoom}
  const th=THEMES[town.theme],pal=th.pal;
  const rng=mulberry32(3611+town.theme),b=new Builder(),n=keys.length;
  // Floating basalt and brass island, with a central dais and a ring promenade.
  const dark=M('matte','#21153e'),metal=M('metal','#70648e'),light=M('glow',th.hole),gold=M('glow','#ffbe4e');
  b.cyl(dark,0,-2.06,0,6.65,1.2,3.45,16);
  b.cyl(metal,0,-.63,0,6.93,6.64,.56,32);
  b.cyl(light,0,-.302,0,6.89,6.89,.074,32);
  b.cyl(M('paving',pal.sidewalk),0,-.15,0,6.86,6.92,.31,48);
  b.cyl(M('grass',pal.lot[0]),0,.035,0,6.3,6.3,.07,48);
  for(const r of [2,4.08,6.52]){
    b.torus(r===2?gold:light,0,.092,0,r,.048,Math.PI/2,0,0,TAU,64);
  }
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,x=6.68*Math.sin(a),z=6.68*Math.cos(a);
    b.cyl(metal,x,.23,z,.048,.095,.46,7);
    b.sphere(i%2?gold:light,x,.49,z,.092);
    b.cyl(dark,x*.79,-1.03,z*.79,.79,.18,1.6+rng()*2.64,6);
  }
  for(let j=0;j<2;j++){
    const r=j?4.08:6.52;
    for(let i=0;i<50;i++){
      const a=i*TAU/50,x=r*Math.sin(a),z=r*Math.cos(a);
      b.box(M('stone',pal.curb),x,.081,z,.132*r,.023,.38,a);
    }
  }
  const places=keys.slice();
  if(places.length){
    const offset=(town.focus||0)%places.length;
    places.push(...places.splice(0,offset));
  }
  const total=Math.min(32,Math.max(14,places.length));
  for(let i=0;i<total;i++){
    const outer=i%3!==0,idx=outer?Math.floor(i*2/3):i/3;
    const ring=outer?Math.floor(2*total/3):Math.ceil(total/3);
    const a=town.layout===2?i*2.39996:TAU*idx/ring+(.38+(outer?.2:0));
    const r=town.layout===2?2.58+3.3*Math.sqrt(i/total):outer?5.34:2.98;
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    const y=town.layout===1?.85*(1-Math.cos(a)):.04;
    const size=n>23?.52:.64;
    b.cyl(M('stone',pal.curb),x,y*.5+.062,z,size*1.28,size*1.34,y+.11,8);
    if(i<n){
      const def=BUILDINGS[places[i]],s=size/def.fp;
      const ob=new Builder();def.build(ob,pal,rng,mats(pal,rng));detailRoof(ob,places[i],def);
      const g=ob.build({cast:false});
      g.position.set(x,y+.13,z);g.rotation.y=a;g.scale.setScalar(s);art.scene.add(g);
      if(i===0)b.torus(gold,x,y+.14,z,size*1.25,.045,Math.PI/2);
    }else{
      b.cyl(M('matte',pal.trunk),x,y+.37,z,.08,.14,.57,7);
      b.sphere(M('matte',pick(pal.leaf,rng)),x,y+.87,z,.39,1,1.31,1);
    }
  }
  b.cyl(dark,0,.37,0,1.6,1.92,.64,24);
  b.cyl(light,0,.72,0,1.66,1.6,.08,24);
  b.cyl(metal,0,.8,0,1.54,1.64,.12,24);
  if(trophy){
    const rig=art.rig=makeBoss(trophy);
    if(save.chaos.gold[trophy.world]){
      b.torus(gold,0,1.08,0,1.75,.08,Math.PI/2,0,0,TAU,40);
      for(let j=0;j<12;j++)b.cone(gold,1.73*Math.cos(j*TAU/12),1.39,1.73*Math.sin(j*TAU/12),.14,.69,5);
    }
    rig.root.position.y=2.11;rig.root.scale.setScalar(.78);art.scene.add(rig.root);
  }else{
    b.torus(light,0,1.78,0,.84,.108,0,.32);
    b.torus(gold,0,1.78,0,.96,.046,1.16,0,.4);
    b.sphere(dark,0,1.78,0,.66);
  }
  for(let i=0;i<Math.min(town.people,36);i++){
    const f=new Builder();
    f.box(M('matte',pick(CROWD_SHIRTS,rng)),0,.23,0,.17,.23,.13);
    f.sphere(M('matte',pick(CROWD_SKINS,rng)),0,.436,0,.117);
    f.sphere(M('matte',pick(CROWD_HAIR,rng)),0,.509,-.012,.116,1,.61,1);
    for(const s of [-1,1])f.box(dark,s*.052,.096,0,.062,.18,.093);
    const citizen=f.build({cast:false});
    art.walkers.push({g:citizen,phase:i*2.4,speed:(.12+.04*rng())*(i%2?1:-1),r:i%3?6.52:4.08});
    art.scene.add(citizen);
  }
  art.town=b.build({cast:false});art.scene.add(art.town);
  const cycle=(key,len,slot)=>dir=>{
    town[key]=((town[key]||0)+dir+len)%len;
    persist();sfx.click();openHaven(slot);
  };
  const actions=[
    choice('havenStyle','levels','World',cycle('theme',WORLD_COUNT,0),th.name),
    choice('havenLayout','pin','Layout',cycle('layout',3,1),districtsBelow[town.layout])
  ];
  if(n>1)actions.push(choice('havenLandmark','home','Showcase',cycle('focus',n,actions.length),BUILDINGS[places[0]].name));
  if(trophies.length>1){
    const slot=actions.length;
    actions.push(choice('havenTrophy','chaos','Trophy',d=>{
      save.chaos.trophy=trophies[(trophies.indexOf(trophy.world)+d+trophies.length)%trophies.length];
      persist();openHaven(slot);
    },trophy.name));
  }
  actions.push(choice('cityChaos','chaos','Fight a boss',()=>openChaos()),choice('cityHome','arrow','Main menu',()=>goHome(5)));
  panel('haven','City Below',`<p class="collection">${n} landmarks · ${number(town.people)} citizens · ${trophies.length} trophies</p>
    <p>${n?`Featured · <b>${BUILDINGS[places[0]].name}</b> × ${number(town.places[places[0]])}`:'Swallow buildings to replace trees with landmarks.'} ${trophy?`<b>${save.chaos.gold[trophy.world]?'Gold · ':''}${trophy.name}</b> guards the plaza.`:'Defeat a boss to claim the plaza.'}</p>
    <p class="explore">${isTouch?'Drag to orbit. Pinch to zoom.':device==='pad'?'Right stick to orbit. Bumpers to zoom.':'Drag or use Q / E to orbit. Wheel or + / − to zoom.'}</p>`,
    actions,()=>goHome(5),selected);
}
function renderShowcase(now){
  const art=showcase;
  if(!art||!['chaosSetup','haven'].includes(state))return;
  const dt=Math.min(.085,Math.max(0,now-lastStage)*.001);
  const city=art.kind==='haven',portrait=viewW/viewH<=.8;
  const stepZoom=city&&device==='pad'&&activePad?(+!!activePad.buttons[4]?.pressed-+!!activePad.buttons[5]?.pressed):0;
  const turn=city?(keys.has('KeyQ')?1:keys.has('KeyE')?-1:padYaw):0;
  if(!needsRepaint&&!art.dirty&&!turn&&!stepZoom&&(save.reduced||now-lastStage<(isTouch?49:32)))return;
  lastStage=now;art.dirty=false;needsRepaint=false;
  if(!save.reduced)stageT+=dt;
  art.turn+=dt*turn*1.74;
  if(stepZoom)art.zoom=clamp(art.zoom+stepZoom*dt,.49,1.35);
  const c=art.cam,aspect=viewW/viewH;
  c.aspect=aspect;
  const yCenter=portrait?(city?.259:.247):(city?.5:.447);
  const xCenter=portrait?.525:(city?.737:.756);
  const offset=(x,y)=>c.setViewOffset(viewW,viewH,(.5-x)*viewW,(.5-y)*viewH,viewW,viewH);
  if(city){
    const h=Math.max(13,portrait?Math.max(26,16/aspect):32/aspect);
    const dist=h*art.zoom/Math.tan(Math.PI/12)*.5;
    const y=.57+art.tilt,ang=.37+art.turn;
    c.position.set(Math.sin(ang)*Math.cos(y)*dist,Math.sin(y)*dist,Math.cos(ang)*Math.cos(y)*dist);
    c.lookAt(0,.04,0);
    field.value.set(1000,1000,.01,0);lightClock.value=stageT;
    cityNight.value=isNightTheme(THEMES[save.haven.theme])?1:0;
    for(const {g,phase,speed,r} of art.walkers){
      const at=phase+stageT*speed;
      g.position.set(r*Math.sin(at),.11+.023*Math.sin(phase+stageT*9),r*Math.cos(at));
      g.rotation.y=at+Math.sign(speed)*Math.PI/2;
    }
    if(art.rig){art.rig.root.rotation.y=ang;poseBoss(art.rig,stageT)}
  }else{
    const rig=art.rig;
    const broad=['kraken','angler','cloud'].includes(rig.def.model)?1.32:1;
    const h=broad*(portrait?Math.max(10.95,7.62/aspect):
      Math.max(6.25,(aspect<1.27||viewH<=570?16.95:15.62)/aspect));
    c.position.set(0,.37,h*.5/Math.tan(Math.PI/12));c.lookAt(0,0,0);
    rig.root.rotation.set(.07*Math.sin(stageT*1.1),-.28+.15*Math.sin(stageT*.71)+art.turn,-.092+.026*Math.cos(stageT*1.18));
    rig.root.position.y=.106*Math.sin(stageT*1.8);
    poseBoss(rig,stageT,.27+.18*Math.sin(stageT));
    art.fragments.rotation.z=-stageT*.143;
  }
  offset(xCenter,yCenter);
  c.updateProjectionMatrix();
  renderer.info.reset();renderer.setRenderTarget(null);renderer.render(art.scene,c);
}
function bindShowcase(){
  let pinch=null;
  canvas.addEventListener('touchstart',e=>{
    if(state==='haven'&&e.touches.length===2){
      artPointer=null;
      const [p,q]=e.touches;
      pinch=showcase.zoom*Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY);
    }
  },{passive:true});
  canvas.addEventListener('touchmove',e=>{
    if(state==='haven'&&pinch&&e.touches.length===2){
      const [p,q]=e.touches;
      showcase.zoom=clamp(pinch/(Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY)||1),.49,1.35);showcase.dirty=true;
    }
  },{passive:true});
  canvas.addEventListener('touchend',()=>{pinch=null},{passive:true});
  canvas.addEventListener('pointerdown',e=>{
    if(!showcase||!['haven','chaosSetup'].includes(state)||e.button!==0)return;
    artPointer={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);e.preventDefault();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!showcase||artPointer?.id!==e.pointerId)return;
    showcase.turn+=(artPointer.x-e.clientX)*.012;
    showcase.tilt=clamp(showcase.tilt+(e.clientY-artPointer.y)*.004,-.35,.72);
    artPointer.x=e.clientX;artPointer.y=e.clientY;showcase.dirty=true;
  });
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(evt,()=>{artPointer=null});
  const zoom=dir=>{showcase.zoom=clamp(showcase.zoom+dir*.1,.49,1.35);showcase.dirty=true};
  canvas.addEventListener('wheel',e=>{if(state==='haven'&&showcase){e.preventDefault();zoom(Math.sign(e.deltaY))}},{passive:false});
  window.addEventListener('keydown',e=>{
    if(state!=='haven'||!showcase||e.ctrlKey||e.metaKey)return;
    if(['KeyQ','KeyE'].includes(e.code))keys.add(e.code);
    if(['Equal','NumpadAdd','Minus','NumpadSubtract'].includes(e.code))zoom(['Equal','NumpadAdd'].includes(e.code)?-1:1);
  });
}
