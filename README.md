# 游匣 · YouXia

把 Steam 和 Epic Games 的游戏排在一面海报墙上。按今晚的空闲时间和硬盘空间挑一款，还能在详情里全屏看实况。

**默认离线。** 在线媒体可以在「偏好与数据 → 我的偏好」里开启。

**[下载 Windows x64 版](https://github.com/Ulysses-QC/YouXia/releases/latest)** · [使用说明](GUIDE.md) · [数据来源与隐私](#数据来源与隐私) · [从源码构建](#从源码构建)

![游匣首页显示今晚推荐、双平台筛选和七张游戏海报](docs/preview.png)

*预览使用虚构的游戏和示例海报。实际内容来自本机的游戏库。*

## 快速开始

1. 在 [Releases](https://github.com/Ulysses-QC/YouXia/releases/latest) 下载 `YouXia-…-win-x64.zip`，把压缩包完整解压到可写的文件夹。
2. 在这台电脑上登录过 Steam 或 Epic Games 并加载过游戏库后，运行 `游匣.exe`。只使用一个平台也可以。
3. 点击右上角的齿轮，进入 **库存与来源**。想按通关时间挑游戏，可以选择 **从 GitHub 获取时长** 或 **导入本地文件**。
4. 打开 **今晚玩什么**，选时间、心情和平台。如果想在两小时内玩到结尾，就选 **2 小时** 并勾选 **一口气通关**。
5. 想先看玩法，在游戏详情点 **启用在线媒体**。点击实况或截图全屏查看，按 **Esc** 返回。

Windows 10 / 11 x64。发布包包含 .NET 10 桌面运行时，需要 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。程序未做代码签名，请从本仓库的发布页下载并核对 SHA-256。

## 可以做什么

| 想做的事 | 游匣里的入口 |
| --- | --- |
| 看看哪些游戏还没动过 | 在游戏库勾选「还没玩过」，支持按平台、类型、玩法、安装情况和时长筛选 |
| 只想玩半小时 | 在「今晚玩什么」选时间和心情。建议单次时段与完整主线时长分开计算 |
| 找到值得玩的冷门库存 | 根据本机游玩记录、收藏、类型偏好和游戏时长排序，可关闭历史参考和 Epic 优先 |
| 过滤低价、口碑偏低的小游戏 | 使用 Steam「小游戏」分类，或导入统计表后按价格、样本量和评价过滤。在「我的清单 → 已过滤」可单独恢复 |
| 看硬盘还放不放得下 | 海报显示已安装大小、估算值或商店预留空间，可按容量排序。没有可靠依据时显示「大小未知」 |
| 对比通关时间 | 查看主线和主线加支线的时长、样本量，另列个人游玩记录 |
| 看看真实玩法 | 可选的在线实况与高清截图，支持播放、全屏、缩放和切换。视频优先选择高清玩家流程，排除带预告、宣传等标记的内容 |
| 记住下次玩到哪 | 详情里可标记想玩、通关、不再推荐，也能写本机笔记 |
| 做一张游戏壁纸 | 在筛选栏点图片按钮，把当前列表按色彩或原顺序导出为 4K / 8K JPG。也支持 CSV 清单 |
| 静默刷新本机库存 | 用 `游匣.exe --tray` 启动，托盘中双击恢复，右键退出。默认不添加开机启动项 |

## 数据来源与隐私

- 游匣读取当前电脑上已有的启动器缓存。窗口或托盘运行时约每 45 秒检查一次变化。客户端关闭后仍可浏览已有记录。网页领取、异机进度等变动需先由平台同步到本机。
- Steam 根据软件包、应用资料、安装清单和最近使用的本地用户配置推断库存。Epic 读取新版启动器的本地拥有记录。家庭共享、换号、退款、地区译名或缓存版本变化都可能造成差异。跨平台合并采用保守的名称匹配，保留各自的启动入口和游玩时长。
- 列表、封面、偏好和笔记保存在程序同级的 `游匣数据` 中。游匣无需平台登录凭据，不将游戏清单发给外部服务。请勿公开整个运行目录或把个人缓存提交到 Git。
- 开启在线媒体后，仅在打开详情时用当前游戏的名称、发行年份或商品编号向 Steam、YouTube 请求公开资料，并加载缩略图。点视频后才加载嵌入播放器。每款游戏的可用画面与播放清晰度取决于片源、地区和网络。详见 [媒体使用及隐私](GUIDE.md#实况和高清截图)。
- 时长可选用 [HowLongToBeat 社区离线表](https://github.com/johagan94/hltb-dataset-plugin/tree/ee4476326c891976941f17e191096fac7c5dad42/dataset) 或自备 CSV。点击下载并确认后才请求固定版本的完整时长表，校验 SHA-256 后在本机匹配。Steam 统计可手动导入[兼容的历史价格与评价数据](https://www.kaggle.com/datasets/sibamsamanta07/130k-steam-games-prices-tags-reviews-ccu)。
- 仓库和 Windows 包均不附带真实库存、商业游戏封面或第三方数据库。游戏名、商标、封面和外部数据归其各自权利人所有。项目与 Valve、Epic Games、YouTube 和 HowLongToBeat 无隶属关系。

## 从源码构建

在 Windows x64 上安装 [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)，从仓库根目录执行以下 PowerShell 命令。

```powershell
dotnet restore src/YouXia.csproj --locked-mode
dotnet run --project tests/Smoke.csproj -c Release
dotnet publish src/YouXia.csproj -c Release --no-restore -o artifacts/app
& ".\artifacts\app\游匣.exe"
```

离线测试使用虚构记录，覆盖 VDF、CSV、时长单位、低价筛选、容量估算、媒体地址与标题过滤、缓存回退和图片包更新。测试不会启动游戏平台。制作发行压缩包可执行 `.\scripts\package.ps1`。

`src/site` 是嵌入桌面程序的 HTML、CSS 和 JavaScript 界面。`Steam.cs` 和 `Epic.cs` 读取本地平台数据，`ReferenceImport.cs` 处理可选参考表，`Art.cs` 管理图片包。详见 [使用说明](GUIDE.md)。

## 反馈问题

欢迎在 [Issues](https://github.com/Ulysses-QC/YouXia/issues) 描述 Windows 版本、启动器版本和复现步骤。请先遮挡昵称和个人目录，不要上传登录文件、令牌、原始平台缓存或 `游匣数据`。
