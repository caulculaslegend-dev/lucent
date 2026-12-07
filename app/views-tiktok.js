/* TikTok wallpapers: a full-screen, vertical feed of live wallpapers. Scroll, watch, set. */
(function () {
  'use strict';
  const { api, esc } = L;

  let el = null; let st = null; let io = null; let keyHandler = null;

  const CATS = [['tiktok', 'For you'], ['gaming', 'Gaming'], ['cars', 'Cars'], ['minecraft', 'Minecraft'], ['nature', 'Scenery'], ['space', 'Space']];

  const slideHTML = (it, i) => `<section class="tt-slide" data-i="${i}" data-key="${esc(it.key)}">
      <video class="tt-vid" poster="${esc(it.thumb)}" data-src="${esc(it.full || it.preview || '')}" muted loop playsinline preload="none"></video>
      <div class="tt-grad"></div>
      <div class="tt-rail">
        <button class="tt-like${L.likes && L.likes.has(it.key) ? ' on' : ''}" data-a="like" title="Like and save to favourites">${ic('heart')}<b>${L.likes ? L.likes.fmt(L.likes.count(it)) : L.fmtNum(it.likes || 0)}</b></button>
        <button class="tt-rail-btn" data-a="save" title="Save to library">${ic('download')}<b>Save</b></button>
        <button class="tt-rail-btn" data-a="apply" title="Set as your wallpaper">${ic('monitor')}<b>Set</b></button>
        <button class="tt-rail-btn" data-a="sound" title="Sound on / off">${ic('volumeOff')}<b>Sound</b></button>
      </div>
      <div class="tt-meta">
        <div class="tt-by">@${esc(it.author || 'lucent')}</div>
        <div class="tt-title">${esc(it.niceTitle || it.title || 'Live wallpaper')}</div>
        <div class="tt-tags">${it.type === 'video' ? '<span class="tt-live">LIVE</span>' : ''}${(it.sets || []).filter((s) => s !== 'interactive' && s !== 'anime').slice(0, 3).map((s) => `<span>#${esc(s)}</span>`).join('')}</div>
        <div class="tt-hint">${ic('heart')} Double-tap to like · scroll for the next wallpaper</div>
      </div>
      <div class="tt-burst" aria-hidden="true">${ic('heart')}</div>
    </section>`;

  async function render(root, params) {
    el = root;
    st = { cat: params.cat && CATS.some(([k]) => k === params.cat) ? params.cat : 'tiktok', items: [], muted: true, gen: 0 };
    root.innerHTML = `<div class="page tt-page">
      <div class="tt-head">
        <div><h1 class="page-title">Wallpaper <span class="grad-text">feed</span></h1>
          <p class="page-sub">A full-screen feed of live wallpapers. Scroll like TikTok, then set the one you like.</p></div>
        <div class="row"><button class="btn" id="ttWeb">${ic('globe')}TikTok feed</button><button class="btn" id="ttMute">${ic('volumeOff')}Sound off</button><button class="btn primary" id="ttApply">${ic('monitor')}Set this one</button></div>
      </div>
      <div class="chips tt-cats" id="ttCats">${CATS.map(([k, n]) => `<button class="chip${k === st.cat ? ' on' : ''}" data-c="${k}">${n}</button>`).join('')}</div>
      <div class="tt-feed" id="ttFeed"></div>
    </div>`;
    const q = (s) => root.querySelector(s);
    q('#ttCats').onclick = (e) => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      st.cat = b.dataset.c;
      root.querySelectorAll('#ttCats .chip').forEach((x) => x.classList.toggle('on', x === b));
      load();
    };
    q('#ttWeb').onclick = async () => {
      try {
        const item = await api('interactive:create', { kind: 'url', url: 'https://www.tiktok.com/foryou', title: 'TikTok feed' });
        if (!item) return;
        await api('wallpaper:apply', item.id, L.selectedDisplay);
        await api('wallpaper:interact', true);
        L.toast('TikTok is live — use the ▲ / ▼ buttons on the right or scroll');
      } catch (err) { L.toast(String(err.message || err).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'err'); }
    };
    q('#ttMute').onclick = () => setMuted(!st.muted);
    q('#ttApply').onclick = () => { const s = activeSlide(); if (s) act(s, 'apply'); };
    q('#ttFeed').addEventListener('click', (e) => {
      const slide = e.target.closest('.tt-slide'); if (!slide) return;
      const b = e.target.closest('[data-a]');
      if (b) { e.stopPropagation(); act(slide, b.dataset.a); return; }
      const v = slide.querySelector('video'); if (!v) return;
      if (v.paused) v.play().catch(() => {}); else v.pause();
    });
    q('#ttFeed').addEventListener('dblclick', (e) => {
      const slide = e.target.closest('.tt-slide'); if (!slide) return;
      if (e.target.closest('[data-a]')) return;
      act(slide, 'like');
      const burst = slide.querySelector('.tt-burst');
      if (burst) { burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go'); }
    });
    keyHandler = (e) => {
      if (L.current !== 'tiktok') return;
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); step(-1); }
      if (e.key === ' ') { e.preventDefault(); const s = activeSlide(); const v = s && s.querySelector('video'); if (v) { if (v.paused) v.play().catch(() => {}); else v.pause(); } }
    };
    document.addEventListener('keydown', keyHandler);
    await load();
  }

  async function load() {
    const gen = ++st.gen;
    const feed = el && el.querySelector('#ttFeed'); if (!feed) return;
    feed.innerHTML = `<div class="tt-loading"><div class="skeleton tt-sk"></div><span>Loading live wallpapers…</span></div>`;
    let items = [];
    try {
      if (st.cat === 'tiktok') {
        items = ((await api('sources:search', { source: 'catalog', set: 'tiktok', page: 1 })) || {}).items || [];
      } else {
        items = ((await api('sources:search', { source: 'catalog', set: st.cat, type: 'video', noAnime: true, sort: 'likes', page: 1 })) || {}).items || [];
        items = items.slice(0, 40);
      }
    } catch (e) { items = []; }
    if (!el || gen !== st.gen) return;
    st.items = items;
    if (!items.length) {
      feed.innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="big-ic">${ic('play')}</div><b>No live wallpapers here yet</b><span>Try another category, or pick “For you”.</span></div>`;
      return;
    }
    feed.innerHTML = items.map(slideHTML).join('');
    observe(feed);
    feed.scrollTop = 0;
    setTimeout(() => { const first = feed.querySelector('.tt-slide'); const v = first && first.querySelector('video'); if (v) playVid(v); }, 60);
  }

  function observe(feed) {
    if (io) io.disconnect();
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const v = e.target.querySelector('video'); if (!v) continue;
        if (e.isIntersecting && e.intersectionRatio > 0.55) {
          // Warm up the next card so a flick doesn't show a blank frame.
          const next = e.target.nextElementSibling;
          const nv = next && next.querySelector('video'); if (nv && !nv.src) nv.src = nv.dataset.src;
          playVid(v);
        } else v.pause();
      }
    }, { root: feed, threshold: [0, 0.55, 0.9] });
    feed.querySelectorAll('.tt-slide').forEach((s) => io.observe(s));
  }

  function playVid(v) {
    if (!v.src) v.src = v.dataset.src;
    v.muted = st.muted;
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  }

  function activeSlide() {
    const feed = el && el.querySelector('#ttFeed'); if (!feed) return null;
    const mid = feed.scrollTop + feed.clientHeight / 2;
    let best = null; let bestD = Infinity;
    feed.querySelectorAll('.tt-slide').forEach((s) => {
      const c = s.offsetTop + s.offsetHeight / 2; const d = Math.abs(c - mid);
      if (d < bestD) { bestD = d; best = s; }
    });
    return best;
  }

  function step(dir) {
    const feed = el && el.querySelector('#ttFeed'); if (!feed) return;
    const s = activeSlide(); if (!s) return;
    const next = dir > 0 ? s.nextElementSibling : s.previousElementSibling;
    if (next) next.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function setMuted(m) {
    st.muted = m;
    const b = el && el.querySelector('#ttMute');
    if (b) { b.innerHTML = `${ic(m ? 'volumeOff' : 'volume')}${m ? 'Sound off' : 'Sound on'}`; b.classList.toggle('primary', !m); }
    const s = activeSlide(); const v = s && s.querySelector('video');
    if (v) { v.muted = m; v.volume = 1; if (!m) v.play().catch(() => {}); }
    el.querySelectorAll('.tt-slide video').forEach((x) => { x.muted = m; });
  }

  async function act(slide, a) {
    const i = +slide.dataset.i;
    const it = st.items[i]; if (!it) return;
    if (a === 'like') {
      if (L.likes) L.likes.toggle(it);
      const on = L.likes && L.likes.has(it.key);
      slide.querySelector('.tt-like').classList.toggle('on', !!on);
      const n = slide.querySelector('.tt-like b');
      if (n && L.likes) n.textContent = L.likes.fmt(L.likes.count(it));
      return;
    }
    if (a === 'sound') { setMuted(!st.muted); return; }
    if (a === 'save') {
      L.toast('Saving to your library…');
      try { await api('sources:download', it); L.toast('Saved to your library'); }
      catch (e) { L.toast(`Couldn’t save: ${clean(e)}`, 'err'); }
      return;
    }
    if (a === 'apply') {
      L.toast('Setting your wallpaper…');
      try { await api('sources:downloadApply', it, L.selectedDisplay || 'all'); L.sfx && L.sfx.play('apply'); L.toast(`“${String(it.title || 'Wallpaper').slice(0, 40)}” is now your wallpaper`); }
      catch (e) { L.toast(`Couldn’t apply: ${clean(e)}`, 'err'); }
    }
  }

  const clean = (e) => String((e && e.message) || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

  L.view('tiktok', {
    render,
    destroy() {
      if (io) io.disconnect(); io = null;
      if (keyHandler) document.removeEventListener('keydown', keyHandler); keyHandler = null;
      if (st) st.gen++;
      el = null;
    }
  });
})();
