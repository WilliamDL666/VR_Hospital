"""Contact visibility of the actual stock geometry. Run in a separate process after stock9.py.
blender --background --factory-startup -P Tools/stockAO9.py
The original editable materials are preserved. Only a channel of the untextured furniture UVs
is used in Unity. The data may safely be rebuilt if any part of the trolley moves.
"""
import bpy,numpy as np, math,struct
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
assert bpy.app.background
file=Path(__file__).resolve().parents[1]/'Assets/Resources/stock9.bytes'
data=bytearray(file.read_bytes());k=0
def n():
 global k
 k+=4
 return struct.unpack_from('<i',data,k-4)[0]
def blob():
 global k
 size=n()
 k+=size;return data[k-size:k]
for j in range(n()):blob()
def bake(a,t):
 pos=np.ascontiguousarray(a[:,:3])
 tree=BVHTree.FromPolygons(pos.tolist(),t.reshape(-1,3).tolist(),all_triangles=True)
 samples=32
 rays=[]
 for j in range(samples):
  ang=j*2.399963
  q=(.5+j)/samples
  r=math.sqrt(1-q)
  rays.append((r*math.cos(ang),r*math.sin(ang),math.sqrt(q)))
 values=np.zeros(len(a),np.float32)
 for idx,(vertex,normal) in enumerate(zip(pos,a[:,3:6])):
  vec=Vector(normal).normalized()
  if vec.length<.5:continue
  start=Vector(vertex)+vec*.00048
  side=vec.orthogonal().normalized()
  up=vec.cross(side)
  total=0
  for x,y,z in rays:
   ray=x*side+y*up+z*vec
   hit=tree.ray_cast(start,ray,.26)[3]
   if hit is not None:total+=1/(1+18*hit)
  values[idx]=total/samples
 # Avoid shadow noise at shared, smooth edges.
 for rep in range(2):
  u=t.reshape(-1,3)
  w=values[u].mean(axis=1)
  count=np.bincount(t,minlength=len(a))
  values=.70*values+.30*(np.bincount(t,weights=np.repeat(w,3),minlength=len(a))/np.maximum(count,1))
 a[:,6]=values
 print(len(a),np.percentile(values,[0,25,50,75,90,100]),flush=True)
for group in range(n()):
 name=blob().decode()
 for batch in range(n()):
  tex=n();alpha=n();count=n()
  v=np.frombuffer(data,dtype='<f4',offset=k,count=count*9).reshape(-1,9);k+=count*36
  loops=n()
  idx=np.frombuffer(data,dtype='<i4',offset=k,count=loops);k+=loops*4
  if tex==-1 and name in ('st9Room','st9Cart'):
   print('Baking',name,flush=True);bake(v,idx)
assert k==len(data)
tmp=file.with_suffix('.cache')
tmp.write_bytes(data);tmp.replace(file)
print('OK',len(data))
