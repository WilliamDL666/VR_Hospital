# -*- coding: utf-8 -*-
"""Build the editable sterile supply library and the exact meshes displayed in Unity.
Blender 5.3, run in its own background process only. Distances are metres.
blender -b --factory-startup -P Tools/stock9.py -- --render --icons
Recreate the printed labels with node Tools/stockPrint9.mjs [canvas module path].
Snapshots are produced with the same geometry, never with artwork backplates.
"""
import bpy,math,sys,os,struct,json,random,io
from pathlib import Path
from mathutils import Matrix,Vector,Euler
from math import pi,sin,cos,atan2,radians,sqrt
import numpy as np
if not bpy.app.background:
    raise RuntimeError('Run in a separate Blender background process to keep the current document intact')
bpy.ops.wm.read_factory_settings(use_empty=True)
script=Path(__file__).resolve()
pr=script.parents[1]; res=pr/'Assets'/'Resources'; mdl=pr/'Models'; atlas=script.parent/'stockPrint'
stock=json.loads((atlas/'sealed.json').read_text(encoding='utf-8'))
opt=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
scene=bpy.context.scene
scene.name='备物间 · 无菌器械库'
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='MILLIMETERS'
texpaths=[atlas/(s+'.png') for s in ['film','labels','clear']]
textures=[bpy.data.images.load(str(p)) for p in texpaths]
for t in textures:t.pack()
steel=0xABB4B9; trim=0x7F898E;polish=0xCBD0D3;ash=0x4B555A;ink=0x28343B; ivory=0xE2E7E7;tag=0xF3F5EF
teal=0x37768D;ocean=0x3D7F9A;blue=0x6497B7;denim=0x5192B5;mint=0x58D9C2
M={}; parts={}; rounds={}
def mat(color):
    if color not in M:
        rgb=color if color>=0 else 0xffffff
        c=np.array([rgb>>16&255,rgb>>8&255,rgb&255])/255
        c=tuple(np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4))+(1,)
        a=bpy.data.materials.new('图签 '+str(-color) if color<0 else '实色 %06X'%color)
        a['stock9_code']=color
        a.diffuse_color=c
        a.use_nodes=True
        b=next(n for n in a.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        b.inputs['Base Color'].default_value=c
        b.inputs['Metallic'].default_value=.83 if color in (steel,trim,polish) else .05
        b.inputs['Roughness'].default_value=.19 if color in (polish,-3) else .315 if color in (steel,trim,-1) else .525
        if color<0:
            nn=a.node_tree.nodes.new('ShaderNodeTexImage');nn.location=(-520,210)
            nn.image=textures[-color-1]
            a.node_tree.links.new(nn.outputs['Color'],b.inputs['Base Color'])
            if color==-3:a.node_tree.links.new(nn.outputs['Alpha'],b.inputs['Alpha'])
        M[color]=a
    return M[color]
def grp(name,label,loc=(0,0,0),rot=(0,0,0)):
    global folder,base,key,local
    key=name; local=Matrix.Identity(4)
    folder=bpy.data.collections.new(label)
    scene.collection.children.link(folder)
    folder['asset']=key
    parts[key]=[]
    base=bpy.data.objects.new(label,None);base.empty_display_size=.065;base.location=loc;base.rotation_euler=rot
    folder.objects.link(base)
def reset(p=(0,0,0),ang=0): 
    global local
    local=Matrix.Translation(p) @ Matrix.Rotation(ang,4,'Z')
def surface(name,vs,fs,col,uv=None,smooth=False):
    me=bpy.data.meshes.new(name)
    me.from_pydata(vs,[],fs);me.materials.append(mat(col))
    if uv is not None:
        attr=me.uv_layers.new(name='UV')
        q=np.empty(len(me.loops),dtype=np.int32);me.loops.foreach_get('vertex_index',q)
        attr.data.foreach_set('uv',np.asarray(uv,dtype=np.float32)[q].ravel())
    if smooth:
        me.polygons.foreach_set('use_smooth',np.ones(len(fs),dtype=bool))
        me.set_sharp_from_angle(angle=1.13)
    me.update()
    obj=bpy.data.objects.new(name,me);folder.objects.link(obj);obj.parent=base;obj.matrix_local=local
    parts[key].append(obj)
    return obj
def rim(w,d,r,steps=3):
    r=max(.00004,min(r,w*.498,d*.498))
    pts=[]
    for k,(x,y) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for j in range(steps+1):
            a=(k+j/steps)*pi/2
            pts.append((x*(w/2-r)+cos(a)*r,y*(d/2-r)+sin(a)*r))
    return pts
def box(x,y,z,w,d,h,col,r=0,label='外壳',rot=None,steps=3):
    vs=[];fs=[]
    if r:
        q=min(r*.52,h*.27,.0032)
        for z0,sub in [(-h/2,q),(-h/2+q,0),(h/2-q,0),(h/2,q)]:
            poly=rim(w-2*sub,d-2*sub,max(r-sub,.0001),steps)
            vs.extend((u,v,z0) for u,v in poly)
    else:
        for z0 in [-h/2,h/2]:
            poly=[(w/2,d/2),(-w/2,d/2),(-w/2,-d/2),(w/2,-d/2)]
            vs.extend((u,v,z0) for u,v in poly)
    N=len(poly);fs.append(list(reversed(range(N))))
    for k in range(len(vs)//N-1):
        for i in range(N):
            a=k*N+i;b=k*N+(i+1)%N
            fs.append((a,b,b+N,a+N))
    fs.append(list(range(len(vs)-N,len(vs))))
    o=surface(label,vs,fs,col,smooth=bool(r))
    o.matrix_local=local @ Matrix.Translation((x,y,z)) @ (Euler(rot).to_matrix().to_4x4() if rot else Matrix.Identity(4))
    return o
def rod(p,q,r,color,n=12,name='圆管',r2=None):
    a=Vector(p);b=Vector(q);length=(b-a).length
    vs=[];fs=[]
    for z,rad in ((0,r),(length,r if r2 is None else r2)):
        vs+=[(rad*cos(i*2*pi/n),rad*sin(i*2*pi/n),z) for i in range(n)]
    for i in range(n):
        j=(i+1)%n;fs.append((i,j,n+j,n+i))
    fs.append(list(reversed(range(n))));fs.append(list(range(n,n*2)))
    o=surface(name,vs,fs,color,smooth=True)
    o.matrix_local=local @ Matrix.Translation(a) @ (b-a).to_track_quat('Z','Y').to_matrix().to_4x4()
def tube(path,r,color,n=12,name='弧管'):
    path=list(map(Vector,path));vs=[];fs=[]
    d=(path[1]-path[0]).normalized()
    up=Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0))
    for j,p in enumerate(path):
        d=(path[min(j+1,len(path)-1)]-path[max(0,j-1)]).normalized()
        side=up.cross(d).normalized();up=d.cross(side).normalized()
        for i in range(n):vs.append(tuple(p+r*(cos(i*2*pi/n)*side+sin(i*2*pi/n)*up)))
        if j:
            for i in range(n):
                a=(j-1)*n+i;b=(j-1)*n+(i+1)%n;fs.append((a,b,b+n,a+n))
    fs.append(list(reversed(range(n))));fs.append(list(range(len(vs)-n,len(vs))))
    surface(name,vs,fs,color,smooth=True)
