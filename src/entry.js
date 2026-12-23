// Staff entry follows the original seven stops. The scanner is a simulation, no video capture.
const changingRoom=group(scene)
changingRoom.name='工作人员入口与更衣区'
makeShell(changingRoom,6.8,11.8,false,true)
const changeMetal=mat(0xaabcc1,.37,.48),doorPanel=mat(0xb4cdd0,.49,.17)
const scrubFabric=mat(0x176773,.86),cuffMaterial=mat(0x398a96,.82)
const entryWall=mat(0xe0e8e9,.75),entryGate=mat(0x60949e,.48,.11),tintedWindow=mat(0x193a45,.23,.34)
function staffDoor(x,z,title,full=true){
 const g=group(changingRoom,x,0,z),leaves=[]
 if(full){
  for(const side of [-1,1]){
   const w=3.4-x*side-.91,c=side*(.91+w/2)
   box(g,w,3.19,.125,c,1.59,-.069,entryWall)
   box(g,w,.12,.033,c,.061,.014,trim)
   box(g,w,.1,.055,c,.89,.022,entryGate,.009)
   box(g,w,.013,.058,c,.92,.022,trim,.004)
  }
  box(g,1.83,.92,.13,0,2.75,-.07,entryWall)
 }
 box(g,1.98,.123,.181,0,2.29,.062,brushed,.011)
 fixedSign(g,0,2.516,.032,title,full&&x===0?2.02:1.25,.207)
 for(const side of [-1,1]){
  box(g,.053,2.27,.155,side*.926,1.135,-.057,trim,.006)
  const leaf=group(g,side*.452,0,0);leaves.push(leaf)
  box(leaf,.902,2.223,.06,0,1.119,.039,entryGate,.014)
  box(leaf,.896,.212,.007,0,.114,.072,brushed,.004)
  box(leaf,.011,2.218,.063,-side*.444,1.119,.042,trim)
  box(leaf,.463,.554,.033,0,1.556,.075,brushed,.016)
  box(leaf,.424,.512,.022,0,1.556,.088,tintedWindow,.011)
  for(const h of [.927,1.243])axial(leaf,V(-side*.363,h,.065),V(-side*.363,h,.115),.012,chrome)
  axial(leaf,V(-side*.363,.909,.115),V(-side*.363,1.261,.115),.014,brushed)
  fuse(leaf)
 }
 return {g,slide:k=>leaves.forEach((o,i)=>o.position.x=(2*i-1)*(.452+.902*k))}
}
const mainEntry=staffDoor(0,2.31,'麻醉手术科　·　手术人员入口')
const scrubEntry=staffDoor(1.27,-2.22,'更 衣 间')
const teachingEntry=staffDoor(1.27,-5.826,'示 教 区　→',false)
fixedSign(mainEntry.g,-1.525,1.49,.012,'手术人员通道',.933,.167)
const faceScanner=group(mainEntry.g,1.32,1.448,.142)
box(faceScanner,.285,.443,.093,0,0,0,brushed,.026)
box(faceScanner,.259,.416,.049,0,0,.04,dvDark,.021)
soft(faceScanner,0,.182,.065,.014,.014,.005,tintedWindow)
soft(faceScanner,.079,.182,.065,.006,.006,.003,flat(0x51e1ce))
printed(faceScanner,.225,.302,0,.005,.066,(g,w,h)=>{
 const grad=g.createLinearGradient(0,0,0,h)
 grad.addColorStop(0,'#204358');grad.addColorStop(1,'#0a2334')
 g.fillStyle=grad;g.fillRect(0,0,w,h)
 g.fillStyle='#a6d4db';g.beginPath();g.ellipse(w/2,h*.352,w*.164,h*.165,0,0,tau);g.fill()
 g.beginPath();g.ellipse(w*.5,h*.68,w*.28,h*.14,0,PI,tau);g.fill()
 g.strokeStyle='#62f7db';g.lineWidth=9
 for(const s of [-1,1])for(const t of [-1,1]){
  const x=w*(.5+.382*s),y=h*(.413+.314*t)
  g.beginPath();g.moveTo(x-s*w*.114,y);g.lineTo(x,y);g.lineTo(x,y-t*w*.114);g.stroke()
 }
 lettersAt(g,'人脸识别',w*.5,h*.866,w*.118,'#e2fffe')
},300)
const scanBeam=box(faceScanner,.194,.004,.002,0,-.062,.068,flat(0x72ffda))
fixedSign(mainEntry.g,1.32,1.813,.015,'模拟刷脸',.531,.124)
for(let i=0;i<4;i++)box(changingRoom,.46,.002,.058,.063,.002,2.76+i*.302,entryGate)
const changeRack=group(changingRoom,-.92,0,-.273)
changeRack.rotation.y=PI/2
for(let i=-4;i<=4;i++){
 const x=i*.555
 box(changeRack,.555,2.08,.512,x,1.04,-2.194,changeMetal,.01)
 box(changeRack,.533,1.912,.047,x,1.048,-1.931,doorPanel,.016)
 for(let j=0;j<5;j++)box(changeRack,.191,.01,.006,x,1.743+j*.036,-1.903,brushed,.003)
 box(changeRack,.06,.169,.018,x+.19,1.054,-1.902,dvDark,.009)
 box(changeRack,.026,.102,.03,x+.19,1.063,-1.889,chrome,.007)
 sign(changeRack,.095,.057,x,1.568,-1.902,number2(i+5),'#345967',134)
}
fixedSign(changeRack,0,2.335,-2.424,'医 护 更 衣 区',1.67,.217)
fuse(changeRack)
const farLockers=changeRack.clone(true)
farLockers.position.x=.92;farLockers.rotation.y=-PI/2
changingRoom.add(farLockers)
const shoeBench=group(changingRoom,0,0,0)
const shoeBoard=mat(0x243841,.51,.18),bayInside=mat(0x142935,.74),entryAmber=mat(0xeab73e,.56)
box(shoeBench,5.621,.47,.384,0,.246,-.065,shoeBoard,.016)
box(shoeBench,5.65,.048,.459,0,.479,-.01,changeMetal,.011)
for(let i=-6;i<=6;i++){
 const x=i*.43
 box(shoeBench,.408,.296,.017,x,.258,.131,bayInside,.007)
 if(i!==0){
  box(shoeBench,.399,.283,.033,x,.253,.146,shoeBoard,.011)
  box(shoeBench,.121,.026,.023,x,.327,.169,trim,.006)
  sign(shoeBench,.079,.048,x,.227,.164,number2(i+7),'#36505e',294)
 }else{
  box(shoeBench,.41,.02,.174,x,.11,.216,brushed,.005)
  for(const d of [-1,1])box(shoeBench,.008,.301,.157,x+d*.204,.256,.211,brushed)
  sign(shoeBench,.295,.066,x,.05,.137,'存放个人鞋','#14626b',104)
 }
}
box(shoeBench,5.56,.004,.054,0,.003,.493,entryAmber)
box(shoeBench,5.56,.004,.049,0,.003,-.623,jade)
contact(shoeBench,0,.004,0,7.66,.9,.77)
fuse(shoeBench)
const clogStand=group(changingRoom,-1.038,0,-.097)
for(const s of [-1,1])box(clogStand,.035,.853,.404,s*.687,.879,0,changeMetal,.01)
for(let i=0;i<3;i++)box(clogStand,1.36,.023,.403,0,.56+.218*i,0,doorPanel,.008)
box(clogStand,1.396,.033,.406,0,1.238,0,brushed,.008)
box(clogStand,1.364,.702,.022,0,.877,-.201,trim)
fixedSign(clogStand,0,1.308,.012,'洁净区　·　消毒拖鞋',1.245,.144)
fuse(clogStand)
const clogs=group(clogStand,0,1.02,.026)
const rubber=mat(0x147079,.54),sole=mat(0xf4f7f2,.77),footbed=mat(0x174956,.78)
for(let s of [-1,1]){
 const shoe=group(clogs,s*.072,0,0)
 shoe.rotation.y=s*.084
 soft(shoe,0,.008,0,.06,.018,.151,sole)
 soft(shoe,0,.022,0,.058,.019,.146,rubber)
 soft(shoe,0,.034,-.062,.045,.009,.077,footbed)
 soft(shoe,0,.043,.056,.06,.041,.094,rubber)
 for(let z of [.047,.073,.099])for(let j=-2;j<=2;j++){
  const x=j*.017,y=.043+.041*Math.sqrt(1-(x/.06)**2-((z-.056)/.094)**2)
  soft(shoe,x,y,z,.0042,.0023,.0056,footbed)
 }
 pipe(shoe,[V(-.05,.035,0),V(-.049,.055,-.081),V(0,.061,-.125),V(.049,.055,-.081),V(.05,.035,0)],.006,rubber)
 for(const d of [-1,1])soft(shoe,d*.055,.042,0,.004,.008,.008,sole)
 contact(shoe,0,-.009,0,.17,.42,.69)
}
const streetPair=group(changingRoom,0,.13,.25)
streetPair.visible=false
for(const side of [-1,1]){
 const g=group(streetPair,side*.071,0,0)
 soft(g,0,.003,0,.061,.015,.124,trim)
 soft(g,0,.036,0,.059,.039,.124,dvDark)
 soft(g,0,.064,.03,.047,.033,.083,shoeBoard)
 soft(g,0,.085,.051,.033,.016,.045,bayInside)
 for(let j=0;j<3;j++)box(g,.061,.006,.008,0,.083-j*.006,-.014-j*.014,changeMetal,.003)
}
fuse(clogs)
for(const y of [.584,.802,1.02])for(const x of [-.435,0,.435]){
 if(!x&&y>1)continue
 const pair=clogs.clone(true)
 pair.position.set(x,y,0);clogStand.add(pair)
}
const uniformStation=group(changingRoom,-.936,0,-1.873)
fixedSign(uniformStation,0,2.232,-.32,'消 毒 衣 领 取 处',1.67,.211)
box(uniformStation,1.725,.646,.551,0,.361,0,changeMetal,.018)
box(uniformStation,1.762,.036,.595,0,.693,0,brushed,.012)
for(const s of [-1,1]){
 box(uniformStation,.84,.597,.038,s*.427,.361,.284,doorPanel,.009)
 box(uniformStation,.137,.022,.044,s*.428,.55,.309,chrome,.008)
 axial(uniformStation,V(s*.82,.711,0),V(s*.82,1.995,0),.021,brushed)
}
axial(uniformStation,V(-.842,1.981,0),V(.842,1.981,0),.022,brushed)
contact(uniformStation,0,.004,0,2.27,.85,.61)
const clothing=group(uniformStation,-.186,1.737,0)
pipe(clothing,[V(-.064,.225,0),V(-.049,.277,0),V(0,.292,0),V(.047,.264,0),V(.044,.217,0),V(0,.162,0),V(0,.091,0)],.007,chrome)
pipe(clothing,[V(-.21,.006,0),V(0,.109,0),V(.21,.006,0)],.016,trim)
// Tapered fabric panels, rounded sleeve hems, folded side seams and V neck.
const scrubCut=new T.Shape()
;[[-.123,.056],[-.25,.012],[-.39,-.186],[-.265,-.257],[-.214,-.178],[-.21,-.411],[-.235,-.669],[.231,-.669],[.215,-.411],[.216,-.178],[.265,-.257],[.39,-.186],[.25,.012],[.123,.056],[0,-.081]].forEach(([x,y],i)=>i?scrubCut.lineTo(x,y):scrubCut.moveTo(x,y))
scrubCut.closePath()
const scrubTop=add(clothing,new T.Mesh(new T.ExtrudeGeometry(scrubCut,{depth:.061,bevelSegments:4,bevelThickness:.012,bevelSize:.011,steps:1}),scrubFabric),0,0,-.028)
scrubTop.castShadow=scrubTop.receiveShadow=true
for(const s of [-1,1]){
 pipe(clothing,[V(s*.128,.05,.041),V(0,-.09,.044)],.011,cuffMaterial)
 pipe(clothing,[V(s*.388,-.171,.036),V(s*.26,-.241,.036)],.0057,cuffMaterial)
 pipe(clothing,[V(s*.207,-.182,.038),V(s*.205,-.424,.038),V(s*.222,-.651,.038)],.004,scrubFabric)
}
box(clothing,.132,.142,.018,.115,-.278,.043,scrubFabric,.008)
box(clothing,.133,.014,.009,.115,-.209,.052,cuffMaterial,.003)
const linenStack=group(uniformStation,.521,.715,0)
for(let i=0;i<3;i++){
 const g=box(linenStack,.324,.035,.298,0,.019+i*.033,0,i===0?cuffMaterial:scrubFabric,.016)
 g.rotation.y=i===1?.036:-.022
}
for(let d of [-1,1]){
 box(linenStack,.021,.005,.146,d*.044,.106,-.084,cuffMaterial,.002).rotation.y=-d*.674
 box(linenStack,.018,.017,.27,d*.156,.085,0,scrubFabric,.006)
}
box(linenStack,.074,.005,.086,.084,.106,.061,cuffMaterial,.002)
contact(linenStack,0,-.002,0,.46,.44,.61)
fuse(clothing)
fuse(linenStack)
for(let i=1;i<=2;i++){
 const fold=linenStack.clone(true)
 fold.position.y+=i*.106;fold.rotation.y=i===1?.023:-.034;uniformStation.add(fold)
}
const fittingMirror=group(changingRoom,-.475,0,-5.716)
box(fittingMirror,1.4,2.13,.103,0,1.184,0,brushed,.028)
box(fittingMirror,1.327,2.054,.036,0,1.183,.048,mat(0x8caebc,.27,.34),.017)
for(const s of [-1,1])box(fittingMirror,.023,1.966,.009,s*.631,1.185,.067,flat(0xe8ffff),.004)
fixedSign(fittingMirror,0,2.391,.035,'穿 戴 检 查',1.056,.179)
box(fittingMirror,1.555,.358,.424,0,.18,.943,changeMetal,.016)
for(let j=0;j<3;j++)box(fittingMirror,1.57,.032,.137,0,.367,.795+j*.147,mat(0xc39d7f,.68),.011)
contact(fittingMirror,0,.003,.937,2.242,.811,.61)
const mirrorFigure=crew(fittingMirror,'Nurse',0,.435,0,.236)
mirrorFigure.name='穿戴核验 · 镜前'
const dressMaterials=[]
mirrorFigure.traverse(o=>{
 if(!o.isSkinnedMesh||o.material?.isMaterial!==true)return
 const uniform=o.material
 const plain=uniform.clone()
 plain.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    if(diffuseColor.b>diffuseColor.r*1.23||diffuseColor.g>diffuseColor.r*1.48)
      diffuseColor.rgb=vec3(.74,.81,.90)*dot(diffuseColor.rgb,vec3(.26,.72,.38));
  `)
 }
 o.material=plain;dressMaterials.push({o,uniform})
})
const checkFold=linenStack.clone(true)
checkFold.position.set(.356,.386,.938);fittingMirror.add(checkFold)
const sideLockers=group(changingRoom,-2.12,0,-5.51)
for(let j=-1;j<=1;j++){
 const x=.536*j
 box(sideLockers,.537,2.2,.644,x,1.1,0,changeMetal,.01)
 for(const h of [.584,1.656]){
  box(sideLockers,.519,1.047,.038,x,h,.324,doorPanel,.008)
  box(sideLockers,.04,.124,.034,x+.18,h,.352,chrome,.009)
  for(let r=0;r<3;r++)box(sideLockers,.174,.012,.007,x,h+.304+r*.029,.348,trim)
 }
}
fuse(sideLockers)
const changingActions=['模拟刷脸开门','拿取消毒拖鞋','存放个人鞋','换鞋并跨过矮柜','领取消毒衣','更换消毒衣','确认并通过门禁']
const changeStations=[faceScanner,clogStand,shoeBench,shoeBench,uniformStation,fittingMirror,teachingEntry.g]
const changeViews=[
 [[.885,1.521,5.79],[.198,1.422,2.337],54],
 [[-.722,1.493,1.946],[-.986,.93,-.051],51],
 [[.024,1.199,1.676],[0,.362,.115],46],
 [[.013,1.595,1.854],[.037,.611,.003],56],
 [[-.576,1.57,-.193],[-.876,1.514,-1.915],63],
 [[.231,1.448,-2.533],[-.314,1.411,-5.268],61],
 [[.322,1.488,-2.592],[.683,1.361,-5.483],59]
]
let changeStep=0
function showChanging(){
 filmRoom.visible=supplyRoom.visible=false;changingRoom.visible=true
 fly(...changeViews[changeStep],true)
 renderUI()
}
function changeHit(ray){
 if(screen!=='changing'||motion)return null
 const target=changeStations[changeStep]
 target.updateWorldMatrix(true,true)
 const pt=ray.intersectObject(target,true)[0]
 return pt?{cmd:'change:'+changeStep,name:changingActions[changeStep],pt:pt.point,d:pt.distance}:null
}
view.addEventListener('pointerdown',e=>{
 if(screen==='changing'&&!isXR()&&e.button===0){
  const b=view.getBoundingClientRect()
  raycaster.setFromCamera(cursorPos.set((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height),camera)
  const hit=changeHit(raycaster)
  if(hit)doAction(hit.cmd)
 }
})
function nextChange(i){
 if(i!==changeStep||motion)return
 const from=changeViews[i],to=changeViews[i+1]
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const smooth=k=>clamp(k)**2*(3-2*clamp(k))
 const move=(a,b,k)=>V(...a).lerp(V(...b),k)
 const done=()=>{
  if(i===1)clogs.visible=false
  if(i===2){
   changingRoom.add(clogs);clogs.position.set(0,.018,-.412);clogs.visible=true
  }
  if(i===3)clogs.visible=false
  if(i===4)clothing.visible=false
  if(++changeStep<changingActions.length){showChanging();return}
  changingRoom.visible=false;screen='roles';titleScene();renderUI()
 }
 animate(reduce?150:[1740,945,810,1340,2080,995,760][i],k=>{
  const t=smooth(k/.51)
  if(i===0){
   scanBeam.position.y=mix(-.064,.109,clamp(k*3.8))
   mainEntry.slide(smooth((k-.17)/.32))
  }else if(i===1)clogs.position.set(.174*t,1.02+.201*Math.sin(t*PI)-.453*t,.026+.964*t)
  else if(i===2){
   streetPair.visible=true
   streetPair.position.set(0,.13+.27*(1-t),.26+.803*(1-t))
  }else if(i===4){
   clothing.position.set(-.186,1.737+.137*Math.sin(t*PI)-.561*t,.506*t)
   clothing.visible=k<.51;scrubEntry.slide(smooth((k-.18)/.35))
  }else if(i===5){
   checkFold.position.y=.386+.453*t
   if(k>=.42){checkFold.visible=false;for(const {o,uniform} of dressMaterials)o.material=uniform}
  }else if(i===6)teachingEntry.slide(k)
  if(isXR()||reduce||!to)return
  let u=smooth((k-(i===3?0:.28))/(i===3?1:.72))
  const eye=move(from[0],to[0],u),aim=move(from[1],to[1],u)
  if(i===3){eye.y+=.167*Math.sin(PI*u);eye.x+=.47*Math.sin(PI*u)}
  if(i===4){
   // Pass through the open doorway before turning toward the mirror.
   const u1=clamp(u/.68),u2=clamp((u-.68)/.32)
   eye.x=mix(from[0][0],1.156,smooth(u1))+(to[0][0]-1.156)*smooth(u2)
   eye.z=mix(from[0][2],to[0][2],1-(1-u)**1.18)
   aim.x+=1.37*Math.sin(PI*u)**2
  }
  cameraAt(eye,aim,mix(from[2],to[2],u))
 },done)
}
function entryTop(practice){
 return '<div class="mast row between"><span class="brand">'+ico('cross')+'手术护理实训</span><div class="row">'+btn('sound',ico(talk?'sound':'mute'),'minor','aria-label="语音提示"')+(practice?btn('practice','自由练习'):'')+btn('vr',ico('vr')+'进入 VR')+'</div></div>'
}
function changingScreen(){
 return '<div class="lockerHUD">'+entryTop(true)+'<div class="lockerStep"><small>'+['门禁','换鞋区','换鞋区','换鞋区','领衣区','更衣间','门禁'][changeStep]+'　'+number2(changeStep+1)+' / '+number2(changingActions.length)+'</small>'+btn('change:'+changeStep,changingActions[changeStep]+ico('arrow'),'primary')+'</div></div>'
}
function entrancePage(title,content,actions){
 return '<div class="entryPage">'+entryTop(examRole>=0||screen==='roles')+'<div class="entryBody"><h1>'+title+'</h1><div class="entryRule"></div>'+content+'<div class="entryActions">'+actions+'</div></div></div>'
}
function rolesScreen(){
 const content=roles.map((label,i)=>btn('role:'+i,'<span>'+label+'</span><div class="portrait portrait'+i+'"></div>','roleCard'+(examRole===i?' selected':''),'aria-pressed="'+(examRole===i)+'"')).join('')
 return entrancePage('选择角色','<div class="roleGrid">'+content+'</div>',btn('roleOK','选择术式'+ico('arrow'),'primary',examRole<0?'disabled':''))
}
function caseScreen(){
 const test=examRole>=0
 const list=course.map((c,i)=>btn('pickCase:'+i,c.name+ico(test&&caseChoice===i?'tick':'arrow'),caseChoice===i?'selected':'','aria-pressed="'+(caseChoice===i)+'"')).join('')
 return entrancePage('选择术式','<div class="caseList">'+list+'</div>',
 test?btn('roles',ico('left')+roles[examRole])+btn('startExam','进入考核'+ico('arrow'),'primary',caseChoice<0?'disabled':''):btn('roles',ico('left')+'选择考核角色'))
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
