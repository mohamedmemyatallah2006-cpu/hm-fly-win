/* ===== HM Fly — stock, shortages, purchase order ===== */
function batchRows(filter) {
  const q = (filter || '').toLowerCase();
  return S.data.batches.map(b => {
    const it = DB.item(b.itemId);
    return { b, it, d: daysTo(b.expiry) };
  }).filter(x => x.it && (!q || x.it.name.toLowerCase().includes(q) || String(x.b.batch).toLowerCase().includes(q) || String(x.it.barcode).includes(q)))
    .sort((a, b) => a.b.expiry.localeCompare(b.b.expiry));
}

Screens.stock = function () {
  const st = S.data.settings;
  const all = batchRows(S.ui.stockQuery);
  const expSoon = S.data.batches.filter(b => b.qty > 0 && daysTo(b.expiry) <= 90 && daysTo(b.expiry) >= 0).length;
  const expired = S.data.batches.filter(b => b.qty > 0 && daysTo(b.expiry) < 0).length;
  const low = S.data.items.filter(i => DB.itemStatus(i).total <= i.minQty).length;
  const value = S.data.batches.reduce((a, b) => a + b.qty * ((DB.item(b.itemId) || {}).cost || 0), 0);
  const soonList = S.data.batches.filter(b => b.qty > 0 && daysTo(b.expiry) <= 120).sort((a, b) => a.expiry.localeCompare(b.expiry)).slice(0, 5);

  const rows = all.map(x => {
    const cls = x.d < 0 ? 'red' : x.d <= 90 ? 'gold' : 'green';
    return '<tr><td><b>' + esc(x.it.name) + '</b><div class="mini">' + esc(x.it.nameEn) + '</div></td>' +
      '<td class="mini">' + esc(x.it.company) + '</td><td class="num">' + esc(x.b.batch) + '</td>' +
      '<td class="num">' + dstr(x.b.expiry) + '</td><td class="num">' + x.b.qty + '</td>' +
      '<td class="num">' + fmt(x.b.price || x.it.price) + '</td>' +
      '<td class="c"><span class="badge ' + cls + '">' + (x.d < 0 ? 'منتهي' : x.d <= 90 ? 'قريب الانتهاء' : 'سليم') + '</span></td>' +
      '<td class="c"><button class="btn sm" data-editb="' + x.b.id + '">تعديل</button></td></tr>';
  }).join('');

  const html = '<div class="kpis">' +
    '<div class="kpi"><span class="lbl">تشغيلات في المخزن</span><span class="val">' + fmt0(S.data.batches.length) + '</span></div>' +
    '<div class="kpi"><span class="lbl">قريب الانتهاء (90 يوم)</span><span class="val gold">' + expSoon + '</span></div>' +
    '<div class="kpi"><span class="lbl">منتهي الصلاحية</span><span class="val bad">' + expired + '</span></div>' +
    '<div class="kpi"><span class="lbl">تحت الحد الأدنى</span><span class="val info">' + low + '</span></div>' +
    '<div class="kpi"><span class="lbl">قيمة المخزون (بسعر الشراء)</span><span class="val">' + fmt0(value) + '</span></div></div>' +
    '<div class="row grow"><div class="col grow"><div class="panel"><div class="ph">المخزون بالتشغيلة والصلاحية <span class="sub" style="margin-right:auto">مرتب بالأقرب انتهاءً</span></div>' +
    '<div class="pb" style="padding-bottom:4px"><div style="display:flex;gap:6px;align-items:flex-end">' +
    '<div class="field" style="flex:1"><label>بحث</label><input id="sq" placeholder="اسم الصنف أو رقم التشغيلة..." value="' + esc(S.ui.stockQuery || '') + '"></div>' +
    '<div class="field" style="width:130px"><label>العرض</label><select id="sview"><option>كل التشغيلات</option><option>قريب الانتهاء</option><option>منتهي</option></select></div>' +
    '<div class="field" style="width:120px"><label>الصلاحية</label><select id="sexp"><option>الكل</option><option>90 يوم</option><option>منتهي</option></select></div>' +
    '<button class="btn primary" data-addb>إضافة تشغيلة <kbd>F5</kbd></button></div></div>' +
    '<div class="tbl-wrap"><table class="grid">' + cols([0,102,74,80,64,69,100,70]) + '><thead><tr><th>الصنف</th><th>الشركة</th><th>التشغيلة</th><th>الصلاحية</th><th>المتبقي</th><th>سعر البيع</th><th class="c">الحالة</th><th class="c">—</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="8"><div class="empty">مفيش تشغيلات مطابقة</div></td></tr>') + '</tbody></table></div>' +
    '<div class="pf"><span class="mini">تشغيلات منتهية موقوفة من البيع تلقائياً</span><span class="mini" style="margin-right:auto">F7 تعديل الكمية · Ctrl+P طباعة تقرير الصلاحية</span></div></div></div>' +
    '<div class="col" style="width:330px;flex:0 0 330px"><div class="panel"><div class="ph">تنبيهات الصلاحية <span class="sub" style="margin-right:auto">آخر 90 يوم</span></div>' +
    '<div class="pb" style="padding:6px 8px"><div class="quick">' +
    soonList.map(x => { const it = DB.item(x.itemId); const d = daysTo(x.expiry);
      return '<div class="q"><span>' + esc(it.name) + ' — ' + esc(x.batch) + '</span><b class="' + (d < 0 ? 'bad' : '') + '">' + (d < 0 ? 'منتهي' : d + ' يوم') + '</b></div>'; }).join('') +
    '</div></div></div>' +
    '<div class="panel"><div class="ph">إجراءات سريعة</div><div class="pb" style="padding:8px;display:flex;flex-direction:column;gap:6px">' +
    '<button class="btn" data-rtn>مرتجع صلاحية للمورد <kbd>Ctrl+R</kbd></button>' +
    '<button class="btn" data-disc>تخفيض سعر القريب من الانتهاء <kbd>F6</kbd></button>' +
    '<button class="btn" data-exp>إعدام تشغيلة منتهية <kbd>Ctrl+E</kbd></button>' +
    '<button class="btn primary" data-rep>طباعة تقرير الصلاحية <kbd>Ctrl+P</kbd></button>' +
    '<div class="mini" style="margin-top:4px">الأصناف منتهية الصلاحية مش بتظهر في شاشة البيع، وبتظهر بعلامة صفراء على الكاشير لو قربت تخلص.</div></div></div></div></div>';

  return {
    html, focus: '#sq',
    shortcuts: [['F2', 'بحث'], ['F5', 'تشغيلة'], ['F7', 'تعديل'], ['Ctrl+P', 'طباعة'], ['Ctrl+R', 'مرتجع مورد'], ['Alt+1', 'البيع'], ['Alt+4', 'النواقص']],
    after() {
      const sq = $('#sq');
      sq.oninput = () => { S.ui.stockQuery = sq.value; const v = sq.value; render(); const el = $('#sq'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } };
      $('[data-addb]').onclick = () => batchDialog();
      $$('[data-editb]').forEach(b => b.onclick = () => batchDialog(S.data.batches.find(x => x.id === b.dataset.editb)));
      $('[data-rep]').onclick = () => printHtml('<h3>تقرير الصلاحية</h3>' + soonList.map(x => { const it = DB.item(x.itemId); return '<div>' + esc(it.name) + ' — ' + esc(x.batch) + ' — ' + dstr(x.expiry) + ' — ' + x.qty + '</div>'; }).join(''));
      $('[data-disc]').onclick = () => toast('اختار تشغيلة من الجدول الأول (تعديل) وعدّل سعرها', 'bad');
      $('[data-rtn]').onclick = () => toast('مرتجع المورد بيتسجل من شاشة المشتريات — قريب', 'bad');
      $('[data-exp]').onclick = () => toast('اختار تشغيلة منتهية وعدّل كميتها لصفر', 'bad');
    }
  };
};

