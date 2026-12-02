/* The first screen: create an account (username is forever) or log in. Skippable. */
(function () {
  'use strict';
  const L = window.L;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let el = null; let mode = 'signup'; let checkT = null; let checkSeq = 0; let nameOk = false;

  const COPY = {
    signup: { title: 'Make your desktop yours', sub: 'Claim your username and get a link that shows off your setup.', go: 'Create account' },
    login: { title: 'Welcome back', sub: 'Log in to edit and share your setup.', go: 'Log in' }
  };


  function strength(p) {
    let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
    return Math.min(4, s);
  }

  function setMode(m) {
    mode = m;
    el.classList.toggle('login', m === 'login');
    el.querySelectorAll('.auth-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
    el.querySelector('#authTitle').textContent = COPY[m].title;
    el.querySelector('#authSub').textContent = COPY[m].sub;
    el.querySelector('#authGo span').textContent = COPY[m].go;
    el.querySelector('#aPass').setAttribute('autocomplete', m === 'login' ? 'current-password' : 'new-password');
    err('');
    setTimeout(() => el.querySelector(m === 'signup' ? '#aUser' : '#aEmail').focus(), 60);
  }

  function err(t) {
    const e = el.querySelector('#authErr'); e.textContent = t || '';
    if (t) { const c = el.querySelector('#authCard'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
  }

  function hint(kind, html) {
    const h = el.querySelector('#aUserHint'); h.className = `hint ${kind || ''}`; h.innerHTML = html;
  }

  async function checkName() {
    const inp = el.querySelector('#aUser');
    const v = inp.value.trim().toLowerCase();
    nameOk = false;
    if (!v) { hint('', 'This is forever, so pick a good one.'); return; }
    const bad = L.account.validate(v);
    if (bad) { hint('bad', esc(bad)); return; }
    const seq = ++checkSeq;
    hint('wait', '<i class="spin"></i>Checking…');
    try {
      const ok = await L.account.available(v);
      if (seq !== checkSeq) return;
      nameOk = ok;
      hint(ok ? 'good' : 'bad', ok ? `@${esc(v)} is free` : `@${esc(v)} is taken. Try another.`);
    } catch (e) { if (seq === checkSeq) hint('bad', navigator.onLine === false ? 'You look offline. Connect to the internet to check names.' : 'Couldn\'t check that name right now. Try again in a moment.'); }
  }

  function success(name, confirm) {
    const card = el.querySelector('#authCard');
    card.classList.add('done');
    card.innerHTML = confirm
      ? `<div class="auth-done"><div class="tick">✓</div><h1>Check your email</h1><p class="auth-sub">We sent you a link to confirm your account. Then come back and log in.</p><button class="auth-go" id="authBack"><span>Back to log in</span></button></div>`
      : `<div class="auth-done"><div class="tick">✓</div><h1>You're in, @${esc(name)}</h1><p class="auth-sub">Your page is ready. Publish your setup from your Profile any time.</p><button class="auth-go" id="authEnter"><span>Open Lucent</span></button></div>`;
    const b = card.querySelector('#authEnter'); if (b) b.onclick = () => hide(true);
    const back = card.querySelector('#authBack'); if (back) back.onclick = () => { hide(false); show('login'); };
  }

  function show(m = 'signup') {
    if (!L.account || !L.account.enabled) return false;
    if (el) el.remove();
    el = document.createElement('div');
    el.id = 'auth'; el.className = 'auth';
    el.innerHTML = `
      <div class="auth-drag"></div>
      <div class="auth-card" id="authCard">
        <img class="auth-logo" src="assets/icon.png" alt="Lucent">
        <h1 id="authTitle"></h1>
        <p class="auth-sub" id="authSub"></p>
        <div class="auth-tabs" role="tablist"><i class="ind"></i><button type="button" data-mode="signup">Create account</button><button type="button" data-mode="login">Log in</button></div>
        <form id="authForm" novalidate>
          <label class="f f-user"><span>Username</span><div class="in"><span class="pre">@</span><input id="aUser" autocomplete="off" spellcheck="false" maxlength="18" placeholder="yourname"></div><small id="aUserHint" class="hint">This is forever, so pick a good one.</small></label>
          <label class="f"><span>Email</span><div class="in"><input id="aEmail" type="email" autocomplete="email" placeholder="you@example.com"></div></label>
          <label class="f"><span>Password</span><div class="in"><input id="aPass" type="password" autocomplete="new-password" placeholder="At least 8 characters"><button type="button" class="eye" id="aEye">Show</button></div><div class="meter" id="aMeter" data-s="0"><i></i><i></i><i></i><i></i></div></label>
          <div class="auth-err" id="authErr" role="alert"></div>
          <button class="auth-go" id="authGo" type="submit"><span></span></button>
          <button type="button" class="auth-link" id="authForgot">Forgot password?</button>
        </form>
        <button type="button" class="auth-skip" id="authSkip">Continue without an account</button>
      </div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    // Keep the island and dock out of the way while you sign up.
    try { window.lucent.send('ui:auth', true); } catch {}

    el.querySelector('.auth-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
    const user = el.querySelector('#aUser');
    user.addEventListener('input', () => {
      const clean = user.value.toLowerCase().replace(/[^a-z0-9_.]/g, '');
      if (clean !== user.value) user.value = clean;
      clearTimeout(checkT); checkT = setTimeout(checkName, 380);
    });
    const pass = el.querySelector('#aPass');
    pass.addEventListener('input', () => { el.querySelector('#aMeter').dataset.s = String(pass.value ? Math.max(1, strength(pass.value)) : 0); });
    el.querySelector('#aEye').onclick = () => { const t = pass.type === 'password'; pass.type = t ? 'text' : 'password'; el.querySelector('#aEye').textContent = t ? 'Hide' : 'Show'; pass.focus(); };
    el.querySelector('#authSkip').onclick = async () => { await L.api('settings:set', { authSkipped: true }); hide(true); };
    el.querySelector('#authForgot').onclick = async () => {
      const email = el.querySelector('#aEmail').value.trim();
      if (!email) { err('Type your email first, then press Forgot password.'); return; }
      try { await L.account.resetPassword(email); err(''); el.querySelector('#authErr').textContent = 'Check your email for a link to reset your password.'; }
      catch (e) { err(e.message); }
    };
    el.querySelector('#authForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const go = el.querySelector('#authGo'); if (go.classList.contains('busy')) return;
      const name = user.value.trim().toLowerCase(); const email = el.querySelector('#aEmail').value.trim(); const pw = pass.value;
      if (mode === 'signup') {
        const bad = L.account.validate(name); if (bad) { err(`Username: ${bad}`); user.focus(); return; }
      }
      if (!/^\S+@\S+\.\S+$/.test(email)) { err('Enter a valid email address.'); el.querySelector('#aEmail').focus(); return; }
      if (mode === 'signup' && pw.length < 8) { err('Use a password with at least 8 characters.'); pass.focus(); return; }
      if (!pw) { err('Enter your password.'); pass.focus(); return; }
      err(''); go.classList.add('busy');
      try {
        if (mode === 'signup') { const r = await L.account.signUp({ username: name, email, password: pw }); success(name, r.confirm); }
        else { await L.account.logIn({ email, password: pw }); success(L.account.username, false); }
      } catch (ex) { err(ex.message); }
      go.classList.remove('busy');
    });
    document.addEventListener('keydown', onKey);
    setMode(m);
    return true;
  }

  function onKey(e) { if (e.key === 'Escape' && el && el.querySelector('.auth-done')) hide(true); }

  function hide(toApp) {
    if (!el) return;
    document.removeEventListener('keydown', onKey);
    const node = el; el = null;
    node.classList.remove('in'); node.classList.add('out');
    setTimeout(() => node.remove(), 350);
    try { window.lucent.send('ui:auth', false); } catch {}
    if (toApp && L.state && !L.state.settings.onboarded) setTimeout(() => L.onboarding(), 700);
    if (L.views[L.current] && L.views[L.current].onAccount) L.views[L.current].onAccount();
  }

  L.auth = { show, hide };
})();
