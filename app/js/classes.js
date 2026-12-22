/* ===== HM Fly — أنواع العلاج: تصفح الأنواع، أصناف كل نوع، ملاحظة للمتدرب ===== */
function classNames() {
  const names = [];
  const add = n => { n = String(n || '').trim(); if (n && names.indexOf(n) < 0) names.push(n); };
  (S.data.settings.drugClasses || []).forEach(add);
  (S.data.items || []).forEach(it => add(it.drugClass));
  return names;
}
function classNotes() { return S.data.settings.drugClassNotes || (S.data.settings.drugClassNotes = {}); }
function classList() {
  const notes = classNotes();
  return classNames().map(n => ({
    name: n,
    count: (S.data.items || []).filter(it => String(it.drugClass || '').trim() === n).length,
    note: notes[n] || ''
  }));
}

Screens.classes = function () {
  const sel = S.ui.classSel || '';
  const list = classList();

  if (!sel) {
    const cards = list.map(c => '<div class="panel" data-cls="' + esc(c.name) + '" style="cursor:pointer">' +
      '<div class="ph">' + esc(c.name) + '<span class="badge gold" style="margin-right:auto">' + c.count + ' صنف</span></div>' +
      '<div class="pb" style="padding:8px 10px;min-height:64px">' +
      (c.note ? '<div class="mini" style="line-height:1.7">' + esc(c.note) + '</div>' : '<div class="mini" style="opacity:.7">مفيش ملاحظة — افتح النوع وتقدر تكتب واحدة للمتدربين.</div>') +
      '</div></div>').join('');
    const html = '<div class="panel grow"><div class="ph">أنواع العلاج <span class="sub" style="margin-right:auto">اختار نوع تشوف أصنافه وملاحظته — ' + list.length + ' نوع</span></div>' +
      '<div class="pb" style="padding:10px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">' + cards + '</div></div></div>';
    return {
      html,
      shortcuts: [['F2', 'بحث في الأصناف'], ['Alt+2', 'الأصناف'], ['Alt+6', 'التقارير'], ['Alt+1', 'البيع']],
      after() {
        $$('[data-cls]').forEach(c => c.onclick = () => { S.ui.classSel = c.dataset.cls; S.ui.classQuery = ''; render(); });
      }
    };
  }

  const it = S.data.items.filter(x => String(x.drugClass || '').trim() === sel);
  const q = (S.ui.classQuery || '').toLowerCase();
  const rows = it.filter(x => !q || x.name.toLowerCase().includes(q) || String(x.nameEn || '').toLowerCase().includes(q) ||
    String(x.code).toLowerCase().includes(q) || String(x.barcode).includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));
  const note = classNotes()[sel] || '';
  const statusBadge = x => {
    const st = DB.itemStatus(x);
    const cls = st.st === 'ok' ? 'green' : st.st === 'low' ? 'gold' : 'red';
    return '<span class="badge ' + cls + '">' + esc(st.label) + '</span>';
  };
  const body = rows.map(x => '<tr><td class="mini"><span class="num">' + esc(x.code || '') + '</span></td>' +
    '<td><b>' + esc(x.name) + '</b><div class="mini">' + esc(x.nameEn || '') + '</div></td>' +
    '<td class="mini">' + esc(x.company || '') + '</td>' +
    '<td class="c"><span class="num">' + fmt(x.price) + '</span></td>' +
    '<td class="c"><span class="num">' + DB.stock(x.id) + '</span></td>' +
    '<td class="c">' + statusBadge(x) + '</td></tr>').join('');

  const html = '<div class="col grow">' +
    '<div class="panel"><div class="ph">' + esc(sel) + ' <span class="badge gold" style="margin-right:auto">' + it.length + ' صنف</span>' +
    '<button class="btn sm" data-clsback>رجوع للأنواع <kbd>Esc</kbd></button>' +
    '<button class="btn sm primary" data-clsadd>إضافة صنف للنوع</button></div>' +
    '<div class="pb" style="padding:8px;display:flex;gap:8px;align-items:flex-end">' +
    '<div class="field" style="flex:1"><label>بحث داخل النوع</label><input id="clsSearch" value="' + esc(S.ui.classQuery || '') + '" placeholder="اسم الصنف أو الكود أو الباركود..."></div>' +
    '<div class="field" style="flex:2"><label>ملاحظة للمتدرب (اختياري) — يعني إيه النوع ده وبيستخدم في إيه</label>' +
    '<input id="clsNote" value="' + esc(note) + '" placeholder="مثال: مضادات حيوية لعلاج العدوى البكتيرية — تُصرف بوصفة"></div>' +
    '<button class="btn" data-clsnote>حفظ الملاحظة</button></div></div>' +
    '<div class="panel grow"><div class="ph">أصناف النوع <span class="sub" style="margin-right:auto">' + rows.length + ' من ' + it.length + '</span></div>' +
    '<div class="tbl-wrap"><table class="grid clsgrid">' + cols([70, 0, 102, 84, 70, 96]) +
    '<thead><tr><th>الكود</th><th>الصنف</th><th>الشركة</th><th class="c">السعر</th><th class="c">الرصيد</th><th class="c">الحالة</th></tr></thead>' +
    '<tbody>' + (body || '<tr><td colspan="6"><div class="empty">مفيش أصناف في النوع ده — اضغط «إضافة صنف للنوع»</div></td></tr>') + '</tbody></table></div></div></div>';

  return {
    html,
    shortcuts: [['F2', 'بحث'], ['F9', 'إضافة صنف'], ['Ctrl+S', 'حفظ الملاحظة'], ['Esc', 'رجوع'], ['Alt+1', 'البيع']],
    after() {
      const s = $('#clsSearch');
      if (s) {
        s.oninput = () => { S.ui.classQuery = s.value; render(); const el = $('#clsSearch'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
        s.focus();
      }
      const back = $('[data-clsback]');
      if (back) back.onclick = () => { S.ui.classSel = ''; S.ui.classQuery = ''; render(); };
      const sn = $('[data-clsnote]');
      if (sn) sn.onclick = () => {
        const v = ($('#clsNote') || {}).value || '';
        const notes = classNotes();
        if (v.trim()) notes[sel] = v.trim(); else delete notes[sel];
        Store.save(); render(); toast(v.trim() ? 'اتحفظت الملاحظة' : 'اتشالت الملاحظة', 'ok');
      };
      const addBtn = $('[data-clsadd]');
      if (addBtn) addBtn.onclick = () => classAddDialog(sel);
    }
  };
};

function classAddDialog(typeName) {
  const candidates = S.data.items.filter(x => String(x.drugClass || '').trim() !== typeName);
  modal({
    title: 'إضافة صنف إلى «' + typeName + '»', width: 620,
    body: '<div class="field"><label>دوّر على الصنف</label><input id="caSearch" placeholder="اسم الصنف أو الكود أو الباركود..."></div>' +
      '<div class="tbl-wrap" style="max-height:340px"><table class="grid">' + cols([0, 96, 84]) +
      '<thead><tr><th>الصنف</th><th>النوع الحالي</th><th class="c">إضافة</th></tr></thead><tbody id="caBody"></tbody></table></div>',
    footer: '<button class="btn" data-close>إغلاق</button>',
    onMount(m, close) {
      const body = $('#caBody', m), q = $('#caSearch', m);
      const paint = () => {
        const t = (q.value || '').toLowerCase();
        const rows = candidates.filter(x => !t || x.name.toLowerCase().includes(t) || String(x.nameEn || '').toLowerCase().includes(t) ||
          String(x.code).toLowerCase().includes(t) || String(x.barcode).includes(t)).slice(0, 80);
        body.innerHTML = rows.length ? rows.map(x => '<tr><td><b>' + esc(x.name) + '</b><div class="mini">' + esc(x.company || '') + '</div></td>' +
          '<td class="mini">' + esc(x.drugClass || '—') + '</td>' +
          '<td class="c"><button class="btn sm primary" data-add="' + x.id + '">أضف</button></td></tr>').join('')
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
