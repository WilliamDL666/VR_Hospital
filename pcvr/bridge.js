// Runs only in the Windows package, before the game module.
window.pcvrPlayer=(()=>{
 const get=id=>document.getElementById('pcvr'+(id?'-'+id:''))
 const host=get(),title=get('title'),cta=get('go'),info=get('hint'),label=get('label')
 const app=document.getElementById('app'),loading=document.getElementById('load')
 const live=new EventSource('live')
 let active=true,game=null,status=null,available=false,busy=false,problem='',mode='low',probe=0,lastTry=0,offline=false
 app.inert=true
 const native=window.pcvrNative
 if(native)host.querySelector('.badge').textContent='PICO　/　SteamVR 直连'
 const baseTitle=document.title
 let watched=null,frames=0,watchdog=0,notice=''
 function resetWatch(){
  clearTimeout(watchdog)
  watched=null;frames=0;document.title=baseTitle
 }
 function watch(session){
  resetWatch();watched=session;notice=''
  document.title=baseTitle+' · 正在准备双眼画面'
  const inspect=()=>{
   if(watched!==session||frames>=3)return
   if(session.visibilityState==='hidden'){
    document.title=baseTitle+' · 请戴上头显并关闭 SteamVR 菜单'
    watchdog=setTimeout(inspect,5000)
    return
   }
   notice='未收到连续双眼画面。请关闭 SteamVR 菜单后重试，或用备用浏览器启动。'
   session.end().catch(()=>{})
  }
  watchdog=setTimeout(inspect,18000)
  session.addEventListener('end',()=>{if(watched===session)resetWatch()},{once:true})
 }
 function frame(session,eyes){
  if(watched!==session||eyes<2)return
  if(++frames===3)clearTimeout(watchdog)
  if(frames===3||frames===60||frames%450===0){
   const n=Array.from(session.inputSources).filter(x=>x.targetRayMode==='tracked-pointer').length
   document.title=baseTitle+' · 双眼渲染 '+frames+' 帧 · 手柄 '+n
  }
 }
 function update(id,text,good){
  const o=get(id)
  o.textContent=text
  o.classList.toggle('ok',good)
 }
 function draw(){
  if(!active)return
  const pico=status?.pico,steam=status?.steam,api=!!native||!!navigator.xr?.requestSession&&window.isSecureContext
  update('pico',!status?'检测中':pico?'运行中':'未启动',pico)
  update('steam',!status?'检测中':steam?'运行中':'未启动',steam)
  update('xr',!api?'浏览器不支持':available?'可进入 VR':probe?'检测中':'等待连接',available)
  title.textContent=available?'进入手术中心':'连接头显'
  let hint='戴上头显，在「PICO 互联」里连接这台电脑，再从头显启动 SteamVR。'
  if(available)hint='确认头显和两只手柄已就绪。点击「进入 VR」，按提示允许浏览器访问头显。'
  else if(!api)hint='当前浏览器没有提供 WebXR。请关闭窗口，使用另一款浏览器启动。'
  else if(status&&!pico&&!steam)hint='请先打开电脑上的 PICO 互联，再戴上头显，通过 PICO 互联连接这台电脑。'
  else if(status&&steam&&status.runtime!=='steam')hint='请在 SteamVR 设置中将 SteamVR 设为当前 OpenXR 运行时，再重试进入 VR。'
  else if(steam)hint='请在 SteamVR 确认头显和手柄都在线，再点击「重试进入 VR」。仍未识别时，连接好后重开游戏。'
  if(native&&steam)hint='戴上头显，确认 SteamVR 已识别手柄，再点击「进入 VR」。按 Esc 可返回。'
  if(offline)hint='本机游戏服务已关闭。请关闭窗口并重新打开游戏程序。'
  info.textContent=problem||hint
  get('desktop').disabled=!game||busy||offline
  cta.disabled=!game||busy||offline
  label.textContent=!game?'载入中':busy?'请在头显中确认':available?'进入 VR':status?.pico&&!steam?'启动 SteamVR':probe?'检测头显中':steam&&api?'重试进入 VR':'重新检测'
 }
 function check(force=false){
  if(native){available=!!status?.steam;draw();return}
  if(!active||busy||!game||!navigator.xr?.isSessionSupported||!isSecureContext)return
  if(!force&&(probe||Date.now()-lastTry<5500))return
  const serial=lastTry=Date.now()
  probe=serial
  if(force)problem=''
  draw()
  Promise.race([navigator.xr.isSessionSupported('immersive-vr'),new Promise(resolve=>setTimeout(()=>resolve(false),4200))])
    .catch(()=>false).then(ok=>{
     if(probe!==serial)return
     probe=0
     if(ok&&!available)problem=''
     available=!!ok;draw()
    })
 }
 function show(on){
  host.hidden=!on;app.inert=on;active=on
  if(on){problem='';busy=false;draw();check(true)}
 }
 live.onmessage=e=>{
  const state=JSON.parse(e.data),changed=status?.steam!==state.steam
  status=state;offline=false;draw()
  if(state.steam||changed)check(changed)
 }
 live.onerror=()=>{offline=true;draw()}
 navigator.xr?.addEventListener?.('devicechange',()=>check(true))
 window.addEventListener('focus',()=>check(true))
 window.addEventListener('keydown',e=>{
  if(!active)return
  e.stopImmediatePropagation()
  if(e.code==='Enter'&&document.activeElement?.tagName!=='BUTTON'&&!e.repeat){e.preventDefault();cta.click()}
 },true)
 function quality(name){
  if(busy)return
  mode=name==='uhd'&&native?'uhd':name==='high'?'high':'low'
  for(const option of ['low','high','uhd'])get(option).setAttribute('aria-pressed',String(mode===option))
  const dims={low:'1792 × 960',high:'2304 × 1248',uhd:'3840 × 2160　·　单眼 1920 × 2160'}
  get('size').textContent=native?'双眼 '+dims[mode]:'分辨率由浏览器和头显确定'
  try{localStorage.setItem('pcvr:quality',mode)}catch{}
 }
 get('uhd').hidden=!native
 let saved
 try{saved=localStorage.getItem('pcvr:quality')}catch{}
 quality(saved)
 for(const key of ['low','high','uhd'])get(key).onclick=()=>quality(key)
 get('desktop').onclick=()=>{if(game&&!busy)show(false)}
 cta.onclick=()=>{
  if(!game||busy)return
  if(!available&&status?.pico&&!status?.steam){
   if(!native)location.href='steam://rungameid/250820'
   info.textContent='如果 SteamVR 没有打开，请在头显中连接电脑并选择「启动 SteamVR」。'
   return
  }
  if(native){busy=true;problem='正在连接 SteamVR，请戴好头显。';draw();game();return}
  if(!available){
   check(true)
   if(status?.steam&&navigator.xr?.requestSession){
    // A browser can cache an earlier negative probe. Let a fresh user
    // activation make a real session request even if it did not fire devicechange.
    busy=true;problem='请查看浏览器和头显中的权限提示。';draw();game()
   }
   return
  }
  busy=true;problem='请查看浏览器和头显中的权限提示。';draw();game()
 }
 const monitor=new MutationObserver(()=>{
  if(game)return
  const text=loading.textContent
  label.textContent='载入中 '+(text.match(/\d+%/)?.[0]||'')
  if(/失败|未能|错误/.test(text)){problem='游戏载入失败。请开启浏览器图形加速后重新启动。';info.textContent=problem}
 })
 monitor.observe(loading,{childList:true,subtree:true,characterData:true})
 return {
  watch,frame,
  ready(fn){
   game=fn;monitor.disconnect()
   host.style.setProperty('--photo',document.getElementById('hud').style.getPropertyValue('--hall'))
   draw();check(true)
  },
  get active(){return active},
  get quality(){return mode},
  get scale(){return mode==='low'?.62:mode==='high'?.91:1},
  entered(){busy=false;probe=0;show(false)},
  end(){show(true);notice=native?.takeNotice()||notice;if(notice){problem=notice;notice='';draw()}},
  failed(error){
   if(!active)return
   probe=0;busy=false;available=false
   if(native){problem=native.takeNotice()||'直连未成功，请检查 SteamVR。';draw();return}
   problem=error?.name==='NotAllowedError'||error?.name==='SecurityError'?
    '请允许浏览器访问 VR 设备，再重试。若刚才关闭了授权提示，可重新点击。':
    '未能开启 VR。请检查 PICO 串流、SteamVR 头显状态和 OpenXR 运行时，然后重试。'
   draw()
  }
 }
})()
