// Bedside sequence. The trocar placement is a presentation by the surgical team.
function makePlan(k){
 const rows=[{kind:'assemble',title:'组装戳卡',pts:2}]
 const q=i=>({kind:'quiz',title:'右肾手术　'+(i+1),quiz:C.renal[i],pts:2})
 if(k===0)for(let i=0;i<4;i++)rows.push({kind:'dock',arm:i,title:(i+1)+' 号机械臂对接戳卡',pts:2})
 else rows.push(q(0),q(1))
 rows.push({kind:'lens',arm:1,id:8,title:'安装 30° 内窥镜',pts:3},{kind:'white',id:2,title:'白平衡校准',pts:3},{kind:'target',id:0,title:'内窥镜定位',pts:3},
 {kind:'guard',id:0,title:'安装尖端保护器',pts:k?3:2})
 const tool=(arm,id)=>({kind:'tool',arm,id,title:'安装'+gearNames[id],pts:3})
 rows.push(tool(2,0),tool(0,k?2:Math.random()<.5?1:2))
 if(!k)rows.push(tool(3,Math.random()<.5?3:4))
 else rows.push(q(2),q(3),q(4))
 return rows
}
function quizMarkup(q){
 const multi=q.answer.length>1
 return '<div class="quiz" role="group" aria-label="作答"><div class="row between"><strong>'+(multi?'多选题':'单选题')+'</strong><small>'+q.points+' 分</small></div><h3>'+q.title+'</h3>'+
 optionList(q.options.map((s,i)=>'<span class="letter">'+String.fromCharCode(65+i)+'</span>'+s),'x:choice',S.answers||[])+'<div class="row between">'+btn('pass','跳过此题','minor')+btn('x:answer','确认答案','primary',S.answers?.length?'':'disabled')+'</div></div>'
}
function handleQuiz(q,cmd,i,callback){
 if(cmd==='choice'&&q.options[i]!=null){
  if(q.answer.length>1){
   if(S.answers.includes(i))S.answers=S.answers.filter(k=>k!==i)
   else S.answers.push(i)
  }else S.answers=[i]
  renderUI()
 }else if(cmd==='pass'||cmd==='answer'&&S.answers.length){
  const ok=cmd!=='pass'&&q.answer.length===S.answers.length&&q.answer.every(a=>S.answers.includes(a))
  const correct=q.answer.map(n=>q.options[n]).join('、')
  const msg=(cmd==='pass'?'已跳过　':ok?'回答正确':'回答有误　')+(ok?'':'答案为 '+correct)
  logAnswer(q.title,q.points,ok,msg,cmd==='pass',true);S.answers=[];callback(ok)
 }
}
const hTools=Array.from({length:5},(_,i)=>all4.find(x=>x.userData.hit.type==='tool'&&x.userData.hit.i===i))
const hLens=all4.find(x=>x.userData.hit.type==='lens'),hGuard=all4.find(x=>x.userData.hit.type==='guard')
hLens.position.z=-.247;hLens.scale.z=.365
lens.position.z=-.269;lead21.position.z=-.269
const benchTools=group(tray)
const mountPool=new Map()
function mounted(i,id){
 const code=i+'_'+id
 if(mountPool.has(code))return mountPool.get(code)
 const o=group(connectors[i])
 const tool=tinyClone(gears[id]);tool.visible=true;tool.rotation.set(0,2.402,PI/2,'YXZ');tool.position.set(-.0189,.142,.01394)
 o.add(tool);cable7(i,id,o)
 if(id===0){const r=guard(tool);r.rotation.z=-PI/2;r.position.set(tip21.x+.023,tip21.y,tip21.z)}
 mountPool.set(code,o);return o
}
function updateMounts(list){
 for(let a of mountPool.values())a.visible=false
 connectors.forEach((p,i)=>{p.visible=list[i]>=0;p.position.y=0;film.controllers[i].motor.position.y=0
  if(p.visible&&i!==1)mounted(i,list[i]).visible=true
 })
}
const sleeveZones=film.controllers.map(c=>zone(c.rail,'滑座',.103,.485,.147,0,.288,-.033))
const jointKeys=film.controllers.map((c,i)=>{
 let latch=group(c.rail,0,.022,.003);latch.name='套管锁定杆'
 const axle=V(-.028,.005,-.014),tip=V(-.041,.041,.005)
 axial(latch,axle,tip,.006,dvDark,.007)
 box(latch,.021,.021,.013,-.041,.035,.005,sealBlack,.006)
 const a=zone(latch,'支架杆',.041,.058,.05,-.039,.027,0)
 const b=zone(c.rail,'套管翼片',.065,.048,.055,0,-.003,0)
 latch.visible=false;return {latch,a,b}
})
const dockingGoal=i=>localPoint(film.root,dockAt(i))
function onDockCamera(i,close=false){
 const p=dockAt(i)
 if(close){
  const a=p.clone().add(V([-.072,.049,-.046,.073][i],.071,.347))
  fly(a,p.clone().add(V(0,.022,0)),41,true)
 }else if(op)viewLocal(film.root,[.64,1.867,2.23],[0,1.30,.474],42,true)
 else viewLocal(film.root,[.142,1.751,2.355],[0,1.326,.518],45,true)
}
function toolCam(big=false){
 if(assemblyPhase().kind==='lens'){viewLocal(bench,[0,1.596,.139],[0,1.001,-.23],41,true);return}
 viewLocal(bench,[big?-.069:0,big?1.943:1.599,big?.252:.369],[big?-.069:0,.962,big?.002:-.018],big?48:41,true)
}
function scopeCam(){viewLocal(close21,[0,.072,.149],[0,.021,.001],40,true)}
function proCamera(){
 if(op)fly([1.402,1.742,.329],[-.33,1.288,.255],48,true)
 else fly([.862,1.581,1.699],[-.113,1.262,.117],51,true)
}
function armPick(cmd,active=4,opts={}){
 for(let i=0;i<active;i++){
  if(opts.freeOnly&&S.docked[i])continue
  const label=(i+1)+' 号臂',z=sleeveZones[i]
  hit(z,cmd+':'+i,label,{drag:!!opts.drag})
  pin(()=>armPoint(i,opts.y||.429),label,cmd+':'+i,opts.highlight===i?'active':'',[(i===0||i===3)?0:0,i%2? -18:11])
 }
}
function showCovering(n){
 shroud(n,true)
 for(let i=0;i<4;i++)filmHardware(i,i<n?13:0)
}
function refreshArmState(docked){
 const n=activeArms()
 for(let i=0;i<4;i++){
  const currentMode=i>=n?'stow':docked[i]?'dock':'open'
  poseRail(i,currentMode);glowLights[i].visible=false;jointKeys[i].latch.visible=!!docked[i];jointKeys[i].latch.rotation.x=0
 }
 showCovering(n)
}
function pickArmCam(){
 if(op)viewLocal(film.root,[.019,1.754,1.846],[0,1.404,.485],43,true)
 else viewLocal(film.root,[.035,1.588,1.866],[0,1.34,.539],39,true)
}
const whiteCard=group(close21,0,-.024,-.081)
box(whiteCard,.13,.091,.002,0,0,0,mat(0xf9f9f7,.95,.01),.003)
const lightStatus=box(close21,.012,.003,.002,0,.047,.025,flat(0x78eede),.001)
const bedTag=group(patient,0,.65,.437)
const tableZone=zone(bench,'无菌推车台面',1.43,.085,.827,0,.987,0)
const beforeInsert=()=>{setPorts(activeArms());for(let [i,p] of portals.entries()){p.obt.visible=true;p.p.position.y=.297+.025*i}}
function insertPorts(after){
 const n=activeArms()
 S.inserting=true;clearTargets();hideHeld();bench.visible=false;renderUI()
 beforeInsert()
 if(op)fly([.611,1.72,.64],[-.08,1.194,.254],40,true)
 else fly([.052,1.77,.655],[-.06,1.12,.272],43,true)
 respond(surgeon,'Assist',1,true);respond(assistant,'Check',.92)
 animate(2800,k=>{
  portals.forEach(({obt,p},i)=>{
   const u=clamp(k*1.95-i*.24),a=sm(u/.62),b=sm((u-.62)/.38)
   p.position.y=mix(.297+.025*i,.033,a);obt.position.y=b*.187;obt.visible=b<.998
  })
 },()=>{
  S.inserting=false;yieldWay(surgeon);yieldWay(assistant);portals.forEach(x=>{x.obt.position.y=0;x.obt.visible=false})
  if(op){
   S.autoDock=true;proCamera();renderUI()
   animate(1890,k=>{for(let i=0;i<3;i++)poseRail(i,'dock',sm(k*1.43-i*.2))},()=>{
    S.autoDock=false;S.docked=[true,true,true,false];after()
   })
  }else after()
 })
}
function assemblyPhase(){return S.plan[Math.min(S.plan.length-1,S.step)]}
// The recess and its hit test share the assembly coordinate system.
const buildPad=group(assembly,origin5.x-.034,.003,origin5.z)
const padBase=box(buildPad,.328,.004,.135,0,0,0,mat(0x1b5361,.72),.002)
const seatTarget=zone(buildPad,'戳卡装配区',.338,.083,.154,0,.035,0)
const padEdge=mat(0x88eff2,.52)
for(const side of [-1,1]){
 box(buildPad,.319,.002,.003,0,.003,side*.064,padEdge)
 box(buildPad,.003,.002,.131,side*.16,.003,0,padEdge)
}
sign(buildPad,.16,.028,0,.003,.088,'戳卡装配区','#154556',115).rotation.x=-PI/2
let pieceDrag=null
function movePiece(i,ray,source='mouse'){
 if(screen||motion||current!==3||assemblyPhase().kind!=='assemble'||i<S.part||!pieces[i])return
 if(pieceDrag&&pieceDrag.source!==source)return
 const plane=new T.Plane(V(0,1,0),-world(buildPad).y)
 const pt=ray.intersectPlane(plane,V())
 if(!pt)return
 const v=assembly.worldToLocal(pt)
 const fits=Math.abs(v.x-buildPad.position.x)<=.168&&Math.abs(v.z-buildPad.position.z)<=.075
 pieceDrag={i,source,fits}
 const a=pieces[i]
 a.g.position.set(clamp(v.x,-.588,.588),.048,clamp(v.z,-.34,.326))
 a.g.rotation.x=.07;a.shadow.visible=false
 padBase.material.color.setHex(fits?0x097464:0x1b5361)
 invalidate()
}
function dropPiece(commit,source){
 if(!pieceDrag||source!==undefined&&pieceDrag.source!==source)return
 const {i,fits}=pieceDrag;pieceDrag=null;padBase.material.color.setHex(0x1b5361)
 if(!commit||!fits||blockStage()||current!==3||i!==S.part){
  clearPieces5();pieces[i].shadow.visible=true;invalidate()
  if(commit&&!fits)say('拖入下方装配区再松开')
  else if(commit&&!blockStage()&&current===3&&i!==S.part)assemblyStage.action('piece',i)
  return
 }
 assemblyStage.action('piece',i)
}
const tipView=headTray.slice(0,5).map(({holder},i)=>{
 const a=holder.clone()
 instruments.add(a);a.visible=false;a.scale.setScalar(1.28)
 a.position.set(-.524,.002,.031)
 const tag=sign(a,.193,.028,0,.01,.091,'工作端  ·  '+toolIds[i],'#143d50',98)
 tag.rotation.x=-PI/2
 return a
})
function previewTip(cmd){
 const i=cmd?.startsWith('x:take:')?Number(cmd.slice(7)):-1
 const show=current===3&&!screen&&!motion&&S&&i>=0&&i<5&&rack4[i].visible&&
  (assemblyPhase().kind==='tool'||assemblyPhase().kind==='guard'&&S.held===9)
 tipView.forEach((v,j)=>{const on=!!show&&i===j;if(on!==v.visible){v.visible=on;invalidate()}})
}
function assemblyTable(){
 const idx=S.part,carried=isXR()?S.held:-1
 clearPieces5()
 padBase.material.color.setHex(carried>=0?0x087e7c:0x1b5361)
 if(carried>=0){
  const part=tinyClone(pieces[carried].item)
  part.rotation.z=-PI/2
  carryItem(part,carried===1?.069:.185)
  hit(seatTarget,'x:seatPiece','装入戳卡装配区')
 }
 pieces.forEach((a,i)=>{a.g.visible=a.shadow.visible=a.l.visible=i>=idx&&i!==carried
  if(i>=idx&&carried<0){hit(a.pick,'x:piece:'+i,names4[i],{drag:true})}
  onTable[i].visible=i<idx
 })
 jointAO.visible=idx>0
 finish4.forEach((g,i)=>g.visible=AO4[i].visible=i<S.sets)
}
function animatePiece(i,done){
 const a=pieces[i],pos=a.g.position.clone(),z=joint4.position
 const body=a.item,from=body.position.y,dir=body.position.clone()
 a.l.visible=a.shadow.visible=false
 const target=z.clone();target.x+=i===1?.041:i===2?.107:0
 animate(648,t=>{
  let u=sm(t/.72);a.g.position.copy(pos).lerp(target,u);a.g.position.y+=.064*Math.sin(u*PI)
  a.g.rotation.x=.07*(1-u);a.g.position.x=mix(a.g.position.x,z.x,sm((t-.72)/.28));body.position.y=from*(1-u)
 },()=>{a.g.visible=false;body.position.copy(dir);onTable[i].visible=true;tone(785);done()})
}
function isQ(){return assemblyPhase().kind==='quiz'}
const assemblyStage={
 init(){S.plan=makePlan(op);S.part=0;S.sets=0;S.answers=[];S.docked=[false,false,false,false];S.mounts=[-1,-1,-1,-1];S.lock=0;S.drag=-1;S.broken=false;S.guided=false;S.protected=false;S.keyLit=false;S.seated=false},
 progress(){return Math.min(S.step+1,S.plan.length)+' / '+S.plan.length},
 prompt(){
  if(S.inserting)return '医生放置戳卡，观察自动演示'
  if(S.autoDock)return '观察 1、2、3 号机械臂自动对接'
  const p=assemblyPhase(),t=p.kind
  if(t==='assemble'&&isXR())return '戳卡 '+(S.sets+1)+' / '+activeArms()+'　'+(S.held<0?'扳机拿起零件　·　已装 '+S.part+' / 3 件':'手持'+names4[S.held]+'　·　对准装配区再扣扳机')
  if(t==='assemble')return '组装戳卡　'+(S.sets+1)+' / '+activeArms()+' 组　·　已接入 '+S.part+' / 3 件'
  if(t==='dock')return ['选择 '+(p.arm+1)+' 号臂对接戳卡','点选腹部已放置的戳卡','按下支架杆','将套管翼片卡入夹座','松开支架杆，检查锁定','按小臂按钮，确认蓝灯'][S.lock]
  if(t==='white')return '在镜头控制头上完成白平衡校准'
  if(t==='target')return '长按定位键，确认定位'
  if(t==='quiz')return '选择与手术入路相符的答案'
  if(t==='guard')return S.held<0?'在无菌台上拿取尖端保护器':'将尖端保护器套到正确的器械上'
  return (op?'右肾经腹　':'')+(S.held<0?'拿取'+(t==='lens'?'30° 内窥镜':gearNames[p.id]):'将'+(S.held===8?'内窥镜':gearNames[S.held])+'安装到对应机械臂')
 },
 show(reframe){
  const p=assemblyPhase(),t=p.kind,n=activeArms()
  dropPiece(false);previewTip('')
  bench.position.set(-1.132,0,-1.745)
  bench.visible=t==='assemble'||t==='guard'||t==='tool'||t==='lens'
  assembly.visible=t==='assemble';instruments.visible=bench.visible&&!assembly.visible
  close21.visible=t==='white'||t==='target';tableZone.visible=false;screenLive.visible=S.mounts[1]>=0
  refreshArmState(S.docked);setPorts(t==='assemble'?0:n);updateMounts(S.mounts)
  guardAt.visible=S.protected;protector.visible=t==='guard'&&S.held<0
  lens.visible=lead21.visible=t==='lens'&&S.held<0
  rack4.forEach((o,j)=>o.visible=!S.mounts.includes(j)&&j!==S.held)
  if(t==='lens')rack4.forEach(o=>o.visible=false)
  hideHeld()
  if(S.held>=0&&['lens','guard','tool'].includes(t))carryItem(tinyClone(S.held===9?protector:S.held===8?lens:gears[S.held]),S.held===9?.085:.226)
  if(t==='assemble'){assemblyTable();if(reframe)toolCam()}
  else if(t==='dock')this.dockShow(p,reframe)
  else if(t==='white'||t==='target'){
   for(let i=0;i<3;i++){
    hit(scopeBtns[i],'x:key:'+i,scope.keys[i].name,{hold:t==='target'&&i===0?915:0})
    scope.keys[i].material.opacity=i===2&&S.keyLit?.55:0
   }
   lightStatus.visible=S.keyLit;whiteCard.visible=t==='white'
   if(reframe)scopeCam()
  }else if(t==='quiz'){if(reframe)proCamera()}
  else{
   if(t==='guard'&&S.held<0){hit(hGuard,'x:take:9','尖端保护器',{priority:.16});pin(hGuard,'尖端保护器','x:take:9','',[0,-29])}
   if(t==='lens'){if(S.held<0){hit(hLens,'x:take:8','30° 内窥镜');pin(hLens,'拿取内窥镜','x:take:8','',[0,-27])}}
   if(t!=='lens'&&(t==='guard'||S.held<0)){
    for(let i=0;i<5;i++)if(rack4[i].visible)hit(hTools[i],'x:take:'+i,'器械 '+toolIds[i])
   }
   if(S.held>=0&&t!=='guard'){
    armPick('x:mount',n);if(reframe)pickArmCam()
   }else if(reframe)toolCam(true)
  }
 },
 dockShow(p,reframe){
  const j=p.arm,h=jointKeys[j]
  if(S.lock<2){
   if(S.held<0)armPick('x:arm',4,{drag:true,highlight:S.held,freeOnly:true})
   for(let [i,u] of portals.entries()){
    if(!S.docked[i])hit(u.j,'x:port:'+i,'戳卡套管座',{priority:.2,anatomy:true})
   }
   if(reframe){if(S.held>=0)trocarCam();else onDockCamera(j,false)}
  }else{
   poseRail(j,'dock',S.lock===2?.94:1);h.latch.visible=true;h.latch.rotation.x=S.lock===3||S.lock===4?-.71:0
   const q=S.lock===3?h.b:S.lock===5?film.G['A'+(j+1)+'_09']:h.a
   if(S.lock===5){
    const c=midpoint(q);if(reframe){const d=film.controllers[j].rail;const v=world(d,j>1?.085:-.085,.658,.166);fly(v,c,35,true)}
    hit(q,'x:latch','小臂按钮',{deep:true})
    pin(()=>midpoint(q),'小臂按钮','x:latch','active',[0,-50])
   }else{
    hit(q,'x:latch',S.lock===3?'套管翼片':'支架杆')
    pin(q,S.lock===3?'套管翼片':'支架杆','x:latch','active',[0,-51])
    if(reframe)onDockCamera(j,true)
   }
  }
 },
 drag(cmd,x,y){
  if(cmd.startsWith('x:piece:')){aimAt(x,y);return movePiece(+cmd.split(':')[2],raycaster.ray)}
  if(!cmd.startsWith('x:arm:'))return
  const id=+cmd.split(':').pop()
  if(S.docked[id])return
  S.drag=id;const r=aimAt(x,y)
  const pt=r&&r.cmd.startsWith('x:port:')?dockAt(+r.cmd.split(':').pop()):raycaster.ray.intersectPlane(new T.Plane(V(0,1,0),-1.21),V())
  if(!pt||pt.distanceTo(bedCenter)>2.5)return
  film.controllers[id].move(localPoint(film.root,pt),.98);invalidate()
 },
 drop(cmd,h){
  if(cmd.startsWith('x:piece:'))return dropPiece(true,'mouse')
  if(S.drag<0)return
  S.held=S.drag;S.drag=-1;S.lock=1
  if(h?.cmd.startsWith('x:port:'))this.action('port',+h.cmd.split(':').pop())
  else refresh(true,false)
 },

 action(v,i,ctx={}){
  const p=assemblyPhase(),t=p.kind,n=activeArms()
  if(v==='return'){S.held=-1;S.lock=0;refresh(!isXR()||t==='dock',false);return}
  if(t==='quiz')return handleQuiz(p.quiz,v,i,()=>this.next())
  if(t==='assemble'&&(v==='piece'||v==='seatPiece')){
   if(isXR()){
    if(v==='piece'){
     if(S.held>=0||!Number.isInteger(i)||i<S.part||!pieces[i])return
     S.held=i;refresh(false,false);return
    }
    if(S.held<0||!hand.visible)return
    i=S.held;S.held=-1
    const at=localPoint(assembly,hand.getWorldPosition(V()))
    hideHeld()
    pieces[i].g.position.copy(at);pieces[i].g.visible=true
   }else if(v==='seatPiece'||ctx.source==='screen'||ctx.source==='key'||ctx.source==='xr'){say('请将零件拖入下方装配区');return}
   if(i!==S.part){
    S.broken=true
    if(isXR())refresh(false,false)
    speak('对不起，装错了');say('顺序不符，下一件应为'+names4[S.part],true);return
   }
   animatePiece(i,()=>{
    S.part++
    if(S.part<3){refresh(false,false);say(names4[i]+'已装入');return}
    const target=finish4[S.sets].position.clone()
    animate(410,k=>{joint4.position.copy(origin5).lerp(target,k);joint4.position.y+=.05*Math.sin(PI*k)},()=>{
     S.part=0;S.sets++
     if(S.sets<n){refresh(false,false);return}
     logAnswer(p.title,p.pts,!S.broken,S.broken?'装配顺序有误，本项无分':'戳卡装配完成')
     insertPorts(()=>this.next())
    })
   });return
  }
  if(t==='dock'){
   if(v==='arm'){
    if(S.docked[i]){say((i+1)+' 号臂已锁定，请选未对接的机械臂');return}
    S.held=i;S.lock=1;refresh(true,false);return
   }
   if(v==='port'){
    if(!Number.isInteger(i)||i<0||i>=n||S.docked[i]||S.lock>1)return
    if(S.held<0){say('先选 '+(p.arm+1)+' 号机械臂，再选戳卡',true);return}
    if(i!==p.arm||S.held!==p.arm){this.assess(false,false);return}
    animate(847,k=>poseRail(i,'dock',k*.94),()=>{S.lock=2;refresh(true)});return
   }
   if(v==='latch'&&S.lock>1){
    const j=p.arm,h=jointKeys[j],u=S.lock
    animate(u===5?810:421,k=>{
     if(u===2)h.latch.rotation.x=-.71*k
     if(u===3)poseRail(j,'dock',.94+.06*k)
     if(u===4)h.latch.rotation.x=-.71*(1-k)
     if(u===5)glowLights[j].visible=Math.floor(k*6)%2===0
    },()=>{
     if(u===5)this.assess(true,false)
     else {tone(705);S.lock++;refresh(u===4,false)}
    });return
   }
  }
  if((t==='target'||t==='white')&&v==='key'){
   if(t==='target'&&i===0&&!ctx.held){say('请持续按住定位键');return}
   const good=i===p.id
   animate(395,k=>{scope.keys[i].material.opacity=.81*Math.sin(k*PI);scope.keys[i].material.color.setHex(good?0x55f2d0:0xf99c63)},()=>{
    if(t==='white')S.keyLit=true;this.assess(good,false)
   });return
  }
  if(v==='take'){
   if(t==='guard'){
    if(S.held<0){
     if(i!==9){say('先拿取尖端保护器');return}
     S.held=i;refresh(false);return
    }
    if(i!==0){this.assess(false,false);return}
    const tip=world(guardAt),home=protector.position.clone()
    const start=isXR()&&hand.visible?localPoint(instruments,hand.getWorldPosition(V())):home
    if(isXR())hideHeld()
    protector.visible=true
    animate(646,k=>{protector.position.copy(start).lerp(localPoint(instruments,tip),k);protector.position.y+=Math.sin(PI*k)*.044},()=>{
     protector.position.copy(home);this.assess(true,false)
    });return
   }
   S.held=i;refresh(!isXR());return
  }
  if(v==='mount'&&S.held>=0){
   const ok=i===p.arm&&S.held===p.id
   if(!ok){this.assess(false,false);return}
   const start=isXR()&&hand.visible?localPoint(connectors[i].parent,hand.getWorldPosition(V())):null
   if(start)hideHeld()
   S.mounts[i]=p.id;updateMounts(S.mounts)
   const obj=connectors[i],target=armPoint(i,.313)
   if(!isXR())fly(target.clone().add(V(i>1?.42:-.416,.23,.648)),target,49,true)
   const slide=film.controllers[i].motor
   const rest=obj.position.clone(),inlet=V(rest.x,.147,.078)
   animate(start?1090:903,k=>{
    const u=start?clamp((k-.36)/.64):k
    obj.position.set(rest.x,.147*(1-u),.078*(1-sm(u/.49)))
    if(start&&k<.36)obj.position.copy(start).lerp(inlet,sm(k/.36))
    slide.position.y=.037*(1-u)
   },()=>this.assess(true,false))
  }
 },
 assess(ok,skip){
  const p=assemblyPhase(),t=p.kind
  let key=''
  if(t==='dock'){S.docked[p.arm]=true;key=(p.arm+1)+' 号臂对接'}
  if(t==='tool'||t==='lens'){S.mounts[p.arm]=p.id;key=(p.id===8?'内窥镜':gearNames[p.id])+' → '+(p.arm+1)+' 号臂'}
  if(t==='guard'){S.protected=true;key='尖端保护器 → 单极弯剪'}
  if(t==='white')key='右侧白平衡键'
  if(t==='target')key='长按左侧定位键'
  if(t==='assemble')key=names4.join(' → ')
  logAnswer(p.title,p.pts,ok,ok&&!skip?'正确　'+key:(skip?'已跳过　':'应为 ')+key,skip)
  this.next()
 },
 next(){
  S.step++;S.held=-1;S.lock=0;S.answers=[];S.drag=-1
  if(S.step>=S.plan.length){
   updateMounts(S.mounts);close21.visible=bench.visible=false;proCamera()
   finishStage('完成 '+S.step+' 个计分项目')
  }else refresh(true)
 },
 skip(){
  const t=assemblyPhase().kind
  if(t==='quiz')return this.action('pass')
  if(t==='assemble'){
   S.held=-1;hideHeld();S.part=0;S.sets=activeArms()
   return insertPorts(()=>this.assess(false,true))
  }
  this.assess(false,true)
 },
 ui(){
  const p=assemblyPhase(),t=p.kind
  if(S.inserting||S.autoDock)return dockBar('<strong>演示进行中</strong>')
  if(t==='quiz')return quizMarkup(p.quiz)
  const v=btn('lesson:2',ico('play')+'操作视频'),skip=btn('pass','跳过此项','minor')
  if(t==='assemble')return dockBar(btn('info:trocar','装配图')+'<small>'+(isXR()?S.held<0?'按扳机拿起零件':'对准装配区再扣扳机':'将零件拖入下方装配区')+'</small>'+skip)
  if(t==='dock')return dockBar(v+skip+(S.lock===1?btn('x:return','取消选择'):S.lock>1?btn('x:latch',['','','按下支架杆','卡入翼片','松开锁定','按小臂键'][S.lock],'primary'):'<small>先选机械臂，再点戳卡</small>'))
  if(t==='white'||t==='target')return dockBar(v+btn('info:lens','按键图')+skip+'<small>在控制头上操作</small>')
  let text=S.held<0?'':S.held===9?'尖端保护器':S.held===8?'内窥镜':gearNames[S.held]
  return dockBar(v+(text?'<div class="chip">已拿取　'+text+'</div>'+btn('x:return',keyLabel('F','放回')):'')+skip)
 },
 leave(){dropPiece(false);previewTip('');for(const x of jointKeys)x.latch.visible=false;glowLights.forEach(g=>g.visible=false)}
}
