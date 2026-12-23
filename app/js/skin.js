const SKIN_VER = '1.0.9';

/* ===== HM Fly — Pharma Fly skin (v1.0.9) =====
   Loaded last: replaces the window chrome (title bar, maroon menu bar with
   «الثيمات», sidebar with clock/hotkeys/credit), adds the home screen,
   and restyles login + activation. No database logic is touched. */
/* ---------- chrome: title bar + menu bar + sidebar (Pharma Fly look) ---------- */
const SKIN_SIDE_KEYS = [
  ['تسجيل مبيعات', '[Control + S]', () => go('cashier')],
  ['تسجيل مرتجعات', '[Control + R]', () => { go('cashier'); setTimeout(() => returnDialog(), 60); }],
  ['تسجيل مشتريات', '[Control + P]', () => go('purchases')],
  ['برنامج الأصناف', '[Control + I]', () => go('items')],
  ['تقرير النواقص', '[Control + F3]', () => go('shortages')],
  ['تسليم حركة الخزينة', '[Control + D]', () => go('shifts')],
  ['متابعة حركة الخزينة', '[Control + F]', () => go('shifts')],
  ['متابعة المبيعات', '[Control + M]', () => go('reports')],
  ['الموردين', '[Control + O]', () => go('accounts')],
  ['تجديد الاشتراك', '[Control + L]', () => { S.ui.screen = 'settings'; S.ui.setTab = 'lic'; render(); }],
  ['للخروج من البرنامج', '[Control + Q]', () => { if (window.hmfly && window.hmfly.winClose) window.hmfly.winClose(); }]
];

const SKIN_MENUS = [
  { id: 'files', label: 'ملفات', items: [
    ['الشاشة الرئيسية', '', () => go('home')],
    ['تسجيل مبيعات', 'Ctrl+S', () => go('cashier')],
    ['تسجيل مرتجعات', 'Ctrl+R', () => { go('cashier'); setTimeout(() => returnDialog(), 60); }],
    ['تسجيل مشتريات', 'Ctrl+P', () => go('purchases')],
    ['الورديات والخزينة', 'Ctrl+D', () => go('shifts')],
    '-',
    ['الإعدادات', '', () => go('settings')],
    ['النسخ الاحتياطي', '', () => { S.ui.screen = 'settings'; S.ui.setTab = 'backup'; render(); }],
    '-',
    ['خروج من البرنامج', 'Ctrl+Q', () => { if (window.hmfly && window.hmfly.winClose) window.hmfly.winClose(); }]
  ] },
  { id: 'reports', label: 'تقارير', items: [
    ['التقارير', 'Ctrl+M', () => go('reports')],
    ['تقرير اليوم', '', () => go('reports')],
    ['تقرير النواقص', 'Ctrl+F3', () => go('shortages')],
    ['أنواع العلاج', '', () => go('classes')]
  ] },
  { id: 'cash', label: 'حركات نقدية', items: [
    ['تسليم حركة الخزينة', 'Ctrl+D', () => go('shifts')],
    ['متابعة حركة الخزينة', 'Ctrl+F', () => go('shifts')],
    ['الحسابات والعملاء', 'Ctrl+O', () => go('accounts')]
  ] },
  { id: 'purch', label: 'مشتريات', items: [
    ['تسجيل مشتريات', 'Ctrl+P', () => go('purchases')],
    ['الطلبيات', '', () => go('orders')],
    ['الموردين', '', () => go('accounts')]
  ] },
  { id: 'sales', label: 'مبيعات', items: [
    ['تسجيل مبيعات', 'Ctrl+S', () => go('cashier')],
    ['مرتجعات', 'Ctrl+R', () => { go('cashier'); setTimeout(() => returnDialog(), 60); }],
    ['متابعة المبيعات', '', () => go('reports')]
  ] },
  { id: 'items', label: 'الأصناف', items: [
    ['برنامج الأصناف', 'Ctrl+I', () => go('items')],
    ['المخزون', '', () => go('stock')],
    ['أنواع العلاج', '', () => go('classes')],
    ['النواقص', '', () => go('shortages')]
  ] },
  { id: 'print', label: 'طباعة', items: [
    ['طباعة آخر فاتورة', '', () => printLast()],
    ['تقرير اليوم PDF', '', () => go('reports')],
    ['فاتورة شراء A4', '', () => go('orders')]
  ] },
  { id: 'themes', label: 'الثيمات', items: [] },
  { id: 'sub', label: 'اشتراك', items: [
    ['حالة الترخيص', '', () => { S.ui.screen = 'settings'; S.ui.setTab = 'lic'; render(); }],
    ['تجديد الاشتراك', 'Ctrl+L', () => { S.ui.screen = 'settings'; S.ui.setTab = 'lic'; render(); }],
    ['شاشة الثيمات', '', () => go('themes')]
  ] }
];

