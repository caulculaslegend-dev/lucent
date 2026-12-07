/* YouTube wallpapers: your feed, playing on your desktop. Next video starts by itself, like a FYP. */
(function () {
  'use strict';
  const { api, esc } = L;

  let el = null; let st = null; let offMedia = null; let tick = null;
  const TALL_TOPICS = new Set(['shorts']);

  // YouTube's hqdefault is only 480×360 and looks soft on a Retina display. Ask for the 1280×720
  // maxres version and keep hqdefault as the second background layer, which paints if maxres is missing.
  const hdThumb = (v) => v.id ? `https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg` : v.thumb;
  const thumbCSS = (v) => `background-image:url('${esc(hdThumb(v))}'),url('${esc(v.thumb)}'); background-size:cover; background-position:center;`;

  const cardHTML = (v, i) => `<div class="yt-card${v.tall ? ' tall' : ''}" data-i="${i}" style="--i:${i % 24}">
      <div class="yt-thumb" style="${thumbCSS(v)}">
        ${v.live ? '<span class="yt-badge live">LIVE</span>' : v.length ? `<span class="yt-badge">${esc(v.length)}</span>` : ''}
        <div class="yt-hover"><button class="yt-play" data-a="play" title="Play as wallpaper">${ic('play')}</button><button class="yt-mini" data-a="pip" title="Play in a corner over your wallpaper">${ic('copy')}</button></div>
      </div>
      <div class="yt-meta"><div class="t" title="${esc(v.title)}">${esc(v.title)}</div><div class="c">${esc([v.channel, v.views].filter(Boolean).join(' · '))}</div></div>
    </div>`;

  function nowHTML(n) {
    if (!n || !n.active || !n.current) return '';
    const c = n.current;
    return `<div class="yt-now">
      <div class="art" style="${thumbCSS(c)}"><i class="eqb${n.playing ? ' on' : ''}"><b></b><b></b><b></b></i></div>
      <div class="meta"><div class="lbl">On your wallpaper${n.ad ? ' · <b class="yt-ad-tag">AD · skipping</b>' : ''}</div><div class="t">${esc(c.title)}</div><div class="c">${esc(c.channel || 'YouTube')}</div></div>
      <div class="ctl">
        <button data-n="prev" title="Previous">${ic('prev')}</button>
        <button data-n="toggle" class="big" title="Play / pause">${n.playing ? ic('pause') : ic('play')}</button>
        <button data-n="next" title="Next video">${ic('next')}</button>
        <button data-n="mute" title="${n.muted ? 'Unmute' : 'Mute'}">${n.muted ? ic('volumeOff') : ic('volume')}</button>
        <input type="range" min="0" max="100" value="${n.volume}" data-n="vol" aria-label="Volume">
        <button data-n="watch" class="txt" title="Click, pause and seek the video on your desktop">${ic('cursor')}Watch & interact</button>
        <button data-n="stop" class="txt" title="Stop the YouTube wallpaper">Stop</button>
      </div>
    </div>`;
  }

  async function render(root, params) {
    el = root;
    const topics = await api('yt:topics');
    const state = await api('yt:get');
    st = { tab: params.q ? 'search' : (params.tab || 'foryou'), q: params.q || '', items: [], gen: 0, topics, state };
    root.innerHTML = `<div class="page yt-page">
      <div class="page-head"><div><h1 class="page-title">YouTube <span class="grad-text">wallpapers</span></h1><p class="page-sub">Your feed, playing on your desktop. Pick a video and the next one starts by itself. Its song shows up in your Dynamic Island. Unavailable videos are skipped, captions stay off unless you turn them on, and you can sign in to use your own account (Premium plays without ads).</p></div>
        <div class="row"><button class="btn" id="ytWatch">${ic('cursor')}Watch & interact</button><button class="btn primary" id="ytFeed">${ic('play')}Play this feed</button></div></div>
      <div id="ytNow"></div>
      <div id="ytPick"></div>
      <div class="ws-bar">
        <label class="ws-search">${ic('search')}<input id="ytQ" placeholder="Search YouTube" value="${esc(st.q)}" spellcheck="false"></label>
        <div class="seg" id="ytFit"><button data-v="cover" class="${state.fit !== 'contain' ? 'on' : ''}">Fill screen</button><button data-v="contain" class="${state.fit === 'contain' ? 'on' : ''}">Whole video</button></div>
        <button class="btn sm" id="ytCc" title="Captions off by default">CC</button>
        <button class="btn sm" id="ytAcct">${state.signedIn ? 'Sign out' : 'Sign in'}</button>
      </div>
      <div class="chips" id="ytTabs">${[['foryou', 'For you'], ...Object.entries(topics)].map(([k, n]) => `<button class="chip${k === st.tab ? ' on' : ''}" data-t="${k}">${esc(n)}</button>`).join('')}</div>
      <div class="yt-grid" id="ytGrid"></div>
    </div>`;
    const q = (s) => root.querySelector(s);
    q('#ytTabs').onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; st.tab = b.dataset.t; st.q = ''; q('#ytQ').value = ''; root.querySelectorAll('#ytTabs .chip').forEach((x) => x.classList.toggle('on', x === b)); load(); };
    q('#ytQ').onkeydown = (e) => { if (e.key === 'Enter' && e.target.value.trim()) { st.tab = 'search'; st.q = e.target.value.trim(); root.querySelectorAll('#ytTabs .chip').forEach((x) => x.classList.remove('on')); load(); } };
    q('#ytFit').onclick = async (e) => { const b = e.target.closest('[data-v]'); if (!b) return; root.querySelectorAll('#ytFit button').forEach((x) => x.classList.toggle('on', x === b)); await api('yt:set', { fit: b.dataset.v }); };
    q('#ytCc').classList.toggle('on', !!state.captions);
    q('#ytCc').onclick = async () => { const on = !st.state.captions; await api('yt:set', { captions: on }); st.state.captions = on; q('#ytCc').classList.toggle('on', on); L.toast(on ? 'Captions on' : 'Captions off'); };
    q('#ytAcct').onclick = async () => {
      if (st.state.signedIn) { await api('yt:signout'); st.state.signedIn = false; q('#ytAcct').textContent = 'Sign in'; }
      else { await api('yt:signin'); L.toast('Sign in in the window that just opened'); }
    };
    q('#ytFeed').onclick = () => { if (st.items.length) play(0); };
    q('#ytWatch').onclick = async () => {
      const active = st.state && st.state.active;
      if (!active) { if (!st.items.length) return; await play(0); await new Promise((r) => setTimeout(r, 900)); }
      await api('interact:toggle', true);
    };
    q('#ytGrid').addEventListener('click', (e) => {
      const card = e.target.closest('.yt-card'); if (!card) return;
      const i = +card.dataset.i; const a = e.target.closest('[data-a]');
      play(i, a && a.dataset.a === 'pip');
    });
    q('#ytNow').addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-n]'); if (!b) return;
      const n = b.dataset.n;
      if (n === 'prev') await api('yt:skip', -1);
      else if (n === 'next') await api('yt:skip', 1);
      else if (n === 'toggle') await api('media:control', 'playpause');
      else if (n === 'mute') await api('yt:set', { muted: !st.state.muted });
      else if (n === 'watch') await api('interact:toggle', true);
      else if (n === 'stop') { await api('yt:stop'); L.toast('YouTube wallpaper stopped'); }
      refreshNow();
    });
    q('#ytNow').addEventListener('input', (e) => { if (e.target.dataset.n === 'vol') api('yt:set', { volume: +e.target.value }); });
    paintPicker(); refreshNow();
    offMedia = window.lucent.on('media', () => refreshNow());
    // The now-playing bar only needs to keep up with track changes, not redraw every second.
    tick = setInterval(() => { if (!document.hidden) refreshNow(); }, 6000);
    load();
  }

  // First visit: pick what you're into, so "For you" starts out right.
  function paintPicker() {
    const box = el && el.querySelector('#ytPick'); if (!box) return;
    const picked = new Set(st.state.interests || []);
    if (picked.size || L.state.settings.ytPicked) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="yt-pick"><div><b>What are you into?</b><span>Pick a few and your “For you” feed starts with them. It learns from what you play after that.</span></div>
      <div class="chips">${Object.entries(st.topics).filter(([k]) => k !== 'live').map(([k, n]) => `<button class="chip" data-p="${k}">${esc(n)}</button>`).join('')}</div>
      <button class="btn primary sm" id="ytPickGo">Done</button></div>`;
    box.querySelector('.chips').onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) b.classList.toggle('on'); };
    box.querySelector('#ytPickGo').onclick = async () => {
      const list = [...box.querySelectorAll('.chip.on')].map((b) => b.dataset.p);
      await api('yt:set', { interests: list }); api('settings:set', { ytPicked: true });
      st.state.interests = list; box.innerHTML = '';
      if (st.tab === 'foryou') load();
    };
  }

  async function refreshNow() {
    if (!el) return;
    st.state = await api('yt:get');
    const acct = el.querySelector('#ytAcct');
    if (acct) acct.textContent = st.state.signedIn ? 'Sign out' : 'Sign in';
    const cc = el.querySelector('#ytCc');
    if (cc) cc.classList.toggle('on', !!st.state.captions);
    const box = el.querySelector('#ytNow'); if (!box) return;
    const vol = box.querySelector('input[data-n=vol]');
    if (vol && document.activeElement === vol) return;
    box.innerHTML = nowHTML(st.state);
  }

  async function load() {
    const gen = ++st.gen;
    const grid = el.querySelector('#ytGrid');
    grid.classList.toggle('tall', TALL_TOPICS.has(st.tab));
    grid.innerHTML = Array.from({ length: 12 }, (_, i) => `<div class="skeleton yt-sk" style="--i:${i}"></div>`).join('');
    let r;
    if (st.tab === 'search') r = await api('yt:search', st.q);
    else if (st.tab === 'foryou') r = await api('yt:forYou');
    else r = await api('yt:topic', st.tab, 0);
    if (!el || gen !== st.gen) return;
    if (!Array.isArray(r) || !r.length) {
      grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="big-ic">${ic('play')}</div><b>${r && r.error ? "Couldn't reach YouTube" : 'Nothing here yet'}</b><span>${esc((r && r.error) || 'Try another topic or search.')}</span><button class="btn sm" id="ytRetry">${ic('refresh')}Try again</button></div>`;
      grid.querySelector('#ytRetry').onclick = load;
      return;
    }
    st.items = r;
    grid.innerHTML = r.map(cardHTML).join('');
  }

  async function play(i, pip) {
    const source = st.tab === 'search' ? { kind: 'search', value: st.q } : st.tab === 'foryou' ? { kind: 'foryou' } : { kind: 'topic', value: st.tab };
    const ok = await api('yt:play', { items: st.items, index: i, source, asSecond: !!pip, display: L.selectedDisplay || 'all' });
    if (ok) {
      L.sfx && L.sfx.play('apply');
      L.toast(pip ? 'Playing in the corner of your wallpaper' : 'Playing on your wallpaper. The next video starts by itself.');
      refreshNow();
    }
  }

  L.view('youtube', {
    render,
    destroy() { if (offMedia) offMedia(); offMedia = null; clearInterval(tick); if (st) st.gen++; el = null; }
  });
})();
