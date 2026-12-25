<div align="center">
<img src="site/assets/logo.png" width="76" alt="">
<h1>Pika To-Do</h1>

**Your tasks, on your terms.**

[简体中文](README.md)　·　[English](README.en.md)

Windows 0.2.16　 /　 Android 0.3.16　 /　 RC8

[Download for Windows](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Windows-0.2.16-x64.zip)　·　[Download for Android](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Android-0.3.16-release.apk)　·　[Source](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/Pika-Source-Win0.2.16-Android0.3.16.zip)　·　[Checksums](https://github.com/pikaaa345/Pika-To-Do/releases/download/RC8/SHA256SUMS.txt)

Release candidate. Try it with sample tasks first.

<img src="site/assets/cover-en.jpg" width="100%" alt="Pika To-Do · Windows & Android">
</div>

Plan the day on Windows and check off a task on your phone. Keep working offline and sync when you reconnect. No Pika account required.

| Self-hosted, end-to-end encrypted sync | Native AI integration |
| --- | --- |
| Devices encrypt task content before sending it to your server. Pair Android by scanning a code on Windows. | Ask “Which important tasks are still open today?” The Windows MCP server starts read-only. No extra skill required. |
| [Set up sync](components/pika-sync/README.md) | [Connect over MCP](AGENT.en.md) |

## Everyday planning

Type a title and press Enter to capture a task. Open it to set a due date, get a reminder in 20 or 30 minutes, or choose a repeat schedule. A reminder does not mark a task complete. Completing a recurring task creates the next occurrence. Adjust or mute completion sounds in settings.


## Can the server read my tasks?

Your computer encrypts the task before sending it. Your server stores the encrypted copy without the key. Your paired phone unlocks it and shows “Buy Mom flowers”. Connection times and data sizes remain visible to the server.

![How end-to-end sync works](site/assets/sync-en.webp)

[Still image](site/assets/sync-en.png) · After downloading the source, open [site/index.html](site/index.html) in your browser for the offline animation.

**Privacy**　Sync encryption covers data exchanged between devices. An AI provider may receive plaintext that you allow its client to read.

Windows and Android follow your system language. Chinese and English are built in. Task titles, notes and custom list names are never translated. Screens use sample tasks.

## After working offline

With auto-sync enabled, edits are batched after a short pause. Active devices check for remote updates and back off when idle. Tap the status under your name to sync now. Background checks depend on the operating system.

Independent changes merge. If two devices edit the same field, compare both versions and the last synced value. Choose each change separately or keep a text copy for titles and notes. Copies do not duplicate reminders, files or steps.

## From the day's plan to the details

Drag tasks or use the handles next to individual steps to reorder them, schedule reminders, split work into subtasks and read Markdown, equations and attachments inside the app.

![Task notes](site/assets/en-desk-notes.jpg)

## Get started

- Windows x64 users should verify the checksums and certificate fingerprint and unpack the entire ZIP before running Pika To-Do.exe. Windows releases use a locally self-signed certificate. Keep system protections on and do not add a trusted root.
- Android 9+ users should verify the APK signer. If an existing build uses another signer, preserve your data and arrange a migration before removing anything.
- Under Windows sync settings, connect your Linux server. Recover an existing account before creating another. Add a device, scan the code and compare both confirmation codes. Keep pairing images and recovery files private.

[Windows and CLI](components/task-desktop/README.md) · [Android](components/pika-android/0.3.16/README.md) · [Build](BUILD.md) · [Release page](RELEASING.md) · [Security](SECURITY.md)

## Licensing

This is source-available software with No Claude restrictions, outside the OSI open source definition. Client code uses GPLNC-1.0 and server code uses AGPLNC-1.0. Read the [license](LICENSE.md) and [third-party notices](THIRD-PARTY.md). The Windows ZIP includes the FFmpeg library source, patches and LGPL terms.
