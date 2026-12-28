# Wordroll

**Go passwordless when you can.**<br>
**Go with a passphrase when you can’t.**

If an app offers a [passkey](https://www.cyber.gov.au/publication/personal-cyber-security-handbook/use-passkeys), you can sign in without typing a password. When a password is required, a [long, unique passphrase](https://www.cyber.gov.au/publication/personal-cyber-security-handbook/use-unique-and-strong-passwords-where-the-use-of-passkeys-is-unavailable) is one option. It’s a password made of several words.

Wordroll generates passwords in English and Hinglish. Start with a sentence you can picture, or choose independent random words and get a short story to help you remember them. Everything runs offline, without an account, a server or an AI model.

[**Download Wordroll.html**](https://github.com/adarshsharma-ops/Wordroll/releases/download/v1.2.1/Wordroll.html) · [95-second narrated demo](https://github.com/adarshsharma-ops/Wordroll/releases/download/v1.2.1/Wordroll-demo.mp4) · [English captions](https://github.com/adarshsharma-ops/Wordroll/releases/download/v1.2.1/Wordroll-demo.srt) · [Transcript and screen guide](docs/walkthrough.md) · [Security and privacy](SECURITY.md)

**Prefer random words?** In **Personalize**, check **Use independent random words** just below **Theme**. It works even when **Advanced settings** is closed. [See the checkbox](docs/random-words.jpg) or jump to **00:48** in the demo.

[![Download the narrated demo. Wordroll shows a sentence about a day out and the same words as a memory cue.](docs/preview.jpg)](https://github.com/adarshsharma-ops/Wordroll/releases/download/v1.2.1/Wordroll-demo.mp4)

> **Wordroll has no vault.** It saves no passwords and cannot recover them. To keep a copy, choose **Copy password**, paste it into a password manager you trust and save it there. Your device may retain or sync copied text.
>
> **Never reuse a public example.** Every example here and in the demo is fictional. Keep your own memory cues and stories as private as your passwords.

## Why we built it

One app wants a capital letter. Another wants two symbols. Each account needs a different password. Coming up with something new every time gets old fast.

We wanted to make the words mean something together. Here’s the **Balanced** example from the demo. Picture the two friends and what they shared after their hike.

> On 14May, Riya Sen and Aman Roy<br>
> shared chai, dosa and jalebi<br>
> after hiking near Kinnaur.

Can you look away and name the three things they shared? That’s the idea behind **Practice remembering**.

The cue contains the password itself. Sending it to a language model would give another service access to those words. Wordroll uses the browser’s random number generator and built-in sentence patterns instead. The downloaded file works with the internet disconnected. It sends no analytics.

## Try it in a minute

1. Open the downloaded **Wordroll.html** in a current browser. You can [verify the file](SECURITY.md#verify-the-download) using the checksums in [the same release](https://github.com/adarshsharma-ops/Wordroll/releases/tag/v1.2.1).
2. Start with **English → Balanced → Sentence → Day out**. The top box shows the exact password. The cue below adds punctuation and line breaks to make it easier to read.
3. Select **Practice remembering** to hide the password. **Show clues** reveals connecting words and numbered gaps. Use **Reveal next** or **Show all** to check your recall.
4. Select **Change cue** for a different prompt with the same password. **Generate another** replaces the generated words.
5. For a real account, generate a fresh password, check that the site accepts the entire result, then copy and save it somewhere you trust.

## Choose the total length

**Total words** counts every word in the password, including connecting words and any words you supply. Choose **3–10** in either language. With the checkbox off, all seven themes produce sentences that fit that total. For example, changing from five words to three generates a new three-word sentence. It never cuts a longer sentence in the middle.

| Total words | English | Hinglish |
| --- | --- | --- |
| 3 | Riya loves hiking | Chalo Kinnaur chalein |
| 4 | Riya loves live jazz | Mujhe Kinnaur jana hai |
| 5 | Riya loves hiking near Kinnaur | Riya ko chai pasand hai |
| 6 | Riya orders chai and samosas weekly | Sunday ko Pune mein cricket khelenge |
| 7 | Riya plays cricket with Aman on Sundays | Riya ke saath Kinnaur mein hiking karenge |
| 8 | Riya and Aman enjoy live jazz in Delhi | Riya ke saath Sunday ko live jazz sunenge |
| 9 | Riya and Aman travel from Delhi to Agra regularly | Riya ke saath Sunday ko Delhi mein cricket khelenge |
| 10 | Riya and Aman go hiking near Kinnaur every Sunday morning | Sunday ko Riya ke saath Delhi mein cricket match dekhenge |

**Use three-word examples for practice.** A sentence can be long and still have few random choices. In the English Day out theme, three words can give just 65,536 possible sentences before optional endings. **Short phrase** offers a few simple sentence patterns with three random details. Open **Advanced settings** to see the randomness estimate in the password panel. For accounts, start with **Balanced** or **Stronger**.

## Choose a theme or independent words

Both languages offer **Day out**, **Travel**, **Café order**, **Movie night**, **Cricket**, **Picnic** and **Concert**.

| What you want | How to choose it |
| --- | --- |
| A detailed sentence | Choose **Balanced** or **Stronger**. Look for **Sentence** in English or **Auto** in Hinglish. Choose a **Theme**. |
| A sentence of a specific length | Choose **3–10** under **Total words**. This switches the complexity to **Custom**. |
| A short line for practice | Choose **Short phrase** under **Total words**, then pick a theme. |
| Independent random words | Check **Use independent random words** below **Theme**, then choose **3–10** under **Total words**. You can also set the number first. |
| A different memory cue | **Change cue** and **Change story** keep the password. Changing **Theme** generates a new sentence. With independent words, changing **Story theme** keeps the password. |

**Stronger** sentences include an extra person and a time. Sentences can exceed 100 characters. Check the site’s limit.

[English Day out](docs/english.jpg) · [Hinglish Travel](docs/hinglish.jpg)

### How the checkbox works

1. Check **Use independent random words**. From **Balanced**, Wordroll starts with six words in English or eight in Hinglish. If you already picked a number, it keeps that total.
2. Set **Total words** to change the length. In the demo, checking the box with three words selected produces “panda violin garden”. Changing the total to six draws a fresh set of words.
3. Select **Change story** to rehearse the same words in a different scene. Uncheck the box to generate a new sentence. The previous password is not restored.

[![Wordroll showing the checked option below Story theme, six independent words and their memory story, with Advanced settings closed.](docs/random-words.jpg)](docs/random-words.jpg)

Here’s the story for those six words.

> On our day out, I drew a **tiger** in the **moonlight**.<br>
> You added an **umbrella** and a bag of **sugar**.<br>
> We finished with a **kite** and a **rocket**.

Only the six highlighted words go into that password. Try **Change story** to picture a different scene with the same words in order.

## Start with your own words

Select **Use my own lines** and type one or two made-up lines. Avoid real credentials and private details. With **Full line** selected, entering “Mujhe Kinnaur” uses two of five words. The demo gives `Mujhe_Kinnaur_kal_jana_hai`. This particular example has only three possible completions. Use it for practice.

- **Initials** count as one word. **Two words** uses two. **Clue only** keeps your text outside the password.
- If your line fills the total, the checkbox stays visible but is disabled. Shorten the line or raise the total to make room for random words. **My line only** uses your entire line with no added words.
- Local rules recognize common starts such as “I love” and “Mujhe Kinnaur”. If the result reads awkwardly, try **Clue only**.
- Separators, added digits and added symbols do not use word slots. Your own text contributes no estimated randomness.

## Match a site’s password rules

**Advanced settings** starts open. Collapse it to hide the controls and detailed estimates.

- Choose a space, hyphen, period, underscore or exclamation mark as the **Separator**. Capitalize the first letter where available.
- Choose **Random digits** and **Special characters** independently, from **None** to **10** each. The digits go immediately after the final word, followed by the symbols.
- When you request special characters, edit **Allowed symbols** to keep only punctuation the site accepts. For example, entering `!?` lets Wordroll draw each added symbol from those two choices. Repeats are possible. **Reset** restores the default set.
- This setting applies only to the added symbols. Separators, dates, times and personal text may contain other characters. Check the full password against the site’s rules.

[See the advanced settings example](docs/advanced.jpg) · [How randomness is counted](SECURITY.md#reading-the-estimate)

## How Wordroll compares

Random passphrases and memory tricks have a long history. Here is what we built on.

| Existing approach | What Wordroll adds to that workflow |
| --- | --- |
| [EFF’s dice method](https://www.eff.org/dice) draws random words and encourages you to invent a mnemonic. | Wordroll builds the mnemonic for you and can change the scene without replacing the words. |
| [Bitwarden’s passphrase generator](https://bitwarden.com/passphrase-generator/) offers word count, separator, capitalization and number controls. | Wordroll pairs generation with an on-screen recall exercise and numbered clues. |
| [Passphrases.org](https://passphrases.org/) generates locally and suggests imagining a story. | The offline file includes five cue or story variations, personal clues and themed sentences in English and Hinglish. |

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
