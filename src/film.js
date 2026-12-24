// Reference video 00:00 – end. Fold geometry, sterile couplers and retaining clips have separate transforms.
box(coveredTable,1.119,.009,.729,0,-.003,0,sterile,.004)
const foldedFilm=model(prepPieces,'DrapeKit',0,.006,0)
const unfoldKit=group(prepPieces,0,.009,0)
const filmEdge=mat(0xebf8fd,.42,.12);filmEdge.transparent=true;filmEdge.opacity=.64;filmEdge.side=T.DoubleSide;filmEdge.depthWrite=false
const filmPrint=mat(0x278552,.4,.03)
for(let s of [-1,1]){
 const w=.291
 const wing=group(unfoldKit,s*.152,0,0)
 for(let j=0;j<4;j++){
  const geometry=new T.PlaneGeometry(w,.355,47,32),a=geometry.attributes.position
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),z=a.getY(i)
   a.setXYZ(i,x,.003+j*.006+.0022*Math.sin(160*x+55*z)+.002*Math.sin(z*97-x*33+j)+.0021*Math.cos(x*61+z*6),z)
  }
  geometry.computeVertexNormals();const sheet=add(wing,new T.Mesh(geometry,filmEdge));sheet.renderOrder=3+j
 }
 for(let n=0;n<5;n++)box(wing,.05,.002,.017,(n-2)*.054,.028,.115,filmPrint,.0008)
 const stamp=printed(wing,.077,.079,.057*s,.029,-.098,(g,w,h)=>{
  g.fillStyle='#f2f5ef';g.fillRect(0,0,w,h);g.fillStyle='#137355'
  g.beginPath();g.roundRect(w*.3,h*.32,w*.4,h*.45,43);g.fill()
  for(let i=0;i<4;i++){g.beginPath();g.roundRect(w*(.3+i*.104),h*(.16+.045*Math.abs(i-1.6)),w*.084,h*.31,18);g.fill()}
  g.beginPath();g.ellipse(w*.28,h*.512,22,51,s*.61,0,tau);g.fill()
 },316)
 stamp.rotation.x=-PI/2
}
const transparentGreen=mat(0x81c0ad,.4,.14);transparentGreen.transparent=true;transparentGreen.opacity=.46
const collarPack=group(unfoldKit,0,.057,.028)
for(let i=0;i<5;i++){const rim=ring21(collarPack,i*.003,.089+i*.004,.0029,i===4?transparentGreen:filmEdge);rim.scale.x=.76}
const foldedClamp=model(unfoldKit,'ArmClip',.066,.03,-.072)
const helpersS3=[zone(prepPieces,'挂钩',.16,.14,.22,.012,.031,.006),...[-1,1].map(s=>zone(prepPieces,'折叠边',.177,.122,.267,s*.157,.051,0))]
const packetExtras=group(prepPieces,.39,.011,.01)
const kitExtras=['Clamp','HangerSeal','ArmClip'].map((k,i)=>{
 const c=model(packetExtras,k,0,.012,-.212+.141*i)
 if(i===1)c.rotation.x=-PI/2
 const h=zone(packetExtras,k,.122,.094,.118,0,.041,-.212+.141*i);return {h,c}
})
for(let i=0;i<3;i++)model(prepPieces,'DrapeKit',-.431,.001+i*.033,-.045,PI/2,.63)
const armLayers=film.controllers.map((c,i)=>{
 const hubs=group(c.rail);hubs.name='无菌转接件'
 const end=model(hubs,'Clamp',0,.006,.001,0,.93)
 const clip=model(hubs,'ArmClip',0,.214,-.065,0,1.18)
 const metal=model(c.shoulder,'HangerSeal',.002,0,.085,0,1.33)
 const pairs=group(c.rail,0,.386,.029)
 for(let s of [-1,1]){
  const p=group(pairs,s*.088,0,.025)
  box(p,.055,.067,.006,0,0,0,0xf9fbf4,.003)
  box(p,.03,.033,.006,0,-.004,.003,0x239377,.002)
  for(let k=0;k<4;k++)box(p,.005,.024,.003,(k-1.5)*.0076,.012,.005,0x248b6d,.001)
 }
 const top=zone(c.rail,'导轨上端',.15,.131,.154,0,.55,-.035)
 const band=zone(c.rail,'隔离带',.267,.113,.182,0,.383,0)
 const slot=zone(c.shoulder,'上臂磁吸槽',.194,.14,.23,0,0,.07)
 const motor=zone(c.rail,'驱动座',.143,.102,.17,0,.333,0)
 const seat=zone(c.rail,'套管座',.146,.106,.142,0,.015,0)
 const band2=zone(c.rail,'软带',.189,.146,.154,0,.185,-.007)
 const rear=zone(c.rail,'臂夹',.142,.086,.16,0,.224,-.045)
 const fold=zone(c.rail,'大臂按钮',.16,.121,.149,0,.021,-.026)
 return {end,clip,metal,pairs,hubs,tg:[top,band,slot,motor,seat,rear,band2,fold]}
})
const pillarHit=zone(film.root,'中心立柱磁吸盘',.392,.632,.29,0,1.35,-1.087)
function filmHardware(i,t){
 const a=armLayers[i];a.hubs.visible=t>8;a.end.visible=t>=10;a.clip.visible=t>=11;a.metal.visible=t>=8;a.pairs.visible=t>=6&&t<9
 for(let k=0;k<3;k++)film.controllers[i].ties[k].visible=t>=12
}
function cleanAux(){
 gownGroup.visible=false;collarPull.forEach(r=>r.visible=false)
 for(let i=0;i<4;i++)filmHardware(i,0)
 if(typeof resetDrive==='function')resetDrive()
}
function setFilmTable(u){
 foldedFilm.visible=u<2;unfoldKit.visible=u>=1&&u<6;packetExtras.visible=u<6
 foldedFilm.scale.set(mix(1,1.14,clamp(u-1)),1,1);foldedFilm.rotation.y=(1-clamp(u))*PI
 foldedFilm.position.y=.005+.091*Math.sin(PI*clamp(u))
 unfoldKit.scale.set(.15+.85*clamp(u-1),1,.67+.33*clamp(u-1))
 foldedClamp.visible=u>=2.7;collarPack.visible=u>=4.1;collarPack.scale.setScalar(.39+.61*clamp(u-4))

}
function wrapProgress(i,u,gather=0){
 const fraction=u<5?0:u<6?(u-5)*.39:u<7?.39+(u-6)*.22:u<8?.61+(u-7)*.34:u<12?.95+(u-8)*.0125:1
 film.pose(i,fraction);filmHardware(i,u)
 const a=armLayers[i]
 for(const [k,obj] of [[7,a.metal],[9,a.end],[10,a.clip]]){
  if(u>k&&u<k+1){
   a.hubs.visible=true;obj.visible=true
   if(obj.userData.mountZ==null)obj.userData.mountZ=obj.position.z
   obj.position.z=obj.userData.mountZ+(k===10?-1:1)*.105*(k+1-u)
  }else if(obj.userData.mountZ!=null)obj.position.z=obj.userData.mountZ
 }
 film.controllers[i].ties.forEach((x,k)=>x.visible=u>=11+(k+1)/3-.001)
 const n=activeArms(),d=i-(n-1)*.5
 if(i>=n){film.controllers[i].move(V(.85,1.05,.267),1,3);return}
 const r=gather
 const t=film.controllers[i]
 const spread=V(d*.388,.936,.73-.044*d*d),closed=V(d*.19+.014,1.008+.006*Math.sin(i*2),.785-.027*d*d)
  t.move(spread.lerp(closed,r),1,4,r)
}

