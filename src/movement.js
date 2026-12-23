// Player locomotion. Changing focus turns the head without moving the feet.
const eyeLevel=1.486,navUp=V(0,1,0),padActions=new Map()
const standPoint=()=>camera.getWorldPosition(V())
const metric=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pushPhase=()=>!!S&&!S.done&&((current===5&&S.mode==='bed'&&poseDesc().tag==='cart')||(current===8&&S.phase==='place'))
const pushing=()=>pushPhase()&&S.push?.grip
const walkingStage=()=>!!S&&!S.done&&(current===0||current===5&&S.mode!=='pose'||pushPhase())
const distanceTo=obj=>metric(standPoint(),spotPos(obj))
const clampFoot=(v,x,z)=>{v.x=clamp(v.x,-x,x);v.z=clamp(v.z,-z,z);return v}
function localStep(d){
 const v=S.foot?.clone()||standPoint(),p=v.clone()
 for(const a of ['x','z']){
  const q=p.clone();q[a]+=d[a]
  clampFoot(q,supplyRoom.visible?2.892:orSpace.x-.24,supplyRoom.visible?3.18:orSpace.z-.24)
  if(!walkBlocked(q,p))p.copy(q)
 }
 return p
}
function footInit(){
 if(S.foot)return
 S.foot=current===0?V(-2.36,eyeLevel,-.36):current===5?V(-2.529,eyeLevel,-2.73):V(-3.452,eyeLevel,-.887)
}
function footSave(){
 if(!S||!walkingStage()||pushing())return
 if(!S.foot)return
 S.foot.copy(standPoint());S.foot.y=eyeLevel
}
function watchFromHere(point,reframe=false,wait=0){
 footInit()
 if(isXR()&&xrFrames&&S.placedXR===renderer.xr.getSession()&&!reframe)return
 let eye=S.foot.clone()
 const d=spotPos(point)
 if(metric(eye,d)<.115)d.z-=.119
 if(isXR()){
  S.placedXR=renderer.xr.getSession()
  if(xrFrames&&reframe&&S.placedOnce)eye=standPoint()
  S.placedOnce=true
 }
 if(!isXR()&&S.stoop)eye.y=.923
 if(!isXR()&&metric(eye,d)<1.37&&d.y>.5&&d.y<1.6)d.y-=.028
 if(!turnTo(eye,d,wait))fly(eye,d,64,true)
}
function nearCart(){
 const v=stock.cart.worldToLocal(standPoint())
 return world(stock.cart,clamp(v.x,-.59,.59),.944,clamp(v.z,-.292,.292))
}
function navGoal(){
 if(!walkingStage())return null
 if(pushPhase())return pushing()?{p:bayPoint(),name:'停靠区',reach:.21}:{p:handlePoint(),name:'车把',reach:1.04}
 if(current===0){
  if(S.held>=0)return S.read?{p:world(stock.cart,.103,.94,.024),name:'推车',reach:1.16}:{p:world(stock.reader,0,.302,0),name:'读签器',reach:1.13}
  if(S.view==='focus'&&S.focus>=0)return {p:world(stock.hitSlots[S.focus],0,0,.19),name:S.goods[S.focus].slot+' '+S.goods[S.focus].name,reach:1.16}
  if(S.view==='cart')return {p:world(stock.cart,0,1,0),name:'推车',reach:1.16}
  const x=S.view==='surg'?.608:S.view==='robot'?-1.68:-.3
  return {p:world(stock.rack,x,1.104,.24),name:S.view==='surg'?cabNames[1]:S.view==='robot'?cabNames[0]:'用物柜',reach:1.16}
 }
 if(S.mode==='cabinet'&&!S.review&&S.held<0){
  if(Number.isInteger(S.cabFocus))return {p:world(cabinetFrames[S.cabFocus].slot,0,0,.209),name:S.poseData[S.cabFocus][0],reach:1.23}
  return {p:world(cushionStand,.445,1.44,.267),name:'体位垫柜',reach:1.23}
 }
 if(S.mode==='bed'){
  const {tag,k}=poseDesc()
  if(tag==='done')return {p:world(bodyRoot,0,.29,.16),name:'手术床',reach:1.25}
  if(k<0||S.held===k)return {p:world(poseZones[tag]),name:'床旁操作点',reach:1.25}
  const pick=bedTagHits.find(([index])=>index===k)
  if(pick)return {p:world(pick[1]),name:S.poseData[k][0],reach:1.21}
 }
 return {p:world(bedTop),name:'体位用品车',reach:1.18}
}
function faceNext(allowXR=false,wait=0){
 if(pushing()){pushCamera();return}
 const a=navGoal();if(a)watchFromHere(a.p,allowXR,wait)
}
function canReach(obj,dist,name){
 const d=distanceTo(obj)
 if(d<=dist+.0001)return true
 say('离'+name+'还差 '+Math.max(.1,d-dist).toFixed(1)+' 米，请走近再操作',true);tone(330)
 return false
}
function reachShelf(i){
 const a=world(stock.hitSlots[i],0,0,.19)
 if(canReach(a,1.16,'货柜'))return true
 S.focus=i;S.view='focus';const t=msg.textContent;refresh(false,false);say(t,true);return false
}
function reachBedItem(i){
 if(!cabinetFrames[i]||!S.poseData[i])return false
 const a=world(cabinetFrames[i].slot,0,0,.209)
 if(canReach(a,1.23,'体位垫柜'))return true
 S.cabFocus=i;const t=msg.textContent;refresh(false,false);say(t,true);return false
}
function pressPad(cmd,ctx){
 if(!cmd.startsWith('mv:')){lesson?.press?.(cmd,ctx);return}
 if(!walkingStage()||screen||motion)return
 const k=cmd.slice(3);padActions.set(ctx.id,k)
 ctx.el?.classList.add('pressed')
}
function releasePad(id){
 if(id==null)padActions.clear()
 else if(padActions.has(id))padActions.delete(id)
 for(const b of document.querySelectorAll('.footkeys .pressed'))if(![...padActions.values()].includes(b.dataset.do.slice(3)))b.classList.remove('pressed')
}
function footUI(){
 if(!walkingStage()||isXR()||S.review)return ''
 const moving=pushing()
 const keys=(moving?['Q','W','E','A','S','D']:['W','A','S','D']).map(key=>btn('mv:'+key,({Q:'↶',E:'↷',W:'↑',A:'←',S:'↓',D:'→'})[key]+'<small>'+key+'</small>','walk'+key,'data-latch="1" aria-label="'+({Q:'向左转',E:'向右转',W:'前进',A:'左移',S:'后退',D:'右移'})[key]+'"')).join('')
 return '<div class="footkeys '+(moving?'pushing':'')+'"><div id="walklabel" class="walklabel"></div>'+keys+'</div>'
}
function showMetric(){
 const b=$('walklabel')
 if(!b||screen||!walkingStage())return
 const a=navGoal()
 if(!a)return
 let d=metric(a.p,pushing()?S.push.at:standPoint())
 let good=pushing()?bayReady():d<=a.reach
 if(current===0&&S.held>=0&&S.read){d=distanceTo(nearCart());good=d<=.952}
 if(current===0&&S.held<0&&hover?.cmd.startsWith('x:pick:')){const i=+hover.cmd.slice(7);a.p=world(stock.hitSlots[i],0,0,.19);a.name=S.goods[i].slot+' '+S.goods[i].name;d=distanceTo(a.p);good=d<=1.16}
 const f=camera.getWorldDirection(V()),p=a.p.clone().sub(standPoint())
 const r=Math.atan2(-f.z*p.x+f.x*p.z,f.x*p.x+f.z*p.z)
 const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(r*4/PI)+8)%8]
 const text=pushing()?pushCaption():good?'可操作 · '+a.name:arrow+' '+a.name+'  '+d.toFixed(1)+' m'
 if(b.textContent!==text)b.textContent=text
 b.classList.toggle('inrange',good)
 const task=hud.querySelector('.task span:last-child'),line=lesson.prompt()
 if(task&&task.textContent!==line)task.textContent=line
}
function padHeld(key){return pressedKeys.has('Key'+key)||[...padActions.values()].includes(key)}
function movementTick(dt){
 if(!walkingStage()||screen||motion)return false
 showMetric()
 if(isXR())return true
 const x=+padHeld('D')-padHeld('A'),z=+padHeld('S')-padHeld('W'),r=pushing()?+padHeld('Q')-padHeld('E'):0
 if(pushing()){
  if(x||z||r)drivePush(x,z,r,dt)
  return true
 }
 if(!x&&!z&&!r)return true
 flight=null;clearHint();camera.getWorldDirection(lookDir);lookDir.y=0;lookDir.normalize()
 const delta=V(-lookDir.z,0,lookDir.x).multiplyScalar(x).addScaledVector(lookDir,-z).normalize().multiplyScalar(dt*(S.stoop?.789:1.43))
 const p=localStep(delta)
 const moved=p.distanceTo(S.foot)
 if(moved<.0001&&!r)return true
 S.foot.copy(p)
 const ray=camTarget.clone().sub(camera.position).applyAxisAngle(navUp,r*dt*1.56)
 if(S.stoop)p.y=.923
 cameraAt(p,p.clone().add(ray),viewFov)
 if(current===0&&!personnel.find(a=>a.root===instructor)?.parked)yieldWay(instructor)
 return true
}
function viewAction(key){
 if(key==='crouch'&&walkingStage()&&!pushing()){
  S.stoop=!S.stoop;faceNext();renderUI()
 }else if(key==='focus')faceNext(true)
}
function motionPanel(){
 if(!walkingStage())return ''
 return '<div class="tools">'+(pushing()?btn('x:angle',S.push.first?'俯视':'跟车','minor'):btn('foot:crouch',S.stoop?'站起 C':'俯身 C','minor'))+btn('foot:focus',ico('view')+(pushing()?'回正':'转向目标')+(isXR()?'':' R'),'minor')+'</div>'
}


