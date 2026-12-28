# Wordroll

**Generate a passphrase, turn it into a story, then see how much you can remember.**

Wordroll is a single HTML file for English and Hinglish. It works offline in a browser. There’s no account, server, AI model or installation step.

[**Download Wordroll.html**](https://github.com/adarshsharma-ops/Wordroll/releases/download/v1.0.0/Wordroll.html) · [60-second narrated demo (MP4)](https://raw.githubusercontent.com/adarshsharma-ops/Wordroll/main/docs/Wordroll-demo.mp4) · [English captions (SRT)](https://raw.githubusercontent.com/adarshsharma-ops/Wordroll/main/docs/Wordroll-demo.srt) · [Demo transcript](docs/walkthrough.md) · [Security and privacy](SECURITY.md)

[![Watch the narrated demo. Wordroll generates a six-word password and highlights the same words in a story.](docs/preview.jpg)](https://raw.githubusercontent.com/adarshsharma-ops/Wordroll/main/docs/Wordroll-demo.mp4)

> **Use fresh passwords.** The examples in this repository and video are public. Never use them for an account. Treat the memory story as carefully as the password.

## Why we built it

A generator can give you six random words in a second. What happens tomorrow, when you remember five and can’t place the sixth?

We wanted to make the next minute useful. Imagine a **tiger** stealing a jar of **moonlight**. You chase it past an **umbrella** and into a cloud of **sugar**. You throw a **kite**, and the tiger turns into a **rocket**. Now look away and try to recall the words in order.

The words come first. Wordroll builds a scene around them using local grammar rules. If the scene doesn’t click, try another one with the same password. We also wanted something that sounds familiar to people who switch between Hindi and English, so Wordroll can build a travel plan or café order in Hinglish.

## Try it in a minute

1. Download **Wordroll.html** from the [release](https://github.com/adarshsharma-ops/Wordroll/releases/tag/v1.0.0). Open the saved file in a current desktop browser. You can disconnect before opening it.
2. Start with **English → Balanced** for six random words. Read the highlighted words in the story in order.
3. Select **Change story** to keep the password and change the scene. **Generate another** replaces the random part of the password.
4. Select **Practice remembering**. Try **Show clues** and **Reveal next**, then **Show all** to check your answer.
5. Switch to **Hinglish → Balanced → Auto**. Choose **Travel** or **Café order**. In sentence mode, keep the connector words too.

[English example](docs/english.jpg) · [Hinglish example](docs/hinglish.jpg)

| What you want | Where to find it |
| --- | --- |
| A shorter passphrase | Pick a lower number under **Random words** (3–10). Wordroll generates a new passphrase. Fewer words are easier to guess. In Hinglish, **Auto** brings back the previous pattern. |
| A familiar starting point | **Use my own lines** accepts one or two made-up lines. Add initials, two words or a full line, or keep the text as a separate clue. Personal words are extra. |
| A specific format | **Advanced settings** starts open. Choose a separator or add a digit. Capitalization appears where supported. Collapse the section to hide settings and detailed estimates. |
| A longer sentence | **Hinglish → Stronger** adds another person and a time. Check your site’s character and length limits before using a sentence. |

**Easy, three-word and line-only outputs are for trying the experience.** Start with Balanced or Stronger for important accounts. Use a unique password for each account.

**Wordroll has no built-in vault.** It can’t save or recover a password for you. To keep a copy, select **Copy password**, then paste it into a password manager you trust and save it there.

## How Wordroll compares

Random passphrases and memory tricks have a long history. Here is what we built on.

| Existing approach | What Wordroll adds to that workflow |
| --- | --- |
| [EFF’s dice method](https://www.eff.org/dice) draws random words and encourages you to invent a mnemonic. | Wordroll builds the mnemonic for you and can change the scene without replacing the words. |
| [Bitwarden’s passphrase generator](https://bitwarden.com/passphrase-generator/) offers word count, separator, capitalization and number controls. | Wordroll pairs generation with an on-screen recall exercise and numbered clues. |
| [Passphrases.org](https://passphrases.org/) generates locally and suggests imagining a story. | Wordroll includes five scene variations, personal clues and Hinglish sentence patterns in the downloadable file. |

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
