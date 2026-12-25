// The same lesson, score ledger and hit geometry are used on desktop and in a headset.
let xrPage=0,xrRoot=null,xrDesk,xrCtx,xrMap,xrFilm,xrWindow,xrPlane,xrWindowTex,xrPanelTex,xrDocument=null
let xrRects=[],xrHands=[],xrStamp='',xrAlign=null,xrHoldAt=0,xrModal=false,xrPinned=false,xrIsFlying=false,xrFocus=null,xrMedia=null,xrClock='',xrPose=null,xrFrames=0,xrMini=false
const XR_W=1200,XR_H=960
let xrRecall=false,xrSpot=null,xrBlink=null,xrThrough=false
// Calibrate in tracking space once. Head and both hands share this single vertical offset.
const XR_EYE_KEY='nursing.vr.eyeCm'
let xrEyeCm=140,xrNeutralY=null
try{const n=Number(localStorage.getItem(XR_EYE_KEY));if(Number.isInteger(n)&&n>=110&&n<=175)xrEyeCm=n}catch{}
function xrSetEye(step){
 if(!isXR()||![-1,0,1].includes(step))return
 if(!step||xrNeutralY===null)xrNeutralY=camera.position.y
 xrEyeCm=clamp(xrEyeCm+step*5,110,175)
 try{localStorage.setItem(XR_EYE_KEY,String(xrEyeCm))}catch{}
 rig.position.y=xrEyeCm/100-xrNeutralY
 rig.updateMatrixWorld(true)
 drawXR();invalidate(2)
}
const laserVR=()=>current===8&&S?.phase==='laser'&&!screen
// The close-up lives beside the answer panel. Keep the real instrument in the tracked hand.
let xrOptics=null
const xrStudying=()=>!screen&&current===1&&S?.held>=0
function xrInspect(){
 if(!xrOptics){
  const studio=new T.Scene(),lens=new T.PerspectiveCamera(38,720/486,.002,3)
  studio.background=new T.Color(0x1c3544);studio.environment=scene.environment
  studio.add(new T.HemisphereLight(0xe6fcff,0xaabbca,1.4))
  add(studio,new T.DirectionalLight(0xffffff,2.1),1,3,3)
  add(studio,new T.DirectionalLight(0xc4ecff,1.7),-1,2,-1)
  lens.position.z=.426
  xrOptics={studio,lens}
 }
 xrOptics.studio.add(microscope)
 microscope.scale.setScalar(macroScale(S.held,S.detail)*1.44*S.zoom)
 xrFocus=null
}
function xrCenter(isModal=xrModal){
 if(!xrDesk)return
 if(!isModal&&xrSpot){xrDesk.position.copy(xrSpot.p);xrDesk.quaternion.copy(xrSpot.q);xrDesk.scale.setScalar(xrSpot.s);xrDesk.updateMatrixWorld(true);return}
 const view=V(0,0,-1).applyQuaternion(camera.quaternion);view.y=0
 if(view.length()<.12)view.set(0,0,-1)
 const yaw=Math.atan2(-view.x,-view.z)
 // Keep the right-side sterile table in view when the player is dressing the arms.
 const rot=yaw-(isModal||xrPinned?0:current===2?-.96:.74)
 const p=camera.position
 const dist=isModal?1.49:1.104
 xrDesk.position.copy(p).add(V(0,isModal?-.053:-.086,-dist).applyAxisAngle(V(0,1,0),rot))
 xrDesk.rotation.set(-.047,rot,0,'YXZ')
 xrDesk.scale.setScalar(isModal?1.39:.856)
 xrDesk.updateMatrixWorld(true)
}
// The headset moves only when a new workplace starts, when the work is out of sight or reach, or on request.
// Every such change is covered by a short fade. Answers, picks and view tabs leave the head alone.
function xrStation(eye,aim){
 const session=renderer.xr.getSession?.()||'sim',place=current+(bg.visible?' studio':' room'),recall=xrRecall
 xrRecall=false
 baseEye.copy(eye);camTarget.copy(aim)
 if(!xrFrames||!S||recall||S.station!==place||S.stationIn!==session){
  if(S){S.station=place;S.stationIn=session}
  xrPlace(eye,aim);return
 }
 if(hand.visible||current===1||current===2)return
 const head=camera.getWorldPosition(V()),want=eye.distanceTo(aim)
 if(metric(head,eye)<.36&&Math.abs(head.y-eye.y)<.45)return
 if(head.distanceTo(aim)>Math.max(1.25,want*1.55))xrPlace(eye,aim)
}
function xrFade(){
 if(!xrBlink||headlessFast)return
 xrBlink.material.opacity=1;xrBlink.visible=true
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
 if(xrNeutralY===null)xrNeutralY=camera.position.y
 position.y=xrEyeCm/100+camera.position.y-xrNeutralY
 rig.position.copy(position).sub(camera.position.clone().applyQuaternion(rig.quaternion))
 rig.updateMatrixWorld(true);xrPinned=false;xrCenter();xrFade()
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
// An empty hand holds the panel like a clipboard. It stays where it is released, for every later level.
function xrGrab(h){
 xrDesk.visible=true
 if(!xrPanelAt(h)){
  // Not pointing at it: call the panel to this hand.
  const q=h.hand.quaternion,at=V(0,0,-.72).applyQuaternion(q).add(h.hand.position)
  xrDesk.position.copy(at);if(!screen)xrDesk.scale.setScalar(.62);xrFaceUser()
 }
 h.grab=h.hand.matrix.clone().compose(h.hand.position,h.hand.quaternion,V(1,1,1)).invert().multiply(xrDesk.matrix.clone().compose(xrDesk.position,xrDesk.quaternion,V(1,1,1)))
 xrBuzz(h,.25,24)
}
function xrFaceUser(){
 const d=camera.position.clone().sub(xrDesk.position)
 xrDesk.rotation.set(-Math.atan2(d.y,Math.hypot(d.x,d.z)),Math.atan2(d.x,d.z),0,'YXZ');xrDesk.updateMatrixWorld(true)
}
function xrDragPanel(h){
 if(!h.grab)return
 const m=new T.Matrix4().compose(h.hand.position,h.hand.quaternion,V(1,1,1)).multiply(h.grab)
 const p=V().setFromMatrixPosition(m),eye=camera.position,d=p.clone().sub(eye)
 const y=h.source?.gamepad?.axes?.at(-1)||0;if(Math.abs(y)>.3)d.multiplyScalar(1+y*.012)
 d.setLength(clamp(d.length(),.42,2.1));xrDesk.position.copy(eye).add(d);xrFaceUser()
 if(Math.abs(y)>.3)h.grab.copy(new T.Matrix4().compose(h.hand.position,h.hand.quaternion,V(1,1,1)).invert().multiply(new T.Matrix4().compose(xrDesk.position,xrDesk.quaternion,V(1,1,1))))
}
function xrDrop(h){
 if(!h.grab)return
 h.grab=null
 if(!screen)xrSpot={p:xrDesk.position.clone(),q:xrDesk.quaternion.clone(),s:xrDesk.scale.x}
 xrBuzz(h,.16,16)
}
function xrPanelAt(h){
 if(!xrDesk.visible)return null
 h.hand.updateWorldMatrix(true,false);xrPlane.updateWorldMatrix(true,false)
 h.ray.ray.origin.setFromMatrixPosition(h.hand.matrixWorld);h.ray.ray.direction.set(0,0,-1).transformDirection(h.hand.matrixWorld)
 return h.ray.intersectObject(xrPlane)[0]||null
}
// The item leaves only from the hand that holds it. Work without a tracked item answers to either hand.
function xrGripCommand(h){
 const cmd=releaseCargo()
 if(!cmd)return ''
 const tracked=hand.visible&&xrHands.some(x=>x.hand===hand.parent)
 return tracked&&hand.parent!==h.hand?'':cmd
}
// Hand proximity uses the same collision volumes and graded actions as the pointing ray.
const xrTakeCmd=cmd=>/^x:(pick|fromcart|take|remove|inspect|random|lead|piece|takeDrape)(:|$)/.test(cmd)||/^change:(1|5)$/.test(cmd)
const xrUseCmd=cmd=>/^x:(seatPiece|fit|cover|scan|place|apply|mount|install|tray|plug|take)(:|$)/.test(cmd)
const xrNearInverse=new T.Matrix4(),xrPalm=V(),xrClosest=V(),xrZoneCenter=V()
function xrTouch(h){
 if(h.grab||motion)return null
 if(screen==='changing'&&[1,2,5].includes(changeStep)){
  xrPalm.set(0,.018,-.115).applyMatrix4(h.hand.matrixWorld)
  const task=activeIntake().find(t=>xrPalm.distanceTo(t.p)<.152&&entryInReach(t))
  if(task)return {cmd:'change:'+changeStep,task,name:task.name,pt:task.p.clone(),d:.115,touch:true}
 }
 if(blockStage()||!S)return null
 const carrying=hand.visible
 if(carrying&&hand.parent!==h.hand)return null
 if(carrying)hand.getWorldPosition(xrPalm)
 else xrPalm.set(0,.018,-.115).applyMatrix4(h.hand.matrixWorld)
 let best=null,gap=Infinity
 for(const zone of zones){
  if(!(carrying?xrUseCmd(zone.cmd):xrTakeCmd(zone.cmd))||zone.hide?.())continue
  const o=zone.obj,geo=o.geometry
  if(!geo||zone.deep)continue
  if(!geo.boundingBox)geo.computeBoundingBox()
  o.updateWorldMatrix(true,false)
  xrClosest.copy(xrPalm).applyMatrix4(xrNearInverse.copy(o.matrixWorld).invert())
  xrClosest.clamp(geo.boundingBox.min,geo.boundingBox.max).applyMatrix4(o.matrixWorld)
  const d=xrClosest.distanceTo(xrPalm)
  if(d>.046)continue
  // Adjacent carriages can share a little space. Within both volumes take the nearer centre.
  const score=d+.055*xrZoneCenter.setFromMatrixPosition(o.matrixWorld).distanceTo(xrPalm)
  if(score>=gap)continue
  gap=score;best={...zone,object:o,pt:xrClosest.clone(),touch:true,d:carrying?.17:.115}
 }
 return best
}
function xrSqueeze(h){
 if(!isXR()||motion||!h.hand.visible||h.grab||h.clicked&&hand.visible)return
 const cmd=xrGripCommand(h)
 if(cmd){xrBuzz(h);doAction(cmd,{source:'xr',id:h.id});return}
 if(!hand.visible&&!h.clicked){
  const q=xrPick(h)
  if(q?.cmd&&xrTakeCmd(q.cmd)&&!q.onBoard&&(q.touch||!xrPanelAt(h))){xrPress(h,q);h.clicked=null;return}
 }
 xrGrab(h)
}
// Headset wording: controllers only.
function xrWords(s){
 return String(s||'').replace(/，?或按数字 ?1[–-]\d/g,'').replace(/[，。]?按 ?1[–-]8 ?选择，?回车确认/g,'').replace(/再?按 ?E ?键?/g,'扣扳机').replace(/按 ?F ?键?/g,'按握键').replace(/点击或拖动/g,'用扳机选取').replace(/拖动/g,'移动').replace(/(请?)(点选|点按|点击)/g,'$1用扳机选').replace(/鼠标/g,'射线').replace(/滚轮/g,'左摇杆').replace(/^[EFRC]　/,'').replace(/ [RC]$/,'').replace(/　?[↵⏎]/g,'').trim()
}
// Gloves follow both controllers. The one that holds a package closes on its corner.
const xrMirror=q=>q.set(q.x,-q.y,-q.z,q.w)
function xrGloveFor(h,left){
 if(h.glove&&h.gloveLeft===left)return
 if(h.glove)h.glove.removeFromParent()
 const holder=group(h.hand),o=model(holder,'PlayerGlove');holder.name='VR 手套'
 longSleeve(o);o.scale.x=left?1:-1;o.traverse(x=>{x.castShadow=x.receiveShadow=false;x.frustumCulled=false})
 h.glove=holder;h.gloveLeft=left;h.fit=gloveSkin(o);h.bend=0
}
const xrRest=new T.Quaternion().setFromEuler(new T.Euler(-.22,PI,0,'YXZ')),xrGP=V(),xrGQ=new T.Quaternion(),xrIP=V(),xrIQ=new T.Quaternion()
const xrRodGrip=new T.Quaternion().setFromEuler(new T.Euler(PI,0,0))
function xrUpdateGlove(h,dt){
 xrGloveFor(h,h.source?.handedness==='left')
 h.fit.bare(screen==='changing')
 const entryHeld=screen==='changing'&&intakeGoods&&intakeAnchor.parent===h.hand
 const left=h.gloveLeft,holding=hand.visible&&hand.parent===h.hand||!!entryHeld,size=.86,skin=h.fit.skin
 const pull=h.source?.gamepad?.buttons?.[0]?.value||0,squeeze=h.source?.gamepad?.buttons?.[1]?.value||(h.grab?1:0)
 let thumb=0
 if(entryHeld){
  xrGQ.copy(xrRodGrip);xrGP.set(left?-.015:.015,.013,-.047);thumb=.6
 }else if(holding){
  const item=hand.children[0],dims=item?.userData.size||[.13,.03,.09]
  xrIP.copy(hand.position);xrIQ.copy(hand.quaternion)
  if(left){xrIP.x*=-1;xrMirror(xrIQ)}
  if(current===7){
   xrGQ.copy(xrIQ).multiply(pinchFrame);xrGP.set(.028,-.012,.018).applyQuaternion(xrIQ).add(xrIP).sub(pinchHold.clone().multiplyScalar(size).applyQuaternion(xrGQ));thumb=1.03
  }else if(current===1||current===3||current===4){
   // Palm anchor in the closed glove, measured midway between the curled fingers.
   const shaft=item.userData.shaftGrip
   xrGP.set(0,(shaft?.y??dims[1]*.48)-.027,(shaft?.z??0)+.071).applyQuaternion(xrIQ).add(xrIP)
   xrGQ.copy(xrIQ).multiply(xrRodGrip);thumb=1.08
  }else{pinchPose(xrIP,xrIQ,dims,hand.scale.x,size,xrGP,xrGQ);thumb=thumbFor(dims[1],size)}
  if(left){xrGP.x*=-1;xrMirror(xrGQ)}
 }else{xrGP.set(left?-.012:.012,-.022,.09);xrGQ.copy(xrRest)}
 const k=headlessFast?1:1-Math.exp(-dt*18)
 h.glove.position.lerp(xrGP,k);h.glove.quaternion.slerp(xrGQ,k);h.glove.scale.setScalar(size)
 h.bend=mix(h.bend,holding?1:0,k)
 const rod=holding&&(current===1||current===3||current===4)
 h.fit.pose.touch.value=h.bend;h.fit.pose.thumb.value=mix(h.fit.pose.thumb.value,thumb,k)
 morph(skin,'Point',holding?0:.8*(1-squeeze));morph(skin,'Relax',holding?0:.2)
 morph(skin,'Grip',holding?rod?.98:.03:Math.max(squeeze*.9,.12+.16*pull));morph(skin,'Carry',holding?rod?.02:.16:0)
}
// A small name tag at the end of the ray: what is hit, and how far it still is.
function xrTag(h,q){
 const gap=q?.cmd&&!q.onBoard?reachGap(q.cmd):0
 const cue=q?.cmd&&!q.onBoard?(q.touch?'手边 · ':'')+(!hand.visible&&xrTakeCmd(q.cmd)?'扳机拿起　':hand.visible&&xrUseCmd(q.cmd)?'扳机　':''):''
 const text=q?.cmd&&!q.onBoard?cue+xrWords(q.name||q.label)+(gap>0?'　还差 '+Math.max(.1,gap).toFixed(1)+' m':''):''
 if(!text){h.tag.visible=false;return}
 if(h.tagText!==text){
  h.tagText=text
  const c=h.tag.material.map.image,g=c.getContext('2d');g.clearRect(0,0,c.width,c.height)
  g.font='600 40px "Microsoft YaHei","PingFang SC",sans-serif'
  const w=Math.min(c.width-4,g.measureText(text).width+52),x=(c.width-w)/2
  g.fillStyle=gap>0?'rgba(66,52,22,.93)':'rgba(10,46,54,.93)';g.beginPath();g.roundRect(x,4,w,72,18);g.fill()
  g.fillStyle=gap>0?'#ffe0a3':'#e9fffb';g.textAlign='center';g.textBaseline='middle';g.fillText(text,c.width/2,42,w-30)
  h.tag.material.map.needsUpdate=true
 }
 const d=q.d??1.5
 h.tag.visible=true;h.tag.position.set(0,.045*clamp(d,.6,2.6),-d+.03);h.tag.scale.setScalar(clamp(d,.5,2.6))
 h.tag.quaternion.copy(h.hand.quaternion).invert().multiply(camera.quaternion)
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
  const tagCanvas=document.createElement('canvas');tagCanvas.width=768;tagCanvas.height=80
  const tag=add(hand,new T.Mesh(new T.PlaneGeometry(.384,.04),vrBlank()));tag.material.map=new T.CanvasTexture(tagCanvas);tag.material.map.colorSpace=T.SRGBColorSpace;tag.renderOrder=932;tag.visible=false
  const h={hand,tag,grab:null,id:'controller-'+j,source:null,line,dot,ray:new T.Raycaster(),step:false,clicked:null,dir:null}
  xrHands.push(h)
  hand.addEventListener('connected',e=>{h.source=e.data})
  hand.addEventListener('disconnected',()=>{xrDrop(h);xrRelease(h);h.source=null;line.visible=dot.visible=tag.visible=false})
  hand.addEventListener('selectstart',()=>{if(isXR())xrPress(h)})
  hand.addEventListener('selectend',()=>xrRelease(h))
  hand.addEventListener('squeezestart',()=>xrSqueeze(h))
  hand.addEventListener('squeezeend',()=>xrDrop(h))
 }
 xrBlink=add(camera,new T.Mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({color:0x0b1d24,transparent:true,depthTest:false,depthWrite:false,toneMapped:false})),0,0,-.3)
 xrBlink.renderOrder=999;xrBlink.visible=false;xrBlink.name='VR 转场淡入'
 xrRoot.visible=false
}
function xrPanelValues(){
 const v=xrPanelRaw()
 v.title=xrWords(v.title);v.lead=xrWords(v.lead);v.detail=xrWords(v.detail)
 for(const e of [...v.list,...v.navbar]){e.label=xrWords(e.label);if(e.note)e.note=xrWords(e.note)}
 return v
}
function xrPanelRaw(){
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
 if(screen==='changing'){title='入区准备　'+(changeStep+1)+' / 9';lead=changingActions[changeStep];detail='左摇杆移动，右摇杆转向。走近后，用扳机指向实物操作。'}
 if(screen==='roles'){title='选择角色';lead=examRole<0?'选择岗位后继续':roles[examRole]}
 if(screen==='cases')lead=examRole>=0?roles[examRole]:'自由练习'
 if(screen==='levels')lead=roles[0]+' '+scoreText(total(0))+'　　'+roles[1]+' '+scoreText(total(1))
 if(screen==='skip')lead='跳过「'+stages[current]+'」将记 0 分。'+(exam?'考试中不能重试。':'可在选关页重试。')
 if(screen==='help'){lead='扳机拿取或操作，持物的手按握键放回。';detail='左摇杆移动，右摇杆转向。空手按住握键可抓着面板移动，松开即停。'}
 if(screen==='film'){lead=$('timeDisplay')?.textContent||'正在载入';title=recordings[videoKey]}
 if(screen==='reference')title=photoTitles[referenceKey]||'查看参考图'
 if(screen==='scores'){
  lead=exam?roles[examRole]+'　'+scoreText(total(examRole))+' / 100　'+syncState()[1]:roles.map((v,k)=>v+' '+scoreText(total(k))+' / 100').join('　')
  records=(exam?[examRole]:[0,1]).flatMap(r=>track(r).map(n=>({label:stages[n]+'　'+scoreText(attempts[op][n].points)+' / '+limits[n],note:summaryOf(n)})))
 }
 if(screen==='complete'){
  lead=scoreText(S.points)+' / '+limits[current]+' 分　'+S.last;if(exam)detail=syncState()[1]
  records=S.events.map(e=>({label:e.name+'　'+(e.kind==='miss'?'答错':e.kind==='omit'?'跳过':'+'+scoreText(e.value)),note:e.note}))
 }
 const list=[],navbar=[],seen=new Set()
 function addEntry(list,cmd,label,more={}){
   if(!label||seen.has(cmd)||cmd==='vr')return
   seen.add(cmd);list.push({cmd,label:label.trim(),...more})
 }
 if(screen==='tasks'||screen==='check'){
  S.goods.forEach((g,i)=>{
   if(screen==='check'&&!S.cart[i])return
   const note=g.cab+'　目标 '+g.qty+'　车内 '+S.cart[i]+'　读签 '+S.scanned[i]
   addEntry(list,'locate:slot:'+i,g.slot+'   '+g.name,{note,selected:S.cart[i]>0})
   if(S.cart[i])addEntry(list,'returnCart:'+i,'退回 '+g.name,{note:'从推车退回本货位'})
  })
 }
 if(laserVR()){
  lead='一手按住使能，另一手按方向或推摇杆'
  detail=S.enabler!=null?(S.stick!=null?'双手控制中':'已使能'):'等待双手同时操作'
 }
 for(const b of hud.querySelectorAll('button[data-do]')){
  if(b.disabled||screen==='cases'&&b.closest('[hidden]'))continue
  const cmd=b.dataset.do
  if(['approach','entryHelp'].includes(cmd)||cmd.startsWith('change:')||cmd==='x:drag'||cmd==='vr'||cmd==='x:angle'||cmd==='foot:crouch'||seen.has(cmd)||b.closest('.stockcols'))continue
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
   if(current===1&&z.cmd.startsWith('x:inspect:')||z.anatomy||z.cmd.startsWith('x:piece:')||z.hide?.()||['enable','stick','x:lcd','x:drag'].includes(z.cmd)||z.cmd.startsWith('x:pick:')&&current===0)continue
   addEntry(list,z.cmd,z.name,{hold:z.hold,latch:z.latch})
  }
 }
 if(!screen&&pushing()&&!msg.className)detail='左摇杆推车，右摇杆转向。到位后提交。'
 if(screen==='complete'||screen==='scores')list.push(...records)
 if(!screen&&current===0&&S.held>=0)detail=(S.read?'已读签 ':'手持 ')+S.goods[S.held].name+'  × '+S.batch
 if(!screen&&current===5&&S.mode==='cabinet'&&S.held>=0)detail=S.poseData[S.held][0]+' × '+S.batch
 addEntry(navbar,'exitVR','退出 VR')
 return {title,lead,detail,list,navbar}
}
function drawXR(){
 if(!isXR()||!xrDesk)return
 const g=xrCtx,modal=!!screen&&screen!=='changing',cinema=screen==='film'||screen==='reference',laser=laserVR()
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
 label(title,41,57,42,'#87ebd9',466)
 tile({cmd:'xrHeight:-1',label:'降低'},525,19,98,74,true)
 tile({cmd:'xrHeight:0',label:'校准',note:'视高 '+(xrEyeCm/100).toFixed(2)+' m'},633,15,157,82,true)
 tile({cmd:'xrHeight:1',label:'升高'},800,19,98,74,true)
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
  g.drawImage(refPhotos.hold,734,204,414,446)
  const actions=[['enable','按住使能',967,254,151,78],['nav:2','↑',879,419,88,73],['nav:0','←',790,494,88,73],['nav:1','→',968,494,88,73],['nav:3','↓',879,569,88,73]]
  for(const [cmd,label,x,y,w,h] of actions)tile({cmd,label,latch:true,selected:cmd==='enable'&&S.enabler!=null},x,y,w,h)
  y0=660;y1=757;cols=4;rows=1
 }
 const macro=!screen&&current===1&&S.held>=0
 const pool=screen==='cases'?[]:list.filter(o=>macro?o.cmd?.startsWith('x:choice:'):!laser||!o.latch)
 if(macro){
  xrPopupRect(xrFilm,[-636,52,621,419],621,419)
  const edits=list.filter(o=>!o.cmd?.startsWith('x:choice:'))
  const width=1138/Math.max(1,edits.length)
  edits.forEach((entry,k)=>tile(entry,35+k*width,667,width-9,83,true))
 }
 const count=cols*rows,pages=Math.max(1,Math.ceil(pool.length/count))
 xrPage=clamp(xrPage,0,pages-1)
 if(!cinema&&!laser&&pool.length<2)cols=1
 const tw=(w+13)/cols,th=(y1-y0)/rows
 pool.slice(xrPage*count,(xrPage+1)*count).forEach((item,i)=>tile(item,x0+i%cols*tw,y0+Math.floor(i/cols)*th,tw-13,th-11))
 if(screen==='cases'){
  // A single column keeps the trigger fixed while the list opens below it.
  const trigger=list.find(o=>o.cmd==='caseToggle'),options=list.filter(o=>o.cmd.startsWith('pickCase:'))
  const row=(item,y,head=false)=>{
   box(45,y,1110,98,head?'#285678':item.selected?'#26667c':'#1c3c56',14)
   label(item.label,86,y+49,36,'#f5fbff',950)
   if(head){
    const d=caseOpen?-10:10
    g.beginPath();g.moveTo(1066,y+49-d);g.lineTo(1086,y+49+d);g.lineTo(1106,y+49-d)
    g.strokeStyle='#bce8ff';g.lineWidth=5;g.stroke()
   }else if(item.selected)label('✓',1086,y+49,42,'#92f8e1',60,'center')
   xrRects.push({...item,x:45,y,w:1110,h:98})
  }
  row(trigger,182,true)
  options.forEach((item,i)=>row(item,296+i*106))
  const confirm=list.find(o=>o.cmd==='startExam')
  tile(list.find(o=>o.cmd==='roles'),45,546,examRole<0?1110:543,101)
  if(examRole>=0)tile(confirm||{label:'进入考核'},612,546,543,101)
  label(caseOpen?'扣动扳机选择术式':caseChoice<0?'扣动扳机展开术式列表':'确认术式后进入考核',600,710,29,'#abc8d2',1070,'center',400)
 }else if(!cinema&&!laser&&!macro){
  if(pages>1){
   if(xrPage>0)tile({cmd:'pageXR:-1',label:'上一页'},39,670,250,74,true)
   if(xrPage<pages-1)tile({cmd:'pageXR:1',label:'下一页'},906,670,250,74,true)
   label((xrPage+1)+' / '+pages,600,707,32,'#a1eddf',232,'center')
  }else label(releaseCargo()?'持物手扣扳机放置或装配　·　按握键放回':'靠近或指向物品扣扳机拿取　·　空处握键移动面板',600,710,29,'#abc8d2',1070,'center',400)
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
 const touch=xrTouch(h)
 if(touch){h.over=false;h.through=false;return touch}
 if(xrDesk.visible){
  xrPlane.updateWorldMatrix(true,false)
  const pt=ray.intersectObject(xrPlane)[0]
  h.over=!!pt
  if(pt){
   const px=pt.uv.x*XR_W,py=(1-pt.uv.y)*XR_H
   const b=xrRects.find(v=>px>=v.x&&px<=v.x+v.w&&py>=v.y&&py<=v.y+v.h)
   // Only its buttons catch the ray. Bare panel lets it through to the instruments behind,
   // and anything held nearer than the panel is reached first.
   const near=screen==='changing'?changeHit(ray):screen?null:matchesRay(ray),nd=near?.pt?near.pt.distanceTo(ray.ray.origin):Infinity
   if(near&&(nd<pt.distance||!b)){h.through=nd>pt.distance;return {...near,d:nd}}
   h.through=false
   return b?{...b,onBoard:true,d:pt.distance,pt:pt.point}:{d:pt.distance}
  }
 }else h.over=false
 h.through=false
 const z=screen==='changing'?changeHit(ray):matchesRay(ray)
 if(z&&z.pt)z.d=z.pt.distanceTo(ray.ray.origin)
 return z
}
function xrBuzz(h,strength=.34,duration=42){
 try{h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(strength,duration)?.catch?.(()=>{})}catch{}
}
function xrPress(h,chosen=null){
 if(motion||!h.hand.visible||h.grab)return
 const picked=chosen||xrPick(h)
 if(!picked?.cmd)return
 if(!screen&&hand.visible&&hand.parent!==h.hand&&(xrUseCmd(picked.cmd)||xrTakeCmd(picked.cmd))&&!picked.onBoard){
  say('请用持物的手扣扳机操作');return
 }
 if(!hand.visible&&xrTakeCmd(picked.cmd))pickupHand=h.id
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
function xrAlignView(targetScene=scene,targetCamera=alignCam){
 const old=renderer.getRenderTarget(),active=renderer.xr.enabled,visible=xrRoot.visible,auto=renderer.shadowMap.autoUpdate,oldClear=renderer.shadowMap.needsUpdate
 xrRoot.visible=false;xrHands.forEach(h=>{h.line.visible=h.dot.visible=h.tag.visible=false})
 renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false
 try{renderer.setRenderTarget(xrAlign);renderer.render(targetScene,targetCamera)}
 finally{renderer.setRenderTarget(old);renderer.xr.enabled=active;xrRoot.visible=visible;renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.needsUpdate=oldClear}
}
function xrMove(h,dt){
 const pad=h.source?.gamepad
 if(!pad||h.grab||motion)return
 if(screen==='changing')return intakeStick(h,pad.axes,dt)
 if(screen||!S||S.done)return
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
 if(bg.visible||xrStudying()){if(w>.26){if(h.source.handedness==='left')lesson?.zoom?.(y*dt*810);else lesson?.orbit?.(x*dt*325,y*dt*325)}return}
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
  if(Math.abs(p.x)<(supplyRoom.visible?3.41:orSpace.x-.27)&&Math.abs(p.z)<(supplyRoom.visible?3.22:orSpace.z-.27)&&!walkBlocked(p,at)){rig.position.add(change);rig.updateMatrixWorld(true);footSave();if(current===0)yieldWay(instructor)}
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
 }else if(xrStudying()&&xrOptics){
  const still=['optic',S.held,S.detail,S.rx,S.ry,S.zoom,S.aperture,motion?xrFrames:0].join('_')
  if(xrFocus!==still){xrAlignView(xrOptics.studio,xrOptics.lens);xrFocus=still}
 }else xrFocus=null
 if(walkingStage()&&!pushing()&&xrFrames>3&&!screen)footSave()
 for(const h of xrHands){
  if(!h.hand.visible||!h.source){h.line.visible=h.dot.visible=h.tag.visible=false;if(h.glove)h.glove.visible=false;continue}
  xrMove(h,dt);xrDragPanel(h);xrUpdateGlove(h,dt);h.glove.visible=true
  const q=xrPick(h),dist=q?.d??2.65
  h.tip=q?.cmd?.startsWith('x:take:')?q.cmd:''
  h.dot.position.z=-dist+.007;h.line.scale.z=dist;h.line.visible=true;h.dot.visible=!!q
  h.dot.scale.setScalar(clamp(dist,.81,2.4))
  h.dot.material.color.setHex(q?.cmd?0x63f5d6:0xaabdc7)
  h.line.material.color.setHex(q?.cmd?0x47eed6:0x9fb7bb)
  if(h.last!==q?.cmd&&q?.cmd)xrBuzz(h,.1,12)
  h.last=q?.cmd;xrTag(h,q)
 }
 if(current===3)previewTip(xrHands.find(h=>h.source&&h.hand.visible&&h.tip)?.tip)
 const through=!screen&&xrHands.some(h=>h.source&&h.through)
 if(through!==xrThrough){xrThrough=through;xrPlane.material.opacity=through?.34:1}
 if(xrBlink?.visible){const o=xrBlink.material.opacity-dt/.24;xrBlink.material.opacity=Math.max(0,o);xrBlink.visible=o>0}
}
let xrRequesting=false,canPresentVR=null
function detectXR(){
 if(window.pcvrNative||!navigator.xr?.isSessionSupported||!isSecureContext)return
 navigator.xr.isSessionSupported('immersive-vr').then(v=>canPresentVR=v).catch(()=>{canPresentVR=null})
}
detectXR()
navigator.xr?.addEventListener?.('devicechange',detectXR)
async function startVR(){
 if(isXR()||xrRequesting)return
 const pc=window.pcvrPlayer
 if(!window.pcvrNative&&(!navigator.xr||!isSecureContext||canPresentVR===false&&!pc)){
  if(pc?.active){pc.failed();return}
  detectXR();back=screen;menu('vrHelp');return
 }
 leaveUltra()
 xrRequesting=true
 let session=null,entered=false
 try{
  session=window.pcvrNative?await window.pcvrNative.request(pc.quality):await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['bounded-floor']})
  pc?.watch?.(session)
  finishFlight();createXRBoard();xrFrames=0;xrNeutralY=null;xrPinned=false;xrStamp='';xrPose={eye:camera.position.clone(),aim:camTarget.clone()}
  xrRoot.visible=true;hot.hidden=true
  session.addEventListener('end',()=>{
    if(screen==='changing'){
     const eye=entryEye(),aim=eye.clone().add(camera.getWorldDirection(V()))
     xrPose={eye,aim}
    }
    xrRoot.visible=false;xrHands.forEach(h=>{xrDrop(h);xrRelease(h);h.dot.visible=h.line.visible=h.tag.visible=false});xrBlink.visible=false
   xrSetMedia(null);cancelHolding()
   rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.updateMatrixWorld(true)
   requestAnimationFrame(()=>{
    onWinSize()
    if(current>=0&&S&&!S.done&&!videoOpen){const k=screen;clearTargets();lesson.show(true);screen=k}
    else if(xrPose)cameraAt(xrPose.eye,xrPose.aim,viewFov)
    if(!videoOpen)renderUI();invalidate(3)
    if(entered)pc?.end()
   })
  },{once:true})
  renderer.xr.setFramebufferScaleFactor(pc?.scale??.91)
  await renderer.xr.setSession(session)
  if(screen==='help')closeMenu()
  if(!screen&&lesson&&!S?.done){clearTargets();lesson.show(true)}
  drawXR()
  entered=true;pc?.entered(session)
 }catch(e){
  if(session)await session.end().catch(()=>{})
  if(pc?.active){pc.failed(e);return}
  back=screen;menu('vrHelp')
 }finally{xrRequesting=false}
}
