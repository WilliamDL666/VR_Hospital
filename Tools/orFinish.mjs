// Additional static mesh details. All dimensions in metres, in local equipment frames.
import {T,group,box,curve,tube,plate,shell,ball,mat,white,metal,blue,navy,mint,ink} from './model.mjs'
const alloy=0xa8b6bf, rail=0x415469, rubber=0x2e4250, pearl=0xd2dce4
const status=mat(0x69dfce,{emissive:0x67a59b})
const {sin,cos,abs,exp,PI}=Math
const gaussian=(x,s)=>exp(-(x*x)/(s*s))
const smooth=(a,b,x)=>{let f=Math.max(0,Math.min(1,(x-a)/(b-a)));return f*f*(3-2*f)}

// Curved fitted centre, two loose side hems and a foot drop, one shared grid.
// Pleats run downwards at the sides and fan out from the high points on top.
export function fittedDrape(g){
  const w=61,h=75,xyz=[],uv=[],colors=[],indices=[]
  const edge=new T.Color(0x77c8c6),dark=new T.Color(0x187e91)
  const face=new T.Color(0x2997a1),panel=new T.Color(0x258c99)
  for(let i=0;i<h;i++)for(let j=0;j<w;j++){
    const t=2*j/(w-1)-1,k=i/(h-1)
    const span=abs(t),side=smooth(.59,.985,span),foot=smooth(.758,.98,k)
    const z0=-.664+Math.min(.825,k)*2.284
    const pleat=.014*sin(z0*23+t*3)+.006*cos(z0*42+t*6)
    const fan=.014*sin(31*t+z0)+.007*cos(62*t-2*k)
    // Rounded shoulders keep each hanging side outside the rail hardware.
    const x=.586*sin(t*1.515)+pleat*side*.78+fan*foot*.25+Math.sign(t)*side*.018
    const z=z0+foot*(.065+fan)+.018*sin(t*7)*side
    const pad=.105*gaussian(z+.27,.60)+.054*gaussian(z-.19,.39)+.111*gaussian(z-.90,.232)
    const top=1.085+(.055+pad)*gaussian(x,.375)+.03*gaussian(abs(x)-.105,.089)*gaussian(z-.839,.15)
    const fold=.009*cos(t*19+sin(7*z)+4*z)+.006*sin(36*t-z*9)+.006*sin(z*28-2*t)
    const tuck=.008*cos(134*(z+.438)-4*t)*gaussian(z+.438,.04)
    const down=.426*side+.476*foot-.325*side*foot
    const y=top+fold+tuck-down+.014*sin(11*z+t*5)*side+.017*foot*sin(t*26)
    xyz.push(x,y,z);uv.push(j/(w-1),k)
    const d=Math.min(j,w-j-1,i,h-i-1)
    const tint=(d===0?edge:d===1||i===10?dark:(span<.34&&i<47&&i>10)?panel:face).clone()
    const shadow=.95+.035*sin(t*24-z*7)+.032*cos(z*32+t*8)
    colors.push(...tint.multiplyScalar(shadow).toArray())
    const n=i*w+j
    if(i&&j)indices.push(n-w-1,n-1,n,n-w-1,n,n-w)
  }
  const geo=new T.BufferGeometry()
  for(const [name,data,stride] of [['position',xyz,3],['uv',uv,2],['color',colors,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,stride))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo,mat(white,{vertexColors:true})))
  const lining=geo.clone()
  lining.setIndex(indices.slice().reverse());lining.deleteAttribute('color');lining.computeVertexNormals()
  g.add(new T.Mesh(lining,mat(0x1f6670)))
  const corner=(i,j)=>xyz.slice(3*(w*i+j),3*(w*i+j)+3)
  for(const row of [0,h-1])curve(g,Array.from({length:w},(_,j)=>corner(row,j)),.0034,0x85caca)
  for(const col of [0,w-1])curve(g,Array.from({length:h},(_,i)=>corner(i,col)),.0033,0x85caca)
}
export function tableHardware(g){
  box(g,[0,.218,0],[.548,.058,.609],alloy,.02)
  for(const s of [-1,1]){
    // Stainless foot switch, caster forks and two-stage column shrouds.
    const pedal=group(g,[0,.116,s*.755])
    pedal.rotation.x=s*.295
    box(pedal,[0,0,0],[.282,.063,.138],rubber,.016)
    for(let k=0;k<5;k++)box(pedal,[0,.033,(k-2)*.02],[.221,.006,.009],alloy)
    for(const q of [-1,1]){
      const y=s*.775,x=q*.306
      box(g,[x,.191,y],[.159,.037,.126],rail,.012)
      box(g,[x,.211,y],[.125,.009,.091],alloy,.003)
      tube(g,[x,.111,y],[x,.06,y],.048,ink)
      box(g,[q*.359,.212,s*.535],[.069,.014,.163],pearl,.004)
      box(g,[q*.359,.22,s*.535],[.049,.004,.098],rubber)
    }
    box(g,[s*.246,.349,0],[.009,.184,.446],alloy,.003)
    for(let j=0;j<8;j++)box(g,[s*.253,.375,(j-3.5)*.036],[.006,.07,.017],rubber)
    box(g,[0,.268,s*.286],[.332,.027,.018],rail)
    for(let j=0;j<6;j++)box(g,[(j-2.5)*.045,.269,s*.297],[.032,.009,.007],j<4?status:metal)
    tube(g,[s*.381,.682,-.551],[s*.381,.682,.551],.029,alloy)
    for(let j of [-1,1])tube(g,[s*.381,.682,j*.539],[s*.381,.682,j*.661],.033,rail)
    box(g,[s*.408,.158,0],[.022,.047,.992],rail,.009)
    box(g,[s*.422,.158,0],[.009,.011,.874],alloy)
  }
}
export function armRear(large,small,id){
  // Back caps remain attached to the moving upper arm. Distal ferrules ride the forearm.
  const back=(y,z,len,r,c)=>tube(large,[0,y,z],[0,y,z-len],r,c)
  back(-.369,-.125,.019,.099,alloy)
  back(-.369,-.144,.009,.085,rubber)
  back(-.369,-.153,.008,.077,pearl)
  back(-.369,-.161,.004,.039,metal)
  const label=group(large,[0,-.184,-.098])
  label.rotation.y=PI
  plate(label,[0,0,0],[.077,.096],'0'+(id+1),'#274759','#dce9ee')
  box(small,[0,-.304,-.088],[.094,.266,.018],rail,.007)
  for(let i=0;i<6;i++)box(small,[0,-.232-i*.014,-.1],[.078,.005,.007],alloy)
  box(small,[0,-.368,-.099],[.056,.066,.009],pearl)
  for(const side of [-1,1])box(small,[side*.019,-.368,-.105],[.007,.048,.005],blue)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    box(small,[.057*sin(a),-.59,.057*cos(a)],[.016,.018,.012],alloy).rotation.y=a
  }
  tube(small,[0,-.605,0],[0,-.607,0],.049,ink)
  tube(small,[0,-.608,0],[0,-.612,0],.033,alloy)
  tube(small,[0,-.613,0],[0,-.614,0],.026,rubber)
}
export function towerTrim(g){
  // Recessed spine on the face of the lift, kept clear of the push handle.
  box(g,[0,1.663,.286],[.261,1.432,.009],rubber)
  for(const s of [-1,1]){
    box(g,[s*.134,1.633,.296],[.012,1.612,.011],metal)
    box(g,[s*.097,1.66,.295],[.014,1.406,.015],ink)
    box(g,[s*.096,2.208,.305],[.008,.19,.007],status)
    box(g,[s*.179,.688,.277],[.12,.208,.049],white,.014)
    for(const x of [-1,1])box(g,[s*.179+x*.024,.683,.304],[.012,.108,.008],rail)
    box(g,[s*.471,.326,.556],[.129,.045,.016],rail,.006)
    box(g,[s*.471,.326,.566],[.086,.012,.009],status)
    tube(g,[s*.135,2.405,.402],[s*.135,2.405,1.025],.019,metal)
    curve(g,[[s*.19,.503,-.288],[s*.31,.716,-.38],[s*.31,1.144,-.39],[s*.208,1.426,-.184]],.014,metal)
  }
  box(g,[0,1.922,.301],[.178,.256,.018],0x27485b,.007)
  plate(g,[0,1.936,.312],[.16,.067],'OR    /    SIM','#27485b','#e3eff6')
  for(let k=0;k<5;k++)box(g,[(k-2)*.026,1.866,.315],[.017,.018,.008],k<4?mint:metal)
  box(g,[0,1.42,-.262],[.379,1.603,.065],alloy,.016)
  box(g,[0,1.429,-.294],[.335,1.534,.015],rubber,.007)
  for(let i=0;i<13;i++)box(g,[0,1.989-i*.023,-.306],[.279,.009,.016],metal)
  for(const s of [-1,1])curve(g,[[s*.14,1.55,-.299],[s*.143,1.495,-.378],[s*.143,1.178,-.378],[s*.14,1.119,-.299]],.021,pearl)
}
export function workstationTrim(g){
  for(let j=0;j<2;j++){
    const x=.42+j*.063
    tube(g,[.322,1.138+j*.07,-.11],[.384,1.138+j*.07,-.11],.042,rail)
    tube(g,[.384,1.138+j*.07,-.11],[.406,1.138+j*.07,-.11],.035,j?blue:alloy)
    const capX=.043+j*.177
    for(let k=0;k<12;k++){
      const a=PI*k/6
      box(g,[capX+.057*cos(a),1.29,.156+.057*sin(a)],[.005,.034,.007],white).rotation.y=-a
    }
  }
  for(let i=0;i<3;i++){
    const x=-.258+i*.066
    tube(g,[x,1.285,.15],[x,1.301,.15],.019,alloy)
    tube(g,[x,1.061,.15],[x,1.078,.15],.019,alloy)
  }
  for(const y of [.318,.523,.728]){
    box(g,[.239,y,.314],[.127,.053,.009],rail)
    box(g,[.239,y,.32],[.109,.038,.005],white)
    for(let k=0;k<8;k++)box(g,[.205+k*.009,y,.324],[.003+k%3*.001,.024,.004],rubber)
  }
  curve(g,[[-.304,1.69,-.107],[-.295,1.609,-.238],[-.263,1.467,-.233],[-.13,1.331,-.216]],.008,navy)
  curve(g,[[-.392,1.201,-.072],[-.462,1.235,.066],[-.45,1.217,.203],[-.362,.977,.201],[-.241,.94,.133]],.013,blue)
}
// Each rib follows the hose's tangent, including bends around the chassis.
export function hoseRibs(g,points){
  const path=new T.CatmullRomCurve3(points.map(pt=>new T.Vector3(...pt)))
  for(let i=0;i<24;i++){
    const f=.09+i*.035,v=path.getPointAt(f),d=path.getTangentAt(f)
    tube(g,v.clone().addScaledVector(d,-.004).toArray(),v.clone().addScaledVector(d,.004).toArray(),.0218,i%6===0?rail:alloy)
  }
}

// Bedside close-up. Glove geometry stays inside the existing shoulder pivot.
export function patientHand(arm,side){
  const glove=0xc6e5e8,seam=0x81b6bf
  shell(arm,[[-.636,.041,.017],[-.61,.044,.021],[-.578,.035,.024],[-.561,.036,.023]],glove,0,16)
  for(const [j,len] of [.053,.067,.072,.065].entries()){
    const x=(j-1.5)*.0186*side,end=[x*1.08,-.63-len,-.008]
    tube(arm,[x,-.629,0],end,.0095,glove,.0079)
    ball(arm,end,[.008,.009,.008],glove)
  }
  tube(arm,[side*.027,-.587,.005],[side*.056,-.624,.012],.014,glove,.01)
  ball(arm,[side*.056,-.624,.012],[.01,.011,.01],glove)
  shell(arm,[[-.592,.04,.047],[-.584,.043,.048],[-.549,.047,.052],[-.541,.046,.052]],glove,.018,22)
  shell(arm,[[-.57,.047,.052],[-.558,.047,.054]],seam,0,22)
}

