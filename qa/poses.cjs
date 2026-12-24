const {open,shots}=require('./browser.cjs'),path=require('path'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const {p,br,errors}=await open(1280,720)
 try{
 const run=(f)=>p.evaluate(s=>qa.eval('(()=>{'+s+'})()'),f)
 await run('qa.fast(true);qa.sound(false);window.moves=('+require('./walk.cjs').learnWalk+')();renderer.setAnimationLoop(null);')
 const grab=async (name,cmd)=>{
  await run(cmd+';scene.updateMatrixWorld();distanceDetail(true);renderer.shadowMap.needsUpdate=true;renderHospital();layoutPins();')
  const buf=await p.screenshot({path:path.join(shots,name+'.jpg'),type:'jpeg',quality:96})
  assert(buf.length>3200)
 }
 console.log('hand',await run('return entryHands.map(h=>[h.skin.geometry.attributes.position.count,h.pose.bare.value,h.skin.morphTargetInfluences])'))
 await grab('hands-entrance','poseIntake()')
 await run("for(const i of ['hud','hot','msg'])document.getElementById(i).style.visibility='hidden'")
 await grab('hands-idle','choose(0);enter(0,true);finishMotion();finishFlight();moves.shelf(12);updateGlove(.01)')
 await grab('hands-supply','doAction("x:pick:12");finishMotion();finishFlight();updateGlove(.01)')
 await grab('hands-cart','moves.readCart();faceNext(true);finishFlight();updateGlove(.01)')
 await grab('hands-case','enter(6,true);finishMotion();finishFlight();cameraAt(V(.89,1.465,1.502),V(-.04,1.025,.9),52);updateGlove(.01)')
 await grab('hands-roll','choose(1);enter(5,true);finishMotion();finishFlight();S.mode="bed";S.mounted={turn:true,pillow:true,change:true,support:true,quilt:true};bodyState();cameraAt(V(1.51,2,1.55),V(-.04,1.025,.43),52);updateGlove(.01)')
 console.log(errors.slice(0,3));assert.equal(errors.length,0)
 }finally{await br.close()}
})().catch(e=>{console.log(e.stack.slice(0,570));process.exitCode=1})
