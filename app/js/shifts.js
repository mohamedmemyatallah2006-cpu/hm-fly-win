/* ===== HM Fly — shifts + open/close ===== */
Screens.shifts = function () {
  const sh = DB.openShift() || S.data.shifts.filter(s => s.status === 'open')[0];
  const open = S.data.shifts.filter(s => s.status === 'open');
  const cur = open[0];
  const k = cur ? DB.shiftSales(cur.id) : { count: 0, sales: 0, returns: 0, cash: 0 };
  const expected = cur ? (cur.openingCash || 0) + k.sales - k.returns : 0;
  const last = S.data.shifts.filter(s => s.status === 'closed').slice(-4).reverse();
  const rows = last.map(s => '<tr><td class="num">' + dstr(s.closedAt || s.openedAt) + '</td><td>' + esc(DB.user(s.userId)?.name || '') + '</td>' +
    '<td class="num">' + fmt(s.openingCash) + '</td><td class="num">' + fmt(s.sales) + '</td><td class="num">' + s.count + '</td>' +
    '<td class="num ' + (s.diff > 0 ? 'bad' : '') + '">' + (s.diff > 0 ? '+' : '') + fmt(s.diff) + '</td>' +
    '<td class="c"><span class="badge ' + (Math.abs(s.diff) < 1 ? 'green' : 'red') + '">مقفلة</span></td></tr>').join('');

  const html = '<div class="kpis">' +
    '<div class="kpi"><span class="lbl">وردية مفتوحة</span><span class="val num">' + (cur ? tstr(cur.openedAt) + ' ص' : '—') + '</span></div>' +
    '<div class="kpi"><span class="lbl">مبيعات الوردية</span><span class="val">' + fmt(k.sales) + '</span></div>' +
    '<div class="kpi"><span class="lbl">فواتير</span><span class="val">' + k.count + '</span></div>' +
    '<div class="kpi"><span class="lbl">نقدي متوقع في الدرج</span><span class="val gold">' + fmt(expected) + '</span></div></div>' +
    '<div class="row grow"><div class="col grow"><div class="panel"><div class="ph">مطابقة وإغلاق الوردية</div>' +
    '<div class="pb" style="padding:10px;display:flex;flex-direction:column;gap:8px">' +
    '<div class="tot-row"><span>المتوقع في الدرج</span><span class="num v">' + fmt(expected) + '</span></div>' +
    '<div class="field"><label>العد الفعلي</label><input id="actual" class="num" value="' + expected.toFixed(2) + '" style="text-align:center;font-size:16px"></div>' +
    '<div class="tot-row"><span>الفرق</span><span class="num v" id="diff">0.00</span></div>' +
    '<div class="field"><label>ملاحظات الإغلاق</label><textarea id="cnote" rows="2" placeholder="سبب العجز أو الزيادة..."></textarea></div>' +
    '<div style="display:flex;gap:6px;margin-top:auto"><button class="btn" data-print>طباعة <kbd>Ctrl+P</kbd></button>' +
    '<button class="btn primary" style="flex:1;justify-content:center" data-close-shift>إغلاق الوردية <kbd>Ctrl+E</kbd></button></div></div></div></div>' +
    '<div class="col" style="width:420px;flex:0 0 420px"><div class="panel"><div class="ph">بيانات الوردية <span class="badge green" style="margin-right:auto">مفتوحة</span></div>' +
    '<div class="pb" style="padding:10px;font-size:12px">' +
    '<div class="tot-row"><span>الكاشير</span><b>' + esc(cur ? DB.user(cur.userId)?.name : '—') + '</b></div>' +
    '<div class="tot-row"><span>وقت الفتح</span><span class="num">' + (cur ? dstr(cur.openedAt) + ' — ' + tstr(cur.openedAt) + ' ص' : '—') + '</span></div>' +
    '<div class="tot-row"><span>رصيد بداية الدرج (العهدة)</span><span class="num">' + fmt(cur ? cur.openingCash : 0) + '</span></div>' +
    '<div class="tot-row"><span>مبيعات نقدي</span><span class="num">' + fmt(k.cash) + '</span></div>' +
    '<div class="tot-row"><span>مبيعات تأمين</span><span class="num">0.00</span></div>' +
    '<div class="tot-row"><span>مبيعات آجل</span><span class="num">0.00</span></div>' +
    '<div class="tot-row"><span>مرتجعات</span><span class="num">− ' + fmt(k.returns) + '</span></div>' +
    '<div class="tot-row"><span>مصروفات من الدرج</span><span class="num">0.00</span></div>' +
    '<div class="tot-row net"><span>المتوقع في الدرج</span><span class="num v">' + fmt(expected) + '</span></div></div></div></div></div>' +
    '<div class="panel" style="max-height:200px"><div class="ph">آخر الورديات <span class="sub" style="margin-right:auto">آخر 4 أيام</span></div>' +
    '<div class="tbl-wrap"><table class="grid">' + cols([100,0,90,90,60,80,80]) + '><thead><tr><th>التاريخ</th><th>الكاشير</th><th>العهدة</th><th>المبيعات</th><th>العدد</th><th>الفرق</th><th class="c">الحالة</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="7"><div class="empty">مفيش ورديات مقفلة</div></td></tr>') + '</tbody></table></div></div>';
  return {
    html,
    shortcuts: [['F5', 'فتح وردية'], ['F7', 'العد الفعلي'], ['Ctrl+E', 'إغلاق الوردية'], ['Ctrl+P', 'طباعة'], ['Esc', 'رجوع'], ['Alt+1', 'البيع']],
    after() {
      const a = $('#actual'), d = $('#diff');
      const upd = () => { const diff = num(a.value) - expected; d.textContent = (diff > 0 ? '+' : '') + fmt(diff); d.className = 'num v ' + (Math.abs(diff) < 1 ? '' : 'bad'); };
      a.oninput = upd; upd();
      $('[data-close-shift]').onclick = () => closeShift(expected);
      $('[data-print]').onclick = () => printHtml('<h3>مطابقة الوردية</h3><div>المتوقع: ' + fmt(expected) + '</div><div>الفعلي: ' + fmt(num(a.value)) + '</div>');
    }
  };
};

