/* Profile & share — a guns.lol-style profile card over your setup, shareable by link or file. */
(function () {
  'use strict';
  const { api, $, $$, esc } = L;
  const LINKS = {
    discord: ['Discord', '💬', '#5865F2'], youtube: ['YouTube', '▶', '#FF0033'], tiktok: ['TikTok', '♪', '#111111'], instagram: ['Instagram', '◎', '#E1306C'],
    x: ['X / Twitter', '𝕏', '#000000'], github: ['GitHub', '⌥', '#24292f'], twitch: ['Twitch', '◧', '#9146FF'], spotify: ['Spotify', '♫', '#1DB954'],
    roblox: ['Roblox', '◆', '#E2231A'], gunslol: ['guns.lol', '✦', '#18181b'], steam: ['Steam', '⚙', '#1b2838'], soundcloud: ['SoundCloud', '☁', '#FF5500'], kofi: ['Ko-fi', '☕', '#29ABE0'],
    website: ['Website', '🌐', '#334155'], email: ['Email', '✉', '#475569']
  };
  const BADGES = { verified: ['✔️', 'Verified'], developer: ['💻', 'Developer'], gamer: ['🎮', 'Gamer'], artist: ['🎨', 'Artist'], music: ['🎧', 'Music'], early: ['🌟', 'Early supporter'], premium: ['💎', 'Premium'], owner: ['👑', 'Owner'], bughunter: ['🐛', 'Bug hunter'], og: ['🔥', 'OG'], creator: ['📹', 'Creator'], night: ['🌙', 'Night owl'] };
  let fx = null; let wctl = null; let typeT = null; let saveT = null; let el = null; let p = null;

  let pendingPatch = {};
  function save(patch) {
    Object.assign(p, patch); Object.assign(pendingPatch, patch);
    clearTimeout(saveT);
    saveT = setTimeout(() => { const send = pendingPatch; pendingPatch = {}; api('profile:set', send); }, 300);
    preview();
  }

  function render(root) {
    el = root; p = { ...L.state.profile };
    root.innerHTML = `<div class="page">
      <div class="page-head"><div><h1 class="page-title">Your page</h1><p class="page-sub">One link that shows your whole setup: wallpaper, widgets, dock and your profile card. Like a link in bio for your desktop.</p></div>
        <div class="row"><button class="btn" id="sh-prev">${ic('eye')}Preview</button><button class="btn" id="sh-file">${ic('download')}Save as web page</button></div></div>
      <div id="pf-link" class="pf-link"></div>
      <div id="sh-out"></div>
      <div class="pf-layout">
        <div>
          <div class="panel"><h4>${ic('user')} Identity</h4>
            <div class="row" style="margin-bottom:14px"><button class="btn sm" id="pf-av">${ic('image')}Avatar…</button><button class="btn sm" id="pf-bn">${ic('image')}Banner…</button>${p.avatar ? '<button class="btn sm ghost" id="pf-avx">Remove avatar</button>' : ''}${p.banner ? '<button class="btn sm ghost" id="pf-bnx">Remove banner</button>' : ''}</div>
            <div class="two"><div class="field"><label>Display name</label><input class="input" id="pf-name" value="${esc(p.name)}" placeholder="Brian"></div>${L.account && L.account.session ? `<div class="field"><label>Username</label><div class="input locked" style="display:flex;align-items:center;gap:8px"><span>@${esc(L.account.username)}</span><button class="btn sm" type="button" id="pf-rename" style="margin-left:auto">Change · $1.99</button></div><span class="muted small">Your old username is retired forever after a change.</span></div>` : `<div class="field"><label>Username</label><input class="input" id="pf-user" value="${esc(p.username)}" placeholder="yourname"></div>`}</div>
            <div class="field"><label>Bio</label><textarea class="input" id="pf-bio" rows="3" placeholder="building cool stuff ✦">${esc(p.bio)}</textarea></div>
            <div class="field"><label>Location</label><input class="input" id="pf-loc" value="${esc(p.location)}" placeholder="Australia"></div>
            <div class="set-row"><div class="txt"><b>Typewriter bio</b><span>Types your bio out letter by letter</span></div>${L.switchHTML('pf-tw', p.bioTypewriter)}</div>
          </div>
          <div class="panel"><h4>${ic('palette')} Look</h4>
            <div class="field"><label>Accent</label><div class="color"><input type="color" id="pf-acc" value="${p.accent}"><div class="swatches">${['#8b7bff', '#3ee0d0', '#ff5c8a', '#ffb44d', '#4ade80', '#4d96ff', '#ffffff', '#f43f5e'].map((c) => `<span class="swatch" data-acc="${c}" style="background:${c};border-radius:50%"></span>`).join('')}</div></div></div>
            <div class="two"><div class="field"><label>Name effect</label><select class="select" id="pf-ne">${['none', 'glow', 'rainbow', 'sparkle'].map((x) => `<option ${p.nameEffect === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div class="field"><label>Background effect</label><select class="select" id="pf-be">${window.LucentFX.TYPES.map((x) => `<option ${p.bgEffect === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>
            <div class="field"><label>Glow</label>${L.rangeHTML('pf-glow', p.glow, 0, 1, 0.05, (v) => Math.round(v * 100) + '%')}</div>
            <div class="field"><label>Card opacity</label>${L.rangeHTML('pf-co', p.cardOpacity, 0, 0.95, 0.05, (v) => Math.round(v * 100) + '%')}</div>
            <div class="field"><label>Card blur</label>${L.rangeHTML('pf-cb', p.cardBlur, 0, 40, 1, (v) => v + 'px')}</div>
            <div class="set-row"><div class="txt"><b>Cursor trail on share page</b></div>${L.switchHTML('pf-ct', p.cursorTrail)}</div>
            <div class="set-row"><div class="txt"><b>Show my widgets</b></div>${L.switchHTML('pf-sw', p.showWidgets)}</div>
            <div class="set-row"><div class="txt"><b>Show a dock</b></div>${L.switchHTML('pf-sd', p.showDock)}</div>
          </div>
          <div class="panel"><h4>${ic('gift')} Accessories</h4><div class="acc-chips" id="pf-acc-list"></div><div class="row" style="margin-top:10px"><button class="btn sm" id="pf-shop">${ic('bag')}Open the shop</button></div></div>
          <div class="panel"><h4>${ic('star')} Badges</h4><div class="badge-pick" id="pf-badges">${Object.entries(BADGES).map(([k, [e, n]]) => `<button data-b="${k}" title="${n}" class="${p.badges.includes(k) ? 'on' : ''}">${e}</button>`).join('')}</div></div>
          <div class="panel"><h4>${ic('link')} Links</h4><div id="pf-links"></div><button class="btn sm" id="pf-addlink">${ic('plus')}Add link</button></div>
          <div class="panel"><h4>${ic('music')} Profile song</h4><div class="field" style="margin:0"><label>Spotify track or playlist link (plays on your share page)</label><input class="input" id="pf-music" value="${esc(p.music)}" placeholder="https://open.spotify.com/track/…"></div></div>
        </div>
        <div class="pf-preview" id="pf-prev"><div class="pbg"></div><canvas id="pf-fx"></canvas><div id="pf-w"></div><div class="pf-card" id="pf-card"></div><div class="pf-dock" id="pf-dock"></div></div>
      </div>
    </div>`;

    const q = (s) => root.querySelector(s);
    const bindText = (id, key) => { q(id).oninput = (e) => save({ [key]: e.target.value }); };
    const rb = q('#pf-rename');
    if (rb) rb.onclick = () => {
      const A = L.account; if (!A || !A.session) return L.auth && L.auth.show('login');
      const m = L.modal(`<div class="onb" style="text-align:left"><h2 style="font-size:24px">Change your username</h2><p class="muted">$1.99, once. The old username is retired and can never be claimed again.</p><label class="field"><span>New username</span><input class="input" id="rnName" maxlength="18" placeholder="yourname"></label><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-close>Cancel</button><button class="btn primary" id="rnGo">Change username</button></div></div>`, { size: 'sm' });
      const input = m.el.querySelector('#rnName'); const go = m.el.querySelector('#rnGo');
      setTimeout(() => input.focus(), 60);
      input.oninput = () => { input.value = input.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''); };
      go.onclick = async () => {
        const name = input.value.trim();
        if (!name) return L.toast('Type a username first', 'err');
        go.disabled = true;
        try { await A.renameUsername(name); L.toast('Username changed to @' + name); m.close(); L.go('profile'); }
        catch (e) {
          go.disabled = false;
          if (/Buy a username change/i.test(e.message)) {
            try { await L.shop.buy('username-change'); L.toast('After paying, press Change again and pick the new name'); m.close(); }
            catch (err) { L.toast(err.message, 'err'); }
          } else L.toast(e.message, 'err');
        }
      };
    };
    bindText('#pf-name', 'name'); if (q('#pf-user')) bindText('#pf-user', 'username'); bindText('#pf-bio', 'bio'); bindText('#pf-loc', 'location'); bindText('#pf-music', 'music');
    q('#pf-tw').onchange = (e) => save({ bioTypewriter: e.target.checked });
    q('#pf-acc').oninput = (e) => save({ accent: e.target.value });
    root.querySelectorAll('[data-acc]').forEach((s) => s.onclick = () => { q('#pf-acc').value = s.dataset.acc; save({ accent: s.dataset.acc }); });
    q('#pf-ne').onchange = (e) => save({ nameEffect: e.target.value });
    q('#pf-be').onchange = (e) => save({ bgEffect: e.target.value });
    L.bindRange(root, 'pf-glow', (v) => Math.round(v * 100) + '%', (v) => save({ glow: v }));
    L.bindRange(root, 'pf-co', (v) => Math.round(v * 100) + '%', (v) => save({ cardOpacity: v }));
    L.bindRange(root, 'pf-cb', (v) => v + 'px', (v) => save({ cardBlur: v }));
    q('#pf-ct').onchange = (e) => save({ cursorTrail: e.target.checked });
    q('#pf-sw').onchange = (e) => save({ showWidgets: e.target.checked });
    q('#pf-sd').onchange = (e) => save({ showDock: e.target.checked });
    q('#pf-badges').onclick = (e) => { const b = e.target.closest('[data-b]'); if (!b) return; const set = new Set(p.badges); set.has(b.dataset.b) ? set.delete(b.dataset.b) : set.add(b.dataset.b); b.classList.toggle('on'); save({ badges: [...set] }); };
    q('#pf-av').onclick = async () => { const u = await api('profile:pickImage', 'avatar'); if (u) { p.avatarUrl = u; preview(); } };
    q('#pf-bn').onclick = async () => { const u = await api('profile:pickImage', 'banner'); if (u) { p.bannerUrl = u; preview(); } };
    const avx = q('#pf-avx'); if (avx) avx.onclick = () => { p.avatarUrl = ''; api('profile:set', { avatar: '' }); preview(); avx.remove(); };
    const bnx = q('#pf-bnx'); if (bnx) bnx.onclick = () => { p.bannerUrl = ''; api('profile:set', { banner: '' }); preview(); bnx.remove(); };
    q('#pf-addlink').onclick = () => { p.links = [...p.links, { type: 'discord', url: '' }]; links(); };
    q('#pf-shop').onclick = () => L.go('shop');
    q('#pf-acc-list').onclick = async (e) => { const b = e.target.closest('[data-acc-id]'); if (!b || !L.shop) return; const on = !L.shop.equipped().includes(b.dataset.accId); await L.shop.equip(b.dataset.accId, on); p.accessories = L.state.profile.accessories; paintAcc(); preview(); };
    paintAcc();
    if (L.shop) L.shop.load().then(() => { if (el === root) { paintAcc(); preview(); } }).catch(() => {});
    paintLink();
    q('#sh-file').onclick = async () => { const f = await api('share:exportPage'); if (f) L.toast('Share page saved — upload it anywhere or send the file'); };
    q('#sh-prev').onclick = () => api('share:preview');
    links();
    setupPreview();
    preview(true);
  }

  // Owned accessories as switches: one per kind can be worn at a time.
  function paintAcc() {
    const box = el && el.querySelector('#pf-acc-list'); if (!box || !L.shop || !window.LucentAccessories) return;
    const own = window.LucentAccessories.LIST.filter((a) => L.shop.has(a.id));
    const on = L.shop.equipped();
    box.innerHTML = own.length ? own.map((a) => `<button class="chip${on.includes(a.id) ? ' on' : ''}" data-acc-id="${a.id}">${esc(a.name)}</button>`).join('') : '<div class="muted small">Nothing yet. Try things on in the shop.</div>';
  }

  function links() {
    const box = el.querySelector('#pf-links');
    box.innerHTML = p.links.map((l, i) => `<div class="link-row"><select class="select" data-lt="${i}">${Object.entries(LINKS).map(([k, [n]]) => `<option value="${k}" ${l.type === k ? 'selected' : ''}>${n}</option>`).join('')}</select><input class="input" data-lu="${i}" value="${esc(l.url)}" placeholder="${l.type === 'email' ? 'you@example.com' : l.type === 'discord' ? 'discord.gg/yourserver or username' : 'https://…'}"><button class="btn icon sm ghost" data-lx="${i}">${ic('x')}</button></div>`).join('') || '<p class="muted small" style="margin-top:0">Add your socials — they show as icons on your card.</p>';
    box.oninput = (e) => { const u = e.target.closest('[data-lu]'); if (u) { p.links[+u.dataset.lu].url = u.value.trim(); save({ links: p.links }); } };
    box.onchange = (e) => { const t = e.target.closest('[data-lt]'); if (t) { p.links[+t.dataset.lt].type = t.value; save({ links: p.links }); } };
    box.onclick = (e) => { const x = e.target.closest('[data-lx]'); if (x) { p.links.splice(+x.dataset.lx, 1); save({ links: p.links }); links(); } };
  }

  function setupPreview() {
    const cur = L.currentItem();
    const bg = el.querySelector('.pbg');
    if (cur && cur.type === 'video') bg.innerHTML = `<video src="${cur.fileUrl}" autoplay muted loop playsinline style="width:100%;height:100%;object-fit:cover"></video>`;
    else if (L.thumbOf(cur)) bg.style.backgroundImage = `url("${cur.type === 'image' ? cur.fileUrl : L.thumbOf(cur)}")`;
    else bg.style.background = '#1c1c1f';
    fx = window.LucentFX.create(el.querySelector('#pf-fx'), { type: p.bgEffect, density: 0.5, color: '#ffffff', cursor: true });
    const prev = el.querySelector('#pf-prev');
    prev.addEventListener('mousemove', (e) => { const r = prev.getBoundingClientRect(); fx.cursor((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
    const d = L.state.displays.find((x) => x.primary) || { bounds: { width: 1512, height: 982 } };
    wctl = window.LucentWidgets.mount(el.querySelector('#pf-w'), { widgets: p.showWidgets ? L.state.widgets : [], screenW: d.bounds.width, screenH: d.bounds.height, accent: L.state.settings.accent, ctx: { media: L.media, stats: L.stats, profile: p, weather: (c, u) => api('weather:get', c, u) } });
  }

  function linkHref(l) {
    if (!l.url) return '';
    if (l.type === 'email') return `mailto:${l.url}`;
    return /^https?:\/\//.test(l.url) ? l.url : `https://${l.url}`;
  }

  function preview(first) {
    const card = el.querySelector('#pf-card'); if (!card) return;
    const prev = el.querySelector('#pf-prev');
    prev.style.setProperty('--pacc', p.accent); prev.style.setProperty('--glow', p.glow);
    prev.style.setProperty('--co', p.cardOpacity); prev.style.setProperty('--cb', `${p.cardBlur}px`);
    if (fx) fx.set({ type: p.bgEffect, color: p.accent === '#ffffff' ? '#ffffff' : '#ffffff' });
    if (wctl) wctl.update(p.showWidgets ? L.state.widgets : []);
    const music = p.music && /spotify\.com\/(track|playlist|album)/.test(p.music);
    card.innerHTML = `<div class="banner" style="${p.bannerUrl ? `background-image:url('${p.bannerUrl}')` : ''}"></div>
      <div class="av" style="${p.avatarUrl ? `background-image:url('${p.avatarUrl}')` : ''}">${p.avatarUrl ? '' : esc((p.name || 'L')[0])}</div>
      <div class="nm ${p.nameEffect}">${esc(p.name || 'Your name')}</div>
      <div class="un">@${esc(p.username || 'username')}</div>
      ${p.badges.length ? `<div class="badges">${p.badges.map((b) => BADGES[b] ? `<span class="bdg" title="${BADGES[b][1]}">${BADGES[b][0]}</span>` : '').join('')}</div>` : ''}
      <div class="bio" id="pf-bio-out"></div>
      ${p.location ? `<div class="loc">📍 ${esc(p.location)}</div>` : ''}
      ${p.links.filter((l) => l.url).length ? `<div class="links">${p.links.filter((l) => l.url).map((l) => { const [n, g, c] = LINKS[l.type] || LINKS.website; return `<a title="${n}" data-href="${esc(linkHref(l))}" style="background:${c}cc"><span style="font-size:18px;font-weight:800">${g}</span></a>`; }).join('')}</div>` : ''}
      ${music ? `<div class="music"><div class="mart">♫</div><div><b>Profile song</b><span>Plays on your share page</span></div></div>` : ''}
      ${(() => { const cur = L.currentItem(); return cur ? `<div class="wall-chip"><i style="${L.thumbOf(cur) ? `background-image:url('${esc(L.thumbOf(cur))}')` : ''}"></i><span>Wallpaper</span><b>${esc(cur.title || 'Wallpaper')}</b></div>` : ''; })()}
      ${(() => { const A = L.account; const pr = A && A.profile; if (!pr || !pr.created_at) return ''; return `<div class="pstats"><span>Joined ${esc(new Date(pr.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }))}</span>${L.likes && L.likes.mine.size ? `<span>${L.likes.mine.size} liked</span>` : ''}</div>`; })()}`;
    if (window.LucentAccessories && L.shop) {
      const wear = (p.accessories || L.shop.equipped()).filter((id) => L.shop.has(id));
      requestAnimationFrame(() => window.LucentAccessories.apply(card, card.querySelector('.av'), wear, { seed: 2, nameEl: card.querySelector('.nm') }));
    }
    card.querySelectorAll('[data-href]').forEach((a) => a.onclick = () => api('open:external', a.dataset.href));
    el.querySelector('#pf-dock').style.display = p.showDock ? '' : 'none';
    el.querySelector('#pf-dock').innerHTML = ['#ff5f57', '#febc2e', '#28c840', p.accent, '#4d96ff', '#b06bff'].map((c, i) => `<i style="background:linear-gradient(135deg, ${c}, ${c}88)"></i>`).join('');
    const out = card.querySelector('#pf-bio-out');
    clearInterval(typeT);
    if (p.bioTypewriter && p.bio) {
      let i = 0; out.innerHTML = '<span class="caret"></span>';
      typeT = setInterval(() => { i++; out.innerHTML = `${esc(p.bio.slice(0, i))}<span class="caret"></span>`; if (i >= p.bio.length) clearInterval(typeT); }, 45);
    } else out.textContent = p.bio || '';
    if (!first) card.style.animation = 'none';
  }

  async function shareLink() {
    const r = await api('share:link');
    const out = el.querySelector('#sh-out');
    if (r.url) {
      try { await navigator.clipboard.writeText(r.url); } catch {}
      L.toast('Share link copied to clipboard');
    }
    out.innerHTML = `<div class="panel" style="margin-bottom:18px;animation:rise .4s var(--ease)">
      ${r.url ? `<h4>${ic('check')} Link copied</h4><div class="share-box"><input class="input" readonly value="${esc(r.url)}"><button class="btn" id="cp">${ic('copy')}Copy</button><button class="btn" id="op">${ic('external')}Open</button></div>` : `<h4>${ic('link')} One-time setup for share links</h4><p class="muted" style="margin-top:0">Share links need a tiny viewer page hosted somewhere public (free). Lucent makes it for you:</p><ol class="muted" style="margin:0 0 12px;padding-left:18px;line-height:1.8"><li>Click <b>Export viewer site</b> and pick an empty folder.</li><li>Drag that folder onto <b>Cloudflare Pages</b>, <b>Vercel</b> or <b>Netlify</b> (free).</li><li>Paste the site address below. Done — every link you copy works from then on.</li></ol><div class="share-box"><input class="input" id="base" placeholder="https://my-setup.pages.dev"><button class="btn" id="exv">${ic('download')}Export viewer site</button><button class="btn primary" id="savebase">Save</button></div><p class="muted small">No hosting? Use <b>Export share page</b> instead — it makes a single .html file with your setup baked in that you can send to anyone.</p>`}
      ${r.warnings.filter((w) => !/viewer URL/.test(w)).map((w) => `<div class="notice warn" style="margin-top:12px">${ic('info')}<div>${esc(w)}</div></div>`).join('')}
    </div>`;
    const q = (s) => out.querySelector(s);
    if (q('#cp')) q('#cp').onclick = () => { navigator.clipboard.writeText(r.url); L.toast('Copied'); };
    if (q('#op')) q('#op').onclick = () => api('open:external', r.url);
    if (q('#exv')) q('#exv').onclick = async () => { const f = await api('share:exportViewer'); if (f) L.toast('Viewer site exported — upload that folder'); };
    if (q('#savebase')) q('#savebase').onclick = async () => { const v = q('#base').value.trim(); if (!/^https?:\/\//.test(v)) return L.toast('Enter a full https:// address', 'err'); await api('settings:set', { shareBase: v }); shareLink(); };
  }

  // The link card: claim a username, publish, copy, open.
  function ago(t) { if (!t) return 'never'; const s = Math.round((Date.now() - t) / 1000); if (s < 60) return 'just now'; if (s < 3600) return `${Math.round(s / 60)} min ago`; if (s < 86400) return `${Math.round(s / 3600)} h ago`; return new Date(t).toLocaleDateString(); }
  function paintLink() {
    const box = el && el.querySelector('#pf-link'); if (!box) return;
    const A = L.account;
    if (!A || !A.enabled) {
      box.innerHTML = `<div class="pf-link-card"><div class="pfl-main"><div class="pfl-label">Share link</div><div class="pfl-url muted">Your setup travels inside the link. No account needed.</div></div><div class="row"><button class="btn primary" id="pfl-old">${ic('link')}Copy share link</button></div></div>`;
      box.querySelector('#pfl-old').onclick = shareLink;
      return;
    }
    if (!A.session) {
      box.innerHTML = `<div class="pf-link-card claim"><div class="pfl-main"><div class="pfl-label">Claim your Lucent page</div><div class="pfl-url"><b>@yourname</b></div><div class="muted small">Pick a username once and it's yours forever.</div></div><div class="row"><button class="btn" id="pfl-in">Log in</button><button class="btn primary" id="pfl-up">${ic('sparkles')}Create account</button></div></div>`;
      box.querySelector('#pfl-in').onclick = () => L.auth.show('login');
      box.querySelector('#pfl-up').onclick = () => L.auth.show('signup');
      return;
    }
    const last = L.state.settings.lastPublished;
    box.innerHTML = `<div class="pf-link-card live"><div class="pfl-main"><div class="pfl-label"><span class="dot${last ? ' on' : ''}"></span>${last ? 'Your page is live' : 'Not published yet'}</div><div class="pfl-url">@${esc(A.username)}</div><div class="muted small" id="pfl-status">${last ? `Last published ${ago(last)}` : 'Publish to put your setup on your page.'}</div></div>
      <div class="row"><button class="btn" id="pfl-copy">${ic('copy')}Copy</button><button class="btn" id="pfl-open">${ic('external')}Open</button><button class="btn primary" id="pfl-pub">${ic('upload')}${last ? 'Update my page' : 'Publish my setup'}</button></div></div>`;
    box.querySelector('#pfl-copy').onclick = async () => { try { await navigator.clipboard.writeText(A.link()); } catch {} L.toast('Link copied'); };
    box.querySelector('#pfl-open').onclick = () => api('open:external', A.link());
    box.querySelector('#pfl-pub').onclick = async (e) => {
      const b = e.currentTarget; if (b.disabled) return; b.disabled = true;
      const stEl = box.querySelector('#pfl-status');
      try { const url = await A.publish((t) => { stEl.textContent = t; }); stEl.textContent = 'Published just now'; try { await navigator.clipboard.writeText(url); } catch {} L.toast('Your page is live. Link copied.'); setTimeout(paintLink, 400); }
      catch (err) { stEl.textContent = err.message; L.toast(err.message, 'err'); }
      b.disabled = false;
    };
  }

  L.view('profile', {
    render,
    onAccount() { if (el) { paintLink(); } },
    destroy() { if (fx) fx.destroy(); if (wctl) wctl.destroy(); clearInterval(typeT); fx = null; wctl = null; },
    onMedia(m) { if (wctl) wctl.setData({ media: m }); },
    onStats(s) { if (wctl) wctl.setData({ stats: s }); }
  });
  L.PROFILE_LINKS = LINKS; L.PROFILE_BADGES = BADGES;
})();
