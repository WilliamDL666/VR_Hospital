"""Soft contact light for the existing stock9 shelves and trolley.
Run python Tools/StockLight12.py with NumPy after regenerating stock9.bytes.
Source vertices and original UV occlusion stay untouched. Layout and sample
distances correspond to the stockVisibility function in StockMetal9.shader.
"""
import numpy as np, struct
from pathlib import Path
base=Path(__file__).resolve().parents[1]/'Assets/Resources'
def models():
    with (base/'stock9.bytes').open('rb') as f:
        def number(): return struct.unpack('<i',f.read(4))[0]
        for i in range(number()): f.seek(number(),1)
        for i in range(number()):
            name=f.read(number()).decode()
            for j in range(number()):
                tx,alpha,count=number(),number(),number()
                raw=f.read(count*36)
                v=np.frombuffer(raw,dtype='<f4').reshape(-1,9)
                tri=np.frombuffer(f.read(number()*4),'<i4').reshape(-1,3)
                if j==0 and name in ['st9Room','st9Cart']:yield name,v[:,:3].copy(),tri

def rasterize(vertices,triangles,origin,pitch,depth):
    # Z-major, X advances fastest to match the Texture3D layout.
    bounds=np.array([192,160,depth])
    points=(vertices-np.array(origin,dtype=np.float32))/pitch
    mask=np.all((points>=0)&(points<bounds),axis=1)
    faces=triangles[np.all(mask[triangles],axis=1)]
    if not len(faces): raise ValueError('Missing stock mesh')
    out=np.zeros((depth,160,192),np.float32)
    # Dense triangular lattice. Group by the longest edge so the shelves
    # sample at the same pitch as buckles, cloth straps and the cart wheels.
    a,b,c=points[faces].transpose(1,0,2)
    lengths=np.sqrt(np.maximum.reduce([np.sum(t*t,axis=1) for t in (a-b,b-c,c-a)]))
    steps=np.ceil(lengths*1.68).astype(int).clip(min=1)
    for n in np.unique(steps):
        u,v=np.tril_indices(n+1)
        uv=np.array([1-u/n,(u-v)/n,v/n],np.float32).T
        bundle=faces[steps==n]
        batch=max(1,160000//len(u))
        for j in range(0,len(bundle),batch):
            xyz=(uv@points[bundle[j:j+batch]]).reshape(-1,3).astype(int)
            x,y,z=xyz.T
            out[z,y,x]=1
    # Separable finite-range blur. Mix short-range contact and shelf-scale
    # bounce without the directional bias of sampling one shadow map.
    def blur(sigma):
        a=out
        r=round(2.75*sigma)
        kernel=np.exp(-.5*(np.arange(-r,r+1,dtype=np.float32)/sigma)**2)
        kernel/=kernel.sum()
        for dim in range(3):
            b=a*kernel[r]
            src,dst=np.moveaxis(a,dim,0),np.moveaxis(b,dim,0)
            for off,w in enumerate(kernel[r+1:],1):
                dst[off:]+=src[:-off]*w
                dst[:-off]+=src[off:]*w
            a=b
        return a
    result=blur(1.38)*1.29+blur(3.35)*1.33
    print('stock light',origin,len(faces),int(out.sum()),flush=True)
    return (result*255+.5).clip(0,255).astype(np.uint8).tobytes()

if __name__=='__main__':
    source={name:(p,tri) for name,p,tri in models()}
    # Match RoomEnvironment12.SeatShelfProps, including colour bands.
    p,indices=source['st9Room']
    x,y,z=p.T
    distance=np.abs(np.abs(x)-3.82)
    bay=(distance<.86)&(z>2.63)&(z<3.099)
    shifts=np.zeros(len(p),np.float32)
    for base_y,gap in [(.926,.0085),(1.343,.0105),(1.773,.0115)]:
        inside=bay&(y>base_y+.022)&(y<base_y+.36)
        shifts[inside]=gap+.043*(distance[inside]<.159)
    if np.any(np.ptp(shifts[indices],axis=1)>0) or np.count_nonzero(shifts)!=43212:
        raise ValueError('Check revised cabinet geometry before lighting')
    p[:,1]-=shifts
    output=rasterize(*source['st9Cart'],(-.72,-.06,-.39),.0075,104)
    output+=rasterize(*source['st9Room'],(.368,-.25,2.3),.024,64)
    output+=rasterize(*source['st9Room'],(-4.8,-.22,1.25),.025,48)
    assert len(output)==192*160*216
    (base/'ShelfLight12.bytes').write_bytes(output)
