// Adapt the native SteamVR matrices to the same Three.js cameras and hand
// events as the web edition. Only active inside our local desktop host.
window.pcvrNative=(()=>{
 const port=window.chrome?.webview
 if(!port||location.hash!=='#steamvr')return null
 const send=s=>port.postMessage(s)
 let curr=null,start=null,notice=''
 function transform(f,i){
  const m=new Float32Array(16);m[15]=1
  for(let a=0;a<3;a++)for(let b=0;b<4;b++)m[b*4+a]=f[i+4*a+b]
  return {matrix:m}
 }
 function eyeView(head,f,eye,z,fz){
  const i=eye==='left'?12:28,local=transform(f,i).matrix
  const eyeMat=new Float32Array(16)
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let n=0;n<4;n++)eyeMat[4*c+r]+=head[4*n+r]*local[4*c+n]
  const l=f[i+12],r=f[i+13],down=-f[i+15],up=-f[i+14]
  const projectionMatrix=new Float32Array([2/(r-l),0,0,0,0,2/(up-down),0,0,(r+l)/(r-l),(up+down)/(up-down),-(fz+z)/(fz-z),-1,0,0,-(2*fz*z)/(fz-z),0])
  return {eye,transform:{matrix:eyeMat},projectionMatrix}
 }
 class Layer{
  constructor(session,gl){
   session.gl=gl;this.framebuffer=null
   this.framebufferWidth=session.w;this.framebufferHeight=session.h
  }
  getViewport(v){const w=this.framebufferWidth/2;return {x:v.eye==='left'?0:w,y:0,width:w,height:this.framebufferHeight}}
 }
 function hand(side){
  const button=()=>({pressed:false,touched:false,value:0})
  return {handedness:side,targetRayMode:'tracked-pointer',targetRaySpace:{},gripSpace:{},profiles:['generic-trigger-squeeze-thumbstick'],gamepad:{buttons:[button(),button(),button(),button()],axes:[0,0,0,0]}}
 }
 class DesktopSession extends EventTarget{
  constructor(buf,{w,h}){
   super();this.w=w;this.h=h;this.buf=buf;this.f=new Float32Array(buf,0,128);this.pixels=new Uint8Array(buf,512,w*h*4)
   this.inputSources=[];this.hands=[hand('left'),hand('right')];this.environmentBlendMode='opaque';this.visibilityState='visible'
   this.renderState={depthNear:.012,depthFar:65};this.n=0;this.draw=null;this.done=false
   this.frame={session:this,getViewerPose:()=>this.view,getPose:space=>space.pose||null}
  }
  async requestReferenceSpace(type){return {type}}
  updateRenderState(opts){Object.assign(this.renderState,opts)}
  requestAnimationFrame(fn){this.draw=fn;return ++this.n}
  cancelAnimationFrame(n){if(this.n===n)this.draw=null}
  emit(name,details){this.dispatchEvent(Object.assign(new Event(name),details))}
  updateHand(src,i){
   const f=this.f,idx=this.inputSources.indexOf(src)
   if(!f[i]){
    if(idx>=0){this.inputSources.splice(idx,1);this.emit('inputsourceschange',{added:[],removed:[src]})}
    src.targetRaySpace.pose=src.gripSpace.pose=null
    for(const b of src.gamepad.buttons)b.pressed=false
    return
   }
   src.targetRaySpace.pose=src.gripSpace.pose={transform:transform(f,i+1)}
   if(idx<0){this.inputSources.push(src);this.emit('inputsourceschange',{added:[src],removed:[]})}
   const pad=src.gamepad
   pad.axes[2]=f[i+13];pad.axes[3]=f[i+14]
   for(let a=0;a<2;a++){
    const b=pad.buttons[a],was=b.pressed,k=a?'squeeze':'select'
    b.value=f[i+15+a];b.touched=b.value>.08;b.pressed=b.value>(was?.44:.66)
    if(b.pressed!==was)this.emit(k+(b.pressed?'start':'end'),{inputSource:src,frame:this.frame})
   }
  }
  render(){
   const draw=this.draw
   if(!draw||this.done){send('drop');return}
   this.draw=null
   const head=transform(this.f,0),{depthNear:n,depthFar:f}=this.renderState
   this.view={transform:head,views:[eyeView(head.matrix,this.f,'left',n,f),eyeView(head.matrix,this.f,'right',n,f)]}
   this.updateHand(this.hands[0],44);this.updateHand(this.hands[1],64)
   draw(performance.now(),this.frame)
   if(this.done)return
   const gl=this.gl
   if(gl.isContextLost())throw Error('图形设备已重置')
   if(gl.drawingBufferWidth!==this.w||gl.drawingBufferHeight!==this.h)throw Error('请退出 VR，选择较低画质重新进入')
   gl.readPixels(0,0,this.w,this.h,gl.RGBA,gl.UNSIGNED_BYTE,this.pixels)
   send('frame')
  }
  async end(){if(!this.done){this.done=true;send('exit')}}
 }
 port.addEventListener('sharedbufferreceived',e=>{
  const buf=e.getBuffer()
  if(!start){port.releaseBuffer(buf);return}
  curr=new DesktopSession(buf,e.additionalData);const req=start;start=null;req.resolve(curr)
 })
 port.addEventListener('message',({data})=>{
  if(data==='pose'){
   if(!curr){send('drop');return}
   try{curr.render()}catch(e){console.error(e);notice='双眼画面提交失败，请重试。'+String(e.message).slice(0,88);curr.end()}
  }else if(data.startsWith('exit:')){
   const code=Number(data.slice(5))
   if(code&&!notice)notice=(code===15?'请戴好头显，恢复追踪后重试。':code===14?'游戏画面载入超时，请关闭其他大型程序后重试。':'SteamVR 直连失败，请检查头显是否在线，再关闭其他 VR 游戏并重试。')+' 代码 '+code
   if(curr){const old=curr;curr=null;old.done=true;old.dispatchEvent(new Event('end'));port.releaseBuffer(old.buf)}
   if(start){const req=start;start=null;req.reject(Error(notice))}
  }
 })
 window.addEventListener('keydown',e=>{if(curr&&e.key==='Escape'){e.stopImmediatePropagation();curr.end()}},true)
 return {Layer,takeNotice(){const s=notice;notice='';return s},
  request(mode){return new Promise((resolve,reject)=>{if(curr||start){reject(Error('已启动'));return}notice='';start={resolve,reject};send(mode==='uhd'?'uhd':mode==='high'?'high':'start')})}}
})()
