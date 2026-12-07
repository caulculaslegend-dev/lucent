/* Lucent accounts: sign up with a permanent username, log in, publish your setup to your public link. */
(function () {
  'use strict';
  const L = window.L;
  const NAME_RE = /^[a-z0-9_]([a-z0-9_.]{0,16}[a-z0-9_])?$/; // 1 to 18 characters

  function friendly(err) {
    const m = String((err && (err.message || err.error_description || err.msg)) || err || 'Something went wrong');
    if (/already registered|already been registered/i.test(m)) return 'That email already has an account. Log in instead.';
    if (/Database error saving new user|duplicate key|username.*taken/i.test(m)) return 'That username was just taken. Try another one.';
    if (/reserved/i.test(m)) return 'That username is reserved. Try another one.';
    if (/Invalid username/i.test(m)) return "That username isn't allowed. Use 1–18 letters, numbers, _ or .";
    if (/Invalid login credentials/i.test(m)) return 'Wrong email or password.';
    if (/Email not confirmed/i.test(m)) return 'Confirm your email first. Check your inbox for the link.';
    if (/Password should be at least|weak password/i.test(m)) return 'Use a stronger password: at least 8 characters.';
    if (/rate limit|too many/i.test(m)) return 'Too many tries. Wait a minute and try again.';
    if (/Failed to fetch|NetworkError|network/i.test(m)) return "Can't reach Lucent's servers. Check your internet connection.";
    return m;
  }

  const A = L.account = {
    enabled: false, client: null, session: null, profile: null, site: '', listeners: [],

    async init() {
      if (!this._cfgSub) {
        this._cfgSub = true;
        // Accounts can be switched on remotely (lucent.json in the repo). Start them up when that happens.
        window.lucent.on('config:changed', async () => { if (this.enabled) return; await this.init(); if (this.enabled) { this.emit(); if (!this.session && !L.state.settings.authSkipped && L.auth && L.state.settings.onboarded) L.toast('Accounts are here: claim your username in Profile'); } });
      }
      const cfg = await L.api('config:get');
      this.site = (cfg.site || '').replace(/\/+$/, ''); this.shareSite = (cfg.shareSite || '').replace(/\/+$/, '');
      if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !window.supabase) return;
      this.enabled = true;
      this.client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'lucent-auth' }
      });
      try { const { data } = await this.client.auth.getSession(); this.session = data.session; } catch { this.session = null; }
      if (this.session) await this.loadProfile().catch(() => {});
      this.client.auth.onAuthStateChange((_ev, s) => {
        const had = !!this.session; this.session = s;
        if (!s) this.profile = null;
        if (had !== !!s) this.emit();
      });
    },
    on(fn) { this.listeners.push(fn); },
    emit() { this.listeners.forEach((f) => { try { f(this); } catch (e) { console.error(e); } }); },
    get user() { return this.session ? this.session.user : null; },
    get username() { return (this.profile && this.profile.username) || (this.user && this.user.user_metadata && this.user.user_metadata.username) || ''; },
    link(name) { return `${this.shareSite || this.site}/u/${encodeURIComponent(name || this.username)}`; },
    shortLink(name) { return this.link(name).replace(/^https?:\/\//, ''); },

    validate(raw) {
      const n = String(raw || '').trim().toLowerCase();
      if (!n.length) return 'Pick a username.';
      if (n.length > 18) return '18 characters at most.';
      if (/[^a-z0-9_.]/.test(n)) return 'Only letters, numbers, _ and . allowed.';
      if (!NAME_RE.test(n) || n.includes('..')) return "Can't start or end with a dot, or use two dots in a row.";
      return '';
    },
    async available(name) {
      const { data, error } = await this.client.rpc('username_available', { name: String(name).toLowerCase() });
      if (error) throw new Error(friendly(error));
      return !!data;
    },
    async renameUsername(raw) {
      if (!this.session) throw new Error('Log in first.');
      const name = String(raw || '').trim().toLowerCase();
      const bad = this.validate(name); if (bad) throw new Error(bad);
      const { data, error } = await this.client.rpc('rename_username', { new_name: name });
      if (error) throw new Error(friendly(error));
      if (this.profile) this.profile.username = name;
      if (this.user) this.user.user_metadata = { ...(this.user.user_metadata || {}), username: name };
      if (L.state && L.state.profile) L.state.profile.username = name;
      this.emit();
      return data;
    },
    async signUp({ username, email, password }) {
      const name = String(username).trim().toLowerCase();
      const bad = this.validate(name); if (bad) throw new Error(bad);
      if (!(await this.available(name))) throw new Error('That username is taken. Try another one.');
      const { data, error } = await this.client.auth.signUp({ email: String(email).trim(), password, options: { data: { username: name } } });
      if (error) throw new Error(friendly(error));
      this.session = data.session || null;
      if (!this.session) return { confirm: true };
      await this.loadProfile().catch(() => {});
      await L.api('settings:set', { authSkipped: false });
      this.emit();
      return { confirm: false };
    },
    async logIn({ email, password }) {
      const { data, error } = await this.client.auth.signInWithPassword({ email: String(email).trim(), password });
      if (error) throw new Error(friendly(error));
      this.session = data.session;
      await this.loadProfile().catch(() => {});
      await L.api('settings:set', { authSkipped: false });
      this.emit();
    },
    async resetPassword(email) {
      const { error } = await this.client.auth.resetPasswordForEmail(String(email).trim(), { redirectTo: `${this.site}/reset.html` });
      if (error) throw new Error(friendly(error));
    },
    async logOut() { if (this.client) await this.client.auth.signOut().catch(() => {}); this.session = null; this.profile = null; this.emit(); },
    async loadProfile() {
      const { data, error } = await this.client.from('profiles').select('*').eq('id', this.user.id).single();
      if (error) throw error;
      this.profile = data;
      return data;
    },

    // Upload the current wallpaper, avatar and banner, then save the profile and setup that the public page shows.
    async publish(onStep) {
      if (!this.session) throw new Error('Log in first.');
      const uid = this.user.id; const st = L.state; const p = st.profile;
      const step = (t) => onStep && onStep(t);
      step('Packing your setup…');
      const assets = await L.api('share:assets');
      const bucket = this.client.storage.from('setups');
      const up = async (name, a) => {
        if (!a) return '';
        const blob = new Blob([a.data], { type: a.mime });
        const { error } = await bucket.upload(`${uid}/${name}`, blob, { upsert: true, contentType: a.mime, cacheControl: '60' });
        if (error) throw new Error(friendly(error));
        return `${bucket.getPublicUrl(`${uid}/${name}`).data.publicUrl}?v=${Date.now().toString(36)}`;
      };
      // A live wallpaper that's too big (or not an MP4) gets a share copy, so the page stays live.
      let wall = assets.wallpaper;
      if (!wall && assets.videoSource && window.LucentShareVideo) {
        try {
          step('Making a share copy of your live wallpaper…');
          const r = await window.LucentShareVideo.make(assets.videoSource.fileUrl, { onProgress: (k) => step(`Making a share copy of your live wallpaper… ${Math.round(k * 100)}%`) });
          wall = { kind: 'video', mime: 'video/mp4', ext: 'mp4', data: await r.blob.arrayBuffer() };
        } catch (e) {
          console.warn('share copy', e);
          try { const b = await window.LucentShareVideo.poster(assets.videoSource.fileUrl); wall = { kind: 'image', mime: 'image/jpeg', ext: 'jpg', data: await b.arrayBuffer() }; } catch { wall = assets.thumb; }
        }
      }
      step('Uploading your wallpaper…');
      const wallUrl = await up(wall ? `wallpaper.${wall.ext}` : '', wall);
      step('Uploading your profile pictures…');
      const avatarUrl = await up('avatar.jpg', assets.avatar);
      const bannerUrl = await up('banner.jpg', assets.banner);
      step('Saving your page…');
      const owned = L.shop ? L.shop.owned : new Set();
      const accessories = (p.accessories || []).filter((id) => owned.has(id)).slice(0, 6);
      const style = { accessories, nameEffect: p.nameEffect, bgEffect: p.bgEffect, glow: p.glow, cardOpacity: p.cardOpacity, cardBlur: p.cardBlur, cursorTrail: p.cursorTrail, badges: p.badges, links: p.links, location: p.location, music: p.music, showWidgets: p.showWidgets, showDock: p.showDock };
      const { error: e1 } = await this.client.from('profiles').update({ display_name: (p.name || this.username).slice(0, 40), bio: (p.bio || '').slice(0, 300), avatar_url: avatarUrl || null, banner_url: bannerUrl || null, accent: p.accent || st.settings.accent, style }).eq('id', uid);
      if (e1) throw new Error(friendly(e1));
      const data = {
        v: 1,
        wallpaper: wallUrl ? { type: wall.kind, url: wallUrl } : (assets.youtube ? { type: 'youtube', videoId: assets.youtube.videoId, title: assets.youtube.title } : null),
        widgets: p.showWidgets === false ? [] : (st.widgets || []),
        dock: p.showDock === false ? [] : (assets.dock || []),
        island: { modules: st.settings.islandCfg.modules, look: (assets.island && assets.island.look) || {}, notch: (assets.island && assets.island.notch) || null },
        dockStyle: assets.dockStyle || null,
        theme: { accent: st.settings.accent, accent2: st.settings.accent2, effect: st.settings.effect },
        screen: assets.screen
      };
      const { error: e2 } = await this.client.from('setups').upsert({ user_id: uid, data, updated_at: new Date().toISOString() });
      if (e2) throw new Error(friendly(e2));
      await this.loadProfile().catch(() => {});
      await L.api('settings:set', { lastPublished: Date.now() });
      return this.link();
    }
  };
  A.friendly = friendly;
})();
