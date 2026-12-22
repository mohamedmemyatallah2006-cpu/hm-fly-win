/* ===== HM Fly — cashier ===== */
Screens.cashier = function () {
  const cart = S.ui.cart, st = S.data.settings;
  const sub = cart.reduce((a, l) => a + l.price * l.qty, 0);
  const pct = S.ui.discountPct || 0;
  const disc = Math.round(sub * pct) / 100;
  const total = Math.max(0, sub - disc);
  const paid = S.ui.paid || 0;
  const cust = S.ui.customer;
  const invNo = S.data.meta.counter.invoice;
  const soon = S.data.items.map(it => ({ it, s: DB.itemStatus(it) })).filter(x => x.s.days !== null && x.s.days <= st.pos.expiryWarnDays && x.s.total > 0).slice(0, 3);
  const low = S.data.items.map(it => ({ it, s: DB.itemStatus(it) })).filter(x => x.s.total <= x.it.minQty).slice(0, 3);
  const rows = cart.length ? cart.map((l, i) =>
    '<tr class="' + (S.ui.sel === i ? 'sel' : '') + '" data-line="' + i + '">' +
    '<td class="c mini">' + (i + 1) + '</td>' +
    '<td><b>' + esc(l.name) + '</b>' + (l.free ? ' <span class="badge gold">حر</span>' : '') + '</td>' +
    '<td class="mini">' + esc(l.company || '—') + '</td>' +
    '<td class="num" style="text-align:right">' + esc(l.batch || '—') + '</td>' +
    '<td class="num" style="text-align:right">' + (l.expiry ? esc(l.expiry.slice(0, 7).replace('-', '/')) : '—') + '</td>' +
    '<td class="c"><input class="num" style="width:56px;height:24px;text-align:center" data-qty="' + i + '" value="' + l.qty + '"></td>' +
    '<td class="num" style="text-align:right">' + fmt(l.price) + '</td>' +
    '<td class="num money" style="text-align:right;font-weight:700">' + fmt(l.price * l.qty) + '</td>' +
    '<td class="c num">' + (l.itemId ? DB.stock(l.itemId) : '—') + '</td>' +
    '<td class="c"><button class="del" data-del="' + i + '">✕</button></td></tr>').join('')
    : '<tr><td colspan="9"><div class="empty">الفاتورة فاضية — امسح باركود أو اكتب اسم الصنف فوق</div></td></tr>';

  const html =
    '<div class="row grow">' +
    '<div class="col grow">' +
    '<div class="panel"><div class="ph"><span>فواتير بيع</span><span class="badge">جديدة</span>' +
    '<span class="sub" style="margin-right:auto">رقم الفاتورة <b class="num">' + invNo + '</b> · ' + esc(DB.user(S.session.userId)?.name || '') + ' · <span class="num">' + tstr(new Date()) + '</span></span>' +
    '<button class="btn sm gold" data-free>صنف حر <kbd>F12</kbd></button>' +
    '<button class="btn sm primary" data-add>إضافة للفاتورة <kbd>F12</kbd></button></div>' +
    '<div class="pb" style="padding-bottom:6px"><div class="barcode-bar">' +
    '<div class="field"><label>الباركود — امسح الصنف أو اكتب اسمه</label>' +
    '<input id="scan" placeholder="امسح الباركود أو اكتب اسم الصنف ثم Enter..." autocomplete="off"></div>' +
    '<div class="mini" style="padding-bottom:7px">F2 بحث بالاسم · F7 تعديل الكمية</div></div></div>' +
    '<div class="tbl-wrap"><table class="inv">' + cols([43,0,102,74,80,60,69,71,64,55]) + '<thead><tr><th class="c">#</th><th>الصنف</th><th>الشركة</th><th>التشغيلة</th><th>الصلاحية</th><th class="c">كمية</th><th class="c">السعر</th><th class="c">الإجمالي</th><th class="c">الرصيد</th><th class="c">حذف</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
    '</div>' +
    '<div class="col" style="width:330px;flex:0 0 330px;overflow:auto;padding-bottom:2px">' +
    '<div class="panel"><div class="ph">العميل <span class="badge gold" style="margin-right:auto">F3</span></div><div class="pb" style="padding:6px 8px">' +
    '<div style="display:flex;gap:6px"><input id="custName" placeholder="عميل نقدي" value="' + esc(cust ? cust.name : '') + '">' +
    '<button class="btn sm" data-cust>تأمين</button><button class="btn sm" data-custc>شركة</button></div></div></div>' +
    '<div class="panel"><div class="ph">الحساب</div><div class="pb" style="padding:8px 10px">' +
    '<div class="tot-row"><span>عدد الأصناف</span><span class="num v">' + cart.length + '</span></div>' +
    '<div class="tot-row"><span>عدد القطع</span><span class="num v">' + cart.reduce((a, l) => a + l.qty, 0) + '</span></div>' +
    '<div class="tot-row"><span>الإجمالي</span><span class="num v">' + fmt(sub) + ' ج.م</span></div>' +
    '<div class="tot-row"><span>خصم <span class="mini">F6</span></span><span class="num v bad">' + (pct ? pct + '% — ' + fmt(disc) + ' ج.م' : '0%') + '</span></div>' +
    '<div class="tot-row"><span>ص.ق.م معفاة</span><span class="num v">0.00</span></div>' +
    '<div class="tot-row net"><span>الصافي المستحق</span><span class="num v">' + fmt(total) + '</span></div>' +
    '<div class="tot-row" style="margin-top:6px"><span>المدفوع</span><span class="num v">' + fmt(paid) + '</span></div>' +
    '<div class="tot-row"><span>الباقي للعميل</span><span class="num v">' + fmt(Math.max(0, paid - total)) + '</span></div>' +
    '<div style="display:flex;gap:6px;margin-top:8px"><button class="btn gold" style="width:70px;justify-content:center" data-print>طباعة</button>' +
    '<button class="btn primary" style="flex:1;justify-content:center" data-pay>دفع <kbd>F4</kbd></button></div>' +
    '<div class="grid2" style="margin-top:6px"><button class="btn" data-hold>تعليق <kbd>F8</kbd></button><button class="btn" data-recall>استرجاع <kbd>F9</kbd></button></div>' +
    '<div class="grid2" style="margin-top:6px"><button class="btn" data-cancel>إلغاء <kbd>Esc</kbd></button><button class="btn" data-ret>مرتجع بيع <kbd>Ctrl+R</kbd></button></div>' +
    '</div></div>' +
    '<div class="panel" style="flex:0 0 auto"><div class="ph">تنبيه سريع</div><div class="pb" style="padding:6px 8px;max-height:132px"><div class="quick">' +
    soon.map(x => '<div class="q"><span>' + esc(x.it.name) + ' — تشغيلة ' + esc(x.s.nearest.batch) + '</span><b class="bad">' + (x.s.days < 0 ? 'منتهي' : 'قرب الانتهاء') + '</b></div>').join('') +
    low.slice(0, 2).map(x => '<div class="q"><span>' + esc(x.it.name) + '</span><b class="bad">ناقص</b></div>').join('') +
    (soon.length + low.length ? '' : '<div class="mini">مفيش تنبيهات</div>') +
    '</div></div></div>' +
    '</div></div>';

  return {
    html,
    focus: '#scan',
    shortcuts: [['F2', 'بحث'], ['F3', 'العميل'], ['F4', 'دفع'], ['F6', 'خصم'], ['F7', 'كمية'], ['F8', 'تعليق'], ['F9', 'استرجاع'], ['Ctrl+D', 'حذف سطر'], ['Esc', 'إلغاء'], ['Ctrl+R', 'مرتجع'], ['Alt+2', 'الأصناف'], ['Alt+3', 'المخزون']],
    after() {
      const scan = $('#scan');
      const addByCode = () => {
        const q = scan.value.trim();
        if (!q) return;
        const it = DB.findCode(q);
        if (!it) { toast('مفيش صنف بالكود أو الاسم ده', 'bad'); scan.value = ''; return; }
        addToCart(it);
        scan.value = ''; scan.focus();
      };
      scan.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addByCode(); } };
      $('[data-add]').onclick = addByCode;
      $$('[data-del]').forEach(b => b.onclick = () => { S.ui.cart.splice(+b.dataset.del, 1); render(); });
      $$('[data-line]').forEach(tr => tr.onclick = e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return; S.ui.sel = +tr.dataset.line; render(); });
      $$('[data-qty]').forEach(inp => {
        inp.onchange = () => { const i = +inp.dataset.qty; const v = Math.max(1, Math.floor(num(inp.value))); S.ui.cart[i].qty = v; render(); };
      });
      $('[data-pay]').onclick = paymentDialog;
      $('[data-print]').onclick = () => printLast();
      $('[data-hold]').onclick = holdCart;
      $('[data-recall]').onclick = recallCart;
      $('[data-cancel]').onclick = () => { if (!S.ui.cart.length) return toast('الفاتورة فاضية أصلاً'); S.ui.cart = []; S.ui.discountPct = 0; S.ui.paid = 0; render(); };
      $('[data-free]').onclick = freeItemDialog;
      $('[data-ret]').onclick = () => returnDialog();
      $('[data-cust]').onclick = () => customerPick('insurance');
      $('[data-custc]').onclick = () => customerPick('company');
      $('#custName').onchange = e => { S.ui.customer = e.target.value ? { name: e.target.value } : null; };
    }
  };
};

