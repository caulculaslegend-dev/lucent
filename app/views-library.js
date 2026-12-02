/* Library — everything saved, imported or created. One click to use a wallpaper, another to unequip it,
   a second wallpaper slot (side by side, in a corner, or blended), remove and bulk delete. */
(function () {
  'use strict';
  const { api, $, $$, esc } = L;
  const MAC = window.lucent.platform === 'darwin';
  const FILTERS = [
    ['all', 'All', 'grid'], ['fav', 'Favorites', 'heart'], ['image', 'Images', 'image'], ['video', 'Videos', 'film'],
    ['interactive', 'Interactive', 'sparkles'], ['studio', 'Studio', 'brush'], ...(MAC ? [] : [['wallpaper-engine', 'Steam Workshop', 'steam']]), ['local', 'Imported', 'upload']
  ];
  const MODES = [['split', 'Side by side'], ['pip', 'In a corner'], ['blend', 'Blended']];
  const TYPE_LABEL = { image: 'Image', video: 'Live', web: 'Web', url: 'Website', nowplaying: 'Now Playing', slideshow: 'Slideshow' };
  let st = { filter: 'all', sort: 'new', selecting: false, sel: new Set(), q: '' };
  const thumbJobs = new Set();

  function items() {
    const s = L.state;
    let list = s.library.slice();
    const f = st.filter;
    if (f === 'fav') list = list.filter((x) => s.favorites.includes(x.id));
    else if (f === 'image') list = list.filter((x) => x.type === 'image');
    else if (f === 'video') list = list.filter((x) => x.type === 'video');
    else if (f === 'interactive') list = list.filter((x) => ['nowplaying', 'url', 'slideshow', 'web'].includes(x.type));
    else if (f === 'wallpaper-engine') list = list.filter((x) => x.source === 'wallpaper-engine' || x.source === 'screenplay');
      else if (['studio', 'local'].includes(f)) list = list.filter((x) => x.source === f);
    if (st.q) list = list.filter((x) => `${x.title} ${x.author || ''}`.toLowerCase().includes(st.q.toLowerCase()));
    if (st.sort === 'name') list.sort((a, b) => a.title.localeCompare(b.title));
    else if (st.sort === 'old') list.sort((a, b) => a.addedAt - b.addedAt);
    return list;
  }

  // Which displays the Library acts on: the one picked in the display menu, or all of them.
  function targetIds() { const s = L.state; const sel = L.selectedDisplay; return sel && sel !== 'all' ? [String(sel)] : s.displays.map((d) => d.id); }
  function onDesktop(id) { return targetIds().some((k) => L.state.current[k] === id); }
  function isSecond(id) { return !!(L.state.second && L.state.second.id === id); }
  function itemById(id) {
    if (id === 'youtube') { const y = L.state.yt && L.state.yt.current; return { id, type: 'youtube', title: y ? y.title : 'YouTube', author: y ? y.channel : '', thumbUrl: y ? y.thumb : '' }; }
    return L.state.library.find((x) => x.id === id);
  }

  async function use(it) {
    const before = targetIds().map((k) => L.state.current[k]).filter((x) => x && x !== it.id);
    await api('wallpaper:apply', it.id, L.selectedDisplay);
    L.sfx && L.sfx.play('apply');
    const old = before.length && itemById(before[0]);
    L.toast(`Now using “${it.title.slice(0, 40)}”${old ? ` · “${old.title.slice(0, 28)}” unequipped` : ''}`);
  }
  async function unequip(id) {
    for (const k of targetIds()) if (L.state.current[k] === id) await api('wallpaper:clear', k);
    L.sfx && L.sfx.play('off');
    const it = itemById(id); L.toast(`Unequipped “${(it ? it.title : 'wallpaper').slice(0, 40)}”`);
  }
  async function setSecond(it, mode) {
    if (onDesktop(it.id)) { L.toast("That one's already your main wallpaper. Pick a different one for the second.", 'err'); return; }
    await api('wallpaper:second', it.id, mode || (L.state.second && L.state.second.mode) || 'split');
    L.sfx && L.sfx.play('apply');
    L.toast(`“${it.title.slice(0, 40)}” added as your second wallpaper`);
  }
  async function clearSecond() { await api('wallpaper:second', ''); L.sfx && L.sfx.play('off'); }

  // ------------------------------------------------------------ "Using now" panel
  function nowHTML() {
    const s = L.state; const sc = s.second || {};
    const ids = [...new Set(targetIds().map((k) => s.current[k]).filter(Boolean))];
    const multi = s.displays.length > 1;
    const label = (id) => { const ks = targetIds().filter((k) => s.current[k] === id); if (!multi) return ''; return ks.length === s.displays.length ? 'All displays' : ks.map((k) => (s.displays.find((d) => d.id === k) || {}).label).filter(Boolean).join(', '); };
    const kind = (it) => ({ youtube: 'YouTube', url: 'Website', web: 'Web page', video: 'Live', slideshow: 'Slideshow', nowplaying: 'Now Playing' }[it.type] || 'Image');
    const th = (it) => it.thumbUrl || (it.type === 'image' ? it.fileUrl : '') || '';
    const slot = (it, i) => `<div class="nu-slot" style="--i:${i}">
        <div class="nu-th" style="${th(it) ? `background-image:url('${esc(th(it))}')` : ''}">${th(it) ? '' : ic(it.type === 'url' ? 'globe' : 'image')}</div>
        <div class="nu-meta"><div class="lbl">Using now${label(it.id) ? ` · ${esc(label(it.id))}` : ''}</div><div class="t">${esc(it.title)}</div><div class="s">${esc(kind(it))}${it.author ? ' · ' + esc(it.author) : ''}</div></div>
        <div class="nu-acts">${it.type === 'url' || it.type === 'web' ? `<button class="btn sm" data-n="interact" title="Click and scroll the website (Esc when you're done)">${ic('cursor')}Use it</button>` : ''}${it.type === 'youtube' ? `<button class="btn sm" data-n="watch" title="Click, pause and seek the video on your desktop">${ic('cursor')}Watch</button><button class="btn sm" data-n="yt">${ic('youtube')}Open feed</button>` : ''}<button class="btn sm" data-n="unequip" data-id="${esc(it.id)}">${ic('x')}Unequip</button></div>
      </div>`;
    const mains = ids.map(itemById).filter(Boolean);
    const sec = sc.id ? itemById(sc.id) : null;
    const mode = sc.mode || 'split';
    const secHTML = sec ? `<div class="nu-slot sec" style="--i:${mains.length}">
        <div class="nu-th" style="${th(sec) ? `background-image:url('${esc(th(sec))}')` : ''}"><i class="nu-2">2</i></div>
        <div class="nu-meta"><div class="lbl">Second wallpaper</div><div class="t">${esc(sec.title)}</div>
          <div class="nu-opts"><div class="seg sm" id="nu-mode">${MODES.map(([k, n]) => `<button data-v="${k}" class="${mode === k ? 'on' : ''}">${n}</button>`).join('')}</div>
          ${mode === 'split' ? `<div class="seg sm" id="nu-side"><button data-v="left" class="${sc.side === 'left' ? 'on' : ''}">Left</button><button data-v="right" class="${sc.side !== 'left' ? 'on' : ''}">Right</button></div><label class="nu-rng">Width<input type="range" min="25" max="75" value="${Math.round((sc.size || 0.5) * 100)}" data-k="size"></label>` : ''}
          ${mode === 'pip' ? `<label class="nu-rng">Size<input type="range" min="15" max="50" value="${Math.round(((sc.pip && sc.pip.w) || 0.28) * 100)}" data-k="pipw"></label><div class="seg sm" id="nu-corner">${[['tl', '↖'], ['tr', '↗'], ['bl', '↙'], ['br', '↘']].map(([k, n]) => `<button data-v="${k}" title="Move to this corner">${n}</button>`).join('')}</div>` : ''}
          ${mode === 'blend' ? `<label class="nu-rng">Strength<input type="range" min="10" max="90" value="${Math.round((sc.opacity || 0.5) * 100)}" data-k="opacity"></label>` : ''}</div></div>
        <div class="nu-acts"><button class="btn sm" data-n="clear2">${ic('x')}Remove</button></div>
      </div>` : mains.length ? `<div class="nu-slot add" style="--i:${mains.length}"><div class="nu-th">${ic('layers')}</div><div class="nu-meta"><div class="t">Want two at once?</div><div class="s">Hover any wallpaper below and pick <b>2nd</b>: side by side, in a corner, or blended.</div></div></div>` : '';
    if (!mains.length && !sec) return `<div class="nu-empty">${ic('monitor')}<span>No wallpaper on ${L.selectedDisplay && L.selectedDisplay !== 'all' ? 'this display' : 'your desktop'} right now. Click any wallpaper below to use it.</span></div>`;
    return mains.map(slot).join('') + secHTML;
  }
  function paintNow(el) {
    const box = el.querySelector('#lib-now'); if (!box) return;
    const a = document.activeElement;
    if (a && box.contains(a) && a.type === 'range') return;
    box.innerHTML = nowHTML();
  }
  function bindNow(el) {
    const box = el.querySelector('#lib-now');
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.n === 'unequip') return unequip(b.dataset.id);
      if (b.dataset.n === 'interact') return api('wallpaper:interact', true);
      if (b.dataset.n === 'watch') return api('interact:toggle', true);
      if (b.dataset.n === 'yt') return L.go('youtube');
      if (b.dataset.n === 'clear2') return clearSecond();
      const seg = b.closest('.seg'); if (!seg) return;
      if (seg.id === 'nu-mode') await api('wallpaper:secondCfg', { mode: b.dataset.v });
      else if (seg.id === 'nu-side') await api('wallpaper:secondCfg', { side: b.dataset.v });
      else if (seg.id === 'nu-corner') { const w = (L.state.second.pip && L.state.second.pip.w) || 0.28; const h = w * (9 / 16) * (16 / 10); const m = 0.04; const pos = { tl: [m, m + 0.02], tr: [1 - w - m, m + 0.02], bl: [m, 1 - h - m - 0.06], br: [1 - w - m, 1 - h - m - 0.06] }[b.dataset.v]; await api('wallpaper:secondCfg', { pip: { x: pos[0], y: pos[1] } }); }
      L.sfx && L.sfx.play('tick');
    });
    let t = null;
    box.addEventListener('input', (e) => {
      const r = e.target; if (r.type !== 'range') return;
      clearTimeout(t); t = setTimeout(() => {
        const v = +r.value / 100;
        if (r.dataset.k === 'size') api('wallpaper:secondCfg', { size: v });
        else if (r.dataset.k === 'opacity') api('wallpaper:secondCfg', { opacity: v });
        else if (r.dataset.k === 'pipw') api('wallpaper:secondCfg', { pip: { w: v } });
      }, 60);
    });
    box.addEventListener('change', () => setTimeout(() => paintNow(el), 50));
  }

  function card(it, i) {
    const fav = L.state.favorites.includes(it.id);
    if (!it.thumbUrl && it.type === 'image' && it.fileUrl) it = { ...it, thumbUrl: it.fileUrl };
    const bgIcon = { nowplaying: 'music', url: 'globe', slideshow: 'image', web: 'globe' }[it.type];
    return `<div class="card${st.sel.has(it.id) ? ' selected' : ''}" style="--i:${i % 30}" data-id="${it.id}">
      <div class="thumb" style="${it.thumbUrl ? `background-image:url('${it.thumbUrl}')` : `background:linear-gradient(135deg, color-mix(in srgb, var(--acc) 35%, #111), #0b0c12);display:grid;place-items:center`}">${!it.thumbUrl && bgIcon ? `<div style="opacity:.8;transform:scale(2.4)">${ic(bgIcon)}</div>` : ''}</div>
      <div class="glare"></div><div class="shade"></div><div class="sel">${ic('check')}</div>
      <div class="tags" style="${st.selecting ? 'left:42px' : ''}">${it.type !== 'image' ? `<span class="tag ${it.type === 'video' ? 'live' : 'acc'}">${TYPE_LABEL[it.type] || it.type}</span>` : ''}${onDesktop(it.id) ? '<span class="tag on-desk">Using</span>' : ''}${isSecond(it.id) ? '<span class="tag on-desk two">2nd</span>' : ''}</div>
      <div class="acts"><button class="fav${fav ? ' on' : ''}" data-a="fav" title="Favorite">${ic('heart')}</button><button data-a="remove" title="Remove from library">${ic('trash')}</button><button data-a="more" title="More">${ic('more')}</button></div>
      ${st.selecting ? '' : `<div class="apply-pill">${onDesktop(it.id) ? `<button class="btn sm unequip" data-a="unequip">${ic('x')}Unequip</button>` : `<button class="btn white sm" data-a="apply">${ic('monitor')}Use</button>${isSecond(it.id) ? `<button class="btn sm glass" data-a="clear2" title="Stop using it as your second wallpaper">${ic('x')}2nd</button>` : `<button class="btn sm glass" data-a="second" title="Use it as a second wallpaper, alongside your main one">${ic('layers')}2nd</button>`}`}</div>`}
      <div class="info"><div class="ttl">${esc(it.title)}</div><div class="by">${esc(it.author ? it.author + ' · ' : '')}${esc(L.sourceLabel(it.source))}${it.license ? ' · ' + esc(it.license) : ''}</div></div>
    </div>`;
  }

  function paintGrid(el) {
    const list = items();
    const grid = el.querySelector('#lib-grid');
    grid.classList.toggle('selecting', st.selecting);
    el.querySelector('#lib-count').textContent = `${list.length} item${list.length === 1 ? '' : 's'}`;
    if (!L.state.library.length) {
      grid.innerHTML = '';
      el.querySelector('#lib-empty').innerHTML = `<div class="empty"><div class="big-ic">${ic('library')}</div><b>Your library is empty</b><span>Save wallpapers from Home or Explore, import your own files, or drag anything onto this window.</span><div class="row" style="margin-top:10px"><button class="btn primary" data-nav="explore">${ic('compass')}Explore wallpapers</button><button class="btn" id="lib-imp2">${ic('upload')}Import files</button></div></div>`;
      el.querySelector('#lib-imp2').onclick = () => api('library:import');
      return;
    }
    el.querySelector('#lib-empty').innerHTML = list.length ? '' : `<div class="empty"><b>Nothing here</b><span>No items match this filter.</span></div>`;
    grid.innerHTML = list.map(card).join('');
    makeVideoThumbs(list);
    paintSelBar(el);
    paintNow(el);
  }

  function paintSelBar(el) {
    const bar = el.querySelector('#lib-selbar');
    bar.innerHTML = st.selecting
      ? `<span class="muted">${st.sel.size} selected</span><button class="btn sm" id="sel-all">Select all</button><button class="btn sm danger" id="sel-del" ${st.sel.size ? '' : 'disabled'}>${ic('trash')}Delete ${st.sel.size || ''}</button><button class="btn sm" id="sel-done">Done</button>`
      : `<button class="btn sm" id="sel-start">${ic('check')}Select</button><button class="btn sm danger" id="del-all">${ic('trash')}Remove all</button>`;
    const on = (id, fn) => { const b = bar.querySelector(id); if (b) b.onclick = fn; };
    on('#sel-start', () => { st.selecting = true; st.sel.clear(); paintGrid(el); });
    on('#sel-done', () => { st.selecting = false; st.sel.clear(); paintGrid(el); });
    on('#sel-all', () => { items().forEach((x) => st.sel.add(x.id)); paintGrid(el); });
    on('#sel-del', () => removeIds([...st.sel], el));
    on('#del-all', async () => {
      const list = items();
      if (!list.length) return;
      if (await L.confirm(`Remove ${list.length} wallpaper${list.length > 1 ? 's' : ''}?`, `This removes ${st.filter === 'all' ? 'everything in your library' : 'everything in this filter'}. Downloaded files are deleted; your own original files are never touched.`, 'Remove all')) removeIds(list.map((x) => x.id), el, true);
    });
  }

  async function removeIds(ids, el, confirmed) {
    if (!ids.length) return;
    if (!confirmed && ids.length > 1 && !(await L.confirm(`Delete ${ids.length} wallpapers?`, 'They will be removed from your library and from any display using them.', 'Delete'))) return;
    const cards = ids.map((id) => el.querySelector(`.card[data-id="${id}"]`)).filter(Boolean);
    cards.forEach((c) => { c.style.transition = 'transform .35s, opacity .35s'; c.style.transform = 'scale(.85)'; c.style.opacity = '0'; });
    await new Promise((r) => setTimeout(r, 280));
    const n = await api('library:remove', ids);
    st.sel.clear(); st.selecting = false;
    L.toast(`Removed ${n} item${n === 1 ? '' : 's'}`);
  }

  function makeVideoThumbs(list) {
    for (const it of list) {
      if (it.type !== 'video' || it.thumbUrl || thumbJobs.has(it.id)) continue;
      thumbJobs.add(it.id);
      const v = document.createElement('video');
      v.muted = true; v.preload = 'auto'; v.src = it.fileUrl;
      v.addEventListener('loadeddata', () => { v.currentTime = Math.min(2, (v.duration || 4) / 3); }, { once: true });
      v.addEventListener('seeked', () => {
        const c = document.createElement('canvas'); const w = 720; c.width = w; c.height = Math.round(w * (v.videoHeight / v.videoWidth || 0.5625));
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        api('library:setThumb', it.id, c.toDataURL('image/jpeg', 0.84)).finally(() => v.removeAttribute('src'));
      }, { once: true });
      v.addEventListener('error', () => thumbJobs.delete(it.id), { once: true });
    }
  }

  L.view('library', {
    render(el, params) {
      if (params.filter) st.filter = params.filter;
      st.selecting = false; st.sel.clear();
      el.innerHTML = `<div class="page">
        <div class="page-head"><div><h1 class="page-title">Your <span class="grad-text">library</span></h1><p class="page-sub">Click a wallpaper to use it, click it again to unequip it. Using a new one swaps out the old one. Hover for a second wallpaper, favorites and more.</p></div>
          <div class="row"><button class="btn" id="lib-web">${ic('globe')}Add website</button><button class="btn" id="lib-imp">${ic('upload')}Import</button>${MAC ? '' : `<button class="btn" data-nav="engine">${ic('steam')}Wallpaper Engine</button>`}<button class="btn primary" data-nav="studio">${ic('brush')}Create</button></div></div>
        <div class="nu-wrap" id="lib-now"></div>
        <div class="row" style="margin-bottom:18px">
          <div class="chips" id="lib-f">${FILTERS.map(([k, n, i]) => `<button class="chip${st.filter === k ? ' on' : ''}" data-f="${k}">${ic(i)}${n}</button>`).join('')}</div>
          <span class="spacer"></span>
          <input class="input" id="lib-q" placeholder="Filter…" style="width:160px;height:32px" value="${esc(st.q)}">
          <select class="select" id="lib-sort" style="width:130px;height:32px"><option value="new">Newest</option><option value="old">Oldest</option><option value="name">Name</option></select>
        </div>
        <div class="row" style="margin-bottom:14px"><span class="muted small" id="lib-count"></span><span class="spacer"></span><div class="row" id="lib-selbar"></div></div>
        <div id="lib-empty"></div>
        <div class="grid" id="lib-grid"></div>
      </div>`;
      el.querySelector('#lib-sort').value = st.sort;
      el.querySelector('#lib-imp').onclick = async () => { const a = await api('library:import'); if (a.length) L.toast(`Added ${a.length} item${a.length > 1 ? 's' : ''}`); };
      el.querySelector('#lib-web').onclick = async () => {
        const u = await L.prompt('Add a website wallpaper', '', 'https://example.com');
        if (!u) return;
        try {
          const item = await api('interactive:create', { kind: 'url', url: u });
          await api('wallpaper:apply', item.id, L.selectedDisplay);
          L.toast(`“${item.title}” is now a live wallpaper — click Use it to scroll it`);
        } catch { L.toast('That address didn’t work. Try a full link, like https://example.com', 'err'); }
      };
      el.querySelector('#lib-f').onclick = (e) => { const b = e.target.closest('[data-f]'); if (!b) return; st.filter = b.dataset.f; $$('#lib-f .chip', el).forEach((c) => c.classList.toggle('on', c === b)); paintGrid(el); };
      el.querySelector('#lib-sort').onchange = (e) => { st.sort = e.target.value; paintGrid(el); };
      el.querySelector('#lib-q').oninput = (e) => { st.q = e.target.value; paintGrid(el); };
      const grid = el.querySelector('#lib-grid');
      grid.addEventListener('click', async (e) => {
        const c = e.target.closest('.card[data-id]'); if (!c) return;
        const id = c.dataset.id; const it = L.state.library.find((x) => x.id === id);
        if (st.selecting) { if (st.sel.has(id)) st.sel.delete(id); else st.sel.add(id); c.classList.toggle('selected', st.sel.has(id)); paintSelBar(el); return; }
        const a = e.target.closest('[data-a]'); const act = a ? a.dataset.a : (onDesktop(id) ? 'unequip' : 'apply');
        if (act === 'apply') await use(it);
        else if (act === 'unequip') await unequip(id);
        else if (act === 'second') await setSecond(it);
        else if (act === 'clear2') await clearSecond();
        else if (act === 'fav') { const on = await api('favorites:toggle', id); a.classList.toggle('on', on); }
        else if (act === 'remove') removeIds([id], el);
        else if (act === 'more') { c.classList.add('menu-open'); const r = a.getBoundingClientRect(); openMenu(it, r.left, r.bottom + 6, el); }
      });
      grid.addEventListener('contextmenu', (e) => { const c = e.target.closest('.card[data-id]'); if (!c) return; e.preventDefault(); const it = L.state.library.find((x) => x.id === c.dataset.id); openMenu(it, e.clientX, e.clientY, el); });
      bindNow(el);
      paintGrid(el);
    },
    onState() { const el = $('#view'); if (el.querySelector('#lib-grid')) paintGrid(el); }
  });

  // Publish a picture or video from your library so everyone can find it in Explore → Shared.
  async function publish(it) {
    if (!L.account || !L.account.enabled) return L.toast("Publishing needs Lucent's servers, which aren't reachable right now", 'err');
    if (!L.account.session) { L.toast('Log in to publish wallpapers'); return L.auth && L.auth.show('login'); }
    const m = L.modal(`<div class="modal-body pub"><h2>Publish to the community</h2><p class="muted">Everyone using Lucent will be able to find it in Explore and set it as their wallpaper. Only publish things you made or are allowed to share.</p>
      <div class="field"><label>Title</label><input class="input" id="pub-t" maxlength="80" value="${esc(it.title || '')}"></div>
      <div class="muted small" id="pub-s">${it.type === 'video' ? 'Live wallpapers are shared as MP4, up to 50 MB.' : 'Pictures are shared up to 4K.'}</div>
      <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn ghost" id="pub-x">Cancel</button><button class="btn primary" id="pub-go">${ic('upload')}Publish</button></div></div>`);
    const q = (s) => m.el.querySelector(s);
    q('#pub-x').onclick = () => m.close();
    q('#pub-go').onclick = async (e) => {
      const b = e.currentTarget; if (b.disabled) return; b.disabled = true;
      try {
        await L.community.publish({ ...it, title: q('#pub-t').value.trim() || it.title }, (t) => { q('#pub-s').textContent = t; });
        m.close(); L.toast('Published. It’s in Explore → Shared.');
      } catch (err) { q('#pub-s').textContent = err.message; b.disabled = false; }
    };
  }

  function openMenu(it, x, y, el) {
    const s = L.state;
    const on = onDesktop(it.id);
    const items = [
      on ? { label: 'Unequip', icon: 'x', run: () => unequip(it.id) } : { label: 'Use', icon: 'monitor', run: () => use(it) },
      ...(it.type === 'url' || it.type === 'web' ? [{ label: 'Use the website (click and scroll)', icon: 'cursor', run: async () => { if (!on) await api('wallpaper:apply', it.id, L.selectedDisplay); api('wallpaper:interact', true); } }] : []),
      ...s.displays.length > 1 ? [{ label: 'Use on all displays', icon: 'monitor', run: () => api('wallpaper:apply', it.id, 'all') }, ...s.displays.map((d) => ({ label: `Use on ${d.label}`, icon: 'monitor', run: () => api('wallpaper:apply', it.id, d.id) }))] : [],
      '-',
      ...(isSecond(it.id) ? [{ label: 'Stop using as 2nd wallpaper', icon: 'x', run: clearSecond }] : on ? [] : MODES.map(([k, n]) => ({ label: `Use as 2nd · ${n.toLowerCase()}`, icon: 'layers', run: () => setSecond(it, k) }))),
      '-',
      ...(it.type === 'image' ? [{ label: 'Edit in Studio', icon: 'brush', run: () => L.go('studio', { editItem: it.id }) }] : []),
      { label: 'Rename', icon: 'edit', run: async () => { const n = await L.prompt('Rename wallpaper', it.title); if (n) api('library:rename', it.id, n); } },
      ...(it.path ? [{ label: 'Show in Finder', icon: 'folder', run: () => api('library:reveal', it.id) }] : []),
      ...(it.sourceUrl ? [{ label: 'Open original page', icon: 'external', run: () => api('open:external', it.sourceUrl) }] : []),
      ...((it.type === 'image' || it.type === 'video') && it.path && it.source !== 'community' ? [{ label: 'Publish to the community…', icon: 'upload', run: () => publish(it) }] : []),
      ...(it.type === 'slideshow' ? [{ label: 'Change interval', icon: 'refresh', run: async () => { const v = await L.prompt('Seconds between photos', String(it.interval || 30)); if (v && +v >= 5) api('item:update', it.id, { interval: +v }); } }] : []),
      '-',
      { label: 'Remove from library', icon: 'trash', danger: true, run: () => removeIds([it.id], el) }
    ];
    L.menu(x, y, items);
  }
})();
