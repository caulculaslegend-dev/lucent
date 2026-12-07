/* Boot splash: the Lucent mark inside a glowing ring, shown while the app wakes up.
   The first launch gets a slightly longer "unboxing" reveal; later launches are quick. */
(function () {
  'use strict';
  const el = document.getElementById('boot-splash');
  const start = () => { try { return L.start(); } catch (e) { console.error(e); return Promise.resolve(); } };
  // Test screenshots and headless runs skip the splash so they can capture the app itself.
  const test = (window.lucent && window.lucent.test) || /(?:^|[?&])test=1/.test(location.search);
  const hold = /(?:^|[?&])boot=1/.test(location.search);
  if (!el || (test && !hold)) { if (el) el.remove(); start(); return; }
  let first = false;
  try { first = !localStorage.getItem('lucent-boot'); localStorage.setItem('lucent-boot', '1'); } catch {}
  el.classList.toggle('first', first);
  const born = Date.now();
  let gone = false;
  const finish = () => {
    if (gone) return; gone = true;
    el.classList.add('done');
    setTimeout(() => { try { el.remove(); } catch {} }, 780);
  };
  const afterStart = () => { if (!hold) setTimeout(finish, Math.max(0, 900 - (Date.now() - born))); };
  Promise.resolve(start()).then(afterStart).catch(afterStart);
  // Never let the splash hold the app: it is an overlay, so it can go as soon as the animation lands.
  setTimeout(finish, hold ? 12000 : first ? 2600 : 1700);
})();
