"""Render the title illustration from geometry. Requires bpy 4.3 and numpy.
Run python tools/title_scene.py [width] [samples]. No external art files."""
import sys, math, random, os, bpy
import numpy as np
from mathutils import Euler, Matrix, Vector
from math import pi, sin, cos, radians

width=int(sys.argv[1]) if len(sys.argv)>1 else 2560
samples=int(sys.argv[2]) if len(sys.argv)>2 else 24
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine="CYCLES"
s.cycles.samples=samples
s.cycles.use_denoising=True
s.cycles.max_bounces=4
s.cycles.diffuse_bounces=2
s.cycles.glossy_bounces=3
s.cycles.sample_clamp_indirect=8
s.render.resolution_x=width
s.render.resolution_y=round(width*9/16)
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.filepath=os.path.abspath('.impeccable/review/avenue-%s.png'%width)
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.view_settings.exposure=0.15
s.world=bpy.data.worlds.new('blue hour')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.15,.14,.39,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.87
random.seed(3991)
R=random.uniform
choose=random.choice
def rgb(code):
    return tuple(pow(int(code[k:k+2],16)/255,2.2) for k in (0,2,4))
materials={}
def mat(code,emit=0,metal=0,rough=.43):
    key=(code,emit,metal,rough)
    if key in materials:return materials[key]
    m=bpy.data.materials.new(code)
    materials[key]=m
    m.use_nodes=True
    n=m.node_tree.nodes['Principled BSDF']
    color=(*rgb(code),1)
    n.inputs['Base Color'].default_value=color
    n.inputs['Roughness'].default_value=rough
    n.inputs['Metallic'].default_value=metal
    n.inputs['Emission Color'].default_value=color
    n.inputs['Emission Strength'].default_value=emit
    return m
def obj(name,data):
    o=bpy.data.objects.new(name,data)
    s.collection.objects.link(o)
    return o
def transform(pos,angles=(0,0,0)):
    return Matrix.Translation(Vector(pos)) @ Euler(angles).to_matrix().to_4x4()
I=Matrix.Identity(4)
batches={}
def mesh(m,vs,fs,t=I,bev=0):
    if type(m)==str: m=mat(m)
    a,b=batches.setdefault((m,bev),([],[]))
    j=len(a)
    a.extend([tuple(t@Vector(v)) for v in vs])
    b.extend([tuple(i+j for i in f) for f in fs])
faces=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(2,3,7,6),(1,2,6,5),(3,0,4,7)]
def box(m,x,y,z,w,d,h,b=0,t=I,rot=None,top=1,offset=0):
    if rot:
        t=t@transform((x,y,z),rot)
        x=y=z=0
    vs=[]
    for k in (-1,1):
        scale=1 if k==-1 else top
        for i,j in ((-1,-1),(1,-1),(1,1),(-1,1)):
            vs.append((x+i*w*.5*scale,y+j*d*.5*scale+(offset if k==1 else 0),z+k*h*.5))
    mesh(m,vs,faces,t,b)
def cyl(m,x,y,z,r,h,n=24,t=I,rot=(0,0,0),b=0,top=1):
    vs=[(r*cos(2*pi*i/n)*scale,r*sin(2*pi*i/n)*scale,k*h*.5) for k,scale in [(-1,1),(1,top)] for i in range(n)]
    fs=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh(m,vs,fs,t@transform((x,y,z),rot),b)
def light(name,loc,color,power,size,target=None):
    l=bpy.data.lights.new(name,'AREA' if target!=None else 'POINT')
    l.energy=power
    l.color=rgb(color)
    o=obj(name,l)
    o.location=loc
    if target!=None:
        l.shape='DISK'
        l.size=size
        o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    else:l.shadow_soft_size=size
    return o
