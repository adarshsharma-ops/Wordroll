# Security and privacy in Wordroll

Wordroll generates and rehearses passphrases in a local HTML page. Its design assumes that you trust the downloaded file, your device and the browser opening it. It has not undergone an independent security audit.

## Where information goes

| Step | What the page does | What still matters |
| --- | --- | --- |
| Open the file | Runs embedded HTML, CSS and JavaScript. All word lists and story patterns are inside the file. | Downloading from GitHub is a separate network activity. Check the source and release you trust. |
| Generate | Calls the browser’s Web Crypto API. The story uses built-in rules. There is no backend, telemetry, model call or remote asset request. | The browser, extensions and operating system can see page content. |
| Add personal lines | Keeps input in page memory. Displays user-supplied text through text nodes and form values. The editor requests that autocomplete and spellcheck be disabled. | Avoid private facts and real credentials. Browser settings, input methods and extensions are outside the page’s control. |
| Practice or switch tabs | Hides the password and story. Practice can reveal selected words and numbered clues. Switching away also discards an open editor draft. | Hiding is reversible. A person with device access can reveal the result. The story and clues can disclose the password. |
| Copy | Writes the formatted password to the system clipboard only when you select **Copy password**. | The clipboard may retain or sync it. Type into a trusted destination directly if clipboard exposure is a concern. |
| Clear or leave | **Clear** drops the current result and personal lines from the page. The page also clears its state on the browser’s `pagehide` event. It uses no cookies, web storage or password database. | JavaScript cannot guarantee memory erasure. Clear cannot remove a clipboard entry, screen recording, browser snapshot or external copy. |

## How we reduced the attack surface

**One local file.** No server receives password material. There is no login, dependency installer, remote word list, third-party JavaScript or update service in the runtime. You decide when to download a newer version. This also means fixes do not arrive automatically.

**A restrictive content policy.** The page starts with `default-src 'none'` and allows its embedded script and stylesheet by SHA-256 hash. It explicitly blocks script-initiated network connections, form submission, objects and changes to the base URL. Personal text is rendered as text, never as HTML. These are defense-in-depth measures. Anyone able to replace the file can also replace its policy and hashes. See [MDN’s guide to CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) and [connection restrictions](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/connect-src).

**Randomness comes from the browser.** For each choice, `randomIndex` requests an unsigned 16-bit value from [crypto.getRandomValues](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues). It accepts only a range evenly divisible by the number of choices, then maps the sample to an index. This gives each index the same number of accepted input values. If secure randomness is unavailable or the built-in list checks fail, Wordroll clears the result and displays an error. There is no fallback to `Math.random`.

**The words come before the story.** The story engine receives the chosen words in order. It can vary a scene without redrawing a password. The story contains those words, so storing or sharing it can expose the password.

## Reading the estimate

The estimate counts the available random choices for the selected recipe. It assumes the observer knows the algorithm, settings, word lists and any personal input. The bits shown are the base-two logarithm of that count.

- The default Balanced Day out sentence draws two distinct first names, two distinct surnames, three distinct menu items, a verb, a timing, an activity, a place and a date. Each set of distinct choices is drawn in order without replacement. The count is `512 × 511 × 256 × 255 × 256 × 255 × 254 × 4 × 2 × 16 × 32 × 365`, about 78.5 bits before optional extras. Stronger adds a third first name and surname plus a time. The same choices are used in English and Hinglish.
- Short phrase selects one of four sentence patterns per theme and three random details. Day out, for example, gives `4 × 512 × 16 × 32 = 1,048,576` choices, or 20 bits. The extra connecting words add no randomness. Use short phrases for practice.
- In sentence mode with **Total words** set to **3**, each language and theme has its own three word lists. The English Day out pattern has 512 names, 8 verbs and 16 activities. It yields just 65,536 possibilities before optional endings. Some patterns have fewer choices. Use them for practice only.
- A numeric total includes words supplied by the user. Only the remaining slots draw random words. For example, with two supplied words and a total of three, only the last slot contributes randomness before optional endings. A line that fills all slots has no random words. The checkbox is disabled until a slot is available. When a Balanced or Stronger preset would leave no room for random words, Wordroll keeps the line and adds a generated sentence.
- For 4–10 words, each theme and language has an exact-length sentence pattern. Wordroll draws the variable words from the relevant lists. Fixed grammar contributes no randomness. When two names, cities or foods come from the same list, the first choice is unavailable for the second. Names supplied in the user's line are excluded from the generated names. The number of words alone does not determine the strength of these sentences.
- With **Use independent random words** enabled, the numeric total can be 3–10. Each unsupplied English word is a separate draw. For example, with 6 words and no personal prefix, English draws six times from the 7,776-entry [EFF Long Wordlist](https://www.eff.org/dice), allowing repeats. This gives `7,776⁶` possible ordered draws, about 77.5 bits.
- Hinglish random words use their own pools. Other Balanced and Stronger sentences count dates, names, destinations, food and venue components, plus times for Stronger. Where choices must differ, the remaining pool shrinks. Fixed connecting words add no randomness.
- Initials, familiar words, personal lines, separators, capitalization and scene choice receive no extra credit. A personal line by itself has no generated randomness.
- The optional ending adds `d` independent digits and `s` independent symbols, in that order. The multiplier is `10^d × k^s`, where `k` is the number of distinct allowed symbols. Characters can repeat. A single allowed symbol adds no randomness. Wordroll accepts printable ASCII punctuation, deduplicates it and rejects an empty set when symbols are enabled. The separator, personal text and any characters within a sentence are independent of that setting.
- The **Strong** label compares the random word or sentence choices with the six-word English baseline before any optional digits and symbols. It is a product heuristic. Site truncation, normalization, storage practices, reuse and human selection can all affect real-world security. The count cannot predict a cracking time.

For important accounts, use a fresh unique password and check the site accepts the full length and format. Do not rely on short examples or a personal sentence alone. Wordroll is a generator and practice tool. It has no vault, autofill or recovery service.

## Verify the download

For a tagged release, download `Wordroll.html` and `SHA256SUMS.txt` from the same [release](https://github.com/adarshsharma-ops/Wordroll/releases). Compare the app’s digest with the entry for that version. A newer copy from the main branch can differ from a tagged release.

**macOS**

```sh
shasum -a 256 Wordroll.html
```

**Linux**

```sh
sha256sum Wordroll.html
```

**Windows PowerShell**

```powershell
Get-FileHash -Algorithm SHA256 .\Wordroll.html
```

A matching checksum detects a changed download relative to the published file. It cannot establish authenticity if the source and checksum were both replaced.

## Reporting a security concern

Please use [GitHub’s private vulnerability reporting form](https://github.com/adarshsharma-ops/Wordroll/security/advisories/new). Include the version, browser, operating system and steps using invented examples. Never submit real passwords, memory stories, personal lines or clipboard contents.
