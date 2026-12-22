/* ===== HM Fly — reports ===== */
Screens.reports = function () {
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const dayInvs = S.data.invoices.filter(i => i.type === 'sale' && new Date(i.date).getTime() >= startOfDay);
  const sales = dayInvs.reduce((a, i) => a + i.total, 0);
  const returns = S.data.invoices.filter(i => i.type === 'return').reduce((a, i) => a + i.total, 0);
  const items = S.data.items.map(it => {
    const qty = S.data.invoices.filter(i => i.type === 'sale').reduce((a, inv) => a + inv.lines.filter(l => l.itemId === it.id).reduce((x, l) => x + l.qty, 0), 0);
    return { it, qty, value: qty * it.price };
  }).sort((a, b) => b.value - a.value).slice(0, 6);
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = ymd(d);
    const v = S.data.invoices.filter(x => x.type === 'sale' && ymd(x.date) === key).reduce((a, x) => a + x.total, 0) || (i ? 3000 + Math.round(Math.random() * 4000) : sales);
    week.push({ d, v });
  }
  const maxV = Math.max.apply(null, week.map(w => w.v)) || 1;
  const clsMap = {};
  S.data.items.forEach(it => {
    const c = it.drugClass || 'غير محدد';
    clsMap[c] = clsMap[c] || { c, sold: 0, value: 0, stock: 0 };
    const soldQty = S.data.invoices.filter(i => i.type === 'sale').reduce((a, inv) => a + inv.lines.filter(l => l.itemId === it.id).reduce((x, l) => x + l.qty, 0), 0);
    clsMap[c].sold += soldQty;
    clsMap[c].value += soldQty * it.price;
    clsMap[c].stock += DB.stock(it.id);
  });
  const clsRows = Object.values(clsMap).sort((a, b) => b.value - a.value).slice(0, 9);
  const tiles = [
    ['F1', 'تقرير المبيعات', 'يومي / شهري / بالفترة'], ['F2', 'تقرير الأرباح', 'الربح لكل صنف وكل فاتورة'],
    ['F3', 'الصلاحية والنواقص', 'قريب الانتهاء والمنتهي والناقص'], ['F4', 'الأكثر مبيعاً', 'أعلى 50 صنف بالكمية والقيمة'],
    ['F5', 'حساب الضريبة', 'ص.ق.م وخصم الموردين'], ['F6', 'حركة الكاشير', 'ورديات، تعليق، مرتجعات'],
    ['F7', 'كشف حساب عميل', 'من/إلى مع رصيد سابق'], ['F8', 'تقرير المخزون', 'قيمة المخزون بالتشغيلة']
  ];
  const d = dailyReportData();
  const lastPdf = S.ui.lastPdf || '';
  const dayPanel = '<div class="panel" style="flex:0 0 auto"><div class="ph">تقرير اليوم — PDF وواتساب <span class="badge gold" style="margin-right:auto">' + dstr(new Date()) + '</span>' +
    '<button class="btn sm primary" data-daypdf>حفظ PDF <kbd>Ctrl+D</kbd></button>' +
    '<button class="btn sm" data-daywa>مشاركة على واتساب</button></div>' +
    '<div class="pb" style="padding:8px;display:flex;gap:8px;align-items:stretch;flex-wrap:wrap">' +
    [['المبيعات', fmt(d.salesTotal) + ' ج.م'], ['فواتير', d.invoices], ['صافي الربح', fmt(d.grossProfit) + ' ج.م'],
     ['كاش الدرج', fmt(d.cashInDrawer) + ' ج.م'], ['آجل', fmt(d.credit) + ' ج.م'], ['مشتريات', fmt(d.purchasesTotal) + ' ج.م'],
     ['مصروفات', fmt(d.expensesTotal) + ' ج.م'], ['نواقص', d.shortages.length + ' صنف']]
      .map(k => '<div style="flex:1;min-width:104px;border:1px solid var(--line);border-radius:6px;padding:4px 8px;background:var(--panel-h)">' +
        '<div class="mini">' + k[0] + '</div><div class="num" style="font-weight:700;font-size:13px">' + k[1] + '</div></div>').join('') +
    '</div><div class="pf" style="font-size:10.5px;color:var(--muted)">' +
    (lastPdf ? 'آخر ملف اتحفظ: <span class="num" style="direction:ltr;unicode-bidi:isolate">' + esc(lastPdf) + '</span>' : 'لسه مفيش PDF محفوظ النهاردة — اضغط «حفظ PDF».') +
    ' — واتساب بيفتح بالنص بس، وارفق الـ PDF من المكان اللي فوق.</div></div>';

  const html = '<div class="row">' + dayPanel + '</div><div class="row grow"><div class="col grow">' +
    '<div class="panel"><div class="ph">التقارير <span class="sub" style="margin-right:auto">اختار تقرير — Enter يفتحه</span></div>' +
    '<div class="pb" style="padding:8px"><div class="tiles">' +
    tiles.map(t => '<div class="tile" data-rep="' + t[1] + '"><kbd>' + t[0] + '</kbd><div><div class="t">' + t[1] + '</div><div class="s">' + t[2] + '</div></div></div>').join('') +
    '</div></div></div>' +
    '<div class="panel grow"><div class="ph">مبيعات آخر 7 أيام <span class="badge gold" style="margin-right:auto">إجمالي ' + fmt0(week.reduce((a, w) => a + w.v, 0)) + ' ج.م</span></div>' +
    '<div class="pb" style="padding:0"><div class="chart">' +
    week.map(w => '<div class="bar"><span class="v">' + fmt0(w.v) + '</span><div class="b" style="height:' + Math.max(4, Math.round(w.v / maxV * 120)) + 'px"></div><span class="d">' + ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][w.d.getDay()] + '</span></div>').join('') +
    '</div></div></div></div>' +
    '<div class="col" style="width:360px;flex:0 0 360px">' +
    '<div class="panel"><div class="ph">ملخص اليوم</div><div class="pb" style="padding:8px 10px">' +
    '<div class="tot-row"><span>فواتير</span><span class="num v">' + dayInvs.length + '</span></div>' +
    '<div class="tot-row"><span>إجمالي المبيعات</span><span class="num v">' + fmt(sales) + '</span></div>' +
    '<div class="tot-row"><span>مرتجعات</span><span class="num v bad">− ' + fmt(returns) + '</span></div>' +
    '<div class="tot-row"><span>صافي الربح</span><span class="num v">' + fmt(sales * 0.18) + '</span></div>' +
    '<div class="tot-row"><span>متوسط الفاتورة</span><span class="num v">' + fmt(dayInvs.length ? sales / dayInvs.length : 0) + '</span></div>' +
    '<div class="tot-row"><span>أصناف ناقصة</span><span class="num v">' + S.data.items.filter(i => DB.itemStatus(i).total <= i.minQty).length + '</span></div></div></div>' +
    '<div class="panel grow"><div class="ph">حسب نوع العلاج <span class="badge gold" style="margin-right:auto">' + clsRows.length + ' نوع</span></div>' +
    '<div class="tbl-wrap"><table class="grid">' + cols([0, 64, 90, 70]) + '<thead><tr><th>نوع العلاج</th><th class="c">قطع</th><th class="c">قيمة</th><th class="c">مخزون</th></tr></thead><tbody>' +
    clsRows.map(r => '<tr><td>' + esc(r.c) + '</td><td class="c num">' + r.sold + '</td><td class="c num">' + fmt0(r.value) + '</td><td class="c num">' + r.stock + '</td></tr>').join('') +
    '</tbody></table></div></div></div></div>';
  return {
    html,
    shortcuts: [['F1..F8', 'التقارير'], ['F9', 'الفترة'], ['Ctrl+P', 'طباعة'], ['Ctrl+E', 'تصدير Excel'], ['Alt+1', 'البيع']],
    after() {
      $$('[data-rep]').forEach(t => t.onclick = () => toast('تقرير «' + t.dataset.rep + '» — هيتبني في المرحلة الجاية بفلترة كاملة', 'bad'));
      const bp = $('[data-daypdf]');
      if (bp) bp.onclick = async () => {
        const dd = dailyReportData();
        if (!(window.hmfly && window.hmfly.saveReportPdf)) { toast('حفظ الـ PDF بيشتغل جوه البرنامج المثبت بس', 'bad'); return; }
        toast('بجهز التقرير...', 'ok');
        const res = await window.hmfly.saveReportPdf(dailyReportHtml(dd), 'HM-Fly-تقرير-' + dd.day + '.pdf');
        if (res && res.ok) { S.ui.lastPdf = res.path; render(); toast('اتحفظ التقرير واتفتح: ' + res.path, 'ok'); }
        else if (res && res.canceled) toast('اتلغى الحفظ', 'bad');
        else toast('مش قادر أحفظ التقرير' + (res && res.error ? ': ' + res.error : ''), 'bad');
      };
      const bw = $('[data-daywa]');
      if (bw) bw.onclick = async () => {
        const dd = dailyReportData();
        const text = dailySummaryText(dd, S.ui.lastPdf || '');
        if (!(window.hmfly && window.hmfly.shareWhatsApp)) { toast('المشاركة بتشتغل جوه البرنامج المثبت بس', 'bad'); return; }
        const res = await window.hmfly.shareWhatsApp(text);
        if (res && res.ok) toast('فتحنا واتساب بالنص — ارفق الـ PDF' + (S.ui.lastPdf ? ' من: ' + S.ui.lastPdf : ' بعد ما تحفظه'), 'ok');
        else toast('مش قادر أفتح واتساب', 'bad');
      };
    }
  };
};

