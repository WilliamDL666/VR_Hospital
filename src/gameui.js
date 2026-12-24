const icons={
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19m0-14-1.4 1.4M6.4 17.6 5 19M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
 cross:'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z M5 12h4l1-2 3.3 4.3 1.2-2.3h4.4',
 arrow:'M4 12h16m-6-6 6 6-6 6',left:'M20 12H4m6-6-6 6 6 6',
 close:'m6 6 12 12m0-12L6 18',list:'M9 5H5v16h14V5h-4m-6-2h6v4H9z M8 12h8M8 16h6',
 view:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5 M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
 home:'m3 12 9-8 9 8 M5 10v11h5v-7h4v7h5V10',
 sound:'M3 9h4l6-5v16l-6-5H3z M16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l6-5v16l-6-5H3z M17 10l5 5m0-5-5 5',vr:'M4 5h16q2 0 2 4v7q0 2-2 2h-4l-4-4-4 4H4q-2 0-2-2V9q0-4 2-4z M7 11h1m8 0h1',
 help:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.1',
 skip:'m5 5 10 7-10 7z M19 5v14',retry:'M5 7a9 9 0 1 1-1 8 M4 2v6h6',
 play:'M6 3v18l14-9z',tick:'m4 13 5 5L21 5',grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z'
}
const ico=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>'
const btn=(cmd,label,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-do="'+cmd+'" '+attrs+'>'+label+'</button>'
const holdButton=(cmd,text,ms,cl='primary')=>btn(cmd,text,cl,'data-hold="'+ms+'"')
const dockBar=body=>'<div class="dock">'+body+'</div>'
const side=(title,body,cls='')=>'<section class="labpanel '+cls+'"><h3>'+title+'</h3>'+body+'</section>'
const optionList=(labels,cmd,sel=-1,classes='')=>'<div class="options '+classes+'">'+labels.map((txt,i)=>btn(cmd+':'+i,txt,(Array.isArray(sel)?sel.includes(i):sel===i)?'selected':'')).join('')+'</div>'
const segmented=(cmd,txt,v)=>'<div class="seg">'+cmd.map((a,i)=>btn('x:'+a,txt[i],a===v?'selected':'')).join('')+'</div>'
const closeBtn=()=>btn('close',ico('close'),'minor','aria-label="关闭"')
function modal(title,sub,body,foot='',style='',closable=true){
 return '<div class="shade"><section class="modal '+style+'" role="dialog" aria-label="'+title+'"><div class="modalhead"><div><h2>'+title+'</h2>'+(sub?'<small>'+sub+'</small>':'')+'</div>'+(closable?closeBtn():'')+'</div><div class="scroll">'+body+'</div>'+(foot?'<div class="foot">'+foot+'</div>':'')+'</section></div>'
}
function levelsScreen(){
 const body='<div class="gridrole">'+roles.map((r,i)=>'<section><h3 class="roleTitle">'+r+'<small>'+scoreText(total(i))+' / 100 分</small></h3>'+track(i).map((n,j)=>{
  const s=attempts[op][n]
  return btn('level:'+n,'<span class="seq">'+number2(j+1)+'</span>'+stages[n]+'<small>'+(s.done?(s.skipped?'已跳过':scoreText(s.points)+' / '+limits[n]+' 分'):s.seen?'继续':'满分 '+limits[n])+'</small>'+ico(s.done?'tick':'arrow'),'stage'+(s.done?' done':''))
 }).join('')+'</section>').join('')+'</div>'
 return modal(C.name,'选择任意一关进入实训',body,btn('menu:cases',ico('left')+'切换术式','minor')+'<span class="grow"></span>'+btn('vr',ico('vr')+'进入 VR')+btn('menu:scores',ico('list')+'查看成绩','primary'),'large',current>=0)
}
function scoreScreen(){
 if(exam){
  const rows=track(examRole).map(n=>{
   const a=attempts[op][n]
   return '<div class="ev"><div class="grow"><b>'+stages[n]+'</b><small>'+summaryOf(n)+'</small></div><strong>'+scoreText(a.points)+' / '+limits[n]+'</strong></div>'
  }).join('')
  const body='<div class="resultscore">'+scoreText(total(examRole))+'<small> / 100 分</small></div>'+syncLine()+rows
  return modal('考核成绩单',C.name+'　/　'+roles[examRole],body,btn('home','返回首页','primary'),'',false)
 }
 let grid=roles.map((role,k)=>'<div><h3>'+role+'</h3><div class="resultscore">'+scoreText(total(k))+'<small> / 100 分</small></div>'+track(k).map(n=>{
  const a=attempts[op][n]
  return '<div class="ev"><div class="grow"><b>'+stages[n]+'</b><small>'+summaryOf(n)+'</small></div><strong>'+scoreText(a.points)+' / '+limits[n]+'</strong>'+btn('level:'+n,a.done?'回顾':a.seen?'继续':'进入','linkbtn')+'</div>'
 }).join('')+'</div>').join('')
 const nav=btn('menu:cases','切换术式','minor')+'<span class="grow"></span>'+btn('menu:levels','返回选关','primary')
 return modal('练习成绩',C.name,'<div class="gridrole">'+grid+'</div>',nav,'large')
}
function completeScreen(){
 const details=S.events.map(e=>'<div class="ev"><div class="grow">'+e.name+(e.note?'<small>'+e.note+'</small>':'')+'</div><span class="'+e.kind+'">'+(e.kind==='miss'?'答错':e.kind==='omit'?'跳过':e.value?'+'+scoreText(e.value):'已记录')+'</span></div>').join('')
 let more=current===0&&!S.skipped?stockList(true):current===5&&!S.skipped?positionReport():''
 const next=btn('next',(current===4||current===8?'查看成绩单':'下一关')+ico('arrow'),'primary')
 const actions=exam?next:btn('menu:levels',ico('grid')+'选关','minor')+btn('retry:'+current,ico('retry')+'重试')+'<span class="grow"></span>'+btn('menu:scores','成绩表')+next
 return modal(stages[current]+'得分',C.name+'　/　'+roles[whichRole(current)],'<div class="row between"><div class="resultscore">'+scoreText(S.points)+'<small> / '+limits[current]+' 分</small></div><small>岗位总分　<strong>'+scoreText(total(whichRole(current)))+'</strong> / 100</small></div>'+(exam?syncLine():'')+'<p class="dim">'+(S.last||'本关已结束')+'</p><div class="gap"></div>'+more+(more?'<div class="gap"></div>':'')+details,actions,current===0?'large':'',!exam)
}
function playingHUD(){
 const role=whichRole(current),index=track(role).indexOf(current)+1
 const p=lesson.progress?.()
 let body='<header class="bar"><div class="row"><div class="brand">'+ico('cross')+roles[role]+'</div><i class="divider"></i><small class="hideSmall">'+C.name+'</small><div class="status"><b>'+number2(index)+'　'+stages[current]+'</b></div></div><div class="row"><span class="stat">'+scoreText(S.points)+' <small>/ '+limits[current]+' 分</small></span><i class="divider"></i>'+displayButton()+btn('sound',ico(talk?'sound':'mute'),'minor hideSmall','title="语音提示"')+btn('panel:help',ico('help'),'minor hideSmall','title="操作提示　F1"')+(exam?'':btn('menu:levels',ico('grid')+'选关','minor'))+btn('panel:skip','跳过本关')+'</div></header>'
 body+='<div class="task">'+(p?'<span class="idx">'+p+'</span>':'')+'<span>'+lesson.prompt()+'</span></div>'
 body+=walkingStage()?motionPanel():'<div class="tools">'+btn('wide','全景','minor')+btn('stagecam',ico('view')+'回正','minor','title="回到操作位置　R"')+'</div>'
 return body+lesson.ui()+footUI()
}
function helpScreen(){
 let b='<div class="shortcuts">'+[['观察与行走','拖动空白处转动视角，滚轮缩放。WASD 或按住左下角方向键行走。拿取前走近实物，R 原地转向目标，C 俯身。'],['拿取与安装','鼠标指向物品，按 E 拿取或操作，F 放回。识别时数字键选名称，空格开合或转动，回车确认。套膜时逐个点击机械臂或按臂号。'],['读签与退回','L 展开或收起任务清单，核对物品只看推车。拿起后用加减键调数量，走近车左侧按 E 读签，再按 E 放入。已放物品可从核对窗口退回。'],['手动推车','走到车把边，握住后按 WASD 或拖动车把移动，Q/E 转向。到位后点提交。'],['计分与跳过','不会答可以跳过。单项跳过不得该项分，整关跳过记 0 分。仅练习可以选关和重试。'],['VR 手柄','按扳机拿取、读签、放下或套膜，握键放回，空手握键移动面板。左摇杆移动，右摇杆转向。'],['成绩与记录','考核成绩自动提交，离线时保存在本机待传。练习单独计分。']].map(([a,b])=>'<div><h4>'+a+'</h4>'+b+'</div>').join('')+'</div>'
 return modal('操作提示',stages[current],b,btn('vr',ico('vr')+'进入 VR')+btn('close','继续操作','primary'))
}
function renderUI(){
 let s=''
 if(screen){clearTimeout(feedbackTimer);msg.className=''}
 if(screen==='changing')s=changingScreen()
 else if(screen==='roles')s=rolesScreen()
 else if(screen==='cases')s=caseScreen()
 else if(screen==='levels')s=levelsScreen()
 else if(screen==='scores')s=scoreScreen()
 else if(screen==='help')s=helpScreen()
 else if(screen==='skip')s=modal('跳过本关','', '<p>跳过后「'+stages[current]+'」记 0 分。'+(exam?'考试中不能重试。':'可在选关页重试。')+'</p>',btn('close','继续操作')+btn('skip','跳过并继续','warn'),'small')
 else if(screen==='complete')s=completeScreen()
 else if(screen==='tasks'||screen==='check'){
  const q=hud.querySelector('.scroll')?.scrollTop||0
  if(screen==='tasks'){
   s=modal('任务清单',C.name+'　·　'+S.goods.length+' 种　'+S.goods.reduce((sum,v)=>sum+v.qty,0)+' 件',stockList(false,true),'<small class="grow">'+(S.held>=0?'手中物品尚未入车':'点击名称查看货位')+'</small>'+btn('close','继续备物')+btn('list','核对物品','primary'),'large')
  }else s=modal('核对物品',C.name+'　·　已放 '+sumArray(S.cart)+' 件　已读签 '+sumArray(S.scanned)+' 件'+(S.held>=0?'　手中物品尚未入车':''),stockList(false),'<small class="grow">按车上物品计分。少拿、多拿、漏读或空车都可提交。</small>'+btn('close','继续备物')+btn('submitGoods','确认领取','primary'),'large')
  hud.innerHTML=s;hud.querySelector('.scroll').scrollTop=q;layoutPins();drawXR();invalidate();return
 }else if(screen==='film'){drawVideo();return}
 else if(screen==='reference')s=referenceModal()
 else if(screen==='vrHelp')s=modal('进入 VR','', '<p>电脑上可直接用鼠标和键盘游玩。进入 VR 需使用支持 WebXR 的头显浏览器，通过 HTTPS 或本机 localhost 访问游戏。</p>',btn('close','知道了','primary'),'small')
 else if(S)s=playingHUD()
 hud.innerHTML=s;if(!screen&&current===1&&S.held>=0)positionMacro();layoutPins();showMetric();drawXR();invalidate()
}
let synthToken=0,feedbackAudio=null,spokenResult=''
function voiceFeedback(ok,quiz=false){
 spokenResult=quiz?(ok?'恭喜你答对了':'对不起答错了'):(ok?'恭喜你装对了':'对不起装错了')
 queueMicrotask(()=>{if(spokenResult)speak('')})
}
function clearSound(){synthToken++;if(window.speechSynthesis?.speaking||window.speechSynthesis?.pending)window.speechSynthesis.cancel()}
function speak(t){
 if(spokenResult){t=spokenResult+(t?'。'+t:'');spokenResult=''}
 if(!talk||!window.speechSynthesis||headlessFast||videoOpen||!t)return
 clearSound()
 const u=new SpeechSynthesisUtterance(t.replace(/[×]/g,'，').replace(/[·／/]/g,'，'))
 const v=window.speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().includes('zh')&&v.localService)
 if(v.length)u.voice=v[0];u.lang='zh-CN';u.rate=1.09;u.volume=.93
 window.speechSynthesis.speak(u)
}
function tone(f=725){
 if(!talk||headlessFast)return
 try{const a=feedbackAudio||(feedbackAudio=new AudioContext()),o=a.createOscillator(),vol=a.createGain();o.frequency.value=f
 vol.gain.setValueAtTime(.068,a.currentTime);vol.gain.exponentialRampToValueAtTime(.001,a.currentTime+.16);o.connect(vol).connect(a.destination);o.start();o.stop(a.currentTime+.165)}catch{}
}
function say(text,bad=false){
 clearTimeout(feedbackTimer);msg.textContent=text;msg.className=bad?'problem':'show'
 feedbackTimer=setTimeout(()=>{if(!heldPress){msg.className='';if(isXR())drawXR()}},bad?4350:2340)
 if(isXR())drawXR()
}
function guide(force=false){
 if(!S||screen||!talk)return
 const t=lesson.voice?.()||lesson.prompt()
 if(force||t!==S.speech){S.speech=t;speak(t)}
}
