"""Rebuild C03 equipment with Blender 5.3 (in a NEW background process).

blender --background --factory-startup --python Tools/vision9.py [-- --render]
blender --background Models/影像台车与线端.blend --python Tools/vision9.py -- --edited
Do not invoke from the working scene. Source FBX is never written. MM layout
coordinates use screen X, screen Y, depth; exported parts are in metres.
The training panel overlays and cables are driven by C# at runtime.
"""
import bpy, math, struct, io, sys
import numpy as np
from pathlib import Path
from mathutils import Vector
if not bpy.app.background: raise RuntimeError("Run in a separate background Blender instance")
ROOT=Path(__file__).resolve().parents[1]
DST=ROOT/'Assets'/'Resources'/'vision9.bytes'
SRC=ROOT/'Models'/'影像台车与线端.blend'
LAB=ROOT.parent/'tower'
LAB.mkdir(exist_ok=True)
S=.78
groups={}
inks={}
group=''
origin=(0,0,0)
scale=1
parent=None
PI=math.pi
def col(c):
    def srgb(x):
        x=x/255.
        return ((x+.055)/1.055)**2.4 if x>.04045 else x/12.92
    return tuple(srgb((c>>i)&255) for i in (16,8,0))+(1.,)
def material(color):
    if color in inks:return inks[color]
    c,r,m,e=color
    mat=bpy.data.materials.new(f'{c:06X} • rough {r:.2f} metal {m:.2f}')
    mat.use_nodes=True
    node=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    node.inputs['Base Color'].default_value=mat.diffuse_color=col(c)
    node.inputs['Metallic'].default_value=m
    node.inputs['Roughness'].default_value=r
    if e:
        node.inputs['Emission Color'].default_value=col(c)
        node.inputs['Emission Strength'].default_value=1.12
    mat['lit_mark']=bool(e)
    inks[color]=mat
    return mat
def color(c,r=.34,m=0,e=0):return (c,r,m,e)
shell=color(0xB9C2CC,.34,.38)
white=color(0xE3E7EC,.35)
label=color(0xF9FBFF,.38,0,.62)
grey=color(0x929BAC,.33,.32)
silver=color(0xB9BEC6,.22,.79)
bright=color(0xDFE3E9,.18,.81)
charcoal=color(0x141924,.41,.17)
black=color(0x040A15,.6)
dusk=color(0x373F4A,.33,.2)
dark=color(0x121922,.33,.31)
rubber=color(0x252B36,.66)
glass=color(0x0A101A,.16,.24)
brass=color(0xC4985A,.27,.72)
blue=color(0x248BEE,.42)
green=color(0x4CB965,.39)
cyan=color(0x3475C4,.34)
deepblue=color(0x293D5B,.48)
pale=color(0xD2E3ED,.22,.1)
offwhite=color(0xEAEEF1,.38)
def start(key,desc,pos=(0,0,0),s=1):
    global group,origin,scale,parent
    group=key;origin=pos;scale=s
    coll=bpy.data.collections.new(desc)
    bpy.context.scene.collection.children.link(coll)
    groups[key]=coll
    parent=bpy.data.objects.new(key,None);coll.objects.link(parent)
    parent.location=(pos[0],pos[2],pos[1]);parent.scale=(s,)*3
    parent.empty_display_size=.01;parent['vision_origin']=key
def obj(name,data,c,x,y,z):
    o=bpy.data.objects.new(name,data);groups[group].objects.link(o)
    o.parent=parent;o.location=(x*.001,z*.001,y*.001)
    o['vision_group']=group;data.materials.append(material(c))
    return o
def stamp(name,x,y,z,txt,mm,c=label):
    d=bpy.data.curves.new(name,'FONT')
    d.body=txt;d.align_x='CENTER';d.align_y='CENTER';d.size=mm*.001
    d.resolution_u=3
    o=obj(name,d,c,x,y,z)
    o.rotation_euler[0]=PI/2
    return o
# Rounded rectangles and true lathed circular sections lofted from cross-sections.
# A port has a return lip, a wall behind it, and a real cavity, never a black decal.
def loft(name,x,y,c,sections,n=6,closed=False,bulge=0):
    verts=[];faces=[];a=4*n
    for z,w,h,r in sections:
        r=max(.15,min(r,w*.49999,h*.49999))
        for side in range(4):
            for i in range(n):
                angle=PI*.5*(side+i/(n-1))
                xx=(w*.5-r)*(1 if side==0 or side==3 else -1)+r*math.cos(angle)
                yy=(h*.5-r)*(1 if side<2 else -1)+r*math.sin(angle)
                yy*=1-bulge*(2*xx/w)**2
                verts.append((xx*.001,z*.001,yy*.001))
                # Include intermediate crown points along the long panel rims.
                if bulge and side in (0,2) and i==n-1:
                    for j in range(1,22):
                        xj=xx*(1-2*j/22)
                        yj=(h*.5 if side==0 else -h*.5)*(1-bulge*(2*xj/w)**2)
                        verts.append((xj*.001,z*.001,yj*.001))
    rings=len(sections)
    if bulge:a+=42
    for row in range(rings if closed else rings-1):
        t=row*a;u=((row+1)%rings)*a
        for i in range(a):
            j=(i+1)%a
            faces.append((t+i,u+i,u+j,t+j))
    if not closed:
        faces.extend([tuple(range(a)),tuple(reversed(range(a*(rings-1),a*rings)))])
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces);data.update()
    for p in data.polygons:p.use_smooth=len(p.vertices)==4
    return obj(name,data,c,x,y,0)
def body(name,x,y,z,w,h,d,c,r=2,k=.55,n=5,bulge=0):
    k=min(k,d*.45,r*.88)
    return loft(name,x,y,c,[(z,w-k*2,h-k*2,r-k),(z+.29*k,w-.58*k,h-.58*k,r-.29*k),(z+k,w,h,r),(z+d-k,w,h,r),(z+d-.29*k,w-.58*k,h-.58*k,r-.29*k),(z+d,w-k*2,h-k*2,r-k)],n,False,bulge)
