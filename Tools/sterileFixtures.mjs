import {box,group,tube,plate,shadow,metal,pale,white,navy,ink,mat,imageMat} from './model.mjs'
const brushed=()=>imageMat('steel'),slate=0x4d6b78
function caster(p,x,z){
 const w=group(p,[x,0,z])
 shadow(w,[0,.005,0],.223,.265)
 tube(w,[0,.109,0],[0,.153,0],.033,slate)
 tube(w,[0,.127,0],[0,.149,0],.038,metal)
 for(let s of [-1,1]){
   tube(w,[s*.031,.06,0],[s*.035,.06,0],.041,0x5b8595)
   box(w,[s*.037,.095,0],[.009,.077,.033],metal,.004)
   tube(w,[s*.036,.06,0],[s*.043,.06,0],.019,white)
   tube(w,[s*.043,.06,0],[s*.046,.06,0],.009,slate)
 }
 if(z>0){
   box(w,[0,.121,.067],[.072,.011,.059],slate,.005).rotation.x=.16
   box(w,[0,.129,.038],[.03,.015,.049],metal,.004)
   for(let k=-1;k<=1;k++)box(w,[0,.129-k*.002,.067+k*.012],[.056,.005,.004],0xa6cac7)
 }
}
export function fittedCart(p,positioning){
 const drawer=group(p,[0,.362,.005])
 // Two service drawers sit above the lower rack. Keep the counting and staging surfaces unobstructed.
 box(drawer,[0,0,0],[.879,.289,.551],0x68838d,.011)
 for(let i of [-1,1]){
   const y=i*.069
   box(drawer,[0,y,.281],[.856,.13,.022],brushed(),.011)
   box(drawer,[0,y,.292],[.438,.039,.01],slate,.005)
   for(let s of [-1,1])tube(drawer,[s*.143,y,.291],[s*.143,y,.325],.012,metal)
   tube(drawer,[-.158,y,.323],[.158,y,.323],.012,white)
   tube(drawer,[.364,y,.29],[.364,y,.299],.018,slate)
   tube(drawer,[.364,y,.299],[.364,y,.301],.012,white)
   box(drawer,[.364,y,.303],[.002,.014,.003],navy)
   box(drawer,[-.356,y,.293],[.084,.038,.005],0x156777)
   plate(drawer,[-.356,y,.296],[.078,.036],i<0?'02':'01','#155565')
 }
 for(let s of [-1,1]){
   // Rolled corner bumpers, swivel headset, axle pins and brake pedals.
   for(let v of [-1,1]){
     caster(p,s*.46,v*.26)
     for(let y of [.189,.539,.892]){
       tube(p,[s*.47,y-.017,v*.26],[s*.47,y+.021,v*.26],.053,0x396675)
       tube(p,[s*.47,y+.021,v*.26],[s*.47,y+.034,v*.26],.034,metal)
     }
     tube(p,[s*.47,.988,v*.26],[s*.47,1.016,v*.26],.029,0x305b64)
     tube(p,[s*.47,1.016,v*.26],[s*.47,1.022,v*.26],.02,metal)
     tube(p,[s*.47,1.022,v*.26],[s*.47,1.023,v*.26],.009,slate)
   }
   for(let y of [.813,.661]){
      tube(p,[s*.407,y,.314],[s*.407,y,.325],.007,white)
      box(p,[s*.407,y,.326],[.002,.009,.001],slate)
   }
   // Side lashing rails and crossbar clamps.
   tube(p,[s*.47,.676,-.26],[s*.47,.676,.26],.011,metal)
   tube(p,[s*.47,.676,-.193],[s*.47,.676,.193],.014,slate)
   for(let y of [.272,.453])box(p,[s*.441,y,0],[.006,.017,.465],0xb8cbd3)
 }
 box(p,[0,.559,.011],[.864,.009,.506],0xb5c8cf,.004)
 for(let i=0;i<12;i++)
   box(p,[-.374+i*.068,.567,.011],[.013,.005,.39],pale)
 if(!positioning){
   // Dynamic S01 trays start at 945 mm (C01 uses the unraised worktop).
   box(p,[0,.931,.052],[.949,.028,.416],brushed(),.008)
   for(let s of [-1,1])box(p,[s*.16,.953,.062],[.007,.035,.369],0xacc6ce,.004)
 }
}
export function workbench(g){
 const fabric=0x68c0c2
 shadow(g,[0,.005,0],2.073,1.47)
 // Embossed mat border and subtle registration marks. Top plane at 959 mm.
 for(let s of [-1,1]){
   box(g,[.782*s,.959,0],[.006,.0024,.896],fabric)
   box(g,[0,.959,.448*s],[1.56,.0024,.005],fabric)
   for(let t of [-1,1]){
     const x=s*.68,z=t*.38
     shadow(g,[x,.004,z],.25,.23)
     box(g,[x,.095,z],[.071,.041,.071],0x5c7e8a,.007)
     box(g,[x,.804,z],[.089,.028,.083],metal,.007)
     box(g,[s*.76,.959,t*.421],[.036,.002,.01],pale)
   }
   tube(g,[-.68,.211,s*.38],[.68,.211,s*.38],.021,metal)
 }
 for(let j=-35;j<=35;j++){
   let d=j%5?.012:.022
   box(g,[j*.02,.959,.446-d/2],[.0017,.002,d],fabric)
 }
 box(g,[0,.21,0],[1.386,.031,.757],brushed(),.014)
 box(g,[0,.239,-.369],[1.35,.039,.012],slate,.005)
 for(let i of [-1,1]){
   const x=i*.47
   box(g,[x,.862,.48],[.304,.044,.009],0x456a7c,.005)
   for(let t of [-1,1])tube(g,[x+t*.126,.862,.48],[x+t*.126,.862,.52],.009,metal)
   tube(g,[x-.132,.862,.517],[x+.132,.862,.517],.011,pale)
   tube(g,[i*.696,1.37,-.49],[i*.696,1.37,-.481],.007,metal)
 }
 box(g,[0,1.247,-.536],[1.36,.024,.085],slate,.005)
 box(g,[0,1.233,-.521],[1.315,.009,.039],mat(white,{emissive:0xbcf1ef}))
}
export function cabinetTrim(g,x,width){
 const cabinet=group(g,[x,0,-3.18])
 for(let s of [-1,1]){
   const bay=group(cabinet,[s*width*.248,0,0])
   for(let j=0;j<4;j++){
     const y=1.16+j*.28
     box(bay,[0,y,.42],[width*.399,.013,.017],0x6994a3)
     for(let k=-1;k<=1;k++){
       const pos=k*width*.112
       box(bay,[pos,y+.095,.421],[width*.074,.057,.004],0xe3eff5)
       box(bay,[pos,y+.112,.424],[width*.073,.018,.003],(j+k)%2?0x559394:0x41758c)
       for(let t=-1;t<=1;t++)box(bay,[pos+t*.029,y+.079,.425],[.009,.017,.003],slate)
     }
   }
   for(let y of [.16,.846,1.23,2.09]){
     box(bay,[s*.436,y,.372],[.013,.118,.015],metal)
     tube(bay,[s*.442,y-.048,.386],[s*.442,y+.048,.386],.01,slate)
   }
   for(let y of [.52,1.68]){
     const x=-s*width*.185
     for(let k of [-1,1])tube(bay,[x,y+k*.117,.36],[x,y+k*.117,.43],.012,metal)
     tube(bay,[x,y-.069,.43],[x,y+.069,.43],.015,pale)
     tube(bay,[x,y+.175,.361],[x,y+.175,.377],.022,ink)
     box(bay,[x,y+.175,.38],[.004,.027,.007],metal)
   }
   for(let k=0;k<4;k++)box(bay,[0,.195+k*.023,.364],[.356,.009,.004],0x7795a0)
   box(bay,[0,.812,.364],[.351,.097,.012],metal,.006)
   plate(bay,[0,.812,.371],[.339,.086],(x<0?'A':'B')+'  /  '+(s<0?'01':'02'),'#286074')
 }
}
export function shelfFrame(rack,w,rows,bottom){
 shadow(rack,[0,.004,.102],w*1.36,1.104)
 for(let s of [-1,1]){
   for(let t of [-1,1]){
     const x=s*w*.5,z=t*.28
     shadow(rack,[x,.004,z],.27,.24)
     box(rack,[x,.042,z],[.071,.084,.071],slate,.008)
     box(rack,[x,bottom+rows*.42,z],[.05,.013,.052],slate,.005)
   }
   tube(rack,[s*w/2,bottom+.01,-.228],[s*w/2,bottom+rows*.405-.011,.245],.009,metal)
   tube(rack,[s*w/2,bottom+.01,.227],[s*w/2,bottom+rows*.405-.011,-.234],.009,metal)
 }
 const lights=mat(0xcbfaf3,{emissive:0xe4fffb})
 for(let i=0;i<rows;i++){
   const y=bottom+i*.405
   // Continuous diffusion strips under the shelf lip, above the label holders.
   box(rack,[0,y+.322,.184],[w-.11,.009,.042],lights)
   for(let t of [-1,1]){
     box(rack,[t*w*.5,y,.302],[.059,.072,.026],slate,.004)
     tube(rack,[t*w*.5,y,.314],[t*w*.5,y,.32],.009,pale)
   }
 }
}

