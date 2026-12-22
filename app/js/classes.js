/* ===== HM Fly — أنواع العلاج: كروت الأنواع، صفحة النوع، ملاحظة للمتدرب ===== */
function clsOfItem(it) { return String((it && it.drugClass) || '').trim(); }
function classNames() {
  const names = [];
  const add = n => { n = String(n || '').trim(); if (n && names.indexOf(n) < 0) names.push(n); };
  (S.data.settings.drugClasses || []).forEach(add);
  (S.data.items || []).forEach(it => add(clsOfItem(it)));
  return names;
}
function classNotes() { return S.data.settings.drugClassNotes || (S.data.settings.drugClassNotes = {}); }

function classAgg() {
  const month = Date.now() - 30 * 86400000;
  const sold = {};
  (S.data.invoices || []).forEach(v => {
    if (v.type !== 'sale' || new Date(v.date).getTime() < month) return;
    (v.lines || []).forEach(l => { if (l.itemId) sold[l.itemId] = (sold[l.itemId] || 0) + (l.qty || 0); });
  });
  const notes = classNotes();
  const total = (S.data.items || []).length || 1;
  const out = classNames().map(n => {
    const items = (S.data.items || []).filter(it => clsOfItem(it) === n);
    let short = 0, near = 0, exp = 0, monthQty = 0, priceSum = 0;
    const best = [];
    items.forEach(it => {
      let st = { total: 0, st: 'ok' };
      try { st = DB.itemStatus(it); } catch (e) {}
      if (st.total === 0) short++; else if (st.st === 'low') near++; else if (st.st === 'exp') exp++;
      monthQty += sold[it.id] || 0;
      priceSum += Number(it.price) || 0;
      best.push({ name: it.name, qty: sold[it.id] || 0 });
    });
    best.sort((a, b) => b.qty - a.qty);
    return {
      name: n, items, count: items.length, short, near, exp, monthQty,
      avgPrice: items.length ? priceSum / items.length : 0,
      pct: Math.round(items.length / total * 100),
      examples: items.slice(0, 2).map(it => it.name),
      best: best.slice(0, 5),
      note: notes[n] || ''
    };
  });
  return { list: out, totalItems: (S.data.items || []).length };
}

function clsInitial(name) { return String(name || '').replace(/^ال/, '').trim().slice(0, 2); }

