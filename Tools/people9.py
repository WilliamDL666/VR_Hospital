"""Nursing lab staff. In an existing Blender session creates a separate scene, never writes to the open file."""
from pathlib import Path
import bpy, math, struct, mathutils
from mathutils import Vector
from math import pi,cos,sin,exp,sqrt
ROOT=Path(__file__).resolve().parents[1]
RES=ROOT/'Assets'/'Resources'
FACE=RES/'Instructor9.png'
scene=bpy.data.scenes.new('Clinical · 人员与制服')
groups={}
mats={}
data={}
owned=[scene]
def addgroup(key):
 global active
 active=key
 c=bpy.data.collections.new(key)
 scene.collection.children.link(c)
 owned.append(c)
 groups[key]=c
 data[key]=[[],[]]
def lin(rgb):
 return tuple(((rgb>>i &255)/255)**2.2 for i in (16,8,0))+(1.,)
def material(col):
 if col in mats:return mats[col]
 m=bpy.data.materials.new("Uniform 9 / %06x"%col)
 owned.append(m)
 m.use_nodes=True
 m.diffuse_color=lin(col)
 q=m.node_tree
 bs=next(n for n in q.nodes if n.type=="BSDF_PRINCIPLED")
 bs.inputs['Base Color'].default_value=lin(col)
 bs.inputs['Roughness'].default_value=.73
 if active=='rn9Face':
  pic=q.nodes.new('ShaderNodeTexImage')
  pic.image=bpy.data.images.load(str(FACE),check_existing=False)
  owned.append(pic.image)
  pic.image.pack()
  q.links.new(pic.outputs[0],bs.inputs['Base Color'])
 mats[col]=m
 return m
def mesh(name,v,faces,col,smooth=True,uv=None):
 if active=='rn9Reach':
  vs=[]
  for x,y,z in v:
   if z<.938:
    # turn palm from medial to supinated
    # The twist axis follows the forearm through the wrist.
    v0=min(1,max(0,(.938-z)/.22))
    pivot_x=.255-.011*v0
    pivot_y=-.038-.081*v0
    a0=x-pivot_x;a1=y-pivot_y
    q=min(1,(.938-z)/.162)
    x=pivot_x+a0*cos(2.52*q)-a1*sin(2.52*q)
    y=pivot_y+a0*sin(2.52*q)+a1*cos(2.52*q)
   vs.append((x,y,z))
  v=vs
 m=bpy.data.meshes.new('RN · '+name)
 o=bpy.data.objects.new(name,m)
 owned.extend([o,m])
 groups[active].objects.link(o)
 m.from_pydata(v,[],faces)
 m.materials.append(material(col))
 if uv:
  u=m.uv_layers.new()
  for l in m.loops:u.data[l.index].uv=uv[l.vertex_index]
 if smooth:
  for p in m.polygons:p.use_smooth=True
 m.update()
 m.calc_loop_triangles()
 points,idx=data[active];base=len(points)
 def vrt(j,n):
  x,y,z=v[j];a,b,c=n
  points.append((x,z,y,a,c,b,*(uv[j] if uv else (x+.31*y,z+.77*y)),col))
 if smooth:
  for k in m.vertices:vrt(k.index,k.normal)
  for t in m.loop_triangles:
   x,y,z=t.vertices;idx.extend((base+x,base+z,base+y))
 else:
  for t in m.loop_triangles:
   x,y,z=t.vertices
   for j in (x,z,y):idx.append(len(points));vrt(j,t.normal)
 return o
def loft(n,R,col,F=None,N=32,uv=None,closed=True):
 v=[];f=[]
 for i,(z,x,y,a,b) in enumerate(R):
  for j in range(N):
   t=2*pi*j/N-pi
   p=x+a*sin(t),y-b*cos(t),z
   v.append(F(t,i,*p) if F else p)
   if i:
    l=(i-1)*N+j;k=(i-1)*N+(j+1)%N
    f.append((l,k,k+N,l+N))
 if closed:f.extend([tuple(reversed(range(N))),tuple(range(len(v)-N,len(v)))])
 return mesh(n,v,f,col,True,[uv(*p) for p in v] if uv else None)