def bake():
    for (m,b),(vs,fs) in batches.items():
        g=bpy.data.meshes.new(m.name)
        g.from_pydata(vs,[],fs)
        g.materials.append(m)
        o=obj(m.name,g)
        if b>0:
            a=o.modifiers.new('rounded highlights','BEVEL')
            a.width=b
            a.segments=3
            a.harden_normals=True
            a.use_clamp_overlap=False
            q=o.modifiers.new('weighted normals','WEIGHTED_NORMAL')
            q.keep_sharp=True
    batches.clear()

# A slightly canted 35 mm camera, off-axis for room to the left of the action.
cam=obj('Avenue',bpy.data.cameras.new('Cinema'))
cam.location=(0,-26,8.8)
cam.rotation_euler=(radians(80),0,0)
cam.rotation_euler.rotate_axis('Z',radians(-5))
cam.data.lens=28
cam.data.shift_x=-.15
cam.data.clip_end=600
s.camera=cam
amber=mat('ffbc00',.26,.115,.30)
chrome=mat('dfebff',0,.82,.18)
tyre=mat('100e1e',0,.1,.5)
ebony=mat('0d0b1c',0,.14,.32)
glass=mat('151839',.08,.56,.125)
beam=mat('fff5cb',16)
red=mat('ff281b',3)
orange=mat('ff6805',3)
def car(t,color,taxi=False):
    # Solid panels, sills, chrome bumpers and a recessed radiator.
    def p(m,x,y,z,w,d,h,b=.012,**kw):box(m,x,y,z,w,d,h,b,t,**kw)
    def c(m,x,y,z,r,h,rot,b=.006,n=32):cyl(m,x,y,z,r,h,n,t,rot,b)
    p(tyre,0,0,-.4,1.82,4.48,.33,.09)
    p(color,0,0,-.15,2.06,4.85,.61,.16)
    p(color,0,-1.65,.108,1.8,1.45,.165,.075)
    p(color,0,1.96,.085,1.90,.82,.16,.07)
    p(ebony,0,.18,.50,1.94,2.80,.81,.065,top=.765,offset=.10)
    p(glass,0,.18,.52,1.95,2.82,.71,.045,top=.781,offset=.10)
    p(color,0,.28,.92,1.59,2.27,.15,.070)
    p(chrome,0,.18,.179,1.985,2.85,.06)
    p(chrome,0,-2.415,-.33,2.10,.19,.14,.06)
    p(chrome,0,2.415,-.33,2.1,.15,.14,.054)
    p(ebony,0,-2.438,-.025,.91,.052,.365)
    for i in range(-6,7):p(chrome,.065*i,-2.475,-.03,.024,.032,.294,.005)
    for z in (-.2,.145):p(chrome,0,-2.47,z,.975,.033,.041)
    p('ffc218',0,-2.532,-.34,.41,.025,.14,.008)
    for i in range(5):p(ebony,(i-2)*.054,-2.553,-.34,.027,.011,.07,.003)
    for sign in (-1,1):
        p(color,sign*.907,-1.75,.036,.239,1.28,.29,.07)
        p(ebony,sign*.71,-2.404,-.03,.492,.112,.31,.048)
        for x in (.596,.833):
            c(chrome,sign*x,-2.462,-.022,.119,.05,(pi/2,0,0))
            c(beam,sign*x,-2.494,-.022,.094,.025,(pi/2,0,0))
        p(orange,sign*.808,-2.442,-.237,.21,.04,.055)
        p(red,sign*.762,2.436,-.02,.33,.04,.174)
        p(ebony,sign*1.026,0,-.27,.038,4.03,.066)
        p(chrome,sign*1.017,0,.10,.039,4.21,.035)
        p(color,sign*.875,.15,.53,.085,.115,.796,.021,rot=(0,-sign*.269,0))
        for y,ang in ((-1.02,-.52),(1.455,.29)):
            p(color,sign*.869,y,.53,.084,.102,.87,.022,rot=(ang,-sign*.265,0))
        p(ebony,sign*1.04,-.89,.305,.26,.156,.094,.04)
        p(color,sign*1.18,-.894,.34,.225,.152,.15,.054)
        for j in (-.04,1.03):p(chrome,sign*1.036,j,.009,.035,.215,.048)
        for y in (-1.544,1.59):
            c(tyre,sign*.946,y,-.465,.437,.293,(0,pi/2,0),.051,48)
            c(ebony,sign*1.09,y,-.465,.34,.028,(0,pi/2,0),.012)
            c(chrome,sign*1.12,y,-.465,.264,.044,(0,pi/2,0),.018)
            c(tyre,sign*1.144,y,-.465,.222,.018,(0,pi/2,0))
            c(chrome,sign*1.16,y,-.465,.103,.075,(0,pi/2,0),.028)
            for k in range(7):
                a=k*2*pi/7
                p(chrome,sign*1.157,y+sin(a)*.16,-.465+cos(a)*.16,.031,.057,.153,.009,rot=(-a,0,0))
        if taxi:
            for j in range(21):
                for k in range(2):
                    p(ebony if (k+j)%2 else 'ffeabe',sign*1.035,(j-10)*.103,-.14+k*.101,.018,.101,.101,.002)
    if taxi:
        p(tyre,0,.115,1.01,.897,.493,.11,.043)
        p(mat('ffb314',1.6),0,.115,1.17,.812,.408,.299,.036,top=.88)
        letters=bpy.data.curves.new('cab','FONT')
        letters.body='TAXI'
        letters.align_x='CENTER'
        letters.align_y='CENTER'
        letters.size=.225
        letters.space_character=1.18
        letters.extrude=.005
        letters.materials.append(tyre)
        obj('cab roof sign',letters).matrix_world=t@transform((0,-.104,1.165),(pi/2+.08,0,0))
    for sign in (-1,1):
        p(ebony,sign*.343,-1.139,.281,.56,.024,.026,.006,rot=(0,.05,0))

