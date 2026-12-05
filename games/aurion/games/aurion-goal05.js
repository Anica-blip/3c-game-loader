// Repo path: games/aurion/games/aurion-goal05.js
//
// Goal 05 engine (Goal Setting Challenge 05). New file: goal 01's aurion.js, style.css,
// game.html, the shared loader.js, and goals 02 / 03 / 04 are NOT touched.
//
// Same approach as goals 03 and 04: the five series pages (landing, consent, door, We're Done,
// finale) are read live from config/goals.01.json via { "inherit": ... } in goals.05.json.
// Only the sticky-note image on the door is replaced.
//
// Loaded by loader.js through "gameType": "aurion-goal05" in goals.05.json.
// Styles for the new mechanics live in goal-05.css (injected below).
const SVG_NS = 'http://www.w3.org/2000/svg';
const STYLE_FILE = 'goal-05.css';
const NOTE_FONT_URL = 'https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap';

// Same rule as goal 01: a bare filename lives in this game's assets/ folder.
// Added: "../" and "./" pass through (used for ../../shared/diamond.png).
function resolveAssetUrl(url) {
  if (!url) return url;
  if (/^https?:\/\//i.test(url) || url.startsWith('assets/') || url.startsWith('/') ||
      url.startsWith('../') || url.startsWith('./') || url.startsWith('data:')) {
    return url;
  }
  return 'assets/' + url;
}

async function fetchJson(path) {
  const sep = path.includes('?') ? '&' : '?';
  const res = await fetch(`${path}${sep}_cb=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status} loading ${path}`);
  return res.json();
}

function el(tag, cls, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
}

