// Desktop controls affect the render only. XR uses a dedicated stereo target.
const displayMode={ultra:false,ev:20,saving:false}
try{
 const storedEV=localStorage.getItem('nursing:display-ev')
 if(storedEV!=null&&Number.isFinite(+storedEV))displayMode.ev=clamp(+storedEV,-40,90)
}catch{}
function applyLightEV(n,save=false){
 displayMode.ev=clamp(+n,-40,90)
 renderer.toneMappingExposure=.971*Math.pow(2,displayMode.ev/100)
 invalidate(4)
 const vrLight=document.getElementById('pcvr-ev')
 if(vrLight){
  vrLight.value=displayMode.ev
  document.getElementById('pcvr-value').textContent=(displayMode.ev>0?'+':'')+(displayMode.ev/100).toFixed(2)+' EV'
 }
 if(save)try{localStorage.setItem('nursing:display-ev',String(displayMode.ev))}catch{}
}
applyLightEV(displayMode.ev)
if(window.pcvrPlayer)document.getElementById('pcvr-ev')?.addEventListener('input',e=>applyLightEV(e.target.value,true))
const picture=document.createElement('dialog')
picture.id='picture';picture.setAttribute('aria-labelledby','pictureTitle')
picture.innerHTML=`
 <div class="pictureHead"><strong id="pictureTitle">画面设置</strong><button type="button" id="pictureClose" aria-label="关闭画面设置">${ico('close')}</button></div>
 <label for="pictureEV">场景亮度 <output id="pictureReadout"></output></label>
 <input id="pictureEV" type="range" min="-40" max="90" step="5">
 <div class="pictureEnds"><span>较暗</span><button id="pictureReset" type="button">恢复推荐亮度</button><span>较亮</span></div>
 <div id="pictureWeb">
  <div class="pictureHead sub">网页渲染</div>
  <div class="pictureOptions" role="group" aria-label="网页渲染">
   <button type="button" id="pictureAuto">自动</button>
   <button type="button" id="picture8K">8K 超采样</button>
  </div>
  <p id="pictureTip"></p>
  <button type="button" id="pictureSave">${ico('view')} 保存 8K 原图 <kbd>F9</kbd></button>
  <small>7680 × 4320　·　PNG　·　不含操作面板</small>
 </div>`
document.body.append(picture)
const pictureEl=k=>picture.querySelector('#picture'+k)
function displayButton(){
 return isXR()?'':btn('display',ico('sun'),'minor','aria-label="画面设置" title="画面设置　F8"')
}
function resetPhotoControls(){
 const avail=!!webFilm?.supported8
 pictureEl('Web').hidden=!!window.pcvrPlayer
 pictureEl('EV').value=displayMode.ev
 pictureEl('Readout').textContent=(displayMode.ev>0?'+':'')+(displayMode.ev/100).toFixed(2)+' EV'
 pictureEl('Auto').setAttribute('aria-pressed',String(!displayMode.ultra))
 pictureEl('8K').setAttribute('aria-pressed',String(displayMode.ultra))
 pictureEl('8K').disabled=!avail||displayMode.saving
 pictureEl('Save').disabled=!avail||displayMode.saving
 pictureEl('Tip').textContent=!avail?'此设备不支持 8K 渲染。':displayMode.ultra?'正在以 7680 × 4320 渲染。若操作变慢，切回自动。':'自动适合日常操作，也可直接保存 8K 原图。'
}
function showDisplay(){
 if(isXR()||xrRequesting||videoOpen||window.pcvrPlayer?.active)return
 if(picture.open){picture.close();return}
 pressedKeys.clear();clearHint()
 resetPhotoControls();picture.showModal()
}
function leaveUltra(){
 if(picture.open)picture.close()
 if(displayMode.ultra){displayMode.ultra=false;webFilm?.release8();invalidate(4)}
}
pictureEl('Close').onclick=()=>picture.close()
pictureEl('EV').oninput=e=>{applyLightEV(e.target.value,true);resetPhotoControls()}
pictureEl('Reset').onclick=()=>{applyLightEV(20,true);resetPhotoControls()}
pictureEl('Auto').onclick=()=>{displayMode.ultra=false;webFilm?.release8();invalidate(4);resetPhotoControls()}
pictureEl('8K').onclick=()=>{
 if(!webFilm?.supported8||isXR()||window.pcvrPlayer)return
 displayMode.ultra=true;invalidate(4);resetPhotoControls()
}
picture.addEventListener('click',e=>{
 const r=picture.getBoundingClientRect()
 if(e.target===picture&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))picture.close()
})
// Reproject the scene into a clean 16:9 film gate. Restore the live projection
// and all LOD references immediately, before yielding to the event loop.
function readPhoto8(){
 const aspect=camera.aspect,projection=camera.projectionMatrix.clone(),inverse=camera.projectionMatrixInverse.clone(),fov=camera.fov
 const meshes=[]
 try{
  camera.aspect=16/9;adjustFov(viewFov)
  for(const o of distanceList){
   const pair=midCache.get(o.geometry)
   if(pair&&o.geometry!==pair.hi){meshes.push([o,o.geometry]);o.geometry=pair.hi}
  }
  scene.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;lightRoom()
  return webFilm.draw(true,true)
 }finally{
  camera.aspect=aspect;camera.fov=fov;camera.projectionMatrix.copy(projection);camera.projectionMatrixInverse.copy(inverse)
  for(const [o,g] of meshes)o.geometry=g
  if(!displayMode.ultra)webFilm.release8()
  renderer.shadowMap.needsUpdate=true;invalidate(4)
 }
}
async function saveScene8K(){
 if(isXR()||xrRequesting||videoOpen||displayMode.saving||window.pcvrPlayer)return
 if(!webFilm?.supported8){say('此设备不支持 8K 渲染',true);return}
 if(picture.open)picture.close()
 displayMode.saving=true
 const sheet=document.createElement('canvas')
 const title=stages[current]||'入区准备'
 try{
  say('正在渲染 8K 原图…')
  const {width8:w,height8:h}=webFilm
  const rgba=readPhoto8(),stride=w*4,row=new Uint8Array(stride)
  // WebGL's first row is the bottom row of the PNG.
  for(let y=0;y<h/2;y++){
   const a=y*stride,b=(h-1-y)*stride
   row.set(rgba.subarray(a,a+stride));rgba.copyWithin(a,b,b+stride);rgba.set(row,b)
  }
  sheet.width=w;sheet.height=h
  sheet.getContext('2d',{alpha:false,willReadFrequently:true}).putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer),w,h),0,0)
  const blob=await new Promise(resolve=>sheet.toBlob(resolve,'image/png'))
  if(!blob)throw Error('PNG encoding failed')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob);link.download=title+'-8K-'+Date.now()+'.png'
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  say('已生成 8K 原图　7680 × 4320')
 }catch(error){
  leaveUltra();say('8K 原图生成失败，请关闭其他大型程序重试',true);console.warn('8K capture',error)
 }finally{
  sheet.width=sheet.height=1;displayMode.saving=false;resetPhotoControls()
 }
}
pictureEl('Save').onclick=saveScene8K
window.addEventListener('keydown',e=>{
 if(isXR()||e.ctrlKey||e.metaKey||e.altKey||window.pcvrPlayer?.active)return
 if(e.key==='F8'||(e.key==='F9'&&!window.pcvrPlayer)){
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat){if(e.key==='F8')showDisplay();else saveScene8K()}
 }else if(picture.open){
  e.stopImmediatePropagation()
  if(e.key==='Escape'){e.preventDefault();picture.close()}
 }
},true)
