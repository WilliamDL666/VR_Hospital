# 机器人手术护理实训 · WebXR

**[Claude 本轮任务书](CLAUDE.md)**　·　[桌面输入](src/grip.js)　·　[手柄输入](src/xr.js)　·　[关卡调度](src/launch.js)

独立的 Three.js / WebXR 协作分支。请在这个版本上优化，不与旧 Unity 主干直接合并。两种术式各含洗手护士 5 关、巡回护士 4 关。

## 第一次运行

安装 Python 3.10+ 和 Node.js 18+，从仓库根目录运行。Windows 可将 python 换成 py，其他环境可用 python3。

~~~sh
git switch -c claude/webxr-scene-interaction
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
python vr.py
~~~

最后一条只用于 Windows 的本机 VR 预览打包与回环测试。公开分支不含私人视频、原始考核 Word 或个人路径。正式文件仅供授权范围内分发。

## 回归验证

先运行 python build.py，再运行 npm install 和 npm test。默认使用 Windows Edge。其他平台设置 BROWSER_PATH 为 Chrome 或 Chromium 的可执行文件绝对路径，或运行 npx playwright-core install chromium。测试结果在 qa，截图在 qa/captures。WebXR 测试模拟左右手射线，无法代替真机验证。有本地视频且完成相应构建后再测 node qa/release.cjs、node qa/share.cjs 和 node qa/deployment.cjs。

[本轮验收记录与对比图](docs/验收记录.md)

[八件器械](docs/table-playing.jpg) · [剪刀工作端](docs/tool-8.jpg) · [读签拿放](docs/read-glove.jpg) · [逐臂套膜](docs/s1.jpg) · [模拟手柄面板](docs/xr-tools.jpg)