def disk(name,x,y,z,r,d,c,k=.4,n=8):
    return body(name,x,y,z,r*2,r*2,d,c,r,k,n)
def ring(name,x,y,z,w,h,d,c,r,thick,k=.45,n=6):
    def section(t,b):return (t,w-2*b,h-2*b,max(.15,r-b))
    k=min(k,d*.4,thick*.4)
    # Start on lip, head down outside then return along the hidden inner wall.
    return loft(name,x,y,c,[section(z,k),section(z+.3*k,.29*k),section(z+k,0),
        section(z+d,0),section(z+d,thick),section(z+k,thick),
        section(z+.28*k,thick-.28*k),section(z,thick-k)],n,True)
def torus(name,x,y,z,r,d,c,t):
    return ring(name,x,y,z,2*r,2*r,d,c,r,t,.38,10)
def screw(x,y,z,r=2.4):
    disk('Phillips collar',x,y,z,r,1.75,grey,.45,5)
    for i in range(2):
        b=body('M2 slot',x,y,z-.13,1.24*r,.26*r,.3,dark,.18,.04,2)
        b.rotation_euler[1]=.45+i*PI/2
# Training replica. Visible contours follow the supplied photo; depths are adjustable.
# z in local mm, positive into cabinet. The bypass collector is cut through every
# buried face as well as the fascia. Each well has a flared opening and return.
BORE_DEPTH=28.0
PAD_DEPTH=18.0
def pocket_cut(name,x,y,w,h,r):
    # Use one closed cutter against each separate shell. Preserve crisp cap normals.
    tool=loft('FORM '+name,x,y,black,[(-32,w,h,r),(23,w,h,r)],14)
    bpy.context.view_layer.update()
    for key in ['E • black fascia','E • trim','E • front cowl','E • injection molded sleeve']:
        ob=bpy.data.objects[key]
        mod=ob.modifiers.new('Core '+name,'BOOLEAN')
        mod.operation='DIFFERENCE';mod.object=tool;mod.solver='EXACT'
        deps=bpy.context.evaluated_depsgraph_get()
        raw=ob.data
        final=bpy.data.meshes.new_from_object(ob.evaluated_get(deps),depsgraph=deps)
        ob.modifiers.clear();ob.data=final
        if raw.users==0:bpy.data.meshes.remove(raw)
        for face in final.polygons:
            if abs(face.normal.y)>.99999:face.use_smooth=False
    bpy.data.objects.remove(tool,do_unlink=True)
# Reference silhouette in front elevation. All five outlines have independent top
# keys. A key belongs to the bezel, not the throat, and blends out in the return.
def socket_rings(name,tag,x,y,finish,profiles):
    forms={'Monopolar 1':(-20,-9,6.6),'Bipolar':(-16,14,1.65),
           'Monopolar 2':(-28,25,2.33),'LigaSure / Bipolar':(-33,29,1.32)}
    if name not in forms:
        return loft(name+' • '+tag,x,y,finish,profiles,16,True)
    left,right,lower=forms[name]
    outer={"Monopolar 1":104,"Bipolar":109,"Monopolar 2":118,"LigaSure / Bipolar":127}[name]
    n=16;straight=44
    pts=[];polys=[]
    def ramp(q):return max(0,min(q,1))
    def add_point(u,v,z,w,h):
        effect=ramp((-z-7.5)/4.25)*ramp((v/h-.08)/.38)
        if tag in ("internal shoulder","deep lining") or w<outer-13:effect=0.0
        if name=='Monopolar 1':
            key=ramp((u-left)/(right-left));key=key*key*(3-2*key)
            v+=effect*(5.22-lower*key)
        else:
            key=min(ramp((u-left)/3),ramp((right-u)/3))
            v-=effect*lower*key
        # The die steps remain on the outer moulding. The clear aperture has an
        # uninterrupted capsule / rectangular perimeter, including at the back.
        shift=(2.8 if x<0 else -1.3)*ramp((outer-w-9)/13.0)
        pts.append(((u+shift)*.001,z*.001,v*.001))
    for z,w,h,r in profiles:
        r=max(.15,min(r,w*.49999,h*.49999))
        for side in range(4):
            for i in range(n):
                t=PI*.5*(side+i/(n-1))
                u=(w*.5-r)*(1 if side==0 or side==3 else -1)+r*math.cos(t)
                v=(h*.5-r)*(1 if side<2 else -1)+r*math.sin(t)
                add_point(u,v,z,w,h)
            if side in (0,2):
                for j in range(1,straight):
                    add_point(u*(1-2*j/straight),v,z,w,h)
    count=4*n+2*(straight-1)
    for row in range(len(profiles)):
        a=row*count;b=((row+1)%len(profiles))*count
        for i in range(count):
            j=(i+1)%count;polys.append((a+i,b+i,b+j,a+j))
    data=bpy.data.meshes.new(name+tag)
    data.from_pydata(pts,[],polys);data.update()
    for face in data.polygons:face.use_smooth=True
    return obj(name+' • '+tag,data,finish,x,y,0)

