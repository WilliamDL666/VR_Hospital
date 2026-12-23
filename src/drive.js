// Rear pendant. Paper references become the physical LCD texture, in the LCD's native UV frame.
const pendant=panel6.children.find(o=>o.userData.lcd6),pendantKeys=panel6.children.filter(o=>o.userData.hotkey)
const phScreen=tex(1120,700,(c,w,h)=>{c.fillStyle='#061025';c.fillRect(0,0,w,h)})
phScreen.flipY=false;pendant.material=new T.MeshBasicMaterial({map:phScreen,toneMapped:false,side:T.DoubleSide})
const regionModes=['THORACIC','CARDIAC','UPPER ABDOMINAL','LOWER ABDOMINAL','RENAL','PELVIC']
const regionZh=['胸部','心脏','上腹部','下腹部','肾区','盆腔']
const sideEn=['PATIENT RIGHT','PATIENT LEGS','PATIENT LEFT'],sideZh=['患者右侧','患者腿侧','患者左侧']
const spotNames=['床尾','床侧','床头']
const trolleyDest=[[bedCenter.x,-1.508],[-1.853,bedCenter.z],[bedCenter.x,1.845]]
const places=group(filmRoom)
const goalHits=trolleyDest.map(([x,z],i)=>{
 const g=group(places,x,.021,z);if(i===1)g.rotation.y=PI/2
 const m=mat(0x21bdb1,.52,.23);m.transparent=true;m.opacity=.28;m.depthWrite=false
 box(g,.945,.003,.941,0,0,0,m)
 for(let a of [-1,1])for(let b of [-1,1]){
  box(g,.229,.004,.022,.35*a,.007,.461*b,flat(0x70eddf),.005);box(g,.022,.004,.228,.461*a,.007,.35*b,flat(0x70eddf),.005)
 }
 return zone(g,'停靠区 '+spotNames[i],.976,.156,.976,0,.109,0)
})
const driveTarget=zone(film.root,'平台车车把',.496,.287,.387,0,1.169,-1.708)
const baseDriveZone=zone(film.root,'移动平台车',.82,1.956,.718,0,1.02,-1.31)
const alignLayer=group(patient)

