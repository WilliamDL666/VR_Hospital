// Local, fictional game props. Dimensions below are visual proportions in model space.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as M from './model.mjs'
import * as T from './three.mjs'
import {vertexList} from './batch.mjs'
const ivory=0xecf4f6, steel=0x9aaebb, satin=0xc7d5dd, charcoal=0x213443, rubber=0x101e29, green=0x138688, cyan=0x46cbc0, amber=0xf2ae45, dark=0x485967
const out=new Map()
const pi=Math.PI
function mesh(g,geo,c){
 const m=new T.Mesh(geo,M.mat(c));g.add(m);return m
}
function band(g,x1,x2,r,c,segments=40){
 let d=x2-x1,a=Math.min(d*.24,1.2,r*.24)
 lathe(g,[[x1,.001],[x1,r-a],[x1+a,r],[x2-a,r],[x2,r-a],[x2,.001]],c,segments)
}
function lathe(g,profile,c,segments=40){
 let a=mesh(g,new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),segments),c)
 a.rotation.z=-pi*.5
 return a
}
function part(name,fn){
 let g=new T.Group();g.scale.setScalar(.001)
 fn(g);g.updateMatrixWorld(true);out.set(name,g)
}
function b(g,x,y,z,w,h,d,c,r=0){return M.box(g,[x,y,z],[w,h,d],c,r)}
function ribs(g,x,r,w,h,d,count,c){
 for(let i=0;i<count;i++){
   const t=2*pi*i/count
   b(g,x,Math.cos(t)*r,Math.sin(t)*r,w,h,d,c).rotation.x=t
 }
}
function knurl(g,x,len,r,c){
 band(g,x-len*.5,x+len*.5,r,c)
 ribs(g,x,r,len*.81,1.4,2.2,28,dark)
}
function scale(g,x,r,n){
 for(let j=0;j<n;j++)b(g,x+j*7,0,r,.9,j%5?2.4:6.4,.37,dark)
}
function hollow(g,a,b,r,inner,c){
 lathe(g,[[a,inner],[a,r-1],[a+1,r],[b-1,r],[b,r-1],[b,inner],[a,inner]],c)
}
part('fitTube',g=>{
 hollow(g,-132,59,11,8.8,steel)
 hollow(g,-135,-128,12,8.8,satin)
 scale(g,-118,11,21)
 for(let i=0;i<3;i++)hollow(g,-119+i*7,-116+i*7,11.5,9,green)
 lathe(g,[[31,9],[31,12],[39,16],[42,21],[55,25],[66,25],[67,24],[69,9]],dark)
 hollow(g,50,58,26,9,cyan)
 hollow(g,63,68,29,10,steel)
 hollow(g,69,108,31,10,ivory)
 for(let i of [-1,1]){
   b(g,83,i*30,0,32,16,42,ivory,5)
   b(g,85,i*39,0,20,4,25,green,1.9)
   for(let k=-1;k<=1;k++)b(g,85+k*5,i*41,0,1.3,1,18,cyan)
 }
 hollow(g,106,111,31,10,dark)
 hollow(g,111,119,32,10,green)
 hollow(g,119,120,27,11,rubber)
 hollow(g,120,124,25,12,satin)
 b(g,78,4,31,9,7,2,cyan,1)
})
part('fitSeal',g=>{
 hollow(g,-36,-26,28,19,dark)
 hollow(g,-30,-23,34,19,green)
 hollow(g,-24,18,39,18,ivory)
 hollow(g,-10,-8,39.6,18,steel)
 hollow(g,14,21,41,18,dark)
 hollow(g,21,29,40,17,green)
 hollow(g,29,34,39,16,rubber)
 hollow(g,34,36,31,13,steel)
 hollow(g,36,37,26,10,charcoal)
 hollow(g,37,38,16,9,rubber)
 ribs(g,25,40,5,2,3.4,32,cyan)
 for(let s of [-1,1]){
   b(g,-3,s*38,0,28,14,35,ivory,4)
   b(g,-3,s*46,0,20,3,24,green,1)
 }
 let port=M.group(g,[1,0,35]);port.rotation.y=-1.22
 band(port,-8,12,12,satin)
 knurl(port,13,8,11,charcoal)
 band(port,17,28,7,green)
 hollow(port,26,31,8,5,steel)
})
part('fitCore',g=>{
 lathe(g,[[-136,.2],[-133,3],[-126,6],[-118,7.5],[-106,7.5],[-105,7]],ivory)
 band(g,-106,61,6.8,satin)
 band(g,-105,-102,7,green)
 band(g,38,53,10,charcoal);band(g,51,58,16,steel)
 lathe(g,[[54,1],[54,18],[57,20],[61,21],[64,25],[73,26],[94,25],[112,21],[119,16],[124,9],[125,.2]],ivory)
 knurl(g,65,9,26,green)
 for(let s of [-1,1])b(g,89,s*22,0,34,8,30,dark,3.9)
 for(let i=0;i<4;i++)b(g,78+i*6,0,25,2,18,2,steel,1)
 band(g,117,119,17,green)
})
part('fitScope',g=>{
 band(g,-152,56,7,satin,32);scale(g,-140,7,23)
 for(let i of [-150,-139,28,36])band(g,i,i+2,7.25,charcoal)
 let eye=M.group(g,[-151,0,0]);eye.rotation.y=pi/7
 band(eye,-4,1,7.4,dark);band(eye,-4.7,-4,5,cyan)
 lathe(g,[[40,6.9],[43,11],[47,12],[49,16],[64,19],[73,19]],steel)
 knurl(g,53,7,18,dark);band(g,72,79,22,amber)
 b(g,102,0,0,54,51,41,ivory,9)
 b(g,112,0,0,3,52,42,dark,1)
 b(g,116,0,0,3,52,42,green,1)
 b(g,94,0,21,25,16,2,charcoal,1)
 for(let i=0;i<3;i++)b(g,87+6*i,0,22.2,2,8,.7,i===0?cyan:steel)
 band(g,128,141,14,dark);band(g,138,143,15,steel)
 hollow(g,143,149,13,8,green)
 let side=M.group(g,[90,20,0]);side.rotation.z=1.49
 band(side,0,14,10,satin);knurl(side,15,8,11,green);band(side,18,25,7,dark)
})
part('fitCover',g=>{
 lathe(g,[[-37,.01],[-36,6],[-30,11],[-24,13],[14,17],[21,18.8],[23,17],[23,13],[18,12],[-25,8],[-27,.1]],green)
 hollow(g,22,29,20,13,charcoal)
 hollow(g,29,32,20,14,cyan)
 for(let j=0;j<4;j++)hollow(g,-7+j*6,-5+j*6,16+j*.7,13,cyan)
 for(let s of [-1,1])b(g,12,s*18,0,23,4,11,green,2)
})
part('fitBridge',g=>{
 hollow(g,-35,-23,36,17,dark);hollow(g,-28,-15,41,17,steel)
 hollow(g,-15,1,46,16,ivory);hollow(g,-2,5,47,16,charcoal)
 hollow(g,5,11,44,16,green);hollow(g,11,16,37,16,satin)
 hollow(g,16,19,29,16,dark)
 ribs(g,1,46,4,2,5,24,steel)
 for(let s of [-1,1])b(g,-9,s*45,0,14,10,25,green,2.8)
})
// Same vertex format as ward.bytes, one draw per independent object.
const chunks=[]
function int(n){const b=Buffer.alloc(4);b.writeInt32LE(n);chunks.push(b)}
int(0);int(out.size)
for(const [key,g] of out){
 const records=[],indices=[]
 let offset=0
 g.traverse(o=>{
  if(!o.isMesh)return
  const {vertices,index}=vertexList(o.geometry),a=o.geometry.attributes
  const norm=new T.Matrix3().getNormalMatrix(o.matrixWorld)
  const color=o.material.color.getHex()
  const buffer=Buffer.alloc(vertices.length*36)
  let k=0
  for(let i of vertices){
   const pt=new T.Vector3().fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld)
   const n=new T.Vector3().fromBufferAttribute(a.normal,i).applyMatrix3(norm).normalize()
   for(let v of [pt.x,pt.y,-pt.z,n.x,n.y,-n.z,0,0]){if(!Number.isFinite(v))throw Error(key);buffer.writeFloatLE(v,k);k+=4}
   buffer.writeUInt32LE(color,k);k+=4
  }
  for(let t=0;t<index.length;t+=3)indices.push(offset+index[t],offset+index[t+2],offset+index[t+1])
  offset+=vertices.length;records.push(buffer)
 })
 int(key.length);chunks.push(Buffer.from(key));int(1);int(-1);int(0);int(offset);chunks.push(...records)
 int(indices.length);chunks.push(Buffer.from(new Int32Array(indices).buffer))
 console.log(key,offset,indices.length/3)
}
fs.writeFileSync(fileURLToPath(new URL('../Assets/Resources/installation.bytes',import.meta.url)),Buffer.concat(chunks))
