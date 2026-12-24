"""Build offline Three.js / WebXR training room. Dev HTML shares unchanged external asset scripts."""
from pathlib import Path
from base64 import b64encode
import gzip, json, sys, re, shutil, subprocess, hashlib
d=Path(__file__).resolve().parent
dev=d/'dev'
src=d/'src'
out=d/'outputs'/'机器人手术护理实训_四线实操版'
out.mkdir(parents=True,exist_ok=True)
def txt(p):return p.read_text('utf-8-sig')
def js(s):return json.dumps(s,ensure_ascii=False,separators=(',',':'))
def b64(data):return b64encode(data).decode()
def write(p,t):p.write_text(t,'utf8')
def compact(data):return b64(gzip.compress(data,compresslevel=5,mtime=0))
def main():
 release='release' in sys.argv
 pack=dev/'graphics.js'
 if not pack.exists():raise FileNotFoundError('Missing dev/graphics.js')
 if release and not all((dev/f'video{i}.mp4').is_file() for i in range(3)):
  raise SystemExit('Release requires authorized local videos. See README.md')
 blocks=[pack]
 art=dev/'hospital.js'
 modelPaths=sorted((dev/'models').glob('*.glb'))
 artPaths=[p for p in sorted((d/'art').glob('*.*')) if p.suffix.lower() in ('.jpg','.jpeg','.png','.webp') and p.stem not in ['map050','map041','map040']]
 if not art.exists() or 'refresh' in sys.argv or any(p.stat().st_mtime>art.stat().st_mtime for p in modelPaths+artPaths):
  models={p.stem:compact(p.read_bytes()) for p in modelPaths if p.stem not in ['X11','X16','X33','C13','P06','X09','X10','D09']}
  textures={p.stem:'data:image/'+('jpeg' if p.suffix.lower() in ('.jpg','.jpeg') else p.suffix[1:])+';base64,'+b64(p.read_bytes()) for p in artPaths}
  write(art,'window.localModels='+js(models)+';\nwindow.localSurfaces='+js(textures)+';\n')
 blocks.append(art)
 write(dev/'intake.js','window.intakeRooms="'+b64((d/'art'/'intake.rooms').read_bytes())+'";')
 blocks.append(dev/'intake.js')
 if (dev/'indices.json').exists():
  write(dev/'detail.js','window.detailIndices='+txt(dev/'indices.json')+';')
  blocks.append(dev/'detail.js')
 voices=dev/'speech.js'
 if voices.is_file():blocks.append(voices)
 script='\n'.join(txt(src/(key+'.js')) for key in ('shelves','engine','spatial','crew','platform','ward','instruments','openings','videoCart','models','state','supply','video','identify','film','assembly','cooperate','positioning','circulate','drive','movement','results','entry','gameui','interaction','xr','detail','grip','cinema','display','launch') if (src/(key+'.js')).exists())
 if release:
  script=script.split('if(qaMode)window.qa=')[0].replace("const qaMode=location.hash==='#qa'","const qaMode=false")
 runtime=txt(src/'runtime.html').replace("const lib=asset", "const bank=window.packed; const lib=asset")
 body=runtime+'\nconst course='+js(json.loads(txt(src/'course.json')))+';\n'+script+'\n'+txt(src/'foot.html')
 body=re.sub(r"""['"]__bin(\d+)__['"]""",r'bank[\1]',body)
 assert '__bin' not in body
 page=txt(src/'head.html')+'\n<style>\n'+txt(src/'gameui.css')+'\n'+txt(src/'entry.css')+'\n'+txt(src/'display.css')+'\n</style>\n'
 target=out/'手术护理实训.html' if release else dev/'index.html'
 body=body.replace('正在准备三维实训室…','正在载入三维手术中心…')
 script=body[body.rfind('<script>')+8:body.rfind('</script>')]
 write(dev/'combined.js',script)
 subprocess.run(['node','--check',str(dev/'combined.js')],check=True)
 video=''
 for j in range(3):
  mp=dev/f'video{j}.mp4'
  if release: video+=f'<script id="clip{j}" type="application/x-avc">'+b64(mp.read_bytes())+'</script>'
  else:
   v=dev/f'video{j}.js'
   if not mp.exists():
    write(v,'window.movieBank['+str(j)+']="";')
   else:write(v,f'window.movieBank[{j}]="'+b64(mp.read_bytes())+'";')
 data=''.join(('<script>'+txt(b)+'</script>') if release else f'<script src="{b.name}"></script>' for b in blocks)
 body=body.replace('<script>/*',video+'<script>window.movieBank=[];</script>'+data+'<script>/*',1)
 write(target,page+body)
 if release:shutil.copyfile(d/'tools'/'启动VR预览.cmd',out/'启动VR预览.cmd')
 print('Built',target,target.stat().st_size)
if __name__=='__main__':main()