def rect(x,y,z,w,h,ix,iw=2,ih=20,cl=-2):
    u,v=ix%iw,ih-1-ix//iw
    pts=[(x+w*(a-.5),y,z+h*(b-.5)) for a,b in [(0,0),(1,0),(1,1),(0,1)]]
    surface('印签',pts,[(0,1,2,3)],cl,[((u+.003+.994*a)/iw,(v+.012+.976*b)/ih) for a,b in [(0,0),(1,0),(1,1),(0,1)]])
def fabric(x,y,z,w,d,h,col,seed,soft=.003):
    # Layered tension along a folded pack, rolled side seams and small corner compression.
    vs=[];fs=[];N=28
    for j,t in enumerate([-.5,-.39,-.18,.09,.34,.48,.5]):
        density=.7 if j in (0,6) else .09
        poly=rim(w-density*h*.45,d-density*h*.36,h*.37,6)
        for k,(u,v) in enumerate(poly):
            a=2*pi*k/N
            ripple=sin(4*a+seed+2*t)+.54*sin(13*a+seed*2+4*t)
            vs.append((x+u+soft*ripple,y+v+soft*sin(a*5+seed+t),z+t*h+soft*.54*ripple))
            if j:
                a=(j-1)*N+k;b=(j-1)*N+(k+1)%N
                fs.append((a,b,b+N,a+N))
    fs.append(list(reversed(range(N))));fs.append(list(range(len(vs)-N,len(vs))))
    surface('折层 · 无纺布',vs,fs,col,smooth=True)
def linen(x,y,z,w=.32,d=.28,h=.045,q=1):
    for j,col in enumerate([denim,blue,0x92B9CF,0x609AB8][:q]):
        zz=z+j*(h+.001)
        for k in (0,1):fabric(x+.002*k,y-.004*k,zz+(.25+.5*k)*h,w,d,h*.5,col,j+k+x*7,.002)
        box(x-.043,y,zz+h*.5,.041,d+.009,h+.0015,ivory,.0035,'织带')
        box(x+.073,y-d*.5-.006,zz+h*.5,.059,.0012,h*.63,tag)
        box(x+.071,y-d*.5-.007,zz+h*.56,.041,.0005,.004,trim)
def wrapbundle(x,y,z,w,d,h,seed,tone):
    # Folded packet: compressed edges, staggered seams, closure tape and identifier.
    fabric(x,y,z+h*.25,w,d,h*.5,tone,seed,.0023)
    fabric(x,y-.002,z+h*.75,w-.003,d-.005,h*.5,tone,seed+1,.0024)
    for s in (-1.,1.):
        cx=x+s*w*.344
        box(cx,y,z+h*.5,.021,d+.004,h+.002,tag,.0017,'封包胶带')
        for k in range(4):box(cx,y-d*.4+k*.021,z+h+.00145,.021,.003,.0007,trim,rot=(0,0,.26))
    box(x,y-.03,z+h+.0015,w*.314,.089,.002,ivory,.004,'封装识别')
    for k in range(4):box(x-.017,y-.049+k*.014,z+h+.0028,w*.152,.005,.001,trim if k<3 else ocean)
    for k in range(8):box(x+w*.086+k*.0026,y-.032,z+h+.0028,.001*(k%2+1),.045,.001,trim)
