/* ============================================================
   HOLE CITY — living crowd
   Instanced, animated, screaming citizens who stroll, panic,
   run from every well and (occasionally) tumble in.
   ============================================================ */
const CROWD_SKINS=['#ffd1a6','#f1b184','#c98a5b','#8d5a3c','#ffe0c2','#a86a48','#e8b88c'];
const CROWD_SHIRTS=['#ff5f6d','#ffb23f','#3fc9e8','#7bd65a','#b58cff','#ff7ab8','#ffe066','#4de3c0','#ff8a4d','#5a8cff','#f2f2f2'];
const CROWD_PANTS=['#2d3558','#3a3a4a','#4a3a34','#29364a','#52466a','#3a4a5a','#5a3a3a'];
const CROWD_HAIR=['#2a1c18','#4a2f22','#7a4a2a','#c98a3a','#e8d8b8','#1a1a22','#8a8a9a','#b04a3a'];
const CROWD_BUBBLES=['AAAH!','RUN!','NOT AGAIN!','HELP!','MY FLOWERS!','WHAT IS THAT?!','CALL THE MAYOR!','THE HUM!','WHY US?!','ABSOLUTE MADNESS!','I JUST PAINTED THAT!','NOT THE POLLEN!'];
const CROWD_THEME_BUBBLES={
  meadow:['NOT THE PETUNIAS!','MOO-VE OVER!'],suburbs:['MY HOA DUES!','NOT THE CUL-DE-SAC!'],harbor:['MAN OVERBOARD!','ALL HANDS!'],
  neon:['THE GRID IS DOWN!','MY NEON SIGN!'],alpine:['AVALANCHE?!','MY SLED!'],desert:['NOT THE OASIS!','SAND EVERYWHERE!'],
  candy:['MY CUPCAKES!','SUGAR RUSH!'],spooky:['EVEN THE GHOSTS RUN!','BOO HOO!'],toy:['PLAYTIME IS OVER!','NOT THE TOYS!'],
  future:['ABORT! ABORT!','MAYDAY, ASTRO CITY!'],pirate:['SHIVER ME TIMBERS!','ABANDON SHIP!'],dino:['IT’S NOT A FOSSIL!','RUN, LITTLE LIZARD!'],
  cloud:['GRAVITY IS OPTIONAL?!','MY CLOUD NINE!'],west:['YEEHAW—NO!','NOT THE SALOON!'],reef:['BLUB BLUB!','EVERYBODY SWIM!'],
  olympus:['BY ZEUS’S BEARD!','NOT MOUNT OLYMPUS!'],ninja:['NINJA VANISH!','THE LANTERNS!'],inferno:['TOO HOT!','NOT THE LAVA!'],
  studio:['CUT! CUT!','MY CLOSE-UP!'],arcade:['GAME OVER!','RAGE QUIT!'],honey:['SO STICKY!','NOT THE HONEY!'],
  sakura:['PETAL POWER!','THE TEA HOUSE!'],aurora:['COLD FEET!','NOT THE AURORA!'],lunar:['GROUND CONTROL?!','LOW GRAVITY, HIGH PANIC!'],
  nexus:['EVERYWHERE AT ONCE!','THE HUM IS REAL!']
};
let crowdGroup=null, humans=[], humanParts=null, liveBubbles=0, screamTokens=3, screamRefill=0, crowdPanics=0;
const _crRoot=new THREE.Object3D(), _crPart=new THREE.Object3D(), _crMat=new THREE.Matrix4(), _crColor=new THREE.Color();
_crRoot.rotation.order='YXZ';

