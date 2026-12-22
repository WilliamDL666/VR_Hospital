// The same lesson, score ledger and hit geometry are used on desktop and in a headset.
let xrPage=0,xrRoot=null,xrDesk,xrCtx,xrMap,xrFilm,xrWindow,xrPlane,xrWindowTex,xrPanelTex,xrDocument=null
let xrRects=[],xrHands=[],xrStamp='',xrAlign=null,xrHoldAt=0,xrModal=false,xrPinned=false,xrIsFlying=false,xrFocus=null,xrMedia=null,xrClock='',xrPose=null,xrFrames=0,xrMini=false
const XR_W=1200,XR_H=960
const laserVR=()=>current===8&&S?.phase==='laser'&&!screen
function xrInspect(){
 inspect.position.set(-.03,1.334,0)
 microscope.scale.setScalar(macroScale(S.held,S.detail)*1.64*S.zoom)
 if(!xrPose||xrPose.eye.z<.35)xrPlace(V(0,1.357,.476),V(0,1.334,0))
}
function xrCenter(isModal=xrModal){
 if(!xrDesk)return
 const view=V(0,0,-1).applyQuaternion(camera.quaternion);view.y=0
 if(view.length()<.12)view.set(0,0,-1)
 const yaw=Math.atan2(-view.x,-view.z)
 const rot=yaw-(isModal||xrPinned?0:.687)
 const p=camera.position
 const dist=isModal?1.49:1.104
 xrDesk.position.copy(p).add(V(0,isModal?-.053:-.086,-dist).applyAxisAngle(V(0,1,0),rot))
 xrDesk.rotation.set(-.047,rot,0,'YXZ')
 xrDesk.scale.setScalar(isModal?1.39:.856)
 xrDesk.updateMatrixWorld(true)
}
function xrPlace(eye,aim){
 xrPose={eye:eye.clone(),aim:aim.clone()}
 camTarget.copy(aim);baseEye.copy(eye)
 if(!xrFrames)return
 const v=V(0,0,-1).applyQuaternion(camera.quaternion)
 const d=aim.clone().sub(eye),yaw=Math.atan2(-d.x,-d.z)
 rig.rotation.set(0,yaw-Math.atan2(-v.x,-v.z),0)
 let position=eye.clone()
 const size=eye.distanceTo(aim),flatDist=Math.hypot(d.x,d.z)
 // Keep the user's head clear of small targets even for a desktop macro view.
 if(size<.345)position.copy(aim).addScaledVector(d.normalize(),-.345)
 if(size>.51&&flatDist<.29&&!laserVR()){
  position.add(V(0,0,.29-flatDist).applyAxisAngle(V(0,1,0),yaw))
 }
 rig.position.copy(position).sub(camera.position.clone().applyQuaternion(rig.quaternion))
 rig.updateMatrixWorld(true);xrPinned=false;xrCenter()
}
function xrSetMedia(source,rect){
 if(!source){
  if(xrMedia&&xrWindowTex)xrWindowTex.dispose()
  xrMedia=null;xrWindow.visible=false;return
 }
 if(xrMedia!==source){
  xrSetMedia(null)
  xrWindowTex=source.tagName==='VIDEO'?new T.VideoTexture(source):new T.Texture(source)
  xrWindowTex.colorSpace=T.SRGBColorSpace;xrWindowTex.needsUpdate=true;xrWindowTex.minFilter=T.LinearFilter
  xrWindow.material.map=xrWindowTex;xrWindow.material.needsUpdate=true;xrMedia=source
 }
 let w=source.videoWidth||source.naturalWidth||16,h=source.videoHeight||source.naturalHeight||9
 let s=Math.min(rect[2]/w,rect[3]/h)
 xrPopupRect(xrWindow,rect,w*s,h*s)
}
function xrPopupRect(o,r,w,h){
 o.visible=true;o.position.set((r[0]+r[2]/2-XR_W/2)/XR_W,(XR_H/2-r[1]-r[3]/2)/XR_W,.002)
 o.scale.set(w/XR_W,h/XR_W,1)
}
const vrBlank=()=>new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,transparent:true,depthTest:false,depthWrite:false})
function createXRBoard(){
 if(xrRoot)return
 xrRoot=group(rig);xrRoot.name='VR · 双手控制'
 xrDesk=group(xrRoot)
 const canvas=document.createElement('canvas');canvas.width=XR_W;canvas.height=XR_H
 xrCtx=canvas.getContext('2d');xrMap=new T.CanvasTexture(canvas)
 xrMap.colorSpace=T.SRGBColorSpace;xrMap.minFilter=T.LinearFilter;xrMap.generateMipmaps=false
 xrPlane=add(xrDesk,new T.Mesh(new T.PlaneGeometry(1,XR_H/XR_W),vrBlank()));xrPlane.material.map=xrMap
 xrPlane.renderOrder=920
 xrWindow=add(xrDesk,new T.Mesh(new T.PlaneGeometry(),vrBlank()));xrWindow.renderOrder=921
 xrWindow.visible=false
 xrAlign=new T.WebGLRenderTarget(720,486,{depthBuffer:true,stencilBuffer:false})
 xrAlign.texture.colorSpace=T.SRGBColorSpace
 xrFilm=add(xrDesk,new T.Mesh(new T.PlaneGeometry(),vrBlank()));xrFilm.material.map=xrAlign.texture;xrFilm.renderOrder=922;xrFilm.visible=false
 for(let j=0;j<2;j++){
  const hand=renderer.xr.getController(j);rig.add(hand)
  const lineMat=new T.LineBasicMaterial({color:0x74f5e9,transparent:true,opacity:.66,depthTest:false,depthWrite:false,toneMapped:false})
  const line=add(hand,new T.Line(new T.BufferGeometry().setFromPoints([V(),V(0,0,-1)]),lineMat))
  line.renderOrder=930;line.visible=false
  const dot=new T.Mesh(new T.SphereGeometry(.0068,13,10),vrBlank());dot.renderOrder=931;hand.add(dot);dot.visible=false
  const h={hand,id:'controller-'+j,source:null,line,dot,ray:new T.Raycaster(),step:false,clicked:null,dir:null}
  xrHands.push(h)
  hand.addEventListener('connected',e=>{h.source=e.data})
  hand.addEventListener('disconnected',()=>{xrRelease(h);h.source=null;line.visible=dot.visible=false})
  hand.addEventListener('selectstart',()=>{if(isXR())xrPress(h)})
  hand.addEventListener('selectend',()=>xrRelease(h))
  hand.addEventListener('squeezestart',()=>{if(!isXR()||motion)return;const cmd=releaseCargo();if(cmd){xrBuzz(h);doAction(cmd,{source:'xr',id:h.id});return}xrPinned=!xrPinned;xrDesk.visible=true;xrCenter();drawXR()})
 }
 xrRoot.visible=false
}
function xrPanelValues(){
 const cur=screen||'lesson'
 const top=hud.querySelector('h2,h3')
 let title=screen==='cases'?'选择术式':screen==='levels'?C.name:screen?top?.textContent||'手术护理实训':roles[whichRole(current)]+'　·　'+stages[current]
 let lead=hud.querySelector('.modalhead small')?.innerText||'',detail='',records=[]
 if(!screen&&S){
  const a=hud.querySelector('.task .idx')?.innerText
  lead=(a?a+'　':'')+lesson.prompt()
  const question=hud.querySelector('.quiz h3')?.textContent
  if(question)lead=question
  const ext=[...hud.querySelectorAll('.labpanel h3,.labpanel p,.dock strong,.dock b,.dock .statusline,.quiz strong')].map(x=>x.innerText).join('　')
  detail=msg.className?msg.textContent:ext
  if(current===1&&S.held>=0&&!msg.className)detail=S.answer>=0?'已选 '+identifyNames[S.answer]+'　按扳机确认':'用扳机选择器械名称'
 }
 if(screen==='cases')lead='手术护理实训'
 if(screen==='levels')lead=roles[0]+' '+scoreText(total(0))+'　　'+roles[1]+' '+scoreText(total(1))
 if(screen==='skip')lead='跳过「'+stages[current]+'」将记 0 分，可在选关页重试。'
 if(screen==='help'){lead='扳机拿取或操作，握键放回。空手握键移动面板。';detail='左摇杆移动，右摇杆转向。定位时一手按住使能，另一手按方向或推摇杆。'}
 if(screen==='film'){lead=$('timeDisplay')?.textContent||'正在载入';title=recordings[videoKey]}
 if(screen==='reference')title=photoTitles[referenceKey]||'查看参考图'
 if(screen==='scores')lead=roles.map((v,k)=>v+' '+scoreText(total(k))+' / 100').join('　')
 if(screen==='complete'){
  lead=scoreText(S.points)+' / '+limits[current]+' 分　'+S.last
  records=S.events.map(e=>({label:e.name+'　'+(e.kind==='miss'?'答错':e.kind==='omit'?'跳过':'+'+scoreText(e.value)),note:e.note}))
 }
 const list=[],navbar=[],seen=new Set()
 function addEntry(list,cmd,label,more={}){
   if(!label||seen.has(cmd)||cmd==='vr')return
   seen.add(cmd);list.push({cmd,label:label.trim(),...more})
 }
 if(screen==='inventory'||screen==='check'){
  S.goods.forEach((g,i)=>{
   const note=g.cab+'　车内 '+S.cart[i]+'　读签 '+S.scanned[i]
   addEntry(list,'locate:slot:'+i,g.slot+'   '+g.name,{note,selected:S.cart[i]>0})
   if(S.cart[i])addEntry(list,'returnCart:'+i,'退回 '+g.name,{note:'从推车退回本货位'})
  })
 }
 if(laserVR()){
  lead='一手按住使能，另一手按方向或推摇杆'
  detail=S.enabler!=null?(S.stick!=null?'双手控制中':'已使能'):'等待双手同时操作'
 }
 for(const b of hud.querySelectorAll('button[data-do]')){
  if(b.disabled)continue
  const cmd=b.dataset.do
  if(cmd==='x:drag'||cmd==='vr'||cmd==='x:angle'||cmd==='foot:crouch'||seen.has(cmd)||b.closest('.stockcols'))continue
  let label=(b.innerText||b.getAttribute('aria-label')||b.title||b.textContent||'').replace(/\s+/g,' ').trim(), note=''
  if(cmd.startsWith('level:')){
   const k=+cmd.slice(6);label=stages[k];note=roles[whichRole(k)]+'　'+scoreText(attempts[op][k].points)+' / '+limits[k]
  }
  if(cmd==='sound')label=talk?'语音开':'语音关'
  if(cmd==='panel:help')label='帮助'
  if(!screen&&current===1&&S.held>=0&&cmd==='pass'){addEntry(navbar,cmd,'跳过此件');continue}
  if(cmd==='close')label='返回'
  const common=b.closest('.foot,header,.tools,.modalhead,.mast')||cmd==='close'||['x:answer','x:putback'].includes(cmd)||cmd==='x:confirm'&&laserVR()
  addEntry(common?navbar:list,cmd,label,{note,main:b.classList.contains('primary'),selected:b.classList.contains('selected'),hold:+b.dataset.hold||0,latch:!!b.dataset.latch})
 }
 if(!screen){
  for(let p of pins){const cmd=p.dom.dataset.do;if(cmd)addEntry(list,cmd,p.dom.textContent)}
  for(let z of zones){
   if(current===1&&z.cmd.startsWith('x:inspect:')||z.anatomy||z.hide?.()||['enable','stick','x:lcd','x:drag'].includes(z.cmd)||z.cmd.startsWith('x:pick:')&&current===0)continue
   addEntry(list,z.cmd,z.name,{hold:z.hold,latch:z.latch})
  }
 }
 if(!screen&&pushing()&&!msg.className)detail='左摇杆推车，右摇杆转向。到位后提交。'
 if(screen==='complete')list.push(...records)
 if(!screen&&current===0&&S.held>=0)detail=(S.read?'已读签 ':'手持 ')+S.goods[S.held].name+'  × '+S.batch
 if(!screen&&current===5&&S.mode==='cabinet'&&S.held>=0)detail=S.poseData[S.held][0]+' × '+S.batch
 addEntry(navbar,'exitVR','退出 VR')
 return {title,lead,detail,list,navbar}
}
function drawXR(){
 if(!isXR()||!xrDesk)return
 const g=xrCtx,modal=!!screen,cinema=screen==='film'||screen==='reference',laser=laserVR()
 const currentStamp=[screen,current,S?.step,S?.held,S?.phase,S?.mode,expanded].join('_')
 if(xrStamp!==currentStamp){xrPage=0;xrStamp=currentStamp}
 if(xrModal!==modal){xrModal=modal;xrPinned=false;xrCenter()}
 xrRects=[]
 const box=(x,y,w,h,color,r=16)=>{
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill()
 }
 function label(s,x,y,size,color='#e5f5f6',limit=1110,align='left',weight=600){
  if(!s)return
  g.font=weight+' '+size+'px "Microsoft YaHei", "PingFang SC", sans-serif';g.fillStyle=color
  g.textBaseline='middle';g.textAlign=align;g.fillText(s,x,y,limit)
 }
 function tile(item,x,y,w,h,foot=false){
  const c=item.selected||item.main
  box(x,y,w,h,c?'#4bdbc7':item.cmd==='skip'?'#ab5342':item.cmd?foot?'#223f4c':'#254c5b':'#122f3a',15)
  const mid=y+h/2
  label(item.label,x+w/2,item.note?mid-16:mid,foot?30:34,c?'#08272b':'#f2ffff',w-26,'center')
  if(item.note)label(item.note,x+w/2,mid+21,23,c?'#0e4a50':'#add1dc',w-26,'center',400)
  if(item.cmd)xrRects.push({...item,x,y,w,h})
 }
 g.clearRect(0,0,XR_W,XR_H)
 box(0,0,XR_W,XR_H,'rgba(11,35,47,.974)',32)
 const {title,lead,detail,list,navbar}=xrPanelValues()
 label(title,41,57,44,'#87ebd9',885)
 if(!screen&&S)label(scoreText(S.points)+' / '+limits[current]+' 分',1161,57,35,'#d7f6fc',261,'right')
 label(lead,40,120,34,'#ffffff')
 if(detail)label(detail,40,173,30,'#ffdfa0')
 let cols=2,rows=4,x0=37,w=1125,y0=209,y1=662
 if(cinema){
  const zone=[52,158,1096,490]
  xrSetMedia(screen==='film'?videoObject:refPhotos[referenceKey],zone)
  if(screen==='film')xrRects.push({x:zone[0],y:zone[1],w:zone[2],h:zone[3],cmd:'media:play',label:'播放 / 暂停'})
  y0=654;cols=5;rows=1;y1=764
 }else xrSetMedia(null)
 xrFilm.visible=false
 if(laser){
  xrPopupRect(xrFilm,[33,222,632,425],632,425)
  const actions=[['enable','按住使能',692,213,455,109],['nav:2','↑',853,342,138,96],['nav:0','←',695,441,138,96],['nav:1','→',1010,441,138,96],['nav:3','↓',853,543,138,96]]
  for(const [cmd,label,x,y,w,h] of actions)tile({cmd,label,latch:true,selected:cmd==='enable'&&S.enabler!=null},x,y,w,h)
  y0=660;y1=757;cols=4;rows=1
 }
 const macro=!screen&&current===1&&S.held>=0
 const pool=list.filter(o=>macro?o.cmd?.startsWith('x:choice:'):!laser||!o.latch)
 if(macro){
  const edits=list.filter(o=>!o.cmd?.startsWith('x:choice:'))
  const width=1138/Math.max(1,edits.length)
  edits.forEach((entry,k)=>tile(entry,35+k*width,667,width-9,83,true))
 }
 const count=cols*rows,pages=Math.max(1,Math.ceil(pool.length/count))
 xrPage=clamp(xrPage,0,pages-1)
 if(!cinema&&!laser&&pool.length<2)cols=1
 const tw=(w+13)/cols,th=(y1-y0)/rows
 pool.slice(xrPage*count,(xrPage+1)*count).forEach((item,i)=>tile(item,x0+i%cols*tw,y0+Math.floor(i/cols)*th,tw-13,th-11))
 if(!cinema&&!laser&&!macro){
  if(pages>1){
   if(xrPage>0)tile({cmd:'pageXR:-1',label:'上一页'},39,670,250,74,true)
   if(xrPage<pages-1)tile({cmd:'pageXR:1',label:'下一页'},906,670,250,74,true)
   label((xrPage+1)+' / '+pages,600,707,32,'#a1eddf',232,'center')
  }else label(releaseCargo()?'扳机操作　·　握键放回':'扳机选择　·　握键切换面板位置',600,710,29,'#abc8d2',1070,'center',400)
 }
 let num=navbar.length
 let r=num>5?2:1,c=Math.max(1,Math.ceil(num/r))
 navbar.forEach((item,i)=>tile(item,35+i%c*1138/c,770+Math.floor(i/c)*(169/r),1138/c-11,169/r-9,true))
 xrMap.needsUpdate=true
}
function drawProgressXR(n){
 if(!xrCtx||!xrDesk)return
 xrCtx.fillStyle='#74ead9';xrCtx.fillRect(36,191,1127*n,9);xrMap.needsUpdate=true
}
function xrPick(h){
 const {hand,ray}=h
 hand.updateWorldMatrix(true,false)
 ray.ray.origin.setFromMatrixPosition(hand.matrixWorld)
 ray.ray.direction.set(0,0,-1).transformDirection(hand.matrixWorld)
 if(xrDesk.visible){
  xrPlane.updateWorldMatrix(true,false)
  const pt=ray.intersectObject(xrPlane)[0]
  if(pt){
   const px=pt.uv.x*XR_W,py=(1-pt.uv.y)*XR_H
   const b=xrRects.find(v=>px>=v.x&&px<=v.x+v.w&&py>=v.y&&py<=v.y+v.h)
   return b?{...b,onBoard:true,d:pt.distance,pt:pt.point}:{d:pt.distance}
  }
 }
 const z=matchesRay(ray)
 if(z&&z.pt)z.d=z.pt.distanceTo(ray.ray.origin)
 return z
}
function xrBuzz(h,strength=.34,duration=42){
 try{h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(strength,duration)?.catch?.(()=>{})}catch{}
}
function xrPress(h){
 if(motion||!h.hand.visible)return
 const picked=xrPick(h)
 if(!picked?.cmd)return
 if(/^x:(pick|fromcart|take|remove|inspect|random)(:|$)/.test(picked.cmd))pickupHand=h.id
 xrBuzz(h);h.clicked=picked.cmd
 const ctx={id:h.id,source:'xr',hit:picked,uv:picked.uv,point:picked.pt}
 if(!worldDown(picked,ctx))doAction(picked.cmd,ctx)
 if(picked.latch)drawXR()
}
function xrRelease(h){
 releasePress(h.id)
 releasePad(h.id);if(h.clicked)lesson?.release?.(h.id)
 h.clicked=null
 if(laserVR())drawXR()
}
function xrAlignView(){
 const old=renderer.getRenderTarget(),active=renderer.xr.enabled,visible=xrRoot.visible,auto=renderer.shadowMap.autoUpdate,oldClear=renderer.shadowMap.needsUpdate
 xrRoot.visible=false;xrHands.forEach(h=>{h.line.visible=h.dot.visible=false})
 renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false
 try{renderer.setRenderTarget(xrAlign);renderer.render(scene,alignCam)}
 finally{renderer.setRenderTarget(old);renderer.xr.enabled=active;xrRoot.visible=visible;renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.needsUpdate=oldClear}
}
function xrMove(h,dt){
 const pad=h.source?.gamepad
 if(!pad||screen||motion||!S||S.done)return
 let ax=pad.axes
 if(ax.length<2)return
 const x=ax[ax.length-2]||0,y=ax[ax.length-1]||0
 const w=Math.hypot(x,y)
 if(laserVR()){
  if(h.id!==S.enabler&&S.enabler!=null&&w>.21&&(S.stick===null||S.stick===h.id)){
   if(S.stick!==h.id)driveStage.press('stick',{id:h.id,source:'xr'})
   S.dir=[x,y];h.dir=true
  }else if(h.dir&&w<=.21){h.dir=false;driveStage.release(h.id)}
  return
 }
 if(pushing()){
  if(w>.184){if(h.source.handedness==='right')drivePush(0,0,-x,dt);else drivePush(x,y,0,dt)}
  return
 }
 if(bg.visible){if(w>.26){if(h.source.handedness==='left')lesson?.zoom?.(y*dt*810);else lesson?.orbit?.(x*dt*325,y*dt*325)}return}
 if(h.source.handedness==='right'){
  if(!h.step&&Math.abs(x)>.68){
   h.step=true
   const pos=camera.getWorldPosition(V())
   rig.rotation.y-=Math.sign(x)*PI/6
   rig.position.copy(pos).sub(camera.position.clone().applyQuaternion(rig.quaternion));rig.updateMatrixWorld(true);xrCenter()
  }
  if(Math.abs(x)<.32)h.step=false
 }else if(w>.25){
  let d=camera.getWorldDirection(V());d.y=0;d.normalize()
  let change=V(-d.z,0,d.x).multiplyScalar(x).addScaledVector(d,-y).multiplyScalar(dt*.83)
  const at=camera.getWorldPosition(V()),p=at.clone().add(change)
  if(Math.abs(p.x)<3.41&&Math.abs(p.z)<3.22&&!walkBlocked(p,at)){rig.position.add(change);rig.updateMatrixWorld(true);footSave();if(current===0)yieldWay(instructor)}
 }
}
function xrTick(dt){
 if(!xrRoot?.visible)return
 if(xrFrames++===1){
  if(xrPose)xrPlace(xrPose.eye,xrPose.aim)
  xrCenter();drawXR()
 }
 if(screen==='film'&&videoObject&&xrClock!==$('timeDisplay')?.textContent){xrClock=$('timeDisplay')?.textContent;drawXR()}
 if(laserVR()){
  const still=S.dx+'-'+S.dz
  if(xrFocus!==still){xrAlignView();xrFocus=still}
 }else xrFocus=null
 if(walkingStage()&&!pushing()&&xrFrames>3&&!screen)footSave()
 for(const h of xrHands){
  if(!h.hand.visible||!h.source){h.line.visible=h.dot.visible=false;continue}
  xrMove(h,dt)
  const q=xrPick(h),dist=q?.d??2.65
  h.dot.position.z=-dist+.007;h.line.scale.z=dist;h.line.visible=true;h.dot.visible=!!q
  h.dot.scale.setScalar(clamp(dist,.81,2.4))
  h.dot.material.color.setHex(q?.cmd?0x63f5d6:0xaabdc7)
  h.line.material.color.setHex(q?.cmd?0x47eed6:0x9fb7bb)
  if(h.last!==q?.cmd&&q?.cmd)xrBuzz(h,.1,12)
  h.last=q?.cmd
 }
}
let xrRequesting=false,canPresentVR=null
function detectXR(){
 if(!navigator.xr?.isSessionSupported||!isSecureContext)return
 navigator.xr.isSessionSupported('immersive-vr').then(v=>canPresentVR=v).catch(()=>{canPresentVR=null})
}
detectXR()
navigator.xr?.addEventListener?.('devicechange',detectXR)
async function startVR(){
 if(isXR()||xrRequesting)return
 if(!navigator.xr||!isSecureContext||canPresentVR===false){detectXR();back=screen;menu('vrHelp');return}
 xrRequesting=true
 let session=null
 try{
  session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['bounded-floor']})
  finishFlight();createXRBoard();xrFrames=0;xrPinned=false;xrStamp='';xrPose={eye:camera.position.clone(),aim:camTarget.clone()}
  xrRoot.visible=true;hot.hidden=true
  session.addEventListener('end',()=>{
   xrRoot.visible=false;xrHands.forEach(h=>{xrRelease(h);h.dot.visible=h.line.visible=false})
   xrSetMedia(null);cancelHolding()
   rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.updateMatrixWorld(true)
   requestAnimationFrame(()=>{
    onWinSize()
    if(current>=0&&S&&!S.done&&!videoOpen){const k=screen;clearTargets();lesson.show(true);screen=k}
    else if(xrPose)cameraAt(xrPose.eye,xrPose.aim,viewFov)
    if(!videoOpen)renderUI();invalidate(3)
   })
  },{once:true})
  renderer.xr.setFramebufferScaleFactor(.91)
  await renderer.xr.setSession(session)
  if(screen==='help')closeMenu()
  if(!screen&&lesson&&!S?.done){clearTargets();lesson.show(true)}
  drawXR()
 }catch(e){
  if(session)await session.end().catch(()=>{})
  back=screen;menu('vrHelp')
 }finally{xrRequesting=false}
}