// A continuous surface with pressed seams, a sagging hem, and side flaps.
// The two raised points spread apart, the middle lands first, then the front and sides fall.
const drapeBlue=mat(0x3b6fa6,.93,0)
drapeBlue.side=T.DoubleSide;drapeBlue.bumpMap=maps.map016;drapeBlue.bumpScale=.00036
drapeBlue.vertexColors=true
const gownGroup=group(film.root);gownGroup.name='一次性手术衣 · 整组覆盖'
const gownPanel=(()=>{
 const U=126,N=106,mesh=new T.PlaneGeometry(1,1,U,N),pa=mesh.attributes.position
 const vertexColors=new T.BufferAttribute(new Float32Array(pa.count*3),3)
 mesh.setAttribute('color',vertexColors)
 const shirt=add(gownGroup,new T.Mesh(mesh,drapeBlue))
 shirt.receiveShadow=shirt.castShadow=true;shirt.frustumCulled=false
 const data=[]
 const {sin,cos,abs,pow}=Math
 for(let j=0;j<=N;j++)for(let i=0;i<=U;i++){
  const f=i/U*2-1,v=j/N,idx=j*(U+1)+i,ax=abs(f)
  const hd=Math.min(i,U-i,j,N-j)
  const hem=hd===0?.66:hd===1?.96:hd===2?.80:1
  const down=sm((v-.243)/.41),edge=sm((ax-.46)/.47)
  const bias=.0043*cos(f*17+v*24)+.00095*sin(f*71+v*37)
  const pleat=sin(35*f+cos(f*11+v*3)*1.92+sin(v*3.3)*2.3)
  const w2=sin(15*f+2.3*sin(v*4+f*3)+2*v)
  const grain=sin(128*f+23*v+1.2*sin(f*14+26*v))
  const fine=sin(12*v+23*ax+1.5*cos(f*31+v*13))**8
  const base=1-.185*down-.075*edge+.067*pleat*down+.049*w2-.063*fine
  vertexColors.setXYZ(idx,base*hem,base*hem,Math.min(1,(base+.027)*hem))
  const wavy=(.033*pleat+.035*w2+.0046*grain-.015*fine+.023*Math.abs(Math.sin(19*f+v*4)))*(.12+.88*Math.max(down,edge))
  const sideDrop=sm((ax-.47)/.57),gravity=sm((v-.34)/.7)
  const top=.011*sin(17*f+1.25*cos(v*12))+.009*cos(v*30+f*3)+.0022*grain-.005*fine
  const fy=1.66+top+(.016-.041*f*f)-.028*sm((.06-v)/.06)-.086*gravity
  const fold=clamp((v-.26)/.149)
  const face=Math.max(0,v-.409)
  const dy=.115*(1-cos(fold*PI/2))+face*1.196
  const dz=.443+Math.min(v,.26)*1.485+.149*sin(fold*PI/2)+face*.102
  const dx= Math.min(ax,.49)/.49+.22*sin(clamp((ax-.49)/.276)*PI/2)
  const fl= Math.max(0,ax-.49)
  let sx=(f<0?-1:1)*(.376*dx+.168*fl+.72*edge*wavy+.013*edge*gravity)
  let sy=fy-dy-(.096*(1-cos(clamp(fl/.207)*PI/2))+.88*Math.max(0,fl-.182))*(1-.57*down)
  let sz=dz+wavy+bias+edge*(.021+.024*Math.sin(12*v+.65*f))+.057*sm((v-.82)/.19)
  sy+=v**4*(.053*sin(f*9+1.93)+.029*cos(f*22))
  if(hd<=2){sy+=hd===1?.004:-.001;sz+=hd===1?.005:-.001}
  data.push([sx+.026,sy,sz,f,v,edge,down,wavy])
 }
 return t=>{
  gownGroup.visible=t>.0001
  if(!gownGroup.visible)return
  const rise=sm(t/.43),splay=sm((t-.051)/.452),advance=sm((t-.213)/.492)
  const width=op?.812:1
  for(let i=0;i<data.length;i++){
   const [x,y,z,u,v,edge,down,wave]=data[i]
   const land=sm((t-.533-.105*down-.055*edge)/.294)
   const waves=Math.sin(15*v+u*4+19*t)
   const ax=mix(u*.159+.278+wave,x*width+.064*u,splay)
   const ay=1.015+.988*rise-.765*v-.162*edge+.084*Math.cos(u*2.65)*rise+wave+.022*waves
   const az=mix(1.295+v*.21+wave,z+.06+.11*v,advance)
   const loose=.029*Math.sin((t-.6)*28-6*v)*Math.sin(land*PI)*down
   pa.setXYZ(i,mix(ax,x*width,land),mix(ay,y,land)+loose,mix(az,z,land)+loose*1.85)
  }
  pa.needsUpdate=true;mesh.computeVertexNormals();if(t===1)mesh.computeBoundingSphere()
 }
})()
const drapeTarget=zone(gownGroup,'蓝色无菌布',1.014,.753,.447,0,1.301,.834)
const together=zone(film.root,'合拢的前端滑座',.911,.64,.476,.014,1.31,.772)
const clearSkin=mat(0xd5f6fb,.285,.045);clearSkin.side=T.DoubleSide;clearSkin.transparent=true;clearSkin.opacity=.414;clearSkin.depthWrite=false
const collarPull=film.controllers.map((c,i)=>{
 const g=group(c.rail,0,0,-.022)
 for(let j=0;j<6;j++){
  const cuff=ring21(g,j*.0055,.095+j*.0027,.0047,clearSkin)
  cuff.rotation.z=.039*Math.sin(j+.76*i);cuff.scale.x=.93
 }
 return g
})
// Sleeve installation is tracked per physical rail. Only the last one closes the group.
const sleevesDone=()=>S.sleeved.filter(Boolean).length
const canFit=i=>S.watched&&S.step===0&&Number.isInteger(i)&&i>=0&&i<activeArms()&&!S.sleeved[i]
function dressing(index=-1,t=0){
 const n=activeArms(),last=index>=0&&sleevesDone()===n-1
 const gather=S.wrapped?1:last?sm(clamp((t-.72)/.28)):0
 for(let i=0;i<4;i++){
  const a=i>=n?0:S.sleeved[i]?1:i===index?clamp(t/(last?.73:1)):0
  const u=a<.55?5+3*sm(a/.55):a<.79?8+3*sm((a-.55)/.24):11+2*sm((a-.79)/.21)
  wrapProgress(i,a>0?u:0,gather)
  const r=collarPull[i];r.visible=a>.003&&a<.425
  r.position.y=.594*(1-clamp((u-5)*.59))
 }
 film.pose(4,gather)
}
// A real pickup surface to the right of the robot, with one folded kit per active arm.
const drapeShelf=group(coveredTable),drapePacks=group(drapeShelf,-.177,.004,.07)
const drapeStack=Array.from({length:4},(_,i)=>{
 const packet=normalizeItem(stockModels.DrapeKit,.308,.068,.258)
 add(drapePacks,packet,(i%2)*.005,i*(packet.userData.size[1]+.002),0)
 return packet
})
const clothStack=group(drapeShelf,.174,.007,.07),clothFabric=drapeBlue.clone()
clothFabric.vertexColors=false
for(let i=0;i<4;i++){
 const layer=box(clothStack,.268,.018,.204,.004*Math.cos(i),.01+i*.016,i%2*.005,clothFabric,.008)
 layer.rotation.y=(i-1.5)*.014
}
const takeFilmZone=zone(drapeShelf,'透明无菌套',.318,.132,.286,-.177,.066,.07)
const takeClothZone=zone(drapeShelf,'蓝色无菌布',.292,.096,.245,.174,.048,.07)
for(const [i,name] of ['透明无菌套','蓝色无菌布'].entries())
 sign(drapeShelf,.206,.042,i?.174:-.177,.005,.253,name,'#164356',108).rotation.x=-PI/2
