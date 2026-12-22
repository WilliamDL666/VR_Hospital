// Use the original local MP4s. Load only the recording that was requested.
let videoOpen=false,videoKey=-1,videoBack='',videoIntro=false,videoObject=null,videoActiveUrl='',videoStatus='',mediaRange=[0,Infinity],referenceKey='',videoEpoch=0
const recordings=['机械臂无菌套安装','前列腺体位摆放','机器人辅助下前列腺根治术术中配合重点']
const photoTitles={lens:'内窥镜按键',stow:'机械臂收起状态',hold:'平台车双手控制',arm:'三处操作按键',lines:'设备连接位置',target:'定位标志',trocar:'戳卡装配顺序',pelvis:'患者端平台车站位',pelvic:'盆腔手术区域',choose:'手术区域选择',renal:'肾区手术区域',prostate:'患者端平台车站位',renalRoom:'右肾手术设备站位'}
function showReference(name){
 if(motion||!refPhotos[name])return
 referenceKey=name;back=screen;clearSound();cancelHolding();menu('reference')
}
function referenceModal(){return '<div class="shade"><div class="panelbox videoBox"><div class="modalhead"><h3>'+photoTitles[referenceKey]+'</h3>'+closeBtn()+'</div><img class="refImg" alt="'+photoTitles[referenceKey]+'" src="'+refPhotos[referenceKey].src+'"><div class="foot">'+btn('close','返回操作','primary')+'</div></div></div>'}
function secLabel(v){return Math.floor(v/60)+':'+number2(Math.floor(v%60))}
function openVideo(id,intro=false){
 if(motion||videoOpen||!recordings[id])return
 clearSound();clearHint();cancelHolding()
 videoKey=id;videoBack=screen;videoIntro=intro;videoOpen=true;screen='film';videoStatus='载入中…'
 mediaRange=id===2?[96,160]:[0,Infinity]
 const v=videoObject=document.createElement('video')
 v.playsInline=true;v.preload='auto';v.controls=false;v.disablePictureInPicture=true
 const token=++videoEpoch
 v.addEventListener('loadedmetadata',()=>{
  if(videoEpoch!==token)return
  mediaRange[1]=Math.min(v.duration,mediaRange[1]);v.currentTime=mediaRange[0]
  videoStatus='';updateMovieTime()
  v.play().catch(()=>{if(videoOpen&&videoEpoch===token){videoStatus='点击播放';updateMovieTime()}})
 })
 v.addEventListener('error',()=>{if(token===videoEpoch){videoStatus='浏览器无法解码，请使用 Edge 或 Chrome 重试';updateMovieTime()}})
 for(const t of ['timeupdate','ended','play','pause','seeked'])v.addEventListener(t,()=>{if(token===videoEpoch)updateMovieTime()})
 v.addEventListener('click',()=>mediaAction('play'))
 renderUI()
 function mount(){
  if(token!==videoEpoch)return
  const source=$('clip'+id)?.textContent||window.movieBank[id]
  if(!source){videoStatus='协作版未附原片，可进入实操';updateMovieTime();return}
  const bytes=unpackBase64(source)
  videoActiveUrl=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));v.src=videoActiveUrl
 }
 if($('clip'+id)||window.movieBank[id])mount()
 else {const a=document.createElement('script');a.onload=mount;a.onerror=mount;a.src='video'+id+'.js';document.head.appendChild(a)}
}
function drawVideo(){
 const action=videoIntro?'开始实操':'返回实操'
 hud.innerHTML='<div class="shade"><section class="panelbox videoBox"><div class="modalhead"><div><h3>'+recordings[videoKey]+'</h3><small>'+(videoKey===2?'操作节选　1:36 – 2:40':'操作示范')+'</small></div>'+closeBtn()+'</div><div id="movieSlot"></div><div class="row">'+btn('media:play','播放','minor','id="movieToggle"')+'<input id="seek" aria-label="视频进度" type="range" min="0" max="100" value="0" step=".1"><small id="timeDisplay" style="white-space:nowrap"></small></div><div class="row between"><div class="row">'+btn('media:replay','重播','minor')+btn('media:back','退 10 秒','minor')+btn('media:forward','进 10 秒','minor')+'</div>'+btn('media:finish',action+ico('arrow'),'primary')+'</div></section></div>'
 $('movieSlot').appendChild(videoObject);$('seek').oninput=()=>{if(videoObject.readyState)videoObject.currentTime=+$('seek').value}
 updateMovieTime();layoutPins();drawXR()
}
function updateMovieTime(){
 const v=videoObject;if(!v||!$('seek'))return
 let [a,b]=mediaRange
 if(v.ended||v.currentTime>=b-.024){if(!v.paused)v.pause();videoStatus='已播完'}else if(videoStatus==='已播完')videoStatus=''
 const ready=Number.isFinite(b)
 $('seek').min=a;$('seek').max=ready?b:Math.max(100,a);$('seek').value=clamp(v.currentTime,a,b)
 $('movieToggle').textContent=v.paused?'播放':'暂停'
 $('timeDisplay').textContent=videoStatus||secLabel(Math.max(v.currentTime,a))+' / '+(ready?secLabel(b):'…')
 if(isXR()&&v.paused)drawXR()
}
function mediaAction(v){
 const q=videoObject;if(!q)return
 if(v==='finish')return closeVideo()
 const [a,b]=mediaRange
 videoStatus=''
 if(v==='play'){if(q.paused){if(q.currentTime>=b-.13)q.currentTime=a;q.play().catch(()=>{})}else q.pause()}
 if(v==='replay'){q.currentTime=a;q.play().catch(()=>{})}
 if(v==='forward'||v==='back')q.currentTime=clamp(q.currentTime+(v==='forward'?10:-10),a,b)
 updateMovieTime()
}
function stopVideo(){
 videoEpoch++
 if(videoObject){videoObject.pause();videoObject.removeAttribute('src');videoObject.load();videoObject.remove();videoObject=null}
 if(videoActiveUrl){URL.revokeObjectURL(videoActiveUrl);videoActiveUrl=''}
 videoOpen=false
}
function closeVideo(){
 if(S&&current===2)S.watched=true
 const root=videoBack;stopVideo();screen=root;renderUI();if(S&&!screen)guide(true)
}
