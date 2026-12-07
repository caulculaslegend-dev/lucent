/* Home — Wallspace-style: full-bleed featured wallpaper, thumbnail strip, rows of community favourites. */
(function () {
  'use strict';
  const { api, $, $$, esc } = L;
  const ROWS = [
    { id: 'pick', title: 'Lucent’s pick', sub: 'Today’s featured wallpapers — a new set every day', q: { set: 'featured' }, source: 'catalog', cat: 'top', set: 'featured' },
    { id: 'gaming', title: 'Gaming', sub: 'From the games everyone’s playing', q: { set: 'gaming' }, source: 'catalog', cat: 'gaming', set: 'gaming' },
    { id: 'minecraft', title: 'Minecraft', sub: 'Blocks, builds and quiet worlds', q: { set: 'minecraft' }, source: 'catalog', cat: 'minecraft', set: 'minecraft' },
    { id: 'cars', title: 'Cars', sub: 'Street, track and JDM', q: { set: 'cars' }, source: 'catalog', cat: 'cars', set: 'cars' },
    { id: 'minimal', title: 'Minimal', sub: 'Clean shapes and calm colour', q: { set: 'minimal' }, source: 'catalog', cat: 'minimal', set: 'minimal' },
    { id: 'cyber', title: 'Cyberpunk & neon', sub: 'Rainy streets and city lights', q: { set: 'cyberpunk' }, source: 'catalog', cat: 'cyberpunk', set: 'cyberpunk' },
    { id: 'scenery', title: 'Scenery', sub: 'Skies, towns and quiet places', q: { set: 'nature' }, source: 'catalog', cat: 'nature', set: 'nature' },
    { id: 'movies', title: 'Movies & TV', sub: 'Big-screen worlds and posters', q: { set: 'movies' }, source: 'catalog', cat: 'movies', set: 'movies' },
    { id: 'catalog', title: '7,400+ wallpapers', sub: 'Games, cars, Minecraft, films and live setups — built in', q: {}, source: 'catalog', cat: 'catalog' },
    { id: 'collections', title: 'Free collections', sub: 'Hand-picked from open collections, free to use', q: {}, source: 'collections', cat: 'collections' }
  ];
  // Demo rows (website screenshots only, LUCENT_DEMO) — titles match the demo images
  const DEMO_ROWS = [
    { id: 'pick', title: 'Lucent’s pick', sub: 'The most-loved wallpapers this month', q: { q: '' }, cat: 'top' },
    { id: 'ill', title: 'Aesthetic', sub: 'Soft colours, art and calm shapes', q: { cats: '010', q: '' }, cat: 'anime' },
    { id: 'space', title: 'After dark', sub: 'City lights, night skies and space', q: { q: 'space' }, cat: 'space' },
    { id: 'scenery', title: 'Scenery', sub: 'Canyons, sunsets and quiet water', q: { q: 'nature' }, cat: 'nature' },
    { id: 'neon', title: 'City & neon', sub: 'Skylines, light trails and shapes', q: { q: 'neon' }, cat: 'neon' },
    { id: 'collections', title: 'Free collections', sub: 'Hand-picked from open collections, free to use', q: {}, source: 'collections', cat: 'collections' }
  ];
  const noAnime = () => !!(L.state && L.state.settings && L.state.settings.hideAnime);
  const rowsNow = () => (L.state && L.state.demo ? DEMO_ROWS : ROWS).filter((r) => !(noAnime() && r.q && r.q.set === 'anime'));
  // Category tiles: the picture on each is the top wallpaper in that category right now. There is no
  // Anime tile — anime lives in Explore's own tab, which keeps Home deliberately anime-light.
  const CATS = [
    { id: 'gaming', n: 'Gaming', set: 'gaming' }, { id: 'minecraft', n: 'Minecraft', set: 'minecraft' },
    { id: 'cars', n: 'Cars', set: 'cars' }, { id: 'minimal', n: 'Minimal', set: 'minimal' },
    { id: 'cyberpunk', n: 'Cyberpunk', set: 'cyberpunk' }, { id: 'space', n: 'Space', set: 'space' },
    { id: 'nature', n: 'Scenery', set: 'nature' }, { id: 'movies', n: 'Movies', set: 'movies' },
    { id: 'fantasy', n: 'Fantasy', set: 'fantasy' }
  ];
  async function catThumb(c, used) {
    const key = `cat:${c.id}${noAnime() ? ':na' : ''}`;
    if (cache.has(key)) return cache.get(key);
    let items = [];
    if (c.set != null) items = (await api('sources:search', { source: 'catalog', set: c.set, page: 1, noAnime: true, safe: true }).catch(() => ({}))).items || [];
    const pick = items.find((x) => x.thumb && !(used && used.has(x.key))) || items.find((x) => x.thumb) || null;
    if (pick) { cache.set(key, pick); if (used) used.add(pick.key); }
    return pick;
  }
  // "Most popular": your favourites first, then the most-liked daily picks, until there are ten.
  async function popularItems() {
    const ck = noAnime() ? 'popular:na' : 'popular';
    if (cache.has(ck)) return cache.get(ck);
    const liked = L.likes ? await L.likes.popular(10, 30) : [];
    let list = liked.slice();
    if (list.length < 10) {
      // A broad, anime-light popularity order from the whole catalogue — not just the 18 featured picks,
      // which would leave this row empty once the hero and the pick row have used them.
      const r = await api('sources:search', { source: 'catalog', page: 1, sort: 'likes', noAnime: true, safe: true }).catch(() => ({}));
      // Leave the featured picks that the "Lucent's pick" row is about to use alone.
      const feat = await fetchRow(rowsNow()[0]).catch(() => []);
      const reserved = new Set(feat.slice(9).map((x) => x.key));
      const extra = (r.items || []).filter((x) => !reserved.has(x.key) && !list.some((y) => y.key === x.key));
      list = list.concat(extra).slice(0, 10);
    }
    if (list.length) cache.set(ck, list);
    return list;
  }
  function popCard(it, i) {
    const n = L.likes ? L.likes.fmt(L.likes.count(it)) : (it.likes ? L.fmtNum(it.likes) : it.favorites ? L.fmtNum(it.favorites) : '0');
    return `<div class="card pc" data-key="${esc(it.key)}" style="--i:${i}">
      <div class="thumb" style="background-image:url('${esc(it.thumb)}')"></div><div class="shade"></div>
      <span class="rank" aria-hidden="true">${i + 1}</span>
      ${it.type === 'video' ? '<div class="tags"><span class="tag live">Live</span></div>' : ''}
      <div class="acts">${L.likes ? L.likes.btn(it) : ''}<button data-a="preview" title="Preview">${ic('eye')}</button><button data-a="save" title="Save to library">${ic('download')}</button></div>
      <div class="apply-pill"><button class="btn white sm" data-a="apply">${ic('monitor')}Set wallpaper</button></div>
      <div class="info"><div class="ttl">${esc(it.niceTitle || it.title || 'Wallpaper')}</div><div class="by"><span class="lk">${ic('heart')}${n}</span>${esc(it.author || '')}</div></div>
    </div>`;
  }
  let heroTimer = null; let io = null; let gen = 0;
  const cache = new Map();   // row id -> items (kept while the app runs)
  const usedKeys = new Set(); // one wallpaper appears once on Home, never in two rows

  async function fetchRow(row) {
    const key = row.id + (noAnime() && row.source === 'catalog' ? ':na' : '');
    if (cache.has(key)) return cache.get(key);
    const r = await api('sources:search', { source: row.source || 'wallhaven', page: 1, ...row.q, ...(row.source === 'catalog' ? { noAnime: noAnime(), safe: true } : {}) });
    const items = r.items || [];
    if (items.length) cache.set(key, items);
    return items;
  }

  function render(el) {
    gen++;
    const my = gen;
    el.innerHTML = `<section class="home-hero" id="hero">
        <div class="hh-bg" id="hh-bg"></div><div class="hh-bg next" id="hh-bg2"></div><div class="hh-shade"></div>
        <div class="hh-content" id="hh-content"><div class="hh-eyebrow">Featured</div><h1 class="hh-title">&nbsp;</h1></div>
        <div class="hh-strip" id="hh-strip">${Array.from({ length: 9 }, () => '<div class="hs-item sk"></div>').join('')}</div>
      </section>
      <div class="home-body" id="rows">
        <section class="hrow" id="popular"><div class="hrow-head"><div><h2 class="h-link">Most popular ${ic('right')}</h2><p id="pop-sub">The wallpapers people like most on Lucent</p></div><div class="row"><button class="rbtn" data-sc="-1">${ic('left')}</button><button class="rbtn" data-sc="1">${ic('right')}</button></div></div>
          <div class="hrow-track pop-track" id="pop-track">${Array.from({ length: 4 }, () => '<div class="skeleton pc"></div>').join('')}</div></section>
        <section class="hrow" id="cats"><div class="hrow-head"><div><h2>Categories</h2><p>Browse wallpapers by what you’re into</p></div></div>
          <div class="cat-grid" id="cat-grid">${CATS.map((c) => `<button class="cat-tile" data-cat="${c.id}" data-set="${c.set}"><i class="ct-bg"></i><b>${c.n}</b></button>`).join('')}</div></section>
        ${rowsNow().map((r) => `<section class="hrow" data-row="${r.id}"><div class="hrow-head"><div><h2>${r.title}</h2><p>${r.sub}</p></div><div class="row"><button class="btn sm ghost" data-see="${r.cat}" data-set="${r.set || ''}" data-mode="${r.source === 'collections' ? 'collections' : 'catalog'}">See all ${ic('right')}</button><button class="rbtn" data-sc="-1">${ic('left')}</button><button class="rbtn" data-sc="1">${ic('right')}</button></div></div><div class="hrow-track">${Array.from({ length: 6 }, () => '<div class="skeleton rc"></div>').join('')}</div></section>`).join('')}
        <section class="hrow"><div class="hrow-head"><div><h2>Make it yours</h2><p>Interactive wallpapers, your own files and more</p></div></div>
          <div class="tiles">
            <button class="tile" data-go="interactive" data-ix="nowplaying"><b>Now Playing</b><span>Spotify becomes your wallpaper</span>${ic('music')}</button>
            <button class="tile" data-go="interactive"><b>Interactive</b><span>Web pages, slideshows, particles, parallax</span>${ic('sparkles')}</button>
            ${window.lucent.platform === 'darwin' ? '' : `<button class="tile" data-go="engine"><b>Wallpaper Engine</b><span>Import what you own from Steam</span>${ic('steam')}</button>`}
            <button class="tile" data-go="studio"><b>Create</b><span>Design one in the Studio</span>${ic('brush')}</button>
            <button class="tile" data-go="widgets"><b>Widgets</b><span>Clock, weather, music, to-do</span>${ic('widgets')}</button>
            <button class="tile" data-go="youtube"><b>YouTube</b><span>Your feed, playing as your wallpaper</span>${ic('youtube')}</button>
          </div></section>
        ${L.state.library.length ? `<section class="hrow"><div class="hrow-head"><div><h2>Your library</h2><p>Recently added</p></div><button class="btn sm ghost" data-nav="library">Open library ${ic('right')}</button></div><div class="hrow-track lib">${L.state.library.slice(0, 12).map((it) => `<button class="lib-tile" data-lib="${it.id}" style="background-image:url('${L.thumbOf(it)}')"><span>${esc(it.title)}</span></button>`).join('')}</div></section>` : ''}
      </div>`;

    el.addEventListener('click', async (e) => {
      const ct = e.target.closest('[data-cat]');
      if (ct) { const c = CATS.find((x) => x.id === ct.dataset.cat); return L.go('explore', { mode: 'catalog', set: c ? c.set : '' }); }
      if (e.target.closest('.h-link')) return L.go('explore', { mode: 'shared', sort: 'top' });
      const see = e.target.closest('[data-see]');
      if (see) return see.dataset.mode === 'collections' ? L.go('explore', { mode: 'collections' }) : L.go('explore', { mode: 'catalog', set: see.dataset.set || '' });
      const sc = e.target.closest('[data-sc]'); if (sc) { const t = sc.closest('.hrow').querySelector('.hrow-track'); t.scrollBy({ left: +sc.dataset.sc * t.clientWidth * 0.85, behavior: 'smooth' }); return; }
      const go = e.target.closest('[data-go]');
      if (go) {
        if (go.dataset.ix === 'nowplaying') { const item = await api('interactive:create', { kind: 'nowplaying' }); await api('wallpaper:apply', item.id, 'all'); L.toast('Now Playing is on your desktop'); return; }
        return L.go(go.dataset.go);
      }
      const lb = e.target.closest('[data-lib]'); if (lb) { await api('wallpaper:apply', lb.dataset.lib, 'all'); L.toast('Wallpaper set'); }
    });

    // rows load as they come into view
    const byId = {};
    io = new IntersectionObserver((ents) => {
      for (const ent of ents) {
        if (!ent.isIntersecting) continue;
        io.unobserve(ent.target);
        const row = rowsNow().find((r) => r.id === ent.target.dataset.row);
        fetchRow(row).then((items) => {
          if (my !== gen) return;
          const track = ent.target.querySelector('.hrow-track');
          const base = row.id === 'pick' && items.length > 9 ? items.slice(9) : items;
          const fresh = base.filter((x) => !usedKeys.has(x.key));
          const list = fresh.slice(0, 16);
          list.forEach((x) => { usedKeys.add(x.key); byId[x.key] = x; });
          track.innerHTML = list.length ? list.map((it, i) => L.remoteCard(it, i)).join('') : `<div class="muted small" style="padding:30px 0">Couldn’t load — check your internet connection.</div>`;
          track.querySelectorAll('.card').forEach((c) => c.classList.add('rc'));
        });
      }
    }, { root: $('#view'), rootMargin: '300px' });
    $$('.hrow[data-row]', el).forEach((r) => { io.observe(r); L.bindRemoteGrid(r.querySelector('.hrow-track'), (k) => byId[k]); });

    fetchRow(rowsNow()[0]).then(async (items) => {
      if (!items.length) items = ((await api('sources:search', { source: 'catalog', page: 1, noAnime: true, safe: true })).items || []);
      if (my !== gen) return;
      const top = items.slice(0, 9);
      top.forEach((x) => usedKeys.add(x.key));
      hero(el, top);
    });
    // Most popular, then the category pictures.
    const popById = {};
    L.bindRemoteGrid(el.querySelector('#pop-track'), (k) => popById[k]);
    popularItems().then((all) => {
      if (my !== gen) return;
      const list = all.filter((x) => !usedKeys.has(x.key)).slice(0, 10);
      list.forEach((x) => usedKeys.add(x.key));
      const tr = el.querySelector('#pop-track'); if (!tr) return;
      list.forEach((x) => { popById[x.key] = x; });
      tr.innerHTML = list.length ? list.map(popCard).join('') : '<div class="muted small" style="padding:30px 0">Couldn’t load — check your internet connection.</div>';
      if (list.length && !list.some((x) => x.likes)) el.querySelector('#pop-sub').textContent = 'The most-favourited wallpapers right now. Like the ones you love to rank them on Lucent.';
    });
    (async () => {
      const used = new Set();
      for (const c of CATS) {
        if (my !== gen) return;
        const pick = await catThumb(c, used);
        const t = el.querySelector(`.cat-tile[data-cat="${c.id}"] .ct-bg`);
        if (t && pick) { const im = new Image(); im.onload = () => { t.style.backgroundImage = `url("${pick.thumb}")`; t.classList.add('on'); }; im.src = pick.thumb; }
      }
    })();
  }

  function hero(el, items) {
    const bg = el.querySelector('#hh-bg'); const bg2 = el.querySelector('#hh-bg2');
    const strip = el.querySelector('#hh-strip'); const content = el.querySelector('#hh-content');
    if (!items.length) {
      const cur = L.currentItem();
      if (cur && L.thumbOf(cur)) bg.style.backgroundImage = `url("${cur.type === 'image' ? cur.fileUrl : L.thumbOf(cur)}")`;
      content.innerHTML = `<div class="hh-eyebrow">Offline</div><h1 class="hh-title">Can’t reach the internet</h1><div class="hh-meta">Your library, widgets, Studio and interactive wallpapers still work.</div><div class="row"><button class="hh-btn" data-nav="library">Open library ${ic('right')}</button></div>`;
      strip.innerHTML = '';
      return;
    }
    let i = 0;
    // Sharp banner: show the small picture instantly, then swap in the full-resolution one once it has downloaded
    // and decoded (and fetch the next banner's full picture ahead of time).
    const loaded = new Map();
    const load = (url) => {
      if (!url) return Promise.resolve(null);
      if (loaded.has(url)) return loaded.get(url);
      const p = new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(url)); im.onerror = () => res(null); im.src = url; });
      loaded.set(url, p); return p;
    };
    const fullOf = (it) => it.full || it.preview;
    const paint = () => {
      const it = items[i];
      let best = it.thumb;
      const set = (url) => { if (items[i] === it && url) { best = url; bg.style.backgroundImage = `url("${url}")`; } };
      bg2.style.backgroundImage = `url("${it.thumb}")`; bg2.classList.add('show');
      setTimeout(() => { if (items[i] === it) { bg.style.backgroundImage = `url("${best}")`; } bg2.classList.remove('show'); }, 900);
      load(it.preview !== fullOf(it) ? it.preview : null).then((u) => { if (u && best === it.thumb) set(u); });
      load(fullOf(it)).then(set);
      const nx = items[(i + 1) % items.length]; setTimeout(() => load(fullOf(nx)), 2500);
      content.classList.remove('in'); void content.offsetWidth; content.classList.add('in');
      content.innerHTML = `<div class="hh-eyebrow">Featured</div><h1 class="hh-title">${esc(it.niceTitle || it.title || (it.category === 'anime' ? 'Anime' : 'Wallpaper'))}</h1>
        <div class="hh-meta"><span>${esc(it.source === 'catalog' ? 'Lucent catalog' : it.category === 'anime' ? 'Anime' : 'General')}</span><span>${it.w}×${it.h}</span>${L.likes ? `<span>${ic('heart')} ${L.likes.fmt(L.likes.count(it))}</span>` : (it.favorites ? `<span>${ic('heart')} ${L.fmtNum(it.favorites)}</span>` : '')}<span>${esc(it.author)}</span></div>
        <div class="row"><button class="hh-btn" data-h="apply">Set as wallpaper</button><button class="hh-btn ghost" data-h="view">View wallpaper ${ic('external')}</button><button class="hh-heart" data-h="save" title="Save to library">${ic('heart')}</button></div>`;
      if (!it.niceTitle && it.whId) api('sources:details', it.whId).then((d) => { if (d && d.title) { it.niceTitle = d.title; if (d.artist && /wallhaven/i.test(it.author || '')) it.author = d.artist; if (items[i] === it) { content.querySelector('.hh-title').textContent = it.niceTitle; } } });
      $$('.hs-item', strip).forEach((x, k) => x.classList.toggle('on', k === i));
      const on = strip.children[i]; if (on) strip.scrollTo({ left: on.offsetLeft - strip.clientWidth / 2 + on.clientWidth / 2, behavior: 'smooth' });
    };
    strip.innerHTML = items.map((it, k) => `<button class="hs-item" data-k="${k}" style="background-image:url('${esc(it.thumb)}')"></button>`).join('');
    const restart = () => { clearInterval(heroTimer); heroTimer = setInterval(() => { i = (i + 1) % items.length; paint(); }, 9000); };
    strip.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; i = +b.dataset.k; paint(); restart(); };
    content.onclick = (e) => {
      const b = e.target.closest('[data-h]'); if (!b) return;
      const it = items[i];
      if (b.dataset.h === 'apply') L.applyRemote(it);
      else if (b.dataset.h === 'view') L.previewRemote(it);
      else { b.classList.add('on'); L.saveRemote(it); }
    };
    paint(); restart();
  }

  L.view('home', {
    render,
    destroy() { clearInterval(heroTimer); if (io) io.disconnect(); gen++; }
  });
})();
