// Original surface generators. Unit cell is periodic, so the vinyl floor has no hard tile edges.
export function surfaceImages(createCanvas) {
  function randomizer(seed) {
    return () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0
      return seed / 4294967296
    }
  }
  function bitmap(w,h,draw) {
    const canvas = createCanvas(w,h)
    draw(canvas.getContext('2d'),w,h)
    return canvas.toBuffer('image/png')
  }
  function vinyl(c,w,h) {
    const rand=randomizer(22734)
    const pixels = c.createImageData(w,h)
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const k=4*(y*w+x),u=2*Math.PI*x/w,v=2*Math.PI*y/h
      const ripple=Math.sin(3*u+2*v)+Math.sin(7*v-u)+Math.cos(5*u-4*v)
      const fleck=7*(rand()+rand()-1)+1.2*ripple
      pixels.data.set([165+fleck,183+fleck,187+fleck,255],k)
    }
    c.putImageData(pixels,0,0)
    // Irregular inlaid chips in muted cool, pearl and occasional warm tones.
    const granite=['#7496a5','#98bac5','#cee1dd','#628b99','#88adbd','#bdcfcb','#6e989e','#adc2c4','#ecd8ba']
    for(let i=0;i<2360;i++){
      const x=rand()*w,y=rand()*h,a=rand()*Math.PI,r=.6+Math.pow(rand(),2)*2.65
      const n=4+Math.floor(rand()*4), f=.38+rand()*.51
      const pts=[]
      for(let j=0;j<n;j++){
        const t=2*Math.PI*(j+.08*rand())/n, k=r*(.58+.49*rand())
        const dx=k*Math.cos(t),dy=k*f*Math.sin(t)
        pts.push([dx*Math.cos(a)-dy*Math.sin(a),dy*Math.cos(a)+dx*Math.sin(a)])
      }
      c.fillStyle=granite[Math.floor(rand()*(rand()<.08?9:8))]
      c.globalAlpha=.45+rand()*.43
      for(const du of [-w,0,w])for(const dv of [-h,0,h]){
        const u=x+du,v=y+dv
        if(u+r<0||v+r<0||u-r>w||v-r>h)continue
        c.beginPath()
        for(const [dx,dy] of pts)c.lineTo(u+dx,v+dy)
        c.closePath(); c.fill()
      }
    }
    c.globalAlpha=1
  }
  function brushed(c,w,h) {
    const rand=randomizer(25208),px=c.createImageData(w,h)
    for(let y=0;y<h;y++){
      const grain=8*(rand()-.5)
      let g=0
      for(let x=0;x<w;x++){
        const k=4*(y*w+x),u=x/w,v=y/h
        g=g*.96+.9*(rand()-.5)
        const streak=Math.sin((u+v*.042)*Math.PI*2)*14+Math.sin((u*11+v)*Math.PI)*3
        const value=grain+streak+g+(rand()-.5)*4+4*Math.cos(v*Math.PI)
        px.data.set([162+value,176+value,181+value,255],k)
      }
    }
    c.putImageData(px,0,0)
  }
  function device(c,w,h) {
    const grd=c.createLinearGradient(0,0,w,h)
    grd.addColorStop(0,'#183a52');grd.addColorStop(1,'#081c2d')
    c.fillStyle=grd;c.fillRect(0,0,w,h)
    c.fillStyle='#264e60';c.fillRect(0,0,w,40)
    c.fillStyle='#aff6f5';c.font='bold 21px LabCJK'
    c.fillText('OPTICS    /    SIM',19,29)
    c.fillStyle='#6df2bd';c.fillText('ONLINE',w-101,29)
    for(let i=0;i<3;i++){
      const x=42+142*i,y=95
      const tone=['#6fddd5','#a3cafd','#e4c37f'][i]
      c.lineWidth=6;c.lineCap='round'
      for(const [color,end] of [['#264655',2.33],[tone,[1.98,1.46,2.15][i]]]){
        c.strokeStyle=color;c.beginPath();c.arc(x+35,y,37,Math.PI*.67,Math.PI*end);c.stroke()
      }
      c.fillStyle=tone;c.font='bold 20px LabCJK';c.textAlign='center';c.fillText(['R','G','B'][i],x+35,103)
      c.fillStyle='#a0b9cd';c.font='17px LabCJK';c.fillText(['A 01','B 01','C 01'][i],x+35,154)
    }
    c.textAlign='left'
    for(let i=0;i<9;i++){
      c.fillStyle=i>1?'#70ddd1':'#345362'
      c.fillRect(450,57+11*i,36,6)
    }
  }
  return {floor:bitmap(512,512,vinyl),steel:bitmap(512,192,brushed),device:bitmap(512,176,device)}
}
