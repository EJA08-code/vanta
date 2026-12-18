# Vanta

**One honest answer about your trading.**

Vanta is a small, free, private trading journal for the Mac. Keep your trades in your own Notion, the way you already do, and Vanta shows you how you are really doing, in R, points or money.

It adapts to your journal, not the other way around: your tickers, your setups and your fields, in your own words.

Everything stays on your Mac. No account, no cloud, no tracking, no ads.

> **Please read before using:** Vanta is a personal hobby project built with the help of an AI assistant. It is provided **as is, with no warranty**, and it may contain bugs. Its numbers can be wrong. **It is not financial advice** and must not be the basis for any trading or investment decision. See [DISCLAIMER.md](DISCLAIMER.md).

---

## Contents

- [Getting started](#getting-started)
- [Bringing your own journal](#bringing-your-own-journal)
- [What it does](#what-it-does)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Requirements](#requirements)
- [Install and build](#install-and-build)
- [What Vanta can do in your Notion](#what-vanta-can-do-in-your-notion)
- [Where your data lives](#where-your-data-lives)
- [Uninstall](#uninstall)
- [Known limitations and bugs](#known-limitations-and-bugs)
- [How this was made (AI disclosure)](#how-this-was-made-ai-disclosure)
- [Privacy](#privacy)
- [Contributing and support](#contributing-and-support)
- [License and legal](#license-and-legal)

## Getting started

The first time you open Vanta, one screen asks how you want to start:

| Choice | What happens |
|---|---|
| **Standard template** | Vanta creates a full journal in your Notion, with confluences, sessions, behavior, rules and more. |
| **Blank** | Vanta creates a journal with just the essentials: date, ticker, result, R, notes and screenshots. |
| **Import mine** | Vanta reads the journal you already have and adapts to it. |

You need a Notion key, once:

1. Open [notion.so/developers/tokens](https://www.notion.so/developers/tokens) and choose **New token**.
2. Turn on **Notion API**, then create the token and copy it.
3. Paste it into Vanta.

The key expires, after a year unless you choose otherwise. When it does, Vanta asks for a new one and keeps all your trades. You can also use Vanta without Notion and log trades by hand.

## Bringing your own journal

Vanta reads your database's properties and a sample of its rows, then works out what each one means: date, ticker, direction, entry, exit, stop, target, result, P&L, R, setup, notes, screenshots and more. Names don't have to match, and they can be in English or Spanish. It shows you one screen with what it understood, and only asks about what it can't tell.

- **No R in your journal?** If you have entry, exit and stop, Vanta works it out.
- **Your own properties** keep their names and types, and show up in the trade list, the trade itself, the filters, the board and the statistics.
- **Time frames** are never asked for. Whatever you tag in Notion, such as 4H, Weekly or something of your own, appears as a small badge on the trade.
- **Changes in Notion** are followed. Rename a property, add one or remove one, and Vanta keeps up without a new setup.

## What it does

- **Overview:** your running total in R, points or money, a growing equity chart, win rate, profit factor, average per trade and drawdown. "From your past" brings back something you wrote about an earlier trade.
- **Trades:** search and filter, and see them as a sortable **List**, a **Gallery** of chart screenshots, a **Board** grouped by any of your fields, or Finder-style **Columns** you can walk through with the arrow keys.
- **Calendar:** results by day, with a note for each day.
- **Insights:** compare results by setup, ticker, time frame, day or any of your own fields, including what happens when you break your rules.
- **Playbook:** write down each strategy's rules and see whether it pays.
- **Review them:** walks you one at a time through trades that are missing a result.
- **Import:** from a CSV file or a Notion export, with automatic column matching.
- **Videos:** YouTube links on a trade's Notion page, including unlisted ones, play inside Vanta. Videos hosted elsewhere open in Notion.
- **Safety nets:** automatic daily backups (the newest 14 are kept), Undo after deleting, and a question before closing a changed trade.
- **Light, dark or automatic theme**, an accent color you choose, and a short startup animation (any key or click skips it).

## Keyboard shortcuts

| Keys | Action |
|---|---|
| `N` | New trade |
| `⌘↵` | Save the open trade |
| `Esc` | Close a menu, then the open trade |

## Requirements

- A Mac with **macOS 13 or newer** (the minimum the app declares). There is no Windows version.
- Developed and tested only on **macOS 27** on one MacBook Air (Apple M3). Other versions of macOS and Intel Macs have **not been tested**.
- To build it: Apple's Command Line Tools (`xcode-select --install`), which include `swiftc` and `python3`.

## Install and build

There is no signed, notarized download yet. To run Vanta you build it from this source code:

```bash
git clone https://github.com/EJA08-code/vanta.git
cd vanta
bash native/build_app.sh
```

The finished app appears as `Vanta.app` in the same folder. Move it to your Applications folder if you like.

How it is put together:

| Part | What it is |
|---|---|
| `src/` | The app itself. `detect.js` understands a journal, `setup.js` is the first screen and keeps in step with Notion, `notion.js` syncs, `engine.js` calculates and `ui.js` draws. `build.py` joins them into one page. |
| `native/main.swift` | A small Mac app that shows that page in a native window, stores your journal and screenshots, and keeps the Notion key in the Keychain. |
| `assets/` | The logo and app icon. |
| `tests/` | `bash tests/run.sh` runs every setup path in WebKit against a pretend Notion. |
| `DESIGN.md` | The design rules the interface follows. |

The app is signed only "ad hoc" (not with an Apple Developer ID) and is not notarized by Apple. If you copy it to another Mac, macOS may warn that it can't verify the developer. Only open software you trust.

**Coming from a version before 3.0?** This one keeps its journal in a new folder and leaves the old one alone. In the old app, use Settings → Your data → Export backup, then bring that file in with Import.

## What Vanta can do in your Notion

A personal access token can reach everything you can reach in that workspace, so the limits are built into Vanta. The Mac app allows only these requests and refuses the rest:

- **Read** the names and properties of your databases, to find your journal, and the rows and pages of the journal you choose.
- **Create** one private page, and one journal database inside that page, only when you choose Standard template or Blank.

It cannot edit, move or delete anything in Notion, not even the journal it created. Notion is the source of truth for trades that come from it, so edit those trades there. A trade that disappears from Notion is flagged for you to review, never deleted automatically.

## Where your data lives

Your journal is a plain JSON file, and screenshots are ordinary image files:

```
~/Library/Application Support/Vanta Journal/
  journal.json   your trades, notes and settings
  images/        your screenshots
  backups/       one copy of journal.json per day, newest 14 kept
```

Settings can move this folder somewhere else and can export a backup. Back it up yourself if your journal matters to you. Vanta does not sync or back up anywhere else.

## Uninstall

1. In Vanta, use Settings → Notion → Disconnect to remove the key, then quit (⌘Q).
2. Delete `Vanta.app`.
3. To also delete your journal, delete the folder `~/Library/Application Support/Vanta Journal` (or the folder you chose in Settings). **This cannot be undone.**
4. You can also revoke the token at [notion.so/developers/tokens](https://www.notion.so/developers/tokens).

## Known limitations and bugs

Vanta is early, personal software. Known issues include:

- **The new setup has been tested against a simulated Notion, not yet with real accounts.** If something goes wrong while connecting or creating a journal, please open an issue.
- **Vanta can misread a property.** Check the "Is this right?" screen, and change any match later in Settings → Your journal.
- **Calculations can be wrong**, for example when a trade has a result but no R. Trades missing a result count as zero, and Vanta tells you how many there are.
- **Sync goes one way**, from Notion to Vanta, about once a minute while the window is showing. Trades you add in Vanta stay in Vanta, and changes you make in Vanta to a trade that came from Notion can be replaced the next time it changes in Notion.
- **The standard template's page layout** (analysis by time frame, mistakes, learnings) is placed at the top of the journal for you to copy. Vanta cannot set it as the default for new pages.
- Notion relations are not shown.
- Importing a Notion export ZIP downloads a small open-source library (JSZip) from cdnjs.cloudflare.com at that moment, so it needs the internet.
- Not tested with multiple user accounts or accessibility tools such as VoiceOver.

Found a bug? Please [open an issue](https://github.com/EJA08-code/vanta/issues), without real trades or account details.

## How this was made (AI disclosure)

Vanta was designed by EJA08-code and built in collaboration with **Claude**, an AI assistant made by Anthropic, using Claude Code. Most of the code was written by the AI under the author's direction and then tested by hand and with automated scripts.

That means:

- The code has **not been reviewed by a professional security auditor**, and there may be mistakes the testing did not catch.
- Anthropic is not a party to this project and does not endorse, maintain or support it.

## Privacy

Short version: **Vanta collects nothing.** It has no accounts, analytics, telemetry, ads or servers. It only connects to the internet for Notion, if you turn that on, for YouTube videos in your Notion pages, and for one library when you import a Notion export. The full statement is in [PRIVACY.md](PRIVACY.md).

## Contributing and support

Issues and pull requests are welcome, but this is a hobby project: there is **no guaranteed support, response time or future updates**. Security problems: see [SECURITY.md](SECURITY.md).

## License and legal

- Code: [MIT License](LICENSE), provided as is, without warranty of any kind.
- Other software and services Vanta uses: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Please read the [Disclaimer](DISCLAIMER.md) and [Privacy statement](PRIVACY.md).

Mac and macOS are trademarks of Apple Inc. Notion is a trademark of Notion Labs, Inc. Claude is a trademark of Anthropic. Vanta is an independent hobby project and is not affiliated with, endorsed by or sponsored by Apple, Notion, Anthropic, GitHub, any broker or trading platform, or any company with a similar name.
