# VR Hospital · 手术护理实训

Windows 0.11.0 协作工程。请先看 [Claude 协作任务](CLAUDE.md)，按独立分支提交变更。新术式仍在确认范围，此版本保留原两种术式。课程、设备及考核内容均为仿真，未经院方验收。

## 启动护理实训

用 Unity 2022.3.54f1 和 Windows x86_64 构建支持打开此工程。首次打开前，请关闭 Unity，在工程根目录用 PowerShell 执行 `.\Restore-PicoSDK.ps1`，从官方仓库恢复已锁定版本的 PICO 依赖。使用本地归档的方法见脚本的 `-Archive` 参数。Unity 首次导入还需解析 Packages 中的依赖。

1. 打开 `Assets/Training.unity`。运行时生成训练环境。
2. 执行 `Nursing Lab / Build Windows PC VR`。构建脚本接受环境变量 `LAB_BUILD` 指定输出目录。
3. 双击 NursingVR.exe 进入键鼠版。串流需在已配置的主机上使用 `-pcvr`，头显与手柄另行联测。
4. 使用 `NursingVR.exe -desktop -casetest` 检查病例、操作与计分。使用 `-desktop -walktest` 检查移动交互，使用 `-desktop -scene11` 截取大厅、柜体、地面等画面。

## 编辑范围

仓库包含训练所用的脚本、场景、运行资源及工具。可编辑楼层副本可从 `Nursing Lab / Create editable floor copy` 生成。工程包另附可编辑模型和楼层副本。首次构建无需重新导出模型。启动方法及课程结构详见《使用说明》和《工程说明》。

当前 0.11.0 复用原有手术间与四臂手术车，更新大厅背景、地面材质及手术间储物柜陈设。两套术式及接线逻辑保持 0.10.0 的行为。仅用于游戏模拟，课程内容由带教方复核。
