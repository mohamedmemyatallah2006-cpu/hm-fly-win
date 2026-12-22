/* ===== HM Fly — accounts (customers / suppliers) ===== */
Screens.accounts = function () {
  const tab = S.ui.accTab || 'customer';
  const list = S.data.accounts.filter(a => a.type === tab);
  const totalDue = S.data.accounts.filter(a => a.type === 'customer' && a.balance > 0).reduce((x, a) => x + a.balance, 0);
  const totalOwed = S.data.accounts.filter(a => a.type === 'supplier' && a.balance < 0).reduce((x, a) => x + Math.abs(a.balance), 0);
  const TITLES = { customer: 'العملاء', supplier: 'الموردين', ins: 'شركات التأمين', exp: 'المصروفات' };
  const isExp = tab === 'exp';
  const expList = (S.data.expenses || []).slice().sort((a, b) => String(b.at || b.date).localeCompare(String(a.at || a.date)));
  const expTotal = expList.reduce((x, e) => x + (e.amount != null ? e.amount : (e.total || 0)), 0);
  const expRows = expList.map(e => '<tr><td class="num mini">' + dstr(e.at || e.date) + '</td><td><b>' + esc(e.kind || '') + '</b></td>' +
    '<td>' + esc(e.note || '') + '</td><td class="num money bad">' + fmt(e.amount != null ? e.amount : (e.total || 0)) + '</td>' +
    '<td class="c mini">' + esc((DB.user(e.userId) || {}).name || '') + '</td></tr>').join('');
  const rows = list.map(a => '<tr><td><b>' + esc(a.name) + '</b></td><td class="num mini">' + esc(a.phone) + '</td>' +
    '<td class="num money ' + (a.balance > 0 ? 'bad' : '') + '">' + fmt(Math.abs(a.balance)) + '</td>' +
    '<td class="c"><span class="badge ' + (a.balance > 0 ? 'red' : a.balance < 0 ? 'gold' : 'green') + '">' + (a.balance > 0 ? 'عليه' : a.balance < 0 ? 'ليه' : 'مسدد') + '</span></td>' +
    '<td class="c"><button class="btn sm" data-pay="' + a.id + '">سداد</button> <button class="btn sm" data-debt="' + a.id + '">إضافة</button> <button class="btn sm" data-hist="' + a.id + '">كشف</button></td></tr>').join('');

  const html = '<div class="kpis">' +
    '<div class="kpi"><span class="lbl">مستحق على العملاء</span><span class="val bad">' + fmt(totalDue) + '</span></div>' +
    '<div class="kpi"><span class="lbl">مستحق للموردين</span><span class="val gold">' + fmt(totalOwed) + '</span></div>' +
    '<div class="kpi"><span class="lbl">عملاء مسجلين</span><span class="val">' + S.data.accounts.filter(a => a.type === 'customer').length + '</span></div>' +
    '<div class="kpi"><span class="lbl">موردين</span><span class="val">' + S.data.accounts.filter(a => a.type === 'supplier').length + '</span></div></div>' +
    '<div class="row grow"><div class="col" style="width:190px;flex:0 0 190px"><div class="panel grow"><div class="ph">الحسابات</div>' +
    '<div class="pb" style="padding:8px"><div class="side-tabs">' +
    '<button class="' + (tab === 'customer' ? 'on' : '') + '" data-tab="customer">العملاء (عليهم فلوس)</button>' +
    '<button class="' + (tab === 'supplier' ? 'on' : '') + '" data-tab="supplier">الموردين (لهم فلوس)</button>' +
    '<button data-tab="ins">شركات التأمين</button><button data-tab="exp">المصروفات</button></div>' +
    '<button class="btn primary block" style="margin-top:10px" data-newac>حساب جديد</button></div></div></div>' +
    '<div class="col grow"><div class="panel grow"><div class="ph">' + (TITLES[tab] || 'الحسابات') + ' <span class="badge" style="margin-right:auto">' + (isExp ? expList.length : list.length) + '</span></div>' +
    (isExp
      ? '<div class="tbl-wrap"><table class="grid">' + cols([90,0,0,90,110]) + '><thead><tr><th>التاريخ</th><th>البند</th><th>البيان</th><th class="c">المبلغ</th><th class="c">الموظف</th></tr></thead><tbody>' +
        (expRows || '<tr><td colspan="5"><div class="empty">مفيش مصروفات مسجلة</div></td></tr>') + '</tbody></table></div>' +
        '<div class="pf"><span class="mini">إجمالي المصروفات: <b class="num">' + fmt(expTotal) + '</b> ج.م</span></div>'
      : '<div class="tbl-wrap"><table class="grid">' + cols([0,120,90,80,210]) + '><thead><tr><th>الاسم</th><th>الهاتف</th><th>الرصيد</th><th class="c">الحالة</th><th class="c">إجراءات</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="5"><div class="empty">مفيش حسابات في القسم ده</div></td></tr>') + '</tbody></table></div>' +
        '<div class="pf"><span class="mini">الرصيد الموجب = على العميل. السالب = ليه عندك.</span></div>') + '</div></div></div>';

  return {
    html,
    shortcuts: [['F2', 'بحث'], ['F5', 'حساب جديد'], ['Alt+1', 'البيع'], ['Alt+6', 'التقارير']],
    after() {
      $$('[data-tab]').forEach(b => b.onclick = () => { S.ui.accTab = b.dataset.tab; render(); });
      $$('[data-pay]').forEach(b => b.onclick = () => moneyDialog(b.dataset.pay, 'pay'));
      $$('[data-debt]').forEach(b => b.onclick = () => moneyDialog(b.dataset.debt, 'debt'));
      $$('[data-hist]').forEach(b => b.onclick = () => {
        const a = S.data.accounts.find(x => x.id === b.dataset.hist);
        const invs = S.data.invoices.filter(i => i.customerName === a.name);
        modal({
          title: 'كشف حساب — ' + a.name, width: 560,
          body: '<div class="tot-row net"><span>الرصيد الحالي</span><span class="num v">' + fmt(a.balance) + '</span></div>' +
            (invs.length ? '<table class="grid">' + cols([80,110,100]) + ' style="margin-top:8px"><thead><tr><th>فاتورة</th><th>التاريخ</th><th>الإجمالي</th></tr></thead><tbody>' +
              invs.map(i => '<tr><td class="num">' + i.no + '</td><td class="num mini">' + dstr(i.date) + '</td><td class="num">' + fmt(i.total) + '</td></tr>').join('') + '</tbody></table>' : '<div class="empty">مفيش حركات</div>')
        });
      });
      const nb = $('[data-newac]'); if (nb) nb.onclick = () => newAccountDialog();
    }
  };
};

