# Third-party notices

The Mac app has no bundled third-party code or fonts. The Windows app includes [Electron](https://www.electronjs.org) (MIT) and, through it, [Chromium](https://www.chromium.org) and its dependencies (BSD-3-Clause and others). Their full license texts are installed next to the app as `LICENSE.electron.txt` and `LICENSES.chromium.html`. The installer is made with [electron-builder](https://www.electron.build) (MIT) and [NSIS](https://nsis.sourceforge.io) (zlib license).

Vanta uses the following software and services, each the property of its respective owners and used under its own license or terms.

## Loaded only when needed

| Component | License | Notes |
|---|---|---|
| [JSZip](https://stuk.github.io/jszip/) 3.10.1 | MIT or GPL-3.0 (dual licensed); used here under MIT | Downloaded from cdnjs.cloudflare.com only when you import a Notion export ZIP. Not included in this repository or in the built app. |

## Services

| Service | Notes |
|---|---|
| [Notion API](https://developers.notion.com) | Optional. Used with your own key, to read your journal and, if you ask, to create a new one. Subject to Notion's terms and policies. |
| [YouTube](https://www.youtube.com) embedded player | Optional. Used only for YouTube links in your Notion pages. Subject to YouTube's Terms of Service and Google's Privacy Policy. |

## Apple frameworks

The Mac app uses Apple's Cocoa (AppKit), WebKit, Security and CryptoKit frameworks, and the interface uses the system font (SF Pro). These are part of macOS and governed by Apple's software license agreements. No Apple code is included in this repository.

## Build tools

Building uses Apple's Swift compiler and Python 3 from the Command Line Tools. They are not included in the finished app.
