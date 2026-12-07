/* Widgets — drag, resize and style desktop widgets on a live preview of your screen. */
(function () {
  'use strict';
  const { api, $, $$, esc } = L;
  const W = window.LucentWidgets;
  const EMOJI = { clock: '🕐', date: '📅', greeting: '👋', weather: '⛅', location: '📍', nowplaying: '🎵', system: '📊', battery: '🔋', calendar: '🗓️', notes: '📝', todo: '✅', countdown: '⏳', pomodoro: '🍅', photo: '🖼️', text: '🔤', links: '🔗', profile: '🪪' };
  let ctl = null; let list = []; let sel = null; let saveT = null; let lastLocal = 0; let el = null;
  let paintMods = () => {};

  const uid = () => Math.random().toString(36).slice(2, 10);
  function save() { lastLocal = Date.now(); clearTimeout(saveT); saveT = setTimeout(() => api('widgets:set', list), 250); }

  function stageBg(cur) {
    if (!cur) return '';
    if (cur.type === 'video') return `<video src="${cur.fileUrl}" autoplay muted loop playsinline></video>`;
    return '';
  }

  function render(root) {
    el = root;
    list = JSON.parse(JSON.stringify(L.state.widgets));
    sel = null;
    const d = L.state.displays.find((x) => x.primary) || L.state.displays[0] || { bounds: { width: 1512, height: 982 } };
    const cur = L.currentItem();
    const bgUrl = cur && (cur.type === 'image' ? cur.fileUrl : cur.thumbUrl);
    const s = L.state.settings;
    const REC = window.LUCENT_SOUNDPACKS || [];
    const kOpts = [...REC.filter((p) => p.kind === 'key').map((p) => [p.id, p.name]), ['thock', 'Lucent Thocky'], ['cream', 'Lucent Creamy'], ['none', 'Off']];
    const cOpts = [['soft', 'Soft'], ['glass', 'Glass'], ['retro', 'Retro'], ...REC.filter((p) => p.kind === 'click').map((p) => [p.id, p.name]), ['none', 'Off']];
    const curK = s.keyPack || 'aula';
    const curC = s.clickPack || (['soft', 'glass', 'retro'].includes(s.soundPack) ? s.soundPack : 'soft');
    const o = (l, c) => l.map(([v, n]) => `<option value="${v}" ${c === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
    root.innerHTML = `<div class="page">
      <div class="page-head"><div><h1 class="page-title">Desktop <span class="grad-text">widgets</span></h1><p class="page-sub">Drag widgets to move them, pull the corner to resize, click one to customise it. Changes appear on your desktop instantly.</p></div>
        <div class="row"><button class="btn" id="w-reset">${ic('refresh')}Reset layout</button><button class="btn primary" id="w-desk">${ic('cursor')}Edit on desktop</button></div></div>
      <div class="we-layout">
        <div class="we-stage-wrap">
          <div class="we-stage" id="stage" style="aspect-ratio:${d.bounds.width}/${d.bounds.height}">
            <div class="wbg" style="${bgUrl ? `background-image:url('${bgUrl}')` : 'background:#1c1c1f'}">${stageBg(cur)}</div>
            <div class="menubar"></div>
            <div id="wlayer"></div>
          </div>
          <div class="row" style="margin-top:14px">
            <div class="set-row" style="border:0;padding:0;gap:10px"><span class="muted small">Show widgets</span>${L.switchHTML('w-on', s.widgetsOn)}</div>
            <div class="set-row" style="border:0;padding:0;gap:10px;margin-left:16px"><span class="muted small">On every display</span>${L.switchHTML('w-all', s.widgetsAllDisplays)}</div>
            <span class="spacer"></span><span class="muted small">Tip: press <kbd class="k">${L.SC.edit}</kbd> to use widgets (to-dos, notes, music) right on the desktop.</span>
          </div>
        </div>
        <div id="insp"></div>
      </div>
      <h3 class="sec" style="margin-top:26px">${ic('sparkles')} Mods <span class="muted small" style="font-weight:500">— small extras that change how Lucent feels</span></h3>
      <div class="mod-grid">
        <button class="mod-card" id="w-keys"><i style="background:linear-gradient(135deg,#f4c46b,#b06b3a)"></i><b>Keyboard sounds ⌨️</b><span>Real key recordings for typing, plus a separate mouse-click pack</span></button>
        <button class="mod-card" id="w-lowfx"><i style="background:linear-gradient(135deg,#9ca3af,#4b5563)"></i><b>Low effects</b><span>No glass blur, glow or heavy shadows — lighter on older Macs</span></button>
        <button class="mod-card" id="w-rm"><i style="background:linear-gradient(135deg,#4d96ff,#3ee0d0)"></i><b>Reduce motion</b><span>Calmer transitions and no floating animation</span></button>
      </div>
      <div class="panel" id="w-keys-panel" style="margin-top:10px">
        <div class="row" style="align-items:flex-start;gap:14px;flex-wrap:wrap">
          <div style="flex:1;min-width:220px"><h4 style="margin:0 0 4px">${ic('volume')} Keyboard sounds</h4><p class="muted small" style="margin:0">Typing and clicking are separate. Keys use the keyboard pack, so they sound like keys; buttons and mouse clicks use the click pack. Recordings come from MechVibes community packs.</p></div>
        </div>
        <div class="set-row" style="margin-top:10px"><div class="txt"><b>Typing</b><span>Keyboard pack</span></div><select class="select" id="w-keypack" style="width:210px">${o(kOpts, curK)}</select></div>
        <div class="set-row"><div class="txt"><b>Clicks</b><span>Mouse and button pack</span></div><select class="select" id="w-clickpack" style="width:210px">${o(cOpts, curC)}</select></div>
        <div class="set-row"><div class="txt"><b>Test typing</b><span>Type in this box</span></div><input class="input" id="w-keytest" placeholder="Type here…" style="max-width:260px" autocomplete="off" spellcheck="false"></div>
      </div>
    </div>`;
    ctl = W.mount(root.querySelector('#wlayer'), {
      widgets: list, screenW: d.bounds.width, screenH: d.bounds.height, editable: true, interactive: false, accent: s.accent,
      ctx: { media: L.media, stats: L.stats, profile: L.state.profile, weather: (c, u) => api('weather:get', c, u) },
      onChange: (l) => { list = l; save(); },
      onSelect: (id) => { sel = id; ctl.select(id); inspector(); }
    });
    root.querySelector('#w-reset').onclick = async () => { if (await L.confirm('Reset widget layout?', 'This replaces your widgets with the default set.', 'Reset')) { list = await api('widgets:reset'); ctl.update(list); sel = null; inspector(); } };
    root.querySelector('#w-desk').onclick = () => api('interact:toggle');
    root.querySelector('#w-on').onchange = (e) => api('settings:set', { widgetsOn: e.target.checked });
    root.querySelector('#w-all').onchange = (e) => api('settings:set', { widgetsAllDisplays: e.target.checked });

    // Small mods at the bottom. Keyboard sounds is the typing/click mod: it turns the sound
    // engine on or off and lets you audition both packs right here.
    const keysOn = () => L.state.settings.sounds !== false;
    paintMods = () => {
      const ss = L.state.settings;
      root.querySelector('#w-keys').classList.toggle('on', keysOn());
      root.querySelector('#w-lowfx').classList.toggle('on', !!ss.lowEffects);
      root.querySelector('#w-rm').classList.toggle('on', !!ss.reduceMotion);
      root.querySelector('#w-keypack').value = ss.keyPack || 'aula';
      root.querySelector('#w-clickpack').value = ss.clickPack || (['soft', 'glass', 'retro'].includes(ss.soundPack) ? ss.soundPack : 'soft');
    };
    paintMods();
    root.querySelector('#w-keys').onclick = () => {
      api('settings:set', { sounds: !keysOn() });
      setTimeout(paintMods, 140);
    };
    root.querySelector('#w-lowfx').onclick = () => { api('settings:set', { lowEffects: !L.state.settings.lowEffects }); setTimeout(paintMods, 140); };
    root.querySelector('#w-rm').onclick = () => { api('settings:set', { reduceMotion: !L.state.settings.reduceMotion }); setTimeout(paintMods, 140); };
    root.querySelector('#w-keypack').onchange = (e) => {
      const v = e.target.value;
      api('settings:set', { sounds: true, keyPack: v });
      L.sfx.set({ on: true, keyPack: v });
      setTimeout(() => L.sfx.play('key', true, { code: 'KeyA' }), 40);
      setTimeout(paintMods, 140);
    };
    root.querySelector('#w-clickpack').onchange = (e) => {
      const v = e.target.value;
      api('settings:set', { sounds: true, clickPack: v });
      L.sfx.set({ on: true, clickPack: v });
      setTimeout(() => L.sfx.play('click', true), 40);
      setTimeout(paintMods, 140);
    };
    document.addEventListener('keydown', keyHandler);
    inspector();
  }

  function keyHandler(e) {
    if (L.current !== 'widgets' || !sel || e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'Backspace' || e.key === 'Delete') { remove(sel); e.preventDefault(); }
    const w = list.find((x) => x.id === sel); if (!w) return;
    const step = e.shiftKey ? 0.02 : 0.004;
    const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (mv) { e.preventDefault(); w.x = Math.max(0, Math.min(0.98, w.x + mv[0])); w.y = Math.max(0, Math.min(0.98, w.y + mv[1])); ctl.update(list, { selectedId: sel }); save(); }
  }

  function add(type) {
    const def = W.CATALOG[type];
    api('widgets:baseStyle').then((style) => {
      const d = L.state.displays.find((x) => x.primary) || { bounds: { width: 1512, height: 982 } };
      const w = { id: uid(), type, x: Math.max(0.02, 0.5 - def.w / 2 / d.bounds.width + (Math.random() - 0.5) * 0.1), y: 0.3 + Math.random() * 0.2, w: def.w, h: def.h, style, props: JSON.parse(JSON.stringify(def.props)) };
      if (type === 'clock' || type === 'greeting' || type === 'text') w.style.theme = 'clear';
      list.push(w); sel = w.id;
      ctl.update(list, { selectedId: sel }); save(); inspector();
    });
  }
  function remove(id) { list = list.filter((x) => x.id !== id); sel = null; ctl.update(list, { selectedId: null }); save(); inspector(); }

  function inspector() {
    const box = el.querySelector('#insp');
    const w = list.find((x) => x.id === sel);
    if (!w) {
      box.innerHTML = `<div class="panel"><h4>${ic('plus')} Add a widget</h4><div class="we-gallery">${Object.entries(W.CATALOG).map(([k, v]) => `<button data-add="${k}"><span class="em">${EMOJI[k] || '▫️'}</span>${v.name}</button>`).join('')}</div></div>
        <div class="panel"><h4>${ic('widgets')} On your desktop (${list.length})</h4>${list.length ? list.map((x) => `<div class="set-row" style="padding:8px 0;cursor:pointer" data-pick="${x.id}"><span style="font-size:18px">${EMOJI[x.type]}</span><div class="txt"><b>${W.CATALOG[x.type] ? W.CATALOG[x.type].name : x.type}</b></div>${ic('right')}</div>`).join('') : '<span class="muted small">No widgets yet — add one above.</span>'}</div>`;
      box.onclick = (e) => { const a = e.target.closest('[data-add]'); if (a) add(a.dataset.add); const p = e.target.closest('[data-pick]'); if (p) { sel = p.dataset.pick; ctl.select(sel); inspector(); } };
      return;
    }
    const st = w.style; const p = w.props;
    box.onclick = null;
    box.innerHTML = `<div class="panel">
      <div class="insp-head"><span style="font-size:22px">${EMOJI[w.type]}</span><b>${W.CATALOG[w.type].name}</b><button class="btn sm icon ghost" id="i-back" title="Close">${ic('x')}</button></div>
      ${propsForm(w)}
    </div>
    <div class="panel"><h4>${ic('palette')} Style</h4>
      <div class="field"><label>Look</label><div class="seg" id="i-theme">${['glass', 'solid', 'clear', 'outline'].map((t) => `<button data-v="${t}" class="${st.theme === t ? 'on' : ''}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>
      <div class="three">
        <div class="field"><label>Background</label><div class="color"><input type="color" id="i-bg" value="${st.bg}"></div></div>
        <div class="field"><label>Text</label><div class="color"><input type="color" id="i-fg" value="${st.color}"></div></div>
        <div class="field"><label>Accent</label><div class="color"><input type="color" id="i-acc" value="${st.accent || L.state.settings.accent}"></div></div>
      </div>
      <div class="field"><label>Font</label><select class="select" id="i-font">${Object.keys(W.FONTS).map((f) => `<option value="${f}" ${st.font === f ? 'selected' : ''}>${f[0].toUpperCase() + f.slice(1)}</option>`).join('')}</select></div>
      <div class="field"><label>Opacity</label>${L.rangeHTML('i-op', st.opacity, 0, 1, 0.05, (v) => Math.round(v * 100) + '%')}</div>
      <div class="field"><label>Blur</label>${L.rangeHTML('i-blur', st.blur, 0, 60, 1, (v) => v + 'px')}</div>
      <div class="field"><label>Corner radius</label>${L.rangeHTML('i-rad', st.radius, 0, 48, 1, (v) => v + 'px')}</div>
      <div class="field"><label>Size</label>${L.rangeHTML('i-scale', st.scale, 0.5, 2, 0.05, (v) => Math.round(v * 100) + '%')}</div>
      <div class="set-row"><div class="txt"><b>Shadow</b></div>${L.switchHTML('i-shadow', st.shadow !== false)}</div>
    </div>
    <div class="panel"><div class="row"><button class="btn sm" id="i-dup">${ic('duplicate')}Duplicate</button><button class="btn sm" id="i-front">${ic('up')}Front</button><button class="btn sm" id="i-back2">${ic('down')}Back</button><span class="spacer"></span><button class="btn sm danger" id="i-del">${ic('trash')}Delete</button></div></div>`;

    const upd = (fn) => { fn(); ctl.update(list, { selectedId: sel }); save(); };
    const q = (s) => box.querySelector(s);
    q('#i-back').onclick = () => { sel = null; ctl.select(null); inspector(); };
    q('#i-theme').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; $$('#i-theme button', box).forEach((x) => x.classList.toggle('on', x === b)); upd(() => { st.theme = b.dataset.v; }); };
    q('#i-bg').oninput = (e) => upd(() => { st.bg = e.target.value; });
    q('#i-fg').oninput = (e) => upd(() => { st.color = e.target.value; });
    q('#i-acc').oninput = (e) => upd(() => { st.accent = e.target.value; });
    q('#i-font').onchange = (e) => upd(() => { st.font = e.target.value; });
    L.bindRange(box, 'i-op', (v) => Math.round(v * 100) + '%', (v) => upd(() => { st.opacity = v; }));
    L.bindRange(box, 'i-blur', (v) => v + 'px', (v) => upd(() => { st.blur = v; }));
    L.bindRange(box, 'i-rad', (v) => v + 'px', (v) => upd(() => { st.radius = v; }));
    L.bindRange(box, 'i-scale', (v) => Math.round(v * 100) + '%', (v) => upd(() => { st.scale = v; }));
    q('#i-shadow').onchange = (e) => upd(() => { st.shadow = e.target.checked; });
    q('#i-del').onclick = () => remove(w.id);
    q('#i-dup').onclick = () => { const c = JSON.parse(JSON.stringify(w)); c.id = uid(); c.x = Math.min(0.9, w.x + 0.03); c.y = Math.min(0.9, w.y + 0.04); list.push(c); sel = c.id; ctl.update(list, { selectedId: sel }); save(); inspector(); };
    q('#i-front').onclick = () => upd(() => { list = [...list.filter((x) => x !== w), w]; });
    q('#i-back2').onclick = () => upd(() => { list = [w, ...list.filter((x) => x !== w)]; });
    bindProps(box, w, upd);
  }

  function propsForm(w) {
    const p = w.props;
    switch (w.type) {
      case 'clock': return `<div class="field"><label>Style</label><div class="seg" id="p-mode">${['digital', 'minimal', 'stacked', 'analog'].map((m) => `<button data-v="${m}" class="${p.mode === m ? 'on' : ''}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div></div>
        <div class="field"><label>Label (optional)</label><input class="input" id="p-label" value="${esc(p.label || '')}" placeholder="e.g. Sydney"></div>
        <div class="set-row"><div class="txt"><b>12-hour time</b></div>${L.switchHTML('p-h12', p.h12 == null ? !window.LucentWidgets.sys24 : p.h12)}</div>
        <div class="set-row"><div class="txt"><b>Show seconds</b></div>${L.switchHTML('p-sec', p.seconds)}</div>
        <div class="set-row"><div class="txt"><b>Show date</b></div>${L.switchHTML('p-date', p.showDate)}</div>`;
      case 'weather': return `<div class="field"><label>City</label><input class="input" id="p-city" value="${esc(p.city || '')}" placeholder="e.g. Sydney"></div><div class="field"><label>Units</label><div class="seg" id="p-units"><button data-v="c" class="${p.units !== 'f' ? 'on' : ''}">°C</button><button data-v="f" class="${p.units === 'f' ? 'on' : ''}">°F</button></div></div><p class="muted small">Make the widget taller to show a 4-day forecast.</p>`;
      case 'location': return `<div class="field"><label>Place</label><input class="input" id="p-place" value="${esc(p.place || 'Brooklyn')}" placeholder="Brooklyn"></div><div class="field"><label>Subtitle</label><input class="input" id="p-sub" value="${esc(p.sub || '')}" placeholder="Kings County, NY"></div><div class="two"><div class="field"><label>Latitude</label><input class="input" type="number" step="0.0001" id="p-lat" value="${p.lat == null ? '40.6782' : p.lat}"></div><div class="field"><label>Longitude</label><input class="input" type="number" step="0.0001" id="p-lng" value="${p.lng == null ? '-73.9442' : p.lng}"></div></div><p class="muted small">A paper map card with your pin and coordinates.</p>`;
      case 'notes': return `<div class="field"><label>Note</label><textarea class="input" id="p-text" rows="5">${esc(p.text || '')}</textarea></div>`;
      case 'todo': return `<div class="field"><label>Title</label><input class="input" id="p-title" value="${esc(p.title || '')}"></div><div class="field"><label>Tasks (one per line, start with [x] for done)</label><textarea class="input" id="p-items" rows="6">${esc((p.items || []).map((i) => `${i.done ? '[x] ' : ''}${i.t}`).join('\n'))}</textarea></div>`;
      case 'countdown': return `<div class="field"><label>Title</label><input class="input" id="p-title" value="${esc(p.title || '')}"></div><div class="field"><label>Counting down to</label><input class="input" type="datetime-local" id="p-dt" value="${esc(p.date || '')}"></div>`;
      case 'pomodoro': return `<div class="two"><div class="field"><label>Focus (min)</label><input class="input" type="number" min="1" id="p-work" value="${p.work || 25}"></div><div class="field"><label>Break (min)</label><input class="input" type="number" min="1" id="p-rest" value="${p.rest || 5}"></div></div>`;
      case 'photo': return `<button class="btn" id="p-photo" style="width:100%;margin-bottom:12px">${ic('image')}Choose photo…</button><div class="field"><label>Caption</label><input class="input" id="p-cap" value="${esc(p.caption || '')}"></div>`;
      case 'text': return `<div class="field"><label>Text</label><textarea class="input" id="p-text" rows="3">${esc(p.text || '')}</textarea></div><div class="field"><label>Size</label>${L.rangeHTML('p-size', p.size || 48, 14, 160, 1, (v) => v + 'px')}</div><div class="two"><div class="field"><label>Weight</label><select class="select" id="p-weight">${[300, 400, 600, 700, 800, 900].map((x) => `<option ${+p.weight === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div class="field"><label>Align</label><div class="seg" id="p-align">${['left', 'center', 'right'].map((a) => `<button data-v="${a}" class="${(p.align || 'left') === a ? 'on' : ''}">${a}</button>`).join('')}</div></div></div>`;
      case 'links': return `<div class="field"><label>Links — one per line: emoji | label | url</label><textarea class="input" id="p-links" rows="5">${esc((p.items || []).map((l) => `${l.emoji} | ${l.label} | ${l.url}`).join('\n'))}</textarea></div><p class="muted small">Links open when you click them in edit-desktop mode.</p>`;
      case 'greeting': return `<div class="field"><label>Name</label><input class="input" id="p-name" value="${esc(p.name || '')}" placeholder="Uses your profile name"></div>`;
      case 'nowplaying': return '<p class="muted small" style="margin:0">Shows Spotify or Apple Music. Use the controls from the Dynamic Island, or in edit-desktop mode. On Mac, macOS asks once to let Lucent control Spotify.</p>';
      case 'profile': return '<p class="muted small" style="margin:0">Shows your Lucent profile card. Edit it on the Profile page.</p>';
      default: return '';
    }
  }

  function bindProps(box, w, upd) {
    const p = w.props; const q = (s) => box.querySelector(s);
    const on = (id, ev, fn) => { const e = q(id); if (e) e[ev] = fn; };
    const seg = (id, key) => on(id, 'onclick', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; $$(`${id} button`, box).forEach((x) => x.classList.toggle('on', x === b)); upd(() => { p[key] = b.dataset.v; }); });
    seg('#p-mode', 'mode'); seg('#p-units', 'units'); seg('#p-align', 'align');
    on('#p-label', 'oninput', (e) => upd(() => { p.label = e.target.value; }));
    on('#p-h12', 'onchange', (e) => upd(() => { p.h12 = e.target.checked; }));
    on('#p-sec', 'onchange', (e) => upd(() => { p.seconds = e.target.checked; }));
    on('#p-date', 'onchange', (e) => upd(() => { p.showDate = e.target.checked; }));
    on('#p-city', 'onchange', (e) => upd(() => { p.city = e.target.value.trim(); }));
    on('#p-place', 'oninput', (e) => upd(() => { p.place = e.target.value; }));
    on('#p-sub', 'oninput', (e) => upd(() => { p.sub = e.target.value; }));
    on('#p-lat', 'onchange', (e) => upd(() => { p.lat = Number(e.target.value); }));
    on('#p-lng', 'onchange', (e) => upd(() => { p.lng = Number(e.target.value); }));
    on('#p-text', 'oninput', (e) => upd(() => { p.text = e.target.value; }));
    on('#p-title', 'oninput', (e) => upd(() => { p.title = e.target.value; }));
    on('#p-items', 'oninput', (e) => upd(() => { p.items = e.target.value.split('\n').filter((l) => l.trim()).map((l) => ({ done: /^\[x\]/i.test(l.trim()), t: l.trim().replace(/^\[x\]\s*/i, '') })); }));
    on('#p-dt', 'onchange', (e) => upd(() => { p.date = e.target.value; }));
    on('#p-work', 'onchange', (e) => upd(() => { p.work = Math.max(1, +e.target.value); }));
    on('#p-rest', 'onchange', (e) => upd(() => { p.rest = Math.max(1, +e.target.value); }));
    on('#p-photo', 'onclick', async () => { const u = await api('widgets:pickPhoto'); if (u) upd(() => { p.src = u; }); });
    on('#p-cap', 'oninput', (e) => upd(() => { p.caption = e.target.value; }));
    L.bindRange(box, 'p-size', (v) => v + 'px', (v) => upd(() => { p.size = v; }));
    on('#p-weight', 'onchange', (e) => upd(() => { p.weight = +e.target.value; }));
    on('#p-links', 'oninput', (e) => upd(() => { p.items = e.target.value.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((x) => x.length >= 3 && x[2]).map(([emoji, label, url]) => ({ emoji, label, url: /^https?:/.test(url) ? url : `https://${url}` })); }));
    on('#p-name', 'oninput', (e) => upd(() => { p.name = e.target.value; }));
  }

  L.view('widgets', {
    render,
    destroy() { if (ctl) ctl.destroy(); ctl = null; document.removeEventListener('keydown', keyHandler); },
    onState(s) {
      if (!ctl) return;
      paintMods();
      if (Date.now() - lastLocal > 1200 && JSON.stringify(s.widgets) !== JSON.stringify(list)) { list = JSON.parse(JSON.stringify(s.widgets)); ctl.update(list, { selectedId: sel }); if (sel && !list.find((x) => x.id === sel)) { sel = null; inspector(); } }
      ctl.setData({ profile: s.profile });
    },
    onMedia(m) { if (ctl) ctl.setData({ media: m }); },
    onStats(s) { if (ctl) ctl.setData({ stats: s }); }
  });
})();
