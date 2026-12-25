const {open,shots}=require('./browser.cjs')
const path=require('path'),fs=require('fs')
function simulate(){
 const chk=[],shot={}
 function ok(key,v){if(!v)throw Error('XR '+key+' • '+xrRects.map(t=>t.cmd).join(' '));chk.push(key)}
 function screenshot(key){shot[key]=xrCtx.canvas.toDataURL('image/jpeg',.93).split(',')[1]}
 renderer.xr.isPresenting=true
 try{
  createXRBoard();xrFrames=3;xrRoot.visible=true
  camera.position.set(0,1.59,0);camera.rotation.set(0,0,0);camera.updateMatrixWorld()
  const [left,right]=xrHands
  for(let h of xrHands){
   h.hand.visible=true;h.hand.position.set(h===left?-.23:.23,1.28,-.17)
   h.source={handedness:h===left?'left':'right',gamepad:{axes:[0,0,0,0]}}
  }
  function tap(cmd,h=right,keep=false){
   const r=xrRects.find(v=>v.cmd===cmd)
   ok('available '+cmd,r)
   const focus=xrPlane.localToWorld(V((r.x+r.w/2)/XR_W-.5,(.5-(r.y+r.h/2)/XR_H)*XR_H/XR_W,0))
   const tgt=rig.worldToLocal(focus).sub(h.hand.position).normalize()
   h.hand.quaternion.setFromUnitVectors(V(0,0,-1),tgt)
   h.hand.updateMatrix();h.hand.updateMatrixWorld(true)
   const got=xrPick(h)?.cmd
   ok('ray '+cmd+' hits '+String(got),got===cmd)
   xrPress(h)
   if(!keep)xrRelease(h)
  }
  xrCenter();drawXR();screenshot('xr-gate')
  xrPlace(V(0,1.52,5.458),V(0,1.3,3.1))
  const firstEye=entryEye()
  left.source.gamepad.axes[3]=-1
  for(let k=0;k<8;k++)xrMove(left,.04)
  left.source.gamepad.axes[3]=0
  ok('manual entry walk',entryEye().distanceTo(firstEye)>.25&&changeStep===0)
  ok('no automatic entry action',!xrRects.some(t=>t.cmd.startsWith('change:')))
  for(let i=0;i<8;i++){
   const t=changeStations[i].at(-1),h=i%2?left:right
   xrPlace(t.walk,t.p)
   const at=entryEye()
   const target=rig.worldToLocal(t.p.clone()).sub(h.hand.position).normalize()
   h.hand.quaternion.setFromUnitVectors(V(0,0,-1),target);h.hand.updateMatrix();h.hand.updateMatrixWorld(true)
   const hit=xrPick(h)
   ok('manual ray '+i+' hits '+hit?.cmd+' '+hit?.task?.name+' at '+h.ray.ray.distanceToPoint(t.p).toFixed(3)+' '+entryEye().toArray(),hit?.task===t)
   xrPress(h);xrRelease(h)
   ok('single step '+i,changeStep===i+1)
   if(i!==4&&i!==7)ok('head stable '+i,entryEye().distanceTo(at)<1e-5)
   if(i===1||i===5)ok('carry from tracked controller '+i,intakeAnchor.parent===h.hand&&intakeGoods?.parent===intakeAnchor)
  }

  ok('gate to roles',screen==='roles')
  const caseRows=()=>xrRects.filter(r=>r.cmd.startsWith('pickCase:'))
  tap('role:1');tap('roleOK')
  ok('exam requires a procedure',!xrRects.some(r=>r.cmd==='startExam'))
  screenshot('xr-cases-exam')
  tap('pickCase:0')
  ok('exam selected and collapsed',caseRows().length===0&&caseChoice===0&&xrRects.some(r=>r.cmd==='startExam'))
  tap('caseToggle',left);tap('pickCase:1',left)
  ok('reselect does not start exam',caseChoice===1&&screen==='cases'&&!exam)
  tap('practice');tap('caseToggle')
  ok('no hidden procedure hit targets',caseRows().length===0)
  tap('caseToggle')
  const rows=caseRows()
  ok('two separate procedure rows',rows.length===2&&rows[0].y+rows[0].h<rows[1].y)
  screenshot('xr-cases');tap('pickCase:0');screenshot('xr-levels')
  tap('level:0');ok('supplies',current===0&&!screen)
  const at=standPoint();left.source.gamepad.axes[3]=-1
  for(let i=0;i<8;i++)xrMove(left,.04)
  ok('stick walking',standPoint().distanceTo(at)>.18)
  left.source.gamepad.axes[3]=0
  tap('list')
  ok('all goods in XR',screen==='tasks'&&xrPanelValues().list.filter(x=>x.cmd.startsWith('locate:slot:')).length===32)
  screenshot('xr-tasks');tap('pageXR:1');tap('close')
  tap('x:check');ok('cart opens',screen==='check')
  screenshot('xr-notes');tap('close')
  // Approach one real stock location, raycast a controller trigger, then squeeze to return.
  function worldTap(cmd,h){
   const obj=zones.find(z=>z.cmd===cmd)?.obj;ok('target '+cmd,!!obj)
   const dir=rig.worldToLocal(world(obj)).sub(h.hand.position).normalize()
   h.hand.quaternion.setFromUnitVectors(V(0,0,-1),dir);h.hand.updateMatrix();h.hand.updateMatrixWorld(true)
   const old=xrDesk.visible;xrDesk.visible=false
   const hit=xrPick(h);ok('spatial ray '+cmd+' got '+hit?.cmd,hit?.cmd===cmd)
   h.hand.dispatchEvent({type:'selectstart'});h.hand.dispatchEvent({type:'selectend'});xrDesk.visible=old
  }
  function squeeze(h){h.hand.dispatchEvent({type:'squeezestart'})}
  const t=world(stock.hitSlots[12])
  xrPlace(V(t.x,1.456,t.z+.84),t);worldTap('x:pick:12',left)
  ok('tracked left pickup',S.held===12&&hand.visible&&hand.parent===left.hand)
  const menu=xrPanelValues()
  ok('XR controls',!JSON.stringify(menu).includes('E　读签'))
  screenshot('xr-glove')
  squeeze(left);ok('real squeeze returns',S.held===-1&&!hand.visible&&S.cart[12]===0)
  worldTap('x:pick:12',right)
  ok('tracked right pickup',S.held===12&&hand.parent===right.hand)
  squeeze(right);ok('right return',S.held<0)
  enter(7,true);const anchor=entryEye()
  worldTap('x:lead:0',left);ok('tracked cable',hand.visible&&hand.parent===left.hand)
  squeeze(left);ok('cable release',S.held===-1&&!hand.visible)
  worldTap('x:lead:0',right);worldTap('x:plug:5',right)
  ok('wired without moving',S.linked[0]&&S.points===4&&!hand.visible&&entryEye().distanceTo(anchor)<1e-5)
  enter(1,true);worldTap('x:inspect:0',left);ok('scissors under ray',S.held===0)
  ok('all eight in view',xrRects.filter(e=>e.cmd?.startsWith('x:choice:')).length===8)
  left.source.gamepad.axes[3]=-1;xrMove(left,.06);ok('joystick zoom',S.zoom>1);left.source.gamepad.axes[3]=0
  const spin=S.ry;right.source.gamepad.axes[2]=1;xrMove(right,.06);right.source.gamepad.axes[2]=0
  ok('joystick rotation',S.ry!==spin)
  tap('x:aperture');ok('jaw closure',S.aperture===0);tap('x:aperture')
  tap('x:full');ok('whole tool',S.detail==='full');tap('x:tip')
  screenshot('xr-tools')
  squeeze(right);ok('other hand cannot drop scissors',S.held===0&&hand.parent===left.hand);xrDrop(right)
  squeeze(left);ok('return ungraded',S.held<0&&S.points===0&&S.step===0)
  worldTap('x:inspect:0',right);tap('x:choice:0');tap('x:answer')
  ok('answer graded',S.step===1&&S.points===2.5)
  enter(2,true);ok('video opens',screen==='film')
  doAction('media:finish');for(const i of [3,1,0,2]){tap('x:takeDrape');ok('hold film '+i,S.held===0&&hand.parent===right.hand&&hand.visible);tap('x:fit:'+i);ok('only '+i,S.sleeved[i]);if(i===1)screenshot('xr-sleeves')}ok('sleeve',S.wrapped&&!S.points);tap('x:takeDrape');tap('x:cover')
  ok('drape',S.covered&&!S.points);tap('x:submit');ok('cover points',S.done&&S.points===20)
  enter(3,true)
  const faceTarget=target=>{
   const aim=rig.worldToLocal(world(target)).sub(right.hand.position).normalize()
   right.hand.quaternion.setFromUnitVectors(V(0,0,-1),aim)
   right.hand.updateMatrix();right.hand.updateMatrixWorld(true)
  }
  xrDesk.visible=false
  faceTarget(pieces[0].pick);xrPress(right);xrRelease(right)
  ok('trigger picks part',S.held===0&&hand.parent===right.hand&&hand.visible&&S.part===0)
  faceTarget(buildPad);xrTick(.02);ok('tracked part above pad',xrPick(right)?.cmd==='x:seatPiece')
  xrPress(right);xrRelease(right);ok('second trigger assembles',S.part===1&&S.held<0&&!hand.visible)
  xrDesk.visible=true;doAction('pass')
  for(let i=0;i<4;i++){
   worldTap('x:arm:'+i,right);worldTap('x:port:'+i,right)
   ok('trocar '+i,S.lock===2&&portals.every(v=>v.p.visible))
   for(let j=0;j<4;j++)doAction('x:latch')
  }
  ok('four docks in XR',S.points===8)
  choose(1);enter(8,true);tap('x:grip');ok('grip',pushing())
  screenshot('xr-moving')
  const old=S.push.at.clone()
  const d=bayPoint().sub(old).setY(0),dir=camera.getWorldDirection(V())
  const local=d.clone().normalize().applyAxisAngle(navUp,-Math.atan2(-dir.x,-dir.z))
  left.source.gamepad.axes=[0,0,local.x,local.z]
  for(let i=0;i<80&&!bayReady();i++)xrMove(left,.04)
  left.source.gamepad.axes=[0,0,0,0]
  ok('push movement',S.push.at.distanceTo(old)>.6);ok('ready but unpaid',bayReady()&&S.points===0)
  tap('x:submit');ok('award',S.points===10&&S.phase==='settings')
  doAction('x:mode:4');doAction('x:side:0');doAction('x:deploy')
  ok('laser',laserVR());screenshot('xr-aim')
  tap('enable',left,true);tap('nav:0',right,true)
  const first=S.dx;lesson.tick(.05);ok('two hands',S.dx<first);xrRelease(left);xrRelease(right)
  ok('released',S.enabler===null&&S.stick===null)
  return {chk,shot}
 }finally{
  renderer.xr.isPresenting=false
  if(xrRoot)xrRoot.visible=false
  for(const h of xrHands){h.hand.visible=false;h.source=null}
  rig.position.set(0,0,0);rig.rotation.set(0,0,0);stopVideo()
 }
}
;(async()=>{
 const {br,p,errors}=await open(1136,639)
 try{
  const {chk,shot}=await p.evaluate(src=>{qa.fast(true);qa.sound(false);return qa.eval('('+src+')()')},''+simulate)
  console.log('XR SIM',chk.length,'checks',errors.length,'errors')
  for(const [k,v] of Object.entries(shot))fs.writeFileSync(path.join(shots,k+'.jpg'),Buffer.from(v,'base64'))
  fs.writeFileSync('qa/xr.json',JSON.stringify({chk,errors},null,2))
  if(errors.length)process.exitCode=1
 }finally{await br.close()}
})().catch(e=>{console.error(e.stack.slice(0,750));process.exit(1)})
