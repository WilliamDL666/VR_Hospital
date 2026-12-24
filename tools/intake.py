"""Convert the original Unity ward library to the offline, metric entry scene.
Usage: python tools/intake.py ../VR_Hospital/Assets/Resources
"""
import sys, struct, gzip, json, math
from pathlib import Path
from collections import defaultdict

resources = Path(sys.argv[1])
dst = Path(__file__).resolve().parents[1] / 'art'
source = (resources/'ward.bytes').open('rb')
shade = (resources/'wardShade.bytes').open('rb')
def integer(f=source):
    return struct.unpack('<i',f.read(4))[0]
def blob(f=source):
    return f.read(integer(f))
def clip(poly,k,value,sign):
    result=[]
    a=poly[-1]
    for b in poly:
        inside=(b[k]-value)*sign >= 0
        if inside != ((a[k]-value)*sign >= 0):
            t=(value-a[k])/(b[k]-a[k])
            result.append(tuple(i+(j-i)*t for i,j in zip(a,b)))
        if inside:
            result.append(b)
        a=b
    return result

def portals(name,poly):
    # Cut the two Unity scenes open only where the door frames meet. Retain the
    # original normals, atlas UVs, baseboards, thresholds and ceiling.
    if name=='intakeShell' and all(abs(p[0])>3.32 for p in poly) and min(p[0] for p in poly)*max(p[0] for p in poly)>0:
        k,lo,hi=2,2.377,3.597
    elif name=='changeShell' and all(p[2]<-3.23 for p in poly):
        k,lo,hi=0,-.61,.61
    else:
        return (poly,)
    out=[]
    for axis,bound,side in [(k,lo,-1),(k,hi,1),(1,2.312,1),(1,-.006,-1)]:
        exterior=clip(poly,axis,bound,side)
        if len(exterior)>=3:
            out.append(exterior)
        poly=clip(poly,axis,bound,-side)
        if not poly:break
    return out

def classify(name,tex,tri):
    x,y,z,_,_,_,u,v,rgb,_=tri[0]
    if name=='lockers':
        # Both changing rooms reuse this section. Remove just the mirror bench and its footprint.
        if all(-.94 < p[0] < .38 and -.004 < p[1] < .396 and 2.79 < p[2] < 3.19 for p in tri):
            return None
        if tex==2 and all(-1.21 < p[0] < .65 and 0 < p[1] < .016 and 2.53 < p[2] < 3.53 for p in tri):
            return None
    if name=='lockers' and all(abs(p[0])<.75 and p[2]<-.91 for p in tri):
        return None
    if name=='entry' and tex==1 and z>1 and y>.75:
        # Neutral counter and shelf labels replace the obsolete sleeve quiz.
        if y>2 or z<1.50 or (x>1.3 and 1.1<y<1.25):
            return None
    if name in ('short','long') and tex==1 and z<1.7:
        return None
    if tex==-1:
        if name in ('short','long') or name=='entry' and z>3 and int(rgb) in (0x3b9394,0x4285a1,0xdbeeea):
            return name+'@cloth'
        if int(rgb) in (0x859aa8,0x617e90,0x92abb5,0xa8c0cb,0xacbbc3,0x879fa8):
            return name+'@steel'
        if name=='pair' or name=='entry' and int(rgb) in (0x2688aa,0x105374,0x09334d):
            return name+'@rubber'
    return name

assert integer(shade)==0x39444853
integer(shade)
textures=[blob() for _ in range(integer())]
names='intakeShell changeShell entry front scan pair homeShoes short long lockers'.split()
buf=bytearray()
records=[]
for n in range(integer()):
    name=blob().decode()
    sections=integer()
    assert blob(shade).decode()==name and integer(shade)==sections
    for _ in range(sections):
        tex,alpha,count=integer(),integer(),integer()
        vb=source.read(count*36)
        ib=source.read(integer()*4)
        assert integer(shade)==count
        occl=shade.read(count*5)
        if name not in names:continue
        vertices=[v+(occl[j*5],) for j,v in enumerate(struct.iter_unpack('<8fI',vb))]
        groups=defaultdict(list)
        for ids in struct.iter_unpack('<3I',ib):
            tri=[vertices[j] for j in ids]
            key=classify(name,tex,tri)
            if key:
                groups[key].extend(portals(name,tri))
        for key,polys in groups.items():
            unique={}
            indices=[]
            for poly in polys:
                ix=[unique.setdefault(v,len(unique)) for v in poly]
                for i in range(2,len(ix)):
                    indices.extend((ix[0],ix[i],ix[i-1]))
            records.append([key,tex,alpha,len(unique),len(indices)])
            for x,y,z,nx,ny,nz,u,v,c,ao in unique:
                buf.extend(struct.pack('<8fI',x,y,-z,nx,ny,-nz,u,v,(int(c)&0xffffff)|(int(ao)<<24)))
            buf.extend(struct.pack('<%dI'%len(indices),*indices))
    if name=='lockers':break
for i in range(5):
    (dst/('mapWard%d.png'%i)).write_bytes(textures[i])
header=json.dumps(records,separators=(',',':')).encode()
header+=b' '*(-len(header)%4)
(dst/'intake.rooms').write_bytes(gzip.compress(struct.pack('<I',len(header))+header+buf,6,mtime=0))
print('Entry sections',len(records),'vertices',sum(row[3] for row in records))
