# 手术护理实训 · 协作说明

## 当前任务

以 Windows 0.11.0 为基线，先审查新增术式需要改动的地方。当前只做差异评估和测试设计。第三种术式的名称、步骤、评分及入路尚未确定，没有批准新增病例。请保留当前可玩的两套术式。收到项目负责人明确分工后再实施，相互独立的工作放在独立分支。

本轮已完成浅蓝细颗粒地面、影像台车后的金属柜与折叠包陈设、使用既有四臂手术车重新渲染的大厅背景。原模型、器械、机器人、接线和计分均未修改。不要覆盖这些改动。不要因旧截图、聊天记录或参考资料重新开启已取消的任务。

## 先交付什么

1. 给出一张模块对照表。按洗手护士 S01–S05 和巡回护士 C01–C04 分列，标明可直接沿用、需改题库、需新增动作、待院方确认。没有新资料的项目标待确认。列明每项涉及的脚本及测试。
2. 检查更衣后选术式与专项入口的绑定、入路限制、步骤顺序、备物多数量、成绩归属、换病例清空状态。识别遗漏模块误用旧题及无效动作的风险，给出复现步骤。若未实际运行，明确写静态检查。
3. 说明一项新术式、一个入路、两个岗位沿用已有动作的最小改动。把新体位、孔位/臂号变化、多入路、新模型、设备交互和真机联测单列。不要拟定临床答案、虚构验收数据或凭参考图改变既有操作。
4. 首次交付用中文写出发现、文件位置、建议改动、验证方式、需确认事项。请勿提前重构、改正式题库或发布安装包。

## 运行与文件位置

- 使用 Unity 2022.3.54f1，Windows 10/11 x64。先阅读 README.md、工程说明.txt、使用说明.txt 和 Notices。关闭 Unity 后，在工程根目录运行 PowerShell 脚本 `.\Restore-PicoSDK.ps1` 恢复固定版本依赖。原始 Blender 和 FBX 在单独工程包中。运行所需资源使用 Assets/Resources 中的 .bytes。
- 入口 Assets/Training.unity。运行时由 NursingLab 构建场景。菜单 Nursing Lab / Build Windows PC VR，默认生成 Build/PCVR/NursingVR.exe。电脑键鼠优先，另保留 PICO 4 Ultra 经电脑串流。没有独立 Android 版或联网后台开发任务。
- Assets/Scripts/CaseChoice.cs 中的术式枚举、选项卡、按键、岗位开放与任务映射均需检查。目前前列腺癌根治术支持两岗，右肾部分切除术经腹支持两岗，经腰仅开放洗手护士。巡回护士体位题考半侧卧位，左右暂不计分。平台车方向有独立规则。
- Assets/Resources/course.json 定义基础试题与模块。renal.json 按模块替换。新增病例须逐项列出沿用和替换，不可因漏配而混入前列腺病例内容。现有洗手护士各模块依次 20、20、20、30、10 分，巡回护士依次 30、20、20、30 分，两岗各自核到 100 分。
- Assets/Scripts/LabModules.cs 按动作类型分发。LabStock、StockLedger、LabDispatch 管理数量和交接。RenalStock、RenalPosition 管理体位用品和床旁步骤。AbdominalPorts、Installation、MountHardware 处理鞘卡和对接。PlatformPendant、RenalPlatform 管理定位。LabJournal 保存记录。CaseChecks、LabVerification、LabWalkChecks 负责自动化验证。
- C03 接线与光标沿用当前实现。曾反馈单极线参考图标在右上，当前程序判左上。此差异保留待另行确认。不要自行换孔、改动接线判定、改变接头或校准光标。不得重建模型、批量导出 .bytes，或替换封面。

## 获批开发后的验收

- 覆盖每个开放的岗位与入路、完整流程和专项、引导与考核。检查错选、漏取、多取、退回、重复点击、扣分、重试、暂停、切换病例和记录分别归属。避免考核模式出现答案提示。玩家仍需移动到实物旁完成交互。
- 对照基线复测原术式。用可写的 Windows 运行包副本分别运行以下命令，逐项提供退出码和日志关键行。测试参数一次只选一个。

```powershell
.\NursingVR.exe -desktop -casetest
.\NursingVR.exe -desktop -labtest -actions
.\NursingVR.exe -desktop -walktest
.\NursingVR.exe -desktop -walkthrough
.\NursingVR.exe -desktop -scene11 -screen-width 1920 -screen-height 1080 -screen-fullscreen 0
```

- 基线桌面病例检查为 6 次、1,022 个自动化操作，行走检查 235 项。参考基线日志判断退化。新加测试允许计数增加。桌面通过不能代替头显联测。未接设备时将 PICO 画面、手柄和性能标记为待验。
- 新任务所需输入由院方提供，包括岗位与入路、动作顺序、物品规格数量、扣分及重试规则、体位、鞘卡示意图与机械臂对应、脱敏照片或视频时间点。请在需求表中记录差异。

## 提交约定

从远端当前版本新开独立分支，建议使用 `claude/procedure-review`。同一文件只由一方编辑。如需修改公共入口，先列明范围，确认分工后再提交。通过 Pull Request 提交，等待项目负责人检查，不要直接推主分支、覆盖他人提交或强制推送。不要上传账号、密钥、真实患者信息、未脱敏资料、原始素材、构建产物、Unity 缓存或 SDK 安装包。设备和流程均为教学模拟。

