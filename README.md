# 明日方舟卫戍协议叠层计算器 | Garrison Calculator

《明日方舟》卫戍协议的 Windows 阵容规划与叠层计算工具。可摆放干员、调整朝向、配置技能和装备，并按盟约查看本回合的新增层数及来源。游戏数据沿用规程·序列Ⅰ的 12 月 2 日资料。

## 下载

在 [**v1.0.4 发布页**](https://github.com/skaidd/garrison-calculator/releases/tag/v1.0.4) 选择 Windows x64 版本。

- **完整安装版 · 151 MiB**。双击安装，支持识别干员、自动摆阵和转向。仅电脑缺少 WebView2 时需要联网补装。 [下载完整安装版](https://github.com/skaidd/garrison-calculator/releases/download/v1.0.4/GarrisonCalculator-v1.0.4-Setup.exe)
- **纯计算器版 · 10 MiB**。双击运行，适合手动摆阵、查看攻击范围和计算叠层，需要电脑已有 WebView2。 [下载纯计算器版](https://github.com/skaidd/garrison-calculator/releases/download/v1.0.4/GarrisonCalculator-v1.0.4-Calculator-Only.exe)

## 一键摆阵和自动朝向

1. 安装完成后，从开始菜单打开计算器。
2. 在游戏休整期点击「识别」。计算器会自动摆位，确认朝右或朝上的干员会直接应用方向。
3. 点头像右下角校对朝向。显示 `←↓` 时可选左或下，显示 `✥` 时可选四向。确认后会更新攻击范围和相关叠层。

在右上角「设置」里可选择自动、PC、MuMu，或导入完整截图并校对阵容。MuMu 识别使用本地 ADB。

## 设置与更新

主窗口右上角的「设置」提供检查更新。代理留空时使用 Windows 系统代理，也可以填写本地 HTTP 代理地址。点击「检查更新」后，发现新版会自动下载、验证并安装，再启动新版。v1.0.3 用户需要先手动下载一次新版。

## 阵容和结算

棋盘最多部署 9 名干员。选中干员可查看攻击范围、调整精锐、技能和装备。盟约结算默认统计全回合，可切换为仅战斗中，并支持设置调度中心等级。

感谢高效雅雅作者授权使用其识别代码。

本项目为非官方工具。角色及游戏素材归各自权利人所有，详见[素材来源说明](ASSETS.md)。
