// Educational label artwork for the sealed stock library. No manufacturer identifiers.
import {sealedStock} from './parcels.mjs'
import {createRequire} from 'module'
import {fileURLToPath} from 'url'
import path from 'path'
import fs from 'fs'
const here=path.dirname(fileURLToPath(import.meta.url))
process.env.DISABLE_SYSTEM_FONTS_LOAD='1'
const {createCanvas,GlobalFonts}=createRequire(import.meta.url)(process.argv[2]||'@napi-rs/canvas')
GlobalFonts.registerFromPath(path.resolve(here,'../Assets/Resources/LabCJK.ttf'),'Han')
const folder=path.join(here,'stockPrint')
fs.mkdirSync(folder,{recursive:true})
const film=createCanvas(3072,3840),labels=createCanvas(1536,1280),clear=createCanvas(512,256)
const colors={青:'#155f7f',蓝:'#225a99',绿:'#11725a',红:'#a21c37',紫:'#60428c',玫:'#8c225c',靛:'#214079',橙:'#91551b'}
const dark='#233a53',white='#f5f6f1',steel='#869eac'
function brush(c){
  return {
    box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)},
    tx(s,x,y,h,color=dark,w=630,b=500){c.fillStyle=color;c.font=b+' '+h+'px Han'; c.textBaseline='middle';c.textAlign='left'; c.fillText(s,x,y,w)},
    bars(x,y,w,h){c.fillStyle=dark;for(let i=0;i<60;i++)c.fillRect(x+i*w/60,y,(.1+.13*((i*9+i*i*5)%7))*w/60,h)}
  }
}
let c=film.getContext('2d')
for(const [k,entry] of sealedStock.entries()){
  let [name,short,w,h,d,kind,color,size='']=entry
  let n=k+1,id='M'+String(n).padStart(3,'0')
  let ink=colors[color]
  const s=labels.getContext('2d');s.save()
  s.translate(768*(k%2),64*(k>>1))
  const tag=brush(s)
  tag.box(0,0,768,64,white)
  tag.box(3,3,138,58,k<10?'#126d68':k<20?'#315a80':'#7a5c44')
  tag.tx(id,14,34,42,'white',118,700)
  tag.tx(short,159,34,41,dark,490,600)
  tag.bars(669,11,83,41);s.restore()
  c.save();c.translate(k%4*768,Math.floor(k/4)*384)
  const {tx,box,bars}=brush(c)
  box(0,0,768,384,white)
  const wrap=[20,21,31].includes(n)
  if(wrap){
    box(0,0,768,384,({20:'#315fa8',21:'#253f80',31:'#2b746e'})[n])
    for(let y=0;y<384;y+=5)for(let x=y%2*3;x<768;x+=5)box(x,y,2,2,'#ffffff27')
    function tape(x,y,a,len=96){
      c.save();c.translate(x,y);c.rotate(a);box(0,0,29,len,'#dfdac5')
      for(let j=7;j<len-12;j+=22){c.fillStyle='#263342';c.beginPath();c.moveTo(0,j-5);c.lineTo(29,j+8);c.lineTo(29,j+14);c.lineTo(0,j+1);c.closePath();c.fill()}
      c.restore()
    }
    for(let x of [118,380,641])tape(x,n===20?0:384,n===20?0:Math.PI)
    for(let y of n===21?[75,298]:[187]){tape(0,y,-Math.PI/2,65);tape(768,y,Math.PI/2,65)}
    box(224,139,323,119,'#1e2c43a0');box(220,136,323,119,white)
    tx(name,234,166,33,dark,294,700);tx(id,234,205,22,ink,120);tx('OR   /   SIM',234,233,16);bars(377,192,139,45)
  }else{
    let grad=c.createLinearGradient(0,14,738,384)
    let base=n===4||n===5?['#a6b4be','#d3dce7','#9aabb8','#d5e1ec','#bac8d4']:['#cbd9df','#f5fbff','#fafbf4','#e7f0f3','#ced8e1']
    base.forEach((t,i)=>grad.addColorStop(i*.25,t));box(0,0,768,384,grad)
    for(let x of [9,721])for(let j=0;j<10;j++)box(x+4*j,6,1.5,371,'#fff9')
    for(let y of [9,357])for(let j=0;j<5;j++)box(5,y+3*j,756,1,'#7897b52a')
    if(n===19||n===32){
       for(let i=0;i<3;i++)box(87+i*36,25,26,308-i*71,['#b40d31','#174e9d','#08765c'][i])
       tx(n===19?'一次性使用无菌手术包':'一次性使用手术衣',216,176,58,ink,478,800)
       tx(n===19?'SINGLE  USE   /   ABDOMEN':'SINGLE  USE   /   GOWN',216,236,23,ink,489)
       tx(id+'    '+size,216,294,38,dark,192);bars(476,262,204,58)
       tx('STERILE     /     OR     +     TRAINING',216,86,20,ink)
    }else if(n===9||n===10||n===38||n===34||n===35){
       ink=n===38?'#202020':n>=34?'#20598b':dark
       box(58,40,655,304,white)
       if(n<=10)box(67,269,627,51,'#548559')
       else if(n===38)box(66,264,605,14,'#111')
       tx(name,80,92,40,ink,324,700);tx('OR  /  '+id,456,91,26,ink,230)
       tx(size,91,190,85,ink,247,700);bars(473,134,184,69)
       tx('SIM      '+w+' × '+h+' mm',474,233,21,ink,201)
       if(n>=34)tx('无菌物品间   /   仅供模拟训练',91,314,21,ink)
    }else if(n===39){
       box(86,72,600,266,'#b54181')
       for(let i=0;i<6;i++)box(119+89*i,96,54,193,'#e686b642')
       tx('可吸收缝线',110,222,51,'#551836',344,700);tx('3-0',109,131,56,'#551836',220)
       bars(455,241,195,58);tx(id,498,117,29,'#50213a')
    }else{
       let long=n===33||n===6||n===7||n===3||n===4||n===5
       let col=n===11?'#285893':ink
       if(!long){c.lineWidth=4;c.strokeStyle=col;c.strokeRect(80,51,608,277)}
       else box(66,274,622,6,col)
       tx(name,102,long?141:151,long?76:50,n===11?'#197455':ink,568,700)
       tx(id+'   /   '+(size||short),100,226,long?45:33,col,334)
       tx('OR    /    TRAINING',106,85,18,col)
       bars(470,204,181,51);tx(w+' × '+h+' × '+d+' mm',105,295,20,col,343)
       tx('模拟实训   /   封装',469,295,20,col,191)
    }
  }
  c.restore()
}
c=clear.getContext('2d')
let g=c.createLinearGradient(0,44,498,172)
for(let [x,a] of [[0,.54],[.09,.23],[.13,.10],[.18,.34],[.2,.14],[.42,.06],[.45,.25],[.46,.065],[.7,.15],[.73,.37],[.75,.12],[.89,.11],[.99,.46],[1,.49]])g.addColorStop(x,'rgba(218,241,252,'+a+')')
c.fillStyle=g;c.fillRect(0,0,512,256);c.lineWidth=3;c.strokeStyle='#ffffff77';c.strokeRect(3,3,506,250)
for(let [key,tex] of Object.entries({film,labels,clear}))fs.writeFileSync(path.join(folder,key+'.png'),tex.toBuffer('image/png'))
fs.writeFileSync(path.join(folder,'sealed.json'),JSON.stringify(sealedStock))

