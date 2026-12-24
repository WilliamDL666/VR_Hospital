// Keep the four physical joints, empty carriages and the original rear hand control connected throughout.
layout.park[0]=-1.67;layout.prep[0]=-1.67
const toolRoom=group(filmRoom),prepPieces=group(coveredTable),bedside=group(filmRoom)
const procedureBed=group(patient);procedureBed.name='开窗巾与模拟操作区'
for(let obj of [...patient.children])if(obj!==procedureBed&&obj!==steelBed)procedureBed.add(obj)
const portOriginal=portals.map(p=>p.g.position.clone())
const poseSheets=procedureBed.children.filter(o=>o.isMesh&&!sites.includes(o)&&o.geometry.attributes.position.count>5000)
const textileVertices=poseSheets.map(o=>o.geometry.attributes.position.array.slice())
function renalLift(x,z){return Math.exp(-((z-.448)**2)*5.24-x*x*10)*(.122-.14*x)}
let bedMode=-1
function setProcedureBed(renal){
 if(bedMode===renal)return
 bedMode=renal
 for(let [k,o] of poseSheets.entries()){
  const pa=o.geometry.attributes.position,src=textileVertices[k]
  for(let i=0;i<pa.count;i++)pa.setY(i,src[i*3+1]+(renal?renalLift(src[i*3],src[i*3+2]):0))
  pa.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere()
 }
 for(let [i,p] of portals.entries()){
  p.g.position.copy(portOriginal[i]);p.g.rotation.set(0,0,0)
  if(renal){
   const [x,z]=siteCentres[1][i]||[0,.45]
   p.g.position.set(x,surface(x,z)+renalLift(x,z),z)
  }
  p.obt.visible=false
 }
}
const dockAt=i=>world(portals[i].g,0,.058,0)
function setPorts(number){
 exposeSites(number)
 portals.forEach((p,i)=>{p.obt.visible=false;p.p.position.y=.033})
}
function placeCart(which){
 locate(film.root,layout[which]);film.root.updateWorldMatrix(true,true)
}
function poseRail(i,mode,t=1){
 const ctl=film.controllers[i],lateral=i-1.5
 if(mode==='open')ctl.fold()
 else if(mode==='stow')ctl.move(V(lateral*.115,1.008+.033*Math.abs(lateral),.49-(Math.abs(lateral)-.5)*.29),t,2)
 else if(mode==='ready')ctl.move(V(lateral*.389,1.17+.057*(i%2),.55+.21*(i%2)),t,3)
 else if(mode==='dock')ctl.move(localPoint(film.root,dockAt(i)),t)
}
function armSet(mode,number=4){for(let i=0;i<4;i++)poseRail(i,i<number?mode:'stow')}
const armPoint=(i,y=.267)=>world(film.controllers[i].rail,0,y,0)
const shroud=(arms=0,pole=false)=>{for(let i=0;i<5;i++)film.pose(i,i===4?+pole:+(i<arms))}
function activeArms(){return op===1?3:4}
function basePosition(n){
 placeCart(n===2||n===6?'prep':n===3||n===4?op?'renal':'prostate':'park')
}
function resetWard(n){
 if(typeof cabinetPacks!=="undefined")cabinetPacks.forEach((p,i)=>p.visible=i===Math.max(op,0))
 clearTargets();hideHeld();bg.visible=false;inspect.clear();supplyRoom.visible=n===0||n===1;filmRoom.visible=!supplyRoom.visible
 if(supplyRoom.visible)stockFor(op)
 film.root.visible=true;theatre.visible=true;patient.visible=true;procedureBed.visible=n===3||n===4||n<0;bedPatient.visible=!procedureBed.visible&&n!==5
 patient.position.set(-.063,0,-.178);patient.rotation.set(0,0,0)
 setProcedureBed(op===1);setPorts(0);basePosition(n);shroud(0);armSet('stow')
 connectors.forEach(c=>c.visible=false);slot4.forEach(s=>s.label.visible=false)
 xSwitch.visible=xPlaced.visible=bench.visible=close21.visible=false
 tray.visible=true;assembly.visible=instruments.visible=false
 slot4.forEach(s=>s.label.visible=false)
 prepPieces.visible=false;coverTable.visible=n===2;toolRoom.visible=false
 equipment.visible=true;wires.forEach(w=>w.visible=false);screenLive.visible=false
 bedside.visible=n===5;bedCart.position.set(-1.075,0,-2.776);bedCart.rotation.y=0
 if(n!==5)bedCart.position.set(-1.21,0,-3.97)
  bedCart.visible=n!==2;patientTeam.visible=n===3||n===4
 sterileAssist.position.set(n===3||n===4||n===8?1.435:-.131,0,-1.686)
 surgeon.position.set(-.86,0,.968);assistant.position.set(-.915,0,-.455)
 if(op===1&&(n===3||n===4||n===8)){surgeon.position.x=.96;assistant.position.x=.965;surgeon.rotation.y=-1.89;assistant.rotation.y=-1.22}
 else {surgeon.rotation.y=2.05;assistant.rotation.y=1.17}
 if(n===7)surgeon.visible=false;else surgeon.visible=true
 if(n===4||n===3&&S?.step>1){yieldWay(assistant,true);yieldWay(surgeon,true)}
 if(n===0&&!S?.done&&S?.cart?.some(Boolean))yieldWay(instructor,true)
 resetAccessories()
 if(n===5)sterileAssist.visible=false
 if(n===8)bedCart.position.set(-1.21,0,-3.97)
 bedTravel.p.copy(bedCart.position)
 renderer.shadowMap.needsUpdate=true;invalidate()
}
function titleScene(){
 resetWard(-1);placeCart('prostate');armSet('ready');patientTeam.visible=false;sterileAssist.visible=false
 setPorts(0);fly([2.48,1.562,2.177],[-.883,1.278,.065],48,true)
}
function roomView(){
 if(supplyRoom.visible)fly([-.66,1.72,3.087],[.31,1.08,-1.367],57)
 else fly([4.21,2.14,3.58],[-.41,1.04,-.29],64)
}
function viewLocal(p,eye,aim,fov=43,jump=false){fly(world(p,...eye),world(p,...aim),fov,jump)}
function coverCam(i,fov=43){
 const pt=armPoint(i,.298),aim=pt.clone().lerp(midpoint(film.controllers[i].shoulder),.255)
 fly(aim.clone().add(V(1.18,.406,(i<2?.394:-.401))),aim,fov)
}
function positionAt(i){return V(-.063,1.25,.272).add(V((i-1.5)*.1,0,0))}
function tinyClone(obj){const k=obj.clone();k.visible=true;k.position.set(0,0,0);return k}
function hideHeld(){hand.clear();hand.visible=false;hand.scale.setScalar(1)}
let heldKey=''
function heldObject(obj,size=.19,angle=-.16){
 hideHeld();if(!obj)return
 const control=isXR()&&(xrHands.find(h=>h.hand.visible&&h.id===pickupHand)||xrHands.find(h=>h.hand.visible&&h.source?.handedness==='right')||xrHands.find(h=>h.hand.visible))
 const parent=control?control.hand:camera
 if(hand.parent!==parent)parent.add(hand)
 const obj2=normalizeItem(obj,size,size*.67,size)
 hand.add(obj2);hand.visible=true;hand.position.set(.164,-.104,-.457);hand.rotation.set(.325,angle,.085)
 if(control){
  hand.position.set(0,.028,-.171);hand.rotation.set(.43,angle,0)
  if(current===1||current===3||current===4){
   hand.rotation.set(.21,-.18,0)
   const proto=obj2.children[0].children[0],shaft=proto.userData.shaft
   if(shaft)obj2.userData.shaftGrip=obj2.worldToLocal(proto.localToWorld(V().copy(shaft)))
  }
 }
 obj2.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
}
const glowLights=film.controllers.map(c=>{
 let q=group(c.rail,0,.324,.036)
 let lamp=box(q,.012,.042,.005,0,0,0,flat(0x50e8ff),.002)
 const light=new T.PointLight(0x20aaff,.020,.137);q.add(light);q.visible=false
 return q
})
function resetAccessories(){
 sterileAssist.visible=true
 for(const x of glowLights)x.visible=false
 for(const o of film.controllers)o.arm.visible=true
 if(typeof cleanAux==='function')cleanAux()
}
