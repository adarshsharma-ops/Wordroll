import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';

const app = new URL('../Wordroll.html', import.meta.url);
const html = readFileSync(app, 'utf8').replaceAll('\r\n', '\n');

test('the content policy pins the embedded code and denies connections', () => {
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  for (const directive of ['default-src', 'connect-src', 'object-src', 'base-uri', 'form-action']) {
    assert.ok(policy.split(';').some(rule => rule.trim() === directive + " 'none'"));
  }
  for (const tag of ['style', 'script']) {
    const block = html.split('<' + tag + '>')[1].split('</' + tag + '>')[0];
    const hash = createHash('sha256').update(block).digest('base64');
    assert.ok(policy.split(';').some(rule => rule.trim() === tag + "-src 'sha256-" + hash + "'"));
  }
  assert.doesNotMatch(html, /<(script|img|iframe|link)\b[^>]*\b(src|href)\s*=/i);
});

test('English words and grammar tags align', () => {
  const embedded = name => html.split('const ' + name + ' = ' + String.fromCharCode(96))[1].split(String.fromCharCode(96))[0];
  const words = embedded('list').trim().split(/\s+/);
  assert.equal(words.length, 7776);
  assert.equal(new Set(words).size, words.length);
  assert.match(embedded('tags').replace(/\s/g, ''), /^[HNMPUADVIX]{7776}$/);
});

// Run the actual file in a temporary browser profile with no external packages.
// The pipe belongs only to this child process. No debugging port is opened.
test('offline browser workflows', {timeout: 45000}, async () => {
  const chrome = process.env.CHROME_BIN || [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    join(process.env.PROGRAMFILES || '', 'Google', 'Chrome', 'Application', 'chrome.exe')
  ].find(p => existsSync(p));
  assert.ok(chrome && existsSync(chrome), 'Set CHROME_BIN to your Chrome or Chromium executable.');
  const profile = mkdtempSync(join(tmpdir(), 'wordroll-test-'));
  const browser = spawn(chrome, [
    '--headless', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-background-networking', '--disable-component-update', '--disable-sync',
    '--host-resolver-rules=MAP * ~NOTFOUND', '--user-data-dir=' + profile,
    '--remote-debugging-pipe', 'about:blank'
  ], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe']});
  const exited = once(browser, 'exit');
  const pending = new Map(), requests = [];
  let id = 0, sessionId, buffer = '', errors = 0;
  browser.stdio[4].setEncoding('utf8').on('data', data => {
    buffer += data;
    while (buffer.includes('\0')) {
      const end = buffer.indexOf('\0');
      const response = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end+1);
      if (response.id) pending.get(response.id)?.(response);
      if (response.method === 'Network.requestWillBeSent') requests.push(response.params.request.url);
      if (response.method === 'Runtime.exceptionThrown') errors++;
    }
  });
  function send(method, params = {}) {
    const key = ++id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(key);
        reject(new Error('Timed out waiting for ' + method));
      }, 8000);
      pending.set(key, response => {
        clearTimeout(timer);
        pending.delete(key);
        if (response.error) reject(new Error(response.error.message));
        else resolve(response.result);
      });
      browser.stdio[3].write(JSON.stringify({id:key, method, params, sessionId}) + '\0');
    });
  }

  try {
    const {targetId} = await send('Target.createTarget', {url:'about:blank'});
    ({sessionId} = await send('Target.attachToTarget', {targetId, flatten:true}));
    await send('Network.enable');
    await send('Runtime.enable');
    await send('Network.emulateNetworkConditions', {
      offline:true, latency:0, downloadThroughput:0, uploadThroughput:0
    });
    await send('Page.navigate', {url:app.href});
    for (let i = 0; i < 60; i++) {
      const state = await send('Runtime.evaluate', {
        expression:"document.readyState === 'complete' && !!document.getElementById('phrase')"
      });
      if (state.result.value) break;
      await wait(50);
    }
    for (const width of [320, 390, 1150]) {
      await send('Emulation.setDeviceMetricsOverride', {
        width, height:900, deviceScaleFactor:1, mobile:width<600
      });
      const result = await send('Runtime.evaluate', {
        expression:'(' + exerciseApp.toString() + ')()', awaitPromise:true, returnByValue:true
      });
      // Only assertion names cross the pipe. Generated words stay inside the page.
      assert.equal(result.result.value, 'ok', 'Browser check at ' + width + 'px failed');
    }
    assert.ok(requests.length === 1 && requests[0] === app.href, 'Unexpected page request');
    assert.equal(errors, 0);
  } finally {
    browser.kill();
    await exited;
    rmSync(profile, {recursive:true, force:true, maxRetries:5, retryDelay:150});
  }
});

