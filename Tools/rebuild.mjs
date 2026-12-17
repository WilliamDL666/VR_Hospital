import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
const here=path.dirname(fileURLToPath(import.meta.url))
import {surfaceImages} from './surfaces.mjs'
import {signAtlas,vertexList} from './batch.mjs'
const dst=path.resolve(here,'../Assets/Resources')
process.env.DISABLE_SYSTEM_FONTS_LOAD = '1'
const {createCanvas,GlobalFonts}=createRequire(import.meta.url)(process.argv[2]||'@napi-rs/canvas')
if(!GlobalFonts.registerFromPath(path.join(dst,'LabCJK.ttf'),'LabCJK'))throw Error('Missing or unreadable Resources/LabCJK.ttf')
const custom=surfaceImages(createCanvas)
globalThis.document={createElement:()=>createCanvas(256,128)}
const bank=JSON.parse(fs.readFileSync(path.join(dst,'course.json'),'utf8'))
const T=await import('./three.mjs'), M=await import('./model.mjs'), P=await import('./prep.mjs'), A=await import('./theatre.mjs'), B=await import('./supplies.mjs');
const {model}=await import('./catalogue.mjs');
const bitmaps=[], unique=new Map();
const region=signAtlas(createCanvas,bitmaps)
function tex(map){
 if(!map)return -1;
 let key=map.file||map.userData.repeatKey||map.uuid;
 if(!unique.has(key)){const bytes=map.file?custom[map.file]:map.image.toBuffer('image/png');unique.set(key,bitmaps.length);bitmaps.push(bytes)}
 return unique.get(key);
}
const shapes=new Map();
function save(key,root){
 root.updateMatrixWorld(true);
 const norm=new T.Matrix3(),pt=new T.Vector3(),n=new T.Vector3(),vc=new T.Color();
 root.traverseVisible(o=>{
  if(!o.isMesh)return;
  let owner=key;
  for(let q=o;q;q=q.parent)if(q.userData.split){owner=q.userData.split;break}
  if(!shapes.has(owner))shapes.set(owner,new Map());
  const chunks=shapes.get(owner), a=o.geometry.attributes, mat=o.material;
  const rect=mat.map?.userData?.plateBg?region(mat.map):null, tx=rect?rect.index:tex(mat.map);
  const code=tx+'_'+(mat.transparent?1:0);
  if(!chunks.has(code))chunks.set(code,{tx,alpha:mat.transparent?1:0,v:[],idx:[]});
  const batch=chunks.get(code), base=batch.v.length/9;
  // Vertex colours are transferred in sRGB. The game shader uses a separate channel for luminous surfaces.
  const color=mat.color.getHex(), lit=mat.isMeshBasicMaterial||mat.emissive?.getHex()>0x606060;
  norm.getNormalMatrix(o.matrixWorld);
  const uv=mat.map?.repeat;
  const {vertices,index:ind}=vertexList(o.geometry);
  for(const i of vertices){
   pt.fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld);
   n.fromBufferAttribute(a.normal,i).applyMatrix3(norm).normalize();
   const u=a.uv.getX(i)*(uv?.x||1),v=a.uv.getY(i)*(uv?.y||1);
   batch.v.push(pt.x,pt.y,-pt.z,n.x,n.y,-n.z,rect?rect.x+rect.w*u:u,rect?rect.y+rect.h*v:v,(a.color?vc.fromBufferAttribute(a.color,i).getHex():color)+(lit?0x1000000:0));
  }
  for(let i=0;i<ind.length;i+=3)batch.idx.push(base+ind[i],base+ind[i+2],base+ind[i+1]);
 });
}
function shape(name,fn){const root=new T.Group();fn(root);save(name,root)}
function context(root,room,role='S',task={}){
 const callbacks=[];const s={role,prep:1,task,counts:{},world:{drapes:0,docked:[],mounted:{}}};
 return {root,s,local:{trip:{room,hall:false},walking:true},animate:f=>callbacks.push(f),tick:()=>callbacks.forEach(f=>f(0,1)),point:()=>({}),pick(){},transition:0};
}

