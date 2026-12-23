// A route owns its attempts. Menu changes never add points or pre-fill an answer.
const stages=['术前备物','器械识别','无菌保护套','设备与器械安装','术中护理配合','体位与用品','机械臂收放','设备接线','平台车定位']
const limits=[20,20,20,30,10,30,20,20,30],roles=['洗手护士','巡回护士']
const whichRole=n=>n>=5?1:0,track=r=>r?[5,6,7,8]:[0,1,2,3,4]
const scoreText=n=>Number(n.toFixed(2)).toString()
const number2=n=>String(n).padStart(2,'0')
const shuffled=list=>{let a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function newAttempt(){return {seen:false,done:false,skipped:false,points:0,wrong:0,omit:0,events:[],step:0,held:-1,view:'',last:'',memo:{},once:{}}}
const attempts=course.map(()=>stages.map(newAttempt))
let op=-1,current=-1,S=null,C=null,lesson=null,screen='cases',back='',hint='',talk=true,expanded=false
const total=(role,k=op)=>track(role).reduce((s,n)=>s+attempts[k][n].points,0)
const nextStage=()=>{if(current===4||current===8)menu('scores');else enter(current+1)}
function addEvent(name,value=0,note='',kind='ok'){
 const was=S.points
 S.points=clamp(S.points+value,0,limits[current])
 S.events.push({name,value:S.points-was,note,kind})
 if(kind==='miss')S.wrong++;if(kind==='omit')S.omit++
 S.last=note||name
}
function logAnswer(title,pts,correct,note='',skip=false){
 addEvent(title,correct&&!skip?pts:0,note,skip?'omit':correct?'ok':'miss')
 if(note)say(note,!correct||skip)
}
function skipStage(){
 if(!S||S.done)return nextStage()
 leaveLesson();stopVideo();stopAnimation()
 S.points=0;S.done=true;S.skipped=true
 addEvent(stages[current],0,'整关跳过，计 0 分','omit')
 nextStage()
}
function finishStage(note=''){
 stopAnimation();cancelHolding();clearHint();S.done=true;S.points=+clamp(S.points,0,limits[current]).toFixed(6)
 if(note)S.last=note
 zones=[];screen='complete';renderUI();if(talk)speak('本关完成，得分'+scoreText(S.points)+'分')
}
function setStageScore(pts){S.points=clamp(pts,0,limits[current])}
function skipItem(){if(S&&!S.done){cancelHolding();lesson.skip()}}
function blockStage(){return !!screen||!!motion||S?.done}
function choose(id){
 if(![0,1].includes(id))return
 leaveLesson();stopVideo();stopAnimation();op=id;current=-1;S=null;C=course[op];lesson=null
 titleScene();screen='levels';renderUI()
}
function leaveLesson(){
 clearTimeout(feedbackTimer);msg.className="";msg.textContent=""
 cancelHolding();stopAnimation();clearHint();hideHeld();clearTargets();pressedKeys.clear()
 if(S){delete S.placedXR;delete S.placedOnce}
 if(lesson)lesson.leave?.()
 leavePush();releaseHeldItem()
 clearSound()
}
function enter(n,retry=false){
 if(op<0||n<0||n>8||!Number.isInteger(n))return
 leaveLesson();stopVideo()
 if(retry)attempts[op][n]=newAttempt()
 current=n;S=attempts[op][n];C=course[op];lesson=chapters[n];screen='';back='';expanded=false
 const fresh=!S.seen;S.seen=true
 if(fresh)lesson.init()
 crewReset();resetWard(n);lesson.show(true);if(n===0&&fresh)respond(instructor,"Assist",.88);if(S.done)screen='complete'
 if(!S.done&&fresh&&n===2&&!S.watched){openVideo(0,true);return}
 renderUI();if(!S.done)guide(true)
}
function menu(key){
 if(motion){say('请等当前动作完成');return}
 if(videoOpen){stopVideo();if(current===2)S.watched=true}
 if(key==='cases'){
  leaveLesson();current=-1;S=null;lesson=null;op=-1;titleScene()
 }
 if(key==='levels'||key==='scores')clearSound()
 cancelHolding();pressedKeys.clear();clearHint();screen=key;renderUI()
}
function closeMenu(){
 if(videoOpen)return closeVideo()
 if(screen==='levels'&&current<0)return menu('cases')
 if(screen==='scores')return menu('levels')
 if(screen==='complete')return menu('levels')
 screen=back||((S&&S.done)?'complete':current<0?'levels':'');back='';renderUI()
}
function refresh(reframe=false,announce=true){
 if(!S||S.done)return
 clearTargets();clearHint();lesson.show(reframe);renderUI();if(announce)guide()
}
function goAfter(fn){
 if(S.done)return
 if(fn)fn()
 refresh(true)
}
function summaryOf(n,k=op){
 const s=attempts[k][n]
 if(!s.seen)return '未开始'
 if(s.skipped)return '整关跳过'
 if(n===0)return '已读签入车 '+s.scanned.reduce((a,x)=>a+x,0)+' 件　漏读 '+s.cart.reduce((a,x,i)=>a+x-s.scanned[i],0)+' 件'
 if(n===1)return '已识别 '+s.step+' / 8 件'
 if(n===7)return '已连接 '+s.linked.filter(Boolean).length+' / 5 路'
 if(n===5&&s.poseData)return '用品正确 '+s.matched+' / '+s.need+' 件　床旁 '+s.performed+' / '+s.actions.length
 return (s.done?'已结束':'进行中')+'　错误 '+s.wrong+'　跳过 '+s.omit
}
function downloadReport(){
 const rows=[['术式','岗位','考核项目','满分','得分','状态','详情']]
 for(let k=0;k<2;k++)if(attempts[k].some(x=>x.seen)){
  for(let role of [0,1]){
   for(const n of track(role)){
    const a=attempts[k][n],title=stages[n]
    rows.push([course[k].name,roles[role],title,limits[n],scoreText(a.points),!a.seen?'未开始':a.skipped?'跳过':a.done?'已交卷':'进行中',summaryOf(n,k)])
   }
   rows.push([course[k].name,roles[role],'合计',100,scoreText(total(role,k))])
  }
  const b=attempts[k][0]
  if(b.seen){
   rows.push([],['术前备物','货位','物品','应备','实放','已读签','漏读','缺少','多放'])
   b.goods.forEach((a,i)=>rows.push([a.cab,a.slot,a.name,a.qty,b.cart[i],b.scanned[i],b.cart[i]-b.scanned[i],Math.max(0,a.qty-b.cart[i]),Math.max(0,b.cart[i]-a.qty)]))
  }
  const p=attempts[k][5]
  if(p.seen){rows.push([],['体位用品','应备','实放']);p.poseData.forEach(([name,q],i)=>rows.push([name,q,p.qty[i]]))}
  rows.push([],['岗位','关卡','操作','分值变动','结果','说明'])
  attempts[k].forEach((a,n)=>a.events.forEach(e=>rows.push([roles[whichRole(n)],stages[n],e.name,scoreText(e.value),({miss:'错误',omit:'跳过',ok:'记录'})[e.kind],e.note])))
 }
 const text=rows.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
 const url=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/csv;charset=utf-8'}))
 const a=Object.assign(document.createElement('a'),{href:url,download:'手术护理实训_分项成绩.csv'});document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),8000)
}
function doAction(command,ctx={}){
 if(!command)return
 let [name,...rest]=command.split(':'),i=Number(rest[0]),verb=rest[0],arg=Number(rest[1])
 if(name==='export'){downloadReport();return}
 if(name==='sound'){talk=!talk;if(!talk)clearSound();else guide(true);renderUI();return}
 if(name==='exitVR'){renderer.xr.getSession()?.end();return}
 if(name==='vr'){startVR();return}
 if(name==='media'){mediaAction(verb);return}
 if(name==='info'){showReference(verb);return}
 if(name==='close'){closeMenu();return}
 if(name==='panel'){if(!motion){back=screen;menu(verb)}return}
 if(name==='menu'){back='';menu(verb);return}
 if(name==='pickCase'){choose(i);return}
 if(name==='level'){enter(i);return}
 if(name==='retry'){enter(i,true);return}
 if(name==='next'){if(S?.done)nextStage();return}
 if(name==='skip'){if(!motion&&current>=0)skipStage();return}
 if(name==='lesson'){openVideo(i,false);return}
 if(name==='toggle'){expanded=!expanded;renderUI();return}
 if(name==='foot'&&!screen&&!motion){viewAction(verb);return}
 if(name==='stagecam'&&!screen&&!motion&&walkingStage()){faceNext(true);return}
 if(name==='stagecam'){if(!motion&&!screen)refresh(true,false);return}
 if(name==='pageXR'){xrPage=Math.max(0,xrPage+i);drawXR();return}
 if(name==='list'&&current===0&&!motion){screen=screen==='inventory'?'':'inventory';renderUI();return}
 if(name==='locate'&&current===0&&!motion){screen='';lesson.action(verb,arg,ctx);return}
 if(name==='returnCart'&&current===0&&!motion&&!S.done){lesson.action('ret',i,ctx);return}
 if(name==='submitGoods'&&screen==='check'){screen='';supplyStage.grade();return}
 if(name==='inventory'&&screen==='check'){screen='inventory';renderUI();return}
 if(name==='resetRole'&&screen==='scores'){for(const n of track(i))attempts[op][n]=newAttempt();choose(op);return}
 if(screen||!S||S.done||motion)return
 clearTimeout(feedbackTimer);msg.className='';msg.textContent=''
 if(name==='pass')return skipItem()
 if(isXR()&&(name==='wide'||name==='foot'&&verb==='focus'))xrRecall=true
 if(name==='wide'){if(walkingStage())faceNext(true);else roomView();return}
 if(name==='x')lesson.action(verb,arg,ctx)
}

