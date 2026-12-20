// 실제 앱 스크립트를 가짜 DOM 위에서 실행하는 테스트 도구.
// load({ today, store, pronunciation }) → { ctx, main, store, click, html, data, words }
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const scripts = ['words.js', 'examples.js', 'translations.js', 'visuals.js', 'stages.js', 'pos.js', 'advanced-content.js',
  'course-800.js', 'advanced-900-content.js', 'course-900.js', 'advanced-990-content.js', 'course-990.js', 'app.js'];

function load({ today = '2026-12-13', store: initial = null, pronunciation } = {}) {
  const any = () => new Proxy(function () {}, {
    get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any(),
    set: () => true, apply: () => any(),
  });
  const main = new Proxy({ innerHTML: '', querySelector: sel => sel === '[data-translation]' ? null : any() }, {
    get: (t, k) => k in t ? t[k] : any(), set: (t, k, v) => { t[k] = v; return true; },
  });
  const strip = { innerHTML: '' };
  const handlers = {};
  const document = {
    querySelector: sel => sel === '#main' ? main : sel === '#progress-strip' ? strip : any(),
    querySelectorAll: () => [], getElementById: () => any(),
    addEventListener: (type, fn) => { const before = handlers[type]; handlers[type] = before ? event => { before(event); fn(event); } : fn; }, hidden: false,
  };
  const store = { 'word-rally-v1': initial ? JSON.stringify(initial) : null };
  const RealDate = Date;
  const base = new RealDate(`${today}T12:00:00+09:00`).getTime();
  class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [base])); } static now() { return base; } }
  // 가짜 시계: setTimeout은 예정 시각 순서대로 runTimers에서 실행된다.
  let now = 0;
  let nextId = 1;
  const timers = new Map();
  const ctx = {
    document, console, Intl, JSON, Promise, Map, Set, Object, Array, String, Number, AbortController, setImmediate, btoa,
    Math: Object.assign(Object.create(Math), { random: () => 0.99999 }),
    Date: FakeDate,
    setTimeout: (fn, ms = 0) => { const id = nextId++; timers.set(id, { fn, at: now + ms }); return id; },
    clearTimeout: id => timers.delete(id),
    performance: { now: () => now },
    localStorage: { getItem: k => store[k], setItem: (k, v) => { store[k] = v; } },
    Audio: function () {
      // play() 직후 'ended'를 보내는 가짜 오디오.
      const listeners = {};
      return {
        addEventListener: (type, fn, opts = {}) => {
          (listeners[type] ||= []).push(fn);
          opts.signal?.addEventListener?.('abort', () => { listeners[type] = (listeners[type] || []).filter(f => f !== fn); });
        },
        removeAttribute() {}, pause() {},
        // 무음(쉬는 시간)은 화면이 켜져 있으면 가짜 시계의 타이머가, 꺼져 있으면 ended가 끝낸다.
        play() { if (String(this.src).startsWith('data:audio/wav') && !document.hidden) return Promise.resolve(); setImmediate(() => (listeners.ended || []).splice(0).forEach(fn => fn())); return Promise.resolve(); },
      };
    },
  };
  ctx.window = ctx;
  ctx.scrollTo = () => {};
  ctx.addEventListener = () => {};
  ctx.location = { origin: '', pathname: '/' };
  ctx.RALLY_PRONUNCIATION = pronunciation || { get: async () => { throw new Error('no audio'); }, preload: async () => {} };
  vm.createContext(ctx);
  for (const file of scripts) {
    const full = path.join(root, file);
    if (fs.existsSync(full)) vm.runInContext(fs.readFileSync(full, 'utf8'), ctx, { filename: file });
  }
  const click = dataset => handlers.click({ target: { closest: () => ({ dataset, disabled: false, setAttribute() {} }) } });
  const flush = async () => { for (let i = 0; i < 5; i++) await new Promise(r => setImmediate(r)); };
  // steps번 동안 가장 이른 타이머를 하나씩 실행한다.
  const runTimers = async (steps = 1) => {
    await flush();
    for (let i = 0; i < steps; i++) {
      const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      timers.delete(next[0]);
      now = Math.max(now, next[1].at);
      next[1].fn();
      await flush();
    }
  };
  return {
    ctx, main, store, click, handlers, runTimers, flush,
    html: () => main.innerHTML,
    strip: () => strip.innerHTML,
    data: () => JSON.parse(store['word-rally-v1'] || '{}'),
  };
}

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` — ${detail}`}`);
  if (!ok) failures += 1;
}
process.on('exit', () => { if (failures) process.exitCode = 1; });

module.exports = { load, check };
