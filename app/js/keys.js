/* ===== HM Fly — global keyboard shortcuts ===== */
const NAVKEYS = { '1': 'cashier', '2': 'items', '3': 'stock', '4': 'shortages', '5': 'accounts', '6': 'reports', '7': 'settings', '8': 'orders', '9': 'classes' };

document.addEventListener('keydown', e => {
  if (!S.session.userId) return;
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
  const modalOpen = !!document.querySelector('.mask');
  if (e.altKey && NAVKEYS[e.key]) { e.preventDefault(); go(NAVKEYS[e.key]); return; }
  if (modalOpen) { if (e.key === 'Escape') { const m = document.querySelector('.mask'); if (m) m.remove(); } return; }
  if (e.key === 'Escape' && S.ui.screen === 'classes' && S.ui.classSel) { e.preventDefault(); S.ui.classSel = ''; S.ui.classQuery = ''; render(); return; }
  if (e.key === 'F1') { e.preventDefault(); go('cashier'); return; }
  if (e.key === 'F5' && S.ui.screen === 'stock') { e.preventDefault(); batchDialog(); return; }
  if (e.key === 'F5' && S.ui.screen === 'items') { e.preventDefault(); newItem(); return; }
  if (e.key === 'F6' && S.ui.screen === 'cashier') {
    e.preventDefault();
    const sub = S.ui.cart.reduce((a, l) => a + l.price * l.qty, 0);
    modal({
      title: 'خصم على الفاتورة', width: 400,
      body: '<div class="field"><label>الخصم بالنسبة المئوية %</label><input id="dsc" class="num" value="' + (S.ui.discountPct || 0) + '" style="text-align:center;font-size:18px"></div>' +
        '<div class="tot-row" style="margin-top:8px"><span>قيمة الخصم</span><b class="num" id="dscval">0.00</b></div>' +
        '<div class="tot-row"><span>الصافي بعد الخصم</span><b class="num" id="dscnet">' + fmt(sub) + '</b></div>' +
        '<div class="mini">إجمالي الفاتورة ' + fmt(sub) + ' ج.م</div>',
      footer: '<button class="btn primary" data-ok>تطبيق</button><button class="btn" data-clr>مسح الخصم</button><button class="btn" data-close>إلغاء</button>',
      onMount(m, close) {
        const inp = $('#dsc', m);
        const upd = () => {
          const p2 = Math.max(0, Math.min(100, num(inp.value)));
          const amt = Math.round(sub * p2) / 100;
          $('#dscval', m).textContent = fmt(amt) + ' ج.م';
          $('#dscnet', m).textContent = fmt(sub - amt) + ' ج.م';
        };
        inp.oninput = upd; upd(); setTimeout(() => { inp.focus(); inp.select(); }, 40);
        $('[data-ok]', m).onclick = () => { S.ui.discountPct = Math.max(0, Math.min(100, num(inp.value))); close(); render(); };
        $('[data-clr]', m).onclick = () => { S.ui.discountPct = 0; close(); render(); };
      }
    });
    return;
  }
  if (e.key === 'F3' && S.ui.screen === 'cashier') { e.preventDefault(); customerPick('insurance'); return; }
  if (e.key === 'F4' && S.ui.screen === 'cashier') { e.preventDefault(); paymentDialog(); return; }
  if (e.key === 'F8' && S.ui.screen === 'cashier') { e.preventDefault(); holdCart(); return; }
  if (e.key === 'F9' && S.ui.screen === 'cashier') { e.preventDefault(); recallCart(); return; }
  if (e.key === 'F9' && S.ui.screen === 'shortages') { e.preventDefault(); go('po'); return; }
  if (e.ctrlKey && (e.key === 'r' || e.key === 'R') && S.ui.screen === 'cashier') { e.preventDefault(); returnDialog(); return; }
  if (e.ctrlKey && (e.key === 's' || e.key === 'S') && S.ui.screen === 'items') { e.preventDefault(); saveItemCard(); return; }
  if (e.ctrlKey && (e.key === 's' || e.key === 'S') && S.ui.screen === 'po') { e.preventDefault(); savePO(); return; }
  if (e.key === 'Escape' && S.ui.screen === 'cashier' && !typing) { e.preventDefault(); S.ui.cart = []; S.ui.discount = 0; render(); return; }
  if (e.key === 'F2') { e.preventDefault(); const el = $('#scan') || $('#iq') || $('#sq'); if (el) el.focus(); return; }
  if (e.key === 'F7' && S.ui.screen === 'stock') { e.preventDefault(); toast('اختار تشغيلة واضغط تعديل', 'bad'); return; }
  if (e.key === 'F7' && S.ui.screen === 'shifts') { e.preventDefault(); const a = $('#actual'); if (a) { a.focus(); a.select(); } return; }
  if (e.ctrlKey && (e.key === 'e' || e.key === 'E') && S.ui.screen === 'shifts') { e.preventDefault(); const b = $('[data-close-shift]'); if (b) b.click(); return; }
});
