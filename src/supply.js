// The two lists follow the current assessment sheets, including their different units and counts.
const storage=[null,null],cabNames=['机器人用物柜','手术用物柜']
let stock=null
function goodsFor(k){
 let rows=[]
 course[k].stock.forEach((items,c)=>items.forEach(([name,qty],j)=>{
  const columns=c?items.length/4:2
  rows.push({name,qty,cab:cabNames[c],cabId:c,slot:(Math.floor(j/columns)+1)+'-'+(j%columns+1+(c?2:0))})
 }))
 return rows
}
function additionalPack(name){
 const g=new T.Group(),wash=mat(0xeff4f3,.75),edge=mat(0xc4d9e1),labelTone=name.includes('紫')?0x75427e:name.includes('绿')?0x278868:0x206c85
 const shell=mat(0xdceef0,.25,.23);shell.transparent=true;shell.opacity=.19;shell.depthWrite=false
 const sheet=mat(0xf9f9f6,.98,.02);sheet.bumpMap=maps.map016;sheet.bumpScale=.00025
 box(g,.221,.003,.136,0,.0016,0,edge,.001)
 box(g,.218,.002,.133,0,.003,0,wash,.001)
 if(/纱布|敷贴|棉球/.test(name)){
  if(name==='棉球')for(let j=0;j<3;j++)for(let i=0;i<5;i++)soft(g,(i-2)*.038,.022,(j-1)*.032,.018,.016,.017,sheet)
  else for(let j=0;j<(name.includes('小')?4:7);j++)box(g,.172,.004,.103,Math.sin(j)*.002,.006+j*.0045,-.004,sheet,.002)
 }else if(/倒刺线/.test(name)){
  const pack=mat(0x3f7d8b,.82)
  for(let j=0;j<3;j++)box(g,.158,.004,.089,j*.002,.007+.0045*j,0,j===1?pack:wash,.001)
  for(let i=0;i<4;i++){let q=ring21(g,.0185,.026+i*.0013,.00049,pack);q.position.x=.038;q.scale.x=1.34}
 }else if(/吸头|T管/.test(name)){
  const tube=mat(0xa1c7d8,.22)
  if(name.includes('吸头')){
   axial(g,V(-.091,.016,0),V(.053,.016,0),.0054,chrome,.005)
   axial(g,V(.053,.016,0),V(.095,.016,0),.011,mat(0x86a4ae),.008)
  }else{
   pipe(g,[V(-.084,.019,.016),V(-.07,.019,-.027),V(.018,.019,-.036),V(.055,.019,-.007),V(.071,.019,.029)],.005,tube)
   axial(g,V(.049,.019,.034),V(.092,.019,.024),.0053,tube)
  }
 }else if(name.includes('钳')){
  axial(g,V(-.082,.021,0),V(.038,.021,0),.0048,brushed)
  for(let j of [-1,1]){
   axial(g,V(-.075,.021,0),V(-.103,.021,.005*j),.0021,chrome)
   axial(g,V(.037,.021,0),V(.071,.021,.023*j),.004,chrome)
   let r=ring21(g,.021,.015,.003,mat(0x424f56));r.position.set(.078,.021,.023*j)
  }
  box(g,.026,.021,.031,.03,.019,0,mat(0x6b6d79),.005)
 }else{
  for(let j=0;j<2;j++){
   box(g,.174,.019,.033,0,.014,j*.047-.022,mat(labelTone),.005)
   for(let l=0;l<7;l++){box(g,.017,.014,.023,l*.0235-.071,.024,j*.047-.022,dvDark,.003)
   for(let s of [-1,1])box(g,.003,.003,.015,l*.0235-.071+s*.004,.032,j*.047-.022,chrome,.001).rotation.y=s*.35}
  }
 }
 box(g,.206,.04,.12,0,.024,0,shell,.012)
 const label=printed(g,.097,.046,-.05,.0448,.033,(c,w,h)=>{
  c.fillStyle='#f3f7f6';c.fillRect(0,0,w,h);c.fillStyle='#16657a';c.fillRect(0,0,14,h)
  lettersAt(c,name,36,h*.3,66,'#19576c','left',w-60)
  c.fillStyle='#213944';for(let j=0;j<61;j++)c.fillRect(36+j*6,h*.56,1+j%4,h*.29)
  lettersAt(c,'STERILE',w-25,h*.7,31,'#355767','right')
 },540);label.rotation.x=-PI/2
 g.userData.size=[.221,.046,.136];return g
}
function stockFor(k){
 if(storage[k]){storage.forEach((v,i)=>{if(v)v.root.visible=i===k});stock=storage[k];return stock}
 const goods=goodsFor(k),old=k?[19,20,16,13,15,17,14,2,11,31,9,-1,29,3,10,4,8,18,34,26,33,-1,-1,-1,27,-1,-1,-1,1,-1,-1,-1,37,-1,18]:[19,20,16,13,15,17,14,30,0,10,1,11,2,12,3,26,4,27,5,28,6,21,7,22,8,23,9,24,25,29,18,31]
 const packs=goods.map((a,i)=>old[i]<0?additionalPack(a.name):readyPacks[old[i]].clone())
 const order=[[],[]];goods.forEach((a,i)=>order[a.cabId].push(i));if(k)order[0].push(null)
 const t=window.buildStock(goods.map(a=>a.name),goods.map(a=>({cab:a.cabId,rc:a.slot})),order,packs,cabNames)
 const root=group(supplyRoom);t.root=root;root.name=course[k].name+' · 货架'
 add(root,t.rack,0,0,-3.306);add(root,t.cart,0,0,-.794)
 t.load=group(t.cart);t.hitSlots=t.targets.map((obj,i)=>zone(obj,goods[i].name,.538,.378,.483,0,.105,.013))
 // A shallow face prevents an oblique controller ray from cutting through a neighbouring shelf first.
 t.xrSlots=t.targets.map((obj,i)=>zone(obj,goods[i].name,.538,.37,.085,0,.105,.157))
 const reader=model(t.cart,'Reader',-.461,.901,-.235);t.reader=reader
 t.readFace=printed(reader,.267,.14,0,.332,.047,()=>{},826)
 t.rearReader=add(reader,t.readFace.clone(),0,.332,-.052);t.rearReader.rotation.y=PI
 box(reader,.278,.155,.019,0,.33,-.042,dvDark,.008)
 t.samples=t.targets.map(a=>a.children.find(q=>q.userData.size))
 t.light=box(reader,.105,.005,.004,0,.244,.048,mat(0x39545c),.002)
 t.readerHit=zone(reader,'推车读签器',.341,.427,.176,0,.21,0)
 t.cartHit=zone(t.cart,'推车台面',1.267,.157,.65,.01,.937,0)
 const board=group(t.cart,.43,.9,-.277);board.rotation.x=-.29
 box(board,.222,.268,.018,0,.15,0,brushed,.014)
 box(board,.204,.255,.008,0,.15,.011,0xf3f6f1,.004)
 t.boardFace=printed(board,.189,.24,0,.15,.018,(g,w,h)=>{
  g.fillStyle='#fafcfc';g.fillRect(0,0,w,h);g.fillStyle='#096969';g.fillRect(0,44,w,147);lettersAt(g,'任务清单',w/2,116,84)
  lettersAt(g,course[k].name,w*.5,256,57,'#1d4b59')
 })
 const backPage=add(board,t.boardFace.clone(),0,.15,-.013);backPage.rotation.y=PI
 t.boardHit=zone(board,'任务清单',.243,.278,.047,0,.15,.014)
 box(board,.09,.025,.022,0,.276,.017,dvDark,.006)
 if(!storage.some(Boolean)){
  add(wallSupply,t.cabinet,-3.256,0,1.588);t.cabinet.rotation.y=PI/2
  const mate=t.cabinet.clone();add(wallSupply,mate,3.25,0,-1.423);mate.rotation.y=-PI/2
  cabinetPacks.forEach((pack,idx)=>t.makeCabinet(course[idx].pose.length,pack))
  add(steelBank,t.cabinet.clone(),0,0,0).rotation.y=0;barrier(steelBank,2.7,.57)
  const west=steel22.clone();add(wallSupply,west,3.234,0,1.47);west.rotation.y=-PI/2
  barrier(t.cabinet,2.692,.54);barrier(mate,2.69,.54)
 }
 barrier(t.cart,1.35,.71);barrier(t.rack,k?4.99:4.478,.53)
 contact(root,0,.003,-3.183,k?6:5.5,1.35,.68);contact(root,0,.002,-.794,2.077,1.235,.55)
 storage[k]=t;configureDetail(root);return stockFor(k)
}
function updateReader(){
 const i=S.held,status=i<0?'待机':S.read?'已读签':'等待读签'
 stock.light.material.color.set(i<0?0x6599a5:S.read?0x17f7bd:0xffb658)
 updatePrint(stock.readFace,(g,w,h)=>{
  g.fillStyle='#0d2834';g.fillRect(0,0,w,h);g.fillStyle=S.read?'#0c7e68':'#194453';g.fillRect(0,0,w,102)
  lettersAt(g,'物品读签',37,54,54,'white','left')
  lettersAt(g,status,w-35,54,44,S.read?'#92ffdb':'#bcdee3','right')
  if(i<0){
   for(let j=0;j<74;j++){g.fillStyle='#d6e9eb';g.fillRect(131+j*7.6,144,1+j%5,117)}
   lettersAt(g,'请将包装标签对准此处',w*.5,346,47,'#9ce2df')
  }else{
   lettersAt(g,S.goods[i].name,w*.5,198,63,'white','center',w-77)
   lettersAt(g,'本批  '+S.batch+'  件',w*.5,317,64,S.read?'#60f4c7':'#ffd395')
   g.fillStyle=S.read?'#32e8b6':'#f5b350';g.fillRect(42,h-35,w-84,6)
  }
 })
}
const sumArray=a=>a.reduce((s,v)=>s+v,0)
function stockGrade(b){
 const n=b.goods.length
 let type=0,qty=0,miss=0,extra=0,unread=0
 b.goods.forEach(({qty:q},i)=>{
  const delta=b.cart[i]-q,r=b.scanned[i]
  if(r>0)type++
  if(delta===0&&r===q)qty++
  if(delta<0)miss-=delta;else extra+=delta
  unread+=b.cart[i]-r
 })
 return {type,qty,miss,extra,unread,score:(type+qty)*10/n}
}
function updateBoard(){
 const need=S.goods.reduce((a,g)=>a+g.qty,0),put=sumArray(S.cart),read=sumArray(S.scanned)
 updatePrint(stock.boardFace,(g,w,h)=>{
  g.fillStyle='#f4f6f4';g.fillRect(0,0,w,h);g.fillStyle='#096969';g.fillRect(0,44,w,147);lettersAt(g,'任务清单',w/2,116,84)
  lettersAt(g,C.name,w*.5,250,54,'#1d4b59')
  const gap=stockGrade(S)
  ;[['目标',need],['已放',put],['已读签',read],['缺少',gap.miss],['多放',gap.extra]].forEach(([t,n],i)=>{
   const y=350+i*114;g.fillStyle='#d3dddf';g.fillRect(40,y+52,w-80,3)
   lettersAt(g,t,52,y,58,'#35525d','left');lettersAt(g,n+' 件',w-52,y,62,i>2&&n?'#a3541a':'#0b5f5c','right')
  })
 })
}
function drawCart(){
 const t=stock;updateReader();updateBoard()
 t.samples.forEach((sample,i)=>{if(sample)sample.visible=i!==S.held})
 t.load.clear()
 S.cart.forEach((q,i)=>{
  if(!q){delete S.spot[i];return}
  const j=cartSpot(i)
  const {x,y,z}=loadSlot(j)
  let o=group(t.load,x,y,z);o.rotation.y=S.face[i]||0;let m=t.makeItem(i),[w,h,d]=m.userData.size
  let scale=Math.min(.174/w,.143/d,.064/h,1)
  for(let r=0;r<Math.min(q,4);r++){
   let pack=add(o,m.clone(),.0005*r,r*(h*scale+.002),0);pack.scale.setScalar(scale)
  }
  const badge=sign(o,.042,.022,.054,Math.min(q,4)*(h*scale+.002)+.001,.028,'×'+q,S.scanned[i]===q?'#0b675f':'#945121',194)
  badge.rotation.x=-PI/2
  contact(o,0,.0005,0,.213,.165,.52)
 })
}
function batchControl(){
 return '<div class="count">'+btn('x:minus','−','minor','aria-label="减少一件"')+'<b>'+S.batch+'</b>'+btn('x:plus','+','minor','aria-label="增加一件"')+'</div>'
}
function stockCamera(){faceNext()}
// A package keeps the place where it was put. The middle of the deck fills first.
function cartSpot(i){
 if(S.spot[i]===undefined){let j=0;const used=Object.values(S.spot);while(used.includes(j))j++;S.spot[i]=j}
 return S.spot[i]
}
function loadSlot(j){
 return V(([2,3,1,4,0,5][j%6]-2.5)*.185,j>=18?.281:.905,(Math.floor(j/6)%3-1)*.152+(j>=18?0:.1))
}
function briefStock(){
 const cars=sumArray(S.cart),kinds=S.cart.filter(Boolean).length
 return '<span class="statusline">推车 <strong>'+kinds+'</strong> / '+S.goods.length+' 种　<strong>'+cars+'</strong> / '+S.goods.reduce((a,g)=>a+g.qty,0)+' 件</span>'
}
function stockList(review=false,full=review){
 const rows=c=>S.goods.map((a,i)=>{
  if(a.cabId!==c||!full&&!S.cart[i])return ''
  const q=S.cart[i],read=S.scanned[i],d=q-a.qty
  const gap=d<0?'<b class="amber">少 '+-d+'</b>':d>0?'<b class="amber">多 '+d+'</b>':read<q?'<b class="amber">漏读 '+(q-read)+'</b>':'<b class="fit">齐</b>'
  return '<div class="stockrow '+(d||read!==q?q||review?'need':'':'ok')+'">'+(review?'<span class="slot">'+a.slot+'</span><span class="name">'+a.name+'</span>':btn('locate:slot:'+i,'<small>'+a.slot+'</small> '+a.name,'stockname'))+'<span class="qty">'+a.qty+'</span><span class="qty">'+q+'</span><span class="qty'+(read<q?' amber':'')+'">'+read+'</span><span class="qty gap">'+gap+'</span>'+(review?'':'<span class="act">'+(q?btn('returnCart:'+i,'退回','linkbtn','aria-label="退回 '+a.name+'"'):'')+'</span>')+'</div>'
 }).join('')
 const head=c=>{
  let need=0,put=0;S.goods.forEach((a,i)=>{if(a.cabId===c){need+=a.qty;put+=S.cart[i]}})
  return '<summary><b>'+cabNames[c]+'</b><small>'+put+' / '+need+' 件</small></summary><div class="stockrow head"><span class="name">货位 · 名称</span><span class="qty">目标</span><span class="qty">已放</span><span class="qty">已读</span><span class="qty gap">差额</span>'+(review?'':'<span class="act"></span>')+'</div>'
 }
 if(!full&&!S.cart.some(Boolean))return '<div class="emptyGoods">推车上暂无物品</div>'
 return '<div class="stockcols">'+cabNames.map((name,c)=>'<details open>'+head(c)+rows(c)+'</details>').join('')+'</div>'
}
const supplyStage={
 init(){S.goods=goodsFor(op);S.cart=S.goods.map(()=>0);S.scanned=[...S.cart];S.face=[];S.spot={};S.batch=1;S.read=false;S.view='all';S.focus=-1},
 prompt(){
  if(S.held>=0){
   const near=S.read?distanceTo(nearCart())<=.952:distanceTo(world(stock.reader))<=1.13
   return S.read?(near?'把物品放到推车台面':'已读签，走到推车旁放下'):near?'核对数量，把标签对准读签器':'带物品走到推车左侧读签'
  }
  return S.view==='cart'?'核对车上物品和数量':'走近货柜，指向物品'+(isXR()?'扣扳机':'按 E ')+'拿取'
 },
 voice(){return !S.events.length&&S.held<0?'今天的术式是达芬奇机器人辅助下'+C.name+'。请选择手术所需用品。':this.prompt()},
 show(reframe){
  const t=stock
  drawCart();hideHeld()
  if(S.held<0){
   hit(coachZone,'list','带教护士 · 查看任务清单');hit(t.boardHit,'list','展开任务清单',{priority:.15})
   const slots=isXR()?t.xrSlots:t.hitSlots
   slots.forEach((o,i)=>hit(o,'x:pick:'+i,S.goods[i].slot+'　'+S.goods[i].name))
   if(S.view==='focus'&&S.focus>=0)pin(()=>world(t.targets[S.focus],0,.244,.22),'拿取 '+S.goods[S.focus].name,'x:pick:'+S.focus,'active')
   hit(t.cartHit,'x:check','核对已放物品')
  }else{
   const pp=t.makeItem(S.held);carryItem(pp,.139)
   if(!S.read)hit(t.readerHit,'x:scan','读签 '+S.goods[S.held].name,{priority:.2})
   hit(t.cartHit,'x:place',S.read?'放入推车':'未读签，直接放入')
   if(!S.read)pin(()=>world(t.reader,0,.477,0),'读签','x:scan','active')
   else pin(()=>world(t.cart,.169,.993,.119),'放入推车','x:place','active')
  }
  if(reframe)stockCamera()
 },
 action(v,i){
  if(v==='slot'){if(S.held>=0){renderUI();say('先将手中物品放入或退回');return}S.focus=i;S.view='focus';refresh(true,false);return}
  if(v==='ret'){
   if(!S.cart[i])return
   let q=S.cart[i];S.cart[i]=S.scanned[i]=0
   addEvent('退回 '+S.goods[i].name,0,'整批退回 '+q+' 件')
   drawCart();renderUI();invalidate();say(S.goods[i].name+' × '+q+' 已退回 '+S.goods[i].slot);return
  }
  if(v==='pick'){
   if(S.held>=0||!S.goods[i]||!reachShelf(i))return
   yieldWay(instructor)
   flight=null
   S.lastView=['surg','robot'].includes(S.view)?S.view:'all'
   S.held=i;S.read=false;S.batch=1;S.view='cart'
   const from=stock.samples[i];from.updateWorldMatrix(true,false);const at=from.matrixWorld.clone()
   refreshCarry();carryFrom(at);tone(640);say('已拿起 '+S.goods[i].name);return
  }
  if(v==='plus'||v==='minus'){
   const val=clamp(S.batch+(v==='plus'?1:-1),1,12)
   if(val!==S.batch){const again=S.read;S.batch=val;S.read=false;refresh(false,false);if(again)say('数量已改为 '+val+' 件，请重新读签',true)}
   return
  }
  if(v==='store'){
   if(S.held<0)return
   const idx=S.held,home=stock.samples[idx],name=S.goods[idx].name,close=distanceTo(home)<1.3
   const end=()=>{S.held=-1;S.view=S.lastView||'all';S.focus=-1;S.read=false;refresh(false,false);say(name+' 已放回 '+S.goods[idx].slot)}
   if(!close||isXR()){end();return}
   placeHeld(home.parent,stock.makeItem(idx),home.position,home.rotation.x,380,end,home.scale.x);return
  }
  if(v==='scan'&&S.held>=0){
   if(!canReach(stock.reader,1.13,'读签器'))return
   if(S.read){say('此批已读签，可放入推车');return}
   const dir=stock.cart.worldToLocal(standPoint()).z>-.235?1:-1
   // The package stays the way the player holds it and is slid under the reader head.
   const obj=tinyClone(stock.makeItem(S.held));obj.userData.keep=true
   placeHeld(stock.cart,obj,V(-.46,1.105,-.235+dir*.2),new T.Euler(.22,dir>0?0:PI,0,'YXZ'),445,()=>{
    S.read=true;tone(930)
    obj.updateWorldMatrix(true,false);const at=obj.matrixWorld.clone()
    refreshCarry(false);carryFrom(at,true);say(S.goods[S.held].name+' × '+S.batch+'　读签成功')
   },.76);return
  }
  if(v==='place'&&S.held>=0){
   if(!canReach(nearCart(),.952,'推车'))return
   const idx=S.held,q=S.batch,code=S.read,m=stock.makeItem(idx)
   const pos=loadSlot(cartSpot(idx)),[w,h,d]=m.userData.size
   const scale=Math.min(.174/w,.143/d,.064/h,1)
   const face=stock.cart.worldToLocal(standPoint()).z<0?PI:0
   placeHeld(stock.cart,m,pos,new T.Euler(0,face,0),402,()=>{
    S.face[idx]=face;S.cart[idx]+=q;if(code)S.scanned[idx]+=q
    addEvent(S.goods[idx].name+' × '+q,0,code?'读签后入车':'漏读签入车',code?'ok':'miss')
    S.held=-1;S.read=false;S.view=S.lastView||'all';S.focus=-1;S.step++
    tone(code?760:420);refreshCarry(false);say(S.goods[idx].name+' × '+q+(code?'　已放入推车':'　漏读签入车，可在清单中退回重读'),!code)
   },scale);return
  }
  if(v==='check'){screen='check';renderUI();return}
  if(v==='confirm'){this.grade();return}
  if(['robot','surg','cart','all','scaneye'].includes(v)){
   S.view=v==='scaneye'?'scan':v;refresh(true,false)
  }
 },
 grade(){
  S.held=-1;S.read=false;hideHeld()
  const r=stockGrade(S);S.grade=r
  setStageScore(0)
  addEvent('读签品种',r.type*10/S.goods.length,r.type+' 种')
  addEvent('数量吻合',r.qty*10/S.goods.length,r.qty+' 种')
  const report='缺少 '+r.miss+' 件　多放 '+r.extra+' 件　漏读 '+r.unread+' 件'
  finishStage(report)
 },
 skip(){this.grade()},
 ui(){
  const tasks=btn('list',ico('list')+'任务清单','minor')
  if(S.held>=0)return '<div class="heldTasks">'+tasks+'</div>'+dockBar('<div class="focusname"><small>目标 '+S.goods[S.held].qty+' 件　已放 '+S.cart[S.held]+' 件</small><b>'+S.goods[S.held].name+'</b></div>'+batchControl()+btn('x:store',keyLabel('F','放回'))+(S.read?btn('x:place',keyLabel('E','放入推车'),'primary'):btn('x:scan',keyLabel('E','读签'),'primary')+btn('x:place','漏读放入','muted')))
  return '<div class="reviewGoods">'+briefStock()+tasks+btn('x:check','核对物品','primary')+'</div>'
 }
}
