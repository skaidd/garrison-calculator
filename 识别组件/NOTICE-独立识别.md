# 独立识别来源
- 截图和棋盘识别重用 LBEILC/StrongholdAssistant v1.3.15 (commit 254a030aafceee94767df9e63aff4fe607b9b6b9) 的 ASPAssistant.Core。只编译识别库，不运行或分发雅雅宿主、CLI、侧栏、Local API。
- Recognizer/Program.cs 的识别初始化改编自同版本 HostApi.Field.cs、MainWindow.Game.cs 及 HostApi.MatchReading.cs，改为单张截图、不发游戏输入、只输出校对草稿。
- 保留上游 LICENSE、LICENSE.upstream、NOTICE、ASSETS.md；其代码许可不自动覆盖模型、模板和游戏素材。本源码交付不另行打包雅雅模型或游戏诊断图。个人试用构建从固定公开上游取资源；如果公开分发，先核对各项资源的许可、归属及第三方依赖声明。