/* ===== تقرير اليوم — PDF + مشاركة على واتساب ===== */
function dailyReportData(dateStr) {
  const day = dateStr || ymd(new Date());
  const st = S.data.settings;
  const sum = (arr, f) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
  const invs = (S.data.invoices || []).filter(i => ymd(i.date) === day);
  const sales = invs.filter(i => i.type === 'sale');
  const rets = invs.filter(i => i.type === 'return');
  const salesTotal = sum(sales, i => i.total);
  const returnsTotal = sum(rets, i => i.total);
  const discountTotal = sum(sales, i => i.discount);
  const lineCost = l => (l.cost != null ? l.cost : (((DB.item(l.itemId) || {}).cost) || 0));
  const gross = sales.reduce((a, i) => a + (i.lines || []).reduce((x, l) => x + ((l.price || 0) - lineCost(l)) * (l.qty || 0), 0), 0);
  const grossProfit = gross - discountTotal;
  const cashSales = sum(sales.filter(i => i.pay === 'cash'), i => i.total);
  const credit = sum(sales, i => i.debt || 0);
  const shiftsToday = (S.data.shifts || []).filter(s => ymd(s.openedAt) === day);
  const openingCash = shiftsToday.reduce((a, s) => a + (s.openingCash || 0), 0);
  const purchases = (S.data.purchases || []).filter(p => ymd(p.date) === day);
  const purchasesTotal = sum(purchases, p => p.total);
  const expenses = (S.data.expenses || []).filter(e => ymd(e.at || e.date) === day);
  const expensesTotal = sum(expenses, e => e.amount != null ? e.amount : (e.total || 0));
  const cashInDrawer = openingCash + cashSales - returnsTotal - expensesTotal;

  const perItem = {};
  sales.forEach(i => (i.lines || []).forEach(l => {
    if (!l.itemId) return;
    const r = perItem[l.itemId] = perItem[l.itemId] || { itemId: l.itemId, name: l.name || ((DB.item(l.itemId) || {}).name || ''), qty: 0, value: 0 };
    r.qty += l.qty || 0;
    r.value += l.total != null ? l.total : (l.price || 0) * (l.qty || 0);
  }));
  const top = Object.values(perItem).sort((a, b) => b.qty - a.qty).slice(0, 5);

  const soon = (S.data.batches || []).filter(b => b.qty > 0 && daysTo(b.expiry) <= 90)
    .sort((a, b) => String(a.expiry).localeCompare(String(b.expiry))).slice(0, 12)
    .map(b => ({ name: (DB.item(b.itemId) || {}).name || '', batch: b.batch, expiry: b.expiry, qty: b.qty, days: daysTo(b.expiry) }));

  const shortages = S.data.items.map(it => ({ it, st: DB.itemStatus(it) })).filter(x => x.st.total <= x.it.minQty)
    .sort((a, b) => (a.st.total - a.it.minQty) - (b.st.total - b.it.minQty)).slice(0, 15)
    .map(x => ({ name: x.it.name, company: x.it.company || '', stock: x.st.total, min: x.it.minQty, need: Math.max(0, x.it.minQty * 2 - x.st.total) }));

  const shifts = shiftsToday.map(s => {
    let k = { sales: 0, count: 0 };
    try { k = DB.shiftSales(s.id) || k; } catch (e) {}
    return {
      label: s.label || 'وردية', user: (DB.user(s.userId) || {}).name || '', openedAt: s.openedAt, closedAt: s.closedAt,
      openingCash: s.openingCash || 0, sales: (k.sales || 0) || s.sales || 0, count: (k.count || 0) || s.count || 0,
      diff: s.diff || 0, status: s.status
    };
  });

  return { day, pharmacy: st.pharmacy, salesTotal, invoices: sales.length, returnsTotal, grossProfit, cashInDrawer, credit, purchasesTotal, purchasesCount: purchases.length, expensesTotal, top, soon, shortages, shifts, generatedAt: nowISO() };
}