import {shellRoom} from './rooms.mjs'
import {parcels} from './parcels.mjs'
import {instruments} from './instruments.mjs'
shape('base',p=>shellRoom(p,10,10,1.35));
shape('sterile',p=>shellRoom(p,10,10,1.35,true));
shape('intakeShell',p=>shellRoom(p,7.327,9.772,.794))
shape('changeShell',p=>shellRoom(p,7.168,7.172,0))
P.preparation(shape,M)
parcels(M,shape)
instruments(M,shape)
shape('stock',p=>{const c=context(p,'stock','S',{kind:'cart',items:bank.questions[0].items});B.supplyRoom(c,c.s);c.tick()});
// The simulator places the imaging tower and surgeon console at run time.
shape('wards',p=>{const c=context(p,'wards','C',{kind:'wire'});A.theatreWalls(c);c.tick()});
for(const i of [-1,4])shape('bed'+i,p=>{
 const c=context(p,'wards','C',{kind:i===4?'motion':'pose',m:i===4?'C02':'C01'});
 if(i>=0)c.local.choice=[i];
 A.patient(c);c.tick();
 if(i===-1){
    const body=c.personRig.body
    body.userData.split="posture"
    c.personRig.legs.forEach(({hip,knee},k)=>{hip.userData.split="thigh"+k;knee.userData.split="shin"+k})
 }
});
shape('robot',p=>{
 const c=context(p,'wards','C',{kind:'motion'});A.robot(c);c.tick();c.arms.forEach(({large,small})=>{large.rotation.set(0,0,0);small.rotation.set(0,0,0)});
 c.arms.forEach(({large,small},i)=>{large.userData.split='arm'+i;small.userData.split='fore'+i});
});
shape('bodyCart',p=>M.cart(p,[0,0,0]));
shape('tray',p=>M.cart(p,[0.26,0,-0.28]));
for(let i=1;i<=8;i++)shape('tool'+i,p=>B.tool(p,[0,0,0],i,1));
shape('supply',p=>{const c=context(p,'wards','C',{kind:'cart',items:bank.questions.find(q=>q.id==='C01-02').items});B.stockroom(c)});
for(const item of bank.questions.filter(q=>q.kind==='cart').flatMap(q=>q.items))shape(item.id,p=>model(p,item.id));
for(const [name,labels] of [['armPanel',['大 臂','小 臂','待 机']],['videoPanel',['白平衡','定 位','待 机']]]){
 shape(name,p=>{
  M.box(p,[0,0,-.022],[1.238,.478,.152],0x9dbcc7,.044)
  M.box(p,[0,0,.018],[1.201,.446,.144],M.navy,.031)
  M.box(p,[0,0,.088],[1.173,.418,.018],0x163041,.009)
  for(const s of [-1,1]){
    M.box(p,[s*.529,.011,.102],[.012,.296,.009],0x407a8e)
    for(let j of [-1,1])M.tube(p,[s*.557,j*.184,.092],[s*.557,j*.184,.104],.012,M.metal)
  }
  for(let j=0;j<3;j++){
    M.plate(p,[(j-1)*.36,.152,.101],[.266,.069],labels[j],'#163041','#e5f6ff')
    M.box(p,[(j-1)*.36,-.162,.102],[.28,.009,.011],[0x33d6d9,0xf6bb54,0x64cc9b][j])
  }
  M.box(p,[0,-.494,0],[.233,.712,.225],0xafc2cd,.033)
  for(let j=0;j<12;j++)M.box(p,[0,-.304-j*.029,.116],[.176,.008,.015],M.metal,.003)
  M.box(p,[0,-1.154,0],[.7,.127,.47],M.navy,.06)
  M.box(p,[0,-.956,0],[.282,.357,.231],M.white,.041)
  M.wheels(M.group(p,[0,-1.26,0]),.273,.19)
 })
}
shape('gripBar',p=>{
 M.tube(p,[-.42,0,0],[.42,0,0],.025,M.metal)
 for(let s of [-1,1]){
   M.tube(p,[s*.151,0,0],[s*.345,0,0],.037,0x19535b)
   for(let j=0;j<9;j++)M.tube(p,[s*(.161+j*.021),0,0],[s*(.165+j*.021),0,0],.0385,0x397f82)
   M.tube(p,[s*.347,0,0],[s*.366,0,0],.039,M.mint)
   M.curve(p,[[s*.409,0,0],[s*.442,0,-.029],[s*.444,-.04,-.16],[s*.28,-.035,-.304]],.024,M.metal)
   M.box(p,[s*.26,-.04,-.315],[.21,.094,.063],M.pale,.02)
 }
 M.box(p,[0,0,0],[.253,.097,.086],M.white,.017)
 M.plate(p,[0,0,.045],[.23,.064],'平台车   /   01','#154a55')
})
shape('folded',p=>{
 for(let i=0;i<3;i++){
   M.box(p,[0,.018*i,0],[.285-i*.009,.022,.204],i==2?0x359aa1:0x268b94,.01)
   M.tube(p,[-.125,.018*i,.094],[.125,.018*i,.094],.01,0x68c7c3)
 }
 for(let s of [-1,1])M.tube(p,[s*.076,.048,.08],[0,.048,0],.006,0xb6e6e4)
 M.box(p,[.081,.051,-.052],[.046,.008,.062],M.white,.004)
})
shape('miniPack',p=>{
 M.box(p,[0,0,0],[.242,.032,.156],0xd2eaf0,.008)
 M.box(p,[0,.013,0],[.244,.015,.157],0x339ba9,.006)
 M.box(p,[0,.021,0],[.163,.003,.104],M.white,.001)
 M.box(p,[0,.003,.079],[.124,.017,.003],M.white)
 for(let k=0;k<12;k++)M.box(p,[-.039+.007*k,.004,.081],[.002+k%3*.001,.012,.001],M.navy)
})
shape('coupler',p=>{
 const g=M.group(p)
 M.box(g,[0,.008,.019],[.18,.158,.065],M.white,.025)
 M.box(g,[0,.013,.049],[.152,.123,.038],M.navy,.021)
 for(const [r,z,c] of [[.057,.07,M.metal],[.049,.079,0x356473],[.04,.084,M.mint],[.032,.089,M.navy]])M.tube(g,[0,.014,z-.012],[0,.014,z],r,c)
 for(let s of [-1,1]){
   M.box(g,[s*.093,.009,.031],[.023,.081,.043],M.blue,.006)
   for(let t of [-1,1])M.tube(g,[s*.062,.01+t*.046,.067],[s*.062,.01+t*.046,.072],.004,M.white)
 }
})
shape('drape',p=>{
 M.shell(p,[[-.48,.124,.126],[-.455,.126,.13],[-.426,.114,.122],[-.391,.128,.127],[-.36,.127,.139],[-.308,.118,.13],[-.263,.112,.127],[-.232,.128,.146],[-.208,.129,.136],[-.161,.119,.137],[-.112,.124,.149]],0x9eccd8,.125,36)
 for(let h of [-.45,-.14])M.shell(p,[[h,.133,.151],[h+.021,.135,.151]],0x489aad,.065)
})
import {arrange} from './plan.mjs'
const plan=arrange(M,shape)
for(const item of plan.parts)if(!shapes.has(item.key))throw new Error('missing '+item.key)
if(!process.argv.includes('--ward-only'))fs.writeFileSync(path.join(dst,'floorplan.json'),JSON.stringify(plan))
const buffers=[];
function num(k){let b=Buffer.alloc(4);b.writeInt32LE(k);buffers.push(b)}
function bytes(b){num(b.length);buffers.push(b)}
num(bitmaps.length);bitmaps.forEach(entry=>bytes(typeof entry==='function'?entry():entry));num(shapes.size);
for(const [key,batches] of shapes){
 bytes(Buffer.from(key));num(batches.size);
 for(const {tx,alpha,v,idx} of batches.values()){
   num(tx);num(alpha);num(v.length/9);const data=Buffer.alloc(v.length*4);
   v.forEach((a,i)=>{if(!Number.isFinite(a))throw new Error(key);if(i%9===8)data.writeUInt32LE(a,i*4);else data.writeFloatLE(a,i*4);});
   buffers.push(data);num(idx.length);buffers.push(Buffer.from(new Int32Array(idx).buffer));
 }
}
const result=Buffer.concat(buffers);
fs.writeFileSync(path.join(dst,'ward.bytes'),result);
console.log([...shapes.keys()].join(' '),bitmaps.length,result.length);

