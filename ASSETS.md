# 素材来源、归属与分发范围

本项目是《明日方舟》卫戍协议的非官方玩家工具。游戏角色、图像、图标和游戏数据归上海鹰角网络科技有限公司（Hypergryph）及相应权利人所有。文中列出的 Wiki、数据仓库和工具是参考资料或素材流转来源，不代表权利人已授权本项目，也不代表这些素材随代码一同开源。

本表以 Windows 发行版 `v1.0.3` 和主分支现有资源为核对基础。装备图像的直接来源见逐图清单。除另有说明外，路径相对于本仓库。部署时，`recognizer/` 指与计算器 EXE 同级的可选识别组件。出处记录用于追溯素材，许可状态依各项来源说明。

## 1. 计算器界面与文档图像

| 本项目路径 | 内容与用途 | 来源与核对情况 |
| --- | --- | --- |
| `docs/计算器运行截图.png` | README 使用的 2559 × 1494 PNG，展示主棋盘、干员库、本回合策略与盟约结算 | 项目作者提供的运行截图；截图中的游戏图像仍归相应权利人所有。该文件用于文档，不嵌入计算器。 |
| `源码/应用图标.ico` | Windows 应用图标，内含 16 × 16 至 256 × 256 共 9 种尺寸 | 由提交 [`94fc763`](https://github.com/skaidd/garrison-calculator/commit/94fc763d712b87435783556d5a9715b7fc9aac93) 配置为应用图标；原始图稿、作者及许可未在公开仓库中记载。 |
| `源码/assets/garrison/*` | 139 张以干员 ID 命名的 PNG/WebP，供干员库、主棋盘及干员配置显示 | 使用游戏角色图像。引用关系见 [`源码/data.js`](源码/data.js) 的 `avatar`；`profileSource` 中的 PRTS 角色页是档案参考，不能据此认定每张头像的直接下载来源。逐图出处及转换流程待补。 |
| `源码/assets/*-avatar.*`、`源码/assets/铁皮.png` | 另置的 6 张角色头像和 1 张铁皮图像，由干员名录按需引用 | 包括 `archetto-avatar.png`、`blaze-avatar.webp`、`dusk-avatar.webp`、`logos-avatar.webp`、`shu-avatar.webp`、`taraxacum-avatar.webp` 和 `铁皮.png`。原图 URL 和制作记录未在公开仓库中找到。 |
| `源码/assets/strategies/icon_*.*` | 61 张策略图标（60 张 WebP、1 张 PNG），供策略选择和详情显示 | 引用见 [`源码/strategy-data.js`](源码/strategy-data.js) 的 `avatar`。具体图源和转换流程待补；不把其他项目中名字相近的图标认作本仓库的直接来源。 |
| `源码/assets/equipment/*.webp` | 70 张装备图，按装备中文名命名 | 图像归《明日方舟》及相应权利人所有。仓库图像直接取自 [PRTS Wiki《卫戍协议·规程》装备数据库][prts-equipment]所链接的单件装备原始 PNG，按原尺寸无损转换为 WebP。每张图的文件页、原图下载地址和原始文件哈希见[装备图像来源清单](docs/装备图像来源.md)。 |
| `源码/卫戍协议_盟约_*.png` | 26 张以盟约中文名命名的图标，用于筛选和结算展示 | 游戏图像；可按文件名对应 [`源码/alliances.js`](源码/alliances.js) 中的盟约。项目页脚提供 [PRTS 规程资料][prts-mode]等参考，逐图出处及裁剪记录待补。 |
| `源码/规划器.css` | 界面使用 Segoe UI、Microsoft YaHei 和系统无衬线回退字体 | 引用本机字体；公开仓库未随应用打包字体文件。 |

[单文件构建脚本](生成单文件.ps1)将干员头像、策略图标、盟约图标和装备图像内嵌到 HTML；[桌面打包脚本](打包桌面版.ps1)再将 HTML 和应用图标嵌入 EXE。内嵌不改变这些素材的权利归属。

## 2. 玩法数据与规则参考

计算器的数据以**卫戍协议·规程·序列Ⅰ**为范围。部分表格的文件头标注规程资料版本 `1.0.1`，对应 2026 年 12 月 2 日更新；这与计算器自身发行版本 `v1.0.3` 不是同一个版本号。游戏更新参见[鹰角官方公告][game-announcement]，规则有差异时以实际游戏为准。

| 本项目路径 | 内容与用途 | 可追溯来源 |
| --- | --- | --- |
| [`源码/data.js`](源码/data.js) | 干员名录、等阶、盟约归属、普通/精锐特质、头像引用 | 源文件中的 `modeSource` 指向[可露希尔 Wiki · 卫戍协议·规程][closure-mode]，有记录的 `profileSource` 指向对应 PRTS 角色页。 |
| [`源码/alliances.js`](源码/alliances.js) | 26 项盟约资料，包含激活档位、描述及相关属性 | 文件头标注规程·序列Ⅰ；页脚列有 [PRTS 规程资料][prts-mode]和[盟约与阵容研究][wakingseasons]供对照。逐字段来源未单列。 |
| [`源码/strategy-data.js`](源码/strategy-data.js) | 61 条策略资料，包含触发者、效果文字和图标引用 | 文件头标注规程资料版本；可用 [PRTS][prts-mode]、[可露希尔 Wiki][closure-mode]及[盟约与阵容研究][wakingseasons]核对。逐条导入记录未在公开仓库中单列。 |
| [`源码/equipment-data.js`](源码/equipment-data.js) | 装备效果、配置价、合成及转职关系；与装备图像分开维护 | 源文件注明，装备效果与配置价来自项目所用的《规程》数据，转职对应关系参考[可露希尔 Wiki][closure-mode]的装备表。原始数据快照未随仓库发布。 |
| [`源码/战场数据.js`](源码/战场数据.js) | 干员攻击范围、技能名称、被动标记和模式配置，用于站位展示及结算 | 计算器页脚列有 [ArknightsGameData][game-data] 作为地图和干员数据参考；本文件未标注各字段的原始路径、提交或生成记录。 |
| [`源码/特质规则.js`](源码/特质规则.js)、[`源码/叠层结算.js`](源码/叠层结算.js) | 特质触发、盟约 ID 对照、叠层计算和结果展示 | `特质规则.js` 明示源数据为 [sganggs/Stronghold-Protocol][protocol] 的版本表；该项目是非官方实现，不是游戏服务器源码。结算以本仓库当前实现为准。 |

[game-announcement]: https://ak.hypergryph.com/news/6239
[prts-mode]: https://prts.wiki/w/卫戍协议·规程
[prts-equipment]: https://prts.wiki/w/卫戍协议·规程/PRTS盟约记录/装备数据库
[closure-mode]: https://closure.wiki/zh-cn/stronghold-protocol/3
[wakingseasons]: https://wakingseasons.github.io/garrison-tool/
[game-data]: https://github.com/Kengxxiao/ArknightsGameData
[protocol]: https://github.com/sganggs/Stronghold-Protocol