def oval(n,c,d,col,N=20,K=14):
 x,y,z=c;a,b,h=d
 return loft(n,[(z+h*sin(t),x,y,a*cos(t),b*cos(t)) for t in [pi*(i/K-.5)*.998 for i in range(K+1)]],col,None,N)
def pipe(n,A,B,r,col,R=None,N=12):
 p,q=Vector(A),Vector(B);v=(q-p).normalized()
 u=v.orthogonal().normalized();w=v.cross(u);P=[]
 for k,l in ((p,r),(q,R if R!=None else r)):
  P.extend([tuple(k+l*(cos(i*2*pi/N)*u+sin(i*2*pi/N)*w)) for i in range(N)])
 F=[(i,(i+1)%N,N+(i+1)%N,N+i) for i in range(N)]
 return mesh(n,P,F,col)
def thread(n,L,r,col):
 for i in range(len(L)-1):pipe(n,L[i],L[i+1],r,col,N=8)
def box(n,p,sz,col):
 x,y,z=p;a,b,c=sz
 return mesh(n,[(x+s*a/2,y+t*b/2,z+u*c/2) for u in (-1,1) for t in (-1,1) for s in (-1,1)],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)],col,False)
def gaussian(x,w):return exp(-(x/w)**2)
def a(z):return 1.436+(.91-z)*.227
skin=0xe0a882
addgroup('rn9Face')
# Horizontal profiles, chin to crown. Geometry includes nasal bridge, eye sockets, cheeks, lips.
def face(t,i,x,y,z):
 f=max(0,cos(t))**2
 q=(1.436-z)/.227+.91
 D=.021*gaussian(x,.013)*gaussian(q-.576,.060)+.011*gaussian(x,.012)*gaussian(q-.504,.11)
 D+=.005*gaussian(abs(x)-.012,.009)*gaussian(q-.601,.021)
 D+=.0055*gaussian(x,.035)*gaussian(q-.718,.055)+.0048*gaussian(x,.025)*gaussian(q-.847,.047)
 D+=.004*gaussian(abs(x)-.036,.023)*gaussian(q-.547,.066)
 D-=.006*gaussian(abs(x)-.031,.026)*gaussian(q-.414,.054)
 D+=.004*gaussian(abs(x)-.033,.03)*gaussian(q-.332,.054)
 return x,y-f*D,z
def uvface(x,y,z):
 u=.5+x/.227; v=.09+(z-1.436)/.227
 if y>.003:
  u=min(.7,max(.3,u));v=.45
 return min(.814,max(.184,u)),min(.85,max(.095,v))
rows=[(.912,.005,.006,-.057),(.9,.022,.025,-.046),(.86,.04,.046,-.026),(.785,.054,.069,-.005),(.72,.062,.078,.002),(.643,.066,.085,.005),(.57,.07,.091,.008),(.48,.071,.094,.011),(.42,.070,.095,.012),(.338,.071,.099,.011),(.245,.072,.098,.012),(.135,.069,.095,.014),(.068,.054,.076,.011),(.01,.028,.052,.009)]
R=[]
for l,h in zip(rows,rows[1:]):
 for i in range(6):
  v,r,s,y=[e+(f-e)*i/6 for e,f in zip(l,h)]
  R.append((a(v),0,y,r,s))
loft('Facial surface  •  颌 鼻 眉弓',R,0xffffff,face,112,uvface)
addgroup('rn9Head')
for sign in [-1,1]:
 oval('耳廓',(sign*.071,-.004,1.525),(.013,.011,.024),0xd49a79)
 oval('外耳轮',(sign*.079,-.01,1.53),(.005,.005,.016),0xb9785e)
 oval('鬓角',(sign*.069,-.018,1.571),(.007,.015,.027),0x302a2b)
