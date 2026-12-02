/* Small changes for the web preview, applied after the app's own scripts load (see demo-api.js). */
(function () {
  'use strict';
  const L = window.L; if (!L) return;
  // Likes need an account in the app. Here they just stay on this page.
  if (L.likes) {
    L.likes.toggle = function (it) {
      const k = it.key; if (this.mine.has(k)) this.mine.delete(k); else this.mine.add(k);
      this.paint(k); if (this.mine.has(k)) L.toast('Liked. In the app, likes count toward Most popular.');
    };
  }
  // Say what this is, in the app's own top bar.
  const mark = () => {
    const left = document.querySelector('#topbar .tb-left'); if (!left || left.querySelector('.pv-tag')) return;
    const s = document.createElement('span'); s.className = 'pv-tag'; s.textContent = 'Preview';
    s.title = 'A small preview of the Lucent app, running on this website'; left.appendChild(s);
  };
  const st = document.createElement('style');
  st.textContent = '.pv-tag{margin-left:10px;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;letter-spacing:.01em;color:#fff;background:linear-gradient(135deg,var(--acc),var(--acc2));box-shadow:0 2px 10px rgba(10,132,255,.35);white-space:nowrap}';
  document.head.appendChild(st);
  const t = setInterval(() => { mark(); if (document.querySelector('.pv-tag')) clearInterval(t); }, 200);
})();