Screens.classes = function () {
  const sel = S.ui.classSel || '';
  const agg = classAgg();
  const list = agg.list;

  if (!sel) {
    const q = (S.ui.classQuery || '').toLowerCase();
    const sort = S.ui.classSort || 'count';
    let shown = list.filter(c => !q || c.name.toLowerCase().includes(q) || clsInitial(c.name).includes(q));
    shown = shown.slice().sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'short' ? b.short - a.short : b.count - a.count);
    const cards = shown.map(c => '<div class="cls-card" data-cls="' + esc(c.name) + '">' +
      '<div class="cls-strip"></div>' +
      '<div class="cls-head"><span class="cls-ini">' + esc(clsInitial(c.name)) + '</span>' +
      '<span class="cls-name">' + esc(c.name) + '</span>' +
      (c.short ? '<span class="badge red">' + c.short + ' نواقص</span>' : '') + '</div>' +
      '<div class="cls-mid"><span class="num cls-count">' + c.count + '</span><span class="mini">صنف</span>' +
      '<span class="cls-pct num">' + c.pct + '%</span></div>' +
      '<div class="cls-ex">' + (c.examples.length ? c.examples.map(e => '<div>• ' + esc(e) + '</div>').join('') : '<div class="mini">مفيش أصناف لسه</div>') + '</div>' +
      '<div class="cls-bar"><i style="width:' + Math.max(2, Math.min(100, c.pct)) + '%"></i></div>' +
      '</div>').join('');
    const html = '<div class="panel" style="flex:0 0 auto"><div class="pb" style="padding:8px;display:flex;gap:8px;align-items:center;flex-wrap:nowrap">' +
      '<input id="clsSearchAll" value="' + esc(S.ui.classQuery || '') + '" placeholder="ابحث في أنواع العلاج — اسم النوع أو أول حروفه..." style="flex:1;min-width:0">' +
      '<select id="clsSort" style="width:170px"><option value="count"' + (sort === 'count' ? ' selected' : '') + '>الأكثر أصنافاً</option>' +
      '<option value="name"' + (sort === 'name' ? ' selected' : '') + '>بالاسم</option>' +
      '<option value="short"' + (sort === 'short' ? ' selected' : '') + '>الأكثر نواقص</option></select>' +
      '<button class="btn primary" data-clsnew>+ نوع علاج جديد <kbd>F9</kbd></button>' +
      '<div class="cls-stat"><div class="mini">عدد الأنواع</div><div class="num cls-statv">' + list.length + '</div></div>' +
      '<div class="cls-stat"><div class="mini">إجمالي الأصناف</div><div class="num cls-statv">' + fmt0(agg.totalItems) + '</div></div>' +
      '</div></div>' +
      '<div class="panel grow"><div class="ph">أنواع العلاج <span class="sub">كل صنف بيتسجل تحت نوع — والنوع بيجمع أصنافه وتقاريره</span>' +
      '<span class="badge gold" style="margin-right:auto">' + shown.length + ' نوع</span></div>' +
      '<div class="pb" style="padding:10px"><div class="clsg">' + (cards || '<div class="empty">مفيش أنواع مطابقة للبحث</div>') + '</div></div></div>';
    return {
      html,
      shortcuts: [['F2', 'بحث'], ['F9', 'نوع جديد'], ['Enter', 'فتح النوع'], ['Alt+2', 'الأصناف'], ['Alt+1', 'البيع']],
      after() {
        const s = $('#clsSearchAll');
        if (s) s.oninput = () => { S.ui.classQuery = s.value; render(); const el = $('#clsSearchAll'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
        const so = $('#clsSort');
        if (so) so.onchange = () => { S.ui.classSort = so.value; render(); };
        $$('[data-cls]').forEach(c => c.onclick = () => { S.ui.classSel = c.dataset.cls; S.ui.classQuery = ''; render(); });
        const nb = $('[data-clsnew]');
        if (nb) nb.onclick = () => newClassDialog();
      }
    };
  }

  const c = list.find(x => x.name === sel) || { name: sel, items: [], count: 0, short: 0, near: 0, exp: 0, avgPrice: 0, monthQty: 0, best: [], note: '', pct: 0 };
  const q = (S.ui.classQuery || '').toLowerCase();
  const rows = c.items.filter(x => !q || x.name.toLowerCase().includes(q) || String(x.nameEn || '').toLowerCase().includes(q) ||
    String(x.company || '').toLowerCase().includes(q) || String(x.code).toLowerCase().includes(q) || String(x.barcode).includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));
  const chip = x => {
    const st = DB.itemStatus(x);
    const map = { ok: ['green', 'متاح'], low: ['gold', 'قريب من الحد'], exp: ['red', 'منتهي'], out: ['red', 'ناقص'] };
    const m = map[st.st] || ['green', st.label];
    return '<span class="badge ' + m[0] + '">' + m[1] + '</span>';
  };
  const body = rows.map((x, i) => '<tr><td class="mini"><span class="num">' + (i + 1) + '</span></td>' +
    '<td><b>' + esc(x.name) + '</b><div class="mini">' + esc(x.nameEn || '') + '</div></td>' +
    '<td class="mini">' + esc(x.company || '') + '</td>' +
    '<td class="c"><span class="num">' + fmt(x.price) + '</span></td>' +
    '<td class="c"><span class="num">' + DB.stock(x.id) + '</span></td>' +
    '<td class="c">' + chip(x) + '</td></tr>').join('');
  const maxBest = Math.max.apply(null, c.best.map(b => b.qty).concat([1]));
  const note = classNotes()[sel] || '';
  const noteAt = (S.data.settings.drugClassNoteAt || {})[sel] || '';

  const html = '<div class="row grow">' +
    '<div class="col" style="width:300px;flex:0 0 300px">' +
    '<div class="panel"><div class="ph">النوع</div><div class="pb" style="padding:8px 10px">' +
    '<div class="mini">الأصناف — أنواع العلاج — ' + esc(sel) + '</div>' +
    '<div style="font-size:15px;font-weight:700;color:var(--wine);margin:4px 0 8px">' + esc(sel) + '</div>' +
    '<div class="tot-row"><span>عدد الأصناف</span><b class="num">' + c.count + '</b></div>' +
    '<div class="tot-row"><span>أصناف ناقصة</span><b class="num" style="color:var(--bad)">' + c.short + '</b></div>' +
    '<div class="tot-row"><span>قريبة من الحد</span><b class="num">' + c.near + '</b></div>' +
    '<div class="tot-row"><span>متوسط السعر</span><b class="num">' + fmt(c.avgPrice) + ' ج.م</b></div>' +
    '<div class="tot-row"><span>مبيعات الشهر</span><b class="num">' + fmt0(c.monthQty) + ' علبة</b></div>' +
    '</div></div>' +
    '<div class="panel"><div class="ph">ملاحظة عن النوع <span class="sub">' + (noteAt ? 'آخر تعديل ' + esc(noteAt) : 'لسه مفيش تعديل') + '</span></div>' +
    '<div class="pb" style="padding:8px 10px">' +
    '<textarea id="clsNote" rows="4" placeholder="اكتب للمتدرب: النوع ده بيستخدم في إيه، وأي تحذير مهم...">' + esc(note) + '</textarea>' +
    '<div style="display:flex;gap:6px;margin-top:6px">' +
    '<button class="btn primary" data-clsnote style="flex:1">حفظ الملاحظة <kbd>Ctrl+S</kbd></button>' +
    '<button class="btn danger" data-clsnoteclear style="flex:0 0 64px">مسح</button></div>' +
    '</div></div>' +
    '<div class="panel grow"><div class="ph">أكثر أصناف النوع مبيعاً الشهر ده</div><div class="pb" style="padding:8px 10px">' +
    (c.best.length ? c.best.map(b => '<div class="cls-best"><span class="cls-bestn num">' + b.qty + '</span>' +
      '<span class="cls-bestname">' + esc(b.name) + '</span>' +
      '<span class="cls-bestbar"><i style="width:' + Math.max(4, Math.round(b.qty / maxBest * 100)) + '%"></i></span></div>').join('')
      : '<div class="empty">مفيش مبيعات للشهر ده</div>') +
    '</div></div></div>' +
    '<div class="col grow"><div class="panel grow">' +
    '<div class="ph">أصناف النوع <span class="sub">' + c.count + ' صنف في «' + esc(sel) + '»</span>' +
    '<span style="margin-right:auto;display:flex;gap:6px;align-items:center">' +
    '<input id="clsSearch" value="' + esc(S.ui.classQuery || '') + '" placeholder="اسم الصنف أو الشركة..." style="width:210px">' +
    '<button class="btn sm primary" data-clsadd>+ إضافة صنف للنوع <kbd>F9</kbd></button>' +
    '<button class="btn sm" data-clsmove>نقل صنف من نوع تاني</button>' +
    '<button class="btn sm" data-clsback>رجوع <kbd>Esc</kbd></button></span></div>' +
    '<div class="tbl-wrap"><table class="grid clsgrid">' + cols([40, 0, 110, 92, 78, 104]) +
    '<thead><tr><th class="c">#</th><th>الصنف</th><th>الشركة</th><th class="c">السعر</th><th class="c">المخزون</th><th class="c">الحالة</th></tr></thead>' +
    '<tbody>' + (body || '<tr><td colspan="6"><div class="empty">مفيش أصناف في النوع ده — اضغط «إضافة صنف للنوع»</div></td></tr>') + '</tbody></table></div>' +
    '<div class="pf"><span class="mini">الإجمالي: <b>' + c.count + ' صنف</b> — ناقص: <b class="bad">' + c.short + '</b> — قريب من الحد: <b>' + c.near + '</b></span>' +
    '<span class="mini" style="margin-right:auto">Ctrl+D حذف الصنف من النوع · Enter فتح كرت الصنف</span></div>' +
    '</div></div></div>';

  return {
    html,
    shortcuts: [['F2', 'بحث'], ['F9', 'إضافة صنف'], ['Ctrl+S', 'حفظ الملاحظة'], ['Ctrl+D', 'حذف من النوع'], ['Esc', 'رجوع'], ['Alt+1', 'البيع']],
    after() {
      const s = $('#clsSearch');
      if (s) {
        s.oninput = () => { S.ui.classQuery = s.value; render(); const el = $('#clsSearch'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
        s.focus();
      }
      const back = $('[data-clsback]');
      if (back) back.onclick = () => { S.ui.classSel = ''; S.ui.classQuery = ''; render(); };
      const saveNote = () => {
        const v = (($('#clsNote') || {}).value || '').trim();
        const notes = classNotes();
        S.data.settings.drugClassNoteAt = S.data.settings.drugClassNoteAt || {};
        if (v) { notes[sel] = v; S.data.settings.drugClassNoteAt[sel] = dstr(new Date()) + ' ' + tstr(new Date()); }
        else { delete notes[sel]; delete S.data.settings.drugClassNoteAt[sel]; }
        Store.save(); render(); toast(v ? 'اتحفظت الملاحظة' : 'اتشالت الملاحظة', 'ok');
      };
      const sn = $('[data-clsnote]'); if (sn) sn.onclick = saveNote;
      const cn = $('[data-clsnoteclear]');
      if (cn) cn.onclick = () => {
        const notes = classNotes(); delete notes[sel];
        if (S.data.settings.drugClassNoteAt) delete S.data.settings.drugClassNoteAt[sel];
        Store.save(); render(); toast('اتشالت الملاحظة', 'ok');
      };
      const addBtn = $('[data-clsadd]'); if (addBtn) addBtn.onclick = () => classAddDialog(sel, false);
      const mvBtn = $('[data-clsmove]'); if (mvBtn) mvBtn.onclick = () => classAddDialog(sel, true);
    }
  };
};

function newClassDialog() {
  modal({
    title: 'نوع علاج جديد', width: 420,
    body: '<div class="field"><label>اسم النوع</label><input id="ncName" placeholder="مثال: علاج أسنان"></div>' +
      '<div class="mini" style="margin-top:6px">النوع الجديد هيظهر في الكروت، وتقدر تضيف له أصناف من صفحته.</div>',
    footer: '<button class="btn primary" data-ok>إضافة النوع</button><button class="btn" data-close>إلغاء</button>',
    onMount(m, close) {
      const inp = $('#ncName', m);
      const go = () => {
        const v = (inp.value || '').trim();
        if (!v) { toast('اكتب اسم النوع', 'bad'); return; }
        S.data.settings.drugClasses = S.data.settings.drugClasses || [];
        if (classNames().indexOf(v) >= 0) { toast('النوع موجود بالفعل', 'bad'); return; }
        S.data.settings.drugClasses.push(v);
        Store.save(); close();
        S.ui.classSel = v; S.ui.classQuery = '';
        render(); toast('اتضاف النوع «' + v + '»', 'ok');
      };
      $('[data-ok]', m).onclick = go;
      inp.onkeydown = e => { if (e.key === 'Enter') go(); };
      setTimeout(() => inp.focus(), 40);
    }
  });
}

function classAddDialog(typeName, onlyOther) {
  const candidates = S.data.items.filter(x => {
    const cur = clsOfItem(x);
    if (cur === typeName) return false;
    if (onlyOther) return !!cur;
    return true;
  });
  modal({
    title: (onlyOther ? 'نقل صنف من نوع تاني إلى «' : 'إضافة صنف إلى «') + typeName + '»', width: 640,
    body: '<div class="field"><label>دوّر على الصنف</label><input id="caSearch" placeholder="اسم الصنف أو الكود أو الباركود..."></div>' +
      '<div class="tbl-wrap" style="max-height:340px"><table class="grid clsgrid">' + cols([0, 120, 84]) +
      '<thead><tr><th>الصنف</th><th>النوع الحالي</th><th class="c">' + (onlyOther ? 'نقل' : 'إضافة') + '</th></tr></thead><tbody id="caBody"></tbody></table></div>',
    footer: '<button class="btn" data-close>إغلاق</button>',
    onMount(m, close) {
      const body = $('#caBody', m), q = $('#caSearch', m);
      const paint = () => {
        const t = (q.value || '').toLowerCase();
        const rows = candidates.filter(x => !t || x.name.toLowerCase().includes(t) || String(x.nameEn || '').toLowerCase().includes(t) ||
          String(x.code).toLowerCase().includes(t) || String(x.barcode).includes(t)).slice(0, 80);
        body.innerHTML = rows.length ? rows.map(x => '<tr><td><b>' + esc(x.name) + '</b><div class="mini">' + esc(x.company || '') + '</div></td>' +
          '<td class="mini">' + esc(clsOfItem(x) || '—') + '</td>' +
          '<td class="c"><button class="btn sm primary" data-add="' + x.id + '">' + (onlyOther ? 'انقل' : 'أضف') + '</button></td></tr>').join('')
          : '<tr><td colspan="3"><div class="empty">مفيش أصناف مطابقة</div></td></tr>';
        $$('[data-add]', m).forEach(b => b.onclick = () => {
          const item = DB.item(b.dataset.add);
          if (!item) return;
          item.drugClass = typeName;
          Store.save(); close(); render();
          toast('«' + item.name + '» بقى في «' + typeName + '»', 'ok');
        });
      };
      q.oninput = paint;
      paint();
      setTimeout(() => q.focus(), 40);
    }
  });
}
