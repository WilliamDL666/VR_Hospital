// Compare fixed viewpoints in the running game. Do not alter test scores or input logic.
const {open,shots}=require('./browser.cjs'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const dir=path.join(shots,process.argv[2]||'r40')
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const {p,br,errors}=await open(1440,810)
 const run=s=>p.evaluate(s=>qa.eval('(()=>{'+s+'})()'),s)
 try{
  await run("qa.fast(true);qa.sound(false);renderer.setAnimationLoop(null);for(const id of ['hud','hot','msg'])document.getElementById(id).style.visibility='hidden';intakeAnchor.visible=false;")
  const take=async(id,eye,look,fov)=>{
   const result=await run('cameraAt(V('+eye+'),V('+look+'),'+fov+');scene.updateMatrixWorld();distanceDetail(true);renderer.shadowMap.needsUpdate=true;renderHospital();const gl=renderer.getContext();return gl.getError()')
   assert.equal(result,0)
   await p.screenshot({path:path.join(dir,id+'.jpg'),type:'jpeg',quality:96})
  }
  for(const [index,side] of [[0,-1],[1,1]]){
   await run('lockerWings[0].wing.visible='+(index===0)+';lockerWings[1].wing.visible='+(index===1))
   await take(index===0?'locker':'lockerRight',[8.28*side,1.37,-2.987-.28*side],[10.346*side,.97,-2.987-.28*side],55)
  }
  await run('leaveIntake();choose(0);enter(5,true);finishMotion();finishFlight();S.mode="cabinet";refresh(true);finishMotion();finishFlight();updateGlove(0);')
  console.log('Bounds',await run('return [anesthesia,bedCart,...suite.children.filter(a=>a.name==="不锈钢推车")].map(o=>[o.name,...bounds(o).getSize(V()).toArray(),bounds(o).min.y].map(v=>typeof v==="number"?Math.round(v*1000):v))'))
  const carts=await run(`
    const parked=suite.children.filter(a=>a.name==='不锈钢推车')
    const parts=o=>{
      const set=new Set()
      o.traverse(m=>{if(m.isMesh)set.add(midCache.get(m.geometry)?.hi||m.geometry)})
      return set
    }
    const frame=parts(stockModels.BedCart)
    const sharing=[bedCart,...parked].map(o=>{
      const shapes=parts(o)
      return [...frame].every(g=>shapes.has(g))&&o.scale.equals(bedCart.scale)
    })
    const lows=parked.map(o=>bounds(o).min.y)
    const gap=bounds(parked[1]).min.x-bounds(parked[0]).max.x
    const loads=parked.map(o=>o.getObjectByName('车上用品')).filter(Boolean)
    return {count:parked.length,sharing,loads:loads.length,empty:bedBin.children.length===0,gap,lows}
  `)
  assert.equal(carts.count,2)
  assert.deepEqual(carts.sharing,[true,true,true])
  assert.equal(carts.loads,2)
  assert.ok(carts.empty&&carts.gap>.04&&carts.lows.every(y=>Math.abs(y)<.001))
  console.log('Shared frame, steel cart spacing and loads',carts)
  const lod=await run('let list=[];anesthesia.traverse(o=>{if(!o.isMesh)return;const info=midCache.get(o.geometry);list.push([o.material.name,info?.hi.index.count/3,info?.mid.index.count/3])});return list')
  console.log('Anesthesia mesh',lod)
  if(lod[0]?.[0]==='MAT_Anaesthesia')assert.ok(lod[0][2]>0&&lod[0][2]<lod[0][1])
  await take('anesthesia',[1.24,1.083,1.716],[.84,.762,3.73],49)
  await take('headend',[-.358,1.39,1.045],[.84,.69,3.73],46)
  await take('behind',[.626,1.1,4.988],[.84,.87,3.73],69)
  await take('trolley',[-2.33,1.365,-.591],[-1.075,.404,-2.776],46)
  await take('parked',[2.83,1.399,-2.47],[3.375,.609,-4.65],47)
  await take('row',[.48,1.601,.28],[1.05,.783,-4.49],64)
  await take('side',[1.15,1.348,-3.014],[3.025,.58,-4.65],45)
  await run('S.qty.fill(1);refreshSupportCart();')
  await take('loaded',[-2.33,1.365,-.591],[-1.075,.404,-2.776],46)
  assert.deepEqual(errors,[])
 }finally{await br.close()}
})().catch(e=>{console.error(e.stack.slice(0,750));process.exitCode=1})
