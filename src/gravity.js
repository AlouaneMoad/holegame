let well,wellMat,markers,shards;
const dummy=new THREE.Object3D(), debris=[],dustColor=new THREE.Color(),shockwaves=[];
const TAU=Math.PI*2;
function makeWell(){
  const def=skinById(typeof save!=='undefined'?save.skin:'ion').colors;
  wellMat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{seconds:lightClock,pulse:{value:0},pull:{value:0},
      cAura:{value:new THREE.Vector3(...def.cAura)},cA:{value:new THREE.Vector3(...def.cA)},
      cB:{value:new THREE.Vector3(...def.cB)},cC:{value:new THREE.Vector3(...def.cC)},cD:{value:new THREE.Vector3(...def.cD)}},
    vertexShader:`varying vec2 area;
      void main(){area=(uv-.5)*6.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 area;
      uniform float seconds,pulse,pull;
      uniform vec3 cAura,cA,cB,cC,cD;
      float gauss(float x,float s){return exp(-x*x*s);}
      void main(){
        vec2 p=area;
        float r=length(p);
        if(r>1.66&&pull<=0.)discard;
        float a=atan(p.y,p.x);
        float t=seconds*1.58;
        float eddy=sin(a*4.-t*1.25+r*6.)*.012+sin(a*9.+t*.8)*.008;
        float flow=.5+.5*sin(3.*a-t*2.+r*9.);
        float u=r+eddy;
        float spiral=sin(a*3.+r*17.-t*2.+sin(a*4.-r*5.+t));
        float wind=pow(.5+.5*spiral,6.)*gauss(r-.95,15.);
        float core=gauss(u-.974,2300.);
        float flare=gauss(u-.975,92.);
        float aura=gauss(r-.98,13.);
        float line=gauss(u-1.09-.024*spiral,3400.)*smoothstep(.16,.8,flow);
        float halo=gauss(u-.85-.073*flow,1700.);
        vec3 col=vec3(.002,.0003,.006)+cAura*aura;
        col+=cA*(flare+wind*.47)*(1.+pulse+pull);
        col+=cB*(halo*.55+line);
        col+=cC*core*(.76+flow*.47);
        col+=cD*gauss(u-1.028,10000.)*(.14+.65*flow);
        float alpha=1.-smoothstep(.995,1.49,r);
        float sparks=pow(max(0.,sin(a*31.+t*2.5+sin(r*6.))),16.)*gauss(r-1.13-.12*sin(a*5.-t),800.);
        col+=cC*.85*sparks;
        // Inward rim flash on every gulp so small bites still ping the well.
        float rim=pulse*(gauss(r-.995,1500.)*.9+gauss(r-1.06,520.)*.55);
        col+=cD*rim*1.5+cC*rim*.35;
        if(pull>0.){
          float wave=gauss(r-(1.+(1.-pull)*1.65),75.)*sqrt(pull);
          float suction=pow(.5+.5*sin(a*15.+r*3.-t*4.),10.)*pull*(1.-smoothstep(1.,2.6,r))*smoothstep(.85,1.,r);
          col+=cD*(wave*1.1+suction*.8);
          alpha=max(alpha,.86*wave+.65*suction);
        }
        gl_FragColor=vec4(col,alpha);
        #include <colorspace_fragment>
      }`
  });
  well=new THREE.Mesh(new THREE.PlaneGeometry(6,6),wellMat);
  well.rotation.x=-Math.PI/2;well.renderOrder=4;well.visible=false;scene.add(well);
  shards=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial({color:0xffffff}),220);
  shards.count=0;shards.frustumCulled=false;shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(shards);
}
function shockwave(x,z,color='#d18aff',radius=2,strong=1){
  if(!levelRoot||save.reduced)return;
  if(shockwaves.length>22){const old=shockwaves.shift();old.mesh.parent?.remove(old.mesh);old.mesh.geometry.dispose();old.mat.dispose()}
  const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.82,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
  const mesh=new THREE.Mesh(new THREE.RingGeometry(.7,1,52),mat);
  mesh.rotation.x=-Math.PI/2;mesh.position.set(x,Y_HOLE+.035,z);mesh.scale.setScalar(radius*.35);mesh.renderOrder=5;
  levelRoot.add(mesh);
  shockwaves.push({mesh,mat,radius,t:0,dur:.48+.18*strong});
}
function clearShockwaves(){
  for(const s of shockwaves){s.mesh.parent?.remove(s.mesh);s.mesh.geometry.dispose();s.mat.dispose()}
  shockwaves.length=0;
}
function updateShockwaves(dt){
  for(let i=shockwaves.length-1;i>=0;i--){
    const s=shockwaves[i];s.t+=dt;
    const t=s.t/s.dur;
    if(t>=1){s.mesh.parent?.remove(s.mesh);s.mesh.geometry.dispose();s.mat.dispose();shockwaves.splice(i,1);continue}
    const e=1-(1-t)**2.2;
    s.mesh.scale.setScalar(s.radius*(.35+e*1.25));
    s.mat.opacity=(1-t)*(1-t)*.85;
  }
}
function updateWell(dt){
  holePulse*=Math.exp(-dt*7.5);
  const rr=hole.r*(1+holePulse*(.06+.03*Math.min(1,hole.r/3)));
  well.position.set(hole.x,Y_HOLE,hole.z);
  well.scale.setScalar(rr);
  wellMat.uniforms.pulse.value=holePulse;
  wellMat.uniforms.pull.value=magnet;
  field.value.set(hole.x,hole.z,rr,magnet);
  lightClock.value=swirlTime;
  updateMarkers(dt);
  updateSparks(dt);
  updateShockwaves(dt);
}
function clearSparks(){debris.length=0;shards.count=0}
function burst(o){
  const big=o.kind==='building';
  const heavy=big||o.r>=.8||o.type==='taxi';
  const n=save.reduced?0:heavy?Math.round(15+Math.min(20,o.r*8)):Math.round(5+o.r*5);
  for(let k=0;k<n;k++){
    if(debris.length>=200)debris.shift();
    debris.push({angle:Math.random()*TAU,r:(.68+Math.random()*.48)*hole.r,t:0,dur:.34+Math.random()*.54,
      height:(.35+Math.random())*(heavy?1.5:.8),s:(.02+Math.random()*.045)*(heavy?1.5+.4*Math.min(1,o.r):1),
      color:pick(['#ffd04b','#ffd5a1','#deb8ff','#903cff','#ffffff'],Math.random)});
  }
}
function updateSparks(dt){
  let j=0;
  function draw(x,y,z,angle,size,col){
    dummy.position.set(x,y,z);dummy.scale.set(size,size*1.75,size);
    dummy.rotation.set(angle,.24+angle,angle*2.1);dummy.updateMatrix();
    shards.setMatrixAt(j,dummy.matrix);shards.setColorAt(j,dustColor.set(col));j++;
  }
  for(let i=debris.length-1;i>=0;i--){
    const e=debris[i],t=(e.t+=dt)/e.dur;
    if(t>=1){debris.splice(i,1);continue}
    const a=e.angle+t*2.75,r=e.r*(1-t*t);
    draw(hole.x+Math.cos(a)*r,.2+Math.sin(t*Math.PI)*e.height,hole.z+Math.sin(a)*r,a,e.s*(1-t*t),e.color);
  }
  if(chaos?.power&&!save.reduced){
    const power=chaos.power,vortex=power==='tornado';
    const colors=['#ff466e','#ffb235','#ffe979','#66ffac','#61ceff','#b568ff'];
    // Keep mutation feedback in the same instanced draw as the bite debris.
    for(let i=0;i<20&&j<219;i++){
      const t=(swirlTime*1.56+i/20)%1,theta=TAU*(t*1.85+i*.5)+swirlTime*3;
      const radius=hole.r*(1.1+.35*t)+(vortex?t*1.85:0);
      const x=hole.x+Math.cos(theta)*radius,z=hole.z+Math.sin(theta)*radius;
      const wake=power==='sugar'||power==='turbo';
      draw(x-(wake?hole.vx*t*.33:0),.31+(vortex?2.8*t:t*.64),z-(wake?hole.vz*t*.33:0),theta,
        hole.r*(vortex?.062:.04)*(1-t*.63),power==='sugar'?colors[i%colors.length]:mutations[power].color);
    }
  }
  if(!save.reduced)for(let k=0;k<18&&j<220;k++){
    const t=(swirlTime*.84+k*.743)%1,a=k*17-t*2.3;
    const r=hole.r*(.94+(1-t)*.36);
    draw(hole.x+Math.cos(a)*r,.2+Math.sin(t*Math.PI)*.19*hole.r,hole.z+Math.sin(a)*r,a,hole.r*(.012+magnet*.012)*Math.sin(t*Math.PI),k%3?'#ca86ff':'#fff0cf');
  }
  shards.count=j;shards.instanceMatrix.needsUpdate=true;
  if(shards.instanceColor)shards.instanceColor.needsUpdate=true;
}
function makeMarkers(){
  // Instance colours identify a locked object, a bite, or a time bonus.
  const plane=new THREE.PlaneGeometry(2,2);
  plane.rotateX(-Math.PI/2);
  // tint: r = cab, g = newly-edible flash, b = edible.
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:lightClock},
    vertexShader:`varying vec2 p;varying vec3 tint;
      void main(){p=uv*2.-1.;tint=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;varying vec3 tint;uniform float time;
      void main(){
        float ang=time*(.42+(tint.r+tint.g)*.75);
        vec2 q=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*p;
        float r=length(q);
        float on=step(.5,tint.b);
        float a=(1.-smoothstep(.06,.89,r))*(.34+.2*on)+tint.g*(1.-smoothstep(.0,.95,r))*.24;
        float edge=1.-smoothstep(.016,.043,abs(r-mix(.806,.69,on)));
        float parts=smoothstep(.0,.24,cos(atan(q.y,q.x)*4.));
        // Locked targets keep a quiet dashed neutral ring; edible ones rotate bright.
        float locked=(1.-on)*max(parts,.02)*.62;
        float live=on*max(parts,tint.r)*.95;
        float ring=edge*max(live,locked)*(.82+.18*sin(time*4.2+r*3.));
        vec3 ringCol=mix(vec3(.66,.62,.84),vec3(.66,.94,1.),on);
        ringCol=mix(ringCol,vec3(1.7,.83,.054),tint.r);
        ringCol=mix(ringCol,vec3(1.9,1.7,1.5),step(.5,tint.g));
        vec3 color=mix(vec3(.023,.005,.046),ringCol,ring);
        gl_FragColor=vec4(color,max(a,ring*.86));
        #include <colorspace_fragment>
      }`
  });
  markers=new THREE.InstancedMesh(plane,mat,objects.length);
  markers.frustumCulled=false;markers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  markers.renderOrder=1;levelRoot.add(markers);
}
function updateMarkers(dt=0){
  let j=0;
  dummy.rotation.set(0,0,0);
  for(const o of objects){
    const cab=o.type==='taxi';
    const edible=o.r<=edibleLimit();
    if(edible&&!o._edible){o._edible=true;o._flash=.85;}
    else if(!edible)o._edible=false;
    if(o._flash>0)o._flash=Math.max(0,o._flash-dt*3.1);
    const r=o.r*(cab?1.77:1.77+(o._flash||0)*.22);
    dummy.position.set(o.x,o.y0+.012,o.z);dummy.scale.set(r,1,r);dummy.updateMatrix();
    markers.setMatrixAt(j,dummy.matrix);
    const visible=save.targets||cab;
    markers.setColorAt(j,dustColor.setRGB(cab?1:0,o._flash||0,visible&&(edible||cab)?1:0));j++;
  }
  markers.count=j;markers.instanceMatrix.needsUpdate=true;
  if(markers.instanceColor)markers.instanceColor.needsUpdate=true;
}
function gravityPulse(){
  if(state!=='playing'||pulseCooldown>0)return;
  if(mode==='chaos')counterAttack();
  pulseCooldown=7;magnet=1;pulseWasCooling=true;
  holePulse=1;vibrate(30);
  shockwave(hole.x,hole.z,'#d18aff',hole.r*3.1,1.1);
  if(typeof sfx!=='undefined'&&sfx.pulse)sfx.pulse();
  $('tip').textContent='';
}
function moveTargets(dt){
  magnet=Math.max(0,magnet-dt*1.12);
  pulseCooldown=Math.max(0,pulseCooldown-dt);
  for(const o of objects){
    if(o.type==='taxi'){
      const edge=levelInfo.bound-.72;
      o[o.axis]+=o.dir*o.speed*dt;
      if(Math.abs(o[o.axis])>edge){
        o[o.axis]=clamp(o[o.axis],-edge,edge);o.dir*=-1;o.rot+=Math.PI;
      }
      o.hover=.46+Math.sin(swirlTime*2.76+o.phase)*.107;
      o.group.position.set(o.x,o.y0+o.hover,o.z);
      o.group.rotation.set(.05*Math.sin(swirlTime*1.97),o.rot,.08*Math.cos(swirlTime*2.55+o.phase));
    }
  }
}
