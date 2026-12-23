// One immutable result per exam stage. Only the exam identifier and score facts leave this device.
const scorePrefix='or-sim:outbox:v1:'
const scoreBuffer=new Map(),volatileScores=new Set(),scoreErrors=new Set()
const scoreEndpoint=window.HOSPITAL_RESULTS_URL||''
let scoreBusy=false,scoreTimer=0,scoreDelay=3000
function scoreId(){
 const bytes=crypto.getRandomValues(new Uint8Array(16))
 return Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('')
}
function queueScore(){
 if(!exam||!examRun||S.resultId)return
 const id=scoreId()
 const entry={id,run:examRun,surgery:op,role:examRole,stage:current,points:S.points,
  skipped:!!S.skipped,finishedAt:new Date().toISOString()}
 S.resultId=id
 scoreBuffer.set(id,entry)
 try{localStorage.setItem(scorePrefix+id,JSON.stringify(entry))}
 catch{volatileScores.add(id)}
 flushScores()
}
function syncState(){
 const pending=Array.from(scoreBuffer.values()).filter(e=>e.run===examRun)
 if(!pending.length)return ['saved','成绩已上传']
 if(pending.some(e=>volatileScores.has(e.id)))return ['error','浏览器未能保存待传成绩，请勿关闭此页']
 if(!scoreEndpoint)return ['pending','成绩已暂存本机 · 待配置服务器']
 if(pending.some(e=>scoreErrors.has(e.id)))return ['error','成绩已暂存 · 服务未确认，将自动重传']
 if(!navigator.onLine)return ['pending','成绩已暂存 · 联网后自动重传']
 return ['pending',scoreBusy?'正在上传成绩…':'成绩已暂存 · 等待自动重传']
}
function syncLine(){
 const [status,text]=syncState()
 return '<small class="syncLine" aria-live="polite" data-state="'+status+'">'+text+'　·　考核编号 '+examRun.slice(0,10)+'</small>'
}
function reportSync(){
 const el=hud.querySelector('.syncLine')
 if(!el||!exam)return
 const [status,text]=syncState()
 el.dataset.state=status;el.textContent=text+'　·　考核编号 '+examRun.slice(0,10)
 if(isXR())drawXR()
}
function loadQueue(){
 try{
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i)
   if(!key?.startsWith(scorePrefix))continue
   try{
    const e=JSON.parse(localStorage.getItem(key))
    if(e&&scorePrefix+e.id===key)scoreBuffer.set(e.id,e)
   }catch{}
  }
 }catch{}
}
async function flushScores(){
 if(scoreBusy||!scoreEndpoint||!navigator.onLine||!scoreBuffer.size)return
 clearTimeout(scoreTimer);scoreBusy=true;reportSync()
 try{
  for(const [id,e] of scoreBuffer){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000)
   try{
    const res=await fetch(scoreEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify(e),keepalive:true,cache:'no-store',redirect:'error',signal:controller.signal})
    const body=res.ok&&await res.json()
    if(body?.saved!==true||body.id!==id)throw new Error('Unconfirmed result')
    scoreBuffer.delete(id);volatileScores.delete(id);scoreErrors.delete(id)
    try{localStorage.removeItem(scorePrefix+id)}catch{}
   }catch{scoreErrors.add(id)}
   finally{clearTimeout(timer)}
  }
 }finally{
  scoreBusy=false;reportSync()
  if(scoreBuffer.size){
   scoreTimer=setTimeout(flushScores,scoreDelay)
   scoreDelay=Math.min(180000,scoreDelay*2)
  }else scoreDelay=3000
 }
}
function startScoreSync(){
 const resume=()=>{loadQueue();scoreDelay=3000;flushScores();reportSync()}
 window.addEventListener('online',resume)
 window.addEventListener('offline',reportSync)
 window.addEventListener('storage',e=>{
  if(e.key?.startsWith(scorePrefix)&&!e.newValue){
   scoreBuffer.delete(e.key.slice(scorePrefix.length));reportSync()
  }
 })
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()})
 resume()
}
