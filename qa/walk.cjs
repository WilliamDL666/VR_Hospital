// Only inputs are simulated. Position and inventory writes are owned by the running game.
function learnWalk(){
 function stride(x,z){
  const destination=V(x,eyeLevel,z)
  const h=metric(S.foot,destination)
  if(h<.005)return
  cameraAt(S.foot,destination,64)
  pressedKeys.add('KeyW')
  for(let i=0;i<80&&metric(S.foot,destination)>.006;i++)movementTick(Math.min(.08,metric(S.foot,destination)/1.43))
  pressedKeys.clear()
  if(metric(S.foot,destination)>.135)throw Error('route blocked '+current+' '+S.step+' '+S.foot.toArray()+' towards '+destination.toArray())
 }
 function shelf(i){
  if(S.foot.z>-.5)stride(1.148,-2.16)
  stride(world(stock.hitSlots[i]).x,-2.16)
 }
 function readCart(){stride(-.462,-1.716)}
 function walkKey(key,n){
  pressedKeys.add('Key'+key)
  for(let i=0;i<n;i++)movementTick(.05)
  pressedKeys.clear()
 }
 function park(){
  doAction('x:grip')
  if(!pushing())throw Error('not gripped '+current+' '+S.foot.toArray())
  if(current===5){walkKey('D',51);walkKey('S',34)}
  else if(op===0){walkKey('W',31);walkKey('D',66);walkKey('E',24)}
  else {walkKey('S',4);walkKey('D',32)}
  if(!bayReady())throw Error('failed to park '+S.push.at.toArray())
  doAction('x:submit')
 }
 function prepPick(){stride(-2.612,-2.145)}
 function prepDrop(){stride(-2.102,-2.018)}
 function bedPickup(){if(S.foot.x<.4){stride(-.746,-1.293);stride(.646,-1.293)}stride(.646,-.744)}
 function bedPlace(){
  const target=world(poseZones[poseDesc().tag])
  if(target.x<-.53||S.foot.x<0){
   if(S.foot.x>0){stride(.646,-1.293);stride(-.746,-1.293)}
   stride(-.746,clamp(target.z,-.69,1.33))
  }else stride(.646,clamp(target.z,-.69,1.33))
 }
 return {stride,shelf,readCart,walkKey,park,prepPick,prepDrop,bedPickup,bedPlace}
}
module.exports={learnWalk}

