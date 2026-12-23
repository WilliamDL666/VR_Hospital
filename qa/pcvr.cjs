// Test the shipping Windows binary on a private port. No desktop apps or VR
// runtimes are launched. Feed a two-eye WebXR device only in the test tab.
const {spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict')
const {open,snap}=require('./browser.cjs')
const exe=process.argv[2]||'qa/pcvr/Player.exe'
function device(){
 const metrics=window.deviceProbe={allow:false,frames:0,scale:0,ready:false,spaces:[],requested:0}
 class MockSession extends EventTarget{
  constructor(){super();this.inputSources=[];this.renderState={};this.environmentBlendMode='opaque';this.visibilityState='visible'}
  requestReferenceSpace(key){metrics.spaces.push(key);return Promise.resolve({})}
  updateRenderState(data){Object.assign(this.renderState,data)}
  requestAnimationFrame(cb){
   if(metrics.stall)return 0
   return requestAnimationFrame(t=>{
    if(this.done)return
    metrics.frames++
    const views=[-.032,.032].map(x=>({eye:x<0?'left':'right',transform:{matrix:[1,0,0,0,0,1,0,0,0,0,1,0,x,1.62,0,1]},projectionMatrix:[1,0,0,0,0,1,0,0,0,0,-1.0001,-1,0,0,-.020001,0]}))
    cb(t,{session:this,getViewerPose:()=>({views})})
   })
  }
  cancelAnimationFrame(n){cancelAnimationFrame(n)}
  async end(){if(!this.done){this.done=true;this.dispatchEvent(new Event('end'))}}
 }
 const xr=new EventTarget()
 xr.isSessionSupported=async mode=>mode==='immersive-vr'&&metrics.ready
 xr.requestSession=async (mode,opts)=>{
  metrics.requested++
  if(!metrics.allow)throw new DOMException('permission declined','NotAllowedError')
  if(!navigator.userActivation.isActive||mode!=='immersive-vr'||!opts.requiredFeatures.includes('local-floor'))throw new Error('invalid session request')
  return window.mockSession=new MockSession()
 }
 Object.defineProperty(navigator,'xr',{value:xr})
 WebGL2RenderingContext.prototype.makeXRCompatible=async()=>{}
 window.XRWebGLBinding=class {createProjectionLayer(){throw Error('PC compatibility mode requested a projection layer')}}
 window.XRWebGLLayer=class{
  constructor(sess,gl,opts){
   metrics.scale=opts.framebufferScaleFactor
   this.framebufferWidth=1024;this.framebufferHeight=512;this.framebuffer=null
  }
  getViewport(v){return {x:v.eye==='left'?0:512,y:0,width:512,height:512}}
 }
}
;(async()=>{
 const child=spawn(exe,['--test'],{stdio:['ignore','pipe','pipe'],windowsHide:true})
 const exit=once(child,'exit')
 child.stderr.on('data',d=>console.log('Launcher',d.toString().slice(0,150)))
 let br
 try{
  const address=(await Promise.race([once(child.stdout,'data'),exit.then(()=>{throw Error('Failed startup')})]))[0].toString().trim()
  console.log("loopback started"); const url=new URL(address)
  assert.equal(url.hostname,'127.0.0.1')
  assert.equal((await fetch(new URL('/',url))).status,404)
  assert.equal((await fetch(new URL('missing',url))).status,404)
  assert.equal((await fetch(url,{headers:{Origin:'https://other.invalid'}})).status,404)
  const html=await (await fetch(url)).text()
  const media=[...new Set(html.match(/media\/demo-[a-f0-9]+\.mp4/g))]
  assert.equal(media.length,3)
  for(const file of media){
   const resp=await fetch(new URL(file,url),{headers:{Range:'bytes=4-7'}})
   assert.equal(resp.status,206);assert.equal(await resp.text(),'ftyp')
  }
  const requests=[]
  console.log("verified asset transport"); const tab=await open(1366,768,address,async p=>{
   await p.addInitScript(device)
   p.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(address))requests.push(new URL(req.url()).origin)})
  })
  br=tab.br
  const {p,errors}=tab
  await p.waitForFunction(()=>window.pcvrPlayer&&!document.getElementById('pcvr-go').disabled)
  await p.waitForFunction(()=>document.getElementById('pcvr-steam').innerText!=='检测中')
  await snap(p,'pcvr-connect',360)
  assert.equal(await p.evaluate(()=>typeof window.qa),'undefined')
  await p.evaluate(()=>{deviceProbe.ready=true;navigator.xr.dispatchEvent(new Event('devicechange'))})
  await p.waitForFunction(()=>document.getElementById('pcvr-label').innerText==='进入 VR')
  await snap(p,'pcvr-ready')
  await p.click('#pcvr-go')
  await p.waitForFunction(()=>document.getElementById('pcvr-hint').innerText.includes('允许浏览器'))
  await p.evaluate(()=>{deviceProbe.allow=true; navigator.xr.dispatchEvent(new Event('devicechange'))})
  await p.evaluate(()=>{
   const delay=window.setTimeout
   deviceProbe.stall=true
   window.setTimeout=(f,ms,...args)=>delay(f,ms===18000?350:ms,...args)
   window.restoreTimers=()=>{window.setTimeout=delay;deviceProbe.stall=false}
  })
  await p.click('#pcvr-go')
  await p.waitForFunction(()=>mockSession.done&&!document.getElementById('pcvr').hidden&&document.getElementById('pcvr-hint').innerText.includes('双眼画面'))
  await p.evaluate(()=>restoreTimers())
  console.log('PASS stalled first frame and return to player')
  for(const [id,scale] of [['low',.62],['high',.91]]){
   await p.click('#pcvr-'+id)
   const before=await p.evaluate(()=>deviceProbe.frames)
   await p.click('#pcvr-go')
   await p.waitForFunction(n=>window.deviceProbe.frames>n+5&&document.getElementById('pcvr').hidden,before)
   await p.waitForFunction(()=>document.title.includes('双眼渲染'))
   const stats=await p.evaluate(()=>deviceProbe)
   assert.equal(stats.scale,scale);assert.equal(stats.spaces.at(-1),'local-floor')
   await p.evaluate(()=>mockSession.end())
   await p.waitForFunction(()=>!document.getElementById('pcvr').hidden)
   console.log('XR simulation',id,stats.frames-before,'frames')
  }
  await p.click('#pcvr-desktop')
  await p.waitForSelector('button.intakeCue')
  await snap(p,'pcvr-gate')
  const go=async id=>p.locator('[data-do="'+id+'"]:visible').last().click({timeout:18000})
  await go('sound');await go('practice');await go('pickCase:0')
  async function movie(min){
   await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
   assert.ok(await p.evaluate(()=>document.querySelector('video').duration)>min)
   await go('media:forward')
   await p.waitForFunction(()=>document.querySelector('video').currentTime>=9)
   await go('media:finish')
  }
  await go('level:2');await movie(92)
  await go('menu:levels');await go('level:3');await go('pass');await go('lesson:2');await movie(63)
  await go('menu:levels');await go('level:5');await go('lesson:1');await movie(167)
  await go('menu:levels');await go('menu:cases');await go('pickCase:1');await go('level:7')
  await go('x:lead:0')
  await p.getByText('手持单极线，对准插口接入',{exact:true}).waitFor({state:'visible'})
  await p.keyboard.press('f')
  await p.waitForFunction(()=>!document.querySelector('[data-do="x:cancel"]'))
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[])
  console.log('PASS EXE, loopback, 3 videos, hardware retry, permission, two quality modes, exit, desktop')
 }catch(e){
  console.log(e.stack.slice(0,550))
  if(br)console.log((await br.contexts()[0].pages()[0].locator('body').innerText()).slice(0,315))
  throw e
 }finally{
  if(br)await br.close();else child.kill()
  const end=await Promise.race([exit,new Promise(resolve=>{const id=setTimeout(()=>resolve(null),11000);id.unref()})])
  if(!end){child.kill();throw Error('Player did not release port')}
  if(br)assert.equal(end[0],0)
 }
})().catch(e=>{console.error(e.stack.slice(0,760));process.exitCode=1})
