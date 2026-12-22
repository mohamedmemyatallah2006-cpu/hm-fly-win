/* ===== HM Fly — items list + item card ===== */
Screens.items = function () {
  const q = (S.ui.itemQuery || '').toLowerCase();
  const cls = S.ui.itemClass || '';
  const list = S.data.items.filter(i => (!cls || i.drugClass === cls) && (!q || i.name.toLowerCase().includes(q) || i.nameEn.toLowerCase().includes(q) || String(i.barcode).includes(q) || String(i.code).includes(q)));
  const rows = list.map(it => {
    const st = DB.itemStatus(it);
    return '<tr data-it="' + it.id + '" class="' + (S.ui.itemSel === it.id ? 'sel' : '') + '">' +
      '<td class="num mini">' + esc(it.code) + '</td><td><b>' + esc(it.name) + '</b><div class="mini">' + esc(it.nameEn) + '</div></td>' +
      '<td class="mini">' + esc(it.company) + '</td><td class="mini">' + esc(it.form) + '</td>' +
      '<td class="num mini">' + esc(it.barcode) + '</td>' +
      '<td class="c"><span class="badge ' + (st.st === 'ok' ? 'green' : st.st === 'soon' ? 'gold' : 'red') + '">' + st.label + '</span></td>' +
      '<td class="num">' + st.total + '</td><td class="num">' + fmt(it.price) + '</td><td class="num">' + fmt(it.cost) + '</td></tr>';
  }).join('');

  if (!S.ui.itemSel && S.data.items.length) S.ui.itemSel = S.data.items[0].id;
  const it = S.ui.itemSel ? DB.item(S.ui.itemSel) : null;
  const card = it ? itemCardHtml(it) : '<div class="empty">اختار صنف من القائمة أو اضغط «صنف جديد»</div>';

  const html = '<div class="row grow">' +
    '<div class="col grow"><div class="panel"><div class="ph"><span>الأصناف</span><span class="badge">' + list.length + ' صنف</span>' +
    '<div style="margin-right:auto;display:flex;gap:6px"><select id="icls" style="width:170px;height:26px"><option value="">كل الأنواع</option>' + (S.data.settings.drugClasses || []).map(c => '<option value="' + esc(c) + '"' + (cls === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>' +
    '<input id="iq" placeholder="بحث بالاسم أو الباركود — F2" value="' + esc(S.ui.itemQuery || '') + '" style="width:220px;height:26px">' +
    '<button class="btn sm primary" data-new>صنف جديد <kbd>F5</kbd></button></div></div>' +
    '<div class="tbl-wrap"><table class="grid">' + cols([70,0,102,90,120,90,70,90,90]) + '><thead><tr><th>الكود</th><th>الصنف</th><th>الشركة</th><th>الشكل</th><th>الباركود</th><th class="c">الحالة</th><th>المخزون</th><th>سعر الجمهور</th><th>سعر الشراء</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="9"><div class="empty">مفيش نتائج</div></td></tr>') + '</tbody></table></div></div></div>' +
    '<div class="col" style="width:520px;flex:0 0 520px"><div class="panel grow"><div class="ph">بيانات الصنف</div>' +
    '<div class="pb" id="cardBody">' + card + '</div>' + (it ? '<div class="pf">' +
      '<button class="btn sm" data-new>صنف جديد <kbd>F5</kbd></button>' +
      '<button class="btn sm" data-lbl>طباعة ملصق <kbd>Ctrl+P</kbd></button>' +
      '<button class="btn sm primary" data-save>حفظ <kbd>Ctrl+S</kbd></button>' +
      '<span class="mini" style="margin-right:auto">آخر تعديل: ' + dstr(it.created) + '</span></div>' : '') +
    '</div></div></div>';

  return {
    html, focus: '#iq',
    shortcuts: [['F2', 'بحث'], ['F5', 'صنف جديد'], ['Ctrl+S', 'حفظ'], ['Ctrl+P', 'طباعة ملصق'], ['F7', 'تعديل'], ['Esc', 'رجوع']],
    after() {
      const ic = $('#icls'); if (ic) ic.onchange = () => { S.ui.itemClass = ic.value; render(); };
      const iq = $('#iq');
      iq.oninput = () => { S.ui.itemQuery = iq.value; const v = iq.value; render(); const el = $('#iq'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } };
      $$('[data-it]').forEach(tr => tr.onclick = () => { S.ui.itemSel = tr.dataset.it; render(); });
      $$('[data-new]').forEach(b => b.onclick = () => newItem());
      const sv = $('[data-save]'); if (sv) sv.onclick = saveItemCard;
      const lb = $('[data-lbl]'); if (lb) lb.onclick = printLabel;
      const nc = $('[data-newclass]'); if (nc) nc.onclick = () => {
        modal({
          title: 'نوع علاج جديد', width: 400,
          body: '<div class="field"><label>الاسم</label><input id="ncl" placeholder="مثال: مستلزمات أطفال"></div>',
          footer: '<button class="btn primary" data-ok>إضافة</button><button class="btn" data-close>إلغاء</button>',
          onMount(m, close) { setTimeout(() => $('#ncl', m).focus(), 40); $('[data-ok]', m).onclick = () => {
            const v = $('#ncl', m).value.trim(); if (!v) return;
            S.data.settings.drugClasses = S.data.settings.drugClasses || [];
            if (!S.data.settings.drugClasses.includes(v)) S.data.settings.drugClasses.push(v);
            Store.save(); close(); render(); toast('اتضاف نوع العلاج: ' + v, 'ok');
          }; }
        });
      };
    }
  };
};

function itemCardHtml(it) {
  const bs = S.data.batches.filter(b => b.itemId === it.id);
  const st = DB.itemStatus(it);
  const hist = (it.priceHistory || []);
  const bRows = bs.map(b => {
    const d = daysTo(b.expiry);
    const cls = d < 0 ? 'red' : d <= 90 ? 'gold' : 'green';
    return '<tr><td class="num">' + esc(b.batch) + '</td><td class="num">' + dstr(b.expiry) + '</td><td class="num">' + b.qty + '</td>' +
      '<td class="c"><span class="badge ' + cls + '">' + (d < 0 ? 'منتهي' : d <= 90 ? 'قريب' : 'سليم') + '</span></td></tr>';
  }).join('');
  return '<div class="grid2" style="margin-bottom:8px">' +
    '<div class="field"><label>الاسم عربي</label><input id="f-name" value="' + esc(it.name) + '"></div>' +
    '<div class="field"><label>الاسم إنجليزي</label><input id="f-nameEn" value="' + esc(it.nameEn) + '"></div>' +
    '<div class="field"><label>الشركة</label><input id="f-company" value="' + esc(it.company) + '"></div>' +
    '<div class="field" style="grid-column:1/-1"><label>نوع العلاج</label><div style="display:flex;gap:6px">' +
    '<select id="f-drugClass" style="flex:1">' + (S.data.settings.drugClasses || []).map(c => '<option value="' + esc(c) + '"' + (it.drugClass === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>' +
    '<button class="btn sm" data-newclass>نوع جديد</button></div></div>' +
    '<div class="field"><label>الشكل الصيدلي</label><input id="f-form" value="' + esc(it.form) + '"></div>' +
    '<div class="field" style="grid-column:1/-1"><label>المادة الفعالة</label><input id="f-active" value="' + esc(it.active) + '"></div>' +
    '<div class="field"><label>الباركود الدولي (امسحه من العلبة)</label><input id="f-barcode" class="num" value="' + esc(it.barcode) + '" placeholder="6221006778899"></div>' +
    '<div class="field"><label>عدد الوحدات في العلبة</label><input id="f-unitsPerBox" class="num" value="' + it.unitsPerBox + '"></div>' +
    '<div class="field"><label>الوحدة</label><input id="f-unit" value="' + esc(it.unit) + '"></div>' +
    '<div class="field"><label>الحد الأدنى</label><input id="f-minQty" class="num" value="' + it.minQty + '"></div>' +
    '<div class="field" style="grid-column:1/-1"><label>ملاحظات</label><input id="f-notes" value="' + esc(it.notes || '') + '"></div>' +
    '</div>' +
    '<div class="panel" style="margin-bottom:8px"><div class="ph">التشغيلات في المخزن <span class="badge gold" style="margin-right:auto">' + bs.length + ' تشغيلة</span></div>' +
    '<div class="tbl-wrap" style="max-height:130px"><table class="grid">' + cols([90,100,70,90]) + '><thead><tr><th>التشغيلة</th><th>الصلاحية</th><th>متبقي</th><th class="c">الحالة</th></tr></thead><tbody>' +
    (bRows || '<tr><td colspan="4"><div class="empty">مفيش تشغيلات</div></td></tr>') + '</tbody></table></div>' +
    '<div class="pf" style="font-size:11.5px"><span>إجمالي الرصيد <b class="num">' + st.total + '</b></span>' +
    '<span class="mini">آخر شراء: ' + dstr(new Date()) + '</span></div></div>' +
    '<div class="panel"><div class="ph">الأسعار والضريبة</div><div class="pb" style="padding:8px">' +
    '<div class="grid2"><div class="field"><label>سعر الجمهور</label><input id="f-price" class="num" value="' + it.price + '"></div>' +
    '<div class="field"><label>سعر الشراء</label><input id="f-cost" class="num" value="' + it.cost + '"></div>' +
    '<div class="field"><label>سعر البيع بالجملة</label><input id="f-wholesale" class="num" value="' + it.wholesale + '"></div>' +
    '<div class="field"><label>هامش الربح</label><input disabled value="' + (it.price ? ((it.price - it.cost) / it.price * 100).toFixed(1) : 0) + '%"></div>' +
    '<div class="field"><label>معفى من الضريبة</label><select id="f-exempt"><option value="1"' + (it.exempt ? ' selected' : '') + '>معفى</option><option value="0"' + (!it.exempt ? ' selected' : '') + '>خاضع</option></select></div>' +
    '<div class="field"><label>الكود</label><input id="f-code" class="num" value="' + esc(it.code) + '"></div></div>' +
    (hist.length ? '<table class="grid">' + cols([100,90,90,110]) + ' style="margin-top:8px"><thead><tr><th>التاريخ</th><th>السعر القديم</th><th>السعر الجديد</th><th>المستخدم</th></tr></thead><tbody>' +
      hist.map(h => '<tr><td class="num mini">' + dstr(h.at) + '</td><td class="num">' + fmt(h.from) + '</td><td class="num">' + fmt(h.to) + '</td><td class="mini">' + esc(h.by) + '</td></tr>').join('') + '</tbody></table>' : '') +
    '</div></div>';
}

function saveItemCard() {
  const it = DB.item(S.ui.itemSel); if (!it) return;
  const g = id => { const el = $('#f-' + id); return el ? el.value : ''; };
  const oldPrice = it.price;
  Object.assign(it, {
    name: g('name').trim(), nameEn: g('nameEn').trim(), company: g('company').trim(), form: g('form').trim(),
    active: g('active').trim(), barcode: g('barcode').trim(), drugClass: g('drugClass'), unitsPerBox: num(g('unitsPerBox')), unit: g('unit').trim(),
    minQty: num(g('minQty')), notes: g('notes'), price: num(g('price')), cost: num(g('cost')), wholesale: num(g('wholesale')),
    exempt: g('exempt') === '1', code: g('code').trim()
  });
  if (!it.name) { toast('اسم الصنف مطلوب', 'bad'); return; }
  if (num(g('price')) !== oldPrice) {
    it.priceHistory = it.priceHistory || [];
    it.priceHistory.unshift({ at: nowISO(), from: oldPrice, to: num(g('price')), by: DB.user(S.session.userId)?.name || '' });
  }
  Store.save(); render(); toast('تم حفظ الصنف', 'ok');
}

function newItem() {
  const code = String(10000 + S.data.items.length + 33);
  const it = { id: uid('it'), code, barcode: '', name: 'صنف جديد', nameEn: '', company: '', form: '', active: '', unit: 'علبة', unitsPerBox: 1, minQty: 1, price: 0, cost: 0, wholesale: 0, exempt: true, notes: '', created: nowISO() };
  S.data.items.push(it); S.ui.itemSel = it.id; Store.save(); render(); toast('صنف جديد — اكتب بياناته واحفظ', 'ok');
}

function printLabel() {
  const it = DB.item(S.ui.itemSel); if (!it) return;
  const b = S.data.batches.filter(x => x.itemId === it.id && x.qty > 0).sort((x, y) => x.expiry.localeCompare(y.expiry))[0];
  const html = '<div style="text-align:center;font-size:11px"><b>' + esc(S.data.settings.pharmacy.name) + '</b><br>' + esc(it.name) + '<br>' +
    'السعر: <b>' + fmt(it.price) + ' ج.م</b><br>' + (b ? 'تشغيلة ' + esc(b.batch) + ' — صلاحية ' + dstr(b.expiry) : '') + '</div>';
  modal({
    title: 'ملصق الصنف — معاينة', width: 340, body: '<div style="border:1px dashed #bbb;padding:10px;background:#fff">' + html + '</div>',
    footer: '<button class="btn primary" data-p>طباعة</button><button class="btn" data-close>إغلاق</button>',
    onMount(m) { $('[data-p]', m).onclick = () => printHtml(html); }
  });
}
