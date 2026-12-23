const {open,snap}=require('./browser.cjs'),fs=require('fs')
;(async()=>{
 const {p,br,errors}=await open(1280,720,true)
 try{
  const go=async id=>p.locator('[data-do="'+id+'"]:visible').last().click({timeout:24000})
  async function walkTo(key='w'){
   await p.keyboard.down(key)
   try{await p.waitForFunction(()=>document.querySelector('#walklabel')?.classList.contains('inrange'),null,{timeout:36000})}
   finally{await p.keyboard.up(key)}
  }
  async function nudge(key,frames){
   await p.keyboard.down(key)
   await p.evaluate(frames=>new Promise(resolve=>{const next=()=>{if(--frames>0)requestAnimationFrame(next);else resolve()};requestAnimationFrame(next)}),frames)
   await p.keyboard.up(key)
  }
  const ready=async op=>p.waitForSelector('[data-do="'+op+'"]',{timeout:20000})
  console.log('loaded',await p.title(),await p.evaluate(()=>typeof window.qa))
  await snap(p,'startOfficial');await go('sound');await go('practice');await go('pickCase:0')
  await snap(p,'levelsOfficial');await go('level:0')
  await snap(p,'coachOfficial',1260)
  await go('x:check');await snap(p,'cartOfficial');await go('close')
  await go('x:check');await go('submitGoods')
  await ready('next');console.log('partial',await p.locator('.resultscore').first().innerText())
  await go('next')
  await go('x:random');await go('x:choice:1');await go('x:answer')
  await go('panel:skip');await go('skip')
  await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
  console.log('film',await p.evaluate(()=>document.querySelector('video').duration))
  await go('media:finish')
  for(let i=0;i<4;i++)await go('x:fit:'+i);await ready('x:cover');await snap(p,'wrappedOfficial')
  await go('x:cover');await ready('x:submit');await snap(p,'coverOfficial')
  await go('x:submit');await ready('next')
  console.log('cover',await p.locator('.resultscore').first().innerText())
  await go('next')
  await go('menu:levels');await go('level:5');await go('x:choice:3');await go('x:answer')
  await go('x:review');await go('x:confirm')
  await go('menu:levels');await go('level:7')
  await go('x:lead:4')
  await p.getByText('手持镜头连接线，对准插口接入',{exact:true}).waitFor({state:'visible'})
  await go('x:base')
  await snap(p,'scopeOfficial')
  await go('menu:levels');await go('menu:cases');await go('pickCase:1');await go('level:8')
  await go('x:grip');await ready('x:submit');await go('x:submit')
  await nudge('s',3);await walkTo('d');await snap(p,'parkOfficial');await go('x:submit');await ready('x:pad')
  await go('toggle');await go('x:mode:4');await go('x:side:0');await go('x:deploy')
  await ready('enable');await snap(p,'renalOfficial')
  await go('menu:levels');await go('menu:scores')
  if(await p.locator('[data-do="export"]').count())throw Error('unexpected download')
  await go('menu:levels');await go('vr');await p.waitForTimeout(500)
  console.log('VR fallback',await p.locator('#hud').innerText().then(s=>s.slice(0,140)))
  console.log('errors',errors);if(errors.length)process.exitCode=1
 }catch(e){console.log((await p.locator('#hud').innerText()).slice(-382));await snap(p,'releaseFail');throw e}finally{await br.close()}
})().catch(e=>{console.log('RELEASE FAIL',e.stack.slice(0,970));process.exit(1)})
