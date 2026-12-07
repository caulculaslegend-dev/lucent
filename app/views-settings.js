/* Settings */
(function () {
  'use strict';
  const { api, $, esc } = L;
  const ACCENTS = [['#8b7bff', '#3ee0d0'], ['#ff5c8a', '#ffb44d'], ['#4d96ff', '#3ee0d0'], ['#4ade80', '#3ee0d0'], ['#f43f5e', '#b06bff'], ['#ffb44d', '#ff5c8a'], ['#e5e7eb', '#9ca3af'], ['#b06bff', '#ff5cf0']];

  L.view('settings', {
    onAccount() { if (this._el) this.paintAccount(this._el); },
    paintAccount(el) {
      const box = el.querySelector('#accBox'); if (!box) return;
      const A = L.account;
      if (!A || !A.enabled) { box.innerHTML = '<p class="muted small" style="margin:0">Accounts aren\'t switched on in this version yet. Everything else works without one.</p>'; return; }
      if (!A.session) {
        box.innerHTML = `<div class="set-row"><div class="txt"><b>Not logged in</b><span>Create an account to claim a username and get your own link</span></div><button class="btn sm primary" id="accIn">Log in or sign up</button></div>`;
        box.querySelector('#accIn').onclick = () => L.auth.show('signup');
        return;
      }
      box.innerHTML = `<div class="set-row"><div class="txt"><b>@${esc(A.username)}</b><span>${esc(A.user.email || '')}</span></div><div class="row"><button class="btn sm" id="accOpen">${ic('external')}My page</button><button class="btn sm" id="accOut">Log out</button></div></div>`;
      box.querySelector('#accOpen').onclick = () => api('open:external', A.link());
      box.querySelector('#accOut').onclick = async () => { await A.logOut(); L.toast('Logged out'); this.paintAccount(el); };
    },
    render(el, params) {
      const s = L.state.settings;
      const row = (id, title, sub, on) => `<div class="set-row"><div class="txt"><b>${title}</b><span>${sub}</span></div>${L.switchHTML(id, on)}</div>`;
      const REC = window.LUCENT_SOUNDPACKS || [];
      const recKey = REC.filter((p) => p.kind === 'key');
      const recClick = REC.filter((p) => p.kind === 'click');
      const curKey = s.keyPack || 'aula';
      const curClick = s.clickPack || (['soft', 'glass', 'retro'].includes(s.soundPack) ? s.soundPack : 'soft');
      const keyOpts = [...recKey.map((p) => [p.id, p.name]), ['thock', 'Lucent Thocky'], ['cream', 'Lucent Creamy'], ['none', 'Off']];
      const clickOpts = [['soft', 'Soft'], ['glass', 'Glass'], ['retro', 'Retro'], ...recClick.map((p) => [p.id, p.name]), ['none', 'Off']];
      const opt = (list, cur) => list.map(([v, n]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
      const credits = REC.map((p) => `${p.name}${p.author ? ' by ' + p.author : ''}`).join(' · ');
      el.innerHTML = `<div class="page">
        <div class="page-head"><div><h1 class="page-title">Settings</h1><p class="page-sub">Lucent ${esc(L.state.version)} · everything saves automatically.</p></div></div>
        <div class="set-layout">
          <nav class="set-nav">${[['account', 'Account'], ['appearance', 'Appearance'], ['mods', 'Mods'], ['sounds', 'Sounds'], ['playback', 'Playback'], ['desktop', 'Desktop'], ['sources', 'Sources'], ['updates', 'Updates'], ['sharing', 'Sharing'], ['general', 'General'], ['shortcuts', 'Shortcuts']].map(([k, n]) => `<a data-jump="${k}">${n}</a>`).join('')}</nav>
          <div>
            <div class="panel" id="s-account"><h4>${ic('user')} Account</h4><div id="accBox"></div></div>
            <div class="panel" id="s-appearance"><h4>${ic('palette')} Appearance</h4>
              <div class="field"><label>Accent</label><div class="swatches">${ACCENTS.map(([a, b]) => `<span class="swatch${s.accent === a && s.accent2 === b ? ' on' : ''}" data-ac="${a},${b}" style="background:linear-gradient(135deg,${a},${b});width:36px;height:36px;border-radius:50%"></span>`).join('')}<input type="color" id="acc1" value="${s.accent}" style="width:36px;height:36px;border:0;padding:0;background:none;border-radius:50%"><input type="color" id="acc2" value="${s.accent2}" style="width:36px;height:36px;border:0;padding:0;background:none;border-radius:50%"></div></div>
              <div class="field"><label>App theme</label><div class="seg" id="uitheme">${[['midnight', 'Midnight'], ['graphite', 'Graphite'], ['oled', 'OLED black'], ['frost', 'Deep blue']].map(([k, n]) => `<button data-v="${k}" class="${s.uiTheme === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
              ${row('rm', 'Reduce motion', 'Turns off animations in the app', s.reduceMotion)}
              ${row('na', 'No anime', 'Hide anime from Home and Explore — the Live tab never shows it', s.hideAnime)}
            </div>
            <div class="panel" id="s-mods"><h4>${ic('sparkles')} Mods</h4>
              <p class="muted small" style="margin-top:0">Mod packs restyle Lucent in one click — accent, theme, effects and motion. Pick one and tweak anything afterwards; your wallpapers and library stay exactly as they are.</p>
              <div class="mod-grid">${[
                ['lucent', 'Lucent', 'The stock look — cool blue, soft glass, full effects', '#0a84ff', '#64d2ff', 'midnight', false, false],
                ['seelen', 'Seelen Glass', 'Purple-teal glass with the graphite shell', '#8b7bff', '#3ee0d0', 'graphite', false, false],
                ['oled', 'OLED Terminal', 'True black, green phosphor, no blur', '#4ade80', '#86efac', 'oled', true, false],
                ['nord', 'Nordic Frost', 'Deep blue shell with icy accents', '#4d96ff', '#3ee0d0', 'frost', false, false],
                ['tokyo', 'Tokyo Neon', 'Pink and violet after midnight', '#ff5c8a', '#b06bff', 'graphite', false, false],
                ['focus', 'Focus', 'Quiet greys, no glass, no motion — lightest on the GPU', '#e5e7eb', '#9ca3af', 'graphite', true, true]
              ].map(([id, name, sub, a, b, theme, low, rm]) => `<button class="mod-card${(s.mod || 'lucent') === id ? ' on' : ''}" data-mod="${id}" data-acc="${a},${b}" data-theme="${theme}" data-low="${low ? 1 : 0}" data-rm="${rm ? 1 : 0}"><i style="background:linear-gradient(135deg,${a},${b})"></i><b>${name}</b><span>${sub}</span></button>`).join('')}</div>
              ${row('lowfx', 'Low effects', 'Turns off glass blur, glow and heavy shadows. Big GPU/memory win on older Macs', s.lowEffects)}
              <div class="set-row"><div class="txt"><b>Reset all mods</b><span>Back to the stock Lucent look</span></div><button class="btn sm" id="modReset">Reset</button></div>
            </div>
            <div class="panel" id="s-sounds"><h4>${ic('volume')} Sounds</h4>
              ${row('snd', 'Sound effects', 'Typing, mouse clicks, toggles and chimes', s.sounds !== false)}
              <div class="set-row"><div class="txt"><b>Keyboard sounds</b><span>What typing sounds like. Keys use their own pack, so they sound like keys — not mouse clicks.</span></div><select class="select" id="keyp" style="width:210px">${opt(keyOpts, curKey)}</select></div>
              <div class="set-row"><div class="txt"><b>Click sounds</b><span>What mouse clicks, buttons and switches sound like.</span></div><select class="select" id="clickp" style="width:210px">${opt(clickOpts, curClick)}</select></div>
              <div class="set-row"><div class="txt"><b>Test typing</b><span>Type in this box to hear the keyboard pack</span></div><input class="input" id="sndtest" placeholder="Type here…" style="max-width:260px" autocomplete="off" spellcheck="false"></div>
              <div class="set-row"><div class="txt"><b>Volume</b><span>How loud the effects are</span></div><div style="width:220px">${L.rangeHTML('sndv', s.soundVolume == null ? 0.5 : s.soundVolume, 0, 1, 0.05, (v) => Math.round(v * 100) + '%')}</div></div>
              ${row('sndh', 'Hover sounds', 'A very soft tick when you move over buttons', !!s.soundHover)}
              <div class="set-row"><div class="txt"><b>Try the click pack</b><span>Buttons, toggles, swipes and alerts</span></div><div class="row" id="sndt">${[['click', 'Click'], ['on', 'Toggle'], ['tab', 'Swipe'], ['apply', 'Apply'], ['error', 'Error']].map(([k, n]) => `<button class="btn sm" data-snd="${k}" data-sfx="none">${n}</button>`).join('')}</div></div>
              <p class="muted small" style="margin:10px 0 0">Keyboard and mouse recordings from <a href="https://mechvibes.com/sound-packs" target="_blank" rel="noreferrer">MechVibes community packs</a>: ${esc(credits)}.</p>
            </div>
            <div class="panel" id="s-playback"><h4>${ic('play')} Playback</h4>
              ${row('pob', 'Pause on battery', 'Saves power when you unplug — resumes on charger', s.pauseOnBattery)}
              ${row('pfs', 'Pause in full-screen apps', 'Stops the wallpaper behind games, videos and full-screen apps. The biggest RAM and battery saving', s.pauseFullscreen)}
              ${row('bsp', 'Set the battery level Lucent shows', 'The island, dock and widgets display the level you pick. The real battery is untouched — handy in class', !!(s.batterySpoof && s.batterySpoof.enabled))}
              <div id="bspBox" style="display:${s.batterySpoof && s.batterySpoof.enabled ? '' : 'none'}">
                <div class="set-row"><div class="txt"><b>Level</b><span>Shown everywhere Lucent draws a battery</span></div><div style="width:220px">${L.rangeHTML('bsl', s.batterySpoof && s.batterySpoof.level != null ? s.batterySpoof.level : 82, 1, 100, 1, (v) => Math.round(v) + '%')}</div></div>
                <div class="set-row"><div class="txt"><b>Show as charging</b><span>Adds the charging bolt and “on power” state</span></div>${L.switchHTML('bsc', !!(s.batterySpoof && s.batterySpoof.charging))}</div>
              </div>
              ${row('mute', 'Mute video wallpapers', 'Live wallpapers play silently', s.muteVideos)}
              <div class="set-row"><div class="txt"><b>Video volume</b><span>When not muted</span></div><div style="width:220px">${L.rangeHTML('vol', s.videoVolume, 0, 1, 0.05, (v) => Math.round(v * 100) + '%')}</div></div>
              <div class="set-row"><div class="txt"><b>Effect frame rate</b><span>Lower = less battery for particle effects</span></div><div class="seg" id="fps">${[30, 60, 120].map((f) => `<button data-v="${f}" class="${s.fps === f ? 'on' : ''}">${f} fps</button>`).join('')}</div></div>
              <div class="set-row"><div class="txt"><b>Shuffle wallpapers</b><span>Change wallpaper automatically</span></div><select class="select" id="rot" style="width:150px">${[[0, 'Never'], [5, 'Every 5 min'], [15, 'Every 15 min'], [30, 'Every 30 min'], [60, 'Every hour'], [360, 'Every 6 hours'], [1440, 'Daily']].map(([v, n]) => `<option value="${v}" ${s.rotateMinutes === v ? 'selected' : ''}>${n}</option>`).join('')}</select><select class="select" id="rotf" style="width:140px"><option value="favorites" ${s.rotateFrom === 'favorites' ? 'selected' : ''}>From favorites</option><option value="library" ${s.rotateFrom === 'library' ? 'selected' : ''}>Whole library</option></select></div>
            </div>
            <div class="panel" id="s-desktop"><h4>${ic('monitor')} Desktop</h4>
              ${row('isl', 'Dynamic Island', 'Notch-style music & quick-actions island at the top of the screen', s.island)}
              <div class="set-row"><div class="txt"><b>Island when idle</b><span>What it shows when nothing is playing</span></div><div class="seg" id="isli">${[['clock', 'Clock'], ['hidden', 'Hide']].map(([k, n]) => `<button data-v="${k}" class="${s.islandIdle === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
              <div class="set-row"><div class="txt"><b>Customize the island</b><span>Pick modules (music, calendar, notes, AI, mirror…), how it opens and what it shows</span></div><button class="btn sm" id="isled">${ic('edit')}Customize</button></div>
              ${row('dkon', 'Lucent Dock', window.lucent.platform === 'darwin' ? 'Replaces the Mac Dock with yours: magnify, bounce, widgets. Turn off to get the normal Dock back' : 'A dock of your apps, folders and sites with magnify and bounce', s.dockCfg && s.dockCfg.enabled)}
              <div class="set-row"><div class="txt"><b>Customize the dock</b><span>Apps, position, size, look and animations</span></div><button class="btn sm" id="dked">${ic('edit')}Customize</button></div>
              ${row('won', 'Show widgets', 'Clock, weather, music and the rest on your desktop', s.widgetsOn)}
              ${L.MAC ? `${row('sby', 'StandBy', 'When you step away, your desktop becomes a big clock with what’s playing. It never covers videos or calls', !!(s.standby && s.standby.enabled))}
              <div class="set-row"><div class="txt"><b>Start StandBy after</b><span>Move the mouse or press a key to come back</span></div><div class="row"><div class="seg" id="sbym">${[2, 5, 10, 15].map((m) => `<button data-v="${m}" class="${((s.standby && s.standby.minutes) || 10) === m ? 'on' : ''}">${m} min</button>`).join('')}</div><button class="btn sm" id="sbyp">Preview</button></div></div>` : ''}
              ${L.MAC ? row('hdi', 'Hide desktop icons', 'Cleaner look — Finder restarts briefly when you change this', s.hideDesktopIcons) : ''}
              ${row('ssw', L.MAC ? 'Also set macOS wallpaper for still images' : 'Also set Windows wallpaper for still images', L.MAC ? 'Keeps Mission Control and the lock screen in sync (macOS asks permission once)' : 'Keeps your normal Windows background in sync with Lucent', s.setSystemWallpaper)}
            </div>
            <div class="panel" id="s-sources"><h4>${ic('compass')} Sources</h4>
              <p class="muted small" style="margin-top:0">The built-in catalogue (games, cars, Minecraft, films and live clips), Wikimedia Commons, NASA and Openverse work without any setup. Pexels (photos + videos) and Unsplash need a free API key — it takes about a minute.</p>
              <div class="field"><label>Pexels API key — <a href="#" data-open="https://www.pexels.com/api/new/">get one free</a></label><input class="input" id="pex" value="${esc(s.pexelsKey)}" placeholder="Paste your Pexels key"></div>
              <div class="field"><label>Unsplash Access Key — <a href="#" data-open="https://unsplash.com/oauth/applications/new">get one free</a></label><input class="input" id="uns" value="${esc(s.unsplashKey)}" placeholder="Paste your Unsplash Access Key"></div>
              ${window.lucent.platform === 'darwin' ? '' : `<div class="field"><label>Steam Web API key (optional) — <a href="#" data-open="https://steamcommunity.com/dev/apikey">get one</a></label><input class="input" id="stk" value="${esc(s.steamKey || '')}" placeholder="Makes the Steam Workshop tab faster and adds more filters"></div>`}
              <p class="muted small">Every wallpaper keeps its author, license and a link to the original. Please respect each license if you share them.</p>
            </div>
            <div class="panel" id="s-updates"><h4>${ic('download')} Updates</h4>
              <div class="set-row"><div class="txt"><b>Lucent ${esc(L.state.version)}</b><span id="upStatus">Lucent checks for new versions on its own.</span></div><button class="btn sm" id="upCheck">Check now</button></div>
              <div class="set-row"><div class="txt"><b>When there's an update</b><span>Automatic installs it when you quit Lucent</span></div><div class="seg" id="upMode">${[['ask', 'Ask me'], ['auto', 'Automatic'], ['off', 'Off']].map(([k, n]) => `<button data-v="${k}" class="${(s.autoUpdate || 'ask') === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
            </div>
            <div class="panel" id="s-sharing"><h4>${ic('share')} Sharing</h4>
              <div class="field"><label>Viewer site address (for share links)</label><div class="share-box"><input class="input" id="sbase" value="${esc(s.shareBase)}" placeholder="https://my-setup.pages.dev"><button class="btn" id="exv">${ic('download')}Export viewer site</button></div></div>
              <p class="muted small" style="margin:0">Export the viewer site, upload the folder to Cloudflare Pages / Vercel / Netlify (free), and paste the address here. Your setup lives entirely inside the link — nothing is uploaded anywhere else.</p>
            </div>
            <div class="panel" id="s-general"><h4>${ic('settings')} General</h4>
              ${row('lal', 'Launch at login', 'Start Lucent quietly in the menu bar when you log in', s.launchAtLogin)}
              <div class="set-row"><div class="txt"><b>Show welcome screen</b><span>See the intro again</span></div><button class="btn sm" id="onb">Show</button></div>
              <div class="set-row"><div class="txt"><b>Quit Lucent</b><span>Closing the window keeps wallpapers running in the ${L.MAC ? 'menu bar' : 'system tray'}</span></div><button class="btn sm danger" id="quit">Quit</button></div>
            </div>
            <div class="panel" id="s-shortcuts"><h4>${ic('keyboard')} Shortcuts</h4>
              ${[['Edit desktop (interact mode)', L.SC.edit], ['Next wallpaper', L.SC.next], ['Pause / resume', L.SC.pause], ['Search', L.SC.search], ['Studio: undo / redo', `${L.SC.undo} / ${L.SC.redo}`], ['Studio: duplicate', L.SC.dup], ['Studio: save', L.SC.save]].map(([n, k]) => `<div class="set-row"><div class="txt"><b>${n}</b></div><span>${k.split(' ').map((x) => x === '/' ? ' / ' : `<kbd class="k">${x}</kbd>`).join('')}</span></div>`).join('')}
            </div>
          </div>
        </div>
      </div>`;
      const q = (x) => el.querySelector(x);
      const set = (patch) => api('settings:set', patch);
      el.querySelectorAll('[data-jump]').forEach((a) => a.onclick = () => q(`#s-${a.dataset.jump}`).scrollIntoView({ behavior: 'smooth', block: 'start' }));
      el.querySelectorAll('[data-open]').forEach((a) => a.onclick = (e) => { e.preventDefault(); api('open:external', a.dataset.open); });
      el.querySelectorAll('[data-ac]').forEach((sw) => sw.onclick = () => { const [a, b] = sw.dataset.ac.split(','); set({ accent: a, accent2: b }); el.querySelectorAll('[data-ac]').forEach((x) => x.classList.toggle('on', x === sw)); q('#acc1').value = a; q('#acc2').value = b; });
      q('#acc1').onchange = (e) => set({ accent: e.target.value }); q('#acc2').onchange = (e) => set({ accent2: e.target.value });
      const seg = (id, key, num) => { q(id).onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; q(id).querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); set({ [key]: num ? +b.dataset.v : b.dataset.v }); }; };
      seg('#uitheme', 'uiTheme'); seg('#fps', 'fps', true); seg('#isli', 'islandIdle'); seg('#upMode', 'autoUpdate');
      // ---- mod packs
      const modBtns = el.querySelectorAll('[data-mod]');
      modBtns.forEach((b) => b.onclick = () => {
        modBtns.forEach((x) => x.classList.toggle('on', x === b));
        const [a, c] = b.dataset.acc.split(',');
        set({ accent: a, accent2: c, uiTheme: b.dataset.theme, lowEffects: b.dataset.low === '1', reduceMotion: b.dataset.rm === '1', mod: b.dataset.mod });
        q('#acc1').value = a; q('#acc2').value = c;
        el.querySelectorAll('[data-ac]').forEach((x) => x.classList.toggle('on', false));
        L.toast(`${b.querySelector('b').textContent} applied`);
      });
      q('#modReset').onclick = () => { set({ accent: '#0a84ff', accent2: '#64d2ff', uiTheme: 'midnight', lowEffects: false, reduceMotion: false, mod: 'lucent' }); this.render(el); };
      // ---- battery spoof
      q('#bsp').onchange = (e) => { q('#bspBox').style.display = e.target.checked ? '' : 'none'; set({ batterySpoof: { enabled: e.target.checked } }); };
      L.bindRange(el, 'bsl', (v) => Math.round(v) + '%', (v, c) => { if (c) set({ batterySpoof: { level: Math.round(v) } }); });
      q('#bsc').onchange = (e) => set({ batterySpoof: { charging: e.target.checked } });
      q('#isled').onclick = () => api('island:openSettings', 'island');
      q('#dked').onclick = () => api('island:openSettings', 'dock');
      q('#dkon').onchange = (e) => api('dock:config', { enabled: e.target.checked });
      if (q('#sby')) {
        const sby = () => ({ enabled: false, minutes: 10, ...(L.state.settings.standby || {}) });
        q('#sby').onchange = (e) => set({ standby: { ...sby(), enabled: e.target.checked } });
        q('#sbym').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; q('#sbym').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); set({ standby: { ...sby(), minutes: +b.dataset.v } }); };
        q('#sbyp').onclick = () => api('standby:preview');
      }
      if (q('#stk')) q('#stk').onchange = (e) => { set({ steamKey: e.target.value.trim() }); L.toast('Steam key saved'); };
      const paintUpdate = (u) => { const t = q('#upStatus'); if (!t || !u) return; t.textContent = u.text || ''; const b = q('#upCheck'); b.textContent = u.status === 'ready' ? 'Restart to update' : u.status === 'available' ? `Get ${u.version}` : 'Check now'; b.dataset.act = u.status; };
      api('update:get').then(paintUpdate).catch(() => {});
      if (!this._upSub) { this._upSub = true; window.lucent.on('update:state', (u) => { if (L.current === 'settings') paintUpdate(u); }); }
      q('#upCheck').onclick = async (e) => { const a = e.currentTarget.dataset.act; if (a === 'ready') api('update:install'); else if (a === 'available') api('update:download'); else { q('#upStatus').textContent = 'Checking…'; paintUpdate(await api('update:check')); } };
      this.paintAccount(el);
      const sw = (id, key) => { q(id).onchange = (e) => set({ [key]: e.target.checked }); };
      sw('#snd', 'sounds'); sw('#sndh', 'soundHover');
      q('#keyp').onchange = (e) => { const v = e.target.value; L.sfx.set({ on: true, keyPack: v }); set({ keyPack: v, sounds: true }); setTimeout(() => L.sfx.play('key', true, { code: 'KeyA' }), 40); };
      q('#clickp').onchange = (e) => { const v = e.target.value; L.sfx.set({ on: true, clickPack: v }); set({ clickPack: v, sounds: true }); setTimeout(() => L.sfx.play('click', true), 40); };
      L.bindRange(el, 'sndv', (v) => Math.round(v * 100) + '%', (v, c) => { L.sfx.set({ vol: v }); if (c) { set({ soundVolume: v }); L.sfx.play('click', true); } });
      q('#sndt').onclick = (e) => { const b = e.target.closest('[data-snd]'); if (b) L.sfx.play(b.dataset.snd, true); };
      sw('#rm', 'reduceMotion'); sw('#pob', 'pauseOnBattery'); sw('#pfs', 'pauseFullscreen'); sw('#na', 'hideAnime'); sw('#lowfx', 'lowEffects'); sw('#mute', 'muteVideos'); sw('#isl', 'island'); sw('#won', 'widgetsOn'); if (L.MAC) sw('#hdi', 'hideDesktopIcons'); sw('#ssw', 'setSystemWallpaper'); sw('#lal', 'launchAtLogin');
      L.bindRange(el, 'vol', (v) => Math.round(v * 100) + '%', (v, c) => { if (c) set({ videoVolume: v }); });
      q('#rot').onchange = (e) => set({ rotateMinutes: +e.target.value });
      q('#rotf').onchange = (e) => set({ rotateFrom: e.target.value });
      q('#pex').onchange = (e) => { set({ pexelsKey: e.target.value.trim() }); L.toast('Pexels key saved'); };
      q('#uns').onchange = (e) => { set({ unsplashKey: e.target.value.trim() }); L.toast('Unsplash key saved'); };
      q('#sbase').onchange = (e) => set({ shareBase: e.target.value.trim() });
      q('#exv').onclick = async () => { const f = await api('share:exportViewer'); if (f) L.toast('Viewer site exported'); };
      q('#onb').onclick = () => L.onboarding();
      q('#quit').onclick = () => api('app:quit');
      this._el = el;
      if (params.section) setTimeout(() => { const t = q(`#s-${params.section}`); if (t) t.scrollIntoView({ behavior: 'smooth' }); }, 300);
    }
  });
})();
