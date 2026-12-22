/* ===== HM Fly — الطلبيات: فاتورة الشراء من المورد ===== */
Screens.orders = function () {
  if (!S.ui.ord) S.ui.ord = { supplierId: (S.data.suppliers[0] || {}).id, no: S.data.meta.counter.purchase, date: ymd(new Date()), lines: [], extra: 0, discPct: 0, note: '' };
  const o = S.ui.ord;
  const sup = S.data.suppliers.find(s => s.id === o.supplierId) || {};
  const q = (S.ui.ordQuery || '').toLowerCase();
  const catIds = sup.items || [];
  const supItems = S.data.items.filter(it => (!catIds.length || catIds.indexOf(it.id) >= 0) &&
    (!q || it.name.toLowerCase().includes(q) || String(it.barcode).includes(q) || String(it.code).includes(q)));
  const lineNet = l => {
    const base = l.qty * l.cost;
    const afterD = base * (1 - (l.d1 || 0) / 100) * (1 - (l.d2 || 0) / 100);
    return afterD + afterD * (l.tax || 0) / 100;
  };
  const total = o.lines.reduce((a, l) => a + lineNet(l), 0);
  const baseTotal = o.lines.reduce((a, l) => a + l.qty * l.cost, 0);
  const taxTotal = o.lines.reduce((a, l) => a + (l.qty * l.cost) * (1 - (l.d1 || 0) / 100) * (1 - (l.d2 || 0) / 100) * (l.tax || 0) / 100, 0);
  const invDisc = Math.round(total * (o.discPct || 0)) / 100;
  const net = Math.max(0, total + (o.extra || 0) - invDisc);
  const qtyAll = o.lines.reduce((a, l) => a + l.qty, 0);

  const rows = o.lines.map((l, i) => {
    const it = DB.item(l.itemId) || {};
    return '<tr data-oline="' + i + '">' +
      '<td class="num">' + esc(it.code || '') + '</td>' +
      '<td><b>' + esc(l.name) + '</b><div class="mini">' + esc(it.nameEn || '') + '</div></td>' +
      '<td class="c"><input class="num" data-oq="' + i + '" value="' + l.qty + '" style="width:54px;height:24px;text-align:center"></td>' +
      '<td class="c"><button class="del" data-odel="' + i + '">✕</button></td>' +
      '<td class="num" style="text-align:right">' + fmt(l.salePrice) + '</td>' +
      '<td class="c"><input class="num" data-otax="' + i + '" value="' + (l.tax || 0) + '" style="width:46px;height:24px;text-align:center"></td>' +
      '<td class="c"><input class="num" data-od1="' + i + '" value="' + (l.d1 || 0) + '" style="width:46px;height:24px;text-align:center"></td>' +
      '<td class="c"><input class="num" data-od2="' + i + '" value="' + (l.d2 || 0) + '" style="width:46px;height:24px;text-align:center"></td>' +
      '<td class="c"><input class="num" data-ocost="' + i + '" value="' + l.cost + '" style="width:64px;height:24px;text-align:center"></td>' +
      '<td class="c"><input type="date" data-oexp="' + i + '" value="' + (l.expiry || ymd(new Date(Date.now() + 365 * 86400000))) + '" style="width:118px;height:24px"></td>' +
      '<td class="c"><input class="num" data-obonus="' + i + '" value="' + (l.bonus || 0) + '" style="width:46px;height:24px;text-align:center"></td>' +
      '<td class="num money" style="text-align:right">' + fmt(lineNet(l)) + '</td></tr>';
  }).join('');

  const html = '<div class="row grow">' +
    '<div class="col" style="width:300px;flex:0 0 300px">' +
    '<div class="panel grow"><div class="ph">أصناف المورد <span class="badge" style="margin-right:auto">' + supItems.length + '</span></div>' +
    '<div class="pb" style="padding:6px;display:flex;flex-direction:column;gap:6px">' +
    '<input id="osearch" placeholder="امسح الباركود أو اكتب الاسم ثم Enter..." autocomplete="off">' +
    '<div class="grid2"><button class="btn sm" data-ofetch>جلب النواقص <kbd>F9</kbd></button><button class="btn sm" data-olast>آخر طلبية <kbd>F8</kbd></button></div>' +
    '<div class="tbl-wrap" style="max-height:none;flex:1"><table class="grid">' + cols([0, 56, 50]) +
    '<thead><tr><th>الصنف</th><th class="c">الرصيد</th><th class="c">أضف</th></tr></thead><tbody>' +
    (supItems.length ? supItems.map(it => '<tr><td>' + esc(it.name) + '<div class="mini">' + esc(it.company) + '</div></td><td class="c num">' + DB.stock(it.id) + '</td>' +
      '<td class="c"><button class="btn sm" data-oitem="' + it.id + '">+</button></td></tr>').join('') : '<tr><td colspan="3"><div class="empty">مفيش أصناف مربوطة بالمورد ده — أي صنف بتضيفه للطلبية بيرتبط بيه تلقائياً</div></td></tr>') +
    '</tbody></table></div></div></div>' +
    '<div class="panel"><div class="ph">بيانات الفاتورة</div><div class="pb" style="padding:8px;font-size:12px">' +
    '<div class="field"><label>المورد</label><select id="osup">' + S.data.suppliers.map(s => '<option value="' + s.id + '"' + (s.id === o.supplierId ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></div>' +
    '<div class="grid2" style="margin-top:6px"><div class="field"><label>رقم الفاتورة</label><input id="ono" class="num" value="' + o.no + '"></div>' +
    '<div class="field"><label>تاريخ الفاتورة</label><input id="odate" type="date" value="' + o.date + '"></div></div>' +
    '<div class="tot-row"><span>الهاتف</span><span class="num mini">' + esc(sup.phone || '—') + '</span></div>' +
    '<div class="tot-row"><span>السداد</span><span class="mini">' + (sup.term || 30) + ' يوم</span></div>' +
    '<div class="field" style="margin-top:6px"><label>ملاحظات</label><textarea id="onote" rows="2">' + esc(o.note || '') + '</textarea></div></div></div></div>' +
    '<div class="col grow"><div class="panel grow"><div class="ph">أصناف الفاتورة <span class="badge" style="margin-right:auto">' + o.lines.length + ' صنف</span>' +
    '<span class="sub">الخصم بالنسبة المئوية — كل صنف له خصمه الأساسي والإضافي</span></div>' +
    '<div class="tbl-wrap"><table class="grid">' + cols([64, 0, 60, 44, 66, 52, 56, 56, 70, 124, 52, 84]) +
    '<thead><tr><th>كود الصنف</th><th>اسم الصنف</th><th class="c">الكمية</th><th class="c">إجراء</th><th class="c">سعر البيع</th>' +
    '<th class="c">ضريبة %</th><th class="c">خصم أساسي %</th><th class="c">خصم إضافي %</th><th class="c">التكلفة</th>' +
    '<th class="c">تاريخ الصلاحية</th><th class="c">بونص</th><th class="c">إجمالي التكلفة</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="12"><div class="empty">مفيش أصناف — دوّر في المربع الشمال وضيف، أو «جلب نواقص المورد»</div></td></tr>') +
    '</tbody></table></div>' +
    '<div class="pf" style="flex-direction:column;align-items:stretch;gap:6px">' +
    '<div class="grid4" style="gap:6px">' +
    '<div class="field"><label>المجموع الأساسي</label><input class="num" value="' + fmt(baseTotal) + '" disabled></div>' +
    '<div class="field"><label>الضريبة</label><input class="num" value="' + fmt(taxTotal) + '" disabled></div>' +
    '<div class="field"><label>تكاليف إضافية</label><input id="oextra" class="num" value="' + (o.extra || 0) + '"></div>' +
    '<div class="field"><label>خصم على الفاتورة %</label><input id="odisc" class="num" value="' + (o.discPct || 0) + '"></div></div>' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
    '<button class="btn" data-ocancel>إلغاء <kbd>Esc</kbd></button>' +
    '<button class="btn" data-oprint>طباعة A4 <kbd>Ctrl+P</kbd></button>' +
    '<button class="btn" data-oreturn>مرتجع للمورد <kbd>Ctrl+R</kbd></button>' +
    '<button class="btn gold" data-osave>حفظ الطلبية <kbd>Ctrl+S</kbd></button>' +
    '<button class="btn primary" data-orecv>حفظ واستلام للمخزون</button>' +
    '<div style="margin-right:auto;display:flex;gap:14px;align-items:center;font-size:12px">' +
    '<span>أصناف <b class="num">' + o.lines.length + '</b></span><span>قطع <b class="num">' + qtyAll + '</b></span>' +
    '<span>خصم الفاتورة <b class="num">' + fmt(invDisc) + '</b></span>' +
    '<span style="background:linear-gradient(180deg,#7a2039,#5f1529);color:#fbeecb;border-radius:5px;padding:6px 14px">المجموع الكلي <b class="num" style="font-size:16px">' + fmt(net) + '</b></span></div></div></div></div></div></div>';

  return {
    html, focus: '#osearch',
    shortcuts: [['F2', 'بحث'], ['F9', 'نواقص المورد'], ['F8', 'آخر طلبية'], ['Ctrl+S', 'حفظ'], ['Ctrl+P', 'طباعة'], ['Alt+8', 'الطلبيات']],
    after() {
      const add = (it) => {
        if (!it) return;
        const ex = o.lines.find(l => l.itemId === it.id);
        if (ex) ex.qty += 1;
        else o.lines.push({ itemId: it.id, name: it.name, qty: 1, salePrice: it.price, tax: 0, d1: 0, d2: 0, cost: it.cost, expiry: ymd(new Date(Date.now() + 365 * 86400000)), bonus: 0 });
        render();
      };
      const os = $('#osearch');
      os.oninput = () => { S.ui.ordQuery = os.value; const v = os.value; render(); const el = $('#osearch'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } };
      os.onkeydown = e => { if (e.key !== 'Enter') return; const it = DB.findCode(os.value); if (!it) { toast('مفيش صنف بالاسم ده', 'bad'); return; } add(it); };
      $$('[data-oitem]').forEach(b => b.onclick = () => add(DB.item(b.dataset.oitem)));
      $$('[data-oq]').forEach(i2 => i2.onchange = () => { o.lines[+i2.dataset.oq].qty = Math.max(1, num(i2.value)); render(); });
      $$('[data-ocost]').forEach(i2 => i2.onchange = () => { o.lines[+i2.dataset.ocost].cost = num(i2.value); render(); });
      $$('[data-otax]').forEach(i2 => i2.onchange = () => { o.lines[+i2.dataset.otax].tax = Math.max(0, Math.min(100, num(i2.value))); render(); });
      $$('[data-od1]').forEach(i2 => i2.onchange = () => { o.lines[+i2.dataset.od1].d1 = Math.max(0, Math.min(100, num(i2.value))); render(); });
      $$('[data-od2]').forEach(i2 => i2.onchange = () => { o.lines[+i2.dataset.od2].d2 = Math.max(0, Math.min(100, num(i2.value))); render(); });
      $$('[data-oexp]').forEach(i2 => i2.onchange = () => { o.lines[+i2.dataset.oexp].expiry = i2.value; render(); });
      $$('[data-obonus]').forEach(i2 => i2.onchange = () => { o.lines[+i2.dataset.obonus].bonus = Math.max(0, num(i2.value)); render(); });
      $$('[data-odel]').forEach(b => b.onclick = () => { o.lines.splice(+b.dataset.odel, 1); render(); });
      $('#oextra').onchange = e => { o.extra = num(e.target.value); render(); };
      $('#odisc').onchange = e => { o.discPct = Math.max(0, Math.min(100, num(e.target.value))); render(); };
      $('#osup').onchange = e => { o.supplierId = e.target.value; render(); };
      $('#ono').onchange = e => { o.no = num(e.target.value); };
      $('#odate').onchange = e => { o.date = e.target.value; };
      $('#onote').onchange = e => { o.note = e.target.value; };
      $('[data-ofetch]').onclick = () => {
        const supName = (S.data.suppliers.find(s => s.id === o.supplierId) || {}).name || '';
        const comp = supName.split(' ')[0];
        S.data.items.filter(i => DB.itemStatus(i).total <= i.minQty).forEach(it => {
          if (o.lines.find(l => l.itemId === it.id)) return;
          o.lines.push({ itemId: it.id, name: it.name, qty: Math.max(1, it.minQty * 2 - DB.itemStatus(it).total), salePrice: it.price, tax: 0, d1: 0, d2: 0, cost: it.cost, expiry: ymd(new Date(Date.now() + 365 * 86400000)), bonus: 0 });
        });
        render(); toast('اتجابت نواقص المورد (' + comp + ')', 'ok');
      };
      $('[data-olast]').onclick = () => { const p = (S.data.purchases || [])[0]; if (!p) { toast('مفيش طلبية سابقة', 'bad'); return; } o.lines = p.lines.map(l => ({ itemId: l.itemId, name: l.name, qty: l.qty, salePrice: (DB.item(l.itemId) || {}).price || 0, tax: 0, d1: 0, d2: 0, cost: l.cost, expiry: ymd(new Date(Date.now() + 365 * 86400000)), bonus: 0 })); render(); toast('اتنسخت آخر طلبية', 'ok'); };
      $('[data-ocancel]').onclick = () => { S.ui.ord = null; render(); };
      $('[data-oprint]').onclick = () => printOrderA4(o, net, invDisc, baseTotal, taxTotal);
      $('[data-oreturn]').onclick = () => supplierReturnDialog(o.supplierId);
      $('[data-osave]').onclick = () => saveOrder(false);
      $('[data-orecv]').onclick = () => saveOrder(true);
    }
  };
};

function saveOrder(receive) {
  const o = S.ui.ord;
  if (!o || !o.lines.length) { toast('الفاتورة فاضية — ضيف أصناف الأول', 'bad'); return; }
  const total = o.lines.reduce((a, l) => { const b = l.qty * l.cost; const d = b * (1 - (l.d1 || 0) / 100) * (1 - (l.d2 || 0) / 100); return a + d + d * (l.tax || 0) / 100; }, 0);
  const discAmt = Math.round(total * (o.discPct || 0)) / 100;
  const net = Math.max(0, total + (o.extra || 0) - discAmt);
  const po = {
    id: uid('po'), no: o.no, date: o.date, supplierId: o.supplierId, userId: S.session.userId, note: o.note,
    lines: o.lines.map(l => ({ itemId: l.itemId, name: l.name, qty: l.qty, cost: l.cost, bonus: l.bonus || 0, expiry: l.expiry, total: l.qty * l.cost })),
    total: net, discountPct: o.discPct || 0, discount: discAmt, extra: o.extra || 0, status: receive ? 'received' : 'ordered'
  };
  S.data.purchases = S.data.purchases || [];
  S.data.purchases.unshift(po);
  S.data.meta.counter.purchase = Math.max(S.data.meta.counter.purchase + 1, o.no + 1);
  const supRec = S.data.suppliers.find(s => s.id === o.supplierId);
  if (supRec) { supRec.items = supRec.items || []; o.lines.forEach(l => { if (supRec.items.indexOf(l.itemId) < 0) supRec.items.push(l.itemId); }); }
  if (receive) {
    o.lines.forEach(l => {
      S.data.batches.push({ id: uid('bt'), itemId: l.itemId, batch: 'P' + Math.floor(1000 + Math.random() * 8999), expiry: l.expiry || ymd(new Date(Date.now() + 365 * 86400000)), qty: l.qty + (l.bonus || 0), price: l.salePrice || 0 });
      const it = DB.item(l.itemId); if (it && l.cost) it.cost = l.cost;
    });
    const sup = S.data.accounts.find(a => a.name === (S.data.suppliers.find(s => s.id === o.supplierId) || {}).name);
    if (sup) sup.balance = (sup.balance || 0) - net;
  }
  Store.save();
  S.ui.ord = null;
  render();
  toast('اتحفظت الطلبية ' + po.no + (receive ? ' ودخلت المخزون' : ' (من غير استلام)'), 'ok');
}

/* A4 supplier invoice */
function printOrderA4(o, net, invDisc, baseTotal, taxTotal) {
  const st = S.data.settings, sup = S.data.suppliers.find(s => s.id === o.supplierId) || {};
  const rows = o.lines.map((l, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc((DB.item(l.itemId) || {}).code || '') + '</td><td>' + esc(l.name) + '</td>' +
    '<td>' + l.qty + '</td><td>' + fmt(l.cost) + '</td><td>' + (l.d1 || 0) + '%</td><td>' + (l.d2 || 0) + '%</td><td>' + (l.tax || 0) + '%</td>' +
    '<td>' + esc(l.expiry || '') + '</td><td>' + (l.bonus || 0) + '</td><td>' + fmt(l.qty * l.cost) + '</td></tr>').join('');
  const html = '<!--A4--><div style="font-size:12px">' +
    '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #6d1b33;padding-bottom:6px">' +
    '<div><div style="font-size:16px;font-weight:700;color:#6d1b33">' + esc(st.pharmacy.name) + (st.pharmacy.branch ? ' — ' + esc(st.pharmacy.branch) : '') + '</div>' +
    '<div>' + esc(st.pharmacy.address) + '</div><div>ت: ' + esc(st.pharmacy.phone) + ' — س.ت: ' + esc(st.pharmacy.taxId) + '</div></div>' +
    '<div style="text-align:left"><div style="font-size:15px;font-weight:700">فاتورة الشراء ' + esc(String(o.no)) + '</div>' +
    '<div>التاريخ: ' + esc(o.date) + '</div></div></div>' +
    '<div style="margin:8px 0"><b>المورد:</b> ' + esc(sup.name || '') + ' &nbsp; <b>هاتف:</b> ' + esc(sup.phone || '') + ' &nbsp; <b>السداد:</b> ' + (sup.term || 30) + ' يوم</div>' +
    '<table style="width:100%;border-collapse:collapse;font-size:11px">' +
    '<thead><tr style="background:#ecd9a8"><th>#</th><th>الكود</th><th>الصنف</th><th>الكمية</th><th>التكلفة</th><th>خصم أساسي</th><th>خصم إضافي</th><th>ضريبة</th><th>الصلاحية</th><th>بونص</th><th>الإجمالي</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>' +
    '<div style="margin-top:8px;display:flex;justify-content:flex-start;gap:24px">' +
    '<div>المجموع الأساسي: <b>' + fmt(baseTotal) + '</b></div><div>الضريبة: <b>' + fmt(taxTotal) + '</b></div>' +
    '<div>خصم الفاتورة: <b>' + fmt(invDisc) + '</b></div><div>تكاليف إضافية: <b>' + fmt(o.extra || 0) + '</b></div>' +
    '<div style="font-size:14px">المجموع الكلي: <b>' + fmt(net) + '</b></div></div>' +
    '<div style="margin-top:24px;display:flex;justify-content:space-between"><div>توقيع المستلم: ................</div><div>توقيع المورد: ................</div></div></div>';
  printHtml(html, 'a4');
}

/* return to supplier */
function supplierReturnDialog(supplierId) {
  const sup = S.data.suppliers.find(s => s.id === supplierId) || {};
  const cat = (sup.items || []).map(id => DB.item(id)).filter(Boolean);
  modal({
    title: 'مرتجع للمورد — ' + (sup.name || ''), width: 560,
    body: '<div class="field"><label>الصنف</label><select id="ritem">' + (cat.length ? cat : S.data.items).map(it => '<option value="' + it.id + '">' + esc(it.name) + '</option>').join('') + '</select></div>' +
      '<div class="grid3"><div class="field"><label>الكمية</label><input id="rqty" class="num" value="1"></div>' +
      '<div class="field"><label>سعر الشراء</label><input id="rcost" class="num" value="0"></div>' +
      '<div class="field"><label>السبب</label><input id="rwhy" placeholder="قريب الصلاحية / تالف"></div></div>' +
      '<div class="mini">المرتجع بيخصم من المخزون (الأقرب انتهاءً أولاً) وبيتسجل على حساب المورد.</div>',
    footer: '<button class="btn primary" data-ok>تنفيذ المرتجع</button><button class="btn" data-close>إلغاء</button>',
    onMount(m, close) {
      const sel = $('#ritem', m);
      const setCost = () => { const it = DB.item(sel.value); $('#rcost', m).value = it ? it.cost : 0; };
      sel.onchange = setCost; setCost();
      $('[data-ok]', m).onclick = () => {
        const itemId = sel.value, qty = Math.max(1, num($('#rqty', m).value)), cost = num($('#rcost', m).value), why = $('#rwhy', m).value;
        const it = DB.item(itemId);
        let left = qty;
        S.data.batches.filter(b => b.itemId === itemId && b.qty > 0).sort((a, b) => a.expiry.localeCompare(b.expiry)).forEach(b => {
          if (!left) return; const take = Math.min(left, b.qty); b.qty -= take; left -= take;
        });
        if (left > 0) { toast('المخزون أقل من الكمية المطلوبة', 'bad'); return; }
        S.data.supplierReturns = S.data.supplierReturns || [];
        S.data.supplierReturns.unshift({ id: uid('sr'), at: nowISO(), supplierId, itemId, name: it.name, qty, cost, total: qty * cost, why, userId: S.session.userId });
        const acc = S.data.accounts.find(a => a.type === 'supplier' && a.name === sup.name);
        if (acc) acc.balance = (acc.balance || 0) + qty * cost;
        Store.save(); close(); render();
        toast('اتسجل مرتجع ' + qty + ' × ' + it.name + ' على ' + sup.name, 'ok');
      };
    }
  });
}