function menuItems(def) {
  if (def.id !== 'themes') return def.items;
  const cur = themeId();
  const rows = THEMES.map(t => [t.name + (cur === t.id ? '  ✓' : ''), '', () => { setTheme(t.id); render(); toast('الثيم: ' + t.name, 'ok'); }]);
  return rows.concat(['-'], [['شاشة الثيمات', '', () => go('themes')]]);
}

function underlineFirst(label) {
  return '<u>' + esc(label.charAt(0)) + '</u>' + esc(label.slice(1));
}

function titlebar() {
  const st = (S.data && S.data.settings) || { pharmacy: {} };
  const who = [st.pharmacy.name, st.pharmacy.branch].filter(Boolean).join(' — ');
  return '<div class="tbar"><div class="t">HM Fly <small>— برنامج إدارة الصيدلية' + (who ? ' — ' + esc(who) : '') + '</small></div>' +
    '<div class="btns"><i data-wclose title="إغلاق">×</i><i data-wmax title="تكبير / تصغير">□</i><i data-wmin title="تصغير">–</i></div></div>';
}

function menubar() {
  const open = S.ui.menu || '';
  const trigs = SKIN_MENUS.map(m => '<span data-menu="' + m.id + '" class="' + (open === m.id ? 'on' : '') + '">' + underlineFirst(m.label) + '</span>').join('');
  const drops = SKIN_MENUS.map(m => {
    const items = menuItems(m);
    const rows = items.map((it, i) => it === '-' ? '<hr>' :
      '<b data-act="' + m.id + ':' + i + '">' + esc(it[0]) + (it[1] ? '<span>' + esc(it[1]) + '</span>' : '') + '</b>').join('');
    return '<div class="mdrop" data-drop="' + m.id + '">' + rows + '</div>';
  }).join('');
  return '<div class="mbar">' + trigs + drops + '</div>';
}

function statusLine() {
  const u = DB.user(S.session.userId), sh = DB.shift();
  return '<div class="statusline">' +
    (S.data.meta && S.data.meta.demo ? '<span class="pill demo">وضع العرض — بيانات تجريبية</span>' : '') +
    '<span class="pill">' + (sh ? 'وردية ' + esc(sh.label) : 'بدون وردية') + '</span>' +
    '<span class="pill">' + esc(u ? u.name : '') + '</span>' +
    '<span class="pill num">' + dstr(new Date()) + ' ' + tstr(new Date()) + '</span>' +
    '</div>';
}

function pharmBox() {
  const st = S.data.settings;
  const exp = st.license && st.license.expires ? dstr(st.license.expires) : '—';
  return '<div class="pharm">' +
    '<div class="n">HM <em>◆</em> FLY</div>' +
    '<div class="v">Version: ' + esc(SKIN_VER) + '</div>' +
    '<div class="s">الترخيص صالح حتى ' + esc(exp) + '</div>' +
    '</div>';
}

function sidebar() {
  const c = clockNow();
  return '<div class="side">' +
    '<div class="logo"><div class="a">HM</div><div class="b">Fly</div></div>' +
    '<div class="sub">Pharmacy management</div>' +
    '<div class="clock" id="sideClock">' + c.hm + ' <small>' + c.ap + '</small></div>' +
    '<div class="date" id="sideDate">' + esc(c.date) + '</div>' +
    '<div class="keys"><h4>مفاتيح البرنامج الهامة</h4>' +
    SKIN_SIDE_KEYS.map((k, i) => '<div data-sidekey="' + i + '"><b>' + esc(k[0]) + '</b><span>' + esc(k[1]) + '</span></div>').join('') +
    '</div>' +
    '<div class="foot">اداره/ محمد ميمي عطاالله <span dir="ltr" style="display:inline-block;direction:ltr;unicode-bidi:isolate">01011703980</span></div>' +
    '</div>';
}

