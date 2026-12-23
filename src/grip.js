// Keyboard and tracked input use identical graded actions, independent targeting.
let pickupHand=''
function releaseCargo(){
 if(!S||screen||S.done||motion||pushing())return ''
 if(current===4&&S.phase===1&&!coopQuestion())return 'x:tray'
 if(S.held<0)return ''
 if(current===0||current===2&&isXR()||current===5&&(S.mode==='cabinet'||S.mode==='bed'))return 'x:store'
 if(current===1)return 'x:putback'
 if(current===7)return 'x:cancel'
 if(current===3&&['assemble','dock','lens','tool','guard'].includes(assemblyPhase().kind)&&S.lock<=1||current===4&&S.phase===3)return 'x:return'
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
 }else if(current===0||current===1||current===2)say('先指向要操作的实物，再按 E')
}
// What E would do right now, and how far the hovered object still is.
function keyFires(h){
 const cmd=reachCommand()
 return cmd?cmd===h.cmd:!/^x:(drag|lcd)/.test(h.cmd)
}
function reachGap(cmd){
 const [,verb,k]=cmd.split(':'),i=+k,left=(p,r)=>Math.max(0,distanceTo(p)-r)
 if(current===0){
  if(verb==='pick')return left(world(stock.hitSlots[i],0,0,.19),1.16)
  if(verb==='scan')return left(stock.reader,1.13)
  if(verb==='place')return left(nearCart(),.952)
 }
 if(current===5&&S.mode==='cabinet'){
  if(verb==='pick'&&cabinetFrames[i])return left(world(cabinetFrames[i].slot,0,0,.209),1.23)
 }
 return 0
}
// The right wrist follows the camera only on desktop. Preserve depth and head tracking in XR.
const gloveRig=group(camera),glovedRight=model(gloveRig,'PlayerGlove')
gloveRig.visible=false;glovedRight.scale.x=-1
glovedRight.traverse(o=>{o.castShadow=o.receiveShadow=false})
// A longer sleeve keeps its open end behind the player during a full reach.
const longSleeve=root=>root.traverse(o=>{if(o.name==='Sleeve'){o.scale.z=2.3;o.position.z=.0988}})
longSleeve(glovedRight)
// Raw glove space: wrist at the origin, fingers +Z, back of the hand +Y, thumb -X. The mesh has no
// thumb opposition, so the thumb is swung over the palm here and closed to the thickness of the item.
function gloveSkin(root){
 const skin=root.getObjectByName('Glove')||root.getObjectByProperty('isMesh',true)
 const pose={thumb:{value:0},touch:{value:0}}
 if(!skin?.material)return {skin,pose}
 if(skin.morphTargetInfluences)skin.morphTargetInfluences=skin.morphTargetInfluences.slice()
 skin.material=skin.material.clone();skin.material.color.multiplyScalar(.74);skin.material.roughness=.62
 skin.material.onBeforeCompile=shader=>{
  shader.uniforms.thumbSwing=pose.thumb;shader.uniforms.carryBlend=pose.touch
  shader.vertexShader=`varying vec3 substrate;uniform float thumbSwing;
float thumbWeight(vec3 p){float x=-p.x;return smoothstep(0.,.017,x-(.027+.015*clamp(p.z/.06,0.,1.)))*(1.-smoothstep(.103,.112,p.z))*smoothstep(-.004,.024,p.z);}
vec3 thumbTurn(vec3 d,float w){
 float a=thumbSwing*w,b=.42*min(1.,thumbSwing)*w;d.x=-d.x;
 d=vec3(cos(a)*d.x+sin(a)*d.y,cos(a)*d.y-sin(a)*d.x,d.z);
 d=vec3(cos(b)*d.x-sin(b)*d.z,d.y,sin(b)*d.x+cos(b)*d.z);d.x=-d.x;return d;}
`+shader.vertexShader.replace('#include <defaultnormal_vertex>','objectNormal=thumbTurn(objectNormal,thumbWeight(position));\n#include <defaultnormal_vertex>')
   .replace('#include <project_vertex>','{vec3 pv=vec3(-.027,-.005,.026);transformed=pv+thumbTurn(transformed-pv,thumbWeight(position));}\n#include <project_vertex>')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nsubstrate=position;')
  shader.fragmentShader='varying vec3 substrate; uniform float carryBlend;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat covered=length((substrate.xz-vec2(-.004,.105))/vec2(.06,.07))+step(0.,substrate.y)*2.; diffuseColor.rgb*=1.0-.42*carryBlend*(1.0-smoothstep(.4,1.1,covered));')
 }
 return {skin,pose}
}
const ownGlove=gloveSkin(glovedRight),handSkin=ownGlove.skin
const morph=(skin,key,n)=>{const k=skin?.morphTargetDictionary?.[key];if(k!==undefined)skin.morphTargetInfluences[k]=n}
const fingerPose=(key,n)=>morph(handSkin,key,n)
const gloveUp=new T.Quaternion().setFromEuler(new T.Euler(PI,-.23,-.09,'YXZ'))
const gloveRest=new T.Quaternion().setFromEuler(new T.Euler(-.12,-PI+.62,-.4,'YXZ'))
// Fingers behind the package, thumb on its printed face, palm at the lower right corner.
const pinchFrame=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(.78,0,-.626),V(0,-1,0),V(-.626,0,-.78)))
const pinchHold=V(.021,-.0125,.071)
function pinchPose(pos,quat,dims,packScale,glove,outP,outQ){
 const corner=V(Math.min(dims[0]*.5,.13)-.006,0,Math.min(dims[2]*.5,.1)-.004).multiplyScalar(packScale)
 outQ.copy(quat).multiply(pinchFrame)
 outP.copy(corner.applyQuaternion(quat)).add(pos).sub(pinchHold.clone().multiplyScalar(glove).applyQuaternion(outQ))
}
const thumbFor=(height,glove)=>clamp(Math.asin(clamp((height/glove+.004)/.056,.12,.99)),.34,1.42)
const wristPose=new T.Quaternion(),wristPos=V(),camInv=new T.Matrix4(),packP=V(),packQ=new T.Quaternion(),packS=V(),holdP=V(),holdQ=new T.Quaternion(),armP=V(),armQ=new T.Quaternion()
let gloveBend=0,reachAmt=0,thumbAmt=0,gloveSize=.7,holdAnim=null
const ARM=.66
const limitArm=p=>{const d=p.length();if(d>ARM)p.multiplyScalar(ARM/d);return p}
function carryFrom(matrix,near=false){
 if(headlessFast||isXR()||!hand.visible)return
 holdAnim={matrix,start:performance.now(),near};invalidate()
}
function intoCamera(matrix){camInv.copy(camera.matrixWorld).invert().multiply(matrix).decompose(packP,packQ,packS)}
function updateGlove(dt){
 const carrying=hand.visible&&hand.parent===camera,transit=heldTransit&&!isXR()
 const free=current===0||current===1||current===2||current===5&&S?.mode!=='pose'||current===3&&bench.visible||current===4&&bench.visible
 const shown=!isXR()&&!screen&&S&&!S.done&&!bg.visible&&(carrying||transit||free)&&!pushing()
 if(!shown){gloveRig.visible=false;holdAnim=null;return}
 const was=gloveRig.visible
 gloveRig.visible=true
 const w=2*Math.tan(camera.fov*PI/360),scale=clamp(w/1.18,.195,1.05),narrow=current===3||current===4
 const near=!carrying&&!transit&&!!hover?.pt&&/^x:(inspect|pick|fit|fromcart|take|cover|scan)/.test(hover.cmd)&&reachGap(hover.cmd)<=0
 const smooth=headlessFast||!was?1:1-Math.exp(-dt*13)
 let bend=0,touch=0,thumb=0,follow=smooth,small=.7*scale
 if(carrying){
  bend=1
  const item=hand.children[0],dims=item?.userData.size||[.13,.03,.09]
  if(current===7){
   cableGrip();small=1.09*scale
   wristPose.copy(hand.quaternion).multiply(pinchFrame)
   wristPos.set(.033,-.014,.018).multiplyScalar(hand.scale.x).applyQuaternion(hand.quaternion).add(hand.position)
   wristPos.sub(pinchHold.clone().multiplyScalar(small).applyQuaternion(wristPose))
   thumb=1.03
  }else if(narrow){
   hand.position.set(.12*scale,-.091*scale,-.376);hand.scale.setScalar(scale);small=scale
   wristPos.set(.033,-.029,.099+dims[2]*.093).multiplyScalar(scale).applyQuaternion(hand.quaternion).add(hand.position)
   wristPose.copy(hand.quaternion).multiply(gloveUp)
  }else{
   holdP.set(.13*scale,-.105*scale,-.41);holdQ.setFromEuler(new T.Euler(1.02,-.1,.05))
   let size=scale;thumb=thumbFor(dims[1]*scale,small)
   if(holdAnim){
    // Shelf to hand: reach out, close on the package, draw it back.
    const t=clamp((performance.now()-holdAnim.start)/(holdAnim.near?300:560)),out=holdAnim.near?0:.4
    intoCamera(holdAnim.matrix)
    const full=.63,start=packS.x/full,meet=limitArm(packP.clone())
    if(t<out){
     const u=sm(t/out),v=sm((t-out*.4)/(out*.6))
     hand.position.copy(packP).lerp(meet,v);hand.quaternion.copy(packQ);size=start;bend=v
    }else{
     const u=sm((t-out)/(1-out))
     hand.position.copy(holdAnim.near?packP:meet).lerp(holdP,u);hand.position.y+=Math.sin(u*PI)*.018
     hand.quaternion.copy(packQ).slerp(holdQ,u);size=mix(start,scale,u)
    }
    hand.scale.setScalar(size)
    armP.copy(hand.position);if(t<out)armP.copy(meet)
    small=mix(Math.min(1,.7*size),.7*scale,sm((t-out)/(1-out)))
    pinchPose(armP,hand.quaternion,dims,size,small,wristPos,wristPose)
    thumb=thumbFor(dims[1]*size,small)+(t<out?.5*(1-sm(t/out)):0)
    follow=t<out?1-Math.exp(-dt*22):1
    if(t>=1)holdAnim=null
    invalidate()
   }else{
    hand.position.copy(holdP);hand.quaternion.copy(holdQ);hand.scale.setScalar(scale)
    pinchPose(holdP,holdQ,dims,scale,small,wristPos,wristPose)
   }
  }
 }else if(transit&&heldTransit.userData.size){
  // Setting down: the glove stays on the package until it touches the surface, then opens and leaves.
  const t=heldTransit.userData.travel||0,dims=heldTransit.userData.size
  heldTransit.updateWorldMatrix(true,false);intoCamera(heldTransit.matrixWorld)
  small=mix(.7*scale,.86,sm(t/.7));pinchPose(limitArm(packP),packQ,dims,packS.x,small,wristPos,wristPose)
  const open=heldTransit.userData.keep?0:sm((t-.84)/.16)
  thumb=thumbFor(dims[1]*packS.x,small)+.6*open;bend=1-.8*open;follow=1
 }else{
  wristPos.set(w*Math.min(.335,camera.aspect*.19),-w*(current===1?.262:.248),-.4);wristPose.copy(gloveRest)
  if(near){
   // The index finger comes up from the lower right and stops short of the target, so its label stays clear.
   touch=1
   const tip=camera.worldToLocal(hover.pt.clone()),d=Math.min(tip.length(),ARM+.1);tip.setLength(d-.025)
   tip.x+=.048;tip.y-=.03
   const from=V(.46,-.34,.02),dir=tip.clone().sub(from).normalize()
   wristPose.setFromRotationMatrix(new T.Matrix4().lookAt(dir,V(),V(-.25,1,.2)))
   wristPos.set(.03,-.004,.166).multiplyScalar(-small).applyQuaternion(wristPose).add(tip)
  }
 }
 const adjust=Math.max(Math.abs(gloveBend-bend),Math.abs(reachAmt-touch),Math.abs(thumbAmt-thumb))
 const quick=holdAnim||transit?follow:smooth
 reachAmt=mix(reachAmt,touch,smooth);gloveBend=mix(gloveBend,bend,quick);thumbAmt=mix(thumbAmt,thumb,quick);gloveSize=mix(gloveSize,small,quick)
 const sway=['KeyW','KeyA','KeyS','KeyD'].some(k=>pressedKeys.has(k))
 if(sway&&!headlessFast&&!holdAnim&&!transit){const wave=Math.sin(elapsed*8)*.0025*scale;wristPos.y+=wave;if(carrying)hand.position.y+=wave}
 if(adjust>.003||sway||!was||wristPos.distanceToSquared(gloveRig.position)>.00000025)invalidate()
 gloveRig.position.lerp(wristPos,follow);gloveRig.quaternion.slerp(wristPose,follow);gloveRig.scale.setScalar(gloveSize)
 ownGlove.pose.touch.value=gloveBend;ownGlove.pose.thumb.value=narrow?0:thumbAmt
 fingerPose('Relax',.3*(1-gloveBend)*(1-reachAmt))
 fingerPose('Grip',(current===7?.5:narrow?.62:.03)*gloveBend+.27*(1-gloveBend)*(1-reachAmt))
 fingerPose('Carry',(narrow?.34:.16)*gloveBend)
 fingerPose('Point',reachAmt*.88)
}