function batchDialog(b) {
  const items = S.data.items;
  const edit = !!b;
  modal({
    title: edit ? 'تعديل تشغيلة' : 'إضافة تشغيلة للمخزون', width: 480,
    body: '<div class="field"><label>الصنف</label><select id="bi">' + items.map(i => '<option value="' + i.id + '"' + (edit && b.itemId === i.id ? ' selected' : '') + '>' + esc(i.name) + '</option>').join('') + '</select></div>' +
      '<div class="grid2"><div class="field"><label>رقم التشغيلة</label><input id="bb" value="' + (edit ? esc(b.batch) : '') + '"></div>' +
      '<div class="field"><label>الصلاحية</label><input id="be" type="date" value="' + (edit ? b.expiry : ymd(new Date(Date.now() + 365 * 86400000))) + '"></div>' +
      '<div class="field"><label>الكمية</label><input id="bq" class="num" value="' + (edit ? b.qty : 0) + '"></div>' +
      '<div class="field"><label>سعر البيع</label><input id="bp" class="num" value="' + (edit ? b.price : 0) + '"></div></div>',
    footer: '<button class="btn primary" data-ok>' + (edit ? 'حفظ' : 'إضافة') + '</button><button class="btn" data-close>إلغاء</button>',
    onMount(m, close) {
      $('[data-ok]', m).onclick = () => {
        const itemId = $('#bi', m).value, batch = $('#bb', m).value.trim(), expiry = $('#be', m).value, qty = num($('#bq', m).value), price = num($('#bp', m).value);
        if (!batch) { toast('رقم التشغيلة مطلوب', 'bad'); return; }
        if (!expiry) { toast('تاريخ الصلاحية مطلوب', 'bad'); return; }
        if (edit) Object.assign(b, { itemId, batch, expiry, qty, price });
        else S.data.batches.push({ id: uid('bt'), itemId, batch, expiry, qty, price });
        Store.save(); close(); render(); toast(edit ? 'تم تعديل التشغيلة' : 'تمت إضافة التشغيلة', 'ok');
      };
    }
  });
}

