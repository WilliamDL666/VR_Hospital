"""Render and export study specimens. Always launch in a separate background Blender:
blender -b --factory-startup -P Tools/scopes9.py -- --render
Lengths modelled in mm then converted to metres. The visual fit is illustrative.
"""
import bpy, bmesh, sys, math, struct, time, os, random
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector, Matrix, Euler
import numpy as np
if not bpy.app.background:
    raise RuntimeError("Use a fresh background process, never the working scene")
base=Path(__file__).resolve().parents[1]
out=base/"Models";out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name="Plate 03 | Scope & cannula"
scene.unit_settings.system="METRIC"
materials={};groups={};camFrame={}
def color(c):return [(c>>i&255)/255 for i in [16,8,0]]
def mat(name,c,m=0,r=.32):
    o=bpy.data.materials.new(name);o.use_nodes=True
    b=next(n for n in o.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    rgba=[x**2.2 for x in color(c)]+[1]
    o.diffuse_color=rgba
    b.inputs["Base Color"].default_value=rgba
    b.inputs["Metallic"].default_value=max(0,m)
    b.inputs["Roughness"].default_value=r
    o['color_code']=c;o['reflectivity']=m;o['rough']=r;materials[name]=o
    return o
steel=mat('Polished stainless',0xD8E0EB,.93,.16)
satin=mat('Brushed aluminium',0xB6C1D1,.78,.32)
dark=mat('Graphite steel',0x788598,.86,.26)
gun=mat('Drive housing steel',0x495566,.58,.28)
ebony=mat('Carbon graphite',0x212838,.18,.29)
shadow=mat('Socket',0x0E1320,.03,.57)
iv=mat('Cool white polymer',0xf4f9fe,0,.33)
grey=mat('Satin polymer',0xdce6f0,0,.27)
grip=mat('Grip',0x435067,.05,.44)
cable=mat('Graphite blue silicone',0x2b4566,0,.48)
glass=mat('Lens',0x35637A,.57,.13)
copper=mat('Copper',0xd99054,.52,.27)
gold=mat('Gold',0xd5a857,.64,.28)
blue=mat('Blue',0x2976da,0,.39)
green=mat('Green',0x47ba64,0,.47)
beige=mat('Champagne',0x9a8d65,.17,.38)
purple=mat('Iris',0x7350b5,.13,.36)
fabric=mat('Blue sterile field',0x348bb3,-1,.84)
gauze=mat('Cotton',0xf6f6fa,-1,.85)
def group(name,offset=(0,0,0),scale=1):
    global cur
    cur=bpy.data.collections.new(name);scene.collection.children.link(cur)
    groups[name]=cur
    camFrame[name]=Matrix.Translation(Vector(offset)*.001)@Matrix.Scale(scale,4)
def mesh(name,v,f,c,smooth=True,bev=0):
    m=bpy.data.meshes.new(name);m.from_pydata([tuple(q*.001 for q in p) for p in v],[],f)
    m.materials.append(c);m.update()
    o=bpy.data.objects.new(name,m);cur.objects.link(o)
    if smooth or bev:
        m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),dtype=bool))
    if bev:
        b=o.modifiers.new('Edge radius','BEVEL');b.width=.001*bev;b.segments=3;b.limit_method='ANGLE';b.harden_normals=True
        w=o.modifiers.new('Weighted shading','WEIGHTED_NORMAL');w.keep_sharp=True
    return o