function addToCart(it) {
  const bs = S.data.batches.filter(b => b.itemId === it.id && b.qty > 0).sort((a, b) => a.expiry.localeCompare(b.expiry));
  if (!bs.length) {
    toast('الصنف ده مخزونه صفر — سجّل تشغيلة أول', 'bad');
    S.ui.screen = 'stock'; return render();
  }
  const b = bs[0];
  const line = S.ui.cart.find(l => l.itemId === it.id && l.batch === b.batch);
  if (line) { line.qty += 1; }
  else S.ui.cart.push({ itemId: it.id, name: it.name, company: it.company, batch: b.batch, expiry: b.expiry, qty: 1, price: it.price, cost: it.cost, exempt: it.exempt });
  if (bs.length > 1 && bs[0].expiry < ymd(new Date())) toast('التشغيلة الأقرب صلاحية منتهية — اختار تشغيلة تانية', 'bad');
  render();
}

function paymentDialog() {
  if (!S.ui.cart.length) { toast('الفاتورة فاضية — مفيش حاجة تتدفع', 'bad'); return; }
  const sub = S.ui.cart.reduce((a, l) => a + l.price * l.qty, 0);
  const pct = S.ui.discountPct || 0;
  const discAmt = Math.round(sub * pct) / 100;
  const total = Math.max(0, sub - discAmt);
  modal({
    title: 'دفع الفاتورة', width: 460,
    body: '<div class="tot-row"><span>الإجمالي</span><span class="num v">' + fmt(sub) + '</span></div>' +
      '<div class="tot-row"><span>الخصم (' + pct + '%)</span><span class="num v">' + fmt(discAmt) + '</span></div>' +
      '<div class="tot-row net"><span>المطلوب</span><span class="num v">' + fmt(total) + '</span></div>' +
      '<div class="grid2" style="margin-top:10px"><div class="field"><label>المدفوع</label><input id="paid" class="num" value="' + total.toFixed(2) + '" style="text-align:center;font-size:16px"></div>' +
      '<div class="field"><label>طريقة الدفع</label><select id="pay"><option value="cash">نقدي</option><option value="card">فيزا / ماستر</option><option value="insurance">تأمين (آجل)</option><option value="wallet">محفظة إلكترونية</option></select></div></div>' +
      '<div class="field"><label>اسم العميل (لو آجل أو تأمين)</label><input id="cust" placeholder="اختياري" value="' + esc(S.ui.customer ? S.ui.customer.name : '') + '"></div>' +
      '<div class="tot-row" style="margin-top:4px"><span>الباقي</span><span class="num v" id="change">0.00</span></div>' +
      '<div class="hint-err" id="perr"></div>',
    footer: '<button class="btn primary" data-ok>تأكيد الدفع <kbd>Enter</kbd></button><button class="btn" data-close>إلغاء <kbd>Esc</kbd></button>',
    onMount(m, close) {
      const p = $('#paid', m), ch = $('#change', m);
      const upd = () => { ch.textContent = fmt(Math.max(0, num(p.value) - total)); };
      p.oninput = upd; upd(); setTimeout(() => { p.focus(); p.select(); }, 40);
      const ok = () => {
        const paid = num(p.value), method = $('#pay', m).value, cname = $('#cust', m).value.trim();
        if (paid < total - 0.01 && method !== 'insurance') { $('#perr', m).textContent = 'المدفوع أقل من المطلوب — كمّل المبلغ أو اختار تأمين'; return; }
        if (method === 'insurance' && !cname) { $('#perr', m).textContent = 'اكتب اسم العميل عشان الباقي يتسجل عليه'; return; }
        close();
        finishSale({ paid, method, cname, total, sub });
      };
      $('[data-ok]', m).onclick = ok;
      p.onkeydown = e => { if (e.key === 'Enter') ok(); };
    }
  });
}