function clockNow() {
  const d = new Date();
  const parts = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).split(' ');
  let date = '';
  try { date = d.toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  catch (e) { date = dstr(d); }
  return { hm: parts[0] || '', ap: parts[1] || '', date: date };
}

function tickClock() {
  const c = clockNow();
  const cl = $('#sideClock'), dt = $('#sideDate'), num = $('.topinfo .num');
  if (cl) cl.innerHTML = c.hm + ' <small>' + c.ap + '</small>';
  if (dt) dt.textContent = c.date;
  if (num) num.textContent = dstr(new Date()) + ' ' + tstr(new Date());
}

function closeMenus() {
  const bar = $('.mbar'); if (!bar) return;
  $$('.mdrop', bar).forEach(d => d.classList.remove('open'));
  $$('[data-menu]', bar).forEach(s => s.classList.remove('on'));
  S.ui.menu = '';
}

function wireChrome() {
  const wc = $('[data-wclose]'), wm = $('[data-wmax]'), wn = $('[data-wmin]');
  if (wc) wc.onclick = () => { if (window.hmfly && window.hmfly.winClose) window.hmfly.winClose(); };
  if (wm) wm.onclick = () => { if (window.hmfly && window.hmfly.winMax) window.hmfly.winMax(); };
  if (wn) wn.onclick = () => { if (window.hmfly && window.hmfly.winMin) window.hmfly.winMin(); };
  const tb = $('.tbar');
  if (tb) tb.ondblclick = e => { if (e.target.tagName === 'I') return; if (window.hmfly && window.hmfly.winMax) window.hmfly.winMax(); };

  const bar = $('.mbar');
  if (bar) {
    $$('[data-menu]', bar).forEach(trig => {
      trig.onclick = e => {
        e.stopPropagation();
        const id = trig.dataset.menu;
        const wasOpen = S.ui.menu === id;
        closeMenus();
        if (wasOpen) return;
        const drop = $('[data-drop="' + id + '"]', bar);
        if (!drop) return;
        drop.classList.add('open'); trig.classList.add('on'); S.ui.menu = id;
        const br = bar.getBoundingClientRect(), tr = trig.getBoundingClientRect();
        const w = drop.offsetWidth || 200;
        drop.style.left = Math.max(2, Math.min(tr.left - br.left, window.innerWidth - w - 4)) + 'px';
      };
      trig.onmouseenter = () => { if (S.ui.menu && S.ui.menu !== trig.dataset.menu) trig.click(); };
    });
    $$('.mdrop b[data-act]', bar).forEach(b => b.onclick = e => {
      e.stopPropagation();
      const bits = b.dataset.act.split(':');
      const def = SKIN_MENUS.find(m => m.id === bits[0]);
      const item = def ? menuItems(def)[+bits[1]] : null;
      closeMenus();
      if (item && item[2]) setTimeout(item[2], 0);
    });
  }
  $$('[data-sidekey]').forEach(el => el.onclick = () => {
    const k = SKIN_SIDE_KEYS[+el.dataset.sidekey];
    if (k && k[2]) k[2]();
  });
  if (!window.__menuDoc) {
    window.__menuDoc = 1;
    document.addEventListener('click', () => { try { closeMenus(); } catch (e) {} });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { try { closeMenus(); } catch (err) {} } });
  }
  if (!window.__clockTick) window.__clockTick = setInterval(tickClock, 10000);
}

function shortbar(items) {
  return '<div class="kbar">' + items.map(g => '<span>' +
    (g.length > 1 ? '<span class="k">' + esc(g[1]) + '</span> [' + esc(g[0]) + ']' : '<span class="k">' + esc(g[0]) + '</span>') +
    '</span>').join('') + '</div>';
}

function boot(screenHtml, shortcuts) {
  document.body.innerHTML = '<div id="toasts"></div><div class="win">' + titlebar() + menubar() +
    '<div class="body"><div class="main">' + '<div class="toprow">' + statusLine() + pharmBox() + '</div>' +
    '<div class="screen" id="screen">' + screenHtml + '</div>' + shortbar(shortcuts || []) +
    '</div>' + sidebar() + '</div></div>';
  wireChrome();
}