let heldTransit=null
function releaseHeldItem(){if(heldTransit){heldTransit.removeFromParent();heldTransit=null}}
function placeHeld(parent,obj,localTo,tilt,ms,done,finalScale=1){
 const start=hand.visible?hand.getWorldPosition(V()):standPoint().add(V(0,-.311,0))
 const from=parent.worldToLocal(start),end=arrV(localTo)
 hideHeld();releaseHeldItem()
 heldTransit=add(parent,obj)
 const oldQ=hand.getWorldQuaternion(new T.Quaternion()).premultiply(parent.getWorldQuaternion(new T.Quaternion()).invert())
 const newQ=new T.Quaternion().setFromEuler(tilt.isEuler?tilt:new T.Euler(tilt,0,0))
 animate(ms,t=>{
  obj.userData.travel=t
  obj.position.copy(from).lerp(end,t);obj.position.y+=Math.sin(PI*t)*.079
  obj.quaternion.copy(oldQ).slerp(newQ,t)
  obj.scale.setScalar(mix(.628,finalScale,t))
 },()=>{releaseHeldItem();done()})
}
function carryItem(obj,size=.165,angle=-.24){
 heldObject(obj,size,angle)
 if(!isXR()){hand.position.set(.13,-.105,-.41);hand.rotation.set(1.02,-.1,.05)}
 holdAnim=null
}
// Taking, returning and scanning never rotate the player's head. R is opt-in.
function refreshCarry(speakStep=true){
 flight=null
 refresh(false,speakStep)
}
const suspendedLights=suite.children.filter(o=>o.children.some(q=>q.name==='手术无影灯'))
function lightsFree(visible){for(const lamps of suspendedLights)lamps.visible=visible}
function leavePush(){
 lightsFree(true)
 if(typeof parkingGrid!=='undefined')parkingGrid.visible=false
 if(S?.push){
  if(S.push.grip&&!S.push.sealed)S.foot=isXR()?standPoint():feetBehind(S.push)
  S.push.grip=false;S.push.drag=null
 }
}


