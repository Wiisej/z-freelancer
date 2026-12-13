/* Z Freelancer: onboarding landing + step-by-step wizards (post a job, register as worker),
   forgot password, sky-blue background, pop-up notifications and app-icon badge.
   Loaded AFTER the main script in index.html. It replaces renderAuth() and renderPost(). */
(function () {
  const css = document.createElement('style');
  css.textContent = `
    .wzbar{height:8px;background:var(--g2);border-radius:99px;overflow:hidden;margin-top:6px}
    .wzbar i{display:block;height:100%;background:var(--g);border-radius:99px;transition:width .25s}
    .wzrow{display:flex;gap:8px;margin-top:16px}
    .wzrow .btn{flex:1}
    .btn small{font-weight:500;opacity:.9;font-size:13px}
    .choice{margin-top:12px}
    body{background:#87CEEB}
    footer{color:#1c2321 !important}
  `;
  document.head.appendChild(css);

  let wz = null;
  state.landing = 'choose';
  state.chose = false;

  const val = (d, k) => esc(d[k] || '');
  const phoneErr = 'Phone number must be 10 digits starting with 0, e.g. 0971234567';

  /* Admin WhatsApp number shown on the "Forgot password" screen. Leave '' to hide the button. */
  const ADMIN_WHATSAPP = '0974788121';
  const RESET_REDIRECT = () => location.href.split('#')[0];

  /* ---------------- landing + login ---------------- */
  function drawLanding() {
    app.innerHTML = `<div class="wrap"><div class="card" style="text-align:center">
      <div class="brand" style="font-size:28px">Z Freelancer</div>
      <p class="muted" style="margin:4px 0 0">Find odd jobs. Find people to do them.</p>
      <h2 style="margin:18px 0 4px">What brings you here today?</h2>
      <p class="muted" style="margin-top:0">Pick one and we will guide you step by step.</p>
      <button type="button" class="btn big full choice" data-act="chooseHirer">📋 I need something done<br><small>Post a job</small></button>
      <button type="button" class="btn big full sec choice" data-act="chooseWorker">🔧 I want to find work<br><small>Register as a worker</small></button>
      <p class="muted" style="margin:16px 0 0">Already have an account? <button type="button" class="link" data-act="showLogin">Log in</button></p>
    </div></div>`;
    window.scrollTo(0, 0);
  }

  function drawLogin() {
    app.innerHTML = `<div class="wrap">
      <div class="row" style="margin-bottom:8px"><button type="button" class="link" data-act="showChoose">← Back</button><span class="sp"></span><span class="brand" style="flex:none">Z Freelancer</span></div>
      <div class="card"><h2>Log in</h2>
        <form data-form="login">
          <label>Phone number or email</label><input name="login_id" required autocomplete="username" placeholder="0971234567">
          <label>Password or PIN</label><input name="password" type="password" minlength="6" required autocomplete="current-password">
          <button class="btn full">Log in</button>
        </form>
        <p style="margin:12px 0 0"><button type="button" class="link" data-act="showForgot">Forgot your password or PIN?</button></p>
        <p class="muted" style="margin-bottom:0">Hirers: use the phone number and PIN you chose when you posted your first job.</p>
      </div></div>`;
  }

  function drawForgot() {
    const wa = ADMIN_WHATSAPP ? waLink(ADMIN_WHATSAPP, 'Hi, I forgot my Z Freelancer password/PIN. Please help me reset it. My phone number is: ') : null;
    app.innerHTML = `<div class="wrap">
      <div class="row" style="margin-bottom:8px"><button type="button" class="link" data-act="showLogin">← Back</button><span class="sp"></span><span class="brand" style="flex:none">Z Freelancer</span></div>
      <div class="card"><h2>Forgot your password or PIN?</h2>
        <p class="muted" style="margin-top:0">If your account has an email address, we will send you a link to choose a new password.</p>
        <form data-form="forgot"><label>Email on your account</label><input name="email" type="email" required autocomplete="email" placeholder="you@example.com">
          <button class="btn full">Send reset link</button></form>
        <div class="note" style="margin-top:16px"><b>No email on your account?</b>
          <div class="muted">Many hirers and workers sign up with only a phone number. The admin can set a new PIN for you.</div>
          ${wa ? `<a class="btn sm" style="margin-top:8px" target="_blank" rel="noopener" href="${esc(wa)}">Message the admin on WhatsApp</a>` : '<div style="margin-top:6px">Please contact the Z Freelancer admin and ask for a new PIN.</div>'}</div>
      </div></div>`;
  }

  function drawReset() {
    app.innerHTML = `<div class="wrap"><div class="card"><h2>Choose a new password</h2>
      <form data-form="reset"><label>New password or PIN (at least 6 characters)</label><input name="password" type="password" minlength="6" required autocomplete="new-password">
        <label>Type it again</label><input name="password2" type="password" minlength="6" required autocomplete="new-password">
        <button class="btn full">Save new password</button></form></div></div>`;
  }

  window.renderAuth = function () {
    if (wz && wz.kind === 'post') wz = null;
    if (wz && wz.kind === 'worker') return drawWizard();
    if (state.landing === 'login') return drawLogin();
    if (state.landing === 'forgot') return drawForgot();
    drawLanding();
  };

  window.renderPost = function () {
    if (state.posted) return renderPosted();
    const out = !!(state.session && state.profile);
    if (!out && !state.chose) return drawLanding();
    if (!wz || wz.kind !== 'post') startWizard('post'); else drawWizard();
  };

  /* ---------------- step definitions ---------------- */
  const nameStep = (sub) => ({
    title: "What's your name?", sub,
    html: d => `<div class="grid"><div><label>First name</label><input name="first_name" required minlength="2" maxlength="50" autocomplete="given-name" value="${val(d, 'first_name')}"></div>
      <div><label>Last name</label><input name="last_name" required minlength="2" maxlength="50" autocomplete="family-name" value="${val(d, 'last_name')}"></div></div>`
  });
  const phoneStep = (sub) => ({
    title: 'Your phone number', sub,
    html: d => `<label>Phone (WhatsApp, 10 digits)</label>${phoneField(d.phone || '')}`,
    check: d => validPhone(d.phone) ? '' : phoneErr
  });

  function postSteps(out) {
    const S = [];
    if (!out) {
      S.push(nameStep('We will create a free account for you when you post.'));
      S.push(phoneStep('It is only shared with the worker you accept.'));
      S.push({
        title: 'Choose a 6-digit PIN', sub: 'You will log in with your phone number and this PIN. Remember it and do not share it.',
        html: d => `<label>PIN</label><input name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required autocomplete="new-password" placeholder="e.g. 482915" value="${val(d, 'pin')}">
          <div class="muted" style="margin-top:6px">Already posted before? Use the same phone number and PIN.</div>`,
        check: d => /^\d{6}$/.test(d.pin || '') ? '' : 'Your PIN must be exactly 6 digits'
      });
    }
    S.push({
      title: 'What do you need done?', sub: 'Keep it short and clear.',
      html: d => `<label>Job title</label><input name="title" required minlength="3" maxlength="120" placeholder="e.g. Cut the grass at my yard" value="${val(d, 'title')}">
        <label>Category</label><select name="category">${opts(CATEGORIES, d.category)}</select>`
    });
    S.push({
      title: 'Where and how much?', sub: 'The area, your budget, and when you need it.',
      html: d => `<label>Area</label><input name="area" list="areas" required placeholder="e.g. Roma" value="${val(d, 'area')}">
        <div class="grid"><div><label>Budget (Kwacha)</label><input name="budget" type="number" min="0" step="1" required placeholder="150" value="${val(d, 'budget')}"></div>
        <div><label>Date (optional)</label><input name="job_date" type="date" value="${val(d, 'job_date')}"></div></div>`
    });
    S.push({
      title: 'Tell us more', sub: 'What you expect, and photos of the work to be done (optional).',
      html: d => `<label>What you expect (details)</label><textarea name="description" maxlength="2000" placeholder="Size of the job, tools needed, what a good result looks like">${val(d, 'description')}</textarea>
        <label>Photos of the work (optional, up to 4)</label><input name="photos" type="file" accept="image/*" multiple><div id="photosPrev" class="gallery"></div>`
    });
    S.push({
      title: 'Where is the job?', sub: '',
      html: d => locationFields({ latitude: d.latitude || null, longitude: d.longitude || null, address_note: d.address_note || '' }),
      check: d => (d.latitude || (d.address_note || '').trim()) ? '' : 'Add a pin or a landmark so the worker can find you'
    });
    S.push({
      title: 'Check and submit', sub: 'Make sure everything looks right.',
      html: (d, w) => {
        const r = (k, v) => `<div class="mini"><span class="muted">${k}</span><br><b>${esc(v || '—')}</b></div>`;
        const name = w.out ? displayName(state.profile) : ((d.first_name || '') + ' ' + (d.last_name || '')).trim();
        return `<div class="note" style="margin-top:0">${r('Posting as', name)}${w.out ? '' : r('Phone', d.phone)}${r('Job', d.title)}${r('Category', d.category)}
          ${r('Area', d.area)}${r('Budget', d.budget ? money(d.budget) : '')}${r('Date', d.job_date ? fmtDate(d.job_date) : 'Flexible')}
          ${r('Details', d.description)}${r('Photos', (w.f.photos || []).slice(0, 4).length + ' selected')}
          ${r('Location', d.latitude ? 'Pinned' + (d.address_note ? ' · ' + d.address_note : '') : d.address_note)}</div>
          <p class="muted" style="margin-bottom:0">An admin checks every job before workers can see it.</p>`;
      }
    });
    return S;
  }

  function workerSteps() {
    return [
      nameStep('Your account is active as soon as you finish.'),
      phoneStep('Your WhatsApp number. It is only shared with the person you work with.'),
      {
        title: 'Which area are you in?', sub: 'So we can match you to jobs near you.',
        html: d => `<label>Your area</label><input name="area" list="areas" required placeholder="e.g. Chilenje" value="${val(d, 'area')}">`
      },
      {
        title: 'What work do you do?', sub: 'Pick all that apply (optional). You can change this later.',
        html: d => CATEGORIES.map(c => `<label class="chk"><input type="checkbox" name="cat" value="${esc(c)}" ${(d.cat || []).includes(c) ? 'checked' : ''}> ${esc(c)}</label>`).join('')
      },
      {
        title: 'Verification photo', sub: 'Required.',
        html: () => photoField('', '', { ...VERIFY_FIELD, required: false }),
        check: (d, w) => (w.f.verify && w.f.verify[0]) ? '' : 'Please add your verification photo'
      },
      {
        title: 'Profile picture', sub: 'Optional. Hirers will see this one.',
        html: () => photoField('', '', PROFILE_FIELD)
      },
      {
        title: 'Create your login', sub: 'Last step.',
        html: d => `<label>Email (optional, but lets you reset your password if you forget it)</label><input name="email" type="email" autocomplete="email" placeholder="Leave blank if you don't have one" value="${val(d, 'email')}">
          <label>Password or PIN (at least 6 characters)</label><input name="password" type="password" minlength="6" required autocomplete="new-password" value="${val(d, 'password')}">
          <div class="muted" style="margin-top:6px">You log in with your phone number and this password.</div>`,
        check: d => (d.password || '').length >= 6 ? '' : 'Password or PIN needs at least 6 characters'
      }
    ];
  }

  /* ---------------- wizard engine ---------------- */
  function startWizard(kind) {
    const out = !!(state.session && state.profile);
    wz = { kind, i: 0, d: {}, f: {}, out };
    if (kind === 'post') {
      wz.steps = postSteps(out); wz.final = 'Submit job'; wz.submit = submitPost;
      if (out) wz.d.area = state.profile.area || '';
    } else {
      wz.steps = workerSteps(); wz.final = 'Create account'; wz.submit = submitSignup;
    }
    drawWizard();
  }

  function capture(f) {
    [...f.elements].forEach(el => {
      if (!el.name) return;
      if (el.type === 'file') { if (el.files.length) wz.f[el.name] = [...el.files]; return; }
      if (el.type === 'checkbox') return;
      wz.d[el.name] = el.value;
    });
    if (f.querySelector('input[name=cat]')) wz.d.cat = [...f.querySelectorAll('input[name=cat]:checked')].map(x => x.value);
  }

  function drawWizard() {
    const s = wz.steps[wz.i], n = wz.steps.length, last = wz.i === n - 1;
    app.innerHTML = `<div class="wrap">
      <div class="row" style="margin-bottom:8px">${wz.i === 0 ? '<button type="button" class="link" data-act="wzBack">← Back</button>' : ''}<span class="sp"></span><span class="brand" style="flex:none">Z Freelancer</span></div>
      <div class="card"><div class="muted">Step ${wz.i + 1} of ${n}</div><div class="wzbar"><i style="width:${Math.round((wz.i + 1) / n * 100)}%"></i></div>
        <h2 style="margin-top:14px">${esc(s.title)}</h2>${s.sub ? `<p class="muted" style="margin-top:0">${esc(s.sub)}</p>` : ''}
        <form data-form="wizard">${s.html(wz.d, wz)}
          <div class="wzrow">${wz.i > 0 ? '<button type="button" class="btn sec big" data-act="wzBack">Back</button>' : ''}<button class="btn big">${last ? wz.final : 'Next'}</button></div>
        </form></div></div>`;
    const img = (id, f, size) => { const b = document.getElementById(id); if (b && f) b.innerHTML = `<img class="av" style="width:${size}px;height:${size}px" src="${URL.createObjectURL(f)}" alt="">`; };
    if (wz.f.verify) img('verifyPrev', wz.f.verify[0], 96);
    if (wz.f.photo) img('photoPrev', wz.f.photo[0], 96);
    const pb = document.getElementById('photosPrev');
    if (pb && wz.f.photos) pb.innerHTML = wz.f.photos.slice(0, 4).map(f => `<img class="thumb" src="${URL.createObjectURL(f)}" alt="">`).join('');
    window.scrollTo(0, 0);
  }

  function leaveWizard() {
    wz = null; state.chose = false;
    if (location.hash && location.hash !== '#/') location.hash = '#/'; else render();
  }

  forms.wizard = async f => {
    capture(f);
    const s = wz.steps[wz.i], last = wz.i === wz.steps.length - 1;
    const err = s.check ? s.check(wz.d, wz) : '';
    if (err) return toast(err);
    if (!last) { wz.i++; drawWizard(); return; }
    await wz.submit();
  };

  /* ---------------- submit: post a job ---------------- */
  async function submitPost() {
    const v = wz.d, out = wz.out, files = (wz.f.photos || []).slice(0, 4);
    state.busy = true;
    try {
      let created = false, phone = state.phone;
      if (!out) {
        const first = v.first_name.trim(), last = v.last_name.trim(), email = phoneEmail(v.phone);
        phone = '+26' + v.phone;
        const { data: su, error: se } = await sb.auth.signUp({ email, password: v.pin, options: { data: {
          first_name: first, last_name: last, full_name: first + ' ' + last, phone, area: v.area.trim(), is_worker: false, is_hirer: true } } });
        if (se) {
          if (!/registered|exists/i.test(se.message)) return toast(se.message);
          const { error: ie } = await sb.auth.signInWithPassword({ email, password: v.pin });
          if (ie) return toast('This phone number already has an account. Go back and type its PIN to continue.');
        } else {
          if (!su.session) return toast('Account created, but Supabase wants email confirmation. Turn "Confirm email" off in Auth settings, then log in.');
          created = true;
        }
        const { data: s2 } = await sb.auth.getSession(); state.session = s2.session;
        await loadProfile();
      }
      const { data: jobId, error } = await sb.rpc('create_hirer_job', { p_title: v.title.trim(), p_description: (v.description || '').trim(), p_category: v.category,
        p_area: v.area.trim(), p_budget: Number(v.budget), p_date: v.job_date || null,
        p_lat: v.latitude ? Number(v.latitude) : null, p_lng: v.longitude ? Number(v.longitude) : null, p_note: (v.address_note || '').trim() });
      if (error) return toast(error.message);
      const paths = []; let failed = 0;
      for (let i = 0; i < files.length; i++) {
        try {
          const blob = await resizeImage(files[i], 1280, 0.8), path = `${jobId}/${i + 1}.jpg`;
          const { error: ue } = await sb.storage.from('job-photos').upload(path, blob, { contentType: 'image/jpeg' });
          if (ue) throw ue; paths.push(path);
        } catch (e) { failed++; }
      }
      if (paths.length) { const { error: pe } = await sb.rpc('hirer_add_job_photos', { p_job: jobId, p_paths: paths }); if (pe) failed += paths.length; }
      state.posted = { id: jobId, phone, title: v.title.trim(), failed, created };
      wz = null;
      await loadProfile();
    } finally { state.busy = false; }
    render();
  }

  /* ---------------- submit: worker registration ---------------- */
  async function submitSignup() {
    const v = wz.d, verify = wz.f.verify && wz.f.verify[0], photo = wz.f.photo && wz.f.photo[0];
    if (!verify) return toast('Please add your verification photo');
    if (!validPhone(v.phone)) return toast(phoneErr);
    const first = v.first_name.trim(), last = v.last_name.trim();
    const email = (v.email || '').trim() || phoneEmail(v.phone);
    state.busy = true;
    try {
      const { data, error } = await sb.auth.signUp({ email, password: v.password, options: { data: {
        first_name: first, last_name: last, full_name: first + ' ' + last, phone: '+26' + v.phone, area: v.area.trim(),
        is_worker: true, is_hirer: false } } });
      if (error) return toast(error.message);
      if (!data.session) { wz = null; state.landing = 'login'; renderAuth(); toast('Check your email to confirm, then log in and add your verification photo.'); return; }
      state.session = data.session;
      try { await uploadVerification(verify); } catch (err) { toast('Account created, but the verification photo did not upload. Add it on the next screen.'); }
      if (photo) { try { await uploadAvatar(photo); } catch (err) { /* profile picture is optional */ } }
      await loadProfile();
      if (v.cat && v.cat.length && state.profile) {
        try { await sb.from('profiles').update({ categories: v.cat }).eq('id', state.profile.id); await loadProfile(); } catch (err) { /* optional */ }
      }
      wz = null;
    } finally { state.busy = false; }
    render();
  }

  /* ---------------- click actions ---------------- */
  act.chooseHirer = () => {
    state.chose = true; wz = null;
    if (route().page === 'post') render(); else location.hash = '#/post';
  };
  act.chooseWorker = () => { state.landing = 'choose'; startWizard('worker'); };
  act.showLogin = () => { state.landing = 'login'; renderAuth(); };
  act.showChoose = () => { state.landing = 'choose'; renderAuth(); };
  act.showForgot = () => { state.landing = 'forgot'; renderAuth(); };

  /* ---------------- forgot / reset password ---------------- */
  forms.forgot = async f => {
    const email = f.elements.email.value.trim();
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: RESET_REDIRECT() });
    if (error) return toast(error.message);
    f.innerHTML = '<div class="note">If that email belongs to an account, a reset link is on its way. Open it on this phone, then choose a new password. Check your spam folder too.</div>';
  };
  forms.reset = async f => {
    const p1 = f.elements.password.value, p2 = f.elements.password2.value;
    if (p1.length < 6) return toast('Password or PIN needs at least 6 characters');
    if (p1 !== p2) return toast('The two passwords do not match');
    const { error } = await sb.auth.updateUser({ password: p1 });
    if (error) return toast(error.message);
    state.recovery = false;
    history.replaceState(null, '', location.pathname + location.search);
    const { data } = await sb.auth.getSession(); state.session = data.session;
    if (state.session) await loadProfile();
    toast('Password changed. You are logged in.');
    render();
  };
  state.recovery = /type=recovery/.test(location.hash);
  if (sb) sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { state.recovery = true; render(); } });
  const _render = render;
  window.render = function () { if (state.recovery) return drawReset(); return _render(); };
  act.wzBack = () => {
    const f = document.querySelector('form[data-form=wizard]'); if (f) capture(f);
    if (wz.i > 0) { wz.i--; drawWizard(); } else leaveWizard();
  };
  const _logout = act.logout;
  act.logout = async (d, t) => { state.landing = 'choose'; state.chose = false; wz = null; await _logout(d, t); };
  const _login = forms.login;
  forms.login = async f => {
    await _login(f);
    const { data } = await sb.auth.getSession();
    if (data.session) { state.landing = 'choose'; state.chose = false; }
  };

  if (cfgOk && app.innerHTML.trim()) render();
})();

