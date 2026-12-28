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
  const story = () => el('storyText').textContent;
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
  // Both languages offer random words right from the initial sentence.
  el('advanced').open = false;
  for (const lang of ['english','hinglish']) {
    tap(lang);
    const first = lang === 'english' ? 6 : 8;
    if (el('independent').checked || !el('independent').offsetWidth || el('independent').disabled ||
        el('advanced').contains(el('independent')) || !fits()) return 'random option hidden';
    for (const level of ['standard','strong']) {
      set('preset',level);
      const count = level === 'standard' ? first : first + 2;
      tap('independent');
      if (!el('independent').checked || el('count').value !== String(count) ||
          el('cueLabel').textContent !== 'Memory story' || marks().length !== count ||
          (lang === 'english' && possibilities() !== 7776n ** BigInt(count))) return 'random from preset';
      tap('independent');
      if (el('independent').checked || el('count').value !== 'auto' || el('preset').value !== level ||
          el('cueLabel').textContent !== 'Memory cue' || el('rating').textContent !== 'Strong') return 'restore preset';
    }
    set('count','short');
    tap('independent');
    if (!el('independent').checked || marks().length !== first) return 'random from short';
    tap('independent');
    if (el('count').value !== 'short') return 'restore short';
    tap('independent');
    for (let n=3; n<=10; n++) {
      set('count',n);
      if (!el('independent').checked || marks().length !== n || !fits() ||
          (lang === 'english' && possibilities() !== 7776n ** BigInt(n))) return 'random exact total';
    }
    tap('independent');
    if (el('count').value !== '10' || el('cueLabel').textContent !== 'Memory cue') return 'keep chosen total';
    set('count',3);
    tap('independent');
    if (marks().length !== 3 || el('shortNote').hidden || el('cueLabel').textContent !== 'Memory story') return 'three random words';
    tap('independent');
    if (marks().length !== 3 || el('cueLabel').textContent !== 'Memory cue') return 'three word sentence';
    set('preset','standard');
  }
  tap('english');
  el('advanced').open = true;
  const dayCount = 512n*511n*256n*255n * 256n*255n*254n * 16n*32n*4n*2n*365n;
  if (el('count').value !== 'auto' || el('preset').value !== 'standard' || el('theme').value !== 'day' ||
      el('rating').textContent !== 'Strong' || possibilities() !== dayCount || dayCount < 7776n**6n ||
      !phrase().startsWith('On ') || story().split('\n').length !== 3) return 'balanced sentence first';
  for (const level of ['strong','standard']) {
    set('preset',level);
    const choices = possibilities();
    tap('hinglish');
    tap('english');
    if (el('preset').value !== level || el('count').value !== 'auto' ||
        possibilities() !== choices || el('rating').textContent !== 'Strong') return 'language round trip';
  }
  set('count',6);
  tap('hinglish');
  tap('english');
  if (el('preset').value !== 'custom' || marks().length !== 6) return 'custom round trip';
  tap('independent');
  set('preset','strong');
  if (!el('independent').checked || possibilities() !== 7776n ** 8n) return 'independent stronger';
  tap('independent');
  if (el('preset').value !== 'custom' || marks().length !== 8 || el('count').value !== '8') return 'keep length after independent';
  tap('independent');
  tap('english');
  set('preset','standard');
  if (marks().length !== 6 || el('bits').textContent !== '77.5 bits') return 'English baseline';
  if (el('digit').value !== '0' || el('symbols').value !== '0' || el('allowedSymbols').offsetWidth) return 'optional defaults';
  const defaults = el('allowedSymbols').value;
  const base = 7776n ** 6n;
  set('sep',' ');
  // Use fictional fixtures only in this temporary offline test profile.
  const example = 'tiger moonlight umbrella sugar kite rocket';
  const list = document.querySelector('script').textContent.split('const list = ' + String.fromCharCode(96))[1]
    .split(String.fromCharCode(96))[0].trim().split(/\s+/);
  const rng = crypto.getRandomValues;
  function sample(indices, action) {
    try {
      crypto.getRandomValues = buffer => {
        if (!indices.length || indices[0] < 0) throw new Error('Bad test fixture');
        buffer[0] = indices.shift();
        return buffer;
      };
      action();
    } finally {
      crypto.getRandomValues = rng;
    }
  }
  set('count','auto');
  set('theme','day');
  sample([443,13,1,2,0,31,206,0,1,0,1,133], () => tap('roll'));
  const outing = 'On 14May Riya Sen and Aman Roy shared chai dosa and jalebi after hiking near Kinnaur';
  if (phrase() !== outing || story() !== 'On 14May, Riya Sen and Aman Roy\nshared chai, dosa and jalebi\nafter hiking near Kinnaur.') return 'readable outing';
  tap('copy');
  await Promise.resolve();
  if (copied !== outing) return 'cue punctuation in copied sentence';
  tap('practice');
  tap('clues');
  if (el('storyText').querySelectorAll('.gap').length !== 12) return 'outing details visible';
  tap('show');
  set('count',6);
  if (!el('independent').checked) tap('independent');
  set('preset','standard');
  set('theme','any');
  sample([...example.split(' ').map(word => list.indexOf(word)), 0], () => tap('roll'));
  if (phrase() !== example || story() !== 'I drew a tiger in the moonlight.\nYou added an umbrella and a bag of sugar.\nWe finished with a kite and a rocket.') return 'single drawing';
  tap('practice');
  tap('clues');
  if (marks().length || el('storyText').querySelectorAll('.gap').length !== 6 ||
      example.split(' ').some(word => story().includes(word))) return 'drawing gaps';
  tap('show');
  tap('newStory');
  if (phrase() !== example || marks().join(' ') !== example || possibilities() !== base) return 'same drawing words';
  sample([...Array(6).fill(list.indexOf('ability')), 0], () => tap('roll'));
  if (!story().includes('crossword') || marks().length !== 6 || !marks().every(word => word === 'ability')) return 'abstract or repeated words';
  tap('roll');
  const themes = ['day','trip','meal','movie','cricket','picnic','concert'];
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
        // The sentence stands on its own, with punctuation and short lines only.
        const plain = story().replace(/[,.]/g,'').replace(/\s+/g,' ');
        if (plain !== original || story().split('\n').length < 3) return 'extra plot in sentence mode';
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
    for (let count=3; count<=10; count++) {
      set('count',count);
      if (el("independent").checked) return "unexpected independent mode";
      for (const theme of themes) {
        set('theme',theme);
        const original = phrase();
        if (original.split(' ').length !== count || story() !== original + '.' || el('cueLabel').textContent !== 'Memory cue' ||
            el('rating').textContent !== 'Easier to guess' || !/^[a-zA-Z ]+$/.test(original)) return 'numbered sentence';
        tap('copy');
        await Promise.resolve();
        if (copied !== original) return 'numbered copy';
        tap('practice');
        tap('clues');
        const gaps = el('storyText').querySelectorAll('.gap').length;
        if (gaps < 1 || gaps + marks().length !== count) return 'numbered gaps';
        tap('show');
        const stories = new Set();
        if (count > 3 && !el('modeHint').textContent.includes(count + ' words total')) return 'total hint';
        for (let i=0;i<5;i++) {
          if (marks().length !== count || marks().join(' ') !== original || phrase() !== original) return 'exact theme count';
          stories.add(story());
          const lines = story().split('\n');
          if (!fits() || lines.length > 4 || lines.some(line => line.split(/\s+/).length > 20)) return 'long story';
          tap('newStory');
        }
        if (stories.size !== 5) return 'five short scenes';
      }
    }
  }

  tap('english');
  set('theme','day');
  sample([443,0,0,1], () => set('count',5));
  if (phrase() !== 'Riya loves hiking near Kinnaur' || possibilities() !== 512n * 5n * 16n * 32n) return 'day out with five words';
  tap('practice');
  tap('clues');
  if (marks().join(' ') !== 'near' || el('storyText').querySelectorAll('.gap').length !== 4) return 'fixed word hint';
  tap('show');
  set('theme','trip');
  set('count',9);
  if (possibilities() !== 512n * 511n * 3n * 128n * 127n * 5n) return 'distinct names and cities';
  const tripWords = phrase().split(' ');
  if (tripWords[0] === tripWords[2] || tripWords[5] === tripWords[7]) return 'repeated trip details';
  tap('hinglish');
  set('theme','trip');
  sample([443,16], () => set('count',5));
  if (phrase() !== 'Riya ko Kinnaur jana hai' || possibilities() !== 512n * 128n) return 'five word Hinglish';
  set('digit',2);
  set('symbols',2);
  allow('@$');
  tap('practice');
  tap('clues');
  if (/@|\$|\d\d/.test(el('storyText').textContent.replace(/\s/g,'').replace(/1ko3/,'').replace('end',''))) return 'numbered suffix leak';
  tap('show');
  set('symbols',0);
  set('digit',0);
  allow(defaults);

  const threeExamples = {
    english: ['Aamir loves hiking', 'Aamir visits Delhi', 'Aamir orders chai',
      'Aamir watches comedies', 'Aamir loves cricket', 'Aamir packs popcorn', 'Aamir loves jazz'],
    hinglish: ['Chalo hiking karein', 'Chalo Delhi chalein', 'Aamir chai lao',
      'Chalo comedies dekhein', 'Chalo cricket dekhein', 'Chalo popcorn khayein', 'Chalo jazz sunein']
  };
  for (const lang of ['english','hinglish']) {
    tap(lang);
    set('count',3);
    for (const [i,theme] of themes.entries()) {
      sample([0,0,0], () => set('theme',theme));
      if (phrase() !== threeExamples[lang][i] || story() !== phrase()+'.' ||
          el('rating').textContent === 'Strong' || el('shortNote').hidden) return 'three-word phrase';
      tap('practice');
      tap('clues');
      if (marks().length || el('storyText').querySelectorAll('.gap').length !== 3) return 'three word gaps';
      tap('show');
    }
  }
  set('theme','trip');
  sample([0,16,0], () => set('count',3));
  if (phrase() !== 'Chalo Kinnaur chalein' || possibilities() !== 8n * 128n * 3n) return 'three-word Hinglish trip';
  tap('english');
  set('theme','day');
  sample([443,0,0], () => set('count',3));
  if (phrase() !== 'Riya loves hiking' || possibilities() !== 512n*8n*16n) return 'three-word English activity';
  set('digit',2);
  set('symbols',2);
  allow('@$');
  for (const sep of [' ', '_', '-', '.', '!']) {
    set('sep',sep);
    tap('copy');
    await Promise.resolve();
    if (copied !== phrase() || !copied.startsWith(['Riya','loves','hiking'].join(sep)) ||
        !/\d{2}[@$]{2}$/.test(copied) || copied.split(sep).length !== 3) return 'three words copied with ending';
  }
  set('digit',0);
  set('symbols',0);
  allow(defaults);
  set('sep',' ');
  const writeLine = text => {
    el('lines').value = text;
    el('lines').dispatchEvent(new Event('input'));
  };
  // A preset must not quietly turn a full prefix into the whole password.
  for (const [lang,level,n] of [['english','standard',6], ['english','strong',8], ['hinglish','standard',8]]) {
    tap(lang);
    set('preset',level);
    tap('editLines');
    tap('full');
    set('extra','auto');
    set('lineSep',' ');
    const prefix = 'Our friends brought fruit for the long hike'.split(' ').slice(0,n).join(' ');
    writeLine(prefix);
    tap('applyLines');
    tap('independent');
    if (!el('independent').checked || marks().length !== n+1) return 'personal line random slot';
    set('preset',level);
    if (el('count').value !== 'auto' || el('independent').checked || possibilities() <= 1n ||
        !phrase().startsWith(prefix + ' ') || el('rating').textContent !== 'Strong') return 'preset filled by prefix';
    tap('removeLines');
  }
  tap('english');
  set('preset','standard');
  set('count',3);
  tap('independent');
  tap('editLines');
  writeLine('A small clue');
  tap('clueOnly');
  if (!el('preview').textContent.includes('3 random words')) return 'independent preview';
  tap('discard');
  tap('independent');
  tap('editLines');
  tap('full');
  set('lineSep',' ');
  writeLine('Riya loves');
  if (!el('preview').textContent.includes('1 random word (3 words total)')) return 'two plus one preview';
  sample([0], () => tap('applyLines'));
  if (phrase() !== 'Riya loves hiking' || possibilities() !== 16n) return 'two plus one';
  tap('independent');
  if (marks().length !== 3 || !phrase().startsWith('Riya loves ') || possibilities() !== 7776n) return 'random word after personal line';
  tap('independent');
  tap('editLines');
  writeLine('I love long walks');
  if (!el('applyLines').disabled || !el('preview').textContent.includes('4 words')) return 'full line overflow';
  writeLine('I love hiking');
  tap('applyLines');
  if (phrase() !== 'I love hiking' || possibilities() !== 1n || el('rating').textContent !== 'Personal line') return 'line fills three';
  if (!el('independent').offsetWidth || !el('independent').disabled ||
      !el('modeHint').textContent.includes('higher total')) return 'no random room';
  tap('editLines');
  writeLine('I love long walks');
  set('extra',5);
  tap('applyLines');
  if (marks().length !== 5 || phrase().split(' ').length !== 5 || possibilities() !== 5n ||
      !Array.from(el('count').options).find(option => option.value === '3').disabled) return 'longer line fits new total';
  if (el('independent').disabled) return 'allow random word with space';
  tap('removeLines');
  set('count',3);
  for (const [mode,n] of [['initials',1],['chosen',2],['clueOnly',0]]) {
    tap('editLines');
    writeLine('Riya loves');
    tap(mode);
    tap('applyLines');
    if (phrase().split(' ').length !== 3 || marks().length !== 3 || possibilities() !== [65536n,128n,16n][n]) return 'exact personal count';
    tap('removeLines');
  }

  // Count prefixes in both languages, even when only one generated slot
  // remains. Reopening the editor must not convert a total to extra words.
  for (const language of ['english','hinglish']) {
    tap(language);
    set('theme','day');
    set('count',3);
    tap('editLines');
    writeLine(language === 'english' ? 'Riya loves' : 'Chalo hiking');
    tap('full');
    set('lineSep','_');
    tap('applyLines');
    for (let total = 3; total <= 10; total++) {
      set('count',total);
      tap('roll');
      if (!fits() || marks().length !== total || phrase().split('_').length !== total ||
          el('count').value !== String(total)) return 'personal exact total';
      if (language === 'english' && total === 5 && possibilities() !== 16n * 511n) return 'count fresh words only';
      const result = phrase();
      tap('practice');
      tap('clues');
      if (el('storyText').querySelectorAll('.gap').length + marks().length !== total) return 'personal slots hidden';
      tap('show');
      tap('copy');
      await Promise.resolve();
      if (copied !== result) return 'personal exact copy';
    }
    tap('removeLines');
  }
  set('sep',' ');
  tap('english');

  tap('english');
  set('theme','day');
  set('count',5);
  tap('editLines');
  tap('full');
  writeLine('Kitzsteinhorn is');
  set('lineSep',' ');
  sample([0,0], () => tap('applyLines'));
  if (phrase() !== 'Kitzsteinhorn is perfect for hiking' || possibilities() !== 48n) return 'supplied destination';
  for (let n=4; n<=10; n++) {
    set('count',n);
    if (!phrase().startsWith('Kitzsteinhorn is ') || marks().length !== n) return 'destination phrase length';
  }
  tap('removeLines');
  // Use the same user word in each position-sensitive template and check
  // that fixed connecting words consume slots without adding random choices.
  for (const lang of ['english','hinglish']) {
    tap(lang);
    set('count',4);
    set('sep',' ');
    tap('editLines');
    tap('full');
    set('lineSep',' ');
    writeLine('Riya');
    tap('applyLines');
    for (const topic of themes) {
      set('theme',topic);
      for (let n=4; n<=10; n++) {
        set('count',n);
        const before = phrase();
        if (el('copy').disabled || !before.startsWith('Riya ') || before.split(' ').length !== n ||
            story() !== before + '.' || !fits()) return 'personal phrase grammar ' + lang + topic + n;
      }
    }
    tap('removeLines');
  }
  set('theme','trip');
  sample([0,16,0], () => set('count',4));
  if (phrase() !== 'Mujhe Kinnaur jana hai') return 'four-word Hinglish';
  set('count',7);
  tap('independent');
  if (el('themeTitle').textContent !== 'Story theme' || marks().length !== 7) return 'independent toggle';
  const unchanged = phrase();
  set('theme','picnic');
  if (phrase() !== unchanged) return 'story replaced independent words';
  tap('independent');
  if (el('themeTitle').textContent !== 'Theme' || story() !== phrase() + '.') return 'return to sentence';
  tap('english');
  set('count',3);

  set('theme','trip');
  tap('hinglish');
  set('theme','trip');
  set('count',5);
  tap('editLines');
  tap('full');
  set('lineSep',' ');
  writeLine('Mujhe Kinnaur');
  sample([1], () => tap('applyLines'));
  if (phrase() !== 'Mujhe Kinnaur kal jana hai' || possibilities() !== 3n) return 'Hinglish supplied words';
  tap('removeLines');
  sample([16,12,0], () => set('preset','easy'));
  if (story() !== 'Kinnaur mein meri nazar billi par padi aur maine camera nikala.') return 'short Hinglish action';
  tap('newStory');
  if (marks().join(' ') !== 'Kinnaur mein billi aur camera' || story() !== 'Kinnaur mein humne billi aur camera ki photo li.') return 'Hinglish links';
  tap('english');
  set('count',6);
  if (!el('independent').checked) tap('independent');
  set('preset','standard');
  set('theme','any');
  // All four forms have three variable details. The other words are fixed
  // clues. Use only fixtures inside the browser's temporary offline profile.
  const shortTotals = {day:1048576n, trip:1835008n, meal:4194304n, movie:1048576n,
    cricket:1835008n, picnic:8388608n, concert:4194304n};
  for (const language of ['english','hinglish']) {
    tap(language);
    set('count','short');
    for (const theme of themes) {
      const sentences = new Set();
      for (let form=0; form<4; form++) {
        sample([form,0,0,0], () => set('theme',theme));
        const line = phrase();
        const expected = theme === 'day' && !form
          ? (language === 'english' ? 'Aamir loves hiking near Kitzsteinhorn' : 'Aamir ko Kitzsteinhorn mein hiking pasand hai') : '';
        if (expected && line !== expected) return 'short travel phrase';
        if (el('count').value !== 'short' || el('preset').value !== 'custom' ||
            possibilities() !== shortTotals[theme] || el('rating').textContent !== 'Easier to guess' ||
            el('shortNote').hidden || !el('shortNote').textContent.includes('Balanced')) return 'short phrase warning';
        if (!fits() || marks().length > 10 || marks().join(' ') !== line ||
            story() !== line+'.' || line.includes('{') || /\d/.test(line)) return 'simple standalone line';
        sentences.add(line);
        tap('newStory');
        if (phrase() !== line || marks().join(' ') !== line || !story().endsWith(line+'.')) return 'same short phrase';
        tap('practice');
        tap('clues');
        if (el('storyText').querySelectorAll('.gap').length !== 3) return 'three short details';
        tap('show');
      }
      if (sentences.size !== 4) return 'distinct natural forms';
    }
  }
  set('sep','_');
  set('theme','trip');
  set('digit',2);
  set('symbols',2);
  allow('@$');
  const shortEnding = phrase();
  if (!/_/.test(shortEnding) || !/\d{2}[@$]{2}$/.test(shortEnding) ||
      possibilities() !== shortTotals.trip * 400n) return 'short phrase ending';
  tap('copy');
  await Promise.resolve();
  if (copied !== shortEnding) return 'short phrase copy';
  tap('practice');
  tap('clues');
  if (/[@$]/.test(phrase() + story())) return 'short phrase concealed ending';
  tap('show');
  set('digit',0);
  set('symbols',0);
  allow(defaults);
  set('sep',' ');
  tap('english');
  if (el('count').value !== 'short') return 'keep short mode on language change';
  set('theme','trip');
  tap('editLines');
  el('lines').value = 'My test';
  el('lines').dispatchEvent(new Event('input'));
  tap('full');
  set('extra','short');
  set('lineSep',' ');
  if (!el('preview').textContent.includes('short English phrase')) return 'short personal preview';
  tap('applyLines');
  if (!phrase().startsWith('My test ') || possibilities() !== shortTotals.trip) return 'short personal prefix';
  tap('removeLines');
  set('preset','standard');
  if (el('count').value !== 'auto' || el('rating').textContent !== 'Strong') return 'short to balanced sentence';
  set('count',6);
  if (!el('independent').checked) tap('independent');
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
  tap('independent');
  const beforeLines = possibilities();
  tap('editLines');
  el('lines').value = 'Chalo Goa chalein';
  el('lines').dispatchEvent(new Event('input'));
  tap('initials');
  tap('applyLines');
  if (!phrase().startsWith('CGc') || marks().length !== 7 || possibilities() >= beforeLines || !/\d{4}[@$]{3}$/.test(phrase())) return 'personal prefix';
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
  set('preset','standard');
  if (el('count').value !== 'auto' || !phrase().includes('On') ||
      el('rating').textContent !== 'Strong') return 'my line only to balanced';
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
  set('count','auto');
  set('theme','day');
  set('sep',' ');
  return 'ok';
}
