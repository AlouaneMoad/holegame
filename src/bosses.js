// One entry in campaign world order. Attack order also determines the enrage pattern.
const BOSS_BOOK = [
  ['Haywire','tractor','#ed3f35','#ffe867','rush stomp',2],
  ['The Wrecker','roller','#ff7a2e','#90faff','cross rush',2],
  ['Claw Admiral','crab','#fa4235','#ffd245','fork tide',2],
  ['Overdrive','mech','#ffb012','#48faff','stomp cross',2],
  ['Avalanche','yeti','#acddff','#2af7fd','tide stomp',2],
  ['Scarab King','scarab','#e8a03e','#2ffff4','rush fork',2],
  ['King Crumble','cake','#ff689d','#fff09d','fork stomp',2],
  ['Jack O’Doom','pumpkin','#f9761f','#c5ff2c','cross tide',2],
  ['Tin Major','toy','#3c81ff','#ffec46','stomp rush cross',3],
  ['Ion Warden','orbiter','#b4bfff','#57faff','tide cross fork',3],
  ['Kraken Jack','kraken','#ae55e7','#feea82','fork cross tide',3],
  ['Rumble Rex','rex','#68b62c','#fff47b','rush stomp fork',3],
  ['Thunderhead','cloud','#dcdfff','#ffc640','stomp fork tide',3],
  ['Iron Sheriff','train','#a05831','#ffdc5d','rush cross rush',3],
  ['The Angler','angler','#139baa','#d2ff6a','tide fork stomp',3],
  ['Atlas Prime','atlas','#ebcf8b','#98ffff','cross stomp rush',3],
  ['Night Talon','samurai','#7534cd','#ff6575','fork rush cross',3],
  ['Magmaw','volcano','#742e42','#ff8429','stomp tide fork',3],
  ['Director X','camera','#ff365b','#ffe379','cross fork rush',3],
  ['Glitch','pixel','#26dfcd','#ff72e0','rush tide cross',3],
  ['Queen Buzz','bee','#ffb916','#abffff','fork rush tide',3],
  ['Bloom Fang','fox','#fff1de','#ff4385','tide rush fork',3],
  ['Northstar','stag','#307da8','#68ffc4','cross tide stomp',3],
  ['Lunar Lander','rocket','#dfedf6','#57cfff','stomp cross tide rush',3],
  ['The First Hole','nexus','#653ae3','#ffcd56','fork cross rush tide stomp',4]
].map(([name,model,color,light,pattern,hp],world)=>({name,model,color,light,pattern:pattern.split(' '),hp,world}));

