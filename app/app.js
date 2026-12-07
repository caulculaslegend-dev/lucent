/* Lucent — app core: state, router, shared UI helpers. */
(function () {
  'use strict';
  const api = (ch, ...a) => window.lucent.invoke(ch, ...a);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const NAV = [
    { id: 'home', label: 'Home' },
    { id: 'explore', label: 'Explore' },
    { id: 'youtube', label: 'YouTube' },
    { id: 'tiktokweb', label: 'TikTok' },
    { id: 'tiktok', label: 'Wallpapers' },
    { id: 'workshop', label: 'Workshop' },
    { id: 'library', label: 'Library' },
    { id: 'widgets', label: 'Widgets' },
    { id: 'studio', label: 'Create' }
  ].filter((n) => !(n.id === 'workshop' && window.lucent.platform === 'darwin'));
  // Wallpaper Engine (and its Steam Workshop) is Windows-only, so the Mac app doesn't show it.
  const NAV_ALIAS = window.lucent.platform === 'darwin'
    ? { discover: 'explore', interactive: 'library', engine: 'library', steam: 'explore', workshop: 'explore', live: 'youtube' }
    : { discover: 'explore', interactive: 'library', engine: 'library', steam: 'workshop', live: 'youtube' };

  const MAC = window.lucent.platform === 'darwin';
  const SC = MAC
    ? { edit: '⌥⌘E', next: '⌥⌘→', pause: '⌥⌘P', search: '⌘K', undo: '⌘Z', redo: '⇧⌘Z', dup: '⌘D', save: '⌘S', del: '⌫' }
    : { edit: 'Ctrl+Alt+E', next: 'Ctrl+Alt+→', pause: 'Ctrl+Alt+P', search: 'Ctrl+K', undo: 'Ctrl+Z', redo: 'Ctrl+Shift+Z', dup: 'Ctrl+D', save: 'Ctrl+S', del: 'Del' };
  const L = window.L = {
    api, $, $$, esc, SC, MAC,
    state: null, media: null, stats: null,
    views: {}, current: null, params: {},
    listeners: { state: [], media: [], stats: [] },
    downloads: new Map(),

    view(name, def) { this.views[name] = def; },
    onState(fn) { this.listeners.state.push(fn); },
    onMedia(fn) { this.listeners.media.push(fn); },
    onStats(fn) { this.listeners.stats.push(fn); },

    async start() {
      this.state = await api('state:get');
      if (window.LucentWidgets && this.state.sys24 != null) window.LucentWidgets.sys24 = !!this.state.sys24;
      this.media = await api('media:get');
      this.sfx = window.LucentSFX || { play() {}, set() {}, wire() {} };
      this.sfxSync(); this.sfx.wire(document);
      document.body.classList.add(`os-${window.lucent.platform}`);
      this.applyTheme();
      this.buildShell();
      window.lucent.on('state', (s) => { this.state = s; if (window.LucentWidgets && s.sys24 != null) window.LucentWidgets.sys24 = !!s.sys24; this.sfxSync(); this.applyTheme(); this.refreshShell(); this.listeners.state.forEach((f) => { try { f(s); } catch (e) { console.error(e); } }); const v = this.views[this.current]; if (v && v.onState) v.onState(s); });
      window.lucent.on('media', (m) => { this.media = m; this.paintSideNP(); this.listeners.media.forEach((f) => f(m)); const v = this.views[this.current]; if (v && v.onMedia) v.onMedia(m); });
      window.lucent.on('stats', (s) => { this.stats = s; const v = this.views[this.current]; if (v && v.onStats) v.onStats(s); });
      window.lucent.on('toast', (t) => this.toast(t.text, t.kind));
      window.lucent.on('navigate', (v) => this.go(v));
      window.lucent.on('download:progress', (p) => this.onDownload(p));
      this.go('home');
      // Accounts: show the login screen the first time (skippable). Otherwise the usual welcome.
      const acc = this.account ? this.account.init().catch((e) => console.error('account init', e)) : Promise.resolve();
      acc.then(() => {
        if (this.account && this.account.enabled && !this.account.session && !this.state.settings.authSkipped && this.auth) this.auth.show('signup');
        else if (!this.state.settings.onboarded) setTimeout(() => this.onboarding(), 600);
        else if (this.state.settings.seenVersion !== this.state.version) setTimeout(() => this.whatsNew(), 900);
        if (this.account) this.account.on(() => { this.refreshShell(); const v = this.views[this.current]; if (v && v.onAccount) v.onAccount(); });
      });
    },

    // ------------------------------------------------------------ theme / shell
    applyTheme() {
      const s = this.state.settings;
      const r = document.documentElement.style;
      r.setProperty('--acc', s.accent); r.setProperty('--acc2', s.accent2);
      document.body.classList.toggle('reduce-motion', !!s.reduceMotion);
      document.body.classList.toggle('low-effects', !!s.lowEffects);
      ['midnight', 'graphite', 'oled', 'frost'].forEach((t) => document.body.classList.toggle(`theme-${t}`, (s.uiTheme || 'midnight') === t));
    },

    thumbOf(it) { return it ? (it.thumbUrl || (it.type === 'image' ? it.fileUrl : '')) : ''; },

    currentItem(displayId) {
      if (!this.state) return null;
      const d = displayId || (this.state.displays.find((x) => x.primary) || this.state.displays[0] || {}).id;
      const id = this.state.current[d];
      return id ? this.state.library.find((x) => x.id === id) : null;
    },

    selectedDisplay: 'all',

    buildShell() {
      $('#nav').innerHTML = NAV.map((n) => `<button class="nav-item" data-nav="${n.id}">${n.label}</button>`).join('') + '<span class="nav-ind" id="nav-ind"></span>';
      $('#btn-settings').innerHTML = ic('settings');
      $('#btn-shop').innerHTML = ic('bag');
      $('#view').addEventListener('scroll', () => document.body.classList.toggle('scrolled', $('#view').scrollTop > 30), { passive: true });
      $('#tb-search').addEventListener('click', () => $('#search').focus());
      document.addEventListener('click', (e) => {
        const n = e.target.closest('[data-nav]');
        if (n) { e.preventDefault(); this.go(n.dataset.nav); }
        if (!e.target.closest('.ctx-menu')) this.closeMenu();
      });
      $('#tb-search .s-ic').innerHTML = ic('search');
      const search = $('#search');
      search.addEventListener('keydown', (e) => { if (e.key === 'Enter') { this.go(this.current === 'youtube' ? 'youtube' : 'explore', { q: search.value.trim() }); search.blur(); } });
      document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); search.focus(); search.select(); }
        if (e.key === 'Escape') { this.closeMenu(); const m = $('.modal-wrap:last-child'); if (m && m._close) m._close(); }
      });
      $('#btn-interact').onclick = () => api('interact:toggle');
      $('#btn-pause').onclick = () => api('wallpaper:pause', !this.state.paused);
      // The avatar is a plain button, but make it explicit: it must always open the profile page.
      const prof = $('#btn-profile');
      if (prof) { prof.onclick = (e) => { e.preventDefault(); e.stopPropagation(); this.go('profile'); }; prof.setAttribute('aria-label', 'Profile and share'); }
      $('#dropzone .dz-ic').innerHTML = ic('upload');

      // drag & drop anywhere
      let depth = 0;
      const dz = $('#dropzone');
      window.addEventListener('dragenter', (e) => { if (![...e.dataTransfer.types].includes('Files')) return; depth++; dz.classList.add('on'); });
      window.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) dz.classList.remove('on'); });
      window.addEventListener('dragover', (e) => e.preventDefault());
      window.addEventListener('drop', async (e) => {
        e.preventDefault(); depth = 0; dz.classList.remove('on');
        const paths = [...e.dataTransfer.files].map((f) => window.lucent.pathForFile(f)).filter(Boolean);
        if (!paths.length) return;
        if (this.current === 'studio' && this.views.studio.dropFiles) return this.views.studio.dropFiles(paths);
        this.toast(`Importing ${paths.length} item${paths.length > 1 ? 's' : ''}…`);
        const added = await api('library:importPaths', paths);
        this.toast(added.length ? `Added ${added.length} to your library` : 'Nothing importable found', added.length ? 'ok' : 'err');
        if (added.length && this.current !== 'library') this.go('library');
      });

      // glare on cards
      document.addEventListener('pointermove', (e) => {
        const c = e.target.closest('.card');
        if (!c) return;
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
      this.refreshShell();
      this.paintSideNP();
    },

    refreshShell() {
      const s = this.state;
      $('#btn-interact').innerHTML = ic('edit');
      $('#btn-interact').classList.toggle('on', !!s.interact);
      $('#btn-pause').innerHTML = ic(s.paused ? 'play' : 'pause');
      $('#btn-pause').title = s.paused ? `Resume wallpaper (${SC.pause})` : `Pause wallpaper (${SC.pause})`;
      $('#btn-interact').title = `Edit desktop (${SC.edit})`;
      $('#btn-pause').classList.toggle('on', !!s.paused);
      const p = s.profile;
      $('#btn-profile').innerHTML = p.avatarUrl ? `<i style="background-image:url('${p.avatarUrl}')"></i>` : `<i>${esc((p.name || 'L')[0].toUpperCase())}</i>`;
    },

    moveNavIndicator() {
      const act = $('.nav-item.active'); const ind = $('#nav-ind');
      if (!ind) return;
      if (!act) { ind.style.opacity = '0'; return; }
      ind.style.opacity = '1'; ind.style.left = `${act.offsetLeft}px`; ind.style.width = `${act.offsetWidth}px`;
    },

    paintSideNP() {
      const m = this.media; const el = $('#side-np'); if (!el) return;
      if (!m || !m.title) { el.classList.remove('show'); return; }
      el.classList.add('show');
      el.innerHTML = `<div class="art" style="${m.art ? `background-image:url('${esc(m.art)}')` : ''}"></div><div class="meta"><div class="t">${esc(m.title)}</div><div class="a">${esc(m.artist)}</div></div><div class="ctl"><button data-m="playpause" title="Play/pause">${ic(m.playing ? 'pause' : 'play')}</button><button data-m="next" title="Next">${ic('right')}</button></div>`;
    },

    // ------------------------------------------------------------ router
    sfxSync() { const s = this.state.settings; const click = s.clickPack || (['soft', 'glass', 'retro'].includes(s.soundPack) ? s.soundPack : 'soft'); this.sfx.set({ on: s.sounds !== false, keyPack: s.keyPack || 'aula', clickPack: click, vol: s.soundVolume == null ? 0.5 : s.soundVolume, hover: !!s.soundHover }); },
    go(name, params = {}) {
      if (!this.views[name]) name = NAV_ALIAS[name] && this.views[NAV_ALIAS[name]] ? NAV_ALIAS[name] : 'home';
      const prev = this.views[this.current];
      if (this.current && this.current !== name) this.sfx.play('tab');
      const swap = () => {
        if (prev && prev.destroy) try { prev.destroy(); } catch (e) { console.error(e); }
        this.current = name; this.params = params;
        const navName = NAV.find((n) => n.id === name) ? name : (NAV_ALIAS[name] || '');
        $$('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.nav === navName));
        requestAnimationFrame(() => this.moveNavIndicator());
        document.body.dataset.view = name;
        document.body.classList.remove('scrolled');
        const view = $('#view');
        view.scrollTop = 0;
        view.innerHTML = '';
        view.dataset.view = name;
        try { this.views[name].render(view, params); } catch (e) { console.error(e); view.innerHTML = `<div class="page"><div class="notice warn">${ic('info')}<div>Something went wrong rendering this page: ${esc(e.message)}</div></div></div>`; }
      };
      if (document.startViewTransition && !this.state.settings.reduceMotion) document.startViewTransition(swap);
      else swap();
    },

    // ------------------------------------------------------------ UI helpers
    toast(text, kind = 'ok') {
      const t = document.createElement('div');
      t.className = `toast ${kind}`;
      if (kind === 'err') this.sfx.play('error');
      t.innerHTML = `${ic(kind === 'err' ? 'info' : 'check')}<span>${esc(text)}</span>`;
      $('#toasts').appendChild(t);
      setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2800);
    },

    modal(html, { size = '', onClose } = {}) {
      const wrap = document.createElement('div');
      wrap.className = 'modal-wrap';
      wrap.innerHTML = `<div class="modal ${size}"><button class="x" data-close>${ic('x')}</button>${html}</div>`;
      const close = () => { if (wrap.classList.contains('closing')) return; wrap.classList.add('closing'); setTimeout(() => { wrap.remove(); onClose && onClose(); }, 200); };
      wrap._close = close;
      wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
      wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
      $('#modal-root').appendChild(wrap);
      return { el: wrap.querySelector('.modal'), close };
    },

    confirm(title, text, okLabel = 'Confirm', danger = true) {
      return new Promise((res) => {
        const m = this.modal(`<div class="modal-body" style="padding:30px"><h2 style="margin:0 0 8px;font-size:20px">${esc(title)}</h2><p class="muted" style="margin:0 0 22px">${esc(text)}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-close>Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" id="ok">${esc(okLabel)}</button></div></div>`, { size: 'sm', onClose: () => res(false) });
        m.el.querySelector('#ok').onclick = () => { res(true); m.close(); };
      });
    },

    prompt(title, value = '', placeholder = '') {
      return new Promise((res) => {
        let done = false;
        const m = this.modal(`<div class="modal-body" style="padding:30px"><h2 style="margin:0 0 16px;font-size:20px">${esc(title)}</h2><input class="input" id="pv" value="${esc(value)}" placeholder="${esc(placeholder)}"><div class="row" style="justify-content:flex-end;margin-top:18px"><button class="btn" data-close>Cancel</button><button class="btn primary" id="ok">OK</button></div></div>`, { size: 'sm', onClose: () => { if (!done) res(null); } });
        const inp = m.el.querySelector('#pv'); setTimeout(() => { inp.focus(); inp.select(); }, 50);
        const ok = () => { done = true; res(inp.value); m.close(); };
        m.el.querySelector('#ok').onclick = ok; inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
      });
    },

    menu(x, y, items) {
      const m = $('#ctx-menu');
      m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}" class="${it.danger ? 'danger' : ''}">${ic(it.icon || 'right')}<span>${esc(it.label)}</span></button>`).join('');
      m.classList.add('open');
      const r = m.getBoundingClientRect();
      m.style.left = `${Math.min(x, innerWidth - r.width - 10)}px`; m.style.top = `${Math.min(y, innerHeight - r.height - 10)}px`;
      m.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; this.closeMenu(); items[+b.dataset.i].run(); };
    },
    closeMenu() { $('#ctx-menu').classList.remove('open'); $$('.card.menu-open').forEach((c) => c.classList.remove('menu-open')); },

    switchHTML(id, on) { return `<label class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><i></i></label>`; },
    rangeHTML(id, val, min, max, step = 1, fmt = (v) => v) {
      const pct = ((val - min) / (max - min)) * 100;
      return `<div class="range"><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}" style="--v:${pct}%"><output>${fmt(val)}</output></div>`;
    },
    bindRange(root, id, fmt, onInput) {
      const r = root.querySelector(`#${id}`); if (!r) return;
      const out = r.parentElement.querySelector('output');
      r.addEventListener('input', () => { const v = parseFloat(r.value); r.style.setProperty('--v', `${((v - r.min) / (r.max - r.min)) * 100}%`); out.textContent = fmt ? fmt(v) : v; onInput(v, false); });
      r.addEventListener('change', () => onInput(parseFloat(r.value), true));
    },

    // ------------------------------------------------------------ cards
    sourceLabel(src) {
      return ({ wallhaven: 'User uploaded', wallspace: 'Wallspace', wikimedia: 'Wikimedia Commons', nasa: 'NASA', openverse: 'Openverse', pexels: 'Pexels', unsplash: 'Unsplash', local: 'Imported', studio: 'Studio', 'wallpaper-engine': 'Wallpaper Engine', screenplay: 'ScreenPlay', lucent: 'Lucent', web: 'Web', community: 'User uploaded', collections: 'Free collections', catalog: 'User uploaded' })[src] || src || '';
    },

    remoteCard(it, i) {
      const lib = this.state.library.find((x) => x.sourceKey === it.key);
      const dl = this.downloads.get(it.key);
      return `<div class="card" style="--i:${i % 24}" data-key="${esc(it.key)}">
        <div class="thumb" style="background-image:url('${esc(it.thumb)}')"></div>
        ${it.type === 'video' && it.preview && /\.mp4/.test(it.preview) ? `<video class="thumb" muted loop playsinline preload="none" data-src="${esc(it.preview)}"></video>` : ''}
        <div class="glare"></div><div class="shade"></div>
        <div class="tags">${it.type === 'video' ? '<span class="tag live">Live</span>' : ''}${L.likes ? L.likes.tag(it) : (it.favorites ? `<span class="tag">${ic('heart')}${L.fmtNum(it.favorites)}</span>` : '')}${lib ? `<span class="tag acc">${ic('check')}Saved</span>` : ''}</div>
        ${it.source === 'community' && it.person ? `<button class="by-chip" data-person="${esc(it.person)}"><i style="background-image:url('${esc(L.people.AVATAR(it.person))}')"></i>@${esc(it.person)}</button>` : ''}
        <div class="acts"><button data-a="preview" title="Preview">${ic('eye')}</button><button data-a="save" title="Save to library">${ic('download')}</button></div>
        <div class="apply-pill"><button class="btn white sm" data-a="apply">${ic('monitor')}Set wallpaper</button></div>
        <div class="info"><div class="ttl">${esc(it.niceTitle || it.title)}</div><div class="by">${it.source === 'community' ? (it.person ? `by <button class="by-a" data-person="${esc(it.person)}">${esc(it.author || '@' + it.person)}</button>` : 'by Anonymous') : (it.author && it.author !== 'Anonymous' ? `by ${esc(it.author)}` : 'by Anonymous')} · ${this.sourceLabel(it.source)}</div></div>
        ${dl ? this.progHTML(dl) : ''}
      </div>`;
    },

    fmtNum(n) { return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n); },

    progHTML(p) {
      const pct = p.total ? Math.round((p.got / p.total) * 100) : 0;
      return `<div class="prog"><div class="ring" style="--p:${pct}"><span>${p.total ? pct + '%' : '…'}</span></div></div>`;
    },

    onDownload(p) {
      if (p.done) this.downloads.delete(p.key); else this.downloads.set(p.key, p);
      $$(`.card[data-key="${CSS.escape(p.key)}"]`).forEach((c) => {
        let pr = c.querySelector('.prog');
        if (p.done) { if (pr) pr.remove(); return; }
        const html = this.progHTML(p);
        if (pr) pr.outerHTML = html; else c.insertAdjacentHTML('beforeend', html);
      });
    },

    bindRemoteGrid(root, getItem) {
      root.addEventListener('click', async (e) => {
        const person = e.target.closest('[data-person]');
        if (person) { e.preventDefault(); e.stopPropagation(); if (L.people) L.people.open(person.dataset.person); return; }
        const card = e.target.closest('.card[data-key]'); if (!card) return;
        const it = getItem(card.dataset.key); if (!it) return;
        if (e.target.closest('[data-like]')) { e.stopPropagation(); if (L.likes) L.likes.toggle(it); return; }
        const a = e.target.closest('[data-a]');
        const act = a ? a.dataset.a : 'preview';
        if (act === 'preview') this.previewRemote(it);
        else if (act === 'save') this.saveRemote(it);
        else if (act === 'apply') this.applyRemote(it);
      });
      root.addEventListener('mouseover', (e) => {
        const card = e.target.closest('.card'); const v = card && card.querySelector('video.thumb');
        if (v && !v.src) { v.src = v.dataset.src; v.oncanplay = () => v.classList.add('ready'); }
        if (v) v.play().catch(() => {});
      });
      root.addEventListener('mouseout', (e) => { const card = e.target.closest('.card'); const v = card && card.querySelector('video.thumb'); if (v && !card.contains(e.relatedTarget)) v.pause(); });
    },

    async saveRemote(it) {
      this.downloads.set(it.key, { key: it.key, got: 0, total: 0 }); this.onDownload({ key: it.key, got: 0, total: 0 });
      try { await api('sources:download', it); this.toast('Saved to your library'); }
      catch (e) { this.onDownload({ key: it.key, done: true }); this.toast(`Download failed: ${e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')}`, 'err'); }
    },

    async applyRemote(it) {
      this.downloads.set(it.key, { key: it.key, got: 0, total: 0 }); this.onDownload({ key: it.key, got: 0, total: 0 });
      try { await api('sources:downloadApply', it, this.selectedDisplay); this.toast(`“${it.title.slice(0, 40)}” is now your wallpaper`); }
      catch (e) { this.onDownload({ key: it.key, done: true }); this.toast(`Couldn't apply: ${e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')}`, 'err'); }
    },

    previewRemote(it) {
      const media = it.type === 'video' && it.preview && /\.mp4/.test(it.preview)
        ? `<video src="${esc(it.preview)}" poster="${esc(it.thumb)}" autoplay muted loop playsinline></video>`
        : `<img src="${esc(it.preview || it.thumb)}">`;
      const m = this.modal(`<div class="pv-media">${media}</div><div class="modal-body"><div class="pv-meta"><div style="flex:1;min-width:0"><h2>${esc(it.niceTitle || it.title)}</h2><div class="muted">${it.person ? `by <button class="by-a" id="pvAu">${esc(it.author || '@' + it.person)}</button>` : `by ${esc(it.author || 'Anonymous')}`}</div><div class="lic"><span class="kv">Source <b>${esc(this.sourceLabel(it.source))}</b></span><span class="kv">License <b>${esc(it.license)}</b></span>${it.w ? `<span class="kv"><b>${it.w}×${it.h}</b></span>` : ''}${L.likes ? `<span class="kv"><b>${L.likes.fmt(L.likes.count(it))}</b> favourites</span>` : (it.favorites ? `<span class="kv"><b>${L.fmtNum(it.favorites)}</b> favourites</span>` : '')}${it.type === 'video' ? '<span class="kv"><b>Live video</b></span>' : ''}</div></div><div class="row">${it.artistUrl ? `<button class="btn" id="art">${ic('user')}Artist</button>` : ''}<button class="btn" id="src">${ic('external')}Original</button><button class="btn" id="sv">${ic('download')}Save</button><button class="btn primary" id="ap">${ic('monitor')}Set as wallpaper</button></div></div></div>`);
      const img = m.el.querySelector('.pv-media img');
      if (img) img.onerror = () => { if (img.src !== it.thumb) img.src = it.thumb; };
      const au = m.el.querySelector('#pvAu'); if (au) au.onclick = () => { m.close(); if (L.people) L.people.open(it.person); };
      m.el.querySelector('#src').onclick = () => api('open:external', it.sourceUrl);
      const art = m.el.querySelector('#art'); if (art) art.onclick = () => api('open:external', it.artistUrl);
      if (it.source === 'wallhaven' && !it.niceTitle) api('sources:details', it.whId).then((d) => { if (d && d.title) { it.niceTitle = d.title; const h = m.el.querySelector('.pv-meta h2'); if (h) h.textContent = d.title; } });
      const meta = m.el.querySelector('.pv-meta');
      if (meta && L.likes) {
        meta.insertAdjacentHTML('beforeend', `<div class="pv-extra">${L.likes.btn(it, 'big')}${it.source === 'community' ? (it.mine ? `<button class="btn sm ghost" id="pv-del">${ic('trash')}Delete</button>` : `<button class="btn sm ghost" id="pv-rep">${ic('flag')}Report</button>`) : ''}</div>`);
        meta.querySelector('[data-like]').onclick = () => L.likes.toggle(it);
        const rep = m.el.querySelector('#pv-rep'); if (rep) rep.onclick = () => { L.community.report(it.communityId); m.close(); };
        const del = m.el.querySelector('#pv-del'); if (del) del.onclick = async () => { try { await L.community.remove(it.communityId); L.toast('Deleted'); m.close(); } catch (e) { L.toast(e.message, 'err'); } };
      }
      m.el.querySelector('#sv').onclick = () => { this.saveRemote(it); m.close(); };
      m.el.querySelector('#ap').onclick = () => { this.applyRemote(it); m.close(); };
    },

    // ------------------------------------------------------------ onboarding
    // After an update: a short "what's new" (once per version).
    whatsNew() {
      const v = this.state.version || '';
      api('settings:set', { seenVersion: v });
      const NEW = [
        ['keyboard', 'Keyboard sounds & click packs', 'Typing uses its own keyboard pack so keys sound like keys, not mouse clicks. Pick real recordings from MechVibes — Aula F75, HyperX MX Blue, Epomaker Creamy Jade, Wooting 60HE — plus separate mouse click packs (MX Master 3, G Pro, Razer) under Widgets → Mods or Settings → Sounds.'],
        ['widgets', 'Location map widget', 'A Brooklyn-style paper map card for your desktop showing your city, neighbourhood and coordinates with a live pin.'],
        ['sparkles', 'New profile frames, no clipping', 'Added Holo foil, Neon night and Frosted glass frames, and removed card clipping so outer halos, cat ears and crowns sit cleanly past the card edge.'],
        ['youtube', 'YouTube sign-in, full bleed & auto-skip', 'Sign into YouTube (including YouTube Premium for ad-free playback), fill the whole screen with no black borders, keep captions off by default, and automatically skip unavailable embeds.'],
        ['cursor', 'Single-audio TikTok interactive mode', 'Opening interactive mode on TikTok wallpapers now silences the background desktop layer and lets clicks pass straight through to the feed.'],
        ['monitor', 'New hexagon mark & unboxing reveal', 'Refreshed with the new hexagon Y icon across the app, Dock, DMG and website, plus a glowing ring launch reveal.']
      ];
      const m = this.modal(`<div class="onb"><img class="logo-big" src="assets/logo.svg"><h2>What’s new in Lucent ${esc(v)}</h2><div class="onb-feats">${NEW.map(([i, t, d]) => `<div>${ic(i)}<b>${t}</b><span>${d}</span></div>`).join('')}</div><div class="row" style="justify-content:center;margin-top:20px"><button class="btn primary" id="wn-ok">Nice</button></div></div>`, { size: 'wide' });
      m.el.querySelector('#wn-ok').onclick = () => m.close();
    },

    onboarding() {
      const feats = [
        ['compass', 'Home & Explore', 'Gaming, cars, Minecraft, minimal art and scenery — with a new pick every day.'],
        ['widgets', 'Widgets you move', 'Clock, weather, Spotify, to-do and more — drag them anywhere.'],
        ['island', 'Dynamic Island', 'Hover the top of your screen for music controls and quick actions.'],
        ['sparkles', 'Interactive', 'Now-playing wallpaper, web pages, slideshows, particle effects, parallax.'],
        ['brush', 'Studio', 'Design your own wallpaper with text, stickers, shapes and filters.'],
        ['share', 'Profile & share', 'Build a profile card and share your whole home screen with a link.']
      ];
      const m = this.modal(`<div class="onb"><img class="logo-big" src="assets/logo.svg"><h2>Welcome to Lucent</h2><p class="muted" style="margin:0">Your desktop, alive. Here's what you can do:</p><div class="onb-feats">${feats.map(([i, t, d]) => `<div>${ic(i)}<b>${t}</b><span>${d}</span></div>`).join('')}</div><div class="row" style="justify-content:center"><button class="btn" id="imp">${ic('upload')}Import my wallpapers</button><button class="btn primary lg" data-close>Let's go</button></div><p class="muted small" style="margin-top:16px">Tip: press <kbd class="k">${SC.edit}</kbd> any time to edit your desktop.</p></div>`, { onClose: () => api('settings:set', { onboarded: true, seenVersion: this.state.version || '' }) });
      m.el.querySelector('#imp').onclick = () => { m.close(); api('library:import'); };
    }
  };
})();
