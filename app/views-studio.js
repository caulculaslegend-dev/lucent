/* Studio — a Canva-style editor for making or editing wallpapers from your own assets. */
(function () {
  'use strict';
  const { api, $, $$, esc } = L;
  const uid = () => Math.random().toString(36).slice(2, 10);

  const FONTS = [
    ['SF Pro', '-apple-system, "SF Pro Display", system-ui, sans-serif'],
    ['SF Rounded', 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif'],
    ['New York', '"New York", ui-serif, Georgia, serif'],
    ['SF Mono', 'ui-monospace, "SF Mono", Menlo, monospace'],
    ['Avenir Next', '"Avenir Next", Avenir, sans-serif'],
    ['Futura', 'Futura, "Trebuchet MS", sans-serif'],
    ['Helvetica Neue', '"Helvetica Neue", Helvetica, Arial, sans-serif'],
    ['Didot', 'Didot, "Bodoni 72", serif'],
    ['Georgia', 'Georgia, serif'],
    ['Courier', '"Courier New", Courier, monospace'],
    ['Marker Felt', '"Marker Felt", "Comic Sans MS", cursive'],
    ['Chalkboard', '"Chalkboard SE", "Comic Sans MS", cursive'],
    ['Copperplate', 'Copperplate, "Copperplate Gothic", serif'],
    ['Impact', 'Impact, "Arial Black", sans-serif'],
    ['Snell Roundhand', '"Snell Roundhand", "Apple Chancery", cursive'],
    ['Zapfino', 'Zapfino, cursive']
  ];
  const fontCss = (name) => (FONTS.find((f) => f[0] === name) || FONTS[0])[1].replace(/"/g, "'");
  const GRADS = [['#8b7bff', '#3ee0d0'], ['#ff6b9a', '#ffb36b'], ['#0f2027', '#2c5364'], ['#232526', '#414345'], ['#ee0979', '#ff6a00'], ['#00c6ff', '#0072ff'], ['#f7971e', '#ffd200'], ['#11998e', '#38ef7d'], ['#fc466b', '#3f5efb'], ['#000000', '#434343'], ['#c94b4b', '#4b134f'], ['#1a2a6c', '#fdbb2d'], ['#fdfbfb', '#ebedee'], ['#0b0b10', '#1d1240'], ['#ff9a9e', '#fecfef'], ['#4facfe', '#00f2fe']];
  const COLORS = ['#000000', '#ffffff', '#0b0c12', '#1d1240', '#8b7bff', '#3ee0d0', '#ff5c8a', '#ffb44d', '#4ade80', '#4d96ff', '#f43f5e', '#a3a3a3'];
  const EMOJI = '✨ 🌙 ⭐ 🌸 🔥 💜 🖤 🤍 💫 ☁️ 🌊 🍃 🌈 ⚡ 🎮 🎧 🎵 💿 📸 🕹️ 👾 🚀 🪐 🌌 🏔️ 🌅 🌃 🦋 🐱 🐺 🦊 🐉 💀 👻 🎀 🍓 🍒 🧃 ☕ 🍜 🌹 🌻 🌿 🍄 💎 👑 🗡️ 🛸 🧿 ❤️‍🔥 💯 ✌️ 🫶 🙏 😎 🥶 😈'.split(' ');
  const SIZES = [
    ['screen', 'My screen', null], ['4k', '4K', [3840, 2160]], ['1440', '1440p', [2560, 1440]], ['1080', '1080p', [1920, 1080]],
    ['ultra', 'Ultrawide', [3440, 1440]], ['mbp', 'MacBook Pro 14"', [3024, 1964]], ['phone', 'iPhone', [1179, 2556]], ['square', 'Square', [2048, 2048]]
  ];
  const BLENDS = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'difference', 'soft-light', 'hard-light'];
  const BLEND_CANVAS = { normal: 'source-over' };

  let P = null;          // project
  let el = null; let sel = null; let tab = 'text'; let zoom = 1; let fit = 1;
  let undo = []; let redo = []; let dirty = false;
  const imgCache = new Map();

  const screenSize = () => { const d = L.state.displays.find((x) => x.primary) || L.state.displays[0]; return d ? [Math.round(d.bounds.width * d.scale), Math.round(d.bounds.height * d.scale)] : [2880, 1800]; };

  // ---------------------------------------------------------------- project helpers
  function newProject(w, h, name = 'Untitled design') {
    return { id: null, name, w, h, bg: { type: 'color', color: '#111113', a: '#1d1d22', b: '#0b0b0d', angle: 135, src: '', blur: 0, bright: 100, sat: 100, hue: 0 }, els: [], assets: [] };
  }
  function snapshot() { undo.push(JSON.stringify(P)); if (undo.length > 80) undo.shift(); redo = []; dirty = true; }
  function find(id) { return P.els.find((e) => e.id === id); }
  function filterCss(f) { if (!f) return ''; return `blur(${f.blur || 0}px) brightness(${f.bright ?? 100}%) contrast(${f.contrast ?? 100}%) saturate(${f.sat ?? 100}%) hue-rotate(${f.hue || 0}deg) grayscale(${f.gray || 0}%) sepia(${f.sepia || 0}%)`; }
  function bgCss(bg) {
    if (bg.type === 'color') return `background:${bg.color}`;
    if (bg.type === 'gradient') return `background:linear-gradient(${bg.angle}deg, ${bg.a}, ${bg.b})`;
    return `background:#000 url('${bg.src}') center/cover`;
  }

  // ---------------------------------------------------------------- home
  function home() {
    const cur = L.currentItem();
    const [sw, sh] = screenSize();
    el.innerHTML = `<div class="page st-home">
      <div class="page-head"><div><h1 class="page-title">Studio</h1><p class="page-sub">Design your own wallpaper or edit one you have — layers of photos, text, shapes, stickers and filters, Canva-style. Export straight to your desktop.</p></div></div>
      <h3 class="sec" style="margin-top:6px">${ic('plus')} Create a design</h3>
      <div class="size-opts">${SIZES.map(([k, n, s]) => { const [w, h] = s || [sw, sh]; const r = w / h; const bw = r >= 1 ? 72 : 72 * r; const bh = r >= 1 ? 72 / r : 72; return `<button data-size="${k}"><div class="shape-prev"><i style="width:${bw}px;height:${Math.min(54, bh)}px"></i></div><b>${n}</b><span>${w} × ${h}</span></button>`; }).join('')}
        ${cur && cur.type === 'image' ? `<button data-edit="${cur.id}" style="background-image:linear-gradient(rgba(10,11,16,.55),rgba(10,11,16,.85)),url('${cur.thumbUrl}');background-size:cover"><div class="shape-prev">${ic('edit')}</div><b>Edit current wallpaper</b><span>${esc(cur.title.slice(0, 26))}</span></button>` : ''}
      </div>
      <h3 class="sec">${ic('folder')} Your designs</h3>
      ${L.state.projects.length ? `<div class="grid">${L.state.projects.map((p, i) => `<div class="card proj" style="--i:${i}" data-proj="${p.id}"><div class="thumb" style="${p.thumbUrl ? `background-image:url('${p.thumbUrl}')` : ''}"></div><div class="glare"></div><div class="shade"></div><div class="acts"><button data-a="del" title="Delete">${ic('trash')}</button></div><div class="info"><div class="ttl">${esc(p.name)}</div><div class="by">Edited ${new Date(p.updatedAt).toLocaleDateString()}</div></div></div>`).join('')}</div>` : '<div class="empty"><div class="big-ic">' + ic('brush') + '</div><b>No designs yet</b><span>Pick a size above to start. Tip: drop images onto the editor to add them.</span></div>'}
    </div>`;
    el.onclick = async (e) => {
      const s = e.target.closest('[data-size]');
      if (s) { const def = SIZES.find((x) => x[0] === s.dataset.size); const [w, h] = def[2] || screenSize(); return open(newProject(w, h)); }
      const ed = e.target.closest('[data-edit]'); if (ed) return editItem(ed.dataset.edit);
      const pr = e.target.closest('[data-proj]');
      if (pr) {
        if (e.target.closest('[data-a="del"]')) { if (await L.confirm('Delete design?', 'This can’t be undone.', 'Delete')) { await api('studio:deleteProject', pr.dataset.proj); home(); } return; }
        open(await api('studio:loadProject', pr.dataset.proj));
      }
    };
  }

  async function editItem(id) {
    const it = L.state.library.find((x) => x.id === id);
    if (!it) return home();
    const [w, h] = screenSize();
    const p = newProject(w, h, `${it.title} (edit)`);
    p.bg = { ...p.bg, type: 'image', src: await api('studio:imageData', it.fileUrl) };
    open(p);
  }

  // ---------------------------------------------------------------- editor shell
  function open(project) {
    P = project; sel = null; undo = []; redo = []; dirty = false; zoom = 1;
    el.onclick = null;
    el.innerHTML = `<div class="st-wrap">
      <div class="st-rail">${[['uploads', 'upload', 'Uploads'], ['library', 'library', 'Library'], ['text', 'type', 'Text'], ['shapes', 'shapes', 'Shapes'], ['stickers', 'smile', 'Stickers'], ['bg', 'palette', 'Background']].map(([k, i, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${ic(i)}${n}</button>`).join('')}</div>
      <div class="st-panel" id="st-panel"></div>
      <div class="st-center">
        <div class="st-top">
          <button class="btn sm icon ghost" id="st-home" title="Back to designs">${ic('left')}</button>
          <input class="name" id="st-name" value="${esc(P.name)}" title="${P.w} × ${P.h}">
          <button class="btn sm icon ghost" id="st-undo" title="Undo (${L.SC.undo})">${ic('undo')}</button>
          <button class="btn sm icon ghost" id="st-redo" title="Redo (${L.SC.redo})">${ic('redo')}</button>
          <span class="spacer"></span>
          <button class="btn sm icon ghost" id="st-zo">${ic('down')}</button><span class="muted small" id="st-zl" style="width:42px;text-align:center"></span><button class="btn sm icon ghost" id="st-zi">${ic('up')}</button>
          <button class="btn sm icon" id="st-save" title="Save design (${L.SC.save})">${ic('check')}</button>
          <button class="btn sm icon" id="st-png" title="Add to library">${ic('download')}</button>
          <button class="btn sm primary" id="st-apply" title="Export and set as your wallpaper">${ic('monitor')}Apply</button>
        </div>
        <div class="st-canvas-area" id="st-area"><div class="st-canvas" id="st-canvas"></div></div>
      </div>
      <div class="st-insp" id="st-insp"></div>
    </div>`;
    const q = (s) => el.querySelector(s);
    q('.st-rail').onclick = (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; $$('.st-rail button', el).forEach((x) => x.classList.toggle('on', x === b)); panel(); };
    q('#st-home').onclick = async () => { if (dirty && !(await L.confirm('Leave without saving?', 'Your latest changes to this design will be lost.', 'Leave'))) return; P = null; home(); };
    q('#st-name').oninput = (e) => { P.name = e.target.value; dirty = true; };
    q('#st-undo').onclick = doUndo; q('#st-redo').onclick = doRedo;
    q('#st-zi').onclick = () => { zoom = Math.min(3, zoom * 1.2); layout(); };
    q('#st-zo').onclick = () => { zoom = Math.max(0.2, zoom / 1.2); layout(); };
    q('#st-save').onclick = saveProject;
    q('#st-png').onclick = () => exportImage(false);
    q('#st-apply').onclick = () => exportImage(true);
    q('#st-area').addEventListener('pointerdown', (e) => { if (e.target.id === 'st-area' || e.target.id === 'st-canvas') { select(null); } });
    new ResizeObserver(() => layout()).observe(q('#st-area'));
    panel(); draw(); inspector();
  }

  function layout() {
    const area = el.querySelector('#st-area'); const cv = el.querySelector('#st-canvas');
    if (!area || !cv) return;
    fit = Math.min((area.clientWidth - 80) / P.w, (area.clientHeight - 80) / P.h);
    const k = fit * zoom;
    cv.style.width = `${P.w}px`; cv.style.height = `${P.h}px`;
    cv.style.transform = `scale(${k})`;
    cv.style.margin = `${(P.h * k - P.h) / 2}px ${(P.w * k - P.w) / 2}px`;
    el.querySelector('#st-zl').textContent = `${Math.round(zoom * 100)}%`;
    drawSel();
  }

  // ---------------------------------------------------------------- render elements
  function elHTML(e) {
    const base = `left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;transform:rotate(${e.rot || 0}deg);opacity:${e.opacity ?? 1};mix-blend-mode:${e.blend || 'normal'};${e.hidden ? 'display:none;' : ''}`;
    if (e.type === 'image') return `<div class="st-el${e.locked ? ' locked' : ''}" data-id="${e.id}" style="${base}"><img src="${esc(e.src)}" style="border-radius:${e.radius || 0}px;filter:${filterCss(e.f)};object-fit:cover;${e.flip ? 'transform:scaleX(-1);' : ''}${e.shadow ? `box-shadow:0 ${e.h * 0.04}px ${e.h * 0.12}px rgba(0,0,0,.5);` : ''}"></div>`;
    if (e.type === 'text') {
      const fill = e.grad ? `background:linear-gradient(90deg, ${e.color}, ${e.color2 || '#3ee0d0'});-webkit-background-clip:text;background-clip:text;color:transparent;` : `color:${e.color};`;
      const glow = e.glow ? `text-shadow:0 0 ${e.size * 0.25}px ${e.glowColor || e.color}, 0 0 ${e.size * 0.6}px ${e.glowColor || e.color};` : (e.shadow ? `text-shadow:0 ${e.size * 0.06}px ${e.size * 0.2}px rgba(0,0,0,.5);` : '');
      const stroke = e.strokeW ? `-webkit-text-stroke:${e.strokeW}px ${e.strokeColor};` : '';
      return `<div class="st-el${e.locked ? ' locked' : ''}" data-id="${e.id}" style="${base}"><div class="txt" style="font-family:${fontCss(e.font)};font-size:${e.size}px;font-weight:${e.weight};font-style:${e.italic ? 'italic' : 'normal'};text-align:${e.align};letter-spacing:${e.ls || 0}px;line-height:${e.lh || 1.12};${fill}${glow}${stroke}">${esc(e.text)}</div></div>`;
    }
    if (e.type === 'emoji') return `<div class="st-el${e.locked ? ' locked' : ''}" data-id="${e.id}" style="${base}"><div class="txt" style="font-size:${e.h * 0.86}px;line-height:${e.h}px;text-align:center">${e.text}</div></div>`;
    if (e.type === 'shape') return `<div class="st-el${e.locked ? ' locked' : ''}" data-id="${e.id}" style="${base}">${shapeSVG(e)}</div>`;
    return '';
  }

  function shapePath(e, w, h) {
    const s = e.strokeW || 0; const i = s / 2;
    switch (e.shape) {
      case 'circle': return `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2 - i}" ry="${h / 2 - i}"/>`;
      case 'triangle': return `<polygon points="${w / 2},${i} ${w - i},${h - i} ${i},${h - i}"/>`;
      case 'star': { const pts = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.42 : 1; const a = -Math.PI / 2 + (k * Math.PI) / 5; pts.push(`${w / 2 + Math.cos(a) * (w / 2 - i) * r},${h / 2 + Math.sin(a) * (h / 2 - i) * r}`); } return `<polygon points="${pts.join(' ')}"/>`; }
      case 'line': return `<line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke-width="${Math.max(2, h)}"/>`;
      case 'heart': return `<path d="M${w / 2} ${h * 0.92} C ${w * -0.1} ${h * 0.5}, ${w * 0.1} ${h * -0.05}, ${w / 2} ${h * 0.25} C ${w * 0.9} ${h * -0.05}, ${w * 1.1} ${h * 0.5}, ${w / 2} ${h * 0.92} Z"/>`;
      default: return `<rect x="${i}" y="${i}" width="${w - s}" height="${h - s}" rx="${e.radius || 0}"/>`;
    }
  }
  function shapeSVG(e) {
    const gid = `g${e.id}`;
    const fill = e.shape === 'line' ? 'none' : e.grad ? `url(#${gid})` : e.fill;
    const stroke = e.shape === 'line' ? e.fill : e.strokeW ? e.stroke : 'none';
    return `<svg class="shape" viewBox="0 0 ${e.w} ${e.h}" preserveAspectRatio="none" style="overflow:visible"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${e.fill}"/><stop offset="1" stop-color="${e.fill2 || '#3ee0d0'}"/></linearGradient></defs><g fill="${fill}" stroke="${stroke}" stroke-width="${e.strokeW || 0}">${shapePath(e, e.w, e.h)}</g></svg>`;
  }

  function draw() {
    const cv = el.querySelector('#st-canvas'); if (!cv) return;
    cv.setAttribute('style', cv.getAttribute('style') || '');
    const bg = P.bg;
    cv.innerHTML = `<div style="position:absolute;inset:0;${bgCss(bg)};filter:${bg.type === 'image' ? filterCss({ blur: bg.blur, bright: bg.bright, sat: bg.sat, hue: bg.hue }) : 'none'};${bg.blur ? 'transform:scale(1.04)' : ''}"></div>${P.els.map(elHTML).join('')}<div class="st-sel" id="st-sel" style="display:none"><span class="h tl" data-h="tl"></span><span class="h tr" data-h="tr"></span><span class="h bl" data-h="bl"></span><span class="h br" data-h="br"></span><span class="rot" data-h="rot">${ic('refresh')}</span></div>`;
    bindCanvas(cv);
    layout();
  }

  function drawSel() {
    const box = el.querySelector('#st-sel'); if (!box) return;
    const e = sel && find(sel);
    if (!e || e.hidden) { box.style.display = 'none'; return; }
    const k = fit * zoom;
    box.style.display = '';
    Object.assign(box.style, { left: `${e.x}px`, top: `${e.y}px`, width: `${e.w}px`, height: `${e.h}px`, transform: `rotate(${e.rot || 0}deg)`, borderWidth: `${1.5 / k}px` });
    box.querySelectorAll('.h').forEach((h) => { h.style.transform = `scale(${1 / k})`; });
    const r = box.querySelector('.rot'); r.style.transform = `scale(${1 / k})`; r.style.top = `${-34 / k}px`;
    box.querySelectorAll('.h,.rot').forEach((h) => { h.style.display = e.locked ? 'none' : ''; });
  }

  function select(id) { sel = id; drawSel(); inspector(); }

  // ---------------------------------------------------------------- canvas interactions
  function bindCanvas(cv) {
    let drag = null;
    cv.onpointerdown = (ev) => {
      const h = ev.target.closest('[data-h]');
      const node = ev.target.closest('.st-el');
      if (ev.target.closest('[contenteditable="true"]')) return;
      if (!h && !node) return;
      const e = h ? find(sel) : find(node.dataset.id);
      if (!e) return;
      if (!h) select(e.id);
      if (e.locked) return;
      ev.preventDefault(); ev.stopPropagation();
      cv.setPointerCapture(ev.pointerId);
      const k = fit * zoom;
      const r = cv.getBoundingClientRect();
      drag = { e, mode: h ? h.dataset.h : 'move', sx: ev.clientX, sy: ev.clientY, o: { ...e }, k, r, moved: false, cx: r.left + (e.x + e.w / 2) * k, cy: r.top + (e.y + e.h / 2) * k };
    };
    cv.onpointermove = (ev) => {
      if (!drag) return;
      const { e, o, k } = drag;
      const dx = (ev.clientX - drag.sx) / k; const dy = (ev.clientY - drag.sy) / k;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 2) return;
      if (!drag.moved) { drag.moved = true; snapshot(); }
      const node = cv.querySelector(`.st-el[data-id="${e.id}"]`);
      let guides = [];
      if (drag.mode === 'move') {
        e.x = o.x + dx; e.y = o.y + dy;
        const snaps = [[P.w / 2, e.x + e.w / 2, 'x', (v) => { e.x = v - e.w / 2; }], [0, e.x, 'x', (v) => { e.x = v; }], [P.w, e.x + e.w, 'x', (v) => { e.x = v - e.w; }], [P.h / 2, e.y + e.h / 2, 'y', (v) => { e.y = v - e.h / 2; }], [0, e.y, 'y', (v) => { e.y = v; }], [P.h, e.y + e.h, 'y', (v) => { e.y = v - e.h; }]];
        const tol = 8 / k;
        for (const [target, cur, axis, set] of snaps) if (Math.abs(target - cur) < tol) { set(target); guides.push([axis, target]); }
      } else if (drag.mode === 'rot') {
        const a = Math.atan2(ev.clientY - drag.cy, ev.clientX - drag.cx) * 180 / Math.PI + 90;
        e.rot = ev.shiftKey ? Math.round(a / 15) * 15 : a;
      } else {
        const keep = ['image', 'emoji'].includes(e.type) !== ev.shiftKey;
        const sxs = drag.mode.includes('r') ? 1 : -1; const sys = drag.mode.includes('b') ? 1 : -1;
        let nw = Math.max(20, o.w + dx * sxs); let nh = Math.max(20, o.h + dy * sys);
        if (keep) { const ratio = o.w / o.h; if (nw / nh > ratio) nh = nw / ratio; else nw = nh * ratio; }
        e.w = nw; e.h = nh;
        e.x = sxs > 0 ? o.x : o.x + o.w - nw; e.y = sys > 0 ? o.y : o.y + o.h - nh;
        if (e.type === 'text' && !ev.altKey) e.size = Math.max(6, o.size * (nh / o.h));
        if (e.type === 'shape' || e.type === 'emoji' || e.type === 'text') { node.outerHTML = elHTML(e); }
      }
      const n2 = cv.querySelector(`.st-el[data-id="${e.id}"]`);
      Object.assign(n2.style, { left: `${e.x}px`, top: `${e.y}px`, width: `${e.w}px`, height: `${e.h}px`, transform: `rotate(${e.rot || 0}deg)` });
      cv.querySelectorAll('.st-guide').forEach((g) => g.remove());
      for (const [axis, v] of guides) cv.insertAdjacentHTML('beforeend', axis === 'x' ? `<div class="st-guide" style="left:${v}px;top:0;bottom:0;width:${1.5 / k}px"></div>` : `<div class="st-guide" style="top:${v}px;left:0;right:0;height:${1.5 / k}px"></div>`);
      drawSel();
    };
    cv.onpointerup = () => { if (drag && drag.moved) inspector(); drag = null; cv.querySelectorAll('.st-guide').forEach((g) => g.remove()); };
    cv.ondblclick = (ev) => {
      const node = ev.target.closest('.st-el'); if (!node) return;
      const e = find(node.dataset.id); if (!e || e.type !== 'text' || e.locked) return;
      const t = node.querySelector('.txt');
      t.contentEditable = 'true'; t.focus();
      document.getSelection().selectAllChildren(t);
      const before = JSON.stringify(P);
      t.onblur = () => { t.contentEditable = 'false'; if (t.innerText !== e.text) { undo.push(before); e.text = t.innerText; dirty = true; inspector(); } };
    };
  }

  // ---------------------------------------------------------------- add elements
  function addEl(e) {
    snapshot();
    const el2 = { id: uid(), x: 0, y: 0, rot: 0, opacity: 1, blend: 'normal', ...e };
    if (e.x == null) { el2.x = (P.w - el2.w) / 2; el2.y = (P.h - el2.h) / 2; }
    P.els.push(el2);
    draw(); select(el2.id);
  }

  async function addImage(src, name = 'Image') {
    const data = src.startsWith('file:') ? await api('studio:imageData', src) : src;
    const img = await loadImg(data);
    const max = Math.min(P.w, P.h) * 0.6;
    const r = img.naturalWidth / img.naturalHeight;
    const w = r >= 1 ? max : max * r; const h = r >= 1 ? max / r : max;
    addEl({ type: 'image', name, src: data, w, h, radius: 0, f: { blur: 0, bright: 100, contrast: 100, sat: 100, hue: 0, gray: 0, sepia: 0 }, shadow: false });
  }

  function loadImg(src) {
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    imgCache.set(src, p);
    return p;
  }

  const TEXT_PRESETS = [
    { label: 'Add a heading', css: 'font-size:22px;font-weight:800', el: { text: 'Heading', size: 220, weight: 800, font: 'SF Pro' } },
    { label: 'Add a subheading', css: 'font-size:16px;font-weight:600', el: { text: 'Subheading', size: 110, weight: 600, font: 'SF Pro' } },
    { label: 'Add body text', css: 'font-size:13px', el: { text: 'Your text here', size: 64, weight: 400, font: 'SF Pro' } },
    { label: 'Neon glow', css: 'font-size:18px;font-weight:800;color:#ff5cf0;text-shadow:0 0 10px #ff5cf0', el: { text: 'NEON', size: 240, weight: 800, font: 'Futura', color: '#ffd0fb', glow: true, glowColor: '#ff3df0' } },
    { label: 'Gradient title', css: 'font-size:18px;font-weight:900;background:linear-gradient(90deg,#8b7bff,#3ee0d0);-webkit-background-clip:text;color:transparent', el: { text: 'Gradient', size: 240, weight: 900, font: 'SF Pro', grad: true, color: '#8b7bff', color2: '#3ee0d0' } },
    { label: 'Outline', css: 'font-size:18px;font-weight:900;color:transparent;-webkit-text-stroke:1px #fff', el: { text: 'OUTLINE', size: 240, weight: 900, font: 'Impact', color: 'rgba(0,0,0,0)', strokeW: 4, strokeColor: '#ffffff' } },
    { label: 'Elegant serif', css: 'font-size:20px;font-family:Didot,serif;font-style:italic', el: { text: 'Elegant', size: 200, weight: 400, font: 'Didot', italic: true } },
    { label: 'Handwritten', css: 'font-size:20px;font-family:"Snell Roundhand",cursive', el: { text: 'with love', size: 180, weight: 400, font: 'Snell Roundhand' } }
  ];

  function addText(preset) {
    const t = { color: '#ffffff', align: 'center', ls: 0, lh: 1.1, italic: false, strokeW: 0, strokeColor: '#000000', shadow: true, ...preset };
    const scale = Math.min(P.w, P.h) / 1800;
    t.size = Math.round(t.size * scale * 1.4);
    const w = Math.min(P.w * 0.8, Math.max(t.size * t.text.length * 0.62, t.size * 2));
    addEl({ type: 'text', name: t.text, w, h: t.size * 1.3, ...t });
  }

  // ---------------------------------------------------------------- left panel
  function panel() {
    const box = el.querySelector('#st-panel');
    const imgs = L.state.library.filter((x) => x.type === 'image');
    const html = {
      uploads: `<h5>Uploads</h5><button class="btn primary" id="up" style="width:100%;margin-bottom:12px">${ic('upload')}Upload images</button><p class="muted small" style="margin-top:0">Or drop images onto the editor. PNGs with transparency work great as stickers.</p><div class="st-assets">${(P.assets || []).map((a, i) => `<div class="a" data-asset="${i}" style="background-image:url('${a}')"></div>`).join('')}</div>`,
      library: `<h5>From your library</h5><p class="muted small" style="margin-top:0">Click to add as a layer · Shift-click to set as background.</p><div class="st-assets">${imgs.map((x) => `<div class="a" data-lib="${x.id}" title="${esc(x.title)}" style="background-image:url('${x.thumbUrl}')"></div>`).join('') || '<span class="muted small">No images yet. Save some from Discover.</span>'}</div>`,
      text: `<h5>Text</h5><div class="st-text-presets">${TEXT_PRESETS.map((t, i) => `<button data-tp="${i}"><span style="${t.css}">${t.label}</span></button>`).join('')}</div><p class="muted small">Double-click text on the canvas to edit it.</p>`,
      shapes: `<h5>Shapes</h5><div class="st-shapes">${[['rect', 'width:26px;height:20px'], ['rounded', 'width:26px;height:20px;border-radius:6px'], ['circle', 'width:24px;height:24px;border-radius:50%'], ['triangle', 'width:0;height:0;background:none;border-left:13px solid transparent;border-right:13px solid transparent;border-bottom:22px solid #fff'], ['star', 'width:24px;height:24px;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)'], ['heart', 'width:24px;height:22px;clip-path:path("M12 21C-2 12 2 1 12 6C22 1 26 12 12 21Z")'], ['line', 'width:28px;height:3px']].map(([k, css]) => `<button data-shape="${k}" title="${k}"><i style="${css}"></i></button>`).join('')}</div>`,
      stickers: `<h5>Stickers</h5><div class="st-emoji">${EMOJI.map((e) => `<button data-emoji="${e}">${e}</button>`).join('')}</div>`,
      bg: `<h5>Background</h5>
        <div class="field"><label>Solid</label><div class="swatches">${COLORS.map((c) => `<span class="swatch" data-bgc="${c}" style="background:${c}"></span>`).join('')}<input type="color" id="bgc" value="${P.bg.color}" style="width:28px;height:28px;border:0;padding:0;background:none"></div></div>
        <div class="field"><label>Gradients</label><div class="st-grads">${GRADS.map(([a, b]) => `<button data-g="${a},${b}" style="background:linear-gradient(135deg,${a},${b})"></button>`).join('')}</div></div>
        <div class="two"><div class="field"><label>From</label><div class="color"><input type="color" id="ga" value="${P.bg.a}"></div></div><div class="field"><label>To</label><div class="color"><input type="color" id="gb" value="${P.bg.b}"></div></div></div>
        <div class="field"><label>Angle</label>${L.rangeHTML('gang', P.bg.angle, 0, 360, 5, (v) => v + '°')}</div>
        <button class="btn sm" id="bgimg" style="width:100%">${ic('image')}Image background…</button>
        ${P.bg.type === 'image' ? `<div style="margin-top:14px"><div class="field"><label>Background blur</label>${L.rangeHTML('bblur', P.bg.blur, 0, 40, 1, (v) => v + 'px')}</div><div class="field"><label>Brightness</label>${L.rangeHTML('bbr', P.bg.bright, 20, 180, 1, (v) => v + '%')}</div><div class="field"><label>Saturation</label>${L.rangeHTML('bsat', P.bg.sat, 0, 250, 1, (v) => v + '%')}</div><div class="field"><label>Hue</label>${L.rangeHTML('bhue', P.bg.hue, -180, 180, 1, (v) => v + '°')}</div></div>` : ''}`
    };
    box.innerHTML = html[tab];
    box.onclick = async (ev) => {
      const t = ev.target;
      if (t.closest('#up')) { const files = await api('studio:pickImages'); for (const f of files) { const d = await api('studio:imageData', f); P.assets = [...(P.assets || []), d]; await addImage(d, 'Upload'); } panel(); }
      const a = t.closest('[data-asset]'); if (a) addImage(P.assets[+a.dataset.asset], 'Upload');
      const lb = t.closest('[data-lib]');
      if (lb) { const it = L.state.library.find((x) => x.id === lb.dataset.lib); if (ev.shiftKey) { snapshot(); P.bg = { ...P.bg, type: 'image', src: await api('studio:imageData', it.fileUrl) }; draw(); panel(); } else addImage(it.fileUrl, it.title); }
      const tp = t.closest('[data-tp]'); if (tp) addText(JSON.parse(JSON.stringify(TEXT_PRESETS[+tp.dataset.tp].el)));
      const sh = t.closest('[data-shape]');
      if (sh) { const k = sh.dataset.shape; const s = Math.min(P.w, P.h) * 0.3; addEl({ type: 'shape', name: k, shape: k === 'rounded' ? 'rect' : k, radius: k === 'rounded' ? s * 0.15 : 0, w: k === 'line' ? s * 1.6 : s, h: k === 'line' ? Math.max(6, s * 0.03) : s, fill: L.state.settings.accent, fill2: L.state.settings.accent2, grad: false, stroke: '#ffffff', strokeW: 0 }); }
      const em = t.closest('[data-emoji]'); if (em) { const s = Math.min(P.w, P.h) * 0.18; addEl({ type: 'emoji', name: em.dataset.emoji, text: em.dataset.emoji, w: s, h: s }); }
      const bc = t.closest('[data-bgc]'); if (bc) { snapshot(); P.bg = { ...P.bg, type: 'color', color: bc.dataset.bgc }; draw(); }
      const g = t.closest('[data-g]'); if (g) { snapshot(); const [ga, gb] = g.dataset.g.split(','); P.bg = { ...P.bg, type: 'gradient', a: ga, b: gb }; draw(); panel(); }
      if (t.closest('#bgimg')) { const files = await api('studio:pickImages'); if (files[0]) { snapshot(); P.bg = { ...P.bg, type: 'image', src: await api('studio:imageData', files[0]) }; draw(); panel(); } }
    };
    const on = (id, fn) => { const x = box.querySelector(id); if (x) x.oninput = fn; };
    on('#bgc', (e) => { P.bg = { ...P.bg, type: 'color', color: e.target.value }; draw(); dirty = true; });
    on('#ga', (e) => { P.bg = { ...P.bg, type: 'gradient', a: e.target.value }; draw(); dirty = true; });
    on('#gb', (e) => { P.bg = { ...P.bg, type: 'gradient', b: e.target.value }; draw(); dirty = true; });
    L.bindRange(box, 'gang', (v) => v + '°', (v) => { P.bg = { ...P.bg, type: P.bg.type === 'image' ? 'image' : 'gradient', angle: v }; draw(); dirty = true; });
    L.bindRange(box, 'bblur', (v) => v + 'px', (v) => { P.bg.blur = v; draw(); dirty = true; });
    L.bindRange(box, 'bbr', (v) => v + '%', (v) => { P.bg.bright = v; draw(); dirty = true; });
    L.bindRange(box, 'bsat', (v) => v + '%', (v) => { P.bg.sat = v; draw(); dirty = true; });
    L.bindRange(box, 'bhue', (v) => v + '°', (v) => { P.bg.hue = v; draw(); dirty = true; });
  }

  // ---------------------------------------------------------------- inspector
  function inspector() {
    const box = el.querySelector('#st-insp'); if (!box) return;
    const e = sel && find(sel);
    const layers = `<div class="panel" style="padding:14px"><h4>${ic('layers')} Layers</h4><div class="st-layers">${P.els.slice().reverse().map((x) => `<div class="ly${x.id === sel ? ' on' : ''}" data-ly="${x.id}"><span>${x.type === 'emoji' ? x.text : x.type === 'text' ? '🔤' : x.type === 'shape' ? '◆' : '🖼️'} ${esc((x.type === 'text' ? x.text : x.name || x.type).slice(0, 22))}</span><button data-lyh="${x.id}" title="Hide">${ic(x.hidden ? 'eyeOff' : 'eye')}</button><button data-lyl="${x.id}" title="Lock">${ic(x.locked ? 'lock' : 'unlock')}</button></div>`).join('') || '<span class="muted small">Add text, shapes, stickers or images from the left.</span>'}</div></div>`;
    if (!e) {
      box.innerHTML = `<div class="panel" style="padding:14px"><h4>${ic('crop')} Canvas</h4><div class="muted small">${P.w} × ${P.h}px · ${P.els.length} layer${P.els.length === 1 ? '' : 's'}</div><p class="muted small">Shortcuts: <kbd class="k">${L.SC.del}</kbd> delete · <kbd class="k">${L.SC.dup}</kbd> duplicate · arrows nudge · <kbd class="k">${L.SC.undo}</kbd> undo · hold <kbd class="k">Shift</kbd> to resize freely</p></div>${layers}`;
      bindLayers(box); return;
    }
    const num = (id, v, label) => `<div class="field" style="margin:0"><label>${label}</label><input class="input" type="number" id="${id}" value="${Math.round(v)}" style="height:32px"></div>`;
    let type = '';
    if (e.type === 'text') {
      type = `<div class="panel" style="padding:14px"><h4>${ic('type')} Text</h4>
        <div class="field"><textarea class="input" id="t-text" rows="2">${esc(e.text)}</textarea></div>
        <div class="field"><label>Font</label><select class="select" id="t-font">${FONTS.map(([n, css]) => `<option value="${n}" ${e.font === n ? 'selected' : ''} style="font-family:${css.replace(/"/g, "'")}">${n}</option>`).join('')}</select></div>
        <div class="two"><div class="field"><label>Size</label><input class="input" type="number" id="t-size" value="${Math.round(e.size)}"></div><div class="field"><label>Weight</label><select class="select" id="t-weight">${[200, 300, 400, 500, 600, 700, 800, 900].map((w) => `<option ${+e.weight === w ? 'selected' : ''}>${w}</option>`).join('')}</select></div></div>
        <div class="row" style="margin-bottom:12px"><div class="seg" id="t-align">${['left', 'center', 'right'].map((a) => `<button data-v="${a}" class="${e.align === a ? 'on' : ''}">${a}</button>`).join('')}</div><button class="btn sm ${e.italic ? 'primary' : ''}" id="t-it"><i>I</i></button></div>
        <div class="two"><div class="field"><label>Color</label><div class="color"><input type="color" id="t-col" value="${/^#/.test(e.color) ? e.color : '#ffffff'}"></div></div><div class="field"><label>Gradient to</label><div class="color"><input type="color" id="t-col2" value="${e.color2 || '#3ee0d0'}">${L.switchHTML('t-grad', e.grad)}</div></div></div>
        <div class="field"><label>Letter spacing</label>${L.rangeHTML('t-ls', e.ls || 0, -20, 80, 1, (v) => v + 'px')}</div>
        <div class="field"><label>Line height</label>${L.rangeHTML('t-lh', e.lh || 1.1, 0.7, 2, 0.05, (v) => v.toFixed(2))}</div>
        <div class="set-row"><div class="txt"><b>Glow</b></div><input type="color" id="t-gc" value="${e.glowColor || e.color || '#ffffff'}" style="width:28px;height:28px;border:0;padding:0;background:none">${L.switchHTML('t-glow', e.glow)}</div>
        <div class="set-row"><div class="txt"><b>Shadow</b></div>${L.switchHTML('t-sh', e.shadow)}</div>
        <div class="field" style="margin-top:10px"><label>Outline</label><div class="row"><input type="color" id="t-sc" value="${e.strokeColor || '#000000'}" style="width:28px;height:28px;border:0;padding:0;background:none"><div style="flex:1">${L.rangeHTML('t-sw', e.strokeW || 0, 0, 20, 0.5, (v) => v + 'px')}</div></div></div></div>`;
    } else if (e.type === 'image') {
      const f = e.f;
      type = `<div class="panel" style="padding:14px"><h4>${ic('sliders')} Adjust</h4>
        ${[['blur', 'Blur', 0, 40, 'px'], ['bright', 'Brightness', 0, 200, '%'], ['contrast', 'Contrast', 0, 200, '%'], ['sat', 'Saturation', 0, 300, '%'], ['hue', 'Hue', -180, 180, '°'], ['gray', 'Grayscale', 0, 100, '%'], ['sepia', 'Sepia', 0, 100, '%']].map(([k, n, a, b, u]) => `<div class="field"><label>${n}</label>${L.rangeHTML('f-' + k, f[k] ?? (k === 'bright' || k === 'contrast' || k === 'sat' ? 100 : 0), a, b, 1, (v) => v + u)}</div>`).join('')}
        <div class="field"><label>Corner radius</label>${L.rangeHTML('i-rad', e.radius || 0, 0, Math.round(Math.min(e.w, e.h) / 2), 1, (v) => v + 'px')}</div>
        <div class="set-row"><div class="txt"><b>Drop shadow</b></div>${L.switchHTML('i-sh', e.shadow)}</div>
        <div class="row" style="margin-top:10px"><button class="btn sm" id="i-flip">${ic('refresh')}Flip</button><button class="btn sm" id="i-asbg">${ic('image')}Set as background</button><button class="btn sm" id="i-reset">Reset</button></div></div>`;
    } else if (e.type === 'shape') {
      type = `<div class="panel" style="padding:14px"><h4>${ic('shapes')} Shape</h4><div class="two"><div class="field"><label>Fill</label><div class="color"><input type="color" id="s-fill" value="${e.fill}"></div></div><div class="field"><label>Gradient to</label><div class="color"><input type="color" id="s-fill2" value="${e.fill2 || '#3ee0d0'}">${L.switchHTML('s-grad', e.grad)}</div></div></div>
        ${e.shape === 'rect' ? `<div class="field"><label>Corner radius</label>${L.rangeHTML('s-rad', e.radius || 0, 0, Math.round(Math.min(e.w, e.h) / 2), 1, (v) => v + 'px')}</div>` : ''}
        ${e.shape !== 'line' ? `<div class="field"><label>Border</label><div class="row"><input type="color" id="s-st" value="${e.stroke}" style="width:28px;height:28px;border:0;padding:0;background:none"><div style="flex:1">${L.rangeHTML('s-sw', e.strokeW || 0, 0, 40, 1, (v) => v + 'px')}</div></div></div>` : ''}</div>`;
    }
    box.innerHTML = `<div class="panel" style="padding:14px">
      <div class="row" style="margin-bottom:12px"><b style="flex:1">${e.type === 'emoji' ? 'Sticker' : e.type[0].toUpperCase() + e.type.slice(1)}</b><button class="btn sm icon ghost" id="e-dup" title="Duplicate (${L.SC.dup})">${ic('duplicate')}</button><button class="btn sm icon ghost" id="e-up" title="Bring forward">${ic('up')}</button><button class="btn sm icon ghost" id="e-down" title="Send backward">${ic('down')}</button><button class="btn sm icon ghost" id="e-del" title="Delete">${ic('trash')}</button></div>
      <div class="two" style="gap:8px;margin-bottom:8px">${num('e-x', e.x, 'X')}${num('e-y', e.y, 'Y')}${num('e-w', e.w, 'Width')}${num('e-h', e.h, 'Height')}</div>
      <div class="field"><label>Rotation</label>${L.rangeHTML('e-rot', Math.round(e.rot || 0), -180, 180, 1, (v) => v + '°')}</div>
      <div class="field"><label>Opacity</label>${L.rangeHTML('e-op', e.opacity ?? 1, 0, 1, 0.01, (v) => Math.round(v * 100) + '%')}</div>
      <div class="field" style="margin:0"><label>Blend mode</label><select class="select" id="e-blend">${BLENDS.map((b) => `<option ${e.blend === b ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
      <div class="row" style="margin-top:12px"><button class="btn sm" id="e-cx">Center</button><button class="btn sm" id="e-fill">Fill canvas</button></div>
    </div>${type}${layers}`;

    const q = (s) => box.querySelector(s);
    let pending = false;
    const live = (fn) => { if (!pending) { snapshot(); pending = true; setTimeout(() => { pending = false; }, 600); } fn(); const node = el.querySelector(`.st-el[data-id="${e.id}"]`); if (node) node.outerHTML = elHTML(e); drawSel(); };
    const onIn = (id, fn) => { const x = q(id); if (x) x.oninput = (ev) => live(() => fn(ev.target)); };
    const onCh = (id, fn) => { const x = q(id); if (x) x.onchange = (ev) => live(() => fn(ev.target)); };
    onIn('#e-x', (t) => { e.x = +t.value; }); onIn('#e-y', (t) => { e.y = +t.value; });
    onIn('#e-w', (t) => { e.w = Math.max(10, +t.value); }); onIn('#e-h', (t) => { e.h = Math.max(10, +t.value); });
    L.bindRange(box, 'e-rot', (v) => v + '°', (v) => live(() => { e.rot = v; }));
    L.bindRange(box, 'e-op', (v) => Math.round(v * 100) + '%', (v) => live(() => { e.opacity = v; }));
    onCh('#e-blend', (t) => { e.blend = t.value; });
    q('#e-cx').onclick = () => live(() => { e.x = (P.w - e.w) / 2; e.y = (P.h - e.h) / 2; });
    q('#e-fill').onclick = () => live(() => { const r = e.w / e.h; if (P.w / P.h > r) { e.w = P.w; e.h = P.w / r; } else { e.h = P.h; e.w = P.h * r; } e.x = (P.w - e.w) / 2; e.y = (P.h - e.h) / 2; e.rot = 0; });
    q('#e-dup').onclick = duplicate;
    q('#e-del').onclick = del;
    q('#e-up').onclick = () => { const i = P.els.indexOf(e); if (i < P.els.length - 1) { snapshot(); P.els.splice(i, 1); P.els.splice(i + 1, 0, e); draw(); inspector(); } };
    q('#e-down').onclick = () => { const i = P.els.indexOf(e); if (i > 0) { snapshot(); P.els.splice(i, 1); P.els.splice(i - 1, 0, e); draw(); inspector(); } };
    if (e.type === 'text') {
      onIn('#t-text', (t) => { e.text = t.value; });
      onCh('#t-font', (t) => { e.font = t.value; }); onIn('#t-size', (t) => { e.size = Math.max(4, +t.value); }); onCh('#t-weight', (t) => { e.weight = +t.value; });
      q('#t-align').onclick = (ev) => { const b = ev.target.closest('[data-v]'); if (!b) return; $$('#t-align button', box).forEach((x) => x.classList.toggle('on', x === b)); live(() => { e.align = b.dataset.v; }); };
      q('#t-it').onclick = () => { live(() => { e.italic = !e.italic; }); q('#t-it').classList.toggle('primary', e.italic); };
      onIn('#t-col', (t) => { e.color = t.value; }); onIn('#t-col2', (t) => { e.color2 = t.value; }); onCh('#t-grad', (t) => { e.grad = t.checked; });
      L.bindRange(box, 't-ls', (v) => v + 'px', (v) => live(() => { e.ls = v; }));
      L.bindRange(box, 't-lh', (v) => v.toFixed(2), (v) => live(() => { e.lh = v; }));
      onIn('#t-gc', (t) => { e.glowColor = t.value; }); onCh('#t-glow', (t) => { e.glow = t.checked; }); onCh('#t-sh', (t) => { e.shadow = t.checked; });
      onIn('#t-sc', (t) => { e.strokeColor = t.value; }); L.bindRange(box, 't-sw', (v) => v + 'px', (v) => live(() => { e.strokeW = v; }));
    } else if (e.type === 'image') {
      for (const k of ['blur', 'bright', 'contrast', 'sat', 'hue', 'gray', 'sepia']) L.bindRange(box, 'f-' + k, null, (v) => live(() => { e.f[k] = v; }));
      L.bindRange(box, 'i-rad', (v) => v + 'px', (v) => live(() => { e.radius = v; }));
      onCh('#i-sh', (t) => { e.shadow = t.checked; });
      q('#i-flip').onclick = () => live(() => { e.flip = !e.flip; });
      q('#i-reset').onclick = () => { live(() => { e.f = { blur: 0, bright: 100, contrast: 100, sat: 100, hue: 0, gray: 0, sepia: 0 }; e.radius = 0; }); inspector(); };
      q('#i-asbg').onclick = () => { snapshot(); P.bg = { ...P.bg, type: 'image', src: e.src, blur: e.f.blur, bright: e.f.bright, sat: e.f.sat, hue: e.f.hue }; P.els = P.els.filter((x) => x !== e); sel = null; draw(); inspector(); };
    } else if (e.type === 'shape') {
      onIn('#s-fill', (t) => { e.fill = t.value; }); onIn('#s-fill2', (t) => { e.fill2 = t.value; }); onCh('#s-grad', (t) => { e.grad = t.checked; });
      L.bindRange(box, 's-rad', (v) => v + 'px', (v) => live(() => { e.radius = v; }));
      onIn('#s-st', (t) => { e.stroke = t.value; }); L.bindRange(box, 's-sw', (v) => v + 'px', (v) => live(() => { e.strokeW = v; }));
    }
    bindLayers(box);
  }

  function bindLayers(box) {
    box.querySelectorAll('[data-ly]').forEach((n) => n.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-lyh]')) { const x = find(ev.target.closest('[data-lyh]').dataset.lyh); snapshot(); x.hidden = !x.hidden; draw(); inspector(); return; }
      if (ev.target.closest('[data-lyl]')) { const x = find(ev.target.closest('[data-lyl]').dataset.lyl); snapshot(); x.locked = !x.locked; draw(); inspector(); return; }
      select(n.dataset.ly);
    }));
  }

  function duplicate() { const e = find(sel); if (!e) return; snapshot(); const c = { ...JSON.parse(JSON.stringify(e)), id: uid(), x: e.x + 30, y: e.y + 30 }; P.els.push(c); draw(); select(c.id); }
  function del() { if (!sel) return; snapshot(); P.els = P.els.filter((x) => x.id !== sel); sel = null; draw(); inspector(); }
  function doUndo() { if (!undo.length) return; redo.push(JSON.stringify(P)); P = JSON.parse(undo.pop()); if (sel && !find(sel)) sel = null; draw(); inspector(); }
  function doRedo() { if (!redo.length) return; undo.push(JSON.stringify(P)); P = JSON.parse(redo.pop()); draw(); inspector(); }

  function keys(ev) {
    if (L.current !== 'studio' || !P || ev.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const cmd = ev.metaKey || ev.ctrlKey;
    if (cmd && ev.key.toLowerCase() === 'z') { ev.preventDefault(); ev.shiftKey ? doRedo() : doUndo(); }
    else if (cmd && ev.key.toLowerCase() === 'd') { ev.preventDefault(); duplicate(); }
    else if (cmd && ev.key.toLowerCase() === 's') { ev.preventDefault(); saveProject(); }
    else if ((ev.key === 'Backspace' || ev.key === 'Delete') && sel) { ev.preventDefault(); del(); }
    else if (sel && ev.key.startsWith('Arrow')) {
      ev.preventDefault(); const e = find(sel); if (!e || e.locked) return;
      const s = ev.shiftKey ? 20 : 2; snapshot();
      if (ev.key === 'ArrowLeft') e.x -= s; if (ev.key === 'ArrowRight') e.x += s; if (ev.key === 'ArrowUp') e.y -= s; if (ev.key === 'ArrowDown') e.y += s;
      draw(); drawSel();
    }
  }

  // ---------------------------------------------------------------- export (canvas renderer)
  function wrapLines(ctx, text, maxW) {
    const out = [];
    for (const para of String(text).split('\n')) {
      const words = para.split(/(\s+)/); let line = '';
      for (const w of words) {
        const t = line + w;
        if (ctx.measureText(t).width > maxW && line.trim()) { out.push(line.trimEnd()); line = w.trimStart(); } else line = t;
      }
      out.push(line);
    }
    return out;
  }

  async function render(scale = 1) {
    const c = document.createElement('canvas');
    c.width = Math.round(P.w * scale); c.height = Math.round(P.h * scale);
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);
    const bg = P.bg;
    if (bg.type === 'color') { ctx.fillStyle = bg.color; ctx.fillRect(0, 0, P.w, P.h); }
    else if (bg.type === 'gradient') {
      const a = (bg.angle - 90) * Math.PI / 180; const len = Math.abs(P.w * Math.cos(a)) + Math.abs(P.h * Math.sin(a));
      const cx = P.w / 2; const cy = P.h / 2; const dx = Math.cos(a) * len / 2; const dy = Math.sin(a) * len / 2;
      const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy); g.addColorStop(0, bg.a); g.addColorStop(1, bg.b);
      ctx.fillStyle = g; ctx.fillRect(0, 0, P.w, P.h);
    } else if (bg.src) {
      const img = await loadImg(bg.src);
      ctx.save(); ctx.filter = filterCss({ blur: bg.blur, bright: bg.bright, sat: bg.sat, hue: bg.hue });
      const r = Math.max(P.w / img.naturalWidth, P.h / img.naturalHeight) * (bg.blur ? 1.04 : 1);
      const w = img.naturalWidth * r; const h = img.naturalHeight * r;
      ctx.drawImage(img, (P.w - w) / 2, (P.h - h) / 2, w, h); ctx.restore();
    }
    for (const e of P.els) {
      if (e.hidden) continue;
      ctx.save();
      ctx.globalAlpha = e.opacity ?? 1;
      ctx.globalCompositeOperation = BLEND_CANVAS[e.blend] || e.blend || 'source-over';
      ctx.translate(e.x + e.w / 2, e.y + e.h / 2); ctx.rotate((e.rot || 0) * Math.PI / 180);
      if (e.type === 'image') {
        const img = await loadImg(e.src);
        if (e.shadow) { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = e.h * 0.12; ctx.shadowOffsetY = e.h * 0.04; }
        ctx.filter = filterCss(e.f);
        if (e.flip) ctx.scale(-1, 1);
        // object-fit: cover inside the box, with rounded corners
        const r = Math.max(e.w / img.naturalWidth, e.h / img.naturalHeight);
        const sw = e.w / r; const sh = e.h / r; const sx = (img.naturalWidth - sw) / 2; const sy = (img.naturalHeight - sh) / 2;
        if (e.radius) { ctx.beginPath(); ctx.roundRect(-e.w / 2, -e.h / 2, e.w, e.h, e.radius); ctx.clip(); }
        ctx.drawImage(img, sx, sy, sw, sh, -e.w / 2, -e.h / 2, e.w, e.h);
      } else if (e.type === 'text' || e.type === 'emoji') {
        const isEmoji = e.type === 'emoji';
        const size = isEmoji ? e.h * 0.86 : e.size;
        ctx.font = isEmoji ? `${size}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif` : `${e.italic ? 'italic ' : ''}${e.weight} ${size}px ${fontCss(e.font)}`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${e.ls || 0}px`;
        ctx.textBaseline = 'middle';
        const align = isEmoji ? 'center' : e.align;
        ctx.textAlign = align;
        const lines = isEmoji ? [e.text] : wrapLines(ctx, e.text, e.w + 2);
        const lh = isEmoji ? e.h : size * (e.lh || 1.12);
        const x = align === 'left' ? -e.w / 2 : align === 'right' ? e.w / 2 : 0;
        const top = -e.h / 2 + lh / 2;
        let fill = e.color;
        if (!isEmoji && e.grad) { const g = ctx.createLinearGradient(-e.w / 2, 0, e.w / 2, 0); g.addColorStop(0, e.color); g.addColorStop(1, e.color2 || '#3ee0d0'); fill = g; }
        lines.forEach((ln, i) => {
          const y = top + i * lh;
          if (!isEmoji && e.glow) { ctx.shadowColor = e.glowColor || e.color; ctx.shadowBlur = size * 0.6; ctx.fillStyle = fill; ctx.fillText(ln, x, y); ctx.shadowBlur = size * 0.25; }
          else if (!isEmoji && e.shadow) { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = size * 0.2; ctx.shadowOffsetY = size * 0.06; }
          ctx.fillStyle = isEmoji ? '#000' : fill;
          ctx.fillText(ln, x, y);
          ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
          if (!isEmoji && e.strokeW) { ctx.lineWidth = e.strokeW; ctx.strokeStyle = e.strokeColor; ctx.lineJoin = 'round'; ctx.strokeText(ln, x, y); }
        });
      } else if (e.type === 'shape') {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${e.w}" height="${e.h}" viewBox="0 0 ${e.w} ${e.h}" overflow="visible">${shapeSVG(e).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</svg>`;
        const img = await loadImg(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
        ctx.drawImage(img, -e.w / 2, -e.h / 2, e.w, e.h);
      }
      ctx.restore();
    }
    return c;
  }

  async function saveProject() {
    const c = await render(Math.min(1, 640 / P.w));
    P.id = await api('studio:saveProject', P, c.toDataURL('image/jpeg', 0.8));
    dirty = false;
    L.toast('Design saved');
  }

  async function exportImage(apply) {
    const btn = el.querySelector(apply ? '#st-apply' : '#st-png'); btn.disabled = true;
    try {
      select(null);
      const c = await render(1);
      const item = await api('studio:export', { dataUrl: c.toDataURL('image/png'), title: P.name || 'Studio design', apply });
      await saveProject();
      L.toast(apply ? 'Your design is now your wallpaper ✨' : `Added “${item.title}” to your library`);
    } catch (e) { L.toast(`Export failed: ${e.message}`, 'err'); console.error(e); }
    finally { btn.disabled = false; }
  }

  L.view('studio', {
    render(root, params) {
      el = root;
      document.addEventListener('keydown', keys);
      if (params.editItem) editItem(params.editItem);
      else if (P) open(P);
      else home();
    },
    destroy() { document.removeEventListener('keydown', keys); },
    async dropFiles(paths) {
      if (!P) { L.toast('Open a design first, then drop images onto it', 'err'); return; }
      for (const p of paths) if (/\.(png|jpe?g|webp|gif|heic|avif|bmp)$/i.test(p)) { const url = 'file://' + p.split('/').map(encodeURIComponent).join('/'); const d = await api('studio:imageData', url); P.assets = [...(P.assets || []), d]; await addImage(d, p.split('/').pop()); }
      if (tab === 'uploads') panel();
    },
    // used by tests
    _render: () => render(0.25)
  });
})();
