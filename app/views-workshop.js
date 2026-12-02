/* Steam Workshop: browse Wallpaper Engine's and ScreenPlay's Workshops, Get → Steam → library. */
(function () {
  'use strict';
  const { api, $$, esc } = L;

  const SORTS = [['trend', 'Trending'], ['top', 'Top rated'], ['subs', 'Most popular'], ['new', 'Newest']];
  const SRC = {
    we: { name: 'Wallpaper Engine', types: [['Video', 'Video'], ['Web', 'Web'], ['Scene', 'Scene (preview only)'], ['', 'All types']], def: 'Video',
      tags: ['Anime', 'Game', 'Landscape', 'Nature', 'Cyberpunk', 'Sci-Fi', 'Fantasy', 'Pixel art', 'Retro', 'Relaxing', 'Abstract', 'Cartoon', 'Vehicle', 'Music', 'Animal', 'Technology', 'CGI', 'Medieval', 'Memes', 'Sports', 'Television'] },
    sp: { name: 'ScreenPlay', types: [['', 'All types'], ['Videos', 'Video']], def: '', tags: [] }
  };
  const KIND = { video: ['Video', 'live'], web: ['Web', 'acc'], scene: ['Scene', ''], app: ['App', ''], site: ['Website', 'acc'], gif: ['GIF', 'acc'], widget: ['Widget', ''], other: ['', ''] };
  const playable = (app, k) => k === 'video' || k === 'web' || k === 'gif' || k === 'site' || (app === 'sp' && k === 'other');

  let st = null; let io = null; let el = null; let hoverT = null; let offImported = null; let focusFn = null;

  const fmt = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1000 ? `${(n / 1000).toFixed(n >= 1e4 ? 0 : 1)}k` : String(n || 0);
  const mb = (b) => b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`;
  const stars = (s) => s < 0 ? '' : `<span class="ws-stars" title="${s} of 5 stars">${'★'.repeat(s)}<i>${'★'.repeat(5 - s)}</i></span>`;

  function btnHTML(it) {
    if (it.state === 'library') return `<button class="ws-get done" data-a="use">${ic('check')}In library</button>`;
    if (it.state === 'pending') return `<button class="ws-get wait" data-a="get" title="Click Subscribe in Steam. Lucent adds it when Steam finishes downloading."><i class="sp"></i>Waiting for Steam</button>`;
    if (it.state === 'ondisk') return `<button class="ws-get" data-a="get">${ic('plus')}Add to library</button>`;
    return `<button class="ws-get" data-a="get">${ic('download')}Get</button>`;
  }

  function cardHTML(it, i) {
    const [kn, kc] = KIND[it.kind] || KIND.other;
    const canPlay = playable(st.app, it.kind);
    return `<div class="ws-card" data-id="${esc(it.id)}" style="--i:${i % 30}">
      <div class="ws-thumb"><div class="ws-img" style="background-image:url('${esc(it.thumb)}')"></div><img class="ws-anim" alt=""></div>
      <div class="ws-top">${kn ? `<span class="tag ${kc}">${kn}</span>` : ''}${canPlay ? '' : '<span class="tag">Preview only</span>'}</div>
      <div class="ws-shade"></div>
      <div class="ws-info"><div class="ttl" title="${esc(it.title)}">${esc(it.title)}</div><div class="by">${it.author ? `${esc(it.author)} · ` : ''}${ic('user')}${fmt(it.subs)}</div></div>
      <div class="ws-btn">${btnHTML(it)}</div>
    </div>`;
  }

  function setupHTML(s) {
    if (!s) return '';
    const mac = s.platform === 'darwin';
    if (st.app === 'we' && s.platform !== 'win32') {
      return `<div class="ws-note">${ic('info')}<div><b>Wallpaper Engine only runs on Windows</b>, so Steam won't download these on a ${mac ? 'Mac' : 'Linux PC'}. You can still subscribe here for your Windows PC. For wallpapers that download on this ${mac ? 'Mac' : 'computer'}, use ScreenPlay's Workshop: it's free on Steam.</div><button class="btn sm primary" data-ws="tosp">Switch to ScreenPlay</button></div>`;
    }
    if (!s.steam) return `<div class="ws-note">${ic('steam')}<div><b>Steam isn't installed.</b> Workshop wallpapers download through Steam with your own account. Install it once, then come back.</div><button class="btn sm primary" data-ws="getsteam">Get Steam</button></div>`;
    if (st.app === 'we' && !s.apps.we) return `<div class="ws-note">${ic('steam')}<div><b>Steam downloads these for Wallpaper Engine owners.</b> Get Wallpaper Engine on Steam, then Get any wallpaper here and Lucent adds it to your library. Or use ScreenPlay's Workshop, which is free.</div><button class="btn sm" data-ws="tosp">ScreenPlay instead</button><button class="btn sm primary" data-ws="install">Wallpaper Engine on Steam</button></div>`;
    if (st.app === 'sp' && !s.apps.sp) return `<div class="ws-note">${ic('steam')}<div><b>One-time setup:</b> install ScreenPlay in Steam (it's free). Steam then downloads anything you Get here, and Lucent picks it up by itself.</div><button class="btn sm primary" data-ws="install">Install ScreenPlay</button></div>`;
    return `<div class="ws-steps"><span><b>1</b>Get</span><i></i><span><b>2</b>Click Subscribe in Steam</span><i></i><span><b>3</b>It lands in your Library</span></div>`;
  }

  function render(root, params) {
    el = root;
    const saved = L.state.settings.wsSource;
    const app = params.app || (SRC[saved] ? saved : (L.MAC ? 'sp' : 'we'));
    st = { app, q: params.q || '', sort: 'trend', type: SRC[app].def, tag: '', page: 1, items: [], loading: false, more: true, gen: 0, status: null };
    root.innerHTML = `<div class="page ws-page">
      <div class="page-head"><div><h1 class="page-title">Steam <span class="grad-text">Workshop</span></h1><p class="page-sub">Millions of community wallpapers. Hit Get, subscribe in Steam, and Lucent puts it in your library on its own.</p></div>
        <div class="row"><div class="seg" id="wsApp">${Object.entries(SRC).map(([k, v]) => `<button data-v="${k}" class="${k === app ? 'on' : ''}">${v.name}</button>`).join('')}</div></div></div>
      <div id="wsSetup"></div>
      <div class="ws-bar">
        <label class="ws-search">${ic('search')}<input id="wsQ" placeholder="Search the Workshop" value="${esc(st.q)}" spellcheck="false"><button class="ws-clear" id="wsClear" title="Clear"${st.q ? '' : ' hidden'}>${ic('x')}</button></label>
        <div class="seg" id="wsSort">${SORTS.map(([k, n]) => `<button data-v="${k}" class="${k === st.sort ? 'on' : ''}">${n}</button>`).join('')}</div>
        <select class="select" id="wsType"></select>
      </div>
      <div class="chips" id="wsTags"></div>
      <div class="ws-grid" id="wsGrid"></div>
      <div class="sentinel" id="wsSent"></div>
    </div>`;
    const q = (s) => root.querySelector(s);
    const paintFilters = () => {
      q('#wsType').innerHTML = SRC[st.app].types.map(([v, n]) => `<option value="${v}" ${v === st.type ? 'selected' : ''}>${n}</option>`).join('');
      const tags = SRC[st.app].tags;
      q('#wsTags').innerHTML = tags.length ? ['', ...tags].map((t) => `<button class="chip${t === st.tag ? ' on' : ''}" data-t="${esc(t)}">${t || 'All'}</button>`).join('') : '';
      q('#wsTags').hidden = !tags.length;
    };
    paintFilters();
    q('#wsApp').onclick = (e) => {
      const b = e.target.closest('[data-v]'); if (!b || b.dataset.v === st.app) return;
      switchApp(b.dataset.v); paintFilters();
    };
    const switchApp = (a) => {
      st.app = a; st.type = SRC[a].def; st.tag = '';
      $$('#wsApp button', root).forEach((x) => x.classList.toggle('on', x.dataset.v === a));
      api('settings:set', { wsSource: a });
      paintSetup(); paintFilters(); reset();
    };
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ws]'); if (!b) return;
      const a = b.dataset.ws;
      if (a === 'tosp') { switchApp('sp'); paintFilters(); }
      else if (a === 'getsteam') api('steam:getSteam');
      else if (a === 'install') api('steam:install', st.app);
    });
    q('#wsSort').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; st.sort = b.dataset.v; $$('#wsSort button', root).forEach((x) => x.classList.toggle('on', x === b)); if (st.q) { st.q = ''; q('#wsQ').value = ''; q('#wsClear').hidden = true; } reset(); };
    q('#wsType').onchange = (e) => { st.type = e.target.value; reset(); };
    q('#wsTags').onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; st.tag = b.dataset.t; $$('#wsTags .chip', root).forEach((x) => x.classList.toggle('on', x === b)); reset(); };
    let qt = null;
    q('#wsQ').oninput = (e) => { q('#wsClear').hidden = !e.target.value; clearTimeout(qt); qt = setTimeout(() => { const v = e.target.value.trim(); if (v !== st.q) { st.q = v; reset(); } }, 500); };
    q('#wsQ').onkeydown = (e) => { if (e.key === 'Enter') { clearTimeout(qt); st.q = e.target.value.trim(); reset(); } };
    q('#wsClear').onclick = (e) => { e.preventDefault(); q('#wsQ').value = ''; q('#wsClear').hidden = true; if (st.q) { st.q = ''; reset(); } };

    const grid = q('#wsGrid');
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('.ws-card'); if (!card) return;
      const it = st.items.find((x) => x.id === card.dataset.id); if (!it) return;
      const a = e.target.closest('[data-a]');
      if (a && a.dataset.a === 'get') { e.stopPropagation(); get(it); return; }
      if (a && a.dataset.a === 'use') { e.stopPropagation(); use(it); return; }
      details(it);
    });
    grid.addEventListener('mouseover', (e) => {
      const card = e.target.closest('.ws-card'); if (!card || card.classList.contains('anim')) return;
      clearTimeout(hoverT);
      hoverT = setTimeout(() => {
        const it = st.items.find((x) => x.id === card.dataset.id); if (!it || !card.matches(':hover')) return;
        const img = card.querySelector('.ws-anim'); img.onload = () => card.classList.add('anim'); img.src = it.preview;
      }, 380);
    });
    grid.addEventListener('mouseout', (e) => {
      const card = e.target.closest('.ws-card'); if (!card || card.contains(e.relatedTarget)) return;
      clearTimeout(hoverT); card.classList.remove('anim'); const img = card.querySelector('.ws-anim'); img.onload = null; img.removeAttribute('src');
    });

    io = new IntersectionObserver((ents) => { if (ents.some((x) => x.isIntersecting)) load(); }, { root: document.querySelector('#view'), rootMargin: '800px' });
    io.observe(q('#wsSent'));
    offImported = window.lucent.on('steam:imported', (m) => {
      const it = st && st.items.find((x) => x.id === m.id);
      if (it) { it.state = 'library'; it.libId = m.libId; paintCard(it); }
      const open = document.querySelector(`.ws-modal[data-id="${CSS.escape(m.id)}"]`);
      if (open && it) open.querySelector('.ws-mbtn').innerHTML = modalBtns(it);
    });
    focusFn = () => paintSetup(true);
    window.addEventListener('focus', focusFn);
    paintSetup(true);
    reset();
  }

  async function paintSetup(refresh) {
    if (!el) return;
    if (refresh || !st.status) st.status = await api('steam:status').catch(() => null);
    const box = el && el.querySelector('#wsSetup'); if (!box) return;
    box.innerHTML = setupHTML(st.status);
  }

  function paintCard(it) {
    const c = el && el.querySelector(`.ws-card[data-id="${CSS.escape(it.id)}"] .ws-btn`);
    if (c) c.innerHTML = btnHTML(it);
  }

  function reset() {
    st.gen++; st.items = []; st.page = 1; st.more = true; st.loading = false;
    const grid = el.querySelector('#wsGrid');
    grid.innerHTML = Array.from({ length: 12 }, (_, i) => `<div class="skeleton ws-sk" style="--i:${i}"></div>`).join('');
    el.querySelector('#wsSent').textContent = '';
    load(true);
  }

  async function load(first) {
    if (!st || st.loading || !st.more) return;
    st.loading = true;
    const gen = st.gen;
    const sent = el.querySelector('#wsSent');
    if (!first) sent.innerHTML = '<i class="sp"></i>';
    const r = await api('steam:browse', { app: st.app, q: st.q, sort: st.sort, type: st.type, tag: st.tag, page: st.page });
    if (!st || gen !== st.gen) return;
    st.loading = false;
    const grid = el.querySelector('#wsGrid');
    if (r.error) {
      st.more = false;
      if (first) grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="big-ic">${ic('steam')}</div><b>Couldn't load the Workshop</b><span>${esc(r.error)}</span><button class="btn sm" id="wsRetry">${ic('refresh')}Try again</button></div>`;
      else sent.innerHTML = `<button class="btn sm" id="wsRetry">${ic('refresh')}Load more</button>`;
      const rb = el.querySelector('#wsRetry'); if (rb) rb.onclick = () => { st.more = true; first ? reset() : load(); };
      return;
    }
    const fresh = r.items.filter((x) => !st.items.find((y) => y.id === x.id));
    if (first) grid.innerHTML = '';
    const start = st.items.length;
    st.items.push(...fresh);
    grid.insertAdjacentHTML('beforeend', fresh.map((it, i) => cardHTML(it, start + i)).join(''));
    st.page++; st.more = !!r.more;
    if (first && !st.items.length) grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="big-ic">${ic('search')}</div><b>Nothing found</b><span>Try another search, sort or tag.</span></div>`;
    sent.textContent = st.more ? '' : (st.items.length ? 'That’s everything ✦' : '');
    // keep filling the screen if the sentinel is still visible (results that were filtered out can leave short pages)
    requestAnimationFrame(() => { const s = el && el.querySelector('#wsSent'); if (s && st.more && s.getBoundingClientRect().top < innerHeight + 600) load(); });
  }

  async function get(it) {
    if (it.state === 'library') return use(it);
    if (it.state === 'pending') {
      // ask Steam to show it again (maybe they closed the window)
      api('steam:open', { id: it.id });
      return;
    }
    const prev = it.state; it.state = 'pending'; paintCard(it);
    const r = await api('steam:get', { app: st.app, id: it.id, title: it.title });
    if (r.error) { it.state = prev; paintCard(it); L.toast(r.error, 'err'); return; }
    it.state = r.state; if (r.libId) it.libId = r.libId; paintCard(it);
    if (r.state === 'library') L.toast(r.playable === false ? `Added a preview of “${it.title}”` : `“${it.title}” is in your library`);
    else if (r.opened === 'web') L.toast('Opened on the Steam website. Click Subscribe there (Steam must be installed to download it).');
    else L.toast('Click Subscribe in Steam. Lucent adds it when the download finishes.');
    const open = document.querySelector(`.ws-modal[data-id="${CSS.escape(it.id)}"]`);
    if (open) open.querySelector('.ws-mbtn').innerHTML = modalBtns(it);
  }

  async function use(it) {
    if (!it.libId) { L.go('library', { filter: 'wallpaper-engine' }); return; }
    await api('wallpaper:apply', it.libId, 'all').catch(() => null);
    L.toast(`“${it.title}” is now your wallpaper`);
  }

  function modalBtns(it) {
    const main = it.state === 'library' ? `<button class="btn primary" data-m="use">${ic('monitor')}Set as wallpaper</button>`
      : it.state === 'pending' ? `<button class="btn" data-m="get"><i class="sp"></i>Waiting for Steam… open it again</button>`
      : `<button class="btn primary" data-m="get">${ic('download')}${it.state === 'ondisk' ? 'Add to library' : 'Get'}</button>`;
    return `${main}<button class="btn" data-m="steam">${ic('external')}View on Steam</button>`;
  }

  function details(it) {
    const [kn] = KIND[it.kind] || KIND.other;
    const canPlay = playable(st.app, it.kind);
    const m = L.modal(`<div class="ws-modal" data-id="${esc(it.id)}">
      <div class="ws-mprev" style="background-image:url('${esc(it.thumb)}')"><img alt=""></div>
      <div class="ws-mbody">
        <div class="ws-mkind">${kn ? esc(kn) : 'Wallpaper'} · ${esc(SRC[st.app].name)} Workshop</div>
        <h2>${esc(it.title)}</h2>
        <div class="ws-mby">${it.author ? `by <b>${esc(it.author)}</b>` : ''} ${stars(it.stars)}</div>
        <div class="ws-mstats"><div><b>${fmt(it.subs)}</b><span>subscribers</span></div><div><b>${fmt(it.favs)}</b><span>favourites</span></div>${it.size ? `<div><b>${mb(it.size)}</b><span>download</span></div>` : ''}</div>
        ${it.tags.length ? `<div class="ws-mtags">${it.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
        ${it.desc ? `<p class="ws-mdesc">${esc(it.desc)}</p>` : ''}
        ${canPlay ? '' : `<div class="ws-note slim">${ic('info')}<div>${st.app === 'we' ? 'Scene and app wallpapers need Wallpaper Engine itself to run, so Lucent shows their animated preview instead.' : 'This kind of ScreenPlay wallpaper needs ScreenPlay to run, so Lucent shows its preview instead.'}</div></div>`}
        <div class="ws-mbtn row">${modalBtns(it)}</div>
      </div>
    </div>`, { size: 'wide' });
    const pimg = m.el.querySelector('.ws-mprev img');
    pimg.onload = () => pimg.classList.add('on'); pimg.src = it.preview;
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      if (b.dataset.m === 'get') get(it);
      else if (b.dataset.m === 'use') { use(it); m.close(); }
      else if (b.dataset.m === 'steam') api('steam:open', { id: it.id, web: true });
    });
  }

  L.view('workshop', {
    render,
    destroy() { if (io) io.disconnect(); io = null; clearTimeout(hoverT); if (offImported) offImported(); offImported = null; if (focusFn) window.removeEventListener('focus', focusFn); focusFn = null; if (st) st.gen++; st = null; el = null; }
  });
})();
