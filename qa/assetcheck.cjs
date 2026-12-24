const {open,shots}=require('./browser.cjs'),path=require('path'),fs=require('fs')
;(async()=>{
 const {p,br,errors}=await open(900,640)
 try {
 const shot=async(name,s)=>{
 const res=await p.evaluate(s=>qa.eval('(()=>{'+s+';return drawA()})()'),s)
 console.log(name,res)
 await p.screenshot({path:path.join(shots,name+'.jpg'),type:'jpeg',quality:94})}
 await p.evaluate(()=>{qa.fast(true);qa.sound(false);for(const id of ['hud','msg','hot'])document.getElementById(id).style.visibility='hidden'
 qa.eval(`
  renderer.setAnimationLoop(null)
  const AS=window.AS=new T.Scene(),cam=window.av=new T.OrthographicCamera(-.91,.91,.647,-.647,.001,20)
  AS.background=new T.Color(0x385161);AS.environment=scene.environment;AS.environmentIntensity=.65
  AS.add(new T.HemisphereLight(0xffffff,0xe6edff,1.1))
  add(AS,new T.DirectionalLight(0xfffcf1,2.1),2,4,3)
  window.drawA=()=>{renderer.setRenderTarget(null);renderer.render(AS,cam);return renderer.info.render.triangles}
  window.pose=(w,h,x,y,z,tx,ty,tz)=>{Object.assign(av,{left:-w,right:w,top:h,bottom:-h});av.position.set(x,y,z);av.lookAt(tx,ty,tz);av.updateProjectionMatrix()}
  0`)
 })
 if(!process.argv.includes('onlyhands'))await shot('newpatient',"const a=model(AS,'CaseBody',-.35,0,0);const b=model(AS,'CaseBody',.54,0,0,1.29);pose(.91,.647,0,.585,3,0,.585,0);"+(process.argv.includes('clay')?"AS.overrideMaterial=mat(0xabc3ca)":""))
 if(process.argv.includes('staff'))await shot('staffpose',"AS.remove(...AS.children.slice(2));for(const [name,x,r] of [['Doctor',-.78,0],['Nurse',.0,0],['Doctor',.76,1.34]]){const o=crew(AS,name,x,0,r,0)};pose(1.38,.98,0,.85,4,0,.85,0)")
 if(process.argv.includes('hands'))await shot('glove',"AS.remove(...AS.children.slice(2));for(const [s,x,r] of [[0,-.134,0],[1,.008,0],[2,.134,0]]){const o=model(AS,'PlayerGlove',x,-.064,0);const g=gloveSkin(o);g.skin.morphTargetInfluences.fill(0);if(s===0)g.bare(true);if(s===1)morph(g.skin,'Grip',.65);o.rotation.set(Math.PI/2,0,Math.PI);o.position.y=.066};pose(.201,.143,0,0,4,0,0,0)")
 if(errors.length)process.exitCode=1
 }finally{await br.close()}
})().catch(e=>{console.log(e.stack.slice(0,450));process.exitCode=1})
