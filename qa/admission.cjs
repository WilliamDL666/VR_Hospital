// No "approach", station buttons or direct camera writes. Walk both sides of
// the shoe cabinet, round the counter, then walk through a real open door.
const {open,snap}=require('./browser.cjs')
const assert=require('node:assert/strict')
function manual(){
 const key=(code,down)=>document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true,bubbles:true}))
 const drive=keys=>{
  keys.forEach(k=>key(k,true));entryTick(1/60);keys.forEach(k=>key(k,false))
 }
 function go(x,z){
  for(let j=0;j<460;j++){
   const d=V(x,1.52,z).sub(entryEye()),f=camera.getWorldDirection(V());f.y=0;f.normalize()
   if(d.length()<.055)return
   const a=d.dot(f),b=d.dot(V(-f.z,0,f.x)),keys=[]
   if(Math.abs(a)>.4*Math.abs(b))keys.push(a>0?'KeyW':'KeyS')
   if(Math.abs(b)>.4*Math.abs(a))keys.push(b>0?'KeyD':'KeyA')
   drive(keys)
  }
  throw Error('Collision at '+entryEye().toArray()+' going to '+[x,z])
 }
 function look(t){
  for(let j=0;j<150;j++){
   const a=new T.Spherical().setFromVector3(camera.getWorldDirection(V())),b=new T.Spherical().setFromVector3(t.clone().sub(entryEye()))
   const y=Math.atan2(Math.sin(a.theta-b.theta),Math.cos(a.theta-b.theta)),x=b.phi-a.phi,keys=[]
   if(Math.abs(y)>.016)keys.push(y>0?'ArrowRight':'ArrowLeft')
   if(Math.abs(x)>.016)keys.push(x>0?'ArrowDown':'ArrowUp')
   if(!keys.length)return
   drive(keys)
  }
  throw Error('Turning')
 }
 return {go,look}
}
;(async()=>{
 const {br,p,errors}=await open(1280,720)
 const run=s=>p.evaluate(s=>qa.eval(s),s)
 const shot=async n=>{await run('qa.frame()');await snap(p,'33-'+n)}
 const frame=()=>run('[...camera.position.toArray(),...camera.quaternion.toArray()]')
 const mouse=async cmd=>{
  const [,x,y]=await run("qa.frame();qa.targets().find(t=>t[0]==='"+cmd+"')")
  await p.mouse.move(x,y);await p.mouse.click(x,y)
 }
 try{
  await run('qa.sound(false);qa.fast(true);window.manual=('+manual+')()')
  const begin=await frame()
  await p.keyboard.press('e');await run("doAction('change:0');nextChange(0,changeStations[0][0])")
  assert.deepEqual(await frame(),begin)
  assert.equal(await run('changeStep'),0)
  await shot('door')
  const path=[
   [[1.1,4.55]],[[0,4.1],[0,1.57],[-2.57,1.52]],
   [[-.48,1.51]],[[0,1.38]],[[-.48,1.45]],[[-1.14,-.39]],
   [[2.88,-.765],[2.88,-2.96]],[[4.19,-2.98],[8.58,-3.12]]
  ]
  for(const [i,points] of path.entries()){
   for(const [x,z] of points)await run('manual.go('+x+','+z+')')
   await run('manual.look(changeStations['+i+']['+(i>=6?1:0)+'].p);entryTick(0);qa.frame()')
   assert.equal(await run('entryInReach(entryAim())'),true,'step '+i)
   await shot('manual'+i)
   const pre=await frame()
   await p.keyboard.press('e')
   assert.equal(await run('changeStep'),i+1)
   if(i!==4&&i!==7)assert.deepEqual(await frame(),pre)
   if([0,1,3,5,6].includes(i))await shot('carry'+i)
   if(i===1||i===5)assert.equal(await run('intakeGoods?.parent===intakeAnchor'),true)
   if(i===6)assert.equal(await run("openWing===1&&intakeRay().intersectObject(changingRoom,true)[0].distance>4"),true)
  }
  assert.equal(await run('screen'),'roles')
  for(const op of [0,1]){
   await run('choose('+op+');enter(7,true);qa.frame()')
   const at=await frame()
   await mouse('x:lead:4');assert.equal(await run('S.held'),4)
   await p.keyboard.press('f')
   assert.ok(await run('!hand.visible&&S.held<0&&plugs[4].g.visible'))
   for(const n of [0,2,3,4,1]){
    await p.locator('[data-do="x:lead:'+n+'"]').click()
    assert.equal(await run("hand.children[0]?.userData.cable"),n)
    assert.deepEqual(await frame(),at)
    if(!op)await shot('cable'+n)
    await mouse('x:plug:'+(n===0&&op===1?5:n))
    assert.ok(await run('S.linked['+n+']&&!hand.visible'))
    if(!op&&n===0)await shot('inserted')
    assert.deepEqual(await frame(),at)
   }
   assert.equal(await run('S.points'),20)
  }
  assert.deepEqual(errors,[])
  console.log('PASS keyboard admission, reach, right locker doorway, stable camera, five spatial connections, both monopolar ports, F return')
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exit(1)})
