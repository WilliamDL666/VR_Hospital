// One set of world-space actions for pointer, keyboard and tracked hands.
let zones=[],pins=[],hover=null,down=null,motion=null,flight=null,paintFrames=3,animNow=0,heldPress=null,lastFrame=0
let aimPointer=null
const raycaster=new T.Raycaster(),pressedKeys=new Set(),cursorPos=new T.Vector2(),lookDir=V(),camTarget=V(),baseEye=V()
const qaMode=location.hash==='#qa'
let headlessFast=false,elapsed=0,lastDistance=1.2,viewFov=45,panPointer=null,focusId='',feedbackTimer=0,dragged=false
const toastNode=document.createElement('div'),pointerNode=document.createElement('div')
toastNode.id='tooltip';pointerNode.id='spot';hot.append(toastNode,pointerNode)
function invalidate(n=2){paintFrames=Math.max(paintFrames,n)}
function clearHint(){if(current===3)previewTip('');for(const p of pins)p.dom.classList.remove('aimed');if(current===1&&hover)toolHover('');hint='';toastNode.className='';pointerNode.className='';hover=null;view.style.cursor=''}
function clearTargets(){
 zones=[];pins.forEach(p=>p.dom.remove());pins=[];clearHint()
}
function hit(obj,cmd,name,more={}){
 if(!obj)return
 let o={obj,cmd,name,...more};zones.push(o);return o
}
function pin(obj,name,cmd='',style='',offset=[0,0]){
 const el=document.createElement(cmd?'button':'div')
 el.className='worldtag '+style;el.textContent=name
 if(cmd){el.dataset.do=cmd;el.setAttribute('aria-label',name);el.type='button'}
 hot.appendChild(el);pins.push({obj,dom:el,offset});return el
}
function spotPos(o){return typeof o==='function'?o():o.isVector3?o.clone():world(o)}
function layoutPins(){
 hot.hidden=!!screen||isXR()
 if(hot.hidden)return
 for(let p of pins){
  const v=spotPos(p.obj).project(camera),x=(v.x*.5+.5)*innerWidth+p.offset[0],y=(.5-v.y*.5)*innerHeight+p.offset[1]
  p.dom.hidden=v.z< -1||v.z>1||x<6||x>innerWidth-6||y<14||y>innerHeight-12||!!motion
  if(!p.dom.hidden)p.dom.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px)'
 }
}
function matchesRay(ray){
 if(blockStage())return null
 let best=null
 for(const z of zones){
  const o=z.obj
  if(z.hide?.())continue
  o.updateWorldMatrix(true,false)
  const h=ray.intersectObject(o,z.deep===true)[0];if(!h)continue
  const d=h.distance-(z.priority||0)
  if(!best||d<best.d)best={...z,d,uv:h.uv,pt:h.point,object:h.object}
 }
 return best
}
function aimAt(x,y){
 const r=view.getBoundingClientRect()
 cursorPos.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);camera.updateMatrixWorld()
 raycaster.setFromCamera(cursorPos,camera);return matchesRay(raycaster)
}
function showHover(h,x,y){
 if(!h){clearHint();return}
 if(h.anatomy){clearHint();hover=h;view.style.cursor='pointer';return}
 if(current===1)toolHover(h.cmd)
 if(current===3)previewTip(h.cmd)
 if(hover?.cmd!==h.cmd)invalidate();hover=h
 const gap=reachGap(h.cmd),tagged=pins.find(p=>p.dom.dataset.do===h.cmd&&!p.dom.hidden)
 for(const p of pins)p.dom.classList.toggle('aimed',p===tagged)
 hint=gap>0?h.name+'　还差 '+Math.max(.1,gap).toFixed(1)+' m':(keyFires(h)?'E　':'')+h.name
 toastNode.textContent=hint;toastNode.style.left=clamp(x+18,6,innerWidth-238)+'px';toastNode.style.top=clamp(y-46,5,innerHeight-54)+'px'
 toastNode.className=tagged&&!(gap>0)?'':gap>0?'on far':'on';pointerNode.className=gap>0?'on far':'on';pointerNode.style.left=x+'px';pointerNode.style.top=y+'px';view.style.cursor=h.drag?'grab':'pointer'
}
function adjustFov(v){viewFov=v;camera.fov=clamp(360/PI*Math.atan(Math.tan(v*PI/360)*Math.max(1,1.57/camera.aspect)),12,101);camera.updateProjectionMatrix()}
function cameraAt(eye,target,fov){
 if(isXR()){viewFov=fov;xrStation(eye,target);return}
 camera.position.copy(eye);camTarget.copy(target);lastDistance=eye.distanceTo(target);camera.lookAt(target);adjustFov(fov)
 camera.updateMatrixWorld();invalidate()
}
function fly(eye,aim,fov=44,jump=false){
 eye=arrV(eye);aim=arrV(aim);baseEye.copy(eye)
 let start=performance.now(),d=camera.position.distanceTo(eye)
 flight=null;clearHint()
 if(current===7&&S?.previousChapter===7&&!jump&&!isXR()&&!headlessFast&&!screen){
  const dir=camera.getWorldDirection(V()),next=aim.clone().sub(eye).normalize()
  flight={start,span:clamp(385+d*185,385,965),from:camera.position.clone(),at:camTarget.clone(),to:eye,aim,a:viewFov,b:fov,dir,rot:new T.Quaternion().setFromUnitVectors(dir,next)}
  return
 }
 if(jump||isXR()||headlessFast||screen||d>1.64||d<.007||!lastFrame||S?.previousChapter!==current||matchMedia('(prefers-reduced-motion: reduce)').matches){
  cameraAt(eye,aim,fov)
 }else{
  flight={start,span:clamp(200+d*110,210,366),from:camera.position.clone(),at:camTarget.clone(),to:eye,aim,a:viewFov,b:fov}
 }
 if(S)S.previousChapter=current
}
// Feet stay put, the head turns through the shortest arc. Any look or step input cancels it.
function turnTo(eye,aim,wait=0){
 if(isXR()||headlessFast||screen||!lastFrame||S?.previousChapter!==current||camera.position.distanceTo(eye)>.012||matchMedia('(prefers-reduced-motion: reduce)').matches)return false
 const dir=v=>{const d=v.clone().sub(eye);return [Math.atan2(d.x,d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)),d.length()]}
 const a=dir(eye.clone().add(camera.getWorldDirection(V()))),b=dir(aim),yaw=Math.atan2(Math.sin(b[0]-a[0]),Math.cos(b[0]-a[0]))
 baseEye.copy(eye)
 flight={turn:[a[0],a[1],yaw,b[1]-a[1],b[2]],start:performance.now()+wait*1000,span:clamp(260+Math.hypot(yaw,b[1]-a[1])*270,280,900),to:eye.clone(),aim:aim.clone(),a:viewFov,b:64}
 return true
}
function finishFlight(){if(flight){cameraAt(flight.to,flight.aim,flight.b);flight=null}}
function animate(ms,update,end){
 if(motion)return
 clearHint();motion={ms,start:performance.now(),update,end};update(0);invalidate()
 if(headlessFast)finishMotion()
}
function finishMotion(){
 const v=motion;if(!v)return;motion=null;v.update(1);invalidate();v.end?.()
}
function stopAnimation(){motion=null;flight=null;invalidate()}
function cancelHolding(){dropPiece(false);releasePad();if(heldPress){heldPress.el?.style.removeProperty('--hold');heldPress=null}down=null;panPointer=null;lesson?.release?.();invalidate()}
function holdCmd(command,ctx,ms,el){
 if(!ms)return false
 if(heldPress)return true
 heldPress={command,ctx,ms,start:performance.now(),el}
 msg.className='holding';msg.textContent='按住不放';invalidate();return true
}
function releasePress(id){
 if(heldPress&&(id===undefined||heldPress.ctx.id===id)){
  let a=heldPress;a.el?.style.removeProperty('--hold');heldPress=null
  say('按住直到进度完成',true)
 }
}
function worldDown(h,ctx){
 if(!h)return false
 ctx={...ctx,hit:h,uv:h.uv,point:h.pt}
 if(h.latch){pressPad(h.cmd,ctx);return true}
 if(h.hold)return holdCmd(h.cmd,ctx,h.hold,null)
 return false
}
function orbit(dx,dy){
 if(pushing()&&!S.push.first)return
 if(lesson?.orbit?.(dx,dy)){invalidate();return}
 const f=V();camera.getWorldDirection(f)
 const sph=new T.Spherical().setFromVector3(f)
 sph.theta-=dx*.004;sph.phi=clamp(sph.phi+dy*.004,.02,PI-.02)
 const target=camera.position.clone().addScaledVector(f.setFromSpherical(sph),lastDistance)
 cameraAt(camera.position,target,viewFov)
}
function zoomBy(d){
 if(blockStage())return
 finishFlight()
 if(lesson?.zoom?.(d)){invalidate();return}
 adjustFov(clamp(viewFov*Math.exp(d*.00085),15,74));invalidate()
}
view.addEventListener('contextmenu',e=>e.preventDefault())
view.addEventListener('wheel',e=>{e.preventDefault();zoomBy(e.deltaY)},{passive:false})
view.addEventListener('pointerdown',e=>{
 if(blockStage()||isXR())return
 view.setPointerCapture(e.pointerId)
 const h=e.button===0?aimAt(e.clientX,e.clientY):null
 if(worldDown(h,{id:e.pointerId,source:'screen'}))return
 if(down)return
 flight=null
 down={h,x:e.clientX,y:e.clientY,oldX:e.clientX,oldY:e.clientY,id:e.pointerId,button:e.button};dragged=false
})
view.addEventListener('pointermove',e=>{
 if(blockStage()||isXR())return
 if(e.pointerType==='mouse')aimPointer={x:e.clientX,y:e.clientY}
 if(lesson?.pointer?.(e))return
 if(!down){if(e.pointerType==='mouse')showHover(aimAt(e.clientX,e.clientY),e.clientX,e.clientY);return}
 if(down.id!==e.pointerId)return
 const dx=e.clientX-down.oldX,dy=e.clientY-down.oldY
 if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)dragged=true
 down.oldX=e.clientX;down.oldY=e.clientY
 if(dragged){
  if(down.h?.drag)lesson?.drag?.(down.h.cmd,e.clientX,e.clientY,dx,dy)
  else orbit(dx,dy)
  clearHint()
 }
})
view.addEventListener('pointerleave',()=>{aimPointer=null;clearHint()})
window.addEventListener('pointerup',e=>{
 releasePad(e.pointerId);releasePress(e.pointerId);lesson?.release?.(e.pointerId)
 if(!down||down.id!==e.pointerId)return
 const a=down;down=null
 if(blockStage()||isXR()||a.button!==0)return
 const h=aimAt(e.clientX,e.clientY)
 if(dragged){
  if(a.h?.drag)lesson?.drop?.(a.h.cmd,h,e)
  return
 }
 if(h&&a.h?.cmd===h.cmd&&!a.h?.hold)doAction(h.cmd,{hit:h,uv:h.uv,point:h.pt,id:e.pointerId,source:'screen'})
})
window.addEventListener('pointercancel',()=>{cancelHolding();clearHint()})
window.addEventListener('blur',()=>{pressedKeys.clear();cancelHolding()})
function delegateBtn(e){return e.target.closest('[data-do]')}
for(let root of [hud,hot]){
 root.addEventListener('click',e=>{
  if(screen==='cases'&&caseOpen&&!isXR()&&!e.target.closest('.caseDropdown'))setCaseOpen(false)
  const b=delegateBtn(e);if(!b||b.disabled||b.dataset.latch||b.dataset.hold||isXR())return
  e.preventDefault();e.stopPropagation();doAction(b.dataset.do,{source:'ui',el:b})
 })
 root.addEventListener('pointerdown',e=>{
  const b=delegateBtn(e);if(!b||b.disabled||isXR())return
  if(b.dataset.hold||b.dataset.latch){
   e.preventDefault();b.setPointerCapture(e.pointerId)
   const ctx={source:'ui',el:b,id:e.pointerId,event:e}
   if(b.dataset.latch)pressPad(b.dataset.do,ctx)
   else holdCmd(b.dataset.do,ctx,+b.dataset.hold,b)
  }
 })
}
window.addEventListener('keydown',e=>{
 if(isXR()||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,textarea'))return
 if(screen==='changing'&&entryKey(e))return
 if(screen==='cases'&&caseKey(e))return
 if(e.key==='F1'){e.preventDefault();if(current>=0&&!videoOpen&&!screen)doAction('panel:help');return}
 if(e.key==='Escape'){if(!motion){if(screen)closeMenu();else if(current>=0){if(exam){back='';menu('help')}else menu('levels')}}return}
 if(e.repeat)return
 if(screen==='cases'&&['Digit1','Digit2'].includes(e.code)){doAction('pickCase:'+(+e.key-1));return}
 if(videoOpen&&e.code==='Space'){e.preventDefault();mediaAction('play');return}
 if(screen==='complete'&&e.code==='Enter'){e.preventDefault();nextStage();return}
 if(screen==='tasks'&&e.code==='KeyL'){closeMenu();return}
 if(blockStage())return
 pressedKeys.add(e.code)
 if(['Space','Enter','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.code))e.preventDefault()
 if(pushing()&&['KeyE','KeyQ'].includes(e.code))return
 if(e.code==='KeyC'&&walkingStage())viewAction('crouch')
 else if(e.code==='KeyR')doAction('stagecam')
 else if(e.code==='KeyL'&&current===0)doAction('list')
 else if(e.code==='KeyE'){
  keyboardAct()
 }else if(e.code==='KeyF'){
  const cmd=releaseCargo();if(cmd)doAction(cmd,{source:'key'})
 }else if(S.held>=0&&(current===0||current===5&&S.mode==='cabinet')&&['Equal','Minus','NumpadAdd','NumpadSubtract'].includes(e.code)){
  doAction(e.code==='Equal'||e.code==='NumpadAdd'?'x:plus':'x:minus')
 }else lesson?.key?.(e.code,true)
})
window.addEventListener('keyup',e=>{pressedKeys.delete(e.code);if(e.code==='KeyE')releasePress('kbd');if(!screen)lesson?.key?.(e.code,false)})
function walk(dt){
 if(isXR()||screen||motion||bg.visible)return
 let x=+pressedKeys.has('KeyD')-pressedKeys.has('KeyA'),z=+pressedKeys.has('KeyW')-pressedKeys.has('KeyS')
 if(!x&&!z)return
 flight=null;camera.getWorldDirection(lookDir);lookDir.y=0;lookDir.normalize()
 const delta=V(-lookDir.z,0,lookDir.x).multiplyScalar(x).addScaledVector(lookDir,z).normalize().multiplyScalar(dt*1.26)
 const p=camera.position.clone().add(delta);p.x=clamp(p.x,supplyRoom.visible?-3.07:-orSpace.x+.27,supplyRoom.visible?3.219:orSpace.x-.27);const wallZ=supplyRoom.visible?3.29:orSpace.z-.27;p.z=clamp(p.z,-wallZ,wallZ)
 if(walkBlocked(p))return
 delta.copy(p).sub(camera.position);cameraAt(p,camTarget.clone().add(delta),viewFov)
}
function onWinSize(){
 if(isXR())return
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/Math.max(1,innerHeight);adjustFov(viewFov);positionMacro();invalidate(3)
}
addEventListener('resize',onWinSize)
function tick(t,frame){
 const now=performance.now(),dt=Math.min(.083,Math.max(0,(now-(lastFrame||now))*.001))
 lastFrame=now;elapsed+=dt
 if(isXR())xrTick(dt)
 if(flight){
  const a=flight,k=sm((now-a.start)/a.span)
  if(k>=1)finishFlight()
  else if(a.rot){
   const eye=a.from.clone().lerp(a.to,k),dir=a.dir.clone().applyQuaternion(new T.Quaternion().slerp(a.rot,k))
   cameraAt(eye,eye.clone().add(dir),mix(a.a,a.b,k))
  }else if(a.turn){
   const [y,p,dy,dp,len]=a.turn,yaw=y+dy*k,pit=p+dp*k
   cameraAt(a.to,a.to.clone().add(V(Math.sin(yaw)*Math.cos(pit),Math.sin(pit),Math.cos(yaw)*Math.cos(pit)).multiplyScalar(len)),mix(a.a,a.b,k))
  }
  else cameraAt(a.from.clone().lerp(a.to,k),a.at.clone().lerp(a.aim,k),mix(a.a,a.b,k))
 }
 if(motion){
  const a=motion,u=(now-a.start)/a.ms
  if(u>=1)finishMotion();else{a.update(sm(u));invalidate()}
 }
 if(heldPress){
  const a=heldPress,n=clamp((now-a.start)/a.ms)
  msg.textContent='按住不放　'+Math.round(n*100)+'%';a.el?.style.setProperty('--hold',n*100+'%')
  if(n>=1){heldPress=null;msg.className='';a.el?.style.removeProperty('--hold');doAction(a.command,{...a.ctx,held:true})}
  if(isXR())drawProgressXR(n)
 }
 if(!screen&&S&&!S.done){if(!movementTick(dt))walk(dt);lesson?.tick?.(dt)}
 if(screen==='changing')entryTick(dt)
 updatePersonnel(dt);updateGlove(dt)
 if(paintFrames>0||isXR()){
  if(paintFrames>0)paintFrames--
  if(distanceList.size){scene.updateMatrixWorld();distanceDetail()}
  renderHospital()
  if(frame&&isXR())window.pcvrPlayer?.frame?.(frame.session,renderer.xr.getCamera().cameras.length)
  layoutPins()
 }
}