def port(name,x,y,w,h,r,contacts,inner,seat=BORE_DEPTH):
    a,b,ri=inner;z=-13.2;stop=z+seat
    pocket_cut(name,x,y,w-6,h-6,r-3)
    lip=color(0xB1B3BF,.4,.18);ceramic=color(0x8D91A3,.49,.22)
    if name=='Return':lip=color(0x565960,.48,.2);ceramic=color(0x2c2e35,.54,.08)
    throat=color(0x484D5A,.48,.06);core=color(0x02040A,.84)
    def sculpt(tag,finish,rings):
        return socket_rings(name,tag,x,y,finish,rings)
    sculpt('mould seam',rubber,[(-10.2,w+1.7,h+1.7,r+.85),(-8.4,w+1.7,h+1.7,r+.85),(-8.4,w-4,h-4,r-2),(-10.2,w-4,h-4,r-2)])
    # Closed ring profiles run down outside and up the inside of the cavity.
    sculpt('outer radius',lip,[(z+.54,w-2.3,h-2.3,r-1.15),(z+1.35,w-.7,h-.7,r-.35),(z+2.5,w,h,r),(-8.7,w,h,r),(-8.7,w-5,h-5,r-2.5),(-9,w-6.35,h-6.35,r-3.175),(2,w-6.35,h-6.35,r-3.175),(2,a+.8,b+.8,ri+.4),(z+4,a+1,b+1,ri+.5),(z+.39,w-6.6,h-6.6,r-3.3),(z+.02,w-4.4,h-4.4,r-2.2)])
    sculpt('funnel',ceramic,[(z+.12,w-4.6,h-4.6,r-2.3),(z+1.4,w-4.6,h-4.6,r-2.3),(z+11.6,a+2.3,b+2.3,ri+1.15),(z+11.6,a,b,ri),(z+9.8,a+.3,b+.3,ri+.15),(z+8.7,a+2,b+2,ri+1),(z+2.67,w-10.7,h-10.7,r-5.35),(z+.27,w-7.3,h-7.3,r-3.65)])
    sculpt('internal shoulder',throat,[(z+11.3,a+1.5,b+1.5,ri+.75),(z+14.2,a+1.5,b+1.5,ri+.75),(z+14.2,a-2,b-2,max(.65,ri-1)),(z+12.2,a-2,b-2,max(.65,ri-1)),(z+11.48,a-.8,b-.8,max(.9,ri-.4))])
    sculpt('deep lining',core,[(z+13.7,a,b,ri),(stop+.8,a,b,ri),(stop+.8,a-3.8,b-3.8,max(.4,ri-1.9)),(stop-1.5,a-2.7,b-2.7,max(.45,ri-1.35)),(z+13.7,a-2,b-2,max(.5,ri-1))])
    body(name+' • cavity floor',x,y,stop,a,b,2.4,core,ri,.6,12)
    for off in contacts:
        torus(name+' • contact well',x+off,y,stop-2.1,4.24,2.45,color(0x010206,.86),1.4)
        torus(name+' • phosphor sleeve',x+off,y,stop-.58,2.97,.9,color(0x080909,.81,.19),.44)
    if x>0 and y>0:
        for off in (-26,0,26):
            for side in (-1,1):
                q=body(name+' • key',x+off+side*1.3,y-h/2+6.1,z+.44,3.8,1,1.4,dusk,.45,.16,4)
                q.rotation_euler[1]=-side*.92
def energy():
    start('vi9Energy','01  能量平台  ·  主机',(0,1.412,0),S)
    body('E • injection molded sleeve',0,0,9,610,285,473,shell,45,11,10)
    body('E • main seam',0,0,26,612,285,4,rubber,46,1,8)
    body('E • front cowl',0,0,0,614,289,27,color(0xb2b4be,.34,.29),46,9,12,.064)
    body('E • trim',0,8,-5.5,603,238,15,bright,44,3,11,.235)
    body('E • black fascia',0,8,-9,599,234,12,color(0x0E1019,.47,.1),44,3,12,.224)
    for i in [-1,1]:
        for j in [66,401]:
            body('E • isolator foot',i*228,-148,j,61,14,43,rubber,5,3)
        for j in range(12):
            a=body('E • side vent',i*305.2,2,212+j*12,1.5,97,4,dark,.58,.18,3)
            for k in (-1,1):
                if j==0:screw(i*288,k*108,2.2)
    ring('E • LCD edge',-13,19,-13,272,164,6,silver,10,6,1.1,10)
    body('E • capacitive glass',-13,19,-15,264,154,8,glass,6,2)
    port('Monopolar 1',-227,55,104,51,24.8,[-16.2,6.8,21.8],(71.4,25.8,12.84))
    port('Bipolar',-227,-30,109,68,32.9,[-18,18],(77.5,36.1,17.995))
    port('Monopolar 2',214,56,118,51,16.3,[-23,0,23],(84.8,25.7,2.43))
    port('LigaSure / Bipolar',218,-47,127,46,13,[-23,0,23],(94,19.7,2.54))
    for x,y,txt in [(-213,92.1,'Monopolar 1'),(-228,14.6,'Bipolar'),(214,91.3,'Monopolar 2'),(217,-14,'LigaSure/Bipolar')]:
        stamp('E • channel',x,y,-9.6,txt,10.95)
    port('Return',253,-111,37,31,3.6,[],(26.2,18.6,1.1),21)
    for a in (-178,258):
        for j,angle in enumerate((.52,1.81,.52)):
            q=body('Surge • caution',a+(j-1)*1.13,91+(j-1)*3.3,-9.84,1.39,5.8,.36,label,.46,.1,4)
            q.rotation_euler[1]=angle
    body('Return • horizontal contact',255.9,-112.3,3.22,15.5,2.34,4.5,color(0x9b9891,.4,.46,1),.63)
    body('E • indicator plate',179,-116,-3,65,19,8,grey,2)
    for x,icon in ((119,'+'),(135,'v'),(150,'!'),(165,'=')):
        body('E • telltale',x+37,-116,-4,9,8,2,charcoal,1.5)
        stamp('E • pad icon',x+37,-116,-4.15,icon,7,white)
    for i in range(4):
        x=-96+i*40
        disk('E • soft button seal',x,-82,-12,12.1,5,black)
        torus('E • soft button rim',x,-82,-15,11.47,5,grey,.8)
        disk('E • soft button cap',x,-82,-17,10.55,5,black,1)
    body('E • ID tag',-238,-112,-2,59,29,5,grey,2)
    stamp('E • simulation label',-252,-107,-2.5,'E3',12,charcoal)
    stamp('E • name',-228,-108,-2.5,'Electrosurgical',4.9,charcoal)
    stamp('E • series',-239,-117,-2.5,'Platform   SIM',7.4,charcoal)
