// S01 sealed inventory. Dimension order is width, face height, depth in mm.
// Rows 31–40 are supplemental reference stock and do not alter the score.
export const sealedStock = [
 ['医用脱脂棉纱布块','纱布',200,180,10,'pouch','蓝'],
 ['医用纱条','纱条',180,130,14,'pouch','绿'],
 ['高频手术电极','电刀笔',300,100,10,'pouch','绿','高频电刀笔'],
 ['一次性使用手术刀片','11号刀片',100,30,4,'foil','蓝','11'],
 ['一次性使用手术刀片','20号刀片',100,30,4,'foil','蓝','20'],
 ['一次性使用导尿管','16号尿管',330,65,13,'tube','蓝','16 Fr'],
 ['一次性使用导尿管','20号尿管',330,65,13,'tube','橙','20 Fr'],
 ['一次性使用引流袋','尿袋',300,180,10,'tube','蓝','1000 mL'],
 ['非吸收性外科缝线','0号丝线',100,50,4,'thread','绿','0'],
 ['非吸收性外科缝线','2-0丝线',100,50,4,'thread','绿','2-0'],
 ['一次性使用吸引引流管','吸引器管',200,200,10,'pouch','绿','盘装'],
 ['一次性使用注射器','50 mL 注射器',220,72,34,'syringe','蓝','50 mL'],
 ['无菌保温杯','无菌保温杯',170,140,95,'pouch','绿'],
 ['机械臂无菌保护套','机械臂无菌保护套',320,180,38,'drape','蓝','ARM'],
 ['中心立柱无菌保护套','中心立柱',320,200,44,'drape','紫','COLUMN'],
 ['穿刺帽','穿刺帽',130,80,32,'pouch','蓝'],
 ['尖端保护器','尖端保护器',130,65,13,'pouch','绿'],
 ['达芬奇穿刺器','达芬奇穿刺器',290,120,42,'wrap','青'],
 ['一次性使用无菌手术包','腹部手术包',600,400,150,'bag','红','腹部'],
 ['达芬奇泌尿科-2','达芬奇泌尿科器械',600,210,40,'wrap','蓝','四件套'],
 ['达芬奇机器人30°镜-2','达芬奇机器人30°内窥镜',600,390,100,'wrap','靛','30°'],
 ['腔镜吸引器','腔镜吸引器',480,140,48,'wrap','青'],
 ['腹腔镜施夹钳（中）-13','中号施夹钳',480,170,48,'wrap','蓝','M'],
 ['一次性结扎夹','中号结扎夹',100,80,30,'clips','紫','M'],
 ['腹腔镜施夹钳（大）-17','大号施夹钳',500,170,54,'wrap','青','L'],
 ['一次性结扎夹','大号结扎夹',100,80,30,'clips','橙','L'],
 ['一次性使用无菌橡胶外科手套','无菌手套',300,180,10,'glove','蓝','7'],
 ['腔镜敷贴','腔镜敷贴',230,150,6,'pouch','青'],
 ['中号敷贴','中号敷贴',130,85,5,'pouch','橙','M'],
 ['手术薄膜','手术薄膜',280,240,18,'pouch','绿'],
 ['达芬奇机器人辅助器械-2','辅助器械-2',600,210,40,'wrap','青'],
 ['一次性使用手术衣','一次性手术衣',400,300,100,'bag','蓝'],
 ['一次性使用吸引引流管','吸引引流管（长袋）',300,50,10,'tube','蓝','长袋'],
 ['医用缝合针','缝合针 13×24',100,50,8,'needle','青','13×24'],
 ['医用缝合针','缝合针 10×28',100,50,8,'needle','青','10×28'],
 ['腔镜等离子单件','腔镜等离子单件',150,70,10,'tube','靛','特卫强'],
 ['一次性撬卡','一次性撬卡',300,150,40,'trocar','紫'],
 ['倒刺缝线','2-0 倒刺缝线',100,50,3,'needle','靛','2-0'],
 ['美外可吸收缝线','3-0 美外可吸收缝线',100,100,3,'thread','玫','3-0'],
 ['穿刺器外鞘','穿刺器外鞘（四件套）',380,190,52,'wrap','蓝','×4']
]
const id=n=>'M'+String(n).padStart(3,'0')
const paints={青:'#136b75',蓝:'#1b60b8',绿:'#087f60',红:'#a1173e',紫:'#643c9d',玫:'#a73377',靛:'#183d82',橙:'#a05c16'}
const ink='#142f48',paper='#f7fbfb'
function text(c,s,x,y,size,width,fill=ink,style=700){
  c.fillStyle=fill;c.textAlign='left';c.textBaseline='middle'
  c.font=style+' '+size+'px "Microsoft YaHei", sans-serif';c.fillText(s,x,y,width)
}
function stripe(c,x,y,w,h,n,color){
  c.fillStyle=color
  for(let j=0;j<45;j++)c.fillRect(x+w*j/45,y,w*(.23+((j*j+7*j+n*j)%11)*.059)/45,h)
}
export function parcels(M,shape){
 const {T,box,group,tube,plate,canvasMap}=M
 const print=(parent,map,x,y,z,w,h,unlit=false)=>{
   const obj=new T.Mesh(new T.PlaneGeometry(w,h),unlit?new T.MeshBasicMaterial({map}):new T.MeshStandardMaterial({map}))
   parent.add(obj);obj.position.set(x,y,z);return obj
 }
 function label(n){
   const [name,short,w,h,d,type,pig,sz='']=sealedStock[n-1],color=paints[pig],cloth=type==='wrap'
   return canvasMap(768,Math.max(160,Math.round(768*h/w)),(c,W,H)=>{
     c.scale(W/768,H/400)
     c.fillStyle=cloth?color:paper;c.fillRect(0,0,768,400)
     if(cloth){
       // Woven wrap and diagonally printed tape strips, including both edges.
       c.fillStyle='#ffffff22'
       for(let y=0;y<400;y+=5)for(let x=y%2*2;x<768;x+=5)c.fillRect(x,y,1.45,2)
       const tape=(x,y,sx,sy)=>{
         c.save();c.translate(x,y);c.scale(sx,sy);c.fillStyle='#d9ddd3';c.fillRect(0,0,30,106)
         c.fillStyle='#223441'
         for(let k=0;k<4;k++){c.beginPath();c.moveTo(0,k*22+4);c.lineTo(30,k*22+24);c.lineTo(30,k*22+29);c.lineTo(0,k*22+9);c.fill()}
         c.restore()
       }
       for(let x of [104,366,635])tape(x,n===20?0:400,1,n===20?1:-1)
       for(let x of [0,768])for(let y of (n===21?[64,272]:[168])){c.save();c.translate(x,y);c.rotate(-Math.PI/2);tape(0,0,1,x===0?1:-1);c.restore()}
       c.fillStyle='#0c1c3555';c.fillRect(186,129,405,157);c.fillStyle=paper;c.fillRect(181,124,405,157)
       text(c,name,198,166,40,372)
       text(c,id(n)+'    /    '+(sz||'封装'),198,216,24,207,color)
       text(c,w+' × '+h+' × '+d+' mm',198,255,18,207,ink,400)
       stripe(c,423,206,145,55,n,ink)
       return
     }
     const g=c.createLinearGradient(0,0,768,380)
     ;['#a8c5d2','#eef5fa','#ffffff','#d4e5ec','#f5f9fb','#d5e4ef'].forEach((v,i)=>g.addColorStop(i*.2,v))
     c.fillStyle=g;c.fillRect(0,0,768,400)
     c.strokeStyle='#ffffffa0';c.lineWidth=1
     for(let x of [6,730])for(let j=0;j<10;j++){c.beginPath();c.moveTo(x+3*j,3);c.lineTo(x+3*j,398);c.stroke()}
     for(let y of [6,383]){c.strokeStyle='#849eb333';c.strokeRect(4,y,760,11)}
     if(type==='bag'){
       for(let i=0;i<3;i++){c.fillStyle=['#b72647','#2461c4','#0a995d'][i];c.fillRect(85+i*33,38,25,289-i*71)}
     }else if(type==='thread'||type==='foil'){
       const b=c.createLinearGradient(40,35,700,300)
       b.addColorStop(0,'#7c9abe');b.addColorStop(.32,'#dae9f8');b.addColorStop(.63,'#94afc6');b.addColorStop(1,'#eaf2ff')
       c.fillStyle=type==='foil'?b:pig==='玫'?'#e493c4':paper;c.fillRect(58,43,652,318)
       c.fillStyle=color;c.fillRect(58,331,652,30)
     }else{
       c.strokeStyle=color;c.lineWidth=3;c.strokeRect(63,56,642,284)
     }
     const left=type==='bag'?210:92, span=672-left
     c.fillStyle=color;c.fillRect(left,78,119,48);text(c,id(n),left+9,104,33,100,'white')
     text(c,'OR   •   TRAINING',left+142,105,22,span-148,color)
     text(c,name,left,181,w/h>2.5?76:59,span,color)
     text(c,sz||short,left,255,49,span*.55,ink)
     text(c,w+' × '+h+' × '+d+' mm',left,306,24,span*.56,color,500)
     stripe(c,471,231,193,58,n,ink)
     text(c,'SIM  '+id(n)+'   /   封装',471,310,19,195,ink)
     // A few soft ridges in the heat-sealed film, kept clear of the main print.
     for(let i=0;i<24;i++){
       let x=44+Math.sin(i*203+n)*32,y=(i*71+n*9)%400
       if(i%2)x=768-x
       c.fillStyle=i%3?'#ffffff50':'#53768d20';c.beginPath();c.moveTo(x,y);c.lineTo(x+(x>380?-1:1)*24,y+39);c.lineTo(x+5,y+5);c.fill()
     }
   })
 }
 // Two matching rippled skins share a welded perimeter and a flattened seal.
 function pillow(p,n,w,h,d,map){
    const density=w>.24?28:18,rows=Math.max(10,Math.ceil(density*h/w))
    for(const sign of [-1,1]){
      const geo=new T.PlaneGeometry(w,h,density,rows), a=geo.attributes.position
      for(let i=0;i<a.count;i++){
        const u=geo.attributes.uv.getX(i),v=geo.attributes.uv.getY(i)
        const x=2*u-1,y=2*v-1,dx=1-Math.abs(x),dy=1-Math.abs(y)
        const seam=Math.min(dx,dy)
        const fill=Math.min(dx/.18,1)*Math.min(dy/.25,1)
        const wave=Math.sin(33*u+2*n+5*v)+.51*Math.sin(v*42+8*u+n)+.25*Math.sin(23*v+17*u+n)
        const edge=Math.max(0,1-3*seam)
        const depth=(1-.05*(x*x+y*y))*Math.sin(fill*Math.PI/2)*.49
        const round=Math.max(0,1-dx/.15-dy/.3)
        const pinch=Math.min(w,h)*.025*round
        const off=Math.min(.008,d*.19)
        a.setXYZ(i,x*(w/2-pinch)-Math.min(w*.003,off)*edge*wave,y*(h/2-pinch)+Math.min(h*.005,off)*edge*wave,
          d*depth*sign+wave*off*(.086+edge*.36))
      }
      if(sign<0){const ix=geo.index.array;for(let j=0;j<ix.length;j+=3){const a=ix[j+1];ix[j+1]=ix[j+2];ix[j+2]=a}}
      geo.computeVertexNormals()
      p.add(new T.Mesh(geo,new T.MeshStandardMaterial(sign===1?{map}:{color:0xc7dce6})))
    }
 }
 const clear=canvasMap(128,128,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,128,59)
   for(const [k,v] of [[0,.22],[.07,.52],[.1,.15],[.46,.075],[.55,.28],[.59,.08],[.91,.14],[1,.41]])g.addColorStop(k,'rgba(210,241,255,'+v+')')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   c.strokeStyle='#ffffff89';c.lineWidth=2;c.strokeRect(2,2,w-4,h-4)
 })
 function blister(p,n,w,h,d,type,color,spec,name){
   const pale=0xd4e4ed,chrome=0x778899,purple=0x523c93
   const tint=parseInt(color.slice(1),16),lid=M.mat(0xffffff,{map:clear,transparent:true})
   box(p,[0,0,-d*.46],[w,h,d*.08],pale,.0015)
   const holder=group(p,[0,-h*.068,-d*.05])
   box(holder,[0,0,0],[w*.94,h*.75,d*.97],lid,Math.min(h*.1,d*.25))
   if(type==='clips'){
     const tip=n===24?0x734acc:0xb99c42
     box(holder,[0,0,-.006],[.045,.047,.009],0x343154,.0035)
     for(const s of [-1,1]){
       box(holder,[s*.021,0,0],[.0035,.046,.011],tip,.001)
       for(const b of [-1,1])tube(holder,[s*.020,b*.02,.003],[s*.020,b*.02,.006],.0012,pale)
     }
     for(let i=-3;i<=3;i++){
       box(holder,[0,i*.006,0],[.038,.0036,.004],chrome)
       box(holder,[0,i*.006,.003],[.019,.004,.008],tip,.0014)
     }
   }else if(type==='trocar'){
     for(let [a,b,r,c] of [[-.128,-.107,.016,M.white],[-.107,-.071,.017,purple],[-.071,.062,.009,0xb5bfd2],[.062,.083,.006,0x8496b9]]){
       tube(holder,[a,.021,0],[b,.021,0],r,c)
     }
     tube(holder,[-.095,.02,0],[-.095,-.011,0],.005,purple)
     tube(holder,[-.108,-.028,0],[.102,-.028,0],.007,chrome)
     tube(holder,[.093,-.028,0],[.123,-.028,0],.017,M.white)
     box(holder,[.116,-.028,.016],[.017,.017,.002],0x28314f)
     for(const s of [-1,1])box(holder,[s*.04,0,.015],[.011,.095,.004],lid,.002)
   }else{
     tube(holder,[-.059,0,0],[.064,0,0],.014,pale)
     for(let i=0;i<26;i++)box(holder,[-.054+i*.0044,0,.014],[.00055,i%5===0?.01:.005,.0005],0x172e55)
     tube(holder,[-.093,0,0],[-.058,0,0],.005,M.white)
     for(const x of [-.093,-.059])tube(holder,[x,0,0],[x+.002,0,0],.016,M.white)
     tube(holder,[.06,0,0],[.077,0,0],.006,chrome,.003)
     tube(holder,[.077,0,0],[.091,0,0],.004,tint)
   }
   plate(p,[0,h*.397,-d*.39],[w*.88,h*.154],id(n)+'   '+name+'   '+spec,color)
 }
 for(let i=0;i<sealedStock.length;i++){
    const n=i+1,[name,short,width,height,depth,type,pig,sz='']=sealedStock[i]
    const w=width/1000,h=height/1000,d=depth/1000,color=paints[pig]
    shape((i<30?'pkg':'')+id(n),p=>{
       if(['trocar','clips','syringe'].includes(type)){blister(p,n,w,h,d,type,color,sz,name);return}
       const map=label(n)
       if(type==='wrap'){
         const tint=parseInt(color.slice(1),16)
         box(p,[0,0,0],[w,h,d*.99],tint,.006)
         print(p,map,0,0,d*.501,w-.004,h-.004)
         box(p,[0,-h*.46,-d*.50],[w*.97,.012,.002],tint,.0008)
         for(let x of [-.346,0,.346]){
            const y=n===20?1:-1
            box(p,[x*w,y*h*.5,0],[w*.039,.0013,d],0xd6dedb)
            box(p,[x*w,y*h*.419,-d*.501],[w*.039,.165*h,.001],0xd6dedb)
         }
       }else pillow(p,n,w,h,d,map)
    })
 }
 // The forty labels are one atlas to keep each rack to two render batches.
 const signs=canvasMap(1536,1280,(c,W,H)=>{
    for(let n=0;n<40;n++){
      const x=n%2*768,y=(n>>1)*64
      c.fillStyle='#f8fbfb';c.fillRect(x,y,768,64)
      c.fillStyle=n<10?'#0e796e':n<20?'#2c5689':'#855231'
      c.fillRect(x+3,y+3,146,58)
      text(c,id(n+1),x+17,y+35,42,120,'#fff')
      text(c,sealedStock[n][1],x+170,y+35,44,503)
      stripe(c,x+696,y+12,62,40,n,ink)
    }
 })
 shape('pkgShelves',p=>{
   const side=group(p,[-4.5,0,.95]);side.rotation.y=Math.PI/2
   const beam=0x68838f, dark=0x244356
   for(let x of [-.705,.705])for(let z of [-.279,.279]){
      box(side,[x,1.15,z],[.044,2.29,.044],beam,.005)
      box(side,[x,.03,z],[.068,.06,.068],dark,.006)
      if(z>0)for(let i=0;i<24;i++)box(side,[x,.088+i*.091,z+.022],[.009,.032,.002],dark)
   }
   for(let i=0;i<6;i++){
     let y=.19+i*.405
     box(side,[0,y,0],[1.422,.045,.65],M.white,.009)
     box(side,[0,y,.33],[1.42,.041,.013],M.blue)
     if(i<5)box(side,[0,y+.174,-.303],[1.414,.336,.028],0x889fa8)
   }
   plate(side,[0,2.346,.23],[1.334,.176],'补 充 备 物    /    31 — 40','#235969')
   for(let i=0;i<40;i++){
      const ext=i>=30, cols=ext?2:6, index=ext?i-30:i
      const x=(ext?0:-2.41)+(index%cols-(cols-1)*.5)*.65
      const g=group(ext?side:p,[x,.19+(4-Math.floor(index/cols))*.405,ext?0:-1.86])
      const [,,w,h,d]=sealedStock[i],big=h>=300
      const q=big?65:23, y0=.195-.0005*(h*Math.cos(q*Math.PI/180)+d*Math.sin(q*Math.PI/180))
      // Small sterile pouches sit on individual display stands, packs on shallow trays.
      const span=Math.max(.198,w*.001)
      box(g,[0,.037,.007],[.607,.026,.578],0xa2bac5,.006)
      if(y0>.05){
        box(g,[0,(y0+.043)/2,.048],[span*.64,y0-.043,.124],0x7396a6)
        box(g,[0,y0-.006,.086],[span*.93,.014,.217],M.pale,.004)
      }
      if(!big){
        const rest=group(g,[0,.195,.094-d*.0005-.013]);rest.rotation.x=-.40143
        box(rest,[0,0,0],[span*.87,Math.max(.113,.001*h+.019),.009],0x6c919f,.003)
      }
      box(g,[0,.028,.331],[.616,.073,.016],dark,.005)
      const sign=print(g,signs,0,.028,.340,.597,.059,true)
      const uv=sign.geometry.attributes.uv
      for(let j=0;j<uv.count;j++)uv.setXY(j,(i%2+uv.getX(j)*.992+.004)*.5,1-((i>>1)+.025+.95*(1-uv.getY(j)))/20)
   }
 })
}

