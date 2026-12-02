try { if (window.parent !== window && window.parent.__VCLOCK) window.parent.__VCLOCK.adopt(window); } catch (e) { /* not recording */ }
/* Lucent live wallpaper bridge.
   These pages work on their own (paste the link into Lucent's "Add website" to use one on your desktop).
   When the Lucent website shows one inside its MacBook, this lets that page pause it while it's off screen,
   and passes right-clicks up so the desktop menu still opens. */
(function () {
  'use strict';
  // The wallpaper is drawn smaller than its own size on the website, so a lower pixel ratio looks the same
  // and saves a lot of GPU time. On its own (in Lucent) it stays sharp.
  if (window.parent !== window) {
    try { const d = Math.min(window.devicePixelRatio || 1, 1.25); Object.defineProperty(window, 'devicePixelRatio', { get: () => d, configurable: true }); } catch (e) { /* read-only */ }
  }
  const up = (m) => { if (window.parent !== window) window.parent.postMessage(Object.assign({ lucent: '' }, m), '*'); };
  window.addEventListener('contextmenu', (e) => { if (window.parent !== window) { e.preventDefault(); up({ lucent: 'ctx', x: e.clientX, y: e.clientY }); } });
  window.addEventListener('pointerdown', (e) => up({ lucent: 'down', x: e.clientX, y: e.clientY, button: e.button }));
  window.LucentLive = {
    // make() starts the effect and returns something with destroy(); it is paused and resumed on request.
    run(make) {
      let fx = null; let wanted = true;
      const start = () => { if (!fx) { try { fx = make(); } catch (e) { console.warn(e); } } };
      const stop = () => { if (fx && fx.destroy) { try { fx.destroy(); } catch (e) { /* gone */ } } fx = null; };
      window.addEventListener('message', (e) => { const m = e.data || {}; if (m.lucent === 'pause') { wanted = false; stop(); } if (m.lucent === 'play') { wanted = true; start(); } });
      document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (wanted) start(); });
      start();
      up({ lucent: 'ready' });
    }
  };
})();
