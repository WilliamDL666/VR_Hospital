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
// All clinical and admission views share the same posed anatomy. The nail
// beds, skin creases and glove highlights use the *rest* coordinates so they
// travel with each finger and stay attached during opposition of the thumb.
const fingerFinish=`
 vec3 p=substrate*vec3(1083.42,1063.,1000.);
 float X=p.x,Z=p.z;
 bool thumb=X< -50.;
 vec4 tip=thumb ? vec4(-66.,99.,6.23,12.7)
  : X< -23. ? vec4(-37.45,170.2,4.89,11.8)
  : X<2. ? vec4(-10.50,179.7,5.23,12.1)
  : X<26. ? vec4(15.98,171.2,4.74,11.6)
  : vec4(39.2,148.7,4.05,9.75);
 float joint=thumb?70.:X< -23.?130.:X<2.?136.:X<26.?130.:114.;
 float twist=thumb?-.16:X< -23.?-.103:X<2.?-.018:X<26.?.057:.168;
 vec2 nailUV=vec2((p.x-tip.x-twist*(Z-tip.y+6.))/tip.z,(Z-tip.y+1.45)/tip.w);
 if(thumb)nailUV.x=(p.y+16.2)*.151+(p.x+66.)*.05;
 float dorsal=thumb?smoothstep(.15,.71,dot(fingerNormal,vec3(-.94,.34,0.))):smoothstep(.24,.65,fingerNormal.y);
 float nailEdge=length(pow(abs(vec2(nailUV.x,2.*nailUV.y+1.)),vec2(1.42)));
 float nail=(1.-smoothstep(.90,1.04,nailEdge))*dorsal;
 float cuticle=(1.-smoothstep(.03,.24,abs(nailEdge-1.02)))*dorsal;
 float moon=1.-smoothstep(.13,.25,length(vec2(nailUV.x*.17,nailUV.y+1.065)));
 float edge=smoothstep(-.166,-.06,nailUV.y+.043*nailUV.x*nailUV.x);
 float under=1.-smoothstep(-11.,6.,p.y);
 float bend=Z-joint+.56*sin(p.x*.45)+.87*cos(p.x*.22+Z*.16);
 float ip=Z-tip.y+(thumb?24.:21.)-.48*cos(p.x*.59);
 float hot=exp2(-.017*bend*bend)+exp2(-.033*ip*ip);
 float crease=exp2(-5.*bend*bend)+.63*exp2(-4.*(bend+1.6)*(bend+1.6))+.56*exp2(-6.*(ip-.4)*(ip-.4));
 float palm=exp2(-pow(abs((Z-47.)/33.),2.))*under;
 float hl=Z-76.+.006*X*X+.125*X;
 float ll=X+16.-12.*sin(.041*Z+.42);
 float fold=exp2(-.76*hl*hl)+exp2(-.57*ll*ll)+.38*exp2(-.32*(hl+5.)*(hl+5.));
 float wear=clamp(.4*hot+.3*exp2(-.014*(Z-tip.y)*(Z-tip.y))+.45*palm,0.,1.);
 float skinNoise=fract(52.982*fract(dot(floor((p.xz+.25*p.yy)*3.7),vec2(.0671,.00584))))-.5;
 float contactShadow=1.-.33*carryBlend*under*(1.-smoothstep(38.,75.,length(p.xz-vec2(-4.,103.))));
 vec3 albedo;
 float microGloss;
 if(bareSkin>.5){
  vec3 dermis=mix(vec3(.69,.427,.308),vec3(.78,.344,.249),wear);
  float back=smoothstep(.30,.78,fingerNormal.y)*smoothstep(-16.,17.,Z)*(1.-smoothstep(79.,102.,Z));
  float branch=X-9.+.17*Z+2.7*sin(.155*Z+.5*sin(X*.11));
  dermis-=vec3(.044,.009,.0)*back*(exp2(-.44*branch*branch)+.75*exp2(-.28*(branch+17.-.21*Z)*(branch+17.-.21*Z)));
  dermis+=vec3(.008,.012,.015)*sin(.19*Z+.132*X+sin(.23*Z));
  dermis*=1.-.098*crease-.152*cuticle-.126*palm*fold+.029*skinNoise;
  vec3 bed=mix(vec3(.734,.387,.347),vec3(.897,.727,.663),max(edge,.62*moon));
  bed+=vec3(.07,.034,.028)*exp2(-6.*nailUV.x*nailUV.x);
  albedo=mix(dermis,bed,nail);
  microGloss=mix(.55,.282,nail)+skinNoise*.025;
 }else{
  float pleat=sin(.88*Z+2.*sin(.24*X+.31*p.y))*.39+sin(1.6*Z+.28*X)*.31;
  float wrinkle=exp2(-.0025*(Z+25.)*(Z+25.))+.42*hot;
  albedo=mix(vec3(.067,.304,.383),vec3(.167,.472,.519),clamp(.42+.27*fingerNormal.y+.17*wear,0.,1.));
  albedo*=1.+.087*pleat*wrinkle-.082*crease-.09*palm*fold+skinNoise*.03;
  microGloss=.494+.04*wrinkle*pleat+.033*skinNoise;
 }
 diffuseColor.rgb*=albedo*contactShadow;
`
function gloveSkin(root){
 const skin=root.getObjectByName('Glove')||root.getObjectByProperty('isMesh',true)
 const pose={thumb:{value:0},touch:{value:0},bare:{value:0}}
 if(!skin?.material)return {skin,pose,bare:()=>{}}
 if(skin.morphTargetInfluences)skin.morphTargetInfluences=skin.morphTargetInfluences.map(()=>0)
 skin.material=skin.material.clone();skin.material.color.setHex(0xffffff);skin.material.roughness=.55
 skin.material.onBeforeCompile=shader=>{
  shader.uniforms.thumbSwing=pose.thumb;shader.uniforms.carryBlend=pose.touch;shader.uniforms.bareSkin=pose.bare
  shader.vertexShader=`varying vec3 substrate,fingerNormal;uniform float thumbSwing;
float thumbWeight(vec3 p){float x=-p.x;return smoothstep(0.,.016,x-(.025+.014*clamp(p.z/.06,0.,1.)))*(1.-smoothstep(.103,.112,p.z))*smoothstep(-.004,.024,p.z);}
vec3 thumbTurn(vec3 d,float w){
 float a=thumbSwing*w,b=.42*min(1.,thumbSwing)*w;d.x=-d.x;
 d=vec3(cos(a)*d.x+sin(a)*d.y,cos(a)*d.y-sin(a)*d.x,d.z);
 d=vec3(cos(b)*d.x-sin(b)*d.z,d.y,sin(b)*d.x+cos(b)*d.z);d.x=-d.x;return d;}
`+shader.vertexShader.replace('#include <defaultnormal_vertex>','objectNormal=thumbTurn(objectNormal,thumbWeight(position));\n#include <defaultnormal_vertex>')
   .replace('#include <project_vertex>','{vec3 pv=vec3(-.025,-.005,.026);transformed=pv+thumbTurn(transformed-pv,thumbWeight(position));}\n#include <project_vertex>')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nsubstrate=position;fingerNormal=normal;')
  shader.fragmentShader='varying vec3 substrate,fingerNormal;uniform float carryBlend,bareSkin;\n'+shader.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n'+fingerFinish)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=microGloss;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=albedo*(.043+.029*bareSkin);')
 }
 skin.material.customProgramCacheKey=()=>'nurse-skin-r37'
 const sleeve=root.getObjectByName('Sleeve'),cuff=root.getObjectByName('Cuff'),knit=root.getObjectByName('Elastic')
 for(const part of [sleeve,knit]){
  if(!part)continue
  const m=part.material=part.material.clone()
  m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 clothPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclothPoint=position;')
   shader.fragmentShader='varying vec3 clothPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float ribs=cos(atan(clothPoint.y,clothPoint.x)*91.);
    diffuseColor.rgb*=.936+.047*ribs+.018*sin(clothPoint.z*3300.);
   `)
  }
 }
 function bare(on){
  if(pose.bare.value===+on&&pose.applied)return
  pose.applied=true;pose.bare.value=+on
  if(cuff)cuff.visible=!on
  if(knit)knit.material.color.setHex(on?0xd1dbdf:0x71a3ae)
  if(sleeve)sleeve.material.color.setHex(on?0xe5eeee:0x31688a)
 }
 bare(false)
 return {skin,pose,bare}
}
const ownGlove=gloveSkin(glovedRight),handSkin=ownGlove.skin
const morph=(skin,key,n)=>{const k=skin?.morphTargetDictionary?.[key];if(k!==undefined)skin.morphTargetInfluences[k]=n}
const fingerPose=(key,n)=>morph(handSkin,key,n)
const gloveUp=new T.Quaternion().setFromEuler(new T.Euler(PI,-.23,-.09,'YXZ'))
const gloveRest=new T.Quaternion().setFromEuler(new T.Euler(-.447,-PI+.58,-.365,'YXZ'))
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
  wristPos.set(w*Math.min(.335,camera.aspect*.19),-w*(current===1?.228:.206),-.4);wristPose.copy(gloveRest)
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
 fingerPose('Relax',.56*(1-gloveBend)*(1-reachAmt))
 fingerPose('Grip',(current===7?.5:narrow?.62:.03)*gloveBend+.153*(1-gloveBend)*(1-reachAmt))
 fingerPose('Carry',(narrow?.34:.16)*gloveBend)
 fingerPose('Point',reachAmt*.88)
}
