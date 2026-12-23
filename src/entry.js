// One short preparation sequence before the two role-specific exams.
const changingRoom=group(scene)
changingRoom.name='更衣间'
makeShell(changingRoom,6,5,false)
const changeMetal=mat(0xaabcc1,.37,.48),doorPanel=mat(0xb4cdd0,.49,.17)
const scrubFabric=mat(0x176773,.86),cuffMaterial=mat(0x398a96,.82)
const changeRack=group(changingRoom)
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
const oak=mat(0xc49b77,.62)
for(let x of [-.94,.94]){
 for(let z of [-.81,-.48])box(changeRack,.047,.481,.052,x,.24,z,brushed,.008)
 box(changeRack,.062,.05,.43,x,.047,-.64,dvDark,.008)
}
for(let i=0;i<4;i++)box(changeRack,2.242,.061,.123,0,.505,-.837+i*.13,oak,.011)
contact(changeRack,0,.003,-.647,2.948,1.037,.68)
const clogs=group(changeRack,-.387,.547,-.679)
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
const clothing=group(changeRack,.329,.54,-.67)
for(let i=0;i<3;i++){
 const g=box(clothing,.324,.035,.298,0,.019+i*.033,0,i===0?cuffMaterial:scrubFabric,.016)
 g.rotation.y=i===1?.036:-.022
}
for(let d of [-1,1]){
 box(clothing,.021,.005,.146,d*.044,.106,-.084,cuffMaterial,.002).rotation.y=-d*.674
 box(clothing,.018,.017,.27,d*.156,.085,0,scrubFabric,.006)
}
box(clothing,.074,.005,.086,.084,.106,.061,cuffMaterial,.002)
contact(clothing,0,-.002,0,.46,.44,.61)
const changingActions=['换上拖鞋','拿取服装','完成更衣']
let changeStep=0
function showChanging(){
 filmRoom.visible=supplyRoom.visible=false;changingRoom.visible=true
 const eye=[[-.356,1.123,.114],[.327,1.126,.127],[.116,1.57,.895]][changeStep]
 const aim=[[-.39,.59,-.7],[.327,.572,-.696],[0,1.389,-2.07]][changeStep]
 fly(eye,aim,44,true)
 renderUI()
}
function changeHit(ray){
 if(screen!=='changing'||motion)return null
 const item=[clogs,clothing,changeRack][changeStep]
 item.updateWorldMatrix(true,true)
 const pt=ray.intersectObject(item,true)[0]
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
 const item=i===0?clogs:clothing,base=item.position.clone()
 const done=()=>{
  item.visible=false;changeStep++
  if(changeStep<3){showChanging();return}
  changingRoom.visible=false;screen='roles';titleScene();renderUI()
 }
 if(i===2)return done()
 animate(420,k=>{
  item.position.copy(base).add(V(0,.12*Math.sin(k*PI),k*.47))
  item.position.y+=i===1?.17*k:-.13*k
 },done)
}
function entryTop(practice){
 return '<div class="mast row between"><span class="brand">'+ico('cross')+'手术护理实训</span><div class="row">'+btn('sound',ico(talk?'sound':'mute'),'minor','aria-label="语音提示"')+(practice?btn('practice','自由练习'):'')+btn('vr',ico('vr')+'进入 VR')+'</div></div>'
}
function changingScreen(){
 return '<div class="lockerHUD">'+entryTop(true)+'<div class="lockerStep"><small>更衣间　0'+(changeStep+1)+' / 03</small>'+btn('change:'+changeStep,changingActions[changeStep]+ico('arrow'),'primary')+'</div></div>'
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
