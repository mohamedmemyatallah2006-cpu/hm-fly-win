/* ===== HM Fly — first-run data ===== */
function seedData() {
  const today = new Date();
  const mk = (n) => { const d = new Date(today.getTime() + n * 86400000); return ymd(d); };
  const items = [
    { code: '10021', drugClass: 'مسكن وخافض حرارة', barcode: '6221006778899', name: 'بنادول إكسترا 24 قرص', nameEn: 'Panadol Extra', company: 'GSK', form: 'أقراص مغلفة', active: 'باراسيتامول + كافيين', unit: 'علبة', unitsPerBox: 20, minQty: 12, price: 96, cost: 80, wholesale: 88, exempt: true, notes: '' },
    { code: '10022', drugClass: 'مضاد حيوي', barcode: '6221006778905', name: 'أوجمنتين 1 جم', nameEn: 'Augmentin 1g', company: 'GSK', form: 'أقراص', active: 'أموكسيسيلين + كلافولانيك', unit: 'علبة', unitsPerBox: 14, minQty: 6, price: 210, cost: 180, wholesale: 195, exempt: false, notes: '' },
    { code: '10023', drugClass: 'جهاز تنفسي', barcode: '6221006778912', name: 'كونجستال 20 قرص', nameEn: 'Congestal', company: 'Sigma', form: 'أقراص', active: 'باراسيتامول + سودوإيفيدرين', unit: 'شريط', unitsPerBox: 20, minQty: 15, price: 45, cost: 34, wholesale: 40, exempt: true, notes: '' },
    { code: '10024', drugClass: 'عظام ومفاصل', barcode: '6221006778929', name: 'كتافلام 50 مجم', nameEn: 'Catatlam 50mg', company: 'Novartis', form: 'أمبولات', active: 'ديكلوفيناك صوديوم', unit: 'علبة', unitsPerBox: 5, minQty: 9, price: 96, cost: 80, wholesale: 90, exempt: false, notes: '' },
    { code: '10025', drugClass: 'جهاز هضمي', barcode: '6221006778936', name: 'أنتينال 12 كبسولة', nameEn: 'Antinal', company: 'Amriya', form: 'كبسولات', active: 'نيفوروكسازيد', unit: 'شريط', unitsPerBox: 12, minQty: 8, price: 62, cost: 52, wholesale: 58, exempt: true, notes: '' },
    { code: '10026', drugClass: 'فيتامينات ومكملات', barcode: '6221006778943', name: 'فيتامين سي 1000 فوار', nameEn: 'Vit C 1000', company: 'Eva Pharma', form: 'فوار', active: 'حمض الأسكوربيك', unit: 'أنبوبة', unitsPerBox: 10, minQty: 6, price: 88, cost: 71, wholesale: 82, exempt: true, notes: '' },
    { code: '10027', drugClass: 'حساسية', barcode: '6221006778950', name: 'لوسكاز 10 مجم', nameEn: 'Loscaz 10mg', company: 'EIPICO', form: 'أقراص', active: 'لوراتادين', unit: 'شريط', unitsPerBox: 10, minQty: 9, price: 58, cost: 41, wholesale: 52, exempt: false, notes: '' },
    { code: '10028', drugClass: 'حساسية', barcode: '6221006778967', name: 'كلاريتين 10 مجم', nameEn: 'Claritin 10mg', company: 'GSK', form: 'أقراص', active: 'لوراتادين', unit: 'شريط', unitsPerBox: 10, minQty: 7, price: 72, cost: 58, wholesale: 66, exempt: false, notes: '' },
    { code: '10029', drugClass: 'جهاز هضمي', barcode: '6221006778974', name: 'زنتاك 150 مجم', nameEn: 'Zantac 150mg', company: 'GSK', form: 'أقراص', active: 'رانيتيدين', unit: 'شريط', unitsPerBox: 10, minQty: 10, price: 44, cost: 33, wholesale: 40, exempt: true, notes: '' },
    { code: '10030', drugClass: 'عظام ومفاصل', barcode: '6221006778981', name: 'ديكلوفيناك جيل 1%', nameEn: 'Diclofenac Gel', company: 'Medical Union', form: 'جيل', active: 'ديكلوفيناك ديثيل أمين', unit: 'أنبوبة', unitsPerBox: 1, minQty: 6, price: 76, cost: 61, wholesale: 70, exempt: false, notes: '' },
    { code: '10031', drugClass: 'جهاز هضمي', barcode: '6221006778998', name: 'بيبي كالم نقط', nameEn: 'Baby Calm', company: 'Rameda', form: 'نقط', active: 'سيميثيكون', unit: 'زجاجة', unitsPerBox: 1, minQty: 8, price: 36, cost: 26, wholesale: 32, exempt: true, notes: '' },
    { code: '10032', drugClass: 'مضاد حيوي', barcode: '6221006779001', name: 'أموكسيل 250 شراب', nameEn: 'Amoxil 250', company: 'GSK', form: 'شراب', active: 'أموكسيسيلين', unit: 'زجاجة', unitsPerBox: 1, minQty: 8, price: 52, cost: 41, wholesale: 48, exempt: false, notes: '' }
  ].map((it, i) => Object.assign({ id: 'it-' + pad(i + 1, 3), created: nowISO() }, it));

  const batches = [];
  const addB = (itemId, batch, expiry, qty, price) => batches.push({ id: uid('bt'), itemId, batch, expiry, qty, price });
  addB('it-001', 'B2451', mk(160), 120, 96); addB('it-001', 'B2412', mk(-2), 24, 96); addB('it-001', 'B2390', mk(-130), 6, 96);
  addB('it-002', 'A1180', mk(255), 34, 210); addB('it-002', 'A1161', mk(400), 60, 210);
  addB('it-003', 'C7742', mk(40), 3, 45);
  addB('it-004', 'D3391', mk(-22), 18, 96);
  addB('it-005', 'E5520', mk(370), 64, 62);
  addB('it-006', 'F9014', mk(190), 96, 88);
  addB('it-007', 'G1182', mk(-6), 9, 58);
  addB('it-008', 'H7730', mk(-45), 22, 72);
  addB('it-009', 'K9910', mk(-60), 5, 44);
  addB('it-010', 'L2210', mk(300), 30, 76);
  addB('it-011', 'M5510', mk(120), 44, 36);
  addB('it-012', 'N7710', mk(200), 26, 52);

  const users = [
    { id: 'u-1', name: 'د. أحمد فتحي', role: 'مدير', pin: '1234', can: { reports: 1, settings: 1, price: 1, discount: 1, delete: 1, accounts: 1 } },
    { id: 'u-2', name: 'محمد ميمي', role: 'كاشير', pin: '1111', can: { reports: 0, settings: 0, price: 0, discount: 1, delete: 0, accounts: 0 } },
    { id: 'u-3', name: 'سارة حسن', role: 'صيدلي', pin: '2222', can: { reports: 1, settings: 0, price: 1, discount: 1, delete: 1, accounts: 1 } }
  ];

  const suppliers = [
    { id: 'sp-1', name: 'ابن سينا فارما — كفر الشيخ', phone: '047 233 8800', term: 30, code: '128' },
    { id: 'sp-2', name: 'المتحدة للأدوية', phone: '047 233 1122', term: 15, code: '204' },
    { id: 'sp-3', name: 'فارما أوفرسيز', phone: '010 1234 5678', term: 45, code: '311' }
  ];
  const byCompany = { 'GSK': 'sp-1', 'Novartis': 'sp-1', 'Sigma': 'sp-2', 'EIPICO': 'sp-2', 'Amriya': 'sp-2', 'Eva Pharma': 'sp-3', 'Medical Union': 'sp-3', 'Rameda': 'sp-3' };
  suppliers.forEach(sp => { sp.items = items.filter(it => byCompany[it.company] === sp.id).map(it => it.id); });

  const accounts = [
    { id: 'ac-1', type: 'customer', name: 'أ. محمود عبد الله', phone: '01012345678', balance: 187.5 },
    { id: 'ac-2', type: 'customer', name: 'شركة النيل للتأمين', phone: '022 345 6789', balance: 1240 },
    { id: 'ac-3', type: 'customer', name: 'أ. هدى سليم', phone: '01122334455', balance: 96 },
    { id: 'ac-4', type: 'supplier', name: 'ابن سينا فارما — كفر الشيخ', phone: '047 233 8800', balance: -4820 },
    { id: 'ac-5', type: 'supplier', name: 'المتحدة للأدوية', phone: '047 233 1122', balance: -2150 }
  ];

  const shifts = [];
  const shiftSales = [11240, 9870, 13410, 8960];
  shiftSales.forEach((s, i) => {
    const d = new Date(today.getTime() - (i + 1) * 86400000);
    shifts.push({
      id: 'sh-' + (4 - i), no: 4 - i, userId: i % 2 ? 'u-3' : 'u-2', label: i % 2 ? 'وردية مسائية' : 'وردية صباحية',
      openedAt: new Date(d.setHours(8, 0, 0, 0)).toISOString(), closedAt: new Date(d.setHours(23, 0, 0, 0)).toISOString(),
      openingCash: 500, closingCash: 500 + s, expected: 500 + s, sales: s, count: 60 + i * 7, diff: [60, -90, 0, -60][i], status: 'closed'
    });
  });

  const invoices = [];
  for (let i = 0; i < 8; i++) {
    const d = new Date(today.getTime() - i * 3600000);
    const it = items[i % items.length];
    const qty = 1 + (i % 3);
    invoices.push({
      id: uid('inv'), no: 1241 + i, date: d.toISOString(), shiftId: 'sh-1', userId: i % 2 ? 'u-2' : 'u-3',
      type: 'sale', pay: 'cash', customerId: null, customerName: 'عميل نقدي',
      lines: [{ itemId: it.id, name: it.name, batch: 'B' + (2451 + i), qty, price: it.price, total: it.price * qty }],
      subtotal: it.price * qty, discount: 0, total: it.price * qty, paid: it.price * qty, change: 0
    });
  }

  return {
    meta: { version: 1, createdAt: nowISO(), savedAt: nowISO(), licenseList: [], counter: { invoice: 1250, purchase: 128, shift: 5 } },
    settings: {
      pharmacy: { name: 'صيدلية النور', branch: 'كفر الشيخ', phone: '047 322 4411', address: 'شارع الجيش — أمام مستشفى كفر الشيخ العام', taxId: '4411 322 047', crn: '2019 / 11224' },
      license: { code: 'HMFLY-RM23-48JY-LFJ5', expires: '2027-12-31', owner: 'محمد ميمي عطالله', device: 'صيدلية النور — كاشير 1' },
      drugClasses: ["مضاد حيوي", "مسكن وخافض حرارة", "ضغط", "سكر", "فيتامينات ومكملات", "جهاز تنفسي", "جهاز هضمي", "جلدية", "عيون وأذن", "قلب", "أعصاب ونفسية", "عظام ومفاصل", "حساسية", "هرمونات", "مستلزمات ومستحضرات تجميل"],
      print: { width: 80, printer: 'EPSON TM-T20 — USB001', footer: 'شكراً لزيارتكم', showCompany: true, showExpiry: true, showCashier: true, copies: 2, showBarcode: true },
      pos: { allowNegative: false, expiryWarnDays: 90, defaultTax: 0 },
      ui: { theme: 'wine' },
      drugClassNotes: {}
    },
    users, items, batches, suppliers, accounts, shifts, invoices,
    purchases: [], expenses: [], returns: [], held: [],
    counts: {}
  };
}
