/* Lucent sound effects: clicks, toggles, tab changes, applying a wallpaper, the island opening.
   Everything is synthesized live with Web Audio (no sound files), in three packs: Soft, Glass and Retro.
   Settings → Sounds turns them on or off, picks the pack and sets the volume. */
(function () {
  'use strict';
  let ctx = null; let out = null;
  let cfg = { on: true, pack: 'soft', vol: 0.5, hover: false };
  const last = {};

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

  // One enveloped oscillator, optionally sliding in pitch.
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
  // Filtered noise for whooshes.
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
  // A small bell: a sine plus two quieter inharmonic partials.
  function bell(t, f, g = 0.08, dur = 0.45) {
    tone(t, { f, dur, g, a: 0.002 });
    tone(t, { f: f * 2.76, dur: dur * 0.5, g: g * 0.32, a: 0.002 });
    tone(t, { f: f * 5.4, dur: dur * 0.22, g: g * 0.12, a: 0.001 });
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
    }
  };

  function play(name, force) {
    if (!cfg.on && !force) return;
    if (name === 'hover' && !cfg.hover) return;
    const c = ac(); if (!c) return;
    const now = performance.now();
    if (last[name] && now - last[name] < 45) return; // no machine-gun repeats
    last[name] = now;
    const pack = PACKS[cfg.pack] || PACKS.soft;
    const fn = pack[name] || PACKS.soft[name]; if (!fn) return;
    try { fn(c.currentTime + 0.004); } catch {}
  }

  // Sounds for any page: buttons click, switches go on/off, segmented controls tick.
  function wire(root = document) {
    root.addEventListener('pointerdown', (e) => {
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
    root.addEventListener('click', (e) => {
      const sw = e.target.closest && e.target.closest('.sw[aria-pressed], [role="switch"]');
      if (sw) setTimeout(() => play(sw.classList.contains('on') || sw.getAttribute('aria-pressed') === 'true' || sw.getAttribute('aria-checked') === 'true' ? 'on' : 'off'), 0);
    }, true);
    if (cfg.hover !== undefined) {
      let lastEl = null;
      root.addEventListener('mouseover', (e) => {
        if (!cfg.hover) return;
        const el = e.target.closest && e.target.closest('button, .chip, .card, .tile, [data-nav]');
        if (el && el !== lastEl) { lastEl = el; play('hover'); }
        if (!el) lastEl = null;
      }, true);
    }
  }

  window.LucentSFX = {
    play, wire, packs: Object.keys(PACKS),
    set(c) { cfg = { ...cfg, ...(c || {}) }; if (out) out.gain.value = Math.max(0, Math.min(1, cfg.vol)) * 0.9; },
    get cfg() { return { ...cfg }; }
  };
})();
