<div align="center">

[简体中文](README.md)　·　**English**

<p align="center"><img src="site/readme/hero-en.png" width="100%" alt="Pika To-Do · Offline tasks, self-hosted encrypted sync and AI tools"></p>

Plan on Windows, check things off on Android. Works offline without a Pika account.

[<img src="site/readme/windows-en.png" width="245" alt="Download for Windows x64, ZIP">](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Windows-0.2.16-x64.zip) &nbsp; [<img src="site/readme/android-en.png" width="245" alt="Download APK for Android 9+">](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Android-0.3.16-release.apk)

Windows&nbsp;0.2.16　·　Android&nbsp;0.3.16

[**RC8 pre-release**](https://github.com/pikaaa345/Pika-To-Do/releases/tag/RC8)　·　[Source ZIP](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Source-Win0.2.16-Android0.3.16.zip)　·　[SHA-256](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/SHA256SUMS.txt)

</div>

## <img src="site/readme/sync.svg" width="30" height="30" alt="" valign="middle"> Self-hosted, encrypted sync

Connect your own Linux server in Windows sync settings, then scan the pairing code on Android. Your devices can sync at different times.

![How a task is encrypted on Windows, stored as ciphertext and decrypted on Android](site/assets/sync-en.webp)

Write “Buy Mom flowers” on your computer. Windows encrypts the task before it leaves the device. Your phone decrypts it locally. The server can still observe connection times and data sizes.

**[Set up the sync server →](components/pika-sync/README.md)**　·　[Static diagram](site/assets/sync-en.png)　·　[Security and privacy](SECURITY.md)

<details>
<summary>What if I edit the same task offline on both devices?</summary>

With auto-sync enabled, edits are batched after a short pause. Active devices check for changes and back off when idle. Tap the status below your name to sync manually. Android schedules background work.

Edits to different fields can merge. If you edit the same field twice, reorder steps differently or delete a task that was also edited, compare both versions with the last synced state. Keep a text copy of another title or note without duplicating reminders, steps or attachments.

</details>

## <img src="site/readme/ai.svg" width="30" height="30" alt="" valign="middle"> Your tasks, with AI

**MCP and CLI are built into the Windows app.** Connect an assistant that supports local stdio to find tasks, read steps and review your day. You can start without a separate skill or a sync server.

![Example of a read-only task_today query using fictional tasks](site/readme/assistant-en.png)

**[Configure MCP →](AGENT.en.md)**　·　[Windows and CLI](components/task-desktop/README.md)

<details>
<summary>How can I try a read-only request?</summary>

Open the Windows app and check the current account. In your MCP client, set the command to the full path of <code>PikaCLI.exe</code> and pass <code>mcp</code> as its only argument. Try asking “List today’s unfinished tasks without changing anything.”

Seven tools are available in read-only mode. Writing requires a separate opt-in. The Agent card groups delegated tasks and does not run them automatically. Sync phone tasks to Windows before querying them through MCP.

</details>

**Privacy**　End-to-end encryption protects synced content between devices. Your AI provider may receive the plaintext you authorize your assistant to read.

## <img src="site/readme/tasks.svg" width="30" height="30" alt="" valign="middle"> Planning and notes

Start with a title. Open the details when you want to add steps, deadlines, reminders or attachments.

<div align="center">
<img src="site/assets/en-desk-notes.jpg" width="70%" alt="Markdown notes and equations on Windows"> <img src="site/assets/en-mobile-detail.jpg" width="25%" alt="Task steps and reminders on Android">
</div>

| When you want to… | Try this |
| --- | --- |
| Plan your day | Star priorities, drag tasks and steps into order and check your daily progress. |
| Remember what comes next | Set a reminder for 20 or 30 minutes from now. Repeat daily, on weekdays, weekly, monthly or yearly. Completing one occurrence creates the next. |
| Keep reference material close | Read Markdown, equations and attachments directly in a task. |
| Switch contexts | Follow the system language in English or Chinese while preserving your own text. Adjust or mute completion sounds. |

<details>
<summary>Explore the lake, dusk and pine themes</summary>

<img src="site/assets/en-mobile-lake.jpg" width="31%" alt="Lake theme"> <img src="site/assets/en-mobile-evening.jpg" width="31%" alt="Evening theme"> <img src="site/assets/en-mobile-pine.jpg" width="31%" alt="Pine theme">

Screens use fictional tasks. Download the source and open <code>site/index.html</code> in your browser to explore the offline demo.

</details>

## <img src="site/readme/guide.svg" width="30" height="30" alt="" valign="middle"> Setup and docs

**Windows x64**　Verify the checksums and certificate fingerprint on the release page. Extract the full ZIP and start <code>Pika To-Do.exe</code> in the Pika-To-Do folder. The local self-signed certificate may trigger an unknown publisher warning. Keep security protections on and do not add a trusted root.

**Android 9+**　Use the release-signed APK. If a test build with a different signer is already installed, preserve a recoverable backup before arranging a migration. Removing the current installation can erase local data.

<details>
<summary>Already paired or unable to use a camera?</summary>

Recover an existing account with a recovery file or a paired device. Make sure clients can reach your server port. Add a device in Windows, scan the code on Android and compare both confirmation codes. Update the server before syncing encrypted appearance settings.

Android can use a trusted camera or a local image up to 8 MB. jsQR decodes pairing codes on your device. Delete saved pairing images after use. The app attempts to remove temporary photos. This build does not bundle Google Play services or ML Kit.

</details>

[Android guide](components/pika-android/0.3.16/README.md) · [Build and test](BUILD.md) · [Maintain the release page](RELEASING.md) · [Security](SECURITY.md)

### License and third-party materials

This is **source-available** software with No Claude restrictions, outside the OSI open source definition. The client uses PerryLink GPLNC-1.0 and the sync service uses AGPLNC-1.0, both fixed to the 2026-12-21 revision. Review each component’s LICENSE, NOTICE and third-party terms before copying, modifying, using AI tools or redistributing. The Windows ZIP includes FFmpeg library source, patches and LGPL terms.

[Project license](LICENSE.md) · [License scope](components/PIKA-LICENSING.md) · [Versions and sources](THIRD-PARTY.md) · [Third-party materials](components/PIKA-THIRD-PARTY.md)