Screens.shortages = function () {
  const rows = S.data.items.map(it => ({ it, st: DB.itemStatus(it) })).filter(x => x.st.total <= x.it.minQty)
    .sort((a, b) => (a.st.total - a.it.minQty) - (b.st.total - b.it.minQty));
  const body = rows.map(x => '<tr><td class="num mini">' + esc(x.it.code) + '</td><td><b>' + esc(x.it.name) + '</b></td>' +
    '<td class="mini">' + esc(x.it.company) + '</td><td class="num">' + x.st.total + '</td><td class="num">' + x.it.minQty + '</td>' +
    '<td class="num">' + Math.max(0, x.it.minQty * 2 - x.st.total) + '</td><td class="num">' + fmt(x.it.cost) + '</td>' +
    '<td class="c"><span class="badge ' + (x.st.total === 0 ? 'red' : 'gold') + '">' + (x.st.total === 0 ? 'خلص' : 'ناقص') + '</span></td></tr>').join('');
  const html = '<div class="panel grow"><div class="ph">النواقص — أصناف وصلت للحد الأدنى أو خلصت <span class="badge red" style="margin-right:auto">' + rows.length + ' صنف</span>' +
    '<button class="btn sm primary" data-order style="margin-right:8px">طلبية شراء <kbd>F9</kbd></button></div>' +
    '<div class="tbl-wrap"><table class="grid">' + cols([70,0,102,64,70,64,80,80]) + '><thead><tr><th>الكود</th><th>الصنف</th><th>الشركة</th><th>الرصيد</th><th>الحد الأدنى</th><th>المطلوب</th><th>سعر الشراء</th><th class="c">الحالة</th></tr></thead><tbody>' +
    (body || '<tr><td colspan="8"><div class="empty">مفيش نواقص — كل الأصناف فوق الحد الأدنى</div></td></tr>') + '</tbody></table></div>' +
    '<div class="pf"><span class="mini">الكمية المطلوبة = ضعف الحد الأدنى ناقص الرصيد</span><span class="mini" style="margin-right:auto">Alt+4 نواقص · F9 طلبية</span></div></div>';
  return {
    html,
    shortcuts: [['F9', 'طلبية شراء'], ['F5', 'صنف'], ['Alt+1', 'البيع'], ['Alt+3', 'المخزون']],
    after() { $('[data-order]').onclick = () => { S.ui.screen = 'po'; render(); }; }
  };
};