function loadStyle(href, marker) {
  return new Promise((resolve) => {
    if (document.querySelector(`link[data-g5="${marker}"]`)) return resolve();
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    l.setAttribute('data-g5', marker);
    l.onload = resolve;
    l.onerror = () => { console.warn('[goal-05] stylesheet failed to load:', href); resolve(); };
    document.head.appendChild(l);
  });
}

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// ---------------------------------------------------------------------------
// Sound effects. No audio files exist for these yet, so they are synthesised
// in the browser (Web Audio). Any of them can be swapped for a real file by
// putting a URL under "sfx" in goals.05.json, e.g. "sfx": { "cheer": "https://..." }
// ---------------------------------------------------------------------------
function createSfx(config) {
  const urls = config.sfx || {};
  const master = typeof config.sfxVolume === 'number' ? Math.max(0, Math.min(1, config.sfxVolume)) : 0.8;
  let ctx = null;
  let noiseBuf = null;

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { ctx = new C(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function noiseBuffer(c) {
    if (!noiseBuf) {
      const len = c.sampleRate * 2;
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function envelope(c, g, t, dur, gain, attack) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * master), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  function tone(c, o) {
    const t = c.currentTime + (o.delay || 0);
    const dur = o.dur;
    const osc = c.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    const g = c.createGain();
    envelope(c, g, t, dur, o.gain == null ? 0.2 : o.gain, o.attack || 0.004);
    if (o.lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.lp;
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(c, o) {
    const t = c.currentTime + (o.delay || 0);
    const dur = o.dur;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c);
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f0 || 1000, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    f.Q.value = o.q || 1;
    const g = c.createGain();
    envelope(c, g, t, dur, o.gain == null ? 0.2 : o.gain, o.attack || 0.004);
    src.connect(f);
    f.connect(g);
    g.connect(c.destination);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  const R = {
    bounce(c) { tone(c, { f0: 190, f1: 70, dur: 0.16, gain: 0.5 }); noise(c, { type: 'lowpass', f0: 300, dur: 0.06, gain: 0.15 }); },
    kick(c) { noise(c, { type: 'lowpass', f0: 1200, f1: 150, dur: 0.12, gain: 0.5 }); tone(c, { f0: 160, f1: 50, dur: 0.18, gain: 0.5 }); },
    whoosh(c) { noise(c, { f0: 500, f1: 2400, q: 1.2, dur: 0.45, gain: 0.22, attack: 0.08 }); },
    netHit(c) { noise(c, { f0: 2800, f1: 1200, q: 0.8, dur: 0.5, gain: 0.22 }); tone(c, { f0: 110, f1: 60, dur: 0.25, gain: 0.35 }); },
    cheer(c) {
      noise(c, { f0: 900, q: 0.6, dur: 2.4, gain: 0.22, attack: 0.35 });
      noise(c, { f0: 2200, q: 0.5, dur: 2.2, gain: 0.1, attack: 0.4 });
      for (let i = 0; i < 44; i++) {
        const d = Math.random() * 2.0;
        noise(c, { type: 'highpass', f0: 1500, dur: 0.05, gain: 0.12 * (1 - d / 2.4), delay: d });
      }
      [0.1, 0.25, 0.42, 0.6].forEach((d, i) => tone(c, { type: 'sawtooth', f0: 380 + i * 55, f1: 470 + i * 60, dur: 0.9, gain: 0.04, delay: d, lp: 1200, attack: 0.12 }));
    },
    pinPop(c) { tone(c, { f0: 520, f1: 980, dur: 0.12, gain: 0.3 }); },
    check(c) { tone(c, { f0: 660, dur: 0.18, gain: 0.25 }); tone(c, { f0: 990, dur: 0.32, gain: 0.25, delay: 0.12 }); },
    arrow(c) { noise(c, { f0: 900, f1: 1800, q: 1, dur: 0.3, gain: 0.06, attack: 0.1 }); },
    bell(c) {
      [1, 2.76, 5.4, 8.93].forEach((r, i) => {
        const gain = [0.4, 0.2, 0.1, 0.05][i];
        for (let s = 0; s < 3; s++) tone(c, { f0: 1320 * r, dur: 1.1, gain, delay: s * 0.16 });
      });
    },
    scribble(c, dur) {
      const t = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(c);
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 3600; f.Q.value = 2;
      const g = c.createGain();
      for (let x = 0; x < dur; x += 0.06) g.gain.setValueAtTime((0.015 + Math.random() * 0.06) * master, t + x);
      g.gain.setValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(t, Math.random()); src.stop(t + dur + 0.05);
    },
    cubeClick(c) {
      noise(c, { type: 'highpass', f0: 2000, dur: 0.03, gain: 0.3 });
      tone(c, { type: 'square', f0: 220, f1: 130, dur: 0.05, gain: 0.12 });
      tone(c, { f0: 90, dur: 0.08, gain: 0.25, delay: 0.02 });
    },
    thud(c) { tone(c, { f0: 150, f1: 48, dur: 0.22, gain: 0.6 }); noise(c, { type: 'lowpass', f0: 400, dur: 0.1, gain: 0.25 }); },
    creak(c) {
      tone(c, { type: 'sawtooth', f0: 90, f1: 130, dur: 0.35, gain: 0.08, lp: 500 });
      tone(c, { type: 'sawtooth', f0: 130, f1: 95, dur: 0.3, gain: 0.06, lp: 450, delay: 0.3 });
    },
    pop(c) { tone(c, { f0: 300, f1: 700, dur: 0.1, gain: 0.3 }); noise(c, { f0: 1800, dur: 0.06, gain: 0.15 }); },
    blip(c, f) { tone(c, { f0: f, dur: 0.3, gain: 0.22 }); tone(c, { f0: f * 2, dur: 0.2, gain: 0.08 }); },
    confetti(c) {
      tone(c, { f0: 250, f1: 60, dur: 0.15, gain: 0.5 });
      noise(c, { type: 'highpass', f0: 1000, dur: 0.35, gain: 0.3 });
      for (let i = 0; i < 8; i++) tone(c, { f0: 2000 + Math.random() * 2500, dur: 0.12, gain: 0.05, delay: 0.1 + i * 0.07 });
    },
    feather(c) { noise(c, { f0: 1400, f1: 2600, q: 1.5, dur: 0.45, gain: 0.05, attack: 0.15 }); },
    glow(c) { tone(c, { f0: 880, dur: 0.9, gain: 0.08, attack: 0.3 }); tone(c, { f0: 1318, dur: 0.9, gain: 0.05, attack: 0.3, delay: 0.1 }); },
    // goal 04
    softWhoosh(c) { noise(c, { f0: 400, f1: 1400, q: 0.8, dur: 0.5, gain: 0.1, attack: 0.12 }); },
    click(c) { noise(c, { type: 'highpass', f0: 2500, dur: 0.025, gain: 0.25 }); tone(c, { type: 'square', f0: 300, f1: 180, dur: 0.04, gain: 0.1 }); tone(c, { f0: 120, dur: 0.07, gain: 0.2, delay: 0.025 }); },
    tick(c) { tone(c, { type: 'triangle', f0: 1500, f1: 1100, dur: 0.05, gain: 0.14 }); noise(c, { type: 'highpass', f0: 3000, dur: 0.02, gain: 0.1 }); },
    ping(c) { tone(c, { f0: 1568, dur: 0.9, gain: 0.12, attack: 0.005 }); tone(c, { f0: 2349, dur: 0.7, gain: 0.05, attack: 0.005, delay: 0.02 }); },
    stick(c) { noise(c, { type: 'lowpass', f0: 1400, f1: 500, dur: 0.12, gain: 0.18 }); tone(c, { f0: 210, f1: 120, dur: 0.09, gain: 0.14 }); },
    dartThud(c) { tone(c, { f0: 210, f1: 70, dur: 0.14, gain: 0.5 }); noise(c, { type: 'lowpass', f0: 700, dur: 0.06, gain: 0.2 }); tone(c, { f0: 1900, f1: 1500, dur: 0.06, gain: 0.04, delay: 0.01 }); },
    throw(c) { noise(c, { f0: 800, f1: 2800, q: 1.2, dur: 0.28, gain: 0.1, attack: 0.05 }); },
    popSoft(c) { tone(c, { f0: 340, f1: 620, dur: 0.1, gain: 0.2 }); noise(c, { f0: 1800, dur: 0.05, gain: 0.08 }); },
    // goal 05
    rumble(c, secs) { const d = Math.max(0.5, Math.min(3, secs || 1)); noise(c, { type: 'lowpass', f0: 160, f1: 260, q: 0.7, dur: d, gain: 0.2, attack: Math.min(0.45, d * 0.4) }); tone(c, { type: 'sawtooth', f0: 52, f1: 68, dur: d, gain: 0.04, lp: 150, attack: 0.3 }); },
    softBounce(c) { tone(c, { f0: 170, f1: 80, dur: 0.14, gain: 0.3 }); noise(c, { type: 'lowpass', f0: 320, dur: 0.05, gain: 0.1 }); },
    wobble(c) { tone(c, { type: 'triangle', f0: 250, f1: 200, dur: 0.5, gain: 0.07, lp: 600, attack: 0.05 }); tone(c, { type: 'triangle', f0: 200, f1: 245, dur: 0.5, gain: 0.06, lp: 600, attack: 0.05, delay: 0.3 }); tone(c, { type: 'triangle', f0: 245, f1: 205, dur: 0.5, gain: 0.04, lp: 600, attack: 0.05, delay: 0.6 }); },
    stamp(c) { tone(c, { f0: 210, f1: 70, dur: 0.16, gain: 0.5 }); noise(c, { type: 'highpass', f0: 2200, dur: 0.03, gain: 0.25 }); tone(c, { f0: 880, f1: 1320, dur: 0.18, gain: 0.07, delay: 0.05 }); },
    // goal 03
    step(c) { noise(c, { type: 'lowpass', f0: 700, f1: 200, dur: 0.1, gain: 0.22 }); tone(c, { f0: 110, f1: 70, dur: 0.1, gain: 0.18 }); },
    fog(c) { noise(c, { type: 'lowpass', f0: 500, f1: 180, q: 0.5, dur: 3.2, gain: 0.16, attack: 1.4 }); tone(c, { f0: 196, dur: 3.2, gain: 0.025, attack: 1.4, lp: 400 }); },
    stonePulse(c) { tone(c, { f0: 262, dur: 0.7, gain: 0.07, attack: 0.25 }); tone(c, { f0: 392, dur: 0.7, gain: 0.04, attack: 0.25, delay: 0.05 }); },
    stoneLit(c) { [523, 659, 784, 1047].forEach((f, i) => tone(c, { f0: f, dur: 0.9, gain: 0.12, delay: i * 0.07, attack: 0.01 })); noise(c, { type: 'highpass', f0: 3500, dur: 0.5, gain: 0.05, delay: 0.1 }); },
    heartbeat(c) { tone(c, { f0: 80, f1: 50, dur: 0.14, gain: 0.35 }); tone(c, { f0: 72, f1: 46, dur: 0.16, gain: 0.28, delay: 0.17 }); },
    star(c) { [1319, 1760, 2349].forEach((f, i) => tone(c, { f0: f, dur: 0.6, gain: 0.1, delay: i * 0.06, attack: 0.01 })); },
    glint(c) { tone(c, { f0: 2637, dur: 0.35, gain: 0.04, attack: 0.02 }); tone(c, { f0: 3520, dur: 0.3, gain: 0.025, attack: 0.02, delay: 0.05 }); },
    needle(c) { for (let i = 0; i < 5; i++) tone(c, { type: 'triangle', f0: 1800 - i * 120, dur: 0.05, gain: 0.05, delay: i * 0.11 }); },
    shake(c) { for (let i = 0; i < 4; i++) { tone(c, { type: 'triangle', f0: 1400 + (i % 2) * 220, dur: 0.05, gain: 0.07, delay: i * 0.06 }); } },
    boing(c) { tone(c, { f0: 200, f1: 520, dur: 0.22, gain: 0.3 }); tone(c, { f0: 520, f1: 300, dur: 0.18, gain: 0.15, delay: 0.2 }); },
    land(c) { tone(c, { f0: 130, f1: 60, dur: 0.14, gain: 0.35 }); noise(c, { type: 'lowpass', f0: 600, dur: 0.07, gain: 0.12 }); },
    rays(c) { noise(c, { f0: 2000, f1: 5000, q: 0.8, dur: 1.1, gain: 0.05, attack: 0.4 }); [784, 988, 1175, 1568].forEach((f, i) => tone(c, { f0: f, dur: 1.0, gain: 0.06, delay: i * 0.12, attack: 0.1 })); },
    gift(c) { [659, 784, 988, 1319].forEach((f, i) => tone(c, { f0: f, dur: 0.5, gain: 0.12, delay: i * 0.09, attack: 0.01 })); },
    giftPop(c) { tone(c, { f0: 400, f1: 900, dur: 0.12, gain: 0.25 }); noise(c, { type: 'highpass', f0: 3000, dur: 0.25, gain: 0.12, delay: 0.05 }); }
  };

  function play(name, arg) {
    if (urls[name]) {
      try { const a = new Audio(urls[name]); a.volume = master; a.play().catch(() => {}); } catch (e) { /* ignore */ }
      return;
    }
    const c = ac();
    if (!c || !R[name]) return;
    try { R[name](c, arg); } catch (e) { console.warn('[goal-05] sfx failed:', name, e); }
  }
  return { play };
}

// ---------------------------------------------------------------------------
// Series inheritance: pull goal 01's pages for the five "keep" scenes.
// ---------------------------------------------------------------------------
function findParentScene(rule, pd) {
  let idx = -1;
  if (rule.match) idx = pd.findIndex((s) => s.adminLabel === rule.match);
  if (idx < 0 && rule.mechanic) idx = pd.findIndex((s) => s.mechanic === rule.mechanic);
  if (idx < 0 && rule.find === 'done') {
    for (let i = pd.length - 2; i >= 0; i--) { if (pd[i].video) { idx = i; break; } }
    if (idx < 0 && pd.length >= 2) idx = pd.length - 2;
  }
  if (idx < 0 && rule.find === 'last') idx = pd.length - 1;
  if (idx < 0 && typeof rule.orIndex === 'number') idx = rule.orIndex;
  if (idx < 0 || !pd[idx]) throw new Error('Could not find the shared page in goals.01: ' + JSON.stringify(rule));
  return pd[idx];
}

function mergeInherited(base, ov) {
  const merged = Object.assign({}, base, ov);
  if (ov.mechanicData) merged.mechanicData = Object.assign({}, base.mechanicData || {}, ov.mechanicData);
  if (ov.buttons) {
    merged.buttons = ov.buttons.map((b, i) => {
      const own = (base.buttons || [])[i] || (base.buttons || [])[0] || {};
      const m = Object.assign({}, own, b);
      if (b.text && b.textNudge === undefined) delete m.textNudge; // nudge was tuned for the old label
      return m;
    });
  }
  return merged;
}

const G5_BUILD = 'r4';

export function startGame(config, container) {
  try {
    if (config && config.build !== G5_BUILD) console.error(`[aurion-goal05] FILES DO NOT MATCH: aurion-goal05.js is build ${G5_BUILD}, goals.05.json is build ${config && config.build ? config.build : '(old, no build tag)'}. Replace both files and hard-refresh.`);
    else console.info(`[aurion-goal05] build ${G5_BUILD}: js and config match`);
  } catch (e) { /* never block the game */ }
  let sceneIndex = 0;
  let sceneToken = 0;
  let ambientAudio = null;
  let decisions = [];
  const cleanups = [];
  const voices = [];
  const sfx = createSfx(config);

  container.classList.add('aurion-game');
  container.innerHTML = '';

  const bgLayer = document.createElement('div');
  bgLayer.className = 'aurion-bg-layer';
  container.appendChild(bgLayer);

  const content = document.createElement('div');
  content.className = 'aurion-content';
  container.appendChild(content);

  // Exit symbol: same file, same behaviour as goal 01 (every scene but the last).
  const exitBtn = document.createElement('button');
  exitBtn.className = 'aurion-exit-btn';
  exitBtn.style.backgroundImage = `url('${resolveAssetUrl('goal.01-exitsymbol.png')}')`;
  exitBtn.setAttribute('aria-label', 'Exit');
  exitBtn.addEventListener('click', () => {
    runCleanups();
    if (ambientAudio) { ambientAudio.pause(); ambientAudio = null; }
    renderGoodbye();
    window.close();
  });

  // Credit watermark: consent page only, same as goal 01.
  const watermark = document.createElement('div');
  watermark.className = 'aurion-watermark';
  watermark.textContent = 'Designed and Built with ❤️ by Claude (Anthropic) × Chef Anica · 3C Thread To Success™ Cooking Lab  🧪👨‍🍳';
  watermark.style.display = 'none';
  container.appendChild(watermark);

  renderLoading();
  boot().catch((err) => {
    console.error('[goal-05] could not start:', err);
    renderFatal(err && err.message ? err.message : String(err));
  });

  async function boot() {
    const styleReady = loadStyle(`${STYLE_FILE}?_cb=${Date.now()}`, 'css');
    const fontReady = Promise.race([
      loadStyle(NOTE_FONT_URL, 'font').then(() => (document.fonts ? document.fonts.load('20px "Patrick Hand"') : null)).catch(() => {}),
      new Promise((r) => setTimeout(r, 4000))
    ]);
    const parentName = config.inheritFrom || 'goals.01';
    const [parent] = await Promise.all([fetchJson(`config/${parentName}.json`), styleReady, fontReady]);
    const pd = parent.decisions || [];

    // 1) inherited pages
    let list = (config.decisions || []).map((d) => {
      if (!d.inherit) return d;
      const base = JSON.parse(JSON.stringify(findParentScene(d.inherit, pd)));
      return mergeInherited(base, d.override || {});
    });

    // 2) title style + button look come from goal 01 so the series never drifts
    const door = list.find((s) => s.mechanic === 'door') || {};
    const titleStyle = { titleColor: '#ffbd59' };
    ['titleFont', 'titleColor', 'titleSize', 'titleBold'].forEach((k) => { if (door[k]) titleStyle[k] = door[k]; });
    const lb = ((list[0] && list[0].buttons) || [])[0] || {};
    const baseButton = { image: lb.image || 'goal.01.button.png' };
    ['font', 'color', 'size'].forEach((k) => { if (lb[k]) baseButton[k] = lb[k]; });

    list = list.map((d) => {
      if (!d.g5) return d;
      const s = Object.assign({}, titleStyle, d);
      s.buttons = (d.buttons || []).map((b) => Object.assign({}, baseButton, b));
      return s;
    });
    decisions = list;

    // 3) shared look: background / ambient sound come from goal 01 unless goals.05.json sets its own
    (config.inheritGlobals || []).forEach((k) => { if (config[k] === undefined && parent[k] !== undefined) config[k] = parent[k]; });

    await preloadAssets();
    startAmbient();
    renderScene(0);
  }

  function collectImageUrls(node, out) {
    if (!node) return;
    if (typeof node === 'string') {
      if (/\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(node)) out.add(node);
    } else if (Array.isArray(node)) {
      node.forEach((n) => collectImageUrls(n, out));
    } else if (typeof node === 'object') {
      Object.values(node).forEach((n) => collectImageUrls(n, out));
    }
  }

  function preloadAssets() {
    const urls = new Set();
    collectImageUrls(decisions, urls);
    if (config.background && config.background.type !== 'video') collectImageUrls(config.background.url, urls);
    urls.add('goal.01-exitsymbol.png');
    const jobs = Array.from(urls).map((u) => new Promise((resolve) => {
      const img = new Image();
      img.onload = resolve;
      img.onerror = resolve;
      img.src = resolveAssetUrl(u);
    }));
    return Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 8000))]);
  }

  function renderLoading() {
    content.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'aurion-screen aurion-loading';

    const hourglass = document.createElement('div');
    hourglass.className = 'aurion-hourglass-illustration';
    hourglass.innerHTML = `
      <svg width="100%" height="100%" viewBox="0 0 380 260" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="aurionGlassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#3b2a5e"/>
            <stop offset="100%" stop-color="#1a0f2e"/>
          </linearGradient>
          <linearGradient id="aurionSandGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffe9b3"/>
            <stop offset="100%" stop-color="#f0b429"/>
          </linearGradient>
        </defs>
        <circle cx="70" cy="40" r="2" fill="#ffe9b3" opacity="0.8"><animate attributeName="opacity" values="0.2;0.9;0.2" dur="2.4s" repeatCount="indefinite"/></circle>
        <circle cx="300" cy="60" r="2.5" fill="#ffe9b3" opacity="0.6"><animate attributeName="opacity" values="0.8;0.2;0.8" dur="3.1s" repeatCount="indefinite"/></circle>
        <circle cx="320" cy="180" r="1.8" fill="#ffe9b3" opacity="0.7"><animate attributeName="opacity" values="0.3;0.9;0.3" dur="2.7s" repeatCount="indefinite"/></circle>
        <g transform="translate(190,130)">
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0;0;180;180;360" keyTimes="0;0.4;0.5;0.9;1" dur="6s" repeatCount="indefinite"/>
            <path d="M -55 -85 Q -55 -95 -45 -95 L 45 -95 Q 55 -95 55 -85 Q 55 -55 15 -8 Q 8 0 15 8 Q 55 55 55 85 Q 55 95 45 95 L -45 95 Q -55 95 -55 85 Q -55 55 -15 8 Q -8 0 -15 -8 Q -55 -55 -55 -85 Z" fill="url(#aurionGlassGrad)" stroke="#f0b429" stroke-width="3" stroke-linejoin="round"/>
            <path d="M -47 -82 Q -47 -88 -40 -88 L 40 -88 Q 47 -88 47 -82 Q 47 -56 12 -10 Q 12 -6 -12 -10 Q -47 -56 -47 -82 Z" fill="url(#aurionSandGrad)" opacity="0.9"/>
            <path d="M -8 40 Q -8 70 -30 82 Q -35 85 -35 88 L 35 88 Q 35 85 30 82 Q 8 70 8 40 Q 8 55 0 60 Q -8 55 -8 40 Z" fill="url(#aurionSandGrad)" opacity="0.9"/>
            <rect x="-1.5" y="-8" width="3" height="16" fill="#ffe9b3"><animate attributeName="height" values="16;4;16" dur="1.2s" repeatCount="indefinite"/></rect>
          </g>
        </g>
        <circle cx="190" cy="122" r="3" fill="#ffe9b3"><animate attributeName="cy" values="105;150;105" dur="1.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" dur="1.4s" repeatCount="indefinite"/></circle>
      </svg>`;

    const greeting = document.createElement('p');
    greeting.className = 'aurion-loading-greeting';
    greeting.textContent = 'Hey Champ!';

    const msg = document.createElement('p');
    msg.className = 'aurion-body-text';
    msg.textContent = "I'm getting everything ready for you. The first visit can take a little longer while your browser gets everything organised. Hang in there, it'll be worth the wait!";

    wrap.append(hourglass, greeting, msg);
    content.appendChild(wrap);
  }

  function renderFatal(message) {
    content.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'aurion-page-card';
    const p = document.createElement('p');
    p.className = 'aurion-page-text';
    p.textContent = 'This challenge could not start. Please refresh the page and try again.';
    const d = document.createElement('p');
    d.className = 'aurion-page-text';
    d.style.fontSize = '0.75rem';
    d.style.opacity = '0.6';
    d.textContent = message;
    wrap.append(p, d);
    content.appendChild(wrap);
  }

  function startAmbient() {
    if (config.ambientSound && !ambientAudio) {
      ambientAudio = new Audio(config.ambientSound);
      ambientAudio.loop = true;
      const vol = typeof config.ambientVolume === 'number' ? config.ambientVolume : 3;
      ambientAudio.volume = Math.max(0, Math.min(5, vol)) / 5;
      ambientAudio.play().catch(() => {});
    }
  }

  function setBackground(sceneBackground) {
    bgLayer.innerHTML = '';
    bgLayer.style.backgroundImage = '';
    bgLayer.style.backgroundColor = '';
    const effective = (sceneBackground && sceneBackground.url) ? sceneBackground : config.background;
    if (!effective || !effective.url) return;
    if (effective.type === 'video') {
      const video = document.createElement('video');
      video.src = effective.url;
      video.autoplay = true; video.loop = true; video.muted = true; video.playsInline = true;
      video.className = 'aurion-bg-video';
      bgLayer.appendChild(video);
      video.play().catch(() => {});
    } else {
      bgLayer.style.backgroundImage = `url('${resolveAssetUrl(effective.url)}')`;
      bgLayer.style.backgroundSize = 'cover';
      bgLayer.style.backgroundPosition = 'center';
      bgLayer.style.backgroundRepeat = 'no-repeat';
    }
  }

  function applyStyledText(node, obj, prefix) {
    if (obj[prefix + 'Font']) node.style.fontFamily = `'${obj[prefix + 'Font']}', Luckiest Guy`;
    if (obj[prefix + 'Color']) node.style.color = obj[prefix + 'Color'];
    if (obj[prefix + 'Size']) node.style.fontSize = obj[prefix + 'Size'] + 'px';
    if (obj[prefix + 'Bold']) node.style.fontWeight = '700';
  }

  // Same helper as goal 01: flags button labels that really wrapped to 2 lines.
  function markWrappedButtonLabels(row) {
    row.querySelectorAll('.aurion-btn-label').forEach((label) => {
      const range = document.createRange();
      range.selectNodeContents(label);
      label.classList.toggle('aurion-btn-label-wrapped', range.getClientRects().length > 1);
    });
  }

  // Everything a scene starts (timers, animations, voices) is undone when the
  // player leaves it, so "Another Round" or the exit symbol never leaves
  // anything running behind the next page.
  function runCleanups() {
    sceneToken++;
    cleanups.splice(0).forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } });
    voices.splice(0).forEach((a) => { try { a.pause(); } catch (e) { /* ignore */ } });
  }

  function playVoice(url, onEnd, onProgress) {
    let done = false;
    const finish = () => { if (done) return; done = true; if (onEnd) onEnd(); };
    const a = new Audio(resolveAssetUrl(url));
    voices.push(a);
    a.addEventListener('ended', finish);
    a.addEventListener('error', finish);
    if (onProgress) a.addEventListener('timeupdate', () => { if (a.duration) onProgress(a.currentTime / a.duration); });
    a.play().catch(finish);
    return a;
  }

  // -------------------------------------------------------------------------
  // Scene rendering. Same structure as goal 01's renderScene so the shared
  // pages behave identically; new mechanics are dispatched from here.
  // -------------------------------------------------------------------------
  function renderScene(index) {
    sceneIndex = index;
    const scene = decisions[index];
    if (!scene) return;
    runCleanups();
    const tok = sceneToken;

    const isLastScene = index === decisions.length - 1;
    exitBtn.style.display = isLastScene ? 'none' : 'flex';
    if (!container.contains(exitBtn)) container.appendChild(exitBtn);
    watermark.style.display = scene.adminLabel === 'consent page' ? 'block' : 'none';

    setBackground(scene.background);
    content.innerHTML = '';

    const mech = scene.mechanic;
    const isG5 = !!(mech && mech.startsWith('g5-'));

    const wrap = document.createElement('div');
    wrap.className = 'aurion-scene-wrap';
    if ((!mech || mech === 'none') && !scene.video) wrap.classList.add('aurion-no-mechanic');
    if (mech === 'sorting' || mech === 'reveal-cards' || mech === 'word-picker') wrap.classList.add('aurion-has-side-panel');
    if (scene.g5) wrap.classList.add('g5-scene');
    if (scene.g5) wrap.classList.add('g5-wide');
    if (scene.adminLabel === 'landing page' || scene.adminLabel === 'consent page') wrap.classList.add('aurion-intro-scene');
    if (scene.adminLabel === 'landing page' || scene.adminLabel === 'consent page' || scene.adminLabel === 'final page') wrap.classList.add('aurion-mobile-hero-image');

    let introOverlayImg = null;
    if (scene.overlayImage && scene.overlayImage.url) {
      const img = document.createElement('img');
      img.src = resolveAssetUrl(scene.overlayImage.url);
      img.alt = '';
      img.className = 'aurion-overlay-img aurion-overlay-' + (scene.overlayImage.position || 'center');
      if (scene.adminLabel === 'landing page' || scene.adminLabel === 'consent page' || scene.adminLabel === 'final page') {
        introOverlayImg = img;
      } else {
        wrap.appendChild(img);
      }
    }

    if (scene.titleText) {
      const title = document.createElement('h1');
      title.className = 'aurion-scene-title';
      title.textContent = scene.titleText;
      applyStyledText(title, scene, 'title');
      wrap.appendChild(title);
    }

    const textBlock = document.createElement('div');
    textBlock.className = 'aurion-scene-textblock';
    wrap.appendChild(textBlock);
    if (introOverlayImg) textBlock.appendChild(introOverlayImg);

    if (scene.subtitleText) {
      const subtitle = document.createElement('p');
      subtitle.className = 'aurion-scene-subtitle' + (scene.g5 ? ' g5-subtitle' : '');
      subtitle.textContent = scene.subtitleText;
      applyStyledText(subtitle, scene, 'subtitle');
      textBlock.appendChild(subtitle);
    }

    if (scene.descText) {
      const desc = document.createElement('p');
      desc.className = 'aurion-scene-desc';
      desc.textContent = scene.descText;
      applyStyledText(desc, scene, 'desc');
      textBlock.appendChild(desc);
    }

    const mechanicSlot = document.createElement('div');
    mechanicSlot.className = 'aurion-mechanic-slot';
    wrap.appendChild(mechanicSlot);

    let mechanicGatesButton = false;

    if (mech === 'door' && scene.mechanicData) {
      mechanicGatesButton = true;
      buildDoorMechanic(mechanicSlot, scene, revealButtons);
    }

    if (isG5) {
      const entry = G5_MECHANICS[mech];
      if (entry) {
        mechanicGatesButton = entry.gates;
        const c = makeCtx(mechanicSlot, scene, revealButtons, tok);
        Promise.resolve().then(() => entry.fn(c)).catch((err) => {
          console.error('[goal-05] scene problem (' + (scene.adminLabel || mech) + '):', err);
          if (entry.gates) revealButtons();
        });
      } else {
        console.warn('[goal-05] unknown mechanic:', mech);
      }
    }

    if (scene.video) {
      const video = document.createElement('video');
      video.className = 'aurion-scene-video';
      video.src = scene.video;
      video.autoplay = true;
      video.setAttribute('playsinline', '');
      video.playsInline = true;
      video.disablePictureInPicture = true;
      video.setAttribute('controlslist', 'nodownload nofullscreen noremoteplayback');
      video.oncontextmenu = (e) => e.preventDefault();
      video.play().catch(() => { video.muted = true; video.play().catch(() => {}); });
      mechanicSlot.appendChild(video);
    }

    const buttonRow = document.createElement('div');
    buttonRow.className = 'aurion-button-row';
    buttonRow.style.visibility = 'hidden';
    (scene.buttons || []).forEach((btn, btnIndex) => {
      const b = document.createElement('button');
      b.className = 'aurion-btn';
      if (btn.image) {
        b.style.backgroundImage = `url('${resolveAssetUrl(btn.image)}')`;
        b.classList.add('aurion-btn-imaged');
      }
      const label = document.createElement('span');
      label.className = 'aurion-btn-label';
      label.textContent = btn.text || 'Continue';
      if (typeof btn.textNudge === 'number') label.style.marginTop = btn.textNudge + 'px';
      b.appendChild(label);
      if (btn.font) b.style.fontFamily = `'${btn.font}', Poppins`;
      if (btn.color) b.style.color = btn.color;
      if (btn.size) b.style.fontSize = btn.size + 'px';

      if (isLastScene) {
        // Finale: Another Round (restart), The Team (credits), Over & Out (end)
        if (btnIndex === 0) {
          b.addEventListener('click', () => renderScene(0));
        } else if (btnIndex === 1) {
          b.addEventListener('click', renderCredits);
        } else {
          b.addEventListener('click', () => { renderGoodbye(); window.close(); });
        }
      } else {
        b.addEventListener('click', () => renderScene(sceneIndex + 1));
      }
      buttonRow.appendChild(b);
    });
    wrap.appendChild(buttonRow);

    content.appendChild(wrap);
    markWrappedButtonLabels(buttonRow);

    function revealButtons() {
      if (tok !== sceneToken) return;
      buttonRow.style.visibility = 'visible';
    }

    // Button timing, same rule as goal 01: a mechanic that gates its own
    // completion reveals the button itself; otherwise a scene with a voice line
    // waits for the voice to finish (after a 2 second beat to read first).
    if (mechanicGatesButton) {
      // the mechanic calls revealButtons itself
    } else if (scene.soundEffect) {
      const id = setTimeout(() => {
        if (tok !== sceneToken) return;
        playVoice(scene.soundEffect, revealButtons);
      }, 2000);
      cleanups.push(() => clearTimeout(id));
    } else {
      revealButtons();
    }
  }

  // Door: copied from goal 01 so it behaves exactly the same.
  function buildDoorMechanic(slot, scene, onOpened) {
    const stage = document.createElement('div');
    stage.className = 'aurion-door-stage';

    const closedImg = document.createElement('img');
    closedImg.className = 'aurion-door-img aurion-door-closed';
    closedImg.src = resolveAssetUrl((scene.image && scene.image.url) || '');
    closedImg.alt = '';

    const openImg = document.createElement('img');
    openImg.className = 'aurion-door-img aurion-door-open';
    openImg.src = resolveAssetUrl(scene.mechanicData.openImage || '');
    openImg.alt = '';

    const revealImg = document.createElement('img');
    revealImg.className = 'aurion-door-reveal';
    revealImg.src = resolveAssetUrl(scene.mechanicData.revealImage || '');
    revealImg.alt = '';

    stage.append(closedImg, openImg, revealImg);
    stage.addEventListener('click', () => {
      if (stage.classList.contains('opened')) return;
      stage.classList.add('opened');
      onOpened();
    });
    slot.appendChild(stage);
  }

  function renderCredits() {
    runCleanups();
    content.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'aurion-page-card aurion-credits';
    const title = document.createElement('h1');
    title.textContent = 'Credits';
    const text = document.createElement('p');
    text.className = 'aurion-credits-text';
    text.textContent = config.credits || 'Credits coming soon.';
    const backBtn = document.createElement('button');
    backBtn.className = 'aurion-page-btn aurion-page-btn-primary';
    backBtn.textContent = 'Back';
    backBtn.addEventListener('click', () => renderScene(decisions.length - 1));
    wrap.append(title, text, backBtn);
    content.appendChild(wrap);
  }

  function renderGoodbye() {
    runCleanups();
    if (ambientAudio) { ambientAudio.pause(); ambientAudio = null; }
    content.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'aurion-page-card';
    const message = document.createElement('p');
    message.className = 'aurion-page-text';
    message.textContent = 'Thanks for playing!';
    wrap.appendChild(message);
    content.appendChild(wrap);
  }

  // -------------------------------------------------------------------------
  // Helpers for the new mechanics
  // -------------------------------------------------------------------------
  function makeCtx(slot, scene, reveal, tok) {
    const alive = () => tok === sceneToken;
    const c = {
      slot, scene, reveal, alive,
      md: scene.mechanicData || {},
      sleep(ms) {
        return new Promise((res) => {
          const id = setTimeout(() => { if (alive()) res(); }, ms);
          cleanups.push(() => clearTimeout(id));
        });
      },
      later(fn, ms) {
        const id = setTimeout(() => { if (alive()) fn(); }, ms);
        cleanups.push(() => clearTimeout(id));
      },
      // the scene is attached to the page a moment after the mechanic starts
      ready() {
        return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => { if (alive()) res(); })));
      },
      anim(node, frames, opts) {
        const a = node.animate(frames, opts);
        cleanups.push(() => a.cancel());
        return new Promise((res) => { a.onfinish = () => { if (alive()) res(); }; });
      },
      tween(ms, step) {
        return new Promise((res) => {
          const t0 = performance.now();
          let id = 0;
          const f = (now) => {
            if (!alive()) return;
            const t = Math.min(1, (now - t0) / ms);
            step(t);
            if (t < 1) { id = requestAnimationFrame(f); } else { res(); }
          };
          id = requestAnimationFrame(f);
          cleanups.push(() => cancelAnimationFrame(id));
        });
      },
      loop(fn) {
        let id = 0;
        let last = performance.now();
        const f = (now) => {
          if (!alive()) return;
          fn(now, (now - last) / 1000);
          last = now;
          id = requestAnimationFrame(f);
        };
        id = requestAnimationFrame(f);
        cleanups.push(() => cancelAnimationFrame(id));
      },
      tap(node) {
        return new Promise((res) => node.addEventListener('click', () => { if (alive()) res(); }, { once: true }));
      }
    };
    return c;
  }

  // All coordinates in goals.05.json are Canva page coordinates (1920 x 1080),
  // so each scene matches the Canva page. The stage is the bounding box of the
  // scene's pictures; every picture is placed in % of that box.
  function makeStage(slot, lay) {
    const stage = el('div', 'g5-stage', slot);
    stage.style.aspectRatio = `${lay.w} / ${lay.h}`;
    // --g5-k = screen px per Canva px: one scale for every scene, so the main
    // pictures keep the same size from page to page, as they do in Canva.
    stage.style.width = `min(94vw, calc(var(--g5-k) * ${(lay.w * (lay.size || 1)).toFixed(1)}))`;
    return stage;
  }

  function placeBox(node, b, lay) {
    node.style.left = ((b.x - lay.x0) / lay.w * 100) + '%';
    node.style.top = ((b.y - lay.y0) / lay.h * 100) + '%';
    node.style.width = (b.w / lay.w * 100) + '%';
    node.style.height = (b.h / lay.h * 100) + '%';
  }

  // The artwork files are 1080 x 1080 with transparent margins; Canva's boxes
  // are tight around the visible part. "crop" = [x0,y0,x1,y1] of the visible
  // part in the file's own pixels. The file is placed so that part lands
  // exactly on the Canva box. Without a crop the file fills the box.
  const cropCache = {};
  function measureCrop(url) {
    if (cropCache[url]) return cropCache[url];
    cropCache[url] = new Promise((resolve) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => {
        try {
          const n = 270, cv = document.createElement('canvas');
          cv.width = n; cv.height = n;
          const cx = cv.getContext('2d');
          cx.drawImage(im, 0, 0, n, n);
          const d = cx.getImageData(0, 0, n, n).data;
          let x0 = n, y0 = n, x1 = -1, y1 = -1;
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            if (d[(y * n + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          }
          if (x1 < 0) return resolve(null);
          const k = (im.naturalWidth || 1080) / n, kh = (im.naturalHeight || 1080) / n;
          resolve([x0 * k, y0 * kh, (x1 + 1) * k, (y1 + 1) * kh, im.naturalWidth || 1080, im.naturalHeight || 1080]);
        } catch (e) { resolve(null); }
      };
      im.onerror = () => resolve(null);
      im.src = url;
    });
    return cropCache[url];
  }

  function applyImageBox(img, lay, it, crop) {
    let b = { x: it.x, y: it.y, w: it.w, h: it.h };
    let ox = 50, oy = 50;
    if (crop) {
      const nw = crop[4] || 1080, nh = crop[5] || 1080;
      const sx = it.w / (crop[2] - crop[0]), sy = it.h / (crop[3] - crop[1]);
      b = { x: it.x - crop[0] * sx, y: it.y - crop[1] * sy, w: nw * sx, h: nh * sy };
      ox = ((it.x + it.w / 2 - b.x) / b.w) * 100;
      oy = ((it.y + it.h / 2 - b.y) / b.h) * 100;
    }
    placeBox(img, b, lay);
    img.style.transformOrigin = ox + '% ' + oy + '%';
  }

  function addImage(parent, lay, it, cls) {
    const img = el('img', 'g5-item' + (cls ? ' ' + cls : ''), parent);
    const url = resolveAssetUrl(it.src);
    img.src = url;
    img.alt = '';
    img.draggable = false;
    applyImageBox(img, lay, it, it.crop || null);
    if (!it.crop && it.measure !== false) {
      // no stored crop: if the browser may read the file, measure it
      measureCrop(url).then((c) => { if (c && img.isConnected) applyImageBox(img, lay, it, c); });
    }
    if (it.rot) img.style.rotate = it.rot + 'deg';
    if (it.z != null) img.style.zIndex = String(it.z);
    return img;
  }

  // invisible, slightly oversized tap target over a picture
  function addHit(stage, lay, box, grow) {
    const g = grow == null ? 0.3 : grow;
    const hit = el('div', 'g5-hit', stage);
    placeBox(hit, { x: box.x - box.w * g / 2, y: box.y - box.h * g / 2, w: box.w * (1 + g), h: box.h * (1 + g) }, lay);
    return hit;
  }

  function svgEl(tag, attrs, parent) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach((k) => n.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(n);
    return n;
  }

  // -------------------------------------------------------------------------
  // Goal 05 mechanics. Each receives ctx c (see makeCtx). All positions come
  // from goals.05.json in Canva page units (1920 x 1080); the road's stones and
  // each figure's feet were measured from the 1080 x 1080 artwork.
  // -------------------------------------------------------------------------
  const px = (stage, lay) => stage.clientWidth / lay.w || 0.5; // screen px per Canva unit

  function glowOn(node, on) { node.classList.toggle('g5-glow', !!on); }
  function pulseOn(node, on) { node.classList.toggle('g5-pulse', !!on); }

  // screen px per Canva px, read from the shared scale
  function kPx(node) {
    const p = document.createElement('div');
    p.style.cssText = 'position:absolute;visibility:hidden;height:0;width:calc(var(--g5-k) * 1000)';
    node.appendChild(p);
    const k = p.getBoundingClientRect().width / 1000;
    p.remove();
    return k > 0 ? k : 0.8;
  }

  // A whole 1080 x 1080 file placed as a square centred on (cx, cy)
  function placeFull(parent, lay, it, cls) {
    const img = el('img', 'g5-item' + (cls ? ' ' + cls : ''), parent);
    img.src = resolveAssetUrl(it.src);
    img.alt = '';
    img.draggable = false;
    placeBox(img, { x: it.cx - it.size / 2, y: it.cy - it.size / 2, w: it.size, h: it.size }, lay);
    if (it.rot) img.style.rotate = it.rot + 'deg';
    if (it.flip) img.style.transform = 'scaleX(-1)';
    if (it.z != null) img.style.zIndex = String(it.z);
    return img;
  }

  const sleepUntil = (c, test, step) => new Promise((res) => {
    const iv = setInterval(() => { if (!c.alive()) { clearInterval(iv); return; } if (test()) { clearInterval(iv); res(); } }, step || 100);
    cleanups.push(() => clearInterval(iv));
  });

  // A spoken "press it" for the pulsing item: first after a few quiet seconds, then now and
  // then, only while the player has not tapped yet. The sound effects stay as they are.
  // The clip comes from config.pressVoice; if it is not set (or fails to load) nothing plays.
  function nudge(c, isWaiting) {
    const url = config && config.pressVoice;
    if (!url) return;
    const go = (ms) => c.later(() => {
      if (!isWaiting()) return;
      const a = new Audio(resolveAssetUrl(url));
      voices.push(a);
      a.addEventListener('ended', () => go(5500));
      a.addEventListener('error', () => {});
      a.play().catch(() => {});
    }, ms);
    go(4200);
  }

  // -------------------------------------------------------------------------
  // Goal 05 helpers
  // -------------------------------------------------------------------------
  const descBlock = (c) => (c.slot.parentNode && c.slot.parentNode.querySelector('.aurion-scene-textblock')) || null;

  function sparkleAt(stage, lay, k, p, n) {
    for (let j = 0; j < n; j++) {
      const s = el('i', 'g5-spark', stage);
      s.style.left = ((p.x - lay.x0) / lay.w * 100) + '%';
      s.style.top = ((p.y - lay.y0) / lay.h * 100) + '%';
      const sz = (7 + Math.random() * 8) * k;
      s.style.width = s.style.height = sz + 'px';
      const a = Math.random() * Math.PI * 2, d = (28 + Math.random() * 30) * k;
      const an = s.animate([
        { opacity: 0, transform: 'translate(-50%,-50%) scale(.2)' },
        { opacity: 1, transform: `translate(calc(-50% + ${Math.cos(a) * d * 0.6}px), calc(-50% + ${Math.sin(a) * d * 0.6}px)) scale(1)`, offset: 0.4 },
        { opacity: 0, transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.2)` }
      ], { duration: 900 + Math.random() * 400, easing: 'ease-out', fill: 'both' });
      an.onfinish = () => s.remove();
    }
  }

  // a picture pops in with a soft pop (fade + small rise)
  function popIn(c, node, k, ms) {
    node.style.opacity = '1';
    return c.anim(node, [
      { opacity: 0, scale: '0.85', translate: `0px ${10 * k}px` },
      { opacity: 1, scale: '1', translate: '0px 0px' }
    ], { duration: ms || 520, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
  }

  // -------------------------------------------------------------------------
  // Goal 05 mechanics. Same rules as goal 04: positions are Canva page units
  // (1920 x 1080) from goals.05.json, every picture is a whole 1080 x 1080 file.
  // -------------------------------------------------------------------------

  // 04 WHAT YOU'LL MEET ON THE WAY: six stickers slide in one at a time, left, right, left...
  async function mStickers(c) {
    const mobile = window.innerWidth < 600;
    const md = c.md;
    const useM = mobile && md.mobile;
    const lay = useM ? md.mobile.lay : md.lay;
    const items = useM ? md.mobile.items : md.items;
    const stage = makeStage(c.slot, lay);
    const imgs = items.map((it, i) => {
      const im = placeFull(stage, lay, Object.assign({ z: 2 + i }, it));
      im.style.opacity = '0';
      return im;
    });
    // desktop: the description sits in the middle of the stickers, lower than the sub-title
    // of the other pages. Narrow screens keep it as a normal text block under the title.
    const tb = descBlock(c);
    const dEl = tb && tb.querySelector('.aurion-scene-desc');
    let dBox = null;
    if (!mobile && dEl && md.desc) {
      dEl.style.display = 'none';
      dBox = el('div', 'g5-desc', stage);
      dBox.textContent = dEl.textContent;
      placeBox(dBox, md.desc, lay);
      dBox.style.fontSize = (md.desc.fs / lay.w * 100) + 'cqw';
      dBox.style.opacity = '0';
    }
    await c.ready();
    if (!c.alive()) return;
    const k = px(stage, lay);
    if (dBox) c.anim(dBox, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, fill: 'forwards' });
    if (dBox) dBox.style.opacity = '1';
    await c.sleep(1700);
    const gap = (useM ? (md.mobile.slide || 140) : (md.slide || 280)) * k;
    for (let i = 0; i < imgs.length; i++) {
      const dir = items[i].side === 'R' ? 1 : -1;
      sfx.play('softWhoosh');
      imgs[i].style.opacity = '1';
      await c.anim(imgs[i], [{ opacity: 0, translate: `${dir * gap}px 0px` }, { opacity: 1, translate: '0px 0px' }], { duration: 1500, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'forwards' });
      sfx.play('click');
      c.anim(imgs[i], [{ scale: '1' }, { scale: '1.04' }, { scale: '0.99' }, { scale: '1' }], { duration: 340, easing: 'ease-out' });
      await c.sleep(i === imgs.length - 1 ? 3600 : 650);
    }
    c.reveal();
  }

  // 05 LOOKS SIMPLE, RIGHT?: the ball goes up the ramp and rolls back, three times
  async function mRamp(c) {
    const md = c.md, lay = md.lay;
    const stage = makeStage(c.slot, lay);
    const ramp = placeFull(stage, lay, Object.assign({ z: 1 }, md.ramp));
    const stk = placeFull(stage, lay, Object.assign({ z: 2 }, md.sticker));
    const ball = placeFull(stage, lay, Object.assign({ z: 3 }, md.ball));
    const fig = placeFull(stage, lay, Object.assign({ z: 4 }, md.figure));
    [ramp, stk, ball, fig].forEach((n) => { n.style.opacity = '0'; });
    // the figure leans in about its feet
    fig.style.transformOrigin = md.figure.pivot || '50% 96%';
    await c.ready();
    if (!c.alive()) return;
    const k = px(stage, lay);
    const dx = md.path.end.x - md.path.start.x, dy = md.path.end.y - md.path.start.y;
    const L = Math.hypot(dx, dy);
    const spin = md.spin == null ? 0.6 : md.spin;
    // f = how far up the ramp (0..1), hop = small lift in Canva px
    const setBall = (f, hop) => {
      ball.style.translate = `${dx * f * k}px ${(dy * f - (hop || 0)) * k}px`;
      ball.style.rotate = (f * L / md.ballR * 57.3 * spin) + 'deg';
    };
    const setFig = (lean, back) => {
      fig.style.translate = `${(lean * 10 - (back || 0)) * k}px ${(-lean * 1.5) * k}px`;
      fig.style.rotate = (lean * 3.2) + 'deg';
    };

    await c.anim(ramp, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, fill: 'forwards' });
    ramp.style.opacity = '1';
    await c.sleep(300);
    sfx.play('popSoft');
    ball.style.opacity = '1'; fig.style.opacity = '1';
    c.anim(ball, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: 'forwards' });
    await c.anim(fig, [{ opacity: 0, translate: `${-20 * k}px 0px` }, { opacity: 1, translate: '0px 0px' }], { duration: 700 });
    await c.sleep(800);

    const tries = md.tries || [0.25, 0.55, 1];
    for (let i = 0; i < tries.length; i++) {
      const f1 = tries[i], last = i === tries.length - 1;
      // push: the figure leans in and the ball rolls up
      sfx.play('softWhoosh');
      const upMs = 1000 + 1100 * f1;
      await c.tween(upMs, (t) => {
        const e = 1 - Math.pow(1 - t, 2);
        setBall(f1 * e, 0);
        setFig(Math.min(1, t * 2.5), 0);
      });
      setBall(f1, 0);
      if (!last) {
        // it runs out of push, hangs for a moment, then rolls back with a soft rumble
        await c.sleep(450);
        const downMs = 900 + 700 * f1;
        sfx.play('rumble', downMs / 1000);
        await c.tween(downMs, (t) => {
          setBall(f1 * (1 - t * t), 0);
          setFig(Math.max(0, 1 - t * 3), 0);
        });
        setBall(0, 0); setFig(0, 0);
        // it bumps back to the figure: a small bounce, the figure rocks a little
        sfx.play('softBounce');
        c.anim(fig, [{ translate: '0px 0px' }, { translate: `${-5 * k}px 0px` }, { translate: '0px 0px' }], { duration: 360, easing: 'ease-out' });
        await c.tween(380, (t) => setBall(0, Math.sin(Math.PI * t) * 20));
        sfx.play('softBounce');
        await c.tween(230, (t) => setBall(0, Math.sin(Math.PI * t) * 7));
        setBall(0, 0);
        await c.sleep(650);
      } else {
        // the third time it reaches the top: a wobble, then it settles
        sfx.play('wobble');
        const base = f1 * L / md.ballR * 57.3 * spin;
        await c.tween(1500, (t) => {
          const a = Math.sin(t * Math.PI * 6) * (1 - t) * 9;
          ball.style.rotate = (base + a) + 'deg';
          ball.style.translate = `${(dx * f1 + a * 0.9) * k}px ${dy * f1 * k}px`;
        });
        ball.style.rotate = base + 'deg';
        ball.style.translate = `${dx * f1 * k}px ${dy * f1 * k}px`;
        sfx.play('tick');
        await c.sleep(700);
      }
    }
    // "The more you reflect" fades in on the right
    stk.style.opacity = '1';
    await c.anim(stk, [{ opacity: 0, scale: '0.94' }, { opacity: 1, scale: '1' }], { duration: 1300, easing: 'ease-out', fill: 'forwards' });
    await c.sleep(600);
    if (c.scene.soundEffect) playVoice(c.scene.soundEffect, c.reveal);
    else c.reveal();
  }

  // 06 WHERE DO I START?: three pictures appear in the middle, two of them move out to the sides
  async function mTrio(c) {
    const md = c.md, lay = md.lay;
    const stage = makeStage(c.slot, lay);
    const figs = md.figures.map((f, i) => {
      const im = placeFull(stage, lay, Object.assign({ z: 2 + i }, f));
      im.style.opacity = '0';
      return im;
    });
    await c.ready();
    if (!c.alive()) return;
    const k = px(stage, lay);
    await c.sleep(900);
    for (let i = 0; i < figs.length; i++) {
      const dx = (md.figures[i].fromDx || 0) * k;
      figs[i].style.translate = `${dx}px 0px`;
      figs[i].style.opacity = '1';
      sfx.play('popSoft');
      await c.anim(figs[i], [
        { opacity: 0, scale: '0.9', translate: `${dx}px ${8 * k}px` },
        { opacity: 1, scale: '1', translate: `${dx}px 0px` }
      ], { duration: 650, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
      if (dx) {
        await c.sleep(500);
        sfx.play('softWhoosh');
        await c.anim(figs[i], [{ translate: `${dx}px 0px` }, { translate: '0px 0px' }], { duration: 2000, easing: 'ease-in-out', fill: 'forwards' });
      }
      await c.sleep(650);
    }
    await c.sleep(500);
    if (c.scene.soundEffect) playVoice(c.scene.soundEffect, c.reveal);
    else c.reveal();
  }

  // 07 THE FIRST TILE: the figure lays two tiles, the rest are carried up the arrow, smaller as they go
  async function mRoad(c) {
    const md = c.md, lay = md.lay;
    const stage = makeStage(c.slot, lay);
    const arrow = placeFull(stage, lay, Object.assign({ z: 1 }, md.arrow));
    const fig = placeFull(stage, lay, Object.assign({ z: 8 }, md.figure));
    arrow.style.opacity = '0'; fig.style.opacity = '0';
    const P = md.path;
    const tiles = P.map((p, i) => {
      const im = placeFull(stage, lay, { src: md.tile, cx: p.x, cy: p.y, size: p.s, z: 2 + i });
      im.style.opacity = '0';
      return im;
    });
    await c.ready();
    if (!c.alive()) return;
    const k = px(stage, lay);

    await c.anim(arrow, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, fill: 'forwards' });
    arrow.style.opacity = '1';
    await c.sleep(300);
    // the figure lays the tiles from beside the road: its hands hold each tile at the back edge of the road,
    // then the tile drops onto its place and the figure moves on, scaled with the perspective, with the next tile
    const F = md.figure, P0 = P[0], H0 = md.hand0, HD = md.hand;
    fig.style.transformOrigin = `${((H0.x - (F.cx - F.size / 2)) / F.size * 100).toFixed(1)}% ${((H0.y - (F.cy - F.size / 2)) / F.size * 100).toFixed(1)}%`;
    const figAt = (i) => ({ x: (HD[i].x - H0.x) * k, y: (HD[i].y - H0.y) * k, s: Math.max(0.3, P[i].s / P0.s) });
    let cur = figAt(0);
    fig.style.translate = `${cur.x}px ${cur.y}px`;
    sfx.play('popSoft');
    fig.style.opacity = '1';
    await c.anim(fig, [{ opacity: 0, translate: `${cur.x - 20 * k}px ${cur.y}px` }, { opacity: 1, translate: `${cur.x}px ${cur.y}px` }], { duration: 700 });
    await c.sleep(800);

    for (let i = 0; i < P.length; i++) {
      const from = cur, goal = figAt(i), t = tiles[i];
      // the tile sits in the hands: its centre follows the hands (x, y = where the hands are, s = size of the figure)
      const hand = (x, y, s, lift) => {
        t.style.translate = `${(H0.x - P[i].x) * k + x}px ${(H0.y - P[i].y) * k + y - lift * k * s}px`;
        t.style.scale = String(s * P0.s / P[i].s);
      };
      t.style.zIndex = '7';
      hand(from.x, from.y, from.s, 24);
      sfx.play('popSoft');
      await c.tween(320, (u) => { t.style.opacity = String(u); });
      t.style.opacity = '1';
      if (i > 0) {
        sfx.play('tick');
        await c.tween(700, (u) => {
          const e = easeInOut(u);
          const x = from.x + (goal.x - from.x) * e, s = from.s + (goal.s - from.s) * e;
          const y = from.y + (goal.y - from.y) * e - Math.sin(e * Math.PI) * 14 * k * s;
          fig.style.translate = `${x}px ${y}px`; fig.style.scale = String(s);
          hand(x, y, s, 24);
        });
        cur = goal;
        fig.style.translate = `${cur.x}px ${cur.y}px`;
      }
      await c.sleep(250);
      // the tile drops from the hands onto the road
      const sx = (H0.x - P[i].x) * k + cur.x, sy = (H0.y - P[i].y) * k + cur.y - 24 * k * cur.s, ss = cur.s * P0.s / P[i].s;
      sfx.play('tick');
      await c.tween(420, (u) => {
        const e = u * u;
        t.style.translate = `${sx * (1 - e)}px ${sy * (1 - e)}px`;
        t.style.scale = String(ss + (1 - ss) * e);
        const dip = Math.sin(Math.min(1, u * 1.4) * Math.PI) * 5 * k * cur.s;
        fig.style.translate = `${cur.x}px ${cur.y + dip}px`;
      });
      fig.style.translate = `${cur.x}px ${cur.y}px`;
      t.style.translate = '0px 0px'; t.style.scale = '1'; t.style.zIndex = String(2 + i);
      sfx.play('stick');
      await c.sleep(420);
    }
    await c.sleep(900);
    c.reveal();
  }

  // 08 KEEP YOUR BALANCE: tightrope wobbles and slides left, the chart slides right, the runner lands in the middle
  async function mBalance(c) {
    const md = c.md, lay = md.lay;
    const stage = makeStage(c.slot, lay);
    const rope = placeFull(stage, lay, Object.assign({ z: 2 }, md.rope));
    const chart = placeFull(stage, lay, Object.assign({ z: 2 }, md.chart));
    const runner = placeFull(stage, lay, Object.assign({ z: 3 }, md.runner));
    [rope, chart, runner].forEach((n) => { n.style.opacity = '0'; });
    rope.style.transformOrigin = md.pivot || '45% 72%';
    await c.ready();
    if (!c.alive()) return;
    const k = px(stage, lay);
    const wob = (amp, ms, swings) => c.tween(ms, (t) => { rope.style.rotate = (Math.sin(t * Math.PI * 2 * swings) * (1 - t) * amp) + 'deg'; });

    await c.sleep(900);
    // the tightrope appears in the middle and wobbles slightly
    const rdx = (md.midX - md.rope.cx) * k;
    rope.style.translate = `${rdx}px 0px`;
    rope.style.opacity = '1';
    sfx.play('popSoft');
    await c.anim(rope, [{ opacity: 0, scale: '0.9', translate: `${rdx}px ${8 * k}px` }, { opacity: 1, scale: '1', translate: `${rdx}px 0px` }], { duration: 650, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
    sfx.play('wobble');
    await wob(5, 1500, 2.5);
    // it slides left and wobbles briefly
    sfx.play('softWhoosh');
    await c.anim(rope, [{ translate: `${rdx}px 0px` }, { translate: '0px 0px' }], { duration: 1900, easing: 'ease-in-out', fill: 'forwards' });
    sfx.play('wobble');
    await wob(3, 950, 1.5);
    rope.style.rotate = '0deg';
    await c.sleep(450);

    // "too much" appears in the middle and slides right
    const cdx = (md.midX - md.chart.cx) * k;
    chart.style.translate = `${cdx}px 0px`;
    chart.style.opacity = '1';
    sfx.play('popSoft');
    await c.anim(chart, [{ opacity: 0, scale: '0.9', translate: `${cdx}px ${8 * k}px` }, { opacity: 1, scale: '1', translate: `${cdx}px 0px` }], { duration: 650, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
    await c.sleep(550);
    sfx.play('softWhoosh');
    await c.anim(chart, [{ translate: `${cdx}px 0px` }, { translate: '0px 0px' }], { duration: 1900, easing: 'ease-in-out', fill: 'forwards' });
    await c.sleep(450);

    // the runner circle lands in the middle and stays
    runner.style.opacity = '1';
    sfx.play('softWhoosh');
    await c.anim(runner, [
      { opacity: 0, translate: `0px ${-170 * k}px`, easing: 'ease-in' },
      { opacity: 1, translate: '0px 0px', offset: 0.68, easing: 'ease-out' },
      { translate: `0px ${-16 * k}px`, offset: 0.84, easing: 'ease-in' },
      { translate: '0px 0px' }
    ], { duration: 950, fill: 'forwards' });
    sfx.play('land');
    await c.sleep(900);
    if (c.scene.soundEffect) playVoice(c.scene.soundEffect, c.reveal);
    else c.reveal();
  }

  // 09 BEING PULLED AWAY: the figures sway while Aurion speaks, then four notes open one by one
  async function mPull(c) {
    const md = c.md, lay = md.lay;
    const stage = makeStage(c.slot, lay);
    const fig = placeFull(stage, lay, Object.assign({ z: 2 }, md.figure));
    fig.style.opacity = '0';
    fig.style.transformOrigin = md.figure.pivot || '50% 92%';
    const notes = md.notes.map((n, i) => {
      const w = el('div', 'g5-note', stage);
      placeBox(w, { x: n.cx - n.size / 2, y: n.cy - n.size / 2, w: n.size, h: n.size }, lay);
      w.style.zIndex = String(3 + i);
      w.style.opacity = '0';
      const im = el('img', 'g5-note-img', w);
      im.src = resolveAssetUrl(n.src); im.alt = ''; im.draggable = false;
      const t = el('div', 'g5-note-text', w);
      t.textContent = n.head;
      return w;
    });
    await c.ready();
    if (!c.alive()) return;
    const k = px(stage, lay);

    await c.anim(fig, [{ opacity: 0, scale: '0.94' }, { opacity: 1, scale: '1' }], { duration: 800, fill: 'forwards' });
    fig.style.opacity = '1';
    await c.sleep(500);

    // sway gently while Aurion speaks, settle at the end
    let swaying = true, amp = 0;
    const t0 = performance.now();
    c.loop((now, dt) => {
      amp = swaying ? Math.min(1, amp + dt * 1.2) : Math.max(0, amp - dt * 1.3);
      const t = (now - t0) / 1000;
      fig.style.rotate = (amp * 1.6 * Math.sin(t * 2.1)) + 'deg';
      fig.style.translate = `${amp * 5 * k * Math.sin(t * 2.1 + 0.7)}px 0px`;
    });
    if (c.scene.soundEffect) await new Promise((res) => playVoice(c.scene.soundEffect, res));
    else await c.sleep(2500);
    swaying = false;
    await c.sleep(1000);
    fig.style.rotate = '0deg'; fig.style.translate = '0px 0px';

    // four notes land one at a time, showing only a heading
    for (let i = 0; i < notes.length; i++) {
      const s = i % 2 ? 1 : -1;
      sfx.play('stick');
      notes[i].style.opacity = '1';
      await c.anim(notes[i], [
        { opacity: 0, translate: `0px ${-80 * k}px`, rotate: `${s * 8}deg`, scale: '1.1' },
        { opacity: 1, translate: '0px 0px', rotate: '0deg', scale: '1' }
      ], { duration: 700, easing: 'cubic-bezier(.2,1.1,.4,1)', fill: 'forwards' });
      await c.sleep(500);
    }
    await c.sleep(500);

    // the top left corner of each note flickers in turn; a tap opens the message, then it closes
    for (let i = 0; i < notes.length; i++) {
      const w = notes[i], n = md.notes[i];
      const corner = el('div', 'g5-corner', w);
      const hit = el('div', 'g5-corner-hit', w);
      sfx.play('glint');
      await c.tap(hit);
      hit.remove(); corner.remove();
      sfx.play('popSoft');
      const back = el('div', 'g5-backdrop', document.body);
      const card = el('div', 'g5-open', document.body);
      const ci = el('img', 'g5-open-img', card);
      ci.src = resolveAssetUrl(n.src); ci.alt = ''; ci.draggable = false;
      const ct = el('div', 'g5-open-text', card);
      const h = el('div', 'g5-open-head', ct); h.textContent = n.head;
      const m = el('div', 'g5-open-msg', ct); m.textContent = n.msg;
      cleanups.push(() => { back.remove(); card.remove(); });
      c.anim(back, [{ opacity: 0 }, { opacity: 1 }], { duration: 350, fill: 'forwards' });
      await c.anim(card, [{ opacity: 0, scale: '0.55' }, { opacity: 1, scale: '1' }], { duration: 520, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' });
      // stays long enough to read; a tap closes it sooner
      await Promise.race([c.sleep(2600 + 40 * n.msg.length), new Promise((res) => c.later(() => back.addEventListener('click', () => res(), { once: true }), 1500))]);
      sfx.play('click');
      c.anim(back, [{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
      await c.anim(card, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '0.55' }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
      back.remove(); card.remove();
      await c.sleep(450);
    }
    await c.sleep(300);
    c.reveal();
  }

  // 10 ONE MORE STICKER: the goal 03 stamp card, three stickers already in place, the fourth lands
  async function mStamps(c) {
    const md = c.md, lay = md.lay;
    const stage = makeStage(c.slot, lay);
    const card = placeFull(stage, lay, Object.assign({ z: 1 }, md.card));
    const pointer = placeFull(stage, lay, Object.assign({ z: 3 }, md.pointer));
    card.style.opacity = '0'; pointer.style.opacity = '0';
    const cs = md.card.size / 1080, cox = md.card.cx - md.card.size / 2, coy = md.card.cy - md.card.size / 2;
    const cellAt = (i) => ({ x: cox + md.cells[i][0] * cs, y: coy + md.cells[i][1] * cs });
    const starSize = md.starSize || 70;
    const mkStar = (i) => {
      const p = cellAt(i);
      const d = el('div', 'g5-star', stage);
      placeBox(d, { x: p.x - starSize / 2, y: p.y - starSize / 2, w: starSize, h: starSize }, lay);
      d.innerHTML = '<svg viewBox="0 0 100 100"><defs><linearGradient id="g5sg' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset="1" stop-color="#ffb52e"/></linearGradient></defs><path d="M50 6 L62 37 L95 39 L69 59 L78 92 L50 73 L22 92 L31 59 L5 39 L38 37 Z" fill="url(#g5sg' + i + ')" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>';
      d.style.opacity = '0';
      return { d, p };
    };
    const stars = md.cells.map((_, i) => mkStar(i));
    const pre = md.pre == null ? stars.length - 1 : md.pre;
    await c.ready();
    if (!c.alive()) return;
    const k = px(stage, lay);

    c.anim(card, [{ opacity: 0, scale: '0.92' }, { opacity: 1, scale: '1' }], { duration: 700, fill: 'forwards' });
    card.style.opacity = '1';
    await c.sleep(800);
    sfx.play('whoosh');
    c.anim(pointer, [{ opacity: 0, translate: `${-40 * k}px 0px` }, { opacity: 1, translate: '0px 0px' }], { duration: 800, fill: 'forwards' });
    pointer.style.opacity = '1';
    await c.sleep(1100);

    const land = (st) => {
      st.d.style.opacity = '1';
      return c.anim(st.d, [{ opacity: 0, transform: 'scale(0.2) rotate(-90deg)' }, { opacity: 1, transform: 'scale(1.25) rotate(8deg)', offset: 0.65 }, { opacity: 1, transform: 'scale(1) rotate(0)' }], { duration: 650, easing: 'ease-out', fill: 'forwards' });
    };
    // three stickers are already on the board
    for (let i = 0; i < pre; i++) { sfx.play('pinPop'); land(stars[i]); await c.sleep(380); }
    await c.sleep(1100);
    // the fourth lands with a stamp sound and a sparkle
    sfx.play('stamp');
    land(stars[pre]);
    sparkleAt(stage, lay, k, stars[pre].p, 12);
    await c.sleep(900);

    const placed = stars.slice(0, pre + 1);
    let on = true;
    const twinkle = () => {
      if (!on || !c.alive()) return;
      const st = placed[Math.floor(Math.random() * placed.length)];
      sparkleAt(stage, lay, k, st.p, 3);
      if (Math.random() < 0.5) sfx.play('glint');
      c.later(twinkle, 520 + Math.random() * 380);
    };
    twinkle();
    placed.forEach((st) => { st.d.classList.add('g5-twinkle'); });
    // the sparkles stay until the voice ends
    const done = () => { on = false; c.reveal(); };
    if (c.scene.soundEffect) playVoice(c.scene.soundEffect, done);
    else { await c.sleep(2500); done(); }
  }

  // 11 TAP THE 3C DIAMOND: the diamond on the bulb pulses; a tap sparkles, the notebook vanishes, two figures walk in
  async function mDiamond(c) {
    const md = c.md, lay = md.lay;
    const stage = makeStage(c.slot, lay);
    const book = placeFull(stage, lay, Object.assign({ z: 2 }, md.book));
    const carry = placeFull(stage, lay, Object.assign({ z: 3 }, md.carry));
    const gem = el('div', 'g5-gem', stage);
    placeBox(gem, { x: md.gem.x - md.gem.r, y: md.gem.y - md.gem.r, w: md.gem.r * 2, h: md.gem.r * 2 }, lay);
    gem.style.zIndex = '4';
    book.style.opacity = '0'; carry.style.opacity = '0'; gem.style.opacity = '0';
    await c.ready();
    if (!c.alive()) return;
    const k = px(stage, lay);

    await c.anim(book, [{ opacity: 0, scale: '0.9' }, { opacity: 1, scale: '1' }], { duration: 800, fill: 'forwards' });
    book.style.opacity = '1';
    gem.style.opacity = '1';
    gem.classList.add('g5-gem-pulse');
    const hit = addHit(stage, lay, md.hit, 0.15);
    hit.style.zIndex = '30';
    await c.tap(hit);
    hit.remove();

    // sparkle and a chime, then it vanishes
    gem.classList.remove('g5-gem-pulse');
    sfx.play('star');
    sparkleAt(stage, lay, k, md.gem, 16);
    await c.sleep(700);
    sfx.play('glint');
    gem.remove();
    await c.anim(book, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '0.9' }], { duration: 800, easing: 'ease-in', fill: 'forwards' });
    book.style.opacity = '0';
    await c.sleep(450);

    // two figures carrying GOAL pop in on the left and walk to the middle
    const sx = md.fromDx * k;
    carry.style.translate = `${sx}px 0px`;
    carry.style.opacity = '1';
    sfx.play('popSoft');
    await c.anim(carry, [{ opacity: 0, scale: '0.9', translate: `${sx}px ${8 * k}px` }, { opacity: 1, scale: '1', translate: `${sx}px 0px` }], { duration: 600, easing: 'cubic-bezier(.2,1.3,.4,1)' });
    carry.style.transformOrigin = '50% 94%';
    let lastStep = -1;
    await c.tween(md.walkMs || 2800, (t) => {
      const e = easeInOut(t);
      const bob = Math.abs(Math.sin(t * Math.PI * 6)) * 5 * (1 - Math.pow(t, 3));
      carry.style.translate = `${sx * (1 - e)}px ${-bob * k}px`;
      carry.style.rotate = (Math.sin(t * Math.PI * 6) * 1.1 * (1 - t)) + 'deg';
      const s = Math.floor(t * 6);
      if (s !== lastStep && t < 0.98) { lastStep = s; sfx.play('step'); }
    });
    carry.style.translate = '0px 0px'; carry.style.rotate = '0deg';
    c.anim(carry, [{ scale: '1' }, { scale: '1.03' }, { scale: '1' }], { duration: 420, easing: 'ease-out' });
    await c.sleep(1100);
    c.reveal();
  }

  // 12 SOMETHING TO REMEMBER
  async function mNotes(c) {
    let md = c.md, lay = md.lay;
    // narrow screens: the same eight notes in two columns, pad above them
    if (window.innerWidth < 600) {
      const NW = 250, NH = 200, G = 10, PW = md.pad.w, PH = md.pad.h;
      const L = { x0: 0, y0: 0, w: NW * 2 + G, h: PH + 20 + NH * 4 + G * 3, size: 1 };
      md = Object.assign({}, md, {
        lay: L,
        pad: Object.assign({}, md.pad, { x: (L.w - PW) / 2, y: 0 }),
        padStart: { x: (L.w - PW) / 2, y: PH + 20 + NH * 1.5 },
        notes: md.notes.map((n, i) => Object.assign({}, n, {
          x: (i % 2) * (NW + G), y: PH + 20 + Math.floor(i / 2) * (NH + G), w: NW, h: NH
        }))
      });
      lay = L;
    }
    const stage = makeStage(c.slot, lay);
    const pad = addImage(stage, lay, Object.assign({ z: 2 }, md.pad));
    pad.style.opacity = '0';
    const k0 = px(stage, lay);
    // the pad starts where the Canva page shows it only after the tap; on screen
    // it first sits in the middle of the notes area, then moves to the side
    const mid = md.padStart || { x: lay.x0 + lay.w / 2 - md.pad.w / 2, y: md.pad.y };
    const midY = mid.y - md.pad.y;
    const notes = md.notes.map((n, i) => {
      const wrapN = el('div', 'g5-note', stage);
      placeBox(wrapN, n, lay);
      wrapN.style.zIndex = String(3 + i);
      wrapN.style.opacity = '0';
      const im = el('img', 'g5-note-img', wrapN);
      im.src = resolveAssetUrl(n.src); im.alt = ''; im.draggable = false;
      const t = el('div', 'g5-note-text', wrapN);
      t.textContent = n.text;
      if (n.fs) t.style.fontSize = n.fs + 'cqw';
      if (n.dy) t.style.top = (20 + n.dy) + '%';
      if (n.tx != null) { t.style.left = n.tx + '%'; t.style.top = n.ty + '%'; t.style.width = n.tw + '%'; t.style.height = n.th + '%'; }
      return wrapN;
    });

    await c.ready();
    if (!c.alive()) return;
    const k = px(stage, lay);
    const dx = (mid.x - md.pad.x) * k, dy = midY * k;
    pad.style.translate = `${dx}px ${dy}px`;
    await c.anim(pad, [{ opacity: 0, scale: '0.8' }, { opacity: 1, scale: '1' }], { duration: 600, fill: 'forwards' });
    pad.style.opacity = '1';
    glowOn(pad, true); pulseOn(pad, true);
    let padWait = true;
    nudge(c, () => padWait);
    const hit = addHit(stage, lay, Object.assign({}, md.pad, { x: mid.x, y: mid.y }), 0.2);
    hit.style.zIndex = '30';
    await c.tap(hit);
    padWait = false;
    hit.remove();
    pulseOn(pad, false); glowOn(pad, false);

    // pad moves to the side
    sfx.play('whoosh');
    await c.anim(pad, [{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], { duration: 800, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'forwards' });
    pad.style.translate = '0px 0px';

    // notes float in, one at a time, feather light: row 1 left to right, row 2 left to right
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      sfx.play('feather');
      const sway = (i % 2 ? 1 : -1);
      c.anim(n, [
        { opacity: 0, translate: `${sway * 30 * k}px ${-60 * k}px`, rotate: `${sway * 10}deg`, scale: '0.9' },
        { opacity: 1, translate: `${-sway * 8 * k}px ${10 * k}px`, rotate: `${-sway * 3}deg`, scale: '1', offset: 0.7 },
        { opacity: 1, translate: '0px 0px', rotate: '0deg', scale: '1' }
      ], { duration: 1300, easing: 'ease-out', fill: 'forwards' });
      n.style.opacity = '1';
      await c.sleep(950);
    }
    await c.sleep(700);

    // Aurion speaks; the pad glows softly at "a blank note left on the pad"
    if (c.scene.soundEffect) {
      const glowAt = (md.padGlowAt != null ? md.padGlowAt : 0.62);
      let glowed = false;
      playVoice(c.scene.soundEffect, c.reveal, (frac) => {
        if (!glowed && frac >= glowAt) {
          glowed = true;
          sfx.play('glow');
          glowOn(pad, true); pulseOn(pad, true);
        }
      });
    } else {
      c.reveal();
    }
  }

  const G5_MECHANICS = {
    'g5-stickers': { fn: mStickers, gates: true },
    'g5-ramp': { fn: mRamp, gates: true },
    'g5-trio': { fn: mTrio, gates: true },
    'g5-road': { fn: mRoad, gates: true },
    'g5-balance': { fn: mBalance, gates: true },
    'g5-pull': { fn: mPull, gates: true },
    'g5-stamps': { fn: mStamps, gates: true },
    'g5-diamond': { fn: mDiamond, gates: true },
    'g5-notes': { fn: mNotes, gates: true }
  };
}
