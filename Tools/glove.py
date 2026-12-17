# Articulated hand sculpt. Scene units here are mm, exported in metres.
import bpy,bmesh,math,struct
from math import sin,cos,pi,exp
from mathutils import Vector,Matrix
from pathlib import Path
base=Path(__file__).resolve().parent
out=base.parent/'Assets/Resources'
bpy.ops.wm.read_factory_settings(use_empty=True)
ve=[];fa=[]
def lathe(rows,n=32):
    b=len(ve)
    for y,x,z,w,d in rows:
        for j in range(n):
            t=2*pi*j/n
            ve.append((x+w*cos(t),y,z+d*sin(t)))
    for k in range(len(rows)-1):
        for j in range(n):
            a=b+k*n+j; d=b+k*n+(j+1)%n
            fa.append((a,a+n,d+n,d))
    fa.append(tuple(b+j for j in range(n)))
    fa.append(tuple(b+n*(len(rows)-1)+j for j in reversed(range(n))))
lathe([(-70,2,-1,13,12),(-61,2,-1,26,21),(-51,2,-1,32,24),(-26,1,0,29,21),(-12,1,0,28,20),(-1,1,0,29,19),(6,0,0,31,19),(18,-1,0,35,19),(36,-1,.5,39,20),(56,0,1,42,19),(70,0,1,43,17),(81,-1,2,42,16),(89,-2,2,40,14),(95,-4,3,36,11),(99,-7,3,28,7),(101,-10,3,16,3)])
lathe([(0,-16,-5,9,7),(16,-23,-7,16,14),(33,-26,-8,17,17),(51,-25,-7,15,12),(70,-22,-5,9,5)])
lathe([(7,19,-5,7,6),(34,23,-7,14,12),(60,25,-6,15,11),(77,25,-5,11,8)])
lathe([(13,-26,-9,9,9),(32,-35,-10,15,16),(44,-44,-11,13.8,14),(57,-53,-13,12,12.3),(67,-58,-14,10.5,11.6),(71,-60,-15,10.6,11.8),(76,-62,-15.8,9.9,10.6),(86,-65,-17,9.2,10),(91,-66,-17,8.4,9.2),(95,-66.2,-17,6,6.4),(97,-66.4,-17,2.5,2.4)])
fingers=[(-30,91,78,10.3,-.105,4),(-9,94,86,10.6,-.018,5),(12,92,79,9.65,.056,3),(31,84,64,8.9,.14,.4)]
for x,y,l,w,s,h in fingers:
    rows=[]
    for u,r in [(-.27,1.1),(-.12,1.14),(-.045,1.12),(.03,1),(.13,.965),(.31,.85),(.387,.9),(.428,.91),(.486,.83),(.58,.783),(.653,.755),(.708,.79),(.754,.75),(.845,.73),(.9,.695),(.94,.59),(.978,.43),(1,.16)]:
        rows.append((y+l*u,x+s*l*u,h-3*u-3.5*u*u,w*r,w*r*(1.05 if u<.62 else 1.11)))
    lathe(rows)
me=bpy.data.meshes.new('Continuous glove topology')
me.from_pydata(ve,[],fa);me.update()
obj=bpy.data.objects.new('右手 · 关节形态',me);bpy.context.scene.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj;obj.select_set(True)
me.remesh_voxel_size=1.64
bpy.ops.object.voxel_remesh()
mod=obj.modifiers.new('Soften','SMOOTH');mod.iterations=5;mod.factor=.61
bpy.ops.object.modifier_apply(modifier=mod.name)
mod=obj.modifiers.new('Retopology','DECIMATE');mod.ratio=.48
bpy.ops.object.modifier_apply(modifier=mod.name)
me=obj.data
def fade(a,b,x):
    w=min(1,max(0,(x-a)/(b-a)))
    return w*w*(3-2*w)
def finger(v):
    return min(range(4),key=lambda i:abs(v.x-fingers[i][0]-(v.y-fingers[i][1])*fingers[i][4]))
