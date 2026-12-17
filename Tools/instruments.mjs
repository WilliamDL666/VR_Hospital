// Instruments from the supplied reference deck, pp. 23–50.
// All dimensions in mm until the transform passed to the scene renderer.
// Model origin is on shaft centreline; drives on the right and distal ends on the left.
export function instruments(M,shape){
  const {T}=M, scale=a=>a.map(x=>x*.001)
  const snow=0xe8eef2, iron=0xa9b7c2, silver=0xd3dee3, shadow=0x556677,
    rubber=0x222736, carbon=0x2d3543, black=0x0b1622, gold=0xb58943, pi=Math.PI
  const G=(p,xyz=[0,0,0])=>M.group(p,scale(xyz))
  const B=(p,x,y,z,w,h,d,c,r=0)=>M.box(p,scale([x,y,z]),scale([w,h,d]),c,r*.001)
  const C=(p,pts,r,c)=>M.curve(p,pts.map(scale),r*.001,c)
  const D=(p,a,b,r,c,r2=r)=>M.tube(p,scale(a),scale(b),r*.001,c,r2*.001)
  const X=(p,a,b,r,c,r2=r,y=0,z=0)=>D(p,[a,y,z],[b,y,z],r,c,r2)
  const Z=(p,x,y,a,b,r,c)=>D(p,[x,y,a],[x,y,b],r,c)
  function mesh(p,geo,c){
    const m=new T.Mesh(geo,M.mat(c));p.add(m);return m
  }
  // Extruded profiles with small real fillets for the silhouette at macro zoom.
  function die(p,outline,d,c,bevel=.16,z=0){
    const profile=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
    const geom=new T.ExtrudeGeometry(profile,{depth:d-2*bevel,bevelEnabled:bevel>0,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel})
    geom.translate(0,0,z-d*.5+bevel);geom.scale(.001,.001,.001)
    return mesh(p,geom,c)
  }
  // Turned parts along X. List entries are [x,radius]; closed wall around a true open bore.
  function lathe(p,rings,c,y=0,z=0,steps=24){
    const geo=new T.LatheGeometry(rings.map(([x,r])=>new T.Vector2(r*.001,x*.001)),steps)
    const m=mesh(p,geo,c);m.rotation.z=-pi/2;m.position.set(0,y*.001,z*.001);return m
  }
  function bushing(p,x,y,z,r=8,c=silver){
    X(p,x+1,x-1,r+1,rubber,r+1,y,z)
    X(p,x-.8,x-2.3,r,c,r*.96,y,z)
    X(p,x-2.3,x-2.5,1.48,shadow,1.48,y,z)
    X(p,x-2.5,x-2.55,.96,black,.96,y,z)
    for(const angle of [0,pi]) B(p,x-2.36,y+Math.cos(angle)*r*.79,z, .5,2.8,1.5,shadow)
  }
  function drive(p,id){
    // Based on 23–28, 54–55 and 63. Blind assessment omits model name.
    const g=G(p,[220,0,0]), powered=[1,2,3,7].includes(id)
    B(g,34,22,0,50,74,44,snow,5)
    B(g,8,22,0,9,73,43,0x394453,2.2)
    B(g,12.2,22,0,1,72,43.7,0x606c7b)
    B(g,59,22,0,2,57,35,0x283348,1)
    if(powered){
      B(g,60,38,0,2.3,12,18,black,1.1)
      for(const a of [-1,1])X(g,60,61.35,2.2,shadow,2.2,38,a*4.6)
    }
    X(g,3,5,6,black);X(g,.4,3,4.7,rubber)
    for(const [y,z] of [[12,-10],[12,10],[28,0],[46,-10],[46,10]]) bushing(g,3,y,z,8,id===7&&z<0&&y===46?rubber:iron)
    for(let i=0;i<4;i++)for(const side of [-1,1]){
      X(g,3.6,3.1,1,black,1,-9+i*3.4,side*13)
    }
    for(const side of [-1,1]){
      B(g,3.8,33,side*17,3,13,4,black,.7)
      B(g,28,32,side*21.87,22,16,1.4,shadow,.62)
      B(g,28,32,side*22.5,18.8,13,.5,0x3c4655,.21)
      for(let n=0;n<3;n++) B(g,32,15-n*2.3,side*22.08,17-n*2,.8,.2,0x778695)
      Z(g,12.1,13,side*20,side*22.17,1.8,shadow)
      Z(g,12.1,13,side*22.17,side*22.23,.85,silver)
    }
    B(g,30,58.9,0,39,1.5,12,0x444f60,.7)
    for(const z of [-2.8,2.8])D(g,[51,58,z],[51,59.08,z],2.1,black)
    for(let j=0;j<14;j++)B(g,15+j*1.47,59,12,.45+(j%2)*.29,.17,5-(j%3),shadow)
    X(p,-244,222,4,carbon)
    if(id===1){
      X(p,-239,-222,4.1,0xbe7545)
      for(let x of [-237,-235,-226])X(p,x,x+.6,4.13,0x814828)
    }
  }
  function pivot(p,x,y,rad,half){
    Z(p,x,y,-half,half,rad,shadow)
    for(const s of [-1,1]){
      Z(p,x,y,s*half,s*(half+.16),rad*.79,silver)
      Z(p,x,y,s*(half+.16),s*(half+.21),rad*.37,shadow)
      B(p,x,y,s*(half+.23),rad*.57,rad*.15,.07,black).rotation.z=.63
    }
  }
  function wrist(p,id){
    if(id===7){
      X(p,-256,-242,3.1,rubber,4.1);X(p,-260,-255,2.3,gold,3.2)
      die(p,[[-261,2.8],[-267,2],[-268,0],[-266,-2.5],[-260,-2.6],[-257,-1],[-257,1]],3.1,gold,.34)
      pivot(p,-263,0,1.55,1.73)
      C(p,[[-266,0,0],[-270,-.3,0],[-274,-1,0],[-277,0,0],[-277,3.6,0],[-276,4.6,0]],.78,silver)
      return
    }
    X(p,-249,-243.5,4,iron);X(p,-249,-247,4.05,silver)
    X(p,-256,-248,2.6,rubber)
    for(const s of [-1,1]){
      B(p,-251.6,0,2.92*s,6.9,3.55,1.4,iron,.57)
      D(p,[-248,2.45*s,0],[-254,2.45*s,0],.54,silver)
      B(p,-256.6,0,s*2.09,7.6,4.65,1.07,silver,.5)
    }
    pivot(p,-253.3,0,1.82,3.7)
    pivot(p,-259.45,0,1.87,2.72)
    for(const s of [-1,1]){
      const fork=G(p,[-259.5,0,0]);if(s===-1)fork.rotation.x=pi
      fork.rotation.z=-({1:.26,2:.27,3:.23,4:.29,5:.32,6:.24,8:.22}[id])
      const jaw=G(fork,[0,0,id===1?.51:.34])
      die(jaw,[[.6,1.25],[-1.7,1.18],[-3.5,.9],[-3.5,-.7],[.15,-1.1],[1.15,-.4]],1.46,iron,.14)
      if(id===1){
        die(jaw,[[-2,1.13],[-5.2,1.23],[-10.8,.95],[-16,.36],[-18,-.18],[-11,-.37],[-3.4,-1.13]],.84,iron,.1)
        die(jaw,[[-3,-.65],[-9.8,-.14],[-18,-.17],[-11,-.43],[-3.2,-1.21]],.94,silver,.04)
      }else if(id===2){
        die(jaw,[[-2,1],[-7,1.38],[-10,1.28],[-14,.48],[-17,-1],[-18,-2.4],[-17.7,-2.8],[-16,-1.84],[-13,-.74],[-9,-.25],[-2,-.8]],1.69,iron,.19)
        for(let i=0;i<9;i++)B(jaw,-5-i,-.59+.21*Math.sin(i*.42),0,.33,.47,1.45,shadow)
      }else if(id===3||id===4||id===5){
        const len=id===4?21:id===5?19:16, width=id===4?2.5:1.94
        // Fenestrated jaws: the hole is open all the way through.
        const loop=G(jaw);loop.rotation.x=id===4?-.81:-1.38
        for(const side of [-1,1]){
          D(loop,[-2,side*1.02,0],[-len+2,side*width,0],1.19,iron,.84)
          for(let k=4;k<len-1;k+=1.4){
            const y=side*(1.02+(width-1.02)*(k-2)/(len-4))
            B(loop,-k,y,-.85,.6,1.53,.57,silver)
          }
        }
        C(loop,[[-len+2,width,0],[-len+.33,width*.65,0],[-len,0,0],[-len+.33,-width*.65,0],[-len+2,-width,0]],.84,silver)
        if(id===4)B(loop,-5,0,0,3.8,3.8,1.75,shadow,.48)
        if(id===3)B(loop,-6,0,0,5,3.6,2,iron,.33)
      }else if(id===6){
        die(jaw,[[-2,1.07],[-6,.87],[-10,.51],[-16,.17],[-16,-.14],[-9,-.59],[-2,-1.12]],1.08,silver,.1)
      }else{
        die(jaw,[[-2,1.28],[-8,1.26],[-11,.89],[-11,-.65],[-2,-1.06]],2.32,iron,.25)
        for(let n=0;n<9;n++)B(jaw,-3-n*.92,-.98+n*.04,0,.45,.44,2.2,shadow)
      }
    }
  }
  for(let id=1;id<=8;id++)shape('in0'+id,p=>{drive(p,id);wrist(p,id)})

  shape('in09',p=>{
    // Sleeve and white port are kept together, as shown on slide 29.
    lathe(p,[[-88,5],[-87,5.8],[36,5.8],[36,7],[49,7],[60,18],[84,18],[84,19],[86,19],[86,4.6],[-88,4.6],[-88,5]],iron)
    X(p,86,89,18,rubber)
    lathe(p,[[88,17],[90,19],[97,19],[99,17],[99,12],[97,11],[98,6],[93,5],[88,5],[88,17]],snow)
    X(p,96,97,5,rubber)
    B(p,70,-18,0,32,8,20,iron,2)
    B(p,70,-22,0,22,1,14,shadow,.4)
    for(const s of [-1,1]){
      B(p,70,-18,s*10,21,4,.8,shadow,.3)
      B(p,93,0,s*18,9,13,4,snow,1.8)
      B(p,93,0,s*20,7,9,2,rubber,.8)
    }
    D(p,[92,-16,0],[92,-32,0],3.5,snow)
    D(p,[92,-31,0],[92,-33,0],4.6,snow)
    X(p,84,99,5.8,snow,5.8,-25)
    X(p,98,100,5,rubber,5,-25)
    B(p,99,-29,0,3,12,3,shadow,1)
  })
  shape('in10',p=>{
    lathe(p,[[-105,.1],[-104,1.6],[-98,3.3],[-93,4],[87,4]],carbon)
    B(p,93,0,0,14,45,27,snow,6.9)
    B(p,101,0,0,8,29,24,snow,4)
    for(const s of [-1,1]){
      B(p,89,14*s,0,9,6,26,snow,2.6)
      B(p,91,0,12*s,14,8,6,iron,1.6)
      for(let i=0;i<4;i++)B(p,88+2*i,0,15*s,.7,7,.3,shadow)
    }
  })
  function coil(p,c,pts,r,turns){
    const path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...scale(a))))
    mesh(p,new T.TubeGeometry(path,48*turns,r*.001,8,false),c)
  }
  for(let id of [11,12])shape('in'+id,p=>{
    const blue=id===11,c=blue?0x2e7aeb:0x45bb62,pts=[[-45,-23,6],[-61,-22,3],[-78,-11,0]]
    for(let i=0;i<=64;i++){
      const a=pi+pi*i/8,r=84+i*.44
      pts.push([r*Math.cos(a),r*Math.sin(a),6-i*.177])
    }
    pts.push([-101,-49,-4],[-60,-77,9],[46,-55,10],[77,11,7],[30,31,3],[0,30,0])
    coil(p,c,pts,3.12,5)
    X(p,-11,3,5,c,5,30)
    X(p,0,24,6,c,17,30)
    B(p,26,30,0,14,37,17,c,3.6)
    for(const y of blue?[17,43]:[15,24,45]){
      X(p,32,48,2.23,iron,2.23,y);X(p,42,46,2.34,silver,2.34,y)
    }
    B(p,33,blue?30:34,0,3,6,6,black,.8)
    B(p,-37,-23,6,21,blue?21:13,15,c,3)
    for(const y of blue?[-28,-18]:[-23]){
      X(p,-30,-22,5,black,5,y,6);X(p,-22,-21,2.65,shadow,2.65,y,6)
    }
  })
  for(let id of [13,14])shape('in'+id,p=>{
    const big=id===13
    const g=G(p,[0,39,0])
    X(g,-196,113,4.7,iron)
    if(big)X(g,-196,-70,4.9,silver)
    for(let s of [-1,1]){
      const jaw=G(g,[-196,0,0]);jaw.rotation.x=s===1?0:pi
      die(jaw,[[2,3],[-6,3.3],[-20,6],[-29,7],[-29,6],[-15,3],[-6,1],[1,0]],big?4:2.9,silver,.29)
    }
    lathe(g,[[96,5],[98,10],[108,14],[123,17],[129,16],[130,5],[96,5]],big?0x938966:0x744cbf)
    die(g,[[119,4],[159,4],[172,-12],[181,-12],[202,-7],[184,-17],[183,-22],[199,-40],[212,-59],[222,-87],[225,-104],[221,-103],[209,-69],[191,-40],[174,-22],[157,-13],[150,-25],[143,-44],[143,-57],[139,-50],[136,-45],[141,-33],[141,-26],[147,-20],[150,-14],[149,-5],[118,-4]],7,silver,1.3)
    C(g,[[142,-46,0],[142,-93,0],[138,-106,0],[126,-107,0],[116,-88,0],[114,-60,0],[122,-46,0],[141,-46,0]],2.1,iron)
    C(g,[[142,-84,0],[147,-63,0],[162,-43,0],[184,-55,0],[207,-80,0]],.87,iron).visible=!big
    pivot(g,155,-9,3.6,4.7)
    D(g,[big?106:137,3,0],[big?106:141,18,0],4,shadow)
    C(g,[[107,18,0],[104,20,0],[94,17,0],[91,13,0],[97,12,0]],1.5,black).position.x=big?0:.035
  })
  shape('in15',p=>{
    const g=G(p,[0,-51,0])
    X(g,-275,165,4.5,iron)
    X(g,-276,-271,4.54,shadow)
    X(g,-276.2,-275,3.4,0x214258)
    B(g,172,-15,0,18,95,52,rubber,6)
    for(let s of [-1,1]){
      bushing(g,162,-7,s*11,8)
      B(g,168,-33,18*s,12,18,6,black,2)
    }
    X(g,180,253,26,iron)
    X(g,251,255,27,silver)
    X(g,254,275,15,0x334667,9)
    B(g,212,0,24,52,29,5,shadow,2.3)
    M.plate(g,[.212,0,.0266],[.033,.016],'30°','#273642','#eaf3fb')
    B(g,207,24,0,34,7,38,snow,3)
    for(let z of [-11,0,11])D(g,[208,27,z],[208,28.5,z],4.2,iron)
    coil(p,0x3f5172,[[270,-51,0],[311,-42,0],[336,14,0],[293,116,3],[45,152,6],[-251,112,0],[-318,-38,0],[-186,-123,0],[180,-139,-1],[311,-95,3],[299,68,-6],[0,134,-9],[-255,70,-23],[-280,-88,-12],[-17,-153,-7],[218,-117,12],[300,17,-10],[112,111,-16],[-165,83,1],[-185,20,1],[-63,29,0]],6,5)
    X(p,-68,4,6,0x344663,17,29)
    B(p,30,29,0,57,34,34,snow,6)
    M.plate(p,[.03,.029,.0171],[.03,.014],'30°','#e9f2fe','#2a374c')
    X(p,57,90,4,silver,4,21)
    B(p,58,33,1,3,7,21,black)
  })
}