Screens.po = function () {
  const lines = S.ui.po || (S.ui.po = S.data.items.filter(i => DB.itemStatus(i).total <= i.minQty)
    .map(i => ({ itemId: i.id, qty: Math.max(1, i.minQty * 2 - DB.itemStatus(i).total) })));
  const totalQty = lines.reduce((a, l) => a + l.qty, 0);
  const total = lines.reduce((a, l) => a + l.qty * ((DB.item(l.itemId) || {}).cost || 0), 0);
  const sup = S.data.suppliers[0];
  const rows = lines.map((l, i) => {
    const it = DB.item(l.itemId) || {};
    return '<tr><td class="num mini">' + esc(it.code) + '</td><td><b>' + esc(it.name) + '</b></td><td class="mini">' + esc(it.company) + '</td>' +
      '<td class="num">' + DB.stock(l.itemId) + '</td><td class="num">' + it.minQty + '</td>' +
      '<td class="c"><input class="num" data-pq="' + i + '" value="' + l.qty + '" style="width:60px;height:24px;text-align:center"></td>' +
      '<td class="num">' + fmt(it.cost) + '</td><td class="num money">' + fmt(l.qty * (it.cost || 0)) + '</td>' +
      '<td class="c"><button class="del" data-pd="' + i + '">✕</button></td></tr>';
  }).join('');
  const html = '<div class="row grow"><div class="col" style="width:330px;flex:0 0 330px">' +
    '<div class="panel"><div class="ph">إضافة صنف للطلبية</div><div class="pb" style="padding:8px;display:flex;flex-direction:column;gap:6px">' +
    '<div class="field"><label>بحث بالباركود أو الاسم</label><input id="psearch" placeholder="اكتب ثم Enter..."></div>' +
    '<div class="grid2"><button class="btn" data-fetch>جلب النواقص <kbd>F9</kbd></button><button class="btn" data-last>آخر طلبية <kbd>F8</kbd></button></div>' +
    '<button class="btn" data-newi>صنف جديد <kbd>F5</kbd></button>' +
    '<div class="field"><label>ملاحظات للمورد</label><textarea id="pnote" rows="3">' + esc(S.ui.poNote || '') + '</textarea></div></div></div>' +
    '<div class="panel"><div class="ph">بيانات الطلبية</div><div class="pb" style="padding:8px;font-size:12px">' +
    '<div class="tot-row"><span>رقم الطلبية</span><b class="num">' + S.data.meta.counter.purchase + '</b></div>' +
    '<div class="tot-row"><span>التاريخ</span><span class="num">' + dstr(new Date()) + ' ' + tstr(new Date()) + '</span></div>' +
    '<div class="tot-row"><span>الموظف</span><span>' + esc(DB.user(S.session.userId)?.name || '') + '</span></div>' +
    '<div class="field" style="margin-top:6px"><label>المورد</label><select id="psup">' + S.data.suppliers.map(s => '<option value="' + s.id + '">' + esc(s.name) + '</option>').join('') + '</select></div>' +
    '<div class="mini" style="margin-top:4px">السداد: ' + (sup ? sup.term : 30) + ' يوم — ' + esc(sup ? sup.phone : '') + '</div></div></div></div>' +
    '<div class="col grow"><div class="panel grow"><div class="ph">أصناف الطلبية <span class="badge" style="margin-right:auto">' + lines.length + ' صنف</span>' +
    '<span class="sub">الكمية المطلوبة تتكتب على طول في الخانة — Enter ينزل للسطر اللي بعده</span></div>' +
    '<div class="tbl-wrap"><table class="grid">' + cols([70,0,102,64,70,70,80,80,55]) + '<thead><tr><th>الكود</th><th>الصنف</th><th>الشركة</th><th>الرصيد</th><th>الحد الأدنى</th><th class="c">المطلوب</th><th>سعر الشراء</th><th>الإجمالي</th><th class="c">—</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="9"><div class="empty">مفيش أصناف — دوّر وضيف</div></td></tr>') + '</tbody></table></div>' +
    '<div class="pf"><div style="display:flex;gap:8px;align-items:center;width:100%">' +
    '<button class="btn" data-cancel>إلغاء <kbd>Esc</kbd></button><button class="btn" data-printp>طباعة <kbd>Ctrl+P</kbd></button>' +
    '<button class="btn gold" data-topurchase>فاتورة الشراء <kbd>F4</kbd></button>' +
    '<button class="btn primary" data-savepo>حفظ الطلبية <kbd>Ctrl+S</kbd></button>' +
    '<div style="margin-right:auto;display:flex;gap:16px;align-items:center;font-size:12px">' +
    '<span>أصناف <b class="num">' + lines.length + '</b></span><span>قطعة <b class="num">' + totalQty + '</b></span>' +
    '<span>الإجمالي <b class="num">' + fmt(total) + '</b></span>' +
    '<span style="background:linear-gradient(180deg,#7a2039,#5f1529);color:#fbeecb;border-radius:5px;padding:5px 12px">الصافي للمورد <b class="num" style="font-size:15px">' + fmt(total) + '</b></span></div></div></div></div></div></div>';
  return {
    html, focus: '#psearch',
    shortcuts: [['F2', 'بحث'], ['F3', 'المورد'], ['F5', 'صنف'], ['F6', 'خصم'], ['F8', 'آخر طلبية'], ['F9', 'جلب النواقص'], ['Ctrl+S', 'حفظ'], ['Ctrl+P', 'طباعة'], ['Alt+4', 'النواقص']],
    after() {
      const ps = $('#psearch');
      ps.onkeydown = e => {
        if (e.key !== 'Enter') return;
        const it = DB.findCode(ps.value);
        if (!it) { toast('مفيش صنف بالاسم ده', 'bad'); return; }
        if (!lines.find(l => l.itemId === it.id)) lines.push({ itemId: it.id, qty: Math.max(1, it.minQty) });
        ps.value = ''; render(); toast('اتضاف: ' + it.name, 'ok');
      };
      $$('[data-pq]').forEach(inp => inp.onchange = () => { lines[+inp.dataset.pq].qty = Math.max(0, num(inp.value)); render(); });
      $$('[data-pd]').forEach(b => b.onclick = () => { lines.splice(+b.dataset.pd, 1); render(); });
      $('[data-fetch]').onclick = () => { S.ui.po = null; render(); };
      $('[data-savepo]').onclick = savePO;
      $('[data-cancel]').onclick = () => { S.ui.po = null; S.ui.screen = 'shortages'; render(); };
      $('[data-printp]').onclick = () => printHtml('<h3>طلبية شراء رقم ' + S.data.meta.counter.purchase + '</h3>' + lines.map(l => { const it = DB.item(l.itemId); return '<div>' + esc(it.name) + ' — ' + l.qty + ' × ' + fmt(it.cost) + '</div>'; }).join(''));
      $('[data-topurchase]').onclick = () => { S.ui.screen = 'purchases'; render(); };
      $('[data-last]').onclick = () => toast('مفيش طلبية سابقة محفوظة', 'bad');
      $('[data-newi]').onclick = () => { S.ui.screen = 'items'; render(); };
    }
  };
};

function savePO() {
  const lines = S.ui.po || [];
  if (!lines.length) { toast('الطلبية فاضية — ضيف أصناف الأول', 'bad'); return; }
  const supId = $('#psup') ? $('#psup').value : (S.data.suppliers[0] || {}).id;
  const po = {
    id: uid('po'), no: S.data.meta.counter.purchase++, date: nowISO(), supplierId: supId, userId: S.session.userId,
    lines: lines.map(l => { const it = DB.item(l.itemId); return { itemId: l.itemId, name: it.name, qty: l.qty, cost: it.cost, total: l.qty * it.cost }; }),
    total: lines.reduce((a, l) => a + l.qty * ((DB.item(l.itemId) || {}).cost || 0), 0),
    note: $('#pnote') ? $('#pnote').value : '', status: 'ordered'
  };
  S.data.purchases = S.data.purchases || [];
  S.data.purchases.unshift(po);
  Store.save(); S.ui.po = null; render(); toast('تم حفظ الطلبية رقم ' + po.no, 'ok');
}
