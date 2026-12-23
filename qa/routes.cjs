// Offline start, export, skip, retry, procedure switch, repeated input and kept progress.
const {open}=require('./browser.cjs'),fs=require('fs')
;(async()=>{
 const net=[],{br,p,errors}=await open(1280,720,false,async p=>{
  await p.context().setOffline(true);p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))net.push(r.url())})
 })
 const done=[],ok=(k,v)=>{if(!v)throw Error(k);done.push(k)},q=s=>p.evaluate(s=>qa.eval(s),s)
 try{
  ok('断网启动，无外部请求',net.length===0)
  await p.evaluate(()=>{qa.fast(true);qa.sound(false);qa.choose(0);qa.enter(0,true)})
  // Pick, scan, place twice, then leave and come back through every overlay.
  const put=i=>q(`doAction('locate:slot:${i}');(()=>{const t=world(stock.hitSlots[${i}],0,0,.9);S.foot.copy(t).setY(eyeLevel);refresh(true)})();doAction('x:pick:${i}');S.foot.copy(world(stock.reader,-.1,0,.8)).setY(eyeLevel);refresh(true);doAction('x:scan');doAction('x:place')`)
  await put(12);await put(13)
  const cart=()=>q('JSON.stringify([S.cart,S.scanned])'),kept=await cart()
  ok('两件入车',await q('S.cart[12]>0&&S.cart[13]>0'))
  await q("doAction('list')");await q("doAction('close')");await q("doAction('wide')");ok('清单与换视角不丢进度',await cart()===kept)
  await p.evaluate(()=>{qa.choose(1)});await p.evaluate(()=>{qa.choose(0);qa.enter(0)});ok('切换术式再返回，进度仍在',await cart()===kept)
  ok('肾术式独立计分',await q('attempts[1][0].seen')!==true)
  // The submit button is hammered: one score only.
  await p.evaluate(()=>{qa.doAction('x:review');for(let i=0;i<6;i++)qa.doAction('x:confirm');for(let i=0;i<6;i++)qa.doAction('x:submit')})
  let n=await q('S.events.length'),pts=await q('S.points');for(let i=0;i<4;i++)await p.evaluate(()=>{qa.doAction('x:confirm');qa.doAction('x:submit')})
  ok('重复提交不增分',await q('S.points')===pts&&await q('S.events.length')===n)
  await p.evaluate(()=>{qa.enter(2,true);if(qa.eval('screen')==='film')qa.doAction('media:finish');for(let i=0;i<5;i++)qa.doAction('x:fit:1')})
  ok('连点一条臂只套一次',await q('S.sleeved.filter(Boolean).length')===1&&await q('S.points')===0)
  await q("doAction('lesson:0')");await q("screen==='film'&&doAction('media:finish')");ok('重看视频后套膜仍在',await q('S.sleeved[1]'))
  // Skip a whole level, then retry it from the level list.
  await p.evaluate(()=>{qa.enter(7,true);qa.doAction('panel:skip');qa.doAction('skip')})
  ok('整关跳过记 0 分并进入下一关',await q('attempts[0][7].skipped&&attempts[0][7].done&&attempts[0][7].points===0&&current===8'))
  await p.evaluate(()=>qa.doAction('retry:7'));ok('重试恢复初始',await q('!S.done&&S.linked.every(x=>!x)'))
  const [d]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>qa.doAction('export'))]),csv=fs.readFileSync(await d.path(),'utf8')
  ok('CSV 有 BOM、表头与两岗位合计',csv.charCodeAt(0)===0xfeff&&csv.includes('"术式","岗位","考核项目","满分","得分"')&&(csv.match(/"合计"/g)||[]).length===2)
  const [slot,name,qty,read]=await q('[S0.goods[12].slot,S0.goods[12].name,S0.cart[12],S0.scanned[12]]'.replaceAll('S0','attempts[0][0]'))
  const row=csv.split('\r\n').find(r=>r.includes('"'+slot+'","'+name+'"'))?.split(',').map(s=>s.replaceAll('"',''))
  ok('CSV 物品行与推车一致',row&&+row[4]===qty&&+row[5]===read)
  ok('页面无报错',errors.length===0&&net.length===0)
  console.log('ROUTES',done.length,'checks OK');done.forEach(k=>console.log(' ·',k))
 }finally{await br.close()}
})().catch(e=>{console.error('ROUTES FAILED',e.message);process.exit(1)})
