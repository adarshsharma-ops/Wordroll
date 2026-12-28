# Wordroll

**Go passwordless when you can.**<br>
**Go with a passphrase when you can’t.**

If an app offers a [passkey](https://www.cyber.gov.au/publication/personal-cyber-security-handbook/use-passkeys), you can sign in without typing a password. If the app still requires a password, try a [long, unique passphrase](https://www.cyber.gov.au/publication/personal-cyber-security-handbook/use-unique-and-strong-passwords-where-the-use-of-passkeys-is-unavailable). It’s a password made of several words.

Wordroll is a free, offline password generator. It picks random words and turns them into a short story to help you remember them in order. Choose English or Hinglish, then adjust the length, digits and symbols to fit the app’s rules.

[**Download Wordroll.html**](https://github.com/adarshsharma-ops/Wordroll/releases/download/v1.1.0/Wordroll.html) · [89-second narrated demo (MP4)](https://raw.githubusercontent.com/adarshsharma-ops/Wordroll/main/docs/Wordroll-demo.mp4) · [English captions](https://raw.githubusercontent.com/adarshsharma-ops/Wordroll/main/docs/Wordroll-demo.srt) · [Transcript](docs/walkthrough.md) · [Security and privacy](SECURITY.md)

[![Download the demo. Use a passkey when available. When a password is required, Wordroll shows a six-word passphrase.](docs/preview.jpg)](https://raw.githubusercontent.com/adarshsharma-ops/Wordroll/main/docs/Wordroll-demo.mp4)

> **Wordroll has no vault.** It keeps no password history and cannot recover a password for you. To keep a copy, choose **Copy password**, then paste it into a trusted password manager and save it there. Your device may retain or sync copied text.
>
> All examples in the demo and screenshots are public. Never use them for an account. Keep your own memory story as private as your password.

## Why we built it

“Another password? I thought we were going passwordless!”

One app wants a capital letter. Another wants two symbols. Each account needs a different password, and coming up with one you can remember is hard. What if you could picture it instead?

Try this scene from the demo.

A **tiger** steals a jar of **moonlight**. You chase it past an **umbrella** and into a cloud of **sugar**. You throw a **kite**, and the tiger turns into a **rocket**. Now look away and try to recall the six words.

Wordroll picks the words first, then uses built-in rules to make a scene. Because the story contains the password words, we deliberately kept both steps on the device. Wordroll runs in a single HTML file without an AI model, server or account. It collects no analytics.

## Try it in a minute

1. Open the downloaded **Wordroll.html** in a current browser. You can disconnect first. [Release files and checksums](https://github.com/adarshsharma-ops/Wordroll/releases/tag/v1.1.0) are available if you want to [verify your download](SECURITY.md#verify-the-download).
2. Start with **English → Balanced** for six random words. Read the highlighted words in order.
3. Select **Change story** for a new scene with the same password. **Generate another** replaces the random part of the password.
4. Select **Practice remembering**. Try **Show clues** and **Reveal next**, then **Show all** to check your answer.

## Choose a theme

Both languages offer **Travel**, **Café order**, **Movie night**, **Cricket**, **Picnic** and **Concert**.

| What you want | How to choose it |
| --- | --- |
| An English sentence | Choose **Balanced** or **Stronger**. Under **Random words**, choose **Sentence**, then pick a **Theme**. |
| A Hinglish sentence | Switch to **Hinglish**, choose **Balanced** or **Stronger**, then select **Auto** under **Random words**. Pick a **Theme**. |
| A shorter passphrase | Choose a lower number under **Random words** (3–10). This generates a new phrase. Fewer words are easier to guess. |
| A different memory story | With an exact word count or **Easy**, **Story theme** changes the scene and keeps the password. In sentence mode, changing **Theme** generates a new password. |

**Stronger** sentences include an extra person and a time. Remember to include connecting words too. Sentences can exceed 100 characters, so check the site’s length limit.

[English movie night](docs/english.jpg) · [Hinglish travel plan](docs/hinglish.jpg)

## Match a site’s password rules

**Advanced settings** starts open. Collapse it to hide the controls and detailed estimates.

- Choose a space, hyphen, period, underscore or exclamation mark as the **Separator**. Capitalize the first letter where available.
- Choose **Random digits** and **Special characters** independently, from **None** to **10** each. The digits go immediately after the final word, followed by the symbols.
- When you request special characters, edit **Allowed symbols** to keep only punctuation the site accepts. For example, entering `!?` lets Wordroll draw each added symbol from those two choices. Repeats are possible. **Reset** restores the default set.
- This setting applies only to the added symbols. Separators, dates, times and personal text may contain other characters. Check the full password against the site’s rules.

[See the advanced settings example](docs/advanced.jpg) · [How randomness is counted](SECURITY.md#reading-the-estimate)

**Use my own lines** accepts one or two made-up lines. Choose initials, two words or a full line, or keep the text as a separate clue. Wordroll can add fresh random words to your starting point.

Use **Balanced** or **Stronger** for important accounts and a fresh password for each account. Treat Easy, three-word and line-only examples as practice.

## How Wordroll compares

Random passphrases and memory tricks have a long history. Here is what we built on.

| Existing approach | What Wordroll adds to that workflow |
| --- | --- |
| [EFF’s dice method](https://www.eff.org/dice) draws random words and encourages you to invent a mnemonic. | Wordroll builds the mnemonic for you and can change the scene without replacing the words. |
| [Bitwarden’s passphrase generator](https://bitwarden.com/passphrase-generator/) offers word count, separator, capitalization and number controls. | Wordroll pairs generation with an on-screen recall exercise and numbered clues. |
| [Passphrases.org](https://passphrases.org/) generates locally and suggests imagining a story. | The offline file includes five variations per story, personal clues and themed sentences in English and Hinglish. |

The design goal is to give people a way to rehearse a phrase before they leave the generator. We haven’t run a controlled study of long-term recall.

## How we limited exposure

- The downloaded file contains the interface, code, word lists and story rules. It loads no external scripts, fonts, analytics or APIs.
- The browser supplies cryptographic randomness. The picker discards values that would bias a choice. If the randomness source fails, generation stops.
- The page keeps no password history. It hides the phrase and story when the tab becomes hidden. **Clear** removes them and any personal lines from the page.
- **Copy password** writes to the system clipboard. Your device can keep or sync copied text. Clearing Wordroll leaves the clipboard alone.

Read the [security design, assumptions and limitations](SECURITY.md) before relying on the tool. The project has not had an independent security audit.

## Inspect or test

The entire application is in [Wordroll.html](Wordroll.html). No build or package installation is required. To run the development checks with Node.js 22 or later and Chrome or Chromium, see [tests](tests/README.md).

For feedback, [open an issue](https://github.com/adarshsharma-ops/Wordroll/issues) with the language, settings and what was confusing. Use fictional examples. Never include a real password, story, personal line or screenshot of one. For security concerns, follow [private reporting guidance](SECURITY.md#reporting-a-security-concern).

## License and credits

The original Wordroll code is [MIT licensed](LICENSE). The embedded English list is adapted from the Electronic Frontier Foundation’s Long Wordlist under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [data credits and changes](NOTICE.md).
