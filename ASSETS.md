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

## 3. 可选的本地识别组件

[识别构建脚本](构建识别组件.ps1)按构建说明从 v1.3.15 依赖目录复制必要的库、数据与声明，输出至同级 `recognizer/`。以下是构建会使用的资源，**不是单独下载的 v1.0.3 EXE 内置的素材**。导入截图、PC 窗口抓帧或 MuMu ADB 得到的玩家画面是运行输入，不列为本项目发行素材。

| 构建后路径 | 内容与用途 | 来源与分发说明 |
| --- | --- | --- |
| `recognizer/ASPAssistant.Core.dll` | 截图处理、棋盘与界面识别核心；由本项目的识别程序调用 | 来自 [LBEILC/StrongholdAssistant v1.3.15][upstream]（`254a030`）。不运行上游助手的 UI 或本地 API。代码归属与许可见[识别组件来源声明](识别组件/NOTICE-独立识别.md)及下方许可文件。 |
| `recognizer/data/operators.json`、`equipment.json`、`covenant_ids.json` | 识别使用的干员、装备与盟约字典，与界面 JS 数据分开 | 由构建脚本从 v1.3.15 依赖目录复制；上游追溯至 PRTS、SPDatabase 及活动数据，详见[上游素材说明][upstream-assets]。 |
| `recognizer/data/garrison_maps.json`、`garrison_board_refs.json` | 可部署地形、棋盘投影和地图色彩参照 | 沿用 v1.3.15 的识别数据；上游说明列出卫戍协议关卡文件、上游项目和游戏截图等来源。 |
| `recognizer/data/field/`、`covenant_bar_digits.json` | 干员等阶角标和盟约顶栏数字字形。界面皮肤适配用来读盘，不是把三套游戏皮肤作为计算器主题发行 | v1.3.15 随附模板，涉及游戏图像、资源提取与录屏裁片，详见[上游素材说明][upstream-assets]。 |
| `recognizer/data/prototypes.json`、`summons.json` | 默认替代外观与召唤物目录 | v1.3.15 随附数据；上游由国服活动表与角色表整理。 |
| `recognizer/data/sprite-templates.bin.gz`、`summon-templates.bin.gz` | 干员、替代外观和召唤物的小人匹配模板 | 原始图像为《明日方舟》的 Spine 美术，上游从 [PRTS Spine 资源][prts-spine]取材，离线渲染小人后生成随 v1.3.15 提供的模板包。游戏图像、渲染结果与模板包的分发范围按各自权利核对。详见[上游素材说明][upstream-assets]。 |
| `recognizer/data/sprite-model.onnx`、`sprite-model-classes.json` | 棋盘小人识别模型及类别映射 | v1.3.15 发布的成品模型由识别项目训练。起点为 [TorchVision MobileNetV3-Small 的 IMAGENET1K_V1 权重][torchvision-weights]，训练图包含《明日方舟》的渲染小人和游戏录屏裁片，出处见[上游素材说明][upstream-assets]。成品模型及训练素材的再分发条款仍待确认。 |
| `recognizer/data/model/ocr/`、`maa_resource/` | OCR 模型、字典及 MaaFramework 所需的资源目录 | OCR 模型的上游链路为 [bingyunhe/asp-assistant-arknights][asp-upstream]、[PaddleOCR][paddle]；以随附版本与实际文件的授权声明为准。 |
| `recognizer/*.dll`、`recognizer/runtimes/win-x64/native/*.dll` | 识别所需的托管库及原生运行库，包括 MaaFramework、OpenCvSharp、ONNX Runtime 等 | [项目引用文件](识别组件/GarrisonRecognizer.csproj)和构建脚本记录具体依赖。各第三方库遵循各自条款；不要把组件总许可当成全部库的统一许可。 |

项目另有一个可选的浏览器截图模板入口：[`生成单文件.ps1`](生成单文件.ps1)仅在显式传入 `-ImageImportData` 时才嵌入模板 JSON。模板文件不在本次核对的公开源码中，公开 v1.0.3 EXE 中也未发现该数据注入标记。若以后启用此构建选项，应单独记录样本来源、对应模板和分发状态。

## 4. 桌面运行时、许可文件与发布检查

- 桌面壳使用 [Microsoft.Web.WebView2 1.0.4370.26][webview-package]。构建脚本校验 SDK 包哈希，从中提取 Core、WinForms 和 Windows x64 Loader，并将该包的 `LICENSE.txt`、`NOTICE.txt` 嵌入 EXE；Windows 上的 [WebView2 Runtime][webview-runtime] 由系统安装，不是游戏素材。
- 识别组件源码的上游声明保留在 [`识别组件/LICENSE`](识别组件/LICENSE)、[`LICENSE.upstream`](识别组件/LICENSE.upstream)、[`NOTICE`](识别组件/NOTICE) 和[识别组件来源说明](识别组件/NOTICE-独立识别.md)。构建时还复制上游随附的 `ASSETS.md`。这些文件不是游戏美术、模型权重或本仓库全部内容的统一授权。
- **发布前分别核对程序代码、第三方运行库、识别模型、模板和游戏素材。** 未确认可随包分发的资源不要仅因已公开可下载就加入完整包。建议每次新增或替换资源时记录：本仓库路径、原始 URL 或提交、处理方式、是否进入发行包，以及授权依据或待核对项。
- 出处有误或有权利问题，可通过[本项目 Issues][issues]指出具体文件；不必上传游戏账号信息或含个人资料的截图。

[game-announcement]: https://ak.hypergryph.com/news/6239
[prts-mode]: https://prts.wiki/w/卫戍协议·规程
[prts-equipment]: https://prts.wiki/w/卫戍协议·规程/PRTS盟约记录/装备数据库
[closure-mode]: https://closure.wiki/zh-cn/stronghold-protocol/3
[wakingseasons]: https://wakingseasons.github.io/garrison-tool/
[game-data]: https://github.com/Kengxxiao/ArknightsGameData
[protocol]: https://github.com/sganggs/Stronghold-Protocol
[upstream]: https://github.com/LBEILC/StrongholdAssistant/tree/v1.3.15
[upstream-assets]: https://github.com/LBEILC/StrongholdAssistant/blob/v1.3.15/ASSETS.md
[prts-spine]: https://torappu.prts.wiki/
[torchvision-weights]: https://docs.pytorch.org/vision/stable/models/generated/torchvision.models.mobilenet_v3_small.html
[asp-upstream]: https://github.com/bingyunhe/asp-assistant-arknights
[paddle]: https://github.com/PaddlePaddle/PaddleOCR
[webview-package]: https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4370.26
[webview-runtime]: https://developer.microsoft.com/microsoft-edge/webview2/
[issues]: https://github.com/skaidd/garrison-calculator/issues
