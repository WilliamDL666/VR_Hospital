const equipment=group(vt);equipment.visible=false
const wires=leads28.map((t,i)=>{let g=group(equipment);g.name=t;return g})
await Promise.all([[0, [0.0697270855307579, 0.4936161935329437, 0.13035227358341217], "__bin433__", "__bin434__", "__bin435__"], [0, [0.03155139088630676, 0.3111805021762848, 0.0697270855307579], "__bin436__", "__bin437__", "__bin438__"], [0, [0.02899118699133396, 0.3250369727611542, 0.04943345859646797], "__bin439__", "__bin440__", "__bin441__"], [1, [0.013473397120833397, 0.26317471265792847, 0.859173595905304], "__bin442__", "__bin443__", "__bin444__"], [2, [0.013473397120833397, 0.26317471265792847, 0.859173595905304], "__bin445__", "__bin446__", "__bin447__"], [1, [0.010397802107036114, 0.15105804800987244, 0.45907989144325256], "__bin448__", "__bin449__", "__bin450__"], [1, [0.012663720175623894, 0.10114516317844391, 0.4045408368110657], "__bin451__", "__bin452__", "__bin453__"], [2, [0.030256519094109535, 0.1801442950963974, 0.5604991316795349], "__bin454__", "__bin455__", "__bin456__"], [3, [0.030256519094109535, 0.1801442950963974, 0.5604991316795349], "__bin457__", "__bin458__", "__bin459__"], [2, [0.013473397120833397, 0.07592611759901047, 0.3440256714820862], "__bin460__", "__bin461__", "__bin462__"], [2, [0.010397802107036114, 0.14497213065624237, 0.517401397228241], "__bin463__", "__bin464__", "__bin465__"], [3, [0.017936432734131813, 0.04298701137304306, 0.10363409668207169], "__bin466__", "__bin467__", "__bin468__"], [4, [0.017936432734131813, 0.04298701137304306, 0.10363409668207169], "__bin469__", "__bin470__", "__bin471__"], [3, [0.6523700952529907, 0.7742273211479187, 0.8512516617774963], "__bin472__", "__bin473__", "__bin474__"], [3, [0.573158860206604, 0.729918897151947, 0.8199636936187744], "__bin475__", "__bin476__", "__bin477__"], [3, [0.701169490814209, 0.8045591115951538, 0.8993844985961914], "__bin478__", "__bin479__", "__bin480__"], [3, [0.13609854876995087, 0.5989418029785156, 0.5989418029785156], "__bin481__", "__bin482__", "__bin483__"], [4, [0.012663720175623894, 0.02422294206917286, 0.054592277854681015], "__bin484__", "__bin485__", "__bin486__"], [4, [0.017936432734131813, 0.030256519094109535, 0.05112205073237419], "__bin487__", "__bin488__", "__bin489__"]].map(async ([id,col,p,n,f])=>{
 const [a,b,c]=await Promise.all([unpack21(p,Float32Array),unpack21(n,Float32Array),unpack21(f,Uint32Array)])
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(a,3));geo.setAttribute('normal',new T.BufferAttribute(b,3));geo.setIndex(new T.BufferAttribute(c,1))
 const o=new T.Mesh(geo,new T.MeshStandardMaterial({color:new T.Color(...col),metalness:.065,roughness:.37}))
 o.castShadow=o.receiveShadow=true;wires[id].add(o)
}))
const sockets28=[
 [.161,1.4558,.218,.096,.048,'右上 · 单极 2'],[-.1831,1.3886,.218,.091,.049,'左下 · 双极'],[.1914,1.3254,.217,.047,.043,'右下缘小方口'],
 [.1305,1.1,.235,.078,.080,'中层 · 气腹机'],[.1094,.964,.218,.075,.065,'下层 · 镜头输入'],
 [-.183,1.455,.218,.085,.047,'左上 · 单极 1'],[.161,1.388,.218,.099,.047,'右下 · 联合接口']]
