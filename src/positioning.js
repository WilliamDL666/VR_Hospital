// This manikin remains fully covered in both cases. Each support has its own transform.
const poseKeys=[['P03','Neck','P02','P04','P01','C02','BedBoard'],['C01','C05','C02','C06','C03','C07','C04','C08','C09','C10','C11']]
const prepActions=[
 [
 ['将推车推至手术床旁',-1,'cart'],
 ['将患者摆成人字位',-1,'legs'],
 ['安装两侧挡手板',6,'board'],['将圆枕垫于头下',4,'pillow'],
 ['放好两侧肩部保护垫',3,'pad'],['将肩托固定在床边',2,'brace'],
 ['将保暖围脖盖在颈部',1,'scarf'],['安装两侧腿部保暖约束带',0,'belt'],['放置腿部保护垫',5,'leg']
 ],[
 ['将推车推至手术床旁',-1,'cart'],['保护隐私，完成衣裤更换',-1,'change'],['盖上保暖被',10,'quilt'],
 ['安装托手板',7,'support'],['在托手板上放好棉垫',3,'cotton'],
 ['与麻醉师、医生配合摆成 60° 侧卧位',-1,'turn'],['将头圈放置在头下',5,'pillow'],
 ['将健侧手臂固定于托手板',-1,'forearm'],['将腿部体位垫放在上腿位置',2,'leg'],
 ['将环形保护圈放在脚踝两侧',4,'ankles'],['将小被子放在下腿处',10,'lower'],
 ['将沙袋放在腹侧',9,'sand'],['将背部体位垫移到背侧',0,'backpad'],['安装两个腰托固定器',1,'stops'],
 ['放置两个腰托',6,'lumbar'],['用约束带固定大腿',8,'belt']
 ]
]
function woven(tone,scale=.00022){
 const m=mat(tone,.91,.015);m.map=fabric21;m.bumpMap=maps.map016;m.bumpScale=scale;m.side=T.DoubleSide;return m
}
const linen= woven(0x9bc7cf),surgicalBlue=woven(0x508899),sheetWhite=woven(0xe1eeeb),cape=woven(0x66a1ad)
function bagMesh(parent,segments,m,gather=1,name='织物'){
 const points=[],faces=[],uv=[],n=52
 for(let k=0;k<segments.length-1;k++){
  let [z,x,y,r,h]=segments[k],b=segments[k+1]
  const steps=6
  for(let j=0;j<steps+(k===segments.length-2?1:0);j++){
   const a=j/steps,d=sm(a),pos=mix(z,b[0],a),xc=mix(x,b[1],a),yc=mix(y,b[2],a),w=mix(r,b[3],d),v=mix(h,b[4],d)
   for(let u=0;u<=n;u++){
    const i=points.length/3,theta=u/n*tau
    const crease=.0041*gather*(Math.cos(theta*9+pos*19)+.52*Math.sin(theta*16+pos*29)+.22*Math.sin(37*theta-94*pos))
    points.push(xc+(w+crease)*Math.cos(theta),yc+(v+crease*.87)*Math.sin(theta),pos)
    uv.push(u/n,(k+a)/(segments.length-1))
    if(k+j>0&&u>0){let l=i-n-1;faces.push(l-1,l,i,i,l-1+n+1,l-1)}
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals()
 const obj=add(parent,new T.Mesh(g,m));obj.castShadow=obj.receiveShadow=true;obj.name=name;return obj
}
const bodyRoot=group(bedside,bedCenter.x,.863,bedCenter.z),torso=group(bodyRoot,0,.118,0)
// The FBX is a single, dressed A-pose scan. Bind it to the existing six
// positioning controls in mattress space. The scoring volumes stay independent.
const bodyHead=group(torso,0,0,.675)
const pulseArm=[-1,1].map(s=>group(torso,s*.217,.008,.54))
const legPair=[-1,1].map(s=>group(bodyRoot,.094*s,.122,-.116))
const sourcePatient=stockModels.CaseBody.getObjectByProperty('isMesh',true)
function bindPatient(){
 const g=sourcePatient.geometry.clone(),position=g.attributes.position
 const src=sourcePatient.geometry.attributes.position,originalNormals=sourcePatient.geometry.attributes.normal
 const material=sourcePatient.material.clone()
 material.roughness=.81;material.metalness=0
 const mask=new Float32Array(src.count)
 const joints=[torso,bodyHead,...pulseArm,...legPair]
 const weights=new Float32Array(src.count),bone=new Uint8Array(src.count)
 const up=T.MathUtils.smoothstep
 for(let i=0;i<src.count;i++){
  const x=-src.getX(i),a=Math.abs(x),s=x<0?-1:1,y=src.getY(i),z=src.getZ(i)
  // Fit sleeve axes to the bed before binding. Taper rather than squash the
  // deltoid and underarm. Keep UVs continuous through shoulder and hip flexion.
  const l=.864*(a-.119)-.504*(y-.906)
  const r=.504*(a-.119)+.864*(y-.906)
  const sleeve=up(a,.105,.174)*up(y,.65,.716)*up(l,-.054,.048)
  const head=up(y,.954,1.026),leg=(1-up(y,.461,.582))*up(a,0,.018)
  let px=mix(x*1.492,s*(.229+.055*l+1.21*r),sleeve)
  let py=Math.max(.006,.125+z*1.436+.027*head-sleeve*(.029+.152*up(a,.222,.50)))
  let pz=mix(y*1.568-.938,.496-l*1.52,sleeve)
  position.setXYZ(i,px,py,pz)
  if(sleeve){bone[i]=s<0?2:3;weights[i]=sleeve*up(l,-.045,.08)}
  else if(head){bone[i]=1;weights[i]=head}
  else if(leg){bone[i]=s<0?4:5;weights[i]=leg}
  mask[i]=(1-up(y,.937,1.001))*up(y,.026,.067)*(1-up(a,.329,.368))
 }
 g.computeBoundingSphere()
 const fitted=position.array.slice(),normals=g.attributes.normal
 // Average normals across the FBX's duplicated UV seams at the fitted pose.
 const restN=new Float32Array(src.count*3),vec=V()
 for(let i=0;i<src.count;i++){
  const s=src.getX(i)>0?-1:1,arm=bone[i]===2||bone[i]===3
  vec.set(-originalNormals.getX(i),originalNormals.getZ(i),originalNormals.getY(i))
  if(arm)vec.applyAxisAngle(V(0,1,0),s*1.042*weights[i])
  vec.toArray(restN,i*3)
 }
 const mesh=add(bodyRoot,new T.Mesh(g,material));mesh.name='患者 · 病号服'
 mesh.castShadow=mesh.receiveShadow=true
 bodyRoot.updateWorldMatrix(true,true)
 const inv=new T.Matrix4().copy(bodyRoot.matrixWorld).invert()
 const bind=joints.map(b=>new T.Matrix4().multiplyMatrices(inv,b.matrixWorld).invert())
 const mats=joints.map(()=>new T.Matrix4()),rots=joints.map(()=>new T.Matrix3())
 const v=V(),other=V()
 let cache=''
 function update(){
  bodyRoot.updateWorldMatrix(true,true)
  inv.copy(bodyRoot.matrixWorld).invert()
  joints.forEach((b,j)=>{
   mats[j].multiplyMatrices(inv,b.matrixWorld).multiply(bind[j])
   rots[j].setFromMatrix4(mats[j])
  })
  const stamp=mats.map(m=>m.elements.join()).join()
  if(stamp===cache)return
  cache=stamp
  for(let i=0;i<src.count;i++){
   const j=bone[i],w=weights[i]
   v.fromArray(fitted,i*3)
   if(j)other.copy(v).applyMatrix4(mats[j])
   v.applyMatrix4(mats[0])
   if(j)v.lerp(other,w)
   position.setXYZ(i,v.x,v.y,v.z)
   v.fromArray(restN,i*3)
   if(j)other.copy(v).applyMatrix3(rots[j])
   v.applyMatrix3(rots[0])
   if(j)v.lerp(other,w).normalize()
   normals.setXYZ(i,v.x,v.y,v.z)
  }
  position.needsUpdate=normals.needsUpdate=true;g.computeBoundingSphere()
 }
 update()
 const still=g.clone()
 const dressed=material.clone();dressed.vertexColors=true
 const colors=new Float32Array(src.count*3)
 for(let i=0;i<src.count;i++){
  const w=mask[i]
  colors[3*i]=1-.68*w;colors[3*i+1]=1-.34*w;colors[3*i+2]=1-.23*w
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 return {mesh,still,material,dressed,update}
}
const patientRig=bindPatient(),manikin=patientRig.mesh
const maskP=group(bodyHead,0,.126,.034)
const maskGlass=mat(0xb3dee1,.25,.13);maskGlass.transparent=true;maskGlass.opacity=.55
soft(maskP,0,.021,0,.056,.038,.061,maskGlass)
axial(maskP,V(0,.043,0),V(0,.08,.027),.018,mat(0x84b9b5),.014)
pipe(maskP,[V(0,.07,.023),V(.046,.093,.104),V(.207,.033,.217),V(.26,-.101,.344)],.012,mat(0xd1ece6,.44))
// Share the rest pose in non-positioning scenes. Under the drape only draw
// the head and feet, keeping the assessed window and all ports intact.
const bedPatient=group(filmRoom,bedCenter.x,.863,bedCenter.z)
const drapeEnds=group(procedureBed,0,.863,.45)
function fixedPatient(parent,covered){
 const g=covered?patientRig.still.clone():patientRig.still
 if(covered){
  const src=g.index.array,idx=[],v=g.attributes.position
  for(let i=0;i<v.count;i++){
   const h=v.getZ(i)
   // Tuck the shirt under the fenestrated sheet and the head into the pad.
   if(h>.28){
    const tuck=1-T.MathUtils.smoothstep(h,.526,.666)
    v.setY(i,Math.min(v.getY(i),mix(.36,.112,tuck)))
   }
  }
  for(let i=0;i<src.length;i+=3){
   const z=v.getZ(src[i])
   if(z>.491||z<-.675)idx.push(src[i],src[i+1],src[i+2])
  }
  g.setIndex(idx)
 }
 const m=add(parent,new T.Mesh(g,patientRig.material))
 m.name=covered?'患者 · 铺巾后':'患者 · 平卧'
 m.castShadow=m.receiveShadow=true
 add(parent,maskP.clone(),0,.244,.709)
 box(parent,.352,.057,.346,0,.024,.798,linen,.026)
}
fixedPatient(bedPatient,false);fixedPatient(drapeEnds,true)
for(const [x,z,w,d] of [[0,.27,.685,1.21],[0,-.524,.43,.97]])contact(bedPatient,x,.003,z,w,d,.59)
box(drapeEnds,.384,.05,.082,0,.041,-.834,linen,.018)

const thermalLayer=group(bodyRoot),sheetCols=57,sheetRows=73
const sheetGrid=new T.PlaneGeometry(1,1,sheetCols-1,sheetRows-1),quiltMat=woven(0xd1e4e6,.00034)
quiltMat.vertexColors=true
const quiltCover=add(thermalLayer,new T.Mesh(sheetGrid,quiltMat))
quiltCover.castShadow=quiltCover.receiveShadow=true;quiltCover.name='保暖被 · 跟随肩背'
const sheetH=new Float32Array(sheetCols*sheetRows),sheetTmp=sheetH.slice(),sheetV=V()
const trimField=new T.BufferAttribute(new Float32Array(sheetH.length*3),3)
sheetGrid.setAttribute('color',trimField)
let lastDrape=null
function contourQuilt(turn,arm){
 const key=turn+':'+arm
 if(lastDrape===key)return
 lastDrape=key
 const cols=sheetCols,rows=sheetRows,n=cols-1,m=rows-1
 const left=-.342-.019*turn,right=.342-.082*turn,width=right-left,top=.619,len=.91
 sheetH.fill(.016)
 bodyRoot.updateWorldMatrix(true,true)
 const inv=bodyRoot.matrixWorld.clone().invert()
 for(const group of [manikin,...pulseArm,...legPair])group.traverse(o=>{
  if(!o.isMesh)return
  const a=o.geometry.attributes.position,mtx=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)
  for(let i=0;i<a.count;i++){
   const v=sheetV.fromBufferAttribute(a,i).applyMatrix4(mtx)
   if(v.y<.02||v.x<left-.016||v.x>right+.016||v.z<top-len-.05||v.z>top+.016)continue
   const x=Math.round(n*(v.x-left)/width),y=Math.round(m*(top-v.z)/len)
   for(let r=Math.max(0,y-3);r<=Math.min(m,y+3);r++)
    for(let c=Math.max(0,x-2);c<=Math.min(n,x+2);c++){
     const id=r*cols+c,h=v.y+.022-.0022*((c-x)**2+(r-y)**2*.6)
     if(h>sheetH[id])sheetH[id]=h
    }
  }
 })
 for(let it=0;it<6;it++){
  for(let i=0;i<sheetH.length;i++){
   const x=i%cols
   sheetTmp[i]=sheetH[i]*.32+.17*(sheetH[x===0?i:i-1]+sheetH[x===n?i:i+1]+sheetH[i<cols?i:i-cols]+sheetH[i>=cols*m?i:i+cols])
  }
  for(let i=0;i<sheetH.length;i++)sheetH[i]=Math.max(sheetTmp[i],sheetH[i]-.0027)
 }
 const pos=sheetGrid.attributes.position,uv=sheetGrid.attributes.uv
 for(let row=0;row<rows;row++){
  const v=row/m
  let from=.026
  for(let col=n;col>=0;col--){const i=row*cols+col;from=sheetH[i]=Math.max(sheetH[i],from-.023)}
  from=.026
  for(let col=0;col<cols;col++){
   const u=col/n,i=row*cols+col
   from=sheetH[i]=Math.max(sheetH[i],from-.023)
   const edge=Math.min(col,n-col,row,m-row)
   const crease=Math.sin(42*u+6*v+2.5*Math.sin(9*v+4*u))+.39*Math.sin(91*u+24*v+3*Math.sin(11*v))+.2*Math.cos(188*u+17*v)
   const tuft=.0022*Math.sin(u*PI*6)**4+.0025*Math.sin(v*PI*8)**4
   const hem=edge===0?-.006:edge===1?.002:0
   pos.setXYZ(i,left+u*width+.0027*Math.sin(38*v+6*u),from+.0053*crease+tuft+hem,top-v*len+.0071*Math.sin(18*u+5*v))
   const shade=(edge===0?.53:edge===1?.73:edge===2?.96:1)*(.974+.026*crease)
   trimField.setXYZ(i,shade*.958,shade,shade)
   uv.setXY(i,u*1.5,v*1.9)
  }
 }
 pos.needsUpdate=uv.needsUpdate=trimField.needsUpdate=true
 sheetGrid.computeVertexNormals();sheetGrid.computeBoundingSphere()
}
const knitBlue=woven(0x243462),knitEdge=woven(0x536993),knitLoop=woven(0x384e7c)
function wrappedBand(parent,x,y,z,rx,ry,d,yaw=0){
 const g=group(parent,x,y,z);g.rotation.y=yaw
 const end=d*.5
 bagMesh(g,[[-end,0,0,rx*.57,ry*.58],[-end+.009,0,0,rx,ry],[-d*.17,0,0,rx+.003,ry+.002],[end-.008,0,0,rx,ry],[end,0,0,rx*.57,ry*.58]],knitBlue,.34,'带体')
 for(let s of [-1,1])bagMesh(g,[[s*end-.003,0,0,rx-.007,ry-.007],[s*end,0,0,rx-.003,ry-.003],[s*end+.003,0,0,rx-.007,ry-.007]],knitEdge,.1,'包边')
 box(g,rx*.86,.01,d*.68,rx*.012,ry+.005,.002,knitLoop,.004)
 box(g,rx*.38,.004,.022,0,ry+.011,.002,sheetWhite,.001)
 return g
}
const supportGroups={}
function supportGroup(tag){
 let g=group(bodyRoot);g.name=tag;supportGroups[tag]=g;return g
}
const pBoard=supportGroup('board'),pPillow=supportGroup('pillow'),pPads=supportGroup('pad'),pBrace=supportGroup('brace'),pScarf=supportGroup('scarf'),pBelt=supportGroup('belt'),pLeg=supportGroup('leg')
const pControl=supportGroup('support'),pCotton=supportGroup('cotton'),pAnkles=supportGroup('ankles'),pLower=supportGroup('lower'),pSand=supportGroup('sand'),pBack=supportGroup('backpad'),pStops=supportGroup('stops'),pLum=supportGroup('lumbar')
function itemFit(parent,k,x,y,z,w,h,d,yaw=0){
 const q=normalizeItem(stockModels[k],w,h,d,false);add(parent,q,x,y,z);q.rotation.y=yaw;return q
}
// The P04 source mesh contains just the welting. Keep it as the edge seam
// and fit the padded core inside it before cloning for storage, hands or bed.
{
 const cushion=stockModels.P04,b=bounds(cushion),c=b.getCenter(V()),s=b.getSize(V())
 const textile=woven(0x986f5c,.00036)
 const pad=box(cushion,s.x-.001,s.y,s.z-.001,c.x,c.y,c.z,textile,.016)
 pad.name='肩部保护垫 · 织物软芯'
 const tab=box(cushion,.037,.015,.001,c.x+.063,c.y+.014,b.max.z,sheetWhite,.00045)
 tab.name='布标'
}
const pelHead=itemFit(pPillow,'P01',0,.004,.788,.297,.096,.282)
const renHead=itemFit(pPillow,'C07',-.095,.006,.785,.298,.096,.284)
const partsPel=group(pBelt),partsRen=group(pBelt),pelLeg=group(pLeg)
for(let j of [-1,1]){
 itemFit(pBoard,'BedBoard',.355*j,-.046,.244,.528,.254,.078,PI*.5*j)
 itemFit(pPads,'P04',.168*j,.001,.531,.161,.093,.205)
 itemFit(pBrace,'P02',.273*j,.005,.63,.111,.15,.221,.29*j)
 wrappedBand(partsPel,.212*j,.149,-.565,.081,.09,.157,.256*-j)
 itemFit(pelLeg,'C02',.243*j,.002,-.687,.583,.085,.173,PI/2-.256*j)

 itemFit(pStops,'C05',.336,-.06,.16+j*.182,.104,.21,.142)
 itemFit(pLum,'C04',.261,.024,.16+j*.182,.128,.281,.151,-PI*.5)

}
const anklePair=itemFit(pAnkles,'C03',-.046,.199,-.86,.369,.066,.173)
anklePair.rotation.set(PI/2,0,1.384,'ZXY')
wrappedBand(partsRen,-.034,.207,-.36,.137,.195,.126)
bagMesh(pScarf,[[.509,0,.013,.16,.129],[.523,0,.015,.193,.136],[.591,0,.016,.208,.123],[.638,0,.015,.15,.099],[.655,0,.018,.105,.079],[.688,0,.03,.099,.08]],knitBlue,.67,'颈肩围护').position.y=.122
itemFit(pControl,'C08',-.53,-.119,.451,.704,.242,.188,0)
itemFit(pCotton,'C06',-.531,.121,.451,.446,.044,.166)
const renLeg=itemFit(pLeg,'C02',-.038,.164,-.592,.506,.071,.179,PI/2)
itemFit(pLower,'C11',-.055,.002,-.545,.231,.051,.448)
itemFit(pSand,'C10',-.285,.002,.16,.19,.158,.354)
itemFit(pBack,'C01',.189,.025,.18,.572,.188,.159,PI*.5)
for(const [x,z,w,d,alpha] of [[0,.317,.763,1.247,.66],[0,.747,.46,.455,.58],[0,-.394,.532,1.26,.52]])contact(bodyRoot,x,.004,z,w,d,alpha)
function patientPose(split=0,turn=0,arm=0,high=0){
 const angle=turn*PI/3,up=V(0,0,1)
 torso.position.set(-.035*turn,.122+.07*turn,.025*turn)
 torso.rotation.z=angle
 const relative=(x,y,z)=>V(x,y,z).sub(torso.position).applyAxisAngle(up,-angle)
 bodyHead.position.copy(relative(-.085*turn,.112+high*.065,.675+.013*turn))
 for(let i=0;i<2;i++){
  const j=i?1:-1,leg=legPair[i],sleeve=pulseArm[i]
  leg.position.set(mix(.094*j,i?.015:-.077,turn),mix(.122,i?.291:.109,turn),-.116+.025*turn)
  leg.rotation.set((i?.025:.012)*turn,-j*split*.256+(i?.065:-.018)*turn,angle*.78,'YXZ')
  sleeve.position.copy(relative(mix(.217*j,i?.072:-.16,turn),mix(.117,i?.354:.151,turn),.54))
  const end=i?V(-.021*turn,-.053*turn,-.665):V(-.13*turn-arm*.502,.064*arm,-.665+arm*.53)
  sleeve.quaternion.setFromUnitVectors(V(0,0,-1),end.applyAxisAngle(up,-angle).normalize())
 }
 patientRig.update()
 contourQuilt(turn,arm)
}
const personAid=group(bedside)
const turnDoctor=crew(personAid,'Doctor',.653,1.062,-2.24,.1)
const turnNurse=crew(personAid,'Nurse',-.02,1.838,PI,.649)
const cabinetFrames=[],cabinetPacks=[],bedBin=group(bedCart),bedTagHits=[]
const bedTop=zone(bedCart,'体位用品车',1.074,.157,.617,0,.866,.011)
// Two glass doors on the left, four product columns on open shelves.
// Matches the equipment cabinet in shelves.js, including its shelf heights.
for(let i=0;i<Math.max(...course.map(c=>c.pose.length));i++){
 const x=Math.floor((i%4)/2)*.89+(i%2-.5)*.413,y=.789+(3-Math.floor(i/4))*.365
 const a=group(cushionStand,x,y,0)
 const slot=zone(a,'体位用品',.403,.345,.446,0,.144,.027)
 cabinetFrames.push({a,slot})
}
barrier(cushionStand,2.7,.55)
contact(cushionStand,0,.003,0,3.478,1.176,.71)
for(let k=0;k<2;k++){
 const pack=group(cushionStand)
 course[k].pose.forEach(([name,qty],i)=>{
  const p=cabinetFrames[i].a.position,g=group(pack,p.x,p.y,0)
  const item=normalizeItem(stockModels[poseKeys[k][i]],.364,.267,.391)
  const [w,h,d]=item.userData.size
  for(let j=0;j<qty&&j*(h+.005)+h<.296;j++){
   const placed=add(g,j?item.clone():item,0,.004+j*(h+.005),.213-d*.5-j*.007)
   placed.rotation.y=j*.03
  }
  contact(g,0,.001,.213-d*.5,Math.min(.405,w*1.24),Math.min(.421,d*1.24),.62)
  box(g,.391,.059,.012,0,-.016,.258,brushed,.004)
  sign(g,.384,.051,0,-.016,.265,name,'#195262',68)
 })
 cabinetPacks.push(pack);pack.visible=k===0
}
const poseHit=zone(bodyRoot,'床侧操作',.93,.546,2.14,0,.186,0)
const poseTargets={board:[.342,.17,.238],legs:[0,.189,-.492],turn:[0,.308,.15],pillow:[0,.146,.768],pad:[.145,.185,.514],brace:[.246,.165,.63],scarf:[0,.256,.604],belt:[.113,.234,-.397],leg:[.134,.106,-.606],change:[0,.259,.201],quilt:[0,.26,.093],support:[-.406,.044,.43],cotton:[-.545,.148,.426],forearm:[-.43,.214,.413],ankles:[0,.161,-.852],lower:[-.072,.077,-.565],sand:[-.26,.161,.13],backpad:[.179,.175,.236],stops:[.308,.106,.162],lumbar:[.246,.216,.205]}
const poseZones={}
for(let [k,pt] of Object.entries(poseTargets))poseZones[k]=zone(bodyRoot,k,.307,.19,.245,...pt)


function refreshSupportCart(){
 bedBin.clear();bedTagHits.length=0
 for(let i=0,j=0;i<S.qty.length;i++){
  if(!S.qty[i]||S.taken[i]>=S.qty[i]&&S.mode==='bed')continue
  const level=j>=6?.379:.867,x=(j%3-1)*.294,z=(Math.floor(j/3)%2-.5)*.208
  const item=normalizeItem(stockModels[poseKeys[op][i]],.252,.135,.183)
  const a=group(bedBin,x,level,z)
  a.add(item)
  if(S.qty[i]-S.taken[i]>1&&item.userData.size[1]<.106)add(a,item.clone(),0,item.userData.size[1],0)
  let pick=zone(a,S.poseData[i][0],.28,.168,.192,0,.086,0);bedTagHits.push([i,pick])
  contact(a,0,.002,0,.314,.221,.4);j++
 }
}
function poseDesc(){
 const [title,k,tag]=S.actions[S.step]||['完成床旁用品摆放',-1,'done']
 return {title,k,tag}
}
function positionReport(){
 return '<div class="stockcols"><div>'+S.poseData.map(([name,n],i)=>'<div class="stockrow '+(n===S.qty[i]?'ok':'need')+'"><span class="name">'+name+'</span><b class="num">'+S.qty[i]+' / '+n+'</b></div>').join('')+'</div><div><h4>体位用品</h4><div class="gap"></div>正确件数　'+S.matched+' / '+S.need+' 件<br>用品得分　'+scoreText(S.itemScore||0)+' / 24 分<br>床旁操作　'+S.performed+' / '+S.actions.length+' 项<p class="dim">'+(S.cartSubmitted?'推车已到位并提交。':'未到位提交，用品不计分。')+'床旁操作单独记录完成情况。</p></div></div>'
}
function bodyState(){
 const a=S.mounted
 thermalLayer.visible=!!a.quilt;thermalLayer.position.set(0,0,0)
 for(let [key,o] of Object.entries(supportGroups)){o.visible=!!a[key];o.position.set(0,0,0)}
 pelHead.visible=pelLeg.visible=partsPel.visible=!op;renHead.visible=renLeg.visible=partsRen.visible=!!op
 placePush()
 if(!personAid.visible&&op&&S.mode==='bed'&&poseDesc().tag==='turn'){respond(turnDoctor,'Assist',.69);respond(turnNurse,'Acknowledge')}
 personAid.visible=!!(op&&S.mode==='bed'&&(poseDesc().tag==='turn'||a.turn))
 if(personAid.visible&&a.turn){yieldWay(turnDoctor);yieldWay(turnNurse)}
 manikin.material=a.change?patientRig.dressed:patientRig.material
 patientPose(!op&&a.legs?1:0,+!!a.turn,+!!a.forearm,+!!a.pillow)
}
function poseCamera(){
 if(S.mode==='pose'){fly([1.46,1.99,1.31],[-.21,.921,.257],56,true);return}
 faceNext()
}
function poseInventory(){
 return '<div class="options">'+S.poseData.map(([name],i)=>'<div class="row between"><small>'+name+'</small><span class="grow"></span><b>'+S.qty[i]+'</b>'+(S.qty[i]?btn('x:ret:'+i,'退回','linkbtn'):'')+'</div>').join('')+'</div>'
}
const positionStage={
 init(){
  S.mode='pose';S.poseData=C.pose;S.actions=prepActions[op];S.qty=S.poseData.map(()=>0);S.taken=S.qty.slice();S.answers=[];S.mounted={};S.need=sumArray(S.poseData.map(a=>a[1]))
  S.matched=0;S.performed=0;S.batch=1;S.posed=false;S.review=false;S.pendingScore=0;S.itemScore=0;S.cartSubmitted=false
  S.poseQ={title:'达芬奇机器人辅助下'+C.name+'采用何种体位？',options:['左侧卧位','右侧卧位',op?'60° 侧卧位':'截石位','人字位'],answer:[op?2:3],points:6}
 },
 progress(){return S.mode==='pose'?'体位选择':S.mode==='cabinet'?'准备体位垫':'床旁 '+Math.min(S.step+1,S.actions.length)+' / '+S.actions.length},
 prompt(){
  if(S.mode==='pose')return '选择本次手术的体位'
  if(pushPhase())return pushPrompt()
  if(S.mode==='cabinet')return S.review?'核对推车上的物品及数量':S.held<0?(isXR()?'走近体位垫柜，按扳机拿取':'走近体位垫柜，指向用品按 E 拿取'):'核对数量，走到推车旁放下'
  const {title,k}=poseDesc()
  if(k>=0&&S.held===-1)return (isXR()?'扳机':'按 E')+' 从推车取出'+S.poseData[k][0]
  return title
 },
 show(reframe){
  hideHeld();bodyState();refreshSupportCart()
  parkingGrid.visible=false
  if(!S.done&&S.mode!=='pose'&&S.held>=0)carryItem(stockModels[poseKeys[op][S.held]],.175)
  cabinetPacks.forEach((x,i)=>x.visible=i===op)
  if(S.mode==='cabinet'){
   if(S.held<0){
    S.poseData.forEach(([name],i)=>hit(cabinetFrames[i].slot,'x:pick:'+i,name))
    if(Number.isInteger(S.cabFocus))pin(cabinetFrames[S.cabFocus].slot,'拿取 '+S.poseData[S.cabFocus][0],'x:pick:'+S.cabFocus,'active')
    hit(bedTop,'x:review','核对推车')
   }else{
    hit(bedTop,'x:place','放到推车')
    pin(bedTop,'放上推车','x:place','active')
   }
  }
  if(S.mode==='bed'){
   const {tag,k}=poseDesc()
   if(tag==='cart'){pushShow(reframe);return}
   else if(k>=0&&S.held<0){
    for(const [j,h] of bedTagHits)hit(h,'x:fromcart:'+j,S.poseData[j][0])
    const x=bedTagHits.find(a=>a[0]===k)
    if(!x){hit(bedTop,'x:fromcart:'+k,'补取'+S.poseData[k][0]);pin(bedTop,'练习补取','x:fromcart:'+k,'active')}
    if(x)pin(x[1],S.poseData[k][0],'x:fromcart:'+k,'active',[0,-29])
   }else if(tag!=='done'){
    const action='x:apply'
    hit(poseZones[tag],action,poseDesc().title,{priority:.186})

    pin(poseZones[tag],k>=0?'放置'+S.poseData[k][0]:'执行','x:apply','active',[0,-37])
   }
  }
  if(reframe)poseCamera()
 },
 drag:pushDrag,
 action(v,i){
  if(pushPhase())return pushAction(v)
  if(v==='film')return openVideo(1)
  if(S.mode==='pose')return handleQuiz(S.poseQ,v,i,ok=>{S.mode='cabinet';S.posed=ok;refresh(true)})
  if(S.mode==='cabinet'){
   if(v==='pick'&&S.held<0&&!S.review){if(!reachBedItem(i))return;flight=null;S.held=i;S.batch=1;S.cabFocus=null;S.review=false;refreshCarry();return}
   if(v==='plus'||v==='minus'){S.batch=clamp(S.batch+(v==='plus'?1:-1),1,8);renderUI();return}
   if(v==='ret'){S.qty[i]=0;say('已退回 '+S.poseData[i][0]);refresh(false,false);return}
   if(v==='store'){S.held=-1;refreshCarry(false);return}
   if(v==='place'&&S.held>=0){
    if(!canReach(bedTop,1.18,'体位用品车'))return
    const ind=S.held,pick=normalizeItem(stockModels[poseKeys[op][ind]],.252,.135,.183)
    placeHeld(bedCart,pick,poseLoadPoint(),0,417,()=>{
      S.qty[ind]+=S.batch;S.held=-1;say('已放入 '+S.poseData[ind][0]+' × '+S.batch);refreshCarry(false)
    });return
   }
   if(v==='review'||v==='resume'){S.review=v==='review';refresh(true);return}
   if(v==='confirm'&&S.review){this.count(false);return}
  }
  if(S.mode==='bed'){
   const {k,tag}=poseDesc()
   if(v==='store'&&S.held>=0){S.held=-1;refreshCarry(false);say('已放回推车');return}
   if(v==='fromcart'){
     if(k<0||S.held>=0)return
     const take=bedTagHits.find(a=>a[0]===i)
     if(!canReach(take?.[1]||bedTop,1.21,'推车用品'))return
    if(k!==i){say('当前步骤用'+S.poseData[k][0]+'，请改取这件',true);return}
     S.held=i;flight=null;refreshCarry();return
   }
   if(v==='apply'&&tag!=='done'&&(k<0||S.held===k)&&canReach(poseZones[tag],1.25,'床旁操作点'))this.perform()
   if(v==='finish'&&tag==='done')finishStage('床旁操作完成 '+S.performed+' / '+S.actions.length+' 项')
  }
 },
 count(skip){
  S.matched=S.poseData.reduce((r,[_,q],i)=>r+Math.min(q,S.qty[i]),0)
  S.pendingScore=skip?0:24*S.matched/S.need;S.skippedCab=skip
  S.held=-1;S.review=false;S.mode='bed';S.step=0;refresh(true)
  say('握住车把，手动推到床旁并提交后结算用品分')
 },
 perform(){
  const {tag}=poseDesc(),g=supportGroups[tag]
  if(tag==='cart')return
  hideHeld()
  const key=tag==='quilt'?thermalLayer:g
  if(key)key.visible=true
  const base=bodyRoot.position.clone()
  const start=bodyRoot.worldToLocal(standPoint()).sub(V(...(poseTargets[tag]||[0,0,0])))
  start.x*=.7;start.z*=.7;start.y=.306
  animate(tag==='turn'?1840:681,k=>{
   if(tag==='turn'){
    patientPose(0,k,0,0)
   }else if(tag==='change'){
    thermalLayer.visible=k<.86;manikin.material=k<.5?linen:cape
   }else if(tag==='quilt'){
    thermalLayer.position.set(start.x*.38*(1-k),.293*(1-k)+Math.sin(k*PI)*.043,start.z*.284*(1-k))
   }else if(tag==='legs')patientPose(k,0,0,0)
   else if(tag==='forearm')patientPose(0,1,k,1)
   else{
    if(tag==='pillow')patientPose(op?0:1,op?1:0,0,k)
    if(key){key.position.copy(start).multiplyScalar(1-k);key.position.y+=Math.sin(k*PI)*.063}
   }
  },()=>{bodyRoot.position.copy(base);this.bedNext(false);renderer.shadowMap.needsUpdate=true})
 },
 bedNext(skip){
  const {title,k,tag}=poseDesc()
  S.mounted[tag]=true
  if(k>=0)S.taken[k]+=k===10&&op?1:S.poseData[k][1]
  if(!skip)S.performed++
  addEvent(title,0,skip?'已跳过，后续演示仍可继续':'操作完成',skip?'omit':'ok')
  S.step++;S.held=-1;refresh(true)
 },
 skip(){
  if(S.mode==='pose')this.action('pass')
  else if(S.mode==='cabinet')this.count(true)
  else if(pushPhase())finishPush(true)
  else if(S.step>=S.actions.length)this.action('finish')
  else this.bedNext(true)
 },
 ui(){
  const v=op?'':btn('lesson:1',ico('play')+'体位视频')
  if(S.mode==='pose')return quizMarkup(S.poseQ)+(v?dockBar(v):'')
  if(S.mode==='cabinet'){
   if(S.review)return side('推车明细',poseInventory()+'<p class="dim">推到床旁并提交后，才结算用品分。</p>')+dockBar(btn('x:resume','继续拿取')+'<b>共 '+sumArray(S.qty)+' 件</b>'+btn('x:confirm','去推车','primary'))
   return dockBar(S.held>=0?'<b>'+S.poseData[S.held][0]+'</b>'+batchControl()+btn('x:store',keyLabel('F','放回'))+btn('x:place',keyLabel('E','放上推车'),'primary'):v+btn('pass','跳过备物','minor')+'<b>车上 '+sumArray(S.qty)+' 件</b>'+btn('x:review','核对推车','primary'))
  }
  let {tag,k,title}=poseDesc()
  if(tag==='cart')return pushTools()
  if(tag==='done')return dockBar(v+btn('x:finish','完成操作','primary'))
  const pick=k>=0&&S.held<0
  const missing=pick&&S.taken[k]>=S.qty[k]
  return dockBar(v+btn('pass','跳过本步','minor')+(S.held>=0?btn('x:store',keyLabel('F','放回')):'')+(pick?btn('x:fromcart:'+k,(missing?'补取':'取出')+S.poseData[k][0],'primary'):btn('x:apply',k<0?title:'放置'+S.poseData[k][0],'primary'))+(missing?'<small>练习补取，不改变得分</small>':''))
 }
}

