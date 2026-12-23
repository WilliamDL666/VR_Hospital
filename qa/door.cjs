// Inspect the portal in the rendered scene and exercise both readers.
const {open,snap}=require('./browser.cjs')
const assert=require('node:assert/strict')
;(async()=>{
 const {br,p,errors}=await open(1440,810)
 try{
  const run=s=>p.evaluate(s=>qa.eval(s),s)
  const shot=async name=>{await run("qa.frame()");await snap(p,'34-'+name)}
  await run('qa.sound(false);qa.frame()')
  await shot('entrance')
  const visible=()=>run("staffEntrance.leaf.position.toArray()")
  const seesThrough=(x,y)=>run(`new T.Raycaster(V(${x},${y},4.2),V(0,0,-1),0,1.8).intersectObject(staffEntrance.leaf,true).filter(h=>!h.object.material.transparent).length===0`)
  assert.deepEqual(await visible(),[0,0,0])
  assert.ok(await seesThrough(-.435,1.58),'vision panel')
  assert.ok(!await seesThrough(0,1.58),'solid beside glazing')
  assert.equal(await run('intakePassable(0,staffGate.z)'),false)
  await run("fly([-.92,1.49,5.49],[0,1.326,3.2],68,true)")
  await shot('angle')
  await run("fly([0,1.52,5.458],[0,1.306,3.15],70,true)")
  await shot('closed')
  for(const reader of [1,0]){
   const pre=await run(`
    changeStep=0;staffEntrance.leaf.position.x=0
    const target=changeStations[0][${reader}]
    fly([target.walk.x,1.52,4.53],target.p.toArray(),65,true)
    entryTick(0);[...camera.position.toArray(),...camera.quaternion.toArray()]`)
   assert.equal(await run('entryAim()?.index'),reader)
   await run("renderer.setAnimationLoop(null)")
   await p.keyboard.press('e')
   assert.ok(await run("!!motion"),'manual scan')
   assert.deepEqual(await visible(),[0,0,0])
   for(const u of [.05,.25,.55,.8,1]){
    await run(`motion.update(${u});renderer.render(scene,camera)`)
    const [x,y,z]=await visible()
    assert.ok(x>=0&&x<=2.16&&y===0&&z===0,'one horizontal track')
    if(u===.55){
     assert.ok(x>1&&x<1.14)
     assert.ok(await seesThrough(-.53,.54))
     assert.ok(!await seesThrough(.53,.54))
    }
   }
   await run("qa.frame()")
   assert.equal(await run('changeStep'),1)
   assert.deepEqual(await run('[...camera.position.toArray(),...camera.quaternion.toArray()]'),pre)
   assert.equal(await run('intakePassable(0,staffGate.z)'),true)
   for(const x of [-.81,0,.81])assert.ok(await seesThrough(x,1.5))
   await run("fly([0,1.52,5.458],[0,1.306,3.15],70,true)")
   if(reader===1){
    await run("staffEntrance.leaf.position.x=staffGate.travel/2")
    await shot('sliding')
    await run("staffEntrance.leaf.position.x=staffGate.travel")
    await shot('open')
    await run("fly([0,1.52,1.42],[0,1.35,3.2],74,true)")
    await shot('inside')
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS single right-sliding panel, window, both readers, fixed eye, full clear path')
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exit(1)})
