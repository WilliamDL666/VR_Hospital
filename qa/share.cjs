const {open,snap,dir}=require('./browser.cjs'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
 const requests=[],file=path.resolve(__dirname,'extract.web','机器人手术护理实训.html')
 const {br,p,errors}=await open(1376,774,file,async tab=>{
  tab.on('request',req=>{if(/^https?:|^file:/.test(req.url()))requests.push(req.url())})
  await tab.context().setOffline(true)
 })
 try{
  const go=async cmd=>p.locator('[data-do="'+cmd+'"]:visible').last().click({timeout:26000})
  const report={}
  assert.equal(await p.evaluate(()=>typeof window.qa),'undefined')
  await snap(p,'shareTitle');await go('sound');await go('practice');await go('pickCase:0')
  await snap(p,'shareLevels')
  await go('level:2')
  async function media(){
   await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
   return p.evaluate(()=>{const vid=document.querySelector('video');return [vid.duration,vid.videoWidth,vid.videoHeight]})
  }
  report.sleeve=await media()
  await go('media:finish');for(let i=0;i<4;i++)await go('x:fit:'+i);await go('x:cover');await go('x:submit')
  await p.waitForSelector('.resultscore');report.cover=(await p.locator('.resultscore').innerText()).trim()
  assert.match(report.cover,/20/)
  await go('next');await go('menu:levels')
  await go('level:5');await go('lesson:1')
  report.bed=await media();await go('media:finish')
  await go('menu:levels')
  await go('level:3');assert.equal(await p.locator('[data-do="lesson:2"]').count(),0);await go('pass');await go('lesson:2')
  report.coop=await media();await go('media:finish')
  await go('menu:levels');await go('menu:cases');await go('pickCase:1');await go('level:0')
  await snap(p,'shareKidney')
  await go('x:check');await go('submitGoods')
  await go('next');await go('menu:levels');await go('level:8')
  await go('x:grip');await snap(p,'shareCart');await go('x:submit')
  await go('menu:levels');await go('menu:scores')
  assert.equal(await p.locator('[data-do="export"]').count(),0)
  assert.match(await p.locator('#hud').innerText(),/练习成绩/)
  assert.equal(errors.length,0);assert.equal(requests.length,1);assert.equal(requests[0],pathToFileURL(file).href)
  console.log('OFFLINE PASS',JSON.stringify(report),requests.length,'requests',errors.length,'errors')
  fs.writeFileSync('qa/share.json',JSON.stringify({report,errors,requests},null,2))
 }catch(e){console.log((await p.locator('#hud').innerText()).slice(-400));await snap(p,'shareFail');throw e}
 finally{await br.close()}
})().catch(e=>{console.error(e.stack.slice(0,740));process.exit(1)})
