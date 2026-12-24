// The marked drawing is the datum. Parking, docking and side approach use distinct transforms.
const suite=group(filmRoom);suite.name='控制台、视频车与麻醉单元'
const bedCenter=V(-.063,0,.272)
const layout={park:[-1.876,0,.074,PI/2],prostate:[-.063,0,-.198,0],renal:[-.543,0,.272,PI/2],prep:[-1.756,0,-.14,PI/2]}
function locate(o,p){o.position.set(p[0],p[1],p[2]);o.rotation.y=p[3]||0}
locate(film.root,layout.park)
const vt=group(suite,-2.04,0,2.56);vt.name='视觉车 / 三维成像系统';vt.rotation.y=Math.atan2(bedCenter.x-vt.position.x,bedCenter.z-vt.position.z)
empty22.name='自制五路接口影像车';vt.add(empty22);barrier(vt,.765,.79)
const cc=component(suite,'dvConsole','医师控制台',-4.47,0,2.91);cc.rotation.y=1.15
const stool=component(suite,'orStool','医师座椅',-3.63,0,3.147)
barrier(cc,1.06,.85);barrier(stool,.44,.44)
const anesthesia=model(suite,'C12',.84,0,3.73,PI-.185,.91)
anesthesia.name='麻醉工作站';barrier(anesthesia,1.27,.612)
const gasRail=model(suite,'X12',.72,1.0,orSpace.z-.279,PI,.895)
// The working cart and both parked carts share the original polished steel frame.
function steelTrolley(parent,x,z){
 const cart=model(parent,'BedCart',x,0,z,0,.973)
 // The polished sheet and the steel tray share a plane.
 cart.traverse(o=>{
  if(o.isMesh&&/铬钢/.test(o.material.name)){
   o.material=o.material.clone()
   Object.assign(o.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  }
 })
 return cart
}
for(const x of [2.83,3.92]){
 const a=steelTrolley(suite,x,-orSpace.z+.42);a.name='不锈钢推车'
 // B12 now contains only the original supplies, fitted to the two steel trays.
 model(a,'B12').name='车上用品'
 barrier(a,1.024,.544)
}
const steelBank=group(filmRoom,orSpace.x-.325,0,-.47);steelBank.rotation.y=-PI/2
const sideTable=model(suite,'B11',orSpace.x-.46,0,1.75,-PI/2);barrier(sideTable,.78,.431)
const binGroup=group(suite)
for(const x of [2.484,3.35]){const g=model(binGroup,'D12',x,0,orSpace.z-.35,PI);barrier(g,.431,.45);contact(g,0,.003,0,.78,.68,.63)}
fixedSign(binGroup,2.89,1.155,orSpace.z-.035,'',.65,.13).parent.visible=true
const binLabel=binGroup.children.slice(-2);binLabel.forEach(x=>x.visible=false)
const orSign=group(binGroup,2.91,1.12,orSpace.z-.068);orSign.rotation.y=PI;fixedSign(orSign,0,0,0,'污 物 回 收',.84,.152)
for(let [x,z,w,l] of [[-4.47,2.91,1.64,1.79],[-2.04,2.56,1.42,1.24],[-3.63,3.147,.89,.89],[.84,3.73,2.35,1.36],[steelBank.position.x,-.47,1.04,3.95],[3.375,-4.65,2.73,1.1]])contact(suite,x,.002,z,w,l,.69)
const underRobot=contact(film.root,0,.004,-1.295,1.6,1.98,.85)
contact(filmRoom,bedCenter.x,.002,bedCenter.z,1.34,1.88,.63)
const sterileAssist=group(suite,-.131,0,-1.686)
model(sterileAssist,'B11',.112,0,-.046,PI)
const patientTeam=group(filmRoom);patientTeam.name='床侧协作'
const surgeon=crew(patientTeam,'Doctor',-.915,.964,2.05,.46)
const assistant=crew(patientTeam,'Nurse',-.946,-.39,1.17,.96)
const instructor=crew(supplyRoom,'Nurse',1.19,-1.36,-1.29,.136)
instructor.name='带教护士 · 物品读签'
barrier(instructor,.524,.495)
const coachZone=zone(instructor,'带教护士',.462,1.52,.38,0,.86,.053)
const poleStools=[-3.36,-2.48,4.15].map(z=>component(suite,'orStool','升降椅',-orSpace.x+.42,0,z))
const surgeryLens=flat(new T.Color(7.1,8.5,9.6))
for(const [j,dist] of [[-1,1.393],[1,1.29]]){
 const armature=group(suite,0,0,.51)
 const lt=group(armature,j*dist,2.42,.12);lt.name='手术无影灯'
 const y=j<0?3.04:2.963
 cap(armature,2.9,.20,.081,brushed)
 cap(armature,y-.026,.053,.109,dvWhite)
 box(armature,dist,.061,.086,j*dist*.5,y,.06,dvWhite,.024).rotation.y=-j*.086
 cap(armature,2.489,y-2.471,.029,brushed,.029,j*dist,.12)
 cap(armature,y-.046,.093,.061,dvWhite,.061,j*dist,.12)
 lt.rotation.z=-j*.40;lt.rotation.x=-.23
 cap(lt,0,.081,.304,dvWhite,.22);cap(lt,-.025,.03,.287,dvDark);ring21(lt,-.025,.29,.012,chrome)
 for(let a=1;a<=3;a++)for(let i=0;i<a*8;i++){
  let k=i*PI/4/a,x=a*.079*Math.cos(k),z=a*.079*Math.sin(k)
  axial(lt,V(x,-.031,z),V(x,-.023,z),.03,inox,.032,16)
  axial(lt,V(x,-.034,z),V(x,-.031,z),.023,surgeryLens,.025,18)
 }
 cap(lt,-.158,.16,.021,chrome);cap(lt,-.168,.024,.027,dvWhite)
 for(let s of [-1,1])pipe(lt,[V(.253*s,.033,-.071),V(.334*s,.031,-.127),V(.352*s,.028,0),V(.334*s,.031,.127),V(.253*s,.033,.071)],.011,dvWhite)
}
const wallSupply=group(supplyRoom);wallSupply.name='两侧储物区'
const spareSteel=steel22.clone()
add(wallSupply,spareSteel,-1.12,0,3.36);spareSteel.rotation.y=PI;barrier(spareSteel,.97,.55)
const labelsWall=group(wallSupply,3.521,0,.71);labelsWall.rotation.y=-PI/2
fixedSign(labelsWall,0,2.499,0,'器 械 识 别 区',1.25,.175)
fixedSign(supplyRoom,0,2.515,-3.60,'物 品 领 取 区',1.342,.18)
const cushionStand=group(filmRoom,-3.08,0,-orSpace.z+.38);cushionStand.name='体位用品 · 不锈钢器械柜'
fixedSign(filmRoom,-3.08,2.372,-orSpace.z+.035,'体 位 用 品 柜',1.31,.168)
const coverTable=steelTable(filmRoom,-1.67,-1.78,1.14,.752,.959)
coverTable.name='无菌套准备台'
const bedCart=steelTrolley(filmRoom,-1.075,-2.776);bedCart.name='体位用品推车'
const coveredTable=group(coverTable,0,.965,0)
const monitorDoc=group(suite,3.375,0,-orSpace.z+.06)
fixedSign(monitorDoc,0,1.426,0,'不 锈 钢 推 车',.89,.124)
const endoscopes=group(suite);endoscopes.visible=false
const reflector=flat(0xe8f2ee)
function frameWindow(p,x,y,z){const f=group(p,x,y,z);box(f,.827,.448,.025,0,0,0,brushed,.012);box(f,.81,.423,.026,0,0,.011,mat(0x27383f,.19,.08),.009);return f}
const theatreClock=frameWindow(filmRoom,1.746,2.146,-orSpace.z+.04)
const clockSurface=printed(theatreClock,.753,.379,0,0,.026,(g,w,h)=>{
 g.fillStyle='#12282d';g.fillRect(0,0,w,h);lettersAt(g,'OR    01',w*.1,h*.21,49,'#9fd3cc','left')
 lettersAt(g,'22.0 °C',w*.898,h*.21,45,'#caedee','right');lettersAt(g,'08 : 30',w*.5,h*.6,125,'#a3eee0');g.fillStyle='#4e888b';g.fillRect(66,h*.85,w-132,3)
})
// Merge stationary components per material, leaving all moving parts and interactive regions untouched.
const {mergeGeometries}=await import(util22)
function batchSolid(parent){
 parent.updateWorldMatrix(true,true)
 const bins=new Map(),inv=parent.matrixWorld.clone().invert()
 parent.traverse(o=>{if(!o.isMesh||o.userData.ink||!o.visible||Array.isArray(o.material)||o.material.transparent||!o.material.visible)return
 let k=o.material.uuid+' '+o.castShadow+' '+o.receiveShadow+' '+!!o.geometry.index+' '+Object.keys(o.geometry.attributes).sort().join('/')
 if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o)})
 for(let meshes of bins.values())if(meshes.length>=3){
  const src=meshes.map(m=>m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld)))
  let geo=mergeGeometries(src,false);if(!geo)continue
  let o=add(parent,new T.Mesh(geo,meshes[0].material));o.name=parent.name+' · 固定件';o.castShadow=meshes[0].castShadow;o.receiveShadow=meshes[0].receiveShadow
  for(let m of meshes)m.removeFromParent()
  for(let g of src)g.dispose()
 }
}
batchSolid(supplyRoom.children[0]);batchSolid(filmRoom.children[0])
for(let lt of suite.children.filter(c=>c.children.some(o=>o.name==='手术无影灯'))){lt.traverse(o=>o.castShadow=false);batchSolid(lt)}

