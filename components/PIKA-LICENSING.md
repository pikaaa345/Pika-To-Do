# Pika To-Do 许可与分发说明

本说明适用于本次加入声明的 Windows 0.2.16、Android 0.3.16 和配套的独立自托管同步服务。每个组件有自己的许可，不能在两种许可间任选。NC 指 No Claude。PerryLink 的这两份自定义许可允许符合条件的商业使用，属于源码可见许可，不是 OSI 认可的开源许可。下表仅作索引，完整条款以随附英文文件为准。

| 范围 | 适用的 PerryLink 版本 | 本地文件 |
|---|---|---|
| Windows 客户端、本机 CLI、Agent 接口和客户端同步实现 | GPLNC-1.0 | [LICENSE](task-desktop/LICENSE) · [NOTICE](task-desktop/NOTICE) · [COPYRIGHT](task-desktop/COPYRIGHT) |
| Android 客户端 | GPLNC-1.0 | [LICENSE](pika-android/0.3.16/LICENSE) · [NOTICE](pika-android/0.3.16/NOTICE) · [COPYRIGHT](pika-android/0.3.16/COPYRIGHT) |
| 独立服务端和服务端安装脚本 | AGPLNC-1.0 | [LICENSE](pika-sync/server/LICENSE) · [NOTICE](pika-sync/server/NOTICE) · [COPYRIGHT](pika-sync/server/COPYRIGHT) |

两项均只采用 2026-12-21 修订的 1.0 版。[客户端上游](https://github.com/PerryLink/gplnc/blob/main/LICENSE)和[服务端上游](https://github.com/PerryLink/agplnc/blob/main/LICENSE)可能继续修订，发行时保留本地原文。原有署名及版权归属保留。“Pika To-Do contributors”统称相关贡献者，不转让权利，也不表示每位贡献者对全部代码享有权利。

## 程序如何分开

Windows app/service.py、app/install.py 随部署向导分发，分别对应独立服务器目录下的同名文件，沿用服务端许可及 app/server-LICENSE、app/server-NOTICE 和 app/server-COPYRIGHT。服务在独立 Python 进程运行。部署向导传递文件，运行时客户端经 HTTPS 通信。请勿直接把两套代码合并或交叉复制。若具体集成构成单一衍生作品，应先取得兼容授权。

本次范围不含其他 Task 组件、旧版快照、独立 reminder 组件和历史 Homeserver 桥。此前合法授予的许可不受追溯变更。第三方代码、商标、美术及字体按各自权利处理，详见[第三方清单](PIKA-THIRD-PARTY.md)。

## 使用和贡献

被排除方不获许可。GPLNC 第 13(c) 条和 AGPLNC 第 18(c) 条均禁止被许可人把受约束作品交由 Claude、Claude Code 等排除方工具处理，关闭训练或留存也不例外。这项限制不会仅因使用本软件就自动覆盖用户独立创作的任务、备注或附件。不要把包含项目源码的文件或日志当成无关用户内容提交给这些服务。

提交贡献前请确认有权按相应组件的上述许可提供改动，同意 No Claude 条款，列明改动日期及所用第三方材料。既有贡献应逐项确认授权，不因本说明自动获得新的许可。

## 获取和提供源码

分发客户端二进制时，请按第 6 条一并提供对应版本完整源码、构建和安装脚本及许可声明。可将本次源码包与安装包置于同一下载位置。两端均可在“设置 → 许可与声明”离线查看条款。Windows 的 PikaCLI.exe --license 也能读取声明。

运行修改版网络服务时，应按 AGPLNC 第 13 条向有权获得源码的远程交互用户显著提供该运行版本的免费源码。已配对客户端可进入“同步设置 → 同步服务器 → 获取此服务器版本源码”。API 客户端可向 /v1 发送带现有设备认证的 source 操作。返回的 files 对象按文件名提供 UTF-8 文本。默认提供 service.py、install.py、LICENSE、NOTICE 和 COPYRIGHT。增加运行模块或必需脚本时，维护者必须同步扩展源码交付，或提供另一条完整下载路径。旧服务器需要升级才提供此入口。

不得将运行密钥、任务库、凭据或真实配置写进源码文件。源码下载只应包含可分发的程序文件。发布前确认第三方授权、贡献者同意、署名和对外分发渠道的条款。
