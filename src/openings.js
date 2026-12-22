const siteSkin=skin.clone()
siteSkin.vertexColors=true;siteSkin.roughness=.76;siteSkin.side=T.DoubleSide
function siteY(which,x,z){return surface(x,z)+(which?renalLift(x,z):0)}
function modelSites(which){
 const pts=siteCentres[which],positions=[],colors=[],uv=[],index=[]
 const slope=which?1:0
 const poly=34,m=poly*4
 function vertex(x,z,y,r,g,b){
  positions.push(x,y+siteY(which,x,z),z)
  uv.push(x,z);colors.push(r,g,b)
  return positions.length/3-1
 }
 for(let j=0;j<pts.length;j++){
  const [x,z]=pts[j],isMid=!which&&j===1
  const lower=j?(pts[j-1][slope]+pts[j][slope])/2:(which?.257:-.223)
  const upper=j<pts.length-1?(pts[j+1][slope]+pts[j][slope])/2:(which?.643:.223)
  const L=which?-.223:lower,R=which?.223:upper,F=which?lower:.257,B=which?upper:.643
  const outer=[[L,F],[R,F],[R,B],[L,B]]
  // A continuous inner wall and a compressed lip, with a shallow cross-shaped recess on the camera site.
  const centre=vertex(x,z,-.009,.032,.013,.013)
  const rings=[
   [.39,-.0082,.051,.021,.021],[.74,-.0055,.106,.046,.039],[.9,-.0028,.259,.126,.115],
   [1,-.00038,.57,.323,.291],[1.09,.00086,.858,.657,.572],[1.19,.00115,1.045,.91,.857],
   [1.34,.00066,1.004,.938,.893],[1.66,.00012,.98,.948,.927],[1.9,0,1,1,1]
  ]
  const ng=rings.length+10,first=centre+1
  for(let i=0;i<m;i++){
   const seg=Math.floor(i/poly),r=i%poly/poly
   const edgeX=mix(outer[seg][0],outer[(seg+1)%4][0],r),edgeZ=mix(outer[seg][1],outer[(seg+1)%4][1],r)
   const vx=edgeX-x,vz=edgeZ-z,max=Math.hypot(vx,vz),dx=vx/max,dz=vz/max,a=Math.atan2(dz,dx)
   let width=.0078+.00032*Math.sin(j*1.4)
   if(isMid){
    const ai=a+.034,ca=Math.abs(Math.cos(ai+Math.PI/4)),sa=Math.abs(Math.sin(ai+Math.PI/4))
    width=1/Math.pow((Math.max(ca,sa)/.015)**5+(Math.min(ca,sa)/.00226)**5,.2)
   }
   width*=1+.028*Math.sin(5*a+1.57*j)+.023*Math.sin(3*a-1.4)+.016*Math.cos(12*a-j)
   for(const [f,h,cr,cg,cb] of rings){
    let dist=width*f
    vertex(x+dx*dist,z+dz*dist,h*(1+.072*Math.cos(7*a+j)),cr,cg,cb)
   }
   for(let q=1;q<=10;q++){
    const d=mix(1.9*width,max,q/10)
    vertex(x+dx*d,z+dz*d,0,1,1,1)
   }
   let cur=first+i*ng,next=first+((i+1)%m)*ng
   index.push(centre,next,cur)
   for(let q=0;q<ng-1;q++){
    const c=cur+q,n=next+q
    index.push(c,n,c+1,c+1,n,n+1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(index);g.computeVertexNormals()
 const visible=add(patient,new T.Mesh(g,siteSkin));visible.receiveShadow=true;visible.visible=false
 visible.name='实训模型 · '+(which?'三处圆孔':'圆孔与交叉切口')
 return visible
}
const sites=[modelSites(0),modelSites(1)]
function exposeSites(count,docked=null){
 const o=count>0?op:-1
 sites[0].visible=o===0;sites[1].visible=o===1
 underWindow.visible=o===-1
 for(const [i,u] of portals.entries()){
  u.g.visible=i<count;u.j.visible=i<count
  u.p.visible=i<count&&(docked===null||!!docked[i])
  u.mark.visible=u.p.visible
 }
}
function bareSitesCam(){
 const p=world(patient,0,1.068,.446)
 const eye=p.clone().add(V(.002,.417,.044))
 fly(eye,p,43,true)
}