/* ===== الشاشة الرئيسية + شاشة الثيمات ===== */
Screens.home = function () {
  const d = dailyReportData();
  const st = S.data.settings;
  const shift = DB.shift();
  const kpi = (l, v, cls) => '<div class="kpi"><div class="lbl">' + esc(l) + '</div><div class="val ' + (cls || '') + '">' + v + '</div></div>';
  const tile = (label, hint, act) => '<div class="tile" data-tile="' + act + '"><div><div class="t">' + esc(label) + '</div><div class="s">' + esc(hint) + '</div></div></div>';

  const soonRows = d.soon.slice(0, 7).map(s => '<tr><td>' + esc(s.name) + '</td><td class="c">' + esc(s.batch) + '</td>' +
    '<td class="c">' + (s.expiry ? esc(String(s.expiry).slice(0, 7).replace('-', '/')) : '—') + '</td>' +
    '<td class="c">' + s.qty + '</td><td class="c">' + (s.days < 0 ? '<b style="color:#b3271e">منتهي</b>' : s.days + ' يوم') + '</td></tr>').join('')
    || '<tr><td colspan="5" class="c">مفيش أصناف قرب الانتهاء</td></tr>';
  const shortRows = d.shortages.slice(0, 7).map(s => '<tr><td>' + esc(s.name) + '</td><td>' + esc(s.company) + '</td>' +
    '<td class="c">' + s.stock + '</td><td class="c">' + s.min + '</td><td class="c"><b style="color:#b3271e">' + s.need + '</b></td></tr>').join('')
    || '<tr><td colspan="5" class="c">مفيش نواقص</td></tr>';

  const html =
    '<div class="panel" style="flex:1"><div class="ph">الشاشة الرئيسية</div><div class="pb" style="display:flex;flex-direction:column;gap:6px">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between">' +
        '<div class="h1">الرئيسية</div>' +
        '<div style="font-size:10px;color:#4a3d42">' + esc(st.pharmacy.name || '') + (st.pharmacy.branch ? ' — ' + esc(st.pharmacy.branch) : '') +
        ' · ' + esc(shift ? 'وردية ' + shift.label : 'مفيش وردية مفتوحة') + ' · ' + esc(DB.user(S.session.userId) ? DB.user(S.session.userId).name : '') + '</div>' +
      '</div>' +
      '<div class="kpis">' +
        kpi('مبيعات اليوم', fmt(d.salesTotal)) + kpi('عدد الفواتير', fmt0(d.invoices)) +
        kpi('ربح اليوم', fmt(d.grossProfit)) + kpi('النواقص', fmt0(d.shortages.length)) +
      '</div>' +
      '<div class="kpis">' +
        kpi('المرتجعات', fmt(d.returnsTotal)) + kpi('الآجل على العملاء', fmt(d.credit)) +
        kpi('نقدية الخزينة', fmt(d.cashInDrawer)) + kpi('قرب الانتهاء', fmt0(d.soon.length)) +
      '</div>' +
      '<div class="tiles">' + tile('تسجيل مبيعات', 'بيع بالباركود', 'cashier') + tile('تسجيل مشتريات', 'فاتورة مورد', 'purchases') +
        tile('برنامج الأصناف', 'أسعار وأكواد', 'items') + tile('المخزون', 'تشغيلات وصلاحية', 'stock') +
        tile('التقارير', 'تقرير اليوم', 'reports') + tile('الورديات', 'فتح وتقفيل خزينة', 'shifts') +
        tile('الحسابات', 'عملاء وموردين', 'accounts') + tile('الإعدادات', 'بيانات الصيدلية', 'settings') + '</div>' +
      '<div class="row grow" style="gap:6px">' +
        '<div class="col grow"><div class="panel" style="flex:1"><div class="ph">أصناف قرب الانتهاء <span class="badge red" style="margin-right:auto">' + d.soon.length + '</span></div>' +
          '<div class="pb flush"><div class="tw" style="border:none"><table class="g"><colgroup><col style="width:46%"><col style="width:14%"><col style="width:14%"><col style="width:10%"><col style="width:16%"></colgroup>' +
          '<thead><tr><th>الصنف</th><th>التشغيلة</th><th>الصلاحية</th><th>كمية</th><th>الباقي</th></tr></thead><tbody>' + soonRows + '</tbody></table></div></div></div></div>' +
        '<div class="col grow"><div class="panel" style="flex:1"><div class="ph">النواقص <span class="badge red" style="margin-right:auto">' + d.shortages.length + '</span></div>' +
          '<div class="pb flush"><div class="tw" style="border:none"><table class="g"><colgroup><col style="width:44%"><col style="width:24%"><col style="width:12%"><col style="width:10%"><col style="width:10%"></colgroup>' +
          '<thead><tr><th>الصنف</th><th>الشركة</th><th>المخزون</th><th>الحد</th><th>مطلوب</th></tr></thead><tbody>' + shortRows + '</tbody></table></div></div></div></div>' +
      '</div>' +
    '</div></div>';

  return {
    html,
    shortcuts: [['F1', 'البيع'], ['Alt+2', 'الأصناف'], ['Alt+3', 'المخزون'], ['Alt+5', 'الحسابات'], ['Alt+6', 'التقارير'], ['Alt+7', 'الإعدادات'], ['Ctrl+S', 'تسجيل مبيعات']],
    after() {
      $$('[data-tile]').forEach(t => t.onclick = () => go(t.dataset.tile));
    }
  };
};