def flow():
    start('vi9Flow','02  气腹机  ·  UI 400',(0,1.153,.002),S)
    body('F • enamel cover',0,0,2,552,240,476,white,8,2.5)
    body('F • aluminum edge',0,0,-2,552,240,18,silver,5,1.65)
    body('F • black glass',0,0,-7,514,233,11,dark,3,1)
    for sign in [-1,1]:
        body('F • side rail',sign*268,0,-6,18,237,16,shell,1.8,.7)
        for j in [45,417]:body('F • foot',sign*211,-123.8,j,41,7.6,40,black,2.5,1)
        for j in range(16):
            body('F • side slot',sign*276.1,12,244+j*11,1.2,79,3.5,dark,.5,.16,3)
        for k in [-1,1]:screw(268*sign,k*105,-7,1.86)
    stamp('F • mark',-201,101,-7.6,'STORZ',22.4)
    stamp('F • mark sub',-201,88,-7.6,'KARL STORZ   -   ENDOSCOPY',5.5)
    stamp('F • model',25,102,-7.6,'endoflator 40',15.6)
    stamp('F • no',207,101,-7.6,'UI 400',15.6)
    ring('F • glass gasket',-19,1,-11,285,175,5,black,4,3,1)
    body('F • capacitive glass',-19,1,-12,279,169,9,glass,3)
    body('F • power boot',-213,-71,-12,30,63,9,black,2.6)
    body('F • rocker',-213,-71,-16,23,56,10,charcoal,3,1)
    for x in [151,184,217]:
        torus('F • lamp edge',x,23,-8,6,1,grey,.84)
    stamp('F • CO2',150,23,-8.4,'CO',7)
    stamp('F • dot',184,23,-8.4,'i',11)
    stamp('F • label',217,23,-8.4,'P',8)
    body('F • fitting mount',175,-65,-13,106,99,12,offwhite,8,2.8)
    ring('F • silicone bezel',175,-65,-16,96,90,5,pale,8,3,1.25)
    body('F • socket base',175,-66,-18,86,81,5,white,7,1)
    x=175;y=-68
    torus('F • lock flange',x,y,-22,38,6,grey,7)
    torus('F • clear molded port',x,y,-32,34.6,13,pale,6.2)
    torus('F • chrome ridge',x,y,-35,32,12,bright,3.8)
    torus('F • inner lock ring',x,y,-33,28.5,16,grey,4)
    torus('F • inner taper',x,y,-29,24.5,12,silver,5.7)
    disk('F • socket well',x,y,-20,20,6,black)
    torus('F • valve',x,y,-26,16,7,brass,4)
    for a in range(12):
        q=PI*a/6
        b=body('F • grip',x+34.4*math.sin(q),y+34.4*math.cos(q),-31,4,3,9,offwhite,1)
        b.rotation_euler[1]=q

