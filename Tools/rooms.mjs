import {box,group,tube,curve,plate,mat,imageMat,metal,ink,white,pale,mint,shadow} from './model.mjs'
import {linen} from './tailoring.mjs'
import {dispenser} from './fittings.mjs'
const pi=Math.PI,al=0xacbbc3,teal=0x257883,steel=()=>imageMat('steel'),lamp=mat(0xf2ffff,{emissive:0xefffff})
export function panel(p,x,z,a,w,h,or=false){
 const g=group(p,[x,0,z]);g.rotation.y=a
 box(g,[0,h/2,-.058],[w,h,.112],or?0xa0b8c3:0xe2ebe9)
 box(g,[0,.063,.013],[w,.126,.038],or?0x405a6d:0x668894)
 box(g,[0,.115,.033],[w,.012,.015],0xabc6ca)
 box(g,[0,.032,.046],[w,.065,.047],0x506a76,.013)
 box(g,[0,.975,.014],[w,or?.24:.149,.036],or?0x3a627d:0x78a6b2)
 box(g,[0,.954,.036],[w,.013,.011],or?0x345569:0x65959f)
 box(g,[0,1.043,.032],[w,.013,.009],or?0x4f7389:0xbcd5d8)
 box(g,[0,h-.051,.036],[w,.102,.075],0xd4e2e4)
 box(g,[0,h-.094,.085],[w,.014,.024],lamp)
 for(let i=1,N=Math.ceil(w/1.13);i<N;i++)box(g,[w*(i/N-.5),h/2,0],[.005,h,.004],or?0x7993a0:0xb4c9cb)
 return g
}
export function ceiling(p,w,d,z,h,or){
 const g=group(p,[0,h,z]);box(g,[0,.06,0],[w+.03,.12,d+.03],or?0xa0b4bf:0xe2ecee)
 const n=Math.round(w/.72),m=Math.round(d/.72)
 for(let i=1;i<n;i++)box(g,[w*(i/n-.5),-.003,0],[.012,.012,d],al)
 for(let i=1;i<m;i++)box(g,[0,-.003,d*(i/m-.5)],[w,.012,.012],al)
 for(let i of [1,Math.floor(n*.5)-1,n-3])for(let j=1;j<m;j+=3){
   const x=w*((i+1)/n-.5),t=d*((j+.5)/m-.5)
   if(or&&Math.abs(x)<2.1&&Math.abs(t+z-0.55)<2.35)continue
   const a=w*2/n,b=d/m
   box(g,[x,-.028,t],[a,.05,b],0x879fa8,.013)
   box(g,[x,-.053,t],[a-.042,.022,b-.041],white,.009)
   box(g,[x,-.068,t],[a-.1,.02,b-.098],lamp)
   for(const f of [-.14,0,.14])box(g,[x,-.079,t+f],[a-.1,.006,.012],0xd2e5e6)
 }
 for(const x of [-w*.23,w*.23]){
   for(const k of [-1,1]){
     const t=d*.32*k
     box(g,[x,-.018,t],[.63,.04,.49],0x76919c)
     for(let i=-6;i<=6;i++)box(g,[x,-.045,t+i*.035],[.59,.019,.019],0xc2d0d6)
   }
   tube(g,[x,-.009,0],[x,-.052,0],.112,white)
   tube(g,[x,-.05,0],[x,-.08,0],.095,0xa1b2b9,.065)
 }
}
export function floor(p,w,d,z,or=false){
 const base=imageMat('floor',Math.ceil(w/1.35))
 box(p,[0,-.079,z],[w,.158,d],base)
 // Heat-welded sheet flooring with a border inlay.
 for(let s of [-1,1]){
   box(p,[s*(w/2-.18),.001,z],[.039,.002,d-.36],or?0x507789:0x81a3a6)
   box(p,[0,.001,z+s*(d/2-.18)],[w-.32,.002,.039],or?0x507789:0x81a3a6)
 }
}
export function shellRoom(p,w,d,z,or=false){
 const h=3.6
 floor(p,w,d,z,or)
 for(const s of [-1,1]){
   panel(p,s*w/2,z,-s*pi/2,d,h,or)
   panel(p,0,z+s*d/2,s===1?pi:0,w,h,or)
 }
 ceiling(p,w,d,z,h,or)
}
export function singleDoor(p,x,z,angle,name,no){
 const g=group(p,[x,0,z]);g.rotation.y=angle;g.userData.split=name.includes('更衣间')?'sideDoors':'lockerDoors'
 box(g,[0,1.185,.079],[1.332,2.37,.14],0x536e7c,.016)
 box(g,[0,1.158,.147],[1.242,2.302,.061],0x95c4c6,.012)
 box(g,[0,.205,.196],[1.207,.35,.018],steel())
 box(g,[0,1.046,.191],[1.215,.149,.022],0x5d8b95)
 for(const s of [-1,1])box(g,[s*.638,1.179,.153],[.053,2.36,.067],steel())
 box(g,[.47,1.082,.207],[.087,.241,.044],steel(),.009)
 tube(g,[.472,1.078,.216],[.472,1.078,.282],.023,metal)
 tube(g,[.472,1.078,.282],[.287,1.078,.282],.018,al)
 for(let y of [.34,1.12,1.997]){
   tube(g,[-.604,y-.1,.179],[-.604,y+.094,.179],.012,metal)
   tube(g,[-.604,y+.019,.179],[-.604,y+.023,.179],.013,ink)
 }
 for(let s of [-1,1]){
   box(g,[s*.582,1.436,.179],[.009,1.628,.006],0x6896a1)
   for(let y of [.079,.313])tube(g,[s*.532,y,.201],[s*.532,y,.21],.008,0x5b737f)
 }
 box(g,[.133,2.211,.192],[.414,.104,.067],steel(),.013)
 tube(g,[-.018,2.211,.214],[-.018,2.211,.31],.027,metal)
 tube(g,[-.018,2.211,.304],[.416,2.363,.259],.011,0x516777)
 box(g,[.415,2.36,.212],[.089,.04,.122],metal,.005)
 box(g,[0,1.657,.193],[.692,.238,.046],0x255a6b,.015)
 plate(g,[0,1.656,.22],[.656,.172],name,'#21586a')
 box(g,[0,2.544,.09],[1.24,.246,.138],white,.021)
 plate(g,[0,2.544,.165],[1.179,.201],no,'#edf4f5','#1e6575')
 box(g,[.864,1.26,.066],[.143,.224,.116],white,.013)
 box(g,[.864,1.281,.13],[.12,.126,.02],ink)
 box(g,[.864,1.212,.14],[.091,.014,.006],mint)
}
export function lockerBank(p,x,z,theta,index,count=5){
 const g=group(p,[x,0,z]);g.rotation.y=theta
 const d=.391,w=count*d
 shadow(g,[0,.009,0],w+.55,1.13)
 box(g,[0,.057,0],[w-.047,.114,.441],0x566b79)
 if(index===3){
   // One full-depth compartment in the open locker. Retain the original bank footprint.
   const cx=(1-(count-1)*.5)*d,left=cx-d*.5,right=cx+d*.5
   box(g,[(-w*.5+left)*.5,1.028,0],[w*.5+left,1.844,.497],0x5c6c78)
   box(g,[(w*.5+right)*.5,1.028,0],[w*.5-right,1.844,.497],0x5c6c78)
   box(g,[cx,.572,0],[d,.928,.495],0x5c6c78)
   box(g,[cx,1.49,-.234],[d,.918,.023],0x678899)
   for(let v of [-1,1])box(g,[cx+.19*v,1.49,0],[.012,.915,.48],0x91a8b3)
 }else box(g,[0,1.028,0],[w,1.844,.497],0x5c6c78)
 box(g,[0,1.965,0],[w+.01,.036,.512],steel())
 for(const s of [-1,1])box(g,[s*(w/2-.008),1.017,.002],[.019,1.854,.507],steel())
 for(let i=0;i<count;i++)for(let j=0;j<2;j++){
   const k=2*i+j+1,a=group(g,[(i-(count-1)*.5)*d,.57+j*.917,.25])
   const open=index===3&&j===1&&i===1
   if(open){
     for(let y of [-.444,-.201,.442])box(a,[0,y,-.245],[.381,.019,.471],steel())
     for(let b=0;b<3;b++){
       const cloth=linen(a,[0,-.401+b*.071,-.182],.329,.305,.07,b===1?0x8bc3c5:0x318696,b*23)
       box(cloth,[.082,0,.152],[.053,.06,.006],pale)
     }
     box(a,[0,.419,-.099],[.332,.019,.114],lamp)
     tube(a,[-.178,.34,-.197],[.178,.34,-.197],.012,metal)
     for(let j=-1;j<=1;j++){
       const hanger=group(a,[j*.045,0,-.198])
       hanger.rotation.y=.57
       curve(hanger,[[.037,.323,0],[.017,.363,0],[-.018,.353,0],[-.015,.315,0],[0,.278,0]],.003,metal)
       curve(hanger,[[-.14,.182,0],[-.121,.219,0],[0,.273,0],[.121,.219,0],[.14,.182,0]],.007,j===-1?0x63b5b2:white)
       tube(hanger,[-.14,.182,0],[.14,.182,0],.006,j===-1?0x63b5b2:white)
     }
     const hanging=group(a,[-.089,0,-.098])
     hanging.rotation.y=.57
     linen(hanging,[0,.051,0],.131,.037,.264,0x28889a,4)
     for(let s of [-1,1])tube(hanging,[s*.054,.164,.019],[s*.054,-.054,.019],.002,0x72c3c2)
     const door=group(a,[-.192,0,0]);door.rotation.y=-1.21
     box(door,[.192,0,0],[.384,.908,.028],steel())
     box(door,[.192,0,.014],[.339,.848,.008],0x91a9b1)
     for(let y of [-.342,.342]){
       box(door,[.196,y,.021],[.275,.027,.009],steel())
       for(let x of [.094,.283])tube(door,[x,y,.024],[x,y,.03],.005,metal)
     }
     box(door,[.351,.014,.031],[.04,.142,.034],0x455d6a)
     plate(door,[.192,.337,-.015],[.137,.052],String(index*10+k).padStart(3,'0'),'#345765').rotation.y=pi
     for(let y of [-.315,.317])tube(door,[0,y-.042,.01],[0,y+.042,.01],.01,al)
     continue
   }
   box(a,[0,0,.018],[.383,.907,.032],steel())
   box(a,[0,.418,.035],[.371,.008,.004],0xcfdeda)
   for(let b=0;b<4;b++){
     box(a,[0,-.351+.022*b,.035],[.202,.009,.004],0x465862)
     box(a,[0,-.344+.022*b,.038],[.211,.005,.011],0x92abb5)
   }
   const s=(i%2?-.13:.13)
   box(a,[s,-.013,.045],[.061,.146,.025],0x294454)
   box(a,[s,-.006,.067],[.019,.113,.016],0xc8d3d9)
   for(let dz of [-.06,.052])box(a,[s,dz,.06],[.019,.015,.024],0xa8c0cb)
   box(a,[s,.084,.038],[.061,.024,.012],0x426070)
   for(let yy of [-.298,.281])box(a,[-Math.sign(s)*.19,yy,.029],[.009,.077,.012],0x617784)
   box(a,[0,.337,.034],[.148,.062,.003],0x8ea9b6)
   box(a,[s,.085,.049],[.047,.011,.01],k%4?0x59ded3:0xe2a349)
   plate(a,[0,.337,.036],[.137,.052],String(index*10+k).padStart(3,'0'),'#345765')
 }
}
export function changeRoom(p){
 for(let side of [-1,1]){
   for(let row=0;row<2;row++){
     const z=row===0?-.762:2.11
     lockerBank(p,side*2.016,z,-side*pi/2,(side<0?1:3)+row)
     if(row===1)lockerBank(p,side*.251,z,side*pi/2,side<0?5:6)
   }
 }
 singleDoor(p,2.51,-3.58,0,'洁净走廊','02   /   出口')
 singleDoor(p,-3.575,-2.549,pi/2,'换鞋区','01   /   入口')
 const g=group(p,[-.28,0,-3.399])
 box(g,[0,1.198,0],[1.495,2.29,.196],0x688794,.041)
 box(g,[0,1.198,.097],[1.388,2.195,.04],0x94bcc8,.012)
 for(let k of [-1,1]){
   box(g,[k*.66,1.28,.121],[.033,1.906,.032],lamp,.012)
   box(g,[k*.924,1.384,.019],[.246,.797,.134],white,.016)
   plate(g,[k*.924,1.681,.09],[.218,.144],k<0?'口罩':'帽子')
   dispenser(g,k)
 }
 box(g,[0,2.551,-.009],[1.452,.287,.114],0x21566a,.009)
 plate(g,[0,2.55,.054],[1.377,.226],'穿戴检查    /    02','#21566a')
 for(let s of [-1,1]){
   box(g,[s*.703,1.192,.113],[.023,2.164,.039],steel(),.007)
   box(g,[s*.503,.027,.403],[.079,.051,.341],0x52717a,.011)
   for(let u of [-1,1])tube(g,[s*.489,.18,.419+.09*u],[s*.535,.18,.419+.09*u],.012,metal)
 }
 box(g,[0,.323,.41],[1.29,.102,.378],steel(),.026)
 for(let x of [-.501,.501])box(g,[x,.146,.411],[.054,.292,.306],metal)
 for(let i=-3;i<4;i++)box(g,[i*.169,.378,.409],[.162,.018,.356],0x91b9bd,.007)
 shadow(g,[0,.008,.37],1.84,.974)
 for(let s of [-1,1])for(let k of [-1,1])box(p,[s*1.17,.003,k*1.44],[.033,.003,2.76],0x498e99)
}
export function supplyDetails(p){
 // Stainless replenishment counter, wrapped textiles, ampoule racks and small balance.
 const g=group(p,[4.522,0,2.016]);g.rotation.y=-pi/2
 shadow(g,[0,.008,0],3.78,1.6)
 for(let i=-1;i<2;i++){
   const a=group(g,[i*1.054,0,0])
   box(a,[0,.052,0],[1.02,.102,.68],0x536674)
   box(a,[0,.47,0],[1.047,.792,.72],0x758c97,.019)
   for(let s of [-1,1]){
     box(a,[s*.256,.367,.362],[.499,.531,.038],steel())
     tube(a,[s*.071,.306,.414],[s*.071,.512,.414],.009,white)
     for(let y of [.311,.511])tube(a,[s*.071,y,.381],[s*.071,y,.416],.01,metal)
     box(a,[s*.256,.757,.365],[.501,.213,.04],steel())
     box(a,[s*.256,.759,.408],[.213,.014,.047],al)
   }
   box(a,[0,.781,.386],[.477,.021,.005],0x647e89)
   for(let v of [-1,1])box(a,[v*.513,1.824,-.084],[.017,.819,.506],steel())
   box(a,[0,1.85,-.27],[1.047,.841,.207],0x6d818b)
   for(let y of [1.431,1.82,2.224])box(a,[0,y,-.075],[1.042,.035,.492],steel())
   for(let row of [1.454,1.84]){
     for(let j=0;j<6;j++){
       const x=(j-2.5)*.148
       if(i===1){
         tube(a,[x,row,0],[x,row+.167,0],.055,0x604432)
         tube(a,[x,row+.167,0],[x,row+.198,0],.055,0x6b5548,.03)
         tube(a,[x,row+.198,0],[x,row+.225,0],.039,white)
         tube(a,[x,row+.038,0],[x,row+.127,0],.056,0xdfeae6)
         for(let k of [0,1,2])tube(a,[x,row+.195+.008*k,0],[x,row+.199+.008*k,0],.041,0xc0d0d2)
         tube(a,[x,row+.118,0],[x,row+.129,0],.057,j%2?teal:0x5a85a0)
         plate(a,[x,row+.082,.057],[.064,.032],String(j+1).padStart(2,'0'),'#dfeae6','#174754')
       }else if(i===-1){
         box(a,[x,row+.12,0],[.139,.231,.274],j%2?0x8dbece:white,.005)
         box(a,[x,row+.188,.141],[.134,.021,.008],teal)
         plate(a,[x,row+.138,.14],[.105,.037],String(j+1).padStart(2,'0'),'#ecf4f4','#1b5368')
         for(let k=0;k<10;k++)box(a,[x-.042+k*.009,row+.061,.141],[k%2?.002:.004,.026,.005],0x204151)
       }
     }
     if(i===0)for(let j=0;j<3;j++){
       linen(a,[0,row+.043+.084*j,0],.761,.301,.085,j%2?0x4b859c:0x6eacbd,j*16)
       for(let x of [-.19,.19])box(a,[x,row+.043+j*.084,.153],[.058,.082,.012],white)
     }
   }
 }
 box(g,[0,.9,0],[3.21,.055,.793],steel(),.012)
 box(g,[0,1.051,-.327],[3.204,.244,.043],steel())
 box(g,[0,1.408,.106],[3.02,.019,.022],lamp)
 box(g,[0,1.009,0],[.47,.153,.416],white,.031)
 box(g,[0,1.018,.214],[.332,.093,.019],ink,.006)
 plate(g,[-.046,1.021,.229],[.169,.068],'0.00 g','#123949','#74e7cd')
 for(let i=0;i<3;i++)tube(g,[.083+i*.026,1.02,.22],[.083+i*.026,1.02,.228],.009,i===2?mint:metal)
 tube(g,[0,1.091,0],[0,1.116,0],.178,al)
 const sink=group(g,[1.024,.941,.02])
 box(sink,[0,0,0],[.754,.037,.476],metal,.014)
 box(sink,[0,.019,0],[.69,.014,.398],0x48636c,.006)
 box(sink,[0,.026,0],[.622,.004,.31],0x607982,.008)
 tube(sink,[0,.022,-.058],[0,.031,-.058],.055,al)
 tube(sink,[0,.031,-.058],[0,.033,-.058],.043,0x344952)
 for(let k=-2;k<=2;k++)box(sink,[k*.014,.034,-.058],[.005,.002,.063],metal)
 tube(sink,[0,-.02,-.265],[0,.072,-.265],.038,metal)
 tube(sink,[0,.311,-.059],[0,.262,-.059],.028,metal)
 for(let s of [-1,1]){
   tube(sink,[s*.188,-.015,-.265],[s*.188,.068,-.265],.03,metal)
   tube(sink,[s*.188,.068,-.265],[s*.188,.081,-.265],.032,s<0?0x419ac1:0xb57166)
   tube(sink,[s*.188,.064,-.265],[s*.188,.064,-.176],.008,al)
 }
 curve(sink,[[0,.011,-.265],[0,.322,-.265],[0,.401,-.15],[0,.364,-.059],[0,.311,-.059]],.019,al)
 for(let i=0;i<4;i++){
   box(g,[-1.058,.983+i*.105,.021],[.726,.106,.449],0x6399a5,.021)
   box(g,[-1.058,.982+i*.105,.245],[.108,.105,.008],white)
 }
 for(let side of [-1,1])for(let z of [-2.051,1.93])box(p,[side*1.334,.003,z],[.035,.002,2.54],0x57858c)
}

