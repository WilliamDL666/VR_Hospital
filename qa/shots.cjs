// Same camera, same resolution review captures.  node qa/shots.cjs before|after
const {open}=require('./browser.cjs'),fs=require('fs'),path=require('path')
const {learnWalk}=require('./walk.cjs')
const tag=process.argv[2]||'after',only=process.argv[3]
const dest=path.resolve(__dirname,'captures',tag);fs.mkdirSync(dest,{recursive:true})
// Each entry: name, setup steps run through the real dispatcher, optional fixed camera [eye,target,fov].
const views=[
 ['01-备物间初始','enterAt(0,0)'],
 ['02-备物间全景','enterAt(0,0)',[[2.75,1.72,2.7],[-.6,.95,-1.6],66]],
 ['03-备物间另一侧','enterAt(0,0)',[[-2.7,1.72,-1.9],[1.5,.9,1.3],66]],
 ['04-货柜正面','enterAt(0,0)',[[-.1,1.45,-.95],[-.1,1.12,-3.2],74]],
 ['05-货签近景','enterAt(0,0)',[[-1.35,1.5,-2.42],[-1.35,1.2,-3.1],50]],
 ['06-指向物品','enterAt(0,0);moves.shelf(12);act("list","locate:slot:12");faceNext(true)','','x:pick:12'],
 ['07-手持物品','enterAt(0,0);moves.shelf(12);act("x:pick:12","x:plus")'],
 ['08-走到读签器','enterAt(0,0);moves.shelf(12);act("x:pick:12");moves.readCart();faceNext(true)'],
 ['09-手持读签','enterAt(0,0);moves.shelf(12);act("x:pick:12");moves.readCart();act("x:scan");faceNext(true)'],
 ['10-放入推车','enterAt(0,0);for(const i of [12,4,20]){moves.shelf(i);act("x:pick:"+i);moves.readCart();act("x:scan","x:place")};act("x:cart")'],
 ['11-任务清单','enterAt(0,0);moves.shelf(12);act("x:pick:12");moves.readCart();act("x:scan","x:place","list")'],
 ['12-器械台','enterAt(0,1)'],
 ['13-剪刃','enterAt(0,1);act("x:inspect:0")'],
 ['14-钳口','enterAt(0,1);act("x:inspect:3")'],
 ['15-手术间初始四臂','enterAt(0,2)',[[-2.9,1.75,2.6],[.2,1.05,-.3],62]],
 ['16-逐臂套膜','enterAt(0,2);act("x:fit:2","x:fit:0")'],
 ['17-蓝布覆盖','enterAt(0,2);for(let i=0;i<4;i++)act("x:fit:"+i);act("x:cover")'],
 ['18-戳卡装配台','enterAt(0,3)'],
 ['19-换械','enterAt(0,4)'],
 ['20-床旁推车','enterAt(0,5);const q=S.poseQ;for(const i of q.answer)act("x:choice:"+i);act("x:answer");for(let [i,[n,c]] of S.poseData.entries()){moves.prepPick();act("x:pick:"+i);moves.prepDrop();for(let j=1;j<c;j++)act("x:plus");act("x:place")};act("x:review","x:confirm")'],
 ['21-床旁推车近景','0',[[-2.15,1.5,-.9],[-1.2,.75,-2.1],52]],
 ['22-机械臂按键','enterAt(0,6)'],
 ['23-影像车','enterAt(0,7)'],
 ['24-车尾手控器','enterAt(0,8);moves.park();act("x:mode:5")'],
 ['25-手术间全景','enterAt(0,8)',[[3.3,2.2,2.9],[-.4,.85,-.5],66]],
 ['26-肾术式备物间','enterAt(1,0)'],
 ['28-推车满载','enterAt(0,0);for(let i=0;i<32;i++){moves.shelf(i);act("x:pick:"+i);moves.readCart();act("x:scan","x:place")}',[[-.1,1.62,-2.05],[0,.72,-.7],58]],
 ['27-肾术式套膜','enterAt(1,2);act("x:fit:2","x:fit:0")']
]
;(async()=>{
 const t0=Date.now(),{br,p,errors}=await open(1440,810),load=Date.now()-t0,rows=[]
 try{
  await p.evaluate(src=>{qa.fast(true);qa.sound(false);qa.eval('Math.random=()=>.37;window.act=(...a)=>a.forEach(c=>doAction(c));window.enterAt=(k,n)=>{if(op!==k)choose(k);enter(n,true);if(screen==="film")doAction("media:finish")};window.moves=('+src+')();0')},''+learnWalk)
  for(const [name,code,cam,point] of views){
   if(only&&!name.includes(only)&&!(name.startsWith('21')&&only==='20'))continue
   const m=await p.evaluate(([code,cam])=>qa.eval('(()=>{'+code+';finishFlight();msg.className="";'+(cam?'cameraAt(V('+cam[0]+'),V('+cam[1]+'),'+cam[2]+');':'')+'updateGlove(.05);renderer.shadowMap.needsUpdate=true;scene.updateMatrixWorld();distanceDetail(true);renderer.render(scene,camera);layoutPins();invalidate(3);return qa.profile()})()'),[code,cam])
   if(point){const t=await p.evaluate(c=>qa.targets().find(t=>t[0]===c),point);if(t)await p.mouse.move(t[1],t[2])}
   else await p.mouse.move(720,300)
   await p.waitForTimeout(140)
   if(cam)await p.evaluate(()=>{document.getElementById('hud').style.visibility=document.getElementById('hot').style.visibility='hidden'})
   await p.screenshot({path:path.join(dest,name+'.jpg'),type:'jpeg',quality:92})
   await p.evaluate(()=>{document.getElementById('hud').style.visibility=document.getElementById('hot').style.visibility=''})
   // GPU time is only honest after the queue is drained.
   const ms=await p.evaluate(()=>qa.eval('(()=>{const gl=renderer.getContext(),px=new Uint8Array(4),run=()=>{const t=performance.now();for(let i=0;i<12;i++){renderer.shadowMap.needsUpdate=false;renderer.render(scene,camera)}gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return (performance.now()-t)/12};run();return Math.min(run(),run())})()'))
   rows.push({name,kTriangles:m[1],calls:m[2],frameMs:+ms.toFixed(2)})
  }
  const gpu=await p.evaluate(()=>qa.eval('(()=>{const g=renderer.getContext(),e=g.getExtension("WEBGL_debug_renderer_info");return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()'))
  const out={tag,loadMs:load,gpu,errors,rows};if(!only)fs.writeFileSync(path.join(dest,'metrics.json'),JSON.stringify(out,null,1))
  console.log('load',load,'ms',gpu);for(const r of rows)console.log(r.name,r.kTriangles+'k',r.calls,r.frameMs+'ms')
  console.log('errors',errors.length)
 }finally{await br.close()}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)})
