# 卫戍协议战斗叠层计算器

《明日方舟》卫戍协议阵容与叠层计算器。支持干员筛选、站位和朝向调整、技能与装备配置，以及按盟约查看本轮叠层和来源。游戏数据沿用规程·序列Ⅰ的 12 月 2 日数据。

## 下载

从 [GitHub Releases](https://github.com/skaidd/garrison-calculator/releases) 下载 `garrison-calculator-v1.0.3-win-x64.exe`。适用于 Windows x64，需要 Microsoft Edge WebView2 Runtime。手动摆阵和叠层计算可以离线使用。

![计算器运行截图，展示主棋盘、干员库、本回合策略和盟约叠层](docs/计算器运行截图.png)

把干员摆到棋盘并选方向后，场上最多 9 人。可以为干员挑选带图的装备，并在盟约结算区设置调度中心等级。装备栏只提供可保留在装备槽中的装备。统计默认使用「全回合（含休整）」。

## 安装本地棋盘识别

棋盘识别由同级 `recognizer` 文件夹中的本地组件提供。准备 [高效雅雅 v1.3.15](https://github.com/LBEILC/StrongholdAssistant/releases/tag/v1.3.15) 的安装文件和 Windows x64 .NET 8 SDK，将源码解压，在源码目录运行以下命令。请把路径换成实际安装路径和 EXE 所在目录。

```powershell
.\构建识别组件.ps1 -YayaDirectory 'D:\Apps\StrongholdAssistant' -OutputDirectory 'D:\Apps\GarrisonCalculator'
```

重新打开计算器，在游戏休整期点「识别」。右键点击「识别」可选择 PC 客户端、MuMu 或导入完整截图。MuMu 使用本地 ADB。识别时无需启动高效雅雅，不读游戏内存，也不向游戏发送操作。朝向未知的干员可点击头像右下的十字号补选。时装和精锐状态的识别取决于画面与模板覆盖。

## 构建计算器

在 Windows x64 上从源码目录运行 `.\打包桌面版.ps1`。脚本校验 WebView2 SDK 后，在 `发布` 生成计算器 EXE。

- `源码/` 包含界面、交互、叠层引擎、模式资料和 Windows 桌面桥接。
- `识别组件/` 包含识别适配源码和第三方来源说明。
- `tests/round-browser.cjs` 验证回合结算和界面行为。

本项目是非官方工具。角色与游戏素材归其权利人所有。计算器页面页脚和识别组件来源说明列有具体出处。

装备图像来自高效雅雅 v1.3.15 随附的游戏素材，原始出处见[装备图像来源说明](ASSETS.md)。
