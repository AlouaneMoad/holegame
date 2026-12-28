// Fixed city details use the same palette as the movable props.
function detailRoof(b,type,def){
  if(!['house','barn','cottage','shop','apartment','office','hotel','warehouse','factory','mall','skyscraper'].includes(type))return;
  const m=M('metal','#798199'),dark=M('matte','#423451'),trim=M('matte','#eee3cb');
  if(type==='house'){
    const ridge=M('matte','#ab422a');
    for(const side of [-1,1])for(let i=1;i<=5;i++){
      const x=i*.121;
      b.box(ridge,x*side,1.336-x*.693,0,.022,.022,1.26);
    }
    b.box(trim,0,1.33,0,.052,.049,1.29);
    for(const x of [-.67,.67]){
      for(const z of [-.16,.16]){
        b.box(trim,x,.503,z,.01,.25,.019);
        b.box(trim,x,.386,z,.052,.027,.30);
      }
    }
    b.box(trim,.25,.48,.573,.014,.21,.016);
    b.box(trim,.25,.48,.573,.235,.013,.016);
    b.box(dark,.34,1.335,-.20,.135,.023,.135);
  }else if(['shop','apartment','office','hotel','warehouse','factory','mall','skyscraper'].includes(type)){
    // Derive the roof height from the model, including existing penthouses.
    let y=0;
    for(let i=1;i<b.pos.length;i+=3)if(Math.abs(b.pos[i-1])<.76&&Math.abs(b.pos[i+1])<.66)y=Math.max(y,b.pos[i]);
    if(y<1||['factory','skyscraper','mall'].includes(type))return;
    b.cyl(m,-.19,y+.142,-.12,.011,.021,.52,6);
    b.sphere(M('glow','#ff7259'),-.19,y+.40,-.12,.033,1,1,1,6);
    for(let k=0;k<3;k++)b.box(dark,-.19,y+.17+k*.095,-.12,.25-k*.05,.018,.021);
  }
}