def cap(t,i,x,y,z):
 d=(.0026*sin(28*t+.4*i)+.0019*cos(17*t-i*.25)+.0028*cos(9*t+i*.57))*min(1,i*.32)
 return x+d*sin(t),y-d*cos(t),z+.092*(max(0,cos(t))**.70)*(1-min(1,(max(0,i-2)/10)**1.35))+.0015*sin(t*4+i)
loft('一次性无纺布帽 · 蓬松褶边',[(1.516+u,0,.015,r,b) for u,r,b in [(0,.079,.11),(.004,.081,.111),(.009,.082,.113),(.017,.087,.118),(.035,.094,.122),(.057,.096,.126),(.077,.096,.124),(.095,.091,.116),(.12,.081,.10),(.141,.065,.082),(.154,.044,.061),(.159,.023,.036),(.16,.001,.001)]],0x83b5d0,cap,128)
loft('帽沿松紧带',[(1.514,0,.015,.08,.111),(1.516,0,.015,.081,.113),(1.525,0,.015,.083,.114)],0x95cbdf,lambda t,i,x,y,z:(x,y,z+.091*max(0,cos(t))**.70+.002*sin(t*4)),96,closed=False)
addgroup('rn9Mask')
def mask(t,i,x,y,z):
 return x,y-.007*gaussian(x,.014)*max(0,cos(t)),z+.011*gaussian(x,.034)*max(0,cos(t))
loft('医用口罩 · 立体褶',[(z,0,-.042,r,b) for z,r,b in [(1.432,.042,.032),(1.441,.055,.045),(1.459,.063,.055),(1.466,.065,.057),(1.467,.065,.055),(1.48,.065,.058),(1.482,.065,.055),(1.494,.066,.058),(1.495,.066,.056),(1.511,.066,.057),(1.518,.065,.055)]],0x82c7dd,mask,48)
for h in [-1,1]:
 thread('口罩耳带',[(h*.063,-.049,1.512),(h*.078,-.016,1.548),(h*.075,.005,1.533),(h*.069,.005,1.498),(h*.056,-.043,1.445)],.0016,0xd3e3e7)
addgroup('rn9Body')
teal=0x217e93;seam=0x196078;trim=0x2a8b9d
def neck(t,i,x,y,z):
 u=abs(x)
 v=gaussian(u-(.03+(1.44-z)*.053),.006)
 return x,y+max(0,cos(t))*(.0021*gaussian(u,.013)*gaussian(z-1.372,.02)-.0015*v),z
# The throat is joined to the shirt opening just below the trim.
def scrubs(t,i,x,y,z):
 d=.0031*sin(11*t+z*5)+.0019*sin(t*6-z*21)+.0015*cos(t*24+z*4)+.0023*sin(37*z+sin(8*t))+.0036*sin(66*z+11*t)*gaussian(z-.97,.15)*sin(2*t)**2
 d+=.0036*sin(13*t+52*z+1.1*sin(t*7+11*z))*gaussian(z-1.025,.14)*abs(sin(1.6*t))
 w=max(0,min(1,(z-1.252)/.146))
 x+=sin(t)*d
 y-=cos(t)*d
 if w>0:
  u=min(1,abs(t)/1.22)
  # Prevent a shrinking radius from creating a second V edge around the throat.
  z-=.12*(1-sin(u*pi*.5))*w
  y-=.052*(1-u**.84)*w**2
 return x,y,z
profile=[(.752,.180,.13),(.759,.181,.131),(.764,.182,.131),(.785,.179,.128),(.79,.181,.129),(.81,.182,.129),(.847,.181,.127),(.886,.171,.124),(.914,.174,.127),(.935,.166,.122),(.97,.16,.118),(1.018,.146,.11),(1.058,.151,.111),(1.1,.151,.11),(1.16,.158,.122),(1.203,.168,.13),(1.256,.171,.123),(1.29,.169,.11),(1.316,.176,.102),(1.342,.184,.092),(1.36,.172,.085),(1.38,.111,.078),(1.398,.066,.063)]
shirt=[]
for (z,r,b),(u,a,d) in zip(profile,profile[1:]):
 for i in range(4):
  f=i/4
  shirt.append((z+(u-z)*f,0,.002,r+(a-r)*f,b+(d-b)*f))