def tin(x,y,z,w=.317,d=.33,h=.177,tone=teal,hero=False):
    box(x,y,z+.045*h,w*.95,d*.95,.09*h,trim,.017,'灭菌盒 · 底圈')
    box(x,y,z+.45*h,w,d,.83*h,steel,.021,'灭菌盒 · 盒身',steps=5)
    box(x,y,z+.812*h,w+.002,d+.002,.05*h,ash,.014,'密封圈')
    box(x,y,z+.9*h,w+.006,d+.006,.17*h,tone,.021,'压盖',steps=5)
    box(x,y,z+.986*h,w-.014,d-.014,.035*h,tone,.025,'压盖凸缘')
    for dx in (-w*.34,w*.34):
        xx=x+dx;yy=y-d*.5
        box(xx,yy-.004,z+h*.62,.051,.009,h*.47,trim,.002,'搭扣背板')
        box(xx,yy-.012,z+h*.63,.038,.011,.046,polish,.0018,'搭扣')
        rod((xx-.024,yy-.016,z+h*.72),(xx+.024,yy-.016,z+h*.72),.0044,steel)
        box(xx,yy-.019,z+h*.565,.026,.003,.011,0xB07344 if dx>0 else ink)
        if hero:
            for k in [-1,1]:
                rod((xx+k*.016,yy-.01,z+h*.449),(xx+k*.016,yy-.012,z+h*.449),.0027,ash)
    box(x,y-d*.5-.005,z+h*.42,.116,.009,.052,trim,.003,'标签框')
    box(x,y-d*.5-.01,z+h*.42,.105,.0015,.042,tag)
    box(x-.014,y-d*.5-.011,z+h*.46,.058,.001,.006,teal)
    for j in range(12):
        box(x-.04+j*.006,y-d*.5-.011,z+h*.39,.0012+.00051*(j%4),.001,.011,trim)
    if hero:
        r=.22*min(w,d)
        rod((x,y,z+h),(x,y,z+h+.004),r,0x214F65,32)
        rod((x,y,z+h+.004),(x,y,z+h+.005),r*.9,0x3B6C7F,32)
        for k in range(18):
            u=x+r*.73*cos(k*pi/9);v=y+r*.73*sin(k*pi/9)
            rod((u,v,z+h+.005),(u,v,z+h+.0055),.003,ink,6)
def wheel(x,y,angle=0):
    global local
    old=local;local=local @ Matrix.Translation((x,y,0)) @ Matrix.Rotation(angle,4,'Z')
    for rad,w,c in [(.059,.049,ink),(.045,.050,ash),(.038,.052,trim),(.024,.055,steel),(.009,.079,polish),(.005,.081,ash)]:
        rod((-w*.5,.017,.06),(w*.5,.017,.06),rad,c,28,'静音脚轮')
    for s in (-1,1):
        box(.031*s,.007,.092,.009,.04,.079,steel,.003,'支架',(.31,0,0))
        rod((s*.026,.017,.06),(s*.035,.017,.06),.016,trim)
    box(0,-.012,.128,.077,.079,.009,steel,.008)
    box(0,-.058,.114,.062,.052,.013,ash,.005,'刹车踏板',(.28,0,0))
    for j in range(3):box(0,-.071+.012*j,.117+.0035*j,.048,.004,.003,trim)
    rod((0,0,.127),(0,0,.153),.041,trim,20)
    rod((0,0,.152),(0,0,.182),.035,polish,20)
    local=old
def tray(x,y,z,w,d,h):
    box(x,y,z+.006,w-.008,d-.008,.012,steel,.025)
    for s in (-1,1):
        box(x+w*.5*s,y,z+h*.5,.004,d,h,steel,.001)
        box(x,y+s*d*.5,z+h*.5,w,.004,h,steel,.001)
        rod((x-w*.5,y+s*d*.5,z+h),(x+w*.5,y+s*d*.5,z+h),.003,polish)
        rod((x+w*.5*s,y-d*.5,z+h),(x+w*.5*s,y+d*.5,z+h),.003,polish)
# Absolute room coordinates align with navigation and existing reach physics.
grp('st9Cart','01  双层无菌备物推车',(.26,.28,0))
for x in (-.539,.539):
    for y in [-.25,.25]:
        wheel(x,y,x*1.51+y)
        rod((x,y,.15),(x,y,.93),.0205,steel,24)
        for z in (.17,.244,.306,.88,.94):
            rod((x,y,z-.006),(x,y,z+.006),.0235,trim if z==.244 else polish,20)
    handle=[(x,-.25,.923)]
    for j in range(11):
        a=j*pi/20;handle.append((x,-.188-.062*cos(a),1.012+.062*sin(a)))
    for j in range(11):
        a=j*pi/20;handle.append((x,.188+.062*sin(a),1.012+.062*cos(a)))
    handle.append((x,.25,.923))
    tube(handle,.019,steel,24,'弯管扶手')
    rod((x,-.23,.353),(x,.23,.353),.006,steel)
    for y in (-.228,.228):rod((x,y,.273),(x,y,.353),.005,trim)
for z in (.268,.928):
    box(0,0,z-.017,1.105,.543,.034,steel,.029,'冲压台面')
    box(0,0,z-.036,1.048,.489,.012,trim,.012,'承托折边')
    box(0,0,z,.997,.517,.003,polish,.009,'托盘底')
for y in (-.252,.252):
    rod((-.523,y,.35),(.523,y,.35),.006,steel)
    for x in (-.36,.36):rod((x,y,.269),(x,y,.35),.005,steel)
for i in range(2):
    for j in range(2):tin(-.004+i*.345,.016,.271+j*.175,.326,.399,.173,ocean if i+j==1 else teal,True)
