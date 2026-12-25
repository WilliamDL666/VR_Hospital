// Continuous admission ward. The original triangulated assets are in metre units.
const changingRoom=group(scene),entryLibrary={}
changingRoom.name='入区准备'
{
 const a=await unpack21(window.intakeRooms,Uint8Array),n=new Uint32Array(a.buffer)[0]
 const rows=JSON.parse(new TextDecoder().decode(a.subarray(4,4+n)))
 window.intakeRooms=null
 let offset=4+n
 for(const [section,atlas,alpha,nv,ni] of rows){
  const [name,finish]=section.split('@')
  const root=entryLibrary[name]??=new T.Group()
  const geometry=new T.BufferGeometry(),xyz=new Float32Array(nv*3),norm=new Float32Array(nv*3),uv=new Float32Array(nv*2),rgb=new Float32Array(nv*3)
  const v=new Float32Array(a.buffer,offset,nv*9),t=new Uint32Array(a.buffer,offset,nv*9),c=new T.Color()
  for(let i=0;i<nv;i++){
   const j=i*9,color=t[j+8]
   for(let k=0;k<3;k++){xyz[i*3+k]=v[j+k];norm[i*3+k]=v[j+k+3]}
   uv[i*2]=v[j+6];uv[i*2+1]=v[j+7]
   if(finish){
    // Box projection in metres gives every shelf a consistent grain.
    const x=v[j],y=v[j+1],z=v[j+2],nx=Math.abs(v[j+3]),ny=Math.abs(v[j+4])
    uv[i*2]=(nx>.65?z:x)*2.7;uv[i*2+1]=(ny>.65?z:y)*2.7
   }
   c.setHex(color&0xffffff).multiplyScalar(.39+.61*(color>>>24)/255).toArray(rgb,i*3)
  }
  offset+=nv*36
  geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
  geometry.setAttribute('normal',new T.BufferAttribute(norm,3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
  geometry.setIndex(new T.BufferAttribute(new Uint32Array(a.buffer,offset,ni),1));offset+=ni*4
  const m=atlas===1||alpha?new T.MeshBasicMaterial({toneMapped:false}):mat(0xffffff,.64,.035)
  m.vertexColors=true
  if(atlas>=0)m.map=maps['mapWard'+atlas]
  if(finish==='cloth'){m.roughness=.92;m.bumpMap=maps.map016;m.bumpScale=.00025;m.color.setHex(0xd0e3de)}
  if(finish==='rubber'){m.roughness=.56;m.metalness=0;m.color.setHex(0xa9fff3)}
  if(finish==='steel'){m.roughness=.37;m.metalness=.58;m.bumpMap=maps.map003;m.bumpScale=.000084}
  if(alpha){m.transparent=true;m.depthWrite=false}
  if(atlas===1||alpha)m.side=T.DoubleSide
  const o=new T.Mesh(geometry,m)
  o.receiveShadow=!alpha&&atlas!==1;o.castShadow=!alpha&&!/Shell|front|lockers/.test(name)
  root.add(o)
 }
}
function intakePart(name,parent=changingRoom,origin){
 const part=entryLibrary[name].clone(true)
 part.name=name
 if(!origin){parent.add(part);return part}
 const root=group(parent,...origin);part.position.copy(root.position).negate();root.add(part)
 return root
}
intakePart('intakeShell');intakePart('entry');intakePart('front')
// Finishes shared by the staff entrance and the two changing rooms.
const doorCoat=mat(0x6998a1,.48,.045),doorReveal=mat(0x2e505b,.45,.18)
const doorGlass=mat(0x446a79,.22,.24),doorJamb=mat(0xdce6e6,.49,.12)
// Staff entrance. The single leaf parks in the right wall, on the room
// side of the fixed readers. All dimensions and travel are in metres.
const staffGate={half:1.095,travel:2.15,z:3.082}
function makeStaffEntrance(){
 const base=group(changingRoom,0,0,staffGate.z),frame=group(base),leaf=group(base)
 base.name='手术部 · 工作人员入口'
 leaf.name='医用单扇右移门'
 const a=staffGate.half,H=2.408,halfDepth=.034,wx=-.435,wy=1.585
 const metal=mat(0xc4d0d3,.33,.67),edge=mat(0x96a8ad,.39,.52),seal=mat(0x24383c,.68,.025)
 const paint=mat(0x66aeb3,.395,.11)
 // Extrude the panel around an actual vision opening and fit concentric
 // stainless trims and glazing gaskets on both faces.
 function contour(Shape,x,y,w,h,r){
  const p=new Shape(),l=x-w/2,t=y+h/2,b=y-h/2,d=x+w/2
  p.moveTo(l+r,b);p.lineTo(d-r,b);p.absarc(d-r,b+r,r,-PI/2,0,false)
  p.lineTo(d,t-r);p.absarc(d-r,t-r,r,0,PI/2,false)
  p.lineTo(l+r,t);p.absarc(l+r,t-r,r,PI/2,PI,false)
  p.lineTo(l,b+r);p.absarc(l+r,b+r,r,PI,PI*1.5,false)
  p.closePath();return p
 }
 const aperture=(Shape,extra=0)=>contour(Shape,wx,wy,.528+2*extra,.617+2*extra,.065+extra)
 function plate(outline,cut,half,bevel,material,name){
  if(cut)outline.holes.push(cut)
  const geo=new T.ExtrudeGeometry(outline,{depth:2*(half-bevel),bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:8})
  geo.translate(0,0,bevel-half)
  const mesh=add(leaf,new T.Mesh(geo,material));mesh.name=name
  mesh.receiveShadow=mesh.castShadow=true
  return mesh
 }
 const body=plate(contour(T.Shape,0,1.22,a*2-.012,H-.012,.006),aperture(T.Path,.024),halfDepth,.005,paint,'烤漆门板')
 const uv=body.geometry.attributes.uv,xyz=body.geometry.attributes.position
 for(let i=0;i<xyz.count;i++)uv.setXY(i,.5+xyz.getX(i)/(2*a),xyz.getY(i)/H)
 // Soft falloff at the recessed frame, powder-coated face and window reveals.
 paint.map=tex(768,840,(g,w,h)=>{
  const wash=g.createLinearGradient(0,0,w*.36,h)
  for(const [t,c] of [[0,'#d6dfdf'],[.3,'#fcffff'],[.6,'#f5fafa'],[1,'#d4dcdc']])wash.addColorStop(t,c)
  g.fillStyle=wash;g.fillRect(0,0,w,h)
  const penumbra=g.createLinearGradient(0,0,w,0)
  for(const [t,c] of [[0,.29],[.012,.11],[.055,0],[.949,0],[.986,.08],[1,.29]])penumbra.addColorStop(t,'rgba(27,49,54,'+c+')')
  g.fillStyle=penumbra;g.fillRect(0,0,w,h)
  g.shadowColor='#152c3fa8';g.shadowBlur=6;g.shadowOffsetY=3;g.fillStyle='#b5c0c0'
  g.beginPath();g.roundRect((.5+(wx-.293)/(2*a))*w,(1-(wy+.338)/H)*h,.586*w/(2*a),.676*h/H,32);g.fill()
 })
 plate(aperture(T.Shape,.041),aperture(T.Path,.016),.038,.002,seal,'窗框密封边')
 plate(aperture(T.Shape,.036),aperture(T.Path,.009),.043,.003,metal,'圆角不锈钢窗框')
 plate(aperture(T.Shape,.011),aperture(T.Path),.037,.0015,seal,'内胶条')
 const glass=mat(0x6d9dad,.16,.23)
 glass.transparent=true;glass.opacity=.36;glass.depthWrite=false;glass.side=T.DoubleSide
 const pane=add(leaf,new T.Mesh(new T.ShapeGeometry(aperture(T.Shape,.003),10),glass))
 pane.name='观察窗玻璃';pane.renderOrder=2
 const gleam=printed(leaf,.528,.617,wx,wy,.002,(g,w,h)=>{
  g.beginPath();g.roundRect(0,0,w,h,.124*w);g.clip()
  const sheen=g.createLinearGradient(0,0,w*.32,h)
  for(const [t,c] of [[0,'#102f468c'],[.26,'#c6faff29'],[.3,'#ebffff60'],[.39,'#f5ffff3a'],[.395,'#e8ffff05'],[.73,'#3450690c'],[1,'#15405259']])sheen.addColorStop(t,c)
  g.fillStyle=sheen;g.fillRect(0,0,w,h)
  g.fillStyle='#f8ffff59';for(const y of [.78,.795])g.fillRect(0,h*y,w,2)
 },384)
 gleam.renderOrder=3
 // The jamb has two lips and an unobstructed channel behind the outer wall.
 for(const s of [-1,1]){
  const x=s*(a+.017)
  for(const f of [-1,1]){
   box(frame,.084,2.433,.099,x,1.216,f*.122,edge,.005)
   box(frame,.02,2.422,.025,x-s*.034,1.211,f*.067,seal,.003)
   box(frame,.071,2.434,.016,x,1.217,f*.177,metal,.005)
  }
 }
 box(frame,.026,2.427,.138,-a-.013,1.213,0,seal,.004)
 box(frame,2.28,.067,.287,0,2.451,0,seal,.007)
 box(frame,2.416,.121,.065,0,2.48,.19,metal,.011)
 box(frame,2.251,.008,.007,0,2.45,.222,doorReveal,.002)
 box(frame,.238,.043,.029,0,2.49,.231,sealBlack,.012)
 const lamp=new T.MeshBasicMaterial({color:0x8fe6f6})
 box(frame,.147,.009,.005,0,2.49,.247,lamp,.002)
 box(frame,2.185,.004,.276,0,.002,0,edge)
 for(const f of [1,-1]){
  const face=group(leaf);face.rotation.y=f<0?PI:0
  const x=-f*(a-.152)
  // Single kick plate and continuous impact rail. Brushing follows the rolling direction.
  box(face,2*a-.021,.312,.007,0,.18,.036,metal,.003)
  const kick=printed(face,2*a-.028,.305,0,.18,.040,(g,w,h)=>{
   const ref=g.createLinearGradient(0,0,w,0)
   for(const [t,v] of [[0,'#576770'],[.16,'#9eafb5'],[.42,'#cbd6d9'],[.73,'#96a5af'],[.94,'#becdd1'],[1,'#697780']])ref.addColorStop(t,v)
   g.fillStyle=ref;g.fillRect(0,0,w,h)
   for(let j=0;j<h;j++){g.fillStyle='rgba(250,255,255,'+(.037+.032*Math.sin(j*13.7))+')';g.fillRect(0,j,w,1)}
  },1024)
  kick.material.side=T.FrontSide
  box(face,2*a-.021,.011,.01,0,.338,.036,edge,.002)
  box(face,2*a-.017,.085,.011,0,.805,.037,edge,.004)
  box(face,2*a-.021,.067,.014,0,.806,.042,metal,.005)
  // A rounded return pull on the leading edge, with two circular mounting bosses.
  for(const y of [.964,1.325]){
   axial(face,V(x,y,.033),V(x,y,.04),.031,seal)
   axial(face,V(x,y,.039),V(x,y,.055),.03,metal,.023)
  }
  pipe(face,[[.964,.05],[.964,.083],[.973,.102],[.994,.112],[1.043,.112],[1.246,.112],[1.295,.112],[1.316,.102],[1.325,.083],[1.325,.05]].map(([y,z])=>V(x,y,z)),.0165,chrome,'弧形拉手')
  printed(face,.746,.179,.403*f,1.577,.035,(g,w,h)=>{
   g.fillStyle='#f2ffff'
   g.fillRect(.022*w,.411*h,.146*w,.18*h);g.fillRect(.0735*w,.198*h,.043*w,.611*h)
   g.fillRect(.208*w,.06*h,2,.88*h)
   lettersAt(g,'工作人员通道',.25*w,.325*h,.46*h,'#f6ffff','left',w*.73)
   lettersAt(g,'S T A F F   O N L Y',.25*w,.787*h,.206*h,'#e5ffff','left',w*.71,500)
  }).material.side=T.FrontSide
  printed(face,.262,.071,x+.216*f,1.137,.035,(g,w,h)=>{
   g.strokeStyle='#f1ffff';g.lineWidth=.094*h;g.lineJoin='round'
   g.beginPath();g.moveTo(.06*w,h*.5);g.lineTo(w*.92,h*.5);g.lineTo(w*.804,h*.19);g.moveTo(w*.92,h*.5);g.lineTo(w*.804,h*.81);g.stroke()
  },256).scale.x=f
 }
 fuse(leaf);fuse(frame)
 return {leaf,lamp}
}
const staffEntrance=makeStaffEntrance()
function lockerDoor(parent,width,height,side,title){
 const frame=group(parent)
 for(const s of [-1,1]){
  const post=s*(width/2+.024)
  box(frame,.07,height+.014,.132,post,height/2,-.036,brushed,.008)
  box(frame,.019,height,.026,post-s*.034,height/2,.017,doorReveal,.003)
  box(frame,.016,.335,.011,post,1.64,.033,signal,.004)
 }
 box(frame,width+.265,.135,.17,0,height+.055,-.007,brushed,.017)
 box(frame,width+.155,.008,.008,0,height+.027,.081,doorReveal,.003)
 box(frame,.184,.032,.048,0,height+.104,.081,sealBlack,.01)
 box(frame,.12,.004,.008,0,height+.098,.107,signal,.002)
 fixedSign(frame,0,height+.286,.028,title,1.054,.177)
 box(frame,.126,.206,.051,side*(width*.5+.196),1.117,.046,doorJamb,.015)
 box(frame,.077,.076,.023,side*(width*.5+.196),1.134,.075,signal,.009)
 const leaf=group(parent),a=width,b=height-.023
 leaf.name=title
 const shell=group(leaf)
 box(shell,a-.004,b,.066,0,height/2,0,doorReveal,.008)
 for(const f of [1,-1]){
  const face=group(shell);face.rotation.y=f<0?PI:0
  box(face,a-.014,b-.012,.03,0,height/2,.032,doorCoat,.009)
  box(face,a-.031,.258,.009,0,.164,.049,brushed,.004)
  const hx=-side*f*(a*.5-.115),gx=side*f*.207
  box(face,.246,.539,.018,gx,1.604,.052,brushed,.008)
  box(face,.218,.508,.018,gx,1.604,.058,doorReveal,.007)
  box(face,.197,.49,.01,gx,1.604,.065,doorGlass,.004)
  box(face,.183,.009,.002,gx,1.838,.071,lightWall,.001)
  for(const sign of [-1,1]){
   const y=1.031+sign*.145
   axial(face,V(hx,y,.045),V(hx,y,.058),.027,brushed)
   axial(face,V(hx,y,.056),V(hx,y,.119),.013,brushed)
  }
  axial(face,V(hx,.857,.119),V(hx,1.205,.119),.016,brushed)
  if(f>0)fixedSign(face,-side*.172,1.594,.057,title,.463,.128)
 }
 fuse(shell)
 return leaf
}
function intakeSide(side){
 const jamb=group(changingRoom,3.537*side,0,-2.987)
 jamb.rotation.y=-side*PI/2
 return lockerDoor(jamb,1.216,2.316,side,side<0?'男 更 衣 间':'女 更 衣 间')
}
const scanBeam=intakePart('scan')
const personalShoes=intakePart('homeShoes'),entryClogs=intakePart('pair',changingRoom,[-2.62,1.16,2.615])
const foldedUniforms=[intakePart('short',changingRoom,[-1.296,1.054,-1.676]),intakePart('long',changingRoom,[-.184,1.054,-1.676])]
personalShoes.visible=scanBeam.visible=false
for(let j=0;j<4;j++)fixedSign(changingRoom,-1.714+j*1.143,2.201,-3.432,'消毒衣　/　0'+(j+1),1.064,.138)
for(const x of [-1.296,-.184])fixedSign(changingRoom,x,.843,-1.445,x< -1?'消 毒 衣　/　A':'消 毒 衣　/　B',.912,.139)
// Match the replacement doors and the new carts with satin trim, sealed edges
// and controls at the original reachable height.
{
 const detail=group(changingRoom)
 detail.name='入区设备 · 端盖、压条与感应器'
 for(const side of [-1,1]){
  box(detail,.009,.55,.019,1.48+side*.178,1.307,3.392,brushed,.003)
  box(detail,.012,.536,.02,side*2.058,.484,-1.446,brushed,.003)
  box(detail,.035,.019,.47,-2.62+side*.888,1.433,2.619,brushed,.005)
 }
 box(detail,.175,.027,.016,1.48,1.584,3.404,sealBlack,.006)
 for(const x of [1.427,1.48,1.533]){
  axial(detail,V(x,1.584,3.411),V(x,1.584,3.416),.01,brushed)
  axial(detail,V(x,1.584,3.416),V(x,1.584,3.417),.007,x===1.48?doorGlass:signal)
 }
 box(detail,4.142,.015,.037,0,.938,-1.459,brushed,.005)
 box(detail,4.146,.009,.018,0,.91,-1.454,doorReveal,.003)
 box(detail,4.067,.071,.043,0,.054,-1.491,doorReveal,.005)
 for(let j=0;j<5;j++){
  const x=(j-2)*1.143
  box(detail,.029,2.155,.035,x,1.079,-3.375,brushed,.005)
  box(detail,.045,.081,.056,x,.042,-3.371,doorReveal,.008)
 }
 for(const x of [-3.499,-1.741]){
  box(detail,.03,1.328,.038,x,.778,2.372,brushed,.005)
  box(detail,.049,.073,.044,x,.093,2.372,doorReveal,.006)
 }
 fuse(detail)
 for(const [x,z,w,d] of [[0,-1.817,5.1,1.17],[0,-3.727,5.38,1.27],[-2.62,2.606,2.28,.91],[-.707,.441,7.32,1.01],[2.35,1.657,.87,3.66]])contact(changingRoom,x,.002,z,w,d,.55)
}
const issueDisplay=group(changingRoom,1.506,1.191,-1.825)
issueDisplay.rotation.y=-.235
printed(issueDisplay,.378,.146,0,0,0,(g,w,h)=>{
 g.fillStyle='#102b40';g.fillRect(0,0,w,h)
 lettersAt(g,'领取消毒衣',w/2,h*.32,h*.32,'#efffff','center',w*.94)
 lettersAt(g,'每人一套',w/2,h*.75,h*.27,'#79e8d6','center',w*.88)
})
crew(changingRoom,'Nurse',1.187,-2.58,0,.1)
const lockerWings=[],dressMaterials=[]
for(const side of [-1,1]){
 const wing=group(changingRoom,side*7.34,0,-2.987);wing.rotation.y=-side*PI/2
 const leaf=intakeSide(side)
 intakePart('changeShell',wing);intakePart('lockers',wing)
 // Continuous jamb and threshold between the two old standalone rooms.
 box(wing,1.23,.015,.29,0,.004,3.625,brushed)
 for(const s of [-1,1])box(wing,.045,2.324,.308,s*.614,1.158,3.623,brushed,.003)
 box(wing,1.261,.048,.31,0,2.312,3.624,brushed,.002)
 const mirror=crew(wing,'Nurse',-.28,-2.998,0,.24)
 mirror.name='穿戴检查'
 mirror.traverse(o=>{
  if(!o.isSkinnedMesh||!o.material?.isMaterial)return
  const uniform=o.material,plain=uniform.clone()
  plain.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(diffuseColor.b>diffuseColor.r*1.23||diffuseColor.g>diffuseColor.r*1.48)diffuseColor.rgb=vec3(.74,.81,.90)*dot(diffuseColor.rgb,vec3(.26,.72,.38));')
  }
  o.material=plain;dressMaterials.push({o,uniform})
 })
 lockerWings.push({side,wing,leaf})
 wing.visible=false
}
const changingActions=['走近门禁，左侧模拟刷卡或右侧模拟刷脸','穿过门禁向左转，到入口墙边的鞋架取拖鞋','对准矮柜上的绿色标识，将拖鞋放到洁净侧','将个人鞋放入矮柜的空格','换上拖鞋，跨过分区矮柜','到发放台领取消毒衣','带上消毒衣，打开更衣间的门','走进更衣间，到穿戴检查镜前换上消毒衣','更衣完成，选择角色']
function intakeTarget(name,x,y,z,r,reach,walkX,walkZ,index=0){
 return {name,p:V(x,y,z),r,reach,walk:V(walkX,1.52,walkZ),index}
}
const changeStations=[
 [intakeTarget('模拟刷脸',1.48,1.37,3.395,.31,1.55,1.14,4.51),intakeTarget('模拟刷卡',-1.5,1.37,3.395,.3,1.55,-1.14,4.51,1)],
 [intakeTarget('拿取消毒拖鞋',-2.62,1.183,2.482,.24,1.46,-2.49,1.52)],
 [intakeTarget('放到洁净侧',-.49,.626,.302,.32,1.88,-.52,1.52)],
 [intakeTarget('存入个人鞋',0,.309,.648,.265,1.58,0,1.385)],
 [intakeTarget('换鞋并跨过',-.49,.61,.497,.37,1.55,-.49,1.46)],
 [-1.296,-.184].map((x,i)=>intakeTarget('领取消毒衣',x,1.097,-1.676,.274,1.52,x,-.478,i)),
 [-1,1].map((s,i)=>intakeTarget('打开'+(s<0?'男':'女')+'更衣间',s*3.432,1.36,-2.987,.56,1.55,s*2.793,-2.941,i)),
 [-1,1].map((s,i)=>intakeTarget('换上消毒衣',s*10.301,1.35,-2.987-s*.28,.52,2.14,s*8.5,-2.987-s*.28,i)),
 []
]
let changeStep=0,openWing=-1,entryHelp=false,entryDrag=null,entryWalk=null,intakeGoods=null,entryCarrier=0,entryHands=[],entryPose=0,intakeGrip=0
const intakePalm=group(camera),intakeAnchor=group(camera),entryPicker=new T.Raycaster()
function initEntryHands(){
 entryHands=[-1,1].map(s=>{
  const arm=group(intakePalm),mesh=model(arm,'PlayerGlove')
  mesh.scale.x=-s
  longSleeve(mesh)
  const {skin,pose,bare}=gloveSkin(mesh)
  bare(true)
  mesh.traverse(o=>{o.castShadow=o.receiveShadow=false})
  return {arm,skin,pose,s}
 })
}
function gripTarget(){
 return isXR()?(xrHands.find(h=>h.id===entryCarrier&&h.hand.visible)||xrHands.find(h=>h.hand.visible))?.hand||camera:camera
}
function poseIntake(dt=0){
 intakePalm.visible=!isXR()&&screen==='changing'
 const w=2*Math.tan(camera.fov*PI/360),k=Math.min(w/1.11,w*camera.aspect/1.21,1.18)
 const host=gripTarget()
 if(intakeAnchor.parent!==host)host.add(intakeAnchor)
 const shoes=intakeGoods===entryClogs
 if(host===camera){
  intakeAnchor.scale.setScalar((shoes?.906:.76)*k)
  intakeAnchor.position.set(0,(-.151+.125*entryPose)*k,-.508)
  intakeAnchor.rotation.set(.47+.45*entryPose,shoes?PI:0,0)
 }else{
  intakeAnchor.position.set(0,.046,-.12);intakeAnchor.rotation.set(0,shoes?PI:0,0)
  intakeAnchor.scale.setScalar(1)
 }
 const target=intakeGoods?1:0
 intakeGrip=headlessFast?target:mix(intakeGrip,target,1-Math.exp(-dt*13))
 if(Math.abs(intakeGrip-target)>.002)invalidate(1)
 const g=intakeGrip
 for(const {arm,skin,pose,s} of entryHands){
  arm.position.set(s*mix(.228,shoes?.197:.225,g)*k,(mix(-.225+.007*s,-.211,g)+.129*entryPose)*k,mix(-.374,-.455,g))
  arm.scale.setScalar(.87*k)
  arm.rotation.set(mix(-.682-.043*s,-.347,g),s*mix(.432,.636,g)+PI,s*mix(-.403-.063*s,1.235,g),'YXZ')
  morph(skin,'Grip',mix(.102,.13,g));morph(skin,'Relax',(.557-.05*s)*(1-g));morph(skin,'Point',0);morph(skin,'Carry',.38*g)
  pose.thumb.value=mix(.09,.79,g)
 }
}
function showChanging(){
 initEntryHands()
 filmRoom.visible=supplyRoom.visible=bg.visible=false;changingRoom.visible=true
 fly([0,1.52,5.458],[0,1.306,3.15],70,true);poseIntake();renderUI()
}
function leaveIntake(){
 changingRoom.visible=intakePalm.visible=intakeAnchor.visible=false
 entryWalk=entryDrag=null;pressedKeys.clear()
}
const entryEye=()=>camera.getWorldPosition(V())
const activeIntake=()=>changeStations[changeStep].filter(t=>changeStep!==7||t.index===openWing)
function entryInReach(t,p=entryEye()){
 if(!t||!activeIntake().includes(t)||p.distanceTo(t.p)>t.reach)return false
 if((changeStep===1&&p.z>2.41)||(changeStep===7&&Math.abs(p.x)<7.5))return false
 if(changeStep===4&&(Math.abs(p.x+.49)>.67||p.z>1.96))return false
 return true
}
function changeHit(ray){
 if(screen!=='changing'||motion)return null
 let result=null
 for(const task of activeIntake()){
  const d=ray.ray.distanceToPoint(task.p)
  if(d>task.r||d>=(result?.gap??Infinity))continue
  const pt=ray.ray.closestPointToPoint(task.p,V())
  result={cmd:'change:'+changeStep,task,name:task.name,pt,d:pt.distanceTo(ray.ray.origin),gap:d}
 }
 return result
}
function intakeRay(x=innerWidth/2,y=innerHeight/2){
 camera.updateMatrixWorld(true)
 entryPicker.setFromCamera({x:x/innerWidth*2-1,y:1-2*y/innerHeight},camera)
 return entryPicker
}
function entryAim(){return changeHit(intakeRay())?.task}
function entryKey(e){
 if(e.repeat){if(/^Arrow/.test(e.code))e.preventDefault();return true}
 if(e.code==='KeyE'||e.code==='Enter'&&!e.target.closest('button')){
  e.preventDefault()
  const hit=entryCursor&&changeHit(intakeRay(...entryCursor))
  nextChange(changeStep,hit?.task||entryAim());return true
 }
 if(e.key==='F1'||e.key==='Escape'&&entryHelp){e.preventDefault();doAction('entryHelp');return true}
 if(e.code==='Escape'&&entryWalk){entryWalk=null;return true}
 if(/^(Key[WASD]|Arrow(Up|Left|Down|Right))$/.test(e.code)){
  e.preventDefault();entryWalk=entryCursor=null;pressedKeys.add(e.code);return true
 }
 return false
}
let entryCursor=null
view.addEventListener('pointerdown',e=>{
 if(screen!=='changing'||isXR()||motion||entryDrag)return
 entryWalk=null;view.setPointerCapture(e.pointerId)
 entryDrag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
})
view.addEventListener('pointermove',e=>{
 if(screen!=='changing'||isXR()||motion)return
 entryCursor=[e.clientX,e.clientY]
 const a=entryDrag
 if(a?.id!==e.pointerId)return
 const dx=e.clientX-a.x,dy=e.clientY-a.y
 if(a.moved||Math.hypot(dx,dy)>3){
  a.moved=true;a.x=e.clientX;a.y=e.clientY;entryCursor=null;orbit(dx,dy)
 }
})
for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,e=>{
 const a=entryDrag
 if(a?.id!==e.pointerId)return
 entryDrag=null
 if(a.moved||type!=='pointerup'||e.button!==0||screen!=='changing')return
 const hit=changeHit(intakeRay(e.clientX,e.clientY))
 if(hit)nextChange(changeStep,hit.task)
})
window.addEventListener('blur',()=>{entryDrag=entryCursor=entryWalk=null})
// The entrance and both dressing rooms share one continuous walking surface.
function intakePassable(x,z){
 if(changeStep<5){
  if(z<.925||z>5.51||x< -3.37||x>3.37)return false
  if(z>=2.767&&z<=3.64&&(!changeStep||Math.abs(x)>.821))return false
  if(z<2.83&&(x>1.87||x< -1.38&&z>2.187||x< -2.671&&z<1.45))return false
  return true
 }
 const ax=Math.abs(x)
 if(ax>3.316){
  if(openWing<0||x*lockerWings[openWing].side<0)return false
  if(ax<4.022)return Math.abs(z+2.987)<.421
  return ax<9.18&&Math.abs(z+2.987)<1.444
 }
 if(z>-.133||z< -3.745||x>1.977&&z>-.483)return false
 return !(z< -1.21&&x> -2.535&&x<2.535)
}
function setIntakeEye(p){
 if(isXR()){rig.position.add(p.clone().sub(entryEye()));rig.updateMatrixWorld(true)}
 else cameraAt(p,camTarget.clone().add(p.clone().sub(camera.position)),viewFov)
}
function entryTranslate(delta){
 const p=entryEye(),from=p.clone()
 if(intakePassable(p.x+delta.x,p.z))p.x+=delta.x
 if(intakePassable(p.x,p.z+delta.z))p.z+=delta.z
 if(p.distanceToSquared(from)<1e-10)return false
 setIntakeEye(p);return true
}
function entryMove(x,z,dt){
 const d=camera.getWorldDirection(V());d.y=0;d.normalize()
 const delta=V(-d.z,0,d.x).multiplyScalar(x).addScaledVector(d,-z)
 if(delta.length()>1)delta.normalize()
 entryTranslate(delta.multiplyScalar(dt*(isXR()?1.24:2.05)))
}
function intakeStick(h,axes,dt){
 if(axes.length<2)return
 const x=axes[axes.length-2]||0,z=axes[axes.length-1]||0
 if(Math.hypot(x,z)<.18)return
 if(h.source.handedness==='right'){
  const eye=entryEye();rig.rotation.y-=x*dt*1.76
  rig.position.copy(eye).sub(camera.position.clone().applyQuaternion(rig.quaternion));rig.updateMatrixWorld(true)
 }else entryMove(x,z,dt)
}
function nearestStation(){
 const eye=entryEye()
 return entryAim()||activeIntake().sort((a,b)=>eye.distanceTo(a.p)-eye.distanceTo(b.p))[0]
}
// Explicit "walk closer" from the original HUD. It stops before the object.
// No pickup, opening, put-down or stage transition ever queues a walk.
function approachStation(){
 if(motion)return
 if(entryWalk){entryWalk=null;return}
 const t=nearestStation(),p=entryEye(),path=[]
 if(!t)return
 const via=(x,z)=>path.push(V(x,1.52,z))
 if(entryInReach(t)){
  entryWalk={path:[p],t,stop:p};entryCursor=null;pressedKeys.clear();return
 }
 if(changeStep===1){
  if(p.z>=3.64)via(0,4.06)
  if(p.z>2.1)via(0,1.76)
 }
 if(changeStep===5&&p.z< -1.1)via(Math.sign(p.x)*2.86,-.75)
 if(changeStep===6){
  const s=Math.sign(t.p.x)
  if(p.z< -1.1&&Math.abs(p.x)<3.31)via(Math.sign(p.x)*2.86,-.795)
  via(s*2.86,-.77)
 }
 if(changeStep===7){
  const s=Math.sign(t.p.x)
  if(Math.abs(p.x)<3.32){if(p.z> -1.14)via(s*2.86,-.77);via(s*2.86,-2.987)}
  if(Math.abs(p.x)<4.06)via(s*4.16,-2.987)
 }
 path.push(t.walk)
 entryWalk={path,t};entryCursor=null;pressedKeys.clear()
}
function advanceEntryWalk(dt){
 const {path,t}=entryWalk,p=entryEye()
 const to=path[0].clone().sub(p);to.y=0
 if(to.length()>.008){
  const step=to.clone().clampLength(0,dt*1.842)
  if(!entryTranslate(step)){entryWalk=null;return}
  if(to.length()<.019)path.shift()
 }else path.shift()
 const eye=entryEye(),dir=(path.length>1?path[0]:t.p).clone().sub(eye).normalize()
 const prev=camera.getWorldDirection(V()),a=new T.Spherical().setFromVector3(prev),b=new T.Spherical().setFromVector3(dir)
 const yaw=Math.atan2(Math.sin(b.theta-a.theta),Math.cos(b.theta-a.theta)),pitch=b.phi-a.phi
 a.theta+=clamp(yaw,-dt*3.24,dt*3.24);a.phi+=clamp(pitch,-dt*2.31,dt*2.31)
 cameraAt(eye,eye.clone().addScaledVector(V().setFromSpherical(a),1.5),viewFov)
 if(!path.length){
  if(Math.abs(yaw)+Math.abs(pitch)<.021)entryWalk=null
  else path.push(entryWalk.stop||t.walk)
 }
}
function moveIntakeItem(item,parent,at,kEnd){
 const from=item.getWorldPosition(V()),q=item.getWorldQuaternion(new T.Quaternion()),size=item.getWorldScale(V())
 scene.attach(item)
 animate(480,k=>{
  poseIntake()
  const to=parent.localToWorld(at.clone())
  item.position.lerpVectors(from,to,k);item.position.y+=.085*Math.sin(k*PI)
  item.quaternion.slerpQuaternions(q,parent.getWorldQuaternion(new T.Quaternion()),k)
  item.scale.lerpVectors(size,parent.getWorldScale(V()),k)
 },()=>{
  parent.add(item);item.position.copy(at);item.quaternion.identity();item.scale.setScalar(1)
  kEnd()
 })
}
function nextChange(i,t,carrier){
 if(screen!=='changing'||i!==changeStep||motion||entryWalk||!entryInReach(t)){
  if(screen==='changing'&&!motion&&!entryWalk)intakeNotice(t?'请先走近实物':'请对准实物，再按 E')
  return
 }
 const done=()=>{
  ++changeStep;entryCursor=entryDrag=null;entryHelp=false
  if(changeStep===8){
   leaveIntake();screen='roles';titleScene()
  }
  renderUI();invalidate()
 }
 if(i===0){
  scanBeam.visible=!t.index
  animate(1670,k=>{
   scanBeam.position.y=mix(-.084,.088,clamp(k*10))
   const u=clamp((k-.087)/.913)
   staffEntrance.lamp.color.setHex(u>0?0x61ffc1:0x8fe6f6)
   staffEntrance.leaf.position.x=staffGate.travel*u
  },()=>{scanBeam.visible=false;done()})
 }else if(i===1||i===5){
  entryCarrier=carrier??0;intakeGoods=i===1?entryClogs:foldedUniforms[t.index]
  poseIntake();moveIntakeItem(intakeGoods,intakeAnchor,V(),done)
 }else if(i===2){
  moveIntakeItem(entryClogs,changingRoom,V(-.49,.682,.312),()=>{
   intakeGoods=null
   moveIntakeItem(entryClogs,changingRoom,V(-.49,.075,-.195),done)
  })
 }else if(i===3){
  personalShoes.visible=true
  animate(490,k=>personalShoes.position.set(0,.206*(1-k),.523*(1-k)),done)
 }else if(i===4){
  const p=entryEye(),to=V(-.49,p.y,-.472)
  animate(1340,k=>{
   const eye=p.clone().lerp(to,k)
   if(!isXR())eye.y+=.114*Math.sin(k*PI)
   setIntakeEye(eye);entryClogs.visible=k<.78
  },done)
 }else if(i===6){
  openWing=t.index;const {leaf,wing}=lockerWings[openWing]
  wing.visible=true
  animate(850,k=>{leaf.position.x=lockerWings[openWing].side*1.297*k},done)
 }else if(i===7){
  animate(950,k=>{
   entryPose=Math.sin(k*PI)
   if(k>.52){
    intakeGoods.visible=false
    for(const {o,uniform} of dressMaterials)o.material=uniform
   }
  },()=>{intakeGoods=null;entryPose=0;done()})
 }
}
function intakeNotice(msg){
 const label=$('intakeCue')
 if(label){label.textContent=msg;label.dataset.until=performance.now()+1210}
}
function entryTick(dt){
 if(!isXR()&&!motion){
  const axis=(a,b)=>+pressedKeys.has(a)-pressedKeys.has(b)
  const x=axis('KeyD','KeyA'),z=axis('KeyS','KeyW'),yaw=axis('ArrowRight','ArrowLeft'),pitch=axis('ArrowDown','ArrowUp')
  if(x||z||yaw||pitch){
   entryWalk=null;entryCursor=null
   if(x||z)entryMove(x,z,dt)
   if(yaw||pitch)orbit(yaw*423*dt,pitch*302*dt)
  }else if(entryWalk)advanceEntryWalk(dt)
 }
 poseIntake(dt)
 if(isXR()){entryWalk=null;return}
 const t=entryWalk?.t||nearestStation(),label=$('intakeCue'),dot=$('entryPin')
 if(!label||!t)return
 const d=entryEye().distanceTo(t.p),aim=entryAim(),near=entryInReach(t),p=t.p.clone().project(camera)
 const visible=p.z<1&&p.z> -1&&Math.abs(p.x)<.96&&p.y<.685&&p.y>-.738
 dot.hidden=!!motion
 const rel=camera.worldToLocal(t.p.clone())
 dot.className=visible?'':'edge'
 dot.textContent=visible?'':Math.abs(rel.x)<.42&&rel.z<0?(rel.y<0?'↓':'↑'):rel.x<0?'←':'→'
 dot.style.left=(visible?50+50*p.x:rel.x<0?5:95)+'%'
 dot.style.top=(visible?50-50*p.y:50)+'%'
 if(performance.now()<+label.dataset.until)return
 const command=motion?'操作中':entryWalk?'停止行走':near&&aim?'点击或 E 操作':near?'转向目标':'点击走近'
 const title=t.name+'　'+d.toFixed(1)+' 米　'+command
 if(label.textContent!==title)label.textContent=title
 const btn=label.parentElement
 btn.dataset.do=near&&aim&&!entryWalk?'change:'+changeStep:'approach'
 btn.disabled=!!motion
}
function changingScreen(){
 const phase=changeStep===0?0:changeStep<5?1:changeStep===5?2:3
 const trail=['门禁','换鞋','领取消毒衣','更衣'].map((x,i)=>'<span class="'+(i===phase?'active':'')+'">'+x+'</span>').join('')
 return '<div class="lockerHUD"><div class="intakeTop"><strong>'+ico('cross')+' 入区准备</strong><div class="entryPhases">'+trail+'</div><div class="entryBtns">'+btn('practice','自由练习')+btn('vr','进入 VR')+btn('entryHelp','F1 操作提示')+displayButton()+btn('sound',ico(talk?'sound':'mute'),'','aria-label="语音提示"')+'</div></div>'+
 '<div class="entryObjective"><b>'+(changeStep+1)+' / 9</b>'+changingActions[changeStep]+'<i style="width:'+((changeStep+1)*100/9)+'%"></i></div>'+
 '<span id="entryPin" hidden></span><span class="intakeAim"></span>'+
 btn('approach',ico('view')+'<span id="intakeCue">走近目标</span>','intakeCue')+
 (entryHelp?'<div class="entryHelp">WASD 行走　·　鼠标拖动或方向键转向<br>走近后点实物，或瞄准按 E<br>点击走近只负责行走，按 WASD 随时接管<br>VR 左摇杆行走，右摇杆转向，扳机操作</div>':'')+'</div>'
}