function xrDrapeTable(){
 hideHeld();prepPieces.visible=false
 coverTable.visible=isXR()&&S.step<2
 if(!isXR()){S.held=-1;return}
 sterileAssist.visible=false
 coverTable.position.set(-.63,0,-1.65);coverTable.rotation.y=PI/2
 const left=activeArms()-sleevesDone()-(S.held===0?1:0)
 drapeStack.forEach((p,i)=>p.visible=i<left)
 clothStack.visible=S.step<2&&S.held!==1
 if(S.step>=2)return
 if(S.held>=0){
  carryItem(tinyClone(S.held?clothStack:drapeStack[0]),S.held?.223:.184)
 }else{
  const z=S.step?takeClothZone:takeFilmZone
  hit(z,'x:takeDrape',z.name)
 }
}
function dressingView(zoom=false){
 if(isXR())return viewLocal(film.root,[.51,1.4,2.36],[.265,1.29,.5],45,true)
 if(zoom)viewLocal(film.root,[-.766,1.764,2.76],[.035,1.34,.437],40,true)
 else viewLocal(film.root,[-.084,1.585,2.873],[0,1.40,.26],41,true)
}


function readyGown(){
 return S.watched&&S.wrapped&&S.sleeved.length===activeArms()&&S.sleeved.every(Boolean)&&S.covered
}
const filmStage={
 init(){Object.assign(S,{watched:false,sleeved:Array(activeArms()).fill(false),wrapped:false,covered:false,drag:0,step:0})},
 progress(){return S.step===2?'待提交':S.step?'盖布':'已套 '+sleevesDone()+' / '+activeArms()},
 prompt(){
  if(isXR()&&!S.animating&&S.watched&&S.step<2){
   if(S.held<0)return '从右侧准备台拿起'+(S.step?'蓝色无菌布':'一包透明无菌套')
   return S.step?'对准合拢的机械臂前端，扣扳机盖布':'对准一条未套膜的机械臂，扣扳机套膜'
  }
  return S.animating||(!S.watched?'先观看无菌套安装示范':S.step===0?(isXR()?'指向未套膜的机械臂，按扳机套膜':'点选一条机械臂套膜，或按数字 1–'+activeArms()):S.step===1?'将蓝色无菌布盖在合拢的机械臂前端':'检查覆盖位置，提交评分')},
 show(reframe){
  xrDrapeTable()
  dressing();gownPanel(+!!S.covered)
  S.animating='';S.drag=0
  if(isXR()&&S.step<2&&S.held<0){if(reframe)dressingView();return}
  if(S.step===0){
   for(let i=0;i<activeArms();i++){
    const cmd='x:fit:'+i,title=(i+1)+' 号臂',label=title+' · 套膜'
    if(S.sleeved[i]){pin(()=>armPoint(i,.38),'✓ '+title,'','finished',[0,-15]);continue}
    hit(film.controllers[i].rail,cmd,label,{drag:true,deep:true})
    for(const z of armLayers[i].tg)hit(z,cmd,label,{drag:true,priority:.025})
    pin(()=>armPoint(i,.38),label,cmd,'active',[0,-15])
   }
  }else if(S.step===1){
   hit(together,'x:cover','盖蓝色无菌布',{drag:true})
   pin(together,'盖蓝色无菌布','x:cover','active',[0,3])
  }else if(S.covered)hit(drapeTarget,'x:submit','提交')
  if(reframe)dressingView(S.step>0)
 },
 key(key,on){
  if(!on||S.step||!S.watched||!(/^(Digit|Numpad)[1-4]$/.test(key)))return
  this.action('fit',Number(key.slice(-1))-1)
 },
 drag(cmd,x,y,dx,dy){
  const [,v,k]=cmd.split(':')
  if(!S.watched||!(v==='fit'&&canFit(+k)||v==='cover'&&S.step===1))return
  S.drag=clamp(S.drag+dy/215,0,.83)
  if(S.step===0)dressing(+k,S.drag);else gownPanel(S.drag)
  invalidate()
 },
 drop(cmd,h){
   if(S.drag>.097||h?.cmd===cmd){const [,v,k]=cmd.split(':');this.action(v,Number(k))}
  else {refresh(false,false);say('拖动距离不够，请再向下拖动',true)}
 },
 action(v,i){
  if(v==='pass')return this.skip()
  if(!S.watched){openVideo(0,true);return}
  if(isXR()&&v==='takeDrape'&&S.step<2&&S.held<0){S.held=S.step;refresh(false,false);return}
  if(isXR()&&v==='store'&&S.held>=0){S.held=-1;refresh(false,false);return}
  if(isXR()&&(v==='fit'||v==='cover')&&S.held!==(v==='fit'?0:1)){say('先在准备台拿起'+(S.step?'蓝色无菌布':'透明无菌套'));return}
  if(v==='submit'){
   if(!readyGown()){say(!S.wrapped?'还有机械臂未套膜，先逐臂套好':'先盖蓝色无菌布，再提交',true);return}
   voiceFeedback(true);addEvent('机械臂无菌防护',20,activeArms()+' 条机械臂逐臂套膜，整组蓝色无菌布覆盖正确')
   finishStage('已完成套膜与整组覆盖');return
  }
  if(v==='fit'&&!canFit(i)){
   say(S.sleeved[i]?(i+1)+' 号臂已套膜，请选其他机械臂':'请选择未套膜的机械臂',true);return
  }
  if(v==='fit'||v==='cover'&&S.step===1){
   const fit=v==='fit',start=S.drag,last=fit&&sleevesDone()===activeArms()-1
   S.animating=fit?'正在为 '+(i+1)+' 号臂套膜'+(last?'，完成后收拢':''):'展开蓝色无菌布，覆盖机械臂前端'
   const carried=isXR()&&hand.visible?hand.children[0]:null
   S.held=-1;clearTargets();renderUI()
   const apply=()=>animate((fit?(last?2020:1370):2490)*(1-start),t=>{
    const u=mix(start,1,t);if(fit)dressing(i,u);else gownPanel(u)
   },()=>{
    if(fit){S.sleeved[i]=true;S.wrapped=S.sleeved.every(Boolean);if(S.wrapped)S.step=1}
    else{S.covered=true;S.step=2}
    S.drag=0;S.animating='';tone();refresh(last);say(fit?(i+1)+' 号臂已套膜'+(last?'，前端已收拢':''):'蓝布已覆盖，检查后提交')
   })
   if(carried){
    const dst=fit?armPoint(i,.41):world(together)
    placeHeld(filmRoom,carried,localPoint(filmRoom,dst),0,335,apply,.55)
   }else apply()
  }else if(v==='cover')say(S.covered?'蓝布已盖好，检查后提交':'还有机械臂未套膜，先逐臂套好',true)
 },
 skip(){addEvent('机械臂无菌防护',0,'未完成覆盖与提交','omit');S.skipped=true;finishStage('未提交，按跳过处理')},
 leave(){coverTable.position.set(-1.67,0,-1.78);coverTable.rotation.y=0;S.animating='';S.drag=0;gownGroup.visible=false;collarPull.forEach(r=>r.visible=false)},
 ui(){
  if(S.animating)return dockBar('<span>'+S.animating+'</span>')
  const s=S.step
  if(isXR()&&s<2&&S.held<0)return dockBar(btn('lesson:0',ico('play')+'重看示范')+btn('x:takeDrape',s?'拿起蓝色无菌布':'拿起透明无菌套','primary'))
  const buttons=S.sleeved.map((ok,i)=>ok?'<span class="armReady">✓ '+(i+1)+' 号臂</span>':btn('x:fit:'+i,(i+1)+' 号臂','primary')).join('')
  return dockBar(btn('lesson:0',ico('play')+'重看示范')+
   (s===0?buttons:s===1?btn('x:cover',keyLabel('E','盖蓝色无菌布'),'primary'):btn('x:submit',keyLabel('E','提交'),'primary')))
 }
}