linen(-.337,.001,.271,.292,.398,.062,4)
linen(-.338,.009,.524,.276,.356,.054,1)
for x in (-.321,0,.321):tray(x,-.104,.93,.305,.335,.056)
linen(.061,.149,.932,.491,.154,.049,1)
wrapbundle(.018,.154,.983,.44,.165,.093,27,0x649EBD)
box(.366,.15,.972,.208,.167,.08,ivory,.009,'密封敷料')
box(.399,.15,.974,.042,.171,.084,blue,.004,'密封条')
grp('st9Reader','02  读签头与立杆',(-.201,.293,1.324))
rod((0,.024,-.392),(0,.024,.011),.0213,trim,18)
rod((0,.024,-.391),(0,.024,-.334),.034,steel,18)
box(0,.035,0,.098,.073,.108,trim,.019)
box(0,0,0,.231,.061,.178,trim,.019,'读签外壳')
box(0,-.027,0,.224,.018,.167,ink,.006,'读签框')
for x in (-.102,.102):
    for z in (-.07,.07):rod((x,-.037,z),(x,-.039,z),.0028,polish)

grp('st9Room','03  不锈钢货架、门、操作桌')
for side in (False,True):
    reset((-4.50,-.95,0) if side else (-2.41,1.86,0),pi/2 if side else 0)
    cols=2 if side else 6;w=cols*.65+.09
    for x in (-w*.5,w*.5):
        for y in (-.278,.278):
            rod((x,y,.068),(x,y,2.28),.023,steel,16)
            rod((x,y,0),(x,y,.075),.034,ash)
            rod((x,y,2.28),(x,y,2.29),.022,polish)
            for k in range(6):
                a=.19+.405*k;rod((x,y,a-.036),(x,y,a+.025),.029,trim)
        for a in (.28,1.96):rod((x,-.28,a),(x,.28,a),.009,trim)
    for k in range(6):
        z=.19+.405*k
        box(0,0,z,w,.65,.038,steel,.013,'拉丝层板')
        box(0,-.32,z-.023,w,.012,.012,trim)
        box(0,.292,z+.035,w,.018,.079,trim,.004)
        if k==5:continue
        for j in range(cols):
            ix=(30 if side else 0)+j+(4-k)*cols
            x=(j-(cols-1)*.5)*.65
            box(x,-.334,z+.01,.594,.024,.069,ash,.003)
            rect(x,-.347,z+.01,.582,.054,ix)
            a=radians(65 if stock[ix][3]>=300 else 23);w0,h0,d0=[q*.001 for q in stock[ix][2:5]]
            rise=.004+(.44*d0*sin(a) if ix in (0,1,2,3,4,5,6,7,8,9,10,12,18,26,31,32,38) else .001)
            ht=.195-(h0*cos(a)+d0*sin(a))*.5+rise
            # Raised bin insert and backstop (maintain clear access to every package).
            box(x,.013,z+.023,.61,.576,.009,polish,.004)
            if ht>.027:
                box(x,-.01,z+ht*.5+.0045,max(.105,w0*.73),.39,ht-.029,trim,.009)
                box(x,-.017,z+ht-.005,max(.16,w0),.467,.01,steel,.003)
                box(x,-.243,z+ht+.004,max(.145,w0*.94),.013,.012,trim,.003,'压边')
                if h0<.3:
                    for sign in (-1,1):
                        box(x+sign*max(.041,w0*.329),-.145,z+ht+.001,max(.012,w0*.102),.167,.0025,0x607074,.001,'防滑条')
            if h0<.3:
                box(x,-.083+.5*d0*cos(a),z+.195-.5*d0*sin(a),max(.117,w0*.9),.012,max(.098,h0),steel,.002,rot=(-a,0,0))
                for dx in (-.267,.267):
                    box(x+dx,.009,z+.078,.008,.535,.096,trim)
                if w0<.42:
                    # Stacks are set behind and beside the tilted reach sample, with room
                    # for a hand on the viewer-facing side of each station.
                    dx=(.253+max(.081,w0*.5))*.5
                    width=(.253-dx)*2
                    for m in range(3+(ix%5)):
                        xx=x+dx*(1 if j%2 else -1)+.0025*sin(ix+m)
                        zz=z+.043+.028*m
                        box(xx,-.06,zz,width,.322,.026,blue if m%3==0 else ivory,.004,'备用纸袋',steps=1)
                        box(xx,-.222,zz,width*.66,.002,.011,tag)
                    xx=x-dx*(1 if j%2 else -1)
                    if ix%4!=2:
                        for m in range(2+ix%3):
                            zz=z+.063+m*.066
                            box(xx,.017,zz,width,.366,.064,ivory,.007,'周转盒',steps=1)
                            box(xx,-.168,zz+.017,width*.97,.003,.009,teal)
                            box(xx-.012,-.168,zz-.008,width*.44,.003,.007,trim)
            if side or j%2==0:
                for m in range(5):rod((x-.24+m*.125,.282,z+.064),(x-.24+m*.125,.282,z+.388),.002,trim,6)
# Closed solid sliding doors.
reset()
box(-.03,3.565,1.24,1.415,.089,2.48,trim,.008)
for i in (-1,1):
    x=-.03+i*.318
    box(x,3.494,1.21,.631,.064,2.42,0xCBD2D3,.005)
    box(x,3.459,.163,.627,.011,.326,steel)
    box(x,3.459,.935,.627,.011,.142,steel)
    rod((x-i*.205,3.379,.829),(x-i*.205,3.379,1.34),.018,polish,16)
    for z in (.855,1.302):rod((x-i*.205,3.368,z),(x-i*.205,3.465,z),.014,trim)
