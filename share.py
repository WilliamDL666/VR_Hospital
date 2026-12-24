"""Pack an offline browser build. Includes no exam documents, asset sources or local paths."""
from pathlib import Path
import base64,zipfile,hashlib,re,shutil,json,sys,os
here=Path(__file__).resolve().parent
out=here/'outputs'
base=out/'机器人手术护理实训_四线实操版'/'手术护理实训.html'
name='机器人手术护理实训'
package=out/(name+'-网页版.zip')
page=name+'.html'
root=here/'qa'/'extract.web'
tmp=here/'dev'/'share_new.zip'
data=base.read_bytes()
def change(old,new):
 global data
 a=old.encode()
 assert a in data,old
 data=data.replace(a,new.encode())
start=data.index(b'<script id="clip2"')
start=data.index(b'>',start)+1
end=data.index(b'</script>',start)
data=data[:start]+base64.b64encode((here/'dev'/'demo_web.mp4').read_bytes())+data[end:]
change('mediaRange=id===2?[96,160]:[0,Infinity]','mediaRange=[0,Infinity]')
change('<title>机器人手术护理实训</title>','<title>机器人手术护理实训 · 网页版</title><meta name="referrer" content="no-referrer"><link rel="icon" href="data:,">')
assert all(w.encode() not in data for w in ('wx'+'id_', 'C:/Users/', ':/Codex/', ':/ZUOPINJI/','if(qaMode)window.qa=',"window.qa={"))
assert data.count(b'<script id="clip')==3 and not re.search(b'<script [^>]*src=',data)
guide="""机器人手术护理实训  /  网页版

打开游戏
请将压缩包完整解压到电脑，用较新的 Microsoft Edge 或 Google Chrome 打开「机器人手术护理实训.html」。
游戏已内置三维模型和视频。无需安装游戏客户端，打开文件即可开始。首次加载请稍等。
请勿在微信或网盘预览窗口中直接运行。建议全屏，使用鼠标和键盘。

画面设置
按 F8 或点顶部的太阳图标调亮度。自动档可直接用 F9 保存 7680 × 4320 的 PNG 场景原图，不含界面和视频。8K 超采样会显著增加显卡负载，若操作变慢按 F8 切回自动。进入 VR 时会自动释放 8K 画面缓存。

进入实训
用 WASD 行走，拖动鼠标或按方向键转向。走近后点实物或对准按 E。也可以点底部的“点击走近”，到达后还要自己操作。行走中用 WASD 接管，或按 Esc 停下。
在大门左侧模拟刷卡或右侧模拟刷脸。穿过门后向左转，在入口墙边拿拖鞋。把拖鞋放到矮柜的绿色标识处，将个人鞋存入空格，再对准绿色标识换鞋跨柜。
到发放台拿一套消毒衣，打开左侧或右侧的更衣间，走到检查镜前换装。更衣后先选岗位，再选术式进入考核。自由练习入口支持任选关卡。
洗手护士共五关，巡回护士共四关。两种术式分别记录，四条路线各 100 分。

移动与操作
按住鼠标拖动转头，滚轮缩放，WASD 行走。也可以长按画面左下方方向键。
R 在原地转向目标，C 俯身或站起，E 操作指向的实物。F1 查看提示，Esc 在考试中查看帮助，练习中返回选关。
按 L 或点击推车上的任务清单查看全部应备物品和差额。核对物品只看车上已放物品。拿取后保持原视角，按 R 可原地转向。走近货柜，鼠标指向实物按 E 拿取，按 F 放回。用加减键调数量。走到推车左侧按 E 读签，再按 E 放入。改数量后重新读签。已入车的物品可在核对窗口退回。
器械识别时，点击器械或旁边的局部放大图，也可以指向后按 E。拖动旋转，滚轮缩放。空格开合，电钩用空格换角度。F 放回，按 1–8 选名称，回车确认。
体位用品不用读签。装车后核对清单，走到车把旁握住车把，按 WASD 手动推车，Q / E 转向。到位后点击提交。
无菌保护套关先看视频。每条使用中的机械臂点一次，也可按对应数字键。前列腺癌根治术套 4 条，肾部分切除术套 3 条。收拢后按 E 盖一整块蓝布，再按 E 提交。
接线关点托盘实物或右侧列表取线，手持插头时点击插口或对准按 E。按 F 可放回。底部视图由你切换。单极线接左上或右上均计分，同一根线只计一次。平台车推到位并提交，再操作手控器。激光定位时按住 Q，同时用方向键移动十字光标，也可按住 Q 再点击实物图的方向键。
组装时按住零件拖入戳卡装配区。选臂后点腹部已放置的戳卡。鼠标指向器械可观察放大的尖端。\n考核只按顺序进行，整关跳过记 0 分。自由练习可选关和重试。

保留成绩
本单文件版未配置服务器。考核成绩按关卡暂存在本机当前浏览器，练习不上传。正式考核请使用部署了自有服务的同一网址。浏览器不会在不同网址或设备间自动搬移待传记录。
若画面无法载入，请在电脑浏览器中启用图形加速并重启浏览器。

本游戏供授权的护理实训与教学演示使用。请在授权范围内传递文件。
"""
tmp.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=4) as archive:
 archive.writestr(page,data)
 archive.writestr('先读我.txt',guide.replace('\n','\r\n').encode('utf-8-sig'))
with zipfile.ZipFile(tmp) as archive:
 assert archive.testzip() is None
 archive.extractall(root)
assert hashlib.sha256((root/page).read_bytes()).digest()==hashlib.sha256(data).digest()
copy=out/(name+'-网页版.html')
copytemp=here/'dev'/'single_new.html'
copytemp.write_bytes(data)
os.replace(copytemp,copy)
os.replace(tmp,package)
print(package,package.stat().st_size,'bytes')
print(name,len(data),'uncompressed bytes',hashlib.sha256(data).hexdigest()[:12])