function finishSale(o) {
  const st = S.data.settings, shift = DB.shift();
  if (!shift) { toast('افتح وردية الأول قبل البيع', 'bad'); return; }
  const no = S.data.meta.counter.invoice++;
  const inv = {
    id: uid('inv'), no, date: nowISO(), shiftId: shift.id, userId: S.session.userId, type: 'sale',
    pay: o.method, customerName: o.cname || 'عميل نقدي', customerId: null,
    lines: S.ui.cart.map(l => ({ itemId: l.itemId, name: l.name, batch: l.batch, expiry: l.expiry, qty: l.qty, price: l.price, total: l.price * l.qty, cost: l.cost || 0 })),
    subtotal: o.sub, discount: Math.round(o.sub * (S.ui.discountPct || 0)) / 100, discountPct: S.ui.discountPct || 0, total: o.total, paid: o.paid, change: Math.max(0, o.paid - o.total)
  };
  if (o.method === 'insurance' && o.paid < o.total - 0.01) {
    const debt = o.total - o.paid;
    let acc = S.data.accounts.find(a => a.type === 'customer' && a.name === o.cname);
    if (!acc) { acc = { id: uid('ac'), type: 'customer', name: o.cname, phone: '', balance: 0 }; S.data.accounts.push(acc); }
    acc.balance = (acc.balance || 0) + debt;
    inv.customerId = acc.id; inv.debt = debt;
  }
  S.ui.cart.forEach(l => {
    if (!l.itemId) return;
    const b = S.data.batches.find(x => x.itemId === l.itemId && x.batch === l.batch);
    if (b) b.qty = Math.max(0, b.qty - l.qty);
  });
  S.data.invoices.unshift(inv);
  shift.sales = (shift.sales || 0) + (o.method === 'cash' ? o.total : 0);
  shift.count = (shift.count || 0) + 1;
  Store.save();
  S.ui.cart = []; S.ui.discountPct = 0; S.ui.paid = 0; S.ui.customer = null; S.ui.lastInvoice = inv.id;
  render();
  toast('تم حفظ الفاتورة رقم ' + no, 'ok');
  receiptDialog(inv);
}

