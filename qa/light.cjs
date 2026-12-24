// Repeatable in-engine frames and timings. No photographs or render proxies.
const {open,shots}=require('./browser.cjs'),fs=require('fs'),path=require('path')
const tag=process.argv[2]||'r38',only=process.argv.slice(3)
const root=path.join(shots,tag)
fs.mkdirSync(root,{recursive:true})
const list=[
 ['entry',-1],
 ['change',-1,[.67,1.48,1.67],[.01,1.23,-1.95],66],
 ['room',6,[3.88,1.64,2.64],[-.95,1.15,-.04],57],
 ['arm',2,[.88,1.59,1.57],[-1.36,1.41,-.09],52],
 ['cover',2,null,null,null,'doAction("x:fit:0");doAction("x:fit:2");'],
 ['cart',7],
 ['bench',3],
 ['tray',1,[.94,1.38,1.17],[1.63,.94,.7],53],
 ['supply',0,[-2.64,1.54,1.67],[.15,1.12,-1.87],60],
 ['shelf',0,[-.21,1.39,-.95],[-.21,1.1,-3.2],70],
 ['team',4,[1.84,1.35,1.89],[-.48,1.22,.45],53],
 ['dock',3,null,null,null,'doAction("pass");'],
 ['case',6,[1.42,2.16,1.78],[0,1.021,.544],54],
 ['feet',6,[.13,3.05,.43],[0,.86,.3],64],
 ['side',5,[1.523,2.27,.57],[-.05,1.05,.3],51,'patientPose(0,1,1,1);'],
 ['studio',5,[.06,2.986,.287],[-.055,1,.287],54,'patientPose(1,0,0,1);'],
 ['entry-play',-1],
 ['overview',8,[3.42,1.94,-2.58],[-.53,1.07,.49],59],
 ['active',4],['wire',7,null,null,null,'doAction("x:lead:0")']
]
;(async()=>{
 const t=Date.now(),{br,p,errors}=await open(+(process.env.SHOT_W||1440),Math.round(+(process.env.SHOT_W||1440)*9/16))
 try{
  const setup=await p.evaluate(()=>{qa.fast(true);qa.sound(false);return qa.eval('(()=>{Math.random=()=>.363;const g=renderer.getContext(),e=g.getExtension("WEBGL_debug_renderer_info");return [T.REVISION,g.getParameter(e.UNMASKED_RENDERER_WEBGL),typeof T.ShaderChunk.shadowmap_pars_fragment]})()')})
  console.log('load ms',Date.now()-t,...setup)
  const stats=[]
  for(const [id,n,eye,at,fov,step=''] of list){
   if(only.length&&!only.includes(id))continue
   if(id==='entry-play'&&!only.length)continue
   const code=(n>=0?'choose(0);enter('+n+',true);if(screen==="film")doAction("media:finish");':'')+step+';finishMotion();finishFlight();'+
   (eye?'cameraAt(V('+eye+'),V('+at+'),'+fov+');':'')+'msg.className="";updateGlove(.02);renderer.shadowMap.needsUpdate=true;scene.updateMatrixWorld();distanceDetail(true);layoutPins();invalidate(6);'
   await p.evaluate(([code,ui])=>{qa.eval(code);for(const id of ['hud','hot','msg'])document.getElementById(id).style.visibility=ui?'':'hidden'},[code,!eye&&id!=='entry'])
   await p.waitForTimeout(280)
   await p.screenshot({path:path.join(root,id+'.jpg'),type:'jpeg',quality:95})
   const state=await p.evaluate(()=>qa.eval('(()=>{const gl=renderer.getContext(),px=new Uint8Array(4),draw=()=>typeof renderHospital==="function"?renderHospital():renderer.render(scene,camera);draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const t=performance.now();for(let i=0;i<4;i++)draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return [Math.round((performance.now()-t)*2.5)/10,gl.getError(),...qa.profile()]})()'))
   console.log(id,state.join(' '));stats.push([id,...state])
  }
  fs.writeFileSync(path.join(root,'metrics.json'),JSON.stringify({setup,stats,errors},null,1))
  if(errors.length||stats.some(r=>r[2]!==0))process.exitCode=1
 }finally{await br.close()}
})().catch(e=>{console.error(e.stack.slice(0,800));process.exit(1)})
