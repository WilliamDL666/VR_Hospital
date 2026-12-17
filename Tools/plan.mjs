import {deck} from './deck.mjs'
export function arrange(M,shape) {
 const {rooms,blocks}=deck(M,shape)
 const parts=[]
 function attach(i,key,x=0,y=0,z=0,sx=1,sz=1,rx=0,ry=0){
    parts.push({key,i,x,y,z,sx,sz,rx,ry})
 }
 const block=(x,z,w,d)=>blocks.push({x,z,w,d})
 const clamp=(r,key)=>attach(rooms.indexOf(r),key,r.x,0,r.z+r.d*.135,r.w/10,r.d/10)
 shape('threshold',p=>M.box(p,[0,-.008,0],[7.327,.017,.201],0xb5c4c5))
 attach(-1,'deck');attach(-1,'roof');attach(1,'threshold',rooms[1].x,0,2.6)
 for(let i=0;i<8;i++){
   let r=rooms[i], {x,z,w,d}=r
   const scaled=(ax,az,b,h)=>block(x+ax*w/10,z+(az+1.35)*d/10,b*w/10,h*d/10)
   if(i===1){
     const Z=5.68
     for(let key of ['entry','pair','long','short','front','scan','issueBody','issueHead','issueL','issueR'])attach(i,key,x,0,Z)
     for(let j of [-1,1]){
       block(x+j*2.413,2.6,2.501,.353)
       attach(i,j<0?'gate0':'gate1',x+j*1.022,0,Z+.229)
     }
     block(x-.72,Z-.4,5.76,.584)
     block(x+2.392,Z-1.535,.584,2.88)
     block(x-2.62,Z-2.626,1.804,.547)
     block(x-3.207,Z-1.578,.531,.531)
     block(x,Z+1.753,4.167,.611)
     block(x,Z+3.623,4.535,.51)
     block(x+1.187,Z+2.58,.51,.492)
   }else if(i===0||i===2){
     attach(i,'lockers',x,0,z)
     for(let k of [-1,1])for(let a of [-2.11,.762])block(x+k*2.016,z+a,.516,1.97)
     block(x,z-2.11,1.011,1.97)
     block(x-.28,z+3.13,2.092,.67)
   }else if(i===6){
     for(let key of ['stock','pkgShelves','trainerBody','trainerHead','trainerL','trainerR'])clamp(r,key)
     for(let j=0;j<40;j++){
       let extra=j>=30
       const xx=extra?-4.406:-2.41+(j%6-2.5)*.65
       const zz=extra?-.95+(j%2-.5)*.65:1.766
       let h=.385+(4-Math.floor(extra?(j-30)/2:j/6))*.405
       attach(i,(extra?'M':'pkgM')+String(j+1).padStart(3,'0'),x+xx*w/10,h,z+(zz+1.35)*d/10,extra?d/10:w/10,extra?w/10:d/10,[18,20,31].includes(j)?65:23,extra?-90:0)
     }
     for(let j=0;j<8;j++){
       const xx=2.54+(j<4?-.39:.39),zz=.24+(j%4)*.19
       attach(i,'in0'+(j+1),x+xx*w/10,.986,z+(zz+1.35)*d/10,w/10,d/10,90)
     }
     for(let a of [[-2.41,1.86,4.02,.66],[.26,.28,1.01,.65],[2.54,.54,1.64,.98],[-4.5,-.95,.66,1.36],[4.52,-2.016,.811,3.23],[3.93,1.92,.47,.47],[1.38,3.33,2.48,.41],[3.82,3.18,1.88,.71],[-3.82,3.18,1.88,.71]])scaled(...a)
   }else{
     const sign=i===3?-1:1
     const or=(key)=>attach(i,key,x,0,z+sign*d*.135,w/10,d/10,0,sign<0?180:0)
     for(let key of ['wards','airCanopy','bed4','robot','arm0','arm1','arm2','arm3','fore0','fore1','fore2','fore3'])or(key)
     for(let person of ['doctor','nurse'])for(let k of ['Body','Head','L','R'])or(person+k)
     for(let [a,b,c,e] of [[.06,3.379,2.4,.49],[-2.47,-.1,.42,.33],[2.125,.86,.42,.33],[0,-.47,1.08,2.48],[0,1.315,1.37,1.06],[-2.15,1.7,1.11,1.16],[3.7,1.94,1.09,1.15],[-3.7,-.18,1.6,1.78],[-1.4,1.9,.66,.73],[2.92,2.02,.66,.81],[-3.83,2.8,1.51,.78],[3.8,3.12,2.01,.81],[4.41,-3.54,.69,1.56]])block(x+sign*a*w/10,z+sign*(b+1.35)*d/10,c*w/10,e*d/10)
   }
 }
 const selectedFurniture=[[-3.89, -4.76, 1.21, 1.19], [4.42, -1.13, 0.49, 0.89], [-4.31, -2.35, 0.48, 0.84], [3.35, -5.47, 0.85, 0.55], [-2.96, -0.656, 0.48, 0.48], [-4.527, -3.372, 0.39, 0.56]]
 for (const el of parts) if(el.key==='wards'){
   const sign=el.ry===180?-1:1
   for(const [x,z,w,d] of selectedFurniture)block(el.x+sign*x*el.sx,el.z+sign*z*el.sz,w*el.sx,d*el.sz)
 }
 return {parts,rooms,blocks}
}