box(-.03,3.412,2.476,1.455,.17,.134,steel,.019)
box(-.03,3.318,2.467,.198,.035,.048,ink,.007)
box(-.03,3.298,2.465,.108,.006,.007,mint)
# Open sterile supply shelf on the camera-right side of the sliding doors.
# Front edge z >= 3.015, outside the player bounds at z=2.79.
reset((1.739,3.31,0))
for s in (-1.,1.):
    box(s*.943,0,1.161,.035,.559,2.315,trim,.005,'柜体端板')
    for y in (-.236,.236):
        rod((s*.944,y,0),(s*.944,y,.084),.024,ash)
box(0,.267,1.188,1.854,.034,2.25,trim,.003)
for i in range(6):
    z=.143+.433*i
    box(0,-.004,z,1.881,.567,.04,steel,.006,'无菌物架')
    box(0,-.289,z,1.854,.014,.026,polish,.003,'卷边')
    if i==5:continue
    for j in range(4):
        x=(j-1.5)*.447
        if (i,j) in [(4,0),(3,2),(2,0),(2,1),(1,3),(1,2)]:
            linen(x,-.011,z+.021,.407,.422,.079,3 if i==3 else 4)
        elif (i,j) in [(1,1),(4,3),(3,1),(2,3)]:
            for k in range(3):
                box(x,-.018,z+.072+.101*k,.411,.436,.099,ivory,.007,'封装纸盒')
                box(x,-.237,z+.096+.101*k,.409,.002,.017,teal)
                box(x-.055,-.237,z+.062+.101*k,.154,.002,.013,trim)
                for q in range(8):
                    box(x+.117+q*.007,-.237,z+.053+.101*k,.002+.00061*(q%4),.002,.031,ash)
        else:
            tin(x,-.008,z+.021,.42,.467,.231+.021*(i%2),teal if (i+j)%2 and i>0 else steel)
# Two rear steel cabinets with doors and open storage above level one.
for cx in (-3.82,3.82):
    reset((cx,3.405,0))
    box(0,-.052,.067,1.769,.47,.134,ash)
    box(0,-.056,1.163,1.85,.486,2.107,trim,.013)
    box(0,-.25,1.55,1.794,.101,1.260,ink)
    for i in (-1,1):
        box(i*.457,-.313,.423,.899,.038,.61,steel,.006)
        box(i*.457,-.315,.822,.899,.041,.164,steel,.006)
        rod((i*.457-.123,-.381,.82),(i*.457+.123,-.381,.82),.008,polish)
        rod((i*.092,-.386,.391),(i*.092,-.386,.667),.01,polish)
        for z in (.4,.65):rod((i*.092,-.381,z),(i*.092,-.313,z),.01,steel)
        for dx in (-.11,.11):rod((i*.457+dx,-.381,.82),(i*.457+dx,-.313,.82),.007,trim)
    for z in (.926,1.343,1.773,2.196):box(0,-.092,z,1.863,.613,.039,polish,.009)
    # Recessed cavity in front of facade.
    for z in (.955,1.374,1.805):
        for j in range(5):
            x=.343*(j-2)
            if j==1 or (j==3 and z<1.5):linen(x,-.514,z,.31,.393,.066,4)
            elif j==2:
                for k in range(3):
                    box(x,-.509,z+.085+k*.084,.302,.329,.084,ivory,.003)
                    box(x,-.675,z+.097+k*.084,.243,.002,.014,teal)
            else:tin(x,-.521,z,.306,.38,.224,teal if j==0 else steel)
    for z in (.926,1.343,1.773,2.196):
        box(0,-.536,z,1.863,.461,.041,polish,.008)
    for x in (-.904,.904):box(x,-.529,1.558,.038,.457,1.278,steel,.003)
# Additional storage case with covered doors in the otherwise blank corner.
reset((-1.455,3.308,0))
box(0,0,1.089,1.024,.621,2.178,trim,.023)
for sign in (-1,1):
    box(sign*.254,-.316,1.079,.493,.028,2.05,steel,.01)
    rod((sign*.062,-.38,.97),(sign*.062,-.38,1.37),.012,polish)
    for z in (1.,1.34):rod((sign*.062,-.38,z),(sign*.062,-.331,z),.012,trim)
# Right-hand work counter.
reset((4.53,-2.02,0),-pi/2)
for x in (-1.036,0,1.036):
    box(x,0,.45,1.035,.681,.89,trim,.007)
    for s in (-1,1):
        for z,h in ((.363,.559),(.759,.211)):
            box(x+s*.256,-.352,z,.503,.041,h,steel,.008)
            rod((x+s*.256-.087,-.401,z+.021),(x+s*.256+.087,-.401,z+.021),.009,polish)
            for k in (-.075,.075):rod((x+s*.256+k,-.401,z+.021),(x+s*.256+k,-.372,z+.021),.009,steel)
    box(x,.081,1.827,1.035,.443,.86,trim,.012)
    for sign in (-1,1):box(x+.254*sign,-.148,1.831,.502,.023,.835,steel,.005)
    linen(x,-.02,.943,.43,.33,.069,3)
box(0,0,.915,3.13,.784,.049,polish,.01)
reset((2.54,.54,0))
for x in (-.72,.72):
    for y in (-.385,.385):
        rod((x,y,.035),(x,y,.92),.022,steel)
        rod((x,y,0),(x,y,.052),.035,ash)
    rod((x,-.385,.173),(x,.385,.173),.013,steel)