cab=transform((1.32,-14.48,7.42),(.53,-.205,-.91))
car(cab,amber,True)
car(transform((-4.4,-2.4,3.49),(-.40,.78,1.25))@Matrix.Scale(.77,4),mat('ee2520',.06,.33,.25))
car(transform((5.21,3.1,2.05),(.59,.57,-.72))@Matrix.Scale(.68,4),mat('00bcd9',.05,.3,.285))
bake()

# Softbox reflections shaped for the midair taxi.
light('Key',(-4,-18,13),'ffcf8f',1390,7,(1,-13,7))
light('Sky',(9,-13,12),'b7c7ff',860,6,(1,-13,7))
light('Hot rim',(-1,-8,11),'ff9134',3030,4,(1,-13,7))
light('Bounce',(2,-13,3.4),'a662ff',480,5,(1,-13,7))
light('Front',(4,-21,7),'ffe6d1',340,4,(1,-13,7))


# A procedural, high dynamic range sunset cyclorama. Clouds are layered value noise.
def sky():
    w,h=3072,1152
    X,Z=np.meshgrid(np.linspace(-200,200,w)/211,(np.linspace(-65,85,h)-8.8)/211)
    rng=np.random.default_rng(5895)
    def noise(n):
        grid=rng.random((n+1,n+1),dtype=np.float32)
        u=np.arange(w)*n/w
        v=np.arange(h)*n/h
        x=u.astype(int)
        y=v.astype(int)[:,None]
        a=u-x
        b=v[:,None]-y
        return (1-b)*((1-a)*grid[y,x]+a*grid[y,x+1])+b*((1-a)*grid[y+1,x]+a*grid[y+1,x+1])
    cloud=sum(noise(6*2**i)*(.56**i) for i in range(7))
    dist=np.sqrt((X+.043)**2+(Z-.037)**2)
    sky=np.ones((h,w,4),dtype=np.float32)
    vapor=np.clip((cloud-.943)*4,0,.78)
    for k,(lo,hi,glow) in enumerate(zip((2.45,.41,.16),(.13,.031,.49),(2.27,.91,.095))):
        a=np.clip(Z*7.04,0,1)
        sky[:,:,k]=lo+(hi-lo)*a
        sky[:,:,k]+=vapor*(.26+a)*[.53,.09,.12][k]
        sky[:,:,k]+=glow*(np.exp(-dist*17)+.29*np.exp(-dist*7))
        sky[:,:,k]+=np.where(dist<.038,[19,15,8][k],0)
    img=bpy.data.images.new('Daybreak',w,h,float_buffer=True)
    img.colorspace_settings.name='Non-Color'
    img.pixels.foreach_set(sky.ravel())
    img.update()
    vs=[(-200,185,-65),(200,185,-65),(200,185,85),(-200,185,85)]
    g=bpy.data.meshes.new('sky')
    g.from_pydata(vs,[],[(0,1,2,3)])
    uv=g.uv_layers.new()
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=q
    m=bpy.data.materials.new('Sunset')
    m.use_nodes=True
    nodes=m.node_tree.nodes
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=img
    e=nodes.new('ShaderNodeEmission')
    m.node_tree.links.new(tex.outputs[0],e.inputs[0])
    m.node_tree.links.new(e.outputs[0],nodes['Material Output'].inputs[0])
    g.materials.append(m)
    backdrop=obj('painted cyclorama',g)
    backdrop.visible_diffuse=False
    backdrop.visible_shadow=False
