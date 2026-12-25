# Pika To-Do 发布页维护 · Maintaining the release page

在仓库根目录运行 Python 3.10+。离线打开 [site/index.html](site/index.html) 预览。GitHub 仓库首页读取 README.md。独立页面可在另行批准后部署为静态站点。直接浏览仓库 HTML 文件时，GitHub 可能只展示源码。

| 修改内容 | 维护位置 |
| --- | --- |
| 版本与候选编号 | release-info.json |
| 仓库首页、AI 接入文档 | site/README*.md.in 和 site/AGENT*.md.in |
| 页面布局、文案、交互 | site/index.template.html、style.css、app.js、landscape.js。同步演示单独维护在 site/sync.html、sync.css、sync.js |
| 图标与截图 | site/assets，使用虚构数据，分别维护 zh / en、desk / mobile。示例来自实际中英文客户端界面，任务内容为虚构。cover 为首屏快照，设计更新后重新截取。 |

1. 更新输入，先运行 `python build_delivery.py`，再运行 `python build_delivery.py --check`。提交输入和生成文件。不要直接编辑输出。检查两种语言及小屏显示、版本、链接、组件构建文档和许可。
2. 用 `python build_delivery.py --check --probe "X:\Pika\PikaCLI.exe"` 核对已验证签名的本地候选程序。它在临时目录写入一条虚构任务，列出只读和可写工具后删除测试数据。工具权限发生变化时先复核，再一起更新程序检查和双语说明。
3. 仓库首页与独立页面使用 pikaaa345/Pika-To-Do 的对应版本下载链接。要在本机验证下载，运行 `python build_delivery.py --offline preview.html`。同级需有 Pika-Release-候选编号 文件夹和匹配的压缩包、APK、SHA256SUMS.txt。将这些文件留在仓库外。发布前确认标签、仓库与实际下载地址，核对新构建的文件摘要。旧包的签名和摘要不能沿用到新包。
4. 对外交付独立复核代码与素材权限、第三方声明、签名、目标与版本。不要提交私人技能、登录资料、配对码、真实任务、构建机路径或私钥。此脚本不会安装、签名、上传或发布。

## English

Edit the templates and version metadata above. Run `python build_delivery.py` and `python build_delivery.py --check` from the checkout. Review the generated READMEs and MCP guides and open site/index.html locally. Use only fictional records in screenshots. The optional --probe runs a trusted PikaCLI.exe with a temporary test profile. The optional --offline export expects a matching sibling release folder. Before publishing, check the actual release links, licensing, signatures, hashes and destination. Never commit credentials, personal automation or signing keys.


## 同步演示 · Sync demo

演示使用固定示例，密文是示意文字，不会读取真实任务或建立网络连接。页面可暂停、分步、重播。减少动态效果时直接显示两端和中间的区别。更新后选择最后一步，以中英文重新截取演示区到 site/assets/sync-zh.png 和 sync-en.png，再生成首页。README 的动图和静态图可在本地重新渲染。请在已核验的工作区使用 Node.js、可加载的 playwright-core、Edge 和 FFmpeg（含 libwebp_anim 与 libx264 编码器）。先生成一次页面，执行 node site/render-sync.cjs 即可更新中英文 WebP 和 PNG。加一个仓库外已存在的输出目录参数可同时导出两个无声 MP4。更新后运行 python build_delivery.py --check。

The demo uses a fictional task and illustrative ciphertext. It runs locally and never reads real tasks. Keep the keys on the paired devices and show only encrypted data on the Pika server. To refresh both animated and static figures, build the website, then run node site/render-sync.cjs with Node.js, playwright-core, Edge and FFmpeg available. An optional existing output directory outside the checkout also receives silent MP4 copies. Recheck the build afterward.

原理参考 · Further reading · [EFF](https://ssd.eff.org/module/what-should-i-know-about-encryption) · [Cloudflare](https://www.cloudflare.com/learning/privacy/what-is-end-to-end-encryption/). The artwork and animation in this repository were drawn for Pika.
