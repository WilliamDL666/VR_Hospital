const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const dir=path.resolve(__dirname,'..'),shots=path.resolve(__dirname,'captures'),release=path.resolve(dir,'outputs/机器人手术护理实训_四线实操版/手术护理实训.html')
fs.mkdirSync(shots,{recursive:true})
async function open(w=1440,h=810,pack=process.argv.includes('--release'),hooks){
 const br=await chromium.launch({executablePath:process.env.BROWSER_PATH||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':undefined),headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--autoplay-policy=no-user-gesture-required','--no-first-run','--disable-background-networking','--disable-features=msEdgeSignin,msEdgeAccountState']})
 const p=await br.newPage({viewport:{width:w,height:h},acceptDownloads:true}),errors=[]
 p.setDefaultTimeout(22000)
 p.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message.slice(0,400),e.stack?.slice(-380))})
 p.on('console',m=>{let msg=m.text();if(m.type()==='error'){console.log('ERR',msg.slice(0,470),m.location()?.lineNumber);errors.push(msg.slice(0,350))}if(m.type()==='warning'&&!msg.includes('GPU stall')&& !msg.includes('performance caveat'))console.log('WARN',msg.slice(0,200))})
 if(hooks)await hooks(p)
 let file=typeof pack==='string'?pack:pack?release:path.join(dir,'dev','index.html')
 try{await p.goto(file.startsWith('http://127.0.0.1:')?file:pathToFileURL(file).href+(pack?'':'#qa'),{timeout:120000})
 await p.waitForFunction(()=>document.getElementById('load')?.hidden||document.getElementById('load')?.textContent.includes('未能启动'),null,{timeout:135000})
 if(!await p.evaluate(()=>document.getElementById('load').hidden))throw Error(await p.locator('#load').innerText())
 }catch(e){await br.close();throw e}
 return {br,p,errors}
}
async function snap(p,key,ms=50){if(ms>0)await p.waitForTimeout(ms);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));return await p.screenshot({path:path.join(shots,key+'.jpg'),type:'jpeg',quality:92})}
module.exports={open,snap,shots,dir,release}
if(require.main===module)(async()=>{
 const {br,p,errors}=await open()
 try{
 console.log('ready',await p.evaluate(()=>qa.profile?.()))
 await snap(p,'launch')
 if(process.argv.includes('gallery')){for(let [caseId,n] of [[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[0,8],[1,0],[1,5],[1,8]]){
 let m=await p.evaluate(([op,n])=>{if(qa.op()!==op)qa.choose(op);qa.enter(n);return qa.profile()},[caseId,n]);console.log(n,m);await snap(p,'station'+caseId+n,340)}}
 console.log('errors',errors.length)
 }finally{await br.close()}
})().catch(e=>{console.log('QA ERROR',e.message.slice(0,480));process.exit(1)})

