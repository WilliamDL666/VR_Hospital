// Keyboard and tracked input use identical graded actions, independent targeting.
let pickupHand=''
function releaseCargo(){
 if(!S||screen||S.done||motion||pushing())return ''
 if(current===4&&S.phase===1&&!coopQuestion())return 'x:tray'
 if(S.held<0)return ''
 if(current===0||current===5&&(S.mode==='cabinet'||S.mode==='bed'))return 'x:store'
 if(current===1)return 'x:putback'
 if(current===3&&['dock','lens','tool','guard'].includes(assemblyPhase().kind)&&S.lock<=1||current===4&&S.phase===3)return 'x:return'
 return ''
}
const keyLabel=(k,text)=>isXR()?text:k+'　'+text
function reachCommand(){
 if(current===0&&S.held>=0)return S.read?'x:place':'x:scan'
 if(current===5&&S.mode==='cabinet'&&S.held>=0)return 'x:place'
 if(current===5&&S.mode==='bed'&&S.held>=0)return 'x:apply'
 if(current===2&&S.step>0)return S.step===1?'x:cover':'x:submit'
 return ''
}
function keyboardAct(){
 const us={source:'key',id:'kbd'},cmd=reachCommand()
 if(cmd){doAction(cmd,us);return}
 const b=document.querySelector('#hot button[data-do]:hover,.worldtag[data-do]:hover')
 if(b&&!b.disabled&&!b.hidden){doAction(b.dataset.do,us);return}
 
 const obj=aimPointer&&document.elementFromPoint(aimPointer.x,aimPointer.y)===view&&aimAt(aimPointer.x,aimPointer.y)
 if(!obj&&current===0&&S.view==='focus'&&S.focus>=0&&S.held<0){doAction('x:pick:'+S.focus,us);return}
 if(!obj&&current===5&&S.mode==='cabinet'&&Number.isInteger(S.cabFocus)&&S.cabFocus>=0&&S.held<0){doAction('x:pick:'+S.cabFocus,us);return}
 const h=obj||aimAt(innerWidth*.5,innerHeight*.5)
 if(h){if(!worldDown(h,us))doAction(h.cmd,{...us,hit:h,uv:h.uv,point:h.pt});return}
 if(current===5&&S.mode==='bed'){
  const {k,tag}=poseDesc()
  if(tag!=='done')doAction(k>=0?'x:fromcart:'+k:'x:apply',us)
 }else if(current===0||current===1||current===2)say('先将鼠标移到要操作的实物上')
}
// The right wrist follows the camera only on desktop. Preserve depth and head tracking in XR.
const gloveRig=group(camera),glovedRight=model(gloveRig,'PlayerGlove')
gloveRig.visible=false;glovedRight.scale.x=-1
glovedRight.traverse(o=>{o.castShadow=o.receiveShadow=false})
const handSkin=glovedRight.getObjectByName('Glove')||glovedRight.getObjectByProperty('isMesh',true)
const fingerPose=(key,n)=>{
 const k=handSkin?.morphTargetDictionary?.[key]
 if(k!==undefined)handSkin.morphTargetInfluences[k]=n
}
const gloveUp=new T.Quaternion().setFromEuler(new T.Euler(PI,-.23,-.09,'YXZ'))
const gloveRest=new T.Quaternion().setFromEuler(new T.Euler(-.18,-PI+.75,-.47,'YXZ'))
const wristPose=new T.Quaternion(),wristPos=V()
let gloveBend=0,reachAmt=0,handMargin=0
const handContact={value:0}
if(handSkin?.material){
 handSkin.material=handSkin.material.clone()
 handSkin.material.onBeforeCompile=shader=>{
  shader.uniforms.carryBlend=handContact
  shader.vertexShader='varying vec3 substrate;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsubstrate=position;')
  shader.fragmentShader='varying vec3 substrate; uniform float carryBlend;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat covered = length((substrate.xz-vec2(0.002,0.09))/vec2(.081,.065)); diffuseColor.rgb*=1.0-.36*carryBlend*(1.0-smoothstep(.35,1.08,covered));')
 }
}
function updateGlove(dt){
 const carrying=hand.visible&&hand.parent===camera
 const free=current===0||current===1||current===2||current===5&&S?.mode!=='pose'||current===3&&bench.visible||current===4&&bench.visible
 const shown=!isXR()&&!screen&&S&&!S.done&&!bg.visible&&(carrying||free)&&!pushing()
 if(!shown){gloveRig.visible=false;return}
 const was=gloveRig.visible
 gloveRig.visible=true
 const w=2*Math.tan(camera.fov*PI/360),scale=clamp(w/1.18,.195,1.05)
 const pick=!carrying&&!!hover&&/^x:(inspect|pick|fit|fromcart|take|cover|scan)/.test(hover.cmd)
 const smooth=headlessFast||!was?1:1-Math.exp(-dt*15)
 const bend=carrying?1:0,touch=pick?1:0
 const dodge=aimPointer&&hover&&aimPointer.x/innerWidth>.61&&aimPointer.y/innerHeight>.637&&!carrying?1:0
 const adjust=Math.max(Math.abs(gloveBend-bend),Math.abs(reachAmt-touch),Math.abs(handMargin-dodge))
 handMargin=mix(handMargin,dodge,smooth)
 reachAmt=mix(reachAmt,touch,smooth);gloveBend=mix(gloveBend,bend,smooth)
 if(carrying){
  const big=current===3||current===4
  const length=hand.children[0]?.userData.size?.[2]||.08
  const offset=big?.099:.085
  hand.position.set((big?.12:.129)*scale,-.091*scale,-.376)
  hand.scale.setScalar(scale)
  wristPos.set(big?.033:.025,big?-.029:-.023,offset+length*.093).multiplyScalar(scale).applyQuaternion(hand.quaternion).add(hand.position)
  wristPose.copy(hand.quaternion).multiply(gloveUp)
 }else{
  wristPos.set(w*Math.min(.271,camera.aspect*.154)-reachAmt*.023*scale,w*((current===1?-.20:-.171)+.016*reachAmt-.091*handMargin),-.325)
  wristPose.copy(gloveRest)
 }
 const sway=!!['KeyW','KeyA','KeyS','KeyD'].some(k=>pressedKeys.has(k))
 if(sway&&!headlessFast){const wave=Math.sin(elapsed*8)*.003*scale;wristPos.y+=wave;if(carrying)hand.position.y+=wave}
 if(adjust>.003||sway||!was||wristPos.distanceToSquared(gloveRig.position)>.00000025)invalidate()
 gloveRig.position.lerp(wristPos,smooth);gloveRig.quaternion.slerp(wristPose,smooth);gloveRig.scale.setScalar(scale)
 handContact.value=gloveBend
 const narrow=current===3||current===4
 fingerPose('Relax',.24*(1-gloveBend)*(1-reachAmt))
 fingerPose('Grip',(narrow?.62:.062)*gloveBend+.27*(1-gloveBend)*(1-reachAmt))
 fingerPose('Carry',(narrow?.34:.851)*gloveBend)
 fingerPose('Point',reachAmt*.85)
}
