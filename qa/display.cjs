const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {open,snap,shots}=require('./browser.cjs')
;(async()=>{
 const release=process.argv[2],{p,br,errors}=await open(1280,720,release?path.resolve(release):false)
 const run=cmd=>p.evaluate(s=>qa.eval('(()=>{'+s+'})()'),cmd)
 try{
  const photo=async name=>{
   const t=Date.now()
   const [dl]=await Promise.all([p.waitForEvent('download',{timeout:55000}),p.keyboard.press('F9')])
   const jpg=path.resolve(shots,'r38',name+'-8K.png');fs.mkdirSync(path.dirname(jpg),{recursive:true});await dl.saveAs(jpg)
   const bytes=fs.readFileSync(jpg);assert.equal(bytes.readUInt32BE(16),7680);assert.equal(bytes.readUInt32BE(20),4320);assert(bytes.length>750000)
   console.log(name,bytes.length,'bytes, 7680x4320 in',Date.now()-t,'ms')
  }
  await p.click('[data-do="display"]');await p.waitForSelector('#picture[open]')
  await p.locator('#pictureEV').fill('45')
  await p.waitForFunction(()=>document.getElementById('pictureReadout').textContent==='+0.45 EV')
  await p.click('#pictureReset');await snap(p,'display-F8')
  await p.click('#picture8K')
  await p.waitForFunction(()=>document.getElementById('picture8K').getAttribute('aria-pressed')==='true')
  await p.keyboard.press('F8');await snap(p,'display-8K',620)
  if(!release)console.log(await run('const gl=renderer.getContext();return [displayMode.ultra,webFilm.supported8,gl.getError(),gl.isContextLost()]'))
  assert.deepEqual(errors,[])
  await p.keyboard.press('F8');await p.click('#pictureAuto');await p.keyboard.press('Escape')
  await p.waitForSelector('#picture[open]',{state:'detached'})
  if(release){
   await photo('release')
   await p.click('[data-do="practice"]')
   await p.click('[data-do="pickCase:1"]')
   await p.click('[data-do="level:6"]');await p.waitForSelector('button[data-do="panel:skip"]');await snap(p,'releaseRoom')
  }else{
   await run("qa.fast(true);qa.sound(false);renderer.setAnimationLoop(null);choose(0)")
   const list=[['room',6,[3.88,1.64,2.64],[-.95,1.15,-.04],57],['team',4,[1.84,1.35,1.89],[-.48,1.22,.45],53],['arm',2,[.88,1.59,1.57],[-1.36,1.41,-.09],52],['supply',0,[-2.64,1.54,1.67],[.15,1.12,-1.87],60]]
   for(const [id,n,eye,at,fov] of list){
    await run('enter('+n+',true);if(screen==="film")doAction("media:finish");finishMotion();finishFlight();cameraAt(V('+eye+'),V('+at+'),'+fov+');updateGlove(.02);renderer.shadowMap.needsUpdate=true;scene.updateMatrixWorld();distanceDetail(true);renderHospital();')
    const before=await run('return [camera.aspect,camera.fov,...camera.projectionMatrix.elements,current,S.points]')
    await photo(id)
    assert.deepEqual(await run('return [camera.aspect,camera.fov,...camera.projectionMatrix.elements,current,S.points]'),before)
    assert.deepEqual(await run('renderHospital();const gl=renderer.getContext();return [displayMode.ultra,gl.getError(),gl.isContextLost()]'),[false,0,false])
   }
  }
  assert.deepEqual(errors,[])
 }catch(e){console.log((await p.locator('#msg').textContent()).slice(0,210));throw e}finally{await br.close()}
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1})