def plugs():
    for i,c in enumerate((green,blue)):
        start('vi9Plug'+str(i),('05  绿色三针头','06  蓝色双针头')[i],(-.5,.95-.185*i,-.09))
        loft('tapered silicone',0,0,c,[(-36,50,21,5),(-35,52,22,5),(-32,53,23,6),(-18,53,23,6),
            (-4,52,23,7),(7,49,23,7),(14,43,22,8),(22,34,20,8),(25,23,19,8),(32,16,16,8)],8)
        body('notch',-8,0,-38,8,9,5,dark,1)
        if i==1:disk('key',-8,0,-38.5,1.3,1.2,brass)
        for x in ([-15,-3,15] if not i else [-14,14]):
            disk('pin • collar',x,0,-38,3.5,4,silver)
            disk('pin • post',x,0,-56,2.47,19,silver,.77)
            torus('pin • retention',x,0,-42.5,2.71,2,bright,.56)
            disk('pin • cap',x,0,-57,2.49,3,bright,1.21)
            for j in range(4):
                a=PI*j/2
                b=body('pin • relief',x+2.45*math.sin(a),2.45*math.cos(a),-54,.43,.2,10,dark,.08,.04,2)
                b.rotation_euler[1]=a
        loft('relief',0,0,c,[(28,17,17,8),(29,18,18,9),(37,17,17,8),(49,12,12,6),(93,10.8,10.8,5.4)],6)
        for j in range(3):
            disk('tail ridge',0,0,32+j*3,9-j*.55,1.4,c)
        start('vi9Aux'+str(i),('05  单极测试端','06  双极测试端')[i],(-.61,.95-.185*i,-.09))
        loft('curved body',0,0,c,[(-36,38,32,12),(-18,40,32,12),(-6,38,31,12),(4,33,28,11),(12,23,19,8),(25,14,14,7),(41,11,11,5),(93,11,11,5)],8)
        body('black plug',0,0,-51,33,28,19,dark,10,.8,7)
        for x in [-8,8]:
            torus('pin socket',x,0,-56.5,6.5,9,black,3.7)
            torus('pin contact',x,0,-54.2,2.8,4,brass,1)
    start('vi9Plug2','07  负极板回路线',(-.5,.58,-.09))
    body('keyed front',0,0,-51,18.7,11.4,24,cyan,2)
    for x in [-5.93,5.93]:body('terminal',x,0,-52,3,3,3,brass,1)
    loft('reinforced tab',0,0,cyan,[(-40,34,24,4),(-38,36,25,4),(-26,35,25,5),(-7,32,21,6),(14,19,16,6),(20,15,15,6),(45,11,11,5),(93,11,11,5)])
    for k in range(4):body('grip',0,11,-37+k*5,22,5,3,blue,1)
    body('spring latch',0,7,-43,12,3.1,10,blue,1)
    start('vi9Plug3','08  气腹管与过滤器',(-.5,.395,-.09))
    disk('filter stem',0,0,-57,12,42,pale,1.1,10)
    torus('stem seat',0,0,-47,15.3,19,offwhite,3)
    disk('blue inlet',0,0,-24,21,18,deepblue,1.7,10)
    disk('filter',0,0,-12,38,27,offwhite,3,12)
    torus('indigo filter',0,0,-4,39,10,deepblue,2)
    for j in range(12):
        a=PI*j/6
        tab=body('filter tab',math.sin(a)*28,math.cos(a)*28,14,2,15,3,white,1)
        tab.rotation_euler[1]=a
    disk('outlet',0,0,14,21,9,pale,2.2)
    disk('blue nozzle',0,0,19,14,19,deepblue,1)
    disk('hose',0,0,37,9,56,pale,1)
    for i in range(4):disk('hose grip',0,0,29+i*3.1,13-i*.5,2.1,cyan)
    start('vi9Plug4','09  30° 镜头线端',(-.5,.21,-.09))
    disk('signal line',0,0,-56,3.7,30,bright,.56)
    disk('retention',0,0,-58,4.25,6,bright,1.8)
    body('white cap',0,0,-32,40,35,43,offwhite,9,2)
    body('plastic collar',0,0,8,41,36,3,white,9,.6)
    loft('integral relief',0,0,deepblue,[(10,39,34,8),(18,39,34,8),(23,37,32,8),(28,31,27,8),(39,25,23,9),(55,19,18,8),(78,16,16,8),(93,16,16,8)],6)
    body('slot face',9,0,-33,6,17,2,black,1)
    for j in range(7):body('signal contacts',9,-6+j*2,-33.21,3,.82,.7,brass,.28,.1,2)
    st=stamp('angle',0,17.7,0,'30°',10,dusk)
    st.rotation_euler[0]=0;st.location.y=-.009;st.location.z=.0177
    start('vi9Camera','03  影像输入盒',(0,.964,.004),S)
    body('housing',0,0,-3,609,152,46,shell,15,4)
    body('front',0,0,-12,567,112,17,charcoal,9,2)
    for i in range(16):body('vent',-253+i*10,0,-13,5,63,5,black,2)
    ring('mount',148,0,-23,97,66,15,grey,13,8,2)
    body('socket',148,0,-15,85,60,5,black,10)
    torus('port',148,0,-21,10,7,silver,3)
    start('vi9Strip','04  导轨信息条',(0,1.647,.004),S)
    body('rail',0,0,-5,660,96,51,rubber,12,3)
    ring('rim',0,0,-11,659,94,11,grey,12,5,1.1)
    body('screen',0,0,-13,646,81,6,glass,8)
def preview():
    # Dynamic overlays in the build are actual interactive controls drawn by C#.
    # This separate collection is excluded from the game mesh.
    start('displayE','预览 · 能量触屏',(0,1.412,0),S)
    def lit(c):return color(c,.38,0,.55)
    body('LCD',-29,18,-17,283,172,3,lit(0x243545),5)
    for i,(left,right) in enumerate([(-168,-82),(-82,-28),(-28,38),(38,111)]):
        x=(left+right)/2
        body('tab',x,91,-18,right-left-2,17,2,lit(0x434a55),3)
        stamp('tab name',x,91,-19,('G1    CUT I','G2   COAG','G3   Insufflat','G4   Argon')[i],9.4)
    for i in range(4):
        x=-29+70*(i-1.5)
        body('tile',x,42,-18,69,77,2,lit((0x2c3546,0x273544,0x2d3c47,0x293744)[i]),2)
        stamp('value',x,56,-19,'30' if i<2 else '---',32)
        stamp('legend',x,12,-19,['PURE','FORCED','EFFECT','EFFECT'][i],9.7)
        stamp('small',x,23,-19,['CUT','COAG','CUT','COAG'][i],5.6)
        for k in range(2):
            q=x+(k-.5)*29
            body('button',q,36,-19,27.9,14,2,lit((0xf4b52b,0x63bfea,0x5ea393,0x9493a3)[i]),4)
            stamp('glyph',q,36,-20,'+' if k else '-',16,dark)
    for x in (-99,-29,41):body('Divider',x,42,-19,.86,77,1,grey,.35)
    body('Divider',-29,1,-19,279,.96,1,grey,.39)
    body('Divider',-29,-34,-19,1,69,1,grey,.42)
    body('standby panel',-54,-25,-18,33,11,1,lit(0x28816d),2)
    stamp('standby',-54,-25,-19,'STANDBY',6.3)
    for i in range(2):
        body('key',-96+(i-.5)*27,-45,-19,26,14,3,lit(0x8595a7),5)
        stamp('key sign',-96+(i-.5)*27,-45,-20,'+' if i else '-',17)
    for a in range(14):
        t=a*PI/7
        b=body('wheel',42+21*math.sin(t),-33+21*math.cos(t),-19,8.45,11,3,lit(0x5b737e),.9)
        b.rotation_euler[1]=t
    for ob in groups['displayE'].objects:
        if ob==parent:continue
        ob.location.x=(ob.location.x+.029)*.911-.013
        ob.location.z=(ob.location.z-.018)*.866+.019
        ob.scale.x*=.911
        if ob.type=='FONT':ob.scale.y*=.866
        else:ob.scale.z*=.866
    c=lit(0x57F096)
    for x,shade in [(-96,c),(-56,label)]:
        torus('power',x,-82,-18,5.58,1.38,shade,1.36)
        body('power gap',x,-77,-18.4,4.5,4,1,black,.5)
        body('power stem',x,-78,-18.7,1.43,6,1,shade,.6)
    stamp('info',-16,-82,-18.1,'i',14)
    for x,y in ((22,-81),(27,-84)):torus('settings',x,y,-18,3.45,1,label,1.1)
    for x in [56,64]:body('return',x,-82,-12,7,9,4,c)
    body('sensor',60,-76,-12,6,2,4,c,.95)
    start('displayF','预览 · 气腹触屏',(0,1.153,.002),S)
    body('TFT',-19,1,-14,276,162,4,lit(0x203861))
    body('mode',-19,69,-16,273,23,3,lit(0x132643))
    stamp('title',-97,70,-17,'High Flow',16)
    for j in range(2):
        x=-63+99*j
        body('gauge',x,-13,-17,29,78,3,lit(0x0A1D37))
        body('value',x+28,-28,-18,23,20,4,lit(0xA7DDF3))
        body('line',x,-28,-18,30,4,4,label)
        stamp('value',x+28,-28,-19,str(12+3*j),15,dark)
        stamp('number',x-33,-28,-18,'3',41)
        stamp('name',x-28,46,-18,'Pressure' if not j else 'Flow',14)
        for k in range(2):
            body('gauge key',x,-13+78*(k-.5),-18,29,16,4,lit(0x87BFD9))
            stamp('key sign',x,-13+78*(k-.5),-19,'+' if k else '-',17,dark)
    stamp('patient',-134,-46,-18,'18.0',15)
    stamp('mode',-134,13,-18,'P1',18)
    torus('flow button',96,-59,-18,13,6,lit(0xF8C859),3.6)
    stamp('power',-213,-53,-17,'I',14);stamp('power',-213,-89,-17,'O',14)
    disk('LED',-213,-71,-17,3.1,3,lit(0x69E698))
