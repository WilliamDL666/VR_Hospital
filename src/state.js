// A route owns its attempts. Menu changes never add points or pre-fill an answer.
const stages=['术前备物','器械识别','无菌保护套','设备与器械安装','术中护理配合','体位与用品','机械臂收放','设备接线','平台车定位']
const limits=[20,20,20,30,10,30,20,20,30],roles=['洗手护士','巡回护士']
const whichRole=n=>n>=5?1:0,track=r=>r?[5,6,7,8]:[0,1,2,3,4]
const scoreText=n=>Number(n.toFixed(2)).toString()
const number2=n=>String(n).padStart(2,'0')
const shuffled=list=>{let a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function newAttempt(){return {seen:false,done:false,skipped:false,points:0,wrong:0,omit:0,events:[],step:0,held:-1,view:'',last:'',memo:{},once:{}}}
const freshBook=()=>course.map(()=>stages.map(newAttempt))
const practiceBook=freshBook()
let attempts=practiceBook,exam=false,examRole=-1,caseChoice=-1,caseOpen=true,examRun=null
function startExam(){
 if(screen!=='cases'||![0,1].includes(caseChoice)||![0,1].includes(examRole))return
 attempts=freshBook();exam=true;examRun=scoreId();op=caseChoice;C=course[op]
 enter(track(examRole)[0])
}
function returnHome(){
 leaveLesson();stopVideo();op=current=-1;lesson=S=C=null;back='';attempts=practiceBook
 exam=false;examRun=null;caseChoice=-1;caseOpen=true;screen='cases';titleScene();renderUI()
}
let op=-1,current=-1,S=null,C=null,lesson=null,screen='changing',back='',hint='',talk=true,expanded=false
const total=(role,k=op)=>track(role).reduce((s,n)=>s+attempts[k][n].points,0)
const nextStage=()=>{if(current===4||current===8)menu('scores');else enter(current+1)}
function addEvent(name,value=0,note='',kind='ok'){
 const was=S.points
 S.points=clamp(S.points+value,0,limits[current])
 S.events.push({name,value:S.points-was,note,kind})
 if(kind==='miss')S.wrong++;if(kind==='omit')S.omit++
 S.last=note||name
}
function logAnswer(title,pts,correct,note='',skip=false,quiz=false){
 if(!skip)voiceFeedback(correct,quiz||current===1||current===6)
 addEvent(title,correct&&!skip?pts:0,note,skip?'omit':correct?'ok':'miss')
 if(note)say(note,!correct||skip)
}
function skipStage(){
 if(!S||S.done)return nextStage()
 leaveLesson();stopVideo();stopAnimation()
 S.points=0;S.done=true;S.skipped=true
 addEvent(stages[current],0,'整关跳过，计 0 分','omit')
 queueScore()
 nextStage()
}
function finishStage(note=''){
 if(!S||S.done)return
 stopAnimation();cancelHolding();clearHint();S.done=true;S.points=+clamp(S.points,0,limits[current]).toFixed(6)
 if(note)S.last=note
 queueScore()
 zones=[];screen='complete';renderUI();if(talk)speak('本关完成，得分'+scoreText(S.points)+'分')
}
function setStageScore(pts){S.points=clamp(pts,0,limits[current])}
function skipItem(){if(S&&!S.done){cancelHolding();lesson.skip()}}
function blockStage(){return !!screen||!!motion||S?.done}
function choose(id){
 if(exam)return
 leaveIntake();attempts=practiceBook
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
 if(exam&&(retry||whichRole(n)!==examRole||attempts[op][n]?.seen||n!==track(examRole).find(i=>!attempts[op][i].done)))return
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
 if(exam&&(['levels','cases','roles','changing'].includes(key)||key==='scores'&&!track(examRole).every(i=>attempts[op][i].done)))return
 if(motion){say('请等当前动作完成');return}
 if(videoOpen){stopVideo();if(current===2)S.watched=true}
 if(key==='cases'){
  caseOpen=true;leaveLesson();current=-1;S=null;lesson=null;op=-1;titleScene()
 }
 if(key==='levels'||key==='scores')clearSound()
 cancelHolding();pressedKeys.clear();clearHint();screen=key;renderUI()
}
function closeMenu(){
 if(videoOpen)return closeVideo()
 if(screen==='changing'||screen==='roles'||screen==='cases'||exam&&(screen==='scores'||screen==='complete'))return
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
function doAction(command,ctx={}){
 if(!command)return
 if(command==='display'){showDisplay();return}
 // Capture discrete changes to props even when no tween is needed.
 if(/^(x|change|pass|skip|drop|release):?/.test(command))renderer.shadowMap.needsUpdate=true
 let [name,...rest]=command.split(':'),i=Number(rest[0]),verb=rest[0],arg=Number(rest[1])
 if(exam&&['level','retry','pickCase','resetRole','practice','role','roles','startExam'].includes(name))return
 if(name==='home'&&screen==='scores'&&exam)return returnHome()
 if(screen==='changing'){
  if(name==='change')return nextChange(i,ctx.hit?.task||entryAim(),ctx.id)
  if(name==='approach'&&!isXR())return approachStation()
  if(name==='entryHelp'){entryHelp=!entryHelp;renderUI();return}
 }
 if(name==='practice'&&['changing','roles','cases'].includes(screen)){
  if(screen==='changing'){if(motion)return;stopAnimation();leaveIntake()}
  changingRoom.visible=false;examRole=-1;caseChoice=-1;menu('cases');return
 }
 if(name==='roles'&&['roles','cases'].includes(screen)){examRole=-1;caseChoice=-1;screen='roles';renderUI();return}
 if(name==='role'&&screen==='roles'&&[0,1].includes(i)){examRole=i;renderUI();return}
 if(name==='roleOK'&&screen==='roles'&&examRole>=0){menu('cases');return}
 if(name==='startExam')return startExam()
 if(name==='sound'){talk=!talk;if(!talk)clearSound();else guide(true);renderUI();return}
 if(name==='xrHeight'){xrSetEye(i);return}
 if(name==='exitVR'){renderer.xr.getSession()?.end();return}
 if(name==='vr'){startVR();return}
 if(name==='media'){mediaAction(verb);return}
 if(name==='info'){showReference(verb);return}
 if(name==='close'){closeMenu();return}
 if(name==='panel'){if(!motion){back=screen;menu(verb)}return}
 if(name==='menu'){back='';menu(verb);return}
 if(name==='caseToggle'&&screen==='cases')return setCaseOpen(!caseOpen)
 if(name==='pickCase'&&screen==='cases'&&course[i]){
  if(examRole<0)return choose(i)
  caseChoice=i;caseOpen=false;renderUI()
  if(!isXR())$('caseToggle').focus({preventScroll:true})
  return
 }
 if(name==='level'){enter(i);return}
 if(name==='retry'){enter(i,true);return}
 if(name==='next'){if(S?.done&&screen==='complete')nextStage();return}
 if(name==='skip'){if(!motion&&current>=0&&!S.done&&(!exam||screen==='skip'))skipStage();return}
 if(name==='lesson'){openVideo(i,false);return}
 if(name==='toggle'){expanded=!expanded;renderUI();return}
 if(name==='foot'&&!screen&&!motion){viewAction(verb);return}
 if(name==='stagecam'&&!screen&&!motion&&walkingStage()){faceNext(true);return}
 if(name==='stagecam'){if(!motion&&!screen)refresh(true,false);return}
 if(name==='pageXR'){xrPage=Math.max(0,xrPage+i);drawXR();return}
 if(name==='list'&&current===0&&!motion&&!S.done&&(!screen||screen==='check'||screen==='tasks')){screen=screen==='tasks'?'check':'tasks';hud.querySelector('.scroll')?.scrollTo(0,0);renderUI();return}
 if(name==='locate'&&current===0&&!motion){screen='';lesson.action(verb,arg,ctx);return}
 if(name==='returnCart'&&current===0&&!motion&&!S.done){lesson.action('ret',i,ctx);return}
 if(name==='submitGoods'&&screen==='check'){screen='';supplyStage.grade();return}
 if(name==='resetRole'&&screen==='scores'){for(const n of track(i))attempts[op][n]=newAttempt();choose(op);return}
 if(screen||!S||S.done||motion)return
 clearTimeout(feedbackTimer);msg.className='';msg.textContent=''
 if(name==='pass')return skipItem()
 if(isXR()&&(name==='wide'||name==='foot'&&verb==='focus'))xrRecall=true
 if(name==='wide'){if(walkingStage())faceNext(true);else roomView();return}
 if(name==='x')lesson.action(verb,arg,ctx)
}

