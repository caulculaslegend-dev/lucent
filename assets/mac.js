/* The MacBook on the Lucent website: a small, working copy of a Mac running Lucent.
   Unlock it, hover and click the island around the notch, drag the widgets, magnify the Dock, open Lucent
   from the Dock to change the wallpaper or restyle the Dock and island, play music, right-click the desktop.
   The live wallpapers are separate web pages (walls/live/*.html) shown in an iframe, the same way Lucent
   shows website wallpapers. The whole screen is laid out at 1440×900 and scaled to fit the laptop. */
(function () {
  'use strict';
  const screenEl = document.getElementById('screen');
  if (!screenEl) return;
  const V = 'v=250';
  const W = 1440; const H = 900;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const WALLS = [
    { id: 'halo', name: 'Halo', live: 'walls/live/halo.html', glow: '#5a4fd0' },
    { id: 'fluid', name: 'Fluid', live: 'walls/live/fluid.html', glow: '#a456d6', touch: true },
    { id: 'clouds', name: 'Above the clouds', live: 'walls/live/clouds.html', glow: '#5fb8dc' },
    { id: 'haze', name: 'Pink haze', live: 'walls/live/haze.html', glow: '#dd4cf2' },
    { id: 'flock', name: 'Night flock', live: 'walls/live/flock.html', glow: '#3a5be0', touch: true },
    { id: 'tide', name: 'Midnight tide', live: 'walls/live/tide.html', glow: '#1f6fd0' },
    { id: 'scarlet-tree', name: 'Scarlet Tree', glow: '#ff8a3d' },
    { id: 'safe-landing', name: 'Safe Landing', glow: '#f2914c' },
    { id: 'nuvole-night', name: 'Nuvole at Night', glow: '#b83cc4' },
    { id: 'milky-way', name: 'Milky Way', glow: '#c43aa8' },
    { id: 'marina-bay', name: 'Marina Bay Lights', glow: '#4a6fb0' },
    { id: 'glass-chip', name: 'Glass Chip', glow: '#62a5a8' },
    { id: 'pastel-sky', name: 'Pastel Sky', glow: '#77a9d2' },
    { id: 'great-wave', name: 'Great Wave', glow: '#2f7cba' },
    { id: 'pier-sunset', name: 'Pier at Sunset', glow: '#b26a5c' },
    { id: 'rainbow-ribbons', name: 'Rainbow Ribbons', glow: '#a2527d' }
  ].map((w) => ({ ...w, thumb: `walls/thumbs/${w.id}.webp?${V}`, image: w.live ? `walls/posters/${w.id}.webp?${V}` : `walls/stills/${w.id}.webp?${V}` }));
  const BY = Object.fromEntries(WALLS.map((w) => [w.id, w]));
  const DOCK = [['lucent', 'Lucent', 'assets/icon-256.png?v=240'], ['files', 'Files', 'assets/dock/files.png?v=240'], ['browser', 'Browser', 'assets/dock/browser.png?v=240'], ['chat', 'Messages', 'assets/dock/chat.png?v=240'], ['music', 'Music', 'assets/dock/music.png?v=240'], ['photos', 'Photos', 'assets/dock/photos.png?v=240'], ['notes', 'Notes', 'assets/dock/notes.png?v=240'], ['code', 'Code', 'assets/dock/code.png?v=240'], ['games', 'Games', 'assets/dock/games.png?v=240'], null, ['downloads', 'Downloads', 'assets/dock/downloads.png?v=240'], ['trash', 'Trash', 'assets/dock/trash.png?v=240']];
  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M5 6.2v11.6a.8.8 0 0 0 1.2.7l8.6-5.8a.8.8 0 0 0 0-1.4L6.2 5.5a.8.8 0 0 0-1.2.7Z"/><rect x="16.5" y="5.5" width="2.8" height="13" rx="1"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M19 6.2v11.6a.8.8 0 0 1-1.2.7l-8.6-5.8a.8.8 0 0 1 0-1.4l8.6-5.8a.8.8 0 0 1 1.2.7Z"/><rect x="4.7" y="5.5" width="2.8" height="13" rx="1"/></svg>'
  };

  // ------------------------------------------------------------------ build the screen
  screenEl.innerHTML = `<div class="vs locked" id="vs">
    <div class="wall" id="wall"></div>
    <div class="lock" id="lock" role="button" tabindex="0" aria-label="Unlock the demo Mac">
      <div style="display:grid;justify-items:center"><div class="date" id="lkDate"></div><div class="time" id="lkTime"></div></div>
      <div class="who"><div class="pic" id="lkPic"><div class="av"><img src="assets/logo.svg?v=240" alt=""></div></div><div class="name">Lucent</div><div class="hint">Click to unlock</div></div>
    </div>
    <div class="desk" id="desk">
      <div class="menubar" id="menubar">
        <img class="lotus" src="assets/icon-64.png?v=240" alt="">
        <span class="mi" data-menu="lucent"><b>Lucent</b></span><span class="mi">File</span><span class="mi">Edit</span><span class="mi">View</span><span class="mi">Window</span><span class="mi">Help</span>
        <div class="right">
          <span class="bat"><span id="batPct">87%</span><svg viewBox="0 0 28 14" style="width:28px;height:14px"><rect x=".75" y=".75" width="23.5" height="12.5" rx="3.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/><rect id="batFill" x="2.6" y="2.6" width="17" height="8.8" rx="2" fill="#fff"/><path d="M25.8 5v4" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/></svg></span>
          <svg viewBox="0 0 24 24" fill="#fff"><path d="M12 18.6a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4Zm-5-3.4 1.6 1.6a4.8 4.8 0 0 1 6.8 0l1.6-1.6a7 7 0 0 0-10 0Zm-3.3-3.3 1.6 1.6a9.5 9.5 0 0 1 13.4 0l1.6-1.6a11.8 11.8 0 0 0-16.6 0ZM.4 8.6 2 10.2a14.1 14.1 0 0 1 20 0l1.6-1.6a16.4 16.4 0 0 0-23.2 0Z"/></svg>
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><rect x="3" y="5" width="18" height="5.5" rx="2.75"/><rect x="3" y="13.5" width="18" height="5.5" rx="2.75"/><circle cx="7.2" cy="7.75" r="1.4" fill="#fff"/><circle cx="16.8" cy="16.25" r="1.4" fill="#fff"/></svg>
          <span id="mbClock"></span>
        </div>
      </div>
      <div class="widget w-clock" data-w="clock" style="left:44px;top:66px"><svg viewBox="0 0 170 170" id="clockSvg"></svg></div>
      <div class="widget w-weather" data-w="weather" style="left:44px;top:258px"><span class="sun"></span><div class="city" id="wCity">Your town</div><div class="deg">24°</div><small>Sunny</small><small>H 27°  L 18°</small></div>
      <div class="widget w-cal" data-w="cal" style="left:1166px;top:66px" id="wCal"></div>
      <div id="wins"></div>
      <nav class="dock" id="dock" aria-label="Dock"></nav>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>
    </div>
    <div class="notch"></div>
    <div class="island" id="island" role="button" tabindex="0" aria-label="Lucent island: hover or click">
      <div class="row compact"><span class="art"></span><span class="bars"><i></i><i></i><i></i><i></i></span></div>
      <div class="more peekv" id="isPeek"></div>
      <div class="more openv" id="isOpen"></div>
    </div>
  </div>`;
  const vs = $('#vs'); const wall = $('#wall'); const island = $('#island'); const dock = $('#dock');

  // scale the 1440×900 screen to the laptop
  let k = 0.5;
  const fit = () => { k = screenEl.clientWidth / W || 0.5; vs.style.setProperty('--k', k.toFixed(5)); };
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(screenEl); else addEventListener('resize', fit);
  // a pointer position in screen pixels (1440×900)
  const at = (e) => { const r = vs.getBoundingClientRect(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };

  // ------------------------------------------------------------------ clock, date, battery
  const fmtTime = (d) => {
    try { return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).formatToParts(d).filter((p) => p.type === 'hour' || p.type === 'minute' || p.type === 'literal').map((p) => p.value).join('').replace(/\s+$/, '').replace(/[^\d:.]+$/, ''); } catch (e) { return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; }
  };
  function tick() {
    const d = new Date();
    $('#lkTime').textContent = fmtTime(d);
    $('#lkDate').textContent = d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    $('#mbClock').textContent = `${d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}  ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
    paintClock(d);
  }
  function paintClock(d) {
    const s = d.getSeconds(); const m = d.getMinutes() + s / 60; const h = (d.getHours() % 12) + m / 60;
    let ticks = '';
    for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180; ticks += `<line x1="${85 + 64 * Math.sin(a)}" y1="${85 - 64 * Math.cos(a)}" x2="${85 + 72 * Math.sin(a)}" y2="${85 - 72 * Math.cos(a)}" stroke="rgba(255,255,255,${i % 3 ? 0.45 : 0.9})" stroke-width="${i % 3 ? 2 : 3.2}" stroke-linecap="round"/>`; }
    const hand = (deg, len, w, c) => `<line x1="85" y1="85" x2="${85 + len * Math.sin(deg * Math.PI / 180)}" y2="${85 - len * Math.cos(deg * Math.PI / 180)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    $('#clockSvg').innerHTML = `${ticks}${hand(h * 30, 38, 6, '#fff')}${hand(m * 6, 56, 4.5, '#fff')}${hand(s * 6, 62, 1.8, '#ff9f0a')}<circle cx="85" cy="85" r="4.5" fill="#ff9f0a"/>`;
  }
  function paintCal() {
    const d = new Date(); const y = d.getFullYear(); const mo = d.getMonth();
    const first = new Date(y, mo, 1).getDay(); const days = new Date(y, mo + 1, 0).getDate();
    const dows = [...Array(7)].map((_, i) => new Date(2023, 0, 1 + i).toLocaleDateString(undefined, { weekday: 'narrow' }));
    let cells = dows.map((x) => `<span class="dow">${esc(x)}</span>`).join('');
    for (let i = 0; i < first; i++) cells += '<span class="dim">0</span>';
    for (let i = 1; i <= days; i++) cells += `<span class="${i === d.getDate() ? 'today' : ''}">${i}</span>`;
    $('#wCal').innerHTML = `<div class="mon">${esc(d.toLocaleDateString(undefined, { month: 'long' }))}</div><div class="grid">${cells}</div>`;
  }
  try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; const city = tz.split('/').pop().replace(/_/g, ' '); if (city && !/^(UTC|GMT|Etc)/.test(city)) $('#wCity').textContent = city; } catch (e) { /* keep "Your town" */ }
  let batLevel = 0.87;
  if (navigator.getBattery) navigator.getBattery().then((b) => { batLevel = b.level; paintBat(); b.addEventListener('levelchange', () => { batLevel = b.level; paintBat(); }); }).catch(() => {});
  function paintBat() { $('#batPct').textContent = `${Math.round(batLevel * 100)}%`; $('#batFill').setAttribute('width', String(Math.max(2, 17 * batLevel))); }
  tick(); paintCal(); paintBat();
  setInterval(tick, 1000);

  // December: the lock screen picture wears a Santa hat from the Shop.
  if (new Date().getMonth() === 11 && window.LucentAccessories) requestAnimationFrame(() => { try { window.LucentAccessories.apply($('#lkPic'), $('#lkPic .av'), ['santa'], { seed: 3 }); } catch (e) { /* decoration only */ } });

  // ------------------------------------------------------------------ wallpapers
  let current = null; let liveFrame = null; let visible = true;
  function setWall(id, quiet) {
    const w = BY[id]; if (!w || (current && current.id === id)) return;
    current = w;
    const layer = document.createElement('div');
    layer.style.backgroundImage = `url("${w.image}")`;
    if (w.live) {
      const f = document.createElement('iframe');
      f.title = `${w.name}, a live wallpaper`; f.loading = 'eager'; f.setAttribute('allow', 'autoplay');
      f.src = visible ? w.live : 'about:blank'; f.dataset.src = w.live;
      const ready = () => setTimeout(() => f.classList.add('ready'), 250);
      f.addEventListener('load', () => { if (f.src !== 'about:blank') setTimeout(ready, 900); });
      f._ready = ready;
      layer.appendChild(f);
      liveFrame = f;
    } else liveFrame = null;
    wall.appendChild(layer);
    requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('on')));
    const old = [...wall.children].filter((x) => x !== layer);
    setTimeout(() => old.forEach((x) => x.remove()), calm ? 50 : 1000);
    const hero = document.getElementById('hero'); if (hero) hero.style.setProperty('--glow', w.glow);
    $$('#picker button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === id)));
    $$('.lw .wp').forEach((b) => b.classList.toggle('on', b.dataset.w === id));
    if (!quiet && !vs.classList.contains('locked')) toast(w.live ? `${w.name} is live` : `${w.name}`, w.live ? 'A live wallpaper. Move the mouse over it.' : 'Wallpaper changed.');
  }
  window.addEventListener('message', (e) => {
    const m = e.data || {}; if (!m.lucent || !liveFrame || e.source !== liveFrame.contentWindow) return;
    if (m.lucent === 'ready') liveFrame._ready();
    if (m.lucent === 'ctx') openCtx(m.x, m.y);
    if (m.lucent === 'down') { closeMenus(); if (island.classList.contains('open')) setIsland(''); if (vs.classList.contains('locked')) unlock(); }
  });
  // Live wallpapers only run while the laptop is on screen.
  function setVisible(v) {
    if (v === visible) return; visible = v;
    if (!liveFrame) return;
    if (v && liveFrame.src === 'about:blank') { liveFrame.classList.remove('ready'); liveFrame.src = liveFrame.dataset.src; }
    try { liveFrame.contentWindow.postMessage({ lucent: v ? 'play' : 'pause' }, '*'); } catch (e) { /* not loaded */ }
  }
  if (window.IntersectionObserver) new IntersectionObserver((es) => setVisible(es[0].isIntersecting), { rootMargin: '80px' }).observe(screenEl);
  document.addEventListener('visibilitychange', () => setVisible(!document.hidden));

  // the row of thumbnails under the laptop
  const picker = document.getElementById('picker');
  if (picker) {
    (picker.querySelector('.row') || picker).insertAdjacentHTML('beforeend', WALLS.map((w) => `<button type="button" class="${w.live ? 'live' : ''}" data-w="${w.id}" style="background-image:url('${w.thumb}')" aria-label="${esc(w.name)}${w.live ? ', live' : ''}" title="${esc(w.name)}${w.live ? ' (live)' : ''}"></button>`).join(''));
    picker.addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (b) { setWall(b.dataset.w); if (vs.classList.contains('locked') && !coarse) { /* stay locked: the lock screen shows it too */ } } });
  }

  // ------------------------------------------------------------------ lock / unlock
  const notes = Object.fromEntries($$('[data-note]').map((n) => [n.dataset.note, n]));
  const done = new Set();
  function paintNotes() {
    const locked = vs.classList.contains('locked');
    for (const [k2, n] of Object.entries(notes)) {
      const show = k2 === 'lock' ? locked : !locked;
      n.classList.toggle('hide', !show);
      n.classList.toggle('done', done.has(k2));
    }
  }
  function mark(k2) {
    if (done.has(k2)) return;
    done.add(k2); paintNotes();
    const l = document.querySelector(`[data-todo="${k2}"]`); if (l) { l.classList.add('done'); const c = l.querySelector('input'); if (c) c.checked = true; }
  }
  function unlock() {
    if (!vs.classList.contains('locked')) return;
    vs.classList.remove('locked'); mark('lock'); paintNotes();
    setTimeout(() => { setIsland('peek', 'hello'); setTimeout(() => { if (island.classList.contains('peek') && !island.matches(':hover')) setIsland(''); }, 2600); }, calm ? 0 : 750);
  }
  function lock() { closeMenus(); setIsland(''); vs.classList.add('locked'); paintNotes(); }
  $('#lock').addEventListener('click', unlock);
  $('#lock').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); unlock(); } });

  // ------------------------------------------------------------------ the island
  let music = null; let musicOn = true; let islandMode = '';
  function setIsland(mode, why) {
    islandMode = mode;
    island.classList.toggle('peek', mode === 'peek'); island.classList.toggle('open', mode === 'open');
    if (mode === 'peek') paintPeek(why);
    if (mode === 'open') { paintOpen(); mark('notch'); }
  }
  function paintPeek(why) {
    const np = music && musicOn && music.src;
    if (np && why !== 'hello') {
      $('#isPeek').innerHTML = `<div class="np"><span class="art"></span><div><b>Afterglow</b><span>Lucent</span></div><div class="ctl"><button type="button" data-a="toggle" aria-label="${music.paused ? 'Play' : 'Pause'}">${music.paused ? ICON.play : ICON.pause}</button><button type="button" data-a="next" aria-label="Start again">${ICON.next}</button></div></div>`;
    } else {
      const d = new Date();
      $('#isPeek').innerHTML = `<div class="hello"><span><b>${why === 'hello' ? 'Welcome back' : 'Lucent'}</b><br>${esc(d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }))}</span><span>${Math.round(batLevel * 100)}% battery</span></div>`;
    }
  }
  function paintOpen() {
    const d = new Date(); const np = music && music.src;
    $('#isOpen').innerHTML = `<div class="np"><span class="art"></span><div><b>${np ? 'Afterglow' : 'Nothing playing'}</b><span>${np ? 'Lucent, original music' : 'Open Music in the Dock'}</span></div><div class="ctl"><button type="button" data-a="prev" aria-label="Start again">${ICON.prev}</button><button type="button" data-a="toggle" aria-label="Play or pause">${music && !music.paused ? ICON.pause : ICON.play}</button><button type="button" data-a="next" aria-label="Next">${ICON.next}</button></div></div>
      <div class="prog"><i id="isProg"></i></div>
      <div class="tiles"><div><b>${esc(d.toLocaleDateString(undefined, { weekday: 'long' }))}</b>${esc(d.toLocaleDateString(undefined, { day: 'numeric', month: 'long' }))}</div><div><b>${Math.round(batLevel * 100)}%</b>Battery</div><div><b>${esc(current ? (current.live ? 'Live' : 'Still') : '')}</b>${esc(current ? current.name : '')}</div></div>`;
    paintProg();
  }
  function paintProg() { const p = $('#isProg'); if (p && music && music.duration) p.style.width = `${(music.currentTime / music.duration) * 100}%`; const t = $('.mw .tl i'); if (t && music && music.duration) t.style.width = `${(music.currentTime / music.duration) * 100}%`; }
  let peekT = null;
  island.addEventListener('mouseenter', () => { clearTimeout(peekT); if (islandMode !== 'open' && !vs.classList.contains('locked')) { setIsland('peek'); mark('notch'); } });
  island.addEventListener('mouseleave', () => { clearTimeout(peekT); if (islandMode === 'peek') peekT = setTimeout(() => setIsland(''), 260); });
  island.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]');
    if (a) { e.stopPropagation(); musicAction(a.dataset.a); return; }
    if (islandMode !== 'open') setIsland('open');
  });
  island.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setIsland(islandMode === 'open' ? '' : 'open'); } if (e.key === 'Escape') setIsland(''); });

  // ------------------------------------------------------------------ music (an original track)
  function ensureMusic() {
    if (music) return music;
    music = new Audio(`assets/music/afterglow.mp3?${V}`); music.loop = true; music.volume = 0.7;
    music.addEventListener('play', paintMusic); music.addEventListener('pause', paintMusic);
    music.addEventListener('timeupdate', paintProg);
    return music;
  }
  function musicAction(a) {
    ensureMusic();
    if (a === 'toggle') { if (music.paused) music.play().catch(() => {}); else music.pause(); }
    if (a === 'next' || a === 'prev') { music.currentTime = 0; if (music.paused) music.play().catch(() => {}); }
  }
  function paintMusic() {
    const on = music && !music.paused;
    island.classList.toggle('live', !!music && musicOn);
    island.classList.toggle('playing', on);
    const run = $('[data-app="music"]', dock); if (run) run.classList.toggle('run', !!music);
    const mb = $('.mw .ctl .main'); if (mb) { mb.innerHTML = on ? ICON.pause : ICON.play; mb.setAttribute('aria-label', on ? 'Pause' : 'Play'); }
    if (islandMode === 'peek') paintPeek(); if (islandMode === 'open') paintOpen();
  }

  // ------------------------------------------------------------------ dock
  dock.innerHTML = DOCK.map((d) => (d ? `<button type="button" class="it${d[0] === 'lucent' ? ' run' : ''}" data-app="${d[0]}" aria-label="${d[1]}"><img src="${d[2]}" alt="" draggable="false"><span class="tip">${d[1]}</span></button>` : '<span class="sep"></span>')).join('');
  let dockSize = 58; let magnify = !coarse; let mouseX = null; let raf = 0;
  function mag() {
    raf = 0;
    for (const it of $$('.it', dock)) {
      let s = 1;
      if (magnify && mouseX != null) {
        const r = it.getBoundingClientRect(); const c = (r.left + r.right) / 2;
        const range = 170 * k; const d = Math.abs(mouseX - c);
        s = 1 + 0.7 * Math.max(0, Math.cos(Math.min(1, d / range) * Math.PI / 2));
      }
      it.style.transform = s > 1.001 ? `scale(${s.toFixed(3)})` : '';
      it.style.margin = s > 1.001 ? `0 ${((s - 1) * dockSize / 2).toFixed(1)}px` : '';
    }
  }
  dock.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mouseX = e.clientX; if (!raf) raf = requestAnimationFrame(mag); });
  dock.addEventListener('pointerleave', () => { mouseX = null; if (!raf) raf = requestAnimationFrame(mag); });
  dock.addEventListener('click', (e) => {
    const it = e.target.closest('.it'); if (!it) return;
    const app = it.dataset.app;
    if (app === 'trash') { dock.classList.remove('shake'); void dock.offsetWidth; dock.classList.add('shake'); toast('Trash', 'Nothing in here. It’s a brand-new Mac.'); return; }
    it.classList.remove('bounce'); void it.offsetWidth; it.classList.add('bounce');
    mark('dock');
    if (app === 'lucent') openWin('lucent', it);
    else if (app === 'music') { openWin('music', it); ensureMusic(); if (music.paused) music.play().catch(() => {}); }
    else if (app === 'notes') openWin('notes', it);
    else if (app === 'photos') openWin('lucent', it, 'walls');
    else setTimeout(() => toast(it.getAttribute('aria-label'), 'This one isn’t part of the demo. Try Lucent, Music or Notes.'), 500);
  });

  // ------------------------------------------------------------------ windows
  const wins = $('#wins'); let z = 10; const open = {};
  function openWin(kind, fromEl, tab) {
    if (open[kind]) { open[kind].style.zIndex = ++z; if (tab && kind === 'lucent') showTab(tab); return; }
    const el = document.createElement('div');
    el.className = `win ${kind === 'lucent' ? 'lw' : kind === 'music' ? 'mw' : 'nw light'}`;
    const title = { lucent: 'Lucent', music: 'Music', notes: 'Notes' }[kind];
    el.innerHTML = `<div class="bar"><button class="dot" type="button" aria-label="Close"></button><button class="dot y" type="button" aria-label="Minimise"></button><button class="dot g" type="button" aria-label="Zoom" tabindex="-1"></button><span class="t">${title}</span></div><div class="content"></div>`;
    const size = { lucent: [860, 548], music: [360, 560], notes: [330, 380] }[kind];
    const pos = { lucent: [(W - size[0]) / 2, 120], music: [960, 150], notes: [300, 170] }[kind];
    el.style.left = `${pos[0]}px`; el.style.top = `${pos[1]}px`; el.style.zIndex = ++z;
    if (fromEl) { const r = fromEl.getBoundingClientRect(); const v = vs.getBoundingClientRect(); el.style.setProperty('--ox', `${((r.left + r.width / 2 - v.left) / k - pos[0]).toFixed(0)}px`); el.style.setProperty('--oy', `${((r.top - v.top) / k - pos[1]).toFixed(0)}px`); }
    wins.appendChild(el); open[kind] = el;
    const c = $('.content', el);
    if (kind === 'lucent') { c.innerHTML = lucentHTML(); showTab(tab || 'walls'); }
    if (kind === 'music') { c.innerHTML = `<div class="cover"><img src="assets/logo.svg?v=240" alt=""></div><div class="meta"><b>Afterglow</b><span>Lucent, original music</span></div><div class="tl"><i></i></div><div class="ctl"><button type="button" data-a="prev" aria-label="Start again">${ICON.prev}</button><button type="button" class="main" data-a="toggle" aria-label="Play">${ICON.play}</button><button type="button" data-a="next" aria-label="Next">${ICON.next}</button></div>`; paintMusic(); }
    if (kind === 'notes') {
      const T = [['lock', 'Unlock the screen'], ['notch', 'Hover the notch, then click it'], ['widget', 'Drag a widget somewhere else'], ['dock', 'Open something from the Dock'], ['walls', 'Change the wallpaper in Lucent'], ['right', 'Right-click the desktop']];
      c.innerHTML = `<div class="body"><h5>Things to try</h5>${T.map(([id, t]) => `<label class="${done.has(id) ? 'done' : ''}" data-todo="${id}"><input type="checkbox" ${done.has(id) ? 'checked' : ''} tabindex="-1"><span>${t}</span></label>`).join('')}</div>`;
    }
    el.addEventListener('pointerdown', () => { el.style.zIndex = ++z; });
    el.addEventListener('click', onWinClick);
    $('.dot', el).onclick = () => closeWin(kind); $('.dot.y', el).onclick = () => closeWin(kind);
    drag($('.bar', el), el, { minY: 34 });
    if (kind === 'notes') $('[data-app="notes"]', dock).classList.add('run');
  }
  function closeWin(kind) {
    const el = open[kind]; if (!el) return; delete open[kind];
    el.classList.add('closing'); setTimeout(() => el.remove(), 280);
    if (kind === 'notes') $('[data-app="notes"]', dock).classList.remove('run');
    if (kind === 'music' && music) { music.pause(); music.removeAttribute('src'); music.load(); music = null; island.classList.remove('live', 'playing'); $('[data-app="music"]', dock).classList.remove('run'); if (islandMode) setIsland(islandMode); }
  }
  function lucentHTML() {
    const grid = (xs) => `<div class="grid">${xs.map((w) => `<button type="button" class="wp${current && current.id === w.id ? ' on' : ''}" data-w="${w.id}" style="background-image:url('${w.thumb}')" aria-label="${esc(w.name)}">${w.live ? '<i>Live</i>' : ''}<span>${esc(w.name)}</span></button>`).join('')}</div>`;
    return `<div class="head"><img src="assets/icon-64.png?v=240" alt=""><b>Lucent</b><div class="tabs" role="tablist"><button type="button" role="tab" data-tab="walls">Wallpapers</button><button type="button" role="tab" data-tab="dock">Dock</button><button type="button" role="tab" data-tab="island">Island</button><button type="button" role="tab" data-tab="widgets">Widgets</button></div></div>
      <div class="pane" data-pane="walls"><h4>Live and interactive</h4>${grid(WALLS.filter((w) => w.live))}<h4 style="margin-top:20px">Stills</h4>${grid(WALLS.filter((w) => !w.live))}</div>
      <div class="pane" data-pane="dock" hidden><div class="opts">
        <div class="opt"><div><b>Look</b><span>Glass, dark or no background at all</span></div><div class="seg" data-set="dockLook"><button type="button" data-v="">Glass</button><button type="button" data-v="dark">Dark</button><button type="button" data-v="clear">Clear</button></div></div>
        <div class="opt"><div><b>Icon size</b><span>How big the Dock is</span></div><div class="seg" data-set="dockSize"><button type="button" data-v="48">Small</button><button type="button" data-v="58">Medium</button><button type="button" data-v="68">Large</button></div></div>
        <div class="opt"><div><b>Magnify</b><span>Icons grow under the pointer</span></div><button type="button" class="tog" role="switch" data-set="magnify"></button></div>
      </div></div>
      <div class="pane" data-pane="island" hidden><div class="opts">
        <div class="opt"><div><b>Shape</b><span>Wrap the notch, or float as a pill</span></div><div class="seg" data-set="islandShape"><button type="button" data-v="">Notch</button><button type="button" data-v="pill">Pill</button></div></div>
        <div class="opt"><div><b>Show music</b><span>Album art and a level meter beside the notch</span></div><button type="button" class="tog" role="switch" data-set="musicOn"></button></div>
      </div></div>
      <div class="pane" data-pane="widgets" hidden><div class="opts">
        <div class="opt"><div><b>Clock</b><span>An analogue clock</span></div><button type="button" class="tog" role="switch" data-set="w-clock"></button></div>
        <div class="opt"><div><b>Weather</b><span>Today’s weather</span></div><button type="button" class="tog" role="switch" data-set="w-weather"></button></div>
        <div class="opt"><div><b>Calendar</b><span>This month</span></div><button type="button" class="tog" role="switch" data-set="w-cal"></button></div>
      </div></div>`;
  }
  function showTab(tab) {
    const el = open.lucent; if (!el) return;
    $$('[data-tab]', el).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    $$('[data-pane]', el).forEach((p) => { p.hidden = p.dataset.pane !== tab; });
    paintSettings();
  }
  const S = { dockLook: '', dockSize: '58', magnify: !coarse, islandShape: '', musicOn: true, 'w-clock': true, 'w-weather': true, 'w-cal': true };
  function paintSettings() {
    const el = open.lucent; if (!el) return;
    $$('.seg', el).forEach((g) => $$('button', g).forEach((b) => b.setAttribute('aria-pressed', String(String(S[g.dataset.set]) === b.dataset.v))));
    $$('.tog', el).forEach((t) => t.setAttribute('aria-checked', String(!!S[t.dataset.set])));
  }
  function applySettings() {
    dock.classList.toggle('dark', S.dockLook === 'dark'); dock.classList.toggle('clear', S.dockLook === 'clear');
    dockSize = +S.dockSize; $$('.it', dock).forEach((it) => { it.style.width = `${dockSize}px`; it.style.height = `${dockSize}px`; });
    magnify = !!S.magnify; mag();
    island.classList.toggle('pill', S.islandShape === 'pill');
    musicOn = !!S.musicOn; island.classList.toggle('live', !!music && musicOn);
    $('.w-clock').classList.toggle('off', !S['w-clock']); $('.w-weather').classList.toggle('off', !S['w-weather']); $('.w-cal').classList.toggle('off', !S['w-cal']);
    paintSettings();
  }
  function onWinClick(e) {
    const t = e.target.closest('[data-tab],[data-w],.seg button,.tog,[data-a]'); if (!t) return;
    if (t.dataset.tab) return showTab(t.dataset.tab);
    if (t.dataset.w) { setWall(t.dataset.w); mark('walls'); return; }
    if (t.dataset.a) return musicAction(t.dataset.a);
    if (t.classList.contains('tog')) { S[t.dataset.set] = !S[t.dataset.set]; return applySettings(); }
    const g = t.closest('.seg'); if (g) { S[g.dataset.set] = t.dataset.v; applySettings(); }
  }

  // ------------------------------------------------------------------ dragging (windows by their bar, widgets anywhere)
  function drag(handle, el, o = {}) {
    handle.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      e.preventDefault();
      const p0 = at(e); const x0 = parseFloat(el.style.left) || 0; const y0 = parseFloat(el.style.top) || 0;
      const w = el.offsetWidth; const h = el.offsetHeight; let moved = false;
      handle.setPointerCapture(e.pointerId);
      el.classList.add('drag');
      const mv = (ev) => {
        const p = at(ev); const dx = p.x - p0.x; const dy = p.y - p0.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
        el.style.left = `${Math.max(-w + 80, Math.min(W - 80, x0 + dx))}px`;
        el.style.top = `${Math.max(o.minY || 40, Math.min(H - (o.minBottom || 60), y0 + dy))}px`;
      };
      const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); el.classList.remove('drag'); if (moved && o.onMoved) o.onMoved(); };
      handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
    });
  }
  $$('.widget').forEach((w) => drag(w, w, { minY: 40, minBottom: 140, onMoved: () => mark('widget') }));

  // ------------------------------------------------------------------ menus, right-click, notifications
  let menu = null;
  function closeMenus() { if (menu) { menu.remove(); menu = null; } $$('.menubar .mi').forEach((m) => m.classList.remove('open')); }
  function showMenu(x, y, items) {
    closeMenus();
    menu = document.createElement('div'); menu.className = 'ctx'; menu.setAttribute('role', 'menu');
    menu.innerHTML = items.map((it) => (it ? `<button type="button" role="menuitem" data-m="${it[0]}">${it[1]}</button>` : '<hr>')).join('');
    $('#desk').appendChild(menu);
    const w = menu.offsetWidth; const h = menu.offsetHeight;
    menu.style.left = `${Math.min(x, W - w - 8)}px`; menu.style.top = `${Math.min(y, H - h - 8)}px`;
    menu.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m; closeMenus(); runMenu(m); });
    const first = $('button', menu); if (first && !coarse) first.focus({ preventScroll: true });
  }
  function openCtx(x, y) {
    if (vs.classList.contains('locked')) return;
    mark('right');
    showMenu(x, y, [['change', 'Change Wallpaper…'], ['next', 'Next Wallpaper'], null, ['widgets', 'Edit Widgets…'], ['dock', 'Dock Settings…'], null, ['lock', 'Lock Screen']]);
  }
  function runMenu(m) {
    if (m === 'change') openWin('lucent', null, 'walls');
    if (m === 'next') { const i = WALLS.indexOf(current); setWall(WALLS[(i + 1) % WALLS.length].id); }
    if (m === 'widgets') openWin('lucent', null, 'widgets');
    if (m === 'dock') openWin('lucent', null, 'dock');
    if (m === 'island') openWin('lucent', null, 'island');
    if (m === 'lock') lock();
    if (m === 'about') openWin('lucent', null, 'walls');
    if (m === 'quit') toast('Lucent', 'It’s a demo, so Lucent stays open. On your Mac it lives in the menu bar.');
  }
  wall.addEventListener('contextmenu', (e) => { e.preventDefault(); const p = at(e); openCtx(p.x, p.y); });
  $('#desk').addEventListener('contextmenu', (e) => { if (e.target.closest('.win,.dock,.menubar,.widget,.ctx')) return; e.preventDefault(); const p = at(e); openCtx(p.x, p.y); });
  $('#menubar').addEventListener('click', (e) => {
    const mi = e.target.closest('.mi'); if (!mi) return;
    if (mi.dataset.menu === 'lucent') { const p = at(e); showMenu(Math.max(8, p.x - 20), 34, [['about', 'About Lucent'], null, ['change', 'Change Wallpaper…'], ['island', 'Island Settings…'], ['dock', 'Dock Settings…'], null, ['lock', 'Lock Screen'], ['quit', 'Quit Lucent']]); mi.classList.add('open'); }
  });
  vs.addEventListener('pointerdown', (e) => {
    if (menu && !e.target.closest('.ctx,.menubar .mi')) closeMenus();
    if (islandMode === 'open' && !e.target.closest('.island')) setIsland('');
  });
  vs.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenus(); if (islandMode) setIsland(''); } });
  let toastT = null;
  function toast(title, body) {
    const t = $('#toast');
    t.innerHTML = `<img src="assets/icon-64.png?v=240" alt=""><div><b>${esc(title)}</b>${esc(body || '')}</div>`;
    t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200);
  }

  // ------------------------------------------------------------------ go
  setWall('halo', true);
  paintNotes();
  window.LucentMac = { setWall, unlock, lock, walls: WALLS };
})();
