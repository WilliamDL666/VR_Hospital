// Local assessment manikin. The surface, ray target and laser all use the same centres.
// Woven drapes continue to cover the body. Nothing is printed onto the abdominal window.
const siteCentres=[
 [[-.137,.454],[-.042,.46],[.053,.457],[.148,.401]],
 [[-.059,.339],[-.032,.445],[-.077,.554]]
]
// S04. Patient-side placement is an authored cinematic; no insertion controls.
const theatre=group(filmRoom),bench=group(theatre,-1.32,0,-1.63),tray=group(bench,0,.954,0),patient=group(theatre),assembly=group(tray),instruments=group(tray)
theatre.name='04 · 无菌台与模拟患者';bench.name='无菌操作台';patient.name='手术床 · 模拟患者与腹部对接点'
steelTable(bench,0,0,1.47,.88,.954)
const names4=['套管','套管密封件','钝型闭孔器'], letters=['1','X','3','4'],hitM=new T.MeshBasicMaterial({visible:false}),all4=[],portals=[],rack4=[],finish4=[],inHand=[],connectors=[],scopeBtns=[]
function title4(o,n){o.name=n;return o}
function pad4(p,n,kind,i,a,b,c,x,y,z){
 const obj=box(p,a,b,c,x,y,z,hitM);obj.name='拾取区 · '+n;obj.userData.hit={kind:'stage',type:kind,i,name:n};all4.push(obj);return obj
}
function socket(p,idx){
 const s=title4(group(p),names4[idx])
 const core=insertMaster(s,idx)
 core.rotation.z=Math.PI/2
 core.position.y=[-.0492,.033,-.046][idx]
 core.name=names4[idx]+' · 精细分件'
 return s
}
function finished(p,core=true){const g=title4(group(p),'组装完成 · 戳卡');for(let i=0;i<(core?3:2);i++)socket(g,i);return g}
const fabric21=tex(768,512,(c,w,h)=>{
 let im=c.createImageData(w,h),r=977
 for(let y=0;y<h;y++) for(let x=0;x<w;x++){
 const i=(x+w*y)*4,a=x*6.2831853/w,b=y*6.2831853/h
 r=r*16807%2147483647;let v=229+15*(r/2147483647-.5)+4*Math.sin(191*a+Math.cos(21*b))+3*Math.cos(154*b+Math.sin(a*12))+3*Math.cos(b*2+Math.sin(4*a))-.22*Math.pow(1+Math.cos(3*a+2*b+Math.sin(3*b)),4)+1.15*Math.sin(7*a+Math.cos(b*12)+Math.cos(a*11+b*4))
 im.data.set([v,v,v,255],i)}
 c.putImageData(im,0,0)
})
fabric21.wrapS=fabric21.wrapT=T.RepeatWrapping;fabric21.repeat.set(2.35,1.47);fabric21.anisotropy=8
const sterile=mat(0x3e7d9b,.94,0);sterile.map=fabric21;sterile.bumpMap=fabric21;sterile.bumpScale=.000095
box(bench,1.43,.009,.865,0,.95,0,sterile,.003)
const pieces=[],bases=[[-.224,.021,-.117],[-.013,.021,-.117],[.185,.012,-.117]]
for(let i=0;i<3;i++){
 const g=group(assembly,...bases[i]);g.rotation.set(.7,0,-Math.PI/2)
 const item=socket(g,i);item.position.y=[.041,-.04,.03][i]
 const pick=pad4(g,names4[i],'piece',i,.068,i===1?.122:.198,.062,0,0,0)
 const shadow=contact(assembly,bases[i][0],.003,-.117,i===1?.09:.233,.056,.38)
 const l=sign(assembly,.143,.026,bases[i][0],.006,-.053,names4[i],'#214459',93);l.rotation.x=-Math.PI/2
 pieces.push({g,item,pick,shadow,l})
}
const joint4=group(assembly,-.157,.026,.094);joint4.rotation.z=-Math.PI/2;const origin5=joint4.position.clone()
 function clearPieces5(){
 joint4.position.copy(origin5);jointAO.position.set(origin5.x-.032,.004,origin5.z);jointAO.material.opacity=.37
 pieces.forEach(({g},i)=>{g.position.set(...bases[i]);g.rotation.set(.7,0,-Math.PI/2);g.scale.setScalar(1)})
 }