// A bevel on the plates catches the skyline and the violet light from below.
// Merge small details per joint, so an articulated boss uses just a few draws.
function plate(b,m,x,y,z,w,h,d,round=.1,rz=0,rx=0,ry=0){
  const g=new THREE.BoxGeometry(w,h,d,5,5,5), p=g.attributes.position,n=g.attributes.normal;
  const r=Math.min(round,Math.min(w,h,d)*.49);
  const a=new THREE.Vector3(),q=new THREE.Vector3(),v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    a.fromBufferAttribute(p,i);
    q.set(clamp(a.x,r-w/2,w/2-r),clamp(a.y,r-h/2,h/2-r),clamp(a.z,r-d/2,d/2-r));
    v.subVectors(a,q).normalize();
    n.setXYZ(i,v.x,v.y,v.z);q.addScaledVector(v,r);p.setXYZ(i,q.x,q.y,q.z);
  }
  b.add(m,g,x,y,z,rx,ry,rz);g.dispose();
}
function enamel(arena){
  const m=new THREE.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x55444f});
  m.onBeforeCompile=s=>{
    s.uniforms.arena={value:arena?1:0};s.uniforms.well=field;s.uniforms.cutRay=cutRay;
    s.vertexShader='attribute float surfaceKind; varying float coat; varying vec3 worldPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      coat=surfaceKind;
      worldPoint=(modelMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader='uniform float arena; uniform vec4 well; uniform vec2 cutRay; varying vec3 worldPoint; varying float coat;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      // Keep the rim legible under a giant swinging arm.
      if(arena>.5){
        float gap=length(worldPoint.xz-cutRay*(worldPoint.y-.174)-well.xy)/max(.01,well.z);
        if(gap<1.13&&gap>.68)discard;
      }
      vec3 v=normalize(vViewPosition);
      float edge=pow(1.-max(0.,dot(v,normal)),2.7);
      vec3 reflected=mix(vec3(.56,.06,1.),vec3(.16,.77,1.),smoothstep(-.35,.6,normal.y));
      outgoingLight+=edge*(.17+.85*max(0.,normal.x))*reflected;
      outgoingLight+=pow(max(0.,-normal.y),2.)*vec3(.12,.012,.27);
      if(coat>2.5)outgoingLight=diffuseColor.rgb*2.2+.055;
      #include <opaque_fragment>`);
  };
  return m;
}
function makeBoss(def,arena=false){
  const root=new THREE.Group(), body=new THREE.Group(), joints=[], fins=[];
  root.add(body);
  const kind=def.model, paint=M('gloss',def.color), glow=M('glow',def.light);
  const ink=M('matte','#15132a'),iron=M('metal','#34354c'),trim=M('metal','#8295bd');
  const gold=M('gloss','#ffb729'),red=M('gloss','#ef3451'),ice=M('gloss','#fff1da');
  const suit=enamel(arena), both=[-1,1], pi=Math.PI;
  const is=(...k)=>k.includes(kind);
  const part=(b,parent,x=0,y=0,z=0)=>{
    const g=b.build();g.children[0].material=suit;parent.add(g);g.position.set(x,y,z);return g;
  };
  const b=new Builder();
  const lens=(x,y,z,r)=>{
    b.cyl(ink,x,y,z,r,r,.15,24,pi/2);
    b.torus(trim,x,y,z+.09,r*.86,r*.085,0,0,0,TAU,28);
    b.cyl(glow,x,y,z+.13,r*.65,r*.65,.1,24,pi/2);
    b.sphere(ice,x-r*.25,y+r*.28,z+.2,r*.16);
  };
  function tooth(x,y,z,r,h){b.cyl(ice,x,y,z,r,.01,h,7)}
  // Gyroscope and engine behind the face.
  b.cyl(ink,0,-.84,0,.97,.61,.66,16);
  for(let i=0;i<3;i++)b.cyl(i===1?glow:iron,0,-1.1+i*.15,0,.73+i*.1,.68+i*.1,.11,16);
  if(is('kraken','angler','yeti','pumpkin','bee','cloud','fox','stag','rex','crab')){
    b.sphere(paint,0,.18,0,1,1.23,1.08,1.06,24);
    if(is('pumpkin'))for(let i=-2;i<=2;i++)b.sphere(paint,i*.43,.17,.45,.57,1,1.77-.12*i*i,1.1,16);
  }else if(is('orbiter','rocket','scarab','nexus')){
    b.sphere(paint,0,.12,0,1,1.14,1.32,1.02,24);
    b.torus(iron,0,-.2,0,1.33,.22,pi/2,0,0,TAU,32);
    b.torus(glow,0,-.15,0,1.55,.036,pi/2,0,0,TAU,48);
  }else{
    plate(b,iron,0,-.04,0,2.48,1.83,1.9,.38);
    plate(b,paint,0,.35,0,2.65,1.73,2.04,.35);
    plate(b,paint,0,-.51,.27,2.2,.74,1.77,.21);
    for(const s of both){
      plate(b,ink,s*1.27,.18,-.05,.31,1.03,1.31,.14);
      b.cyl(trim,s*1.44,.12,.02,.37,.37,.14,16,0,0,pi/2);
      b.cyl(glow,s*1.53,.12,.02,.24,.24,.08,16,0,0,pi/2);
      for(let j=0;j<3;j++)b.box(ink,s*(.56+j*.15),-.56,1.165,.08,.31,.04,0,0,-s*.3);
    }
  }
  if(is('camera','nexus')){
    lens(0,.18,1.11,.79);
    if(is('nexus')){
      b.cyl(ink,0,.18,1.34,.46,.46,.08,32,pi/2);
      for(const s of both)b.torus(glow,0,.16,0,1.76,.052,.32*s,.62*s,0,TAU,40);
    }else for(const s of both){
      b.cyl(ink,s*.57,1.53,0,.56,.56,.58,18,pi/2);
      for(let j=0;j<5;j++)b.cyl(trim,s*.57+.33*Math.sin(TAU*j/5),1.53+.33*Math.cos(TAU*j/5),.31,.11,.11,.05,8,pi/2);
    }
  }else{
    plate(b,ink,0,.28,.97,2.13,.83,.36,.17);
    for(const s of both){
      plate(b,glow,s*.505,.25,1.162,.65,.185,.084,.055,s*.35);
      b.box(ice,s*.51,.264,1.208,.47,.05,.014,0,0,s*.35);
      plate(b,paint,s*.56,.82,1,.99,.2,.35,.09,s*.17);
    }
  }
  // Character silhouettes and weak points.
  if(is('mech','tractor','roller','train')){
    plate(b,paint,0,1.12,-.01,1.55,.36,1.28,.13);
    plate(b,ink,0,1.31,.12,1.2,.24,.49,.09);
    for(let j=-2;j<=2;j++)plate(b,glow,j*.2,1.36,.365,.135,.115,.04,.02);
    for(const s of both){
      const h=is('train','tractor')?1.22:.56;
      b.cyl(iron,s*.98,1.04+h*.5,-.57,.135,.16,h,12);
      b.cyl(trim,s*.98,1.04+h,-.57,.175,.175,.16,12);
      b.cyl(ink,s*.98,1.13+h,-.57,.11,.11,.025,12);
    }
    plate(b,ink,0,-.57,1.12,.94,.64,.16,.06);
    for(let i=-2;i<=2;i++)b.box(trim,.16*i,-.57,1.22,.06,.48,.05);
    if(is('tractor','train')){
      plate(b,paint,0,-.65,1.58,1.59,.7,1,.14);
      for(let i=-3;i<=3;i++)b.box(ink,i*.18,-.64,2.09,.1,.42,.06);
      if(is('train'))lens(0,-.14,1.97,.31);
    }
    if(is('roller'))b.cyl(trim,0,-.82,1.55,.51,.51,2.66,22,0,0,pi/2);
  }
  if(is('rex','fox','stag','yeti','angler','kraken','pumpkin')){
    const snout=is('rex')?1.64:1.13;
    plate(b,ink,0,-.45,snout,1.52,.58,.4,.14);
    for(let j=-2;j<=2;j++)tooth(j*.28,-.37,snout+.22,.13,.26+(Math.abs(j)===2?.18:0));
    if(is('rex','fox','stag')){
      plate(b,is('rex')?paint:ice,0,-.14,snout,.82+(is('rex')?.92:0),.39,1.33,.16);
      plate(b,ink,0,-.1,snout+.66,.39,.22,.15,.08);
      for(const s of both)b.cone(is('fox')?red:paint,s*.84,1.21,-.12,.43,1.08,6,0,0,-s*.32);
    }
    if(is('rex'))for(let j=0;j<5;j++)b.cone(gold,0,1.16-j*.13,-j*.48,.27,.65,5);
    if(is('stag'))for(const s of both){
      b.cyl(glow,s*1.2,1.5,-.35,.09,.13,1.8,8,0,0,-s*.65);
      for(let j=0;j<3;j++)b.cyl(glow,s*(1+j*.33),1.75+j*.3,-.35,.04,.108,.67,8,0,0,.3*s);
    }
    if(is('pumpkin'))b.cyl(M('matte','#348a5b'),0,1.29,0,.19,.31,.67,7,.18,0,-.35);
    if(is('yeti'))for(let i=-3;i<=3;i++)b.cone(ice,i*.26,1.21-.07*Math.abs(i),.12,.26,.98-.14*Math.abs(i),5);
    if(is('angler')){
      b.torus(iron,0,1.22,.19,.66,.07,0,pi/2,0,pi);
      b.sphere(glow,0,1.19,.86,.32);
    }
    if(is('kraken')){
      b.cyl(ink,0,1.19,0,1.15,.89,.56,7,0,.4,-.15);
      b.box(red,0,.94,.5,2,.23,.4);b.sphere(ice,0,1.27,1.04,.21);
      for(const s of both)b.sphere(ink,s*.08,1.3,1.23,.05);
    }
  }
  if(is('cake','toy','bee','atlas')){
    b.cyl(is('toy')?red:gold,0,1.28,0,.87,1.05,.63,16);
    b.cyl(ink,0,1.02,0,1.11,1.11,.12,16);
    for(let i=0;i<8;i++){
      const x=Math.sin(i*pi/4),z=Math.cos(i*pi/4);
      b.cone(is('cake')?ice:gold,x*.73,1.75,z*.73,.26,.62,7);
      b.sphere(is('cake')?red:glow,x*.73,1.99,z*.73,.097);
    }
    if(is('cake'))b.sphere(red,0,1.87,0,.4);
    if(is('bee'))for(const s of both){
      b.sphere(ice,s*1.48,1.03,-.44,.72,1.1,1.6,.2);
      b.sphere(ice,s*2,.13,-.32,.51,1.8,.92,.3);
    }
  }
  if(is('cloud'))for(let i=-2;i<=2;i++)b.sphere(i%2?paint:ice,i*.57,.88-.11*Math.abs(i),-.31,.83-.08*Math.abs(i));
  if(is('samurai','scarab','atlas','crab')){
    for(const s of both){
      b.cone(gold,s*.87,1.32,.74,.31,1.78,7,0,0,-s*.89);
      if(is('crab')){b.cyl(iron,s*.82,1.05,0,.09,.12,.68,8);b.sphere(glow,s*.82,1.44,0,.22)}
    }
    if(!is('crab'))lens(0,1.02,.9,.3);
    if(is('samurai'))for(let i=0;i<3;i++)b.cyl(ink,0,.77+i*.24,0,1.13-i*.22,1.76-i*.31,.27,8);
    if(is('scarab'))for(const s of both)b.sphere(M('metal','#008487'),s*.86,.3,-.72,.8,1.2,1.55,.65);
  }
  if(is('volcano','rocket')){
    b.cyl(is('rocket')?red:paint,0,1.34,0,is('rocket')?.03:.67,1.1,1.47,12);
    b.cyl(glow,0,2.07,0,.57,.57,.06,12);
    if(is('volcano'))for(let j=0;j<6;j++)b.cone(glow,.42*Math.cos(j),2.25,.41*Math.sin(j),.17,.64+.33*Math.cos(j*3),6);
  }
  if(is('pixel'))for(const s of both)for(let i=0;i<3;i++)b.box(i===1?glow:paint,s*(.46+.35*i),1.13+.35*i,0,.39,.39,.43);
  if(is('orbiter'))b.torus(glow,0,1.32,0,.81,.074,.25,0,.27,TAU,32);
  const shell=part(b,body);
  // Two independently animated armor modules are stripped first in every fight.
  for(const s of both){
    const a=new Builder(), wheel=is('tractor','train','roller');
    if(wheel){
      a.cyl(ink,0,-.24,.02,.91,.91,.85,24,0,0,pi/2);
      for(let i=0;i<16;i++)a.box(iron,0,.95*Math.sin(i*pi/8)-.24,.95*Math.cos(i*pi/8),.98,.2,.2,0,-i*pi/8);
      for(let i=0;i<3;i++)a.cyl([paint,ink,glow][i],s*(.46+i*.06),-.24,0,.67-i*.18,.67-i*.18,.14,16,0,0,pi/2);
    }else if(is('kraken','angler','cloud')){
      for(let j=0;j<3;j++)for(let i=0;i<9;i++){
        const ang=i*.44+j*.81,x=s*(.29*j+.19*i),y=-.28*i+.11*i*i*.23+.45*Math.sin(ang),z=j*.65-.64+.19*i;
        a.sphere(paint,x,y,z,.36-.024*i);
        a.sphere(i%2?glow:ice,x,y,z+.22-.011*i,.11-.006*i);
      }
    }else if(is('crab','scarab','rex','fox','stag','yeti','bee')){
      a.sphere(paint,s*.23,0,.5,.68,.79,1,1);
      if(is('crab','scarab')){
        for(const dir of both)a.cone(paint,s*.22+.37*dir,.78,.85,.39,1.42,9,0,.14,-dir*.36);
      }else for(let j=-1;j<=1;j++)a.cyl(ice,s*.24+j*.29,-.39,1.11,.04,.165,.84,8,2.2);
    }else{
      a.cyl(iron,0,.22,0,.48,.48,.92,16,0,0,pi/2);
      plate(a,paint,s*.3,.4,.08,1.21,1.09,1.46,.25);
      plate(a,ink,s*.3,.44,.81,.92,.23,.085,.04);
      for(let j=-2;j<=2;j++)a.box(glow,s*.32+j*.156,.44,.867,.081,.125,.018);
      for(const shift of both)a.cyl(trim,s*.43+shift*.23,-.06,.68,.109,.109,1.28,10,-.72);
      plate(a,iron,s*.52,-.55,1.27,1.21,1.14,1.21,.22);
      plate(a,paint,s*.52,-.38,1.5,1.39,1.07,1.18,.2);
      plate(a,ink,s*.52,-.35,2.07,1.25,.29,.09,.04);
      for(let j=-2;j<=2;j++)a.box(gold,s*.52+j*.233,-.35,2.126,.112,.27,.02,0,0,-.46);
      for(let j=-1;j<=1;j++)plate(a,iron,s*.52+j*.42,-.93,1.82,.38,.61,.69,.092);
      plate(a,trim,-.16*s,-.62,1.73,.41,.65,.66,.11,-s*.48);
      if(is('rocket','orbiter'))a.cone(red,.29*s,1.17,0,.56,.86);
      if(is('samurai'))a.box(ice,s*.84,.41,1.64,.18,3.7,.24,0,.35,-s*.54);
    }
    const joint=part(a,root,s*1.36,0,0);
    joints.push(joint);
    if(def.hp>2){
      const f=new Builder();
      f.cyl(paint,0,.04,0,.23,.4,1.18,8);f.cyl(glow,0,.65,0,.17,.22,.15,8);
      f.cone(ink,0,.97,0,.23,.43,8);
      fins.push(part(f,root,s*1.02,1.22,-.68));
    }
  }
  return {root,body,joints,fins,def,suit,shell};
}
function poseBoss(rig,t,wind=0,hit=0){
  const {body,joints,fins,def}=rig;
  const bob=Math.sin(t*2.45);
  body.position.y=bob*.074;
  body.rotation.set(.045*bob+wind*.1-hit*.28,Math.sin(t*1.25)*.075,.04*Math.sin(t*2)+hit*.19);
  const wheel=['tractor','train','roller'].includes(def.model);
  joints.forEach((g,i)=>{
    const s=i?1:-1;
    g.position.y=wheel?0:.18*s*bob+.25*wind;
    g.rotation.set(wheel?t*.54:.13*s*bob-.42*wind,.13*s+.08*bob,s*(.11*Math.sin(t*2.45)+wind*.31));
    if(fins[i])fins[i].rotation.z=-s*(.51+.12*bob);
  });
}
