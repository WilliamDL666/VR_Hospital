// Supply room, metre units. Each visible package has the same geometry as its handheld counterpart.
window.buildStock = function buildStock(names,slotIndex,stockOrder,readyPacks,cabLabel) {
  const T=THREE, V=T.Vector3, PI=Math.PI, m=(a,b,t)=>a+(b-a)*t;
  const group=(name)=>{const g=new T.Group();g.name=name;return g;};
  const rack=group('领取区正面 · 机器人用物柜与手术用物柜'),cabinet=group('齐平不锈钢储物柜'),cart=group('备物推车'),targets=[],points=[], prototypes=[];
  let seed=7301;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const steel=0xb7c1c6, edge=0xd5dfe1, dark=0x546368, slate=0x74858e, grip=0x224350, rubber=0x27343c, white=0xf4f7f9, fog=0xd3e1e8, cyan=0x247791, emerald=0x107f74;
  const makeCan=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const tx=(c,repeat=false)=>{let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;return t;};
  let print=makeCan(2048,3040), brush=makeCan(512,512), shade=makeCan(128,128);
  const accents=['#00655e','#215a80','#335c89','#14676e','#41576d'];
  let codes=[];
  const productColor=['#285b94','#12846c','#137b69','#2d6c9a','#3574ad','#2784a6','#ac6015','#195692','#287345','#2c7542','#227554','#28699c','#267676','#286797','#385199','#246da2','#2d6282','#2f6188','#225549','#224870','#293c7b','#286a70','#775297','#775297','#a5772a','#a5772a','#3789a6','#267493','#427d98','#3f865a','#267257','#356999','#335ca4','#257b7d','#377b88','#39508c','#665186','#253c78','#9b3970','#366278'];
  const draw=print.getContext('2d');
  function text(c,t,x,y,h,w,color='#142b38',bold=true){
    c.fillStyle=color;c.textAlign='left';c.textBaseline='middle';
    c.font=(bold?'bold ':'500 ')+h+'px "Microsoft YaHei","PingFang SC",sans-serif';c.fillText(t,x,y,w);
  }
  for(let i=0;i<names.length;i++){
    let row=slotIndex[i]?.cab??0,code=slotIndex[i]?.rc??'—',name=names[i]||code;
    codes.push(code);draw.save();draw.translate(i%4*512,Math.floor(i/4)*304);
    draw.fillStyle='#f3f7f5';draw.fillRect(0,0,512,304);
    draw.fillStyle=accents[row];draw.fillRect(4,4,110,86);
    text(draw,code,19,47,52,82,'white');
    text(draw,name,128,47,Math.min(45,Math.max(34,402/name.length)),366);
    draw.fillStyle='#d6e0e4';draw.fillRect(4,100,504,200);
    draw.fillStyle='#f2f5f6';draw.fillRect(10,106,492,188);
    let color=productColor[i];
    draw.fillStyle=color;draw.fillRect(16,113,10,174);
    text(draw,name,40,154,42,444,color);
    draw.fillStyle='#81929a';draw.fillRect(40,190,439,2);
    text(draw,code,42,234,46,144,color);
    for(let j=0;j<47;j++){draw.fillStyle='#243d48';draw.fillRect(246+j*5,214,1+Math.floor(rand()*3),49);}
    draw.restore();
  }
  let bc=brush.getContext('2d');
  bc.fillStyle='#f4f4f4';bc.fillRect(0,0,512,512);
  for(let j=0;j<4096;j++){
    bc.fillStyle=rand()>.5?'rgba(76,85,90,.025)':'rgba(255,255,255,.26)';
    bc.fillRect(620*rand()-128,512*rand(),18+230*rand(),.5+rand()*.5);
  }
  let sc=shade.getContext('2d');let radial=sc.createRadialGradient(64,64,0,64,64,64);
  radial.addColorStop(0,'rgba(12,22,26,.65)');radial.addColorStop(.58,'rgba(12,22,26,.42)');radial.addColorStop(.95,'rgba(12,22,26,.018)');radial.addColorStop(1,'rgba(12,22,26,0)');sc.fillStyle=radial;sc.fillRect(0,0,128,128);
  let matte=new T.MeshStandardMaterial({vertexColors:true,color:0xdddfe1,roughness:.7,metalness:.04});
  let metal=new T.MeshStandardMaterial({vertexColors:true,color:0xe3e4e5,roughness:.46,metalness:.42,map:tx(brush,true),roughnessMap:maps.map002});
  let ink=new T.MeshBasicMaterial({map:tx(print),vertexColors:true,toneMapped:false});
  let glass=new T.MeshStandardMaterial({color:0xabcee3,roughness:.17,metalness:.14,transparent:true,depthWrite:false,opacity:.31});
  let shadow=new T.MeshBasicMaterial({map:tx(shade),transparent:true,depthWrite:false,toneMapped:false});
  let hitMaterial=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
  let materials=[matte,metal,ink,glass,shadow];
  let palette=new Map();
  function rgb(c){if(!palette.has(c))palette.set(c,new T.Color(c));return palette.get(c);}
  // Local batching keeps each shelf location raycastable without per-rivet or per-fold draw calls.
  class Batch{
    constructor(){this.arr=[];}
    layer(n){this.g=this.arr[n]||(this.arr[n]={pos:[],color:[],uv:[],idx:[]});return this;}
    v(x,y,z,c,s=1,u=0,v=0){
      let q=this.g,idx=q.pos.length/3,col=rgb(c);
      q.pos.push(x,y,z);q.color.push(col.r*s,col.g*s,col.b*s);q.uv.push(u,v);return idx;
    }
    face(a,b,c,d,color,sh=[1,1,1,1],uv=null){
      const q=uv||[0,0,1,1], [x,y,w,h]=q;
      let i=this.v(...a,color,sh[0],x,y);
      this.v(...b,color,sh[1],w,y);this.v(...c,color,sh[2],w,h);this.v(...d,color,sh[3],x,h);
      this.g.idx.push(i,i+1,i+2,i,i+2,i+3);
    }
    box(x,y,z,w,h,d,c,n=0){
      this.layer(n);
      const l=x-w*.5,r=x+w*.5,t=y+h*.5,b=y-h*.5,f=z+d*.5,k=z-d*.5;
      const above=[1.02,1.02,1,1],front=[.77,.77,1,1],side=[.71,.73,.9,.92];
      this.face([l,b,f],[r,b,f],[r,t,f],[l,t,f],c,front,[0,0,w,h*3]);
      this.face([r,b,k],[l,b,k],[l,t,k],[r,t,k],c,front,[0,0,w,h*3]);
      this.face([r,b,f],[r,b,k],[r,t,k],[r,t,f],c,side,[0,0,d,h*3]);
      this.face([l,b,k],[l,b,f],[l,t,f],[l,t,k],c,side,[0,0,d,h*3]);
      this.face([l,t,f],[r,t,f],[r,t,k],[l,t,k],c,above,[0,0,w,d*3]);
      this.face([l,b,k],[r,b,k],[r,b,f],[l,b,f],c,[.62,.62,.62,.62]);
    }
    // Molded tray, soft pouch or rolled linen. Horizontal XZ rim with beveled upper and lower edges.
    rounded(x,y,z,w,h,d,r,c,n=0,fold=0,steps=2){
      this.layer(n);
      r=Math.min(w*.49,d*.49,r);
      const cap=Math.min(h*.29,r*.64),N=(steps+1)*4;
      const q=this.g,base=q.pos.length/3;
      for(let l=0;l<4;l++){
        let h0=[-h*.5,-h*.5+cap,h*.5-cap,h*.5][l];
        let rr=l===0||l===3?r-cap:r;
        for(let k=0;k<4;k++){
          const sx=(k==0||k==3)?1:-1,sz=(k<2)?1:-1;
          for(let j=0;j<=steps;j++){
            const a=(k+j/steps)*PI*.5,xx=(w*.5-r)*sx+Math.cos(a)*rr,zz=(d*.5-r)*sz+Math.sin(a)*rr;
            const dy=fold*(l===0?0:Math.sin(43*xx+z*87+13*zz+x*12)*.33+Math.sin(zz*77+y*151+xx*17)*.45);
            const tone=[.55,.79,.94,1.04][l];
            this.v(x+xx,y+h0+dy,z+zz,c,tone,xx/w+.5,zz/d+.5);
          }
        }
      }
      for(let k=0;k<N;k++){
        let a=base+k,b=base+((k+1)%N);
        for(let l=0;l<3;l++){q.idx.push(a,a+N,b,b,a+N,b+N);a+=N;b+=N;}
      }
      for(let i=1;i<N-1;i++)q.idx.push(base,base+i,base+i+1,base+N*3,base+N*3+i+1,base+N*3+i);
    }
    tube(start,end,r,c,n=1,segments=12,r2=r){
      this.layer(n);let a=new V(...start),b=new V(...end),d=b.clone().sub(a).normalize();
      let u=d.clone().cross(Math.abs(d.y)>.92?new V(1,0,0):new V(0,1,0)).normalize(),v=d.clone().cross(u);
      let top=this.g.pos.length/3;
      for(let j=0;j<2;j++)for(let k=0;k<segments;k++){
        let t=k*2*PI/segments,z=(j?b:a).clone().addScaledVector(u,Math.cos(t)*(j?r2:r)).addScaledVector(v,Math.sin(t)*(j?r2:r));
        this.v(z.x,z.y,z.z,c,1,k/segments,j);
      }
      for(let k=0;k<segments;k++){
        const i=top+k,h=top+(k+1)%segments;
        this.g.idx.push(i,h,i+segments,h,h+segments,i+segments);
        if(k>0&&k<segments-1)this.g.idx.push(top,h,i,top+segments,i+segments,h+segments);
      }
    }
    arc(x,y,z,rx,rz,start,end,r,c,n=0,div=14){
      let prev;for(let j=0;j<=div;j++){const a=m(start,end,j/div),pos=[x+rx*Math.cos(a),y,z+rz*Math.sin(a)];if(prev)this.tube(prev,pos,r,c,n,5);prev=pos;}
    }
    label(x,y,z,w,h,i,top=false){
      this.layer(2);
      const xx=i%4*512,yy=Math.floor(i/4)*304;
      const uv=[(xx+2)/2048,1-(yy+(top?299:92))/3040,(xx+510)/2048,1-(yy+(top?104:1))/3040];
      const l=x-w/2,r=x+w/2,a=h/2;
      if(top)this.face([l,y,z+a],[r,y,z+a],[r,y,z-a],[l,y,z-a],white,undefined,uv);
      else this.face([l,y-a,z],[r,y-a,z],[r,y+a,z],[l,y+a,z],white,undefined,uv);
    }
    ao(x,y,z,w,d){this.layer(4);this.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],white);}
    bake(root){
      root.updateMatrixWorld(true);
      let v=new T.Vector3();
      for(const mesh of root.children){
        const {geometry:g,material:mat,matrixWorld:a}=mesh,q=this.layer(materials.indexOf(mat)).g;
        const {position:p,color:c,uv:u}=g.attributes,base=q.pos.length/3;
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i).applyMatrix4(a);
          q.pos.push(v.x,v.y,v.z);q.color.push(c.getX(i),c.getY(i),c.getZ(i));q.uv.push(u.getX(i),u.getY(i));
        }
        for(let id of g.index.array)q.idx.push(id+base);
      }
    }
    flush(parent){
      this.arr.forEach((a,i)=>{
        let g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(a.pos,3));
        g.setAttribute('color',new T.Float32BufferAttribute(a.color,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));
        g.setIndex(a.idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
        let mesh=new T.Mesh(g,materials[i]);
        mesh.castShadow=i<2;mesh.receiveShadow=i<2;
        if(i===4){mesh.raycast=()=>{};mesh.renderOrder=-1;}
        parent.add(mesh);
      });
      return parent;
    }
  }

  function crate(b,x,y,z,w,h,d,cap=0x357587){
    b.rounded(x,y+h*.45,z,w,h*.9,d,.014,steel,1);
    b.rounded(x,y+h*.83,z,w+.002,h*.075,d+.002,.013,dark,1);
    b.rounded(x,y+h*.925,z,w+.001,h*.15,d+.001,.014,cap,1);
    for(let k of [-1,1]){
      let lx=x+k*w*.33;
      b.box(lx,y+h*.644,z+d*.5+.002,w*.1,h*.49,.005,slate,1);
      b.box(lx,y+h*.679,z+d*.5+.005,w*.083,h*.39,.003,edge,1);
      b.box(lx,y+h*.636,z+d*.5+.007,w*.049,h*.093,.003,dark,1);
    }
    b.box(x,y+h*.42,z+d*.5+.001,w*.324,h*.44,.002,fog);
    b.box(x,y+h*.464,z+d*.5+.0025,w*.26,h*.075,.002,slate);
    b.box(x,y+h*.35,z+d*.5+.0025,w*.18,h*.039,.002,slate);
  }
  function textile(b,x,y,z,w,h,d,c,s=true){
    b.rounded(x,y+h*.46,z,w*.99,h*.92,d,.014,c,0,h*.08);
    b.rounded(x+.001,y+h*.74,z+.001,w,h*.46,d,.011,c,0,h*.09);
    if(s){
      for(let k of [-1,1])b.box(x+k*w*.325,y+h*.5,z,w*.054,h*1.04,d+.005,0xe5eceb);
    }
  }
  function makeItem(i){return prototypes[i].clone(true);}
  for(let i=0;i<names.length;i++){prototypes[i]=readyPacks[i];prototypes[i].userData.code=codes[i];prototypes[i].name=codes[i]+" "+names[i]}

  const hitBox=new T.BoxGeometry(.537,.346,.498)
  const pitch=.548
  for(const section of [0,1]){
    const frame=new Batch(), c=section?stockOrder[1].length/4:2, width=c*pitch+.052, cx=section?.599:-(stockOrder[1].length/4*pitch/2+.0015)
    let unit=group(section?'手术用物柜':'机器人用物柜')
    rack.add(unit)
    const rail=width/2-.012
    // One carcass: side panels, plinth and header share the front plane of the shelf labels.
    for(const side of [-1,1])frame.box(cx+side*(width/2-.009),1.122,0,.018,2.244,.542,0xc3ced2)
    frame.box(cx,2.036,0,width-.036,.02,.54,0xffffff)
    frame.box(cx,1.162,-.262,width-.036,1.77,.014,0xa9b6bc)
    frame.box(cx,.041,-.018,width-.036,.082,.49,rubber)
    frame.box(cx,.188,0,width-.036,.206,.538,0xb4c0c5)
    for(let k=0;k<c;k++){
      const x=cx+(k-(c-1)/2)*pitch
      frame.box(x,.188,.2705,pitch-.008,.198,.003,0xc9d3d6)
      frame.box(x,.262,.2735,.13,.012,.004,slate,1)
    }
    for(let k=1;k<c;k++)frame.box(cx+pitch*(k-c/2),1.162,-.252,.018,1.75,.008,0x8f9da4)
    const boardColor=section?'#275575':'#096c66'
    frame.box(cx,2.139,0,width-.036,.19,.538,0x485f6c)
    frame.box(cx,2.239,0,width,.011,.542,0xc3ced2)
    sign(unit,width-.014,.181,cx,2.139,.272,'',boardColor,49)
    sign(unit,.945,.173,cx,2.139,.273,cabLabel[section],boardColor,68)
    for(let row=0;row<4;row++){
      let y=1.64-row*.417
      frame.box(cx,y-.023,-.006,width-.036,.045,.52,0x9fadb4,1)
      frame.box(cx,y-.048,.249,width-.036,.095,.039,0x465964)
      for(let col=0;col<c;col++){
        let x=cx+(col-(c-1)/2)*pitch,i=stockOrder[section][row*c+col];if(i==null)continue;let base=group(codes[i]+' '+names[i]),b=new Batch()


      base.position.set(x,y,0);base.userData={code:codes[i],index:i};
      b.label(0,-.048,.2715,.534,.085,i);
      b.rounded(0,.008,-.008,.521,.016,.493,.02,0x586e7a,1);
      for(let q of [-1,1])b.box(q*.258,.045,-.018,.007,.071,.466,steel,1);
      b.box(0,.023,.232,.518,.036,.01,slate,1);
      b.box(0,.041,.232,.516,.004,.012,edge,1);
      for(let t=0;t<2;t++){
        let dx=t===0?-.11:.143,ww=t===0?.269:.205;
        let h=[.035,.046,.027,.064,.04][(i+2*t)%5],num=Math.max(2,Math.floor((.154+.085*rand())/h));
        let fill=[0xc6d4db,0xf4f5f1,0xe0e6e4,0xc6dbe7,0x99b6c9][(i+t)%5];
        if(section===0)fill=[0x4984b0,0x375a99,0x5483a5][(i+t)%3];
        for(let k=0;k<num;k++){
          const sx=dx+(rand()-.5)*.01;
          let z=t===0?-.106:-.047;
          b.box(sx,.016+h*(k+.5),z,ww-.013,h-.002,.224,fill);
          b.box(sx,.016+h*(k+.57),z+.112,ww-.053,.004,.002,productColor[i]);
          b.box(sx-ww*.27,.016+h*(k+.53),z+.114,.042,h*.48,.002,white);
        }
      }
      
      let obj=makeItem(i),[w,h,d]=obj.userData.size;
      let angle=.72,scale=1.19;
      if(h>.054){angle=.27;scale=1.03;}
      obj.rotation.x=angle;obj.scale.setScalar(scale);
      obj.position.set(-.078,.0225+d*.5*Math.sin(angle)*scale,.14);
      // Welded inclined backing under the front pouch; no unsupported or floating items.
      const A=obj.position,co=Math.cos(angle),si=Math.sin(angle),topY=A.y+d*.5*si*scale,topZ=.14-d*.5*co*scale;
      const frontZ=.14+d*.5*co*scale,l=A.x-w*.5*scale-.004,r=A.x+w*.5*scale+.004;
      b.layer(1);
      b.face([l,.020,frontZ],[r,.020,frontZ],[r,topY-.002,topZ],[l,topY-.002,topZ],slate);
      b.face([l,.016,topZ],[l,.016,frontZ],[l,.020,frontZ],[l,topY-.002,topZ],slate);
      b.face([r,.016,frontZ],[r,.016,topZ],[r,topY-.002,topZ],[r,.020,frontZ],slate);
      b.box(A.x,.022,frontZ+.004,r-l,.014,.008,edge,1);
      base.add(obj);
      points[i]=new V(x-.078,y+obj.position.y+h*.5*Math.cos(angle)*scale,.14+h*.5*Math.sin(angle)*scale);
      let pick=new T.Mesh(hitBox,hitMaterial);pick.position.set(0,.091,0);
      base.add(pick);b.flush(base);targets[i]=base;unit.add(base);
    }
  }
  frame.flush(unit);}
  const c=new Batch();
  c.rounded(0,.881,0,1.34,.038,.72,.036,steel,1,0,6);
  c.rounded(0,.855,0,1.302,.023,.68,.028,slate,1,0,5);
  c.rounded(0,.259,0,1.303,.033,.684,.034,steel,1,0,5);
  c.rounded(0,.245,0,1.29,.017,.67,.028,dark,1,0,5);
  for(let x of [-.607,.607]){
    for(let z of [-.302,.302]){
      c.tube([x,.14,z],[x,.86,z],.019,steel,1,20);
      for(let y of [.145,.233,.28,.835])c.tube([x,y-.006,z],[x,y+.006,z],.024,slate);
      c.tube([x,.116,z],[x,.164,z],.027,edge);
      c.tube([x,.135,z],[x,.145,z],.029,grip);
      let p=x-.008*Math.sign(x);
      c.tube([p,.062,z-.019],[p,.062,z+.019],.061,rubber,0,24);
      c.tube([p,.062,z-.022],[p,.062,z+.022],.045,slate,1,20);
      for(let s of [-1,1]){
        let u=z+s*.024;
        c.tube([p,.062,u],[x,.128,u],.014,steel,1,10);
        c.tube([p,.062,u],[p,.062,u+s*.008],.011,edge);
        c.tube([p,.062,u+s*.008],[p,.062,u+s*.009],.006,dark);
      }
      c.box(p+.039,.122,z,.048,.012,.04,grip);
      c.ao(p,.002,z,.141,.114);
    }
    c.tube([x,.383,-.304],[x,.383,.304],.008,edge);
    c.tube([x,.799,-.302],[x,.799,.302],.013,steel,1,16);
    const outside=x+Math.sign(x)*.032
    for(let side of [-1,1]){
     const z=side*.302
     c.tube([x,.794,z],[x,.872,z],.016,steel,1,24)
     c.tube([x,.825,z],[x,.854,z],.021,edge,1,24)
     c.tube([x,.866,z],[outside,.991,z],.016,steel,1,24)
     for(let j=0;j<10;j++){
       const p=k=>[outside,.991+.068*Math.sin(k*Math.PI/20),side*(.234+.068*Math.cos(k*Math.PI/20))]
       c.tube(p(j),p(j+1),.016,steel,1,24)
     }
    }
    c.tube([outside,1.059,-.234],[outside,1.059,.234],.016,steel,1,24)
    c.tube([outside,1.059,-.184],[outside,1.059,.184],.018,grip,1,24)
    for(let side of [-1,1])c.tube([outside,1.059,side*.181],[outside,1.059,side*.193],.019,edge,1,24)
  }
  c.tube([-.607,.38,-.302],[.607,.38,-.302],.009,edge);
  
  // The lower deck stays clear: later packages are laid here.
  c.rounded(0,.2765,0,1.21,.003,.59,.02,0x5b7f8c,0,0,4);
  c.flush(cart);
  // The OR positioning cabinet uses this very same frame. Only the contents
  // of the first reserved open bays are replaced by interactive products.
  function makeCabinet(reserved=0,unit=cabinet){
  const f=new Batch();
  f.box(0,.061,-.016,2.64,.118,.479,0x394852,1);
  f.box(0,.448,-.014,2.68,.664,.486,slate,1);
  f.box(0,1.494,-.245,2.683,1.475,.029,dark,1);
  for(let y of [.123,.773,1.14,1.505,1.87,2.233]){
    f.box(0,y,0,2.697,.031,.518,steel,1);
    f.box(0,y+.013,.259,2.697,.004,.002,edge,1);
  }
  for(let x of [-1.334,-.448,.445,1.334])f.box(x,1.175,0,.027,2.14,.518,steel,1);
  for(let j=0;j<6;j++){
    let x=(j-2.5)*.44;
    f.box(x,.447,.243,.431,.609,.029,steel,1);
    f.box(x,.743,.258,.426,.004,.003,edge,1);
    f.box(x,.658,.257,.149,.044,.004,dark,1);
    f.box(x,.67,.259,.147,.011,.002,edge,1);
    if(j<2){
      for(let side of [-1,1])f.box(x+side*.194,1.501,.249,.04,1.434,.021,steel,1);
      for(let y of [.814,2.19])f.box(x,y,.249,.351,.052,.021,steel,1);
      f.box(x,1.505,.236,.359,1.35,.005,0x68899b,3);
      f.box(x+(j===0?.154:-.154),1.414,.241,.027,.275,.006,dark,1);
      f.box(x+(j===0?.154:-.154),1.414,.251,.015,.24,.014,edge,1);
    }
  }
  for(let t=0;t<3;t++){
    for(let j=0;j<4;j++){
      let y=.789+j*.365;
      for(let p=0;p<2;p++){
        let x=(t-1)*.89+(p-.5)*.413;
        f.ao(x,y+.002,0,.479,.518);
        if(t>0&&(3-j)*4+(t-1)*2+p<reserved)continue;
        if(j===0||j===3&&p===1||t===0&&j===1){
          crate(f,x,y,-.003,.383,.235,.404,(j+t+p)%2?0x829298:0x306c7d);
          if((p+t+j)%3===0)f.box(x,y+.264,0,.358,.05,.371,fog);
        }else{
          let n=3+(j+t+p)%2;
          for(let k=0;k<n;k++){
            let color=[0x689abc,0x95bed8,0x4f83a7,0x82b0d0,0x5696bf,0xc8dce9][(j+t+p+k)%6];
            textile(f,x+.012*(rand()-.5),y+.0375+k*.074,-.005+rand()*.012,.369,.071,.406,color,(k+j+p)%3===0);
          }
        }
      }
    }
  }
  
  f.flush(unit);
  }
  makeCabinet();
  return {rack,cart,cabinet,targets,points,makeItem,makeCabinet};
};
