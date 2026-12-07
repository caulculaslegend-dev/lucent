/* TikTok: the real TikTok feed as an interactive wallpaper. The scroll feed lives in the Wallpapers tab. */
(function () {
  'use strict';
  const { api } = L;
  L.view('tiktokweb', {
    render(el) {
      el.innerHTML = `<div class="page">
        <div class="page-head"><div><h1 class="page-title">TikTok <span class="grad-text">wallpapers</span></h1>
          <p class="page-sub">The real TikTok feed on your desktop, with ▲ / ▼ scroll buttons right on the wallpaper plus mouse swipe and arrow keys.</p></div></div>
        <div class="ix-grid">
          <div class="ix-card" style="--c:#ff2d55;--i:0;grid-column:span 2"><div class="ix-ic">${ic('play')}</div><h4>TikTok For You</h4>
            <p>Sets tiktok.com/foryou as your live wallpaper and opens interactive mode with on-screen ▲ Up and ▼ Down buttons so you can scroll through videos right on your desktop.</p>
            <div class="row" style="margin-top:10px">
              <button class="btn primary" id="ttOpen">${ic('monitor')}Set TikTok &amp; interact</button>
              <button class="btn" id="ttControl">${ic('cursor')}Open scroll controls</button>
              <button class="btn" id="ttBrowser">${ic('external')}Open in browser</button>
            </div>
            <p class="muted small" style="margin:12px 0 0">On-wallpaper ▲ / ▼ buttons: next/previous video · Wheel / trackpad swipe: scroll · Arrow keys · Esc: finish</p>
          </div>
          <div class="ix-card" style="--c:#8b7bff;--i:1"><div class="ix-ic">${ic('play')}</div><h4>Wallpaper feed</h4><p>The Lucent feed of live wallpapers with like, save and set. It is the next tab, renamed so the two are not confused.</p><button class="btn" id="ttWall">Open Wallpapers tab</button></div>
          <div class="ix-card" style="--c:#34d399;--i:2"><div class="ix-ic">${ic('monitor')}</div><h4>Keep it smooth</h4><p>Pause on full-screen apps is on by default in Settings → Playback. Set 30, 60 or 120 fps for effects there too.</p><button class="btn" data-nav="settings">Open settings</button></div>
        </div>
      </div>`;
      const open = async () => {
        try {
          const item = await api('interactive:create', { kind: 'url', url: 'https://www.tiktok.com/foryou', title: 'TikTok For You' });
          if (!item) return;
          await api('wallpaper:apply', item.id, L.selectedDisplay);
          await api('wallpaper:interact', true);
          L.toast('TikTok is live — use the ▲ / ▼ buttons on the right or scroll');
        } catch (e) { L.toast(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'err'); }
      };
      el.querySelector('#ttOpen').onclick = open;
      el.querySelector('#ttControl').onclick = () => api('wallpaper:interact', true);
      el.querySelector('#ttBrowser').onclick = () => api('open:external', 'https://www.tiktok.com/foryou');
      el.querySelector('#ttWall').onclick = () => L.go('tiktok');
    }
  });
})();