function receiptDialog(inv) {
  const st = S.data.settings, u = DB.user(inv.userId);
  const body = '<div id="rcpt" style="font-family:Cairo,Tahoma;font-size:11.5px;line-height:1.9">' +
    '<div style="text-align:center;font-weight:700;font-size:14px">' + esc(st.pharmacy.name) + '</div>' +
    '<div style="text-align:center;font-size:10.5px;color:#8a7a63">' + esc(st.pharmacy.address) + '<br>ت: ' + esc(st.pharmacy.phone) + ' — س.ت: ' + esc(st.pharmacy.taxId) + '</div>' +
    '<div style="border-top:1px dashed #bbb;margin:6px 0"></div>' +
    '<div style="display:flex;justify-content:space-between"><span>فاتورة <b class="num">' + inv.no + '</b></span><span class="num">' + dstr(inv.date) + ' ' + tstr(inv.date) + '</span></div>' +
    '<div style="display:flex;justify-content:space-between"><span>الكاشير: ' + esc(u ? u.name : '') + '</span><span>' + esc(inv.customerName) + '</span></div>' +
    '<div style="border-top:1px dashed #bbb;margin:6px 0"></div>' +
    inv.lines.map(l => '<div style="display:flex;justify-content:space-between"><span>' + esc(l.name) + ' × ' + l.qty + '</span><span class="num">' + fmt(l.total) + '</span></div>').join('') +
    '<div style="border-top:1px dashed #bbb;margin:6px 0"></div>' +
    '<div style="display:flex;justify-content:space-between"><span>الإجمالي</span><span class="num">' + fmt(inv.subtotal) + '</span></div>' +
    (inv.discount ? '<div style="display:flex;justify-content:space-between"><span>خصم' + (inv.discountPct ? ' ' + inv.discountPct + '%' : '') + '</span><span class="num">− ' + fmt(inv.discount) + '</span></div>' : '') +
    '<div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px"><span>الصافي</span><span class="num">' + fmt(inv.total) + '</span></div>' +
    '<div style="display:flex;justify-content:space-between"><span>المدفوع</span><span class="num">' + fmt(inv.paid) + '</span></div>' +
    (inv.change ? '<div style="display:flex;justify-content:space-between"><span>الباقي</span><span class="num">' + fmt(inv.change) + '</span></div>' : '') +
    (inv.debt ? '<div style="display:flex;justify-content:space-between;color:#b3271e"><span>آجل على العميل</span><span class="num">' + fmt(inv.debt) + '</span></div>' : '') +
    '<div style="border-top:1px dashed #bbb;margin:6px 0"></div>' +
    '<div style="text-align:center;font-size:10.5px">' + esc(st.print.footer) + '</div></div>';
  modal({
    title: 'الفاتورة ' + inv.no + ' — تم الحفظ', width: 420, body,
    footer: '<button class="btn primary" data-print2>طباعة <kbd>Ctrl+P</kbd></button><button class="btn gold" data-close>فاتورة جديدة <kbd>Esc</kbd></button>',
    onMount(m) {
      $('[data-print2]', m).onclick = () => printHtml($('#rcpt', m).innerHTML);
    }
  });
}

