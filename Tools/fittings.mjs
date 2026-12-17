// Close-up finishes on the entrance readers, the issuing desk and dressing dispensers.
import {T,box,group,tube,curve,plate,canvasMap,mat,shadow,imageMat,metal,white,pale,mint,ink,navy} from './model.mjs'
const lamp=mat(0x66f0df,{emissive:0x7fffea}), trim=0x3c5b6b
const text=(c,s,x,y,h,fill='#f2ffff')=>{
 c.font='bold '+h+'px LabCJK';c.fillStyle=fill;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)
}
function decal(p,pos,w,h,map){
 const label=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 p.add(label);label.position.set(...pos);return label
}
export function faceScreen(p){
 // Group local coordinates, face flush with the illuminated module. The animated scan bar stays separate.
 const base=group(p,[1.48,1.30,-1.492])
 const screen=canvasMap(384,560,(c,w,h)=>{
   const b=c.createLinearGradient(0,0,w,h);b.addColorStop(0,'#193e50');b.addColorStop(.6,'#092839');b.addColorStop(1,'#15405a')
   c.fillStyle=b;c.fillRect(0,0,w,h)
   c.strokeStyle='#72ced825';c.lineWidth=1
   for(let k=0;k<21;k++){
     if(k<12){c.beginPath();c.moveTo(16+k*32,59);c.lineTo(16+k*32,405);c.stroke()}
     if(k<11){c.beginPath();c.moveTo(12,69+k*32);c.lineTo(372,69+k*32);c.stroke()}
   }
   text(c,'模拟认证',86,31,27,'#80e7dd')
   c.fillStyle='#bcece8';for(let n=0;n<4;n++)c.fillRect(307+n*11,37-5*(n+1),7,5*(n+1))
   c.lineWidth=5;c.strokeStyle='#78e7de';c.fillStyle='#2b7380'
   c.beginPath();c.moveTo(69,350);c.bezierCurveTo(101,283,153,302,153,264)
   c.bezierCurveTo(118,235,110,186,120,143);c.bezierCurveTo(137,69,247,69,264,143)
   c.bezierCurveTo(274,186,266,235,231,264);c.bezierCurveTo(231,302,283,283,315,350)
   c.stroke();c.lineTo(69,350);c.fill()
   c.fillStyle='#82ede4'
   for(let i=0;i<11;i++){
      let t=i/10*Math.PI
      c.beginPath();c.arc(192+60*Math.cos(t),183+78*Math.sin(t),4,0,Math.PI*2);c.fill()
   }
   for(let x of [166,218])for(let i=-1;i<2;i++){
     c.beginPath();c.arc(x+i*10,167+.7*Math.abs(i),4.7,0,2*Math.PI);c.fill()
   }
   c.fillRect(190,184,4,21);c.fillRect(173,228,38,4)
   c.fillStyle='#144458';c.fillRect(0,409,w,151)
   text(c,'人脸识别',192,450,42)
   text(c,'请正对识别区',192,509,25,'#b5d6e0')
   c.fillStyle='#b8e1ee10';c.beginPath();c.moveTo(0,74);c.lineTo(344,0);c.lineTo(0,273);c.fill()
 })
 decal(base,[0,0,.001],.303,.46,screen)
 for(let sign of [-1,1]){
   const x=.071*sign
   tube(base,[x,.264,-.032],[x,.264,.006],.016,trim)
   tube(base,[x,.264,.006],[x,.264,.008],.011,sign===1?ink:lamp)
   for(let i=0;i<5;i++)box(base,[sign*(.08+i*.013),-.274,-.024],[.005,.017,.003],ink)
 }
 box(base,[0,-.271,-.022],[.11,.006,.003],lamp)
}
export function staffReader(p){
 const g=group(p,[-1.499,1.337,3.3725])
 box(g,[0,.049,.002],[.254,.184,.004],0x1b4755)
 for(const sign of [-1,1]){
   box(g,[.116*sign,.048,.005],[.003,.114,.003],0x72c9cc)
   for(let i=0;i<4;i++)box(g,[sign*(.067+.013*i),-.167,.002],[.006,.015,.004],trim)
   for(let y of [.16,-.162])tube(g,[sign*.132,y,-.005],[sign*.132,y,.001],.006,metal)
 }
 box(g,[0,-.014,.01],[.114,.05,.005],white,.004).rotation.z=.05
 box(g,[0,-.008,.013],[.111,.012,.002],0x318b94).rotation.z=.05
 for(let i=-4;i<=4;i++)box(g,[.018+.006*i,-.024,.014],[i%2?.002:.004,.012,.002],trim)
 tube(g,[0,-.165,0],[0,-.165,.006],.013,lamp)
}
export function issueDesk(g){
 shadow(g,[0,.005,.07],5.03,.962)
 box(g,[0,.887,.273],[4.085,.018,.05],trim)
 box(g,[0,.882,.29],[4.034,.01,.01],lamp)
 for(let i=0;i<2;i++){
    const x=-1.296+i*1.112
    // Two slightly sunken handover pans seat the folded garments.
    box(g,[x,.964,.064],[.595,.007,.411],i?0x6aa0ba:0x61afa8,.011)
    box(g,[x,.968,.064],[.554,.003,.377],0xc0d8e0)
    // Contact shading follows the picked-up garment in the player.
    for(let s of [-1,1]){
      box(g,[x+s*.292,.969,.059],[.012,.016,.401],metal,.005)
      box(g,[x+s*.404,.846,.292],[.011,.097,.006],i?0x82ade8:mint)
    }
    box(g,[x,.84,.281],[.889,.136,.011],trim,.005)
 }
 // Staff-side touchscreen with queue indicators and its detachable cable. 
 const terminal=group(g,[1.497,.962,-.063]);terminal.rotation.y=-.235
 box(terminal,[0,.012,0],[.34,.024,.232],metal,.011)
 tube(terminal,[0,.015,-.03],[0,.247,-.068],.022,trim)
 const screen=group(terminal,[0,.252,-.054]);screen.rotation.x=-.17
 box(screen,[0,0,0],[.492,.309,.049],navy,.019)
 box(screen,[0,0,.026],[.452,.27,.008],ink,.007)
 plate(screen,[0,.081,.032],[.424,.074],'02     消毒衣发放','#124352')
 for(let i=0;i<2;i++){
   box(screen,[-.193,-.001-i*.063,.032],[.008,.04,.004],i?0x68b1dc:mint)
   plate(screen,[.005,-.001-.063*i,.033],[.366,.052],i?'巡回护士    长袖':'洗手护士    短袖','#153147','#cce1e6')
 }
 for(let i=-6;i<=6;i++)box(screen,[i*.018,-.089,-.025],[.009,.041,.005],ink)
 curve(terminal,[[0,.135,-.043],[-.071,.021,-.04],[-.143,.013,.061],[-.219,.01,.096],[-.275,.006,.039]],.006,trim)
 tube(terminal,[-.275,.001,.039],[-.275,.007,.039],.019,navy)
 // Small clip board on the counter, in metres.
 const clip=group(g,[.579,.964,.005]);clip.rotation.set(-Math.PI*.5,0,.112)
 box(clip,[0,0,0],[.243,.34,.009],trim,.004)
 box(clip,[0,0,.006],[.218,.304,.005],white)
 box(clip,[0,.14,.01],[.107,.031,.008],metal,.004)
 plate(clip,[0,.094,.009],[.164,.031],'发放登记','#ebf5f5','#1b475c')
 for(let i=0;i<9;i++){
   box(clip,[0,.065-i*.022,.009],[.185,.001,.001],metal)
   for(let j=0;j<3;j++)box(clip,[-.084+j*.069,.058-i*.022,.009],[.006,.006,.001],i<4&&j===2?0x159987:pale)
 }
 tube(clip,[.061,-.104,.015],[.078,.054,.015],.005,0x236484)
 tube(clip,[.078,.054,.015],[.078,.062,.015],.005,metal,.001)
}
export function dispenser(g,k){
 const p=group(g,[k*.924,1.384,.086])
 // Ribbed magazine with a spring-loaded outlet, individually visible mask pleats and cap folds.
 box(p,[0,-.008,.005],[.214,.335,.01],0x174759,.004)
 for(let j=0;j<12;j++){
   box(p,[0,-.143+j*.024,.014],[.191,.021,.012],j%3?0x87bfc2:0xbddae3,.004)
   if(j%3===1)box(p,[-.079,-.144+j*.024,.023],[.021,.006,.005],white)
 }
 box(p,[0,-.228,.042],[.213,.086,.092],white,.01)
 box(p,[0,-.231,.09],[.19,.053,.009],trim,.005)
 for(let i=0;i<5;i++){
   const x=(i-2)*.036
   if(k===1)curve(p,[[x,-.224,.099],[x+.006,-.224,.13],[x-.003,-.236,.149],[x+.009,-.27,.156]],.014,i%2?0x5cabb5:0x77bdbe)
   else box(p,[0,-.21-i*.017,.099+i*.008],[.173,.019,.018],i%2?0x91c9dc:0xaad9e6,.006)
 }
 if(k<0)for(let s of [-1,1]){
    curve(p,[[s*.079,-.203,.099],[s*.109,-.213,.136],[s*.106,-.252,.152],[s*.08,-.276,.137]],.0024,white)
 }
 for(let s of [-1,1]){
   box(p,[s*.051,.206,.002],[.059,.009,.005],s>0?mint:metal)
   tube(p,[s*.097,.361,-.008],[s*.097,.361,.003],.006,metal)
 }
}