/* ---------------- pop-up notifications + app icon badge ---------------- */
(function () {
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !sb) return;
  const key = () => 'zf-seen-' + state.session.user.id;
  const load = () => { try { return JSON.parse(localStorage.getItem(key()) || 'null'); } catch (e) { return null; } };
  const save = ids => { try { localStorage.setItem(key(), JSON.stringify(ids.slice(-100))); } catch (e) {} };

  async function show(n) {
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(n.title, { body: (n.body || '') + (state.unread > 1 ? '\n' + state.unread + ' unread in total' : ''), icon: 'icon-192.png', tag: n.id });
    } catch (e) { try { new Notification(n.title, { body: n.body || '' }); } catch (e2) {} }
  }

  async function check() {
    if (!state.session || Notification.permission !== 'granted') return;
    const { data } = await sb.from('notifications').select('id,title,body').eq('user_id', state.session.user.id)
      .eq('is_read', false).order('created_at', { ascending: false }).limit(10);
    if (!data) return;
    const seen = load();
    if (seen === null) { save(data.map(n => n.id)); return; }
    const fresh = data.filter(n => !seen.includes(n.id)).reverse();
    for (const n of fresh) await show(n);
    if (fresh.length) save(seen.concat(fresh.map(n => n.id)));
  }

  function bar() {
    const has = document.getElementById('notifBar');
    if (!(state.session && Notification.permission === 'default')) { if (has) has.remove(); return; }
    if (has) return;
    const b = document.createElement('div');
    b.id = 'notifBar'; b.className = 'toast'; b.style.cssText = 'bottom:70px;display:flex;gap:10px;align-items:center';
    b.innerHTML = '🔔 Get pop-up alerts <button type="button" class="btn sm" id="notifOn">Turn on</button>';
    document.body.appendChild(b);
    document.getElementById('notifOn').onclick = async () => {
      const p = await Notification.requestPermission();
      b.remove();
      if (p === 'granted') { toast('Pop-up alerts are on'); check(); }
    };
  }

  function badge() {
    try {
      const n = state.session ? state.unread : 0;
      if (n > 0 && navigator.setAppBadge) navigator.setAppBadge(n).catch(() => {});
      else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
    } catch (e) {}
  }

  setInterval(badge, 3000);
  setInterval(check, 15000);
  setInterval(bar, 2000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
})();

