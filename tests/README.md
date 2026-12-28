# Local checks

The app runs by itself. These optional development tests use Node.js 22 or later and Chrome or Chromium. They require no downloaded packages.

From the repository root, run

```sh
node --test tests/wordroll.test.mjs
```

If the test cannot find your browser, set `CHROME_BIN` to its executable path. The test starts a temporary headless browser profile with extensions disabled, uses a private debugging pipe, simulates an offline connection and removes its temporary profile on exit.

The checks cover the content policy, the English word and tag counts, and browser interactions at 320, 390 and 1,150 pixels. They cover all seven themes in both languages, sentence and exact-count modes, personal lines, multiple digits and symbols, allowed-symbol validation and the possibility counts. They also check that recall hides the ending, simulate clipboard writes and verify behavior when the random source fails. The page must request only its local HTML file.

The tests verify that the initial Day out sentence meets the six-word benchmark, that copying preserves its exact tokens, and that all four short forms in each language and theme use three hidden details and display a caution. The story checks use fictional examples for a drawing, repeated abstract words and a short Hinglish scene. They check all word counts from 3 to 10, all five story variations and the original word order. Sentence mode must start with the sentence alone, with only punctuation and line breaks added.

Exact-length checks cover 3–10 word sentences in both languages, all seven themes, personal modes, oversize lines, attached endings and clipboard output. Personal prefixes are tested with totals from 3 to 10. The tests also check connector hints, the counts for distinct names and cities, and switching between sentences and independent words.

The browser checks also switch languages and return to English to confirm that Balanced and Stronger still generate detailed sentences. They cover Custom counts, the independent words option and returning from My line only to Balanced.

The random-word tests cover the visible checkbox with Advanced settings collapsed, switching back to a sentence, exact totals from 3 to 10, and personal lines that fill the total. They verify that selecting a preset keeps generated randomness when a line would fill the preset and that the three-word preview distinguishes random words from a sentence.

These are regression checks. They do not measure memorability, certify security or test every browser.

## Editing the standalone file

The content policy in [Wordroll.html](../Wordroll.html) contains SHA-256 hashes of the exact script and style bodies, including surrounding whitespace. After reviewing an edit to either block, compute its new UTF-8 SHA-256 digest in Base64 and update the matching policy entry. Keep LF line endings. Run the tests and check a fresh copy offline before releasing it.