sky()
light('Avenue wash',(-5,8,26),'ffae72',15500,14,(0,0,0))
sun=bpy.data.lights.new('Sun','SUN')
sun.energy=4.1
sun.angle=.068
sun.color=rgb('ffaf69')
obj('sun',sun).rotation_euler=Vector((.4,-.9,-.3)).to_track_quat('-Z','Y').to_euler()
# Concrete pavement, crosswalk and damaged double line.
asphalt=mat('252039',0,.25,.37)
n=asphalt.node_tree.nodes
noise=n.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value=650
bump=n.new('ShaderNodeBump')
bump.inputs['Strength'].default_value=.4
bump.inputs['Distance'].default_value=.04
asphalt.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
asphalt.node_tree.links.new(bump.outputs[0],n['Principled BSDF'].inputs['Normal'])
box(asphalt,0,35,-.33,92,143,.54)
for x in (-.14,.14):
    for y in (-15,15):box('ffc446',x,y,-.045,.105,15,.012)
for x in (-6,-3,3,6):
    for y in range(-16,31,4):
        if abs(y)>6:box('fff1cf',x,y,-.045,.113,1.91,.015)
for x in range(-8,9):box('ddd9e9',x,9,-.042,.57,1.64,.017)
for side in (-1,1):
    for j in range(-9,60):
        box('655c78',side*10.55,j*1.34,.049,3.7,1.316,.233,.018)
    for j in range(-5,26):
        box('c0adbc',side*8.66,j*2.8,.065,.25,2.78,.252,.025)
