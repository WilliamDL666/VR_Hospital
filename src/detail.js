// Secondary indices are built offline. Original coordinates, normals, UVs and hit proxies stay unchanged.
function meshKey(g){
 const p=g?.attributes?.position
 if(!p||p.count<256||p.isInterleavedBufferAttribute||g.groups?.length>1||g.attributes.skinIndex)return ''
 const count=g.index?.count||p.count
 if(count<2592)return ''
 let hash=5381
 const q=p.array,l=q.length,ix=g.index?.array
 for(let i=0;i<23;i++){
  hash=Math.imul(hash^Math.round(q[Math.floor(i*(l-1)/22)]*1e6),0x45d9f3b)
  if(ix)hash=Math.imul(hash^ix[Math.floor(i*(ix.length-1)/22)],0x9e3779b1)
 }
 return [p.count,count,hash>>>0].map(n=>n.toString(36)).join('-')
}
const midCache=new WeakMap(),distanceList=new Set()
function configureDetail(node){
 if(!window.detailIndices)return
 node.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.material===lockMat||midCache.has(o.geometry)&&!midCache.get(o.geometry))return
  const g=o.geometry
  if(!midCache.has(g)){
   const id=meshKey(g),r=id&&window.detailIndices[id]
   if(!r){midCache.set(g,null);return}
   const u=unpackBase64(r)
   const mid=new T.BufferGeometry()
   for(const name of Object.keys(g.attributes))mid.setAttribute(name,g.attributes[name])
   if(!g.boundingSphere)g.computeBoundingSphere()
   mid.boundingSphere=g.boundingSphere;mid.boundingBox=g.boundingBox
   mid.setIndex(new T.BufferAttribute(g.attributes.position.count>65535?new Uint32Array(u.buffer):new Uint16Array(u.buffer),1))
   midCache.set(g,{hi:g,mid});midCache.set(mid,{hi:g,mid})
  }
  if(midCache.get(g))distanceList.add(o)
 })
}
const eyeLod=V(),workLod=V()
let frameLod=0
function distanceDetail(force=false){
 if(!distanceList.size||(!force&&isXR()&&++frameLod%4!==0))return
 camera.getWorldPosition(eyeLod)
 for(let o of distanceList){
  let root=o;while(root.parent&&root.visible)root=root.parent
  if(root!==scene){if(!root.parent&&root!==scene)distanceList.delete(o);continue}
  let info=midCache.get(o.geometry)
  if(!info){distanceList.delete(o);continue}
  const g=info.hi
  workLod.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld)
  const d=workLod.distanceTo(eyeLod),rad=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()
  const cut=(isXR()?.89:1.18)+Math.min(.85,rad*.69)
  const gate=cut*(o.geometry===g?1.06:.96)*(isXR()?1:clamp(46/viewFov,.67,1.8))
  o.geometry=d>gate?info.mid:info.hi
 }
}