Screens.themes = function () {
  const cur = themeId();
  const rows = THEMES.map(t => '<div data-theme-pick="' + t.id + '" style="display:flex;align-items:center;gap:8px;padding:3px 6px;font-size:11px;' +
    'border-bottom:1px dotted #ded1c3;' + (cur === t.id ? 'background:#fbf6ea;' : 'cursor:pointer') + '">' +
    t.sw.map(c => '<span style="width:14px;height:14px;border:1px solid #8a7378;background:' + c + '"></span>').join('') +
    '<b style="font-weight:700">' + esc(t.name) + '</b>' +
    '<span style="margin-right:auto;color:#6b5b52;font-size:10px">' + (cur === t.id ? 'مفعّل' : 'اضغط للتجربة') + '</span></div>').join('');
  const t = THEMES.find(x => x.id === cur) || THEMES[0];

  const html = '<div class="panel" style="flex:1"><div class="ph">الثيمات</div><div class="pb" style="display:flex;flex-direction:column;gap:6px">' +
    '<div style="display:flex;align-items:flex-start;justify-content:space-between"><div class="h1">الثيمات</div>' +
    '<div style="font-size:10px;color:#4a3d42">اختر ثيم البرنامج — يتغير فوراً في كل الشاشات</div></div>' +
    '<div style="display:flex;gap:8px;flex:1;min-height:0">' +
      '<div class="box" style="width:380px;padding:5px 7px;align-self:flex-start">' +
        '<div class="h2" style="margin-bottom:3px">ثيمات HM Fly</div>' + rows +
        '<div style="margin-top:8px;border-top:1px solid #ddd0c2;padding-top:6px;font-size:10px;color:#4a3d42;line-height:1.9">' +
          '<div><b>الثيم الحالي:</b> ' + esc(t.name) + '</div><div><b>الوصف:</b> ' + esc(t.desc) + '</div>' +
          '<div style="color:#7b1f33;margin-top:4px">التغيير بيتحفظ مع بيانات الصيدلية وبيطبق على كل الشاشات فوراً.</div></div>' +
      '</div>' +
      '<div style="flex:1;display:flex;flex-direction:column;gap:5px;min-width:0"><div class="h2">معاينة</div>' +
        '<div style="height:250px;border:1px solid #9c7b5a;background:#fff;display:flex;flex-direction:column">' +
          '<div style="height:20px;background:var(--wine);color:#fff;font-size:9.5px;padding:3px 6px">HM Fly — برنامج إدارة الصيدلية</div>' +
          '<div style="height:18px;background:var(--wine);border-bottom:1px solid var(--wine-d);font-size:10px;color:#fff;padding:2px 8px;display:flex;gap:10px">' +
            '<span>ملفات</span><span>تقارير</span><span>مبيعات</span><span>الأصناف</span><span>الثيمات</span></div>' +
          '<div style="flex:1;background:var(--cream);display:flex;padding:6px;gap:6px">' +
            '<div style="flex:1;border:1px solid #9c7b5a;background:#fff;padding:5px">' +
              '<div style="font-size:13px;font-weight:700;color:var(--wine)">مبيعات</div>' +
              '<div style="margin-top:4px;background:var(--th);color:var(--th-ink);font-size:9px;padding:2px 4px">اسم الصنف — سعر البيع — الإجمالي</div>' +
              '<div style="border:1px solid #d9cabb;border-top:none;background:#fff;height:26px"></div>' +
              '<div style="margin-top:5px"><span class="btn sm">حفظ</span> <span class="btn sm">خيارات</span></div></div>' +
            '<div class="tot sm" style="width:120px;min-width:120px;height:auto"><b style="font-size:16px">102.00</b></div>' +
          '</div></div>' +
      '</div></div>' +
    '</div></div>';

  return {
    html,
    shortcuts: [['Enter', 'تطبيق'], ['Esc', 'خروج']],
    after() {
      $$('[data-theme-pick]').forEach(el => el.onclick = () => {
        const id = el.dataset.themePick;
        if (id === themeId()) return;
        setTheme(id); render();
        const t2 = THEMES.find(x => x.id === id);
        toast('الثيم: ' + (t2 ? t2.name : id), 'ok');
      });
    }
  };
};

