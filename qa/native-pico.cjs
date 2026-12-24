// Independent SteamVR packet test. No access to an actual headset or the user's browser.
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {open,snap}=require('./browser.cjs')
function simulate(){
 const port=new EventTarget()
 const on=(name,props)=>port.dispatchEvent(Object.assign(new Event(name),props))
 const run=window.probe={frames:0,samples:[],released:0}
 Object.defineProperty(window.chrome,'webview',{value:port})
 port.releaseBuffer=()=>{run.released++}
 const mat=(f,i,x,y,z)=>f.set([1,0,0,x,0,1,0,y,0,0,1,z],i)
 const fire=s=>on('message',{data:s})
 let w,h
 let f,img
 port.postMessage=s=>{
  if(s==='start'||s==='high'||s==='uhd'){
   ;[w,h]={start:[1792,960],high:[2304,1248],uhd:[3840,2160]}[s]
   run.mode=s;run.size=[w,h];run.start=performance.now()
   const b=new ArrayBuffer(w*h*4+512);f=new Float32Array(b,0,128);img=new Uint8Array(b,512)
   mat(f,0,0,1.6,0)
   for(const k of [0,1]){
    let a=12+16*k;mat(f,a,k?.032:-.032,0,0);f.set([-.94,.94,-1,1],a+12)
    a=44+20*k;f[a]=1;mat(f,a+1,k?.2:-.2,1.15,-.4)
   }
   setTimeout(()=>{on('sharedbufferreceived',{getBuffer:()=>b,additionalData:{w,h}});setTimeout(()=>fire('pose'),25)},5)
  }else if(s==='frame'){
   let delta=0,bright=0
   for(let y=2;y<h;y+=15)for(let x=2;x<w/2;x+=19){
    const i=(w*y+x)*4+1;delta+=img[i]!==img[i+2*w];bright+=img[i]>18
   }
   run.samples.push([delta,bright]);run.frames++
   run.time=performance.now()-run.start;run.canvas=[document.getElementById('world').width,document.getElementById('world').height]
   f[58]=run.frames%9<4?-.4:0;f[80]=run.frames%9===4?1:0;f[59]=run.frames%9===5?1:0
   if(run.frames%9) setTimeout(()=>fire('pose'),5)
  }else if(s==='exit')setTimeout(()=>fire('exit:0'),5)
  else if(s==='drop')setTimeout(()=>fire('pose'),15)
 }
 window.addEventListener('error',e=>run.error=e.message)
}
;(async()=>{
 const game=spawn(process.argv[2]||'qa/pcvr/Player.exe',['--test'],{stdio:['ignore','pipe','pipe'],windowsHide:true})
 let br
 try{
  const addr=String((await once(game.stdout,'data'))[0]).trim()
  const tab=await open(1380,860,addr+'#steamvr',async p=>{await p.addInitScript(simulate)})
  br=tab.br
  const {p,errors}=tab
  await p.waitForFunction(()=>window.pcvrNative&&window.pcvrPlayer&&!document.getElementById('pcvr-go').disabled)
  for(let step=1;step<=3;step++){
   const [key,mode,w,h]=[['low','start',1792,960],['high','high',2304,1248],['uhd','uhd',3840,2160]][step-1]
   await p.click('#pcvr-'+key)
   assert.ok((await p.locator('#pcvr-size').textContent()).includes(w+' × '+h))
   if(step===3){
    await p.locator('#pcvr-ev').fill('40')
    assert.equal(await p.locator('#pcvr-value').textContent(),'+0.40 EV')
    await p.locator('#pcvr-ev').fill('20')
    await snap(p,'pico-4k')
   }
   await p.click('#pcvr-go')
   await p.waitForFunction(n=>window.probe.frames>=n*9||window.probe.error,step,{timeout:45000})
   const result=await p.evaluate(()=>[probe,document.title])
   const [state,title]=result
   assert.equal(state.mode,mode);assert.deepEqual(state.size,[w,h]);assert.deepEqual(state.canvas,[w,h])
   assert.equal(state.error,undefined);assert.ok(title.includes('手柄 2'),title)
   assert.ok(state.samples.at(-1)[0]>15&&state.samples.at(-1)[1]>100)
   await p.keyboard.press('Escape')
   await p.waitForFunction(n=>window.probe.released===n&&!document.getElementById('pcvr').hidden,step)
   console.log('stereo session',step,state.canvas,Math.round(state.time)+'ms',state.frames,state.samples.at(-1),'exit OK')
  }
  assert.deepEqual(errors,[])
 }finally{if(br)await br.close();game.kill()}
})().catch(e=>{console.log(String(e).slice(0,380));process.exitCode=1})