PROPS.taxi={name:'Sky Cab',fp:.63,h:.79,rMin:.50,rMax:.6,build(b,p,rng,m){
  const gold=M('gloss','#ffab09'),glass=M('gloss','#132642'),tire=M('matte','#191425');
  b.box(tire,0,.18,0,.577,.157,1.18);
  b.box(gold,0,.321,0,.649,.26,1.278);
  b.box(gold,0,.464,.412,.596,.041,.415);
  b.box(glass,0,.54,-.056,.557,.244,.68);
  b.box(glass,0,.546,.301,.53,.26,.105,0,-.44);
  b.box(gold,0,.679,-.055,.564,.065,.645);
  b.box(tire,0,.718,-.049,.282,.035,.118);
  b.box(M('glow','#fff2a1'),0,.774,-.049,.234,.081,.093);
  for(const side of [-1,1]){
    b.box(m.metal,0,.219,side*.638,.644,.064,.054);
    b.box(gold,side*.287,.545,0,.029,.245,.064);
    b.box(gold,side*.339,.481,.272,.101,.064,.074);
    for(const z of [-.389,.397]){
      b.cyl(tire,side*.31,.153,z,.16,.16,.081,14,0,0,Math.PI/2);
      b.cyl(m.metal,side*.351,.153,z,.08,.08,.018,10,0,0,Math.PI/2);
    }
    b.cyl(m.glowWarm,side*.199,.354,.644,.064,.064,.039,12,Math.PI/2);
    b.box(M('glow','#ff3d45'),side*.2,.351,-.642,.145,.065,.036);
    for(let k=0;k<11;k++)for(let j=0;j<=1;j++){
      b.box((j+k)%2?tire:m.trim,.326*side,.303+.054*j,(k-5)*.054,.009,.053,.054);
    }
  }
  b.box(tire,0,.331,.648,.235,.094,.023);
}};
function makeStreet(b,th){
  const p=th.pal, half=levelInfo.cityHalf,diam=half*2, N=levelInfo.N;
  const curb=M('stone',p.curb),asphalt=M('road',th.id==='meadow'?'#6c616a':p.road);
  const lane=M('matte',p.line),paint=M('matte','#ecbe54'),gutter=M('metal','#373648');
  b.box(curb,0,-.424,0,diam,.863,diam);
  const length=levelInfo.roadHalf*2;
  b.box(asphalt,0,.019,0,length,.032,length);
  // Draw continuous traffic markings without stacking coplanar road surfaces.
  for(let i=0;i<=N;i++){
    const c=(i-N/2)*PITCH;
    for(let j=0;j<N;j++){
      const u=(j-(N-1)/2)*PITCH;
      for(const side of [-1,1]){
        const x=c+side*1.025;
        b.box(lane,x,.039,u,.033,.008,6.48);
        b.box(lane,u,.039,x,6.48,.008,.033);
        for(let k=-2;k<=2;k++){
          const v=c+k*.37,t=u+side*3.08;
          b.box(lane,v,.043,t,.218,.012,.483);
          b.box(lane,t,.043,v,.483,.012,.218);
        }
        for(let k=-2;k<=2;k++){
          const y=u+k*1.06;
          b.box(paint,c+side*.047,.038,y,.032,.01,.52);
          b.box(paint,y,.038,c+side*.047,.52,.01,.032);
        }
      }
      b.cyl(gutter,c-.45,.043,u+.76,.206,.206,.016,16);
      for(let k=-1;k<2;k++)b.box(M('metal','#9890a5'),c-.45,.055,u+.76+k*.072,.28,.012,.019);
    }
  }
  for(const sign of [-1,1]){
    const edge=sign*(half-.14);
    b.box(gutter,edge,.039,0,.18,.135,diam);
    b.box(gutter,0,.039,edge,diam,.135,.18);
    for(let j=-half+.67;j<half-.35;j+=1.24){
      b.box(paint,edge,.115,j,.18,.021,.63);
      b.box(paint,j,.115,edge,.63,.021,.18);
    }
  }
}
function dressBlocks(b,blocks,th,rng){
  const p=th.pal,night=isNightTheme(th);
  const seam=M('matte',p.terrain2),grass=M('matte',p.leaf[1]);
  const f=M('glow',night?'#e179ff':'#ffe8b7'),line=M('matte',p.curb);
  for(const {bx,bz} of blocks){
    for(let i=0;i<4;i++){
      const side=i%2?1:-1,axis=i>1;
      const pos=(d,v)=>[bx+(axis?d:v),bz+(axis?v:d)];
      for(let j=-3;j<=3;j++){
        const [x,z]=pos(3.44*side,j*.95);
        b.box(j%2?line:seam,x,.11,z,axis?.08:.57,.027,axis?.57:.08);
      }
      for(let j=-1;j<=1;j+=2){
        const [x,z]=pos(2.86*side,j*2.69);
        for(let k=-1;k<=1;k++){
          const cx=x+(axis?0:k*.14),cz=z+(axis?k*.14:0);
          b.box(grass,cx,.193,cz,.044,.096+rng()*.072,.05,0,.3,k*.38);
          b.sphere(f,cx,.264,cz,.034,1,.7,1,5);
        }
      }
      const [x,z]=pos(side*3.113,(rng()-.5)*4.52);
      if(rng()<.65&&objects.every(o=>(x-o.x)**2+(z-o.z)**2>(o.r+.35)**2)){
        let prop=pick(['tree_round','lamp','hydrant','bush','bench'],rng);
        if(th.id==='alpine')prop='tree_pine';
        if(th.id==='desert'||th.id==='harbor')prop='tree_palm';
        if(th.id==='candy')prop='tree_lollipop';
        if(th.id==='spooky')prop='tree_dead';
        if(night&&th.id!=='spooky')prop=pick(['bot','lamp','solar'],rng);
        spawnRngProp(prop,x,z,Y_WALK,rng,.93);
      }
    }
  }
  // Hover cabs travel along open streets. Every world starts near one.
  const {startX:x,startZ:z,N}=levelInfo;
  const taxi=(tx,tz,rot)=>{
    spawnProp('taxi',tx,tz,.56,rot,Y_ROAD,rng);
    const o=objects[objects.length-1];
    o.axis=rot===0?'z':'x';o.dir=rng()<.5?-1:1;o.speed=1.05+rng()*.74;
    o.phase=rng()*Math.PI*2;o.hover=.48;
    o.rot=rot+(o.dir<0?Math.PI:0);
  };
  taxi(x-3.12,z-.415,Math.PI/2);
  if(mode==='rush'||N>2){
    for(let i=0;i<=N;i++){
      if(mode!=='rush'&&i%2)continue;
      const k=(i-N*.5)*PITCH;
      if(i%2)taxi(k+.436,(rng()-.5)*levelInfo.roadHalf*1.5,0);
      else taxi((rng()-.5)*levelInfo.roadHalf*1.5,k+.435,Math.PI/2);
    }
  }
}


