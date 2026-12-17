# VR Hospital · 手术护理实训

Windows 0.12.1 备物与光影集成分支。包含 claude/s01-prep 的 a17a69d 和 codex/materials-012 的 36b0319。新术式仍在确认范围，此版本保留原两种术式。课程、设备及考核内容均为仿真，未经院方验收。

## 启动护理实训

用 Unity 2022.3.54f1 和 Windows x86_64 构建支持打开此工程。首次打开前，请关闭 Unity，在工程根目录用 PowerShell 执行 `.\Restore-PicoSDK.ps1`，从官方仓库恢复已锁定版本的 PICO 依赖。使用本地归档的方法见脚本的 `-Archive` 参数。Unity 首次导入还需解析 Packages 中的依赖。

1. 打开 `Assets/Training.unity`。运行时生成训练环境。
2. 执行 `Nursing Lab / Build Windows PC VR`。构建脚本接受环境变量 `LAB_BUILD` 指定输出目录。
3. 双击 NursingVR.exe 进入键鼠版。串流需在已配置的主机上使用 `-pcvr`，头显与手柄另行联测。
4. 使用 `NursingVR.exe -desktop -casetest` 检查病例、操作与计分。使用 `-desktop -walktest` 检查移动交互，使用 `-desktop -scene11` 截取大厅、柜体、地面等画面。

## 编辑范围

仓库包含训练所用的脚本、场景、运行资源及工具。可编辑楼层副本可从 `Nursing Lab / Create editable floor copy` 生成。工程包另附可编辑模型和楼层副本。首次构建无需重新导出模型。启动方法及课程结构详见《使用说明》和《工程说明》。

当前 0.12.1 更新备物车、无菌包、包装膜、器械与手术间的材质和光照，校正固定柜内陈设的落点。桌面引导的 S01 每批按一次空格取物，拿到后再按一次送到推车。清点和封车需分别确认。保留手动操作、两套术式、接线与评分。用 -desktop -guidetest -guideall 检查三个病例的逐批取送与封车。仅用于游戏模拟，课程内容由带教方复核。

按 F2 切换桌面精细光影。可用 -desktop -stockroom 进入备物间，用 -desktop -scene11 在 LabChecks 中生成固定机位实机图。新机位以 12- 开头。照明数据随工程提供。仅在调整 stock9 货架或推车布局后才需要核对 RoomEnvironment12.SeatShelfProps 并用 Python 和 NumPy 执行 python Tools/StockLight12.py。
