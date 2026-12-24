const proto7=await load22('__bin322__')
function rig7(proto){
 const root=group(filmRoom),G={};proto.traverse(o=>{if(o.userData.module7)G[o.userData.module7]=o})
 root.name='B01 · 分件平台车'
 const targets=[],parts=[],controllers=[],Y=V(0,1,0),sleeves=[],labels=[]
 const fixed=group(root);fixed.name='平台车 · 承载机构与后部操作站'
 for(const k of ['Chassis','Mast','Boom','Crown','Socket','DrivePad'])fixed.add(G[k])
   const filmMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.FrontSide,
    vertexShader:`
      varying vec3 N,E;
      varying vec2 U;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal; E=-p.xyz; U=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 N,E;
      varying vec2 U;
      void main(){
        vec3 n=normalize(N),v=normalize(E);
        vec3 r=(vec4(reflect(-v,n),0.) * viewMatrix).xyz;
        float f=pow(1.-max(0.,dot(n,v)),2.3);
        float w=pow(max(0.,1.-abs(dot(r,vec3(.946,.321,.0))+.34)),26.);
        float b=pow(max(0.,1.-abs(dot(r,vec3(-.146,.989,.0))-.60)),16.);
        float h=pow(max(0.,dot(r,normalize(vec3(.60,.63,.43)))),12.);
        float micro=.82+.16*sin(U.x*441.+sin(U.y*216.+U.x*7.)); float lamp=min(1.,(.98*w+.69*b+.85*h)*micro);
        float edge=.31*pow(abs(sin(6.283185*U.x)),80.);
        float weld=1.-smoothstep(.0007,.0025,min(abs(U.x-.112),abs(U.x-.405)));
        float hem=1.-smoothstep(.012,.017,U.y);
        float gather=.5+.5*sin(320.*U.y+7.*cos(31.*U.x+U.y*48.));
        vec3 color=mix(vec3(.21,.26,.31),vec3(.61,.72,.78),.5+.5*(vec4(n,0.) * viewMatrix).y);
        color=mix(color,vec3(.91,.98,1.),min(1.,.97*lamp+.64*f+.33*weld+edge));
        float opacity=.058+.20*f+lamp*.52+.14*weld+hem*(.15+.28*gather)+edge*.28;
        // Three small registration chevrons printed onto the moving film.
        vec2 p=vec2((U.x-.25)*1.25,U.y);
        float yy=mod(p.y-.14,.032);
        float printMask=step(.14,p.y)*step(p.y,.235)*step(abs(p.x),.033)
          *(1.-smoothstep(.006,.008,abs(yy+.50*abs(p.x)-.025)));
        color=mix(color,vec3(.018,.375,.255),printMask);
        opacity=mix(opacity,.9,printMask);
        gl_FragColor=vec4(color,min(.94,opacity));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const cuffM=new T.MeshStandardMaterial({color:0xdff5fa,roughness:.21,metalness:.14,transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide});
  cuffM.forceSinglePass=true;
  const edgeM=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 U;varying vec3 N;
      void main(){U=uv;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 U;varying vec3 N;
      void main(){
        float x=fract(20.*U.x);
        float band=step(.065,x)*step(x,.935)*step(abs(U.y-.5),.33);
        vec3 tint=mix(vec3(.94,.98,.97),vec3(.012,.405,.179),band);
        gl_FragColor=vec4(tint*(.65+.35*abs(normalize(N).z)),.9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  edgeM.forceSinglePass=true;

 const old={filmMaterial,edgeM,cuffM}
  function plastic(p,length,rad,rank,offset=0){
 let o=group(p,0,offset,0);o.name='透明薄膜与热封卷边'
 const mesh=new T.PlaneGeometry(1,1,70,88),pa=mesh.attributes.position
 for(let j=0;j<=88;j++)for(let i=0;i<=70;i++){
 const u=i/70*Math.PI*2,t=j/88,k=j*71+i
 let r=rad*(.9+.075*Math.cos(t*10)+.048*Math.sin(u*7+t*22)+.021*Math.cos(u*23-t*13)+.022*Math.sin(t*76+5*Math.sin(u*9+t*8))+.011*Math.cos(t*134+u*19))
 r*=1-.10*Math.pow(Math.abs(2*t-1),7)
 if(rank<4){
 r*=1+.43*T.MathUtils.smoothstep(t,.644,.72)
 for(let y of [.15,.255,.406])r=T.MathUtils.lerp(.066,r,T.MathUtils.smoothstep(Math.abs(t*length-y),.001,.024))
}pa.setXYZ(k,r*Math.cos(u),length*t+.0025*Math.sin(u*8+t*21),r*Math.sin(u));mesh.attributes.uv.setXY(k,i/70,t)
 }
 mesh.computeVertexNormals();mesh.computeBoundingSphere()
 const sheet=add(o,new T.Mesh(mesh,old.filmMaterial));sheet.name='褶皱透明膜';sheet.renderOrder=4
 let edge=group(o);edge.name='弹性收口'
 ring21(edge,0,rad*.89,.005,old.cuffM);add(edge,new T.Mesh(new T.CylinderGeometry(rad*.89,rad*.865,.008,60,1,true),old.cuffM)).renderOrder=7
 const seal=ring21(o,.005,rad*.88,.004,old.cuffM);seal.renderOrder=5
 return t=>{o.visible=t>0;const nr=Math.round(88*t);mesh.setDrawRange(rank<4?420*(88-nr):0,420*nr);edge.position.y=length*(rank<4?1-t:t);seal.visible=rank>=4||t>.98;if(rank<4)edge.scale.x=edge.scale.z=1+.43*T.MathUtils.smoothstep(1-t,.644,.72)}
 }

 function jacket(arm,idx){
  const g=group(arm);g.userData.cover7=true;g.name='透明无菌套 · 肩肘段'
  const U=80,N=76,w=U+1,mesh=new T.PlaneGeometry(1,1,U,N),pa=mesh.attributes.position
  const body=add(g,new T.Mesh(mesh,filmMaterial));body.name='热封膜面';body.renderOrder=4;body.frustumCulled=false
  const band=group(g);band.name='分段绿色定位带'
  for(let j=0;j<14;j++){
   let ma=mat(0x137952,.49,.02);ma.side=T.DoubleSide
   let b=add(band,new T.Mesh(new T.CylinderGeometry(.121,.124,.021,8,1,true,j*Math.PI/7,.421),ma))
  }
  const rim=ring21(band,0,.122,.0035,old.cuffM);rim.position.y=.014
  ring21(band,-.014,.124,.0035,old.cuffM)
  const shape=[]
  for(let l=0;l<=N;l++)for(let k=0;k<=U;k++){
   let u=k/U*2*Math.PI,t=l/N
   let r=.147+.015*Math.cos(9*t)+.022*Math.sin(t*3.142)
   r+=.013*Math.cos(u*6+t*14+idx)+.005*Math.sin(u*18+t*33)+.003*Math.sin(u*26-t*11)+.009*Math.cos(t*46+3*Math.sin(u*6-3*t))
   r=T.MathUtils.lerp(r,.120,T.MathUtils.smoothstep(t,.79,.922))
   shape.push([Math.cos(u)*r,Math.sin(u)*r,.005*Math.sin(u*7+t*22)])
   mesh.attributes.uv.setXY(l*w+k,k/U,t)
  }
  let prev='',end=V()
  function fit(A,B,C,D,f,x,cuff){
   const id=D.toArray().join(',')+cuff.toArray().join(',');if(prev===id)return;prev=id
   end.copy(cuff).addScaledVector(Y,.162);band.position.copy(end);band.position.y-=.058
   const from=D.clone().addScaledVector(Y,-.082),near=C.clone().lerp(B,.085).addScaledVector(Y,-.04)
   const spine=new T.CatmullRomCurve3([from,near,B.clone().lerp(A,.065),A,cuff.clone().addScaledVector(Y,-.073),end])
   for(let j=0;j<=N;j++){
    let t=j/N,a=spine.getPoint(t),axis=spine.getTangent(t),forward=x.clone().cross(axis).normalize()
    let side=axis.clone().cross(forward)
    for(let i=0;i<=U;i++){
     let m=j*w+i,[p,q,h]=shape[m]
     pa.setXYZ(m,a.x+p*side.x+q*forward.x,a.y+p*side.y+q*forward.y+h,a.z+p*side.z+q*forward.z)
    }
   }
   pa.needsUpdate=true;mesh.computeVertexNormals();mesh.computeBoundingSphere()
  }
  return {fit,show(t){g.visible=t>0;band.visible=t>.93;mesh.setDrawRange(0,U*6*Math.round(N*t))}}
 }
 for(let i=0;i<4;i++){
  const n=i+1,arm=group(root),wing=G['Wing'+n],hanger=G['Head'+n],get=k=>G['A'+n+'_'+String(k).padStart(2,'0')]
  arm.name='机械臂 '+n;targets.push(arm);arm.add(wing)
  const shoulder=get(3),elbow=get(4),wrist=get(5),feed=get(6),A0=get(1)
  const relative=(o,v=V())=>arm.worldToLocal(o.localToWorld(v))
  const home=relative(feed,V(-.0432,-.19586,-.102)),restAxis=relative(feed,V(-.531,.84736,0)).sub(relative(feed)).normalize()
  const rail=group(arm);rail.name='进给导轨与滑座 '+n
  rail.position.copy(home);rail.quaternion.setFromUnitVectors(Y,restAxis)
  const seat=group(rail)
  for(const l of [shoulder,elbow,wrist])arm.attach(l)
  rail.attach(feed);seat.attach(get(7))
  const J=[shoulder,elbow,wrist],A=shoulder.position.clone(),B=elbow.position.clone(),C=wrist.position.clone(),D=relative(feed),ref=[A,B,C,D]
  const rot=J.map(j=>j.quaternion.clone()),unit=J.map((o,k)=>ref[k+1].clone().sub(ref[k]).normalize()),length=J.map((o,k)=>ref[k+1].distanceTo(ref[k]))
  const bag=jacket(arm,i),wrap=group(rail,0,.004,-.024);wrap.name='透明无菌套 · 导轨段';wrap.userData.cover7=true
  const sh=plastic(wrap,.594,.085,i,0),ties=[.124,.253,.397].map(y=>ring21(wrap,y,.078,.00245,mat(0xf6f7f6,.58)))
  const extend=hanger.position.clone(),u=extend.clone().normalize()
  let prev=null
  function move(e,t=0,high=false,gather=1){
    const id=(t===0?'start':t+e.toArray().join(','))+'@'+high+'@'+gather;if(prev===id)return;prev=id
    const pos=home.clone().lerp(e,t);pos.y+=.065*Math.sin(Math.PI*t)
    const axis=restAxis.clone().lerp(high===4?V((i-1.5)*.032,.99,-.181).normalize():high===2?V((i-1.5)*.435,.99,-.156).normalize():high===3?V((i-1.5)*.21,.97,.05).normalize():V((i-1.5)*.42,1,(i===3?-.07:.041)).normalize(),t).normalize()
    if(gather<1)axis.lerp(V((i-(activeArms()-1)*.5)*.133,1,-.069).normalize(),1-gather).normalize()
    rail.position.copy(pos);rail.quaternion.setFromUnitVectors(Y,axis)
    const delta=extend.clone().multiplyScalar(-t*(high===4?mix([.129,.26,.28,.126][i],[.328,.72,.827,.306][i],gather):high===2?[.19,.53,.53,.19][i]:high===3?-.03:[.29,.16,.16,.29][i]))
    hanger.position.copy(extend).add(delta)
    for(const body of wing.children)if(body!==hanger){
     body.matrixAutoUpdate=false;const m=body.matrix.identity()
     for(let k=0;k<3;k++)for(let l=0;l<3;l++)m.elements[k+l*4]+=delta.getComponent(k)/extend.length()*u.getComponent(l)
     body.matrixWorldNeedsUpdate=true
    }
    const a=A.clone().add(delta),d=relative(feed),p=[a.clone(),B.clone().addScaledVector(delta,.73),C.clone().lerp(d.clone().add(V((i-1.5)*.095,.193,-.16)),.61*t),d.clone()]
    if(t>0){
     if(high===4){
      const s=i<2?-1:1
      const e=T.MathUtils.smootherstep(t,0,1)*gather
      p[1].lerp(a.clone().add(V(s*.078,-.244,-.105)),e)
      p[2].lerp(d.clone().add(V(s*.156,.168,-.231)),e)
     }
     for(let it=0;it<24;it++){
      p[3].copy(d)
      for(let k=2;k>=0;k--)p[k].sub(p[k+1]).setLength(length[k]).add(p[k+1])
      p[0].copy(a)
      for(let k=1;k<=3;k++)p[k].sub(p[k-1]).setLength(length[k-1]).add(p[k-1])
      if(p[3].distanceTo(d)<.00008)break
     }
     p[3].copy(d)
    }
    for(let j=0;j<J.length;j++){
       J[j].position.copy(p[j]);J[j].quaternion.setFromUnitVectors(unit[j],p[j+1].clone().sub(p[j]).normalize()).multiply(rot[j])
    }
    const f=d.clone().sub(a);f.y=0;f.normalize()
    bag.fit(a,p[1],p[2],d,f,V(f.z,0,-f.x),relative(A0))
  }
  move(home)
  controllers.push({move,fold:()=>move(home),home,restAxis,arm,rail,hanger,wrap,ties,motor:seat,jaw:feed,shoulder,elbow,wrist})
  parts.push(home.clone().addScaledVector(restAxis,.261))
  sleeves.push(t=>{let v=Math.min(1,t*1.69);wrap.visible=v>0;sh(v);ties.forEach(a=>a.visible=v*.594>a.position.y);bag.show(Math.max(0,(t-.45)/.55))})
 }

 const pole=group(root,0,0,-1.31);pole.name='中心立柱与吸附接口'
 targets.push(pole);parts.push(V(0,1.38,-1.08))
 axial(pole,V(0,1.38,.172),V(0,1.38,.195),.083,dvDark)
 axial(pole,V(0,1.38,.195),V(0,1.38,.203),.061,inox)
  const disk=group(pole);disk.name='罩卡磁吸盘'
 axial(disk,V(0,0,0),V(0,0,.018),.072,chrome)
 axial(disk,V(0,0,.018),V(0,0,.021),.055,dvDark)
 axial(disk,V(0,0,.021),V(0,0,.022),.041,signal)
 for(let k=0;k<8;k++){let x=.063*Math.cos(k*.7854),y=.063*Math.sin(k*.7854);axial(disk,V(x,y,.018),V(x,y,.021),.003,sealBlack,.003,6)}
 const cover=plastic(pole,1.37,.286,4,.48)
 const wrapping=pole.children.at(-1),surface=wrapping.children[0].geometry.attributes.position
 const white5=mat(0xf4f4ef,.51,.01),green5=mat(0x168941,.42,.02)
 const markings=group(wrapping);markings.name='立柱套 · 绿色定位带与方向标'
 function ribbon5(name,ma,gap,halfWidth,pitch,raise){
  const p=[],faces=[]
  for(let j=0;j<70;j++){
   const q=j+68*71
   let k=p.length/3
   for(let a of [0,1])for(let b of [-1,1]){
    let u=V().fromBufferAttribute(surface,q).lerp(V().fromBufferAttribute(surface,q+1),a?1-gap:gap)
    p.push(u.x*(1+raise),u.y+b*halfWidth+pitch,u.z*(1+raise))
   }
   faces.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(p,3));m.setIndex(faces);m.computeVertexNormals()
  ma.side=T.DoubleSide;const band=add(markings,new T.Mesh(m,ma));band.name=name
 }
 ribbon5('白色基带',white5,0,.018,0,.048)
 ribbon5('绿色分段条',green5,.035,.012,0,.055)
 box(markings,.053,.088,.003,0,.986,.313,white5,.001)
 for(let h of [.964,1.004]){
  box(markings,.008,.024,.001,0,h,.315,green5)
  for(let j of [-1,1])box(markings,.008,.02,.001,j*.0065,h+.009,.315,green5).rotation.z=j*.78
 }
 sleeves.push(t=>{cover(t);markings.visible=t>=.79;disk.visible=t>0;disk.position.set(0,.5+Math.min(1,t/.92)*.88,.332-.131*Math.max(0,(t-.9)*10))})
 const pose=(i,t)=>sleeves[i](Math.min(1,Math.max(0,t)))
 for(let i=0;i<5;i++)pose(i,0)

 return {root,targets,parts,controllers,pose,labels,G}
}
const film=rig7(proto7),panel6=film.G.DrivePad,brace6=film.G.Socket
const padNames6=['触摸屏','紧急停止','驱动开关','位置控制器','电池指示灯','电源','线缆托架','高度控制器','车把']
function padHit6(r){
 for(let h of r.intersectObject(panel6,true)){
  let key=h.object.userData.hotkey
  if(key)return {kind:'controller',i:Number(key.at(-1))-1,uv:h.uv,pos:h.point,dist:h.distance}
 }
}
const [tips22,steel22,empty22]=await Promise.all(['__bin323__','__bin324__','__bin325__'].map(load22))
steel22.name='双开玻璃医用钢柜 · 封闭底柜'
