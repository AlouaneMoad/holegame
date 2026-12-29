// All gameplay lives in the XZ plane. Camera-space input and radar use the same basis.
const $ = id => document.getElementById(id);
const canvas=$('scene'), isTouch=matchMedia('(pointer:coarse)').matches;
const PITCH=9.2, ROAD_W=2.2, BLOCK_W=PITCH-ROAD_W;
const Y_LOT=.145, Y_WALK=.11, Y_ROAD=.04, Y_HOLE=.174;
const CAM_YAW=.557, pitch=.875, SP=Math.sin(pitch), CP=Math.cos(pitch);
// Camera yaw is mutable so the 3D view can orbit while input and radar stay screen-aligned.
let yaw=CAM_YAW, CY=Math.cos(yaw), SY=Math.sin(yaw);
function setYaw(v){yaw=v;CY=Math.cos(yaw);SY=Math.sin(yaw);}
// 2.5D is the classic fixed isometric angle. 3D Orbit sits at a similarly comfortable
// high pitch and normal zoom, but the camera can be orbited freely (mouse look, Q/E, right stick).
const VIEW_3D={pitch:.71,fov:36,height:1}, VIEW_25D={pitch:.8,fov:34,height:1};
const TILT_MIN=.5, TILT_MAX=1.05, ZOOM_MIN=.8, ZOOM_MAX=1.18;
let viewMode='2.5d', camYawTarget=CAM_YAW, camTiltTarget=VIEW_3D.pitch, camZoom=1, camZoomTarget=1, camKick=0, hitStop=0;
let pointerLocked=false, ignoreEscUntil=0, lockReleaseExpected=false;
const mouseLockSupported=!isTouch;
function requestMouseLock(){
  if(!mouseLockSupported||viewMode!=='3d'||state!=='playing'||pointerLocked)return;
  if(document.pointerLockElement===canvas)return;
  try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}
}
function releaseMouseLock(){
  if(document.pointerLockElement===canvas&&document.exitPointerLock){
    lockReleaseExpected=true;
    try{document.exitPointerLock();}catch(e){lockReleaseExpected=false;}
  }
}
function updateMouseLockUI(){
  const el=document.getElementById('mouseLock');if(!el)return;
  const show=mouseLockSupported&&viewMode==='3d'&&state==='playing'&&!pointerLocked;
  if(el.hidden===!show)return;el.hidden=!show;
}
function setViewMode(m){
  viewMode=m==='3d'?'3d':'2.5d';
  camYawTarget=CAM_YAW;
  if(viewMode==='3d')camTiltTarget=VIEW_3D.pitch;
  if(typeof save!=='undefined'){save.view=viewMode;save.viewV2=true;if(typeof persist==='function')persist();}
  if(viewMode==='2.5d')releaseMouseLock();else requestMouseLock();
  updateMouseLockUI();
  needsRepaint=true;
}
function toggleViewMode(){
  setViewMode(viewMode==='3d'?'2.5d':'3d');
  const msg=viewMode==='3d'?'3D Orbit · move mouse to look · wheel zooms · Esc frees the mouse':'View · 2.5D';
  if(typeof state!=='undefined'&&state==='playing'&&typeof callout==='function')callout(msg,1700);
  else if(typeof notify==='function')notify(msg);
  return viewMode;
}
// Pointer-locked look (mouse captured): raw movement deltas orbit the camera freely.
function orbitLook(dx,dy){
  camYawTarget-=dx*.0031;
  camTiltTarget=clamp(camTiltTarget+dy*.0022,TILT_MIN,TILT_MAX);
}
// 3D Orbit look: no clicking needed. The cursor's position around the screen centre
// turns the camera (edges = all the way round, centre = default angle) and tilts it.
function orbitToPointer(px,py){
  if(viewMode!=='3d')return;
  const rawX=clamp((px/innerWidth)*2-1,-1,1),rawY=clamp((py/innerHeight)*2-1,-1,1),dz=.1;
  const nx=Math.abs(rawX)<dz?0:Math.sign(rawX)*(Math.abs(rawX)-dz)/(1-dz);
  const ny=Math.abs(rawY)<dz?0:Math.sign(rawY)*(Math.abs(rawY)-dz)/(1-dz);
  camYawTarget=CAM_YAW-nx*Math.PI*.95;
  camTiltTarget=clamp(VIEW_3D.pitch+ny*.3,TILT_MIN,TILT_MAX);
}
const screenX=(x,z)=>x*CY-z*SY, screenY=(x,z)=>(x*SY+z*CY)*SP;
const input={x:0,y:0}, hole={x:0,z:0,r:START_R,rTarget:START_R,vx:0,vz:0},camFocus={x:0,z:0,r:START_R};
let state='home', sceneMode='menu',mode='campaign', currentLevel=1,botOn=false;
let renderer,scene,camera,hemi,sun,ambient,kick,levelRoot,curTheme,curPal,curCfg;
let viewW=innerWidth,viewH=innerHeight,dprCur=1,worldHeight=10,adaptive=1;
const CAM_FOV=34, CAM_PITCH=.80;
let camPitch=CAM_PITCH, camRoll=0, camDist=30, camLookY=.18;
const cutRay={value:new THREE.Vector2(.49,.79)};
let objects=[],falling=[],spinners=[],objectSeq=0,levelInfo={};
let elapsed=0,timeLeft=0,score=0,streak=0,lastEatAt=-99,totalEaten=0,buildingsEaten=0;
let holePulse=0,shake=0,swirlTime=0,pulseCooldown=0,magnet=0,round=1,roundEaten=0,maxChain=0,chainBroken=false,pulseWasCooling=false,clockHold=false;
const field={value:new THREE.Vector4(0,0,.72,0)}, lightClock={value:0};
const paletteCache=new Map(), unitGeometry=new Map();
function M(type,hex){
  const key=type+'|'+hex;
  if(!paletteCache.has(key)) paletteCache.set(key,{type,color:new THREE.Color(hex)});
  return paletteCache.get(key);
}
// One program per city and one draw per movable model. A surface attribute
// distinguishes lacquer, metal, luminous glass and terrain.
const surface={matte:0,gloss:1,metal:2,glow:3,paving:4,grass:5,road:6,stone:7,glass:8};
const cityNight={value:0};
const cityMaterial=new THREE.MeshPhongMaterial({vertexColors:true,shininess:26,specular:0x121222,fog:true});
cityMaterial.onBeforeCompile=shader=>{
  shader.uniforms.well=field;
  shader.uniforms.seconds=lightClock;
  shader.uniforms.night=cityNight;
  shader.uniforms.cutRay=cutRay;
  const vary='varying vec3 wPos; varying vec3 wNorm; varying float kind; varying vec2 edgeUV;\n';
  shader.vertexShader='attribute float surfaceKind; '+vary+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    wPos=(modelMatrix*vec4(position,1.)).xyz;
    wNorm=normalize(mat3(modelMatrix)*normal);
    kind=surfaceKind;
    edgeUV=uv;`);
  shader.fragmentShader=vary+`
    uniform vec4 well;
    uniform vec2 cutRay;
    uniform float seconds,night;
    float hash21(vec2 p){
      vec3 p3=fract(vec3(p.xyx)*.1031);
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noiseAt(vec2 v){
      vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
      return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
    }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 coord=wPos.xz;
    // Project back to the ground along the view ray. Cut away any
    // foreground facade that would hide the player, including tall towers.
    if(wPos.y>.22 && well.z>.1){
      vec2 under=coord-cutRay*(wPos.y-.174)-well.xy;
      float gap=length(under)/well.z;
      if(gap<1.14 && length(coord-well.xy)>well.z*.8){
        float keep=smoothstep(.98,1.14,gap);
        if(keep<.01||keep<hash21(floor(gl_FragCoord.xy))) discard;
      }
    }
    float seed=hash21(floor((wPos.xz+wPos.y*.17)*62.));
    vec3 N=normalize(wNorm);
    vec2 duv=min(edgeUV,1.-edgeUV);
    if(kind<2.5){
      float lip=1.-smoothstep(0.,.032,min(duv.x,duv.y));
      diffuseColor.rgb*=.91+.13*smoothstep(0.,1.9,wPos.y)+.05*seed;
      diffuseColor.rgb+=lip*(.019+.08*max(N.y,0.));
    }
    if(kind>3.5){
      float grain=hash21(floor(coord*135.));
      float worn=noiseAt(coord*3.);
      diffuseColor.rgb*=.8+.22*worn+grain*.18;
      if(kind<4.5){
        vec2 tile=abs(fract(coord*1.38+.5)-.5);
        float gap=smoothstep(.476,.497,max(tile.x,tile.y));
        diffuseColor.rgb*=1.-gap*.26;
      }else if(kind<5.5){
        diffuseColor.rgb*=.87+.24*noiseAt(coord*1.34)+.16*seed;
      }else if(kind<6.5){
        diffuseColor.rgb*=.78+.44*grain+.25*noiseAt(coord*5.);
      }
    }
  `).replace('#include <opaque_fragment>',`
    if(kind>2.5&&kind<3.5){
      outgoingLight=diffuseColor.rgb*1.67+.012;
      float gd=length(wPos.xz-well.xy)/max(.001,well.z);
      outgoingLight*=1.+1.5*(1.-smoothstep(1.,3.2+well.w*2.,gd))*(.62+.38*sin(seconds*4.5+wPos.y*2.5));
    }
    if(kind>.5 && kind<2.5){
       float side=abs(dot(N,vec3(.48,.73,.48)));
       float windowStripe=smoothstep(.93,1.,sin((edgeUV.y+edgeUV.x*.51)*6.283));
       outgoingLight+=vec3(.17,.11,.2)*side+vec3(.17,.115,.063)*windowStripe;
    }
    if(kind>7.5){
      vec3 sky=mix(vec3(.66,.82,1.),vec3(.28,.21,.70),night);
      vec3 band=mix(vec3(1.,.54,.22),vec3(.82,.13,.79),night);
      float reflected=sin(wPos.y*2.95+dot(wPos.xz,vec2(1.2,1.6)));
      vec3 coat=mix(sky,band,smoothstep(.12,1.,reflected));
      float spec=smoothstep(.74,.8,fract(edgeUV.y*.69+edgeUV.x*.41));
      outgoingLight=mix(outgoingLight,coat,.16+spec*.23);
      outgoingLight*=.74+.26*smoothstep(.0,.095,min(duv.x,duv.y));
    }
    if(kind>5.5&&kind<6.5){
      vec2 street=mat2(.849,.529,-.529,.849)*wPos.xz;
      float wet=noiseAt(street*vec2(3.7,.62));
      float flicker=.72+.25*sin(street.x*.85+street.y*.12);
      vec3 reflection=mix(vec3(.085,.026,.011),mix(vec3(.018,.083,.19),vec3(.20,.021,.124),flicker),night);
      outgoingLight+=reflection*wet*wet*(.82+.18*seed);
    }
    float d=length(wPos.xz-well.xy)/max(.001,well.z);
    float violet=(1.-smoothstep(.72,2.16+well.w,d))*(1.-smoothstep(0.,well.z*1.7,wPos.y));
    outgoingLight+=vec3(.28,.034,.76)*violet*(.81+.19*sin(seconds*7.+wPos.z*7.));
    #include <opaque_fragment>`);
};
// Cache only unit shapes, never scene-sized geometry.
function geometry(key,create){
  let g=unitGeometry.get(key);
  if(!g){g=create();unitGeometry.set(key,g)}
  return g;
}
const _normalMatrix=new THREE.Matrix3(),_p=new THREE.Vector3(),_n=new THREE.Vector3();
class Builder{
  constructor(){this.pos=[];this.nor=[];this.uv=[];this.col=[];this.styles=[];this.faces=[]}
  add(mat,g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
    const offset=this.pos.length/3, attrs=g.attributes, c=mat.color;
    _bm.compose(_bv.set(x,y,z),_bq.setFromEuler(_be.set(rx,ry,rz)),_bs.set(sx,sy,sz));
    _normalMatrix.getNormalMatrix(_bm);
    for(let i=0;i<attrs.position.count;i++){
      _p.fromBufferAttribute(attrs.position,i).applyMatrix4(_bm);
      _n.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(_normalMatrix);
      this.pos.push(_p.x,_p.y,_p.z);this.nor.push(_n.x,_n.y,_n.z);
      this.uv.push(attrs.uv?attrs.uv.getX(i):.5,attrs.uv?attrs.uv.getY(i):.5);
      this.col.push(c.r,c.g,c.b);
      this.styles.push(surface[mat.type]||0);
    }
    if(g.index)for(let i=0;i<g.index.count;i++)this.faces.push(offset+g.index.array[i]);
    else for(let i=0;i<attrs.position.count;i++)this.faces.push(offset+i);
  }
  box(m,x,y,z,w,h,d,ry=0,rx=0,rz=0){this.add(m,GEO.box,x,y,z,rx,ry,rz,w,h,d)}
  cyl(m,x,y,z,rt,rb,h,seg=12,rx=0,ry=0,rz=0){
    const r=Math.max(rt,rb)||1;
    const g=geometry('c'+[seg,rt/r,rb/r],()=>new THREE.CylinderGeometry(rt/r,rb/r,1,seg));
    this.add(m,g,x,y,z,rx,ry,rz,r,h,r);
  }
  cone(m,x,y,z,r,h,seg=8,ry=0,rx=0,rz=0){this.cyl(m,x,y,z,0,r,h,seg,rx,ry,rz)}
  pyr(m,x,y,z,w,h,d,ry=0){this.add(m,GEO.cone4,x,y,z,0,Math.PI/4+ry,0,w*Math.SQRT2,h,d*Math.SQRT2)}
  sphere(m,x,y,z,r,sx=1,sy=1,sz=1,seg=10){
    this.add(m,geometry('s'+seg,()=>new THREE.SphereGeometry(1,seg,Math.max(6,seg-2))),x,y,z,0,0,0,r*sx,r*sy,r*sz)
  }
  dome(m,x,y,z,r,sx=1,sy=1,sz=1){this.add(m,GEO.dome,x,y,z,0,0,0,r*2*sx,r*2*sy,r*2*sz)}
  torus(m,x,y,z,R,tube,rx=0,ry=0,rz=0,arc=Math.PI*2,seg=18){this.add(m,new THREE.TorusGeometry(R,tube,8,seg,arc),x,y,z,rx,ry,rz)}
  prism(m,x,y,z,w,h,d,ry=0){this.add(m,GEO.prism,x,y,z,0,ry,0,w,h,d)}
  build({cast=true,receive=true}={}){
    const g=new THREE.BufferGeometry();
    for(const [attr,src,size] of [['position',this.pos,3],['normal',this.nor,3],['color',this.col,3],['uv',this.uv,2],['surfaceKind',this.styles,1]])g.setAttribute(attr,new THREE.Float32BufferAttribute(src,size));
    g.setIndex(this.faces);g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,cityMaterial);mesh.castShadow=cast;mesh.receiveShadow=receive;
    const group=new THREE.Group();group.add(mesh);return group;
  }
}
let postTarget,postScene,postCamera,postMat;
function initScene(){
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.info.autoReset=false;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();
  scene.fog=new THREE.Fog(0xd9f2ff,60,240);
  camera=new THREE.PerspectiveCamera(CAM_FOV,1,.2,520);
  hemi=new THREE.HemisphereLight();ambient=new THREE.AmbientLight();
  kick=new THREE.DirectionalLight(0xffb08b,1.03);kick.position.set(-4,2,-5);
  sun=new THREE.DirectionalLight(0xffe2b4,2.3);sun.castShadow=true;
  sun.shadow.mapSize.set(isTouch?1024:2048,isTouch?1024:2048);
  Object.assign(sun.shadow.camera,{near:1,far:120,left:-27,right:27,top:27,bottom:-27});
  sun.shadow.normalBias=.018;sun.shadow.bias=-.00018;
  scene.add(hemi,ambient,kick,sun,sun.target);
  makeWell();initPost();refreshSize();
  addEventListener('resize',refreshSize);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pauseGame();$('graphicsError').hidden=false});
  canvas.addEventListener('webglcontextrestored',()=>{$('graphicsError').hidden=true;refreshSize()});
}
function lightDistrict(){
  const th=curTheme,p=curPal,night=isNightTheme(th);
  scene.background=new THREE.Color(p.fog);
  if(!scene.fog)scene.fog=new THREE.Fog(p.fog,60,240);
  scene.fog.color.set(p.fog);
  cityNight.value=night?1:0;
  if(th.art){
    // The fifteen story worlds carry their own complete lighting rigs.
    hemi.color.set(p.light.hemiSky);hemi.groundColor.set(p.light.hemiGround);hemi.intensity=p.light.hemiI;
    ambient.color.set(p.light.hemiSky);ambient.intensity=p.light.amb;
    sun.color.set(p.light.sun);sun.intensity=p.light.sunI;
    kick.color.set(p.accent[0]);kick.intensity=night?1.55:1.25;
  }else{
    hemi.color.set(night?p.light.hemiSky:'#eedaff');
    hemi.groundColor.set(night?'#644e84':'#d7989e');
    hemi.intensity=night?1.49:1.38;
    ambient.color.set(night?'#c9bcee':'#aac6ff');ambient.intensity=night?.48:.53;
    sun.color.set(night?p.light.sun:'#ffd092');
    sun.intensity=night?2.5:3.22;
    kick.color.set(night?'#ad6eff':'#ff9066');kick.intensity=night?1.56:1.33;
  }
  sun.position.set(-23,36,16);sun.target.position.set(0,0,0);
  const size=levelInfo.cityHalf*1.37+.8;
  Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size});
  sun.shadow.camera.updateProjectionMatrix();
  sun.target.updateMatrixWorld();
}
function initPost(){
  if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float'))return;
  postTarget=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:true,samples:Math.min(2,renderer.capabilities.maxSamples)});
  postTarget.depthTexture=new THREE.DepthTexture(1,1);
  postScene=new THREE.Scene();postCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  postMat=new THREE.ShaderMaterial({
    uniforms:{frame:{value:postTarget.texture},depthMap:{value:postTarget.depthTexture},pixel:{value:new THREE.Vector2()},amount:{value:1}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D frame,depthMap;
      uniform vec2 pixel; uniform float amount;
      varying vec2 v;
      void main(){
        vec3 c=texture2D(frame,v).rgb;
        float z=texture2D(depthMap,v).r;
        float ao=0.;
        vec3 bloom=vec3(0.);
        vec3 soft=vec3(0.);
        for(int i=0;i<10;i++){
          float k=float(i);
          float a=k*2.4;
          vec2 axis=vec2(cos(a),sin(a));
          vec2 p=v+axis*(2.+k*.82)*pixel;
          float dz=(z-texture2D(depthMap,p).r)*175.;
          ao+=smoothstep(.07,.19,dz)*(1.-smoothstep(.44,1.5,dz));
          vec3 b=texture2D(frame,p).rgb;
          bloom+=max(b-.74,0.);
          soft+=b;
        }
        float blur=smoothstep(.31,.56,abs(v.y-.495));
        c=mix(c,soft*.1,blur*.48*amount);
        c=c*(1.-ao*.048)+bloom*.025;
        c=c/(1.+max(c-.68,0.)*.73);
        c=mix(vec3(dot(c,vec3(.22,.7,.08))),c,1.085);
        c+=vec3(.011,.005,.024)*max(0.,1.-c.g*3.);
        c*=1.-.39*dot(v-.5,v-.5);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),postMat);quad.frustumCulled=false;postScene.add(quad);
}
function usePost(){return !!postTarget&&save.quality!=='Performance'&&(save.quality==='Cinematic'||(!isTouch&&adaptive>.74))}
function refreshSize(){
  viewW=Math.max(1,innerWidth);viewH=Math.max(1,innerHeight);
  const maxPixels=save.quality==='Cinematic'?6400000:save.quality==='Performance'?1370000:2800000;
  const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(maxPixels/(viewW*viewH)));
  dprCur=dpr*(save.quality==='Auto'?adaptive:1);
  needsRepaint=true;
  renderer.setPixelRatio(dprCur);renderer.setSize(viewW,viewH,false);
  if(postTarget){
    const w=canvas.width,h=canvas.height;
    postTarget.setSize(w,h);postMat.uniforms.pixel.value.set(1/w,1/h);
  }
}
function renderScene(){
  renderer.info.reset();
  if(usePost()){
    renderer.setRenderTarget(postTarget);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(postScene,postCamera);
  }else renderer.render(scene,camera);
}
function updateGameCamera(dt,snap=false){
  const is3d=viewMode==='3d';
  // 3D view: orbit the camera with Q/E, the right stick or the left/right bumpers.
  if(is3d&&!snap&&dt>0){
    let yr=0;
    if(typeof keys!=='undefined'&&keys)yr=(keys.has('KeyQ')?1:0)-(keys.has('KeyE')?1:0);
    if(!yr&&typeof padYaw==='number')yr=padYaw;
    if(yr)camYawTarget+=clamp(yr,-1,1)*dt*1.85;
  }
  if(is3d){
    const dy=camYawTarget-yaw;
    if(snap)setYaw(camYawTarget);
    else if(Math.abs(dy)>1e-4)setYaw(yaw+dy*(1-Math.exp(-dt*6.5)));
  }else if(Math.abs(yaw-CAM_YAW)>1e-4){
    if(snap||dt<=0)setYaw(CAM_YAW);else setYaw(yaw+(CAM_YAW-yaw)*(1-Math.exp(-dt*6.5)));
  }
  const response=snap?1:1-Math.exp(-dt*7.8);
  camFocus.x+=(hole.x+hole.vx*.12-camFocus.x)*response;
  camFocus.z+=(hole.z+hole.vz*.12-camFocus.z)*response;
  camFocus.r+=(hole.r-camFocus.r)*(snap?1:1-Math.exp(-dt*3.65));
  const aspect=viewW/viewH;
  const growth=(7.75+3.24*camFocus.r)*(is3d?VIEW_3D.height:1);
  let targetH=growth;
  if(mode==='chaos')targetH=clamp(17+camFocus.r*1.35,18,30);
  if(mode==='rival'&&levelInfo.roadHalf){
    // Rival arenas start close enough to read your own well, then pull back as the city wakes up.
    const span=levelInfo.roadHalf*2+2.5;
    const targetR=rivalCfg.format==='race'?levelInfo.goal:START_R+5.5;
    const prog=clamp((camFocus.r-START_R)/Math.max(.6,targetR-START_R),0,1);
    targetH=Math.max(targetH,span*(.45+.21*prog)*(is3d?VIEW_3D.height:1));
  }
  camKick*=Math.exp(-dt*7.5);
  if(snap)camZoom=camZoomTarget;
  else camZoom+=(camZoomTarget-camZoom)*(1-Math.exp(-dt*7));
  // Mouse-wheel zoom is 3D Orbit only and clamped so the playfield never breaks.
  targetH*=clamp(1+camKick,.82,1.14)*(is3d?camZoom:1);
  const targetHAdjusted=targetH*Math.max(1,Math.min(mode==='rival'?2.25:2.3,.93/aspect));
  if(snap)worldHeight=targetHAdjusted;else worldHeight+=(targetHAdjusted-worldHeight)*(1-Math.exp(-dt*(is3d?3.4:2.9)));
  const speed=Math.hypot(hole.vx,hole.vz),maxSpeed=5.3+hole.r*1.4;
  const rush=clamp(speed/(maxSpeed+.01),0,1);
  shake*=Math.exp(-dt*9);
  const reduced=save.reduced;
  // 2.5D keeps its original living lens. 3D Orbit stays calm: the user owns the angle.
  const wantPitch=is3d
    ? camTiltTarget-(reduced?0:.016*Math.min(1,holePulse))
    : VIEW_25D.pitch-(reduced?0:.028*rush+.012*Math.min(1,holePulse))+(reduced?0:.018*Math.sin(swirlTime*.27));
  camPitch+=(wantPitch-camPitch)*(snap?1:1-Math.exp(-dt*3.2));
  const baseFov=is3d?VIEW_3D.fov:VIEW_25D.fov;
  const fov=Math.max(26,baseFov+(reduced?0:is3d?(rush*1.4+holePulse*2.2):(rush*2.1+holePulse*2.8)));
  camera.fov+=(fov-camera.fov)*(snap?1:1-Math.exp(-dt*6));
  camera.aspect=aspect;
  camDist=(worldHeight*.5)/Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
  const wobble=reduced?0:shake*worldHeight*.024;
  const sx=(Math.random()-.5)*2*wobble, sz=(Math.random()-.5)*2*wobble;
  const fx=camFocus.x+hole.vx*.10+sx, fz=camFocus.z+hole.vz*.10+sz;
  const cy=Math.cos(camPitch),sy=Math.sin(camPitch);
  // 2.5D keeps its slight orbiting swing; 3D Orbit stays rock steady unless the player turns it.
  const drift=reduced?0:(is3d?0:.018*Math.sin(swirlTime*.21));
  const dx=SY*cy+CY*drift, dz=CY*cy-SY*drift;
  camera.position.set(fx+dx*camDist,.18+sy*camDist,fz+dz*camDist);
  camLookY=.18;
  camera.up.set(0,1,0);
  camera.lookAt(fx,camLookY,fz);
  const wantRoll=reduced?0:(is3d?0:clamp((hole.vx*CY-hole.vz*SY)/maxSpeed,-1,1)*.017);
  camRoll+=(wantRoll-camRoll)*(snap?1:1-Math.exp(-dt*4));
  camera.rotateZ(camRoll);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  cutRay.value.set(SY,CY).multiplyScalar(cy/sy);
  if(scene.fog){scene.fog.near=camDist*(is3d?.9:1.5);scene.fog.far=camDist*(is3d?3.6:4.2)}
  if(motes){
    motes.visible=!save.reduced&&save.quality!=='Performance';
    motes.material.uniforms.scale.value=canvas.height/worldHeight;
  }
}
function clearLevel(){
  if(sceneMode==='menu'&&film)discardFilm();
  clearChaos();
  if(levelRoot){
    scene.remove(levelRoot);
    levelRoot.traverse(o=>{
      if(o.geometry&&o.geometry!==well?.geometry)o.geometry.dispose();
      if(o.material&&o.material!==cityMaterial&&o.material!==wellMat)o.material.dispose();
      if(o.isInstancedMesh)o.dispose();
    });levelRoot=null;
  }
  if(typeof clearRivalWorld==='function')clearRivalWorld();
  if(typeof clearCrowd==='function')clearCrowd();
  if(typeof clearShockwaves==='function')clearShockwaves();
  objects=[];falling=[];spinners=[];objectSeq=0;camKick=0;hitStop=0;
}
