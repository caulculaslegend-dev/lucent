/* Lucent, running in a web page.
   Everything in this folder except this file (and demo-after.js) is copied unchanged from the Lucent app:
   the same HTML, CSS and scripts the Mac and Windows app draws its window with. In the app those scripts
   talk to the desktop side through window.lucent; here this stand-in answers instead, with the wallpapers
   that are on this website (13 live ones and the free collection), and tells the MacBook on the page to
   change its wallpaper. Nothing is downloaded and nothing leaves the page. */
(function () {
  'use strict';
  try { if (window.parent !== window && window.parent.__VCLOCK) window.parent.__VCLOCK.adopt(window); } catch (e) { /* not recording */ }
  const SITE = new URL('../', location.href).href;
  const abs = (p) => (/^(https?:|data:|blob:)/.test(p) ? p : SITE + p.replace(/^\/+/, ''));
  const up = (m) => { try { if (window.parent !== window) window.parent.postMessage(Object.assign({ lucentApp: 1 }, m), '*'); } catch (e) { /* no parent */ } };
  const listeners = {};
  const emit = (ch, p) => (listeners[ch] || []).forEach((f) => { try { f(p); } catch (e) { console.error(e); } });
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------------------------------------------------------------- the wallpapers on this site
  const LIVE = [
    ['halo', 'Halo', 'Vanta.js'], ['fluid', 'Fluid', 'WebGL Fluid Simulation'], ['net', 'Neon net', 'Vanta.js'],
    ['globe', 'Night globe', 'Vanta.js'], ['clouds', 'Above the clouds', 'Vanta.js'], ['lagoon', 'Lagoon', 'Vanta.js'],
    ['haze', 'Pink haze', 'Vanta.js'], ['rings', 'Orbit rings', 'Vanta.js'], ['flock', 'Night flock', 'Vanta.js'],
    ['embers', 'Ember field', 'Vanta.js'], ['tide', 'Midnight tide', 'Vanta.js'], ['ripple', 'Violet ripple', 'Vanta.js'],
    ['contours', 'Contours', 'Vanta.js and p5.js']
  ].map(([id, title, by], i) => ({
    key: `live:${id}`, id: `live-${id}`, live: id, source: 'collections', type: 'video', title, niceTitle: title,
    thumb: abs(`walls/thumbs/${id}.webp?v=251`), preview: abs(`walls/posters/${id}.webp?v=251`), full: abs(`walls/posters/${id}.webp?v=251`),
    page: abs(`walls/live/${id}.html`), w: 3840, h: 2160, author: by, license: id === 'fluid' ? 'MIT' : 'MIT', sourceUrl: abs(`walls/live/${id}.html`),
    category: 'general', sets: ['live'], favorites: [9800, 9120, 8740, 8430, 8010, 7600, 7340, 6920, 6510, 6230, 5980, 5410, 5120][i]
  }));
  let colP = null;
  const collections = () => colP || (colP = fetch(abs('collections.json')).then((r) => r.json()).then((j) => (j.items || []).map((it, i) => ({
    key: `collections:${it.id}`, id: `col-${it.id}`, source: 'collections', type: 'image', title: it.title, niceTitle: it.title,
    thumb: abs(it.thumb), preview: abs(it.full), full: abs(it.full), w: it.w, h: it.h, author: it.author || '', license: it.license || '',
    licenseUrl: it.licenseUrl || '', sourceUrl: it.source || '', category: 'general', sets: it.sets || [], favorites: Math.max(300, 4800 - i * 71)
  }))).catch(() => []));
  const everything = async () => [...LIVE, ...(await collections())];

  // What each kind of search shows. The app's own rows ask for these sets.
  const SETS = { space: ['night'], neon: ['night', 'abstract'], nature: ['scenery'], scenery: ['scenery'], aesthetic: ['aesthetic'], minimal: ['abstract'], city: ['night'], cyberpunk: ['night'], fantasy: ['illustrated'], anime: ['illustrated', 'aesthetic'], gaming: ['abstract'], cars: ['night'] };
  async function search(o) {
    const all = await everything(); const stills = all.filter((x) => x.type === 'image');
    const q = String((o && o.q) || '').trim().toLowerCase();
    const set = (o && o.set) || '';
    if (o && (o.video || o.source === 'live' || set === 'interactive' || set === 'live' || /\blive\b/.test(q))) return { items: LIVE, next: null };
    if (o && o.cats === '010') return { items: stills.filter((x) => x.sets.includes('aesthetic') || x.sets.includes('illustrated')), next: null };
    let items = all;
    const want = SETS[set] || SETS[q] || (set ? [set] : null);
    if (want) items = stills.filter((x) => x.sets.some((s) => want.includes(s)));
    else if (q) items = all.filter((x) => `${x.title} ${x.author} ${(x.sets || []).join(' ')}`.toLowerCase().includes(q));
    if (!q && !set && !(o && o.source === 'collections')) items = [...LIVE.slice(0, 4), ...stills.slice(0, 8), ...LIVE.slice(4)];
    if (!items.length) items = all;
    const page = Math.max(1, +(o && o.page) || 1);
    return { items: page > 1 ? [] : items, next: null, sets: [] };
  }

  // ---------------------------------------------------------------- sample videos for the YouTube tab
  const VIDS = [
    { id: 'game', title: 'Fortnite night · game montage', channel: 'Lucent', length: '0:12', views: 'Spotify · 1080p', thumb: abs('assets/clips/youtube.webp?v=255'), video: abs('assets/clips/youtube.mp4?v=255') },
    ...['globe', 'net', 'lagoon', 'contours', 'rings', 'ripple', 'embers', 'halo'].map((id) => {
      const w = LIVE.find((x) => x.live === id);
      return { id: `loop-${id}`, title: `${w.title} · live loop`, channel: 'Lucent', length: '', live: false, views: 'Open source', thumb: w.thumb, page: w.page };
    })
  ];

  // ---------------------------------------------------------------- app state (what the desktop side normally sends)
  const DISPLAY = { id: '1', label: 'Built-in Retina Display', bounds: { x: 0, y: 0, width: 1440, height: 900 }, scale: 2, primary: true, current: null };
  const state = {
    sys24: false, platform: 'darwin', arch: 'arm64', demo: true, version: '2.5.6',
    settings: {
      accent: '#0a84ff', accent2: '#64d2ff', uiTheme: 'midnight', island: true, islandIdle: 'clock', launchAtLogin: true, pauseOnBattery: false,
      pauseFullscreen: true, noise: 0, hideAnime: true, lowEffects: false, batterySpoof: { enabled: false, level: 82, charging: false }, mod: '',
      muteVideos: true, videoVolume: 0.4, fps: 60, rotateMinutes: 0, rotateFrom: 'favorites', setSystemWallpaper: false, hideDesktopIcons: false,
      widgetsOn: true, widgetsAllDisplays: false, effect: { type: 'none', density: 0.5, color: '#ffffff', cursor: true }, parallax: 0,
      pexelsKey: '', unsplashKey: '', shareBase: '', reduceMotion: false, sounds: false, soundPack: 'soft', keyPack: 'aula', clickPack: 'soft', soundVolume: 0.5, soundHover: false,
      onboarded: true, authSkipped: true, seenVersion: '2.5.6', ytPicked: true, steamKey: '', wsSource: '', lastPublished: 0, autoUpdate: 'ask',
      islandCfg: { modules: ['music', 'calendar', 'notes', 'ai', 'timer', 'weather', 'shelf', 'apps', 'mirror'], openOn: 'hover', actions: true, glow: true, city: '', ics: '', look: { shape: 'auto', width: 0, height: 0, radius: 0, gap: 8, ears: true, bg: 'black', outline: 'none', left: 'time', right: 'battery', clock24: null, seconds: false, textSize: 'm', font: 'system', motion: 'bouncy', wing: 0 } },
      standby: { enabled: false, minutes: 10 },
      dockCfg: { enabled: true, mode: 'desktop', position: 'bottom', size: 58, magnify: 1.6, style: 'glass', labels: true, autohide: false, replace: true, imported: true, dots: true, radius: 0 },
      ai: { provider: 'gemini', key: '', model: '' }, sfx230: true, clock230: true, dock230: true, live240: true
    },
    library: [], favorites: [], recent: [], current: { 1: null }, second: {},
    yt: { active: false, current: null }, displays: [DISPLAY],
    widgets: [
      { id: 'w1', type: 'clock', x: 0.04, y: 0.07, w: 300, h: 150, style: { theme: 'clear', bg: '#0d0f16', color: '#ffffff', accent: '', opacity: 0.55, blur: 22, radius: 22, scale: 1, font: 'system', shadow: true }, props: { mode: 'digital', seconds: false, showDate: true } },
      { id: 'w2', type: 'weather', x: 0.78, y: 0.07, w: 260, h: 150, style: { theme: 'glass', bg: '#0d0f16', color: '#ffffff', accent: '', opacity: 0.55, blur: 22, radius: 22, scale: 1, font: 'system', shadow: true }, props: { city: '', units: 'c' } },
      { id: 'w3', type: 'nowplaying', x: 0.04, y: 0.74, w: 360, h: 132, style: { theme: 'glass', bg: '#0d0f16', color: '#ffffff', accent: '', opacity: 0.55, blur: 22, radius: 22, scale: 1, font: 'system', shadow: true }, props: {} },
      { id: 'w4', type: 'system', x: 0.79, y: 0.76, w: 250, h: 120, style: { theme: 'glass', bg: '#0d0f16', color: '#ffffff', accent: '', opacity: 0.55, blur: 22, radius: 22, scale: 1, font: 'system', shadow: true }, props: {} }
    ],
    profile: { accessories: ['halo'], name: 'You', username: 'you', bio: 'Trying Lucent on the website', location: '', avatar: '', banner: '', accent: '#8b7bff', glow: 0.6, cardOpacity: 0.45, cardBlur: 18, nameEffect: 'glow', bioTypewriter: true, bgEffect: 'sparkles', cursorTrail: true, badges: ['verified'], links: [], music: '', showWidgets: true, showDock: true, avatarUrl: '', bannerUrl: '' },
    projects: [], paused: false, interact: false
  };
  const media = { source: 'music', playing: false, title: 'Afterglow', artist: 'Lucent', album: 'Original music', art: abs('assets/icon-256.png'), position: 0, duration: 128, url: '', volume: 70, shuffle: false, at: Date.now() };
  const yt = { queue: [], index: 0, current: null, volume: 60, muted: true, fit: 'cover', interests: ['music', 'gaming'], active: false, playing: false, ad: false };
  const libItem = (o) => Object.assign({ id: uid(), addedAt: Date.now(), favorite: false, thumbUrl: o.thumb || '', fileUrl: o.full || o.page || '', previewUrl: o.preview || o.thumb || '' }, o);
  const broadcast = () => emit('state', clone(state));

  // Library to start with: a few of the free ones, as if you'd saved them.
  collections().then((cols) => {
    const pick = [LIVE[0], LIVE[2], LIVE[3], cols.find((x) => x.title === 'Marina Bay Lights'), cols.find((x) => x.title === 'Saturn'), cols.find((x) => x.title === 'Scarlet Tree'), LIVE[5], cols.find((x) => x.title === 'Glacier Lake')].filter(Boolean);
    state.library = pick.map((x) => libItem({ type: x.type === 'video' ? 'web' : 'image', title: x.title, thumb: x.thumb, full: x.full, page: x.page, live: x.live, source: x.source, author: x.author, license: x.license }));
    state.current = { 1: state.library[0].id };
    broadcast();
  });

  function applyItem(x) {
    if (!x) return false;
    if (x.live) up({ type: 'wall', live: x.live, name: x.title });
    else if (x.page) up({ type: 'wall', url: x.page, name: x.title });
    else if (x.video) up({ type: 'wall', video: x.video, name: x.title });
    else up({ type: 'wall', image: x.full || x.preview || x.thumb, name: x.title, thumb: x.thumb });
    return true;
  }
  function ensureLib(x) {
    let it = state.library.find((y) => y.title === x.title);
    if (!it) { it = libItem({ type: x.live || x.page ? 'web' : x.video ? 'video' : 'image', title: x.title, thumb: x.thumb, full: x.full, page: x.page, live: x.live, video: x.video, source: x.source || 'web', author: x.author || '', license: x.license || '' }); state.library.unshift(it); }
    state.recent = [it.id, ...state.recent.filter((r) => r !== it.id)].slice(0, 20);
    state.current = { 1: it.id };
    return it;
  }

  // ---------------------------------------------------------------- the handlers
  const H = {
    'state:get': () => clone(state),
    'media:get': () => clone(media),
    'config:get': () => ({ site: SITE.replace(/\/$/, ''), shareSite: SITE.replace(/\/$/, '') }),
    'update:get': () => ({ status: 'none', version: state.version, text: `You have the latest version (${state.version}).` }),
    'update:check': () => ({ status: 'none', version: state.version, text: `You have the latest version (${state.version}).` }),
    'settings:set': (patch) => { Object.assign(state.settings, patch || {}); broadcast(); return clone(state.settings); },
    'sources:search': (o) => search(o || {}),
    'sources:details': () => null,
    'sources:download': async (it) => { await wait(500); const l = ensureLib(it); broadcast(); return clone(l); },
    'sources:downloadApply': async (it) => { await wait(450); ensureLib(it); applyItem(it); broadcast(); return true; },
    'wallpaper:apply': (id) => { const it = state.library.find((x) => x.id === id); if (!it) return false; state.current = { 1: it.id }; applyItem(it); broadcast(); return true; },
    'wallpaper:clear': () => { state.current = { 1: null }; up({ type: 'wall', clear: true }); broadcast(); return true; },
    'wallpaper:pause': () => { state.paused = !state.paused; up({ type: 'toast', title: state.paused ? 'Wallpaper paused' : 'Wallpaper playing', body: '' }); broadcast(); return state.paused; },
    'wallpaper:second': () => { up({ type: 'toast', title: 'Second wallpaper', body: 'In the app, a second wallpaper can sit beside the first. This preview has one.' }); return null; },
    'wallpaper:secondCfg': () => null,
    'wallpaper:interact': () => { up({ type: 'toast', title: 'Use the website', body: 'In the app you can click and scroll a website wallpaper.' }); return true; },
    'interactive:create': async (s) => {
      if (s && s.kind === 'url') {
        let u = String(s.url || '').trim(); if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
        const host = new URL(u).hostname.replace(/^www\./, '');
        const it = libItem({ type: 'url', title: s.title || host, url: u, page: u, thumb: '', source: 'web' });
        state.library.unshift(it); broadcast(); return clone(it);
      }
      if (s && s.kind === 'nowplaying') { const it = libItem({ type: 'nowplaying', title: 'Now Playing', thumb: abs('assets/icon-256.png'), source: 'lucent' }); state.library.unshift(it); broadcast(); return clone(it); }
      up({ type: 'toast', title: 'Not in the preview', body: 'Download Lucent to make that kind of wallpaper.' });
      throw new Error('preview');
    },
    'favorites:toggle': (id) => { const f = state.favorites; const i = f.indexOf(id); if (i >= 0) f.splice(i, 1); else f.unshift(id); broadcast(); return f.includes(id); },
    'item:update': (id, patch) => { const it = state.library.find((x) => x.id === id); if (it) Object.assign(it, patch || {}); broadcast(); return it ? clone(it) : null; },
    'library:remove': (ids) => { const set = new Set([].concat(ids)); state.library = state.library.filter((x) => !set.has(x.id)); broadcast(); return true; },
    'library:rename': (id, t) => { const it = state.library.find((x) => x.id === id); if (it) it.title = String(t || it.title); broadcast(); return true; },
    'library:import': () => { up({ type: 'toast', title: 'Importing works in the app', body: 'Drop your own photos, videos or GIFs into Lucent on your Mac.' }); return []; },
    'library:importPaths': () => [],
    'library:reveal': () => null, 'library:setThumb': () => null,
    'interact:toggle': () => { up({ type: 'toast', title: 'Edit desktop', body: 'In the app this lets you click your wallpaper and move widgets. Here, drag the widgets on the desktop.' }); return false; },
    'weather:get': () => ({ city: 'Your town', temp: 24, code: 0, text: 'Sunny', hi: 27, lo: 18, units: 'c', days: [24, 26, 23, 21, 25].map((t, i) => ({ d: i, hi: t, lo: t - 7, code: i % 3 })) }),
    'widgets:set': (list) => { if (Array.isArray(list)) state.widgets = list; broadcast(); up({ type: 'widgets' }); return true; },
    'widgets:reset': () => true, 'widgets:pickPhoto': () => null,
    'widgets:baseStyle': () => clone(state.widgets[1].style),
    'profile:set': (patch) => { Object.assign(state.profile, patch || {}); broadcast(); return clone(state.profile); },
    'profile:pickImage': () => null,
    'media:control': (a) => { if (a === 'playpause') { if (yt.active) { yt.playing = !yt.playing; up({ type: 'video', cmd: yt.playing ? 'play' : 'pause' }); } else media.playing = !media.playing; emit('media', clone(media)); } return true; },
    'yt:topics': () => ({ music: 'Music', gaming: 'Gaming', chill: 'Chill', live: 'Live' }),
    'yt:get': () => clone(yt),
    'yt:forYou': () => clone(VIDS),
    'yt:topic': (name) => clone(name === 'gaming' ? [VIDS[0], ...VIDS.slice(1).reverse()] : VIDS.slice().reverse()),
    'yt:search': (q) => clone(VIDS.filter((v) => v.title.toLowerCase().includes(String(q || '').toLowerCase())).concat(VIDS).slice(0, 9)),
    'yt:play': (o) => {
      const items = (o && o.items) || VIDS; const v = items[(o && o.index) || 0]; if (!v) return false;
      yt.queue = items; yt.index = (o && o.index) || 0; yt.current = { id: v.id, title: v.title, channel: v.channel, thumb: v.thumb, tall: false };
      yt.active = true; yt.playing = true; state.yt = { active: true, current: clone(yt.current) };
      if (v.video) up({ type: 'wall', video: v.video, name: v.title, yt: true, channel: v.channel }); else up({ type: 'wall', url: v.page, name: v.title, yt: true, channel: v.channel });
      broadcast(); return true;
    },
    'yt:skip': (d) => { if (!yt.queue.length) return false; yt.index = (yt.index + d + yt.queue.length) % yt.queue.length; return H['yt:play']({ items: yt.queue, index: yt.index }); },
    'yt:stop': () => { yt.active = false; yt.playing = false; yt.current = null; state.yt = { active: false, current: null }; up({ type: 'wall', restore: true }); broadcast(); return true; },
    'yt:set': (p) => { Object.assign(yt, p || {}); return clone(yt); },
    'yt:account': () => ({ signedIn: !!yt.signedIn }),
    'yt:signin': () => { up({ type: 'toast', title: 'YouTube sign-in', body: 'In the desktop app, this opens Google sign-in so YouTube Premium plays ad-free.' }); return { signedIn: false }; },
    'yt:signout': () => { yt.signedIn = false; return { signedIn: false }; },
    'share:link': () => ({ url: `${SITE}u/you`, error: '' }),
    'share:preview': () => { up({ type: 'toast', title: 'Your page', body: 'In the app this opens your page in the browser.' }); return true; },
    'share:assets': () => ({}), 'share:exportPage': () => null, 'share:exportViewer': () => null,
    'open:external': (u) => { try { window.open(u, '_blank', 'noopener'); } catch (e) { /* blocked */ } return true; },
    'island:openSettings': () => true,
    'dock:config': (p) => { Object.assign(state.settings.dockCfg, p || {}); broadcast(); return clone(state.settings.dockCfg); },
    'standby:preview': () => true,
    'steam:status': () => ({ installed: false, running: false }), 'steam:get': () => null, 'steam:getSteam': () => null, 'steam:browse': () => null, 'steam:install': () => null, 'steam:open': () => null,
    'workshop:scan': () => ({ items: [] }), 'workshop:pickFolder': () => null, 'workshop:import': () => null,
    'studio:loadProject': () => null, 'studio:saveProject': () => null, 'studio:deleteProject': () => null,
    'studio:export': () => { up({ type: 'toast', title: 'Studio', body: 'Saving a design as your wallpaper works in the app.' }); return null; },
    'studio:pickImages': () => [], 'studio:imageData': () => null,
    'community:asset': () => null,
    'update:download': () => null, 'update:install': () => null,
    'app:quit': () => { up({ type: 'close' }); return true; }
  };

  window.lucent = {
    platform: 'darwin',
    preview: true,
    invoke: async (ch, ...a) => {
      const f = H[ch];
      if (!f) { console.info('[preview] not in the preview:', ch); return null; }
      try { return await f(...a); } catch (e) { throw e instanceof Error ? e : new Error(String(e)); }
    },
    send: () => {},
    on: (ch, cb) => { (listeners[ch] = listeners[ch] || []).push(cb); return () => { listeners[ch] = (listeners[ch] || []).filter((f) => f !== cb); }; },
    pathForFile: () => ''
  };
  // The MacBook can ask the app to open a tab.
  window.addEventListener('message', (e) => {
    const m = e.data || {}; if (!m.lucentHost) return;
    if (m.go) emit('navigate', m.go);
    if (m.wall) { /* the MacBook changed wallpaper itself */ }
  });
})();
