# Security

Vanta is a hobby project maintained by one person, with no security team and no guaranteed response time.

## Reporting a problem

If you find a security problem, please **do not post details publicly**. Use GitHub's private reporting instead: go to the repository's **Security** tab and choose **Report a vulnerability**.

Please include what you found, how to reproduce it, and which version of Vanta and of macOS or Windows you used.

## What to expect

Reports are read on a best-effort basis. There is no bug bounty and no promise that a fix will be released. See [DISCLAIMER.md](DISCLAIMER.md).

## Design notes

- After you paste the Notion key, it is stored only in the macOS Keychain, or on Windows in a file encrypted for your user account. It is never written to the journal file, and the page cannot read it back.
- A personal access token can reach everything its owner can reach, so the limits are in the native app. It allows a fixed list of requests: reading databases, rows and page contents, searching, checking the key, creating one private page at the top of the workspace, and creating a journal database inside a page it just created. Anything else is refused, including every edit and delete. `tests/gate.swift` and `windows/test.js` check this list.
- Screenshots are saved as files named by their SHA-256 hash and shown through a private `vanta-img://` address. Links opened from the app are limited to Notion addresses, and to YouTube addresses from inside the video player.
- YouTube videos play in their own web view with temporary storage, separate from the page that holds your journal. Only a valid 11-character YouTube video ID is accepted.
- The journal is stored as unencrypted JSON in your user folder, protected by your user account, and by FileVault or BitLocker if enabled.
- Importing a Notion export ZIP loads the JSZip library from cdnjs.cloudflare.com at that moment.
- The Mac app is ad-hoc signed and not notarized by Apple. The Windows installer is not signed. Each release lists the SHA-256 of both files.
- The Windows app runs its page sandboxed and without Node.js access. The page reaches the computer only through a short list of named actions.