def crease(x,mu,sigma):return exp(-((x-mu)/sigma)**2)
values=[]
for vert in me.vertices:
    x,y,z=vert.co
    i=finger(vert.co);fx,fy,l,w,s,h=fingers[i]
    u=(y-fy)/l; a=0
    if y>56 and x>-48:
        for f in [.4,.71]:
            a+=.57*crease(u,f-.04,.013)+.43*crease(u,f+.027,.016)
        vert.co.z-=a*fade(2,10,z)
        vert.co.z+=a*.5*fade(-2,-7,z)
        if z>5 and y<100:
            vert.co.z+=.87*crease(x,fx*.94,6)*crease(y,fy-4,7)
    if -71<y<-8:
        a+=.36*sum(crease(y+sin(x*.085+z*.1+k)*2,-21-k*6.8,1.5) for k in range(5))
        vert.co.z+=a*1.8*(1 if z>0 else -1)
    if 8<y<84 and z>8:
        for fx,fy,l,w,s,h in fingers:
            vert.co.z+=.65*crease(x,fx*(.6+.4*y/80),2.9)*crease(y,45,32)
    values.append(1-a*.165)
for f in me.polygons:f.use_smooth=True
me.update()
material=bpy.data.materials.new('青白色手套');material.diffuse_color=(.47,.84,.84,1);me.materials.append(material)
rest=[v.co.copy() for v in me.vertices]
obj.shape_key_add(name="原位")
def bend(v,op):
    x,y,z=v
    if y<8:return v
    k=finger(v);fx,fy,l,w,s,h=fingers[k]
    wt=fade(9,69,y)*fade(-24,-46,x)
    wt*=1-fade(54,87,y)*(1-fade(-39-(max(0,y-92)*.11),-51-(max(0,y-92)*.11),x))
    fingerCurl=[.075,.11,.16,.225] if op==0 else [.92,.99,1,1.04] if op==1 else [0,1.02,1.05,1.1] if op==2 else [.36,.4,.47,.51]
    c=fingerCurl[k]
    p=v.copy()
    for f,rad in [(.708,.69),(.41,1.23),(-.01,.98)]:
        mid=Vector((fx+s*f*l,fy+f*l,h-3*f-3.5*f*f))
        t=fade(mid.y-9,mid.y+9,y)
        p=mid+Matrix.Rotation(-rad*c*t,3,'X')@(p-mid)
    p.x-=s*max(y-fy,0)*c*.93
    if op==2 and k==0:p.z+=fade(91,152,y)*5
    q=v.copy()
    strength=[.13,.85,.87,.48][op]
    pivot=Vector((-35,31,-7))
    q=pivot+Matrix.Rotation(.55*strength,3,'Y')@Matrix.Rotation(-.38*strength,3,'Z')@Matrix.Rotation(-.7*strength,3,'X')@(q-pivot)
    q.x+=14*strength*fade(46,96,y)
    return p.lerp(q,wt)
poses=[rest]
for i,name in enumerate(['自然放松','握持','食指按压','托举']):
    key=obj.shape_key_add(name=name); pose=[bend(v,i) for v in rest]
    for k,p in zip(key.data,pose):k.co=p
    poses.append(pose)
me.calc_loop_triangles()
tris=[tuple(t.vertices) for t in me.loop_triangles]
with (out/'hands.bytes').open('wb') as file:
    file.write(struct.pack('<ii',len(rest),len(tris)*3))
    for a,b,c in tris:file.write(struct.pack('<3i',a,c,b))
    for val in values:file.write(struct.pack('<f',val))
    for pose in poses:
        temp=bpy.data.meshes.new('Normals')
        temp.from_pydata(pose,[],tris);temp.update()
        for v in temp.vertices:
            x,y,z=v.co;a,b,c=v.normal
            file.write(struct.pack('<6f',x*.001,z*.001,y*.001,a,c,b))
        bpy.data.meshes.remove(temp)
obj.scale=(.001,)*3

for s in bpy.context.screen.areas:
    if s.type=='VIEW_3D':s.spaces.active.region_3d.view_distance=.46
bpy.ops.wm.save_as_mainfile(filepath=str(base/'手部动作模型.blend'),compress=True)
print("HAND",len(rest),len(tris))

