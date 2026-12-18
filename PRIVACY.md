# Privacy statement

_Last updated: December 18, 2026_

Vanta was built to be private by design. This statement explains exactly what the app does with information.

## The short version

- **Vanta does not collect, sell or share any of your information.**
- There are **no accounts, analytics, telemetry, crash reporting, advertising or tracking**.
- The author **has no servers** and **cannot see** anything you write in Vanta.
- Your journal and screenshots are stored **only on your computer**.
- Vanta talks to the internet only for the optional features described under [Network use](#network-use).

## What is stored, and where

| What | Where | Why |
|---|---|---|
| Your trades, notes, playbook and settings | `~/Library/Application Support/Vanta Journal/journal.json` | So your journal is there next time |
| Your screenshots | `~/Library/Application Support/Vanta Journal/images/` | Kept as separate files so the journal stays small |
| Daily backups of your journal (newest 14) | `~/Library/Application Support/Vanta Journal/backups/` | Recovery if the main file is damaged |
| Your Notion key, if you add one | The macOS Keychain, item `io.github.eja08-code.vanta.notion` | So Vanta can read your Notion journal |
| Your theme and accent color | The app's local web storage | To show the right look before the journal loads |
| Temporary files from the web engine (cache and similar) | `~/Library/Caches` and `~/Library/WebKit`, under `io.github.eja08-code.vanta` | Created automatically by macOS's WebKit |

If you choose another folder in Settings, the journal, screenshots and backups are stored there instead.

**On Windows** the same files are in `%APPDATA%\Vanta Journal`. Your Notion key is encrypted by Windows for your user account and kept in `%APPDATA%\Vanta App`, with temporary files from the app engine (Electron).

These files are not encrypted by Vanta. They are protected by your user account on your computer and, if you have it turned on, disk encryption (FileVault or BitLocker). Anyone with access to your user account can read them. Your Mac's own backup tools (such as Time Machine or iCloud, if you have set them up to include this folder) may copy them. Vanta does not control those tools.

## Network use

Vanta works fully offline unless you use these features:

- **Notion (optional, off until you add a key).** Vanta sends requests to `api.notion.com` with your key. To find your journal it reads the names and properties of your databases. From the journal you choose, it reads the rows and pages, and downloads their screenshots from the addresses Notion gives it. If you choose Standard template or Blank, it creates one private page with an empty journal in your own workspace. It never sends your trades, notes or settings to Notion, and the app refuses any request that would edit or delete something. How Notion handles your data is described in Notion's own privacy policy.
- **YouTube videos in your Notion pages.** If a trade's Notion page contains a YouTube link, Vanta asks `www.youtube.com` for its title and `i.ytimg.com` for its preview picture once, and keeps both on your Mac. When you press play, the video loads from YouTube's privacy-enhanced player (`youtube-nocookie.com`) in a separate, temporary player that keeps nothing after you quit. YouTube can then see your IP address and which video was requested, as it would in a browser. Your trades and notes are not sent.
- **Importing a Notion export ZIP.** At that moment Vanta loads the open-source JSZip library from `cdnjs.cloudflare.com` to unpack the file. That request is a normal download of a public file, so Cloudflare can see your IP address, but your journal is not sent.
- **Links you click** (for example "Open in Notion") open in your web browser.

Vanta makes no other network requests.

## macOS features Vanta uses

- **Keychain:** stores the Notion key. macOS may ask you to allow Vanta to use it, for example after the app is rebuilt.
- **Open and save panels:** only when you choose a folder, import a file or export a backup.

Vanta does not ask for access to your contacts, calendar, location, camera, microphone, photos, brokerage accounts or other apps, and it never connects to a broker or places trades.

## Deleting your data

Delete the folder `~/Library/Application Support/Vanta Journal` (or the folder you chose) to permanently remove your journal, screenshots and backups. To remove the Notion key, use Settings → Notion → Disconnect, or delete the `io.github.eja08-code.vanta.notion` item in Keychain Access. Deleting Vanta's data does not delete anything in Notion.

## Children

Vanta is general-purpose software and does not knowingly collect information from anyone, including children, because it does not collect information at all.

## This GitHub page

This statement covers the Vanta app. If you visit this project on GitHub, open an issue or download the code, **GitHub** may collect information under the [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). Anything you post publicly in issues or pull requests (including screenshots, trades or account details) is visible to everyone, so please don't post personal or financial information there.

## Changes

If a future version ever changes how information is handled, this file will be updated and the change will be described in the project's release notes. The "last updated" date at the top shows the current version.

## Contact

Questions about privacy: please [open an issue](https://github.com/EJA08-code/vanta/issues) without including personal information.
