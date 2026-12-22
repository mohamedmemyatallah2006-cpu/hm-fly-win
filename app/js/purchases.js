/* ===== HM Fly — purchase invoices ===== */
Screens.purchases = function () {
  const list = S.data.purchases || [];
  const rows = list.map((p, i) => '<tr><td class="num">' + p.no + '</td><td class="num mini">' + dstr(p.date) + '</td>' +
    '<td>' + esc((S.data.suppliers.find(s => s.id === p.supplierId) || {}).name || '—') + '</td><td class="num">' + p.lines.length + '</td>' +
    '<td class="num money">' + fmt(p.total) + '</td>' +
    '<td class="c"><span class="badge ' + (p.status === 'received' ? 'green' : 'gold') + '">' + (p.status === 'received' ? 'مستلمة' : 'طلبية') + '</span></td>' +
    '<td class="c">' + (p.status === 'received' ? '—' : '<button class="btn sm primary" data-recv="' + i + '">استلام</button>') + '</td></tr>').join('');
  const html = '<div class="panel grow"><div class="ph">المشتريات وطلبيات الموردين <span class="badge" style="margin-right:auto">' + list.length + '</span>' +
    '<button class="btn sm" data-newpo style="margin-right:8px">طلبية جديدة</button></div>' +
    '<div class="tbl-wrap"><table class="grid">' + cols([60,100,0,60,90,80,90]) + '><thead><tr><th>رقم</th><th>التاريخ</th><th>المورد</th><th>أصناف</th><th>الإجمالي</th><th class="c">الحالة</th><th class="c">—</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="7"><div class="empty">مفيش طلبيات لسه — اعمل طلبية من شاشة النواقص</div></td></tr>') + '</tbody></table></div>' +
    '<div class="pf"><span class="mini">«استلام» بيحوّل الطلبية لمخزون: بتدخل رقم التشغيلة والصلاحية وبتتضاف للأصناف.</span></div></div>';
  return {
    html,
    shortcuts: [['F5', 'طلبية جديدة'], ['Alt+4', 'النواقص'], ['Alt+1', 'البيع']],
    after() {
      $('[data-newpo]').onclick = () => { S.ui.screen = 'po'; S.ui.po = null; render(); };
      $$('[data-recv]').forEach(b => b.onclick = () => receivePO(+b.dataset.recv));
    }
  };
};

function receivePO(i) {
  const po = S.data.purchases[i]; if (!po) return;
  modal({
    title: 'استلام الطلبية ' + po.no, width: 620,
    body: '<div class="mini" style="margin-bottom:6px">اكتب رقم التشغيلة والصلاحية لكل صنف — الكمية اللي هتتضاف للمخزون.</div>' +
      '<table class="grid">' + cols([0,70,100,120]) + '><thead><tr><th>الصنف</th><th class="c">الكمية</th><th>التشغيلة</th><th>الصلاحية</th></tr></thead><tbody>' +
      po.lines.map((l, j) => '<tr><td>' + esc(l.name) + '</td><td class="c"><input class="num" data-q="' + j + '" value="' + l.qty + '" style="width:60px;height:24px;text-align:center"></td>' +
        '<td><input data-b="' + j + '" placeholder="B0000" style="height:24px"></td><td><input type="date" data-e="' + j + '" value="' + ymd(new Date(Date.now() + 365 * 86400000)) + '" style="height:24px"></td></tr>').join('') +
      '</tbody></table>',
    footer: '<button class="btn primary" data-ok>استلام وإضافة للمخزون</button><button class="btn" data-close>إلغاء</button>',
    onMount(m, close) {
      $('[data-ok]', m).onclick = () => {
        po.lines.forEach((l, j) => {
          const q = num($('[data-q="' + j + '"]', m).value), b = $('[data-b="' + j + '"]', m).value.trim() || ('B' + Math.floor(1000 + Math.random() * 8999)), e = $('[data-e="' + j + '"]', m).value;
          if (!q) return;
          S.data.batches.push({ id: uid('bt'), itemId: l.itemId, batch: b, expiry: e, qty: q, price: (DB.item(l.itemId) || {}).price || 0 });
        });
        po.status = 'received'; po.receivedAt = nowISO();
        const sup = S.data.accounts.find(a => a.name === (S.data.suppliers.find(s => s.id === po.supplierId) || {}).name);
        if (sup) sup.balance = (sup.balance || 0) - po.total;
        Store.save(); close(); render(); toast('تم استلام الطلبية ودخلت المخزون', 'ok');
      };
    }
  });
}