box(0,0,.912,1.646,.975,.074,steel,.016)
box(0,0,.954,1.616,.951,.01,0x345964,.015,'器械识别台')
box(0,0,.189,1.477,.808,.036,steel,.011)
for j in range(4):tin(-.531+j*.354,0,.211,.324,.541,.231,steel if j%2 else teal)
# Hollow pouch meshes. Front at -Y, laid on folded sterile backing.
def pillow(n,w,h,d,clear=False,card=False):
    xres=30;yres=max(12,int(26*h/w))
    for sign in [-1,1]:
        if clear and sign>0:continue
        vs=[];fs=[];uv=[]
        for j in range(yres+1):
            for k in range(xres+1):
                u=k/xres;v=j/yres;x=(u-.5)*w;z=(v-.5)*h
                dx=min(u,1-u);dy=min(v,1-v);f=min(dx,dy)
                cc=max(0,1-dx/.08-dy/.13)
                wr=sin(43*u+14*v+n)+.52*sin(54*v-13*u+2*n)+.24*sin(84*u+13*v)
                amt=sin(min(1,dx/.151)*pi/2)*sin(min(1,dy/.181)*pi/2)
                if card:amt=1
                y=sign*d*(.49*amt+.008)+(.0 if card else (.033*wr+.013*cos(53*u-38*v))*d*(1.06-1.55*f))
                if clear:y=d*.32-d*(.78+.036*wr)*amt
                off=wr*(.00042 if card else min(.0015,d*.06))
                vs.append((x*(1-.062*cc)+off,y,z*(1-.074*cc)-off))
                uv.append((((n-1)%4+.008+u*.984)/4,(9-(n-1)//4+.012+v*.976)/10))
                i=j*(xres+1)+k
                if j and k:
                    face=(i-xres-2,i-xres-1,i,i-1);fs.append(face if sign<0 else face[::-1])
        surface('覆膜' if clear else '封装正面' if sign<0 else '背纸',vs,fs,-3 if clear else -1 if sign<0 else ivory,uv if not clear else [(u*4%1,v*10%1) for u,v in uv],True)

def sealed(n,w,h,d):
    wrap=n in [20,21,31]
    if wrap:
        c=0x2b746e if n==31 else 0x253f80 if n==21 else 0x315fa8
        for a in (-1,1):
            fabric(0,a*d*.139,0,w-.006,.411*d,h-.004,c,n,.0006)
        box(0,0,0,w,d*.991,h,c,min(d*.2,.009),'包布')
        rect(0,-d*.505,0,w-.004,h-.003,n-1,4,10,-1)
        for u in (-.346,0,.346):
            s=1 if n==20 else -1
            box(u*w,0,s*h*.5,w*.037,d,.001,tag)
            box(u*w,.5*d,s*h*.416,w*.037,.001,h*.167,tag)
            for k in range(3):box(u*w,-.26*d+k*.26*d,s*(h*.5+.0006),w*.037,.004,.0007,ink,rot=(0,0,.35))
        return
    if n in (34,35,38):
        box(0,0,0,w,d*.72,h,ivory,.005)
        pillow(n,w,h,d,card=True)
        if n in (34,35):
            box(0,d*.52,0,w*.926,d*.06,h*.793,0x5B9F9A,.001,'背面针卡')
            for i in range(3):
                r=.013 if n==34 else .010
                tube([((i-1)*.027+r*cos(-1.87+k*.18),d*.6,.001+r*sin(-1.87+k*.18)) for k in range(22)],.00042,polish,8,'针卡弧线')
        return
    if n not in [12,14,15,16,17,18,22,23,24,25,26,28,29,30,36,37,40]:
        pillow(n,w,h,d);return
    box(0,d*.455,0,w,d*.089,h,ivory,.003,'底衬')
    rect(0,d*.396,0,w*.971,h*.953,n-1,4,10,-1)
    box(0,0,-h*.058,w*.901,d*.16,h*.648,0xABC1CE,.002,'吸塑底托')
    def rx(x,X,z,r,c,r2=None):rod((x*w,-.183*d,z*h),(X*w,-.183*d,z*h),r*d,c,16,r2=r2*d if r2 else None)
    def ry(x,z,r,c):rod((x*w,-.115*d,z*h),(x*w,-.264*d,z*h),r*h,c,24)
    def plate(x,z,a,b,c):box(x*w,-.192*d,z*h,w*a,.182*d,h*b,c,.0015)
    if n==12:
        rx(-.377,-.231,0,.121,ivory);rx(-.24,.295,0,.29,0xCFDDE5)
        rx(-.194,-.16,0,.293,ink);rx(.293,.36,0,.21,steel,.065);rx(.359,.402,0,.088,blue)
        for x in (-.38,-.243):rx(x,x+.012,0,.367,tag)
        for i in range(23):box((-.13+i*.017)*w,-.463*d,0,.00038,.00018,.010 if i%5==0 else .005,ink)
    elif n in (14,15):
        # Layered accordion folds of the packed sterile sleeve and retaining ring.
        for i in range(19):
            x=(-.392+i*.0435)*w
            offset=.008*cos(i*1.83)
            for k in range(2):
                fabric(x,-d*(.103+k*.092),-.007+offset,w*.055,.0047,h*(.48+.041*cos(i*2.5)),0xBDCFD7 if k==0 else [0xdbe5e9,0xd1dce3,0xe2ebee][i%3],n+i*2+k,.00185)
        for r,y,c in [(.242,.21,trim),(.231,.285,ivory),(.207,.302,steel),(.182,.31,tag),(.161,.316,0x788A91),(.132,.328,ash)]:
            rod((0,-.135*d,0),(0,-y*d,0),h*r,c,40)
        for i in range(6):
            a=i*pi/3
            box(h*.201*cos(a),-.357*d,h*.201*sin(a),.0084,.0049,.0095,ivory if i else teal,.0017,'卡环锁扣',rot=(0,-a,0))
        for x in (-.303,.303):
            box(x*w,-d*.305,-.014,.022,.004,h*.455,0xF2F5F1,.0015,'束带')
            box(x*w,-d*.37,.001,.019,.002,h*.029,teal)
            for i in range(6):box(x*w-.007+i*.0028,-d*.37,-.017,.001+.00025*(i%3),.002,.009,ash)
    elif n==16:
        for i in range(6):plate(-.332+i*.137,-.04,.116,.444 if i%3 else .521,0xD4E2E8)
        for r,c in [(.238,ivory),(.182,steel),(.155,tag),(.108,trim),(.081,ash)]:
            rod((0,-.141*d,0),(0,-(.368-r*.36)*d,0),h*r,c,24)
        plate(.26,-.229,.079,.063,teal)
    elif n in (24,26):
        plate(0,-.035,.471,.61,ink)
        for dx in (-.211,.211):plate(dx,-.035,.048,.61,steel)
        for i in range(6):
            c=0x624CA2 if n==24 else 0xB28931
            z=-.268+i*.092
            box(0,-.315*d,z*h,.037,.006,.005,polish,.001)
            box(0,-.421*d,z*h,.022,.003,.005,c,.001)
    elif n==36:
        box(-.025,-.002,-.003,.011,.004,.043,ink,.002,'黑色短件',(0,.29,0))
        box(.026,-.002,-.003,.021,.004,.037,0x689FD4,.002,'蓝色外盖',(0,-.71,0))
    elif n==37:
        rx(-.374,-.329,.137,.17,tag);rx(-.331,-.257,.137,.326,0x67589A);rx(-.257,.337,.137,.172,0xD5DCE6,.124)
        plate(-.268,.051,.029,.193,0x203A83);rx(-.312,.257,-.192,.119,steel)
        rx(.256,.322,-.192,.265,tag);plate(.347,-.192,.065,.209,ivory)
        box(.33*w,-.338*d,-.186*h,.012,.003,.015,ink)
    elif n in (18,40):
        for i in range(1 if n==18 else 4):
            z=0 if n==18 else -.29+i*.166
            rx(-.353,.145,z,.082,polish);rx(.145,.219,z,.098,steel,.231);rx(.218,.306,z,.235,trim);rx(.304,.361,z,.223,ivory)
            plate(.261,z-.06,.093,.05,trim);plate(.349,z-.071,.024,.059,ivory)
    elif n in (22,23,25):
        rx(-.398,.122,-.059,.08,polish)
        if n==22:rx(.109,.361,-.059,.274,ivory);plate(.197,.011,.061,.046,teal)
        else:
            rx(.12,.169,-.059,.166,0x715799 if n==23 else 0xAA8743,.072);rx(.169,.332,-.059,.061,steel)
            tube([(.305*w+.025*cos(j*pi/10),-.009,.011+.019*sin(j*pi/10)) for j in range(21)],.0036,polish,10)
            tube([(.19*w,-.009,-.011),(.225*w,-.009,-.033),(.264*w,-.009,-.042),(.324*w,-.009,-.042),(.393*w,-.009,-.016)],.003,steel,12)
    elif n in (28,29,30):
        plate(0,-.039,.814,.514,0xD7DFE3)
        box(0,-d*.327,0,w*.6,d*.16,h*.372,tag,.008)
    else:rx(-.277,.046,0,.241,blue);rx(.046,.314,0,.182,teal,.062)
    pillow(n,w,h,d*1.09,clear=True)
for i,row in enumerate(stock):
    n=i+1;ext=i>=30;cols=2 if ext else 6;k=i-30 if ext else i
    x=(k%cols-(cols-1)*.5)*.65;z=.385+(4-k//cols)*.405
    pos=(-4.406,x-.95,z) if ext else (x-2.41,1.766,z)
    turn=radians(-65 if row[3]>=300 else -23)
    grp('st9M%03d'%n,'%03d  '%n+row[1],pos,(turn,0,pi/2 if ext else 0))
    sealed(n,*[q*.001 for q in row[2:5]])
# Flatten the Blender object hierarchy into batches without removing editable parts.
bpy.context.view_layer.update()
def ar(seq,attr,sz,dtype=np.float32):
    q=np.empty(len(seq)*sz,dtype=dtype)
    seq.foreach_get(attr,q)
    return q.reshape(-1,sz)
stream=io.BytesIO()
def num(*i):stream.write(struct.pack('<'+'i'*len(i),*i))
def buf(b):num(len(b));stream.write(b)
num(len(texpaths))
for p in texpaths:buf(p.read_bytes())
num(len(parts))
for name,objects in parts.items():
    batches={}
    for ob in objects:
        me=ob.data;me.calc_loop_triangles()
        c=me.materials[0]['stock9_code'];tx=-c-1 if c<0 else -1;rgb=0xffffff if tx>=0 else c
        idx=ar(me.loops,'vertex_index',1,np.int32).ravel()
        v=np.zeros((len(idx),9),dtype='<f4')
        frame=np.array(ob.matrix_local)
        v[:,:3]=(ar(me.vertices,'co',3)[idx]@frame[:3,:3].T+frame[:3,3])[:,[0,2,1]]
        v[:,3:6]=(ar(me.corner_normals,'vector',3)@frame[:3,:3].T)[:,[0,2,1]]
        if me.uv_layers.active:v[:,6:8]=ar(me.uv_layers.active.uv,'vector',2)
        v.view('<u4')[:,8]=rgb
        if not np.isfinite(v).all():raise ValueError('nonfinite: '+name)
        ix=ar(me.loop_triangles,'loops',3,np.int32)[:,[0,2,1]]
        b=batches.setdefault(tx,[[],[],0]);b[0].append(v);b[1].append(ix+b[2]);b[2]+=len(v)
    buf(name.encode());num(len(batches))
    for tx,(vs,ix,count) in batches.items():
        v=np.concatenate(vs,axis=0)
        _,keep,inv=np.unique(v.view('V36').ravel(),return_index=True,return_inverse=True)
        indices=inv.ravel()[np.concatenate(ix,axis=0)].astype('<i4')
        num(tx,int(tx==2),len(keep));stream.write(v[keep].tobytes());num(indices.size);stream.write(indices.tobytes())
        print(name,tx,len(keep),len(indices),v[:,:3].min(0).round(3),v[:,:3].max(0).round(3),flush=True)
(res/'stock9.bytes').write_bytes(stream.getvalue())
print('SAVED',stream.tell())


# Presentation camera and a studio-lit shell reserved for local render only.
grp('stage','00  展示空间 · 不导出')
box(-.201,.253,1.324,.20,.004,.143,0x12343C,.003,'读签仪静态示例')
for k in range(32):box(-.278+k*.005,.250,1.318,.00131+.00057*(k%5),.001,.065,ivory)
box(-.201,.249,1.319,.191,.001,.005,mint)
box(-.202,.249,1.371,.077,.001,.006,ivory)
box(0,-1.38,-.027,10,10,.051,0xBBC4C8)
for sign in (-1,1):
    box(sign*5,-1.38,1.59,.089,10,3.18,0xDFE4E4)
    box(sign*4.947,-1.38,.105,.016,10,.21,trim)
    box(sign*4.935,-1.38,.939,.038,10,.139,0x7FA4B6)
for y in (3.665,-6.422):box(0,y,1.59,10,.081,3.18,0xE1E6E7)
box(0,-1.38,3.271,10,10,.069,0xDDE1E2)
for k in range(-8,9):box(k*.596,-1.38,3.227,.01,10,.018,trim)
for k in range(-8,9):box(0,-1.38+k*.596,3.227,10,.01,.018,trim)
scene.world=bpy.data.worlds.new('照明');scene.world.color=(.65,.69,.72)
def light(p,watts,w):
    data=bpy.data.lights.new('柔光顶灯','AREA')
    data.shape='SQUARE';data.size=w;data.energy=watts
    ob=bpy.data.objects.new('柔光顶灯',data);scene.collection.objects.link(ob);ob.location=p
    return ob
for x in (-3.28,-.298,2.682):
    for y in (-3.466,-1.082,1.3):
        light((x,y,3.154),104,1.78)
        box(x,y,3.22,.577,.577,.031,tag)
m=mat(tag)
bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
# Keep paper neutral; only the top light diffuse fills are active.
cam=bpy.data.objects.new('玩家视角',bpy.data.cameras.new('相机'));scene.collection.objects.link(cam);scene.camera=cam
def aim(pos,target,lens):
    cam.location=pos;cam.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=lens;cam.data.clip_start=.01
aim((1.34,-2.475,1.505),(-.305,.25,.90),25.5)
scene.render.resolution_x=1600;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.max_bounces=4;scene.cycles.use_denoising=True
scene.view_settings.exposure=-.42
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=str(mdl/'备物间_实模.png')
scene['notes']='场景尺寸以米计。40 种封装分组。00 只作布光展示，01–03 为独立备物组件。'
for screen in bpy.data.screens:
    for ar in screen.areas:
        if ar.type=='VIEW_3D':
            ar.spaces.active.shading.color_type='MATERIAL'
            v=ar.spaces.active.region_3d
            v.view_location=(0,.2,1.16);v.view_distance=4.35
            v.view_rotation=Vector((.413,-1,.427)).to_track_quat('Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(mdl/'无菌备物间与40类封装.blend'),compress=True)
if '--render' in opt:
    bpy.ops.render.render(write_still=True)
    aim((1.439,-1.195,1.045),(.27,.215,.64),39)
    scene.render.filepath=str(mdl/'备物车_实模.png')
    bpy.ops.render.render(write_still=True)
if '--icons' in opt:
    for col in bpy.data.collections:
        if 'asset' not in col:continue
        aid=col['asset']
        if not aid.startswith('st9M'):
            col.hide_render=True;continue
        i=int(aid[4:])-1;w,h,d=stock[i][2:5]
        root=next(o for o in col.objects if o.type=='EMPTY')
        root.location=((i%5-2)*1.75,0,(3.5-i//5))
        root.scale=(min(1330/w,744/h,492/d),)*3
        root.rotation_euler=(-.39,-.125,.24)
    for l in bpy.data.lights:l.energy=0
    a=light((-2.76,-4,4.23),278,5);a.rotation_euler=(Vector((0,0,0))-a.location).to_track_quat('-Z','Y').to_euler()
    aim((0,-9,0),(0,0,0),40);cam.data.type='ORTHO';cam.data.ortho_scale=8.75
    scene.render.film_transparent=True;scene.render.resolution_x=1400;scene.render.resolution_y=1280
    scene.render.filepath=str(res/'StockIcons9.png');scene.cycles.samples=6;scene.view_settings.exposure=.18
    bpy.ops.render.render(write_still=True)


