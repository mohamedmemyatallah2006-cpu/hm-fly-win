/* ===== HM Fly — core: state, storage, license, utils, chrome ===== */
const ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const SECRET = 'HMFLY|2026|PHARMA|KEY|9F3A7C21';
const DAY0 = Date.UTC(2025, 0, 1);
const APP_VERSION = '1.0.0';

const S = {
  data: null,
  ui: { screen: 'cashier', cart: [], customer: null, discount: 0, note: '', itemSel: null, held: [] },
  session: { userId: null, shiftId: null },
  lic: { ok: false, code: '', expires: null, msg: '' }
};

/* ---------- utils ---------- */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt0 = n => (Math.round(Number(n) || 0)).toLocaleString('en-US');
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isNaN(n) ? 0 : n; };
function cols(w){ return '<colgroup>' + w.map(function(x){ return x ? '<col style="width:' + x + 'px">' : '<col>'; }).join('') + '</colgroup>'; }
const uid = p => (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad = (n, l) => String(n).padStart(l, '0');
const nowISO = () => new Date().toISOString();
const dstr = (d) => { const x = new Date(d); return pad(x.getDate(), 2) + '/' + pad(x.getMonth() + 1, 2) + '/' + x.getFullYear(); };
const tstr = (d) => { const x = new Date(d); return pad(x.getHours(), 2) + ':' + pad(x.getMinutes(), 2); };
const ymd = (d) => { const x = new Date(d); return x.getFullYear() + '-' + pad(x.getMonth() + 1, 2) + '-' + pad(x.getDate(), 2); };
const daysTo = (d) => Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
const monthKey = d => ymd(d).slice(0, 7);

function toast(msg, kind) {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + (kind || '');
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function modal(opts) {
  const mask = document.createElement('div');
  mask.className = 'mask';
  mask.innerHTML = '<div class="modal" style="width:' + (opts.width || 520) + 'px">' +
    '<div class="mh"><span>' + esc(opts.title || '') + '</span><button class="x" data-close>✕</button></div>' +
    '<div class="mb">' + (opts.body || '') + '</div>' +
    (opts.footer === null ? '' : '<div class="mf">' + (opts.footer || '<button class="btn" data-close>إغلاق</button>') + '</div>') +
    '</div>';
  document.body.appendChild(mask);
  const close = () => mask.remove();
  mask.addEventListener('click', e => { if (e.target === mask || e.target.hasAttribute('data-close')) close(); });
  if (opts.onMount) opts.onMount(mask, close);
  return { el: mask, close };
}

function confirmBox(title, text, onYes, yesLabel) {
  modal({
    title, width: 430,
    body: '<div style="font-size:12.5px;line-height:1.7">' + text + '</div>',
    footer: '<button class="btn primary" data-yes>' + esc(yesLabel || 'تأكيد') + '</button><button class="btn" data-close>إلغاء</button>',
    onMount(m, close) {
      $('[data-yes]', m).onclick = () => { close(); onYes(); };
    }
  });
}

/* ---------- storage ---------- */
const Store = {
  key: 'hmfly.data.v1',
  async read() {
    try {
      if (window.hmfly && window.hmfly.readData) return await window.hmfly.readData();
      const raw = localStorage.getItem(this.key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { console.error('read', e); return null; }
  },
  save() {
    if (!S.data) return;
    S.data.meta.savedAt = nowISO();
    const json = JSON.stringify(S.data);
    try {
      if (window.hmfly && window.hmfly.writeData) { window.hmfly.writeData(json); return; }
      localStorage.setItem(this.key, json);
    } catch (e) { console.error('save', e); toast('تعذر حفظ البيانات', 'bad'); }
  }
};

/* ---------- license ---------- */
async function bits(str, n) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)));
  let v = 0n;
  for (let i = 0; i < 8; i++) v = (v << 8n) | BigInt(d[i]);
  return Number(v >> (64n - BigInt(n)));
}
const normName = s => String(s || '').replace(/\s+/g, ' ').trim();
async function shopHash(name) { return await bits('shop|' + normName(name), 10); }
function encodeNum(v, len) {
  let out = '';
  for (let i = 0; i < len; i++) { out = ALPHA[v % 32] + out; v = Math.floor(v / 32); }
  return out;
}
function decodeStr(s) { let v = 0; for (const ch of s) { const i = ALPHA.indexOf(ch); if (i < 0) return null; v = v * 32 + i; } return v; }
const dayNum = (dateStr) => { const p = String(dateStr).slice(0, 10).split('-').map(Number); return Math.floor((Date.UTC(p[0], p[1] - 1, p[2]) - DAY0) / 86400000); };