# Towers with curtain walls, plinths, setbacks, penthouses and roof beacons.
lit=[mat('ffb55b',3),mat('ffda99',2),mat('ff8140',4),mat('b0caff',1.4),mat('fa616a',2)]
siding=['56455b','683c51','7c4b5a','313351','414568','332340','825858']
def tower(x,y,w,d,h,far=False):
    side=1 if x>0 else -1
    haze=max(0,y/112)
    block=mat(choose(siding),haze*1.27,.23)
    edge=mat(choose(['534b72','555473','31233f','a36d6a','c69589']),haze,.19)
    window=mat(choose(['414b72','1e2242','34315a','24254d']),haze*1.3,.57,.22)
    band=mat('292039',haze*.7,.45)
    ns=R(2.5,3.5) if far else R(2,2.65)
    floors=int(h/ns)
    box(block,x,y,h*.5,w,d,h)
    for j in range(1,floors):
        z=j*ns+ns*.41
        for dim in [0,1]:
            length=w if dim==0 else d
            count=max(2,int(length/1.28))
            cell=length/count
            for k in range(count):
                u=(k+.5-count*.5)*cell
                m=choose(lit) if R(0,1)<.14 else window
                if dim==0:box(m,x+u,y-d*.5-.05,z,.65*cell,.116,ns*.62)
                else:box(m,x-side*(w*.5+.05),y+u,z,.116,.65*cell,ns*.62)
        if not far or j%3==0:
            box(edge,x,y,j*ns,w+.32,d+.32,.178)
            box(band,x,y,j*ns-.13,w+.26,d+.26,.083)
    if not far:
        for k in (-1,1):box(edge,x+w*.49*k,y-d*.5,h*.5,.52,.48,h)
        for k in range(6):
            box(window,x-side*(w/2+.02),y+(k-2.5)*d/6,1.2,.26,d*.137,2.18)
            box(choose(lit),x-side*(w/2+.18),y+(k-2.5)*d/6,2.16,.045,d*.133,.09)
        box(choose(['c53a36','33408e','28ada1']),x-side*(w/2+.51),y,2.51,1.24,d*.82,.23,rot=(0,-side*.21,0))
        box(choose(lit),x-side*(w/2+1.13),y,2.36,.042,d*.82,.093)
        if R(0,1)<.6:
            box(band,x-side*(w/2+.55),y-d*.32,6.48,.98,.42,5.68)
            box(choose([mat('ff457e',5),mat('ff9834',6),mat('a564ff',4)]),x-side*(w/2+.53),y-d*.32-.224,6.48,.826,.053,5.50)
            for j in range(5):box(band,x-side*(w/2+.52),y-d*.32-.27,4.25+1.102*j,.51,.089,.45)
    box(edge,x,y,h,w+.49,d+.49,.48)
    box(block,x,y,h+.89,w*.72,d*.71,1.75)
    if R(0,1)<.64:
        box(band,x,y,h+2.8,.139,.139,4.9)
        box(red,x,y,h+5.3,.219,.219,.24)
for sign in (-1,1):
    y=-12
    for j in range(12):
        w=R(6,10)
        d=R(6,10)
        h=R(9,23) if j>1 else R(13,22)
        tower(sign*(12+w/2+R(-.52,1)+(max(0,y)*.15 if j>2 else 0)),y+d/2,w,d,h,j>5)
        y+=d+.58+(7 if j==2 else 0)
    for j in range(11):
        tower(sign*R(26,37),j*9,9,8,R(21,54),True)
for j in range(-9,10):
    if -1<=j<=0:continue
    tower(j*8,104+R(-5,5),7.9,9,R(13,30),True)
# Foreground traffic signals and avenue lamps.
for sign in (-1,1):
    for y in (-5,7,20,34):
        x=sign*8.88
        cyl('29263e',x,y,3.16,.087,6.32)
        box('3c3450',x-sign*.77,y,6.314,1.64,.134,.155)
        box('29263e',x-sign*1.5,y,6.286,.77,.51,.18,.05)
        box(beam,x-sign*1.5,y,6.185,.66,.46,.063)
        if y==7:
            box('2b2031',x-sign*2.13,y,5.506,4.26,.146,.182)
            for k in (2.8,4.22):
                box('e88a19',x-sign*k,y,4.75,.66,.54,1.667,.083)
                box(ebony,x-sign*k,y-.275,4.75,.55,.087,1.56)
                for j in range(3):cyl(red if j==2 else '3e3545',x-sign*k,y-.361,4.27+j*.48,.19,.153,16,rot=(pi/2,0,0))
bake()

