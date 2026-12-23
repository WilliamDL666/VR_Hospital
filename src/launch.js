function walkBlocked(p,from=camera.position){
 const objects=travelBlocks[supplyRoom.visible?'supply':'or']
 const inside=(pt,o)=>Math.abs(pt.x-o.p.x)<o.w*.5+o.margin&&Math.abs(pt.z-o.p.z)<o.l*.5+o.margin
 return objects.some(o=>{
  for(let n=o.o;n;n=n.parent)if(!n.visible)return false
  return inside(p,o)&&!inside(from,o)
 })
}
const chapters=[supplyStage,identifyStage,filmStage,assemblyStage,cooperateStage,positionStage,armsStage,cablesStage,driveStage]
stockFor(0);titleScene();renderScope();onWinSize();initEntry();startScoreSync();
for(const part of (()=>{const a=[];film.root.traverse(o=>{if(/实体$/.test(o.name)&&!/_(09|10|11)_/.test(o.name))a.push(o)});return a})())fuse(part)
vt.traverse(o=>{if(/dvTower$/.test(o.name)&&!o.isMesh)o.userData.fuse=true});for(const o of [...vt.children].flatMap(a=>[a,...a.children]))if(o.userData.fuse)fuse(o)
configureDetail(scene);scene.updateMatrixWorld();distanceDetail(true);renderer.render(scene,camera);$('load').hidden=true
renderer.setAnimationLoop(tick)
window.pcvrPlayer?.ready(startVR)
if(qaMode)window.qa={profile:()=>[current,Math.round(renderer.info.render.triangles/1000),renderer.info.render.calls,screen],
 state:()=>S,op:()=>op,choose,enter,doAction,fast:v=>headlessFast=v,sound:v=>talk=v,
 eval:s=>eval(s),frame:()=>{finishFlight();finishMotion();finishFlight();renderer.render(scene,camera);layoutPins()},
 targets:()=>zones.map(z=>{const v=world(z.obj).project(camera);return [z.cmd,Math.round((1+v.x)*.5*innerWidth),Math.round((1-v.y)*.5*innerHeight)]})}