function moneyDialog(id, kind) {
  const a = S.data.accounts.find(x => x.id === id); if (!a) return;
  modal({
    title: (kind === 'pay' ? 'سداد من ' : 'إضافة مبلغ على ') + a.name, width: 400,
    body: '<div class="tot-row"><span>الرصيد الحالي</span><b class="num">' + fmt(a.balance) + '</b></div>' +
      '<div class="field" style="margin-top:8px"><label>المبلغ</label><input id="amt" class="num" value="' + (kind === 'pay' ? Math.abs(a.balance) : 0) + '" style="text-align:center;font-size:16px"></div>' +
      '<div class="field"><label>ملاحظة</label><input id="nt" placeholder="اختياري"></div>',
    footer: '<button class="btn primary" data-ok>تأكيد</button><button class="btn" data-close>إلغاء</button>',
    onMount(m, close) {
      setTimeout(() => $('#amt', m).select(), 40);
      $('[data-ok]', m).onclick = () => {
        const v = num($('#amt', m).value);
        if (v <= 0) { toast('اكتب مبلغ أكبر من صفر', 'bad'); return; }
        a.balance = kind === 'pay' ? a.balance - v : a.balance + v;
        a.log = a.log || []; a.log.unshift({ at: nowISO(), kind, amount: v, by: DB.user(S.session.userId)?.name || '' });
        Store.save(); close(); render(); toast('تم تحديث الحساب', 'ok');
      };
    }
  });
}

function newAccountDialog() {
  modal({
    title: 'حساب جديد', width: 420,
    body: '<div class="field"><label>النوع</label><select id="ty"><option value="customer">عميل</option><option value="supplier">مورد</option></select></div>' +
      '<div class="field"><label>الاسم</label><input id="nm"></div><div class="field"><label>الهاتف</label><input id="ph" class="num"></div>' +
      '<div class="field"><label>رصيد افتتاحي</label><input id="bl" class="num" value="0"></div>',
    footer: '<button class="btn primary" data-ok>حفظ</button><button class="btn" data-close>إلغاء</button>',
    onMount(m, close) {
      setTimeout(() => $('#nm', m).focus(), 40);
      $('[data-ok]', m).onclick = () => {
        const name = $('#nm', m).value.trim(); if (!name) { toast('الاسم مطلوب', 'bad'); return; }
        S.data.accounts.push({ id: uid('ac'), type: $('#ty', m).value, name, phone: $('#ph', m).value, balance: num($('#bl', m).value) });
        Store.save(); close(); render(); toast('اتضاف الحساب', 'ok');
      };
    }
  });
}