def stage():
    start('studio','预览 · 原台车层板位置')
    for y in (1.035,1.266,1.553):
        body('shelf at FBX datum',0,y*1000,-19,594,30,406,white,8,4)
    for x in (-301,301):
        body('side post',x,1300,-8,43,980,401,white,8,3)
    body('back wall',0,1275,535,4900,2900,120,color(0x788A96,.72),5)
    for i in (-1,1):
        for j in range(7):
            body('cabinet',i*872,665+j*195,385,693,190,110,color(0x83909D,.33,.42),5,1.5)
            body('handle',i*872,715+j*195,359,196,12,52,silver,3)
def lights():
    scene=bpy.context.scene
    def place(name,obj,xyz,look=(0,0,1.288)):
        o=bpy.data.objects.new(name,obj);scene.collection.objects.link(o);o.location=xyz
        o.rotation_euler=(Vector(look)-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
        return o
    def soft(x,y,z,s,t,e):
        l=bpy.data.lights.new('Medical softbox','AREA');l.shape='RECTANGLE';l.energy=e;l.size=s;l.size_y=t
        place('Softbox',l,(x,y,z))
    soft(-.76,-.87,2.18,1.16,.42,31)
    soft(.65,-.8,1.87,.36,1.4,17)
    soft(.02,-.48,.71,.98,.23,7)
    soft(-.14,.24,2.27,1.52,.61,40)
    cam=bpy.data.cameras.new('Inspection lens')
    scene.camera=place('Panel 04',cam,(.012,-1.05,1.307))
    cam.lens=37
    scene.world=bpy.data.worlds.new('Ambient');scene.world.color=(.28,.32,.4)
    scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
    scene.render.threads_mode='FIXED';scene.render.threads=6
    scene.render.resolution_x=1664;scene.render.resolution_y=936;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.exposure=.26
def pendant():
    # A09. The front-face moulding, rocker and three push controls have
    # independent origins so their real positions are also the hit positions.
    def component(id,title,x=0,y=0,z=0):
        start(id,title,(1.4+x*.00042,1.12+y*.00042,z*.00042),.42)
    component('vi9Pendant','A09 • 手控器外壳及密封圈')
    shellpts=[(305,582),(363,578),(414,569),(453,554),(477,535),(491,515),(496,491),(500,-115),(494,-148),(463,-220),(407,-311),(329,-412),(211,-545),(185,-568),(151,-580),(129,-584)]
    center=[(156,56),(180,51),(203,36),(215,14),(215,-91),(210,-113),(148,-194),(140,-210),(141,-425),(135,-445),(112,-457),(95,-460)]
    def casing(name,path,z,d,s,c):
        pts=list(reversed(path))+[(-x,y) for x,y in path];n=len(pts)
        k=min(17,d*.43)
        v=[];f=[]
        for zz,m in ((z,.976),(z+k*.14,.986),(z+k*.49,.996),(z+k,1),(z+d-k,1),(z+d-k*.29,.994),(z+d,.976)):
            v.extend((x*s*m*.001,zz*.001,y*s*m*.001) for x,y in pts)
        for a in range(6):
            t=a*n;u=t+n
            for i in range(n):
                j=(i+1)%n
                f.append((t+i,u+i,u+j,t+j))
        f.extend([tuple(range(n)),tuple(reversed(range(6*n,7*n)))])
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],f);mesh.update()
        for p in mesh.polygons:p.use_smooth=len(p.vertices)==4
        obj(name,mesh,c,0,0,0)
    casing('Rubber impact shell',shellpts,-7,108,1,rubber)
    casing('Upper trim',shellpts,-12,18,.964,dusk)
    casing('Gasket',shellpts,-15,18,.94,black)
    casing('ABS body',shellpts,-22,21,.919,offwhite)
    casing('Grip rim',center,-30,16,1.057,shell)
    casing('Keypad',center,-35,16,1,charcoal)
    body('Screen backplate',0,303,-43,704,369,29,grey,14,6)
    body('Screen glass',0,303,-51,686,349,18,glass,6,3)
    for i in (-1,0,1):
        body('Speaker',341+i*23,-42,-24,16,6,4,black,3)
    body('Rocker housing',0,-332,-44,134,155,18,black,13,3)
    body('Rocker recess',0,-332,-47,120,145,11,rubber,10,3)
    for j in range(3):
        for sign in [-1,1]:
            body('Detent',0,-323+sign*(48+j*5),-49,97,2,4,dark,1)
    component('vi9Pad','A09 • 四向键',0,-78,-44)
    disk('Outer bezel',0,0,-8,99,23,silver,5,14)
    disk('Slip ring',0,0,-14,85,18,black,2,14)
    disk('Direction button',0,0,-22,80,18,white,5,14)
    torus('Inset line',0,0,-22.4,74,1,grey,1.5)
    disk('Pilot bezel',0,0,-26,14,6,silver,1.6)
    for i in range(4):
        a=i*PI*.5
        b=body('Direction',43*math.cos(a),43*math.sin(a),-23,43,6,3,dark,3)
        b.rotation_euler[1]=-a
    component('vi9Red','A09 • 红色按键',-274,-207,-41)
    disk('Housing',0,0,-9,66,32,color(0x963323,.36),5,12)
    disk('Recess',0,0,-14,57,17,color(0x70160B,.35),3,12)
    disk('Keycap',0,0,-25,54,19,color(0xCC3D25,.31),6,12)
    torus('Ridge',0,0,-26,46,3,color(0xB43416,.3),2)
    body('Triangle',0,14,-27,39,4,3,white,2)
    for s in (-1,1):
        b=body('Triangle',s*9.5,-2,-27,40,4,3,white,2)
        b.rotation_euler[1]=-s*1.035
    component('vi9Power','A09 • 电源键',274,-217,-38)
    disk('Power seal',0,0,-9,64,31,dusk,4,12)
    disk('Keycap',0,0,-21,60,18,offwhite,6,12)
    edge=color(0x2476B0,.28)
    torus('Power logo',0,0,-22,20,3,edge,6)
    body('Break',0,17,-23,16,14,3,offwhite,2)
    body('Mark',0,15,-24,6,20,3,edge,2)
    component('vi9Zoom','A09 • 上下摇杆',0,-323,-61)
    body('Seesaw',0,0,-5,98,54,27,dusk,6,3)
    body('Rocker cap',0,0,-14,149,71,19,offwhite,13,5)
    for s in [-1,1]:
        for side in [-1,1]:
            b=body('Arrow',5*side,s*17,-15,16,5,3,dark,2)
            b.rotation_euler[1]=s*side*PI*.25
    # Studio preview only; interactive LCD, pilot and readouts live in Unity.
    component('displayPad','A09 • 预览屏幕')
    disk('LED',0,-78,-74,10,9,cyan)
    lcd=color(0x053D87,.22,0,1);outline=color(0x56ACF4,.38,0,1)
    body('LCD',0,303,-53,675,337,3,lcd,4)
    stamp('Help',-175,427,-55,'PRESS AND HOLD TO ENABLE',15)
    for i,word in enumerate(('DEPLOY','STOW','ENABLE')):
        ring('Top key',67+96*i,410,-55,92,69,3,outline,3,2)
        stamp('Command',67+96*i,410,-56,word,14)
    for i,word in enumerate(('PATIENT RIGHT','PATIENT LEGS','PATIENT LEFT')):
        ring('Bottom key',180*(i-1),208,-55,172,30,3,outline,3,2)
        stamp('Position',180*(i-1),208,-56,word,13)
    ring('Anatomy',-196,375,-55,152,29,3,outline,3,2)
    stamp('Mode',-196,375,-56,'PELVIC',14)
    ring('Icon',0,303,-55,137,121,3,outline,31,5)
    ring('Key',0,334,-55,98,39,3,outline,7,3)
    disk('OK',0,288,-55,15,3,label)
    disk('Switch',0,262,-55,8,3,label)
    body('Divider',0,185,-55,620,2,3,outline,1)
    stamp('Message',0,162,-55,'READY',15)