function printHtml(inner, mode) {
  if (window.hmfly && window.hmfly.printHtml) { window.hmfly.printHtml(inner, mode || 'receipt'); return; }
  const w = window.open('', '_blank', 'width=380,height=640');
  if (!w) { toast('المتصفح منع نافذة الطباعة', 'bad'); return; }
  w.document.write('<html dir="rtl"><head><meta charset="utf-8"><style>body{font-family:Tahoma;font-size:12px;padding:8px;width:72mm}</style></head><body>' + inner + '</body></html>');
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 250);
}
function printLast() {
  const inv = S.data.invoices.find(i => i.id === S.ui.lastInvoice) || S.data.invoices[0];
  if (!inv) { toast('مفيش فاتورة تتطبع'); return; }
  receiptDialog(inv);
}

function holdCart() {
  if (!S.ui.cart.length) { toast('مفيش فاتورة معلّقة — الفاتورة فاضية', 'bad'); return; }
  S.data.held = S.data.held || [];
  S.data.held.push({ id: uid('hold'), at: nowISO(), userId: S.session.userId, cart: S.ui.cart, discountPct: S.ui.discountPct, customer: S.ui.customer });
  S.ui.cart = []; S.ui.discountPct = 0; S.ui.customer = null;
  Store.save(); render(); toast('الفاتورة اتعُلّقت — استرجعها بـ F9', 'ok');
}
function recallCart() {
  const h = (S.data.held || []);
  if (!h.length) { toast('مفيش فواتير معلّقة', 'bad'); return; }
  modal({
    title: 'فواتير معلّقة', width: 520,
    body: h.map((x, i) => '<div class="q" style="display:flex;justify-content:space-between;border:1px solid #e2d0a4;border-radius:5px;padding:6px 9px;margin-bottom:5px">' +
      '<span>' + esc(DB.user(x.userId)?.name || '') + ' — ' + x.cart.length + ' صنف — <span class="num">' + tstr(x.at) + '</span></span>' +
      '<button class="btn sm" data-h="' + i + '">استرجاع</button></div>').join(''),
    onMount(m, close) {
      $$('[data-h]', m).forEach(b => b.onclick = () => {
        const x = h[+b.dataset.h];
        S.ui.cart = x.cart; S.ui.discountPct = x.discountPct || 0; S.ui.customer = x.customer;
        S.data.held = h.filter(y => y.id !== x.id); Store.save(); close(); render();
      });
    }
  });
}
function freeItemDialog() {
  modal({
    title: 'صنف حر (مش من المخزن)', width: 420,
    body: '<div class="field"><label>الاسم</label><input id="fn" placeholder="مثال: شاش طبي"></div>' +
      '<div class="grid2"><div class="field"><label>الكمية</label><input id="fq" class="num" value="1"></div>' +
      '<div class="field"><label>السعر</label><input id="fp" class="num" value="0"></div></div>',
    footer: '<button class="btn primary" data-ok>إضافة</button><button class="btn" data-close>إلغاء</button>',
    onMount(m, close) {
      setTimeout(() => $('#fn', m).focus(), 40);
      $('[data-ok]', m).onclick = () => {
        const n = $('#fn', m).value.trim(); if (!n) { toast('اكتب اسم الصنف', 'bad'); return; }
        S.ui.cart.push({ itemId: null, name: n, company: '—', batch: '—', expiry: '', qty: Math.max(1, num($('#fq', m).value)), price: num($('#fp', m).value), free: true });
        close(); render();
      };
    }
  });
}
function customerPick(kind) {
  const list = S.data.accounts.filter(a => a.type === 'customer');
  modal({
    title: kind === 'insurance' ? 'عميل تأمين' : 'عميل شركة', width: 480,
    body: (list.length ? list.map(a => '<div class="q" style="display:flex;justify-content:space-between;border:1px solid #e2d0a4;border-radius:5px;padding:6px 9px;margin-bottom:5px">' +
      '<span>' + esc(a.name) + ' <span class="mini num">' + esc(a.phone) + '</span></span><button class="btn sm" data-a="' + a.id + '">اختيار</button></div>').join('') : '<div class="empty">مفيش عملاء مسجلين</div>'),
    onMount(m, close) {
      $$('[data-a]', m).forEach(b => b.onclick = () => {
        const a = S.data.accounts.find(x => x.id === b.dataset.a);
        S.ui.customer = { id: a.id, name: a.name }; close(); render(); toast('العميل: ' + a.name, 'ok');
      });
    }
  });
}
function returnDialog() {
  const invs = S.data.invoices.filter(i => i.type === 'sale').slice(0, 12);
  modal({
    title: 'مرتجع بيع — اختار الفاتورة', width: 560,
    body: (invs.length ? invs.map(i => '<div class="q" style="display:flex;justify-content:space-between;border:1px solid #e2d0a4;border-radius:5px;padding:6px 9px;margin-bottom:5px">' +
      '<span>فاتورة <b class="num">' + i.no + '</b> — ' + esc(i.customerName) + ' — <span class="num">' + fmt(i.total) + '</span></span>' +
      '<button class="btn sm" data-r="' + i.id + '">مرتجع</button></div>').join('') : '<div class="empty">مفيش فواتير</div>'),
    onMount(m, close) {
      $$('[data-r]', m).forEach(b => b.onclick = () => { close(); doReturn(b.dataset.r); });
    }
  });
}
function doReturn(invId) {
  const src = S.data.invoices.find(i => i.id === invId);
  if (!src) return;
  const total = src.total;
  confirmBox('مرتجع كامل للفاتورة ' + src.no, 'هيترجع المبلغ <b class="num">' + fmt(total) + '</b> للأصناف للمخزن تاني، وتتسجل حركة مرتجع على الوردية.', () => {
    src.lines.forEach(l => {
      const b = S.data.batches.find(x => x.itemId === l.itemId && x.batch === l.batch);
      if (b) b.qty += l.qty;
    });
    const shift = DB.shift();
    const inv = { id: uid('inv'), no: S.data.meta.counter.invoice++, date: nowISO(), shiftId: shift ? shift.id : null, userId: S.session.userId, type: 'return', pay: 'cash', customerName: src.customerName, lines: src.lines, subtotal: total, discount: 0, total, paid: total, change: 0, ref: src.no };
    S.data.invoices.unshift(inv);
    if (shift) shift.returns = (shift.returns || 0) + total;
    Store.save(); render(); toast('تم تسجيل المرتجع', 'ok');
  }, 'تأكيد المرتجع');
}