const sockets=sockets28.map(([x,y,z,w,h,txt],i)=>{
 const obj=box(equipment,w,h,.016,x,y,z,hitM);obj.name=txt;obj.userData.pick28='port'+i;return obj
})
const gasTip=axial(equipment,V(.1305,1.1,.2224),V(.1305,1.1,.224),.011,mat(0x48bda7,.36))
const screen28=group(equipment,-.001,2.011,.1055)
const darkscreen=box(screen28,.483,.274,.003,0,0,0,mat(0x08151f,.28,.025))
const screenLive=group(screen28)
const readout28=tex(420,790,(c,w,h)=>{
 c.fillStyle='#0b2035';c.fillRect(0,0,w,h);c.font='bold 58px Microsoft YaHei';c.fillStyle='white';c.fillText('模拟影像',41,102)
 c.fillStyle='#45e4ce';c.font='bold 54px Segoe UI';c.fillText('30°  HD',41,198)
 for(let i=0;i<5;i++){c.fillStyle='#13425b';c.fillRect(36,273+i*95,349,69);c.fillStyle='#5ff6da';c.fillRect(36,273+i*95,10,69);c.font='bold 38px Microsoft YaHei';c.fillStyle='#d8ffff';c.fillText(['左通道','右通道','光源','增益','镜头'][i],82,321+i*95);c.fillStyle='#5ff6da';c.fillText('✓',300,321+i*95)}
})
add(screenLive,new T.Mesh(new T.PlaneGeometry(.131,.27),new T.MeshBasicMaterial({map:readout28,toneMapped:false})),.174,0,.003)
const lumen=new T.Scene(),lensCam=new T.PerspectiveCamera(41,1.28,.0003,.16),lensRT=new T.WebGLRenderTarget(768,600,{depthBuffer:true})
const tissue28=tex(512,512,(ctx,w,h)=>{
 const grad=ctx.createRadialGradient(245,211,16,260,230,281);grad.addColorStop(0,'#d59d75');grad.addColorStop(.52,'#b57050');grad.addColorStop(1,'#713a2b');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
 for(let i=0;i<14000;i++){ctx.fillStyle=i%4?'#ffdba037':'#702f2e38';ctx.beginPath();ctx.ellipse(Math.random()*w,Math.random()*h,Math.random()*3,Math.random()*2,0,0,Math.PI*2);ctx.fill()}
})
const field28=new T.PlaneGeometry(.102,.096,96,96),pv28=field28.attributes.position
for(let i=0;i<pv28.count;i++){const x=pv28.getX(i),y=pv28.getY(i);pv28.setZ(i,.0017*Math.sin(299*x+74*y)*Math.cos(y*196)-.005*Math.exp(-34000*(x*x+y*y))+.0004*Math.sin(880*x+470*y))}
field28.computeVertexNormals()
lumen.add(new T.Mesh(field28,new T.MeshStandardMaterial({map:tissue28,roughness:.57})))
lumen.environment=scene.environment;lumen.add(new T.HemisphereLight(0xf3fbff,0x8c6c5e,1.18))
const lumenLight=new T.DirectionalLight(0xffead9,2.31);lumenLight.position.set(.3,.7,.8);lumen.add(lumenLight)
for(let i=0;i<2;i++){const g=gears[i].clone();g.visible=true;g.rotation.set(.63,0,i?.5:3.72,'ZXY');let a=g.userData.tip;g.position.copy(V(a.x,a.y,a.z).applyQuaternion(g.quaternion)).negate().add(V(i?.010:-.010,i?-.0015:.0015,.009));lumen.add(g)}
lensCam.position.set(0,0,.071)
add(screenLive,new T.Mesh(new T.PlaneGeometry(.345,.27),new T.MeshBasicMaterial({map:lensRT.texture,toneMapped:false})), -.066,0,.003)
function renderScope(){
 let active=renderer.xr.enabled,old=renderer.getRenderTarget(),shadow=renderer.shadowMap.autoUpdate
 renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=false
 try{renderer.setRenderTarget(lensRT);renderer.render(lumen,lensCam)}finally{renderer.setRenderTarget(old);renderer.xr.enabled=active;renderer.shadowMap.autoUpdate=shadow}
}
