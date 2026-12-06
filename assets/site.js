/* Lucent website: downloads and the install guide, the film, the feature clips, the accessory try-on,
   the most-liked wallpapers and the "new version" note. The MacBook lives in mac.js. */
(function () {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const repo = String(window.LUCENT_RELEASES || '').trim();

  // header line once you scroll
  const top = $('.top');
  const onScroll = () => top && top.classList.toggle('scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---------------------------------------------------------------- config + Lucent's servers (public, read-only)
  let cfgP = null;
  const cfg = () => (cfgP = cfgP || fetch('lucent.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  async function rest(path, body) {
    const c = await cfg(); if (!c.supabaseUrl || !c.supabaseAnonKey) return null;
    const h = { apikey: c.supabaseAnonKey, Authorization: `Bearer ${c.supabaseAnonKey}` };
    const r = await fetch(`${c.supabaseUrl}/rest/v1/${path}`, body ? { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { headers: h });
    return r.ok ? r.json() : null;
  }

  // ---------------------------------------------------------------- which computer is this?
  const FILES = { mac: 'Lucent-mac-apple-silicon.dmg', intel: 'Lucent-mac-intel.dmg', win: 'Lucent-windows-setup.exe' };
  const verTag = String(window.LUCENT_VERSION || '').trim().replace(/^v/, '');
  const fileUrl = (kind) => `https://github.com/${repo}/releases/${verTag ? 'download/v' + verTag : 'latest/download'}/${FILES[kind]}`;
  const ua = navigator.userAgent;
  const plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  const phone = /iPhone|iPad|Android|Mobile/i.test(ua) || (/Mac/.test(plat) && navigator.maxTouchPoints > 1);
  const os = phone ? 'other' : /mac/i.test(plat + ua) ? 'mac' : /win/i.test(plat + ua) ? 'win' : 'other';
  let macKind = 'mac';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/intel|amd|radeon|nvidia/i.test(r) && !/apple/i.test(r)) macKind = 'intel';
  } catch (e) { /* Apple Silicon is the safe guess */ }
  if (os === 'mac' && navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
    navigator.userAgentData.getHighEntropyValues(['architecture']).then((v) => { if (v.architecture === 'x86') { macKind = 'intel'; paintMine(); } }).catch(() => {});
  }
  function paintMine() {
    const l = $('#dlLabel'); const s = $('#dlSub'); if (!l) return;
    if (os === 'win') { l.textContent = 'Download for Windows'; s.textContent = 'Windows 10 and 11'; }
    else if (os === 'mac') { l.textContent = 'Download for Mac'; s.textContent = macKind === 'intel' ? 'Intel' : 'Apple Silicon'; }
    else { l.textContent = 'Download Lucent'; s.textContent = 'For Mac and Windows'; }
  }
  paintMine();
  if (repo) fetch(`https://api.github.com/repos/${repo}/releases/latest`).then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (j && j.tag_name && $('#ver')) $('#ver').textContent = `Version ${String(j.tag_name).replace(/^v/, '')}, free`;
    if (j && j.tag_name && $('#footVer')) $('#footVer').textContent = `Version ${String(j.tag_name).replace(/^v/, '')}. Free for Mac and Windows.`;
    updateNote(j);
  }).catch(() => {});

  // ---------------------------------------------------------------- the one-line installer
  const base = /^https?:/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? `${location.origin}${location.pathname.replace(/[^/]*$/, '')}` : 'https://downloadlucent.vercel.app/';
  const CMD = `curl -fsSL ${base}install.sh | bash`;
  if ($('#cmdText')) $('#cmdText').textContent = CMD;
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); } catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (er) { /* manual */ } t.remove(); }
    if (btn) { const o = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = o; }, 1600); }
  }
  if ($('#cmdCopy')) $('#cmdCopy').onclick = (e) => copy(CMD, e.currentTarget);

  // ---------------------------------------------------------------- the install guide, then the download
  const STEPS = {
    mac: (kind) => [
      { h: 'Open the file you downloaded', p: `When the download finishes, open <b>${FILES[kind]}</b> from your Downloads folder.`, fig: `<div class="fileRow"><img src="assets/icon-64.png?v=240" alt=""><div><b>${FILES[kind]}</b><small>Downloads</small></div></div>` },
      { h: 'Drag Lucent into Applications', p: 'A window opens. Drag the Lucent icon onto the <b>Applications</b> folder, like any other Mac app.', fig: '<img src="assets/shots/dmg-window.webp?v=251" alt="The Lucent disk image window: drag Lucent onto the Applications folder" width="660" height="448">' },
      { h: 'Open Lucent, then click Done', p: 'Open Lucent from Applications. The first time, your Mac says it can’t check it, because it isn’t from the App Store. Click <b>Done</b>.', fig: '<div class="alertM"><img src="assets/icon-256.png?v=240" alt=""><b>“Lucent” Not Opened</b>Apple could not verify “Lucent” is free of malware that may harm your Mac or compromise your privacy.<div class="bt"><span class="pri">Done</span><span>Move to Bin</span></div></div>' },
      { h: 'Click Open Anyway', p: 'Open <b>System Settings</b>, then <b>Privacy &amp; Security</b>. Scroll down and click <b>Open Anyway</b> next to Lucent, then use your password or Touch ID.', fig: '<div class="mockS"><div class="h">Privacy &amp; Security</div><div class="b">Security<div class="row2"><span>“Lucent” was blocked to protect your Mac.</span><span class="oa">Open Anyway</span></div></div></div>' },
      { h: 'Confirm, and you’re in', p: 'Your Mac asks once more. Click <b>Open Anyway</b>. From then on Lucent opens like any other app and updates itself.', fig: '<div class="alertM"><img src="assets/icon-256.png?v=240" alt=""><b>Open “Lucent”?</b>Only open apps you trust.<div class="bt"><span class="pri">Open Anyway</span><span>Cancel</span></div></div>' }
    ],
    win: () => [
      { h: 'Run the installer', p: `When the download finishes, open <b>${FILES.win}</b> from your Downloads. If your browser asks whether to keep it, choose <b>Keep</b>.`, fig: `<div class="fileRow"><img src="assets/icon-64.png?v=240" alt=""><div><b>${FILES.win}</b><small>Downloads</small></div></div>` },
      { h: 'Click More info, then Run anyway', p: 'Windows shows this for new apps it hasn’t seen many times yet. Click <b>More info</b>, then <b>Run anyway</b>.', fig: '<div class="winM"><div class="h">Windows protected your PC</div>Microsoft Defender SmartScreen prevented an unrecognised app from starting.<div style="margin-top:8px;text-decoration:underline">More info</div><div class="b2"><span>Run anyway</span><span>Don’t run</span></div></div>' },
      { h: 'That’s it', p: 'Lucent installs in a few seconds, without an admin password, and opens straight away. Next time, find it in the Start menu.', fig: '<div class="fileRow"><img src="assets/icon-64.png?v=240" alt=""><div><b>Lucent</b><small>Start menu</small></div></div>' }
    ]
  };
  const sheet = $('#sheet'); let gOs = 'mac'; let step = 0; let started = false; let lastFocus = null;
  const kindNow = () => (gOs === 'win' ? 'win' : macKind);
  function startDownload() {
    const a = document.createElement('a'); a.href = fileUrl(kindNow()); a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
  }
  function paintSheet() {
    $('#sheetT').textContent = phone ? 'Lucent is for Mac and Windows' : gOs === 'win' ? 'Install Lucent on Windows' : 'Install Lucent on your Mac';
    $('#sheetS').textContent = phone ? 'Open this page on your computer to download it.' : started ? 'Your download has started.' : 'Have a look at the steps first. The download starts at the end.';
    $$('.oss button', sheet).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.os === gOs)));
    $('.oss', sheet).hidden = phone;
    const body = $('#sheetBody');
    if (phone) {
      body.innerHTML = '<div class="done"><p>Lucent runs on Mac and Windows computers, not on phones or tablets. Send yourself this page and open it on your computer.</p><div class="row"><button type="button" class="btn ink sm" id="copyLink">Copy the link</button></div></div>';
      $('#copyLink').onclick = (e) => copy(location.origin + location.pathname, e.currentTarget);
      return;
    }
    if (started) {
      body.innerHTML = `<div class="done"><svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27" fill="#16151c"/><path d="M17 29l7 7 15-16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><h3>Your download has started</h3><p>When it finishes, follow the steps you just saw. If nothing happened, start it again.</p><div class="row"><button type="button" class="btn ink sm" id="again">Download again</button><button type="button" class="btn line sm" id="review">See the steps again</button></div></div>`;
      $('#again').onclick = startDownload; $('#review').onclick = () => { started = false; step = 0; paintSheet(); };
      return;
    }
    const steps = STEPS[gOs](kindNow()); const s = steps[step]; const last = step === steps.length - 1;
    const arch = gOs === 'mac' && last ? `<div class="arch" role="group" aria-label="Which Mac"><button type="button" data-k="mac" aria-pressed="${macKind === 'mac'}">Apple Silicon (M1 and newer)</button><button type="button" data-k="intel" aria-pressed="${macKind === 'intel'}">Intel</button></div>` : '';
    const quick = gOs === 'mac' ? `<p class="fine" style="margin-top:18px">Rather skip the security steps? Paste one line into Terminal instead: <a href="#install" id="toQuick">use the quick way</a>.</p>` : '';
    body.innerHTML = `<div class="stage2"><div><span class="n">step ${step + 1} of ${steps.length}</span><h3>${s.h}</h3><p>${s.p}</p>${arch}${step === 0 ? quick : ''}</div><div class="fig">${s.fig}</div></div>
      <div class="sfoot"><div class="dots">${steps.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div>${step ? '<button type="button" class="btn line sm" id="back">Back</button>' : ''}<button type="button" class="btn ink sm" id="next">${last ? (gOs === 'win' ? 'Download for Windows' : 'Download for Mac') : 'Next'}</button></div>`;
    $$('.arch button', body).forEach((b) => { b.onclick = () => { macKind = b.dataset.k; paintMine(); paintSheet(); }; });
    if ($('#back')) $('#back').onclick = () => { step--; paintSheet(); };
    if ($('#toQuick')) $('#toQuick').onclick = () => closeSheet();
    $('#next').onclick = () => { if (!last) { step++; paintSheet(); $('#next').focus(); return; } started = true; startDownload(); paintSheet(); };
  }
  function openSheet(kind) {
    gOs = kind === 'win' || (kind === 'auto' && os === 'win') ? 'win' : 'mac';
    if (kind === 'mac' || kind === 'intel') macKind = kind;
    step = 0; started = false; lastFocus = document.activeElement;
    sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('on'));
    paintSheet(); setTimeout(() => { const b = $('#next') || $('#sheetX'); if (b) b.focus(); }, 60);
  }
  function closeSheet() { sheet.classList.remove('on'); setTimeout(() => { sheet.hidden = true; }, 250); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-dl]'); if (b) { e.preventDefault(); openSheet(b.dataset.dl); } });
  $('#sheetX').onclick = closeSheet;
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
  $$('.oss button', sheet).forEach((b) => { b.onclick = () => { gOs = b.dataset.os; step = 0; started = false; paintSheet(); }; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

  // ---------------------------------------------------------------- the film and the feature clips
  const film = $('#filmVideo'); const player = $('#player');
  if (film && $('#filmPlay')) {
    $('#filmPlay').onclick = () => { player.classList.add('on'); film.muted = false; film.play().catch(() => {}); };
    film.addEventListener('play', () => player.classList.add('on'));
  }
  const clips = $$('.part video');
  if ('IntersectionObserver' in window && !calm) {
    const io = new IntersectionObserver((es) => es.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) { if (!v.src && v.dataset.src) v.src = v.dataset.src; v.play().catch(() => {}); } else if (!v.paused) v.pause();
    }), { threshold: 0.35 });
    clips.forEach((v) => io.observe(v));
  }

  // ---------------------------------------------------------------- try on accessories
  const ACC = window.LucentAccessories;
  const PRICE = { animalcat: 199, animalfrog: 199, animalcatwings: 249, animalfox: 199, animalcatheart: 249, animalwitch: 249, animalbat: 199, animalcrown: 299, auroraglass: 299, emberframe: 299, pixelbloom: 249, laceframe: 249, crtframe: 249, chromeframe: 299, plasma: 199, fireflies: 149, confetti: 149, bubbles: 149, vinyl: 199, pixelheart: 149, chrome: 199, holo: 199, wings: 249, lights: 199, tree: 199, santa: 149, presents: 149, wreath: 199, snow: 149, antlers: 149, snowglobe: 249, icicles: 149, baubles: 149, gingerbread: 99, mistletoe: 99, frost: 149, holly: 99, candy: 149, bow: 149, bunny: 149, catears: 99, flowercrown: 199, hearts: 99, butterflies: 199, clouds: 149, y2k: 149, sakura: 149, rgb: 199, headset: 199, fire: 249, glitch: 199, lightning: 199, coderain: 199, orbit: 149, neon: 149, crown: 199, halo: 149, goldname: 199, rainbowname: 149, aurora: 199, stars: 99, pumpkin: 149, bats: 99, sparkle: 0 };
  const money = (c) => (!c ? 'Free' : new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(c / 100));
  if (ACC && $('#items')) {
    const card = $('#tryCard'); let set = new Date().getMonth() === 11 ? 'christmas' : 'frames'; let wearing = []; let touched = false;
    const dress = () => ACC.apply(card, $('.av', card), wearing, { seed: 4, nameEl: $('.nm span', card) });
    const paintSets = () => { $('#sets').innerHTML = ACC.SETS.map(([id, n]) => `<button type="button" data-set="${id}" aria-pressed="${id === set}">${esc(n)}</button>`).join(''); };
    const paintItems = () => {
      $('#items').innerHTML = ACC.LIST.filter((a) => a.set === set).map((a) => `<button type="button" class="acc" data-id="${a.id}" aria-pressed="${wearing.includes(a.id)}"><b>${esc(a.name)}</b><em>${money(PRICE[a.id])}</em><span>${esc(a.blurb)}</span></button>`).join('');
    };
    const toggle = (id) => {
      const slot = ACC.BY[id].slot;
      wearing = wearing.includes(id) ? wearing.filter((x) => x !== id) : [...wearing.filter((x) => ACC.BY[x].slot !== slot), id];
      dress(); paintItems();
      $('#tryNote').textContent = wearing.length ? `Wearing ${wearing.map((x) => ACC.BY[x].name.toLowerCase()).join(', ')}.` : 'Pick anything on the right.';
    };
    $('#sets').addEventListener('click', (e) => { const b = e.target.closest('[data-set]'); if (!b) return; touched = true; set = b.dataset.set; paintSets(); paintItems(); });
    $('#items').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b) return; touched = true; toggle(b.dataset.id); });
    paintSets(); paintItems();
    // Until someone picks something, the card shows off a few outfits by itself.
    const OUTFITS = [['auroraglass', 'sakura', 'vinyl'], ['emberframe', 'confetti'], ['pixelbloom', 'fireflies'], ['laceframe', 'sakura'], ['chromeframe', 'confetti', 'vinyl'], ['frost', 'sakura'], ['wreath', 'fireflies']];
    let oi = 0;
    const show = () => { if (touched) return; wearing = OUTFITS[oi % OUTFITS.length].slice(); oi++; dress(); paintItems(); };
    const shopEl = $('#shop'); let timer = null;
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { if (es[0].isIntersecting) { if (!timer) { show(); if (!calm) timer = setInterval(show, 3600); } } else { clearInterval(timer); timer = null; } }).observe(shopEl);
    else show();
    // live prices, if the shop is open
    rest('shop_items?select=id,price_cents,active&active=eq.true').then((rows) => { if (rows && rows.length) { rows.forEach((r) => { PRICE[r.id] = r.price_cents; }); paintItems(); } }).catch(() => {});
  }

  // ---------------------------------------------------------------- most liked (only art that may be shown here)
  (async function liked() {
    const box = $('#likedStrip'); if (!box) return;
    try {
      const [rows, coll] = await Promise.all([rest('rpc/popular_wallpapers', { lim: 30, days: 30 }), fetch('collections.json?v=250').then((r) => r.json()).catch(() => ({ items: [] }))]);
      if (!rows || !rows.length) return;
      const byId = Object.fromEntries((coll.items || []).map((x) => [x.id, x]));
      const list = rows.map((r) => {
        const key = String(r.wallpaper || ''); const meta = r.meta || {};
        if (key.startsWith('collections:')) { const c = byId[key.split(':')[1]]; return c ? { title: c.title, by: c.author, thumb: c.thumb, likes: r.likes } : null; }
        if (key.startsWith('community:') && /^https:\/\//.test(meta.thumb || '')) return { title: meta.title || 'Shared wallpaper', by: meta.author || 'Lucent user', thumb: meta.thumb, likes: r.likes };
        return null;
      }).filter(Boolean).slice(0, 12);
      if (list.length < 3) return;
      box.innerHTML = list.map((x) => `<figure><img src="${esc(x.thumb)}" alt="" loading="lazy" width="480" height="300"><figcaption><b>${esc(x.title)}</b><span>${Number(x.likes) || 0} ♥</span></figcaption></figure>`).join('');
      $('#liked').hidden = false;
    } catch (e) { /* stays hidden */ }
  })();

  // ---------------------------------------------------------------- "a new version is out" (once per version, for 3 weeks)
  function updateNote(j) {
    if (!j || !j.tag_name) return;
    const ver = String(j.tag_name).replace(/^v/, '');
    const fresh = Date.now() - new Date(j.published_at || 0).getTime() < 21 * 864e5;
    const seen = store.get('lucent-seen-version');
    if (!seen) { store.set('lucent-seen-version', ver); return; } // first visit: nothing is "new" yet
    if (seen === ver || !fresh) { store.set('lucent-seen-version', ver); return; }
    const notes = String(j.body || '').split(/\r?\n/).map((l) => l.trim()).filter((l) => /^[-*•]\s+/.test(l)).map((l) => l.replace(/^[-*•]\s+/, '').replace(/\*\*(.+?)\*\*/g, '$1')).slice(0, 4);
    const box = document.createElement('div'); box.className = 'upd'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', `Lucent ${ver} is out`);
    box.innerHTML = `<div class="t"><img src="assets/icon-256.png?v=240" alt=""><h3>Lucent ${esc(ver)} is out</h3><button class="x" type="button" aria-label="Close">×</button></div>${notes.length ? `<ul>${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}<div class="r"><button class="btn ink sm" type="button" data-dl="auto">Get it</button><button class="btn line sm" type="button" data-later>Later</button></div>`;
    const close = () => { store.set('lucent-seen-version', ver); box.classList.remove('on'); setTimeout(() => box.remove(), 400); };
    box.addEventListener('click', (e) => { if (e.target.closest('.x,[data-later],[data-dl]')) close(); });
    document.body.appendChild(box); setTimeout(() => box.classList.add('on'), 1800);
  }
})();