async function exerciseApp() {
  const el = id => document.getElementById(id);
  const tap = id => el(id).click();
  const set = (id, value) => {
    el(id).value = String(value);
    el(id).dispatchEvent(new Event('change'));
  };
  const phrase = () => el('phrase').textContent;
  const marks = () => Array.from(el('storyText').querySelectorAll('mark'), m => m.textContent);
  const possibilities = () => BigInt(el('possibilities').textContent.replaceAll(',', ''));
  const allow = symbols => {
    el('allowedSymbols').value = symbols;
    el('allowedSymbols').dispatchEvent(new Event('input'));
  };
  const fits = () => document.documentElement.scrollWidth <= innerWidth;
  // Never write a test value to the operating system clipboard.
  let copied = '';
  Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{
    writeText: async value => { copied = value; }
  }});
  if (navigator.onLine || !el('advanced').open) return 'initial state';
  tap('english');
  set('preset','standard');
  if (marks().length !== 6 || el('bits').textContent !== '77.5 bits') return 'English baseline';
  if (el('digit').value !== '0' || el('symbols').value !== '0' || el('allowedSymbols').offsetWidth) return 'optional defaults';
  const defaults = el('allowedSymbols').value;
  const base = 7776n ** 6n;
  set('sep',' ');
  const themes = ['trip','meal','movie','cricket','picnic','concert'];
  if (!el('theme').offsetWidth || !Array.from(el('count').options).some(o => o.text === 'Sentence')) return 'English theme control';
  const themesSeen = new Set();
  const english = phrase();
  for (const theme of themes) {
    set('theme',theme);
    if (el('theme').value !== theme || phrase() !== english || marks().join(' ') !== english) return 'English story theme';
    themesSeen.add(el('storyText').textContent);
  }
  if (themesSeen.size !== themes.length) return 'distinct themes';
  const totals = new Map();
  for (const lang of ['english','hinglish']) {
    tap(lang);
    set('count','auto');
    for (const preset of ['standard','strong']) {
      set('preset',preset);
      for (const theme of themes) {
        set('theme',theme);
        const original = phrase();
        if (el('theme').value !== theme || !el('theme').offsetWidth || el('count').value !== 'auto' ||
            el('preset').value !== preset || el('rating').textContent !== 'Strong') return 'themed sentence';
        if (lang === 'english' && !original.startsWith('On ')) return 'English sentence';
        if (original.includes(':') !== (preset === 'strong')) return 'sentence time';
        const key = theme + preset;
        if (lang === 'english') totals.set(key, possibilities());
        else if (totals.get(key) !== possibilities()) return 'same pools in both languages';
        const variants = new Set();
        for (let i=0;i<5;i++) {
          if (!fits() || phrase() !== original || marks().join(' ') !== original) return 'sentence order';
          variants.add(el('storyText').textContent);
          tap('newStory');
        }
        if (variants.size !== 5) return 'sentence variations';
      }
    }
    for (const count of [3, 6, 10]) {
      set('count',count);
      const original = phrase();
      for (const theme of themes) {
        set('theme',theme);
        if (lang === 'hinglish' && !el('modeHint').textContent.includes(el('theme').selectedOptions[0].text.toLowerCase())) return 'theme hint';
        for (let i=0;i<5;i++) {
          if (marks().length !== count || marks().join(' ') !== original || phrase() !== original) return 'exact theme count';
          tap('newStory');
        }
      }
    }
  }
  tap('english');
  set('preset','standard');
  set('theme','any');
  for (const [digits, symbols] of [[1,0], [0,2], [3,2], [10,10]]) {
    set('digit',digits);
    set('symbols',symbols);
    tap('roll');
    const original = phrase();
    const ending = original.slice(-digits-symbols);
    const choices = base * 10n ** BigInt(digits) * BigInt(new Set(defaults).size) ** BigInt(symbols);
    if (!/^\d*$/.test(ending.slice(0,digits)) || ![...ending.slice(digits)].every(c => defaults.includes(c))
        || !/[a-z]$/i.test(original.slice(0,-ending.length))) return 'exact ending';
    if (!fits() || el('length').textContent !== original.length + ' characters') return 'ending layout';
    if (possibilities() !== choices || el('bits').textContent !== Math.log2(Number(choices)).toFixed(1) + ' bits') return 'ending choices';
    tap('newStory');
    if (phrase() !== original || marks().join('') !== original.replaceAll(' ','')) return 'ending in story';
  }
  if (!el('allowedSymbols').offsetWidth) return 'symbol options';
  for (const invalid of ['', ' ', '#a', '1', '💥']) {
    allow(invalid);
    if (!el('copy').disabled || el('allowedSymbols').getAttribute('aria-invalid') !== 'true') return 'invalid symbols';
  }
  set('symbols',0);
  if (el('allowedSymbols').value !== defaults || el('copy').disabled) return 'discard malformed symbols';
  set('symbols',10);
  allow('@@$');
  tap('roll');
  if (!/\d{10}[@$]{10}$/.test(phrase()) || el('copy').disabled || possibilities() !== base * 20n ** 10n) return 'distinct symbols';
  for (const symbol of ['$', '@', '<']) {
    allow(symbol);
    if (!phrase().endsWith(symbol.repeat(10)) || !marks().join('').endsWith(symbol.repeat(10))
        || possibilities() !== base * 10n ** 10n) return 'literal story symbols';
  }
  allow(defaults);
  set('symbols',0);
  set('digit',0);
  if (possibilities() !== base || marks().join(' ') !== phrase()) return 'remove ending';
  el('advanced').querySelector('summary').click();
  tap('hinglish');
  for (const theme of ['trip','meal']) {
    set('theme',theme);
    for (const level of ['easy','standard','strong']) {
      set('preset',level);
      const expected = level === 'easy' ? 5 : (theme === 'trip' ? 17 : 16) + (level === 'strong' ? 3 : 0);
      if (marks().length !== expected || el('count').value !== 'auto') return 'pattern';
      for (let count=3; count<=10; count++) {
        set('count',count);
        if (!fits() || marks().length !== count || el('preset').value !== 'custom') return 'exact count';
        if (el('advanced').open || !el('count').offsetWidth) return 'settings';
        const original = phrase();
        const scenes = new Set();
        for (let i=0; i<5; i++) {
          if (phrase() !== original || marks().join(el('sep').value) !== original) return 'word order';
          scenes.add(el('storyText').textContent);
          tap('newStory');
        }
        if (scenes.size !== 5) return 'scene variation';
        set('count','auto');
        if (marks().length !== expected || el('preset').value !== level) return 'restore pattern';
      }
    }
  }
  el('advanced').open = true;
  set('theme','trip');
  set('preset','standard');
  set('digit',4);
  set('symbols',3);
  allow('@$');
  const travel = phrase();
  if (!/hai\d{4}[@$]{3}$/.test(travel)) return 'Hinglish ending';
  tap('practice');
  tap('clues');
  // The last word is a fixed connector. Showing it must not reveal its ending.
  if (/hai\d|[@$]/.test(phrase() + el('storyText').textContent)) return 'ending exposed in clues';
  tap('show');
  if (phrase() !== travel) return 'Hinglish restore';
  set('count',6);
  const beforeLines = possibilities();
  tap('editLines');
  el('lines').value = 'Chalo Goa chalein';
  el('lines').dispatchEvent(new Event('input'));
  tap('initials');
  tap('applyLines');
  if (!phrase().startsWith('CGc') || possibilities() !== beforeLines || !/\d{4}[@$]{3}$/.test(phrase())) return 'personal prefix';
  for (const sep of [' ', '_', '-', '.', '!']) {
    set('sep',sep);
    if (!/\d{4}[@$]{3}$/.test(phrase())) return 'separator and ending';
    await navigator.clipboard.writeText('');
    tap('copy');
    await Promise.resolve();
    if (!copied || copied !== phrase()) return 'simulated copy';
    tap('practice');
    if (!el('storyText').hidden || el('storyText').textContent) return 'conceal story';
    tap('clues');
    if (marks().length || !el('storyText').querySelector('.gap')) return 'clues';
    tap('next');
    if (marks().length !== 1) return 'reveal next';
    tap('show');
    if (phrase() !== copied) return 'restore phrase';
  }
  tap('english');
  set('preset','standard');
  tap('editLines');
  el('lines').value = 'Under the bright sky';
  el('lines').dispatchEvent(new Event('input'));
  tap('full');
  set('extra','0');
  if (!el('preview').textContent.includes('4 digits + 3 symbols')) return 'ending preview';
  tap('applyLines');
  if (!/sky\d{4}[@$]{3}$/.test(phrase()) || possibilities() !== 80000n) return 'personal line ending';
  allow('!');
  set('digit',0);
  if (possibilities() !== 1n || el('bits').textContent !== 'No randomness') return 'fixed ending';
  tap('resetSymbols');
  if (el('allowedSymbols').value !== defaults) return 'reset symbols';
  tap('editLines');
  set('extra','auto');
  set('lineSep','_');
  tap('applyLines');
  if (el('count').value !== 'auto' || !phrase().includes('On_') || !fits()) return 'English sentence with line';
  tap('practice');
  allow('');
  allow('@');
  if (!el('copy').hidden || !el('storyText').hidden) return 'conceal after invalid input';
  tap('show');
  tap('clear');
  if (!el('copy').disabled || el('storyText').textContent || el('lines').value) return 'clear';
  const originalRng = crypto.getRandomValues;
  try {
    crypto.getRandomValues = () => { throw new Error('test failure'); };
    tap('roll');
    if (!el('copy').disabled || el('message').hidden) return 'missing randomness';
  } finally {
    crypto.getRandomValues = originalRng;
  }
  tap('roll');
  if (el('copy').disabled) return 'recovery after missing randomness';
  allow(defaults);
  set('digit',0);
  set('symbols',0);
  tap('english');
  set('count',6);
  set('preset','standard');
  return 'ok';
}
