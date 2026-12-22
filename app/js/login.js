/* ===== HM Fly — login + activation ===== */
let loginState = { userId: null, err: '' };

function loginHtml() {
  const st = S.data.settings, users = S.data.users;
  const sh = DB.openShift();
  const firstRun = !S.data.meta.pinChanged;
  return '<div class="login-wrap">' +
    '<div class="login-top"><div style="display:flex;align-items:center;gap:8px">' +
    '<span class="num">' + dstr(new Date()) + ' ' + tstr(new Date()) + '</span>' +
    '<span style="background:#4d1122;border:1px solid #8a5c33;border-radius:12px;padding:1px 9px">دخول النظام</span></div>' +
    '<div style="display:flex;align-items:center;gap:8px"><b style="color:#fbeecb">HM Fly</b><span style="font-size:10px;color:#e3cba2">برنامج إدارة الصيدليات</span>' +
    '<img src="' + LOGO_SRC + '" style="width:26px;height:26px;border-radius:5px" alt="HM Fly"></div></div>' +
    '<div class="login-card" style="grid-template-columns:380px 1fr">' +
    '<div class="login-side">' +
    '<h2><img src="' + LOGO_SRC + '" style="width:34px;height:34px;border-radius:7px" alt="HM Fly"> HM Fly</h2>' +
    '<div style="font-size:11px;color:#e3cba2">برنامج إدارة الصيدليات</div>' +
    '<ul><li>بيع بالباركود مع التشغيلة والصلاحية</li><li>مخزون ونواقص وطلبيات الموردين</li>' +
    '<li>حسابات العملاء وشركات التأمين</li><li>تقارير وورديات وخزينة</li></ul>' +
    '<div style="margin-top:auto;font-size:10.5px;color:#d9bd92;border-top:1px solid #7d3a4f;padding-top:8px">' +
    esc(st.pharmacy.name) + (st.pharmacy.branch ? ' — ' + esc(st.pharmacy.branch) : '') + ' · ' + esc(st.license.device || 'كاشير 1') + '</div>' +
    '</div>' +
    '<div class="login-main">' +
    '<div style="font-size:17px;font-weight:700;color:var(--wine)">تسجيل الدخول</div>' +
    '<div class="mini" style="margin-bottom:4px">اختار المستخدم واكتب كلمة المرور — الصلاحيات بتتحدد حسب الدور</div>' +
    '<div class="user-pick">' + users.map(u =>
      '<div class="user-card ' + (loginState.userId === u.id ? 'on' : '') + '" data-user="' + u.id + '">' +
      '<div class="n">' + esc(u.name) + '</div><div class="r">' + esc(u.role) + ' — ' +
      (u.role === 'مدير' ? 'كل الصلاحيات' : u.role === 'كاشير' ? 'بيع وورديات' : 'بيع ومرتجعات') + '</div></div>').join('') + '</div>' +
    '<div class="field" style="margin-bottom:8px"><label>كلمة المرور</label>' +
    '<input id="pin" type="password" inputmode="numeric" placeholder="Enter" autocomplete="off" value=""></div>' +
    '<div class="hint-err" id="lerr">' + esc(loginState.err) + '</div>' +
    '<div style="display:flex;gap:8px;align-items:center;margin-top:6px">' +
    '<button class="btn" style="width:96px;justify-content:center" data-exit>خروج <kbd>Esc</kbd></button>' +
    '<button class="btn primary" style="flex:1;justify-content:center" data-login>دخول <kbd>Enter</kbd></button></div>' +
    '<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:10.5px;color:var(--muted)">' +
    '<span>نسيت كلمة المرور؟ المدير</span><span>' + (sh ? 'الوردية: مفتوحة من ' + tstr(sh.openedAt) + ' ص' : 'مفيش وردية مفتوحة — الكاشير يفتح وردية') + '</span></div>' +
    (firstRun ? '<div class="mini" style="margin-top:6px;background:#f7ecc9;border:1px solid #e2cf9c;border-radius:4px;padding:4px 8px">أول تشغيل: كلمة مرور المدير 1234 والكاشير 1111 والصيدلي 2222 — غيّرها من الإعدادات.</div>' : '') +
    '<div class="login-foot"><span>الإصدار ' + APP_VERSION + '</span><span class="num">' + esc(st.license.code || '—') + '</span>' +
    '<span>الترخيص صالح حتى <b class="num">' + (st.license.expires ? dstr(st.license.expires) : '—') + '</b></span></div>' +
    '</div></div></div>';
}

function showLogin() {
  document.body.innerHTML = '<div id="toasts"></div>' + loginHtml();
  const pin = $('#pin');
  $$('[data-user]').forEach(el => el.onclick = () => { loginState.userId = el.dataset.user; loginState.err = ''; showLogin(); });
  const doLogin = () => {
    const u = DB.user(loginState.userId);
    if (!u) { loginState.err = 'اختار المستخدم الأول'; return showLogin(); }
    if (String(pin.value) !== String(u.pin)) { loginState.err = 'كلمة المرور غلط'; return showLogin(); }
    S.session.userId = u.id;
    S.ui.screen = 'cashier';
    const open = DB.openShift();
    if (!open) { S.session.shiftId = null; openShiftDialog(); }
    else { S.session.shiftId = open.id; render(); }
  };
  if (pin) {
    pin.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); doLogin(); } };
    setTimeout(() => pin.focus(), 30);
  }
  $('[data-login]').onclick = doLogin;
  $('[data-exit]').onclick = () => { if (window.hmfly && window.hmfly.quit) window.hmfly.quit(); else window.close(); };
  document.onkeydown = e => { if (e.key === 'Escape') $('[data-exit]').click(); };
}

