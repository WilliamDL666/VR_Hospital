// Local X is the width, +Z the toe. The same mould is used on the rack and in hand.
import {T,box,group,tube,curve,plate,shell,shadow,white} from './model.mjs'
const pi=Math.PI, signed=(v,p)=>Math.sign(v)*Math.abs(v)**p
const sole=0x105374,foot=0x105674,welt=0x81d5d5
function mould(a,s,width,length,shift=0){
 const f=signed(Math.sin(a),.866)
 const x=signed(Math.cos(a),.817)*width*(.922+.112*f-.11*Math.exp(-((f+.22)**2)*13))
 return [x+s*(.0032+.0023*Math.cos(f*4)),shift+f*length]
}
// Ventilation recesses follow the sloping vamp. They are a single coloured mesh, not separate bolts.
function vents(g,rings,n,hero){
 const pts=[],ids=[],uv=[],colors=[],color=new T.Color()
 function put(p,c){
   pts.push(...p);uv.push(0,0)
   color.setHex(c);colors.push(color.r,color.g,color.b)
 }
 const lerp=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f)
 function point(a,t){
   const u=(a/(pi*2)+1)*n,i=Math.floor(u),j=Math.floor(t)
   const slice=l=>lerp(rings[l][i%n],rings[l][(i+1)%n],u-i)
   return lerp(slice(j),slice(j+1),t-j)
 }
 function vent(a,t,rx,ry,depth){
   const m=hero?12:7
   for(const [scale,h,c] of hero?[[1,.00042,0x358fb2],[.825,.00115,0x58aaca],[.74,.0008,0x0e455f],[.60,.00057,0x09334d]]:
     [[1,.00053,0x105374],[.68,.001,0x09334d]]){
     const head=pts.length/3
     for(let i=0;i<m;i++){
       const angle=i*2*pi/m,x=a+rx*scale*Math.cos(angle),y=t+ry*scale*Math.sin(angle)
       const p=point(x,y)
       p[0]+=Math.cos(x)*depth*h;p[1]+=h*(1-.67*depth);p[2]+=Math.sin(x)*h*.49
       put(p,c)
       const k=head+i,l=head+(i+1)%m
       if(scale<1)ids.push(k-m,k,l,l,l-m,k-m)
     }
   }
   const start=pts.length/3-m
   for(let i=1;i<m-1;i++)ids.push(start,start+i+1,start+i)
 }
 for(let i=-2;i<=2;i++)vent(pi*.5+i*.33,4.05,.080,.25,.09)
 for(let i=-1;i<=1;i++)vent(pi*.5+i*.403,5.03,.081,.25,.05)
 for(let k=0;k<2;k++)for(let j=0;j<4;j++){
   let a=.077+.162*j
   vent(k?pi-a:a,2.304,.043,.262,1)
 }
 const geo=new T.BufferGeometry()
 for(const [key,data,stride] of [['position',pts,3],['uv',uv,2],['color',colors,3]])
   geo.setAttribute(key,new T.Float32BufferAttribute(data,stride))
 geo.setIndex(ids);geo.computeVertexNormals()
 g.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true})))
}
export function clogs(p,pos,hero=true){
 const pair=group(p,pos);pair.rotation.y=pi
 for(const s of [-1,1]){
   const g=group(pair,[.069*s,0,0]),n=hero?48:22
   const fit=([x,y,z],a,i,rows)=>{
     const [,width,depth,,shift]=rows[i],[px,pz]=mould(a,s,width,depth,shift)
     return [px,y,pz]
   }
   const skin=(rows,c)=>shell(g,rows,c,0,n,(p,a,i)=>fit(p,a,i,rows))
   skin([[.002,.055,.132],[.005,.061,.14],[.017,.064,.144],[.024,.064,.144],[.029,.061,.141]],sole)
   skin([[.019,.0647,.1448],[.022,.0647,.1448]],welt)
   const top=[
      [.023,.063,.143],[.029,.065,.144],[.041,.0644,.142],[.054,.062,.135,0,.002],
      [.063,.058,.122,0,.001],[.069,.054,.098,0,-.013],[.074,.051,.077,0,-.038],
      [.077,.049,.071,0,-.048],[.074,.044,.069,0,-.048],[.067,.043,.069,0,-.048],
      [.042,.042,.071,0,-.049],[.038,.038,.066,0,-.052]
   ]
   const rings=top.map(()=>[])
   shell(g,top,0x2688aa,0,n,(p,a,i)=>{
     const pt=fit(p,a,i,top)
     const f=Math.sin(a)
     pt[1]+=[0,0,.007,.016,.023,.03,.033,.033,.033,.031,.004,0][i]*Math.max(-.26,f)
     rings[i].push(pt);return pt
   })
   vents(g,rings,n,hero)
   skin([[.038,.039,.066,0,-.052],[.042,.039,.066,0,-.052]],foot)
   if(hero){
     // rolled collar, interior grip studs, tread blocks and moulded size
     curve(g,[...rings[7],rings[7][0]],.0019,0x8bcedb)
     const nr=group(g,[.004*s,.0429,-.077]);nr.rotation.set(-pi/2,0,pi)
     plate(nr,[0,0,0],[.028,.019],'42','#105674','#a1e1dc')
     for(let k=0;k<4;k++)for(let i=-3;i<=3;i++){
       if(k===0&&Math.abs(i)>1)continue
       tube(g,[.004*s+i*.008,.041,-.011-k*.011],[.004*s+i*.008,.043,-.011-k*.011],.0019,0x398ca2)
     }
     for(let k=0;k<14;k++){
       const z=(k-6.5)*.017
       box(g,[.004*s,.0018,z],[.081*Math.sqrt(1-(z/.132)**2),.004,.009],0x114463)
     }
   }else shadow(g,[0,.001,0],.176,.409)
 }
 return pair
}
// Slight variations in fold tightness and curved hems reduce repeated hard seams.
// Width, depth and height are metres. The item is centred at its supplied origin.
export function linen(parent,p,w,d,h,color,seed,hero=false){
 const obj=group(parent,p)
 const a=w*.5,b=d*.5,r=h*.5
 const layer=[[-1,.856],[-.88,.936],[-.58,.983],[.07,1],[.59,.984],[.871,.939],[1,.883]]
 const edges=layer.map(([y,k])=>[r*y,a*k,b*k])
 const pt=(_,t,i)=>{
   const [y,u,v]=edges[i],x=signed(Math.cos(t),.221),z=signed(Math.sin(t),.221)
   const wave=Math.cos(seed+x*7+z*2)+Math.sin(x*11+z*4+seed*3)
   const amp=[0,.42,.81,1,.78,.46,0][i]
   return [x*u+.0022*amp*Math.sin(6*z+seed),y+r*.053*amp*wave,z*v+.002*amp*wave]
 }
 shell(obj,edges,color,0,hero?48:20,pt)
 const hemColor=new T.Color(color).multiplyScalar(.65).getHex()
 if(hero){
   const hem=Array.from({length:9},(_,i)=>{
     const pct=i/8-.5
     const t=Math.acos(signed(1.84*pct,1/.221))
     const [x,y,z]=pt(null,t,3)
     return [x,y,z+.0006]
   })
   curve(obj,hem,.002,hemColor)
   curve(obj,hem.map(([x,y,z])=>[x,y+.0026,z]),.0016,color)
 }else box(obj,[0,-.124*r,b],[w*.812,.003,.002],hemColor)
 return obj
}
export function issueGarment(p,long){
 const g=group(p,[long?-.184:-1.296,.971,-1.68]),col=long?0x2985a3:0x22a595
 const lighter=long?0x5eadbf:0x59c7b1,shade=long?0x185779:0x107569
 for(let j=0;j<3;j++){
   const fold=linen(g,[.002*j,.023+j*.053,.004*j],.391-.012*j,.299-j*.004,.054,col,long?j+5:j,true)
   fold.rotation.y=(j-1)*.017
 }
 const trim=0xdbeee9
 for(const s of [-1,1]){
   const sleeve=linen(g,[.173*s,.098,.006],.067,long?.288:.184,.104,col,s+2,true)
   sleeve.rotation.z=-s*.079
   const end=long?.124:.075
   for(let j=0;j<(long?5:1);j++){
     const z=end-j*.006
     curve(sleeve,[[s*.03,-.027,z],[s*.031,.023,z],[s*.023,.05,z],[0,.052,z]],.0024,j?lighter:trim)
   }
   for(const i of [-1,1]){
      const l=group(g,[s*.085,0,.012]);l.rotation.y=s*(.32+i*.27)
      curve(l,[[-s*.023,.154,.001],[-s*.003,.157,.036],[s*.004,.156,.069],[s*.017,.154,.105]],.0011,col)
   }
   const seam=[[.093*s,.152,-.122],[.089*s,.158,-.083],[.049*s,.157,-.008],[s*.012,.156,.065]]
   curve(g,seam,.0014,lighter)
 }
 const collar=[[-.085,.152,-.122],[-.077,.159,-.083],[-.037,.159,-.008],[-.008,.159,.052],[0,.159,.063],[.008,.159,.052],[.037,.159,-.008],[.077,.159,-.083],[.085,.152,-.122]]
 curve(g,collar,.008,shade)
 curve(g,collar.map(([x,y,z])=>[x,y+.004,z]),.005,trim)
 // Inner neck lining, rear label, size ticket with batch bars.
 curve(g,[[-.083,.16,-.103],[0,.162,-.125],[.083,.16,-.103]],.005,shade)
 const inner=group(g,[0,.158,-.105]);inner.rotation.x=-pi/2
 plate(inner,[0,0,0],[.046,.019],long?'L':'M','#e7f0f1','#145372')
 const tag=group(g,[.106,.162,.08]);tag.rotation.set(-pi/2,0,.04)
 box(tag,[0,0,-.004],[.094,.06,.009],white,.004)
 plate(tag,[0,.009,.001],[.083,.034],long?'长袖':'短袖','#f5faf9','#154456')
 for(let i=-8;i<=8;i++)box(tag,[i*.004,-.019,.001],[i%3?.0015:.0027,.011,.001],shade)
 return g
}

