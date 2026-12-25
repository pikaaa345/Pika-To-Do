/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
module.exports=function(root,version){
 const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
 const quote=s=>"'"+s.replaceAll("'","''")+"'";
 const guide=path.join(root,'Pika-Deploy.md'),cli=path.join(root,'PikaCLI.exe');
 if(require('./language.js').english)return [
  'Preflight a private Pika To-Do sync service. Use only this running installation. No prior project context is assumed.',
  'Install directory: '+root+'\nGuide: '+guide+'\nCLI: '+cli,
  'Use PowerShell under this Windows account. Resolve and verify the bundled files first.',
  '$root = '+quote(root)+'\n$cli = '+quote(cli)+'\n$guide = '+quote(guide),
  'Expected release.json SHA-256: '+digest('release.json')+'. Expected Pika-Deploy.md SHA-256: '+digest('Pika-Deploy.md')+'. Read the verified guide with Get-Content -LiteralPath $guide -Raw -Encoding UTF8. Check PikaCLI.exe, Pika To-Do.exe and resources/app against release.json. Stop on any integrity, path or permission problem.',
  'Check & $cli --version (expected '+version+') and & $cli deploy --help. Collect only the IPv4 address, SSH username, port (22 by default), and path of a trusted local SSH identity. Do not read private keys, request passwords, change firewall rules or automatically trust a new host.',
  'Set the four variables and use this PowerShell template. Do not hand-build JSON.',
  '$OutputEncoding = [Text.UTF8Encoding]::new($false)\n$inputJson = @{host=$hostIPv4;user=$sshUser;ssh=[int]$sshPort;identityFile=$identityPath} | ConvertTo-Json -Compress\n$inputJson | & $cli deploy plan -',
  'Preflight only. Report what would change and wait for my explicit approval before installation. Follow the bundled guide. Do not repeat an installation after an error or uncertain result.'
 ].join('\n\n');
 return [
  '请为我预检 Pika To-Do 的私人同步部署。以下路径来自当前运行的 Windows 客户端。不要依赖历史对话、搜索其他副本或重新下载项目。',
  '当前安装目录：'+root+'\n部署说明：'+guide+'\n命令行程序：'+cli,
  '在同一 Windows 用户环境使用 PowerShell。先定位并核对随包文件：',
  '$root = '+quote(root)+'\n$cli = '+quote(cli)+'\n$guide = '+quote(guide),
  'release.json 的 SHA256 应为 '+digest('release.json')+'。Pika-Deploy.md 的 SHA256 应为 '+digest('Pika-Deploy.md')+'。核对后用 Get-Content -LiteralPath $guide -Raw -Encoding UTF8 阅读。对照 release.json 验证 PikaCLI.exe、Pika To-Do.exe 和 resources/app 下的文件。若路径失效、校验失败或环境没有权限，请停止并说明原因。',
  '运行 & $cli --version （应为 '+version+'）和 & $cli deploy --help。先收集服务器 IPv4、SSH 用户名、端口（默认 22）、已信任的本机身份文件路径。不要读取私钥内容、索取密码、修改防火墙或自动信任陌生主机。',
  '请使用下面的 PowerShell 模板。不要手写 JSON，尤其不要把 Windows 路径直接拼入 JSON。先给四个变量赋值，再用 ConvertTo-Json：',
  '$OutputEncoding = [Text.UTF8Encoding]::new($false)\n$inputJson = @{host=$hostIPv4;user=$sshUser;ssh=[int]$sshPort;identityFile=$identityPath} | ConvertTo-Json -Compress\n$inputJson | & $cli deploy plan -',
  '本消息只授权预检。预检通过后，说明变更，等待我明确同意安装。后续严格按随包说明执行，失败或状态不明时不要重复安装。'
 ].join('\n\n')
}
