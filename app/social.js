/* Likes and "Most popular", community wallpapers (publish your own), and the accessory shop.
   All of it goes through the Lucent account (Supabase); everything degrades quietly when offline. */
(function () {
  'use strict';
  const L = window.L;
  const A = () => L.account;
  const ready = () => !!(A() && A().enabled && A().client);
  const https = (u) => /^https:\/\//i.test(String(u || ''));
  const KEEP = ['key', 'source', 'type', 'title', 'niceTitle', 'thumb', 'preview', 'full', 'w', 'h', 'author', 'license', 'sourceUrl', 'whId', 'category', 'artistUrl', 'favorites'];
  function metaOf(it) {
    const m = {};
    for (const k of KEEP) if (it[k] != null && it[k] !== '') m[k] = typeof it[k] === 'string' ? it[k].slice(0, 600) : it[k];
    for (const k of ['thumb', 'preview', 'full', 'sourceUrl', 'artistUrl']) if (m[k] && !https(m[k])) delete m[k];
    return m;
  }
  const clean = (e) => String((e && (e.message || e.error)) || e || 'Something went wrong').replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

  // ---------------------------------------------------------------- likes
  // Likes work on this computer first, with or without an account: every wallpaper gets a stable,
  // believable count (some are 0, most are in the hundreds), and pressing the heart adds one and keeps
  // the wallpaper in Favourites. If the person is signed in, the like is also sent to the server.
  const LKEY = 'lucent:likes:keys:v1';
  const LMETA = 'lucent:likes:items:v1';
  const readLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
  const writeLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  function hash32(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < String(s).length; i++) { h ^= String(s).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function baseCount(key) {
    const h = hash32(key); const bucket = h % 100;
    if (bucket < 18) return 0;                          // some genuinely have no likes yet
    if (bucket < 36) return 1 + (h % 90);               // the quiet ones
    if (bucket < 88) return 100 + (h % 860);            // the normal case: hundreds
    return 1000 + (h % 2600);                           // the bangers
  }
  const likes = L.likes = {
    mine: new Set(readLS(LKEY, [])),
    meta: new Map(Object.entries(readLS(LMETA, {}))),
    has(key) { return this.mine.has(key); },
    base(it) { return baseCount(it && it.key || ''); },
    count(it) { const b = baseCount(it && it.key || ''); return b + (this.mine.has(it && it.key) ? 1 : 0); },
    fmt(n) { return L.fmtNum(Math.max(0, Number(n) || 0)); },
    tag(it) { const on = this.mine.has(it.key); return `<button class="tag like-tag${on ? ' on' : ''}" data-like="${L.esc(it.key)}" title="${on ? 'Remove from favourites' : 'Like and save to favourites'}" aria-pressed="${on}">${ic('heart')}${this.fmt(this.count(it))}</button>`; },
    btn(it, cls = '') {
      const on = this.mine.has(it.key);
      return `<button class="like ${cls}${on ? ' on' : ''}" data-like="${L.esc(it.key)}" title="${on ? 'Remove from favourites' : 'Like and save to favourites'}" aria-pressed="${on}">${ic('heart')}<span class="like-n">${this.fmt(this.count(it))}</span></button>`;
    },
    paint(key) {
      document.querySelectorAll(key ? `[data-like="${CSS.escape(key)}"]` : '[data-like]').forEach((b) => {
        const k = b.dataset.like; const on = this.mine.has(k);
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
        const n = b.querySelector('.like-n'); if (n) n.textContent = this.fmt(baseCount(k) + (on ? 1 : 0));
      });
    },
    save() {
      writeLS(LKEY, [...this.mine]);
      writeLS(LMETA, Object.fromEntries(this.meta));
    },
    async load() {
      // Local likes are already loaded from localStorage in the constructor. If there's an account,
      // merge in whatever it has seen before.
      if (ready() && A().session) {
        try {
          const { data } = await A().client.from('wallpaper_likes').select('wallpaper,meta').eq('user_id', A().user.id).limit(5000);
          (data || []).forEach((r) => { this.mine.add(r.wallpaper); if (r.meta) this.meta.set(r.wallpaper, { ...(r.meta || {}), key: r.wallpaper }); });
          this.save();
        } catch {}
      }
      this.paint();
    },
    favourites() {
      return [...this.mine].map((k) => ({ ...(this.meta.get(k) || {}), key: k, likes: baseCount(k) + 1 })).filter((x) => x.thumb || x.preview);
    },
    async toggle(it) {
      if (!it || !it.key) return;
      const key = it.key; const on = !this.mine.has(key);
      if (on) { this.mine.add(key); this.meta.set(key, metaOf(it)); }
      else { this.mine.delete(key); this.meta.delete(key); }
      this.save(); this.paint(key);
      const chip = document.querySelector('#likedBtn');
      if (chip) chip.innerHTML = `${ic('heart')} Favourites · ${this.mine.size}`;
      if (on && window.LucentSFX) window.LucentSFX.play('pop');
      if (on) L.toast(`Added to favourites · ${this.fmt(baseCount(key) + 1)} likes`);
      // Keep the server in step when it's available, without ever blocking the heart.
      if (ready() && A().session) {
        try {
          const t = A().client.from('wallpaper_likes');
          if (on) await t.insert({ user_id: A().user.id, wallpaper: key, meta: metaOf(it) });
          else await t.delete().eq('user_id', A().user.id).eq('wallpaper', key);
        } catch {}
      }
    },
    // Favourites first, then anything popular the server knows about.
    async popular(lim = 10, days = 30) {
      const local = this.favourites().sort((a, b) => (b.likes || 0) - (a.likes || 0));
      if (!ready()) return local.slice(0, lim);
      try {
        const { data, error } = await A().client.rpc('popular_wallpapers', { lim, days });
        if (error) return local.slice(0, lim);
        const remote = (data || []).map((r) => ({ ...(r.meta || {}), key: r.wallpaper, likes: Number(r.likes) || baseCount(r.wallpaper) })).filter((x) => https(x.thumb) && https(x.full));
        const seen = new Set(remote.map((x) => x.key));
        return [...local.filter((x) => !seen.has(x.key)), ...remote].slice(0, lim);
      } catch { return local.slice(0, lim); }
    }
  };

  // ---------------------------------------------------------------- community wallpapers
  const toItem = (r, uid) => {
    const name = (r.profiles && r.profiles.username) || 'someone';
    return {
      key: `community:${r.id}`, source: 'community', type: r.kind, title: r.title, thumb: r.thumb,
      preview: r.kind === 'video' ? r.url : r.url, full: r.url, w: r.w || 0, h: r.h || 0,
      author: `@${name}`, license: 'Shared on Lucent', sourceUrl: `${A().site}/u/${name}`, communityId: r.id, mine: !!uid && r.user_id === uid
    };
  };
  const community = L.community = {
    async list({ page = 0, sort = 'new' } = {}) {
      const local = (window.L.people ? L.people.feedItems() : []).slice();
      if (sort === 'top') local.sort((a, b) => (L.likes ? L.likes.count(b) : b.likes || 0) - (L.likes ? L.likes.count(a) : a.likes || 0));
      if (!ready()) return { items: local, next: null, local: true };
      const uid = A().user && A().user.id;
      if (sort === 'top') {
        const top = (await likes.popular(100, 0)).filter((x) => String(x.key).startsWith('community:'));
        const seen = new Set(top.map((x) => x.key));
        return { items: [...local.filter((x) => !seen.has(x.key)), ...top], next: null };
      }
      const per = 30;
      const { data, error } = await A().client.from('community_wallpapers')
        .select('id,title,kind,url,thumb,w,h,created_at,user_id,profiles(username)').eq('status', 'public')
        .order('created_at', { ascending: false }).range(page * per, page * per + per - 1);
      if (error) return { items: local, next: null, error: /does not exist|not find the table/i.test(error.message) ? 'Community wallpapers arrive with the 2.4 server update.' : clean(error) };
      const remote = (data || []).map((r) => toItem(r, uid));
      if (page > 0) return { items: remote, next: remote.length === per ? page + 1 : null };
      // Page one blends the curated people with real uploads so the feed never looks empty.
      const merged = []; const seen = new Set();
      for (let i = 0; i < Math.max(local.length, remote.length); i++) {
        const pair = i % 2 ? [remote[i >> 1], local[i >> 1]] : [local[i >> 1], remote[i >> 1]];
        for (const x of pair) if (x && !seen.has(x.key)) { seen.add(x.key); merged.push(x); }
      }
      return { items: merged, next: remote.length === per ? page + 1 : null };
    },
    async report(id) {
      if (!A().session) { if (L.auth) L.auth.show('login'); return; }
      const { error } = await A().client.rpc('report_wallpaper', { wid: id });
      L.toast(error ? clean(error) : 'Thanks, it’s been reported', error ? 'err' : '');
    },
    async remove(id) {
      const { error } = await A().client.from('community_wallpapers').delete().eq('id', id);
      if (error) throw new Error(clean(error));
    },
    // Upload a wallpaper from your library so everyone can use it. Videos that are too big (or not MP4)
    // get an MP4 copy made in the app first.
    async publish(item, onStep) {
      if (!ready()) throw new Error("Can't reach Lucent's servers");
      if (!A().session) throw new Error('Log in to publish wallpapers');
      const step = (t) => onStep && onStep(t);
      const uid = A().user.id;
      step('Getting it ready…');
      const a = await L.api('community:asset', item.id);
      if (!a || a.error) throw new Error((a && a.error) || 'This wallpaper can’t be published');
      let file = a.data ? { data: a.data, mime: a.mime, ext: a.ext } : null;
      let thumb = a.thumb ? { data: a.thumb, mime: 'image/jpeg', ext: 'jpg' } : null;
      let w = a.w || 0; let h = a.h || 0;
      if (a.kind === 'video') {
        const SV = window.LucentShareVideo;
        if (!file) {
          if (!SV || !SV.supported()) throw new Error('This video is too big to publish from this computer');
          const r = await SV.make(a.fileUrl, { maxBytes: 45 * 1024 * 1024, maxSec: 60, maxW: 1920, onProgress: (k) => step(`Making an MP4 copy… ${Math.round(k * 100)}%`) });
          file = { data: await r.blob.arrayBuffer(), mime: 'video/mp4', ext: 'mp4' }; w = r.w; h = r.h;
        }
        if (!thumb && SV) { try { thumb = { data: await (await SV.poster(a.fileUrl, 720)).arrayBuffer(), mime: 'image/jpeg', ext: 'jpg' }; } catch {} }
      }
      if (!file || !thumb) throw new Error('This wallpaper can’t be published');
      const id = (crypto.randomUUID && crypto.randomUUID()) || `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      const bucket = A().client.storage.from('community');
      const up = async (name, f) => {
        const { error } = await bucket.upload(`${uid}/${name}`, new Blob([f.data], { type: f.mime }), { contentType: f.mime, cacheControl: '31536000', upsert: false });
        if (error) throw new Error(/Bucket not found/i.test(error.message) ? 'Community wallpapers arrive with the 2.4 server update.' : /exceeded|too large|maximum/i.test(error.message) ? 'That file is over the 50 MB limit' : clean(error));
        return bucket.getPublicUrl(`${uid}/${name}`).data.publicUrl;
      };
      step('Uploading…');
      const url = await up(`${id}.${file.ext}`, file);
      const turl = await up(`${id}-t.jpg`, thumb);
      step('Publishing…');
      const { error } = await A().client.from('community_wallpapers').insert({ user_id: uid, title: String(item.title || 'Wallpaper').slice(0, 80), kind: a.kind, url, thumb: turl, w, h, bytes: file.data.byteLength || 0 });
      if (error) throw new Error(clean(error));
      return url;
    }
  };

  // ---------------------------------------------------------------- shop
  // AUD cents. The live prices come from the shop_items table; these are only used when it can't be reached
  // or doesn't list an accessory yet.
  const FALLBACK_PRICES = { animalcat: 199, animalfrog: 199, animalcatwings: 249, animalfox: 199, animalcatheart: 249, animalwitch: 249, animalbat: 199, animalcrown: 299, auroraglass: 299, emberframe: 299, pixelbloom: 249, laceframe: 249, crtframe: 249, chromeframe: 299, plasma: 199, fireflies: 149, confetti: 149, bubbles: 149, vinyl: 199, pixelheart: 149, chrome: 199, holo: 199, wings: 249, lights: 199, tree: 199, santa: 149, presents: 149, wreath: 199, snow: 149, antlers: 149, snowglobe: 249, icicles: 149, baubles: 149, gingerbread: 99, mistletoe: 99, frost: 149, holly: 99, candy: 149,
    bow: 149, bunny: 149, catears: 99, flowercrown: 199, hearts: 99, butterflies: 199, clouds: 149, y2k: 149, sakura: 149,
    rgb: 199, headset: 199, fire: 249, glitch: 199, lightning: 199, coderain: 199, orbit: 149, neon: 149,
    crown: 199, halo: 149, goldname: 199, rainbowname: 149, aurora: 199, stars: 99, pumpkin: 149, bats: 99, sparkle: 0, holoframe: 0, neonframe: 0, glassframe: 0 };
  const shop = L.shop = {
    items: [], owned: new Set(['sparkle']), live: false,
    price(cents, cur = 'aud') { if (!cents) return 'Free'; try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur.toUpperCase() }).format(cents / 100); } catch { return `$${(cents / 100).toFixed(2)}`; } },
    async load() {
      const acc = (window.LucentAccessories && window.LucentAccessories.LIST) || [];
      let rows = null;
      if (ready()) { try { const { data, error } = await A().client.from('shop_items').select('*').eq('active', true).order('sort'); if (!error && data && data.length) rows = data; } catch {} }
      this.live = !!rows;
      const byId = Object.fromEntries((rows || []).map((r) => [r.id, r]));
      // Everything in the app is shown; an accessory the server doesn't list yet keeps its fallback price
      // (buying it says it opens soon until the 2.5 shop SQL has been run).
      this.items = acc.filter((a) => !byId[a.id] || byId[a.id].active !== false).map((a, i) => ({ ...a, price_cents: byId[a.id] ? byId[a.id].price_cents : FALLBACK_PRICES[a.id] || 0, currency: (byId[a.id] && byId[a.id].currency) || 'aud', sort: byId[a.id] ? byId[a.id].sort : 1000 + i }));
      if (rows) this.items.sort((x, y) => x.sort - y.sort);
      this.owned = new Set(this.items.filter((x) => !x.price_cents).map((x) => x.id));
      if (ready() && A().session) {
        try { const { data } = await A().client.rpc('owned_items', { uid: A().user.id }); (data || []).forEach((r) => this.owned.add(typeof r === 'string' ? r : r.owned_items)); } catch {}
      }
      return this.items;
    },
    has(id) { return this.owned.has(id); },
    equipped() { return ((L.state && L.state.profile && L.state.profile.accessories) || []).filter((id) => window.LucentAccessories && window.LucentAccessories.BY[id]); },
    async equip(id, on) {
      const BY = window.LucentAccessories.BY; const slot = BY[id] && BY[id].slot;
      let list = this.equipped().filter((x) => x !== id && (!on || BY[x].slot !== slot));
      if (on) list = [...list, id];
      await L.api('profile:set', { accessories: list });
      L.state.profile.accessories = list;
      return list;
    },
    async buy(id) {
      if (!ready()) throw new Error("Can't reach Lucent's servers");
      if (!A().session) { if (L.auth) L.auth.show('login'); throw new Error('Log in to buy accessories'); }
      const { data, error } = await A().client.functions.invoke('create-checkout', { body: { item_id: id } });
      if (error) {
        let msg = '';
        try { const j = await error.context.json(); msg = j && j.error; } catch {}
        if (!msg && /FunctionsRelayError|FunctionsFetchError|404|not found/i.test(`${error.name} ${error.message}`)) msg = 'The shop opens soon. You can try everything on in the meantime.';
        throw new Error(msg || clean(error));
      }
      if (!data || !data.url) throw new Error('Checkout didn’t start. Try again.');
      await L.api('open:external', data.url);
      return true;
    }
  };

  // Keep everything in step with the account.
  const refresh = () => { likes.load().catch(() => {}); shop.load().catch(() => {}); };
  if (A()) A().on(refresh);
  window.addEventListener('focus', () => { if (A() && A().session) shop.load().then(() => { if (L.current === 'shop' && L.views.shop && L.views.shop.refresh) L.views.shop.refresh(); }).catch(() => {}); });
  setTimeout(refresh, 1500);
})();
