"""User-runnable WebXR preview, restricted to loopback. Verify served bytes against archive."""
from pathlib import Path
import zipfile,os,subprocess,hashlib,urllib.request,re
here=Path(__file__).resolve().parent
root=here/'outputs'
out=root/'机器人手术护理实训-WebXR手柄版.zip'
files=root/'机器人手术护理实训_四线实操版'
preview=here/'qa'/'vr-test'
preview.mkdir(parents=True,exist_ok=True)
guide="""机器人手术护理实训  /  WebXR 手柄版

电脑连接头显
请先完整解压本包，在 Windows 上接好兼容 WebXR 的头显和手柄。打开「启动VR预览.cmd」。窗口会显示一个本机地址，并打开游戏。如果默认浏览器不支持 VR，可把这个地址粘贴到支持 WebXR 的浏览器。保持窗口开启，在游戏首页选择「进入 VR」。退出后关闭预览窗口即可。

独立一体机
本机地址只对这台电脑有效。如需用头显浏览器直接访问，请将另附网站部署包的内容部署到获授权的 HTTPS 站点，在头显中打开网页后选「进入 VR」。

怎么操作
左摇杆移动，右摇杆转向。手柄指向实物，按扳机拿取、点选或放置，按握键将手持物放回。空手时握键移动面板。
左摇杆行走，右摇杆转向。靠近并指向实物，按扳机模拟刷脸或刷卡。进门左转拿拖鞋，放到洁净侧，再单独存个人鞋、换鞋跨柜。去柜台领衣，打开任一更衣间，走到镜前换装。\n术前备物可在面板或推车上打开任务清单。走近货架拿取，靠近推车先读签再放入。调数量后需要重新读签。
器械识别时，扳机选器械，右摇杆转动器械，左摇杆上下缩放。面板上可切换工作端、全貌、杆身和驱动盒。先选名称，再点确认。也可握键放回，不计答题次数。
无菌保护套关先看视频。指向一条使用中的机械臂，按一次扳机套一条，也可以在面板点臂号。前列腺癌根治术套 4 条，肾部分切除术套 3 条。收拢后整组盖一次蓝色无菌布，确认后提交。
设备接线关按扳机拿线，用手柄指向插口再按扳机。持物手握键可放回。单极线接左上或右上均计分，同一根线只计一次。\n推车时左摇杆推行、右摇杆转向。到位后提交才结算。激光定位时一手按使能键，另一手按方向键或推摇杆。
按住扳机拖动戳卡零件至装配区，松开装入。\n考核需先更衣再选择角色、术式，跳过整关记零分，练习可选关重试。\n本地预览版未配置服务器，考核成绩暂存本机。正式考核请用同一自有服务网址。

本包为浏览器 WebXR 版本。请仅在授权的教学范围内分享和使用。
"""
tmp=here/'dev'/'vr_new.zip'
with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=4) as z:
 for name in ('手术护理实训.html','启动VR预览.cmd'):
  z.write(files/name,name)
 z.writestr('先读我.txt',guide.replace('\n','\r\n').encode('utf-8-sig'))
with zipfile.ZipFile(tmp) as z:
 assert z.testzip() is None
 z.extractall(preview)
f=preview/'手术护理实训.html'
digest=hashlib.sha256(f.read_bytes()).digest()
assert digest==hashlib.sha256((files/f.name).read_bytes()).digest()
proc=subprocess.Popen([os.environ['COMSPEC'],'/d','/c','启动VR预览.cmd'],cwd=preview,env={**os.environ,'WARD_TEST':'1'},stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,creationflags=subprocess.CREATE_NO_WINDOW)
try:
 raw=proc.stdout.readline()
 assert re.fullmatch(rb'http://127\.0\.0\.1:\d+/',raw.strip()),raw[:145]
 req=urllib.request.build_opener(urllib.request.ProxyHandler({}))
 with req.open(raw.strip().decode(),timeout=15) as r:
  assert r.status==200 and r.headers.get_content_type()=='text/html'
  check=hashlib.sha256()
  for buf in iter(lambda:r.read(2**18),b''):check.update(buf)
  assert check.digest()==digest
 assert proc.wait(timeout=10)==0
 print('VR localhost transport and package checks passed',len(guide),tmp.stat().st_size,flush=True)
finally:
 if proc.poll() is None:proc.terminate()
os.replace(tmp,out)