function openShiftDialog() {
  modal({
    title: 'فتح وردية جديدة', width: 420,
    body: '<div class="field"><label>اسم الوردية</label><select id="slabel"><option>صباحية</option><option>مسائية</option></select></div>' +
      '<div class="field"><label>رصيد بداية الدرج (العهدة)</label><input id="scash" class="num" value="500" style="text-align:center;font-size:16px"></div>' +
      '<div class="mini">العهدة بتتخصم من الدرج في نهاية الوردية وتتحسب في المطابقة.</div>',
    footer: '<button class="btn primary" data-ok>فتح الوردية <kbd>Enter</kbd></button>',
    onMount(m, close) {
      const ok = () => {
        const sh = {
          id: uid('sh'), no: S.data.meta.counter.shift++, userId: S.session.userId, label: $('#slabel', m).value,
          openedAt: nowISO(), closedAt: null, openingCash: num($('#scash', m).value), closingCash: null, expected: null, sales: 0, count: 0, returns: 0, diff: 0, status: 'open'
        };
        S.data.shifts.push(sh); S.session.shiftId = sh.id; Store.save(); close(); render(); toast('اتفتحت الوردية — يلا نبيع', 'ok');
      };
      $('[data-ok]', m).onclick = ok;
      setTimeout(() => { const c = $('#scash', m); c.focus(); c.select(); c.onkeydown = e => { if (e.key === 'Enter') ok(); }; }, 40);
    }
  });
}

function closeShift(expected) {
  const sh = DB.openShift();
  if (!sh) { toast('مفيش وردية مفتوحة', 'bad'); return; }
  const actual = num($('#actual').value);
  const diff = actual - expected;
  confirmBox('إغلاق الوردية', 'المتوقع <b class="num">' + fmt(expected) + '</b> والفعلي <b class="num">' + fmt(actual) + '</b><br>الفرق <b>' + (diff > 0 ? '+' : '') + fmt(diff) + '</b><br><br>بعد الإغلاق مش هتقدر تبيع على الوردية دي.', () => {
    sh.closedAt = nowISO(); sh.closingCash = actual; sh.expected = expected; sh.diff = diff; sh.status = 'closed';
    sh.note = $('#cnote') ? $('#cnote').value : '';
    Store.save();
    if (sh.userId === S.session.userId) { S.session.shiftId = null; openShiftDialog(); }
    else { S.ui.screen = 'shifts'; render(); }
    toast('اتقفلت الوردية — الفرق ' + fmt(diff), Math.abs(diff) < 1 ? 'ok' : 'bad');
  }, 'إغلاق الوردية');
}
