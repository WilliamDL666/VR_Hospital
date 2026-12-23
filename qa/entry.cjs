// Real controls in the packaged game. Approach and interaction are separate events.
const assert=require('node:assert/strict')
async function enterWard(p,fast=false,capture=null){
 for(let i=0;i<8;i++){
  const cue=p.locator('button.intakeCue')
  await cue.waitFor()
  await p.waitForFunction(i=>document.querySelector('.entryObjective b')?.innerText===(i+1)+' / 9',i)
  assert.doesNotMatch(await p.locator('.lockerHUD').innerText(),/短袖|长袖/)
  if(fast){
   const ok=await p.evaluate(()=>qa.eval(`(()=>{
    approachStation()
    for(let k=0;k<900&&entryWalk;k++)advanceEntryWalk(1/60)
    entryTick(0);qa.frame()
    return !entryWalk&&entryInReach(entryAim())
   })()`))
   assert.ok(ok,'Reach station '+i)
  }else{
   await p.waitForFunction(()=>/点击|转向/.test(document.querySelector('#intakeCue')?.textContent))
   if(await cue.getAttribute('data-do')==='approach')await cue.click()
   await p.waitForSelector('[data-do="change:'+i+'"]:enabled',{timeout:45000})
  }
  if(capture)await capture('walk'+i)
  const before=fast&&await p.evaluate(()=>qa.eval('[...camera.position.toArray(),...camera.quaternion.toArray()]'))
  if(i%2===1)await p.keyboard.press('e')
  else await p.mouse.click(...Object.values(p.viewportSize()).map(n=>n/2))
  if(fast){
   const [step,after]=await p.evaluate(()=>qa.eval('[changeStep,[...camera.position.toArray(),...camera.quaternion.toArray()]]'))
   assert.equal(step,i+1)
   if(i!==4&&i!==7)assert.deepEqual(after,before,'Uncommanded travel at step '+i)
  }
 }
 await p.waitForSelector('[data-do="role:0"]')
}
module.exports={enterWard}
