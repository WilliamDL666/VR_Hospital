"""Build a static hosting variant, compatible with a subdirectory. No upload is performed."""
import gzip, hashlib, json, os, re, zipfile
from pathlib import Path
root=Path(__file__).resolve().parent
src=root/'dev'
out=root/'outputs'
web=out/'机器人手术护理实训-网页版.html'
dest=root/'qa'/'deployed'
dest.mkdir(parents=True, exist_ok=True)
content=web.read_bytes()
a=content.index(b'<script id="clip0"')
b=content.index(b'<script>/*',a)
content=(content[:a]+content[b:]).decode('utf-8')
blobs={}
def pack(key,data):
 enc=gzip.compress(data,5,mtime=0)
 files=[]
 for i in range(0,len(enc),10_000_000):
  item=enc[i:i+10_000_000]
  tag=hashlib.sha256(item).hexdigest()[:12]
  name='data/'+key+'-'+tag+'.bin'
  blobs[name]=item
  files.append(name)
 return files
parts={}
for file in ['graphics','hospital','intake','detail']:
 lines=(src/(file+'.js')).read_bytes().splitlines()
 for line in lines:
  if not line.strip():continue
  name,v=line.split(b'=',1)
  k=name.decode().replace('window.','')
  assert k in ['packed','localModels','localSurfaces','intakeRooms','detailIndices']
  parts[k]=pack(k,v.rstrip(b';'))
assert len(parts)==5
media=[]
for i,key in enumerate(['video0','video1','demo_web']):
 data=(src/(key+'.mp4')).read_bytes()
 f='media/demo-'+hashlib.sha256(data).hexdigest()[:12]+'.mp4'
 media.append(f);blobs[f]=data
js="""
const courseMedia=MEDIA_URLS
const dataMap=ASSET_PARTS
const loadNode=document.getElementById('load')
if(location.protocol==='file:')throw Error('网站部署包需要通过 HTTP 或 HTTPS 访问。离线游玩请打开单文件网页版。')
const entries=Object.entries(dataMap),count=Object.values(dataMap).flat().length
let completed=0
loadNode.textContent='正在下载三维实训室…'
await Promise.all(entries.map(async ([key,files])=>{
 const blocks=[]
 for(const url of files){
  const res=await fetch(url,{credentials:'same-origin'})
  if(!res.ok)throw Error('未能加载游戏资源 '+res.status+' '+url)
  const bytes=await res.arrayBuffer()
  completed++
  loadNode.textContent='正在载入三维实训室　'+Math.floor(100*completed/count)+'%'
  blocks.push(bytes)
 }
 const data=new Blob(blocks).stream().pipeThrough(new DecompressionStream('gzip'))
 window[key]=await new Response(data).json()
}))
loadNode.textContent='正在准备手术间…'
""".replace('ASSET_PARTS',json.dumps(parts)).replace('MEDIA_URLS',json.dumps(media))
hook='(async()=>{try{'
assert content.count(hook)==1
content=content.replace(hook,hook+js)
begin=content.index(' function mount(){',content.index('function openVideo('))
end=content.index('function drawVideo()',begin)
content=content[:begin]+""" v.src=courseMedia[id]
}
"""+content[end:]
content=content.replace('<meta name="referrer"','<meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer"')
content=content.replace("未能启动。请用开启图形加速的 Edge 或 Chrome 打开。 ","载入失败，请确认资源已完整上传并开启浏览器图形加速。 ")
assert 'window.movieBank' not in content and 'window.qa={' not in content
blobs['index.html']=content.encode('utf8')
for file,data in blobs.items():
 target=dest/file
 target.parent.mkdir(exist_ok=True,parents=True)
 target.write_bytes(data)
draft=src/'webhost_new.zip'
with zipfile.ZipFile(draft,'w') as z:
 for file,stream in blobs.items():z.writestr(file,stream,compress_type=zipfile.ZIP_DEFLATED if file.endswith('.html') else zipfile.ZIP_STORED)
with zipfile.ZipFile(draft) as z:assert z.testzip() is None
os.replace(draft,out/'机器人手术护理实训-网站部署包.zip')
print('static root',dest,'page',len(blobs['index.html']),'resources',len(blobs),'start',sum(len(x) for k,x in blobs.items() if not k.startswith('media/')),'total',sum(map(len,blobs.values())))