def block(name,p,size,c,bev=.35):
    v=[(p[0]+i*size[0]/2,p[1]+j*size[1]/2,p[2]+k*size[2]/2) for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    return mesh(name,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c,False,min(bev,min(size)*.46))
def plate(name,pts,z,d,c,b=.28):
    if sum(a[0]*q[1]-a[1]*q[0] for a,q in zip(pts,pts[1:]+pts[:1]))<0:pts=pts[::-1]
    n=len(pts);v=[(x,y,h) for h in (z-d/2,z+d/2) for x,y in pts]
    return mesh(name,v,[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],c,False,b)
def lathe(name,profile,c,origin=(0,0,0),axis=(1,0,0),n=40,closed=True):
    rot=Vector((1,0,0)).rotation_difference(Vector(axis)).to_matrix()
    v=[Vector(origin)+rot@Vector((x,cos(i*2*pi/n)*r,sin(i*2*pi/n)*r)) for x,r in profile for i in range(n)]
    f=[]
    for j in range(len(profile)-(not closed)):
        a=j*n;b=(a+n)%len(v)
        for k in range(n):
            h=(k+1)%n;f.append((a+k,a+h,b+h,b+k))
    return mesh(name,v,f,c)
def band(name,a,b,r,c,s=.2,n=32,ri=.01,origin=(0,0,0),axis=(1,0,0)):
    s=min(s,(b-a)*.28,(r-ri)*.38)
    return lathe(name,[(a,ri),(a,r-s),(a+.22*s,r-.28*s),(a+s,r),(b-s,r),(b-.22*s,r-.28*s),(b,r-s),(b,ri)],c,origin,axis,n)
def pin(name,p,axis,h,r,c,s=.16,n=16,ri=.01):
    return band(name,0,h,r,c,s,n,ri,p,axis)
def tube(name,path,r,c,steps=5,n=12,loop=False,ellipse=1):
    p=list(map(Vector,path));ex=[p[-1] if loop else 2*p[0]-p[1]]+p+([p[0],p[1]] if loop else [2*p[-1]-p[-2]])
    q=[]
    for j in range(len(ex)-3):
        a,b,f,d=ex[j:j+4]
        for i in range(steps):
            t=i/steps
            q.append((2*b+(f-a)*t+(2*a-5*b+4*f-d)*t*t+(-a+3*b-3*f+d)*t*t*t)*.5)
    if not loop:q.append(p[-1])
    v=[];faces=[];u=Vector((0,0,1))
    for j,x in enumerate(q):
        axis=(q[(j+1)%len(q) if loop else min(j+1,len(q)-1)]-q[j-1 if loop else max(j-1,0)]).normalized()
        if abs(u.dot(axis))>.999:u=Vector((1,0,0))
        b=axis.cross(u).normalized();u=b.cross(axis).normalized()
        for k in range(n):
            a=k*2*pi/n;v.append(x+r*(b*cos(a)+u*sin(a)*ellipse))
        if j or loop:
            for k in range(n):
                h=(k+1)%n;off=((j-1)%len(q))*n;faces.append((off+k,j*n+k,j*n+h,off+h))
    return mesh(name,v,faces,c)
def decal(text,p,size,c,angle=0):
    d=bpy.data.curves.new('Laser marking','FONT');d.body=text;d.size=size*.001;d.align_x='CENTER';d.align_y='CENTER';d.resolution_u=5;d.extrude=.000025
    d.materials.append(c)
    ob=bpy.data.objects.new('Marking '+text,d);cur.objects.link(ob);ob.location=Vector(p)*.001;ob.rotation_euler.z=angle
    return ob
def clone(src,offset=(0,0,0),scale=1):
    for ob in groups[src].objects:
        dup=ob.copy();cur.objects.link(dup);dup.location=ob.location*scale+Vector(offset)*.001;dup.scale*=scale
def shell():
    # Nominal sleeve length 160 in the deck; axis x spans [-80,+80] before the seal.
    lathe("8 mm bore • cannula",[(-80,4.11),(-80,4.43),(-79.8,4.62),(-79.2,4.65),(19,4.65),(19.3,4.81),(22.5,4.81),(23,4.7),(28,4.7),(28.3,5.2),(28.4,5.7),(29,5.9),(47,5.9),(49,6.65),(50,6.65),(50,4.11)],steel,n=52)
    lathe('Forged shoulder',[(45.5,4.12),(45.5,5.74),(46.4,6.1),(47.8,6.45),(48.8,7.12),(55.3,13.9),(56.2,14.38),(58.2,14.38),(58.5,11.8),(52,5.98),(51,4.12)],satin,n=48)
    band('Outer hub',56.3,81.1,14.52,dark,.47,60,12.09)
    band('Hub edge',80.8,82.2,14.87,steel,.4,52,12.3)
    band('Retaining groove',79.6,80.1,14.56,gun,.06,48,12.5)
    band('Collar line',56.2,56.7,14.55,steel,.08,44,13)
    band('Shoulder line',29,29.3,5.93,dark,.04,32,5.2)
    plate('Integral carriage saddle',[(44,-5),(46,-11),(49,-12),(77,-12),(78,-14),(76,-16.4),(47,-16.4),(44,-14.8)],0,13,satin,.68)
    # Ramped slotted ear with an open pass-through, rather than a rectangular decal.
    plate('Lug left',[(47,-15),(51,-24.8),(54,-26),(54,-22.8),(52,-21.5),(51.8,-19),(53.2,-18),(54,-15)],0,12,dark,.53)
    plate('Lug right',[(73,-15),(70,-24.8),(67,-26),(67,-22.8),(69,-21.5),(69,-19),(67.7,-18),(67,-15)],0,12,dark,.53)
    block('Lug rim',(60.5,-24.55,0),(16,3.25,12),dark,.88)
    block('Lug threshold',(60.5,-16.8,0),(20,3.5,12),dark,.68)
    block('Sliding rail',(60,-15.3,6.18),(31,1.54,1.5),steel,.44)
    decal('8',(67,0,14.59),4.7,gun,pi/2)
def seal():
    band('Insert',-17.6,1.3,10.9,iv,.42,46,4.4)
    band('Ring gasket',-3.4,-1.1,11.67,ebony,.38,40,9)
    band('Cap skirt',0,6.3,15.73,grey,.84,48,5.4)
    band('Snap seam',6.3,6.6,15.43,grip,.10,44,6.7)
    band('Cap face',6.55,12.3,15.77,iv,.92,48,10.4)
    band('Seat',6.3,12.39,10.2,iv,.4,52,5.4)
    band('Diaphragm',7.3,12.19,5.56,shadow,.47,36,3.8)
    for s in [-1,1]:
        block('Jaw receiver',(5,0,14.4*s),(13.6,13,3.4),iv,1.47)
        block('Spring release',(4.1,-4.4,16.9*s),(10.7,9.8,2.73),grip,.95)
        for i in range(5):block('Release rib',(1+i*1.5,-4.1,18.34*s),(.65,6.32,.54),gun,.26)
        block('Disc index',(12.35,11.4*s,0),(.66,1.88,4.02),ebony,.22)
    block('Tap socket',(5.7,-15.64,0),(9.9,8,8.2),iv,1.43)
    pin('Stopcock body',(-5.5,-19.7,0),(1,0,0),17,3.96,iv,n=28,ri=1.82)
    pin('Tapered side outlet',(3.45,-21.4,0),(0,-1,0),7.8,2.6,grey,n=32,ri=1.45)
    for q in range(2):pin('Outlet collar',(3.45,-25.7-q*2.4,0),(0,-1,0),1,3.3,iv,n=32,ri=1.52)
    pin('Control',(11.3,-19.7,0),(1,0,0),2,4,grip,ri=1.73)
    block('Valve tab',(12.8,-15.6,0),(2.75,8.9,3.8),grip,.94)
def obturator():
    lathe('Smooth black core',[(-105,.01),(-104.4,1.22),(-102.6,2.24),(-99,3.05),(-95,3.53),(-91,3.81),(85,3.81),(85,.01)],ebony)
    lathe('Hub interface',[(81,3.84),(81,6.6),(87,6.92),(89,11),(96,10),(101,.01)],iv)
    for s in [-1,1]:
        block('Wing grip',(93,10*s,0),(14.1,21,17),iv,6)
        block('Flat wing',(88.5,18*s,0),(4,8,16.2),grey,1.72)
        block('Clip',(94,0,10*s),(15.3,6,6),satin,2.3)
        for x in range(4):block('Clip rib',(89+x*2.7,0,13*s),(.93,5,.8),steel,.32)
    block('Handle',(95,0,0),(20,34,15),iv,6.7)
    decal("8",(97,0,7.57),4,dark,pi/2)
group('sc9fitTube');shell()
group('sc9fitSeal');seal()
group('sc9fitCore');obturator()
group('sc9in09',(-35,-118,25),1.31);clone('sc9fitTube');clone('sc9fitSeal',(82,0,0))
group('sc9in10');clone('sc9fitCore')
def camera_body():
    band('Silver camera shell',176,246,25.42,satin,2.1,60)
    band('Strain ferrule',243,246.7,25.77,steel,1,52)
    band('Terminal ring',242.4,243,25.54,gun,.11,48)
    block('Side panel',(210.5,0,24.48),(53,27,3.05),dark,1.48)
    plate('Optic nameplate',[(193.7,8.5),(225,8.5),(225,-8.5),(201.6,-8.5)],26.07,.46,ebony,.17)
    decal('30°',(211.5,.3,26.44),16.8,satin)
    # The three control buttons sit on a recessed saddle on the upper surface.
    block("Control pad",(198,23.1,0),(42.5,8.7,34.5),iv,3.8)
    for k in [-1,0,1]:
        block('Key well',(202,27.6,k*10.6),(11.8,1.2,9.2),grip,.56)
        block('Silicone key',(202,28.35,k*10.6),(10.9,1.75,8.52),iv,.7)
        pin('Key symbol',(202,29.2,k*10.6),(0,1,0),.16,2.14,grip,n=18,ri=1.74)
        if k==1:
            for a in range(4):
                theta=pi*a*.5
                tube("Tick",[(202+u*cos(theta),29.34,10.6+u*sin(theta)) for u in (1.31,3.11)],.23,grip,2,8)
        elif k==0:
            tube("Viewfinder",[(202+u,29.35,v) for u,v in [(-2.33,-3.1),(-2.33,3.1),(2.33,3.1),(2.33,-3.1)]],.18,grip,1,8,True)
        else:
            for i in range(5):
                theta=pi*(.5+i*.25)
                tube('Lamp rays',[(202+u*cos(theta),29.33,-10.6+u*sin(theta)) for u in (2.61,3.44)],.22,grip,2,8)
            for u in (2.55,3.32):block('Lamp base',(202+u,29.33,-10.6),(.39,.2,2.22),grip,.05)
    sign=decal('30°',(187,27.64,0),5.75,grip)
    sign.rotation_euler=Euler((pi/2,pi/2,0),'ZXY')
    pin('Locator recess',(214,23.5,0),(0,1,0),2.15,3.57,dark,n=24,ri=2.44)
    pin('Locator insert',(214,25,0),(0,1,0),.96,1.74,steel,n=20)
    # Offset mounting plate, indexing tabs, twin drive sockets, tapped pilot holes.
    block("Black mounting foot",(167.5,-11.2,0),(16.7,71,44),ebony,7.4)
    block("Drive insert",(159.4,-11.2,0),(2.4,65,39.8),shadow,1.16)
    for s in [-1,1]:
        z=s*11
        pin('Drive ferrule',(160,-4.6,z),(-1,0,0),3.1,8.22,gun,n=26)
        pin('Drive recess',(157.3,-4.6,z),(-1,0,0),1.88,7.1,satin,n=26,ri=1.42)
        pin('Screw',(156.4,-4.6,z),(-1,0,0),1.07,1.03,ebony,n=12)
        block('Carriage catch',(168,-18.5,s*21.8),(12,16,4),shadow,1.67)
        block('Latch',(168,-18.5,s*23.9),(8.2,12,1.5),grip,.65)
        for y in (-36,15):
            pin('Socket',(157.7,y,z),(-1,0,0),1.6,3.27,ebony,n=20)
            pin('Fixing',(156.55,y,z),(-1,0,0),.77,1.6,satin,n=12)
            for u,v in [(1.87,.5),(.5,1.87)]:block('Screw slot',(155.7,y,z),(.3,u,v),shadow,.11)
    pin('Index barrel',(159,-21.9,0),(-1,0,0),3.7,3.67,grip,n=24,ri=1.77)
    pin('Scope mount',(162,0,0),(-1,0,0),7.69,7.08,gun,n=28)
    pin('Flange rim',(154.5,0,0),(-1,0,0),1.55,5.54,steel,n=30)
    lathe('Flexible boot',[(246,.1),(246,13.65),(251,13.03),(257,12.7),(270,9.14),(279,7.9),(285,7.2),(287,7.17),(287,.1)],cable)
def optic_shaft(capped):
    band('Rigid 30 degree optical shaft',-267,157,4.46,steel,.52,40)
    band('Lens ferrule',-270,-264,4.52,satin,.37,32,3.6)
    band('Lens glass',-270.3,-267.9,3.62,glass,.18,32)
    if capped:
        band('Soft end cover',-280,-253,5.91,grey,1.34,30,4.5)
        band('End cover tip',-282,-277,5.91,grey,1.13,32)
        pin('Cover vent',(-275,0,5.79),(0,0,1),.19,1.09,grip)
def tether():
    global curve
    curve=((284,0,0),(305,1,-8),(336,13,-19),(351,51,-24),(343,93,-24),(305,133,-24),(229,157,-24),(133,165,-24),(28,162,-24),(-95,150,-24),(-195,122,-24),(-241,65,-24),(-247,5,-24),(-230,-42,-24),(-178,-73,-24),(-96,-88,-24),(38,-89,-24),(193,-78,-24),(264,-63,-22),(301,-42,-10),(314,1,14),(313,45,-5),(292,93,-22),(235,128,-24),(134,146,-24),(20,143,-24),(-97,133,-24),(-181,109,-24),(-220,63,-24),(-225,15,-24),(-211,-27,-24),(-164,-54,-24),(-98,-67,-24),(14,-66,-24),(123,-60,-24),(219,-47,-24),(267,-29,-4),(288,2,20),(283,45,-6),(263,91,-24),(211,117,-24),(132,128,-21),(27,124,-18),(-56,121,-6),(-124,132,-3),(-178,115,-7),(-200,82,-7),(-187,51,-17),(-145,44,-24),(-92,46,-20))
    tube('Continuous blue grey tether',curve,6.68,cable,6,16)
    lathe("Plug taper",[(-95,.01),(-95,6.78),(-84,6.92),(-51,8.23),(-24,11.2),(-7,16),(-2,16),(-2,.1)],cable,(0,46,-19))
    block('Connector shroud',(-5,46,-16),(15,34,30),cable,6.2)
    block("White keyed plug",(22,46,-15),(51,34,30),iv,5.4)
    block('Collar',(1,46,-15),(2.3,34.6,30.5),grey,1.12)
    pin('Pin sleeve',(47,38,-14),(1,0,0),20,3.15,satin,n=24)
    pin('Steel pin',(66,38,-14),(1,0,0),7,3.6,steel,s=1,n=24)
    pin('Connector ring',(68,38,-14),(1,0,0),1.1,3.67,gun,n=24)
    block("Data slot",(47.41,51,-15),(1,5.5,19),shadow,.4)
    for z in range(13):block("Contact",(47.92,50.4,-22+z*1.14),(.35,1.7,.54),gold,.1)
    decal('30°',(23,45,.11),10.2,dark)
group('sc9Camera');camera_body()
group('sc9in15',(-23,21,31.5));clone('sc9Camera');optic_shaft(True);tether()
group('sc9fitScope');clone('sc9Camera');optic_shaft(False)
tube('Dressed lead',[(286,0,0),(309,0,0),(340,-10,0),(353,-37,2),(354,-93,1),(340,-126,2),(303,-131,2),(283,-110,4),(281,-78,4)],6.68,cable)
def controller():
    # A matching enlarged study handle, with the same exposed three game buttons.
    band('Barrel',-132,96,104,satin,6,68,origin=(0,0,0),axis=(0,1,0))
    band('Barrel step',-136,-126,106,steel,2.5,60,origin=(0,0,0),axis=(0,1,0))
    band('Cap seam',-128,-126,106,gun,.6,60,origin=(0,0,0),axis=(0,1,0))
    band('Flange',94,146,112,ebony,4,52,origin=(0,0,0),axis=(0,1,0))
    block('Long mounting plate',(-104,120,0),(200,52.2,168),ebony,18)
    block('Interlock',(-8,119,107),(65,46,16),shadow,7)
    block('Interlock insert',(-8,119,114),(47,28,10),grip,4)
    block('Control spine',(0,34,94),(179,128,36),iv,12)
    block('Rubber face',(0,14,110),(173.5,83,12),grey,5)
    decal('30°',(0,74,112.7),27,grip)
    decal('30°  |  ENDOSCOPE',(0,-97,104.71),13.7,gun)
    for x in [-58,0,58]:
        pin('Button well',(x,13,114),(0,0,1),4.2,27.8,gun,n=36,ri=20)
    pin('LED rim',(0,-58,97),(0,0,1),10,19.6,dark,n=36,ri=12)
    pin('LED edge',(0,-58,106),(0,0,1),2,17.5,steel,n=36,ri=11)
    pin('Shaft ferrule',(0,140,0),(0,1,0),17,25,dark,n=30)
    tube('Blue cable',[(0,-130,0),(0,-160,0),(-3,-186,-22),(-6,-202,-92),(-2,-190,-181),(3,-175,-243)],22,cable)
group('sc9Controller');controller()
def cloth():
    # A compact per-vertex occlusion field follows the resting silhouettes.
    x,y=np.meshgrid(np.arange(-530,531,3.2),np.arange(-310,311,3.15))
    nz=.27*np.sin(x*.045+y*.067)+.12*np.cos(x*.08+y*.025)+.09*np.sin(x*.014+y*.039)
    a=np.zeros_like(x)
    def segment(p,q,r,h=.3):
        x1,y1=p;x2,y2=q;u=x2-x1;v=y2-y1
        t=np.clip(((x-x1)*u+(y-y1)*v)/max(.1,u*u+v*v),0,1)
        d=(x-x1-t*u)**2+(y-y1-t*v)**2
        np.maximum(a,h*np.exp(-d/r**2),out=a)
    for p,q in zip(curve,curve[1:]):
        def shade(v):
            factor=1/max(.8,1-(v[2]+31.5)/409)
            return ((v[0]-23)*factor+1,(v[1]+21)*factor-4)
        segment(shade(p),shade(q),11.2,.43)
    segment((-324,14),(150,14),10.2,.41)
    segment((159,-25),(159,47),12,.48)
    segment((158,14),(245,14),27,.45)
    segment((-113,62),(34,62),16,.33)
    segment((-141,-121),(26,-121),11,.36)
    segment((29,-123),(73,-123),26,.51)
    segment((38,-141),(65,-141),12,.41)
    segment((87,-120),(86,-147),9,.43)
    segment((-480,103),(-347,118),32,.40)
    xyz=np.stack([x,y,nz],axis=-1).reshape(-1,3)
    ix=np.arange(x.size).reshape(x.shape)[:-1,:-1].ravel();w=x.shape[1]
    indices=np.stack([ix,ix+1,ix+w+1,ix+w],axis=-1)
    ob=mesh('Woven cloth',xyz,indices,fabric)
    vals=(1-a).reshape(-1)
    oc=ob.data.attributes.new("contact",'FLOAT','POINT')
    oc.data.foreach_set('value',vals.astype('f'))
    # Curved rim of the cropped accessory tray.
    looping=[(-507,106,8),(-425,106,8),(-363,106,8),(-344,109,8),(-333,121,8),(-331,151,8),(-331,236,8),(-334,275,8),(-359,288,8),(-501,288,8),(-504,165,8)]
    block('Receiver',(-425,197,3),(181,176,5),satin,2)
    tube('Tray lip',looping,3.98,satin,7,14,True,2.06)
    tube('Rolled edge',[(x,y,z+7.33) for x,y,z in looping],2.21,steel,7,12,True)
    for i in range(7):block('Swab',(-422+i*.7,192-i*.55,7+i*1.82),(132,131,2.37),gauze,1.07)
    for i in range(5):
        tube('Folded cotton', [(-434,125,6+i*2),(-395,124+i*.35,6.4+i*2),(-366,126,6.15+i*2),(-359,129,6+i*2),(-357+i*.44,149,6.5+i*2),(-355+i*.71,184,6+i*2)],1.12,gauze,4,8)
    block('Welded rear rim',(0,227,1),(1035,18,14),steel,5)
    b=next(n for n in fabric.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    t=fabric.node_tree;noise=t.nodes.new('ShaderNodeTexNoise');noise.inputs["Scale"].default_value=859
    bump=t.nodes.new('ShaderNodeBump');bump.inputs["Strength"].default_value=.23;bump.inputs["Distance"].default_value=.00046
    t.links.new(noise.outputs[0],bump.inputs["Height"]);t.links.new(bump.outputs[0],b.inputs["Normal"])
    tex=t.nodes.new("ShaderNodeTexCoord")
    t.links.new(tex.outputs["Object"],noise.inputs["Vector"])
    noise.inputs["Detail"].default_value=2
    colorRamp=t.nodes.new("ShaderNodeValToRGB");colorRamp.color_ramp.elements[0].color=(.009,.099,.195,1);colorRamp.color_ramp.elements[1].color=(.032,.205,.36,1)
    colorRamp.color_ramp.elements[0].position=.29;colorRamp.color_ramp.elements[1].position=.72
    t.links.new(noise.outputs[0],colorRamp.inputs[0]);t.links.new(colorRamp.outputs[0],b.inputs["Base Color"])
group('sc9Field');cloth()
def driver(k):
    # Two-piece off-white enclosure, asymmetrical shoulders, five drive wheels.
    plate('Drive shell',[(229,-14),(265,-14),(271,-12),(276,-6),(279,16),(279,39),(276,52),(270,56),(229,56)],0,43,iv,3.45)
    block('Dark face',(226,21,0),(9,71,42),ebony,2.84)
    block('Split seam',(230.6,21,0),(1.1,69.4,41.5),grip,.38)
    for sign in [-1,1]:
        block('Push pad',(248,31,21.8*sign),(18,15,2.9),grip,1.3)
        block('Pad center',(248,31,23.18*sign),(14.8,11.7,.8),gun,.32)
        for u in range(4):block('Ridge',(244+u*2.45,31,23.64*sign),(.88,9,.3),grip,.1)
        pin('Tamper screw',(233,-6,21*sign),(0,0,sign),.77,2.12,dark,n=12,ri=.81)
        block('Slide lock',(222,27,16*sign),(4,15,5),shadow,1.43)
    block('Face gasket',(278.7,22,0),(2.5,60,34),grip,1.2)
    if k in (1,2,3,7):
        block('Recess',(279.9,40,0),(2.81,11.83,17.65),shadow,1.25)
        for z in [-4,4]:pin('Recessed terminal',(280,40,z),(1,0,0),1.5,2.2,dark,n=14,ri=1.56)
    for i,(y,z) in enumerate([(13,-10),(13,10),(29,0),(45,-10),(45,10)]):
        ax=(-1,0,0)
        pin('Clutch',(222,y,z),ax,2.8,8.88,shadow,n=24)
        pin('Socket',(219.7,y,z),ax,1.52,7.89,satin if k!=7 or i!=3 else gun,n=24,ri=1.36)
        pin('Gear centre',(218.92,y,z),ax,.85,4.2,steel,n=18,ri=1.52)
        for u in [-1,1]:
            a=.3*i
            block('Tooth',(218.2,y+5.96*u*cos(a),z+5.96*u*sin(a)),(.37,2.12,1.45),gun,.12)
    for s in [-1,1]:
        for y in range(-10,3,4):
            pin('Vent',(221.69,y,11*s),(-1,0,0),.48,.93,shadow,n=8)
    pin('Shaft collar',(222,0,0),(-1,0,0),4.72,6.31,shadow,n=24)
    band('Insulated barrel',-242.1,219,4.03,ebony,.36,28)
    if k==1:
        band('Copper jacket',-241,-223,4.17,copper,.23,28)
        for i in (-239,-227):band('Jacket edge',i,i+.52,4.22,gun,.11,24)
    # No item names on identification assets, including in the assessment.
    for j in range(4):block('Etched line',(250,14-j*2.3,21.57),(16+j%3*3,.92,.14),dark,0)
def wristpin(x,y,r,h):
    pin('Pivot',(x,y,-h),(0,0,1),h*2,r,dark,.1,18)
    for s in [-1,1]:
        pin('Bearing',(x,y,h*s),(0,0,s),.23,r*.81,steel,.06,20,ri=r*.28)
        block("Drive slot",(x,y,s*(h+.251)),(r,.31,.06),gun,.011)
def jaws(k):
    band('Working collar',-248,-242,4.06,steel,.3,24)
    band('Hinge base',-256,-247,2.36,gun,.15,20)
    if k==7:
        band('Gold base',-256,-245.1,3.56,gold,.55,24)
        plate('Hook wrist',[(-256,3),(-262,2.5),(-266,1),(-265,-2.5),(-257,-2.7)],0,3.7,gold,.4)
        wristpin(-261,0,1.59,1.98)
        tube('Hook',[(-265,0,0),(-271,-1,0),(-276,-.5,0),(-277,2.7,0),(-275.3,4.5,0)],.84,steel,n=12)
        return
    for s in [-1,1]:
        block('Fork',(-251.1,0,s*2.98),(8.4,3.6,1.42),satin,.46)
        block('Joint',(-256.5,0,s*2.02),(8.1,4.48,1.06),satin,.46)
        tube('Working rod',[(-247,s*2.78,0),(-251,s*2.67,0),(-257,s*1.82,0)],.64,satin,3,8)
    wristpin(-252.8,0,1.72,3.72);wristpin(-259,0,1.77,2.67)
    for s in [-1,1]:
        def p(x,y,z=0):return (-259-x,s*(x*ang+y),s*(z+.46))
        ang=(.0,.23,.29,.24,.30,.29,.19,.24,.2)[k]
        def blade(name,pairs,d,c=satin,b=.14):
            plate(name,[p(x,y)[:2] for x,y in pairs],s*.55,d,c,b)
        blade('Root',[(0,1.2),(3,1),(5,.4),(4,-.9),(0,-1.12)],1.25,satin)
        if k==1:
            blade('Scissor jaw',[(2,1),(6,1.34),(12,1),(18,-.25),(10,-.58),(3.1,-1.13)],.87)
            blade('Cutting facet',[(3,-.5),(11,-.2),(18,-.25),(11,-.6),(3,-1.14)],1,steel,.064)
        elif k==2:
            blade('Curved jaw',[(1,.81),(8,1.21),(12,.94),(16,-.4),(18,-2.31),(17.65,-2.68),(12,-.85),(8,-.49),(2,-.77)],1.52)
            for i in range(10):block('Tooth',p(4+i,-.77),(.48,.55,1.43),dark,.13)
        elif k in (3,4,5):
            length={3:17.9,4:20.5,5:21.4}[k];z=1.8 if k==4 else 2.24
            tube('Fenestrated jaw',[p(2,0),p(6,.71,-z),p(length-3,1,-z),p(length,0,-z*.6),p(length+.5,0,0),p(length,0,z*.6),p(length-3,-1,z),p(6,-.71,z)],.82 if k!=4 else 1.14,dark if k!=4 else satin,4,10,True)
            for u in [-1,1]:
                for i in np.arange(6,length-2,1.35):
                    block('Tooth',p(i,u*.82-.74,-z*u),(.63,.52,1.2),steel,.14)
            if k!=5:blade('Proximal buttress',[(2,1),(6.32,1.31),(7,.61),(7,-.98),(2,-1.2)],3.1)
        elif k==6:
            blade('Micro beak',[(1,1.19),(7,.87),(15,.2),(16,.03),(15,-.28),(6,-.78),(2,-1.03)],1.09,steel)
        else:
            blade('Needle jaw',[(2,1.16),(10,1.17),(11,.6),(11,-.77),(2,-1.2)],2.33)
            for i in range(9):block('Tooth',p(3+i*.9,-1.05),(.51,.42,2.1),gun,.15)
for k in range(1,9):
    group(f'sc9in{k:02d}');driver(k);jaws(k)
def lead(isBlue):
    c=blue if isBlue else green
    pts=[(-58,-23,6),(-73,-25,6)]
    for j in range(84):
        angle=pi+(.39736*j);r=78+j*.47
        pts.append((cos(angle)*r,sin(angle)*r*.89,6-j*.143))
    pts.extend([(41,-77,-13),(67,-41,-8),(62,18,-5),(41,53,-2),(-4,60,-2),(-47,45,-3),(-41,26,-2),(-12,21,0)])
    tube('Continuous silicone lead',pts,3.13,c,3,9)
    lathe('Boot',[(-14,.1),(-14,3.27),(-8,4.4),(1,5),(9,13),(21,17.8),(25,17.9),(25,.1)],c,(0,21,0),n=28)
    block('Plug',(23,21,0),(14,36,16.5),c,3.37)
    for y in ([9,33] if isBlue else [6.8,16.1,34.5]):
        pin('Contact shoulder',(30,y,0),(1,0,0),1.81,3.63,dark,n=18)
        pin('Contact pin',(31,y,0),(1,0,0),15.1,2.2,steel,n=20)
        pin('Signal tip',(42,y,0),(1,0,0),4.83,2.35,satin,.7,16)
    block('Index key',(31,21 if isBlue else 25,0),(4.8,5.5,7),ebony,.72)
    if isBlue:pin('Pilot',(32.3,21,0),(1,0,0),2.22,1.5,steel)
    block('Female terminal',(-49,-23,6),(25,22 if isBlue else 16,18),c,4)
    block('Receiver insert',(-35,-23,6),(7,17 if isBlue else 12,14),ebony,3)
    for y in ([-27,-19] if isBlue else [-23]):
        pin('Socket',(-32,y,6),(1,0,0),.93,3.2,shadow,ri=1.7)
    for j in range(4):block('Strain reducer',(-8+j*2.8,21,4.4),(1.2,5,1),c,.32)
for k in (11,12):
    group('sc9in'+str(k));lead(k==11)
def clip(big):
    band('Shaft',-199,104,4.77,steel,.49,30,origin=(0,38,0))
    for s in [-1,1]:
        plate('Jaw',[(x,38+s*y) for x,y in [(2-199,3),(-205,3.5),(-225,7),(-228,6.5),(-216,3),(-205,1),(-198,0)]],0,3.43 if big else 2.86,steel,.41)
    lathe('Turning collar',[(92,4),(93,7),(96,10),(109,15),(121,17),(125,16),(125,4)],beige if big else purple,(0,38,0))
    plate('Finger lever',[(120,42),(154,43),(166,35),(179,33),(193,39),(192,36),(180,28),(169,25),(163,25),(155,30),(149,32),(145,29),(143,20),(142,7),(145,-1),(142,-10),(142,-23),(139,-24),(135,6),(137,19),(137,29),(133,33),(120,34)],0,7.5,steel,1.3)
    plate('Grip arm',[(150,45),(158,48),(167,33),(173,24),(183,15),(197,-5),(204,-19),(213,-47),(216,-65),(213,-63),(208,-47),(198,-25),(187,-5),(171,10),(162,20),(159,35)],.57,6.2,satin,1.3)
    tube('Finger ring',[(141,-14,0),(143,-46,0),(141,-61,0),(135,-68,0),(123,-65,0),(115,-42,0),(114,-20,0),(119,-10,0),(128,-7,0)],1.72,steel,6,10,True,1.62)
    if not big:
        tube('Leaf spring',[(141,-49,0),(146,-14,0),(157,2,0),(183,-11,0),(203,-37,0)],1.03,steel,8,10,False,1.6)
        for x,y in [(142,-42),(190,-18),(200,-32)]:pin("Spring rivet",(x,y,-1.7),(0,0,1),4,1.48,steel)
    wristpin(161,29,4.17,4.12)
    pin("Valve",(110 if big else 139,39,0),(0,1,0),16,3.32,dark,n=22)
    x=110 if big else 139
    tube('Retaining wire',[(x,52,0),(x+12,51,0),(x+18,49,0)],1.6,ebony)
    pin('Cap',(x+18,49,-5),(0,0,1),10,5.7,ebony,n=20)
for k in (13,14):
    group('sc9in'+str(k));clip(k==13)


def export():
    bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    dst=base/'Assets'/'Resources'/'scopes9.bytes'
    with open(str(dst)+'.new','wb') as file:
        def put(fmt,*args):file.write(struct.pack('<'+fmt,*args))
        put('ii',0,len(groups))
        for name,g in groups.items():
            stream=bytearray();indices=[];count=0
            for ob in g.objects:
                eo=ob.evaluated_get(deps);me=eo.to_mesh();me.calc_loop_triangles()
                transform=eo.matrix_world;normal=transform.to_3x3().inverted_safe().transposed()
                m=ob.data.materials[0];rgb=m['color_code'];a,b=m["reflectivity"],m["rough"]
                oc=me.attributes.get('contact')
                for i,v in enumerate(me.vertices):
                    p=transform@v.co;n=(normal@v.normal).normalized()
                    val=rgb
                    if oc:
                        k=oc.data[i].value
                        val=sum(round(((rgb>>j)&255)*k)<<j for j in (16,8,0))
                    stream.extend(struct.pack('<8fI',p.x,p.y,-p.z,n.x,n.y,-n.z,a,b,val))
                for tri in me.loop_triangles:
                    i,j,k=tri.vertices;indices.extend((i+count,k+count,j+count))
                count+=len(me.vertices);eo.to_mesh_clear()
            print('SPECIMEN',name,count,len(indices)//3,flush=True)
            put('i',len(name));file.write(name.encode());put('iiii',1,-1,0,count)
            file.write(stream);put('i',len(indices));file.write(np.asarray(indices,dtype='<i').tobytes())
    os.replace(str(dst)+'.new',dst)
def setup():
    visible={'sc9Field','sc9in15','sc9in09'}
    for i,(name,g) in enumerate(groups.items()):
        if name not in visible:
            g.hide_render=True;g.hide_viewport=True
        for o in g.objects:o.matrix_world=camFrame[name]@o.matrix_world
    world=scene.world=bpy.data.worlds.new('Overhead studio')
    world.use_nodes=True
    bg=next(n for n in world.node_tree.nodes if n.type=="BACKGROUND")
    bg.inputs[0].default_value=(.56,.61,.72,1);bg.inputs[1].default_value=.23
    scene.render.engine="CYCLES";scene.cycles.samples=24
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=5
    scene.render.resolution_x=1920;scene.render.resolution_y=1080;scene.render.resolution_percentage=100
    def light(name,p,power,w,h,c):
        l=bpy.data.lights.new(name,"AREA");o=bpy.data.objects.new(name,l)
        scene.collection.objects.link(o);o.location=p;l.energy=power;l.shape='RECTANGLE';l.size=w;l.size_y=h;l.color=c
        o.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
    light("Key",(-.25,.48,.71),8.5,.65,.16,(1,.98,.96))
    light("Rim",(.01,-.78,.38),5,.85,.084,(.73,.85,1))
    light("Fill",(.66,.08,.4),4,.2,.62,(.71,.86,1))
    light("Top panel",(-.32,-.074,.81),3,.48,.32,(.97,.98,1))
    data=bpy.data.cameras.new('Study camera');cam=bpy.data.objects.new('Study camera',data)
    scene.collection.objects.link(cam);scene.camera=cam;cam.location=(.0,-.162,1.68);cam.rotation_euler.x=.096
    data.type='ORTHO';data.ortho_scale=.819;data.clip_start=.012
    scene.view_settings.view_transform="AgX"
    scene.view_settings.look="AgX - Medium High Contrast"
    scene.render.filepath="//ScopeStudy.png"
    scene.render.image_settings.file_format='PNG'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Scopes9.blend'),compress=True)
    if '--render' in sys.argv:
        try:
            prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='OPTIX';prefs.refresh_devices()
            for dev in prefs.devices:dev.use=dev.type=='OPTIX'
            if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
        except Exception as e:print(e)
        bpy.ops.render.render(write_still=True)
export()
setup()



