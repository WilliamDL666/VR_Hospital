// The source skins share buffers, never a live skeleton or an animation clock.
const personnel=[],crewMatrix=new T.Matrix4(),crewFrustum=new T.Frustum(),crewPoint=V(),crewBall=new T.Sphere(V(),.76)
function crew(parent,key,x,z,yaw,phase=0){
 const src=stockModels[key],body=src.clone(true),matches=new Map()
 function twin(a,b){matches.set(a,b);a.children.forEach((c,i)=>twin(c,b.children[i]))}
 twin(src,body)
 let skin=null
 for(const [a,b] of matches){
  if(!a.isSkinnedMesh)continue
  const fresh=a.skeleton.clone();fresh.bones=a.skeleton.bones.map(bone=>matches.get(bone))
  b.bind(fresh,a.bindMatrix.clone());b.frustumCulled=false;skin=b
  if(b.material.map)b.material.map.anisotropy=4
 }
 const root=group(parent,x,0,z);root.add(body);root.name=(key==='Nurse'?'护士':'医生')+' · 床旁配合'
 root.rotation.y=yaw
 contact(root,0,.002,0,.82,.56,.68)
 for(const dx of [-.112,.112])contact(root,dx,.004,.03,.217,.423,.86)
 const mixer=new T.AnimationMixer(body),acts={}
 for(const clip of src.animations){
  const a=mixer.clipAction(clip);acts[clip.name]=a
  if(!['Stand','StepBack'].includes(clip.name)){a.clampWhenFinished=true;a.setLoop(T.LoopOnce,1)}
 }
 const player={root,mixer,acts,skin,phase,body,key,home:root.position.clone(),face:yaw,next:5+phase*7,due:0,last:null,age:0}
 acts.Stand.play();mixer.update(phase)
 personnel.push(player)
 return root
}
function respond(actor,name='Acknowledge',speed=1,force=false){
 const p=personnel.find(o=>o.root===actor);if(!p||p.walk||!p.acts[name])return
 if(p.last&&p.age<p.due-.35&&!force)return
 if(p.last){p.last.stop();p.last=null}
 p.acts.Stand.setEffectiveWeight(.1);const a=p.acts[name]
 a.reset();a.setEffectiveTimeScale(speed);a.setEffectiveWeight(1);a.play()
 p.last=a;p.age=0;p.due=a.getClip().duration/speed;p.next=8+p.phase*5
 if(headlessFast){a.time=a.getClip().duration*.5;p.mixer.update(0)}
 invalidate()
}
function crewReset(){
 for(const p of personnel){
  p.ready=p.root===instructor?2.95:null;p.mixer.stopAllAction();p.acts.Stand.reset().setEffectiveWeight(1).play();p.mixer.update(p.phase)
  p.last=p.walk=null;p.next=6+p.phase*4;p.due=p.age=0;p.parked=false;p.root.position.copy(p.home);p.root.rotation.y=p.face;p.body.visible=true;p.body.position.set(0,0,0);p.body.rotation.z=0;for(const b of travelBlocks.supply)if(b.o===p.root)p.root.getWorldPosition(b.p)
 }
}
let crewDebt=0
function updatePersonnel(dt){
 if(headlessFast||(screen!=='changing'&&(screen||!S||S.done))||bg.visible||document.hidden&&!isXR())return
 crewDebt+=dt
 if(!isXR()&&crewDebt<.031)return
 const delta=Math.min(.125,crewDebt);crewDebt=0
 camera.updateMatrixWorld()
 crewFrustum.setFromProjectionMatrix(crewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 for(const p of personnel){
  let active=true
  for(let o=p.root;o;o=o.parent)if(!o.visible){active=false;break}
  if(!active)continue
  p.root.getWorldPosition(crewPoint);crewPoint.y+=1.1;crewBall.center.copy(crewPoint)
  const onscreen=isXR()||crewFrustum.intersectsSphere(crewBall)
  if(!p.walk&&!p.parked&&current===0&&p.root===instructor&&p.ready!=null&&(p.ready-=delta)<=0)yieldWay(instructor)
  if(p.walk){paceActor(p,delta);if(onscreen)invalidate(1)}
  if(!onscreen&&!p.last&&!p.walk)continue
  if(onscreen)keepViewOpen(p)
  if(p.walk){p.mixer.update(delta);continue}
  if(p.last){
   p.age+=delta
   const blend=sm(p.age/.18)*sm((p.due-p.age)/.24)
   p.last.setEffectiveWeight(blend);p.acts.Stand.setEffectiveWeight(1-.94*blend)
   if(p.age>=p.due){p.last.stop();p.last=null}
  }else if((p.next-=delta)<0){
   const looking=(Math.floor(elapsed/6+p.phase)%3===0)
   respond(p.root,looking?'Acknowledge':'Check',.81+p.phase*.08)
  }
  p.mixer.update(delta)
  if(onscreen)invalidate(1)
 }
}

// Actors back out of a working space as a unit with their skinned meshes and contact shadows.
function crewDestination(root){
 const side=op===1?1:-1
 if(root===instructor)return [2.62,-1.12,-1.32]
 if(root===surgeon)return [side*1.721,.911,-side*1.96]
 if(root===assistant)return [side*1.817,-.426,-side*1.26]
 if(root===turnDoctor)return [2.17,1.224,-1.94]
 return [-.622,2.219,2.745]
}
function yieldWay(root,instant=false){
 const p=personnel.find(q=>q.root===root)
 if(!p||p.parked||p.walk)return
 const [x,z,yaw]=crewDestination(root),from=root.position.clone(),to=V(x,0,z),len=from.distanceTo(to)
 const loops=Math.max(1,Math.round(len/.64)),span=len/.809
 p.ready=null;p.last?.stop();p.last=null;p.acts.Stand.setEffectiveWeight(1)
 p.walk={from,to,yaw,loops,start:root.rotation.y,travel:Math.atan2(from.x-x,from.z-z),elapsed:0,span}
 const step=p.acts.StepBack
 if(step){step.reset().setEffectiveTimeScale(loops*step.getClip().duration/span).setEffectiveWeight(0).play()}
 if(instant||headlessFast)paceActor(p,span+1)
 invalidate()
}
function paceActor(p,dt){
 const w=p.walk,t=w.elapsed+=dt,r=p.root,n=clamp((t-.177)/w.span)
 const walkWeight=sm(t/.26)*sm((w.span+.38-t)/.24)
 const angle=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u
 r.rotation.y=angle(angle(w.start,w.travel,sm(t/.31)),w.yaw,sm((t-w.span-.092)/.29))
 const phase=n*w.loops*tau
 r.position.lerpVectors(w.from,w.to,n)
 p.body.position.set(Math.sin(phase)*.013*walkWeight,Math.sin(phase)**2*.012*walkWeight,0)
 p.acts.StepBack?.setEffectiveWeight(walkWeight)
 p.acts.Stand.setEffectiveWeight(1-walkWeight)
 if(t>=w.span+.38){
  p.acts.StepBack?.stop();p.acts.Stand.setEffectiveWeight(1);p.walk=null;p.parked=true;p.next=4.6
  p.body.position.set(0,0,0);r.position.copy(w.to);r.rotation.y=w.yaw
 }
 for(const b of travelBlocks.supply)if(b.o===r)r.getWorldPosition(b.p)
}
const crewEye=V(),crewSight=V(),crewAim=V(),crewRay=V()
function keepViewOpen(p){
 camera.getWorldPosition(crewEye)
 p.root.getWorldPosition(crewSight).sub(crewEye)
 let blocked=crewSight.x**2+crewSight.z**2<.265**2
 if(!blocked&&current!==0&&crewEye.y<2.8){
  for(const z of zones){
   if(z.obj===coachZone||z.hide?.())continue
   z.obj.getWorldPosition(crewAim).sub(crewEye)
   const ratio=(crewSight.x*crewAim.x+crewSight.z*crewAim.z)/Math.max(.0001,crewAim.x**2+crewAim.z**2)
   if(ratio<=0||ratio>=1.04)continue
   crewRay.copy(crewAim).multiplyScalar(ratio).sub(crewSight)
   if(crewRay.y>0&&crewRay.y<1.865&&crewRay.x**2+crewRay.z**2<.337**2){blocked=true;break}
  }
 }
 if(blocked&&!p.parked&&!p.walk)yieldWay(p.root)
 if(blocked===p.body.visible){p.body.visible=!blocked;invalidate()}
}

