// Static hardware details stay outside the world-space targets and the moving arm rig.
import {group,box,tube,ball,curve,plate,shadow,mat,white,blue,navy,ink,metal,pale,mint} from './model.mjs'
const soft=0x405970,steel=0x829ba9,lamp=mat(0xbffcf1,{emissive:0xccffff})
export function operatorStation(g) {
  shadow(g,[0,.007,.10],1.62,1.57)
  box(g,[0,.102,.06],[1.12,.151,.834],navy,.053)
  box(g,[0,.252,-.085],[.734,.427,.41],pale,.074)
  box(g,[0,.656,-.041],[.982,.656,.622],white,.085)
  box(g,[0,.661,.27],[.883,.249,.039],0xb9cfd9,.015)
  box(g,[0,.661,.296],[.83,.2,.029],0x205f6e,.016)
  plate(g,[0,.661,.313],[.79,.152],'医 生 控 制 台','#205f6e')
  for(let i=0;i<7;i++)box(g,[0,.484-i*.016,.273],[.502,.007,.013],steel)
  // Seated console with sloped binocular viewing port and brow rest.
  const hood=group(g,[0,1.324,.017])
  hood.rotation.x=-.217
  box(hood,[0,0,-.034],[1.044,.478,.59],white,.099)
  box(hood,[0,.012,.208],[.882,.40,.205],soft,.095)
  box(hood,[0,.012,.282],[.745,.324,.147],ink,.071)
  box(hood,[0,.145,.35],[.652,.09,.093],0x2d4657,.041)
  box(hood,[0,-.122,.35],[.582,.024,.047],navy,.008)
  box(hood,[0,-.121,.375],[.366,.009,.012],lamp)
  for(const s of [-1,1]){
    const x=.119*s
    for(const [z,r,col] of [[.353,.103,0x385262],[.372,.094,0x223849],[.389,.083,0x637e91],[.398,.074,0x0b1c2c],[.404,.056,0x1c4764]]){
      tube(hood,[x,0,z-.033],[x,0,z],r,col)
    }
    ball(hood,[x-.016,.023,.405],[.021,.009,.003],0x7eb8c7)
    box(hood,[.462*s,.012,.218],[.052,.228,.113],0xb4cbd6,.021)
    box(hood,[.462*s,.012,.278],[.014,.152,.011],blue)
    for(let n=0;n<8;n++)box(hood,[s*.522,-.082+.022*n,-.104],[.01,.01,.19],0x617583)
    // arm rests, console grips, routed cables
    const rest=group(g,[.367*s,.897,.314])
    box(rest,[0,0,0],[.323,.173,.704],pale,.053)
    box(rest,[0,.074,.096],[.27,.078,.525],soft,.037)
    box(rest,[0,.052,.354],[.258,.068,.028],navy,.014)
    const pos=[-.121*s,.178,.076]
    tube(rest,[-.161*s,.015,-.202],[-.154*s,.214,-.078],.024,steel)
    tube(rest,[-.154*s,.214,-.078],pos,.027,navy)
    ball(rest,pos,[.043,.041,.041],metal)
    for(const k of [-1,1])tube(rest,[-.12*s,.178,.089],[(-.12+.037*k)*s,.222,.187],.014,ink)
    curve(rest,[[-.124*s,.193,.079],[-.205*s,.157,.031],[-.227*s,.12,-.109],[-.152*s,.038,-.139]],.008,blue)
  }
  // Pedal tray with four knurled surfaces.
  box(g,[0,.114,.456],[.84,.075,.395],0x41546a,.032)
  for(let j=0;j<4;j++){
    const foot=group(g,[(j-1.5)*.179,.173,.477]); foot.rotation.x=.21
    box(foot,[0,0,0],[.154,.056,.252],j===0||j===3?0x285468:0x216f7d,.026)
    for(let i=0;i<5;i++)box(foot,[0,.031,(i-2)*.037],[.122,.008,.013],metal)
  }
}
export function lampMount(g,disc) {
  tube(g,[0,-.015,0],[0,-.065,0],.205,white,.193)
  for(const x of [0,.7]){
    tube(g,[x,-.19,0],[x,-.38,0],.097,white)
    tube(g,[x,-.317,0],[x,-.299,0],.099,navy)
    tube(g,[x,-.338,0],[x,-.329,0],.099,blue)
  }
  tube(g,[.091,-.24,0],[.61,-.24,0],.022,metal)
  tube(g,[.7,-.409,0],[.7,-.53,0],.059,white)
  tube(disc,[0,-.055,0],[0,-.042,0],.454,blue,.446)
  tube(disc,[0,-.063,0],[0,-.055,0],.44,steel)
  for(const s of [-1,1]){
    curve(disc,[[s*.397,.009,-.127],[s*.47,.002,-.14],[s*.50,-.022,-.107],[s*.50,-.023,.103],[s*.47,.002,.14],[s*.397,.009,.127]],.017,white)
    tube(disc,[s*.499,-.022,-.094],[s*.499,-.022,.094],.022,0x587887)
  }
  tube(disc,[0,-.251,0],[0,-.16,0],.039,0x38718a)
  tube(disc,[0,-.262,0],[0,-.245,0],.045,white)
  for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/6
    const x=.395*Math.cos(a), z=.395*Math.sin(a)
    tube(disc,[x,-.068,z],[x,-.073,z],.0072,metal)
  }
}
export function displayTrim(g,p,w,h) {
  const [x,y,z]=p
  box(g,[x,y,z-.026],[w*.976,h*.972,.081],0xb1c6d1,.023)
  const b=y-h*.464
  for(let j=0;j<4;j++)box(g,[x+w*(.222+j*.053),b,z+.04],[.032*w,.014*h,.01],j===3?lamp:metal)
  for(let j=0;j<9;j++)box(g,[x-w*(.216+j*.02),b,z+.04],[.009*w,.022*h,.007],0x0b2938)
  box(g,[x,b,z+.041],[w*.106,h*.018,.007],0x5c929d)
}