const onTable=names4.map((_,k)=>socket(joint4,k))
const jointAO=contact(assembly,-.189,.004,.094,.285,.063,.37),AO4=[]
for(let i=0;i<4;i++){
 const item=finished(assembly);item.position.set(.207,.026,.012+i*.061);item.rotation.z=-Math.PI/2
 finish4.push(item);AO4.push(contact(assembly,.176,.003,.012+i*.061,.206,.045,.33))
}
function lens21(p){
 const m=title4(group(p),'30° 内窥镜 · 镜体与控制头')
 const obj=insertMaster(m,3);obj.quaternion.set(.5,.5,.5,.5);obj.position.y=-.173
 const keys=[]
 for(let i=0;i<3;i++){
 const x=(i-1)*.0106
 let b=new T.Mesh(new T.CircleGeometry(.0046,48),mat(0x53e2d0,.33,.04));add(m,b,x,.029,.02955)
 b.name=['定位','中键','白平衡'][i];b.material.transparent=true;b.material.opacity=0
 keys.push(b)}
 m.userData.keys21=keys.map(b=>b.name);return {m,keys}
}
const lens= lens21(instruments).m;lens.position.set(.129,.062,-.01);lens.rotation.z=-Math.PI/2
const cable21=mat(0x263951,.46,.09)
const lead21=insertMaster(instruments,4);lead21.rotation.x=-Math.PI/2;lead21.position.set(-.044,.062,-.01);lead21.name='内窥镜尾缆及插头'
pad4(instruments,'30° 内窥镜','lens',0,.66,.102,.31,0,.052,-.045)
const guardMat=mat(0x92bfce,.39,.08)
function guard(p){let h=group(p);h.name='剪刀尖端保护器';const tip=tips22.children.find(k=>k.name.includes('内保护器')).clone();tip.rotation.x=Math.PI/2;tip.position.set(.011,0,-.0061);h.add(tip);return h}
const protector=group(instruments,-.053,.023,-.237);protector.rotation.z=-Math.PI/2
const paired22=tips22.clone();paired22.rotation.x=Math.PI/2;paired22.position.z=-.009;protector.add(paired22)
pad4(protector,'尖端保护器','guard',0,.068,.122,.058,0,0,0)
const toolIds=['470179','470172','470205','470093-6','470049']
for(let i=0;i<5;i++){
 const g=group(instruments,0,.008,-.15+i*.108);g.name='待安装 · '+gearNames[i];const copy=gears[i].clone();copy.visible=true;copy.position.set(0,0,0);g.add(copy)
 pad4(g,gearNames[i],'tool',i,.758,.088,.102,0,.034,0)
 const l=sign(g,.127,.029,.414,.003,0,toolIds[i],'#1a485b',117);l.rotation.x=-Math.PI/2
 rack4.push(g)
}
const guardAt=guard(rack4[0]);guardAt.rotation.z=-Math.PI/2
const tip21=rack4[0].children[0].userData.tip;guardAt.position.set(tip21.x+.023,tip21.y,tip21.z)
const close21=group(theatre,-1.32,1.4,-1.63),scope= lens21(close21)
close21.rotation.set(-.28,0,.05)
for(let i=0;i<3;i++)scopeBtns.push(pad4(close21,scope.keys[i].name,'key',i,.01055,.014,.008,(i-1)*.0106,.029,.0295))
const steelBed=title4(group(patient),'手术床与护栏')
box(steelBed,.79,.073,.925,0,.09,.41,brushed,.027)
for(let x of [-.313,.313])for(let z of [.036,.803]){
 axial(steelBed,V(x-.027,.061,z),V(x+.027,.061,z),.06,dvDark)
}
contact(steelBed,0,.002,.41,1.325,1.424,.89)
box(steelBed,.61,.6,.71,0,.365,.41,chrome,.076);box(steelBed,.78,.112,2.28,0,.72,.436,trim,.036)
box(steelBed,.76,.088,2.245,0,.817,.436,dvDark,.033)
for(let s of [-1,1])box(steelBed,.025,.04,2.18,s*.40,.704,.435,inox,.004)
const skin=mat(0xbc8569,.77,.02),cx=.45
function surface(x,z){return .963+.104*Math.exp(-x*x*16-(z-cx)**2*4.8)-.023*x*x-.006*Math.exp(-x*x*4200-(z-.541)**2*6900)}
function draped(id,x0,x1,z0,z1,ho,m,fold){
 const g=new T.PlaneGeometry(1,1,84,90),a=g.attributes.position,u=g.attributes.uv
 for(let i=0;i<a.count;i++){
 let x=x0+(x1-x0)*u.getX(i),z=z1-(z1-z0)*u.getY(i)
 let r=Math.max(0,Math.abs(x)-.397),q=Math.max(0,Math.abs(z-cx)-1.139),h=surface(x,z)+ho
 if(fold){h+=.008*Math.cos(z*11+x*7)*Math.sin(x*17)+.0022*Math.sin(94*x+Math.sin(z*31)*1.3)+.0035*Math.sin(x*41+z*9)+.003*Math.cos(43*z+7*x)+.004*Math.sin(19*x-18*z)+.002*Math.sin(93*z-34*x)+.015*Math.exp(-((Math.abs(z-cx)-.146)**2)*3900)+.009*Math.exp(-((Math.abs(x)-.201)**2)*3500)
 if(Math.abs(x)<.23&&Math.abs(z-cx)<.21)h=Math.max(h,surface(x,z)+.005);h+=.073*Math.exp(-((z-1.285)**2)*16-x*x*7)+.066*Math.exp(-((z+.338)**2)*54-x*x*22)-Math.hypot(r*1.50,q*1.32);x-=Math.sign(x)*r*.75;x+=Math.sign(x)*r*.053*Math.sin(z*31+7*x);z-=Math.sign(z-cx)*q*.66}
 a.setXYZ(i,x,h,z);u.setXY(i,x,z)
 }
 g.computeVertexNormals();const o=add(patient,new T.Mesh(g,m));o.name=id;o.receiveShadow=true;return o
}
const tissue=tex(768,768,(c,w,h)=>{c.fillStyle='#ecd9cd';c.fillRect(0,0,w,h);let seed=5;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let j=0;j<15000;j++){let x=rand()*w,y=rand()*h,d=rand()**5*46+.6;let g=c.createRadialGradient(x,y,0,x,y,d);g.addColorStop(0,j%2?'#93594306':'#fffbf808');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(x-d,y-d,d*2,d*2)}})
tissue.wrapS=tissue.wrapT=T.RepeatWrapping;tissue.repeat.set(3,3);skin.map=tissue;skin.bumpMap=tissue;skin.bumpScale=.0004
const blue=sterile.clone();blue.color.setHex(0x487fae);blue.side=T.DoubleSide
const underWindow=draped('模拟腹部',-.223,.223,.257,.643,0,skin,false)
for(let j of [-1,1])draped('开窗巾 · 侧垂',j<0?-.708:.20,j<0?-.20:.708,-.353,1.077,.015,blue,true)
draped('开窗巾 · 足侧',-.202,.202,-.353,.306,.016,blue,true);draped('开窗巾 · 头侧',-.202,.202,.594,1.077,.016,blue,true)
const slot4=[]
for(let i=0;i<4;i++){
 const [x,z]=siteCentres[0][i],y=surface(x,z)
 const g=group(patient,x,y,z);g.name=letters[i]+' 号戳卡'
 const p=finished(g,false);p.position.y=.033;p.rotation.y=Math.PI*.5
 const obt=socket(p,2)
 const j=pad4(p,'戳卡套管座','port',i,.048,.046,.048,0,.021,0)

 const mark=contact(g,0,.002,0,.046,.054,.86);mark.rotation.y=0;mark.rotation.order='ZXY';mark.rotation.z=-x*2.15
 portals.push({g,p,j,obt,mark,v:V(x,y+.05,z)})
 const label=sign(patient,.077,.061,film.parts[i].x,film.parts[i].y+.137,film.parts[i].z+.128,String(i+1),'#226273',392)
 label.material.transparent=true;label.renderOrder=58;label.material.depthWrite=false;label.material.depthTest=false;label.name='机械臂编号 '+(i+1);const pick=pad4(patient,(i+1)+' 号机械臂','arm',i,.22,.365,.263,film.parts[i].x,film.parts[i].y,film.parts[i].z)
 slot4.push({label,pick})
 const c=film.controllers[i],ins=group(c.rail);ins.name='安装器械 · '+(i+1)
 if(i===1){const x=lens21(ins).m;x.position.set(0,.345,0);pipe(ins,[V(0,.451,0),V(.004,.531,.027),V(.037,.56,.03),V(.108,.493,-.047),V(.105,.325,-.09),V(.033,.26,-.09)],.005,cable21)}
 ins.visible=false;connectors.push(ins)
}


