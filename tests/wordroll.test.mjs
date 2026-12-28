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
  set('count',6);
  const possibilities = el('possibilities').textContent;
  tap('editLines');
  el('lines').value = 'Chalo Goa chalein';
  el('lines').dispatchEvent(new Event('input'));
  tap('initials');
  tap('applyLines');
  if (!phrase().startsWith('CGc') || el('possibilities').textContent !== possibilities) return 'personal prefix';
  for (const sep of [' ', '_', '-', '.', '!']) {
    set('sep',sep);
    tap('digit');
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
  tap('digit');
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
  tap('english');
  set('preset','standard');
  return 'ok';
}
