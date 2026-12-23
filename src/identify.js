// Identification is shuffled on the table. Only answer rows use the course's fixed order.
const nameOrder=[7,6,4,1,5,2,3,0]
const identifyNames=gearNames.map((s,i)=>i===0?'剪刀':s)
const microscope=group(inspect)
const zoomHeads=gears.map(g=>{const m=tinyClone(g);m.name='器械细节';return m})
const jawAngle=[.082,.073,.085,.13,.062,.086,0,.087]
const rollAngle=[1.37,1.28,.86,1.049,.657,1.35,1.514,1.1]
const closeAngle=[-.155,-.141,-.167,-.188,-.169,-.15,0,-.18]
const tipLength=[40.47,38.13,38.32,40.34,41,37.65,40.08,31.57]
function adjustLeaf(root,index,v=1){
 const delta=mix(closeAngle[index],jawAngle[index],v)
 for(const q of root.children)if(q.userData.leaf)q.rotation.y=q.userData.leaf*delta
}
function resizeLens(i){
 const target=zoomHeads[i].userData.tip
 return new T.Vector3(target.x,target.y,target.z)
}
function tableOptics(){
 const list=[]
 const pad=mat(0x153446,.62,.06),steel=mat(0x677e88,.28,.81)
 // Cutaway at each work end. Same mesh and hinge as the picked instrument, with no labels revealing the answer.
 for(const [i,g] of gears.entries()){
  const holder=group(table,0,.933,0)
  holder.name='工作端局部放大'
  const rim=box(holder,.204,.006,.144,0,.003,0,steel,.003)
  const lip=box(holder,.198,.006,.138,0,.005,0,pad,.003)
  rim.castShadow=lip.castShadow=false;rim.receiveShadow=lip.receiveShadow=false
  const inset=group(holder,0,.034,0)
  const a=g.children[0].clone()
  a.position.sub(resizeLens(i));inset.add(a)
  a.traverse(v=>{if(v.isMesh){v.castShadow=v.receiveShadow=false}})
  inset.rotation.set(rollAngle[i]-1.16,.042,0,'ZXY')
  inset.scale.setScalar(152/(tipLength[i]*g.children[0].scale.x))
  adjustLeaf(a,i)
  const cut=add(holder,new T.Mesh(new T.RingGeometry(.008,.010,28),flat(0xb5d5dc)),-.081,.0085,.049)
  cut.rotation.x=-PI/2
  axial(holder,V(-.075,.0085,.055),V(-.069,.0085,.061),.0013,cut.material)
  const tint=new T.MeshBasicMaterial({color:0x65eee2})
  const join=box(holder,.016,.001,.002,.11,.009,0,tint)
  for(const z of [-1,1]){
    box(holder,.014,.001,.002,.085,.0085,.059*z,tint)
    box(holder,.002,.001,.014,.091,.0085,.053*z,tint)
  }
  list.push({holder,tint,lip})
 }
 return list
}
const headTray=tableOptics()
// The thin surface follows the shafts. A thick box on a near row can obscure the row behind it at a seated angle.
const xrTableHits=gHits.map(o=>zone(table,o.name,.847,.013,.198,o.position.x,.946,o.position.z))
function toolHover(cmd){
 const idx=cmd?.startsWith('x:inspect:')?+cmd.split(':')[2]:-1
 for(const [i,t] of headTray.entries()){
  const on=idx===i
  if(on===t.lit)continue
  t.lit=on
  t.tint.color.setHex(on?0x83fff0:0x70b9bb)
  t.lip.material=on?glassFocus:glassNormal
  invalidate()
 }
}
const glassFocus=mat(0x066f79,.55,.17),glassNormal=mat(0x153446,.66,.04)
// Studio light and backdrop only appear in the enlarged view.
const tipFill=add(bg,new T.DirectionalLight(0xe4f4ff,.09),-.56,1.78,.95)
tipFill.target=inspect
const tipEdge=add(bg,new T.DirectionalLight(0xfff0da,.82),.15,1.81,-1.3)
tipEdge.target=inspect
const focusMat=new T.MeshBasicMaterial({map:tex(1536,944,(ctx,w,h)=>{
 const gradient=ctx.createRadialGradient(w*.4,h*.46,12,w*.42,h*.46,w*.55)
 gradient.addColorStop(0,'#426171');gradient.addColorStop(.56,'#223f50');gradient.addColorStop(1,'#0c222f')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
 let seed=421
 for(let j=0;j<48000;j++){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  ctx.fillStyle=j%2?'#bcf0ff0c':'#000e140e';ctx.fillRect(rand()*w,rand()*h,1,1)
 }
}),toneMapped:false})
const macroBoard=add(bg,new T.Mesh(new T.PlaneGeometry(1.43,.879),focusMat),0,1.337,-.454)
function viewLength(id){
 return tipLength[id]*.001*gears[id].children[0].scale.x
}
function macroScale(id,q){
 return ({tip:.175/viewLength(id),shaft:.414,drive:1.42,full:.308})[q]
}
function macroRotation(){
 microscope.rotation.set(S.rx,S.ry,S.rz||0,'YXZ')
}
function resetMacro(id,q){
 S.detail=q;S.zoom=1;S.rx=q==='tip'?rollAngle[id]:q==='full'?.924:q==='drive'?-.41:.32
 S.ry=q==='tip'?-.14:q==='drive'?-.47:.028;S.rz=q==='tip'?-.055:q==='full'?-.083:.02
}
function positionMacro(){
 if(isXR()||current!==1||S?.held<0||!bg.visible)return
 
 const span=.426*Math.tan(camera.fov*Math.PI/360)*camera.aspect
 const dockWidth=Math.max(.234,Math.min(.375,document.querySelector('#hud .instrument')?.getBoundingClientRect().width/innerWidth||.247))
 inspect.position.set(-span*(dockWidth*.5+.025),1.32,0)
 const fit=clamp(span*(1-dockWidth-.11)/.202,.35,1.28)
 microscope.scale.setScalar(macroScale(S.held,S.detail)*S.zoom*fit)
}
let xrHeldJaw=null
const identifyStage={
 init(){
  S.tried=Array(8).fill(false);S.order=shuffled(gearNames.map((_,i)=>i));S.choices=[...nameOrder]
  S.detail='tip';S.rx=-.09;S.ry=.08;S.rz=0;S.zoom=1;S.answer=-1;S.aperture=1
 },
 progress(){return Math.min(S.step+1,8)+' / 8'},
 prompt(){
  if(S.held<0)return isXR()?'扳机选取器械或左侧工作端特写':'指向器械或左侧特写，按 E 拿起'
  return isXR()?'转腕查看实物，摇杆调节特写，握键放回':'拖动旋转，滚轮缩放。按 1–8 选择，回车确认'
 },
 show(reframe){
  const picking=S.held<0
  hideHeld();xrHeldJaw=null
  bg.visible=!picking&&!isXR();supplyRoom.visible=picking||isXR()
  if(!isXR()&&microscope.parent!==inspect)inspect.add(microscope)
  gears.forEach((g,i)=>{
   const j=S.order.indexOf(i),z=gHits[j].position.z,x=gHits[j].position.x+.099
   g.position.x=x;g.position.z=z;g.visible=!S.tried[i]&&S.held!==i
   gShades[j].visible=g.visible
   const slot=headTray[i].holder
   slot.position.x=x-.425;slot.position.z=z;slot.visible=picking&&g.visible
   if(picking&&g.visible)hit(isXR()?xrTableHits[j]:gHits[j],'x:inspect:'+i,'拿起器械')
   adjustLeaf(g.children[0],i,1)
  })
  if(picking){
   if(reframe)viewLocal(table,[0,2.137,.536],[0,.95,.001],48,true)
  }else{
   if(!microscope.parent)inspect.add(microscope)
   const o=zoomHeads[S.held],q=S.detail
   microscope.clear();microscope.add(o);o.visible=true
   const target=q==='full'?V(0,.024,0):arrV(gears[S.held].userData[q])
   o.position.copy(target).multiplyScalar(-1)
   adjustLeaf(o.children[0],S.held,S.aperture)
   macroRotation()
   if(isXR()){
    carryItem(tinyClone(gears[S.held]),.336)
    xrHeldJaw=hand.children[0].children[0].children[0].children[0]
    adjustLeaf(xrHeldJaw,S.held,S.aperture)
    xrInspect()
   }else{
    if(reframe)fly([0,1.32,.213],[0,1.32,0],46,true)
    positionMacro()
   }
  }
  renderer.shadowMap.needsUpdate=picking||isXR();invalidate()
 },
 action(v,i){
  if(v==='inspect'&&S.held<0&&Number.isInteger(i)&&i>=0&&i<8&&!S.tried[i]){
   clearTimeout(feedbackTimer);msg.textContent='';msg.className=''
   S.held=i;S.answer=-1;S.aperture=1;resetMacro(i,'tip')
  }else if(v==='random'&&S.held<0)return this.action('inspect',shuffled(S.order.filter(i=>!S.tried[i]))[0])
  else if(v==='choice'&&S.held>=0&&Number.isInteger(i)&&i>=0&&i<8){S.answer=i;renderUI();return}
  else if(v==='answer'&&S.answer>=0&&S.held>=0)return this.grade(false)
  else if(v==='putback'&&S.held>=0){S.held=-1;S.answer=-1}
  else if(v==='spin'&&S.held>=0){this.orbit(0,69);return}
  else if(v==='aperture'&&S.held>=0&&S.held!==6){
   const id=S.held,src=S.aperture,tar=1-src
   animate(390,t=>{
    const a=mix(src,tar,t)
    adjustLeaf(zoomHeads[id].children[0],id,a)
    if(xrHeldJaw)adjustLeaf(xrHeldJaw,id,a)
   },()=>{S.aperture=tar;renderUI()});return
  }
  else if(['tip','full','shaft','drive'].includes(v)&&S.held>=0)resetMacro(S.held,v)
  else return
  refresh(true)
 },
 orbit(dx,dy){
  if(S.held<0)return false
  S.ry+=dx*.009;S.rx+=dy*.011;macroRotation();invalidate();return true
 },
 zoom(d){
  if(S.held<0)return false
  const prev=S.zoom;S.zoom=clamp(prev*Math.exp(-d*.001),.47,2.3)
  microscope.scale.multiplyScalar(S.zoom/prev);invalidate();return true
 },
 key(k,on){
  if(S.held<0||!on)return
  if(/^Digit[1-8]$|^Numpad[1-8]$/.test(k))this.action('choice',nameOrder[Number(k.at(-1))-1])
  else if(k==='Enter')this.action('answer')
  else if(k==='Space')this.action(S.held===6?'spin':'aperture')
 },
 grade(skip){
  const id=S.held>=0?S.held:S.order.find(i=>!S.tried[i]),ok=!skip&&id===S.answer
  const t=identifyNames[id],a=skip?'已跳过':identifyNames[S.answer]
  logAnswer('第 '+(S.step+1)+' 件　'+a,2.5,ok,(ok?'正确　':'答案为 ')+t,skip)
  S.tried[id]=true;S.held=S.answer=-1;S.step++
  if(S.step>=8){this.show(true);finishStage('正确识别 '+Math.round(S.points/2.5)+' / 8 件')}else refresh(true,false)
 },
 skip(){this.grade(true)},
 ui(){
  if(S.held<0)return dockBar(btn('pass','跳过此件','minor')+'<div class="statusline">待识别　<strong>'+(8-S.step)+' 件</strong></div>'+btn('x:random','随机拿取','primary'))
  const choose='<div class="options">'+nameOrder.map((id,i)=>btn('x:choice:'+id,'<span class="digit">'+(i+1)+'</span> '+identifyNames[id],S.answer===id?'selected':'')).join('')+'</div>'
  const moving=S.held===6
  return side('选择器械名称',choose+'<div class="row between commit">'+btn('pass','跳过此件','minor')+btn('x:answer',isXR()?'确认':'确认 ↵','primary',S.answer<0?'disabled':'')+'</div>','instrument')+
   dockBar(btn('x:putback',isXR()?'放回':'F　放回','minor')+segmented(['full','tip','shaft','drive'],['全貌','工作端','杆身','驱动盒'],S.detail)+btn('x:spin','换角度')+(moving?'':btn('x:aperture',(isXR()?'':'空格　')+(S.aperture?'合拢':'张开'))))
 },
 leave(){xrHeldJaw=null;microscope.removeFromParent();inspect.clear();gears.forEach(g=>g.visible=true);headTray.forEach(t=>t.holder.visible=false);gShades.forEach(g=>g.visible=true);bg.visible=false}
}
headTray.forEach(t=>t.holder.visible=false)