const ease4=t=>.5-.5*Math.cos(Math.min(1,Math.max(0,t))*Math.PI)
function cable7(i,n,a){
 if(n!==0&&n!==1)return
 const node=group(a);node.name='安装态 · 接头与尾线'
 const plug=mat(0x8b2027,.4,.23),neck=mat(0x22252a,.42,.18),line=mat(n===0?0x327e5d:0x315790,.49,.1)
 const j=i<2?-1:1
 box(node,.061,.045,.022,.002,.414,.065,plug,.006)
 box(node,.058,.007,.021,.002,.398,.066,neck,.002)
 axial(node,V(.002,.413,.071),V(.002,.413,.088),.0128,neck)
 axial(node,V(.002,.413,.088),V(.002,.413,.103),.0088,line,.006)
 for(let t=0;t<4;t++)axial(node,V(.002,.413,.088+.003*t),V(.002,.413,.09+.003*t),.0086,neck)
 pipe(node,[V(.002,.413,.101),V(0,.413,.13),V(.066*j,.38,.159),V(.128*j,.335,.118),V(.126*j,.308,.005),V(.107*j,.268,-.116),V(.083*j,.237,-.147),V(0,.237,-.146)],.0038,line,'随臂尾线 · 外观示意')
}
const xSwitch=group(bench,0,.958,.002),xGear=[],xPlaced=group(film.controllers[0].rail)
for(let i=0;i<8;i++){
 const obj=group(xSwitch,0,.006,(i-3.5)*.097),g=gears[i].clone();g.position.set(0,0,0);g.visible=true;obj.add(g)
 const zone=box(obj,.844,.063,.088,0,.03,0,hitM);zone.userData.pick28='gear'+i
 contact(obj,.005,-.004,0,.955,.083,.65);xGear.push(zone)
}
const armGear=[gears[1].clone(),gears[7].clone()]
armGear.forEach(g=>{g.rotation.set(0,2.402,Math.PI/2,'YXZ');g.position.set(-.0189,.142,.01394);xPlaced.add(g)})
xPlaced.visible=false;xSwitch.visible=false
const leads28=['单极线','双极线','电刀负极板回路线','气腹管','镜头连接线']
const wireColors=['#44ca67','#29a6ff','#4374db','#d6edfa','#253752']