async function makeCode(shop, expiresISO) {
  const sh = await shopHash(shop);
  const dn = dayNum(expiresISO);
  const sig = await bits('sig|' + sh + '|' + dn + '|' + SECRET, 30);
  const raw = encodeNum(sh, 2) + encodeNum(dn, 4) + encodeNum(sig, 6);
  return 'HMFLY-' + raw.slice(0, 4) + '-' + raw.slice(4, 8) + '-' + raw.slice(8, 12);
}

async function checkCode(code, shopName) {
  const clean = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length !== 17 || !clean.startsWith('HMFLY')) return { ok: false, msg: 'صيغة الكود غير صحيحة' };
  const raw = clean.slice(5);
  const sh = decodeStr(raw.slice(0, 2)), dn = decodeStr(raw.slice(2, 6)), sig = decodeStr(raw.slice(6, 12));
  if (sh == null || dn == null || sig == null) return { ok: false, msg: 'الكود فيه حرف غير صالح' };
  const want = await bits('sig|' + sh + '|' + dn + '|' + SECRET, 30);
  if (want !== sig) return { ok: false, msg: 'الكود غير صحيح — راجع الكود مع الموزع' };
  if (shopName) {
    const mine = await shopHash(shopName);
    if (mine !== sh) return { ok: false, msg: 'الكود مش صادر لاسم الصيدلية دي' };
  }
  const exp = new Date(DAY0 + dn * 86400000);
  if (exp.getTime() < Date.now() - 86400000) return { ok: false, msg: 'انتهت مدة الكود في ' + dstr(exp), expires: ymd(exp) };
  return { ok: true, expires: ymd(exp) };
}

async function loadRemoteLicenses() {
  const url = 'https://mohamedmemyatallah2006-cpu.github.io/memy-apps/licenses-fly.json?t=' + Date.now();
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || !Array.isArray(j.codes)) return null;
    S.data.meta.licenseList = j.codes;
    Store.save();
    return j.codes;
  } catch (e) { return null; }
}

