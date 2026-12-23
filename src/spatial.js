// Metric local frame. Both furnished spaces have their own origin, Y is up. North is -Z.
const $$=s=>document.querySelector(s),PI=Math.PI,tau=PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(x,y,k)=>x+(y-x)*k
const sm=v=>.5-.5*Math.cos(PI*clamp(v)),rad=deg=>deg*PI/180,arrV=a=>Array.isArray(a)?V(...a):a.clone()
const materialColor=(c,glow=0)=>{const m=mat(c,.4,.08);if(glow){m.emissive.setHex(c);m.emissiveIntensity=glow}return m}
const isXR=()=>renderer.xr.isPresenting
const supplyRoom=group(scene),filmRoom=group(scene),bg=group(scene),inspect=group(bg,0,1.32,0),hand=group(camera)
supplyRoom.name='无菌物品间';filmRoom.name='手术间 · 11240 × 10140';bg.name='器械观察区'
const surfaces={},maps={},stockModels={},refPhotos={}
function progress(text){$('load').textContent=text}
progress('正在安装手术间设备…')
await Promise.all(Object.entries(window.localSurfaces).map(async ([key,v])=>{
 const img=new Image();img.src=v;await img.decode();refPhotos[key]=img
 if(key.startsWith('map')){
  const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;tex.needsUpdate=true;maps[key]=tex
 }
}))
await Promise.all(Object.entries(window.localModels).map(async ([key,v])=>{
 const obj=await load22(v);obj.name=key;stockModels[key]=obj
 obj.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,n=m.name||''
  if(/steel|inox|steel edge|metal|chrome|不锈钢|金属|Hairline/i.test(n)){
   m.metalness=.79;m.roughness=.38
   if(o.geometry.attributes.uv&&!m.normalMap){m.bumpMap=maps.map003;m.bumpScale=.000082}
  }
  if(/woven|fabric|sheet|cap |textile|nonwoven|布面/i.test(n)){m.roughness=.89;m.metalness=0;if(o.geometry.attributes.uv){m.bumpMap=maps.map016;m.bumpScale=.00024}}
  if(/film|透明/i.test(n)){m.transparent=true;m.depthWrite=false;m.side=T.DoubleSide;o.castShadow=false;o.renderOrder=4}
  if(/indicator/i.test(n)){m.emissive.setHex(0x0bada2);m.emissiveIntensity=.8}
 })
 if(!/Glove|Nurse|Doctor|Body|Manikin/i.test(key))fuse(obj)
}))
window.localModels=null;window.localSurfaces=null
function model(parent,key,x=0,y=0,z=0,angle=0,size=1){
 const o=add(parent,stockModels[key].clone(true),x,y,z);o.rotation.y=angle;o.scale.setScalar(size);return o
}
function bounds(o){o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true)}
const midpoint=o=>bounds(o).getCenter(V()),world=(o,x=0,y=0,z=0)=>o.localToWorld(V(x,y,z))
function localPoint(o,v){return o.worldToLocal(arrV(v))}
function normalizeItem(proto,x,y,z,uniform=true){
 let a=new T.Group(),b=proto.clone(),bnd=bounds(b),ctr=bnd.getCenter(V()),dim=bnd.getSize(V());b.position.sub(V(ctr.x,bnd.min.y,ctr.z))
 let scale=V(x/(dim.x||1),y/(dim.y||1),z/(dim.z||1));if(uniform)scale.setScalar(Math.min(...scale.toArray()))
 let h=group(a);h.scale.copy(scale);h.add(b);a.userData.size=dim.multiply(scale).toArray();return a
}
const lockMat=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide})
function zone(p,n,w,h,d,x=0,y=0,z=0){let ob=box(p,w,h,d,x,y,z,lockMat);ob.name=n;ob.castShadow=ob.receiveShadow=false;return ob}
function soft(p,x,y,z,rx,ry,rz,m){const ob=add(p,new T.Mesh(new T.SphereGeometry(1,32,22),m),x,y,z);ob.scale.set(rx,ry,rz);ob.castShadow=ob.receiveShadow=true;return ob}
function printed(p,w,h,x,y,z,draw,wpx=750){
 const texture=tex(wpx,Math.ceil(wpx*h/w),draw),m=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false,transparent:true,depthWrite:false})
 const obj=add(p,new T.Mesh(new T.PlaneGeometry(w,h),m),x,y,z)
 obj.userData.ink=true;obj.renderOrder=7;return obj
}
function updatePrint(mesh,fn){const t=mesh.material.map,c=t.image;fn(c.getContext('2d'),c.width,c.height);t.needsUpdate=true}
function lettersAt(g,text,x,y,size,color='white',align='center',width=2000,wt=600){
 g.textBaseline='middle';g.textAlign=align;g.fillStyle=color;g.font=wt+' '+size+'px "Microsoft YaHei UI","Microsoft YaHei",Arial,sans-serif';g.fillText(text,x,y,width)
}
function vignette(p,w,h,x,y,z,ma,angle=0){let m=add(p,new T.Mesh(new T.PlaneGeometry(w,h),ma),x,y,z);m.rotation.x=angle;return m}
function ribbon(p,x,y,z,w,h,a,txt,color='#185e6b'){let b=sign(p,w,h,x,y,z,txt,color,Math.min(720*h/w*.68,674/txt.length));b.rotation.x=a;return b}
const brushed=chrome.clone();brushed.bumpMap=maps.map003;brushed.bumpScale=.00016;brushed.color.set(0xcbd3d6);brushed.roughness=.36
const softShield=mat(0xecebe7,.43,.025)
const throwMat=mat(0x254451,.51,.12)
cloth.bumpMap=maps.map016;cloth.bumpScale=.00023;cloth.color.setHex(0x297b86)
renderer.toneMappingExposure=.978;scene.environmentIntensity=.515;key.intensity=1.48;key.shadow.radius=3;key.shadow.normalBias=.001
camera.near=.0025;camera.updateProjectionMatrix()
const gridTex=tex(1024,768,(c,w,h)=>{let g=c.createRadialGradient(440,368,25,458,365,560);g.addColorStop(0,'#43606a');g.addColorStop(1,'#142f3b');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#cce5fa25';for(let x=0;x<w;x+=28)for(let y=0;y<h;y+=28)c.fillRect(x,y,1.2,1.2)})
add(bg,new T.Mesh(new T.PlaneGeometry(10,7.5),new T.MeshBasicMaterial({map:gridTex,toneMapped:false})),0,1.33,-.54)
box(bg,30,25,.05,0,0,-.6,flat(0x123445))
// Double the usable envelope while keeping the authored bed, robot and all handheld assets at 1:1.
const orSpace=Object.freeze({x:5.62,z:5.07})
const travelBlocks={supply:[],or:[]}
function barrier(o,w,l,margin=.09){let g=o;while(g.parent&&g.parent!==scene)g=g.parent
 const p=world(o),dir=o.getWorldDirection(V()),sw=Math.abs(dir.x)>.62
 travelBlocks[g===supplyRoom?'supply':'or'].push({o,w:sw?l:w,l:sw?w:l,p,margin})
}
function fixedSign(p,x,y,z,t,w=1.04,h=.16){
 box(p,w,.002+h,.029,x,y,z,brushed,.009)
 return printed(p,w-.01,h-.01,x,y,z+.016,(g,a,b)=>{g.fillStyle='#096375';g.fillRect(0,0,a,b);lettersAt(g,t,a/2,b/2,b*.59,'#efffff','center',a*.91)})
}
function makeShell(parent,w,d,ward,plain=false){
 const shell=group(parent);shell.name=ward?'手术间围护与吊顶':'无菌物品间围护与吊顶'
 const floorM=mat(0xffffff,.58,0)
 const texPVC=maps.map001.clone();texPVC.repeat.set(w/.78,d/.78);texPVC.needsUpdate=true
 floorM.map=texPVC;floorM.bumpMap=texPVC;floorM.bumpScale=.000072
 floorM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
  // Two rotated samples hide the tile; chips stay a fine tonal grain instead of coloured confetti.
  float g1=dot(texture2D(map,vMapUv).rgb,vec3(.3,.59,.11)),g2=dot(texture2D(map,mat2(.8,-.6,.6,.8)*vMapUv*1.73+.37).rgb,vec3(.3,.59,.11));
  float grain=clamp((g1-.2)*1.15,-.1,.16)+clamp((g2-.2)*.8,-.08,.1);
  diffuseColor.rgb=vec3(.29,.415,.51)*(1.+grain*1.2);`)}
 box(shell,w+.14,.056,d+.16,0,-.028,0,floorM).name='一体式浅蓝斑点地胶'
 const ceiling=mat(0xe4e6e4,.79,0);ceiling.emissive.setHex(0xc0d1cf);ceiling.emissiveIntensity=.32
 const wall=mat(ward?0xdde5e2:0xe0e5e3,.86,0);wall.map=wallFinish
 const finish=mat(0x618793,.47,.05),seal=mat(0x526973,.37,.15)
 for(let i=0;i<4;i++){
  const side=group(shell),L=i%2?d:w,depth=i%2?w/2:d/2;side.rotation.y=i*PI/2
  box(side,L+.105,3.2,.094,0,1.59,-depth-.047,wall).name='整体无接缝墙面'
  const door=plain?null:!ward&&i===1?{width:1.4,c:1.02,title:'洁 净 走 廊'}:ward&&i===0?{width:1.48,c:.13,title:'手 术 间'}:ward&&i===3?{width:.98,c:3.65,title:'污 物 通 道'}:null
  const panels=door?[[-L*.5,door.c-door.width/2-.045],[door.c+door.width/2+.045,L*.5]]:[[-L*.5,L*.5]]
  for(const [l,r] of panels)if(r-l>.05){
   let len=r-l,x=(l+r)*.5
   box(side,len,.116,.026,x,.058,-depth+.013,finish)
   box(side,len,.011,.029,x,.114,-depth+.016,brushed)
   box(side,len,.128,.034,x,.936,-depth+.016,seal,.007)
   box(side,len,.099,.031,x,.936,-depth+.038,finish,.012)
   box(side,len,.009,.007,x,.959,-depth+.055,lightWall)
  }
  for(let j=-3;j<=3;j++)contact(side,j*L/7,.001,-depth+.055,L*.42,.72,.24)
  if(door){
   const g=group(side,door.c,0,-depth+.029),a=door.width
   g.name=door.title;box(g,a+.086,2.319,.052,0,1.149,0,brushed,.016)
   box(g,a,2.26,.062,0,1.133,.028,seal,.007)
   box(g,a-.019,2.249,.059,0,1.133,.043,mat(ward?0x69939b:0x78a7af,.48,.045),.011)
   box(g,a-.037,.264,.008,0,.149,.073,brushed,.003)
   box(g,a+.39,.105,.137,-.045,2.34,.018,brushed,.019)
   box(g,a+.31,.007,.008,-.045,2.308,.089,sealBlack)
   let hx=a*.399
   for(let s of [-1,1])axial(g,V(hx,1.04+s*.17,.07),V(hx,1.04+s*.17,.123),.015,brushed)
   axial(g,V(hx,.845,.123),V(hx,1.235,.123),.016,brushed)
   box(g,.232,.526,.015,-a*.188,1.57,.076,brushed,.007)
   box(g,.201,.49,.011,-a*.188,1.57,.083,mat(0x2d464e,.22,.27),.005)
   box(g,.187,.483,.012,-a*.188,1.57,.089,mat(0x668491,.19,.14),.006)
   fixedSign(g,0,2.566,.03,door.title,.981,.172)
   box(g,.084,.154,.04,-a*.5-.155,1.12,.016,softShield,.012)
   box(g,.058,.055,.012,-a*.5-.155,1.148,.04,signal,.005)
  }
  box(side,L+.08,.066,.068,0,3.148,-depth+.022,lightWall,.017)
 }
 box(shell,w+.08,.05,d+.09,0,3.212,0,ceiling)
 const slats=group(shell);slats.name='顶灯与送风区'
 const thin=mat(0xaebabc,.68,.12)
 for(let i=-Math.floor(w/2.28);i<=w/2.28;i++)box(slats,.006,.005,d,i*1.14,3.184,0,thin)
 for(let i=-Math.floor(d/2.19);i<=d/2.19;i++)box(slats,w,.005,.006,0,3.183,i*1.095,thin)
 const diffuser=flat(0xffffff)
 for(let i of [-1,1])for(let j of [-1,1])for(let k of (ward?[0,1,2,3]:[0,1])){
  const x=i*[1.71,2.849,3.99,1.71][k],z=j*[1.643,.548,2.738,3.832][k]
  box(slats,.923,.034,.642,x,3.17,z,brushed,.009)
  box(slats,.899,.009,.62,x,3.149,z,diffuser)
 }
 for(let x of [-2.851,2.851])for(let z of [-2.735,2.735]){
  box(slats,.703,.043,.56,x,3.164,z,lightWall,.01)
  box(slats,.634,.009,.493,x,3.14,z,throwMat)
  for(let k=0;k<16;k++)box(slats,.648,.019,.021,x,3.135,z-.226+k*.03,thin,.002)
 }
 if(ward){
  box(slats,2.357,.071,2.26,0,3.146,0,lightWall,.021)
  for(let i of [-1,1])for(let j of [-1,1])box(slats,1.08,.008,1.013,i*.55,3.108,j*.52,mat(0xbdcdcf,.6,.36))
 }
 // The key light sits above the ceiling. Ceiling parts must not throw slabs of shadow on the floor.
 shell.traverse(o=>{o.castShadow=false})
 return shell
}
const lightWall=mat(0xdbe4e3,.52,.16)
makeShell(supplyRoom,7.16,7.32,false);makeShell(filmRoom,orSpace.x*2,orSpace.z*2,true)
const gears=[],gHits=[],gShades=[],gearNames=['单极弯剪','马里兰双极钳','无创双极钳','大力抓钳','无创抓钳','黑钻微型钳','达芬奇电钩','持针器']
const table=steelTable(supplyRoom,1.702,.79,1.78,1.061,.93);table.rotation.y=-PI*.5
table.name='器械识别区'
for(let i=0;i<8;i++){
 const x=i%2?.535:-.335,z=(Math.floor(i/2)-1.5)*.217
 const g=add(table,buildGear(i,true),x,.931,z);gears.push(g)
 const hit=zone(table,'器械 '+(i+1),.847,.078,.198,x-.099,.964,z);gHits.push(hit)
 const sh=group(table,x,.931,z);gShades.push(sh);contact(sh,0,.001,0,.78,.072,.46);contact(sh,.255,.002,0,.238,.157,.57)
}
barrier(table,1.76,1.04)
