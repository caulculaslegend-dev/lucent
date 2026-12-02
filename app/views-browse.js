/* Discover / Live / Interactive / Wallpaper Engine import */
(function () {
  'use strict';
  const { api, $, $$, esc } = L;

  const CATS = [
    { id: 'top', n: 'Top rated', wh: { cats: '110', q: '' } },
    { id: 'anime', n: 'Anime', wh: { cats: '010', q: '' } },
    { id: 'scenery', n: 'Anime scenery', wh: { cats: '010', q: 'landscape' } },
    { id: 'gaming', n: 'Gaming', wh: { cats: '100', q: 'video games' } },
    { id: 'cyberpunk', n: 'Cyberpunk', wh: { cats: '110', q: 'cyberpunk' } },
    { id: 'neon', n: 'Neon', wh: { cats: '110', q: 'neon' } },
    { id: 'lofi', n: 'Lo-fi nights', wh: { cats: '010', q: 'night' } },
    { id: 'cars', n: 'Cars', wh: { cats: '100', q: 'car' } },
    { id: 'fantasy', n: 'Fantasy', wh: { cats: '110', q: 'fantasy art' } },
    { id: 'space', n: 'Space', wh: { cats: '100', q: 'space' } },
    { id: 'nature', n: 'Nature', wh: { cats: '100', q: 'nature' } },
    { id: 'pixel', n: 'Pixel art', wh: { cats: '110', q: 'pixel art' } },
    { id: 'dark', n: 'Dark', wh: { cats: '110', q: 'dark' } },
    { id: 'minimal', n: 'Minimal', wh: { cats: '100', q: 'minimalism' } }
  ];
  L.EXPLORE_CATS = CATS;
  const SUBS = { shared: 'Wallpapers people published from Lucent. Share your own from your Library: right-click a wallpaper, then Publish.', community: 'Wallhaven’s most-loved wallpapers — search anything, or pick a category.', collections: 'Free wallpapers picked from open collections. Every one is free to use and credited to who made it.', catalog: '7,400+ anime, gaming, movie and setup wallpapers from 千千壁纸 and Wallhaven. Browse instantly — the 1080p still or live clip downloads only when you set it.', free: 'Openly licensed pictures from Wikimedia Commons, NASA and Openverse.' };
  const COL_SETS = [['', 'All'], ['aesthetic', 'Aesthetic'], ['night', 'After dark'], ['abstract', 'Abstract & 3D'], ['illustrated', 'Illustrated'], ['scenery', 'Scenery']];
  const CATALOG_CATS = [['', 'All 7,400+'], ['anime', 'Anime'], ['gaming', 'Gaming'], ['movies', 'Movies & TV'], ['cyberpunk', 'Cyberpunk'], ['cars', 'Cars'], ['space', 'Space'], ['city', 'City'], ['fantasy', 'Fantasy'], ['nature', 'Scenery'], ['minimal', 'Minimal'], ['abstract', 'Abstract'], ['cute', 'Cute'], ['interactive', 'Live']];
  const SORTS = [['m1', 'Top this month', 'toplist', '1M'], ['m3', 'Top 3 months', 'toplist', '3M'], ['y1', 'Top this year', 'toplist', '1y'], ['all', 'Most favourited', 'favorites'], ['views', 'Most viewed', 'views'], ['new', 'Newest', 'date_added'], ['rand', 'Random', 'random']];
  const LIVE_CATS = [['Popular', ''], ['Neon', 'neon lights'], ['Rain', 'rain window night'], ['Cyberpunk city', 'city night lights'], ['Lo-fi', 'cozy night'], ['Ocean', 'ocean waves'], ['Space', 'earth from space'], ['Abstract', 'abstract loop'], ['Fire', 'fireplace'], ['Clouds', 'clouds timelapse'], ['Aurora', 'aurora']];

  function freeSources(video) {
    const s = L.state.settings;
    const list = video ? ['nasa'] : ['wikimedia', 'openverse', 'nasa'];
    if (s.pexelsKey) list.unshift('pexels');
    if (!video && s.unsplashKey) list.push('unsplash');
    return list;
  }

  // Generic grid browser used by Explore (images) and Live (videos)
  function browser(video) {
    let st = null; let io = null;

    function render(el, params) {
      const q = params.q || '';
      const catIdx = params.cat ? Math.max(0, CATS.findIndex((c) => c.id === params.cat)) : 0;
      st = { video, q, cat: catIdx, sort: params.sort || 'm1', mode: params.mode || 'catalog', shSort: params.mode === 'shared' && params.sort === 'top' ? 'top' : 'new', cset: 0, ccat: 0, noanime: !!L.state.settings.hideAnime, items: [], pages: {}, done: {}, loading: false, keyErr: null, gen: 0, seed: null, lcat: 0 };
      el.innerHTML = `<div class="page">
        <div class="page-head">
          <div><h1 class="page-title">${q ? `“${esc(q)}”` : video ? 'Live wallpapers' : 'Explore'}</h1>
          <p class="page-sub" id="psub">${video ? 'Moving wallpapers. Hover a card to preview it, click to set it.' : SUBS[st.mode] || SUBS.community}</p></div>
          <div class="row">
            ${video ? '' : `<div class="seg" id="mode"><button data-m="catalog" class="${st.mode === 'catalog' ? 'on' : ''}">Popular</button><button data-m="community" class="${st.mode === 'community' ? 'on' : ''}">Wallhaven</button><button data-m="shared" class="${st.mode === 'shared' ? 'on' : ''}">Shared</button><button data-m="collections" class="${st.mode === 'collections' ? 'on' : ''}">Collections</button><button data-m="free" class="${st.mode === 'free' ? 'on' : ''}">Free license</button></div>
            <select class="select" id="sort" style="width:170px">${SORTS.map(([k, n]) => `<option value="${k}" ${st.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`}
          </div>
        </div>
        ${video ? `<div class="chips" id="lcats">${LIVE_CATS.map(([n], i) => `<button class="chip${i === 0 ? ' on' : ''}" data-c="${i}">${n}</button>`).join('')}</div>
          ${L.state.settings.pexelsKey ? '' : `<div class="notice" style="margin:16px 0 4px">${ic('info')}<div style="flex:1">Most live wallpapers come from <b>Pexels</b>, which needs a free API key (about a minute to get). Until then you’ll see NASA’s space footage.</div><button class="btn sm" data-goto-settings>Add Pexels key</button></div>`}
          <div class="notice" style="margin:12px 0 4px">${ic('steam')}<div style="flex:1">Own <b>Wallpaper Engine</b>? Subscribe to the Workshop’s top wallpapers on Steam, then import them here — video and web wallpapers play natively.</div><button class="btn sm" id="ws-top">Top on Workshop</button><button class="btn sm" data-nav="engine">Import</button></div>`
        : (q ? '' : `<div class="chips" id="cats"${st.mode === 'collections' || st.mode === 'shared' || st.mode === 'catalog' ? ' hidden' : ''}>${CATS.map((c, i) => `<button class="chip${i === catIdx ? ' on' : ''}" data-c="${i}">${c.n}</button>`).join('')}</div><div class="chips" id="ccats"${st.mode === 'catalog' ? '' : ' hidden'}>${CATALOG_CATS.map(([, n], i) => `<button class="chip${i === 0 ? ' on' : ''}" data-c="${i}">${n}</button>`).join('')}</div><div class="chips" id="noanimeRow"${st.mode === 'catalog' || st.mode === 'community' ? '' : ' hidden'} style="margin-top:8px"><button class="chip${st.noanime ? ' on' : ''}" id="noanimeBtn" title="Hide anime wallpapers from Explore and Home">${st.noanime ? '✓ ' : ''}No anime</button></div><div class="chips" id="csets"${st.mode === 'collections' ? '' : ' hidden'}>${COL_SETS.map(([, n], i) => `<button class="chip${i === 0 ? ' on' : ''}" data-c="${i}">${n}</button>`).join('')}</div><div class="chips" id="ssort"${st.mode === 'shared' ? '' : ' hidden'}><button class="chip${st.shSort === 'new' ? ' on' : ''}" data-s="new">Newest</button><button class="chip${st.shSort === 'top' ? ' on' : ''}" data-s="top">Most liked</button></div>`)}
        <div id="keynote"></div>
        <div class="grid" id="grid" style="margin-top:18px"></div>
        <div class="sentinel" id="sent"></div>
      </div>`;
      const on = (id, ev, fn) => { const x = el.querySelector(id); if (x) x[ev] = fn; };
      on('#mode', 'onclick', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; st.mode = b.dataset.m; $$('#mode button', el).forEach((x) => x.classList.toggle('on', x === b)); el.querySelector('#sort').disabled = st.mode !== 'community'; { const sh = (id, v) => { const x = el.querySelector(id); if (x) x.hidden = !v; }; sh('#cats', st.mode === 'community' || st.mode === 'free'); sh('#ccats', st.mode === 'catalog'); sh('#noanimeRow', st.mode === 'catalog' || st.mode === 'community'); sh('#csets', st.mode === 'collections'); sh('#ssort', st.mode === 'shared'); } const ps = el.querySelector('#psub'); if (ps) ps.textContent = SUBS[st.mode] || SUBS.community; reset(el); });
      on('#csets', 'onclick', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; $$('#csets .chip', el).forEach((c) => c.classList.toggle('on', c === b)); st.cset = +b.dataset.c; reset(el); });
      on('#sort', 'onchange', (e) => { st.sort = e.target.value; reset(el); });
      on('#ssort', 'onclick', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; $$('#ssort .chip', el).forEach((c) => c.classList.toggle('on', c === b)); st.shSort = b.dataset.s; reset(el); });
      if (el.querySelector('#sort')) el.querySelector('#sort').disabled = st.mode !== 'community';
      on('#cats', 'onclick', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; $$('#cats .chip', el).forEach((c) => c.classList.toggle('on', c === b)); st.cat = +b.dataset.c; reset(el); });
      on('#ccats', 'onclick', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; $$('#ccats .chip', el).forEach((c) => c.classList.toggle('on', c === b)); st.ccat = +b.dataset.c; reset(el); });
      on('#noanimeBtn', 'onclick', () => { st.noanime = !st.noanime; const b = el.querySelector('#noanimeBtn'); if (b) { b.classList.toggle('on', st.noanime); b.textContent = `${st.noanime ? '✓ ' : ''}No anime`; } reset(el); });
      on('#lcats', 'onclick', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; $$('#lcats .chip', el).forEach((c) => c.classList.toggle('on', c === b)); st.lcat = +b.dataset.c; reset(el); });
      on('#ws-top', 'onclick', () => api('open:external', 'https://steamcommunity.com/workshop/browse/?appid=431960&browsesort=toprated&section=readytouseitems&actualsort=toprated&days=30'));
      el.querySelectorAll('[data-goto-settings]').forEach((b) => b.onclick = () => L.go('settings', { section: 'sources' }));
      L.bindRemoteGrid(el.querySelector('#grid'), (key) => st.items.find((x) => x.key === key));
      io = new IntersectionObserver((ents) => { if (ents.some((e) => e.isIntersecting)) load(el); }, { root: $('#view'), rootMargin: '700px' });
      io.observe(el.querySelector('#sent'));
      reset(el);
    }

    function query() {
      if (video) return { q: LIVE_CATS[st.lcat][1] };
      if (st.mode === 'catalog') return { q: st.q, set: st.q ? '' : (CATALOG_CATS[st.ccat] || [''])[0], noAnime: st.noanime };
      if (st.mode === 'collections') return { q: st.q, set: COL_SETS[st.cset][0] };
      if (st.q) return { q: st.q, cats: st.noanime ? '101' : '110' };
      const c = CATS[st.cat];
      if (st.mode === 'community') return { q: c.wh.q, cats: st.noanime ? (c.wh.cats === '010' ? '100' : c.wh.cats) : c.wh.cats };
      return { q: c.id === 'top' ? '' : (c.wh.q || c.n) };
    }

    function activeSources() {
      if (video) return freeSources(true);
      return st.mode === 'community' ? ['wallhaven'] : st.mode === 'catalog' ? ['catalog'] : st.mode === 'collections' ? ['collections'] : st.mode === 'shared' ? ['shared'] : freeSources(false);
    }

    function reset(el) {
      st.gen++; st.items = []; st.pages = {}; st.done = {}; st.loading = false; st.keyErr = null; st.seed = null;
      el.querySelector('#grid').innerHTML = Array.from({ length: 12 }, () => '<div class="skeleton"></div>').join('');
      el.querySelector('#keynote').innerHTML = '';
      el.querySelector('#sent').textContent = '';
      load(el, true);
    }

    async function load(el, first) {
      if (st.loading) return;
      const srcs = activeSources().filter((s) => !st.done[s]);
      if (!srcs.length) { el.querySelector('#sent').textContent = st.items.length ? 'That’s everything ✦' : ''; return; }
      st.loading = true;
      const gen = st.gen;
      el.querySelector('#sent').textContent = 'Loading…';
      const sort = SORTS.find((x) => x[0] === st.sort) || SORTS[0];
      const qq = query();
      const results = await Promise.all(srcs.map((s) => s === 'shared'
        ? L.community.list({ page: st.pages[s] ?? 0, sort: st.shSort }).then((r) => ({ s, r: r.error && !r.items.length ? { error: r.error, items: [] } : r }))
        : api('sources:search', { source: s, q: qq.q, cats: qq.cats, set: qq.set, noAnime: qq.noAnime, sort: sort[2], range: sort[3], seed: st.seed, page: st.pages[s] ?? (s === 'wikimedia' ? 0 : 1), video }).then((r) => ({ s, r }))));
      if (gen !== st.gen) return;
      st.loading = false;
      const batches = [];
      for (const { s, r } of results) {
        if (r.error) { st.done[s] = true; if (r.needsKey) st.keyErr = r.needsKey; else console.warn(s, r.error); continue; }
        if (r.seed) st.seed = r.seed;
        st.pages[s] = r.next; if (r.next == null) st.done[s] = true;
        batches.push(r.items);
      }
      const fresh = [];
      for (let i = 0; batches.some((b) => b[i]); i++) for (const b of batches) if (b[i] && !st.items.find((x) => x.key === b[i].key) && !fresh.find((x) => x.key === b[i].key)) fresh.push(b[i]);
      const grid = el.querySelector('#grid');
      if (first) grid.innerHTML = '';
      const start = st.items.length;
      st.items.push(...fresh);
      grid.insertAdjacentHTML('beforeend', fresh.map((it, i) => L.remoteCard(it, start + i)).join(''));
      if (first && !st.items.length) {
        const errs = results.filter((x) => x.r.error && !x.r.needsKey);
        el.querySelector('#keynote').innerHTML = st.mode === 'shared'
          ? `<div class="empty" style="margin-top:18px"><div class="big-ic">${ic('upload')}</div><b>${errs.length ? esc(errs[0].r.error) : 'Nothing shared yet'}</b><span>Be the first: in your Library, right-click a picture or video and choose Publish.</span>${errs.length ? '' : '<button class="btn primary" data-nav="library" style="margin-top:12px">Open my library</button>'}</div>`
          : `<div class="empty" style="margin-top:18px"><div class="big-ic">${ic('search')}</div><b>No wallpapers found</b><span>${errs.length ? 'Couldn’t reach the wallpaper sources — check your internet connection.' : 'Try another search or category.'}</span></div>`;
      }
      el.querySelector('#sent').textContent = activeSources().every((s) => st.done[s]) ? (st.items.length ? 'That’s everything ✦' : '') : '';
      requestAnimationFrame(() => { const r = el.querySelector('#sent').getBoundingClientRect(); if (r.top < innerHeight + 500 && !activeSources().every((s) => st.done[s])) load(el); });
    }

    return { render, destroy() { if (io) io.disconnect(); if (st) st.gen++; } };
  }

  L.view('explore', browser(false));
  L.view('live', browser(true));

  // ---------------------------------------------------------------- Interactive
  let fx = null;
  L.view('interactive', {
    render(el) {
      const s = L.state.settings;
      const cur = L.currentItem();
      el.innerHTML = `<div class="page">
        <div class="page-head"><div><h1 class="page-title">Interactive <span class="grad-text">wallpapers</span></h1><p class="page-sub">Wallpapers you can use, not just look at. Control them from the Dynamic Island, or press <kbd class="k">${L.SC.edit}</kbd> to bring your desktop forward and click, drag and type on it.</p></div></div>
        <div class="ix-grid">
          <div class="ix-card" style="--c:#1ed760;--i:0"><div class="ix-ic">${ic('music')}</div><h4>Now Playing</h4><p>Your Spotify or Apple Music track becomes the wallpaper: album-art glow, big controls, seek bar. Updates live as songs change.</p><button class="btn primary" data-ix="nowplaying">${ic('monitor')}Use Now Playing</button></div>
          <div class="ix-card" style="--c:#4d96ff;--i:1"><div class="ix-ic">${ic('globe')}</div><h4>Web page</h4><p>Put any website on your desktop: a live dashboard, a stream, a music visualizer, a clock site. Interact with it in edit mode.</p><div class="row" style="gap:8px"><input class="input" id="ixurl" placeholder="e.g. earth.nullschool.net" style="flex:1"><button class="btn primary" data-ix="url">Set</button></div></div>
          <div class="ix-card" style="--c:#ffb44d;--i:2"><div class="ix-ic">${ic('image')}</div><h4>Photo slideshow</h4><p>Pick a folder and Lucent cross-fades through it with a slow Ken Burns drift. Great for your own photos.</p><div class="row"><select class="select" id="ixint" style="width:120px"><option value="15">Every 15s</option><option value="30" selected>Every 30s</option><option value="60">Every 1 min</option><option value="300">Every 5 min</option></select><button class="btn primary" data-ix="slideshow">${ic('folder')}Choose folder</button></div></div>
          <div class="ix-card" style="--c:#b06bff;--i:3"><div class="ix-ic">${ic('edit')}</div><h4>Edit desktop</h4><p>Brings your wallpaper and widgets in front of your windows so you can drag widgets, tick to-dos, write notes and control music. Press Esc when done.</p><button class="btn" data-ix="interact">${ic('cursor')}Edit desktop now <kbd class="k">${L.SC.edit}</kbd></button></div>
          <div class="ix-card" style="--c:#3ee0d0;--i:4"><div class="ix-ic">${ic('island')}</div><h4>Dynamic Island</h4><p>A notch-style island at the top of your screen. Hover it for music controls, battery, and quick wallpaper actions. Pops open when the song changes.</p><div class="set-row" style="padding:0;border:0"><div class="txt"><b>Show Dynamic Island</b></div>${L.switchHTML('ixisland', s.island)}</div></div>
        </div>

        <h3 class="sec">${ic('sparkles')} Effects & parallax <span class="muted small" style="font-weight:500">— layered on top of any wallpaper, they react to your cursor</span></h3>
        <div class="fx-layout">
          <div class="fx-stage" id="fxstage" style="${L.thumbOf(cur) ? `background-image:url('${L.thumbOf(cur)}')` : 'background:#1c1c1f'}"><canvas id="fxc"></canvas><div class="hint">Move your mouse here to preview</div></div>
          <div class="panel">
            <h4>${ic('wand')} Effect</h4>
            <div class="chips" id="fxtypes" style="margin-bottom:16px">${window.LucentFX.TYPES.map((t) => `<button class="chip${s.effect.type === t ? ' on' : ''}" data-t="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
            <div class="field"><label>Amount</label>${L.rangeHTML('fxd', s.effect.density, 0.1, 1, 0.05, (v) => Math.round(v * 100) + '%')}</div>
            <div class="field"><label>Color</label><div class="color"><input type="color" id="fxcol" value="${s.effect.color}"><div class="swatches">${['#ffffff', '#ffd6f0', '#9fe8ff', '#ffe28a', '#b9ffb0', '#ff9a7a'].map((c) => `<span class="swatch" data-col="${c}" style="background:${c}"></span>`).join('')}</div></div></div>
            <div class="set-row"><div class="txt"><b>React to cursor</b><span>Particles move away from your pointer</span></div>${L.switchHTML('fxcur', s.effect.cursor)}</div>
            <div class="field" style="margin-top:12px"><label>Parallax depth (wallpaper follows your cursor)</label>${L.rangeHTML('plx', s.parallax, 0, 1, 0.05, (v) => (v ? Math.round(v * 100) + '%' : 'Off'))}</div>
          </div>
        </div>
      </div>`;

      el.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-ix]'); if (!b) return;
        const k = b.dataset.ix;
        try {
          if (k === 'interact') return api('interact:toggle');
          let spec = { kind: k };
          if (k === 'url') { const u = el.querySelector('#ixurl').value.trim(); if (!u) return L.toast('Type a website address first', 'err'); spec.url = u; }
          if (k === 'slideshow') spec.interval = +el.querySelector('#ixint').value;
          const item = await api('interactive:create', spec);
          if (!item) return;
          await api('wallpaper:apply', item.id, L.selectedDisplay);
          L.toast(`${item.title} is live on your desktop`);
        } catch (err) { L.toast(err.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'err'); }
      });
      el.querySelector('#ixisland').onchange = (e) => api('settings:set', { island: e.target.checked });

      fx = window.LucentFX.create(el.querySelector('#fxc'), { ...s.effect });
      const stage = el.querySelector('#fxstage');
      stage.addEventListener('mousemove', (e) => {
        const r = stage.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; const y = (e.clientY - r.top) / r.height;
        fx.cursor(x, y);
        const k = L.state.settings.parallax;
        stage.style.backgroundPosition = `${50 + (0.5 - x) * 6 * k}% ${50 + (0.5 - y) * 6 * k}%`;
        stage.style.backgroundSize = k ? `${106 + k * 6}%` : 'cover';
      });
      stage.addEventListener('mouseleave', () => fx.cursor(-1, -1));
      let saveT;
      const setFx = (patch) => { fx.set(patch); clearTimeout(saveT); saveT = setTimeout(() => api('settings:set', { effect: { ...L.state.settings.effect, ...patch } }), 250); };
      el.querySelector('#fxtypes').onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; $$('#fxtypes .chip', el).forEach((c) => c.classList.toggle('on', c === b)); setFx({ type: b.dataset.t }); };
      L.bindRange(el, 'fxd', (v) => Math.round(v * 100) + '%', (v) => setFx({ density: v }));
      el.querySelector('#fxcol').oninput = (e) => setFx({ color: e.target.value });
      el.querySelectorAll('[data-col]').forEach((sw) => sw.onclick = () => { el.querySelector('#fxcol').value = sw.dataset.col; setFx({ color: sw.dataset.col }); });
      el.querySelector('#fxcur').onchange = (e) => setFx({ cursor: e.target.checked });
      L.bindRange(el, 'plx', (v) => (v ? Math.round(v * 100) + '%' : 'Off'), (v, commit) => { L.state.settings.parallax = v; if (commit) api('settings:set', { parallax: v }); });
    },
    destroy() { if (fx) fx.destroy(); fx = null; }
  });

  // ---------------------------------------------------------------- Wallpaper Engine import
  L.view('engine', {
    async render(el) {
      el.innerHTML = `<div class="page">
        <div class="page-head"><div><h1 class="page-title">Wallpaper Engine <span class="grad-text">import</span></h1><p class="page-sub">Already own Wallpaper Engine? Bring the wallpapers you've subscribed to on the Steam Workshop into Lucent. Video and Web wallpapers play natively here; Scene wallpapers need Wallpaper Engine's own renderer, so Lucent imports their preview instead.</p></div>
        <div class="row"><button class="btn" id="ws-steam">${ic('external')}Steam Workshop</button><button class="btn" id="ws-pick">${ic('folder')}Choose folder…</button><button class="btn" id="ws-rescan">${ic('refresh')}Rescan</button></div></div>
        <div id="ws-body"><div class="grid">${Array.from({ length: 6 }, () => '<div class="skeleton"></div>').join('')}</div></div>
      </div>`;
      const extra = [];
      const scan = async () => {
        const r = await api('workshop:scan', extra);
        paint(el, r, extra);
      };
      el.querySelector('#ws-steam').onclick = () => api('open:external', 'https://steamcommunity.com/app/431960/workshop/');
      el.querySelector('#ws-pick').onclick = async () => { const d = await api('workshop:pickFolder'); if (d) { extra.push(d); scan(); } };
      el.querySelector('#ws-rescan').onclick = scan;
      scan();
    }
  });

  function paint(el, r, extra) {
    const body = el.querySelector('#ws-body');
    if (!r.items.length) {
      body.innerHTML = `<div class="empty"><div class="big-ic">${ic('steam')}</div><b>No Wallpaper Engine items found yet</b><span style="max-width:620px">Lucent looked in Steam's workshop folder for app 431960. Wallpaper Engine itself only runs on Windows, so on a Mac the easiest way is to copy the <code>steamapps/workshop/content/431960</code> folder from your PC (or any single wallpaper folder that has a <code>project.json</code>) and choose it with “Choose folder…”. You can also just drop the folder onto this window.</span></div>`;
      return;
    }
    const sel = new Set(r.items.filter((x) => !x.imported).map((x) => x.dir));
    body.innerHTML = `<div class="row" style="margin-bottom:16px"><span class="muted">${r.items.length} found · ${r.items.filter((x) => x.playable).length} play natively</span><span class="spacer"></span><button class="btn sm" id="ws-all">Select all</button><button class="btn primary" id="ws-imp">${ic('download')}Import selected</button></div>
      <div class="grid selecting" id="ws-grid">${r.items.map((w, i) => `<div class="card ws-item${sel.has(w.dir) ? ' selected' : ''}" style="--i:${i % 24}" data-dir="${esc(w.dir)}"><div class="thumb" style="${w.previewUrl ? `background-image:url('${w.previewUrl}')` : ''}"></div><div class="shade"></div><div class="sel">${ic('check')}</div><div class="tags" style="left:42px">${w.kind === 'video' ? '<span class="tag live">Video</span>' : w.kind === 'web' ? '<span class="tag acc">Web</span>' : `<span class="tag">${esc(w.kind)} · preview</span>`}${w.imported ? '<span class="tag on-desk">Imported</span>' : ''}</div>${w.playable ? '' : '<div class="unsupported">Scene/app wallpapers need Wallpaper Engine. Lucent will import the animated preview.</div>'}<div class="info"><div class="ttl">${esc(w.title)}</div><div class="by">Workshop ${esc(w.workshopId)}</div></div></div>`).join('')}</div>`;
    const grid = body.querySelector('#ws-grid');
    grid.onclick = (e) => { const c = e.target.closest('.card'); if (!c) return; const d = c.dataset.dir; if (sel.has(d)) sel.delete(d); else sel.add(d); c.classList.toggle('selected', sel.has(d)); };
    body.querySelector('#ws-all').onclick = () => { r.items.forEach((x) => sel.add(x.dir)); $$('.card', grid).forEach((c) => c.classList.add('selected')); };
    body.querySelector('#ws-imp').onclick = async () => {
      if (!sel.size) return L.toast('Select at least one wallpaper', 'err');
      const n = await api('workshop:import', [...sel]);
      L.toast(n ? `Imported ${n} wallpaper${n > 1 ? 's' : ''}` : 'Those are already in your library');
      if (n) L.go('library', { filter: 'wallpaper-engine' });
    };
  }
})();
