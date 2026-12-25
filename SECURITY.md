# 安全和数据说明

本候选用于个人试用，未通过独立安全审计。请先用虚构数据验证环境和备份恢复。

- 任务、备注、设备显示名、外观和手动同步的附件由客户端加密。服务端仍能观察连接、请求时序、密文大小、授权状态和版本等元数据。
- 正在使用的 Windows SQLite 库依赖本机账户与文件系统保护。已有机器启用 EFS 不代表新安装自动启用。新备份由原 Windows 用户环境保护，重装或换机前请验证恢复。
- Android 使用 SQLCipher 和设备密钥存储保护本地库。请妥善保存导出备份的密码。卸载应用或丢失密钥可能导致本机数据不可恢复。
- 移除已配对设备时，管理端会更换密钥，其他可信设备需要重新配对。请重新导出恢复文件。已下载的旧副本不会被远程清除。
- 请勿在公开问题、日志和截图里提交任务、附件、真实服务器地址、二维码、恢复文件或密钥。报告安全问题时先联系维护者安排私下沟通。

## Android 扫码与隐私

本版调用系统相机拍摄配对码，无可用摄像头时可选择本地图片（最大 8 MB），由 jsQR 在本机识别。请妥善删除自己保存的二维码原图。应用在读取完成或取消时尝试删除临时照片。请使用可信的相机应用，不要共享配对码、截图或恢复文件。本版未打包 Google Play 服务或 ML Kit。

## 同步边界

在可信设备上核对配对确认码。现版使用临时 P-256 ECDH 与 HKDF-SHA-256 配对，使用 AES-256-GCM 保护内容，未实现后量子端到端协议。同步服务通过配置的 TLS 证书摘要核验身份。Linux 监听端对 TCP 分段大小设置上限，未取消证书校验。断网后重新检查版本，提交丢失响应时只在匹配相同密文和版本后确认写入。

Review pairing codes on trusted devices. This version uses P-256 ECDH and HKDF-SHA-256 during pairing and AES-256-GCM for synchronized content. It does not offer post-quantum end-to-end encryption. Review your recovery options and keep device access private. An AI service can receive data that you explicitly allow its client to read.
