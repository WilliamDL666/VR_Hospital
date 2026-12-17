// Displays are training graphics. Values and indicator traces use fictional signals.
const cyan='#62e8d7',ice='#cfe2ec',sky='#7bc4ff',gold='#ffcd78',grey='#7698ae'
const tones=[cyan,sky,gold]
const titles={video:'图像校准   /   VISION',vitals:'监护仪   /   MONITOR',robot:'机械臂   /   ARM STATUS',room:'手术室   /   ENVIRONMENT'}
const tau=Math.PI*2
export function drawMonitor(c,kind){
  const text=(s,x,y,n=14,color=ice,bold=false)=>{
    c.fillStyle=color;c.font=(bold?'bold ':'')+n+'px LabCJK';c.fillText(s,x,y)
  }
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const stroke=(color,points,w=2)=>{
    c.strokeStyle=color;c.lineWidth=w;c.beginPath()
    points.forEach(([x,y])=>c.lineTo(x,y));c.stroke()
  }
  const arc=(x,y,r,color,w=1,a=0,b=tau)=>{
    c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  const grid=(x,y,dx,dy,n,d)=>{
    for(let i=0;i<=dx;i++)rect('#123248',x+i*n,y,1,n*dy)
    for(let i=0;i<=dy;i++)rect('#123248',x,y+i*n,n*dx,1)
    for(let i=0;i<dx+1;i+=d)for(let j=0;j<dy+1;j+=d)rect('#30546a',x+i*n-1,y+j*n-1,2,2)
  }
  c.save()
  const bg=c.createLinearGradient(0,0,480,288)
  bg.addColorStop(0,'#132e43');bg.addColorStop(1,'#061320')
  rect(bg,0,0,512,288)
  rect('#113046',0,0,512,39)
  rect('#25475b',0,38,512,1)
  stroke(cyan,[[12,21],[17,21],[20,13],[25,28],[29,17],[32,21],[39,21]],2.2)
  text(titles[kind],47,27,18,'#edf6f9',true)
  text('培训模拟    SIM',385,26,16,'#88c9c8')
  if(kind==='video'){
    grid(20,54,15,10,21,3)
    const x=177,y=159
    for(let j=0;j<60;j++){
      const a=tau*j/60,u=Math.cos(a),v=Math.sin(a),r=j%5?98:92
      stroke(j%5?grey:ice,[[x+u*r,y+v*r],[x+u*102,y+v*102]],j%5?1:2.5)
    }
    arc(x,y,81,'#3f6983',1.75)
    arc(x,y,68,'#3f6983')
    arc(x,y,49,cyan,2.8)
    for(let j=0;j<4;j++)arc(x,y,85,j%2?sky:cyan,4,tau*j/4+.07,tau*(j+1)/4-.07)
    stroke(ice,[[x-32,y],[x+32,y]])
    stroke(ice,[[x,y-32],[x,y+32]])
    for(const a of [-1,1])for(const b of [-1,1]){
      const xx=x+149*a,yy=y+96*b
      stroke(ice,[[xx,yy-b*20],[xx,yy],[xx-a*20,yy]],3)
    }
    for(let j=0;j<6;j++)rect(['#f5f7f5','#ced9e0','#9ba9b1','#6f8391','#526d7c','#183249'][j],50,116+j*15,18,15)
    for(let j=0;j<4;j++){
      text(['CAM 01','1080 P','A   /   B','TEST'][j],369,88+j*54,22,j===3?gold:ice,true)
      rect('#2b4c60',369,101+j*54,121,1)
      for(let k=0;k<4;k++)rect(k>j?grey:cyan,462+k*7,86+j*54-k*4,4,4+k*4)
    }
  } else if(kind==='vitals'){
    grid(16,50,16,11,21,4)
    for(let i=0;i<3;i++){
      const y=89+i*76
      text(['ECG II','SpO2','RESP'][i],19,y-16,14,tones[i],true)
      const wave=[]
      for(let j=0;j<=336;j++){
        const t=(j%84)/84
        const peak=(a,b)=>Math.exp(-Math.pow((t-a)/b,2))
        const v=i===0?5*peak(.18,.046)-6*peak(.31,.025)+29*peak(.345,.02)-12*peak(.38,.023)+7*peak(.61,.073):i===1?27*peak(.33,.11)+10*peak(.51,.064)+6*peak(.62,.10)-10:14*Math.sin(j/23)
        wave.push([16+j,y-v])
      }
      stroke(tones[i],wave,2.7)
      rect('#143144',370,y-37,129,70)
      rect(tones[i],370,y-37,3,70)
      text(['72','98','16'][i],384,y+21,47,tones[i],true)
      text(['HR','%','RR'][i],465,y-10,14,tones[i])
    }
  } else if(kind==='robot'){
    for(let i=0;i<4;i++){
      const x=14+i*123
      rect('#132f42',x,52,114,218)
      text('0'+(i+1),x+14,88,29,'#effdfb',true)
      arc(x+90,77,5,cyan,6)
      const a=[x+35,121],b=[x+35,154],e=[x+80,182]
      stroke('#8caebd',[a,b,e,[x+80,205]],17)
      stroke('#d5e6ee',[a,b,e,[x+80,205]],8)
      for(let [u,v] of [b,e]){
        arc(u,v,8,'#1a455b',12)
        arc(u,v,6,cyan,4)
      }
      rect('#9ebbc8',x+15,113,40,7)
      rect('#9ebbc8',x+70,201,20,7)
      for(let j=0;j<8;j++)rect(j<6?cyan:'#4a6776',x+14+j*11,238,8,11)
    }
  } else {
    // Room overview uses non-numeric, decorative environment signals only.
    const gauges=[['送风','AIR'],['温度','TEMP'],['湿度','RH']]
    for(let j=0;j<3;j++){
      const x=91+j*165,y=139
      arc(x,y,56,'#28485d',9,.62*Math.PI,2.38*Math.PI)
      arc(x,y,56,tones[j],9,.62*Math.PI,(1.96-j*.25)*Math.PI)
      for(let k=0;k<17;k++){
        const a=(.62+k*.11)*Math.PI
        stroke(grey,[[x+45*Math.cos(a),y+45*Math.sin(a)],[x+39*Math.cos(a),y+39*Math.sin(a)]],2)
      }
      text(gauges[j][0],x-23,y+4,23,ice,true)
      text(gauges[j][1],x-17,y+25,14,tones[j])
      stroke(tones[j],Array.from({length:32},(_,k)=>[x-58+k*3.8,230+9*Math.sin(j*4+k*(.24+j*.07))+2*Math.sin(k*6)]),2)
    }
    rect('#204056',0,258,512,30)
    text('OR    /    ENVIRONMENT    CONTROL',18,278,13,grey)
    text('SIM',453,278,14,cyan,true)
  }
  const sheen=c.createLinearGradient(0,0,164,331)
  sheen.addColorStop(0,'#d3eef113');sheen.addColorStop(.6,'#d3eef103');sheen.addColorStop(.61,'#d3eef100')
  rect(sheen,0,0,512,288)
  c.restore()
}
