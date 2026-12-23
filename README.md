# 机器人手术护理实训 · WebXR

**[Claude 本轮任务书](CLAUDE.md)**　·　[桌面输入](src/grip.js)　·　[手柄输入](src/xr.js)　·　[关卡调度](src/launch.js)

独立的 Three.js / WebXR 协作分支。请在这个版本上优化，不与旧 Unity 主干直接合并。两种术式各含洗手护士 5 关、巡回护士 4 关。

## R34 · PICO 电脑串流

在 Windows x64 上运行 `手术护理实训-PICO串流版.exe`，用 PICO 互联连接电脑并从头显启动 SteamVR，再在电脑窗口点「进入 VR」。启动器优先使用 Edge 的 WebXR，传入 `--chrome` 可改用 Chrome。默认使用流畅档。操作和连接排查见[使用说明](pcvr/开始前请读.txt)。

本地备齐模型和三段授权教学视频后，依次执行 `python build.py release`、`python share.py`、`python site.py`、`python pcvr/build.py`。启动器将网站包嵌入单个 Windows 程序，只在本机回环地址提供游戏。未配置成绩服务时，记录保存在当前浏览器中。

用 `node qa/pcvr.cjs` 验证生成的程序、视频、授权重试及模拟双眼会话。用 `node qa/xr.cjs` 和 `node qa/xr-hands.cjs` 复核手柄交互。真机串流与帧率须连接头显另测。

## R34 · 工作人员入口

入口改为单扇医用平移门。走近左侧刷卡器或右侧模拟刷脸设备，点击设备或瞄准按 E。门板整体向右滑入墙内，玩家留在原地。门开后用 W 前进，左转拿拖鞋。两侧更衣间的位置与交互保持原样。

![入口单扇平移门，带透明观察窗、弧形拉手和防撞板](docs/r34/entrance.jpg)

运行 `node qa/door.cjs` 可复测观察窗、门板轨迹、两侧门禁、视点和通行范围。

## R33 · 手动入区与设备接线

- 用 WASD 行走，鼠标拖动或方向键转向。靠近后点实物或瞄准按 E。入口左侧刷卡、右侧模拟刷脸，不采集人脸信息。进门左转取拖鞋，先放到矮柜的洁净侧，再存个人鞋。换鞋跨柜后领取消毒衣，打开任一侧更衣间，走到检查镜前换装，再选岗位和术式。
- “点击走近”只走到当前目标旁边，WASD 可随时接管。物品拿取、存放和开门不触发移动。VR 用左摇杆移动、右摇杆转向、扳机操作。
- 设备接线从托盘或右侧列表取线，保持当前视角，在手持状态点击插口或瞄准按 E，按 F 或持物手握键放回。点击底部标签可切换视图。
- 按 L 或点推车清单查看全部任务与差额。核对物品只列已入车物品。拿取、读签与放下时保留视角，按 R 主动转向，按 F 放回。
- 巡回护士的体位柜沿用无菌室钢柜。收臂和重播保留床体。单极线左上、右上都能正确接入，各路只计一次。
- 平台车定位采用侧上方视角，显示戳卡和切口边缘。可按住 Q 配合方向键，或在车尾手控器实拍图上同时按住使能与方向。
- [R33 实机图和复测步骤](docs/R33.md) · [R32 上一版](docs/R32.md)

## 12 月 23 日前版修订

从 `claude/webxr-scene-interaction` 的 `988e36b` 继续开发。更衣后先选角色、再选术式。考试顺序进行，跳过整关计零分，练习可选关重试。术前备物保留读签，右下角核对车上已放物品。组装时拖动零件到装配区。机械臂对接的目标是已在腹部的戳卡。鼠标或手柄指向待装器械即可看工作端特写。

[自有成绩服务的部署与查询](service/README.md)　·　[本次实机记录](docs/12-23验收.md)

自有成绩服务同时提供网页与同源接口。纯静态站和单文件版只暂存，不跨浏览器、设备或域名同步。考核每关生成一条记录，服务端按场次汇总。没有学号绑定，自由练习不会上传。

## 第一次运行

安装 Python 3.10+ 和 Node.js 18+，从仓库根目录运行。Windows 可将 python 换成 py，其他环境可用 python3。

~~~sh
git switch codex/webxr-docking-r31
python build.py
python -m http.server 8765 --bind 127.0.0.1 --directory dev
~~~

在支持 WebGL 的浏览器打开 [本机游戏](http://127.0.0.1:8765/)。可直接双击 dev/index.html 试玩。头显需通过支持 WebXR 的浏览器在本机或授权的 HTTPS 环境中使用。开发预览只在追加 #qa 的情况下提供自动化测试入口。

修改 src 后重新运行 python build.py 并刷新页面。改模型或贴图后运行 python build.py refresh。dev/graphics.js 存放已有打包网格和运行库，dev/indices.json 存放远景索引，dev/models 是已用 GLB，art 包含材质与关卡参考图。不同关卡的模块共享同一个脚本作用域。不要提交自动生成文件。

## 教学视频与正式构建

公开分支不包含原始教学视频。缺少素材时示范页提示未附原片，仍可点击「开始实操」验证后续互动。不得以此代替正式视频验收。授权人员可把下列文件放到本地 dev，之后重新构建。它们默认被 Git 忽略。

| 文件 | 内容 |
|---|---|
| video0.mp4 | 机械臂无菌套安装 |
| video1.mp4 | 前列腺体位摆放 |
| video2.mp4 | 前列腺术中配合原片，关卡取 96 至 160 秒 |
| demo_web.mp4 | 同一原片的 64 秒节选，供离线与部署版使用 |

有授权媒体后，在项目根按顺序执行以下命令。输出目录为 outputs。

~~~sh
python build.py release
python share.py
python site.py
python service/pack.py
python vr.py
~~~

最后一条只用于 Windows 的本机 VR 预览打包与回环测试。公开分支不含私人视频、原始考核 Word 或个人路径。正式文件仅供授权范围内分发。

## 回归验证

先运行 python build.py，再运行 npm install 和 npm test。默认使用 Windows Edge。其他平台设置 BROWSER_PATH 为 Chrome 或 Chromium 的可执行文件绝对路径，或运行 npx playwright-core install chromium。测试结果在 qa，截图在 qa/captures。WebXR 测试模拟左右手射线，无法代替真机验证。有本地视频且完成相应构建后再测 node qa/release.cjs、node qa/share.cjs 、node qa/deployment.cjs 和 node qa/sync.cjs。后者使用独立临时库测试断线、重传、回执和成绩查询。

[上一版验收记录与对比图](docs/验收记录.md)

[八件器械](docs/table-playing.jpg) · [剪刀工作端](docs/tool-8.jpg) · [读签拿放](docs/read-glove.jpg) · [逐臂套膜](docs/s1.jpg) · [模拟手柄面板](docs/xr-tools.jpg)