/* اختصارات السايدبار (Ctrl) — بتحترم اختصارات الشاشات في keys.js */
document.addEventListener('keydown', e => {
  if (!S.session.userId || e.defaultPrevented) return;
  if (!e.ctrlKey || e.altKey || e.shiftKey) return;
  const k = String(e.key).toLowerCase();
  if (k === 'q') { e.preventDefault(); if (window.hmfly && window.hmfly.winClose) window.hmfly.winClose(); return; }
  if (document.querySelector('.mask')) return;
  if (k === 's' && (S.ui.screen === 'items' || S.ui.screen === 'po')) return;
  if (k === 'r' && S.ui.screen === 'cashier') return;
  if (k === 'l') { e.preventDefault(); S.ui.screen = 'settings'; S.ui.setTab = 'lic'; render(); return; }
  if (k === 'f3') { e.preventDefault(); go('shortages'); return; }
  const to = { s: 'cashier', r: 'cashier', p: 'purchases', i: 'items', d: 'shifts', f: 'shifts', m: 'reports', o: 'accounts' };
  if (to[k]) { e.preventDefault(); go(to[k]); }
});

/* ===== login + activation in the legacy skin ===== */
function loginHtml() {
  const st = S.data.settings, users = S.data.users, sh = DB.openShift();
  const row = (l, v) => '<div style="display:flex;justify-content:space-between;font-size:10px;padding:1px 0"><span>' + l + '</span><b>' + v + '</b></div>';
  return '<div class="win">' + titlebar() +
    '<div class="mbar"><span class="on">دخول النظام</span>' +
    '<span style="margin-right:auto;font-size:10px;color:#f3d9df">الإصدار ' + esc(SKIN_VER) + '</span></div>' +
    '<div class="login-wrap2">' +
      '<div class="panel" style="width:920px;flex:0 0 auto;margin-top:0">' +
        '<div class="ph">دخول النظام</div>' +
        '<div class="pb" style="display:flex;gap:12px;padding:12px;align-items:flex-start">' +
          '<div style="flex:1;min-width:0">' +
            '<div class="h1">تسجيل الدخول</div>' +
            '<div style="font-size:10px;color:#4a3d42;margin:2px 0 8px">اختار المستخدم واكتب كلمة المرور — الصلاحيات بتتحدد حسب الدور</div>' +
            '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">' + users.map(u =>
              '<div class="user-card ' + (loginState.userId === u.id ? 'on' : '') + '" data-user="' + u.id + '">' +
              '<div class="n" style="font-weight:700;font-size:12px">' + esc(u.name) + '</div>' +
              '<div class="r" style="font-size:10px;color:var(--muted)">' + esc(u.role) + ' — ' +
              (u.role === 'مدير' ? 'كل الصلاحيات' : u.role === 'كاشير' ? 'بيع وورديات' : 'بيع ومرتجعات') + '</div></div>').join('') + '</div>' +
            '<div class="f" style="margin-top:9px"><label style="width:86px">كلمة المرور</label>' +
            '<input id="pin" type="password" inputmode="numeric" placeholder="Enter" autocomplete="off" value="" style="max-width:240px"></div>' +
            '<div class="hint-err" id="lerr">' + esc(loginState.err) + '</div>' +
            '<div class="btns" style="margin-top:8px;justify-content:flex-end">' +
            '<button class="btn" data-exit>خروج <kbd>Esc</kbd></button>' +
            '<button class="btn primary" data-login>دخول <kbd>Enter</kbd></button></div>' +
          '</div>' +
          '<div class="box" style="width:262px;flex:0 0 262px">' +
            '<div class="h2" style="margin-bottom:3px">بيانات البرنامج</div>' +
            row('الصيدلية', esc(st.pharmacy.name || '—')) +
            row('الفرع', esc(st.pharmacy.branch || '—')) +
            row('التليفون', '<span class="num">' + esc(st.pharmacy.phone || '—') + '</span>') +
            row('الترخيص', '<span class="num">' + esc(st.license.code || '—') + '</span>') +
            row('صالح حتى', '<span class="num">' + (st.license.expires ? dstr(st.license.expires) : '—') + '</span>') +
            row('الوردية', sh ? 'مفتوحة ' + tstr(sh.openedAt) : 'مقفولة') +
            row('النسخة', esc(SKIN_VER)) +
            '<div style="margin-top:6px;border-top:1px solid #ddd0c2;padding-top:5px;font-size:10px;color:#6b5b52">' +
            'نسيت كلمة المرور؟ المدير يقدر يغيرها من الإعدادات.</div>' +
          '</div>' +
        '</div>' +
        '<div class="kbar" style="border:none;border-top:1px solid #ddd0c2;background:#faf6f0">' +
          '<span><span class="k">دخول</span> [Enter]</span><span><span class="k">تبديل المستخدم</span> [Tab]</span>' +
          '<span><span class="k">خروج</span> [Esc]</span></div>' +
      '</div>' +
    '</div>' +
    '<div class="login-foot2">اداره/ محمد ميمي عطاالله — <span dir="ltr" style="display:inline-block;direction:ltr;unicode-bidi:isolate">01011703980</span></div>' +
    '</div>';
}

