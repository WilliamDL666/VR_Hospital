// The marked drawing is the datum. Parking, docking and side approach use distinct transforms.
const suite=group(filmRoom);suite.name='控制台、视频车与麻醉单元'
const bedCenter=V(-.063,0,.272)
const layout={park:[-1.876,0,.074,PI/2],prostate:[-.063,0,-.198,0],renal:[-.543,0,.272,PI/2],prep:[-1.756,0,-.14,PI/2]}
function locate(o,p){o.position.set(p[0],p[1],p[2]);o.rotation.y=p[3]||0}
locate(film.root,layout.park)
const vt=group(suite,-1.48,0,1.878);vt.name='视觉车 / 三维成像系统';vt.rotation.y=1.19
empty22.name='自制五路接口影像车';vt.add(empty22);barrier(vt,.765,.79)
const cc=component(suite,'dvConsole','医师控制台',-3.18,0,1.957);cc.rotation.y=1.15
const stool=component(suite,'orStool','医师座椅',-2.37,0,2.165)
barrier(cc,1.06,.85);barrier(stool,.44,.44)
const anesthesia=model(suite,'C12',.747,0,2.617,PI-.185,.91)
anesthesia.name='麻醉工作站';barrier(anesthesia,1.27,.612)
const gasRail=model(suite,'X12',.63,1.0,3.307,PI,.895)
for(const x of [2.43,3.24]){const a=model(suite,'B12',x,0,-3.185);a.name='不锈钢推车';barrier(a,.766,.531)}
const steelBank=group(filmRoom,3.667,0,-.20);steelBank.rotation.y=-PI/2
const sideTable=model(suite,'B11',3.61,0,1.66,-PI/2);barrier(sideTable,.78,.431)
const binGroup=group(suite)
for(const x of [2.184,2.924]){const g=model(binGroup,'D12',x,0,3.28,PI);barrier(g,.431,.45);contact(g,0,.003,0,.78,.68,.63)}
fixedSign(binGroup,2.55,1.155,3.551,'',.65,.13).parent.visible=true
const binLabel=binGroup.children.slice(-2);binLabel.forEach(x=>x.visible=false)
const orSign=group(binGroup,2.564,1.12,3.518);orSign.rotation.y=PI;fixedSign(orSign,0,0,0,'污 物 回 收',.84,.152)
for(let [x,z,w,l] of [[-3.18,1.957,1.64,1.79],[-1.48,1.878,1.42,1.24],[-2.37,2.16,.89,.89],[.747,2.617,2.35,1.36],[3.62,.06,1.04,3.95],[2.75,-3.176,2.5,1.1],[-3.187,.074,1.48,1.33]])contact(suite,x,.002,z,w,l,.69)
const underRobot=contact(film.root,0,.004,-1.295,1.6,1.98,.85)
const sterileAssist=group(suite,-.131,0,-1.686)
model(sterileAssist,'B11',.112,0,-.046,PI)
const patientTeam=group(filmRoom);patientTeam.name='床侧协作'
const surgeon=crew(patientTeam,'Doctor',-.915,.964,2.05,.46)
const assistant=crew(patientTeam,'Nurse',-.946,-.39,1.17,.96)
const instructor=crew(supplyRoom,'Nurse',1.19,-1.36,-1.29,.136)
instructor.name='带教护士 · 物品读签'
barrier(instructor,.524,.495)
const coachZone=zone(instructor,'带教护士',.462,1.52,.38,0,.86,.053)
const poleStools=[-2.46,-1.6,2.926].map(z=>component(suite,'orStool','升降椅',-3.56,0,z))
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
  axial(lt,V(x,-.034,z),V(x,-.031,z),.023,flat(0xf7feff),.025,18)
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
const cushionStand=group(filmRoom,-2.635,0,-3.23);cushionStand.name='体位垫放置柜'
fixedSign(filmRoom,-2.635,2.32,-3.551,'体 位 垫 放 置 柜',1.31,.168)
const coverTable=steelTable(filmRoom,-1.67,-1.78,1.14,.752,.959)
coverTable.name='无菌套准备台'
const bedCart=model(filmRoom,'BedCart',-1.075,0,-2.776,0,.973);bedCart.name='体位用品推车'
// Two steel finishes share the deck plane in this model. The polished sheet wins the depth test.
bedCart.traverse(o=>{if(o.isMesh&&/铬钢/.test(o.material.name)){o.material=o.material.clone();Object.assign(o.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})}})
const coveredTable=group(coverTable,0,.965,0)
const monitorDoc=group(suite,2.74,0,-3.526)
fixedSign(monitorDoc,0,1.426,0,'不 锈 钢 推 车',.89,.124)
const endoscopes=group(suite);endoscopes.visible=false
const reflector=flat(0xe8f2ee)
function frameWindow(p,x,y,z){const f=group(p,x,y,z);box(f,.827,.448,.025,0,0,0,brushed,.012);box(f,.81,.423,.026,0,0,.011,mat(0x27383f,.19,.08),.009);return f}
const theatreClock=frameWindow(filmRoom,1.554,2.146,-3.547)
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
for(let lt of suite.children.filter(c=>c.children.some(o=>o.name==='手术无影灯')))batchSolid(lt)

