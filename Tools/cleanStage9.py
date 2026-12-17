"""Remove the old procedural staff legs from the generated wards and entrance batches.
Apply after Tools/rebuild.mjs. Leaves original models, UVs and all other triangles exactly intact."""
from pathlib import Path
import struct,sys,io,numpy as np
src=Path(__file__).resolve().parents[1]/'Assets'/'Resources'/'ward.bytes'
b=io.BytesIO(src.read_bytes())
def n():return struct.unpack('<i',b.read(4))[0]
def s():return b.read(n())
for j in range(n()):s()
changes=[]
centres={'wards':[(-2.42,-.12),(2.14,.85)],'entry':[(1.187,2.58)]}
for j in range(n()):
 name=s().decode()
 for k in range(n()):
  tx,alpha,num=n(),n(),n()
  start=b.tell()
  raw=b.read(36*num)
  P=np.frombuffer(raw,dtype='<f4').reshape(-1,9)
  count=n()
  ix=np.frombuffer(b.read(count*4),dtype='<i4').reshape(-1,3)
  if name not in centres or tx>=0:continue
  x,y,z=P[:,:3].T
  colors=P.view('<u4')[:,8]
  take=np.zeros(len(P),bool)
  for cx,cz in centres[name]:
   near=((x-cx)**2+(z-cz)**2<.302**2)&(y>=.0078)&(y<.902)
   for col,c in zip(*np.unique(colors[near],return_counts=True)):
    samp=near&(colors==col)
    print(name,cx,hex(col),c,P[samp,:3].min(0),P[samp,:3].max(0),samp[ix].all(axis=1).sum())
    if c in [672,168,280]:take|=samp
  if not take.any():continue
  outside=take[ix].any(axis=1)
  assert not (outside!=take[ix].all(axis=1)).any()
  assert take.sum()==1120*len(centres[name])
  order=(~take).cumsum(dtype='<i4')-1
  filtered=order[ix[~outside]]
  chunk=struct.pack('<i',num-int(take.sum()))+P[~take].tobytes()+struct.pack('<i',filtered.size)+filtered.tobytes()
  changes.append((start-4,b.tell(),chunk))
print('total groups',len(changes))
if '--write' in sys.argv and changes:
 assert len(changes)==2
 data=b.getvalue()
 for start,end,new in reversed(changes):data=data[:start]+new+data[end:]
 p=src.with_suffix('.stage')
 p.write_bytes(data)
 p.replace(src)
