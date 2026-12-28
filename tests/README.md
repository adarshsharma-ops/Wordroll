# Local checks

The app runs by itself. These optional development tests use Node.js 22 or later and Chrome or Chromium. They require no downloaded packages.

From the repository root, run

```sh
node --test tests/wordroll.test.mjs
```

If the test cannot find your browser, set `CHROME_BIN` to its executable path. The test starts a temporary headless browser profile with extensions disabled, uses a private debugging pipe, simulates an offline connection and removes its temporary profile on exit.

The checks cover the content policy, the English word and tag counts, and browser interactions at 320, 390 and 1,150 pixels. They cover all six themes in both languages, sentence and exact-count modes, personal lines, multiple digits and symbols, allowed-symbol validation and the possibility counts. They also check that recall hides the ending, simulate clipboard writes and verify behavior when the random source fails. The page must request only its local HTML file.

These are regression checks. They do not measure memorability, certify security or test every browser.

## Editing the standalone file

The content policy in [Wordroll.html](../Wordroll.html) contains SHA-256 hashes of the exact script and style bodies, including surrounding whitespace. After reviewing an edit to either block, compute its new UTF-8 SHA-256 digest in Base64 and update the matching policy entry. Keep LF line endings. Run the tests and check a fresh copy offline before releasing it.
