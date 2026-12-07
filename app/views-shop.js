/* Shop — accessories for your profile card (Christmas lights, a Santa hat, frames…). Try anything on for
   free; buying unlocks it for your public page. Payments go through Stripe (see supabase/functions). */
(function () {
  'use strict';
  const { api, esc } = L;
  const SETS = (window.LucentAccessories && window.LucentAccessories.SETS) || [['christmas', 'Christmas', ''], ['classic', 'All year', ''], ['free', 'Free', '']];
  let el = null; let trying = []; let busy = '';

  function me() {
    const p = (L.state && L.state.profile) || {};
    return { name: p.name || (L.account && L.account.username) || 'You', user: (L.account && L.account.username) || p.username || 'you', avatar: p.avatarUrl || '', banner: p.bannerUrl || '', accent: p.accent || (L.state && L.state.settings.accent) || '#8b7bff' };
  }
  function cardHTML(m, cls = '') {
    return `<div class="sc-card ${cls}" style="--acc:${esc(m.accent)}"><div class="banner" style="${m.banner ? `background-image:url('${esc(m.banner)}')` : ''}"></div>
      <div class="av" style="${m.avatar ? `background-image:url('${esc(m.avatar)}')` : ''}">${m.avatar ? '' : esc((m.name || 'L')[0].toUpperCase())}</div>
      <div class="nm"><span>${esc(m.name)}</span></div><div class="un">@${esc(m.user)}</div></div>`;
  }
  function dress(root, ids, seed) {
    const card = root.querySelector('.sc-card'); if (!card || !window.LucentAccessories) return;
    window.LucentAccessories.apply(card, card.querySelector('.av'), ids, { seed, nameEl: card.querySelector('.nm span') });
  }

  function itemHTML(it) {
    const S = L.shop; const owned = S.has(it.id); const on = S.equipped().includes(it.id); const tried = trying.includes(it.id);
    const price = S.price(it.price_cents, it.currency);
    const main = owned
      ? `<button class="btn sm ${on ? 'on' : 'primary'}" data-equip="${it.id}">${on ? `${ic('check')}Wearing` : 'Wear it'}</button>`
      : `<button class="btn sm primary" data-buy="${it.id}"${busy === it.id ? ' disabled' : ''}>${busy === it.id ? 'Opening checkout…' : `${ic('bag')}Buy ${esc(price)}`}</button>`;
    return `<div class="sh-item${tried ? ' trying' : ''}" data-id="${it.id}">
      <div class="sh-prev">${cardHTML(me(), 'mini')}</div>
      <div class="sh-meta"><div><b>${esc(it.name)}</b><span>${esc(it.blurb)}</span></div><div class="sh-price">${owned ? '<span class="own">Owned</span>' : esc(price)}</div></div>
      <div class="sh-acts">${main}${owned ? '' : `<button class="btn sm ghost" data-try="${it.id}">${tried ? 'Take off' : 'Try on'}</button>`}</div>
    </div>`;
  }

  async function render(root) {
    el = root; trying = [];
    root.innerHTML = `<div class="page shop">
      <div class="page-head"><div><h1 class="page-title">Shop</h1><p class="page-sub">Avatar decorations, profile effects and nameplates for your profile card. Try anything on for free, buy the ones you love, and they show on your Lucent page.</p></div></div>
      <div class="sh-layout">
        <div id="sh-list"><div class="skeleton" style="height:240px;border-radius:20px"></div></div>
        <aside class="sh-side"><div class="panel sh-you"><h4>${ic('user')} Your card</h4><div class="sh-big" id="sh-big"></div>
          <div class="muted small" id="sh-note"></div>
          <div class="row" style="margin-top:12px"><button class="btn" id="sh-prof">${ic('edit')}Edit profile</button><button class="btn primary" id="sh-pub">${ic('upload')}Update my page</button></div></div></aside>
      </div></div>`;
    root.querySelector('#sh-prof').onclick = () => L.go('profile');
    root.querySelector('#sh-pub').onclick = async (e) => {
      const A = L.account; const b = e.currentTarget;
      if (!A || !A.enabled) return L.toast("Can't reach Lucent's servers", 'err');
      if (!A.session) { L.toast('Log in to publish your page'); return L.auth && L.auth.show('login'); }
      b.disabled = true;
      try { await A.publish((t) => { root.querySelector('#sh-note').textContent = t; }); root.querySelector('#sh-note').textContent = 'Your page is up to date.'; L.toast('Your page is updated'); }
      catch (err) { root.querySelector('#sh-note').textContent = err.message; }
      b.disabled = false;
    };
    root.addEventListener('click', onClick);
    await L.shop.load().catch(() => {});
    if (el === root) paint();
  }

  function paint() {
    if (!el) return;
    const S = L.shop; const list = el.querySelector('#sh-list');
    // New accessories ship in the client first, so they can be tried on even before the shop SQL is run.
    const local = (window.LucentAccessories ? window.LucentAccessories.LIST : [])
      .filter((a) => !S.items.some((x) => x.id === a.id))
      .map((a) => ({ ...a, price_cents: 149, currency: 'AUD' }));
    const items = [...S.items, ...local];
    list.innerHTML = (S.live ? '' : `<div class="notice" style="margin-bottom:18px">${ic('info')}<div>Buying opens soon. You can try everything on right now and see how it looks.</div></div>`)
      + SETS.map(([k, n, sub]) => { const xs = items.filter((x) => x.set === k); return xs.length ? `<section class="sh-set"><div class="hrow-head"><div><h2>${n}</h2><p>${sub}</p></div></div><div class="sh-grid">${xs.map(itemHTML).join('')}</div></section>` : ''; }).join('');
    list.querySelectorAll('.sh-item').forEach((n, i) => dress(n, [n.dataset.id], i + 3));
    paintBig();
  }
  function paintBig() {
    const big = el && el.querySelector('#sh-big'); if (!big) return;
    big.innerHTML = cardHTML(me(), 'large');
    const ids = [...L.shop.equipped(), ...trying];
    dress(big, ids, 1);
    const note = el.querySelector('#sh-note');
    if (note && !note.dataset.busy) note.textContent = trying.length ? 'Trying on: only you can see this until you buy it.' : ids.length ? 'This is how your card looks on your page.' : 'Pick something to try it on.';
  }

  async function onClick(e) {
    const t = e.target.closest('[data-try],[data-buy],[data-equip]'); if (!t) return;
    const S = L.shop;
    if (t.dataset.try) {
      const id = t.dataset.try; const slot = window.LucentAccessories.BY[id].slot;
      trying = trying.includes(id) ? trying.filter((x) => x !== id) : [...trying.filter((x) => window.LucentAccessories.BY[x].slot !== slot), id];
      paint(); return;
    }
    if (t.dataset.equip) {
      const id = t.dataset.equip; const on = !S.equipped().includes(id);
      await S.equip(id, on); if (window.LucentSFX) window.LucentSFX.play(on ? 'on' : 'off');
      trying = trying.filter((x) => window.LucentAccessories.BY[x].slot !== window.LucentAccessories.BY[id].slot);
      paint(); return;
    }
    if (t.dataset.buy) {
      busy = t.dataset.buy; paint();
      try { await S.buy(busy); L.toast('Checkout opened in your browser. Come back here when you’ve paid.'); }
      catch (err) { L.toast(err.message, /opens soon/.test(err.message) ? '' : 'err'); }
      busy = ''; paint();
    }
  }

  L.view('shop', {
    render,
    refresh() { paint(); },
    onAccount() { if (el) L.shop.load().then(paint).catch(() => {}); },
    destroy() { el = null; }
  });
})();
