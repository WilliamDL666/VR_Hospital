// Simulated controllers only. Left and right hand each run the whole pick, scan and place chain,
// then the panel, ray and wording rules are checked. A real headset still has to be tried by a person.
const {open,shots}=require('./browser.cjs'),path=require('path'),fs=require('fs')
function simulate(){
 const chk=[],shot={}
 const ok=(k,v)=>{if(!v)throw Error('XR HANDS '+k);chk.push(k)}
 const still=()=>rig.matrixWorld.elements.map(n=>n.toFixed(4)).join()
 renderer.xr.isPresenting=true
 try{
  createXRBoard();xrFrames=3;xrRoot.visible=true
  camera.position.set(0,1.59,0);camera.rotation.set(0,0,0);camera.updateMatrixWorld()
  const [left,right]=xrHands
  for(const h of xrHands){h.hand.visible=true;h.hand.position.set(h===left?-.2:.2,1.27,-.2);h.hand.updateMatrixWorld(true);h.source={handedness:h===left?'left':'right',gamepad:{axes:[0,0,0,0],buttons:[{value:0},{value:0}]}}}
  const fire=(h,type)=>h.hand.dispatchEvent({type})
  const aimAtPoint=(h,p)=>{const d=rig.worldToLocal(p.clone()).sub(h.hand.position).normalize();h.hand.quaternion.setFromUnitVectors(V(0,0,-1),d);h.hand.updateMatrix();h.hand.updateMatrixWorld(true)}
  const target=c=>zones.find(z=>z.cmd===c)?.obj
  const trigger=(cmd,h)=>{const o=target(cmd);ok('目标存在 '+cmd,!!o);aimAtPoint(h,world(o));const q=xrPick(h);ok(cmd+' 射线命中 '+q?.cmd,q?.cmd===cmd);fire(h,'selectstart');fire(h,'selectend')}
  const squeeze=h=>{fire(h,'squeezestart');fire(h,'squeezeend')}
  // Standing height eye at a floor point, looking at a target, without touching the station rule.
  const stand=(x,z,t)=>{xrPlace(V(x,1.59,z),t);camera.updateMatrixWorld(true);if(S.foot)footSave()}
  const photo=key=>{for(let i=0;i<4;i++)xrTick(.05);const f=camera.fov;camera.fov=82;camera.updateProjectionMatrix();renderer.xr.isPresenting=false;renderer.render(scene,camera);renderer.xr.isPresenting=true;shot[key]=renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1];camera.fov=f;camera.updateProjectionMatrix()}
  choose(0);enter(0,true)
  xrSpot={p:V(-1.15,1.5,-.1),q:new T.Quaternion().setFromEuler(new T.Euler(0,PI/2,0)),s:.6};xrCenter()
  for(const [h,other,name,i] of [[left,right,'左手',12],[right,left,'右手',13]]){
   const t=world(stock.hitSlots[i])
   stand(t.x,t.z+.92,t);photo('xr-'+(h===left?'left':'right')+'-point')
   trigger('x:pick:'+i,h);ok(name+'拿取',S.held===i&&hand.parent===h.hand)
   photo('xr-'+(h===left?'left':'right')+'-hold')
   const before=xrDesk.position.clone();other.hand.quaternion.identity();other.hand.updateMatrixWorld(true)
   squeeze(other);ok(name+'持物时，另一手握键不放回',S.held===i);ok('另一手移动了面板',xrDesk.position.distanceTo(before)>.05)
   squeeze(h);ok(name+'握键放回',S.held===-1&&S.cart[i]===0)
   trigger('x:pick:'+i,h)
   xrSpot={p:V(-1.15,1.5,-.1),q:new T.Quaternion().setFromEuler(new T.Euler(0,PI/2,0)),s:.6};xrCenter()
   const r=world(stock.reader);stand(r.x-.1,r.z+.85,r)
   trigger('x:scan',h);ok(name+'读签',S.read===true&&hand.parent===h.hand)
   trigger('x:place',h);ok(name+'放车',S.cart[i]>0&&S.scanned[i]>0&&S.held===-1)
   ok(name+'手套跟随',h.glove?.parent===h.hand&&h.gloveLeft===(h===left))
  }
  // Too far: a distance, never a walk.
  const far=world(stock.hitSlots[20]);stand(far.x,far.z+2.4,far);let at=still()
  aimAtPoint(right,far);xrTick(.02);ok('远处显示距离 '+right.tagText,/还差 \d/.test(right.tagText));fire(right,'selectstart');fire(right,'selectend')
  ok('远处不拿取也不移动',S.held===-1&&still()===at)
  // Panel: held by an empty hand, stays where released, bare area passes the ray.
  xrSpot=null;xrCenter();aimAtPoint(left,xrPlane.getWorldPosition(V()));fire(left,'squeezestart');ok('空手抓住面板',!!left.grab)
  const p0=xrDesk.position.clone();left.hand.position.x+=.25;left.hand.position.y+=.1;left.hand.updateMatrixWorld(true);xrTick(.03);ok('面板跟手',xrDesk.position.distanceTo(p0)>.12)
  fire(left,'squeezeend');const p1=xrDesk.position.clone();left.hand.position.set(-.2,1.27,-.2);left.hand.updateMatrixWorld(true);xrTick(.03);ok('松开后停住',xrDesk.position.distanceTo(p1)<1e-6)
  doAction('list');drawXR();doAction('close');drawXR();ok('关闭清单后回到原处',xrDesk.position.distanceTo(p1)<1e-4)
  const t=world(stock.hitSlots[12]);stand(t.x,t.z+.92,t)
  const mid=right.hand.getWorldPosition(V()).lerp(t,.45),lp=rig.worldToLocal(mid.clone())
  xrDesk.position.copy(lp);xrDesk.scale.setScalar(.6);xrFaceUser();const rects=xrRects;xrRects=[]
  aimAtPoint(right,t);const q=xrPick(right);ok('空白面板不挡射线',q?.cmd==='x:pick:12'&&right.through);xrTick(.02);ok('穿过时面板变淡',xrPlane.material.opacity<.5);xrRects=rects;right.hand.quaternion.identity();right.hand.updateMatrixWorld(true);xrSpot=null
  // Answers and view tabs keep the head still. Wording is controller-only on every level.
  const words=/按 ?[EFRCQ]\b|鼠标|滚轮|回车|点击|点选|点按|WASD|空格|^[EF]　/
  for(const op of [0,1]){choose(op);for(let n=0;n<9;n++){
   enter(n,true);if(screen==='film')doAction('media:finish')
   const v=xrPanelValues(),all=[v.title,v.lead,v.detail,...v.list.map(o=>o.label),...v.navbar.map(o=>o.label)]
   const bad=all.find(s=>words.test(s||''));ok('用语 '+op+'-'+n+' '+(bad||''),!bad)
   if(op===0&&n===7){at=still();for(const c of ['x:tray','x:lead:4','x:plug:4'])doAction(c);ok('接线时视点不动',S.linked[4]&&still()===at)}
   if(op===0&&n===2){at=still();doAction('x:takeDrape');doAction('x:fit:2');doAction('x:takeDrape');doAction('x:fit:0');ok('套膜时视点不动',S.sleeved[2]&&still()===at)}
   if(op===0&&n===6){at=still();doAction('x:button:0');ok('按键时视点不动',S.step===1&&still()===at);photo('xr-keys')}
   if(op===0&&n===3)photo('xr-trocar')
  }}
  // Right stick turns in steps about the head.
  choose(0);enter(0,true);const e0=camera.getWorldPosition(V());right.source.gamepad.axes[2]=1;xrMove(right,.03);right.source.gamepad.axes[2]=0;xrMove(right,.03)
  ok('转向绕头部',camera.getWorldPosition(V()).distanceTo(e0)<1e-4)
  return {chk,shot}
 }finally{renderer.xr.isPresenting=false;xrRoot.visible=false;for(const h of xrHands){h.hand.visible=false;h.source=null}rig.position.set(0,0,0);rig.rotation.set(0,0,0)}
}
;(async()=>{
 const {br,p,errors}=await open(1100,900)
 try{
  const {chk,shot}=await p.evaluate(src=>{qa.fast(true);qa.sound(false);return qa.eval('('+src+')()')},''+simulate)
  for(const [k,v] of Object.entries(shot))fs.writeFileSync(path.join(shots,k+'.jpg'),Buffer.from(v,'base64'))
  console.log('XR HANDS SIM',chk.length,'checks',errors.length,'errors');if(errors.length)process.exitCode=1
 }finally{await br.close()}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)})