// Score against cart transform, not the selected label or animation time.
// The Xi mast is 1.31 m behind the original rig origin.
const parkingGrid=group(filmRoom),bayBed=V(1.458,0,-.824)
parkingGrid.visible=false;parkingGrid.name='体位用品车 · 床边停靠区'
const bayFill=new T.MeshBasicMaterial({color:0x018980,transparent:true,opacity:.224,depthWrite:false})
box(parkingGrid,1.008,.004,1.039,0,.011,0,bayFill)
for(const s of [-1,1])for(const t of [-1,1]){
 box(parkingGrid,.265,.008,.033,s*.38,.018,t*.5,flat(0x43e0cf),.003)
 box(parkingGrid,.033,.008,.257,s*.493,.018,t*.382,flat(0x43e0cf),.003)
}
parkingGrid.position.copy(bayBed)
const bedGrip=zone(bedCart,'推车扶手',.28,.261,.599,-.493,.895,0)
const pushFocus=zone(parkingGrid,'床旁',.872,.128,.943,0,.1,0)
const bedTravel={o:bedCart,w:1.111,l:.617,margin:.146,p:bedCart.position.clone()}
travelBlocks.or.push(bedTravel,{o:patient,w:.905,l:2.385,p:V(-.063,0,.272),margin:.15})
function bayPoint(){
 if(current===5)return bayBed.clone()
 const [x,,z,yaw]=op?layout.renal:layout.prostate
 return V(x-1.31*Math.sin(yaw),0,z-1.31*Math.cos(yaw))
}
const angleDiff=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
function makePush(){
 if(S.push)return S.push
 const cart=current===5
 return S.push={cart,at:cart?V(-1.209,0,-2.142):V(layout.park[0]-1.31,0,layout.park[2]),yaw:cart?0:PI/2,grip:false,first:false,trail:0,turn:0,obstacle:false,drag:null,sealed:false}
}
function angleLeft(){return current===5?0:angleDiff(S.push.yaw,op?PI/2:0)}
function bayReady(){
 const p=S.push
 return !!p&&p.trail>.23&&metric(p.at,bayPoint())<=(p.cart?.241:.211)&&Math.abs(angleLeft())<=rad(13)
}
function placePush(){
 const p=makePush()
 if(p.cart){
  bedCart.position.copy(p.at);bedCart.rotation.y=p.yaw;bedTravel.p.copy(p.at)
  const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw))
  bedTravel.w=1.111*c+.617*s;bedTravel.l=1.111*s+.617*c
  bedCart.updateWorldMatrix(true,true)
 }else{
  film.root.position.copy(p.at).add(V(0,0,1.31).applyAxisAngle(navUp,p.yaw))
  film.root.rotation.y=p.yaw;film.root.updateWorldMatrix(true,true)
 }
}
function handlePoint(){
 const p=makePush()
 return p.cart?world(bedGrip):world(driveTarget)
}
function feetBehind(p){
 const back=p.cart?V(-.831,0,0):V(0,0,-.878)
 return clampFoot(back.applyAxisAngle(navUp,p.yaw).add(p.at).setY(eyeLevel),orSpace.x-.26,orSpace.z-.26)
}
function pushCamera(){
 const p=S.push,a=p.at
 lightsFree(!p.grip||p.first||isXR())
 if(!p.grip)return watchFromHere(handlePoint(),false)
 if(isXR()){
  const e=feetBehind(p),target=handlePoint()
  watchFromHereXR(e,target)
  return
 }
 if(p.first){
  const f=V(0,0,1).applyAxisAngle(navUp,p.yaw+(p.cart?PI/2:0))
  const e=feetBehind(p).setY(1.664)
  fly(e,a.clone().addScaledVector(f,1.219).setY(.837),71,true)
 }else{
  const focus=a.clone().lerp(bayPoint(),.263)
  const x=clamp(focus.x,-2.434,2.68),z=clamp(focus.z+.09,-2.225,1.32)
  fly([x,2.926,z+1.68],[x,.693,z],69,true)
 }
}
function watchFromHereXR(e,t){
 if(!S.push.xrHead){
  S.push.xrHead=standPoint().clone()
  S.push.xrAt=S.push.at.clone()
 }
}
function pushCaption(){
 const p=S.push
 if(p.obstacle)return '受阻 · 调整方向'
 if(bayReady())return '已到位 · 可提交'
 const d=metric(p.at,bayPoint()),err=angleLeft()
 if(!p.cart&&d<.55&&Math.abs(err)>rad(13))return (isXR()?(err>0?'↶ 左转 ':'↷ 右转 '):(err>0?'↶ Q ':'↷ E '))+Math.round(Math.abs(err)*180/PI)+'°'
 return (p.cart?'床旁 ':'停靠区 ')+d.toFixed(1)+' m'
}
function pushReadout(){
 if(!S?.push||!pushPhase())return
 if(bayReady()&&msg.className==='problem')msg.className=''
 const p=S.push,display=$('parkReadout')
 const ready=bayReady(),d=metric(p.at,bayPoint()),deg=angleLeft()*180/PI
 const status=ready?'已到位，点击提交':p.obstacle?'前方有障碍，请调整方向':p.cart?'距床旁 '+d.toFixed(2)+' m':'距目标 '+d.toFixed(2)+' m'+(Math.abs(deg)>13?(deg>0?'　↶ ':'　↷ ')+Math.round(Math.abs(deg))+'°':'　朝向正确')
 if(display&&display.textContent!==status){display.textContent=status;display.parentElement.classList.toggle('ready',ready)}
 $('parkingSubmit')?.classList.toggle('attn',ready)
 if(isXR()&&p.lastStatus!==status){p.lastStatus=status;drawXR()}
}
function collisionPush(q,yaw){
 const cart=S.push.cart
 const w=cart?.522:.468,l=cart?.31:.501
 const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw))
 const rw=w*c+l*s,rl=w*s+l*c
 if(Math.abs(q.x)+rw>orSpace.x-.22||Math.abs(q.z)+rl>orSpace.z-.22)return true
 if(Math.abs(q.x+.063)<rw+.428&&Math.abs(q.z-.272)<rl+1.115)return true
 for(const b of travelBlocks.or){
  if(b===bedTravel||b.o===patient)continue
  if(Math.abs(q.x-b.p.x)<rw+.5*b.w&&Math.abs(q.z-b.p.z)<rl+.5*b.l)return true
 }
 return false
}
function drivePush(dx,dz,rot,dt,drag=false){
 if(!pushing()||motion||screen)return
 const p=S.push,old=p.at.clone(),yaw=p.yaw
 const input=V(dx,0,dz),dist=metric(bayPoint(),old)
 if(!drag){
  if(input.length()>1)input.normalize()
  const speed=pressedKeys.has('ShiftLeft')?.313:dist<.487?.48:1.038
  if(isXR()){
   const f=camera.getWorldDirection(V());input.applyAxisAngle(navUp,Math.atan2(-f.x,-f.z))
  }else if(p.first)input.applyAxisAngle(navUp,(p.cart?PI/2:0)+yaw+PI)
  input.multiplyScalar(dt*speed)
 }
 const steps=Math.max(1,Math.ceil(input.length()/.043))
 input.divideScalar(steps);rot=clamp(rot,-1,1)*dt*1.294/steps
 p.obstacle=false
 for(let k=0;k<steps;k++){
  const theta=p.yaw+rot
  if(rot&&!collisionPush(p.at,theta)){p.yaw=theta;p.turn+=Math.abs(rot)}
  for(const axis of ['x','z']){
   if(Math.abs(input[axis])<1e-6)continue
   const q=p.at.clone();q[axis]+=input[axis]
   if(!collisionPush(q,p.yaw))p.at.copy(q)
  }
 }
 const move=p.at.distanceTo(old)
 p.obstacle=move<.00001&&Math.abs(p.yaw-yaw)<.00001&&(dx!==0||dz!==0||rot!==0)
 p.trail+=move
 placePush()
 if(isXR()){
  const rel=standPoint().sub(old),delta=p.yaw-yaw
  const newEye=rel.clone().applyAxisAngle(navUp,delta).add(p.at)
  rig.position.add(newEye.sub(standPoint()));rig.updateMatrixWorld(true)
 }else pushCamera()
 showMetric();pushReadout();invalidate()
}


