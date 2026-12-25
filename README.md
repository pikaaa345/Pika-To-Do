<div align="center">
<img src="site/assets/logo.png" width="76" alt="">
<h1>Pika To-Do</h1>

**你的任务，由你掌控。**

[简体中文](README.md)　·　[English](README.en.md)

Windows 0.2.16　 /　 Android 0.3.16　 /　 RC8

[下载 Windows 版](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Windows-0.2.16-x64.zip)　·　[下载 Android 版](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Android-0.3.16-release.apk)　·　[源码](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Source-Win0.2.16-Android0.3.16.zip)　·　[校验值](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/SHA256SUMS.txt)

候选版，建议先用示例任务试用。

<img src="site/assets/cover-zh.jpg" width="100%" alt="Pika To-Do · Windows & Android">
</div>

在电脑上列好今天的计划，出门后在手机上勾掉一项。断网时也能用，连接恢复后再同步。无需注册官方账户。

| 自建同步服务 | 让 AI 读懂你的计划 |
| --- | --- |
| 设备先加密，再把密文发往你自己的服务器。Windows 显示配对码，手机扫码加入。 | Windows 内置 MCP。试着问「今天还剩哪几件重要的事？」默认只读，无需安装额外技能。 |
| [部署同步服务](components/pika-sync/README.md) | [配置 MCP](AGENT.md) |

Windows 和 Android 跟随系统语言显示中文或英文。切换语言不会翻译任务、备注或自定义清单名。截图使用虚构示例。

## 每日安排

只需输入标题即可添加。打开任务设置今天或明天截止、20 或 30 分钟后提醒，以及每天、工作日、每周、每月或每年重复。快捷提醒只改变提醒时间，不会标记完成。完成一次后才生成下一次。可在设置中调节完成音量或静音。


## 断网时也能继续

开启自动同步后，停下编辑一小会儿就会尝试同步。前台会检查另一台设备有没有更新，空闲时降低检查频率。点账户名称下的状态可以手动同步。后台任务的时间以系统调度为准。

两边修改了不同字段时自动合并。遇到同一处改了两次、删除和修改撞在一起、步骤顺序不一致时，可以逐项比较双方和上次同步的内容。标题和备注可保留另一份文字副本，避免重复提醒、步骤和附件。

## 服务器能看到我的任务吗？

你的电脑先把任务加密。服务器收到的是密文，没有解密钥匙。配对的手机收到后，才把它还原成「给妈妈买花」。服务器仍能看到连接时间和数据大小。

![端到端加密同步示意](site/assets/sync-zh.webp)

[静态图](site/assets/sync-zh.png) · 下载源码后，用浏览器打开 [site/index.html](site/index.html) 即可播放离线演示。

**隐私边界**　设备间的端到端加密保护同步内容。你授权助手读取的明文可能交给其服务商处理。

[浏览发布页和维护方法](RELEASING.md) · [安全说明](SECURITY.md) · [许可证](LICENSE.md)

## 从一天的计划到一条笔记

拖动任务或步骤左侧的手柄调整顺序，设置提醒，把工作拆成子任务。打开任务里的 Markdown、公式或附件，直接查看细节。

![任务详情](site/assets/zh-desk-notes.jpg)

Windows 版本使用 FFmpeg（LGPL 2.1 或后续版本），Windows ZIP 内附库源码、补丁和许可。

## 从哪里开始

- [Windows 桌面端和 CLI](components/task-desktop/README.md)
- [Android 应用](components/pika-android/0.3.16/README.md)
- [自托管同步服务](components/pika-sync/README.md)
- [从源码构建和测试](BUILD.md)
- [许可范围与 No Claude 条款](components/PIKA-LICENSING.md)
- [第三方版本与来源](THIRD-PARTY.md)
- [第三方材料](components/PIKA-THIRD-PARTY.md)
- [安全与数据说明](SECURITY.md)

### 安装候选版

Windows x64 用户解压整个 Windows 包，保留程序目录中的全部文件。先核对发布摘要和证书指纹，再从 Pika-To-Do 目录启动 Pika To-Do.exe。发行签名使用本地自签名证书，系统可能显示未知发布者警告。不要导入受信任根，不要关闭安全防护。文件来源存疑时请停止安装。

Android 新用户选择发行签名 APK。如果已有测试签名的同包名应用，系统可能拒绝覆盖。不要为更换签名而卸载旧包。先保留可恢复的备份，再单独安排迁移。

### 连接自己的服务器

在 Windows 侧栏的设置中选择同步设置，按向导配置自有 Linux 主机。云平台需允许客户端访问服务端口。已有账户请优先使用恢复文件或配对。连接完成后，在 Windows 添加设备，手机扫码并核对两端确认码。服务使用新的加密外观功能时应配套更新服务端。

## 许可证

自有客户端代码适用 PerryLink GPLNC-1.0，自托管服务适用 PerryLink AGPLNC-1.0，均固定为 2026-12-21 修订版。这是带有 No Claude 限制的源码可见项目，不符合 OSI 开源定义。请在复制、修改、使用 AI 工具和分发前阅读各部分的 LICENSE、NOTICE 与第三方条款。

## Android 独立扫码版

本版调用系统相机拍摄配对码，无可用摄像头时可选择本地图片（最大 8 MB），由 jsQR 在本机识别。请妥善删除自己保存的二维码原图。应用在读取完成或取消时尝试删除临时照片。请使用可信的相机应用，不要共享配对码、截图或恢复文件。本版未打包 Google Play 服务或 ML Kit。