function showActivation() {
  const st = S.data.settings;
  document.body.innerHTML = '<div id="toasts"></div><div class="login-wrap">' +
    '<div class="login-top"><div class="num">' + dstr(new Date()) + '</div><div><b>HM Fly</b> — تفعيل البرنامج</div></div>' +
    '<div class="login-card" style="grid-template-columns:1fr;width:560px"><div class="login-main">' +
    '<div style="font-size:17px;font-weight:700;color:var(--wine);margin-bottom:4px">تفعيل HM Fly</div>' +
    '<div class="mini" style="margin-bottom:10px">البرنامج محتاج كود اشتراك للصيدلية دي. الكود بيجي من الموزع بعد الدفع، وبيتجدد كل سنة.</div>' +
    '<div class="lock-note" style="margin-bottom:10px">' + esc(S.lic.msg || 'البرنامج غير مفعّل') + '</div>' +
    '<div class="field" style="margin-bottom:8px"><label>كود الاشتراك</label><input id="code" placeholder="HMFLY-XXXX-XXXX-XXXX" class="num" style="text-align:left" value="' + esc(st.license.code || '') + '"></div>' +
    '<div class="field" style="margin-bottom:10px"><label>اسم الصيدلية (زي ما هو في الكود)</label><input id="shop" value="' + esc(st.pharmacy.name) + '"></div>' +
    '<div class="hint-err" id="aerr"></div>' +
    '<div style="display:flex;gap:8px;margin-top:6px"><button class="btn primary" style="flex:1;justify-content:center" data-act>تفعيل</button>' +
    '<button class="btn" data-refresh>تحديث الأكواد</button>' +
    '<button class="btn" data-exit>خروج</button></div>' +
    '<div class="mini" id="arefresh" style="margin-top:6px">لو الموزع لسه مديك الكود، اضغط «تحديث الأكواد» عشان البرنامج يقرا القائمة الجديدة من الموقع.</div>' +
    '<div class="mini" style="margin-top:10px">للاشتراك: واتساب <b class="num">+20 101 170 3980</b></div>' +
    '</div></div></div>';
  const refresh = async (silent) => {
    const el = $('#arefresh');
    if (el) el.textContent = 'بيحدّث قائمة الأكواد من الموقع...';
    const list = await loadRemoteLicenses();
    if (el) el.textContent = list
      ? 'تم تحديث قائمة الأكواد ✓ (' + list.length + ' كود على الموقع)'
      : 'مفيش اتصال بالإنترنت — بستخدم آخر قائمة محفوظة على الجهاز';
    if (!silent) toast(list ? 'تم تحديث قائمة الأكواد' : 'مفيش اتصال — القائمة زي ما هي', list ? 'ok' : 'bad');
    return list;
  };
  const act = async () => {
    const code = $('#code').value.trim(), shop = $('#shop').value.trim();
    const chk = await checkCode(code, shop);
    if (!chk.ok) { $('#aerr').textContent = chk.msg; return; }
    S.data.settings.license.code = code.toUpperCase();
    S.data.settings.license.expires = chk.expires;
    S.data.settings.pharmacy.name = shop;
    Store.save();
    await refresh(true);
    const ok = await licenseGate();
    if (ok) { toast('تم تفعيل البرنامج حتى ' + dstr(chk.expires), 'ok'); showLogin(); }
    else { $('#aerr').textContent = S.lic.msg; }
  };
  $('[data-act]').onclick = act;
  $('[data-refresh]').onclick = () => refresh(false);
  $('[data-exit]').onclick = () => { if (window.hmfly && window.hmfly.quit) window.hmfly.quit(); };
  $('#code').onkeydown = e => { if (e.key === 'Enter') act(); };
  setTimeout(() => $('#code').focus(), 40);
}

async function bootApp() {
  S.data = await Store.read();
  if (!S.data || !S.data.items) { S.data = seedData(); Store.save(); }
  if (!S.data.settings.ui) S.data.settings.ui = { theme: 'wine' };
  applyTheme();
  if (!/[?&]nolic=1/.test(location.search)) await loadRemoteLicenses();
  const ok = await licenseGate();
  if (!ok) { showActivation(); return; }
  const q = new URLSearchParams(location.search);
  const scr = q.get('screen');
  if (scr) {
    S.session.userId = q.get('user') || 'u-1';
    const open = DB.openShift();
    if (!open) { const sh = { id: uid('sh'), no: S.data.meta.counter.shift++, userId: S.session.userId, label: 'صباحية', openedAt: nowISO(), openingCash: 500, sales: 0, count: 0, returns: 0, diff: 0, status: 'open' }; S.data.shifts.push(sh); }
    S.session.shiftId = DB.openShift().id;
    S.ui.screen = scr;
    if (scr === 'orders') { S.ui.ord = null; }
    if (scr === 'cashier') { ['it-001','it-003','it-002'].forEach(id => { const it = DB.item(id); const b = S.data.batches.find(x => x.itemId === id && x.qty > 0); if (it && b) S.ui.cart.push({ itemId: id, name: it.name, company: it.company, batch: b.batch, expiry: b.expiry, qty: 1, price: it.price, cost: it.cost }); }); S.ui.cart[1].qty = 3; S.ui.discountPct = 10; }
    render();
    return;
  }
  showLogin();
}
document.addEventListener('DOMContentLoaded', bootApp);