shirt.append((1.398,0,.002,.066,.063))
loft('洗手衣 · 车缝下摆',shirt,teal,scrubs,96,closed=False)
def rim(t):
 return scrubs(t,len(shirt)-1,.066*sin(t),.002-.063*cos(t),1.398)
v=[];f=[];n=96
for r in range(25):
 u=r/24
 for j in range(n):
  t=j*2*pi/n-pi
  x,y,z=rim(t)
  l=1-(1-u)**2.94
  h=z+(1.479-z)*u
  l=l*(1-.53*max(0,cos(t))**3*(1-u))
  v.append(neck(t,r,x*(1-l)+.046*sin(t)*l,y*(1-l)+(.002-.053*cos(t))*l,h))
  if r:
   a=(r-1)*n+j;b=(r-1)*n+(j+1)%n;f.append((a,b,b+n,a+n))
mesh('颈部与锁骨',v,f,skin)
# Bias binding sewn into the same boundary as the garment.
v=[];f=[]
for z1 in [.0,.002,.006,.013,.018,.019]:
 for j in range(n):
  t=j*2*pi/n-pi
  x,y,z=rim(t)
  x2,y2,z2=scrubs(t,0,.088*sin(t),.002-.069*cos(t),1.391)
  u=z1/.019
  v.append((x+(x2-x)*u+.002*sin(t),y+(y2-y)*u-.0054*cos(t),z+(z2-z)*u-.019*u*max(0,cos(t))))
  if z1:
   a=len(v)-1-n;b=a-j+(j+1)%n;f.append((a,a+n,b+n,b))
mesh('V 领织带',v,f,trim)
for h in [-1,1]:
 # Tailored patch follows curvature of the uniform rather than an array of boxes.
 v=[];f=[]
 for row in range(9):
  z=.812+row*.016
  for i in range(15):
   x=h*(.051+.096*i/14);r=.181-.018*row/8
   y=-.130*sqrt(max(.001,1-(x/r)**2))-.004+.0013*cos(i*.83+row*.51)
   v.append((x,y,z+.003*sin(4*x+.21*row)))
   j=len(v)-1
   if row and i:
    F=(j-16,j-15,j,j-1)
    f.append(F if h>0 else F[::-1])
 mesh('斜纹贴袋',v,f,0x257f95)
 thread('锁边',v[-15::2],.0016,seam)
 thread('侧缝',v[::15],.00085,seam)
 thread('侧缝',v[14::15],.00085,seam)
 thread('下缝',v[:15:2],.00085,seam)
