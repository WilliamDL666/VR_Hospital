import {panel,floor,ceiling} from './rooms.mjs'

// Measured internal room dimensions in metres. All room records and barriers
// use Unity X/Z. Convert once at the boundary to the mesh writer's -Z axis.
export function deck(M,shape) {
 const {group,box,plate,mat,white,tube,mint,cart,imageMat}=M
 const pi=Math.PI, W=30.57,D=20.195, H=3.6
 const rooms=[],blocks=[], rows=[
   {south:2.7,north:9.872,widths:[7.407,7.327,7.168,7.948],names:['男更衣间','换鞋区','女更衣间','机器人手术室 01']},
   {south:12.772,north:D,widths:[7.407,7.206,7.289,7.948],names:['手术室 02','手术室 03','无菌室','手术室 04']}
 ]
 const teal=0x245c6d, steel=0x91a4af,light=mat(0xf3ffff,{emissive:0xf7ffff})
 const round=n=>Math.round(n*100000)/100000
 const theatre=i=>i===3||i===4||i===5||i===7
 for(const row of rows){
   let x=0
   row.wall=round((W-row.widths.reduce((n,a)=>n+a,0))/3)
   row.widths.forEach((w,i)=>{
     rooms.push({name:row.names[i],x:round(x+w*.5),z:round((row.south+row.north)*.5),w,d:round(row.north-row.south)})
     x+=w+row.wall
   })
 }
 const halls=[1.25,11.322]
 shape('deck',p=>{
   function obstacle(x,z,w,d){blocks.push({x:round(x),z:round(z),w:round(w),d:round(d)})}
   // The local +Z side of a horizontal segment faces south. For vertical
   // walls a quarter turn maps local +Z to east, and local X to north.
   function partition(vertical,fixed,start,end,depth,plus,minus,opening=null) {
     const mid=(start+end)/2, yaw=vertical?pi/2:0
     const g=group(p,vertical?[fixed,0,-mid]:[mid,0,-fixed])
     g.rotation.y=yaw
     function run(lo,hi){
       if(hi-lo<.0001)return
       const width=hi-lo, c=(lo+hi)/2, x=c-mid
       if(vertical)obstacle(fixed,c,depth,width)
       else obstacle(c,fixed,width,depth)
       if(plus!=null)panel(g,x,depth/2,0,width,H,plus)
       if(minus!=null)panel(g,x,-depth/2,pi,width,H,minus)
       // Continuous closure of the core at intersections and in plan view.
       box(g,[x,(H-.01)/2,0],[width,H-.01,depth-.014],0xc5d0d5)
       box(g,[x,H-.001,0],[width,.018,depth+.004],0x8199a5)
       if(!vertical && (Math.abs(fixed-9.972)<.001||Math.abs(fixed-2.6)<.001||Math.abs(fixed-12.672)<.001) && width>1.2){
         const z=(fixed===9.972?-1:1)
         const rail=group(g,[x,.809,z*depth/2])
         if(z===-1)rail.rotation.y=pi
         const span=width-.24
         for(let i=0,n=Math.ceil(span/1.15);i<=n;i++)
           box(rail,[(span-.16)*(i/n-.5),-.025,.066],[.05,.092,.087],steel)
         box(rail,[0,0,.107],[span,.074,.059],0x538596,.012)
         box(rail,[0,.034,.109],[span-.02,.011,.056],0x98bfc6)
       }
     }
     if(!opening){run(start,end);return}
     const {center,width,front,back}=opening
     const half=width/2
     run(start,center-half);run(center+half,end)
     const arch=group(g,[center-mid,0,0])
     box(arch,[0,(H+2.39)*.5,0],[width,H-2.39,depth],0xcbdadd)
     box(arch,[0,2.364,0],[width+.124,.106,depth+.121],teal,.009)
     box(arch,[0,2.32,0],[width,.036,depth+.071],steel)
     box(arch,[0,-.008,0],[width,.018,depth+.003],0xafc2c6)
     for(const s of [-1,1]){
       box(arch,[s*(half+.021),1.17,0],[.071,2.34,depth+.117],teal,.009)
       box(arch,[s*(half-.022),1.17,0],[.023,2.34,depth+.066],0x97aeb7)
       box(arch,[s*(half+.019),.174,0],[.074,.348,depth+.125],steel)
       const sign=group(arch,[0,2.573,s*depth/2])
       sign.rotation.y=s<0?pi:0
       box(sign,[0,0,.03],[width+.099,.293,.073],0xebf3f5,.012)
       plate(sign,[0,0,.07],[width+.048,.242],s===1?front:back,'#215969')
       box(sign,[0,-.174,.063],[.254,.056,.047],0x173241)
       box(sign,[0,-.174,.089],[.174,.012,.009],mint)
     }
   }
   // Exterior. The separately assembled entry scanner and split doors span
   // the entire opening directly south of the shoe exchange.
   partition(false,-.10,0,W,.20,null,false)
   partition(false,D+.10,0,W,.20,false,null)
   for(const s of [-1,1]){
     const x=s===1?W+.10:-.10
     for(const [lo,hi,isOR] of [[0,2.6,false],[2.6,9.972,s>0],[9.972,12.672,false],[12.672,D,true]])
       partition(true,x,lo,hi,.2,s===1?null:isOR,s===1?isOR:null)
   }
   const entry=rooms[1]
   partition(false,2.6,0,entry.x-entry.w/2,.20,false,false)
   partition(false,2.6,entry.x+entry.w/2,W,.20,false,false)
   for(let i=0;i<rooms.length;i++){
     const r=rooms[i], row=rows[i<4?0:1],k=i%4
     const left=r.x-r.w/2, right=r.x+r.w/2
     const p0=k===0?0:left-row.wall/2,p1=k===3?W:right+row.wall/2
     const room=group(p,[r.x,0,0])
     floor(room,r.w,r.d,-r.z,theatre(i))
     if(i===1)partition(false,9.972,p0,p1,.2,false,false)
     else{
       const front=i<4?'洁 净 走 廊':r.name, back=i<4?r.name:'洁 净 走 廊'
       const width=i===0||i===2?1.35:1.6
       const center=i===0?left+1.04:i===2?right-1.04:r.x
       partition(false,i<4?9.972:12.672,p0,p1,.20,i<4&&theatre(i),i>=4&&theatre(i),{center,width,front,back})
     }
     if(k<3){
       let op=null
       if(i===0||i===1)op={center:8.9,width:1.35,front:r.name,back:rooms[i+1].name}
       partition(true,right+row.wall/2,row.south,row.north,row.wall,theatre(i+1),theatre(i),op)
     }
   }
   const vinyl=imageMat('floor',2)
   for(let i=0;i<halls.length;i++){
     const z=halls[i]
     const g=group(p,[0,0,-z])
     for(let b=0;b<12;b++)box(g,[(b+.5)*W/12,-.079,0],[W/12,.158,2.5],vinyl)
     for(const side of [-1,1]){
        const end=group(g,[side>0?W:0,0,0])
        end.rotation.y=-side*pi/2
        box(end,[0,1.725,.067],[1.72,.506,.082],teal,.013)
        plate(end,[0,1.782,.11],[1.59,.278],i?'洁 净 走 廊':'麻醉手术部','#215969')
        plate(end,[0,1.585,.11],[1.59,.113],i?'CLEAN   CORRIDOR':'OPERATING   SUITE','#215969','#9edacc')
        box(g,[W*.5,.001,side*.986],[W,.002,.068],i?0x478694:0x769199)
        box(g,[W*.5,.001,side*1.056],[W,.002,.013],0xa7bfc5)
     }
   }
   const trolley=cart(p,[9.032,0,-10.546])
   for(let j=0;j<3;j++){
      box(trolley,[.017,.967+j*.088,0],[.59,.087,.374],j%2?0x65aab2:0x97c0ca,.017)
      for(const s of [-1,1])box(trolley,[s*.18,.967+j*.088,.19],[.046,.087,.012],white)
   }
   obstacle(9.032,10.546,1.05,.65)
 })
 shape('roof',p=>{
   rooms.forEach((r,i)=>{
     const g=group(p,[r.x,0,-r.z])
     ceiling(g,r.w,r.d,0,H,false)
   })
   for(const z of halls){
     const g=group(p,[W/2,H,-z])
     box(g,[0,.061,0],[W,.122,2.500],0xe5eef0)
     for(let i=1;i<40;i++)box(g,[W*(i/40-.5),-.002,0],[.009,.009,2.5],steel)
     for(let s of [-1,1])box(g,[0,-.002,s*.379],[W,.009,.009],steel)
     for(let i=0;i<10;i++){
       const x=W*((i+.5)/10-.5)
       box(g,[x,-.023,0],[1.515,.045,.734],steel)
       box(g,[x,-.049,0],[1.462,.029,.663],light)
       box(g,[x,-.069,0],[.017,.015,.671],white)
       for(let s of [-1,1])tube(g,[x,0,s*.827],[x,-.046,s*.827],.113,white,.085)
     }
   }
 })
 return {rooms,blocks}
}

