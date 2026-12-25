# Bundled materials and attribution

Pika To-Do · Windows 0.2.16 / Android 0.3.16 · RC8

The component-specific Pika terms do not replace the licenses of third-party materials. Ownership of the third-party works remains with their respective rights holders. No endorsement by upstream developers or platform vendors is asserted.

## Shared components

| Component | Basis and location |
|---|---|
| Markdown rendering | npm lockfile and tools/notes-build.cjs. The bundle uses markdown-it, @vscode/markdown-it-katex and KaTeX. See note-licenses.txt. |
| Math fonts | 20 unchanged WOFF2 files embedded in note-math.css. See font-OFL.txt for the SIL Open Font License 1.1, reserved family names and notices. These font files retain their own license. |
| jsQR 1.4.0 | Apache 2.0. The npm distribution file is shipped as scanner.js. See scanner-license.txt. |
| QR Code Generator 1.4.4 | MIT. Author Kazuhiko Arase. See qr.js and library-notices.txt. QR Code is a registered trademark of DENSO WAVE INCORPORATED. |
| PDF.js 6.2.108 | Apache 2.0. The legacy/build JavaScript modules come from pdfjs-dist. See pdf-LICENSE.txt. Separate upstream font, CMap, ICC and Wasm directories are not included. |

The application icon is rendered by tools/icon.cjs from tools/pika.svg. The four default scenes are drawn by scene.js. UI glyphs are inline paths. User photos, account data, signing keys and sample credentials are not part of this source distribution.

## Windows

Electron 45.8.2 and its third-party notices are included in the Windows runtime under LICENSE and LICENSES.chromium.html. The Windows application icon and executable version metadata are customized by tools/brand.mjs. The modified SSH bundle and its license information are described in library-notices.txt and ssh-licenses.txt.

This software uses code of [FFmpeg](https://ffmpeg.org/) under the [LGPL 2.1 or later](https://www.gnu.org/licenses/old-licenses/lgpl-2.1.html). The replaceable library is included unmodified from the Electron Windows x64 distribution. See the FFmpeg directory shipped in the Windows ZIP for its source, upstream notices, build context and patch set. The signed manifest covers the original application payload. Nothing in these notices prohibits the exercise of applicable library modification, replacement or debugging rights.

## Android

The standalone variant uses AndroidX and SQLCipher. The local scan path uses the system camera or a local image and the existing jsQR implementation. No Google Play Services, ML Kit or Firebase SDK is bundled in this variant. AndroidX is distributed under Apache 2.0. The embedded native library includes OpenSSL 3.0.16 under Apache 2.0. See android-notices.txt, sqlcipher-LICENSE.txt and sqlcipher-android-LICENSE.txt. See also [Zetetic's license page](https://www.zetetic.net/sqlcipher/license/) and [OpenSSL's license](https://github.com/openssl/openssl/blob/openssl-3.0.16/LICENSE.txt).

The files referenced above appear in the respective client’s app or v2/assets directory. The Settings license panel provides an offline view of the notices.

## Artwork, interface fonts and feedback

The paper-and-list emblem in tools/pika.svg is the project artwork. To regenerate app icons from the desktop component, use node tools/icon.cjs with a local Edge installation. Interface controls use inline paths. The landscapes are drawn by scene.js. Completion feedback is synthesized locally in ui.js. No third-party product logos, bundled system fonts or imported sound recordings are needed for those elements.

The UI uses the device's system fonts. The 20 embedded KaTeX math fonts remain under the SIL OFL and are unchanged. Preview screenshots use fictional tasks. Pika To-Do is independent and is not endorsed by Microsoft or Google.