function showActivation() {
  const st = S.data.settings;
  const row = (l, v) => '<div style="display:flex;justify-content:space-between;font-size:10px;padding:1px 0"><span>' + l + '</span><b>' + v + '</b></div>';
  document.body.innerHTML = '<div id="toasts"></div><div class="win">' + titlebar() +
    '<div class="mbar"><span class="on">اشتراك</span><span style="margin-right:auto;font-size:10px;color:#f3d9df">تفعيل البرنامج</span></div>' +
    '<div class="login-wrap2"><div class="panel" style="width:920px;flex:0 0 auto;margin-top:0">' +
      '<div class="ph">تفعيل البرنامج</div>' +
      '<div class="pb" style="display:flex;flex-direction:column;gap:8px;padding:12px">' +
        '<div style="display:flex;align-items:flex-start;justify-content:space-between">' +
          '<div class="h1">تفعيل البرنامج</div>' +
          '<div style="font-size:10px;color:#4a3d42">أدخل كود التفعيل — يحتاج إنترنت مرة واحدة فقط</div></div>' +
        '<div style="display:flex;gap:8px;align-items:flex-start">' +
          '<div class="fg" style="grid-template-columns:1fr 1fr;flex:1">' +
            '<div class="f"><label>كود التفعيل</label><input id="code" class="num" style="direction:ltr;text-align:left;font-family:Courier New,monospace;font-weight:700;letter-spacing:1px" placeholder="HMFLY-XXXX-XXXX-XXXX" value="' + esc(st.license.code || '') + '"></div>' +
            '<div class="f"><label>اسم الصيدلية</label><input id="shop" value="' + esc(st.pharmacy.name) + '" placeholder="زي ما هو في الكود"></div>' +
            '<div class="f"><label>اسم الفرع</label><input id="branch" value="' + esc(st.pharmacy.branch || '') + '" placeholder="مثال: فرع المدينة"></div>' +
            '<div class="f"><label>رقم الهاتف</label><input id="phone" class="num" style="direction:ltr" value="' + esc(st.pharmacy.phone || '') + '" placeholder="01xxxxxxxxx"></div>' +
            '<div class="f"><label>العنوان</label><input id="address" value="' + esc(st.pharmacy.address || '') + '" placeholder="الشارع — العلامة المميزة"></div>' +
            '<div class="f"><label>اسم صاحب الصيدلية</label><input id="owner" value="" placeholder="الاسم اللي هيظهر في البرنامج"></div>' +
            '<div class="f"><label>كلمة المرور اللي تختارها</label><input id="ownerpin" type="password" class="num" style="direction:ltr" value="" placeholder="4 أرقام على الأقل"></div>' +
          '</div>' +
          '<div class="box" style="width:262px;flex:0 0 262px">' +
            '<div class="h2" style="margin-bottom:3px">حالة الترخيص</div>' +
            row('الحالة', S.lic.ok ? '<span style="color:#1f7a45">مفعّل</span>' : '<span style="color:#7b1f33">غير مفعّل</span>') +
            row('ينتهي في', '<span class="num">' + (st.license.expires ? dstr(st.license.expires) : '—') + '</span>') +
            row('الصيدلية', esc(st.pharmacy.name || '—')) +
            row('النسخة', esc(SKIN_VER)) +
            '<div class="lock-note" style="margin-top:6px">' + esc(S.lic.msg || 'البرنامج محتاج كود اشتراك للصيدلية دي') + '</div>' +
            '<div style="margin-top:6px;border-top:1px solid #ddd0c2;padding-top:5px;font-size:10px;color:#6b5b52">' +
            'الكود بيجي من الموزع بعد الدفع، وبيتجدد كل سنة.<br>للاشتراك: واتساب <b class="num">+20 101 170 3980</b></div>' +
          '</div>' +
        '</div>' +
        '<div class="hint-err" id="aerr"></div>' +
        '<div class="mini" id="arefresh" style="font-size:10px;color:#6b5b52">لو الموزع لسه مديك الكود، اضغط «تحديث الأكواد» عشان البرنامج يقرا القائمة الجديدة من الموقع.</div>' +
        '<div class="btns" style="justify-content:flex-end">' +
          '<button class="btn" data-exit>خروج</button>' +
          '<button class="btn" data-refresh>تحديث الأكواد</button>' +
          '<button class="btn primary" data-act>تفعيل وبدء التشغيل</button></div>' +
      '</div>' +
      '<div class="kbar" style="border:none;border-top:1px solid #ddd0c2;background:#faf6f0">' +
        '<span><span class="k">تفعيل</span> [F5]</span><span><span class="k">تحديث الأكواد</span> [F9]</span><span><span class="k">خروج</span> [Esc]</span></div>' +
    '</div></div>' +
    '<div class="login-foot2">اداره/ محمد ميمي عطاالله — <span dir="ltr" style="display:inline-block;direction:ltr;unicode-bidi:isolate">01011703980</span></div>' +
    '</div>';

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
    const branch = ($('#branch') || {}).value || '', phone = ($('#phone') || {}).value || '', address = ($('#address') || {}).value || '';
    const ownerName = ($('#owner') || {}).value.trim(), pin = ($('#ownerpin') || {}).value.trim();
    const fail = m => { $('#aerr').textContent = m; return false; };
    if (!shop) return fail('اكتب اسم الصيدلية زي ما هو في الكود');
    if (!ownerName) return fail('اكتب اسم صاحب الصيدلية');
    if (pin.length < 4) return fail('كلمة المرور 4 أرقام على الأقل');
    const chk = await checkCode(code, shop);
    if (!chk.ok) return fail(chk.msg);
    applyActivation({ code, expires: chk.expires, shop, branch, phone, address, ownerName, pin });
    await refresh(true);
    const ok = await licenseGate();
    if (ok) { toast('تم تفعيل البرنامج حتى ' + dstr(chk.expires), 'ok'); loginState = { userId: 'u-1', err: '' }; showLogin(); }
    else { $('#aerr').textContent = S.lic.msg; }
  };
  $('[data-act]').onclick = act;
  $('[data-refresh]').onclick = () => refresh(false);
  $('[data-exit]').onclick = () => { if (window.hmfly && window.hmfly.quit) window.hmfly.quit(); };
  $('#code').onkeydown = e => { if (e.key === 'Enter') act(); };
  setTimeout(() => $('#code').focus(), 40);
}