function pushShow(reframe){
 const p=makePush()
 placePush();parkingGrid.visible=p.cart;places.visible=!p.cart
 if(!p.cart)for(let i=0;i<goalHits.length;i++){
  const mark=goalHits[i];pin(mark,spotNames[i],'','',[0,-36])
 }
 if(p.cart)pin(pushFocus,'床旁停靠区','','',[0,-27])
 const grab=p.cart?bedGrip:driveTarget
 if(!p.grip){
  hit(grab,'x:grip','握住车把',{priority:.09})
  pin(grab,'握住车把','x:grip','active',[0,-22])
 }else{
  hit(grab,'x:drag','拖动推车',{drag:true,priority:.13})
  hit(p.cart?bedTop:baseDriveZone,'x:drag','拖动推车',{drag:true})
  if(!p.first)pin(grab,'握持中','','active',[0,-17])
 }
 if(reframe)pushCamera()
 pushReadout()
}
function pushTools(){
 const p=S.push
 const help=p.cart?'':btn('info:'+(op?'renalRoom':'pelvis'),'站位图','minor push-more')
 const skip=btn('pass','跳过本项','minor')
 if(!p.grip)return dockBar(help+skip+btn('x:grip','握住车把','primary'))
 return dockBar(help+skip+btn('x:release','松开')+'<div class="cartstat"><b id="parkReadout">'+pushCaption()+'</b><small>'+(isXR()?'左摇杆推行 · 右摇杆转向':'WASD 推行　Q/E 转向')+'</small></div>'+btn('x:submit','提交','primary','id="parkingSubmit"'))
}
function finishPush(skip){
 if(!pushPhase())return
 const p=S.push
 if(!skip){
  if(!p.grip){say('请先握住车把');return}
  if(!bayReady()){
   const near=metric(p.at,bayPoint())<.212
   say(near?'请调整车头朝向，再点击提交':'车辆未到正确位置，请继续推行',true)
   return
  }
 }
 clearTargets()
 p.grip=false;p.sealed=true;p.skipped=!!skip
 const travel=p.trail.toFixed(2)+' 米'
 let note=skip?'未到位提交，该项 0 分':'手动推行 '+travel+'，已到位提交'
 if(isXR())footSave()
 else S.foot=feetBehind(p)
 pressedKeys.clear();releasePad()
 if(!skip)tone()
 parkingGrid.visible=places.visible=false
 lightsFree(true);clearTimeout(feedbackTimer);msg.className='';msg.textContent=''
 if(p.cart){
  S.itemScore=skip?0:S.pendingScore;S.cartSubmitted=!skip
  const excess=sumArray(S.qty)-S.matched
  const items='正确 '+S.matched+' / '+S.need+' 件'+(excess?'，多拿 '+excess+' 件':'')
  addEvent('体位用品与推车',S.itemScore,items+'，'+note,skip||S.skippedCab?'omit':S.matched===S.need?'ok':'miss')
  positionStage.bedNext(skip);return
 }
 S.destination=skip?-1:op
 addEvent('停靠位置',skip?0:10,spotNames[op]+'，'+note,skip?'omit':'ok')
 S.phase='settings';S.step=1;refresh(true)
}
function pushAction(v){
 const p=makePush()
 if(v==='grip'){
  if(p.grip||!canReach(handlePoint(),1.04,'车把'))return
  p.xrHead=null;p.xrAt=null
  p.grip=true;p.obstacle=false;p.drag=null;S.stoop=false;pressedKeys.clear();releasePad()
  refresh(true);pushReadout()
 }else if(v==='release'&&p.grip){
  p.grip=false;p.drag=null;pressedKeys.clear();releasePad()
  if(!isXR())S.foot=feetBehind(p);else footSave()
  refresh(true)
 }else if(v==='angle'&&p.grip){p.first=!p.first;pushCamera();renderUI();pushReadout()}
 else if(v==='submit'||v==='confirm')finishPush(false)
}
function pushDrag(cmd,x,y,dx,dy){
 if(!pushing()||cmd!=='x:drag')return
 if(S.push.first)return
 const scale=2*(camera.position.y-.875)*Math.tan(camera.fov*PI/360)/innerHeight
 drivePush(clamp(dx*scale,-.155,.155),clamp(dy*scale*1.22,-.155,.155),0,.05,true)
}
function pushPrompt(){
 return !pushing()?'走到车把旁，握住扶手':(current===5?'手动推到床旁，停稳后提交':'手动推到停靠区，调整车头并提交')
}
function poseLoadPoint(){
 let j=S.qty.slice(0,S.held).filter(Boolean).length
 return V((j%3-1)*.294,j<6?.867:.379,(Math.floor(j/3)%2-.5)*.208)
}

