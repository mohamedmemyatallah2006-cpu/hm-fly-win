/* ===== وضع العرض — تشغيل/إيقاف/استرجاع ===== */
const DEMO_BK = 'hmfly.predemo.v1';
/* النسخة الاحتياطية بتتحفظ في ملف جوه مجلد بيانات البرنامج (Electron)، وبـ localStorage لو شغال في المتصفح */
async function demoBackupWrite(obj) {
  const json = JSON.stringify(obj);
  if (window.hmfly && window.hmfly.demoBackup) {
    try { if (await window.hmfly.demoBackup.write(json)) return true; } catch (e) {}
  }
  try { localStorage.setItem(DEMO_BK, json); return true; } catch (e) { return false; }
}
async function demoBackupRead() {
  let raw = null;
  if (window.hmfly && window.hmfly.demoBackup) { try { raw = await window.hmfly.demoBackup.read(); } catch (e) {} }
  if (!raw) { try { raw = localStorage.getItem(DEMO_BK); } catch (e) {} }
  if (!raw) return null;
  try { const d = JSON.parse(raw); return d && Array.isArray(d.items) ? d : null; } catch (e) { return null; }
}
async function demoBackupClear() {
  if (window.hmfly && window.hmfly.demoBackup) { try { await window.hmfly.demoBackup.clear(); } catch (e) {} }
  try { localStorage.removeItem(DEMO_BK); } catch (e) {}
}

async function startDemoMode() {
  const cur = S.data;
  const saved = await demoBackupWrite(cur);
  if (!saved) { toast('مش قادر أحفظ نسخة احتياطية من بياناتك — وضع العرض اتلغى عشان بياناتك متضيعش', 'bad'); return; }
  const d = demoData();
  const mine = (cur.users || []).filter(u => !/^du-/.test(u.id)).map(u => Object.assign({}, u, { role: 'مدير', can: { reports: 1, settings: 1, price: 1, discount: 1, delete: 1, accounts: 1 } }));
  d.users = mine.concat(d.users);
  d.settings.license = Object.assign({}, cur.settings.license);
  if (!S.session.userId || !d.users.some(u => u.id === S.session.userId)) S.session.userId = d.users[0].id;
  S.session.shiftId = (d.shifts.find(s => s.status === 'open') || {}).id || null;
  S.data = d;
  Store.save(); S.ui.setTab = 'demo'; render();
  toast('وضع العرض شغال — البيانات تجريبية', 'ok');
}

async function stopDemoMode() {
  const st = S.data.settings;
  const bk = await demoBackupRead();
  let owner = (S.data.users || []).filter(u => !/^du-/.test(u.id));
  if (!owner.length && bk && Array.isArray(bk.users)) owner = bk.users.filter(u => !/^du-/.test(u.id));
  if (!owner.length) owner = (S.data.users || []).slice(0, 1);
  const pharm = (bk && bk.settings && bk.settings.pharmacy) ? bk.settings.pharmacy : { name: '', branch: '', phone: '', address: '', taxId: '', crn: '' };
  const lic = (bk && bk.settings && bk.settings.license) ? bk.settings.license : st.license;
  S.data = emptyData({ license: lic, pharmacy: pharm, users: owner, settings: { ui: st.ui, drugClasses: st.drugClasses, drugClassNotes: st.drugClassNotes, print: st.print, pos: st.pos } });
  S.session.shiftId = null;
  Store.save(); S.ui.setTab = 'demo'; render();
  toast('اتوقف وضع العرض — البرنامج فاضي', 'ok');
}

async function restoreDemoBackup() {
  const bk = await demoBackupRead();
  if (!bk || !Array.isArray(bk.items)) { toast('مفيش نسخة محفوظة', 'bad'); return; }
  S.data = bk;
  await demoBackupClear();
  S.session.shiftId = (S.data.shifts.find(s => s.status === 'open') || {}).id || null;
  Store.save(); S.ui.setTab = 'demo'; render();
  toast('رجعت بياناتك اللي قبل العرض', 'ok');
}

