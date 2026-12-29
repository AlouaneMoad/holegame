let chaos=null;
const mutations={
  turbo:{name:'Turbo',desc:'Speed boost',need:2,color:'#ffbc2b',sample:'car'},
  tornado:{name:'Tornado',desc:'Swirl nearby bites',need:3,color:'#5fffaf',sample:'tree_round'},
  void:{name:'Black Hole',desc:'Eat larger targets',need:2,color:'#cb85ff',sample:'house'},
  sugar:{name:'Sugar Rush',desc:'Double growth',need:3,color:'#ff81ca',sample:'candy_small'},
  magnet:{name:'Magnetic',desc:'Pull distant bites',need:2,color:'#60edff',sample:'bot'}
};
const attackNames={rush:'Rail charge',cross:'Crossfire',fork:'Triple strike',stomp:'Ground slam',tide:'Shock ring'};
const attacks={
  rush:'Get clear of the stripe.',cross:'Dodge diagonally.',fork:'Stay out of the three circles.',
  stomp:'Move out of the target.',tide:'Cut through the center of the ring.'
};
const LOOP_STEPS=260;
function goldTime(def){return 8+def.hp*8-Math.floor(def.world/5)}
function bossTime(def){return 50+def.hp*8-Math.floor(def.world*.7)}
function startChaos(world=save.chaos.selected){
  const def=BOSS_BOOK[world]||BOSS_BOOK[3];
  save.chaos.selected=def.world; mode='chaos'; dailyRun=false;round=1;
  launch({num:0,name:def.name,theme:def.world,N:4,goal:def.hp,seed:82139+def.world*719,
    time:bossTime(def),sizeMul:1});
}
function placeChaosSnacks(rng){
  // Guaranteed sources for each temporary power even in worlds without cars or trees.
  const rows=['car','tree_round','candy_small','bot'];
  for(let j=-2;j<=2;j++){
    for(let k=-2;k<2;k++)for(const horizontal of [true,false]){
      const row=rows[(j+k+4+(horizontal?0:2))%4];
      for(const off of [.32,.68]){
        const a=j*PITCH,b=(k+off)*PITCH;
        spawnProp(row,horizontal?b:a,horizontal?a:b,row==='car'?.47:.29,horizontal?Math.PI/2:0,Y_ROAD,rng);
      }
    }
  }
}
function clearChaos(){
  if(chaos)applyHoleSkin(save.skin);
  chaos=null;
  $('power').hidden=$('bossGuide').hidden=true;
  $('damage').classList.remove('bump');
  $('hud').classList.remove('inChaos');
}
function buildEncounter(){
  const def=BOSS_BOOK[curCfg.theme],rig=makeBoss(def,true);
  levelRoot.add(rig.root);
  rig.root.position.set(0,2.65,0);rig.root.scale.setScalar(1.48);
  const aura=new THREE.Mesh(new THREE.RingGeometry(.92,1,64),new THREE.MeshBasicMaterial({
    color:def.light,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}));
  aura.rotation.x=-Math.PI/2;aura.position.y=.2;levelRoot.add(aura);
  chaos={def,rig,aura,hp:def.hp,bites:0,drops:0,biggest:0,trail:[],distance:0,
    streaks:{},power:'',powerTime:0,damage:0,threat:null,attackIndex:0,nextStrike:4.25-def.world*.056,
    wind:0,hit:0,fall:0,lunging:null,fx:[],hits:0,guards:0,mutations:new Set(),active:true};
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(LOOP_STEPS*6),3).setUsage(THREE.DynamicDrawUsage));
  const indices=[];
  for(let i=2;i<LOOP_STEPS*2;i+=2)indices.push(i-2,i-1,i,i,i-1,i+1);
  geometry.setIndex(indices);geometry.setDrawRange(0,0);
  const ribbon=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:'#cd77ff',transparent:true,opacity:.91,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));
  ribbon.frustumCulled=false;ribbon.renderOrder=7;levelRoot.add(ribbon);chaos.ribbon=ribbon;
  const beacon=new Builder(),line=M('glow','#ffdc4a');
  for(const i of [-1,1])for(const j of [-1,1]){
    beacon.box(line,i*3.66,.22,j*4.19,1.12,.055,.13);
    beacon.box(line,i*4.19,.22,j*3.66,.13,.055,1.12);
  }
  chaos.beacon=beacon.build({cast:false,receive:false});chaos.beacon.visible=false;levelRoot.add(chaos.beacon);
  $('hud').classList.add('inChaos');$('power').hidden=false;
}
function mutationType(o){
  if(o.kind==='building')return 'void';
  if(['van','taxi','bus','car'].includes(o.type))return 'turbo';
  if(['bot','solar'].includes(o.type))return 'magnet';
  if(['candy_small','tree_lollipop'].includes(o.type))return 'sugar';
  if(o.type.startsWith('tree_')||o.type==='bush')return 'tornado';
}
function edibleLimit(){return hole.r*(chaos?.power==='void'?1.42:.96)}
function chaosSpeed(){return (chaos.power==='turbo'?1.47:1)*(chaos.damage>0?.7:1)}
function chaosGrowth(){
  // Cap late growth smoothly, so armor still matters after a multi-block drop.
  return (chaos.power==='sugar'?2:1)*(chaos.dropping?.55:1)*clamp((5.9-hole.rTarget)/2.8,0,1);
}
function pullMutation(o,dt){
  if(chaos.power!=='magnet'&&chaos.power!=='tornado')return;
  const vortex=chaos.power==='tornado',dx=o.x-hole.x,dz=o.z-hole.z,d=Math.hypot(dx,dz);
  if(d>hole.r+(vortex?3.1:5.5)||d<.01)return;
  const turn=vortex?dt*3.65:0,c=Math.cos(turn),s=Math.sin(turn),scale=Math.max(0,1-dt*(vortex?5:7.5)/d);
  o.x=hole.x+(dx*c-dz*s)*scale;o.z=hole.z+(dz*c+dx*s)*scale;
  o.group.position.x=o.x;o.group.position.z=o.z;
}
function onChaosBite(o){
  const a=chaos;
  if(!a.dropping&&a.hp>0&&a.bites<5){
    a.bites++;
    if(a.bites===5){
      a.trail=[];a.distance=0;
      a.target=closestBlock();
      hint('Loop around a block. Cross your trail to drop it.',5000);
      callout('Trail ready',1000);sfx.pulseReady();vibrate(23);
    }
  }
  const key=mutationType(o);
  if(!key)return;
  const power=mutations[key];
  a.streaks[key]=(a.streaks[key]||0)+1;
  a.last=key;
  if(a.streaks[key]<power.need)return;
  if(a.powerTime>4.5&&a.power!==key){a.streaks[key]=power.need-1;return}
  a.streaks[key]=0;
  a.power=key;a.powerTime=6;a.mutations.add(key);
  const col=power.color;
  setHoleUniforms(wellMat.uniforms,rivalColors(col,1.25));
  shockwave(hole.x,hole.z,col,hole.r+1);sfx.chainTier();
  spawnFloater(hole.x,1.7,hole.z,power.name,'big',col);
}
function closestBlock(){
  let best=null,d=Infinity;
  for(const b of levelInfo.blocksArr){
    if(b.dropped)continue;
    const l=(b.bx-hole.x)**2+(b.bz-hole.z)**2;
    if(l<d){best=b;d=l}
  }
  return best;
}
function insideTrail(path,start,x,z){
  let inside=false;
  for(let i=start,j=path.length-1;i<path.length;j=i++){
    const a=path[i],b=path[j];
    if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;
  }
  return inside;
}
function traceLoop(a){
  const path=a.trail,prev=path[path.length-1];
  const dist=prev?Math.hypot(hole.x-prev.x,hole.z-prev.z):0;
  if(prev&&dist<.26)return;
  a.distance+=dist;
  path.push({x:hole.x,z:hole.z,d:a.distance});
  while(path.length>LOOP_STEPS||a.distance-path[0].d>92)path.shift();
  if(!a.target||Math.hypot(a.target.bx-hole.x,a.target.bz-hole.z)>12)a.target=closestBlock();
  if(a.target){a.beacon.visible=true;a.beacon.position.set(a.target.bx,0,a.target.bz)}
  // Test earlier segments, not just the first point. A tail, a sloppy closure or
  // a hairpin must not invalidate a genuine loop, or cash in an empty one.
  const tolerance=clamp(hole.r*.68+.65,1.28,2.36);
  for(let i=path.length-3;i>=0;i--){
    const p=path[i],q=path[i+1];
    if(a.distance-p.d<9)continue;
    const dx=q.x-p.x,dz=q.z-p.z,k=clamp(((hole.x-p.x)*dx+(hole.z-p.z)*dz)/(dx*dx+dz*dz||1),0,1);
    if(Math.hypot(hole.x-p.x-k*dx,hole.z-p.z-k*dz)>tolerance)continue;
    const enclosed=levelInfo.blocksArr.filter(b=>!b.dropped&&insideTrail(path,i,b.bx,b.bz));
    if(enclosed.length){dropBlocks(enclosed);break}
  }
  drawRibbon(a);
}
function drawRibbon(a){
  const p=a.trail,g=a.ribbon.geometry,attr=g.attributes.position;
  for(let i=0;i<p.length;i++){
    const l=p[Math.max(0,i-1)],r=p[Math.min(p.length-1,i+1)],dx=r.x-l.x,dz=r.z-l.z;
    const w=(.129+.09*i/p.length)/(Math.hypot(dx,dz)||1);
    attr.setXYZ(i*2,p[i].x+dz*w,.205,p[i].z-dx*w);
    attr.setXYZ(i*2+1,p[i].x-dz*w,.205,p[i].z+dx*w);
  }
  attr.needsUpdate=true;g.setDrawRange(0,Math.max(0,p.length-1)*6);
}
function fracture(b){
  const a=chaos;
  b.dropped=true;
  const pit=new Builder();
  pit.box(M('matte','#190e31'),0,.059,0,7.1,.031,7.1);
  const fissure=M('glow','#ab55f9');
  const rng=mulberry32(1729+Math.floor(b.bx*b.bz));
  for(let i=0;i<9;i++){
    const theta=TAU*i/9;
    for(let j=1;j<=5;j++){
      const t=theta+rng()*.18,dx=Math.cos(t),dz=Math.sin(t);
      pit.box(fissure,dx*j*.64,.09,dz*j*.64,.86,.018,.09-j*.012,-t+(rng()-.5)*.7);
    }
  }
  const site=pit.build({cast:false});site.position.set(b.bx,0,b.bz);levelRoot.add(site);
  const c={mesh:b.slab,x:b.bx,z:b.bz,t:0,end:.68,slab:true,site};
  a.fx.push(c);
  registerFilmObject(site);
  shockwave(b.bx,b.bz,'#ed98ff',4.9,1);
  startleCrowd(b.bx,b.bz,6);
}
function dropBlocks(blocks){
  const a=chaos;
  a.dropping=true;
  a.bites=0;a.trail.length=0;a.beacon.visible=false;
  for(const b of blocks)fracture(b);
  let count=0;
  for(let i=objects.length-1;i>=0;i--){
    const o=objects[i];
    if(!blocks.some(b=>Math.abs(o.x-b.bx)<=PITCH/2&&Math.abs(o.z-b.bz)<=PITCH/2))continue;
    swallow(o,i);count++;
    o.fall.dur=.68+.08*(count%5);
  }
  a.dropping=false;a.drops+=blocks.length;a.biggest=Math.max(a.biggest,count);
  const hits=Math.min(a.hp,blocks.length);
  for(let k=0;k<hits;k++){
    const i=a.def.hp-a.hp;
    const parts=i<2?[a.rig.joints[i]]:i===2&&a.def.hp===4?[a.rig.fins[0]]:a.rig.fins.filter(f=>f.visible&&!a.fx.some(x=>x.mesh===f));
    for(const mesh of parts)a.fx.push({mesh,x:mesh.position.x,z:mesh.position.z,t:0,end:.88,joint:true});
    a.hp--;
  }
  a.hit=1;a.damage=0;
  clearThreat();a.nextStrike=elapsed+2.46-a.def.world*.039;
  const bonus=500*hits+count*40;
  score+=bonus;addXP(30*hits,{silent:true});
  callout((hits>1?'Multi-drop':'Block Drop')+'  +'+number(bonus),1300);
  hint(a.hp?`${a.hp} armor left. Take five bites to charge another loop.`:'Armor gone! Drive into the glowing core at the city center.',4800);
  markMoment(1400+count*18+hits*90,'Block Drop · '+count+' swallowed');
  playDropSound();hitStop=.14;vibrate(70);
  shake=.61;camKick=.13;
  shockwave(0,0,'#ffd863',4,1.35);
  if(!a.hp){a.exposed=elapsed;a.aura.material.color.set('#ffe258')}
}
function animateEncounter(dt){
  const a=chaos;
  if(!a)return;
  const g=a.rig.root;
  a.hit=Math.max(0,a.hit-dt*2.45);
  poseBoss(a.rig,save.reduced?0:swirlTime,a.wind,a.hit);
  if(!a.fall){
    const ready=a.hp===0;
    const h=ready?1.27:2.7;
    const s=ready?.93:1.48;
    g.scale.setScalar(lerp(g.scale.x,s,1-Math.exp(-dt*5)));
    g.position.y=lerp(g.position.y,h,1-Math.exp(-dt*6))+(save.reduced?0:Math.cos(swirlTime*3)*dt*.35);
    g.rotation.y=a.threat?.t??Math.atan2(hole.x,hole.z);
    if(a.threat){
      // Tell with the whole silhouette. Lock the aim before players dodge.
      const k=a.threat.kind;
      g.position.y+=a.wind**3*(k==='stomp'?.135:-.024);
      a.rig.body.rotation.x+=(k==='rush'?.4:-.07)*a.wind;
      if(k==='cross'||k==='fork')a.rig.joints.forEach((j,i)=>j.rotation.z+=(i?1:-1)*a.wind*.55);
    }
    if(a.lunging){
      const l=a.lunging,t=clamp((l.age+=dt)/l.length,0,1),s=Math.sin(t*Math.PI);
      g.position.x=l.x*s;g.position.z=l.z*s;
      g.rotation.y=l.rotation;
      if(l.kind==='stomp')g.position.y+=Math.sin(t*2*Math.PI)*dt*4;
      if(l.kind==='tide')g.rotation.y+=t*TAU;
      if(l.kind==='rush')a.rig.body.rotation.x+=s*.5;
      if(t===1){g.position.x=g.position.z=0;a.lunging=null}
    }
    a.aura.scale.setScalar((ready?2.35:3.4)+(save.reduced?0:Math.sin(swirlTime*5)*.14));
  }else{
    a.fall+=dt;
    const t=clamp(a.fall/.97,0,1);
    g.scale.setScalar(.99*(1-t*t));
    g.position.set(hole.x*t,1.3+Math.sin(t*Math.PI)*1.46-t*t*3,hole.z*t);
    g.rotation.z=t*TAU*.72;g.rotation.y+=dt*4;
    a.aura.visible=false;
  }
  for(let i=a.fx.length-1;i>=0;i--){
    const f=a.fx[i],t=clamp((f.t+=dt)/f.end,0,1),g=f.mesh;
    if(f.slab){
      g.position.set(lerp(f.x,hole.x,t*t),Math.sin(Math.PI*t)*.85-t*t*.35,lerp(f.z,hole.z,t*t));
      g.rotation.set(t*1.4,t*.7,t*.54);g.scale.setScalar(1-t*t);
    }else{
      const pos=g.parent.worldToLocal(new THREE.Vector3(hole.x,0,hole.z));
      g.position.set(lerp(f.x,pos.x,t*t),Math.sin(Math.PI*t)*2+pos.y*t*t,lerp(f.z,pos.z,t*t));
      g.rotation.x=t*6;g.scale.setScalar(1-t*t);
    }
    if(t===1){g.visible=false;a.fx.splice(i,1)}
  }
}
function clearThreat(){
  const a=chaos;
  if(a?.threat){
    const g=a.threat.visual;
    g.removeFromParent();g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
    a.threat=null;
  }
  if(a)a.wind=0;
}
function telegraph(){
  const a=chaos,p=a.def.pattern,kind=p[a.attackIndex++%p.length];
  const x=hole.x,z=hole.z,t=Math.atan2(x,z),visual=new THREE.Group(),areas=[];
  const zone=(x,z,outer,inner=0,angle=0,line=false)=>{
    const geo=line?new THREE.PlaneGeometry(outer*2,66):new THREE.RingGeometry(inner,outer,64);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:'#ff2854',transparent:true,opacity:.47,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));
    m.position.set(x,.26,z);m.rotation.order='YXZ';m.rotation.set(-Math.PI/2,angle,0);
    m.renderOrder=5;visual.add(m);
    const rim=line?new THREE.EdgesGeometry(geo):new THREE.EdgesGeometry(new THREE.RingGeometry(Math.max(.02,outer-.02),outer,64));
    const stroke=new THREE.LineSegments(rim,new THREE.LineBasicMaterial({color:'#ffead4',depthTest:false,transparent:true,opacity:.98}));
    stroke.renderOrder=6;m.add(stroke);
    areas.push({x,z,outer,inner,angle,line});
  };
  if(kind==='rush'||kind==='cross'){
    zone(0,0,kind==='rush'?2.45:1.68,0,t,true);
    if(kind==='cross')zone(0,0,1.68,0,t+Math.PI/2,true);
  }else if(kind==='fork'){
    for(let i=-1;i<=1;i++)zone(x+i*5*Math.cos(t),z-i*5*Math.sin(t),2.48);
  }else if(kind==='tide'){
    const d=Math.hypot(x,z);zone(0,0,d+1.91,Math.max(0,d-1.91));
  }else zone(x,z,3.7);
  levelRoot.add(visual);
  a.threat={visual,areas,kind,t,x,z,at:elapsed,windup:1.8-a.def.world*.014-(a.hp===1?.14:0)};
  tone(240,.28,'sine',.18,0,430);tone(300,.25,'triangle',.12,.24,490);
}
function counterAttack(){
  if(!chaos?.threat)return;
  clearThreat();chaos.nextStrike=elapsed+4.6;chaos.guards++;score+=150;
  callout('Pulse counter  +150',750);tone(620,.24,'sine',.16,0,1210);
}
function updateEncounter(dt){
  const a=chaos;
  if(!a||!a.active)return;
  if(a.powerTime>0&&(a.powerTime-=dt)<=0){a.power='';applyHoleSkin(save.skin)}
  a.damage=Math.max(0,a.damage-dt);
  if(a.hp===0){
    if(elapsed-a.exposed>.65&&Math.hypot(hole.x,hole.z)<Math.max(2.3,hole.r*.78))finishChaos(true);
    return;
  }
  if(a.hp&&a.bites<5){
    // Emergency charge if the player sweeps the city before learning to loop.
    // Do not award XP or respawn a farmable supply of props.
    let n=a.bites;
    for(const o of objects){if(o.r<=hole.r*.96&&++n>=5)break}
    if(n<5){a.bites=5;a.distance=0;a.target=closestBlock();hint('Trail restored. Circle a block and cross your trail.',3200)}
  }
  if(a.bites>=5)traceLoop(a);
  if(a.hp===0)return;
  if(!a.threat&&elapsed>=a.nextStrike)telegraph();
  if(a.threat){
    const {visual,areas,at,windup}=a.threat;
    a.wind=clamp((elapsed-at)/windup,0,1);
    for(const m of visual.children)m.material.opacity=.22+a.wind*.33;
    if(a.wind>=1){
      const {kind,x,z,t}=a.threat;
      if(!save.reduced){
        const reach=kind==='rush'||kind==='stomp'?Math.min(1,11/(Math.hypot(x,z)||1)):.06;
        a.lunging={age:0,length:kind==='rush'?.74:.57,kind,x:x*reach,z:z*reach,rotation:t};
      }
      const hit=areas.some(({x,z,angle,line,outer,inner})=>{
        const d=line?Math.abs(hole.x*Math.cos(angle)-hole.z*Math.sin(angle)):Math.hypot(hole.x-x,hole.z-z);
        return d>=inner&&d<=outer;
      });
      for(const r of areas)shockwave(r.line?hole.x:r.x,r.line?hole.z:r.z,'#ff524d',r.outer);
      if(hit){
        timeLeft-=3;a.hits++;a.damage=.8;vibrate(48);callout('Hit  −3s',720);
        bumpEl($('damage'));tone(160,.3,'triangle',.26,0,45);shake=.43;
      }else{score+=75;spawnFloater(hole.x,.65,hole.z,'Dodge +75','','#66ffcf')}
      noiseBurst(.17,.14,490);clearThreat();a.nextStrike=elapsed+3.56-a.def.world*.053-(a.hp===1?.63:0);
    }
  }
}
function chaosHUD(){
  const a=chaos,def=a.def,open=!a.hp,threat=a.threat;
  const bars=a.hp+' / '+def.hp;
  const goal=open?'Swallow the core':a.bites>=5?'Circle a block':`Trail  ${a.bites} / 5`;
  const power=mutations[a.power],last=mutations[a.last],el=$('power');
  el.style.setProperty('--spark',threat?'#ff9874':power?.color||'#ffd654');
  setText('power',threat?`${attackNames[threat.kind]} · ${pulseCooldown<=0?'Pulse or dodge':'Dodge'}`
    :power?`${power.name}  ${Math.ceil(a.powerTime)}s · ${power.desc}`
    :open?'Go to the center':a.bites>=5?'Cross your trail':last?`${last.name}  ${a.streaks[a.last]} / ${last.need}`:'Eat 5 objects');
  return [open?1:a.bites/5,[goal,open?'Exposed':bars+' Armor']];
}
function drawChaosRadar(c,mx,my,disk){
  const a=chaos;
  if(a.beacon.visible&&a.target){
    const b=a.target;c.strokeStyle='#ffe27a';c.lineWidth=4;c.beginPath();
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const x=b.bx+i*4.12,z=b.bz+j*4.12;c.lineTo(mx(x,z),my(x,z));
    }
    c.closePath();c.stroke();
  }
  if(a.trail.length){
    c.beginPath();
    for(const p of a.trail)c.lineTo(mx(p.x,p.z),my(p.x,p.z));
    c.strokeStyle='#ed88ff';c.lineWidth=5;c.stroke();
  }
  disk(0,0,14,'#241736');disk(0,0,10,a.hp?'#ff546d':'#ffda57');
}
function chaosGuide(){
  const a=chaos,el=$('bossGuide');
  if(!a||a.fall){el.hidden=true;return}
  const v=_projV.set(0,1.65,0).project(camera);
  if(Math.abs(v.x)<.83&&Math.abs(v.y)<.69&&v.z<=1){el.hidden=true;return}
  el.hidden=false;
  const u=screenX(-hole.x,-hole.z),w=screenY(-hole.x,-hole.z);
  const k=Math.min(innerWidth*.37/(Math.abs(u)||.01),innerHeight*.29/(Math.abs(w)||.01));
  el.style.left=(innerWidth*.5+u*k)+'px';el.style.top=(innerHeight*.5+w*k)+'px';
  el.firstElementChild.style.transform=`rotate(${Math.atan2(w,u)}rad)`;
  el.lastElementChild.textContent=a.hp?'Boss':'Core';
}
function finishChaos(won){
  const a=chaos;if(!a?.active)return;
  a.active=false;clearThreat();
  const def=a.def,w=def.world,records=save.chaos;
  const first=!records.wins[w],gold=won&&!a.hits&&elapsed<=goldTime(def);
  const newGold=gold&&!records.gold[w];
  if(gold)records.gold[w]=true;
  if(won){
    a.fall=.001;score+=Math.round(timeLeft*35)+1800;
    records.wins[w]=(records.wins[w]||0)+1;records.trophy=w;
    records.times[w]=Math.min(records.times[w]||Infinity,Math.ceil(elapsed*10)/10);
    addXP((first?260:100)+(newGold?150:0),{silent:true});
    finishBeat();callout(def.name+' down!',1250);
    markMoment(4000,'Final blow · '+def.name);
    playDropSound();
  }else{sfx.lose();markMoment(1,'Last stand')}
  records.best[w]=Math.max(records.best[w]||0,score);persist();
  const other=BOSS_BOOK.slice(w+1).concat(BOSS_BOOK.slice(0,w+1));
  const next=other.find(b=>!records.wins[b.world])||other[0];
  const tip=!a.hp?'Go straight to the glowing core once the last plate breaks.':a.drops?'Use Gravity Pulse during a red warning to cancel the attack.':'Eat five objects, then circle the yellow corners and cross your purple trail.';
  closeRun(()=>panel(won?'won':'lost',won?'Boss down':'Time’s up',
    `<p><b>${def.name}</b> · ${curTheme.name} · ${Object.keys(records.wins).length} / ${WORLD_COUNT} defeated</p>
    <div class="statline">${stat('Score',number(score))}${stat('Blocks',a.drops)}${stat(won?'Best time':'Armor left',won?records.times[w].toFixed(1)+'s':a.hp)}</div>
    ${won?`<p class="medalGoal">${icon('star')} ${gold?(newGold?'Gold trophy · +150 XP':'Gold pace'):'Gold · No hits in '+goldTime(def)+'s'} · ${elapsed.toFixed(1)}s · ${a.hits} hits</p>`:''}
    <p>${won?(first?'Your new boss trophy is on display in the City Below.':`Best score ${number(records.best[w])} · ${a.guards} counters`):tip}</p>
    ${xpCardHTML()}`,
    [won?choice('nextBoss','play','Next · '+next.name,()=>openChaos(next.world)):choice('chaosRetry','retry','Try again',restart),
     choice('bossSelect','chaos','Choose boss',()=>openChaos(w)),
     choice('visitHaven','haven','City Below',()=>openHaven()),
     choice('chaosHome','home','Main menu',()=>goHome(1))],()=>openChaos(w)),won?1170:480);
}
