# 构建与复核

使用独立目录，避免覆盖日用安装和数据。不要把私钥、备份或真实用户库放入构建目录。本候选从一份固定的开发快照整理，公共树移除了本机知识库路径，调整了测试位置、声明和文档。服务端 Python 文件保持 LF 换行，以便部署程序核对摘要。

## Windows x64

准备 Windows 11、PowerShell 7、Node.js 24、npm 11 和 .NET Framework 4.x 编译器。首次安装依赖需要网络或完整缓存。同步测试还需 Python 3.11+、OpenSSL 和可写的本机临时目录。打开源码根目录，在 PowerShell 中运行

```powershell
Set-Location components/task-desktop
npm ci
npm run test:sync
node tools/build-windows.cjs ../../build-win
node tests/installed.cjs ../../build-win
node tests/client-flow.cjs "../../build-win/Pika To-Do.exe"
```

构建目标必须是新目录。本次验证使用锁文件与校验过的本地 Electron 缓存，未验证无缓存网络下载。生成的本地程序不会继承发行签名。release-windows-x64.json 记录候选版清单，重新构建可能因编译时间、签名等原因产生不同的哈希。

TaskNotes 导入工具是可选的开发辅助工具，需要本机已配置的 Obsidian CLI 和显式设置的 PIKA_IMPORT_VAULT 绝对路径。普通启动及同步均不依赖它。

## Android

独立扫码版仅下载锁定的 9 个 AndroidX 依赖和 SQLCipher Android。请在正式构建前先用 python -B gms/deps.py 准备并验证这些文件。当前构建脚本针对 Windows、Android Studio JBR、Android SDK Platform 36 和 Build Tools 35.0.0，安装路径见 gms/build.py。准备 Python 3.11 或更新版本及自己的调试签名。使用新的 PowerShell 窗口，从源码根目录执行

```powershell
Set-Location components/pika-android/0.3.16
./v2/build.ps1
```

可用 python -B gms/build.py v2 --unsigned 生成已对齐、尚未签名的 APK，不能直接安装。默认生成开发 APK。正式签名需由构建者配置 PIKA_SIGN_STORE、PIKA_SIGN_ALIAS 和仅在受控本机进程内提供的 PIKA_SIGN_PASS，勿在命令行、日志或仓库填写真实密码。首次获取依赖须访问 Maven Central 和 Google Maven，核对 gms/checksums.json。构建正式 APK 时可用自己的安全签名环境运行 `python -B gms/build.py v2 --release`。发行凭据由构建者在受控环境中提供，禁止提交到仓库。不得把调试 APK 当成新用户发行包。

## 同步服务

Python 3.11、Node.js 24。使用单独终端，在源码根目录运行

```powershell
Set-Location components/pika-sync
python -B server_test.py
python -B test-isolated-spaces.py
node tests/appearance-sync.cjs
```

测试使用临时数据库。隔离空间测试要求支持硬链接的文件系统。运行完整服务需要支持 systemd 的 Linux 主机和 OpenSSL。优先通过配套 Windows 向导部署，首次部署会创建系统服务。其他端到端脚本另需本机浏览器自动化组件、OpenSSL 和指定的隔离模拟器，不应直接对个人手机运行。
