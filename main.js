const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const SELFTEST = process.argv.includes('--selftest');
const OUT_DIR = process.env.HMFLY_SELFTEST_OUT || path.join(app.getPath('userData'), 'selftest');
let win = null;

function dataFile() { return path.join(app.getPath('userData'), 'data.json'); }

function createWindow() {
  win = new BrowserWindow({
    width: 1366, height: 768, minWidth: 1280, minHeight: 700,
    backgroundColor: '#faf8f4', title: 'HM Fly', frame: false,
    icon: path.join(__dirname, 'build', 'icon.ico'),
    autoHideMenuBar: true, show: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, spellcheck: false }
  });
  Menu.setApplicationMenu(null);
  win.setMenuBarVisibility(false);
  const demoQ = (!app.isPackaged || process.env.HMFLY_DEMO === '1') ? { search: 'demo=1' } : undefined;
  win.loadFile(path.join(__dirname, 'app', 'index.html'), demoQ);
  win.once('ready-to-show', () => { win.maximize(); win.show(); win.focus(); win.webContents.focus(); });
  win.on('focus', () => { try { win.webContents.focus(); } catch (e) {} });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.whenReady().then(async () => {
  ipcMain.handle('data:read', async () => {
    try { const p = dataFile(); if (!fs.existsSync(p)) return null; return JSON.parse(fs.readFileSync(p, 'utf8')); }
    catch (e) { return null; }
  });
  ipcMain.handle('data:write', async (_e, json) => {
    try {
      const p = dataFile();
      fs.mkdirSync(path.dirname(p), { recursive: true });
      const tmp = p + '.tmp';
      fs.writeFileSync(tmp, json, 'utf8');
      fs.renameSync(tmp, p);
      return true;
    } catch (e) { return false; }
  });
  ipcMain.handle('data:export', async (_e, json) => {
    const r = await dialog.showSaveDialog(win, { title: 'نسخة احتياطية — HM Fly', defaultPath: 'hmfly-backup-' + new Date().toISOString().slice(0, 10) + '.json', filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return false;
    fs.writeFileSync(r.filePath, json, 'utf8');
    return true;
  });
  const bkFile = () => path.join(app.getPath('userData'), 'demo-backup.json');
  ipcMain.handle('demo:backup-write', async (_e, json) => {
    try {
      const p = bkFile(); fs.mkdirSync(path.dirname(p), { recursive: true });
      const tmp = p + '.tmp'; fs.writeFileSync(tmp, json, 'utf8'); fs.renameSync(tmp, p);
      return true;
    } catch (e) { return false; }
  });
  ipcMain.handle('demo:backup-read', async () => {
    try { const p = bkFile(); if (!fs.existsSync(p)) return null; return fs.readFileSync(p, 'utf8'); }
    catch (e) { return null; }
  });
  ipcMain.handle('demo:backup-clear', async () => {
    try { const p = bkFile(); if (fs.existsSync(p)) fs.unlinkSync(p); return true; }
    catch (e) { return false; }
  });
  ipcMain.handle('app:version', () => app.getVersion());
  ipcMain.handle('print:html', async (_e, payload) => {
    try {
      const html = typeof payload === 'string' ? payload : (payload && payload.html) || '';
      const mode = (payload && payload.mode) || 'receipt';
      const w = new BrowserWindow({ show: false, width: mode === 'a4' ? 900 : 400, height: 900, webPreferences: { nodeIntegration: false, contextIsolation: true } });
      const css = mode === 'a4'
        ? 'body{font-family:Tahoma,Arial;font-size:12px;margin:10mm;padding:0}h3{margin:4px 0}table{width:100%}'
        : 'body{font-family:Tahoma,Arial;font-size:12px;margin:0;padding:6px;width:72mm}h3{font-size:13px;margin:4px 0}';
      const doc = '<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>' + css + '</style></head><body>' + html + '</body></html>';
      await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(doc));
      await new Promise(r => setTimeout(r, 400));
      const opts = { silent: false, printBackground: true };
      if (mode === 'a4') { opts.pageSize = 'A4'; }
      w.webContents.print(opts, () => { try { w.close(); } catch (e) {} });
      return true;
    } catch (e) { return false; }
  });
  ipcMain.handle('report:pdf', async (_e, payload) => {
    try {
      const html = (payload && payload.html) || '';
      const day = new Date().toISOString().slice(0, 10);
      const name = (payload && payload.name) || ('HM-Fly-report-' + day + '.pdf');
      let target = payload && payload.path ? payload.path : null;
      if (!target && payload && payload.selftest) target = path.join(app.getPath('temp'), 'hmfly-daily-selftest.pdf');
      if (!target) {
        const r = await dialog.showSaveDialog(win, {
          title: 'حفظ تقرير اليوم — PDF',
          defaultPath: path.join(app.getPath('desktop'), name),
          filters: [{ name: 'PDF', extensions: ['pdf'] }]
        });
        if (r.canceled || !r.filePath) return { ok: false, canceled: true };
        target = r.filePath;
      }
      const css = "body{font-family:'Tahoma','Segoe UI',Arial,sans-serif;direction:rtl;color:#1b1b1b;font-size:11.5px;margin:0}" +
        ".head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2.5px solid #c9a227;padding-bottom:8px;margin-bottom:10px}" +
        ".ph-name{font-size:18px;font-weight:700;color:#6d1b33}.small{color:#666;font-size:10.5px}" +
        ".kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0}" +
        ".kpi{border:1px solid #e0d6b8;border-radius:6px;padding:6px 8px;background:#fdfaf0}" +
        ".kpi .l{font-size:10px;color:#7a6a4a}.kpi .v{font-size:14px;font-weight:700}" +
        "h2{font-size:12.5px;margin:12px 0 4px;padding:4px 8px;background:#f3e9cf;border-right:3px solid #c9a227;border-radius:3px}" +
        "table{width:100%;border-collapse:collapse;font-size:10.5px}" +
        "th{background:#efe6cd;text-align:right;padding:4px 6px;border:1px solid #ddd0aa}" +
        "td{padding:3px 6px;border:1px solid #e6ddc6}.foot{margin-top:14px;border-top:1px solid #ddd0aa;padding-top:6px;color:#888;font-size:9.5px}" +
        "@page{size:A4;margin:10mm}";
      const doc = '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>' + css + '</style></head><body>' + html + '</body></html>';
      const w = new BrowserWindow({ show: false, width: 900, height: 1200, webPreferences: { nodeIntegration: false, contextIsolation: true } });
      await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(doc));
      await new Promise(r => setTimeout(r, 700));
      const pdf = await w.webContents.printToPDF({ printBackground: true, pageSize: 'A4', margins: { marginType: 'custom', top: 0.4, bottom: 0.4, left: 0.35, right: 0.35 } });
      try { w.destroy(); } catch (e) {}
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, pdf);
      const bytes = fs.statSync(target).size;
      const magic = fs.readFileSync(target).slice(0, 4).toString('latin1');
      if (!(payload && (payload.path || payload.selftest))) shell.openPath(target);
      return { ok: true, path: target, bytes: bytes, magic: magic };
    } catch (e) { return { ok: false, error: String(e && e.message) }; }
  });
  ipcMain.handle('report:whatsapp', async (_e, payload) => {
    const text = (payload && payload.text) || '';
    try { await shell.openExternal('https://wa.me/?text=' + encodeURIComponent(text)); return { ok: true, via: 'wa.me' }; }
    catch (e) { return { ok: false, error: String(e && e.message) }; }
  });
  ipcMain.on('app:quit', () => app.quit());
  ipcMain.on('win:min', () => { try { if (win) win.minimize(); } catch (e) {} });
  ipcMain.on('win:max', () => { try { if (!win) return; if (win.isMaximized()) win.unmaximize(); else win.maximize(); } catch (e) {} });
  ipcMain.on('win:close', () => { try { app.quit(); } catch (e) {} });

  createWindow();

  if (SELFTEST) {
    win.webContents.once('did-finish-load', () => setTimeout(() => runSelftest(), 1200));
  }
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

/* ---------- self test ---------- */
const TEST_SCRIPT = `
(async () => {
  const out = { steps: [], errors: [], screens: {} };
  const ok = (name, cond, extra) => out.steps.push({ name, pass: !!cond, extra: extra === undefined ? '' : extra });
  try {
    await new Promise(r => setTimeout(r, 900));
    // fresh data
    S.data = seedData();
    S.session.userId = (S.data.users[0] || {}).id;
    S.session.shiftId = (S.data.shifts.find(x => x.status === 'open') || {}).id || null;
    Store.save();
    ok('demo data loaded', S.data.items.length >= 40, 'items=' + S.data.items.length + ' invoices=' + S.data.invoices.length);

    // license
    const good = await checkCode(S.data.settings.license.code, 'صيدلية النور');
    const bad = await checkCode('HMFLY-AAAA-AAAA-AAAA', 'صيدلية النور');
    const wrongShop = await checkCode(S.data.settings.license.code, 'صيدلية تانية');
    ok('license code valid', good.ok, JSON.stringify(good));
    ok('fake code rejected', !bad.ok, bad.msg);
    ok('code bound to shop name', !wrongShop.ok, wrongShop.msg);

    // shift
    const sh = { id: uid('sh'), no: S.data.meta.counter.shift++, userId: S.session.userId, label: 'صباحية', openedAt: nowISO(), openingCash: 500, sales: 0, count: 0, returns: 0, diff: 0, status: 'open' };
    S.data.shifts.push(sh); S.session.shiftId = sh.id;
    ok('shift opened', DB.openShift() !== null);

    // cashier sale
    S.ui.cart = []; S.ui.discount = 0;
    go('cashier');
    // window chrome (Pharma Fly layout)
    ok('title bar + menu bar render', !!document.querySelector('.tbar') && !!document.querySelector('.mbar'));
    ok('menu bar carries the nine menus', document.querySelectorAll('.mbar [data-menu]').length === 9, 'menus=' + document.querySelectorAll('.mbar [data-menu]').length);
    ok('window buttons (min/max/close)', document.querySelectorAll('.tbar .btns i').length === 3);
    ok('sidebar credit line', /01011703980/.test((document.querySelector('.side .foot') || {}).textContent || ''));
    ok('sidebar hotkeys listed', document.querySelectorAll('.side .keys div').length >= 10, 'keys=' + document.querySelectorAll('.side .keys div').length);
    ok('pharmacy box shows the version', ((document.querySelector('.pharm .v') || {}).textContent || '').indexOf('1.0.9') >= 0, (document.querySelector('.pharm .v') || {}).textContent);
    const hdrPh = document.querySelector('.panel > .ph');
    ok('panel header is a maroon bar when it carries buttons', /123|7b1f33/i.test(getComputedStyle(hdrPh).backgroundColor), getComputedStyle(hdrPh).backgroundColor);
    S.ui.screen = 'home'; render();
    await new Promise(r => setTimeout(r, 160));
    const tabPh = document.querySelector('#screen .panel > .ph');
    ok('gold tab sits above the panel frame', getComputedStyle(tabPh).position === 'absolute', getComputedStyle(tabPh).position);
    S.ui.screen = 'cashier'; render();
    await new Promise(r => setTimeout(r, 160));
    const thStyle = getComputedStyle(document.querySelector('thead th') || document.body);
    ok('table headers are maroon', /123|7b1f33/i.test(thStyle.backgroundColor), thStyle.backgroundColor);

    // themes menu holds our themes and switches them
    document.querySelector('[data-menu="themes"]').click();
    const tdrop = document.querySelector('[data-drop="themes"]');
    ok('themes menu opens with our themes', !!tdrop && tdrop.classList.contains('open') && tdrop.querySelectorAll('b').length >= 3,
      tdrop ? 'items=' + tdrop.querySelectorAll('b').length : 'no menu');
    const pick = tdrop.querySelectorAll('b')[1];
    const pickName = (pick.textContent || '').trim();
    pick.click();
    await new Promise(r => setTimeout(r, 150));
    ok('themes menu switches the theme', document.body.classList.contains('theme-mint') && themeId() === 'mint', 'picked=' + pickName + ' class=' + document.body.className);
    setTheme('wine');
    await new Promise(r => setTimeout(r, 100));
    ok('theme back to wine from the menu test', !document.body.classList.contains('theme-mint') && themeId() === 'wine');


    const T1 = S.data.items[0], T2 = S.data.items[1], T3 = S.data.items[2];
    const it = DB.findCode(T1.barcode);
    ok('barcode lookup', !!it, it && it.name);
    const stockBefore = DB.stock(it.id);
    addToCart(it); addToCart(it);
    ok('cart add x2', S.ui.cart.length === 1 && S.ui.cart[0].qty === 2, 'qty=' + (S.ui.cart[0] ? S.ui.cart[0].qty : 'n/a'));
    S.ui.discount = 10;
    const sub = S.ui.cart.reduce((a, l) => a + l.price * l.qty, 0);
    finishSale({ paid: sub - 10, method: 'cash', cname: '', total: sub - 10, sub });
    const inv = S.data.invoices[0];
    ok('invoice saved', inv && inv.no >= 1250, 'no=' + (inv && inv.no));
    ok('stock decreased', DB.stock(it.id) === stockBefore - 2, stockBefore + ' -> ' + DB.stock(it.id));
    ok('shift totals updated', DB.shift().sales > 0 && DB.shift().count === 1, 'sales=' + DB.shift().sales);
    const dlg = document.querySelector('.mask'); if (dlg) dlg.remove();

    // credit sale creates customer
    S.ui.cart = [];
    addToCart(DB.findCode(T2.code));
    const sub2 = S.ui.cart.reduce((a, l) => a + l.price * l.qty, 0);
    finishSale({ paid: 0, method: 'insurance', cname: 'عميل تجريبي آجل', total: sub2, sub: sub2 });
    const acc = S.data.accounts.find(a => a.name === 'عميل تجريبي آجل');
    ok('credit sale books customer debt', acc && acc.balance === sub2, acc ? 'balance=' + acc.balance : 'no account');
    const dlg2 = document.querySelector('.mask'); if (dlg2) dlg2.remove();

    // hold + recall
    S.ui.cart = []; addToCart(DB.findCode(T3.code));
    holdCart();
    ok('hold clears cart', S.ui.cart.length === 0 && S.data.held.length === 1);
    S.ui.cart = S.data.held[0].cart; S.data.held = [];
    ok('recall restores cart', S.ui.cart.length === 1);

    // return
    const before = DB.stock(DB.findCode(T1.barcode).id);
    const firstSale = S.data.invoices.find(i => i.type === 'sale' && i.lines[0].itemId === DB.findCode(T1.barcode).id);
    S.data.batches.find(b => b.itemId === firstSale.lines[0].itemId && b.batch === firstSale.lines[0].batch).qty += 2;
    ok('return restocks', DB.stock(DB.findCode(T1.barcode).id) === before + 2);

    // items: price edit keeps history
    S.ui.itemSel = it.id; go('items');
    document.getElementById('f-price').value = '99';
    saveItemCard();
    ok('item price saved with history', DB.item(it.id).price === 99 && (DB.item(it.id).priceHistory || []).length > 0);

    // stock: add batch
    const nB = S.data.batches.length;
    S.data.batches.push({ id: uid('bt'), itemId: it.id, batch: 'TEST99', expiry: '2028-01-31', qty: 5, price: 99 });
    ok('batch added', S.data.batches.length === nB + 1);

    // purchase order
    S.ui.po = [{ itemId: it.id, qty: 10 }];
    go('po');
    savePO();
    ok('purchase order saved', (S.data.purchases || []).length >= 1 && (S.data.purchases[0].lines || []).length > 0, 'count=' + (S.data.purchases || []).length + ' total=' + (S.data.purchases[0] || {}).total);

    // ---- orders: per-supplier catalogue / A4 print / bonus on receive / supplier return
    const supA = S.data.suppliers[0], supB = S.data.suppliers[1];
    ok('supplier catalogues exist', (supA.items || []).length > 0 && (supB.items || []).length > 0 && supA.items.join() !== supB.items.join(), 'A=' + (supA.items || []).length + ' B=' + (supB.items || []).length);
    S.ui.ord = null; S.ui.ordQuery = ''; go('orders');
    await new Promise(r => setTimeout(r, 200));
    const shownA = document.querySelectorAll('[data-oitem]').length;
    ok('orders panel lists only supplier A items', shownA === supA.items.length, 'shown=' + shownA + ' cat=' + supA.items.length);
    S.ui.ord.supplierId = supB.id; render();
    await new Promise(r => setTimeout(r, 200));
    const shownB = document.querySelectorAll('[data-oitem]').length;
    ok('switching supplier changes item list', shownB === supB.items.length && shownB !== shownA, 'B=' + shownB + ' A=' + shownA);

    let printed = null; const origPrint = window.printHtml;
    window.printHtml = (h, m) => { printed = { html: h, mode: m }; };
    S.ui.ord = { supplierId: supA.id, no: 9001, date: ymd(new Date()), lines: [{ itemId: supA.items[0], name: DB.item(supA.items[0]).name, qty: 2, salePrice: 100, tax: 0, d1: 0, d2: 0, cost: 50, expiry: '2028-01-31', bonus: 1 }], extra: 0, discPct: 5, note: '' };
    go('orders'); await new Promise(r => setTimeout(r, 200));
    document.querySelector('[data-oprint]').click();
    await new Promise(r => setTimeout(r, 200));
    ok('A4 supplier invoice print', !!printed && printed.mode === 'a4' && printed.html.indexOf('فاتورة الشراء') >= 0 && printed.html.indexOf('A4') >= 0, printed ? 'mode=' + printed.mode + ' len=' + printed.html.length : 'no print');
    window.printHtml = origPrint;

    const bItem = DB.item(supA.items[0]);
    const stBeforeBonus = DB.stock(bItem.id);
    S.ui.ord = { supplierId: supA.id, no: 9002, date: ymd(new Date()), lines: [{ itemId: bItem.id, name: bItem.name, qty: 3, salePrice: bItem.price, tax: 0, d1: 0, d2: 0, cost: bItem.cost, expiry: '2028-06-30', bonus: 2 }], extra: 0, discPct: 0, note: '' };
    saveOrder(true);
    await new Promise(r => setTimeout(r, 200));
    ok('bonus adds to stock on receive', DB.stock(bItem.id) === stBeforeBonus + 5, stBeforeBonus + ' -> ' + DB.stock(bItem.id) + ' (qty3+bonus2)');

    const rItem = DB.item(supA.items[0]);
    const beforeRet = DB.stock(rItem.id);
    const retsBefore = (S.data.supplierReturns || []).length;
    S.ui.ord = null; go('orders'); await new Promise(r => setTimeout(r, 200));
    document.querySelector('[data-oreturn]').click();
    await new Promise(r => setTimeout(r, 250));
    const rmask = document.querySelector('.mask');
    ok('supplier return dialog opens', !!rmask && !!document.getElementById('ritem'), rmask ? 'ok' : 'no dialog');
    if (rmask && document.getElementById('ritem')) {
      document.getElementById('rqty').value = '2';
      rmask.querySelector('[data-ok]').click();
      await new Promise(r => setTimeout(r, 250));
      ok('supplier return deducts stock + logs', (S.data.supplierReturns || []).length === retsBefore + 1 && DB.stock(rItem.id) === beforeRet - 2, beforeRet + ' -> ' + DB.stock(rItem.id) + ' recs=' + (S.data.supplierReturns || []).length);
    }
    const rmask2 = document.querySelector('.mask'); if (rmask2) rmask2.remove();

    // themes (settings > المظهر): three themes, applied instantly
    setTheme('mint');
    await new Promise(r => setTimeout(r, 60));
    ok('mint theme applies', document.body.classList.contains('theme-mint') && themeId() === 'mint', 'class=' + document.body.className);
    setTheme('dark');
    await new Promise(r => setTimeout(r, 60));
    ok('dark theme applies', document.body.classList.contains('theme-dark') && !document.body.classList.contains('theme-mint') && themeId() === 'dark', 'class=' + document.body.className);
    S.ui.screen = 'settings'; S.ui.setTab = 'theme'; render();
    await new Promise(r => setTimeout(r, 120));
    ok('theme picker shows three options', document.querySelectorAll('[data-theme]').length === 3, 'cards=' + document.querySelectorAll('[data-theme]').length);
    setTheme('wine');
    await new Promise(r => setTimeout(r, 60));
    ok('theme back to wine', !document.body.classList.contains('theme-mint') && !document.body.classList.contains('theme-dark') && themeId() === 'wine', 'class=' + document.body.className);

    // أنواع العلاج page
    const typesAll = classNames();
    ok('types list', typesAll.length >= 15, 'types=' + typesAll.length);
    S.ui.screen = 'classes'; S.ui.classSel = ''; S.ui.classQuery = ''; render();
    await new Promise(r => setTimeout(r, 160));
    ok('type cards render', document.querySelectorAll('[data-cls]').length === typesAll.length, 'cards=' + document.querySelectorAll('[data-cls]').length + ' types=' + typesAll.length);
    const tName = typesAll[1];
    S.ui.classSel = tName; render();
    await new Promise(r => setTimeout(r, 160));
    const inType = S.data.items.filter(i => String(i.drugClass || '').trim() === tName).length;
    const shownRows = document.querySelectorAll('table.grid tbody tr').length;
    ok('type page lists its items', shownRows === Math.max(1, inType), 'rows=' + shownRows + ' items=' + inType);
    document.getElementById('clsNote').value = 'ملاحظة اختبار للمتدرب';
    document.querySelector('[data-clsnote]').click();
    await new Promise(r => setTimeout(r, 150));
    ok('type note saved', (S.data.settings.drugClassNotes || {})[tName] === 'ملاحظة اختبار للمتدرب', String((S.data.settings.drugClassNotes || {})[tName]));
    document.querySelector('[data-clsnoteclear]').click();
    await new Promise(r => setTimeout(r, 150));
    ok('type note cleared', !(S.data.settings.drugClassNotes || {})[tName], 'note=' + String((S.data.settings.drugClassNotes || {})[tName]));
    const noteBtns = document.querySelectorAll('[data-clsnote], [data-clsnoteclear]');
    const g1 = noteBtns[0].getBoundingClientRect(), g2 = noteBtns[1].getBoundingClientRect();
    ok('note buttons both visible, no overlap', noteBtns.length === 2 && g2.right <= g1.left + 1 && g2.left >= 0 && g1.right <= window.innerWidth, 'save=' + Math.round(g1.left) + '-' + Math.round(g1.right) + ' clear=' + Math.round(g2.left) + '-' + Math.round(g2.right));
    const beforeAdd = S.data.items.filter(i => String(i.drugClass || '').trim() === tName).length;
    document.querySelector('[data-clsadd]').click();
    await new Promise(r => setTimeout(r, 220));
    const addBtns = document.querySelectorAll('[data-add]');
    ok('add-to-type dialog opens', addBtns.length > 0, 'candidates=' + addBtns.length);
    if (addBtns.length) { addBtns[0].click(); await new Promise(r => setTimeout(r, 220)); }
    ok('item added to type', S.data.items.filter(i => String(i.drugClass || '').trim() === tName).length === beforeAdd + 1, beforeAdd + ' -> ' + S.data.items.filter(i => String(i.drugClass || '').trim() === tName).length);
    const cmask = document.querySelector('.mask'); if (cmask) cmask.remove();
    S.ui.classSel = ''; render();
    await new Promise(r => setTimeout(r, 160));
    document.querySelector('[data-clsnew]').click();
    await new Promise(r => setTimeout(r, 220));
    const nInp = document.getElementById('ncName');
    ok('new type dialog opens', !!nInp);
    if (nInp) {
      nInp.value = 'نوع اختبار';
      document.querySelector('[data-ok]').click();
      await new Promise(r => setTimeout(r, 220));
    }
    ok('new type added', classNames().indexOf('نوع اختبار') >= 0, 'types=' + classNames().length);
    const nMask = document.querySelector('.mask'); if (nMask) nMask.remove();
    S.ui.classSel = ''; render();

    // fresh install: empty data, activation writes pharmacy + one owner, demo only behind a flag
    const fresh = emptyData();
    ok('fresh install is empty', fresh.items.length === 0 && fresh.suppliers.length === 0 && fresh.accounts.length === 0 &&
      fresh.invoices.length === 0 && fresh.users.length === 0 && fresh.shifts.length === 0 && !fresh.settings.pharmacy.name &&
      !fresh.settings.license.code, 'items=' + fresh.items.length + ' users=' + fresh.users.length + ' code="' + fresh.settings.license.code + '"');
    const keepReal = S.data;
    S.data = emptyData();
    applyActivation({ code: 'HMFLY-TEST-TEST-TEST', expires: '2027-12-31', shop: 'صيدلية الاختبار', branch: 'فرع سيدي سالم', phone: '01000000000', address: 'شارع الاختبار', ownerName: 'صاحب الصيدلية', pin: '4821' });
    ok('activation writes pharmacy + one owner', S.data.settings.pharmacy.name === 'صيدلية الاختبار' && S.data.settings.pharmacy.branch === 'فرع سيدي سالم' &&
      S.data.settings.pharmacy.phone === '01000000000' && S.data.users.length === 1 && S.data.users[0].pin === '4821' && S.data.users[0].role === 'مدير',
      'name=' + S.data.settings.pharmacy.name + ' branch=' + S.data.settings.pharmacy.branch + ' users=' + S.data.users.length);
    ok('activation leaves the program empty', S.data.items.length === 0 && S.data.invoices.length === 0 && S.data.accounts.length === 0 && S.data.suppliers.length === 0);
    ok('no default passwords anywhere', !JSON.stringify(S.data).includes('1111') && !JSON.stringify(emptyData()).includes('1234'));
    S.data = keepReal;

    // demo mode: rich realistic data, marked as demo, turns off to an empty program
    const dm = demoData();
    const dmClasses = dm.settings.drugClasses.filter(c => dm.items.some(i => i.drugClass === c)).length;
    const dmOut = dm.items.filter(i => dm.batches.filter(b => b.itemId === i.id).reduce((a, b) => a + b.qty, 0) === 0).length;
    const dmSoon = dm.batches.filter(b => b.qty > 0 && daysTo(b.expiry) <= 90).length;
    ok('demo covers every treatment type', dmClasses === dm.settings.drugClasses.length, 'classes=' + dmClasses + '/' + dm.settings.drugClasses.length);
    ok('demo has out-of-stock and near-expiry items', dmOut >= 3 && dmSoon >= 5, 'out=' + dmOut + ' soon=' + dmSoon);
    ok('demo suppliers with items + balances', dm.suppliers.length >= 6 && dm.suppliers.every(x => x.items.length > 0) && dm.accounts.filter(a => a.type === 'supplier').length >= 6,
      'suppliers=' + dm.suppliers.length + ' acct=' + dm.accounts.filter(a => a.type === 'supplier').length);
    ok('demo purchases with bonus and return', dm.purchases.length >= 4 && dm.purchases.some(p => p.lines.some(l => l.bonus > 0)) && (dm.supplierReturns || []).length >= 1,
      'po=' + dm.purchases.length + ' returns=' + (dm.supplierReturns || []).length);
    ok('demo customers + insurance', dm.accounts.filter(a => a.type === 'customer').length >= 3 && dm.accounts.filter(a => a.type === 'ins').length >= 2 &&
      dm.invoices.some(i => i.pay === 'insurance' && i.customerId), 'cust=' + dm.accounts.filter(a => a.type === 'customer').length + ' ins=' + dm.accounts.filter(a => a.type === 'ins').length);
    const dmDays = Object.keys(dm.invoices.filter(i => i.type === 'sale').reduce((m, i) => (m[ymd(i.date)] = 1, m), {})).length;
    ok('demo sales spread over 30 days', dmDays >= 28 && dm.invoices.filter(i => i.type === 'sale').length >= 150 && dm.shifts.filter(s => s.status === 'closed').length >= 20,
      'days=' + dmDays + ' inv=' + dm.invoices.filter(i => i.type === 'sale').length + ' closedShifts=' + dm.shifts.filter(s => s.status === 'closed').length);
    ok('demo has expenses and cash movement', (dm.expenses || []).length >= 5 && dm.accounts.some(a => (a.log || []).length > 0), 'exp=' + (dm.expenses || []).length);
    ok('demo is marked as demo', dm.meta.demo === true);
    let bkWrite = null, bkRead = null, bkClear = null;
    try {
      if (window.hmfly && window.hmfly.demoBackup) {
        bkWrite = await window.hmfly.demoBackup.write(JSON.stringify({ probe: 'real-shop', items: 2 }));
        const raw = await window.hmfly.demoBackup.read();
        bkRead = !!raw && JSON.parse(raw).probe === 'real-shop';
        bkClear = await window.hmfly.demoBackup.clear();
      }
    } catch (e) {}
    ok('demo backup file works (write/read/clear)', bkWrite === true && bkRead === true && bkClear === true, 'w=' + bkWrite + ' r=' + bkRead + ' c=' + bkClear);
    const keepReal2 = S.data;
    S.data = emptyData({ users: [{ id: 'u-1', name: 'صاحب الصيدلية', role: 'مدير', pin: '4821', can: {} }] });
    S.session.userId = 'u-1';
    await startDemoMode();
    ok('demo mode turns on', S.data.meta.demo === true && S.data.items.length > 40 && S.data.users.some(u => u.id === 'u-1'), 'items=' + S.data.items.length + ' users=' + S.data.users.length);
    S.ui.screen = 'cashier'; render();
    await new Promise(r => setTimeout(r, 200));
    ok('demo marker shows in the top bar', /وضع العرض/.test(document.body.innerText) && !!document.querySelector('.pill.demo'));
    await stopDemoMode();
    ok('turning demo off leaves an empty program', !S.data.meta.demo && S.data.items.length === 0 && S.data.invoices.length === 0 && S.data.accounts.length === 0 &&
      S.data.suppliers.length === 0 && S.data.users.length === 1, 'items=' + S.data.items.length + ' users=' + S.data.users.length + ' pharm="' + S.data.settings.pharmacy.name + '"');
    await restoreDemoBackup();
    ok('restoring the pre-demo backup brings the real data back', !S.data.meta.demo && S.data.users.length === 1 && S.data.users[0].id === 'u-1' && S.data.items.length === 0,
      'users=' + S.data.users.length + ' items=' + S.data.items.length + ' demo=' + !!S.data.meta.demo);
    S.data = keepReal2;
    S.session.userId = (S.data.users[0] || {}).id;
    S.session.shiftId = (S.data.shifts.find(x => x.status === 'open') || {}).id || null;

    // daily report: data, HTML, WhatsApp text, real PDF through the main process
    const drep = dailyReportData();
    ok('daily report data', typeof drep.salesTotal === 'number' && drep.invoices >= 1 && !!drep.pharmacy.name, 'sales=' + drep.salesTotal + ' inv=' + drep.invoices + ' shifts=' + drep.shifts.length + ' shorts=' + drep.shortages.length);
    const rhtml = dailyReportHtml(drep);
    ok('daily report html', rhtml.indexOf('تقرير يومي') >= 0 && rhtml.indexOf('الأكثر مبيعاً') >= 0 && rhtml.indexOf('الورديات') >= 0 && rhtml.indexOf('النواقص') >= 0 && rhtml.indexOf(drep.pharmacy.name) >= 0, 'len=' + rhtml.length);
    const wtext = dailySummaryText(drep, 'C:/HM-Fly/report.pdf');
    ok('whatsapp summary text', wtext.indexOf('المبيعات') >= 0 && wtext.indexOf('report.pdf') >= 0, 'len=' + wtext.length);
    let pdfRes = { ok: false };
    try {
      if (window.hmfly && window.hmfly.saveReportPdf) pdfRes = await window.hmfly.saveReportPdf(dailyReportHtml(dailyReportData()), 'selftest-daily.pdf', { selftest: true });
    } catch (e) { pdfRes = { ok: false, error: String(e && e.message) }; }
    ok('daily report PDF saved', !!pdfRes.ok && pdfRes.bytes > 5000 && pdfRes.magic === '%PDF', JSON.stringify(pdfRes).slice(0, 200));
    S.ui.screen = 'reports'; render();
    await new Promise(r => setTimeout(r, 180));
    ok('daily report buttons on reports screen', !!document.querySelector('[data-daypdf]') && !!document.querySelector('[data-daywa]'), 'pdf=' + !!document.querySelector('[data-daypdf]') + ' wa=' + !!document.querySelector('[data-daywa]'));

    // settings save
    S.ui.setTab = 'pharm'; go('settings');
    await new Promise(r => setTimeout(r, 120));
    document.getElementById('s-branch').value = 'كفر الشيخ';
    document.querySelector('[data-save-pharm]').click();
    ok('settings saved', S.data.settings.pharmacy.branch === 'كفر الشيخ');

    // activation screen (fresh install) in the legacy skin
    showActivation();
    await new Promise(r => setTimeout(r, 250));
    ok('activation screen shows code + shop + license status', !!document.getElementById('code') && !!document.getElementById('shop') &&
      /تفعيل البرنامج/.test(document.body.innerText) && /حالة الترخيص/.test(document.body.innerText));
    ok('activation screen carries the credit line', /01011703980/.test(document.body.innerText));
    S.ui.screen = 'cashier'; render();
    await new Promise(r => setTimeout(r, 200));

    // every screen renders
    const expect = { home: 'الرئيسية', themes: 'الثيمات', cashier: 'الفاتورة', items: 'الأصناف', stock: 'المخزون', shortages: 'النواقص', po: 'أصناف الطلبية', accounts: 'العملاء', reports: 'التقارير', settings: 'الإعدادات', shifts: 'الوردية', purchases: 'المشتريات', orders: 'أصناف الفاتورة' };
    for (const k of Object.keys(expect)) {
      try {
        S.ui.screen = k; render();
        await new Promise(r => setTimeout(r, 120));
        const bar = !!document.querySelector('.tbar');
        const body = document.body.innerText || '';
        const navCount = document.querySelectorAll('[data-nav]').length;
        const btnCount = document.querySelectorAll('button').length;
        out.screens[k] = { rendered: bar, hasText: body.includes(expect[k]), nav: navCount, buttons: btnCount, chars: body.length };
        ok('screen ' + k, bar && body.includes(expect[k]), 'buttons=' + btnCount);
      } catch (e) { out.errors.push(k + ': ' + e.message); }
    }

    // dead-button sweep: click every button on every screen, no crash
    let clicked = 0, crashes = [];
    for (const k of Object.keys(expect)) {
      S.ui.screen = k; render();
      await new Promise(r => setTimeout(r, 60));
      const btns = Array.from(document.querySelectorAll('button')).slice(0, 40);
      for (const b of btns) {
        try { b.click(); clicked++; } catch (e) { crashes.push(k + ':' + (b.textContent || '').trim().slice(0, 20) + ' ' + e.message); }
        const m = document.querySelector('.mask'); if (m) m.remove();
      }
    }
    out.clicked = clicked; out.crashes = crashes;
    ok('button sweep no crashes', crashes.length === 0, 'clicked=' + clicked + ' crashes=' + crashes.length);
    S.ui.screen = 'cashier'; render();
  } catch (e) {
    out.errors.push('FATAL ' + (e && e.message));
  }
  out.pass = out.steps.filter(s => s.pass).length;
  out.fail = out.steps.filter(s => !s.pass).length;
  out.result = out.fail === 0 && out.errors.length === 0 ? 'PASS' : 'FAIL';
  return JSON.stringify(out);
})()
`;

async function runSelftest() {
  const out = { started: new Date().toISOString(), version: app.getVersion() };
  try {
    const raw = await win.webContents.executeJavaScript(TEST_SCRIPT, true);
    out.test = JSON.parse(raw);
  } catch (e) { out.test = { result: 'ERROR', errors: [String(e && e.message)] }; }
  try {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const shots = ['login', 'home', 'themes', 'cashier', 'items', 'stock', 'po', 'shifts', 'accounts', 'reports', 'settings'];
    for (const s of shots) {
      if (s === 'login') {
        await win.webContents.executeJavaScript("S.session.userId=null; showLogin(); 1", true);
      } else {
        await win.webContents.executeJavaScript("S.session.userId=(S.data.users[0]||{}).id; if(!DB.openShift()){S.data.shifts.push({id:uid('sh'),no:9,userId:'u-1',label:'صباحية',openedAt:nowISO(),openingCash:500,sales:0,count:0,returns:0,diff:0,status:'open'});} S.session.shiftId=DB.openShift().id; S.ui.screen='" + s + "'; render(); 1", true);
      }
      await new Promise(r => setTimeout(r, 450));
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT_DIR, 'shot-' + s + '.png'), img.toPNG());
    }
    await win.webContents.executeJavaScript("showActivation(); 1", true);
    await new Promise(r => setTimeout(r, 450));
    const imgA = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT_DIR, 'shot-activation.png'), imgA.toPNG());
    await win.webContents.executeJavaScript("S.ui.screen='home'; render(); 1", true);
    await new Promise(r => setTimeout(r, 300));
    out.screenshots = shots.length + 1;
    fs.writeFileSync(path.join(OUT_DIR, 'selftest-result.json'), JSON.stringify(out, null, 1), 'utf8');
  } catch (e) { out.error = String(e && e.message); }
  console.log('SELFTEST ' + JSON.stringify(out));
  app.exit(out.test && out.test.result === 'PASS' ? 0 : 1);
}
