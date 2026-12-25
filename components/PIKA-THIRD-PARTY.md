# Pika To-Do 第三方材料索引

本文件用于按组件复核。第三方材料保留其本身的许可，未重新标为 GPLNC 或 AGPLNC。

| 材料 | 核查位置 |
|---|---|
| Electron 和随附的 Chromium 组件 | Windows 运行时根目录的 LICENSE、LICENSES.chromium.html 及原始分发文件。版本依赖见 task-desktop/package-lock.json |
| Markdown、KaTeX、打包的笔记渲染代码及字体 | 客户端 app 或 v2/assets 中的 note-licenses.txt、note-render.js、note-math.css |
| PDF.js 与 worker | pdf-LICENSE.txt、pdf.mjs 和 pdf.worker.mjs |
| 扫码与 QR 生成 | scanner-license.txt、scanner.js、qr.js 原作者声明。二维码代码原作者 Kazuhiko Arase，MIT 条款见客户端许可页 |
| Windows SSH 组件 | app/ssh-licenses.txt、ssh-lib.cjs |
| AndroidX、SQLCipher 与 OpenSSL | pika-android/0.3.16/gms/selected.txt、checksums.json 和对应上游发行物的许可及声明 |

清单不是完整的第三方授权证明。公开分发前仍须逐包复核 Android AAR/JAR 和原生库的再分发及归属要求、运行时与图标字体来源及已有贡献者授权。不得将私钥、签名密码、用户数据库或设备凭据打入源码包。

## 独立发行候选

- Android 不包含 ML Kit、Google Play services 或其专有扫码依赖。应用内的“许可与声明”收录 AndroidX 和 OpenSSL 许可及 SQLCipher 的两份上游许可。可检查 gms/selected.txt 和 gms/checksums.json。下载构建工具与再分发运行库是不同的授权事项。
- 客户端第三方归属材料包含 library-notices.txt、font-OFL.txt。KaTeX 代码许可和字体许可单列。字体、图标品牌、第三方库与 Electron 运行时不套用本项目的 No Claude 条款。
- Windows 包附 FFmpeg 的基线源码、Electron 补丁、说明和原始许可。FFmpeg 库可独立替换，原始签名清单只能验证未改动的发行文件。对于调试对该库所作修改，保留适用 LGPL 允许的逆向工程权利。
- 两端主图标来自 tools/pika.svg，四款风景由 scene.js 本地绘制。第三方商标归各自权利人。项目不声称受其他任务管理软件厂商背书。