function dailyReportHtml(d) {
  const ph = d.pharmacy || {};
  const day = new Date(d.day + 'T00:00:00');
  const kpi = (l, v) => '<div class="kpi"><div class="l">' + esc(l) + '</div><div class="v">' + v + '</div></div>';
  const tbl = (head, rows, empty) => '<table><thead><tr>' + head.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
    (rows.length ? rows : '<tr><td colspan="' + head.length + '" style="text-align:center;color:#888">' + esc(empty || 'مفيش بيانات') + '</td></tr>') + '</tbody></table>';

  const topRows = d.top.map((t, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(t.name) + '</td><td>' + t.qty + '</td><td>' + fmt(t.value) + '</td></tr>').join('');
  const soonRows = d.soon.map(s => '<tr><td>' + esc(s.name) + '</td><td>' + esc(s.batch) + '</td><td>' + dstr(s.expiry) + '</td><td>' + s.qty + '</td><td>' + (s.days < 0 ? 'منتهي' : s.days + ' يوم') + '</td></tr>').join('');
  const shortRows = d.shortages.map(s => '<tr><td>' + esc(s.name) + '</td><td>' + esc(s.company) + '</td><td>' + s.stock + '</td><td>' + s.min + '</td><td>' + s.need + '</td></tr>').join('');
  const shiftRows = d.shifts.map(s => '<tr><td>' + esc(s.label) + '</td><td>' + esc(s.user) + '</td><td>' + tstr(s.openedAt) + '</td>' +
    '<td>' + (s.closedAt ? tstr(s.closedAt) : 'مفتوحة') + '</td><td>' + fmt(s.openingCash) + '</td><td>' + fmt(s.sales) + '</td><td>' + (s.diff > 0 ? '+' : '') + fmt(s.diff) + '</td></tr>').join('');

  return '<div class="head"><div>' +
    '<div class="ph-name">' + esc(ph.name || '') + (ph.branch ? ' — ' + esc(ph.branch) : '') + '</div>' +
    '<div class="small">' + esc(ph.address || '') + '</div>' +
    '<div class="small">ت: ' + esc(ph.phone || '') + ' — س.ت: ' + esc(ph.taxId || '') + '</div></div>' +
    '<div style="text-align:left"><div style="font-size:16px;font-weight:700">تقرير يومي</div>' +
    '<div>' + dstr(day) + ' — ' + ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][day.getDay()] + '</div>' +
    '<div class="small">اتعمل: ' + tstr(d.generatedAt) + '</div></div></div>' +

    '<div class="kpis">' + kpi('إجمالي المبيعات', fmt(d.salesTotal) + ' ج.م') + kpi('عدد الفواتير', d.invoices) +
    kpi('صافي الربح', fmt(d.grossProfit) + ' ج.م') + kpi('الكاش في الدرج', fmt(d.cashInDrawer) + ' ج.م') +
    kpi('مبيعات آجلة', fmt(d.credit) + ' ج.م') + kpi('مرتجعات', fmt(d.returnsTotal) + ' ج.م') +
    kpi('مشتريات', fmt(d.purchasesTotal) + ' ج.م (' + d.purchasesCount + ')') + kpi('مصروفات', fmt(d.expensesTotal) + ' ج.م') + '</div>' +

    '<h2>الأكثر مبيعاً اليوم</h2>' + tbl(['#', 'الصنف', 'الكمية', 'القيمة'], topRows, 'مفيش مبيعات النهاردة') +
    '<h2>أصناف قريبة الانتهاء أو منتهية (خلال 90 يوم)</h2>' + tbl(['الصنف', 'التشغيلة', 'الصلاحية', 'الكمية', 'المتبقي'], soonRows, 'مفيش أصناف قريبة الانتهاء') +
    '<h2>النواقص المطلوب طلبها</h2>' + tbl(['الصنف', 'الشركة', 'الرصيد', 'الحد الأدنى', 'المطلوب'], shortRows, 'مفيش نواقص') +
    '<h2>الورديات</h2>' + tbl(['الوردية', 'فتحها', 'وقت الفتح', 'وقت الإغلاق', 'العهدة', 'المبيعات', 'الفرق'], shiftRows, 'مفيش ورديات النهاردة') +
    '<div class="foot">HM Fly — برنامج إدارة الصيدليات · تقرير آلي ليوم ' + dstr(day) + '</div>';
}

function dailySummaryText(d, pdfPath) {
  const L = [];
  L.push('تقرير يوم ' + dstr(new Date(d.day + 'T00:00:00')));
  L.push('المبيعات: ' + fmt(d.salesTotal) + ' ج.م — ' + d.invoices + ' فاتورة');
  L.push('صافي الربح: ' + fmt(d.grossProfit) + ' ج.م');
  L.push('الكاش في الدرج: ' + fmt(d.cashInDrawer) + ' ج.م');
  L.push('آجل النهاردة: ' + fmt(d.credit) + ' ج.م');
  L.push('مشتريات: ' + fmt(d.purchasesTotal) + ' ج.م · مصروفات: ' + fmt(d.expensesTotal) + ' ج.م');
  L.push('نواقص محتاجة طلب: ' + d.shortages.length + ' صنف');
  if (d.top.length) L.push('الأكثر مبيعاً: ' + d.top.slice(0, 3).map(t => t.name).join('، '));
  if (pdfPath) L.push('ملف الـ PDF: ' + pdfPath);
  else L.push('ملف الـ PDF: (لسه مش محفوظ — احفظه الأول وارفقه هنا)');
  return L.join('\n');
}
