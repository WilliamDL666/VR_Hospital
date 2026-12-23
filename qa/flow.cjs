// S01 at real speed with real key and mouse events only.  node qa/flow.cjs [--record]
// --record also stores the screen frames in qa/captures/flow for the play recording.
const {open}=require('./browser.cjs'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path')
const record=process.argv.includes('--record'),dest=path.resolve(__dirname,'captures/flow')
;(async()=>{
 const {br,p,errors}=await open(1280,720)
 const ev=c=>p.evaluate(c=>qa.eval(c),c),wait=ms=>p.waitForTimeout(ms),done=[]
 const ok=async(name,code)=>{assert.equal(!!await ev('!!('+code+')'),true,name+' · '+code);done.push(name)}
 let cdp,n=0,t0
 if(record){
  fs.rmSync(dest,{recursive:true,force:true});fs.mkdirSync(dest,{recursive:true});cdp=await p.context().newCDPSession(p)
  const times=[];cdp.on('Page.screencastFrame',f=>{t0??=f.metadata.timestamp;times.push(f.metadata.timestamp-t0);fs.writeFileSync(path.join(dest,String(n++).padStart(5,'0')+'.jpg'),Buffer.from(f.data,'base64'));fs.writeFileSync(path.join(dest,'times.json'),JSON.stringify(times));cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})})
 }
 // Drag on empty space until the view points at the target. Same input a player uses.
 async function look(expr){
  for(let i=0;i<7;i++){
   const [dx,dy]=await ev('(()=>{const t='+expr+',a=t.clone().sub(camera.position),f=camera.getWorldDirection(V());return [Math.atan2(Math.sin(Math.atan2(a.x,a.z)-Math.atan2(f.x,f.z)),Math.cos(Math.atan2(a.x,a.z)-Math.atan2(f.x,f.z))),Math.atan2(a.y,Math.hypot(a.x,a.z))-Math.atan2(f.y,Math.hypot(f.x,f.z))]})()')
   if(Math.hypot(dx,dy)<.03)break
   const mx=Math.max(-420,Math.min(420,-dx/.004)),my=Math.max(-190,Math.min(190,-dy/.004)),y0=my>0?230:440,x0=640
   await p.mouse.move(x0,y0);await p.mouse.down();await p.mouse.move(x0+mx/2,y0+my/2,{steps:5});await p.mouse.move(x0+mx,y0+my,{steps:5});await p.mouse.up()
  }
 }
 async function walk(x,z){
  await look('V('+x+',1.3,'+z+')');await p.keyboard.down('w')
  let best=9;for(let i=0;i<90;i++){await wait(35);const d=await ev('metric(S.foot,V('+x+',0,'+z+'))');if(d<.1||d>best+.03)break;best=Math.min(best,d)}
  await p.keyboard.up('w')
 }
 async function aim(cmd){
  await wait(60);const t=await p.evaluate(c=>qa.targets().find(t=>t[0]===c),cmd);assert(t,'target '+cmd)
  await p.mouse.move(t[1]+40,t[2]+30);await p.mouse.move(t[1],t[2],{steps:4});await wait(260)
 }
 const slot=i=>'world(stock.hitSlots['+i+'])'
 try{
  await ev('qa.sound(false)')
  await p.click('[data-do="practice"]');await p.click('[data-do="pickCase:0"]');await p.click('[data-do="level:0"]');if(record)await cdp.send('Page.startScreencast',{format:'jpeg',quality:80,everyNthFrame:2});await wait(500)
  // Too far: only the distance is shown, the feet do not move.
  await look(slot(12));await aim('x:pick:12');const at=await ev('S.foot.toArray()')
  await ok('distance hint',"toastNode.textContent.includes('还差')")
  await p.keyboard.press('e');await wait(150);await ok('far E refused',"S.held<0&&msg.textContent.includes('走近')&&metric(S.foot,V("+at+'))<.001')
  await walk(-1.6,-1.95);await walk(1.0,-2.16);await look(slot(12));await aim('x:pick:12')
  await ok('near hint names E',"toastNode.textContent.startsWith('E')&&hover.cmd==='x:pick:12'")
  const getView=()=>ev('[...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov]')
  const pose=await getView()
  const yaw=await ev('Math.atan2(camera.getWorldDirection(V()).x,camera.getWorldDirection(V()).z)')
  await p.keyboard.down('e');await wait(260);await ok('E does not turn the view','Math.abs(Math.atan2(camera.getWorldDirection(V()).x,camera.getWorldDirection(V()).z)-('+yaw+'))<.01');await p.keyboard.up('e')
  await ok('one item','S.held===12&&S.batch===1');await wait(900)
  await ok('view unchanged after pickup tween','!flight&&[...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov].every((x,i)=>Math.abs(x-'+JSON.stringify(pose)+'[i])<.00001)')
  await p.keyboard.press('f');await wait(700);await ok('F returns','S.held<0&&!sumArray(S.cart)');assert.deepEqual(await getView(),pose)
  await look(slot(12));await aim('x:pick:12');await p.keyboard.press('e');await p.keyboard.press('e');await wait(1300);await ok('double E keeps one','S.held===12&&S.batch===1&&!S.read')
  await walk(-.45,-1.72);await look('world(stock.reader,0,.3,0)');await wait(200)
  const atReader=await getView()
  await p.keyboard.press('e');await wait(80);await p.keyboard.press('e');await wait(900);await ok('read once','S.read&&S.held===12&&!sumArray(S.cart)')
  await p.keyboard.press('Equal');await wait(120);await ok('quantity resets read',"!S.read&&S.batch===2&&msg.textContent.includes('重新读签')")
  await p.keyboard.press('Minus');await p.keyboard.press('e');await wait(900)
  await p.keyboard.press('e');await wait(30);await p.keyboard.press('e');await p.keyboard.press('e');await wait(900);await ok('placed once','S.held<0&&S.cart[12]===1&&S.scanned[12]===1&&sumArray(S.cart)===1')
  assert.deepEqual(await getView(),atReader)
  const spot=await ev('S.spot[12]')
  // Second item: placed without reading.
  await wait(10)
  await walk(-1.95,-2.16);await look(slot(3));await aim('x:pick:3');await p.keyboard.press('e');await wait(1200);await ok('second item','S.held===3')
  await walk(-.45,-1.72);await p.click('.dock [data-do="x:place"]');await wait(900);await ok('unread item accepted','S.cart[3]===1&&S.scanned[3]===0&&S.spot[12]==='+spot)
  await p.keyboard.press('l');await wait(350);await ok('list shows gap',"document.querySelector('.stockcols').innerText.includes('少 3')&&document.querySelector('.stockrow .qty.amber')?.textContent==='0'&&document.querySelector('.stockrow.head').innerText.includes('目标')")
  await p.click('[data-do="returnCart:3"]');await wait(250);await ok('list return','S.cart[3]===0&&S.cart[12]===1')
  await p.keyboard.press('Escape');await wait(250);await ok('close list keeps progress',"!screen&&S.cart[12]===1")
  await p.click('[data-do="x:check"]');await wait(300);await p.click('[data-do="submitGoods"]');await wait(300)
  const pts=await ev('S.points');await ok('partial submit','S.done&&Math.abs(S.points-20/32)<.001')
  await p.keyboard.press('e');await p.evaluate(()=>{qa.doAction('submitGoods');qa.doAction('x:confirm')});await ok('no second award','S.points==='+pts)
  assert.equal(errors.length,0);console.log('FLOW',done.length,'checks OK')
  if(record){await wait(600);await cdp.send('Page.stopScreencast');console.log('frames',n)}
 }catch(e){console.log('state',await ev('JSON.stringify([screen,S.held,S.read,S.batch,S.foot.toArray(),hover?.cmd,msg.textContent,toastNode.textContent])'));await p.screenshot({path:'qa/captures/flowFail.jpg',type:'jpeg'});throw e}finally{await br.close()}
})().catch(e=>{console.log(e.stack.slice(0,700));process.exit(1)})