const crosshair=group(alignLayer);crosshair.name='可移动十字激光'
const splitLaser=new T.MeshBasicMaterial({color:0x54fb77,toneMapped:false,depthTest:false,depthWrite:false,transparent:true,opacity:.93})
for(let j=0;j<2;j++){
 const t=box(crosshair,.157,.00092,.00142,0,0,0,splitLaser);t.rotation.y=j*PI/2;t.renderOrder=50
 const g=splitLaser.clone();g.opacity=.24;const n=box(crosshair,.16,.001,.004,0,0,0,g);n.rotation.y=j*PI/2;n.renderOrder=49

}
const redEye=soft(crosshair,0,0,0,.0023,.0006,.0023,splitLaser);redEye.renderOrder=51
let alignCam=new T.PerspectiveCamera(41,1.48,.003,4),viewportBox=null
function resetDrive(){
 places.visible=alignLayer.visible=false
 if(typeof S==='object'&&current!==8)paintPad(null)
}
const dirCodes={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
const moveLabels=['左','右','向上','向下']
function paintPad(data){
 const gl=phScreen.image,g=gl.getContext('2d'),w=gl.width,h=gl.height
 g.fillStyle='#041530';g.fillRect(0,0,w,h);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 if(data?.off){phScreen.needsUpdate=true;invalidate();return}
 if(!data||data.phase==='place'||data.modeId<0){
  g.drawImage(refPhotos.choose,45,92,599,410,0,0,w,h)
  g.fillStyle='rgba(2,22,57,.85)';g.fillRect(0,0,464,190)
  lettersAt(g,'SELECT ANATOMY',26,88,40,'white','left',421)
  for(let j=0;j<6;j++){
   const y=203+j*66
   g.fillStyle='#123f76';g.fillRect(17,y,329,62)
   g.strokeStyle='#4083b5';g.lineWidth=2;g.strokeRect(17,y,329,62)
   lettersAt(g,regionModes[j],34,y+31,27,'#f4f9ff','left',295)
  }
 }else{
  const renal=data.modeId===4
  const img=renal?refPhotos.renal:refPhotos.pelvic
  if(renal)g.drawImage(img,48,41,688,470,0,0,w,h)
  else g.drawImage(img,0,0,w,h)
  g.fillStyle='#071b3c';g.fillRect(0,0,556,149);g.fillRect(0,496,w,204);g.fillRect(0,151,363,77)
  lettersAt(g,'SELECT CART LOCATION',23,82,35,'#e7f5fc','left',497)
  g.fillStyle='#0e5785';g.fillRect(17,157,334,51)
  g.fillStyle='#abec81';g.fillRect(17,157,14,51)
  lettersAt(g,regionModes[data.modeId],51,185,30,'#ecf8ff','left',290)
  for(const i of renal?[0,2]:[0,1,2]){
   let x=36+i*356,b=data.sideId===i
   g.fillStyle=b?'#117591':'#083255';g.fillRect(x,518,332,116)
   g.lineWidth=b?6:3;g.strokeStyle=b?'#96ffba':'#548eae';g.strokeRect(x,518,332,116)
   if(b){g.fillStyle='#8dec8b';g.fillRect(x+1,519,10,114)}
   lettersAt(g,sideEn[i],x+166,575,32,'white','center',308)
  }
  lettersAt(g,'‹  ANATOMY',17,671,26,'#b6e3ea','left')
 }
 for(let i=0;i<3;i++){
  const x=560+i*181
  g.fillStyle=i===2&&data?.enabler!=null?'#168c7a':'#0f4072'
  g.fillRect(x,12,173,130);g.strokeStyle='#5295bc';g.lineWidth=2;g.strokeRect(x,12,173,130)
  lettersAt(g,['DEPLOY FOR','STERILE','ENABLE'][i],x+86,55,23,'#e3f8ff','center',155)
  lettersAt(g,['DOCKING','STOW','JOYSTICKS'][i],x+86,92,23,'#e3f8ff','center',158)
 }
 if(data?.stop){g.fillStyle='#941d26e9';g.fillRect(0,228,w,170);lettersAt(g,'STOP',560,312,95)}
 phScreen.needsUpdate=true;invalidate()
}
function pendantCam(wide=false){
 if(wide)viewLocal(film.root,[.014,1.506,-2.08],[0,1.196,-1.65],36,true)
 else viewLocal(film.root,[.002,1.341,-1.713],[0,1.257,-1.561],39,true)
}
function floorCamera(){fly([1.655,2.952,-.874],[-.297,.762,.264],73,true)}
function panelHit(uv){
 if(!uv)return
 const x=uv.x,y=uv.y
 if(y>=.012&&y<.209&&x>=.497&&x<.984)return ['deploy','stow','enable'][clamp(Math.floor((x*1120-556)/181),0,2)]
 if(S.modeId<0&&x>=.009&&x<.315&&y>=.286&&y<.861)return 'mode:'+clamp(Math.floor((y*700-201)/66),0,5)
 if(S.modeId>=0&&y>=.733&&y<.916&&x>.024&&x<.976){let i=clamp(Math.floor((x*1120-24)/356),0,2);if(i!==1||S.modeId!==4)return 'side:'+i}
 if(S.modeId>=0&&y>=.924&&x<.275)return 'choose'
}
function choosePanel(uv){
 if(S.off||S.stop)return say(S.off?'屏幕已关闭，请再按一次电源键':'急停已按下，请再按一次解除',true)
 const key=panelHit(uv)
 if(!key)return say('这里没有按键，请按屏幕上的蓝色选项')
 const [v,i]=key.split(':');driveStage.action(v,+i)
}
function setAim(){
 const p=portals[1].g.position
 const x=p.x+S.dx,z=p.z+S.dz
 crosshair.position.set(x,siteY(op,x,z)+.0019,z)
 alignLayer.visible=true
}
// Move the rails clear of the field while aligning. Keep the fourth rail parked high
// in the three-arm case, independent of the number of active trocars.
function clearApproach(t){
 for(const [i,c] of film.controllers.entries()){
  c.move(V((i-1.5)*.441,1.404+.055*(i%2),.55+.21*(i%2)),t,3)
 }
}
function targetCam(){
 // Keep the shafts apart from their skin contacts and reserve room for the pendant.
 const centre=portals[1].g.position
 const offset=isXR()?0:Math.min(.093,.048*camera.aspect)
 const p=world(patient,(op?-.049:.006)+offset,centre.y+.031,op?.449:.444)
 const e=p.clone().add(op?V(.013,.516,.351):V(0,.36,.415))
 alignCam.position.copy(e);alignCam.lookAt(p);alignCam.updateMatrixWorld()
 if(isXR())return
 fly(e,p,38,true)
}
function armDriveView(){
 viewLocal(film.root,[-.004,1.545,-2.14],[0,1.20,-1.656],33,true)
}
function driveSurface(){
 const active=S.enabler!=null
 return '<section class="drivepanel panelbox"><div class="row between"><h3>双手定位</h3>'+btn('info:hold','放大实物图','linkbtn')+'</div>'+
 '<div class="realControl"><img alt="车尾控制器实拍" draggable="false" src="'+refPhotos.hold.src+'">'+
 btn('enable','使能 Q',active?'selected':'','data-latch="1" id="enableKey" aria-label="按住使能 Q"')+
 '<div class="dpad">'+['←','→','↑','↓'].map((t,i)=>btn('nav:'+i,t,'dkey k'+i,'data-latch="1" aria-label="'+moveLabels[i]+'"')).join('')+'</div></div>'+
 '<small class="dim">按住 Q 配合方向键，或双手按图操作</small>'+
 '<div class="row between"><small id="driveState">等待双手操作</small>'+btn('x:confirm','确认位置','linkbtn')+'</div><progress id="acquire" max=".55" value="0"></progress></section>'
}
function driveManip(z,ctx){
 if(!ctx.uv)return
 const k=panelHit(ctx.uv);if(k==='enable')driveStage.press('enable',ctx)
}
const driveStage={
 init(){
  S.phase='place';S.modeId=-1;S.sideId=-1;S.destination=-1;S.pulled=false;S.off=false;S.stop=false;S.started=false;S.fullPad=false
  S.dx=op?.101:.095;S.dz=op?-.078:.061;S.aimed=0;S.enabler=null;S.stick=null;S.dir=[0,0];S.traveled=0;S.checked=false
 },
 progress(){return Math.min(3,S.step+1)+' / 3'},
 prompt(){
  if(S.phase==='place')return pushPrompt()
  if(S.phase==='settings')return S.modeId<0?'在车尾屏幕选择手术区域':S.sideId<0?'在车尾屏幕选择患者入路':'确认入路后按下对接键'
  if(S.phase==='laser')return '双手同时操作，把十字激光对准镜头切口'
  return '平台车定位操作结束'
 },
 show(reframe){
  const a=S.phase
  this.release();places.visible=a==='place';alignLayer.visible=a==='laser'||a==='complete'
  if(a==='place'||S.push?.sealed&&!S.push.skipped)placePush();else placeCart(op?'renal':'prostate')
  procedureBed.visible=alignLayer.visible;bedPatient.visible=!procedureBed.visible
  setPorts(alignLayer.visible?activeArms():0)
  if(alignLayer.visible)clearApproach(1)
  else armSet('stow')
  paintPad(S);wireBench.visible=false
  if(a==='place'){
   pushShow(reframe)
  }else if(a==='settings'){
   hit(pendant,'x:lcd','触摸屏',{priority:.07})
   for(let k of pendantKeys){
    const i=Number(k.userData.hotkey.slice(1))-1
    if(i)hit(k,'x:control:'+i,padNames6[i],{deep:true})
   }
   if(reframe)pendantCam(S.fullPad)
  }else if(a==='laser'){
   setAim()
   if(isXR()){
    armDriveView();hit(pendant,'enable','按住 ENABLE JOYSTICKS',{latch:true})
    for(let k of pendantKeys)if(k.userData.hotkey==='K04')hit(k,'stick','方向控制器',{latch:true,deep:true})
    targetCam()
   }else if(reframe)targetCam()
  }else {setAim();if(reframe)targetCam()}
 },
 drag:pushDrag,
 action(v,i,ctx={}){
  if(S.phase==='place')return pushAction(v)
  if(S.phase==='settings'){
   if(v==='pad'){S.fullPad=!S.fullPad;refresh(true,false);return}
   if(v==='control'){
    if(i===1)S.stop=!S.stop
    else if(i===5)S.off=!S.off
    else say(padNames6[i]);paintPad(S);return
   }
   if(v==='lcd')return choosePanel(ctx.uv)
   if(S.off||S.stop)return say(S.off?'屏幕已关闭，请再按一次电源键':'急停已按下，请再按一次解除',true)
   if(v==='mode'){S.modeId=i;S.sideId=-1;S.fullPad=false;refresh(true);return}
   if(v==='side'){
    if(S.modeId===4&&i===1)return say('肾区只能选患者左侧或右侧',true)
    S.sideId=i;refresh(false);return
   }
   if(v==='choose'){S.modeId=S.sideId=-1;refresh(false);return}
   if(v==='stow'){S.modeId=S.sideId=-1;armSet('stow');refresh(false);return}
   if(v==='enable')return say('先按 DEPLOY FOR DOCKING 完成对接',true)
   if(v==='deploy'){
    if(S.modeId<0||S.sideId<0)return say(S.modeId<0?'先选手术区域，再按对接键':'先选患者入路，再按对接键',true)
    this.deploy(false);return
   }
  }
  if(v==='confirm'&&S.phase==='laser')this.lock(false)
  if(v==='finish'&&S.phase==='complete')finishStage('平台车位置、系统设置和激光定位已结算')
 },
 deploy(skip){
  const ok=S.modeId===(op?4:5)&&S.sideId===(op?0:2)&&!skip
  const note=op?'RENAL · PATIENT RIGHT':'PELVIC · PATIENT LEFT'
  logAnswer('区域与入路',10,ok,(ok?'对接完成　':'应选 ')+note,skip)
  S.modeId=op?4:5;S.sideId=op?0:2;S.off=S.stop=false
  if(isXR())armDriveView();else proCamera()
  animate(skip?340:1520,t=>{if(t<.6){for(let i=0;i<4;i++)poseRail(i,'stow',1-t/.6)}else clearApproach((t-.6)/.4)},()=>{
   S.phase='laser';S.step=2;refresh(true)
  })
 },
 press(v,ctx){
  if(S.phase!=='laser'||screen||motion)return
  const id=ctx.id
  if(v==='enable'&&id!==S.stick){
   if(ctx.source==='xr'&&ctx.uv&&panelHit(ctx.uv)!=='enable'){say('请按住屏幕右上角的 ENABLE JOYSTICKS');return}
   S.enabler=id
  }
  if((v.startsWith('nav:')||v==='stick')&&id!==S.enabler){
   S.stick=id;S.dir=v==='stick'?[0,0]:[[-1,0],[1,0],[0,-1],[0,1]][+v.split(':')[1]]
  }
  paintPad(S);this.indicate()
 },
 release(id){
  if(!S||current!==8)return
  if(id==null||S.enabler===id)S.enabler=null
  if(id==null||S.stick===id){S.stick=null;S.dir=[0,0]}
  if(S.phase==='laser'){this.indicate();paintPad(S)}
 },
 key(k,isDown){
  if(S.phase!=='laser')return
  if(k==='KeyQ'){if(isDown)this.press('enable',{id:'keyQ'});else this.release('keyQ')}
  if(dirCodes[k]){
   const dirs=Object.keys(dirCodes).filter(a=>pressedKeys.has(a))
   if(!dirs.length)this.release('arrows')
   else {S.dir=dirs.reduce(([x,y],a)=>[x+dirCodes[a][0],y+dirCodes[a][1]],[0,0]);S.stick='arrows'}
  }
 },
 indicate(){
  if(!S)return
  const enable=S.enabler!=null,dual=enable&&S.stick!=null
  if($('enableKey'))$('enableKey').classList.toggle('selected',enable)
  if($('driveState')){
   const status=dual?'双手控制中':enable?'已使能，操作方向盘':S.started?'光标已停止':'等待双手操作'
   if($('driveState').textContent!==status)$('driveState').textContent=status
  }
  if($('acquire'))$('acquire').value=S.aimed
 },
 tick(dt){
  if(S.phase!=='laser')return
  const engaged=S.enabler!=null&&S.stick!=null&&S.stick!==S.enabler
  if(engaged){
   let [x,y]=S.dir
   if(Math.hypot(x,y)>.14){
    S.dx=clamp(S.dx+x*dt*.078,-.15,.195)
    S.dz=clamp(S.dz+y*dt*.078,-.139,.131)
    S.traveled+=Math.hypot(x,y)*dt;S.started=true
    setAim();invalidate()
   }
  }
  if(S.started&&Math.hypot(S.dx,S.dz)<=.013){
   S.aimed+=dt
   if(S.aimed>=.55)return this.lock(false)
  }else S.aimed=0
  this.indicate()
 },
 lock(skip){
  if(S.phase!=='laser')return
  const ok=!skip&&S.started&&Math.hypot(S.dx,S.dz)<=.013
  this.release();S.phase='complete';S.step=3
  logAnswer('十字激光',10,ok,ok?'激光对准成功':(op?'镜头位在三处圆孔中间':'镜头位在交叉切口处'),skip)
  refresh(true,false)
 },
 skip(){
  if(S.phase==='place')finishPush(true)
  else if(S.phase==='settings')this.deploy(true)
  else if(S.phase==='laser')this.lock(true)
  else this.action('finish')
 },
 ui(){
  const pass=btn('pass','跳过本项','minor')
  if(S.phase==='place')return pushTools()
  if(S.phase==='settings'){
   const options=S.modeId<0?regionZh.map((a,i)=>btn('x:mode:'+i,a+'　'+regionModes[i])):(S.modeId===4?[0,2]:[0,1,2]).map(i=>btn('x:side:'+i,sideZh[i],i===S.sideId?'selected':''))
   return (expanded?side('屏幕选项','<div class="options">'+options.join('')+'</div>'):'')+dockBar(btn('x:pad',S.fullPad?'放大屏幕':'查看手控器')+btn('toggle','辅助选项')+(S.modeId>=0?btn('x:choose','重选区域'):'')+pass+(S.sideId>=0?btn('x:deploy','对接','primary'):''))
  }
  if(S.phase==='laser')return driveSurface()+dockBar(pass)
  return dockBar(btn('x:finish','完成操作','primary'))
 }
}