def inspect_pad():
    sc=bpy.context.scene
    sc.camera.location=(1.453,-.85,1.195)
    sc.camera.rotation_euler=(Vector((1.4,0,1.12))-sc.camera.location).to_track_quat('-Z','Y').to_euler()
    sc.camera.data.lens=50
    sc.render.resolution_x=800;sc.render.resolution_y=960
    for ob in sc.objects:
        if ob.type=='LIGHT':
            ob.location.x+=1.4
    sc.render.filepath=str(LAB/'vision9_pendant.png')
    bpy.ops.render.render(write_still=True)
    for ob in sc.objects:
        if ob.type=='LIGHT':ob.location.x-=1.4


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    energy();flow();plugs();preview();pendant();stage();lights()
    for screen in bpy.data.screens:
        for a in screen.areas:
            if a.type=='VIEW_3D':
                v=a.spaces.active
                v.overlay.show_extras=False;v.overlay.show_relationship_lines=False
                v.shading.color_type='MATERIAL'
                v.region_3d.view_location=(0,0,1.21)
                v.region_3d.view_distance=1.4
                v.region_3d.view_rotation=Vector((.05,-1,.16)).to_track_quat('Z','Y')
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(SRC),compress=True)

def array(seq,name,n,dtype=np.float32):
    a=np.empty(len(seq)*n,dtype)
    seq.foreach_get(name,a)
    return a.reshape((-1,n))