box('工卡夹',(.101,-.117,1.221),(.01,.005,.064),0x323f52)
oval('伸缩扣',(.101,-.12,1.25),(.013,.009,.013),0x1c3552)
box('工卡',(.101,-.128,1.171),(.054,.004,.083),0xe5e8e6)
box('工卡照片',(.101,-.1302,1.187),(.023,.001,.029),0x8aabbf)
oval('头像',(.101,-.131,1.19),(.006,.001,.008),0xc88a68)
for j in range(3):box('信息条',(.101,-.131,1.163-j*.005),(.033-j*.004,.001,.002),seam)
for j in range(12):box('码',(.084+j*.003,-.131,1.14),(.001+j%3*.0005,.001,.009),0x293237)
for sign in [-1,1]:
 def leg(t,i,x,y,z):
  d=.0028*sin(12*t+z*4)+.002*sin(5*t+z*12)+.0024*sin(4*t+z*73)*gaussian(z-.42,.12)
  return x+d*sin(t),y-d*cos(t),z+.009*sin(3*t+z*52)
 loft('刷手裤',[(z,sign*(.079+.029*(1-z)),.01-.015*sin(z*4.8)+sign*.022,r,r*1.16) for z,r in [(.088,.061),(.106,.059),(.129,.065),(.15,.062),(.22,.067),(.3,.066),(.367,.067),(.39,.067),(.413,.069),(.433,.066),(.461,.068),(.488,.064),(.55,.071),(.64,.077),(.72,.085),(.79,.078),(.829,.071),(.899,.054)]],0x236c83,leg,36)
 x=sign*.112;y=-.048+sign*.022
 loft('防滑鞋底',[(z,x,y,r,r*2.14) for z,r in [(.005,.055),(.012,.06),(.029,.062),(.035,.06)]],0xc0d5d8)
 loft('一体鞋面',[(z,x,k+y,r,b) for z,k,r,b in [(.031,0,.061,.129),(.047,0,.061,.128),(.063,.002,.059,.123),(.077,.01,.054,.11),(.097,.04,.052,.075),(.118,.047,.046,.057)]],0xe8f0f0)
 for j in range(5):oval('透气孔',(x+(j-2)*.014,y-.071,.08-.0017*(j-2)**2),(.003,.005,.002),0x598795,10,6)

for long in [False,True]:
 for s in [-1,1]:
  addgroup('rn9'+('G' if long else 'S')+('L' if s<0 else 'R'))
  def sleeve(t,i,x,y,z):
   if not long:z+=.023*max(0,(1.35-z)/.217)
   f=.002*sin(5*t+z*9)+.002*sin(8*t+z*4)+.0015*sin(t*10-z*25)
   return x+f*sin(t),y-f*cos(t),z+.002*sin(t*6+z*34)
  upper=[(1.133, .231,.003,.057),(1.14,.231,.003,.058),(1.16,.229,.003,.057),(1.198,.222,0,.058),(1.25,.204,0,.060),(1.291,.19,0,.062),(1.323,.176,0,.061),(1.344,.166,0,.052),(1.361,.143,.004,.032),(1.366,.144,.004,.014)]
  R=[(z,s*x,y,r,1.13*r) for z,x,y,r in upper]
  if long:R=[(z,s*x,y,r,r*1.04) for z,x,y,r in [(.784,.243,-.095,.032),(.81,.247,-.084,.033),(.822,.248,-.077,.039),(.832,.249,-.075,.041),(.863,.253,-.064,.043),(.929,.257,-.044,.048),(.988,.25,-.016,.053),(1.035,.248,.005,.049),(1.068,.244,.008,.054),(1.094,.241,.006,.054)]]+R
  loft('长袖' if long else '短袖',R,teal,sleeve,44)
  if not long:
   if s>0:addgroup('rn9Reach')
   arm=[(.804,.247,-.087,.024,.022),(.817,.248,-.082,.026,.024),(.86,.255,-.07,.028,.026),(.898,.257,-.054,.032,.03),(.956,.252,-.033,.039,.038),(.978,.252,-.024,.04,.041),(.993,.253,-.016,.042,.042),(1.004,.252,-.012,.041,.042),(1.012,.252,-.009,.041,.042),(1.02,.251,-.006,.041,.042),(1.027,.25,-.003,.041,.042),(1.035,.25,0,.041,.043),(1.043,.249,.001,.04,.043),(1.05,.248,.002,.041,.043),(1.059,.247,.003,.041,.044),(1.07,.245,.004,.042,.044),(1.084,.243,.004,.043,.045),(1.123,.236,.002,.045,.047),(1.15,.23,.001,.047,.051),(1.19,.221,0,.048,.052)]
   handroot=[(.695,.243,-.119,.011,.027),(.705,.246,-.118,.016,.036),(.744,.245,-.115,.021,.039),(.772,.243,-.105,.023,.031),(.795,.244,-.096,.023,.023)]
   loft('上臂至腕掌',[(z,x*s,y,r,b) for z,x,y,r,b in handroot+arm],skin,None,32)
  hand=0xe6efea if long else skin
  if long:loft('掌',[(z,s*x,y,r,b) for z,x,y,r,b in [(.692,.243,-.119,.013,.027),(.705,.246,-.118,.016,.036),(.744,.245,-.115,.021,.039),(.772,.243,-.105,.023,.031),(.802,.244,-.093,.024,.022),(.815,.246,-.088,.021,.022)]],hand,None,24)
  for j in range(4):
   x=.245;y=-.144+j*.017;z=.701+.002*j
   L=[.068,.077,.071,.061][j]
   loft('指节',[(z-L*g,s*(x-u),y+.004*g*(j-1),r,r*.93) for g,u,r in [(1,.018,.001),(.93,.017,.006),(.77,.014,.007),(.65,.011,.007),(.48,.006,.008),(.35,.003,.008),(.12,0,.009),(0,0,.009)]],hand,None,12)
  loft('拇指',[(z,s*x,y,r,r*1.1) for z,x,y,r in [(.695,.212,-.168,.003),(.70,.212,-.167,.009),(.714,.218,-.163,.011),(.736,.227,-.151,.013),(.754,.233,-.137,.015),(.764,.24,-.124,.012)]],hand,None,16)
