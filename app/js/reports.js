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
  const html = '<div class="row grow"><div class="col grow">' +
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
    }
  };
};
