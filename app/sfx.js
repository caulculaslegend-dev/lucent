/* Lucent sound effects: keyboard typing, mouse clicks, toggles, tab changes, applying a wallpaper.
   Typing and clicking are separate: each has its own pack and volume, so keys sound like keys and
   clicks sound like clicks. Keyboard/mouse packs are real recordings from MechVibes community packs
   (mechvibes.com/sound-packs), bundled offline; the three house packs are synthesised live. */
(function () {
  'use strict';
  let ctx = null; let out = null;
  let cfg = { on: true, keyPack: 'aula', clickPack: 'soft', vol: 0.5, hover: false };
  const last = {};

  // ---------------------------------------------------------------- house packs (synth)
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ctx = new C({ latencyHint: 'interactive' });
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      out = ctx.createGain(); out.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    out.gain.value = Math.max(0, Math.min(1, cfg.vol)) * 0.9;
    return ctx;
  }

  function tone(t, { f, f2, type = 'sine', dur = 0.08, a = 0.003, g = 0.2, pan = 0 }) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(g, t + a);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o.connect(e);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(out);
    o.start(t); o.stop(t + dur + 0.03);
  }
  let noiseBuf = null;
  function noise(t, { dur = 0.18, g = 0.06, from = 600, to = 3000, q = 0.9 }) {
    if (!noiseBuf) { const n = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, n, n); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(from, t); bp.frequency.exponentialRampToValueAtTime(to, t + dur);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + dur * 0.35); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp).connect(e).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  }
  function bell(t, f, g = 0.08, dur = 0.45) {
    tone(t, { f, dur, g, a: 0.002 });
    tone(t, { f: f * 2.76, dur: dur * 0.5, g: g * 0.32, a: 0.002 });
    tone(t, { f: f * 5.4, dur: dur * 0.22, g: g * 0.12, a: 0.001 });
  }
  function thump(t, { pitch = 140, g = 0.16, dur = 0.085, cut = 1400, q = 0.7, tick = 0.06 } = {}) {
    if (!noiseBuf) { const n = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, n, n); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    tone(t, { f: pitch, f2: pitch * 0.52, dur, g: g * 0.85, a: 0.0015 });
    tone(t, { f: pitch * 2.4, f2: pitch * 1.3, type: 'triangle', dur: dur * 0.55, g: g * 0.22, a: 0.001 });
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = q;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
    const e = ctx.createGain();
    e.gain.setValueAtTime(tick, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    s.connect(hp).connect(lp).connect(e).connect(out); s.start(t, Math.random() * 0.4); s.stop(t + 0.06);
  }

  const PACKS = {
    soft: {
      click: (t) => tone(t, { f: 1250, f2: 720, dur: 0.05, g: 0.11 }),
      hover: (t) => tone(t, { f: 2000, f2: 1700, dur: 0.022, g: 0.02 }),
      tick: (t) => tone(t, { f: 1500, f2: 1150, dur: 0.035, g: 0.07 }),
      on: (t) => { tone(t, { f: 660, dur: 0.07, g: 0.1 }); tone(t + 0.06, { f: 990, dur: 0.11, g: 0.1 }); },
      off: (t) => { tone(t, { f: 880, dur: 0.07, g: 0.09 }); tone(t + 0.06, { f: 587, dur: 0.11, g: 0.09 }); },
      tab: (t) => { noise(t, { dur: 0.17, g: 0.03, from: 450, to: 2400 }); tone(t + 0.02, { f: 520, f2: 780, dur: 0.12, g: 0.05 }); },
      apply: (t) => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(t + i * 0.07, { f, dur: 0.38, g: 0.085, a: 0.004, pan: (i - 1.5) * 0.15 })),
      open: (t) => tone(t, { f: 380, f2: 760, dur: 0.15, g: 0.06 }),
      close: (t) => tone(t, { f: 720, f2: 360, dur: 0.13, g: 0.045 }),
      pop: (t) => tone(t, { f: 900, f2: 1400, dur: 0.06, g: 0.08 }),
      error: (t) => { tone(t, { f: 233, dur: 0.1, g: 0.11, type: 'triangle' }); tone(t + 0.12, { f: 196, dur: 0.14, g: 0.11, type: 'triangle' }); }
    },
    glass: {
      click: (t) => bell(t, 2093, 0.045, 0.16),
      hover: (t) => bell(t, 3136, 0.012, 0.08),
      tick: (t) => bell(t, 2637, 0.03, 0.12),
      on: (t) => { bell(t, 1318.5, 0.06, 0.3); bell(t + 0.07, 1975.5, 0.06, 0.36); },
      off: (t) => { bell(t, 1975.5, 0.05, 0.28); bell(t + 0.07, 1318.5, 0.05, 0.32); },
      tab: (t) => { noise(t, { dur: 0.2, g: 0.025, from: 1800, to: 6000, q: 1.4 }); bell(t + 0.03, 1567.98, 0.045, 0.3); },
      apply: (t) => [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(t + i * 0.075, f, 0.06, 0.6)),
      open: (t) => { bell(t, 1174.7, 0.04, 0.25); bell(t + 0.05, 1760, 0.035, 0.3); },
      close: (t) => bell(t, 1174.7, 0.03, 0.2),
      pop: (t) => bell(t, 2349, 0.05, 0.2),
      error: (t) => { bell(t, 311, 0.09, 0.35); bell(t + 0.14, 277, 0.09, 0.4); }
    },
    retro: {
      click: (t) => tone(t, { f: 880, type: 'square', dur: 0.03, g: 0.045 }),
      hover: (t) => tone(t, { f: 1760, type: 'square', dur: 0.012, g: 0.012 }),
      tick: (t) => tone(t, { f: 1320, type: 'square', dur: 0.025, g: 0.035 }),
      on: (t) => { tone(t, { f: 523.25, type: 'square', dur: 0.05, g: 0.04 }); tone(t + 0.05, { f: 1046.5, type: 'square', dur: 0.07, g: 0.04 }); },
      off: (t) => { tone(t, { f: 1046.5, type: 'square', dur: 0.05, g: 0.04 }); tone(t + 0.05, { f: 523.25, type: 'square', dur: 0.07, g: 0.04 }); },
      tab: (t) => tone(t, { f: 220, f2: 880, type: 'square', dur: 0.09, g: 0.035 }),
      apply: (t) => [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(t + i * 0.055, { f, type: 'square', dur: 0.07, g: 0.04 })),
      open: (t) => tone(t, { f: 330, f2: 990, type: 'square', dur: 0.1, g: 0.03 }),
      close: (t) => tone(t, { f: 990, f2: 330, type: 'square', dur: 0.1, g: 0.025 }),
      pop: (t) => tone(t, { f: 660, f2: 1320, type: 'square', dur: 0.05, g: 0.035 }),
      error: (t) => { tone(t, { f: 110, type: 'square', dur: 0.12, g: 0.05 }); tone(t + 0.14, { f: 98, type: 'square', dur: 0.16, g: 0.05 }); }
    },
    // House keyboard packs, synthesised. Thocky is deep and lubed; Creamy is lighter and rounder.
    thock: {
      click: (t) => thump(t, { pitch: 128, g: 0.2, dur: 0.095, cut: 1050, q: 0.8, tick: 0.055 }),
      key: (t) => thump(t, { pitch: 172, g: 0.13, dur: 0.062, cut: 1500, q: 0.9, tick: 0.085 }),
      hover: (t) => thump(t, { pitch: 320, g: 0.028, dur: 0.03, cut: 2300, q: 1, tick: 0.018 }),
      tick: (t) => thump(t, { pitch: 210, g: 0.1, dur: 0.055, cut: 1650, q: 0.9, tick: 0.05 }),
      on: (t) => { thump(t, { pitch: 132, g: 0.18, dur: 0.085, cut: 1100 }); thump(t + 0.055, { pitch: 188, g: 0.13, dur: 0.06, cut: 1450 }); },
      off: (t) => { thump(t, { pitch: 188, g: 0.13, dur: 0.06, cut: 1450 }); thump(t + 0.055, { pitch: 132, g: 0.16, dur: 0.08, cut: 1100 }); },
      tab: (t) => { thump(t, { pitch: 150, g: 0.15, dur: 0.08, cut: 1250 }); noise(t + 0.01, { dur: 0.13, g: 0.02, from: 500, to: 2000 }); },
      apply: (t) => [150, 170, 195, 235].forEach((p, i) => thump(t + i * 0.07, { pitch: p, g: 0.16, dur: 0.08, cut: 1300 })),
      open: (t) => thump(t, { pitch: 110, g: 0.14, dur: 0.08, cut: 900 }),
      close: (t) => thump(t, { pitch: 230, g: 0.11, dur: 0.06, cut: 1500 }),
      pop: (t) => thump(t, { pitch: 280, g: 0.12, dur: 0.055, cut: 1900, tick: 0.09 }),
      error: (t) => { thump(t, { pitch: 92, g: 0.2, dur: 0.14, cut: 650, tick: 0.03 }); thump(t + 0.14, { pitch: 82, g: 0.2, dur: 0.16, cut: 600, tick: 0.03 }); }
    },
    cream: {
      click: (t) => { thump(t, { pitch: 240, g: 0.13, dur: 0.07, cut: 2600, q: 1.1, tick: 0.1 }); tone(t, { f: 520, f2: 330, dur: 0.045, g: 0.035 }); },
      key: (t) => { thump(t, { pitch: 300, g: 0.085, dur: 0.05, cut: 3000, q: 1.1, tick: 0.12 }); tone(t, { f: 640, f2: 430, dur: 0.032, g: 0.03 }); },
      hover: (t) => tone(t, { f: 1200, f2: 950, dur: 0.02, g: 0.014 }),
      tick: (t) => thump(t, { pitch: 360, g: 0.075, dur: 0.042, cut: 3300, tick: 0.09 }),
      on: (t) => { thump(t, { pitch: 270, g: 0.12, dur: 0.06, cut: 2800 }); tone(t + 0.05, { f: 780, dur: 0.07, g: 0.035 }); },
      off: (t) => { thump(t, { pitch: 300, g: 0.1, dur: 0.055, cut: 2800 }); tone(t + 0.05, { f: 520, dur: 0.07, g: 0.03 }); },
      tab: (t) => { thump(t, { pitch: 330, g: 0.1, dur: 0.06, cut: 3200 }); noise(t + 0.01, { dur: 0.12, g: 0.018, from: 1600, to: 4200, q: 1.4 }); },
      apply: (t) => [260, 330, 392, 520].forEach((f, i) => { thump(t + i * 0.065, { pitch: f * 0.7, g: 0.1, dur: 0.06, cut: 2800 }); tone(t + i * 0.065, { f, dur: 0.18, g: 0.03 }); }),
      open: (t) => thump(t, { pitch: 220, g: 0.1, dur: 0.06, cut: 2300 }),
      close: (t) => thump(t, { pitch: 340, g: 0.08, dur: 0.05, cut: 3000 }),
      pop: (t) => { thump(t, { pitch: 420, g: 0.09, dur: 0.045, cut: 3400 }); tone(t, { f: 880, f2: 1180, dur: 0.05, g: 0.03 }); },
      error: (t) => { thump(t, { pitch: 160, g: 0.15, dur: 0.11, cut: 1200 }); thump(t + 0.12, { pitch: 140, g: 0.15, dur: 0.13, cut: 1100 }); }
    }
  };

  // ---------------------------------------------------------------- recorded packs (MechVibes)
  const RECORDED = {};
  for (const p of (window.LUCENT_SOUNDPACKS || [])) RECORDED[p.id] = p;
  const loaded = {}; // id -> { ready, buffers }
  const loading = {}; // id -> promise

  function b64ToArrayBuffer(uri) {
    const b64 = uri.slice(uri.indexOf(',') + 1);
    const bin = atob(b64); const len = bin.length; const arr = new Uint8Array(len);
    for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
    return arr.buffer;
  }
  function loadPack(id) {
    const pack = RECORDED[id]; if (!pack) return Promise.resolve(null);
    if (loaded[id] && loaded[id].ready) return Promise.resolve(loaded[id]);
    if (loading[id]) return loading[id];
    const c = ac(); if (!c) return Promise.resolve(null);
    const st = { ready: false, buffers: {} }; loaded[id] = st;
    loading[id] = Promise.all(Object.entries(pack.files).map(async ([file, uri]) => {
      try {
        const buf = await c.decodeAudioData(b64ToArrayBuffer(uri));
        st.buffers[file] = buf;
      } catch (e) { /* skip a bad file */ }
    })).then(() => { st.ready = true; return st; });
    return loading[id];
  }
  function preload() { if (RECORDED[cfg.keyPack]) loadPack(cfg.keyPack); if (RECORDED[cfg.clickPack]) loadPack(cfg.clickPack); }

  const KEY_NAMES = /^(Key[A-Z]|Digit[0-9]|F[0-9]{1,2}|Space|Spacebar|Enter|Backspace|Tab|Escape|Shift|ShiftLeft|ShiftRight|Control|ControlLeft|ControlRight|Alt|AltLeft|AltRight|Meta|MetaLeft|MetaRight|CapsLock|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Backquote|Arrow(Up|Down|Left|Right)|Delete|Insert|Home|End|PageUp|PageDown|Numpad[0-9])/;
  function keyDefName(pack, e) {
    const defs = pack.defs || {};
    if (e && e.code) {
      if (defs[e.code]) return e.code;
      const alt = { Space: ['Spacebar', 'Space'], Enter: ['Enter', 'NumpadEnter'], Backspace: ['Backspace'], ShiftLeft: ['ShiftLeft', 'Shift'], ShiftRight: ['ShiftRight', 'Shift'], ControlLeft: ['ControlLeft', 'Control'], ControlRight: ['ControlRight', 'Control'], AltLeft: ['AltLeft', 'Alt'], AltRight: ['AltRight', 'Alt'], MetaLeft: ['MetaLeft', 'Meta'], MetaRight: ['MetaRight', 'Meta'] }[e.code];
      if (alt) for (const n of alt) if (defs[n]) return n;
      if (/^Key/.test(e.code) || /^Digit/.test(e.code)) { /* fall through to random */ }
    }
    const names = Object.keys(defs).filter((n) => KEY_NAMES.test(n));
    return names.length ? names[(Math.random() * names.length) | 0] : Object.keys(defs)[0];
  }
  function clickDefName(pack) {
    const defs = pack.defs || {};
    for (const n of ['MouseLeft', 'MouseRight', 'MouseMiddle', 'Mouse5']) if (defs[n]) return n;
    return Object.keys(defs)[0];
  }
  function playRecorded(pack, defName, gain) {
    const c = ac(); if (!c) return;
    const st = loaded[pack.id];
    if (!st || !st.ready) { loadPack(pack.id); return; }
    const def = pack.defs[defName]; if (!def) return;
    const buf = st.buffers[def.f]; if (!buf) return;
    const take = def.t[(Math.random() * def.t.length) | 0];
    const off = Math.max(0, Math.min(buf.duration - 0.01, take[0] / 1000));
    const dur = Math.max(0.02, Math.min(buf.duration - off, (take[1] - take[0]) / 1000));
    const s = c.createBufferSource(); s.buffer = buf;
    s.playbackRate.value = 0.965 + Math.random() * 0.07;
    const g = c.createGain(); g.gain.value = (pack.gain == null ? 0.9 : pack.gain) * (gain == null ? 1 : gain);
    s.connect(g).connect(out);
    s.start(c.currentTime + 0.004, off, dur);
  }

  // ---------------------------------------------------------------- dispatch
  function houseFor(name) {
    const p = PACKS[cfg.clickPack];
    return p || PACKS.soft;
  }
  function play(name, force, ev) {
    if (!cfg.on && !force) return;
    if (name === 'hover' && !cfg.hover) return;
    const c = ac(); if (!c) return;
    const now = performance.now();
    if (last[name] && now - last[name] < 30) return;
    last[name] = now;

    if (name === 'key') {
      if (cfg.keyPack === 'none') return;
      const pack = RECORDED[cfg.keyPack];
      if (pack) { playRecorded(pack, keyDefName(pack, ev), 1); return; }
      const synth = PACKS[cfg.keyPack];
      if (synth && synth.key) { try { synth.key(c.currentTime + 0.004); } catch {} }
      return;
    }
    if (name === 'click' || name === 'tick') {
      if (cfg.clickPack === 'none') return;
      const pack = RECORDED[cfg.clickPack];
      if (pack) { playRecorded(pack, clickDefName(pack), name === 'tick' ? 0.75 : 1); return; }
    }
    const pack = houseFor(name);
    const fn = pack[name] || pack.click || PACKS.soft[name]; if (!fn) return;
    try { fn(c.currentTime + 0.004); } catch {}
  }

  // Sounds for any page: buttons click, switches go on/off, segmented controls tick, typing keys.
  function wire(root = document) {
    let primed = false;
    const prime = () => { if (primed) return; primed = true; ac(); preload(); };
    root.addEventListener('pointerdown', (e) => {
      prime();
      if (e.button !== 0) return;
      const el = e.target.closest('button, [role="button"], .chip, .card, .tile, a[href], select, summary, [data-nav], [data-go]');
      if (!el || el.disabled || el.closest('[data-sfx="none"]')) return;
      if (el.matches('.switch, .sw, [role="switch"]') || el.closest('label.switch')) return;
      play(el.matches('.seg button, .chip, .seg *') ? 'tick' : 'click');
    }, true);
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t && t.matches && t.matches('input[type="checkbox"]')) play(t.checked ? 'on' : 'off');
    }, true);
    root.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      const t = e.target;
      if (!t || !t.matches || !t.matches('textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]), [contenteditable="true"], [contenteditable=""]')) return;
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') play('key', false, e);
    }, true);
    root.addEventListener('click', (e) => {
      const sw = e.target.closest && e.target.closest('.sw[aria-pressed], [role="switch"]');
      if (sw) setTimeout(() => play(sw.classList.contains('on') || sw.getAttribute('aria-pressed') === 'true' || sw.getAttribute('aria-checked') === 'true' ? 'on' : 'off'), 0);
    }, true);
    let lastEl = null;
    root.addEventListener('mouseover', (e) => {
      if (!cfg.hover) return;
      const el = e.target.closest && e.target.closest('button, .chip, .card, .tile, [data-nav]');
      if (el && el !== lastEl) { lastEl = el; play('hover'); }
      if (!el) lastEl = null;
    }, true);
  }

  window.LucentSFX = {
    play, wire,
    packs: Object.keys(PACKS),
    recorded: RECORDED,
    set(c) { cfg = { ...cfg, ...(c || {}) }; if (out) out.gain.value = Math.max(0, Math.min(1, cfg.vol)) * 0.9; if (ctx) preload(); },
    get cfg() { return { ...cfg }; }
  };
})();