async function licenseGate() {
  const st = S.data.settings;
  if (S.data.meta && S.data.meta.demo) { S.lic = { ok: true, demo: true, code: st.license.code || 'DEMO', expires: st.license.expires || '', msg: '' }; return true; }
  const list = S.data.meta.licenseList || [];
  let entry = null;
  if (list.length) {
    entry = list.find(c => String(c.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === String(st.license.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
    if (!entry) { S.lic = { ok: false, code: st.license.code, msg: 'الكود لسه مش على الموقع — اضغط «تحديث الأكواد» لو الموزع لسه مديهولك' }; return false; }
    if (entry.status === 'stopped') { S.lic = { ok: false, code: st.license.code, msg: 'الاشتراك متوقف — كلم الموزع للتجديد' }; return false; }
    if (entry.expires) st.license.expires = entry.expires;
  }
  if (!st.license.code) { S.lic = { ok: false, code: '', msg: 'البرنامج غير مفعّل' }; return false; }
  const chk = await checkCode(st.license.code, null);
  if (!chk.ok) { S.lic = { ok: false, code: st.license.code, msg: chk.msg }; return false; }
  const exp = st.license.expires || chk.expires;
  st.license.expires = exp;
  if (new Date(exp + 'T23:59:59').getTime() < Date.now()) {
    S.lic = { ok: false, code: st.license.code, msg: 'انتهى الاشتراك في ' + dstr(exp) + ' — جدد الكود' };
    return false;
  }
  S.lic = { ok: true, code: st.license.code, expires: exp, msg: '' };
  return true;
}

/* ---------- derived data ---------- */
const DB = {
  item(id) { return S.data.items.find(i => i.id === id); },
  batches(itemId) { return S.data.batches.filter(b => b.itemId === itemId && b.qty > 0); },
  stock(itemId) { return S.data.batches.filter(b => b.itemId === itemId).reduce((a, b) => a + b.qty, 0); },
  findCode(code) {
    const q = String(code || '').trim().toLowerCase();
    if (!q) return null;
    return S.data.items.find(i => String(i.barcode).toLowerCase() === q || String(i.code).toLowerCase() === q) ||
      S.data.items.find(i => String(i.name).toLowerCase().includes(q) || String(i.nameEn || '').toLowerCase().includes(q)) || null;
  },
  user(id) { return S.data.users.find(u => u.id === id); },
  shift() { return S.data.shifts.find(s => s.id === S.session.shiftId) || null; },
  openShift() { return S.data.shifts.find(s => s.status === 'open') || null; },
  shiftSales(shiftId) {
    const inv = S.data.invoices.filter(i => i.shiftId === shiftId && i.type === 'sale');
    const ret = S.data.invoices.filter(i => i.shiftId === shiftId && i.type === 'return');
    const sum = a => a.reduce((x, i) => x + i.total, 0);
    return { count: inv.length, sales: sum(inv), returns: sum(ret), cash: inv.filter(i => i.pay === 'cash').reduce((x, i) => x + i.total, 0) };
  },
  itemStatus(item) {
    const bs = S.data.batches.filter(b => b.itemId === item.id);
    const total = bs.reduce((a, b) => a + b.qty, 0);
    const nearest = bs.filter(b => b.qty > 0).sort((a, b) => a.expiry.localeCompare(b.expiry))[0];
    const d = nearest ? daysTo(nearest.expiry) : null;
    let st = 'ok', label = 'سليم';
    if (!total) { st = 'out'; label = 'ناقص'; }
    else if (d !== null && d < 0) { st = 'exp'; label = 'منتهي'; }
    else if (d !== null && d <= 90) { st = 'soon'; label = 'قريب الانتهاء'; }
    else if (total <= item.minQty) { st = 'low'; label = 'تحت الحد'; }
    return { total, nearest, days: d, st, label };
  }
};

/* ---------- chrome: top bar + shortcut bar ---------- */
const NAV = [
  { id: 'cashier', label: 'البيع', k: 'F1' },
  { id: 'items', label: 'الأصناف', k: 'Alt+2' },
  { id: 'classes', label: 'أنواع العلاج', k: 'Alt+9' },
  { id: 'stock', label: 'المخزون', k: 'Alt+3' },
  { id: 'shortages', label: 'النواقص', k: 'Alt+4' },
  { id: 'accounts', label: 'الحسابات', k: 'Alt+5' },
  { id: 'reports', label: 'التقارير', k: 'Alt+6' },
  { id: 'orders', label: 'الطلبيات', k: 'Alt+8' },
  { id: 'settings', label: 'الإعدادات', k: 'Alt+7' }
];

function topbar() {
  const u = DB.user(S.session.userId), sh = DB.shift();
  const st = S.data.settings;
  return '<div class="topbar">' +
    '<div class="brand"><img class="logo" src="' + LOGO_SRC + '" alt="HM Fly"><div><div class="bname">HM Fly</div><div class="bsub">برنامج إدارة الصيدليات</div></div></div>' +
    '<div class="nav">' + NAV.map(n => '<button data-nav="' + n.id + '" class="' + (S.ui.screen === n.id ? 'on' : '') + '">' + n.label + ' <span class="k">' + n.k + '</span></button>').join('') + '</div>' +
    '<div class="topinfo">' +
    '<span class="ph">' + esc(st.pharmacy.name) + (st.pharmacy.branch ? ' — ' + esc(st.pharmacy.branch) : '') + '</span>' +
    (S.data.meta && S.data.meta.demo ? '<span class="pill demo">وضع العرض — بيانات تجريبية</span>' : '') +
    '<span class="pill">' + (sh ? 'وردية ' + esc(sh.label) : 'بدون وردية') + '</span>' +
    '<span class="pill">' + esc(u ? u.name : '') + '</span>' +
    '<span class="num">' + dstr(new Date()) + ' ' + tstr(new Date()) + '</span>' +
    '</div></div>';
}

function shortbar(items) {
  return '<div class="shortbar">' + items.map(g => '<span class="grp">' + g.map((it, i) =>
    i === 0 ? '<kbd>' + esc(it) + '</kbd>' : esc(it)).join(' ') + '</span>').join('') + '</div>';
}

function boot(screenHtml, shortcuts) {
  document.body.innerHTML = '<div id="toasts"></div>' + topbar() +
    '<div class="shell"><div class="screen" id="screen">' + screenHtml + '</div>' + shortbar(shortcuts || []) + '</div>';
  $$('[data-nav]').forEach(b => b.onclick = () => go(b.dataset.nav));
  setInterval(() => {
    const el = $('.topinfo .num');
    if (el) el.textContent = dstr(new Date()) + ' ' + tstr(new Date());
  }, 20000);
}

const THEMES = [
  { id: 'wine', name: 'نبيتي وذهبي', desc: 'المظهر الأصلي (HM Fly)', sw: ['#7a2039', '#c9a227', '#f8f2e2'] },
  { id: 'mint', name: 'أخضر فاتح — مينت', desc: 'هيدر وبارات أخضر غامق مع ذهبي', sw: ['#15503a', '#c9a227', '#eaf6ee'] },
  { id: 'dark', name: 'أسود فحمي وذهبي', desc: 'فحمي غامق بخط أبيض وذهبي', sw: ['#17181b', '#c9a227', '#f2f3f5'] }
];
function themeId() { return (((S.data || {}).settings || {}).ui || {}).theme || 'wine'; }
function applyTheme() {
  const t = themeId();
  const known = THEMES.some(x => x.id === t) ? t : 'wine';
  document.body.classList.remove('theme-wine', 'theme-mint', 'theme-dark');
  document.body.classList.add('theme-' + known);
}
function setTheme(id) {
  S.data.settings.ui = S.data.settings.ui || {};
  S.data.settings.ui.theme = id;
  Store.save(); applyTheme();
}

const Screens = {};
let SHORTCUTS = [];
function go(name) {
  if (!Screens[name]) { toast('الشاشة قيد التطوير', 'bad'); return; }
  S.ui.screen = name;
  render();
}
function render() {
  const fn = Screens[S.ui.screen] || Screens.cashier;
  let out;
  try { out = fn(); } catch (e) {
    console.error('screen error', S.ui.screen, e); (window.__rerr = window.__rerr || []).push('render:' + S.ui.screen + ':' + e.message);
    document.body.innerHTML = '<div id="toasts"></div>' + topbar() +
      '<div class="shell"><div class="screen"><div class="panel"><div class="pb"><div class="lock-note">خطأ في شاشة ' +
      esc(S.ui.screen) + ': ' + esc(e.message) + '</div></div></div></div></div>';
    return;
  }
  try { boot(out.html, out.shortcuts); } catch (e2) { (window.__rerr = window.__rerr || []).push('boot:' + S.ui.screen + ':' + e2.message); console.error('boot error', e2); return; }
  if (out.after) setTimeout(() => { try { out.after(); } catch (e) { console.error('after error', S.ui.screen, e); } }, 0);
  if (out.focus) setTimeout(() => { const el = $(out.focus); if (el) el.focus(); }, 30);
}
