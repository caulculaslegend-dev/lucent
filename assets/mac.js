/* The MacBook on the Lucent website: a small, working copy of a Mac running Lucent.
   Unlock it, hover and click the island around the notch, drag the widgets, magnify the Dock, open Lucent
   from the Dock to change the wallpaper or restyle the Dock and island, play music, right-click the desktop.
   The live wallpapers are separate web pages (walls/live/*.html) shown in an iframe, the same way Lucent
   shows website wallpapers. The whole screen is laid out at 1440×900 and scaled to fit the laptop. */
(function () {
  'use strict';
  const screenEl = document.getElementById('screen');
  if (!screenEl) return;
  const V = 'v=251';
  const W = (window.LUCENT_SCREEN && window.LUCENT_SCREEN.w) || 1440; const H = (window.LUCENT_SCREEN && window.LUCENT_SCREEN.h) || 900;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const WALLS = [
    { id: 'halo', name: 'Halo', live: 'walls/live/halo.html', glow: '#5a4fd0' },
    { id: 'fluid', name: 'Fluid', live: 'walls/live/fluid.html', glow: '#a456d6', touch: true },
    { id: 'net', name: 'Neon net', live: 'walls/live/net.html', glow: '#ff3f81', touch: true },
    { id: 'globe', name: 'Night globe', live: 'walls/live/globe.html', glow: '#3fd2ff' },
    { id: 'clouds', name: 'Above the clouds', live: 'walls/live/clouds.html', glow: '#5fb8dc' },
    { id: 'lagoon', name: 'Lagoon', live: 'walls/live/lagoon.html', glow: '#2fb7a6' },
    { id: 'haze', name: 'Pink haze', live: 'walls/live/haze.html', glow: '#dd4cf2' },
    { id: 'rings', name: 'Orbit rings', live: 'walls/live/rings.html', glow: '#5ad1ff' },
    { id: 'flock', name: 'Night flock', live: 'walls/live/flock.html', glow: '#3a5be0', touch: true },
    { id: 'embers', name: 'Ember field', live: 'walls/live/embers.html', glow: '#ff8a2a' },
    { id: 'tide', name: 'Midnight tide', live: 'walls/live/tide.html', glow: '#1f6fd0' },
    { id: 'ripple', name: 'Violet ripple', live: 'walls/live/ripple.html', glow: '#8f7bff' },
    { id: 'contours', name: 'Contours', live: 'walls/live/contours.html', glow: '#4fb7a6' },
    { id: 'game-elden', name: 'Erdtree', glow: '#d8b45a' },
    { id: 'game-mc', name: 'Minecraft valley', glow: '#79b45b' },
    { id: 'game-forza', name: 'Sakura drive', glow: '#ff8fb3' },
    { id: 'game-gta', name: 'Vice City', glow: '#ff5fb8' },
    { id: 'game-halo', name: 'Halo', glow: '#6aa8ff' },
    { id: 'game-spider', name: 'Spider-Man', glow: '#ff3b5c' },
    { id: 'game-rdr2', name: 'Red Dead', glow: '#d7834a' },
    { id: 'game-pubg', name: 'Battlegrounds', glow: '#ffb347' },
    { id: 'game-forza6', name: 'Neon drive', glow: '#5ef0ff' },
    { id: 'game-mchive', name: 'Minecraft hive', glow: '#ffd34d' },
    { id: 'game-gta5', name: 'Los Santos', glow: '#ff9d5c' },
    { id: 'game-mctaiga', name: 'Minecraft taiga', glow: '#7fb3ff' },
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
  const IC = (n) => `assets/dock2/${n}.png?${V}`;
  const DOCK = [['lucent', 'Lucent', 'assets/icon-256.png?v=240'], ['files', 'Finder', IC('finder')], ['browser', 'Safari', IC('safari')], ['chat', 'Messages', IC('messages')], ['music', 'Music', IC('music')], ['photos', 'Photos', IC('photos')], ['notes', 'Notes', IC('notes')], ['terminal', 'Terminal', IC('terminal')], ['games', 'Games', IC('games')], null, ['downloads', 'Downloads', IC('downloads')], ['trash', 'Trash', IC('trash')]];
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
      <div class="widget w-cal" data-w="cal" style="left:${W - 274}px;top:66px" id="wCal"></div>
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
  let current = null; let liveFrame = null; let visible = true; let beforeVideo = null; let vidEl = null;
  // A wallpaper is one of WALLS (by id) or, from the app window, any picture, web page or video.
  function setWall(id, quiet) { const w = typeof id === 'string' ? BY[id] : id; if (w) setWallObj(w, quiet); }
  function setWallObj(w, quiet) {
    if (!w || (current && current.id === w.id)) return;
    if (!w.video && current && current.video) { /* leaving a video */ } else if (w.video && current && !current.video) beforeVideo = current;
    current = w;
    // Stop the wallpaper that is leaving before the new one starts: two live canvases at once is the
    // main reason the MacBook used to stutter when clicking through the picker.
    for (const old of [...wall.children]) {
      const f = old.querySelector('iframe');
      if (f) { try { f.contentWindow.postMessage({ lucent: 'pause' }, '*'); } catch (e) { /* already gone */ } }
    }
    const layer = document.createElement('div');
    if (w.image) layer.style.backgroundImage = `url("${w.image}")`;
    liveFrame = null; vidEl = null;
    const page = w.live || w.url;
    if (page) {
      const f = document.createElement('iframe');
      f.title = `${w.name}, a live wallpaper`; f.loading = 'eager'; f.setAttribute('allow', 'autoplay');
      f.setAttribute('referrerpolicy', 'no-referrer');
      f.src = visible ? page : 'about:blank'; f.dataset.src = page;
      const ready = () => setTimeout(() => f.classList.add('ready'), window.LUCENT_FAST_READY ? 0 : 250);
      f.addEventListener('load', () => { if (f.src !== 'about:blank') setTimeout(ready, window.LUCENT_FAST_READY ? 0 : w.url ? 300 : 900); });
      f._ready = ready;
      layer.appendChild(f);
      liveFrame = f;
      if (w.url && !w.image) layer.style.background = '#101014';
    } else if (w.video) {
      const v = document.createElement('video');
      Object.assign(v, { src: (window.LUCENT_VIDEO_MAP && window.LUCENT_VIDEO_MAP(w.video)) || w.video, autoplay: visible, loop: true, muted: true, playsInline: true }); v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); if (!visible) v.pause();
      v.className = 'ready'; layer.appendChild(v); vidEl = v;
      v.play().catch(() => {});
    }
    wall.appendChild(layer);
    requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('on')));
    const old = [...wall.children].filter((x) => x !== layer);
    setTimeout(() => old.forEach((x) => x.remove()), calm ? 50 : 260);
    const hero = document.getElementById('hero'); if (hero && w.glow) hero.style.setProperty('--glow', w.glow);
    $$('#picker button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === w.id)));
    island.classList.toggle('yt', !!w.yt); paintMusic();
    if (!quiet && !vs.classList.contains('locked')) {
      if (w.yt) toast(`${w.name}`, `Playing on your wallpaper from ${w.channel || 'YouTube'}. The island shows it.`);
      else toast(w.live || w.url ? `${w.name} is live` : `${w.name}`, w.live ? 'A live wallpaper. Move the mouse over it.' : w.url ? 'A website as your wallpaper.' : 'Wallpaper changed.');
    }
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
    if (vidEl) { try { if (v) vidEl.play().catch(() => {}); else vidEl.pause(); } catch (e) {} }
    if (!liveFrame) return;
    if (v && liveFrame.src === 'about:blank') { liveFrame.classList.remove('ready'); liveFrame.src = liveFrame.dataset.src; }
    try { liveFrame.contentWindow.postMessage({ lucent: v ? 'play' : 'pause' }, '*'); } catch (e) { /* not loaded */ }
  }
  if (window.IntersectionObserver) new IntersectionObserver((es) => setVisible(es[0].isIntersecting), { rootMargin: '0px 0px -35% 0px', threshold: 0.01 }).observe(screenEl);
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
  const ytOn = () => !!(current && current.yt && vidEl);
  function paintPeek(why) {
    if (why === 'game' || why === 'resume') {
      $('#isPeek').innerHTML = `<div class="hello"><span><b>${why === 'game' ? 'Game on' : 'Back to the desktop'}</b><br>${why === 'game' ? 'Your wallpaper is paused while you play' : 'Your wallpaper is playing again'}</span><span class="pz">${why === 'game' ? ICON.pause : ICON.play}</span></div>`;
      return;
    }
    if (ytOn() && why !== 'hello') {
      $('#isPeek').innerHTML = `<div class="np"><span class="art yt"></span><div><b>${esc(current.name)}</b><span>${esc(current.channel || 'YouTube')} · on your wallpaper</span></div><div class="ctl"><button type="button" data-a="toggle" aria-label="Play or pause">${vidEl.paused ? ICON.play : ICON.pause}</button></div></div>`;
      return;
    }
    const np = music && musicOn && music.src;
    if (np && why !== 'hello') {
      $('#isPeek').innerHTML = `<div class="np"><span class="art"></span><div><b>Afterglow</b><span>Lucent</span></div><div class="ctl"><button type="button" data-a="toggle" aria-label="${music.paused ? 'Play' : 'Pause'}">${music.paused ? ICON.play : ICON.pause}</button><button type="button" data-a="next" aria-label="Start again">${ICON.next}</button></div></div>`;
    } else {
      const d = new Date();
      $('#isPeek').innerHTML = `<div class="hello"><span><b>${why === 'hello' ? 'Welcome back' : 'Lucent'}</b><br>${esc(d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }))}</span><span>${Math.round(batLevel * 100)}% battery</span></div>`;
    }
  }
  function paintOpen() {
    const d = new Date(); const np = music && music.src; const y = !np && ytOn();
    const playing = np ? !music.paused : y ? !vidEl.paused : false;
    $('#isOpen').innerHTML = `<div class="np"><span class="art${y ? ' yt' : ''}"></span><div><b>${esc(np ? 'Afterglow' : y ? current.name : 'Nothing playing')}</b><span>${esc(np ? 'Lucent, original music' : y ? `${current.channel || 'YouTube'} · on your wallpaper` : 'Open Music in the Dock')}</span></div><div class="ctl"><button type="button" data-a="prev" aria-label="Start again">${ICON.prev}</button><button type="button" data-a="toggle" aria-label="Play or pause">${playing ? ICON.pause : ICON.play}</button><button type="button" data-a="next" aria-label="Next">${ICON.next}</button></div></div>
      <div class="prog"><i id="isProg"></i></div>
      <div class="tiles"><div><b>${esc(d.toLocaleDateString(undefined, { weekday: 'long' }))}</b>${esc(d.toLocaleDateString(undefined, { day: 'numeric', month: 'long' }))}</div><div><b>${Math.round(batLevel * 100)}%</b>Battery</div><div><b>${esc(current ? (current.yt ? 'Video' : current.live || current.url ? 'Live' : 'Still') : '')}</b>${esc(current ? current.name : '')}</div></div>`;
    paintProg();
  }
  function paintProg() { const p = $('#isProg'); if (p && !music && ytOn() && vidEl.duration) p.style.width = `${(vidEl.currentTime / vidEl.duration) * 100}%`; if (p && music && music.duration) p.style.width = `${(music.currentTime / music.duration) * 100}%`; const t = $('.mw .tl i'); if (t && music && music.duration) t.style.width = `${(music.currentTime / music.duration) * 100}%`; }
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
    if (ytOn() && !music) { if (a === 'toggle') { if (vidEl.paused) vidEl.play().catch(() => {}); else vidEl.pause(); } else vidEl.currentTime = 0; paintMusic(); return; }
    ensureMusic();
    if (a === 'toggle') { if (music.paused) music.play().catch(() => {}); else music.pause(); }
    if (a === 'next' || a === 'prev') { music.currentTime = 0; if (music.paused) music.play().catch(() => {}); }
  }
  function paintMusic() {
    const on = (music && !music.paused) || (ytOn() && !vidEl.paused);
    island.classList.toggle('live', (!!music && musicOn) || ytOn());
    island.classList.toggle('playing', !!on);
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
    if (app === 'downloads') { toggleStack(it); return; }
    if (app === 'music') { openWin('music', it); ensureMusic(); if (music.paused) music.play().catch(() => {}); return; }
    openWin(app, it);
  });

  // ------------------------------------------------------------------ windows
  const wins = $('#wins'); let z = 10; const open = {};
  const APPS = {
    lucent: { title: 'Lucent — a small preview of the app', cls: 'lw2', size: [1120, 730], pos: [Math.round((W - 1120) / 2), 52] },
    music: { title: 'Music', cls: 'mw', size: [360, 560], pos: [960, 150] },
    notes: { title: 'Notes', cls: 'nw light', size: [330, 380], pos: [300, 170] },
    chat: { title: 'Messages', cls: 'cw', size: [400, 590], pos: [940, 92] },
    files: { title: 'Files', cls: 'fw', size: [760, 470], pos: [200, 150] },
    browser: { title: 'Browser', cls: 'bw', size: [940, 600], pos: [250, 96] },
    photos: { title: 'Photos', cls: 'pw', size: [800, 520], pos: [280, 130] },
    terminal: { title: 'Terminal', cls: 'tw', size: [700, 400], pos: [360, 200] },
    games: { title: 'Games', cls: 'gw', size: [520, 560], pos: [460, 110] }
  };
  function openWin(kind, fromEl, tab) {
    const A = APPS[kind]; if (!A) return;
    if (open[kind]) { open[kind].style.zIndex = ++z; if (tab && kind === 'lucent') appGo(tab); return; }
    const el = document.createElement('div');
    el.className = `win ${A.cls}`; el.dataset.kind = kind;
    el.innerHTML = `<div class="bar"><button class="dot" type="button" aria-label="Close"></button><button class="dot y" type="button" aria-label="Minimise"></button><button class="dot g" type="button" aria-label="Zoom" tabindex="-1"></button><span class="t">${esc(A.title)}</span></div><div class="content"></div>`;
    const [x, y] = A.pos;
    el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.width = `${A.size[0]}px`; if (kind !== 'music' && kind !== 'notes') el.style.height = `${A.size[1]}px`; el.style.zIndex = ++z;
    if (fromEl) { const r = fromEl.getBoundingClientRect(); const v = vs.getBoundingClientRect(); el.style.setProperty('--ox', `${((r.left + r.width / 2 - v.left) / k - x).toFixed(0)}px`); el.style.setProperty('--oy', `${((r.top - v.top) / k - y).toFixed(0)}px`); }
    wins.appendChild(el); open[kind] = el;
    const c = $('.content', el);
    BUILD[kind](c, el, tab);
    el.addEventListener('pointerdown', () => { el.style.zIndex = ++z; });
    el.addEventListener('click', onWinClick);
    $('.dot', el).onclick = () => closeWin(kind); $('.dot.y', el).onclick = () => closeWin(kind);
    drag($('.bar', el), el, { minY: 34 });
    const d = $(`[data-app="${kind}"]`, dock); if (d && kind !== 'lucent') d.classList.add('run');
  }
  function closeWin(kind) {
    const el = open[kind]; if (!el) return; delete open[kind];
    el.classList.add('closing'); setTimeout(() => el.remove(), 280);
    const d = $(`[data-app="${kind}"]`, dock); if (d && kind !== 'lucent') d.classList.remove('run');
    if (kind === 'music' && music) { music.pause(); music.removeAttribute('src'); music.load(); music = null; island.classList.remove('live', 'playing'); if (islandMode) setIsland(islandMode); }
    if (kind === 'games') gameStop();
    if (kind === 'chat') chatStop();
    if (kind === 'terminal') termStop();
  }

  // ---- Lucent: the real app's window, running in this page (app/index.html)
  let appFrame = null;
  function appGo(tab) { if (appFrame) { const go = { walls: 'home', dock: 'settings', island: 'settings', widgets: 'widgets' }[tab] || tab; try { appFrame.contentWindow.postMessage({ lucentHost: 1, go }, '*'); } catch (e) { /* loading */ } } }
  const BUILD = {
    lucent(c, el, tab) {
      c.innerHTML = '<div class="appwrap"><div class="apploading"><img src="assets/icon-256.png?v=240" alt=""><span>Opening Lucent…</span></div><iframe title="Lucent, a small preview of the app" src="app/index.html?v=253" loading="eager"></iframe></div>';
      appFrame = $('iframe', c);
      appFrame.addEventListener('load', () => { c.querySelector('.apploading').classList.add('gone'); if (tab && tab !== 'walls') setTimeout(() => appGo(tab), 600); });
    },
    music(c) { c.innerHTML = `<div class="cover"><img src="assets/logo.svg?v=240" alt=""></div><div class="meta"><b>Afterglow</b><span>Lucent, original music</span></div><div class="tl"><i></i></div><div class="ctl"><button type="button" data-a="prev" aria-label="Start again">${ICON.prev}</button><button type="button" class="main" data-a="toggle" aria-label="Play">${ICON.play}</button><button type="button" data-a="next" aria-label="Next">${ICON.next}</button></div>`; paintMusic(); },
    notes(c) {
      const T = [['lock', 'Unlock the screen'], ['notch', 'Hover the notch, then click it'], ['widget', 'Drag a widget somewhere else'], ['dock', 'Open something from the Dock'], ['walls', 'Change the wallpaper in Lucent'], ['right', 'Right-click the desktop']];
      c.innerHTML = `<div class="body"><h5>Things to try</h5>${T.map(([id, t]) => `<label class="${done.has(id) ? 'done' : ''}" data-todo="${id}"><input type="checkbox" ${done.has(id) ? 'checked' : ''} tabindex="-1"><span>${t}</span></label>`).join('')}</div>`;
    },
    chat: buildChat,
    files: buildFiles,
    browser: buildBrowser,
    photos: buildPhotos,
    terminal: buildTerminal,
    games: buildGames
  };

  // Messages from the app window: set the wallpaper, show a notification, close.
  window.addEventListener('message', (e) => {
    const m = e.data || {}; if (!m.lucentApp || !appFrame || e.source !== appFrame.contentWindow) return;
    if (m.type === 'wall') {
      if (m.restore) { if (beforeVideo) setWallObj(beforeVideo, true); return; }
      if (m.clear) return;
      mark('walls');
      if (m.live && BY[m.live]) return setWall(m.live);
      if (m.video) return setWallObj({ id: `vid:${m.name}`, name: m.name, video: m.video, yt: !!m.yt, channel: m.channel });
      if (m.url) return setWallObj({ id: `url:${m.url}`, name: m.name || new URL(m.url).hostname, url: m.url, yt: !!m.yt, channel: m.channel });
      if (m.image) return setWallObj({ id: `img:${m.image}`, name: m.name || 'Wallpaper', image: m.image });
    }
    if (m.type === 'toast') toast(m.title || 'Lucent', m.body || '');
    if (m.type === 'close') closeWin('lucent');
  });

  // ---- Messages: a sample group chat
  const PEOPLE = { maya: ['Maya', '#ff6b9a'], jay: ['Jay', '#4fa3ff'], leo: ['Leo', '#35c47a'], ava: ['Ava', '#b07bff'] };
  const SCRIPT = [
    ['maya', 'ok who made their desktop MOVE 😭'],
    ['jay', 'lucent. the island around the notch is actually so clean'],
    ['maya', 'wait it shows what i’m playing?? 🔥'],
    ['leo', 'i put a youtube video on as my wallpaper and it just keeps playing behind everything'],
    ['ava', 'the dock with widgets in it >>> mine has the weather and a timer now'],
    ['jay', 'and it’s free??'],
    ['leo', 'send your setup link'],
    ['ava', { link: 'Ava’s desktop', sub: 'Lucent page · wallpaper, dock and profile card' }],
    ['maya', 'the santa hat on your card 💀💀'],
    ['jay', 'downloading rn']
  ];
  const REPLIES = [['maya', 'fr 😭'], ['leo', 'ok that’s hard'], ['ava', 'send your lucent link'], ['jay', 'the island tho'], ['maya', 'which wallpaper is that'], ['leo', 'live wallpapers on a mac finally']];
  let chatT = []; let chatN = 0;
  function chatStop() { chatT.forEach(clearTimeout); chatT = []; }
  function bubble(who, msg) {
    const box = $('.ch-body', open.chat); if (!box) return;
    const me = who === 'me'; const p = PEOPLE[who];
    const row = document.createElement('div'); row.className = `ch-row${me ? ' me' : ''}`;
    const body = typeof msg === 'string' ? `<div class="bub">${esc(msg)}</div>` : `<button type="button" class="bub link" data-a="page"><b>${esc(msg.link)}</b><span>${esc(msg.sub)}</span></button>`;
    row.innerHTML = me ? body : `<span class="ch-av" style="background:${p[1]}">${p[0][0]}</span><div><span class="ch-name">${p[0]}</span>${body}</div>`;
    box.appendChild(row); box.scrollTop = box.scrollHeight;
  }
  function typing(who, ms, then) {
    const box = $('.ch-body', open.chat); if (!box) return;
    const t = document.createElement('div'); t.className = 'ch-row typing'; t.innerHTML = `<span class="ch-av" style="background:${PEOPLE[who][1]}">${PEOPLE[who][0][0]}</span><div class="bub dots"><i></i><i></i><i></i></div>`;
    box.appendChild(t); box.scrollTop = box.scrollHeight;
    chatT.push(setTimeout(() => { t.remove(); then(); }, ms));
  }
  function buildChat(c) {
    c.innerHTML = `<div class="ch-head"><span class="ch-grp">${['maya', 'jay', 'leo'].map((w) => `<i style="background:${PEOPLE[w][1]}">${PEOPLE[w][0][0]}</i>`).join('')}</span><div><b>desk setups 🖥️</b><span>Maya, Jay, Leo and Ava · a sample chat</span></div></div>
      <div class="ch-body" role="log" aria-live="polite"></div>
      <form class="ch-in"><input type="text" placeholder="Message" aria-label="Message" maxlength="140" autocomplete="off"><button type="submit" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M12 19V5m0 0-6 6m6-6 6 6" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>`;
    chatStop(); let i = 0; chatN = 0;
    const sp = window.LUCENT_CHAT_SPEED || 1;
    const next = () => { if (!open.chat || i >= SCRIPT.length) return; const [who, msg] = SCRIPT[i++]; typing(who, calm ? 200 : (900 + Math.random() * 700) * sp, () => { bubble(who, msg); chatT.push(setTimeout(next, calm ? 100 : 500 * sp)); }); };
    chatT.push(setTimeout(next, 500 * sp));
    $('form', c).addEventListener('submit', (e) => {
      e.preventDefault(); const inp = $('input', c); const t = inp.value.trim(); if (!t) return; inp.value = '';
      bubble('me', t); const [who, r] = REPLIES[chatN++ % REPLIES.length];
      chatT.push(setTimeout(() => typing(who, 1100, () => bubble(who, r)), 500));
    });
  }

  // ---- Files
  const STILLS = WALLS.filter((w) => !w.live);
  function buildFiles(c) {
    const place = (id, n, ic) => `<button type="button" data-place="${id}">${ic}<span>${n}</span></button>`;
    c.innerHTML = `<div class="fl"><nav class="fl-side">${place('walls', 'Wallpapers', '🖼️')}${place('down', 'Downloads', '⬇️')}${place('desk', 'Desktop', '🖥️')}${place('music', 'Music', '🎵')}</nav><div class="fl-main"><div class="fl-path"></div><div class="fl-grid"></div><p class="fl-hint">Double-click a picture to make it your wallpaper with Lucent.</p></div></div>`;
    const show = (where) => {
      $$('.fl-side button', c).forEach((b) => b.classList.toggle('on', b.dataset.place === where));
      const files = where === 'walls' ? STILLS.map((w) => ({ n: `${w.name}.jpg`, img: w.thumb, w: w.id }))
        : where === 'down' ? [{ n: 'Lucent-mac-apple-silicon.dmg', ic: 'assets/icon-256.png?v=240', act: 'dmg' }, { n: 'Afterglow.mp3', ic: IC('music'), act: 'song' }, { n: 'install.sh', ic: IC('terminal'), act: 'sh' }]
          : where === 'music' ? [{ n: 'Afterglow.mp3', ic: IC('music'), act: 'song' }] : [{ n: 'my setup.png', img: current ? current.thumb || current.image : '', act: 'shot' }];
      $('.fl-path', c).textContent = { walls: 'Wallpapers', down: 'Downloads', desk: 'Desktop', music: 'Music' }[where];
      $('.fl-grid', c).innerHTML = files.map((f) => `<button type="button" class="fl-f" ${f.w ? `data-wall="${f.w}"` : ''} ${f.act ? `data-act="${f.act}"` : ''}><span class="fl-ic"${f.img ? ` style="background-image:url('${f.img}')"` : ''}>${f.ic ? `<img src="${f.ic}" alt="">` : ''}</span><span class="fl-n">${esc(f.n)}</span></button>`).join('');
    };
    c.addEventListener('click', (e) => { const p = e.target.closest('[data-place]'); if (p) show(p.dataset.place); const f = e.target.closest('.fl-f'); if (f) { $$('.fl-f', c).forEach((x) => x.classList.toggle('sel', x === f)); } });
    c.addEventListener('dblclick', (e) => {
      const f = e.target.closest('.fl-f'); if (!f) return;
      if (f.dataset.wall) { setWall(f.dataset.wall); mark('walls'); return; }
      const a = f.dataset.act;
      if (a === 'dmg') toast('Lucent', 'Already installed on this Mac. Open it from the Dock.');
      if (a === 'song') { openWin('music'); ensureMusic(); if (music.paused) music.play().catch(() => {}); }
      if (a === 'sh') openWin('terminal');
      if (a === 'shot') toast('my setup.png', 'A screenshot of this desktop.');
    });
    show('walls');
  }

  // ---- Browser: any page can become the wallpaper
  const SITES = [['fluid', 'Fluid simulation'], ['globe', 'Night globe'], ['net', 'Neon net'], ['lagoon', 'Lagoon'], ['contours', 'Contours'], ['rings', 'Orbit rings']];
  function buildBrowser(c) {
    c.innerHTML = `<div class="br-bar"><span class="br-nav">‹ ›</span><form class="br-url"><input type="text" spellcheck="false" autocomplete="off" aria-label="Address" placeholder="Search or type a link"></form><button type="button" class="br-set" data-a="setweb"><img src="assets/icon-64.png?v=240" alt="">Set as wallpaper</button></div>
      <div class="br-page"><div class="br-start"><h3>Favourites</h3><div class="br-favs">${SITES.map(([id, n]) => `<button type="button" data-site="${id}"><span style="background-image:url('walls/thumbs/${id}.webp?${V}')"></span>${esc(n)}</button>`).join('')}</div><p>Open a page, then press <b>Set as wallpaper</b>. That’s Lucent’s “paste a link” wallpaper: the page keeps running behind your windows.</p></div><iframe title="Web page" hidden referrerpolicy="no-referrer"></iframe></div>`;
    const f = $('iframe', c); const inp = $('input', c); let cur = '';
    const go = (u, label) => {
      cur = u; inp.value = label || u; $('.br-start', c).hidden = true; f.hidden = false; f.src = u; c.dataset.label = label || '';
    };
    c.addEventListener('click', (e) => {
      const s2 = e.target.closest('[data-site]'); if (s2) go(`walls/live/${s2.dataset.site}.html`, `${location.host || 'lucent'}${location.pathname.replace(/[^/]*$/, '')}walls/live/${s2.dataset.site}.html`);
      const set = e.target.closest('[data-a="setweb"]');
      if (set) {
        if (!cur) { toast('Browser', 'Open a page first, then set it as your wallpaper.'); return; }
        const id = (cur.match(/walls\/live\/(\w+)\.html/) || [])[1];
        mark('walls');
        if (id && BY[id]) setWall(id); else setWallObj({ id: `url:${cur}`, name: inp.value.replace(/^https?:\/\//, '').split('/')[0], url: cur });
      }
    });
    $('form', c).addEventListener('submit', (e) => {
      e.preventDefault(); let u = inp.value.trim(); if (!u) return;
      if (!/^https?:\/\//i.test(u)) u = /\s/.test(u) || !/\./.test(u) ? `https://duckduckgo.com/?q=${encodeURIComponent(u)}` : `https://${u}`;
      go(u);
      toast('Browser', 'Some websites don’t allow being shown inside another page, so they may stay blank here. In Lucent, any link works.');
    });
  }

  // ---- Photos
  function buildPhotos(c) {
    c.innerHTML = `<div class="ph"><div class="ph-grid">${WALLS.map((w) => `<button type="button" class="ph-p" data-ph="${w.id}" style="background-image:url('${w.thumb}')" aria-label="${esc(w.name)}">${w.live ? '<i>Live</i>' : ''}</button>`).join('')}</div><div class="ph-view" hidden><img alt=""><div class="ph-act"><button type="button" data-a="phback">‹ All photos</button><b></b><button type="button" class="ph-use" data-a="phuse">Use as wallpaper</button></div></div></div>`;
    let sel = null;
    c.addEventListener('click', (e) => {
      const p = e.target.closest('[data-ph]');
      if (p) { sel = BY[p.dataset.ph]; $('.ph-view img', c).src = sel.image; $('.ph-view b', c).textContent = sel.name; $('.ph-view', c).hidden = false; $('.ph-grid', c).hidden = true; }
      if (e.target.closest('[data-a="phback"]')) { $('.ph-view', c).hidden = true; $('.ph-grid', c).hidden = false; }
      if (e.target.closest('[data-a="phuse"]') && sel) { setWall(sel.id); mark('walls'); }
    });
  }

  // ---- Terminal: the one-line install, played back
  let termT = [];
  function termStop() { termT.forEach(clearTimeout); termT = []; }
  function buildTerminal(c) {
    const CMD = 'curl -fsSL https://downloadlucent.vercel.app/install.sh | bash';
    c.innerHTML = `<div class="tm"><pre class="tm-out" aria-live="polite"></pre><div class="tm-foot"><button type="button" data-a="tmcopy">Copy the command</button><button type="button" data-a="tmrun">Run it again</button></div></div>`;
    const out = $('.tm-out', c);
    const line = (t, cls) => { const s2 = document.createElement('span'); if (cls) s2.className = cls; s2.textContent = t; out.appendChild(s2); out.appendChild(document.createTextNode('\n')); out.scrollTop = out.scrollHeight; return s2; };
    const run = () => {
      termStop(); out.textContent = ''; const p = line('you@MacBook ~ % ', 'pr'); let i = 0;
      const type = () => { if (i <= CMD.length) { p.textContent = `you@MacBook ~ % ${CMD.slice(0, i++)}`; termT.push(setTimeout(type, calm ? 0 : 18)); } else steps(); };
      const steps = () => {
        const seq = [['Downloading Lucent for Apple silicon Macs…', 500], ['bar', 300], ['Replacing the Lucent in /Applications…', 2200], ['', 500], ['✓ Lucent 2.5.3 is in /Applications. Opening it now.', 400, 'ok'], ['you@MacBook ~ % ', 600, 'pr']];
        let t = 0;
        for (const [txt, ms, cls] of seq) {
          t += ms;
          termT.push(setTimeout(() => {
            if (txt === 'bar') { const b = line('', 'bar'); let n = 0; const tick2 = () => { n = Math.min(40, n + 2 + Math.round(Math.random() * 3)); b.textContent = `${'#'.repeat(n)}${' '.repeat(40 - n)} ${Math.round(n / 40 * 100)}%`; if (n < 40) termT.push(setTimeout(tick2, 60)); }; tick2(); } else line(txt, cls);
            if (cls === 'ok') setTimeout(() => toast('Lucent', 'Lucent is open. It lives in the menu bar and the Dock.'), 600);
          }, t));
        }
      };
      type();
    };
    c.addEventListener('click', (e) => {
      if (e.target.closest('[data-a="tmrun"]')) run();
      if (e.target.closest('[data-a="tmcopy"]')) { try { navigator.clipboard.writeText(CMD).then(() => toast('Copied', 'Paste it into Terminal on your Mac to install Lucent.')); } catch (err) { toast('Terminal', CMD); } }
    });
    run();
  }

  // ---- Games: a tiny game, and the wallpaper pauses while you play
  let game = null;
  function gameStop() {
    if (!game) return; cancelAnimationFrame(game.raf); game = null;
    pauseWall(false); setIsland('peek', 'resume'); setTimeout(() => { if (islandMode === 'peek' && !island.matches(':hover')) setIsland(''); }, 2400);
  }
  function pauseWall(p) {
    if (liveFrame) { try { liveFrame.contentWindow.postMessage({ lucent: p ? 'pause' : 'play' }, '*'); } catch (e) { /* not loaded */ } }
    if (vidEl) { if (p) vidEl.pause(); else vidEl.play().catch(() => {}); }
    vs.classList.toggle('wall-paused', !!p);
  }
  function buildGames(c) {
    c.innerHTML = `<div class="gm"><div class="gm-top"><b>Starcatch</b><span>Move the mouse to catch the stars</span><em>0</em></div><canvas width="480" height="430"></canvas></div>`;
    const cv = $('canvas', c); const g = cv.getContext('2d');
    game = { x: 240, stars: [], score: 0, miss: 0, t: 0, raf: 0 };
    pauseWall(true); setIsland('peek', 'game'); setTimeout(() => { if (islandMode === 'peek' && !island.matches(':hover')) setIsland(''); }, 3000);
    cv.addEventListener('pointermove', (e) => { if (!game) return; const r = cv.getBoundingClientRect(); game.x = ((e.clientX - r.left) / r.width) * 480; });
    const loop = () => {
      if (!game) return; game.t++;
      if (game.t % 34 === 0) game.stars.push({ x: 20 + Math.random() * 440, y: -10, v: 2 + Math.random() * 2.2 + game.score / 25 });
      g.fillStyle = '#0b0d1a'; g.fillRect(0, 0, 480, 430);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + (i % 5) / 12})`; g.fillRect((i * 97) % 480, (i * 53 + game.t * (0.2 + (i % 3) / 5)) % 430, 1.5, 1.5); }
      g.fillStyle = '#a98bff'; g.beginPath(); g.roundRect(game.x - 44, 396, 88, 14, 7); g.fill();
      for (const s2 of game.stars) {
        s2.y += s2.v;
        g.save(); g.translate(s2.x, s2.y); g.rotate(game.t / 20); g.fillStyle = '#ffd36b'; g.beginPath();
        for (let j = 0; j < 10; j++) { const r = j % 2 ? 5 : 12; g.lineTo(Math.cos(j * Math.PI / 5) * r, Math.sin(j * Math.PI / 5) * r); }
        g.fill(); g.restore();
        if (s2.y > 388 && s2.y < 412 && Math.abs(s2.x - game.x) < 50) { s2.hit = true; game.score++; }
        if (s2.y > 440) { s2.hit = true; game.miss++; }
      }
      game.stars = game.stars.filter((s2) => !s2.hit);
      const em = $('.gm-top em', c); if (em) em.textContent = String(game.score);
      game.raf = requestAnimationFrame(loop);
    };
    loop();
  }

  // ---- Downloads: a stack that fans out of the Dock
  let stack = null;
  function toggleStack(it) {
    if (stack) { stack.remove(); stack = null; return; }
    stack = document.createElement('div'); stack.className = 'stack';
    const items = [['Lucent-mac-apple-silicon.dmg', 'assets/icon-256.png?v=240', 'dmg'], ['Afterglow.mp3', IC('music'), 'song'], ['install.sh', IC('terminal'), 'sh'], ['Wallpapers', IC('files'), 'files']];
    stack.innerHTML = items.map(([n, ic], i) => `<button type="button" data-st="${items[i][2]}" style="--i:${i}"><img src="${ic}" alt=""><span>${esc(n)}</span></button>`).join('');
    $('#desk').appendChild(stack);
    const r = it.getBoundingClientRect(); const v = vs.getBoundingClientRect();
    stack.style.left = `${((r.left + r.width / 2 - v.left) / k).toFixed(0)}px`;
    stack.addEventListener('click', (e) => {
      const b = e.target.closest('[data-st]'); if (!b) return; const a = b.dataset.st; stack.remove(); stack = null;
      if (a === 'dmg') toast('Lucent', 'Already installed on this Mac. Open it from the Dock.');
      if (a === 'song') { openWin('music'); ensureMusic(); if (music.paused) music.play().catch(() => {}); }
      if (a === 'sh') openWin('terminal');
      if (a === 'files') openWin('files');
    });
  }
  function onWinClick(e) {
    const t = e.target.closest('[data-a]'); if (!t) return;
    const a = t.dataset.a;
    if (['prev', 'toggle', 'next'].includes(a)) return musicAction(a);
    if (a === 'page') { openWin('lucent', null, 'profile'); setTimeout(() => appGo('profile'), 1500); }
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
  // Start on one of the live wallpapers: that is what the MacBook is here to show. A still frame is used
  // as the poster, so the screen is never black while the live page boots.
  const START = ['halo', 'fluid', 'net', 'globe', 'clouds', 'lagoon', 'haze', 'rings', 'flock', 'embers', 'tide', 'ripple', 'contours'];
  setWall(START[Math.floor(Math.random() * START.length)], true);
  paintNotes();
  window.LucentMac = { setWall, setWallObj, unlock, lock, walls: WALLS, openWin, closeWin, toast, setIsland, appGo, musicAction, ensureMusic, vs, k: () => k, W, H, app: () => appFrame, win: (n) => open[n], current: () => current };
})();
