// Shared physical lighting for mono, WebXR and the native stereo compositor.
// Local bounce and satin vinyl lobe live in material space, so each eye gets
// its own reflection. Leave unlit UI, filmed teaching material and screens alone.
const theatreSpace={value:V()},gradedMaterials=new WeakSet()
// Moving floor occluders, in metres. Long, soft falloff represents light
// blocked from multiple ceiling bays and a short lobe grounds the casters.
const casterPosition=V(),occluders={value:Array.from({length:8},()=>new T.Vector4())}
function floorLighting(mode){
 const out=occluders.value
 let i=0
 function base(o,w,d){
  if(!o||!o.visible||!o.parent?.visible)return
  const p=o.getWorldPosition(casterPosition)
  out[i++].set(p.x,p.z,w,d)
 }
 if(mode===2){
  out[i++].set(bedCenter.x,bedCenter.z,.54,.97)
  base(underRobot,.59,.59)
  base(vt,.43,.47);base(bedCart,.58,.37);base(sterileAssist,.47,.34)
  base(coverTable,.64,.45);base(surgeon,.29,.27);base(assistant,.29,.27)
 }else if(mode===1){
  base(stock?.cart,.69,.36);base(table,.59,.97);base(instructor,.29,.28)
  out[i++].set(0,-3.3,2.78,.43)
 }else if(mode===0){
  out[i++].set(0,-1.92,2.47,.53)
 }
 for(;i<out.length;i++)out[i].set(48,48,1,1)
}
const theatreShader=`
{
 vec3 P = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
 vec3 N = (vec4(normal,0.) * viewMatrix).xyz;
 vec2 centre = (uTheatre.z==0. && abs(P.x)>3.67) ? vec2(sign(P.x)*7.34,-2.987) : vec2(0.);
 vec2 d = abs(P.xz-centre);
 float h = P.y;
 bool surgery = uTheatre.z>1.5;
 bool admission = uTheatre.z<.5;
 if(uTheatre.z>-.5) {
  vec2 wallDist = max(vec2(0.), uTheatre.xy-d);
  float edge = min(wallDist.x,wallDist.y);
  float wall = 1.-smoothstep(.07,.42,edge);
  // Ceiling bounce fades down the walls. The falloff follows the actual
  // diffuser bays, with additional occlusion in floor and ceiling coves.
  float lift = smoothstep(.07,2.82,h);
  float lane = wallDist.y<wallDist.x ? d.x : d.y;
  float cove = smoothstep(0.,.53,h)*smoothstep(.0,.39,3.2-h);
  float bay = .5+.5*cos((lane-1.71)*2.7558);
  float wash = wall*(1.-abs(N.y))*lift;
  float roomAO = 1.-.205*wall*(1.-cove)-.17*wall*(1.-smoothstep(.0,.71,max(wallDist.x,wallDist.y)));
  float pool = 1./(1.+dot(d,d)*(surgery?.18:.105));
  float bounceLight = (.77+.23*pool+.085*lift)*roomAO;
  reflectedLight.indirectDiffuse *= vec3(.87,.962,1.065)*bounceLight;
  reflectedLight.directDiffuse *= (.66+.34*pool)*roomAO;
  reflectedLight.indirectDiffuse += diffuseColor.rgb*(1.-metalnessFactor)*(
    wash*(.008+.289*bay*bay)*vec3(.84,.94,1.05)+
    .045*lift*max(-N.y,0.)*vec3(.71,.87,1.));
  // Local rim on the upward facing bed and linen from the second lamp.
  if(surgery) {
   vec3 toLamp = vec3(-1.393,2.38,.63)-P;
   float lightDist = max(.01,dot(toLamp,toLamp));
   float beam = max(dot(toLamp*inversesqrt(lightDist),vec3(-.683,.67,.288)),0.);
   beam*=beam; beam*=beam; beam*=beam;
   float incidence = max(0.,dot(N,toLamp)*inversesqrt(lightDist));
   reflectedLight.directDiffuse += diffuseColor.rgb*(1.-metalnessFactor)*vec3(.63,.857,1.)*incidence*beam*2.55/(1.+lightDist);
  }
  // Recessed wall surfaces and the outer floor are illuminated by the
  // surrounding indirect light. Preserve the task plane around the trolley.
  float outer = (1.-pool)*(surgery?.27:.19);
  float base = 1. - outer - wall*(.035+.09*(1.-lift));
  float sensitivity=mix(1.,base,clamp(.82+abs(N.y)*.18,0.,1.));
  reflectedLight.directDiffuse*=sensitivity;
  reflectedLight.indirectDiffuse*=sensitivity;
  reflectedLight.indirectSpecular*=mix(1.,sensitivity,.55);
  // Light the visual cart and posture cabinet with two under-ceiling washes.
  // A separate broad key along the identification table makes the small tips legible.
  vec2 station=vec2(0.);
  float accent=0.;
  if(surgery){
   station=(P.xz-vec2(-2.19,2.38))*vec2(1.38,1.24);
   accent=.29*exp2(-dot(station,station));
   station=(P.xz-vec2(-3.03,-4.45))*vec2(.686,1.17);
   accent+=.40*exp2(-dot(station,station));
  }else if(!admission){
   station=(P.xz-vec2(1.71,.79))*vec2(1.64,1.25);
   accent=.31*exp2(-dot(station,station));
   station=(P.xz-vec2(0.,-3.19))*vec2(.35,1.38);
   accent+=.33*exp2(-dot(station,station));
  }else{
   station=centre.x==0. ? (P.xz-vec2(1.,-2.37))*vec2(.74,1.16) : (d-vec2(2.81,0.))*vec2(1.,.77);
   accent=.28*exp2(-dot(station,station));
  }
  float sheen=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
  // Cloth at grazing angles catches a broad, desaturated fibre highlight.
  reflectedLight.indirectSpecular+=smoothstep(.73,.94,roughnessFactor)*(1.-metalnessFactor)*
    sheen*vec3(.047,.065,.071)*smoothstep(.3,.9,h)*pool;
  float vertical = smoothstep(.095,.99,h)*(1.-smoothstep(1.98,2.88,h));
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-metalnessFactor)*vec3(.94,1.,1.06)*accent*vertical*(.68+.32*N.y);
  if(h<.022 && N.y>.85) {
   // Intersect the reflected eye ray with the light grid, then broaden
   // each fixture by distance. Nothing is painted into the floor texture.
   vec3 ray = reflect(P-cameraPosition,vec3(0.,1.,0.));
   vec2 hit = abs(P.xz-centre + ray.xz*(3.148-h)/max(.09,ray.y));
   vec2 cell = max(abs(hit-vec2(1.71,1.643))-vec2(.35,.26),0.);
   float blur2=dot(cell,cell);
   cell = max(abs(hit-vec2(2.849,.548))-vec2(.35,.26),0.);
   blur2=min(blur2,dot(cell,cell));
   if(surgery) {
    cell = max(abs(hit-vec2(3.99,2.738))-vec2(.35,.26),0.);
    blur2=min(blur2,dot(cell,cell));
    cell = max(abs(hit-vec2(1.71,3.832))-vec2(.35,.26),0.);
    blur2=min(blur2,dot(cell,cell));
   }
   float grazing=1.-clamp(normalize(ray).y,0.,1.);
   float bloom=.70*exp2(-blur2*3.5)+.69*exp2(-blur2*.46);
   float periphery = smoothstep(.0,.82,edge);
   float ground=1.;
   for(int i=0;i<8;i++){
    vec4 item=uBases[i];
    vec2 delta=(P.xz-item.xy)/item.zw;
    float r2=dot(delta,delta);
    ground *= (1.-.43*exp2(-1.18*r2)-.23*exp2(-.27*r2));
   }
   float slab=(.74+.17*pool)*ground;
   reflectedLight.directDiffuse *= slab;
   reflectedLight.indirectDiffuse *= mix(.48,1.,periphery)*slab;
   reflectedLight.directSpecular *= .54;
   reflectedLight.indirectSpecular += vec3(.75,.929,1.)*(.052+.36*grazing*grazing)*bloom*(.5+periphery*.5)*ground;
  }
 }
}`
function finishMaterial(m){
 if(!m?.isMeshStandardMaterial||gradedMaterials.has(m))return
 gradedMaterials.add(m)
 const compile=m.onBeforeCompile,id=m.customProgramCacheKey()
 m.onBeforeCompile=function(shader,gl){
  compile.call(this,shader,gl)
  shader.uniforms.uTheatre=theatreSpace;shader.uniforms.uBases=occluders
  shader.fragmentShader='uniform vec3 uTheatre;uniform vec4 uBases[8];\n'+shader.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+theatreShader)
 }
 m.customProgramCacheKey=()=>id+'-room-v1'
 m.needsUpdate=true
}
const procedureLight=add(scene,new T.SpotLight(0xfff8ed,0,5,1.03,.91,2))
scene.add(procedureLight.target)
procedureLight.name='LGT_Key_OperatingLamp'
bounce.name='LGT_Fill_CeilingBounce'
key.name='LGT_Key_DiffuserBay'
fill.name='LGT_Rim_Steel'
key.color.setHex(0xfff7ed)
fill.color.setHex(0xbcdeff)
key.shadow.radius=5.25
key.shadow.bias=-.00012
key.shadow.normalBias=.00165
key.shadow.intensity=.82
scene.add(fill.target)
// Small lens diffusion drawn at the physical lamp when HDR post is off.
// The halo occludes with the lamp and furniture in both eyes.
const lampHalos=[]
{
 const surface=tex(128,128,c=>{
  const r=c.createRadialGradient(64,64,7,64,64,64)
  r.addColorStop(0,'#dcf5ffba');r.addColorStop(.36,'#ccedff70')
  r.addColorStop(.65,'#c7eaff24');r.addColorStop(1,'#bddfff00')
  c.fillStyle=r;c.fillRect(0,0,128,128)
 })
 const softGlow=new T.MeshBasicMaterial({map:surface,transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 const disk=new T.PlaneGeometry(1.36,1.36)
 const mounts=[]
 suite.traverse(o=>{if(o.name==='手术无影灯')mounts.push(o)})
 for(const mount of mounts){
  const glow=add(mount,new T.Mesh(disk,softGlow),0,-.057,0)
  glow.name='LGT_Glow_SurgicalDiffuser'
  glow.rotation.x=PI*.5;glow.visible=false;lampHalos.push(glow)
 }
}
const lightState={section:'',lastUpdate:0,wasMoving:false,stage:null}
function lightRoom(){
 for(const lamp of lampHalos)lamp.visible=isXR()||!webFilm
 const mode=bg.visible?-1:changingRoom.visible?0:supplyRoom.visible?1:2
 floorLighting(mode)
 const section=mode+'|'+current
 const changed=section!==lightState.section||S!==lightState.stage
 if(changed){
  lightState.section=section;lightState.stage=S
  scene.traverse(o=>{
   if(!o.material)return
   if(Array.isArray(o.material))o.material.forEach(finishMaterial)
   else finishMaterial(o.material)
  })
  const or=mode===2,stock=mode===1,detail=mode===-1,front=mode===0
  theatreSpace.value.set(or?orSpace.x:stock?3.58:4.18,or?orSpace.z:stock?3.66:3.1,mode)
  scene.environmentIntensity=detail?.63:or?.42:.47
  bounce.intensity=detail?.75:or?.49:.56
  key.intensity=detail?1.85:or?1.22:1.33
  fill.intensity=detail?.49:or?.58:.48
  fill.position.set(-2.9,2.1,-4.73);fill.target.position.set(0,1,0)
  key.position.set(2.16,6.54,front?3.2:2.02)
  key.target.position.set(0,.22,front?.72:-.56)
  const s=or?6.52:front?11.28:4.65
  Object.assign(key.shadow.camera,{left:-s,right:s,top:s*.93,bottom:-s*.93,far:17})
  key.shadow.camera.updateProjectionMatrix()
  procedureLight.intensity=or?5.5:stock?3.94:front?4.00:0
  procedureLight.color.setHex(or?0xfff9f4:0xfff5e4)
  procedureLight.position.set(or?1.29:.44,or?2.37:2.94,or?.63:stock?-.18:.62)
  procedureLight.target.position.set(-.03,or?.94:1.1,or?.27:stock?-1.16:-1.21)
  renderer.shadowMap.needsUpdate=true
 }
 // Amortise rig and equipment shadow updates over frames, then commit
 // one exact final map at rest. Never re-render a map for each eye.
 const t=performance.now(),moving=!!(motion||personnel.some(p=>p.walk)||(!screen&&S&&pushing()))
 if((moving&&t-lightState.lastUpdate>(isXR()?140:90))||(!moving&&lightState.wasMoving))renderer.shadowMap.needsUpdate=true
 if(renderer.shadowMap.needsUpdate)lightState.lastUpdate=t
 lightState.wasMoving=moving
}
function renderHospital(){
 lightRoom()
 if(!webFilm||isXR()||renderer.getRenderTarget()||(bg.visible&&!displayMode.ultra)) renderer.render(scene,camera)
 else webFilm.draw(displayMode.ultra)
}

// Desktop path only. Linear HDR -> optical scatter and depth aware contact
// shading -> ACES and display transfer once. DOM text remains pixel-sharp.
function createWebFilm(){
 if(window.pcvrPlayer||!renderer.extensions.has('EXT_color_buffer_float'))return null
 const gl=renderer.getContext()
 const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)
 const msaa=samples?.includes(2)?2:samples?.includes(4)?4:0
 const image=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,samples:msaa,depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)})
 const blurRT=()=>new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false})
 const pre=blurRT(),soft=blurRT()
 const plane=new T.BufferGeometry()
 plane.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const pass=new T.Scene(),tri=new T.Mesh(plane,null)
 tri.frustumCulled=false;pass.add(tri)
 const screenPass=(uniforms,fragmentShader,toneMapped=false)=>new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,toneMapped,
  vertexShader:'varying vec2 vUv; void main(){vUv=.5+.5*position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 vUv;\n'+fragmentShader
 })
 const pix={value:new T.Vector2()},stride={value:new T.Vector2()},lens={value:new T.Vector4()}
 const frame={value:image.texture},floorPlane={value:new T.Vector4()}
 const extract=screenPass({frame,pix},`
  uniform sampler2D frame;
  uniform vec2 pix;
  vec3 highlight(vec2 d) {
   vec3 c=texture2D(frame,vUv+d*pix).rgb;
   return min(c,vec3(6.))*smoothstep(.75,1.7,dot(c,vec3(.21,.72,.07)));
  }
  void main(){ gl_FragColor=vec4(.25*(highlight(vec2(-1.,1.))+highlight(vec2(1.))+highlight(vec2(-1.))+highlight(vec2(1.,-1.))),1.); }
 `)
 const scatter=screenPass({source:{value:pre.texture},stride},`
  uniform sampler2D source;
  uniform vec2 stride;
  vec3 pair(float r){return texture2D(source,vUv+r*stride).rgb+texture2D(source,vUv-r*stride).rgb;}
  void main(){gl_FragColor=vec4(texture2D(source,vUv).rgb*.196+pair(1.38)*.298+pair(3.27)*.092+pair(5.12)*.012,1.);}
 `)
 const composeShader=`
  uniform sampler2D frame,depthTex,veil;
  uniform vec2 pix;
  uniform vec4 lens,floorPlane;
  vec3 atEye(vec2 s){
   float z=texture2D(depthTex,s).x;
   return vec3((s-.5)*lens.xy,-1.)*(lens.z/(lens.w-z));
  }
  float contact(vec3 eye){
   vec3 a=atEye(vUv+vec2(pix.x,0.))-eye,b=eye-atEye(vUv-vec2(pix.x,0.));
   vec3 c=atEye(vUv+vec2(0.,pix.y))-eye,d=eye-atEye(vUv-vec2(0.,pix.y));
   vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d);
   n*=inversesqrt(max(1e-19,dot(n,n)));
   float radius=min(.48,.035-.078*eye.z);
   float size=min(.094,radius/(-eye.z*lens.y));
   float occ=0.;
   // Small fixed interleave keeps the filter stable on paused teaching views.
   float phi=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec2 axis=vec2(cos(phi),sin(phi));
   for(int i=0;i<14;i++){
    float f=(float(i)+.65)/14.;
    vec2 off=axis*(1.55*pix.y+size*f*f)*vec2(lens.y/lens.x,1.);
    vec3 diff=atEye(vUv+off)-eye;
    float dd=dot(diff,diff);
    float oblique=(dot(diff,n)-.003*radius)*inversesqrt(.00000001+dd);
    occ+=max(0.,oblique-.125)*max(0.,1.-dd/(radius*radius));
    axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
   }
   return max(.52,1.-occ*(2.10/14.));
  }
  // Short reflected rays only for floor pixels. Fade near the view border,
  // disocclusions and high grazing angles, keeping the ceiling lobe underneath.
  vec3 satin(vec3 eye,vec3 color){
   vec3 dir=reflect(normalize(eye),floorPlane.xyz);
   if(dir.z>-.075)return color;
   float range=1.36/max(.32,dot(dir,floorPlane.xyz));
   for(int i=1;i<=16;i++){
    float k=float(i)*.0625;
    vec3 q=eye+dir*(range*k*k);
    vec2 s=.5-q.xy/(q.z*lens.xy);
    float boundary=min(min(s.x,1.-s.x),min(s.y,1.-s.y));
    if(boundary<.001)break;
    vec3 obj=atEye(s);
    float delta=obj.z-q.z;
    if(delta<.0)continue;
    if(delta>.24+.16*k)break;
    float falloff=smoothstep(.0,.07,boundary)*(1.-smoothstep(.25,1.,k));
    float strength=falloff*(.07+.24*pow(1.-abs(dot(dir,floorPlane.xyz)),2.));
    vec2 b=vec2(.0035+.011*k)*vec2(lens.y/lens.x,1.);
    vec3 c=texture2D(frame,s).rgb*.26;
    c+=.185*(texture2D(frame,s+b*vec2(.9,.27)).rgb+texture2D(frame,s+b*vec2(-.26,.91)).rgb+
             texture2D(frame,s-b*vec2(.9,.27)).rgb+texture2D(frame,s-b*vec2(-.26,.91)).rgb);
    return mix(color,min(c,vec3(.59)),strength);
   }
   return color;
  }
  void main(){
   vec3 color=texture2D(frame,vUv).rgb;
   vec3 eye=atEye(vUv);
   float ao=contact(eye);
   if(abs(dot(eye,floorPlane.xyz)+floorPlane.w)<.004)color=satin(eye,color);
   color*=mix(vec3(ao),vec3(1.),smoothstep(.65,1.65,dot(color,vec3(.21,.72,.07))));
   vec2 uv=vUv-.5;
   color*=1.-.205*dot(uv,uv);
   color+=texture2D(veil,vUv).rgb*.145;
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }
 `
 const compose=screenPass({frame,depthTex:{value:image.depthTexture},veil:{value:pre.texture},pix,lens,floorPlane},composeShader,true)
 function blit(out,material){
  renderer.setRenderTarget(out);tri.material=material;renderer.render(pass,ortho)
 }
 // The high-resolution buffer has its own depth attachment. At 8K one
 // sample per pixel replaces MSAA. Resolve the full sensor image before
 // downsampling to the monitor so saved frames keep all 33,177,600 pixels.
 const width8=7680,height8=4320
 const supported8=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0])>=width8 &&
  gl.getParameter(gl.MAX_VIEWPORT_DIMS)[1]>=height8
 const master=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const highPass=screenPass({...compose.uniforms,toneMappingExposure:{value:1}},
  '#include <tonemapping_pars_fragment>\n'+composeShader.replace(
   '#include <tonemapping_fragment>\n   #include <colorspace_fragment>',
   'gl_FragColor=sRGBTransferOETF(vec4(ACESFilmicToneMapping(color),1.));'))
 const preview=screenPass({master:{value:master.texture},footprint:{value:new T.Vector2()}},`
  uniform sampler2D master;
  uniform vec2 footprint;
  void main(){
   vec2 a=footprint*.25,b=vec2(a.x,-a.y);
   gl_FragColor=.25*(texture2D(master,vUv+a)+texture2D(master,vUv-a)+
                      texture2D(master,vUv+b)+texture2D(master,vUv-b));
  }
 `)
 function release8(){
  if(master.width===1)return
  master.setSize(1,1);image.setSize(2,2);image.samples=msaa
  pre.setSize(2,2);soft.setSize(2,2)
 }
 function draw(ultra=false,photo=false){
  ultra=ultra&&supported8
  if(!ultra)release8()
  const ratio=Math.min(1,Math.sqrt(3900000/(view.width*view.height)))
  const W=ultra?width8:Math.round(view.width*ratio),H=ultra?height8:Math.round(view.height*ratio)
  if(!W||!H)return
  if(image.width!==W||image.height!==H){
   image.samples=ultra?0:msaa
   image.setSize(W,H);pix.value.set(1/W,1/H)
   const a=Math.ceil(W/4),b=Math.ceil(H/4)
   soft.setSize(a,b);pre.setSize(a,b)
  }
  const {near,far,projectionMatrix:{elements:e}}=camera
  lens.value.set(2/e[0],2/e[5],near*far/(far-near),far/(far-near))
  camera.updateWorldMatrix(true,false)
  const m=camera.matrixWorld.elements
  floorPlane.value.set(m[1],m[5],m[9],m[13])
  const reset=renderer.info.autoReset
  renderer.info.reset();renderer.info.autoReset=false
  try{
   renderer.setRenderTarget(image);renderer.render(scene,camera)
   blit(pre,extract)
   const dt=Math.max(1.,H/740)
   stride.value.set(dt/pre.width,0);scatter.uniforms.source.value=pre.texture;blit(soft,scatter)
   stride.value.set(0,dt/pre.height);scatter.uniforms.source.value=soft.texture;blit(pre,scatter)
   if(!ultra){blit(null,compose);return}
   master.setSize(width8,height8)
   highPass.uniforms.toneMappingExposure.value=renderer.toneMappingExposure
   blit(master,highPass)
   if(photo){
    const rgba=new Uint8Array(width8*height8*4)
    renderer.readRenderTargetPixels(master,0,0,width8,height8,rgba)
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('8K framebuffer unavailable')
    return rgba
   }
   preview.uniforms.footprint.value.set(1/view.width,1/view.height)
   blit(null,preview)
  }finally{renderer.setRenderTarget(null);renderer.info.autoReset=reset}
 }
 return {draw,msaa,supported8,release8,width8,height8}
}
const webFilm=createWebFilm()