function perimeterPoint(bx,bz,t,side=3.17){
  const per=side*4; let u=((t%per)+per)%per;
  if(u<side)return {x:bx-side+u,z:bz-side};
  if(u<side*2)return {x:bx+side,z:bz-side+(u-side)};
  if(u<side*3)return {x:bx+side-(u-side*2),z:bz+side};
  return {x:bx-side,z:bz+side-(u-side*3)};
}
function nearestPerimeter(bx,bz,x,z,side=3.17){
  const H=side*4, lx=clamp(x-bx,-side,side), lz=clamp(z-bz,-side,side);
  const cands=[
    {x:bx+lx,z:bz-side,t:lx+side,dd:(lz+side)**2},
    {x:bx+side,z:bz+lz,t:(side*2+lz+H)%H,dd:(lx-side)**2},
    {x:bx+lx,z:bz+side,t:(side*3-lx+H)%H,dd:(lz-side)**2},
    {x:bx-side,z:bz+lz,t:(side*4-lz)%H,dd:(lx+side)**2}
  ];
  cands.sort((a,b)=>a.dd-b.dd);
  return cands[0];
}
function crowdHoles(){
  const list=[hole];
  if(mode==='rival'&&typeof rivals!=='undefined')for(const r of rivals)if(r&&!r.finished)list.push(r);
  return list;
}
function clearCrowd(){
  if(crowdGroup){
    if(crowdGroup.parent)crowdGroup.parent.remove(crowdGroup);
    crowdGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});
    crowdGroup=null;
  }
  humans=[];humanParts=null;liveBubbles=0;screamTokens=3;screamRefill=0;crowdPanics=0;
  const sp=$('speech');if(sp)sp.replaceChildren();
}
function spawnCrowd(theme,rng,blocks){
  clearCrowd();
  const N=levelInfo.N, per=3.17*4;
  const blocksList=blocks.slice();
  const sX=levelInfo.startX,sZ=levelInfo.startZ;
  blocksList.sort((a,b)=>((a.bx-sX)**2+(a.bz-sZ)**2)-((b.bx-sX)**2+(b.bz-sZ)**2));
  const count=Math.min(50,Math.max(24,18+N*N+(mode==='rival'?6:0)));
  const names=CROWD_BUBBLES, themeNames=CROWD_THEME_BUBBLES[theme.id]||[];
  crowdGroup=new THREE.Group();crowdGroup.name='crowd';levelRoot.add(crowdGroup);
  const geo={
    torso:new THREE.BoxGeometry(1,1,1),
    head:new THREE.SphereGeometry(1,10,8),
    hair:new THREE.SphereGeometry(1,8,6),
    arm:new THREE.CylinderGeometry(.5,.43,1,7).translate(0,-.5,0),
    leg:new THREE.CylinderGeometry(.5,.46,1,7).translate(0,-.5,0)
  };
  const mat=new THREE.MeshLambertMaterial({color:0xffffff});
  const mk=(g,n,cast=true)=>{const m=new THREE.InstancedMesh(g,mat,n);m.count=n;m.frustumCulled=false;m.castShadow=cast;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);crowdGroup.add(m);return m};
  humanParts={torso:mk(geo.torso,count),head:mk(geo.head,count),hair:mk(geo.hair,count),arm:mk(geo.arm,count*2),leg:mk(geo.leg,count*2)};
  const shirtPool=isNightTheme(theme)&&theme.id==='inferno'?['#ff7a2f','#ffd23f','#ff4a3a','#f2e0c0','#8a3a2a']:CROWD_SHIRTS;
  const pal=theme.pal;
  const extraShirts=pal.accent.concat(pal.awning).filter(c=>/^#[0-9a-f]{6}$/i.test(c));
  for(let i=0;i<count;i++){
    const near=i%3===0;
    const block=near?blocksList[Math.floor(rng()*Math.min(4,blocksList.length))]:blocksList[Math.floor(rng()*blocksList.length)];
    const dir=rng()<.5?1:-1, t=rng()*per;
    const pt=perimeterPoint(block.bx,block.bz,t);
    const scale=.86+rng()*.26;
    const h={
      id:i,block,bx:block.bx,bz:block.bz,t,dir,x:pt.x,z:pt.z,y0:Y_WALK,angle:0,phase:rng()*TAU,
      speed:.42+rng()*.34,scale,state:'walk',panicT:0,fleeSide:rng()<.5?-1:1,yellCd:0,pop:1,respawnT:0,
      tumbleT:0,tumbleDur:.62,tumbleAngle:0,tumbleR:0,tumbleTarget:null,spinX:0,spinZ:0,yOverride:0,
      build:{legLen:.22+rng()*.03,torsoH:.27+rng()*.04,torsoW:.25+rng()*.05,torsoD:.16+rng()*.035,headR:.125+rng()*.02,armLen:.22+rng()*.035,armW:.075+rng()*.02,legW:.085+rng()*.025},
      look:{skin:pick(CROWD_SKINS,rng),shirt:extraShirts.length&&rng()<.32?pick(['#ff5f6d','#ffb23f','#3fc9e8','#7bd65a','#b58cff','#ff7ab8','#ffe066','#4de3c0'],rng):pick(shirtPool,rng),pants:pick(CROWD_PANTS,rng),hair:pick(CROWD_HAIR,rng)}
    };
    h.angle=Math.atan2(pt.x-perimeterPoint(block.bx,block.bz,t-dir*.25).x,pt.z-perimeterPoint(block.bx,block.bz,t-dir*.25).z);
    humans.push(h);
    humanParts.torso.setColorAt(i,_crColor.set(h.look.shirt));
    humanParts.head.setColorAt(i,_crColor.set(h.look.skin));
    humanParts.hair.setColorAt(i,_crColor.set(h.look.hair));
    humanParts.arm.setColorAt(i*2,_crColor.set(h.look.shirt));humanParts.arm.setColorAt(i*2+1,_crColor.set(h.look.shirt));
    humanParts.leg.setColorAt(i*2,_crColor.set(h.look.pants));humanParts.leg.setColorAt(i*2+1,_crColor.set(h.look.pants));
  }
  for(const m of Object.values(humanParts))if(m.instanceColor)m.instanceColor.needsUpdate=true;
  humanParts.names=names;humanParts.themeNames=themeNames;
}
function turnHuman(h,tx,tz,dt,rate=9){
  if(!tx&&!tz)return;
  const target=Math.atan2(tx,tz);let d=target-h.angle;
  while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;
  h.angle+=d*(1-Math.exp(-dt*rate));
}
function crowdSpawnAway(h,holes){
  let best=null,bestD=-1;
  for(let k=0;k<7;k++){
    const b=levelInfo.blocksArr&&levelInfo.blocksArr.length?pick(levelInfo.blocksArr,Math.random):{bx:(Math.floor(Math.random()*levelInfo.N)-(levelInfo.N-1)/2)*PITCH,bz:(Math.floor(Math.random()*levelInfo.N)-(levelInfo.N-1)/2)*PITCH};
    const bx=b.bx,bz=b.bz;
    const t=Math.random()*3.17*4, pt=perimeterPoint(bx,bz,t);
    let d=1e9;for(const hol of holes)d=Math.min(d,Math.hypot(pt.x-hol.x,pt.z-hol.z)-hol.r);
    if(d>bestD){bestD=d;best={bx,bz,t,dir:Math.random()<.5?1:-1,x:pt.x,z:pt.z}}
  }
  h.block=best;h.bx=best.bx;h.bz=best.bz;h.t=best.t;h.dir=best.dir;h.x=best.x;h.z=best.z;
  h.state='walk';h.panicT=0;h.yellCd=.4+Math.random()*1.2;h.pop=.01;h.respawnT=0;h.tumbleT=0;h.yOverride=0;h.spinX=h.spinZ=0;
}
function startTumble(h,hol){
  if(h.state==='tumble'||h.state==='respawn')return;
  h.state='tumble';h.tumbleT=0;h.tumbleDur=.58+Math.random()*.18;h.tumbleTarget=hol;
  const dx=h.x-hol.x,dz=h.z-hol.z;h.tumbleAngle=Math.atan2(dz,dx);h.tumbleR=Math.max(.45,Math.hypot(dx,dz));
  if(hol===hole&&state==='playing'){
    crowdPanics++;
    save.haven.people=Math.min(9999999,save.haven.people+1);
    addXP(15,{silent:true});
    if(typeof spawnFloater==='function')spawnFloater(h.x,.9,h.z,'+15 XP <small>PANIC!</small>','xp-fly');
  }
  sfx.scream(.17,Math.floor(Math.random()*6),.88+h.scale*.22);
  sfx.tumble();
  if(typeof spawnScreamBubble==='function')spawnScreamBubble(h.x,h.z,'WAAAAH!','pink');
}
/* A big building going down startles walkers near it and briefly lifts the scream cap. */
function startleCrowd(x,z,radius){
  let n=0;
  for(const h of humans){
    if(h.state!=='walk')continue;
    if(Math.hypot(h.x-x,h.z-z)>radius)continue;
    h.state='panic';h.panicT=3.1+Math.random()*2.6;h.fleeSide=Math.random()<.5?-1:1;h.yellCd=0;
    if(n<3&&screamTokens>0){screamTokens=Math.min(6,screamTokens+1);tryYell(h,1,true);n++;}
  }
  if(n)screamTokens=Math.min(6,screamTokens+2);
}
function tryYell(h,prox,force=false){
  if(!force&&h.yellCd>0)return;
  if(screamTokens<1){h.yellCd=.12;return}
  if(liveBubbles>=6){h.yellCd=.2;return}
  screamTokens--;
  h.yellCd=.75+Math.random()*1.15;
  const pool=humanParts&&humanParts.themeNames&&Math.random()<.28&&humanParts.themeNames.length?humanParts.themeNames:CROWD_BUBBLES;
  const text=pick(pool,Math.random);
  const variant=Math.floor(Math.random()*6), pitch=.83+h.scale*.25+Math.random()*.18;
  const vol=.055+prox*.145;
  sfx.scream(vol,variant,pitch);
  if(typeof spawnScreamBubble==='function')spawnScreamBubble(h.x,h.z,text,Math.random()<.24?'pink':Math.random()<.22?'blue':'');
}
function updateCrowd(dt){
  if(!crowdGroup||!humans.length||!humanParts)return;
  screamRefill+=dt*6.5;
  if(screamRefill>=1){const add=Math.min(3-screamTokens,Math.floor(screamRefill));screamTokens+=add;screamRefill-=Math.floor(screamRefill)}
  const holes=crowdHoles(),bound=levelInfo.bound-.15;
  const parts=humanParts, count=humans.length;
  let j=0;
  for(let i=0;i<count;i++){
    const h=humans[i];
    let hidden=false,tumble=0;
    if(h.state==='respawn'){
      h.respawnT-=dt;
      if(h.respawnT<=0){crowdSpawnAway(h,holes)}
      else hidden=true;
    }
    if(h.state!=='respawn'){
      h.pop=Math.min(1,h.pop+dt*4.6);
      if(h.state==='tumble'){
        h.tumbleT+=dt;
        const t=h.tumbleT/h.tumbleDur;
        tumble=t;
        if(t>=1){
          const hol=h.tumbleTarget;h.state='respawn';h.respawnT=1.4+Math.random()*1.1;hidden=true;
          if(hol===hole&&typeof spawnFloater==='function')spawnFloater(hol.x,.7,hol.z,'GULP!','small-fly');
        }else{
          const hol=h.tumbleTarget,r=Math.max(.1,h.tumbleR*(1-t));
          const ang=h.tumbleAngle+t*5.2;
          h.x=hol.x+Math.cos(ang)*r;h.z=hol.z+Math.sin(ang)*r;
          h.yOverride=.15+Math.sin(t*Math.PI)*1.05;h.spinX=t*7.5;h.spinZ=t*5.3;
        }
      }else{
        // locate the nearest well
        let near=null,minD=1e9;
        for(const hol of holes){
          const d=Math.hypot(h.x-hol.x,h.z-hol.z);
          if(d<minD){minD=d;near=hol}
        }
        const panicR=near?near.r*1.7+2.75:3;
        const calmR=panicR*1.55;
        if(h.state==='walk'||h.state==='return'){
          if(near&&minD<panicR){
            h.state='panic';h.panicT=4.5+Math.random()*3.8;h.fleeSide=Math.random()<.5?-1:1;h.yellCd=0;
            tryYell(h,clamp(1-minD/(panicR*1.3),.2,1),true);
            if(near===hole&&Math.random()<.08)sfx.horn(.04,Math.random()<.5?0:1);
          }
        }
        if(h.state==='panic'){
          h.panicT-=dt;
          let fx=0,fz=0,prox=0;
          for(const hol of holes){
            const dx=h.x-hol.x,dz=h.z-hol.z,d=Math.hypot(dx,dz)||.001;
            const rng=hol.r*2.0+calmR;
            if(d<rng){
              const w=clamp(1-d/rng,0,1);
              const ax=dx/d,az=dz/d;
              fx+=ax*w*1.7+(-az)*h.fleeSide*w*.75;
              fz+=az*w*1.7+(ax)*h.fleeSide*w*.75;
              prox=Math.max(prox,clamp(1-d/(panicR*1.25),0,1));
            }
          }
          let mag=Math.hypot(fx,fz);
          if(mag<.05||(!near||minD>calmR)&&h.panicT<=0){
            h.state='return';h.panicT=0;
          }else{
            if(mag<.001){fx=Math.sin(h.angle+1.5);fz=Math.cos(h.angle+1.5);mag=1}
            const panicSpeed=2.55+Math.min(1.7,(near?near.r:.7)*.21);
            // zig-zag panic weave
            const weave=Math.sin(h.phase*.55+h.id*1.7)*.38;
            const mx=(fx/mag)+(-fz/mag)*weave, mz=(fz/mag)+(fx/mag)*weave, ml=Math.hypot(mx,mz)||1;
            h.x+=mx/ml*panicSpeed*dt;h.z+=mz/ml*panicSpeed*dt;
            if(h.x<-bound){h.x=-bound;h.fleeSide*=-1}else if(h.x>bound){h.x=bound;h.fleeSide*=-1}
            if(h.z<-bound){h.z=-bound;h.fleeSide*=-1}else if(h.z>bound){h.z=bound;h.fleeSide*=-1}
            turnHuman(h,mx,mz,dt,11);
            h.phase+=dt*12.4;
            h.yellCd-=dt;
            if(h.panicT>0)tryYell(h,Math.max(.22,prox));
            // caught by a well?
            for(const hol of holes){
              if(Math.hypot(h.x-hol.x,h.z-hol.z)<hol.r*.94+.1){startTumble(h,hol);break}
            }
          }
        }
        if(h.state==='walk'){
          h.t+=h.dir*h.speed*dt;
          const pt=perimeterPoint(h.bx,h.bz,h.t),tan=perimeterPoint(h.bx,h.bz,h.t+h.dir*.22);
          h.x=pt.x;h.z=pt.z;turnHuman(h,tan.x-pt.x,tan.z-pt.z,dt,7.5);
          h.phase+=dt*(5.6+h.speed*3);
          h.yellCd=Math.max(0,h.yellCd-dt);
        }else if(h.state==='return'){
          const np=nearestPerimeter(h.bx,h.bz,h.x,h.z),dx=np.x-h.x,dz=np.z-h.z,d=Math.hypot(dx,dz);
          if(d<.14){h.t=np.t;h.state='walk'}
          else{h.x+=dx/d*1.45*dt;h.z+=dz/d*1.45*dt;turnHuman(h,dx,dz,dt,8);h.phase+=dt*8.4;h.yellCd=Math.max(0,h.yellCd-dt-.4)}
        }
      }
    }
    // ---- instance write ----
    const base=i;
    if(hidden){
      _crRoot.position.set(0,-80,0);_crRoot.rotation.set(0,0,0);_crRoot.scale.setScalar(.0001);_crRoot.updateMatrix();
      parts.torso.setMatrixAt(i,_crRoot.matrix);parts.head.setMatrixAt(i,_crRoot.matrix);parts.hair.setMatrixAt(i,_crRoot.matrix);
      parts.arm.setMatrixAt(i*2,_crRoot.matrix);parts.arm.setMatrixAt(i*2+1,_crRoot.matrix);
      parts.leg.setMatrixAt(i*2,_crRoot.matrix);parts.leg.setMatrixAt(i*2+1,_crRoot.matrix);
      continue;
    }
    const b=h.build,panic=h.state==='panic',ret=h.state==='return',tum=h.state==='tumble';
    const run=panic||ret;
    const bob=panic?Math.abs(Math.sin(h.phase))*.065:ret?Math.abs(Math.sin(h.phase))*.02:Math.abs(Math.sin(h.phase))*.012;
    const sc=h.scale*h.pop;
    _crRoot.position.set(h.x,h.y0+bob+(tum?h.yOverride:0),h.z);
    if(tum)_crRoot.rotation.set(h.spinX,h.angle+tumble*7,h.spinZ);
    else _crRoot.rotation.set(panic ? .22 : ret ? .12 : .02, h.angle, panic ? Math.sin(h.phase*.5+h.id)*.09 : 0);
    _crRoot.scale.set(sc, sc*(1+(panic ? .04 : 0)), sc*(tum ? 1-tumble*.92 : 1));
    _crRoot.updateMatrix();
    const stride=Math.sin(h.phase),amp=panic?1.02:ret?.8:.56;
    const swing=stride*amp;
    const hipY=b.legLen+.02, torsoY=hipY+b.torsoH*.5, headY=hipY+b.torsoH+b.headR*.9, shoulderY=hipY+b.torsoH-.06;
    // torso
    setCrowdPart(parts.torso,i,0,torsoY,0,-.06,0,0,b.torsoW,b.torsoH,b.torsoD);
    // head & hair
    setCrowdPart(parts.head,i,0,headY,.012*Math.sin(h.phase*.5),panic?-.08:0,0,0,b.headR,b.headR*1.05,b.headR);
    setCrowdPart(parts.hair,i,0,headY+b.headR*.44,-.018,0,0,0,b.headR*1.04,b.headR*.7,b.headR*1.04);
    // limbs (0 = left, 1 = right)
    for(let side=-1;side<=1;side+=2){
      const idx=i*2+(side<0?0:1);
      if(panic){
        setCrowdPart(parts.arm,idx,side*(b.torsoW*.5+b.armW*.36),shoulderY,.01,Math.PI+Math.sin(h.phase*1.05+side*1.5)*.42,0,side*(.58+.22*Math.sin(h.phase*1.3)),b.armW,b.armLen,b.armW);
      }else{
        setCrowdPart(parts.arm,idx,side*(b.torsoW*.5+b.armW*.36),shoulderY,0,-side*swing*.85,0,side*.1,b.armW,b.armLen,b.armW);
      }
      setCrowdPart(parts.leg,idx,side*b.torsoW*.25,hipY,0,side*swing*(panic?1.05:.72),0,0,b.legW,b.legLen,b.legW);
    }
  }
  for(const k in parts){const m=parts[k];if(m&&m.isInstancedMesh)m.instanceMatrix.needsUpdate=true}
}
function setCrowdPart(mesh,idx,px,py,pz,rx,ry,rz,sx,sy,sz){
  _crPart.position.set(px,py,pz);_crPart.rotation.set(rx,ry,rz);_crPart.scale.set(sx,sy,sz);_crPart.updateMatrix();
  _crMat.multiplyMatrices(_crRoot.matrix,_crPart.matrix);
  mesh.setMatrixAt(idx,_crMat);
}
