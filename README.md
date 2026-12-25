<div align="center">

**简体中文**　·　[English](README.en.md)

<p align="center"><img src="site/readme/hero-zh.png" width="100%" alt="Pika To-Do · 离线任务清单、自建加密同步与 AI 接入"></p>

电脑上安排今天，手机上勾掉一项。离线也能用，无需注册账号。

[<img src="site/readme/windows-zh.png" width="245" alt="下载 Windows 版，x64 ZIP">](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Windows-0.2.16-x64.zip) &nbsp; [<img src="site/readme/android-zh.png" width="245" alt="下载 Android 版，安卓 9 及以上 APK">](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Android-0.3.16-release.apk)

Windows&nbsp;0.2.16　·　Android&nbsp;0.3.16

[**RC8 预发布版**](https://github.com/pikaaa345/Pika-To-Do/releases/tag/RC8)　·　[下载源码](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Source-Win0.2.16-Android0.3.16.zip)　·　[SHA-256](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/SHA256SUMS.txt)

</div>

## <img src="site/readme/sync.svg" width="30" height="30" alt="" valign="middle"> 自建同步，密钥留在设备上

在 Windows 的同步设置里连接自己的 Linux 服务器，再用手机扫码配对。两台设备不必同时在线。

![电脑加密任务、服务器中转密文、手机解密任务的过程](site/assets/sync-zh.webp)

假设你在电脑上写下「给妈妈买花」。发往服务器之前，任务已在电脑上加密。配对的手机拿到密文后在本地解密。服务器仍能看到连接时间和数据大小。

**[部署同步服务 →](components/pika-sync/README.md)**　·　[查看静态图](site/assets/sync-zh.png)　·　[安全与隐私说明](SECURITY.md)

<details>
<summary>离线编辑后，两台设备改了同一个任务怎么办？</summary>

编辑停下片刻后，自动同步会尝试提交更改。前台会定期检查更新，空闲时降低频率。点账户名下方的状态可手动同步。手机后台运行时间由系统调度。

不同字段的修改可以合并。同一个字段出现冲突、删除遇到修改、子步骤顺序不一致时，你可以对照双方和上一次同步的版本逐项决定。标题和备注还能保留另一份文字副本，避免重复创建提醒、步骤和附件。

</details>

## <img src="site/readme/ai.svg" width="30" height="30" alt="" valign="middle"> 让 AI 读懂今天的安排

Windows 客户端内置 **MCP 和 CLI**。把它接到支持本地 stdio 的助手，就能用自己的方式查清单、找任务、读步骤。无需额外安装技能或部署同步服务。

![只读调用 task_today 查询今日待办的虚构示例](site/readme/assistant-zh.png)

**[配置 MCP →](AGENT.md)**　·　[Windows 与命令行](components/task-desktop/README.md)

<details>
<summary>如何先用只读方式试一次？</summary>

打开一次 Windows 客户端，确认当前账户。在支持 MCP 的客户端中，将命令设为安装目录里的 <code>PikaCLI.exe</code> 完整路径，参数填 <code>mcp</code>。可以先问「请列出我今天没完成的任务，不要修改任何内容」。

默认提供 7 个只读工具。修改任务需另外启用写入权限。「Agent」卡片只整理委派标记，勾选它不会自动执行任务。手机任务需要先同步到 Windows，助手才能通过本地接口读取。

</details>

**隐私提示**　端到端加密保护设备间的同步内容。授权助手读取的任务明文可能交给它的服务商处理。

## <img src="site/readme/tasks.svg" width="30" height="30" alt="" valign="middle"> 从今天的计划，到每一步细节

只输入标题就能开始。需要时再打开详情，添加子步骤、截止日期、提醒和附件。

<div align="center">
<img src="site/assets/zh-desk-notes.jpg" width="70%" alt="Windows 中的 Markdown 备注与公式"> <img src="site/assets/zh-mobile-detail.jpg" width="25%" alt="Android 上的任务步骤与提醒">
</div>

| 使用场景 | 可以这样做 |
| --- | --- |
| 安排今天 | 给重点任务加星，拖动任务和子步骤调整顺序，查看今日进度。 |
| 记住下一次 | 点选 20 或 30 分钟后提醒，或按天、工作日、周、月、年重复。完成当前任务后才会生成下一次。 |
| 保存资料 | 在任务里阅读 Markdown、公式和附件，随时回到原来的工作。 |
| 换个环境 | 两端跟随系统切换中英文，保留你写下的原文。完成声音可调整或静音。 |

<details>
<summary>浏览更多界面 · 山湖、暮色与松林</summary>

<img src="site/assets/zh-mobile-lake.jpg" width="31%" alt="山湖清单"> <img src="site/assets/zh-mobile-evening.jpg" width="31%" alt="暮色清单"> <img src="site/assets/zh-mobile-pine.jpg" width="31%" alt="松林清单">

以上截图使用虚构任务。下载源码后，可以在浏览器中打开 <code>site/index.html</code> 浏览完整的离线演示。

</details>

## <img src="site/readme/guide.svg" width="30" height="30" alt="" valign="middle"> 安装与文档

**Windows x64**　先核对发行页的 SHA-256 和证书指纹，解压整个 ZIP，保留目录结构，从 Pika-To-Do 目录启动 <code>Pika To-Do.exe</code>。本版使用本地自签名证书，系统可能提示未知发布者。不要导入受信任根或关闭安全防护。

**Android 9 及以上**　选择发行签名 APK。若已有同包名的测试签名应用，系统可能拒绝覆盖。请先保留可恢复的备份，避免直接卸载旧版。

<details>
<summary>已有同步账户或手机无法使用摄像头？</summary>

已有账户优先使用恢复文件或配对。云平台需要允许客户端访问服务端口。在 Windows 添加设备，手机扫码并核对两端确认码。启用加密外观同步时也应配套更新服务端。

手机可以调用系统相机拍摄配对码，也可选择不超过 8 MB 的本地图片。二维码由 jsQR 在设备上识别。请使用可信相机，妥善删除配对码图片。应用会尝试移除临时照片。此版未捆绑 Google Play 服务或 ML Kit。

</details>

[Android 指南](components/pika-android/0.3.16/README.md) · [构建与测试](BUILD.md) · [维护发布页](RELEASING.md) · [安全说明](SECURITY.md)

### 许可与第三方材料

本项目为**源码可见**软件，附带 No Claude 限制，不符合 OSI 开源定义。自有客户端和同步服务分别适用 PerryLink GPLNC-1.0 与 AGPLNC-1.0，均固定为 2026-12-21 修订版。复制、修改、使用 AI 工具或分发前，请阅读各组件的 LICENSE、NOTICE 和第三方条款。Windows ZIP 包含 FFmpeg 库源码、补丁和 LGPL 许可。

[项目许可](LICENSE.md) · [许可适用范围](components/PIKA-LICENSING.md) · [版本与来源](THIRD-PARTY.md) · [第三方材料](components/PIKA-THIRD-PARTY.md)