function entryTop(practice){
 return '<div class="mast row between"><span class="brand">'+ico('cross')+'手术护理实训</span><div class="row">'+btn('sound',ico(talk?'sound':'mute'),'minor','aria-label="语音提示"')+(practice?btn('practice','自由练习'):'')+btn('vr',ico('vr')+'进入 VR')+'</div></div>'
}
function entrancePage(title,content,actions){
 return '<div class="entryPage">'+entryTop(examRole>=0||screen==='roles')+'<div class="entryBody"><h1>'+title+'</h1><div class="entryRule"></div>'+content+'<div class="entryActions">'+actions+'</div></div></div>'
}
function rolesScreen(){
 const content=roles.map((label,i)=>btn('role:'+i,'<span>'+label+'</span><div class="portrait portrait'+i+'"></div>','roleCard'+(examRole===i?' selected':''),'aria-pressed="'+(examRole===i)+'"')).join('')
 return entrancePage('选择角色',(changeStep===8?'<div class="entryReady">9 / 9　更衣完成</div>':'')+'<div class="roleGrid">'+content+'</div>',btn('roleOK','选择术式'+ico('arrow'),'primary',examRole<0?'disabled':''))
}
function caseScreen(){
 const test=examRole>=0, name=course[caseChoice]?.name||'请选择术式'
 const header=btn('caseToggle','<span>'+name+'</span><i aria-hidden="true"></i>','caseToggle',
  'id="caseToggle" aria-haspopup="listbox" aria-controls="caseOptions" aria-expanded="'+caseOpen+'"')
 const list=course.map((c,i)=>{
  const selected=i===caseChoice
  return btn('pickCase:'+i,c.name+(selected?ico('tick'):''),selected?'selected':'',
   'role="option" aria-selected="'+selected+'" tabindex="'+(i===Math.max(0,caseChoice)?0:-1)+'"')
 }).join('')
 const actions=test?btn('roles',ico('left')+roles[examRole])+btn('startExam','进入考核'+ico('arrow'),'primary',caseChoice<0?'disabled':''):btn('roles',ico('left')+'选择考核角色')
 return '<div class="entryPage casePage"><div class="caseBody"><h1>手术室护士虚拟仿真考核实训</h1>'+
  '<div class="caseRule" aria-hidden="true"><i></i></div><div class="casePanel"><div class="caseDropdown">'+header+
  '<div id="caseOptions" role="listbox" aria-label="术式"'+(caseOpen?'':' hidden')+'>'+list+'</div></div>'+
  '<div class="caseActions">'+actions+'</div></div></div>'+entryTop(test)+'</div>'
}
function setCaseOpen(open){
 caseOpen=open
 $('caseToggle').setAttribute('aria-expanded',String(open))
 $('caseOptions').hidden=!open
 drawXR();invalidate()
}
function caseKey(e){
 if(e.key==='Escape'&&caseOpen){
  e.preventDefault();setCaseOpen(false);$('caseToggle').focus();return true
 }
 if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return false
 e.preventDefault()
 if(!caseOpen)setCaseOpen(true)
 const items=Array.from($('caseOptions').children)
 const idx=items.indexOf(document.activeElement),last=items.length-1
 let next=idx<0?(caseChoice>=0?caseChoice:e.key==='ArrowUp'?last:0):idx+(e.key==='ArrowUp'?-1:1)
 if(e.key==='Home')next=0
 if(e.key==='End')next=last
 next=Math.max(0,Math.min(last,next))
 items.forEach((item,i)=>item.tabIndex=i===next?0:-1)
 items[next].focus();return true
}
function initEntry(){
 // Large inline PNGs exceed CSS custom-property limits. Use one object URL per local asset.
 for(const [key,img] of [['--hall',refPhotos.examHall],['--roles',refPhotos.examRoles]]){
  const arr=Uint8Array.from(atob(img.src.split(',')[1]),ch=>ch.charCodeAt(0))
  const url=URL.createObjectURL(new Blob([arr],{type:'image/png'}))
  hud.style.setProperty(key,'url("'+url+'")')
 }
 showChanging()
}