/* ===== HM Fly — settings ===== */
Screens.settings = function () {
  const tab = S.ui.setTab || 'pharm';
  const st = S.data.settings;
  const tabs = [['pharm', 'بيانات الصيدلية'], ['print', 'الفاتورة والطباعة'], ['keys', 'الاختصارات'], ['users', 'المستخدمون والصلاحيات'], ['backup', 'النسخ الاحتياطي'], ['demo', 'وضع العرض'], ['lic', 'الترخيص والتفعيل'], ['theme', 'المظهر'], ['about', 'حول البرنامج']];
  let body = '';
  if (tab === 'pharm') {
    body = '<div class="panel"><div class="ph">بيانات الصيدلية</div><div class="pb" style="padding:10px">' +
      '<div class="grid2"><div class="field"><label>اسم الصيدلية</label><input id="s-name" value="' + esc(st.pharmacy.name) + '"></div>' +
      '<div class="field"><label>الفرع</label><input id="s-branch" value="' + esc(st.pharmacy.branch) + '"></div>' +
      '<div class="field"><label>الهاتف</label><input id="s-phone" class="num" value="' + esc(st.pharmacy.phone) + '"></div>' +
      '<div class="field"><label>السجل التجاري</label><input id="s-crn" class="num" value="' + esc(st.pharmacy.crn) + '"></div>' +
      '<div class="field" style="grid-column:1/-1"><label>العنوان</label><input id="s-address" value="' + esc(st.pharmacy.address) + '"></div>' +
      '<div class="field" style="grid-column:1/-1"><label>الرقم الضريبي</label><input id="s-tax" class="num" value="' + esc(st.pharmacy.taxId) + '"></div></div>' +
      '<div class="grid3" style="margin-top:10px"><div class="field"><label>تنبيه انتهاء الصلاحية (يوم)</label><input id="s-exp" class="num" value="' + st.pos.expiryWarnDays + '"></div>' +
      '<div class="field"><label>السماح بالبيع بالسالب</label><select id="s-neg"><option value="0"' + (!st.pos.allowNegative ? ' selected' : '') + '>لا</option><option value="1"' + (st.pos.allowNegative ? ' selected' : '') + '>نعم</option></select></div>' +
      '<div class="field"><label>نسبة الضريبة الافتراضية %</label><input id="s-taxr" class="num" value="' + st.pos.defaultTax + '"></div></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn primary" data-save-pharm>حفظ <kbd>Ctrl+S</kbd></button></div></div></div>';
  } else if (tab === 'print') {
    body = '<div class="panel"><div class="ph">الفاتورة والطباعة</div><div class="pb" style="padding:10px">' +
      '<div class="grid2"><div class="field"><label>نوع الفاتورة</label><select><option>حرارية 80 مم</option><option>حرارية 58 مم</option><option>A4</option></select></div>' +
      '<div class="field"><label>الطابعة</label><select><option>' + esc(st.print.printer) + '</option><option>Microsoft Print to PDF</option></select></div>' +
      '<div class="field"><label>ترويسة الفاتورة</label><input value="' + esc(st.pharmacy.name + ' — ' + st.pharmacy.branch) + '"></div>' +
      '<div class="field"><label>تذييل الفاتورة</label><input id="s-footer" value="' + esc(st.print.footer) + '"></div>' +
      '<div class="field"><label>عدد النسخ</label><input id="s-copies" class="num" value="' + st.print.copies + '"></div>' +
      '<div class="field"><label>محتوى الطباعة</label><select><option>فاتورة + باركود الصنف</option><option>فاتورة فقط</option></select></div></div>' +
      '<div style="display:flex;gap:14px;margin-top:10px;font-size:12px">' +
      '<label><input type="checkbox" ' + (st.print.showCompany ? 'checked' : '') + '> إظهار اسم الشركة والتشغيلة</label>' +
      '<label><input type="checkbox" ' + (st.print.showExpiry ? 'checked' : '') + '> إظهار تاريخ الصلاحية</label>' +
      '<label><input type="checkbox" ' + (st.print.showCashier ? 'checked' : '') + '> إظهار اسم الكاشير</label></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn primary" data-save-print>حفظ <kbd>Ctrl+S</kbd></button>' +
      '<button class="btn" data-testprint>تجربة طباعة <kbd>Ctrl+P</kbd></button><button class="btn" data-reset-print>استعادة الافتراضي</button></div></div></div>';
  } else if (tab === 'users') {
    body = '<div class="panel grow"><div class="ph">المستخدمون والصلاحيات <span class="badge" style="margin-right:auto">' + S.data.users.length + '</span>' +
      '<button class="btn sm primary" data-adduser style="margin-right:8px">مستخدم جديد</button></div>' +
      '<div class="tbl-wrap"><table class="grid">' + cols([0,90,80,80,80,80,80,110]) + '><thead><tr><th>الاسم</th><th>الدور</th><th class="c">التقارير</th><th class="c">الإعدادات</th><th class="c">تعديل السعر</th><th class="c">الخصم</th><th class="c">حذف سطر</th><th class="c">—</th></tr></thead><tbody>' +
      S.data.users.map(u => '<tr><td><b>' + esc(u.name) + '</b></td><td>' + esc(u.role) + '</td>' +
        ['reports', 'settings', 'price', 'discount', 'delete'].map(k => '<td class="c">' + (u.can[k] ? '✔' : '—') + '</td>').join('') +
        '<td class="c"><button class="btn sm" data-pin="' + u.id + '">كلمة المرور</button></td></tr>').join('') +
      '</tbody></table></div><div class="pf"><span class="mini">الكاشير بيبيع بس — مش بيشوف التقارير ولا الإعدادات ولا يعدّل سعر.</span></div></div>';
  } else if (tab === 'backup') {
    const last = S.data.meta.savedAt;
    body = '<div class="panel"><div class="ph">النسخ الاحتياطي</div><div class="pb" style="padding:10px">' +
      '<div class="tot-row"><span>آخر حفظ للبيانات</span><b class="num">' + dstr(last) + ' ' + tstr(last) + '</b></div>' +
      '<div class="tot-row"><span>حجم البيانات</span><b class="num">' + Math.round(JSON.stringify(S.data).length / 1024) + ' KB</b></div>' +
      '<div class="tot-row"><span>مكان البيانات</span><span class="mini num">' + esc((window.hmfly && window.hmfly.dataPath) ? window.hmfly.dataPath : 'متصفح — localStorage') + '</span></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn primary" data-export>نسخة احتياطية على الجهاز</button>' +
      '<button class="btn" data-import>استرجاع من ملف</button><button class="btn danger" data-reset>مسح كل البيانات والبدء من جديد</button></div>' +
      '<div class="mini" style="margin-top:10px">النسخة بتتحفظ تلقائي مع كل عملية. الملف بيطلع JSON تقدر تحفظه على فلاشة أو تبعته لنفسك.</div></div></div>';
  } else if (tab === 'demo') {
    const on = !!(S.data.meta && S.data.meta.demo);
    const c = {
      items: S.data.items.length, suppliers: S.data.suppliers.length,
      customers: S.data.accounts.filter(a => a.type === 'customer').length, ins: S.data.accounts.filter(a => a.type === 'ins').length,
      invoices: S.data.invoices.length, shifts: S.data.shifts.length,
      purchases: (S.data.purchases || []).length, expenses: (S.data.expenses || []).length
    };
    body = '<div class="panel"><div class="ph">وضع العرض</div><div class="pb" style="padding:10px">' +
      '<div class="tot-row"><span>حالة وضع العرض</span><span class="badge ' + (on ? 'gold' : 'green') + '">' + (on ? 'شغال — بيانات تجريبية' : 'مقفول') + '</span></div>' +
      '<div class="mini" style="margin:8px 0 10px">وضع العرض بيحمّل صيدلية كاملة ببيانات تجريبية — أصناف لكل نوع علاج، موردين وأرصدتهم، عملاء وشركات تأمين، فواتير آخر 30 يوم، ورديات، طلبيات، ومصروفات — عشان أي حد يشوف البرنامج شغال. البيانات دي مش حقيقية، ومكتوب «وضع العرض — بيانات تجريبية» في الشريط فوق طول ما هو شغال. البرنامج عند العميل بيفتح فاضي، ووضع العرض بتشغّله انت بنفسك من هنا.</div>' +
      (on ? '<div class="tbl-wrap"><table class="grid">' + cols([0,90]) + '><tbody>' +
        [['أصناف', c.items], ['موردين', c.suppliers], ['عملاء', c.customers], ['شركات تأمين', c.ins], ['فواتير', c.invoices], ['ورديات', c.shifts], ['طلبيات', c.purchases], ['مصروفات', c.expenses]]
          .map(r => '<tr><td>' + r[0] + '</td><td class="num">' + r[1] + '</td></tr>').join('') + '</tbody></table></div>' : '') +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' +
      (on ? '<button class="btn danger" data-demo-off>إيقاف وضع العرض ومسح بياناته</button>' : '<button class="btn primary" data-demo-on>تشغيل وضع العرض</button>') +
      '<button class="btn" data-demo-back>استرجاع بياناتي قبل العرض</button>' +
      '</div>' +
      '<div class="mini" style="margin-top:10px">لما تشغّل وضع العرض بنحفظ نسخة من بياناتك الحالية على نفس الجهاز، وتقدر ترجعها بـ«استرجاع بياناتي قبل العرض». «إيقاف وضع العرض» بيمسح بيانات العرض ويسيب الترخيص وبيانات الصيدلية وصاحب الصيدلية بس.</div></div></div>';
  } else if (tab === 'lic') {
    body = '<div class="panel"><div class="ph">الترخيص والتفعيل</div><div class="pb" style="padding:10px">' +
      '<div class="tot-row"><span>اسم المرخَّص له</span><b>' + esc(st.license.owner) + '</b></div>' +
      '<div class="tot-row"><span>الجهاز</span><span>' + esc(st.license.device || '—') + '</span></div>' +
      '<div class="tot-row"><span>رقم الرخصة</span><b class="num">' + esc(st.license.code || '—') + '</b></div>' +
      '<div class="tot-row"><span>سارية حتى</span><b class="num">' + (st.license.expires ? dstr(st.license.expires) : '—') + '</b></div>' +
      '<div class="tot-row"><span>حالة الترخيص</span><span class="badge ' + (S.lic.ok ? 'green' : 'red') + '">' + (S.lic.ok ? 'مفعّل' : 'غير مفعّل') + '</span></div>' +
      '<div class="field" style="margin-top:12px"><label>تجديد / تغيير الكود</label><input id="l-code" class="num" style="text-align:left" placeholder="HMFLY-XXXX-XXXX-XXXX"></div>' +
      '<div class="grid2" style="margin-top:8px"><button class="btn primary" data-act>تفعيل الكود</button><button class="btn" data-copy>نسخ رقم الرخصة</button></div>' +
      '<div class="mini" style="margin-top:10px">الكود بيشتغل أوفلاين. لو البرنامج اتوصل بالنت بيتأكد من قائمة الأكواد على السيرفر — لو الاشتراك متوقف بيتقفل عند العميل.</div></div></div>';
  } else if (tab === 'keys') {
    body = '<div class="panel grow"><div class="ph">الاختصارات</div><div class="tbl-wrap"><table class="grid">' + cols([90,0,200]) + '><thead><tr><th>الاختصار</th><th>الوظيفة</th><th>الشاشة</th></tr></thead><tbody>' +
      [['F1', 'البيع', 'كل الشاشات'], ['Alt+2', 'الأصناف', 'كل الشاشات'], ['Alt+3', 'المخزون', 'كل الشاشات'], ['Alt+4', 'النواقص', 'كل الشاشات'],
       ['Alt+5', 'الحسابات', 'كل الشاشات'], ['Alt+6', 'التقارير', 'كل الشاشات'], ['Alt+7', 'الإعدادات', 'كل الشاشات'],
       ['F2', 'بحث', 'البيع / الأصناف / المخزون'], ['F3', 'العميل', 'البيع'], ['F4', 'دفع', 'البيع'], ['F6', 'خصم', 'البيع'],
       ['F7', 'تعديل كمية', 'البيع / المخزون'], ['F8', 'تعليق الفاتورة', 'البيع'], ['F9', 'استرجاع / جلب النواقص', 'البيع / النواقص'],
       ['Ctrl+S', 'حفظ', 'الأصناف / الطلبية / الإعدادات'], ['Ctrl+P', 'طباعة', 'الفاتورة / الملصق / التقرير'], ['Ctrl+R', 'مرتجع بيع', 'البيع'], ['Esc', 'إلغاء / رجوع', 'كل الشاشات']]
        .map(r => '<tr><td><kbd style="background:#efe0ba;border:1px solid #d9c79b;border-radius:3px;padding:1px 5px">' + r[0] + '</kbd></td><td>' + r[1] + '</td><td class="mini">' + r[2] + '</td></tr>').join('') +
      '</tbody></table></div></div>';
  } else if (tab === 'theme') {
    const cur = themeId();
    body = '<div class="panel"><div class="ph">المظهر</div><div class="pb" style="padding:12px">' +
      '<div class="mini">اختار مظهر البرنامج — الألوان بتتطبق على كل الشاشات وبتتحفظ مع الإعدادات.</div>' +
      '<div class="theme-grid">' + THEMES.map(t =>
        '<div class="theme-card ' + (cur === t.id ? 'on' : '') + '" data-theme="' + t.id + '">' +
        '<div class="tn">' + esc(t.name) + (cur === t.id ? ' ✓' : '') + '</div>' +
        '<div class="sw">' + t.sw.map(c => '<i style="background:' + c + '"></i>').join('') + '</div>' +
        '<div class="td">' + esc(t.desc) + '</div></div>').join('') + '</div>' +
      '<div class="mini" style="margin-top:12px">المظهر الحالي: <b>' + esc((THEMES.find(t => t.id === cur) || THEMES[0]).name) + '</b></div>' +
      '</div></div>';
  } else {
    body = '<div class="panel"><div class="ph">حول البرنامج</div><div class="pb" style="padding:12px;font-size:12.5px;line-height:2">' +
      '<div><b>HM Fly</b> — برنامج إدارة الصيدليات</div><div>الإصدار ' + APP_VERSION + '</div>' +
      '<div>برمجة وتطوير: محمد ميمي عطالله</div><div>© 2026 — كل الحقوق محفوظة</div>' +
      '<div class="mini" style="margin-top:8px">للاشتراك والدعم: واتساب +20 101 170 3980</div></div></div>';
  }

  const html = '<div class="row grow"><div class="col" style="width:200px;flex:0 0 200px"><div class="panel grow"><div class="ph">الإعدادات</div>' +
    '<div class="pb" style="padding:8px"><div class="side-tabs">' +
    tabs.map(t => '<button class="' + (tab === t[0] ? 'on' : '') + '" data-stab="' + t[0] + '">' + t[1] + '</button>').join('') +
    '</div></div></div></div><div class="col grow">' + body + '</div></div>';
  return {
    html,
    shortcuts: [['Ctrl+S', 'حفظ'], ['Ctrl+P', 'تجربة طباعة'], ['Tab', 'الحقل التالي'], ['Alt+1', 'البيع']],
    after() {
      $$('[data-stab]').forEach(b => b.onclick = () => { S.ui.setTab = b.dataset.stab; render(); });
      $$('[data-theme]').forEach(c => c.onclick = () => { setTheme(c.dataset.theme); render(); toast('اتغير المظهر', 'ok'); });
      const sp = $('[data-save-pharm]');
      if (sp) sp.onclick = () => {
        Object.assign(st.pharmacy, { name: $('#s-name').value.trim(), branch: $('#s-branch').value.trim(), phone: $('#s-phone').value.trim(), crn: $('#s-crn').value.trim(), address: $('#s-address').value.trim(), taxId: $('#s-tax').value.trim() });
        st.pos.expiryWarnDays = num($('#s-exp').value); st.pos.allowNegative = $('#s-neg').value === '1'; st.pos.defaultTax = num($('#s-taxr').value);
        Store.save(); render(); toast('تم حفظ بيانات الصيدلية', 'ok');
      };
      const spr = $('[data-save-print]');
      if (spr) spr.onclick = () => { st.print.footer = $('#s-footer').value; st.print.copies = num($('#s-copies').value); Store.save(); toast('تم حفظ إعدادات الطباعة', 'ok'); };
      const tp = $('[data-testprint]'); if (tp) tp.onclick = () => printHtml('<div style="text-align:center"><b>' + esc(st.pharmacy.name) + '</b><br>فاتورة تجريبية<br>HM Fly ' + APP_VERSION + '</div>');
      $$('[data-pin]').forEach(b => b.onclick = () => {
        const u = DB.user(b.dataset.pin);
        modal({
          title: 'كلمة مرور ' + u.name, width: 380,
          body: '<div class="field"><label>كلمة المرور الجديدة</label><input id="np" class="num" value="' + u.pin + '"></div>',
          footer: '<button class="btn primary" data-ok>حفظ</button><button class="btn" data-close>إلغاء</button>',
          onMount(m, close) { $('[data-ok]', m).onclick = () => { u.pin = $('#np', m).value.trim() || u.pin; S.data.meta.pinChanged = true; Store.save(); close(); toast('اتغيرت كلمة المرور', 'ok'); }; }
        });
      });
      const au = $('[data-adduser]'); if (au) au.onclick = () => {
        modal({
          title: 'مستخدم جديد', width: 420,
          body: '<div class="field"><label>الاسم</label><input id="un"></div><div class="field"><label>الدور</label><select id="ur"><option>كاشير</option><option>صيدلي</option><option>مدير</option></select></div>' +
            '<div class="field"><label>كلمة المرور</label><input id="up" class="num" value="0000"></div>',
          footer: '<button class="btn primary" data-ok>حفظ</button><button class="btn" data-close>إلغاء</button>',
          onMount(m, close) { $('[data-ok]', m).onclick = () => {
            const role = $('#ur', m).value;
            S.data.users.push({ id: uid('u'), name: $('#un', m).value.trim() || 'مستخدم', role, pin: $('#up', m).value,
              can: { reports: role !== 'كاشير' ? 1 : 0, settings: role === 'مدير' ? 1 : 0, price: role !== 'كاشير' ? 1 : 0, discount: 1, delete: role !== 'كاشير' ? 1 : 0, accounts: role !== 'كاشير' ? 1 : 0 } });
            Store.save(); close(); render(); toast('اتضاف المستخدم', 'ok');
          }; }
        });
      };
      const ex = $('[data-export]'); if (ex) ex.onclick = async () => {
        const json = JSON.stringify(S.data, null, 1);
        if (window.hmfly && window.hmfly.exportData) { const r = await window.hmfly.exportData(json); toast(r ? 'اتحفظت النسخة' : 'اتلغى الحفظ', r ? 'ok' : 'bad'); }
        else { const a = document.createElement('a'); a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(json); a.download = 'hmfly-backup-' + ymd(new Date()) + '.json'; a.click(); toast('اتنزلت النسخة', 'ok'); }
      };
      const im = $('[data-import]'); if (im) im.onclick = () => {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json';
        inp.onchange = () => {
          const f = inp.files[0]; if (!f) return;
          const rd = new FileReader();
          rd.onload = () => { try { const d = JSON.parse(rd.result); if (!d.items) throw 0; S.data = d; Store.save(); render(); toast('تم استرجاع النسخة', 'ok'); } catch (e) { toast('الملف مش نسخة صحيحة', 'bad'); } };
          rd.readAsText(f);
        };
        inp.click();
      };
      const rs = $('[data-reset]'); if (rs) rs.onclick = () => confirmBox('مسح كل البيانات', 'هتتمسح الأصناف والمخزون والفواتير والحسابات والموردين والورديات كلها، والبرنامج يفتح فاضي من غير أي بيانات — الترخيص وبيانات الصيدلية والمستخدمين هيفضلوا. متأكد؟', () => {
        const st = S.data.settings;
        S.data = emptyData({ license: st.license, pharmacy: st.pharmacy, users: S.data.users, settings: { ui: st.ui, drugClasses: st.drugClasses, drugClassNotes: st.drugClassNotes, print: st.print, pos: st.pos } });
        Store.save(); S.session.userId = null; showLogin(); toast('اتمسحت كل البيانات — البرنامج فاضي دلوقتي', 'ok');
      }, 'امسح كل حاجة');
      const don = $('[data-demo-on]');
      if (don) don.onclick = () => confirmBox('تشغيل وضع العرض', 'هنحمّل بيانات تجريبية كاملة للعرض، وبياناتك الحالية بتتحفظ نسخة على الجهاز قبلها. تكمل؟', () => startDemoMode(), 'شغّل وضع العرض');
      const doff = $('[data-demo-off]');
      if (doff) doff.onclick = () => confirmBox('إيقاف وضع العرض', 'بيانات العرض هتتمسح والبرنامج يرجع فاضي — الترخيص وبيانات الصيدلية وصاحب الصيدلية بس. تكمل؟', () => stopDemoMode(), 'إيقاف ومسح');
      const dbk = $('[data-demo-back]');
      if (dbk) dbk.onclick = () => confirmBox('استرجاع بياناتك', 'هنرجّع البيانات اللي كانت على الجهاز قبل ما تشغّل وضع العرض.', () => restoreDemoBackup(), 'استرجاع');
      const ac = $('[data-act]'); if (ac) ac.onclick = async () => {
        const code = $('#l-code').value.trim();
        const chk = await checkCode(code, null);
        if (!chk.ok) { toast(chk.msg, 'bad'); return; }
        st.license.code = code.toUpperCase(); st.license.expires = chk.expires; Store.save();
        const ok = await licenseGate(); toast(ok ? 'تم التفعيل حتى ' + dstr(chk.expires) : S.lic.msg, ok ? 'ok' : 'bad'); render();
      };
      const cp = $('[data-copy]'); if (cp) cp.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(st.license.code || ''); toast('اتنسخ رقم الرخصة', 'ok'); };
    }
  };
};
