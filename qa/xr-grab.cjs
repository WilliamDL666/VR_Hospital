// Synthetic head, wrist and controller poses. Run after build.py, without a physical HMD.
const {open,shots}=require('./browser.cjs'),fs=require('fs'),path=require('path')
function simulate(){
 let count=0
 const photos={}
 const test=(v,k)=>{if(!v)throw Error(k+' / '+current+' / '+S?.step+' / held '+S?.held);count++}
 const eps=(a,b)=>Math.abs(a-b)<.0001
 const head=()=>camera.getWorldPosition(V())
 const saved=localStorage.getItem(XR_EYE_KEY)
 const fire=(h,t)=>h.hand.dispatchEvent({type:t})
 const press=h=>{fire(h,'selectstart');fire(h,'selectend')}
 const grip=h=>{fire(h,'squeezestart');fire(h,'squeezeend')}
 const target=cmd=>zones.find(z=>z.cmd===cmd)?.obj
 const near=(h,cmd,squeeze=false)=>{
  const obj=target(cmd);test(obj,'missing '+cmd)
  h.hand.quaternion.identity()
  h.hand.position.copy(rig.worldToLocal(world(obj))).sub(hand.visible?hand.position:V(0,.018,-.115))
  h.hand.updateMatrix();h.hand.updateMatrixWorld(true)
  const q=xrPick(h)
  test(q?.cmd===cmd&&q.touch,'near '+cmd+' got '+q?.cmd)
  if(squeeze)grip(h);else press(h)
 }
 const rest=h=>{h.hand.quaternion.identity();h.hand.position.set(h===xrHands[0]?-.195:.195,camera.position.y-.25,-.235);h.hand.updateMatrix();h.hand.updateMatrixWorld(true)}
 const still=(h,at)=>test(hand.visible&&hand.parent===h.hand&&head().distanceTo(at)<.0001,'held after release without head motion')
 const snap=(key,pitch=-.5,yaw=0)=>{
  for(let i=0;i<3;i++)xrTick(.032)
  const q=camera.quaternion.clone(),f=camera.fov
  camera.rotation.set(pitch,yaw,0,'YXZ');camera.fov=84;camera.updateProjectionMatrix()
  renderer.xr.isPresenting=false;renderer.render(scene,camera)
  photos[key]=renderer.domElement.toDataURL('image/jpeg',.91).split(',')[1]
  renderer.xr.isPresenting=true;camera.quaternion.copy(q);camera.fov=f;camera.updateProjectionMatrix()
 }
 renderer.xr.isPresenting=true
 try{
  createXRBoard();xrFrames=3;xrRoot.visible=true
  const [l,r]=xrHands
  camera.position.set(.11,1.82,.07);camera.rotation.set(0,0,0);camera.updateMatrixWorld()
  for(const h of xrHands){h.source={handedness:h===l?'left':'right',gamepad:{axes:[0,0,0,0]}};h.hand.visible=true;rest(h)}
  choose(0);enter(1,true)
  test(eps(head().y,1.4),'default height')
  const panel=i=>{
   rest(r);const cmd='xrHeight:'+i,rect=xrRects.find(t=>t.cmd===cmd);test(rect,'panel '+cmd)
   const p=xrPlane.localToWorld(V((rect.x+rect.w/2)/XR_W-.5,(.5-(rect.y+rect.h/2)/XR_H)*XR_H/XR_W,0))
   r.hand.quaternion.setFromUnitVectors(V(0,0,-1),rig.worldToLocal(p).sub(r.hand.position).normalize())
   r.hand.updateMatrix();r.hand.updateMatrixWorld(true);test(xrPick(r)?.cmd===cmd,'height hit '+xrPick(r)?.cmd);press(r)
  }
  const diff=head().y-l.hand.getWorldPosition(V()).y
  panel(-1);test(eps(head().y,1.35)&&eps(head().y-l.hand.getWorldPosition(V()).y,diff),'rig height offset')
  camera.position.y-=.23;camera.updateMatrixWorld(true);test(eps(head().y,1.12),'natural crouch')
  enter(3,true);test(eps(head().y,1.12),'no recenter on stage change')
  panel(0);test(eps(head().y,1.35),'seated calibration');panel(1);test(eps(head().y,1.4),'raise')
  for(let i=0;i<20;i++)xrSetEye(-1)
  test(eps(head().y,1.10),'lower bound')
  for(let i=0;i<20;i++)xrSetEye(1)
  test(eps(head().y,1.75)&&localStorage.getItem(XR_EYE_KEY)==='175','upper bound and persistence')
  for(let i=0;i<7;i++)xrSetEye(-1)
  for(const id of [0,1]){
   choose(id);enter(1,true);rest(l);rest(r)
   for(const h of [l,r])for(let i=0;i<8;i++){
    const cmd='x:inspect:'+i
    rest(h)
    const to=rig.worldToLocal(world(target(cmd))).sub(h.hand.position).normalize()
    h.hand.quaternion.setFromUnitVectors(V(0,0,-1),to);h.hand.updateMatrix()
    const q=xrPick(h);test(q?.cmd===cmd,'table ray '+cmd+' got '+q?.cmd)
   }
   rest(l);rest(r)
   for(let k=0;k<8;k++){
    const h=k%2?l:r,at=head()
    near(h,'x:inspect:'+k,k%2);rest(h);still(h,at)
    const before=hand.getWorldPosition(V());h.hand.position.x+=.082;h.hand.updateMatrix()
    test(eps(hand.getWorldPosition(V()).distanceTo(before),.082),'tracked wrist')
    if(!k){doAction('x:aperture');test(S.aperture===0&&xrHeldJaw.visible,'held jaws');snap('r36-inspect',-.33,-.15)}
    grip(h);test(!hand.visible&&gears[k].visible&&S.points===0,'return to table')
   }
   enter(2,true);doAction('media:finish');rest(l);rest(r);const anchor=head()
   doAction('x:fit:0');test(!S.sleeved[0],'no empty-hand fit')
   near(l,'x:takeDrape',true);grip(l);rest(l);test(!hand.visible&&S.held<0,'return film')
   for(let i=0;i<activeArms();i++){
    const h=i%2?l:r
    near(h,'x:takeDrape');rest(h);still(h,anchor)
    if(!i)snap('r36-drape',-.25,-.26)
    near(h,'x:fit:'+i);test(S.sleeved[i]&&!hand.visible&&head().distanceTo(anchor)<.0001,'one arm per pack')
   }
   near(l,'x:takeDrape');test(S.held===1&&!clothStack.visible,'blue fabric')
   near(l,'x:cover');test(S.covered&&!S.points,'cover before score');doAction('x:submit');test(S.points===20,'cover score')
   enter(3,true);rest(l);rest(r)
   near(l,'x:piece:0');grip(l);test(S.held<0&&pieces[0].g.visible&&!S.broken,'cancel part')
   near(l,'x:piece:2',true);near(l,'x:seatPiece');test(S.part===0&&S.broken&&!hand.visible&&pieces[2].g.visible,'out of order')
   enter(3,true);rest(l);rest(r)
   const start=head()
   for(let j=0;j<activeArms();j++)for(let i=0;i<3;i++){
    const h=(i+j)%2?l:r
    near(h,'x:piece:'+i,i%2);rest(h);still(h,start)
    test(!pieces[i].g.visible&&S.part===i,'empty source slot')
    if(!j&&!i)snap('r36-assembly',-.76)
    near(h,'x:seatPiece');test(!hand.visible&&S.held===-1,'piece inserted')
   }
   test(S.sets===activeArms()&&S.points===2,'complete assembly')
   while(assemblyPhase().kind!=='lens')doAction('pass')
   rest(l);rest(r)
   near(r,'x:take:8');test(hand.parent===r.hand&&hand.visible,'endoscope')
   near(r,'x:mount:1');test(S.mounts[1]===8&&S.points===5&&!hand.visible,'mounted scope')
   doAction('pass');doAction('pass');near(l,'x:take:9');near(l,'x:take:0')
   test(S.protected&&!hand.visible,'guard')
   const p=assemblyPhase();near(l,'x:take:'+p.id);near(l,'x:mount:'+p.arm)
   test(S.mounts[p.arm]===p.id&&!hand.visible,'mounted tool')
   if(!id){
    enter(4,true);near(r,'x:remove:0');test(S.phase===1&&hand.visible,'exchange pickup')
    near(r,'x:tray');near(l,'x:take:7');near(l,'x:install:0')
    test(S.points===4&&S.mounts[0]===7&&!hand.visible,'exchange complete')
   }
  }
  return {count,photos}
 }finally{
  if(saved===null)localStorage.removeItem(XR_EYE_KEY);else localStorage.setItem(XR_EYE_KEY,saved)
  renderer.xr.isPresenting=false;xrRoot.visible=false
 }
}
;(async()=>{
 const {br,p,errors}=await open(1248,832)
 try{
  const r=await p.evaluate(s=>{qa.fast(true);qa.sound(false);return qa.eval('('+s+')()')},''+simulate)
  for(const [k,v] of Object.entries(r.photos))fs.writeFileSync(path.join(shots,k+'.jpg'),Buffer.from(v,'base64'))
  console.log('XR GRAB SIM',r.count,'checks',errors.length,'errors')
  if(errors.length)process.exitCode=1
 }finally{await br.close()}
})().catch(e=>{console.error(e.stack.slice(0,1000));process.exit(1)})