def emit():
    scene=bpy.context.scene
    geo=bpy.context.evaluated_depsgraph_get()
    pieces={}
    for o in scene.objects:
        key=o.get('vision_group','')
        if not key.startswith('vi9'):continue
        sub=pieces.setdefault(key,[])
        q=o.evaluated_get(geo)
        mesh=q.to_mesh()
        mesh.calc_loop_triangles()
        if not mesh.loop_triangles:raise ValueError(o.name+' is empty')
        indices=array(mesh.loop_triangles,'loops',3,np.int32)[:,(0,2,1)]
        sel=array(mesh.loops,'vertex_index',1,np.int32).flatten()
        M=np.asarray(o.parent.matrix_world.inverted()@o.matrix_world)
        p=(array(mesh.vertices,'co',3)@M[:3,:3].T+M[:3,3])[sel][:,(0,2,1)]
        n=(array(mesh.corner_normals,'vector',3)@np.linalg.inv(M[:3,:3]))[:,(0,2,1)]
        n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-8)
        corners=np.zeros((len(p),9),dtype='<f4')
        corners[:,:3]=p;corners[:,3:6]=n
        mat=o.data.materials[0]
        rgb=np.array(mat.diffuse_color[:3])
        r,g,b=np.clip(np.rint(255*np.where(rgb<=.0031308,rgb*12.92,1.055*np.maximum(rgb,0)**(1/2.4)-.055)),0,255).astype(int)
        color=(int(r)<<16)+(int(g)<<8)+int(b)+(int(mat.get('lit_mark',False))<<24)
        corners.view('<u4')[:,8]=color
        if not np.isfinite(corners).all():raise ValueError(o.name)
        _,pick,inv=np.unique(corners.view('V36').ravel(),return_index=True,return_inverse=True)
        sub.append((corners[pick],inv.ravel()[indices]))
        q.to_mesh_clear()
    out=io.BytesIO()
    def ns(*values):out.write(struct.pack('<'+'i'*len(values),*values))
    ns(0,len(pieces))
    assert len(pieces)==16,len(pieces)
    for key,parts in sorted(pieces.items()):
        rows=[];idx=[];count=0
        for v,i in parts:
            rows.append(v);idx.append(i+count);count+=len(v)
        rows=np.concatenate(rows);idx=np.concatenate(idx).astype('<i4')
        print(key,len(parts),count,len(idx),'tris',rows[:,:3].min(axis=0),rows[:,:3].max(axis=0))
        ns(len(key));out.write(key.encode());ns(1,-1,0,count)
        out.write(rows.tobytes());ns(idx.size);out.write(idx.tobytes())
    DST.write_bytes(out.getbuffer())
    print('Exported',DST,flush=True)
def leads():
    # Use the SAME editable plug meshes, repositioned only for the material proof.
    sc=bpy.context.scene
    for ob in list(sc.objects):
        if ob.type in ('LIGHT','CAMERA','EMPTY'):continue
        if not ob.get('vision_group','').startswith('vi9Plug'):ob.hide_render=True
    start('mat','样品台')
    fabric=color(0x5194AB,.85)
    plate=body('nonwoven',0,0,-20,1700,1100,42,fabric,12,4)
    plate.rotation_euler[0]=-PI/2
    for i,tint in enumerate((green,blue,cyan,pale,deepblue)):
        root=bpy.data.objects['vi9Plug'+str(i)]
        h=(.0116,.0116,.0135,.039,.018)[i]
        x=(i-2)*.094
        root.location=(x,0,.022+h)
        curve=bpy.data.curves.new('Cable','CURVE');curve.dimensions='3D'
        curve.bevel_depth=.0056 if i<3 else .0092 if i==3 else .0078
        curve.bevel_resolution=4
        spline=curve.splines.new('BEZIER')
        spline.bezier_points.add(4)
        for v,xyz in zip(spline.bezier_points,[(x,.091,.022+h),(x,.13,.022+h),(x+.018,.195,.023+curve.bevel_depth),(x+.01,.265,.023+curve.bevel_depth),(x+.145,.6,.026+curve.bevel_depth)]):
            v.co=xyz;v.handle_left_type='AUTO';v.handle_right_type='AUTO'
        obj('lead',curve,tint,0,0,0)
    for ob in sc.objects:
        if ob.type=='LIGHT':
            ob.data.energy*=.32;ob.location.z-=.43
            ob.rotation_euler=(Vector((0,0,0))-ob.location).to_track_quat('-Z','Y').to_euler()
    sc.camera.location=(.009,-.555,.385)
    sc.camera.rotation_euler=(Vector((0,.023,.041))-sc.camera.location).to_track_quat('-Z','Y').to_euler()
    sc.camera.data.lens=43
    sc.render.filepath=str(LAB/'vision9_leads.png')
    bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    if '--edited' not in sys.argv:build()
    emit()
    if '--render' in sys.argv:
        sc=bpy.context.scene
        sc.render.filepath=str(LAB/'vision9.png')
        bpy.ops.render.render(write_still=True)

    if '--detail' in sys.argv:
        sc=bpy.context.scene;cam=sc.camera
        dest=ROOT/'Models'/'Details10';dest.mkdir(exist_ok=True)
        for name,collec in groups.items():
            if name not in ('vi9Energy','displayE'):collec.hide_render=True
        cam.data.clip_start=.001;cam.data.lens=59
        sc.render.resolution_x=1800;sc.render.resolution_y=996
        sc.cycles.samples=13
        for name,t,pos in [('front',(0,-.014,1.412),(0,-.976,1.412)),('left',(-.179,-.009,1.423),(-.391,-.419,1.484)),('right',(.158,-.01,1.413),(.411,-.479,1.484))]:
            cam.location=pos;cam.rotation_euler=(Vector(t)-cam.location).to_track_quat('-Z','Y').to_euler()
            sc.render.filepath=str(dest/(name+'.png'))
            bpy.ops.render.render(write_still=True)
    if '--pendant' in sys.argv:inspect_pad()
    if '--leads' in sys.argv:
        bpy.context.scene.render.resolution_x=1664;bpy.context.scene.render.resolution_y=936
        leads()


