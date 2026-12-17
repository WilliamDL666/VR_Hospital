// UV of a Three plane goes from bottom-left, as in the Unity mesh.
// Draw signs to a shared page, including a solid gutter to preserve colour at lower mips.
export function signAtlas(createCanvas, bank) {
  const dim=2048,h=72,pad=6,icons=new Map()
  let image=null,x=0,y=0,index,height=dim
  return function region(map) {
    if(icons.has(map.uuid))return icons.get(map.uuid)
    const sw=map.image.width,sh=map.image.height,w=Math.ceil(sw*h/sh)
    if(w+2*pad>dim)throw new Error('Sign width exceeds atlas size')
    if(x+w+2*pad>dim){x=0;y+=h+2*pad}
    if(!image || y+h+2*pad>height){
      if(image)height=1024
      image=createCanvas(dim,height)
      x=y=0
      const page=image
      index=bank.length
      bank.push(()=>page.toBuffer('image/png'))
    }
    const ctx=image.getContext('2d')
    ctx.imageSmoothingEnabled=true
    ctx.imageSmoothingQuality='high'
    ctx.fillStyle=map.userData.plateBg
    ctx.fillRect(x,y,w+2*pad,h+2*pad)
    ctx.drawImage(map.image,x+pad,y+pad,w,h)
    const loc={index,x:(x+pad)/dim,y:1-(y+pad+h)/height,w:w/dim,h:h/height}
    x+=w+2*pad
    icons.set(map.uuid,loc)
    return loc
  }
}
// RoundedBoxGeometry duplicates every triangle corner. Weld only vertices whose
// position, normal and texture coordinate match. Keep hard edges and UV boundaries.
const indexed=new WeakMap()
export function vertexList(g) {
  if(indexed.has(g))return indexed.get(g)
  const a=g.attributes,count=a.position.count
  let vertices=[],index
  if(g.index) {
    index=g.index.array
    vertices=Array.from({length:count},(_,i)=>i)
  }else{
    const ids=new Map()
    index=new Uint32Array(count)
    for(let i=0;i<count;i++){
      const k=[a.position.getX(i),a.position.getY(i),a.position.getZ(i),
               a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i),a.uv.getX(i),a.uv.getY(i)].join(',')
      if(!ids.has(k)){ids.set(k,vertices.length);vertices.push(i)}
      index[i]=ids.get(k)
    }
  }
  const mesh={vertices,index}
  indexed.set(g,mesh)
  return mesh
}
