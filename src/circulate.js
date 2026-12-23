// Only one training arm must be handled. The four-arm folding motion is played afterwards.
const armKeyNames=['大臂按钮','小臂按钮','患者距离按钮']
const physicalArmKeys=film.controllers.map((c,i)=>['11','09','10'].map((code,j)=>{
 const m=film.G['A'+(i+1)+'_'+code]
 const p=localPoint(c.rail,midpoint(m))
 const o=zone(c.rail,armKeyNames[j],.065,j===2?.084:.064,.07,...p.toArray())
 return {m,o,p}
}))
const rigButtons=physicalArmKeys[0]
const keyRim=add(film.controllers[0].rail,new T.Mesh(new T.TorusGeometry(.034,.0022,10,48),new T.MeshBasicMaterial({color:0x5df0c8,transparent:true,depthTest:false,depthWrite:false,toneMapped:false})))
keyRim.visible=false;keyRim.renderOrder=60;keyRim.name='按键反馈'
function railStudy(i){
 const c=film.controllers[i]
 viewLocal(c.rail,[-.83,.316,.392],[-.035,.282,-.052],54,true)
}
function showStow(){
 theatre.visible=true;sterileAssist.visible=false;viewLocal(film.root,[1.88,1.592,4.37],[-.02,1.096,.45],47,true)
}
function finalFold(t){
 for(let i=0;i<4;i++)poseRail(i,'stow',sm((t-.061*(3-i))/.811))
}
const armsStage={
 init(){S.phase=0;S.answers=[];S.lastKey=-1},
 progress(){return S.step<3?(S.step+1)+' / 3':'收放检查'},
 prompt(){return S.step<3?'请在 1 号臂上按下'+armKeyNames[S.step]:S.running?'观察机械臂收起过程':'核对四臂收拢姿态，完成操作'},
 show(reframe){
  armSet(S.step<3?'open':'stow')
  for(let [j,c] of film.controllers.entries())c.arm.visible=true
  if(S.step<3){
   theatre.visible=true;if(reframe)railStudy(0)
   rigButtons.forEach(({o},j)=>{
    hit(o,'x:button:'+j,'按键 '+String.fromCharCode(65+j))
    pin(o,String.fromCharCode(65+j),'x:button:'+j,'point',[j===2?35:-30,0])
   })
  }else if(reframe)showStow()
 },
 action(v,i){
  if(v==='finish'&&S.step>=3){finishStage('三处按键识别与收拢姿态核对完成');return}
  if(v==='again'){this.demo();return}
  if(v!=='button'||S.step>=3)return
  const ok=i===S.step,m=rigButtons[i].m,pos=m.position.clone()
  // The key travels in, clicks at the bottom, and its rim lights before it springs back.
  const ring=keyRim;m.parent.updateWorldMatrix(true,false);ring.position.copy(rigButtons[i].p);ring.material.color.setHex(ok?0x5df0c8:0xf0a05c);ring.visible=true
  let clicked=false
  animate(430,t=>{
   const press=t<.35?sm(t/.35):t<.62?1:1-sm((t-.62)/.38)
   m.position.z=pos.z+.0062*press;ring.material.opacity=.95*press;ring.scale.setScalar(.92+.16*t)
   if(!clicked&&t>.35){clicked=true;if(!headlessFast)tone(ok?640:240)}
   glowLights[0].visible=ok&&t>.35&&t<.95
  },()=>{
   m.position.copy(pos);ring.visible=false;const step=S.step;this.advance(ok,false)
   say(ok?armKeyNames[step]+'正确':'按到了'+armKeyNames[i]+'，正确位置是 '+String.fromCharCode(65+step),!ok)
  })
 },
 advance(ok,skip){
  const name=armKeyNames[S.step]
  logAnswer(name,20/3,ok,(ok?'正确　':skip?'已跳过　':'应选择 ')+String.fromCharCode(65+S.step)+' · '+name,skip)
  S.step++
  if(S.step<3){
   const c=film.controllers[0]
   animate(673,k=>{c.move(c.home.clone().add(V(.106,.053,S.step===1?.068:-.09)),Math.sin(PI*k)*.91)},()=>refresh(true))
  }else this.demo()
 },
 demo(){
  clearTargets();S.running=true;showStow();renderUI()
  animate(3430,t=>{finalFold(t<.32?1-sm(t/.32):sm((t-.42)/.58))},()=>{S.running=false;refresh(true);tone()})
 },
 skip(){if(S.step<3)this.advance(false,true);else this.action('finish')},
 ui(){
  if(S.running)return dockBar('<strong>展开　·　收起</strong>')
  return S.step<3?dockBar(btn('info:arm','按键图例')+btn('pass','跳过本项','minor')+'<small>按下机械臂上对应的实体键</small>'):dockBar(btn('info:stow','收起实图')+btn('x:again','重看收放')+btn('x:finish','完成操作','primary'))
 }
}
// Five independent cable states, including camera-first power up. Contact centres match the recesses.
const socketNames=['单极 2','双极','负极板回路','气腹机','镜头输入','单极 1','联合接口']
const wireBench=group(vt,-.744,0,.116)
wireBench.name='接线用物托盘'
const wireDeck=steelTable(wireBench,0,0,.663,.52,.91)
box(wireDeck,.633,.007,.493,0,.911,0,sterile,.003)
const plugs=leads28.map((label,i)=>{
 const g=group(wireDeck,(i-2)*.122,.927,0)
 const shade=mat(parseInt(wireColors[i].substring(1),16),.58,.096)
 const nose=group(g,0,0,-.148)
 if(i<2){
  box(nose,i?.066:.057,.025,.071,0,.014,0,shade,.009)
  for(let j=0;j<5;j++)box(nose,i?.048:.041,.002,.0026,0,.026,-.007+.005*j,shade,.001)
  box(nose,.055,.02,.024,0,.014,-.035,dvDark,.004)
  for(let t of [-1,1])axial(nose,V(t*.016,.014,-.058),V(t*.016,.014,-.029),.005,chrome)
 }else if(i===2){
  for(let j=0;j<4;j++)box(nose,.021,.002,.0023,0,.026,-.004+.005*j,shade,.001)
  box(nose,.031,.021,.057,0,.016,0,shade,.006);box(nose,.025,.013,.027,0,.018,-.032,brushed,.003)
 }else{
  axial(nose,V(0,.027,-.047),V(0,.027,.032),.021,dvWhite,.016)
  axial(nose,V(0,.027,-.06),V(0,.027,-.043),i===4?.009:.018,brushed)
  axial(nose,V(0,.027,.021),V(0,.027,.063),.014,shade,.008)
  for(let t=0;t<3;t++)axial(nose,V(0,.027,-.036+t*.004),V(0,.027,-.034+t*.004),.022,chrome)
 }
 const cord=[V(0,.016,-.133),V(0,.015,-.069)]
 for(let t=0;t<47;t++){
  let a=t/21*2*PI
  cord.push(V(.043*Math.sin(a),.012+t*.00032,.036-.091*Math.cos(a)))
 }
 pipe(g,cord,i===3?.0056:.0034,shade)
 const tag=sign(g,.111,.035,0,.006,.19,['单极','双极','负极板','气腹管','镜头'][i],'#143b4d',142);tag.rotation.x=-PI*.5
 const pick=zone(g,label,.115,.018,.419,0,.017,0)
 return {g,pick,nose,shade}
})
wireBench.visible=false
const connIndicator=group(vt)
const wireHalo=box(connIndicator,.042,.004,.004,0,0,0,flat(0x51ffe4),.001);connIndicator.visible=false
// A lead is a physical plug from the tray, with the sheath and strain relief
// extending past the fingers. The other end stays out of the interaction area.
const connectorModels=plugs.map(({nose,shade},i)=>{
 const part=group(new T.Group()),h=i>2?.027:i===2?.016:.014
 const tip=tinyClone(nose);tip.position.y=-h;part.add(tip)
 const z=i>2?.053:i===2?.025:.032,width=i===3?.0078:i===4?.0064:.005
 axial(part,V(0,0,z-.003),V(0,0,z+.031),width*1.74,shade,width*1.31)
 for(let j=0;j<4;j++)axial(part,V(0,0,z+.003+j*.006),V(0,0,z+.005+j*.006),width*(1.91-j*.13),shade)
 pipe(part,[V(0,0,z+.024),V(0,-.004,z+.065),V(.022,-.031,z+.117),V(.047,-.103,z+.153),V(.057,-.266,z+.172),V(.048,-.507,z+.192)],width,shade)
 part.name=leads28[i];part.userData.size=[.051,.028,.095];part.userData.cable=i
 part.traverse(o=>{o.castShadow=o.receiveShadow=false})
 return part
})
function cableGrip(){
 if(current!==7||!S||S.held<0||!hand.visible)return
 const h=isXR()&&(xrHands.find(x=>x.id===pickupHand&&x.hand.visible)||xrHands.find(x=>x.hand.visible))
 const host=h?h.hand:camera
 if(hand.parent!==host)host.add(hand)
 if(h){
  hand.scale.setScalar(1);hand.position.set(0,.018,-.128);hand.rotation.set(.19,0,0)
 }else{
  const height=2*Math.tan(camera.fov*PI/360),k=Math.min(height/1.03,height*camera.aspect/1.17,1.16)
  hand.scale.setScalar(k*1.12);hand.position.set(.192*k,-.113*k,-.401)
  hand.rotation.set(.46,.674,-.12,'YXZ')
 }
}
function showConnector(){
 const i=S.held
 if(i<0){hideHeld();return}
 if(hand.children[0]!==connectorModels[i]){hideHeld();hand.add(connectorModels[i])}
 hand.visible=true;cableGrip()
}
function cableTravel(i,source,target,complete){
 const part=connectorModels[i]
 const fromTray=source===plugs[i].nose,viaTray=target===plugs[i].nose,viaHand=target===hand
 const start=world(source,0,fromTray?(i>2?.027:.014):0,0),q=source.getWorldQuaternion(new T.Quaternion()),size=source.getWorldScale(V())
 scene.attach(part)
 animate(435,k=>{
  const end=world(target,0,viaTray?(i>2?.027:.014):0,viaHand||viaTray?0:.038)
  part.position.lerpVectors(start,end,k);part.position.y+=Math.sin(PI*k)*.061
  part.scale.lerpVectors(size,target.getWorldScale(V()),k)
  part.quaternion.slerpQuaternions(q,target.getWorldQuaternion(new T.Quaternion()),k)
 },()=>{
  part.removeFromParent();part.position.set(0,0,0);part.quaternion.identity();part.scale.setScalar(1)
  if(viaHand)hand.add(part)
  complete()
 })
}
function connectView(){
 if(isXR()){
  if(S.previousChapter!==7)viewLocal(vt,[-.2,1.52,1.3],[-.2,1.3,.17],54,true)
  return
 }
 const views={
  monitor:[[.083,2.007,.857],[.082,2.011,.113],36],
  tray:[[-.708,1.492,.505],[-.701,.946,.116],55],
  all:[[.114,1.584,2.043],[-.108,1.494,.083],54],
  base:[[.098,1.099,.84],[.076,1.037,.192],42],
  energy:[[.091,1.418,.794],[.098,1.404,.211],43],
  face:[[-.028,1.301,1.141],[-.067,1.181,.168],52]
 }
 viewLocal(vt,...views[S.view])
}
const validSocket=(lead,port)=>lead===port||(lead===0&&port===5)
const socketHint=i=>i===0?'左上单极 1 或右上单极 2':sockets28[i][5]
function routeMonopolar(port){
 const home=sockets28[0],end=sockets28[port]
 wires[0].position.set(end[0]-home[0],end[1]-home[1],0)
}
function updateWires(){
 routeMonopolar(S.monoPort);showConnector()
 wireBench.visible=true;screenLive.visible=S.linked[4]
 for(let i=0;i<5;i++){wires[i].visible=!!S.linked[i];plugs[i].g.visible=!S.linked[i]&&S.held!==i}
}
const cablesStage={
 init(){S.monoPort=0;S.linked=Array(5).fill(false);S.passed=Array(5).fill(false);S.view='face';S.lastCable=-1;S.penalties=Array(5).fill(false)},
 progress(){return S.linked.filter(Boolean).length+' / 5'},
 prompt(){
  if(S.review)return '接线核对完成，查看监视器状态'
  if(S.held<0)return '从托盘取一根线缆，连接到视频车'
  return '将'+leads28[S.held]+'接入正确的插口'
 },
 show(reframe){
  updateWires()
  if(!S.review){
   plugs.forEach(({pick},i)=>{if(!S.linked[i]&&!S.passed[i])hit(pick,'x:lead:'+i,leads28[i])})
   if(S.held>=0){
    sockets.forEach((h,i)=>hit(h,'x:plug:'+i,'插口　'+socketNames[i]))
   }else if(S.view==='all')pin(()=>world(wireBench,0,1.145,0),'查看托盘','x:tray','')
  }
  if(reframe)connectView()
 },
 action(v,i){
  if(v==='finish'&&S.review)return finishStage('接对 '+S.linked.filter((x,j)=>x&&!S.penalties[j]).length+' 路，监视器'+(S.linked[4]?'已点亮':'未接入'))
  if(v==='lead'){
   if(!plugs[i]||S.linked[i]||S.passed[i]||S.held===i)return
   S.held=i;refresh(false)
   cableTravel(i,plugs[i].nose,hand,()=>{say('手持'+leads28[i]+'，对准插口接入')});return
  }
  if(v==='cancel'&&S.held>=0){
    const n=S.held
    cableTravel(n,hand,plugs[n].nose,()=>{S.held=-1;refresh(false)})
    return
   }
  if(['tray','all','face','base','energy','monitor'].includes(v)){S.view=v;refresh(true,false);return}
  if(v==='plug'&&S.held>=0){
   const a=S.held
   if(!validSocket(a,i)){
    voiceFeedback(false);if(!S.penalties[a]){S.penalties[a]=true;addEvent(leads28[a]+'错接',0,'应接 '+socketHint(a),'miss')}
    say(leads28[a]+'插不进'+socketNames[i]+'，请改接'+socketHint(a),true);tone(230);return
   }
   if(a===0){S.monoPort=i;routeMonopolar(i)}
   cableTravel(a,hand,sockets[i],()=>{
    S.linked[a]=true;S.held=-1;S.lastCable=a;S.step++
    const n=S.penalties[a]?0:4
    voiceFeedback(true);addEvent(leads28[a],n,sockets28[i][5]+(n?'':'，纠错后接入'))
    tone();say((a===4?'镜头信号已接入，监视器亮起':leads28[a]+'已接入')+(n?'　+4 分':''))
    this.review()
   })
  }
 },
 review(){S.review=S.linked.every((x,i)=>x||S.passed[i]);refresh(false,false)},
 skip(){
  if(S.review)return this.action('finish')
  let i=S.held>=0?S.held:S.linked.findIndex((v,i)=>!v&&!S.passed[i])
  if(i===-1)return
  addEvent(leads28[i],0,socketHint(i),'omit');S.passed[i]=true;S.held=-1;S.step++;this.review()
 },
 ui(){
  const cableList=leads28.map((l,i)=>btn('x:lead:'+i,'<i class="dot" style="background:'+wireColors[i]+'"></i>'+l+(S.linked[i]?'　✓':S.passed[i]?'　跳过':''),i===S.held?'selected':'',S.linked[i]||S.passed[i]?'disabled':'')).join('')
  return (!S.review?side('连接线','<div class="options">'+cableList+'</div><div class="gap"></div><div class="row between">'+btn('info:lines','实拍图例','linkbtn')+btn('pass',S.held<0?'跳过一根':'跳过此线','minor')+'</div>','cable'):'')+
    dockBar(segmented(['all','tray','face','energy','base','monitor'],['整车','托盘','接口','上层','下层','监视器'],S.view)+(S.held>=0?btn('x:cancel',keyLabel('F','放回')):'')+(S.review?btn('x:finish','完成操作','primary'):''))
 },
 leave(){wireBench.visible=false}
}
