const exchangeDrop=zone(bench,'推车回收区',.247,.085,.822,-.558,.979,0)
const exchangeMat=group(bench,-.557,.964,0)
box(exchangeMat,.262,.018,.818,0,0,0,brushed,.008)
box(exchangeMat,.238,.006,.784,0,.012,0,mat(0x366875,.82),.003)
for(let s of [-1,1])box(exchangeMat,.011,.028,.795,.125*s,.017,0,brushed,.004)
const oldHolder=group(exchangeMat,0,.016,.002)
oldHolder.rotation.y=PI/2
const usedTools=[null,tinyClone(gears[1]),tinyClone(gears[2])]
oldHolder.add(usedTools[1],usedTools[2]);exchangeMat.visible=false
xSwitch.position.x=.042
const coopQuestion=()=>C.coop[S.step-(op?0:1)]
const cooperateStage={
 init(){
  S.answers=[];S.phase=0;S.sets=op?4:7;S.removed=attempts[op][3]?.mounts?.[0]>0?attempts[op][3].mounts[0]:1
  S.mounts=[S.removed,8,0,op?-1:attempts[op][3]?.mounts?.[3]>0?attempts[op][3].mounts[3]:3]
  S.broken=false
 },
 progress(){return Math.min(S.step+1,S.sets)+' / '+S.sets},
 prompt(){
  if(coopQuestion())return op?'右肾部分切除术　·　术中配合':'前列腺癌根治术　·　术中配合'
  return ['请更换持针器，先取下 1 号臂上的器械','将取下的器械放回推车左侧托盘','在推车上拿取持针器','将持针器安装到对应机械臂'][S.phase]
 },
 show(reframe){
  const phase=S.phase,quiz=coopQuestion()
  screenLive.visible=true;setPorts(activeArms(),false);refreshArmState([true,true,true,!op]);updateMounts(S.mounts)
  bench.position.set(-1.109,0,-1.687);bench.visible=xSwitch.visible=exchangeMat.visible=!quiz
  tray.visible=false;oldHolder.visible=phase>=2;usedTools[1].visible=S.removed===1;usedTools[2].visible=S.removed===2
  xGear.forEach((x,i)=>x.parent.visible=i!==S.held)
  hideHeld()
  if(!quiz&&(phase===1||phase===3))carryItem(tinyClone(gears[phase===1?S.removed:S.held]),.226)
  if(quiz){if(reframe)proCamera();return}
  if(phase===0||phase===3){
   armPick(phase===0?'x:remove':'x:install',4)
   if(reframe)pickArmCam()
  }else{
   if(reframe)viewLocal(bench,[0,2.14,.332],[0,.951,.026],54,true)
   if(phase===1){hit(exchangeDrop,'x:tray','放回推车');pin(exchangeDrop,'放回推车','x:tray','active')}
   else xGear.forEach((x,i)=>hit(x,'x:take:'+i,'器械 '+(i+1)))
  }
 },
 action(v,i){
  const q=coopQuestion()
  if(q)return handleQuiz(q,v,i,()=>{
   S.step++
   if(S.step>=S.sets)finishStage('术中护理配合已完成')
   else refresh(false)
  })
  if(v==='remove'){
   if(i!==0){S.broken=true;say('本次更换 1 号臂，请改选 1 号臂取下器械',true);return}
   const o=connectors[0]
   animate(741,k=>{o.position.y=.2*k;o.position.z=.047*k},()=>{
    o.position.y=o.position.z=0;S.mounts[0]=-1;S.phase=1;refresh(true);say('已取下，请放回推车')
   });return
  }
  if(v==='tray'){
   oldHolder.visible=true
   const start=isXR()&&hand.visible?localPoint(exchangeMat,hand.getWorldPosition(V())):V(0,.179,.002)
   if(isXR())hideHeld()
   const end=V(0,.016,.002)
   animate(400,k=>oldHolder.position.copy(start).lerp(end,k),()=>{S.phase=2;refresh(false);say('原器械已放回，请拿取持针器')});return
  }
  if(v==='take'){S.held=i;S.phase=3;refresh(true);return}
  if(v==='return'){S.held=-1;S.phase=2;refresh(!isXR());return}
  if(v==='install'){
   const success=i===0&&S.held===7&&!S.broken;S.mounts[0]=7;updateMounts(S.mounts)
   const carriage=connectors[0],home=carriage.position.clone()
   const start=isXR()&&hand.visible?localPoint(carriage.parent,hand.getWorldPosition(V())):null
   if(start)hideHeld()
   const seat=home.clone().add(V(0,.193,0))
   animate(733,k=>{
    if(start&&k<.44)carriage.position.copy(start).lerp(seat,sm(k/.44))
    else carriage.position.copy(seat).lerp(home,start?sm((k-.44)/.56):k)
   },()=>this.exchange(success,false))
  }
 },
 exchange(ok,skip){
  logAnswer('术中更换持针器',4,ok,ok?'更换完成':'将原器械放回推车，持针器装到 1 号臂',skip)
  S.mounts[0]=7;S.step++;S.held=-1;refresh(true)
 },
 skip(){if(coopQuestion())this.action('pass');else this.exchange(false,true)},
 ui(){
  const q=coopQuestion()
  if(q)return quizMarkup(q)
  return dockBar(btn('pass','跳过更换','minor')+(S.phase===1||S.phase===3?'<b>已拿取　'+gearNames[S.phase===1?S.removed:S.held]+'</b>':'<small>'+(S.phase===0?'取下 1 号臂器械':'从推车拿取持针器')+'</small>')+(S.phase===3?btn('x:return',keyLabel('F','放回')):S.phase===1?btn('x:tray',keyLabel('F','放回托盘')):''))
 },
 leave(){tray.visible=true;exchangeMat.visible=false;for(const x of jointKeys)x.latch.visible=false}
}
