const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core'),{snap}=require('./browser.cjs')
const root=path.resolve(__dirname,'deployed'),prefix='/course/or/training/'
const fetched=[],blocked=[],errors=[]
const server=http.createServer((req,res)=>{
 const p=req.url.split('?')[0]
 if(!p.startsWith(prefix)){res.writeHead(404);res.end();return}
 const name=p.slice(prefix.length)||'index.html'
 if(!/^(index\.html|data\/[a-zA-Z0-9-]+\.bin|media\/[a-zA-Z0-9-]+\.mp4)$/.test(name)){res.writeHead(404);res.end();return}
 const file=path.join(root,name)
 if(!fs.existsSync(file)){errors.push(name);res.writeHead(404);res.end();return}
 const size=fs.statSync(file).size
 const type=name.endsWith('.html')?'text/html;charset=UTF-8':name.endsWith('.mp4')?'video/mp4':'application/octet-stream'
 const hdr={'Content-Type':type,'Cache-Control':'no-store','Accept-Ranges':'bytes'}
 let start=0,end=size-1,status=200
 const m=/bytes=(\d+)-(\d*)/.exec(req.headers.range||'')
 if(m){start=+m[1];if(m[2])end=Math.min(end,+m[2]);status=206;hdr['Content-Range']='bytes '+start+'-'+end+'/'+size}
 hdr['Content-Length']=end-start+1
 fetched.push([name,status,start,end])
 res.writeHead(status,hdr)
 const stream=fs.createReadStream(file,{start,end})
 res.on('close',()=>stream.destroy());stream.pipe(res)
})
;(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port+prefix
 const br=await chromium.launch({executablePath:process.env.BROWSER_PATH||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':undefined),headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking']})
 try{
 const p=await br.newPage({viewport:{width:1366,height:768}})
 await p.route('**/*',r=>{const u=r.request().url();if(/^https?:/.test(u)&&!u.startsWith(url)){blocked.push(u);return r.abort()}return r.continue()})
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,270));errors.push(m.text().slice(0,255))}})
 await p.goto(url,{timeout:75000})
 await p.waitForFunction(()=>document.querySelector('#load')?.hidden||document.querySelector('#load').textContent.includes('失败'),null,{timeout:95000})
 assert.equal(await p.locator('#load').isVisible(),false,await p.locator('#load').textContent())
 const go=async cmd=>p.locator('[data-do="'+cmd+'"]:visible').last().click({timeout:22000})
 assert(!fetched.some(r=>r[0].startsWith('media/')),'eager media download')
 console.log('Static loaded',fetched.length,'requests, videos not prefetched')
 await go('sound');await go('practice');await go('pickCase:0')
 const lengths=[]
 async function player(){
  await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
  lengths.push(await p.evaluate(()=>document.querySelector('video').duration))
  await go('media:forward')
  await p.waitForFunction(()=>document.querySelector('video').currentTime>=9)
  await go('media:finish')
 }
 await go('level:2');await player();for(let i=0;i<4;i++)await go('x:fit:'+i);await go('x:cover');await go('x:submit')
 await p.waitForSelector('.resultscore');assert.match(await p.locator('.resultscore').innerText(),/20/)
 await go('next');await go('pass');await go('lesson:2');await player()
 await go('menu:levels');await go('level:5');await go('lesson:1');await player()
 await go('menu:levels');await go('menu:cases');await go('pickCase:1');await go('level:7')
 await snap(p,'siteCable');await go('panel:skip');await go('skip');await go('x:grip')
 await go('menu:levels');await go('menu:scores')
 assert.equal(await p.locator('[data-do="export"]').count(),0)
 assert.match(await p.locator('#hud').innerText(),/练习成绩/)
 assert.equal(new Set(fetched.filter(r=>r[0].startsWith('media/')).map(r=>r[0])).size,3)
 assert(lengths[0]>92&&lengths[1]===64&&lengths[2]>167)
 assert.deepEqual(errors,[]);assert.deepEqual(blocked,[])
 console.log('PASS HTTP',lengths, 'no third-party calls, both cases, manual control, skip, movie seek and report verified')
 fs.writeFileSync('qa/hosting.json',JSON.stringify({lengths,fetched,blocked,errors},null,2))
 }finally{await br.close()}
})().catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1}).finally(()=>server.close())