# Orbiting, tapering ribbons above the road are true geometry. A black emitter
# in the throat keeps reflected light out of the deep center.
abyss=mat('020016')
node=abyss.node_tree.nodes.new('ShaderNodeEmission')
node.inputs[0].default_value=(.001,.0003,.007,1)
abyss.node_tree.links.new(node.outputs[0],abyss.node_tree.nodes['Material Output'].inputs[0])
cyl(abyss,0,0,.019,6.53,.128,192)
plasma=[mat('8a21ff',3.8),mat('b328ff',4.7),mat('8140ff',5),mat('5e0eff',2.8),mat('f965ff',6),mat('a05aff',7)]
core=mat('e39cff',13)
def ribbon(m,r,base,arc,w,z,n,swirl=0,elev=0,taper=True):
    vs=[]
    fs=[]
    for i in range(n+1):
        p=i/n
        u=base+arc*p
        fade=sin(p*pi)**.63 if taper else 1
        rad=r+(1-p)*swirl
        for sign in (-1,1):
            radius=rad+sign*w*fade*.5
            vs.append((cos(u)*radius,sin(u)*radius,z+elev*(1-p)**2+sign*w*.21*fade))
        if i>0:fs.append((i*2-2,i*2-1,i*2+1,i*2))
    mesh(m,vs,fs)
ribbon(plasma[0],6.52,0,2*pi,.83,.16,260,taper=False)
ribbon(core,6.345,0,2*pi,.212,.345,260,taper=False)
ribbon(plasma[3],6.067,0,2*pi,.18,.221,260,taper=False)
for i in range(136):
    r=R(5.29,7.41)
    ribbon(choose(plasma) if i%6 else core,r,R(0,6.29),R(.3,2.8),R(.011,.106),R(.12,.54),80,R(.2,1.58),R(.05,1.51))
for i in range(23):
    ribbon(choose(plasma[:4]),R(3.75,5.4),R(0,6.29),R(.6,2.23),R(.012,.04),.14,70,1,.032)
for k in range(10):
    a=k*.628
    light('Rim',(6.65*cos(a),6.65*sin(a),.81),'962aff',126,1.36)
for j in range(255):
    a=R(0,6.29)
    r=R(5.95,10)
    z=R(.2,1.1)+R(0,1)**3*5.62
    size=R(.052,.58)
    if (sin(a)<-.57 and z>1.55):continue
    t=transform((cos(a)*r,sin(a)*r,z),(R(-1,1),R(-1,1),a-R(0,1)))
    box(choose(['231733','221c35','453246','262137','403251','694359']),0,0,0,size*.7,size,size*.46,0,t,top=.68)
    if j%5==0:box(choose(plasma),0,0,size*.24,size*.42,size*.43,.018,0,t)
for j in range(510):
    a=R(0,6.29)
    r=R(5.65,10.4)
    z=R(.19,3.62)+R(0,1)**3*3.2
    w=R(.006,.036)
    box(choose(plasma+[orange,beam]),cos(a)*r,sin(a)*r,z,w,w*R(1,7),w,rot=(R(-1,1),.25,a))
for x,y,z,k in [(-3.94,-10.4,4.44,.84),(4.264,-11,3.39,1.96),(1.5,1.35,1.36,1.05),(-3.2,-1.8,1,.58)]:
    t=transform((x,y,z),(k,-.58,k))
    box('211c35',0,0,0,.61,.61,.086,.028,t)
    cyl('ff4900',0,0,.414,.262,.79,24,t,top=.18)
    cyl('fffafa',0,0,.493,.156,.169,24,t,top=.704)
bake()

# Film glow is applied in scene-linear space.
s.use_nodes=True
tree=s.node_tree
tree.nodes.clear()
rl=tree.nodes.new('CompositorNodeRLayers')
glow=tree.nodes.new('CompositorNodeGlare')
glow.glare_type='FOG_GLOW'
glow.quality='HIGH'
glow.threshold=1.4
glow.size=7 if width<=1024 else 9
glow.mix=-.38
grade=tree.nodes.new('CompositorNodeHueSat')
grade.inputs['Saturation'].default_value=1.20
out=tree.nodes.new('CompositorNodeComposite')
tree.links.new(rl.outputs['Image'],glow.inputs['Image'])
tree.links.new(glow.outputs[0],grade.inputs[0])
tree.links.new(grade.outputs[0],out.inputs[0])
s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=.055
s.render.threads_mode='FIXED'
s.render.threads=6
bpy.ops.render.render(write_still=True)