target=RES/'people9.bytes'
with target.open('wb') as f:
 def num(*v):f.write(struct.pack('<'+'i'*len(v),*v))
 num(0,len(data))
 fmt=struct.Struct('<8fI')
 for name,(vs,ix) in data.items():
  key=name.encode();num(len(key));f.write(key);num(1,-1,0,len(vs))
  f.write(b''.join(fmt.pack(*v) for v in vs));num(len(ix));f.write(struct.pack('<%di'%len(ix),*ix))
# Match the floor viewing pose in the equipment review scene.
for ob in groups['rn9Reach'].objects:
 pivot=Vector((.25,0,1.035))
 # Power-preserving rotation through elbow instead of intersecting rigid halves.
 for vertex in ob.data.vertices:
  l=1.105-vertex.co.z
  if l<=0:continue
  a=min(l,.14)*1.59/.14
  dx=.14/1.59*(1-cos(a))
  dy=.14/1.59*sin(a)
  x,y,z=vertex.co-pivot
  e=max(0,l-.14)
  vertex.co=Vector((.25+dx+x*cos(a)+e*sin(a),y,1.105-dy+x*sin(a)-e*cos(a)))
 ob.data.update()
for name in ['rn9Mask','rn9GL','rn9GR']:
 groups[name].hide_render=True;groups[name].hide_viewport=True
world=bpy.data.worlds.new('柔白环境');owned.append(world)
scene.world=world;world.color=(.42,.49,.52)
def aim(o,at):
 o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
def put(obj,loc,at):
 ob=bpy.data.objects.new('摄影棚',obj);owned.extend([ob,obj]);scene.collection.objects.link(ob);ob.location=loc;aim(ob,at);return ob
camera=bpy.data.cameras.new('制服样张');camera.lens=62
scene.camera=put(camera,(.43,-2.8,1.45),(0,0,1.19))
for p,n,h in [((-1,-1.8,2.7),62,2.4),((1.4,-.5,1.8),30,1.8),((0,1,2.1),65,1.3)]:
 typ=next(e.identifier for e in bpy.types.Light.bl_rna.properties['type'].enum_items if e.identifier.lower()=='area')
 light=bpy.data.lights.new('柔光箱',typ);light.energy=n;light.size=h
 put(light,p,(0,0,1.25))
scene.render.resolution_x=1240;scene.render.resolution_y=980;scene.render.resolution_percentage=100
src=ROOT/'Models'/'带教护士与手术制服.blend'
bpy.data.libraries.write(str(src),{scene},fake_user=True,compress=True)
print('CLINIC9',len(scene.objects),len(data),sum(len(x[1])//3 for x in data.values()),src.stat().st_size,target.stat().st_size)
bpy.data.batch_remove(owned)