/* ---------------- stay logged in; ask for the password after 1 minute idle ---------------- */
(function () {
  if (!sb) return;
  const LOCK_MS = 60000;
  let lastAct = Date.now(), locked = false;

  ['pointerdown', 'keydown', 'input', 'change', 'scroll', 'touchmove'].forEach(ev =>
    document.addEventListener(ev, () => { if (!locked) lastAct = Date.now(); }, { capture: true, passive: true }));

  function unlock() {
    locked = false; lastAct = Date.now();
    const o = document.getElementById('lockBox'); if (o) o.remove();
  }

  function lock() {
    if (locked || !state.session) return;
    locked = true;
    const o = document.createElement('div');
    o.id = 'lockBox'; o.className = 'idle';
    o.innerHTML = `<div class="card" role="alertdialog"><h2>Welcome back</h2>
      <p class="muted" style="margin-top:0">You were away for a while. Enter your password or PIN to continue.</p>
      <form id="lockForm"><input name="password" type="password" required minlength="6" autocomplete="current-password" placeholder="Password or PIN">
        <div id="lockErr" class="muted" style="color:var(--red);margin-top:6px"></div>
        <button class="btn full">Continue</button></form>
      <p style="margin:12px 0 0"><button type="button" class="link" id="lockOut">Log out</button></p></div>`;
    document.body.appendChild(o);
    const input = o.querySelector('input'); setTimeout(() => input.focus(), 50);
    o.querySelector('#lockOut').onclick = async () => { unlock(); await sb.auth.signOut(); location.hash = '#/'; };
    o.querySelector('#lockForm').onsubmit = async e => {
      e.preventDefault();
      const btn = o.querySelector('button.btn'), err = o.querySelector('#lockErr');
      btn.disabled = true; err.textContent = '';
      try {
        const { error } = await sb.auth.signInWithPassword({ email: state.session.user.email, password: input.value });
        if (error) { err.textContent = 'Wrong password or PIN'; input.value = ''; }
        else unlock();
      } catch (x) { err.textContent = 'Could not check. Try again.'; }
      btn.disabled = false;
    };
  }

  setInterval(() => {
    /* keep the old 30-second auto-logout in index.html from ever firing */
    try { lastActive = Date.now(); if (warnEnds) hideIdle(); } catch (e) {}
    if (!state.session) { if (locked) unlock(); lastAct = Date.now(); return; }
    if (!locked && Date.now() - lastAct >= LOCK_MS) lock();
  }, 1000);
})();