// Water catches a band of sunset light beyond the island. Silhouette towers
// are limited to the far banks so they never obstruct the player.
function decorateShore(b,th,rng){
  const half=levelInfo.cityHalf;
  const night=isNightTheme(th);
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.ShaderMaterial({
    uniforms:{clock:lightClock,edge:{value:half},a:{value:new THREE.Color(night?'#251854':'#66507e')},
      b:{value:new THREE.Color(night?'#29416f':'#456e98')},ray:{value:new THREE.Color(night?'#9e72ff':'#ffa585')}},
    vertexShader:`varying vec3 pos; void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:`varying vec3 pos;uniform vec3 a,b,ray; uniform float clock,edge;
      void main(){
        vec2 uv=mat2(.849,.529,-.529,.849)*pos.xz;
        float wave=sin(uv.y*13.+sin(uv.x*2.1-clock*1.2)+clock*1.4);
        float t=sin(uv.y*5.4+sin(uv.x+clock)+wave*.75+clock);
        float glint=smoothstep(.87,1.,t)*smoothstep(.42,1.,wave);
        float dist=max(abs(pos.x),abs(pos.z))-edge;
        vec3 col=mix(a,b,.44+t*.11+wave*.13);
        col+=ray*(.06+.78*glint)*(.52+.48*cos(uv.x*.25+.53));
        col=mix(col,a,smoothstep(0.,1.,1.-dist)*.68);
        col+=vec3(.22,.24,.32)*(1.-smoothstep(.06,.13,abs(dist-.19+t*.07)));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  sea.rotation.x=-Math.PI/2;sea.position.y=-.69;levelRoot.add(sea);
  const bank=M('matte',night?'#39315c':'#9885a4'),window=M('glow',night?'#b988f6':'#ffc497');
  for(let k=0;k<56;k++){
    const u=(rng()-.5)*half*3.34;
    const d=-half-7-rng()*16;
    const x=k%2?u:d,z=k%2?d:u;
    if(screenY(x,z)>-half*.23)continue;
    const h=1.5+rng()*7;
    b.box(bank,x,h*.5-1,z,2.75,h,2.61);
    if(k%2===0)b.box(bank,x,h-.8,z,1.91,1.34,1.9);
    for(let j=0;j<h-1.33;j+=.57){
      if(rng()<.67)b.box(window,x,j,z+1.31,2.44,.104,.03);
      if(rng()<.61)b.box(window,x+1.38,j,z,.03,.104,2.29);
    }
  }
  for(const sign of [-1,1]){
    for(let j=0;j<14;j++){
      const d=sign*(half+1.33+rng()*4),u=(rng()-.5)*half*2;
      b.cyl(M('matte','#ff6045'),j%2?d:u,-.51,j%2?u:d,.096,.19,.42,7);
      b.sphere(M('glow','#ffe899'),j%2?d:u,-.276,j%2?u:d,.082,1,1,1,6);
    }
  }
}

// World-space motes drift between streets and rooftops. The vertex shader
// bends their descent around the well and keeps their density independent of zoom.
let motes;
function atmosphere(th,rng){
  const snow=th.id==='alpine',night=isNightTheme(th);
  const colors=['#ffdc78','#ff8f42','#fff1c8','#ff77f4','#f3fbff','#ffdda2','#ff96bd','#ff994c','#ffef99','#99f8ff'];
  const geom=new THREE.BufferGeometry(),seeds=[];
  const count=(snow?3.65:1.13)*levelInfo.slabSize**2;
  for(let i=0;i<count;i++)seeds.push(rng(),rng(),rng());
  geom.setAttribute('position',new THREE.Float32BufferAttribute(seeds,3));
  const material=new THREE.ShaderMaterial({
    depthWrite:false,transparent:true,blending:night?THREE.AdditiveBlending:THREE.NormalBlending,
    uniforms:{time:lightClock,well:field,span:{value:levelInfo.slabSize},scale:{value:1},tint:{value:new THREE.Color(colors[curCfg.theme])},snow:{value:snow?1:0}},
    vertexShader:`
     uniform float time,scale,span,snow;
     uniform vec4 well;
     varying float phase;varying float opacity;
     void main(){
       float seed=position.y*91.3;
       float t=fract(position.y-time*(.055+.037*position.z+.08*snow));
       vec2 v=(position.xz-.5)*span;
       v+=vec2(sin(seed+time*.57)+.51*sin(2.*time+seed),cos(time*.68+position.x*71.))*.69;
       vec2 offset=v-well.xy;
       float d=length(offset)/well.z;
       float influence=1.-smoothstep(0.,2.1+well.w,d);
       float a=influence*1.95;
       v=well.xy+mat2(cos(a),-sin(a),sin(a),cos(a))*offset*(1.-influence*.58);
       phase=time*1.25+seed;
       opacity=(.68+.29*sin(phase))*sin(3.14*t)*smoothstep(.22,.72,d);
       gl_Position=projectionMatrix*viewMatrix*vec4(v.x,.32+t*5.6*(1.-influence),v.y,1.);
       gl_PointSize=clamp(scale*(.025+.047*position.x),1.6,11.);
     }`,
    fragmentShader:`
     uniform vec3 tint;
     uniform float snow;
     varying float phase;varying float opacity;
     void main(){
       vec2 p=gl_PointCoord-.5;
       float a=phase;
       p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
       p.x*=mix(1.7+.38*sin(phase*1.7),1.,snow);
       float alpha=opacity*(1.-smoothstep(.17,.5,length(p)));
       gl_FragColor=vec4(tint*1.4,alpha);
       #include <colorspace_fragment>
     }`
  });
  motes=new THREE.Points(geom,material);
  motes.frustumCulled=false;motes.renderOrder=7;levelRoot.add(motes);
}
