/* ===== HM Fly — بيانات التشغيل =====
   emptyData(): أول تشغيل لصيدلية جديدة — فاضي تماماً، مفيش أصناف ولا فواتير ولا مستخدمين ولا كود تجريبي.
   seedData():  بيانات عرض للصور والموكابات — بتشتغل بس في وضع العرض (?demo=1). */
function emptyData(keep) {
  const k = keep || {};
  const d = {
    meta: { version: 1, createdAt: nowISO(), savedAt: nowISO(), licenseList: [], counter: { invoice: 1, purchase: 1, shift: 1 } },
    settings: {
      pharmacy: { name: '', branch: '', phone: '', address: '', taxId: '', crn: '' },
      license: { code: '', expires: '', owner: '', device: '' },
      drugClasses: ["مضاد حيوي", "مسكن وخافض حرارة", "ضغط", "سكر", "فيتامينات ومكملات", "جهاز تنفسي", "جهاز هضمي", "جلدية", "عيون وأذن", "قلب", "أعصاب ونفسية", "عظام ومفاصل", "حساسية", "هرمونات", "مستلزمات ومستحضرات تجميل"],
      print: { width: 80, printer: '', footer: 'شكراً لزيارتكم', showCompany: true, showExpiry: true, showCashier: true, copies: 1, showBarcode: true },
      pos: { allowNegative: false, expiryWarnDays: 90, defaultTax: 0 },
      ui: { theme: 'wine' },
      drugClassNotes: {}
    },
    users: [], items: [], batches: [], suppliers: [], accounts: [], shifts: [], invoices: [],
    purchases: [], expenses: [], returns: [], held: [], counts: {}
  };
  if (k.license) d.settings.license = Object.assign({}, k.license);
  if (k.pharmacy) d.settings.pharmacy = Object.assign({}, k.pharmacy);
  if (k.users) d.users = k.users.slice();
  if (k.settings) Object.assign(d.settings, k.settings);
  if (k.meta) Object.assign(d.meta, k.meta);
  return d;
}
/* ===== HM Fly — بيانات وضع العرض =====
   demoData(): بيانات صيدلية شغالة بالكامل للعرض والصور بس. بتتحمّل من «الإعدادات ← وضع العرض» أو ?demo=1.
   البرنامج عند العميل بيفتح فاضي (emptyData) — وضع العرض حاجة بيفتحها صاحب الصيدلية بنفسه. */
function demoData() {
  const today = new Date();
  const mk = (n) => ymd(new Date(today.getTime() + n * 86400000));

  /* [نوع العلاج, الاسم, الاسم الإنجليزي, الشركة, الشكل, المادة الفعالة, الوحدة, عدد بالعلبة, حد الطلب, سعر البيع, سعر الشراء, معفى من الضريبة] */
  const RAW = [
    ['مضاد حيوي','أوجمنتين 1 جم','Augmentin 1g','GSK','أقراص','أموكسيسيلين + كلافولانيك','علبة',14,6,210,180,1],
    ['مضاد حيوي','زيثروماكس 500 مجم','Zithromax 500mg','Pfizer','كبسولات','أزيثرومايسين','علبة',6,4,165,140,1],
    ['مضاد حيوي','أوجمنتين 642 شراب','Augmentin 642','GSK','شراب','أموكسيسيلين + كلافولانيك','زجاجة',1,5,145,122,1],
    ['مضاد حيوي','تافانيك 500 مجم','Tavanic 500mg','Sanofi','أقراص','ليفوفلوكساسين','علبة',5,4,285,246,1],
    ['مضاد حيوي','كلاسيد 500 مجم','Klacid 500mg','Amoun','أقراص','كلاريثرومايسين','علبة',10,4,240,205,1],
    ['مضاد حيوي','سيفوتاكس 1 جم','Cefotax 1g','EIPICO','فيال','سيفوتاكسيم','فيال',1,8,62,50,1],
    ['مضاد حيوي','فلاجيل 500 مجم','Flagyl 500mg','Sanofi','أقراص','ميترونيدازول','شريط',10,6,48,38,1],
    ['مضاد حيوي','أموكسيل 250 شراب','Amoxil 250','GSK','شراب','أموكسيسيلين','زجاجة',1,8,52,41,1],
    ['مسكن وخافض حرارة','بنادول إكسترا 24 قرص','Panadol Extra','GSK','أقراص مغلفة','باراسيتامول + كافيين','علبة',24,12,96,80,1],
    ['مسكن وخافض حرارة','كتافلام 50 مجم','Catalam 50mg','Novartis','أقراص','ديكلوفيناك صوديوم','علبة',20,9,96,80,1],
    ['مسكن وخافض حرارة','بروفين 400 مجم','Brufen 400mg','Abbott','أقراص','إيبوبروفين','شريط',10,8,72,60,1],
    ['مسكن وخافض حرارة','نوفالجين أمبولات','Novalgin Ampoules','Sanofi','أمبولات','ميتاميزول','علبة',5,6,58,47,1],
    ['مسكن وخافض حرارة','أسبرين بروتكت 100','Aspirin Protect 100','Bayer','أقراص','أسيتيل ساليسيليك','علبة',28,10,66,54,1],
    ['مسكن وخافض حرارة','فولتارين 50 مجم','Voltaren 50mg','Novartis','أقراص','ديكلوفيناك صوديوم','شريط',10,8,84,70,1],
    ['ضغط','كونكور 5 مجم','Concor 5mg','Merck','أقراص','بيسوبرولول','علبة',30,8,78,65,1],
    ['ضغط','كابوتن 25 مجم','Capoten 25mg','Bristol','أقراص','كابتوبريل','علبة',20,6,54,44,1],
    ['ضغط','كوازار 50 مجم','Cozaar 50mg','MSD','أقراص','لوسارتان','علبة',14,6,152,130,1],
    ['ضغط','أملور 5 مجم','Amlor 5mg','Pfizer','كبسولات','أملوديبين','علبة',20,8,96,82,1],
    ['ضغط','تريتاس 5 مجم','Tritace 5mg','Sanofi','أقراص','راميبريل','علبة',30,6,88,74,1],
    ['سكر','جلوكوفاج 850 مجم','Glucophage 850mg','Merck','أقراص','ميتفورمين','علبة',30,10,62,51,1],
    ['سكر','دياميكرون 80 مجم','Diamicron 80mg','Servier','أقراص','جليكلازيد','علبة',30,8,74,62,1],
    ['سكر','جانوفيا 100 مجم','Januvia 100mg','MSD','أقراص','سيتاجليبتين','علبة',28,5,385,335,1],
    ['سكر','لانتوس سولوستار','Lantus SoloStar','Sanofi','أقلام','إنسولين جلارجين','علبة',5,4,640,560,1],
    ['سكر','نوفوميكس 30','NovoMix 30','Novo Nordisk','أقلام','إنسولين أسبارت','علبة',5,4,585,510,1],
    ['سكر','أماريل 3 مجم','Amaryl 3mg','Sanofi','أقراص','جليميبيريد','علبة',30,6,92,78,1],
    ['فيتامينات ومكملات','فيتامين سي 1000 فوار','Vit C 1000','Eva Pharma','فوار','حمض الأسكوربيك','أنبوبة',10,6,88,71,0],
    ['فيتامينات ومكملات','سنتروم 30 قرص','Centrum 30','Pfizer','أقراص','فيتامينات متعددة','علبة',30,6,285,245,0],
    ['فيتامينات ومكملات','فيروجلوبين كبسولات','Feroglobin','Vitabiotics','كبسولات','حديد + فيتامينات','علبة',30,5,175,148,0],
    ['فيتامينات ومكملات','كالسيوم د3','Calcium D3','Amoun','أقراص','كالسيوم + فيتامين د','علبة',30,6,96,80,0],
    ['فيتامينات ومكملات','أوميجا 3 بلس','Omega 3 Plus','Rameda','كبسولات','أوميجا 3','علبة',30,5,165,138,0],
    ['فيتامينات ومكملات','زنك 50 مجم','Zinc 50mg','Eva Pharma','أقراص','زنك','علبة',20,6,54,43,0],
    ['جهاز تنفسي','كونجستال 20 قرص','Congestal','Sigma','أقراص','باراسيتامول + سودوإيفيدرين','شريط',20,15,45,34,1],
    ['جهاز تنفسي','فينتولين بخاخ','Ventolin Inhaler','GSK','بخاخ','سالبوتامول','بخاخ',1,6,68,55,1],
    ['جهاز تنفسي','ميوكوسولفان شراب','Mucosolvan Syrup','Boehringer','شراب','أمبروكسول','زجاجة',1,6,58,47,1],
    ['جهاز تنفسي','أوتريفين بخاخ','Otrivin Spray','GSK','بخاخ','زايلوميتازولين','بخاخ',1,6,72,60,1],
    ['جهاز تنفسي','نازونكس بخاخ','Nasonex Spray','MSD','بخاخ','موميتازون','بخاخ',1,4,195,168,1],
    ['جهاز هضمي','أنتينال 12 كبسولة','Antinal','Amriya','كبسولات','نيفوروكسازيد','شريط',12,8,62,52,1],
    ['جهاز هضمي','زنتاك 150 مجم','Zantac 150mg','GSK','أقراص','رانيتيدين','شريط',10,10,44,33,1],
    ['جهاز هضمي','نيكسيوم 40 مجم','Nexium 40mg','AstraZeneca','أقراص','إيزوميبرازول','علبة',14,5,265,228,1],
    ['جهاز هضمي','موتيليوم 10 مجم','Motilium 10mg','Janssen','أقراص','دومبيريدون','علبة',30,6,54,44,1],
    ['جهاز هضمي','ديسفلاتيل أقراص','Disflatyl','Amoun','أقراص للمضغ','سيميثيكون','شريط',20,8,42,33,1],
    ['جهاز هضمي','بيبي كالم نقط','Baby Calm','Rameda','نقط','سيميثيكون','زجاجة',1,8,36,26,1],
    ['جلدية','بيتادين مرهم','Betadine Ointment','Mundipharma','مرهم','بوفيدون أيودين','أنبوبة',1,6,58,46,1],
    ['جلدية','فيوسيدين كريم','Fucidin Cream','LEO Pharma','كريم','حمض الفيوسيديك','أنبوبة',1,6,96,82,1],
    ['جلدية','ديرموفيت كريم','Dermovate Cream','GSK','كريم','كلوبيتاسول','أنبوبة',1,5,72,60,1],
    ['جلدية','لاميزيل كريم','Lamisil Cream','Novartis','كريم','تيربينافين','أنبوبة',1,5,118,100,1],
    ['جلدية','بيبانثين كريم','Bepanthen Cream','Bayer','كريم','ديكسبانثينول','أنبوبة',1,6,145,124,0],
    ['عيون وأذن','توبرين قطرة عين','Tobrin Eye Drops','Amoun','قطرة','توبراميسين','زجاجة',1,6,46,37,1],
    ['عيون وأذن','ريفرش تيرز قطرة','Refresh Tears','Allergan','قطرة','كاربوكسي ميثيل','زجاجة',1,6,88,74,1],
    ['عيون وأذن','ديكساترول قطرة','Dexatrol Drops','EIPICO','قطرة','ديكساميثازون + توبراميسين','زجاجة',1,6,52,42,1],
    ['عيون وأذن','سوفراديكس قطرة أذن','Sofradex Ear Drops','Sanofi','قطرة','ديكساميثازون + فراميسيتين','زجاجة',1,5,62,51,1],
    ['قلب','بلافيكس 75 مجم','Plavix 75mg','Sanofi','أقراص','كلوبيدوجريل','علبة',28,5,245,210,1],
    ['قلب','كريستور 10 مجم','Crestor 10mg','AstraZeneca','أقراص','روسوفاستاتين','علبة',28,5,185,158,1],
    ['قلب','لانوكسين 0.25','Lanoxin 0.25mg','Aspen','أقراص','ديجوكسين','علبة',30,4,42,33,1],
    ['قلب','ألداكتون 25 مجم','Aldactone 25mg','Pfizer','أقراص','سبيرونولاكتون','علبة',30,4,78,65,1],
    ['أعصاب ونفسية','نيوروبيون أمبولات','Neurobion Ampoules','Merck','أمبولات','فيتامين ب المركب','علبة',3,6,118,100,1],
    ['أعصاب ونفسية','نيوروتون أمبولات','Neuroton Ampoules','Amoun','أمبولات','فيتامين ب المركب','علبة',3,5,96,82,1],
    ['أعصاب ونفسية','دوجماتيل 50 مجم','Dogmatil 50mg','Sanofi','كبسولات','سولبيريد','علبة',30,4,88,74,1],
    ['أعصاب ونفسية','زولوفت 50 مجم','Zoloft 50mg','Pfizer','أقراص','سيرترالين','علبة',28,3,265,228,1],
    ['عظام ومفاصل','ديكلوفيناك جيل 1%','Diclofenac Gel 1%','Medical Union','جيل','ديكلوفيناك ديثيل أمين','أنبوبة',1,6,76,61,1],
    ['عظام ومفاصل','فولتارين إيمولجيل','Voltaren Emulgel','Novartis','جيل','ديكلوفيناك ديثيل أمين','أنبوبة',1,5,128,108,1],
    ['عظام ومفاصل','موبيك 15 مجم','Mobic 15mg','Boehringer','أقراص','ميلوكسيكام','علبة',20,5,92,78,1],
    ['عظام ومفاصل','ألفاكالسيدول كبسولات','Alfacalcidol Caps','Amoun','كبسولات','ألفاكالسيدول','علبة',30,4,105,89,1],
    ['حساسية','لوسكاز 10 مجم','Loscaz 10mg','EIPICO','أقراص','لوراتادين','شريط',10,9,58,41,1],
    ['حساسية','كلاريتين 10 مجم','Claritin 10mg','Bayer','أقراص','لوراتادين','شريط',10,7,72,58,1],
    ['حساسية','زيرتك 10 مجم','Zyrtec 10mg','UCB','أقراص','سيتريزين','شريط',10,7,84,70,1],
    ['حساسية','تلفاست 180 مجم','Telfast 180mg','Sanofi','أقراص','فيكسوفينادين','علبة',20,5,118,100,1],
    ['هرمونات','إلتروكسين 50','Eltroxin 50mcg','Aspen','أقراص','ليفوثيروكسين','علبة',100,5,48,38,1],
    ['هرمونات','إلتروكسين 100','Eltroxin 100mcg','Aspen','أقراص','ليفوثيروكسين','علبة',100,5,62,50,1],
    ['هرمونات','نيو ميركازول 5 مجم','Neo-Mercazole 5mg','Amoun','أقراص','كاربيمازول','علبة',100,4,72,60,1],
    ['هرمونات','دوفاستون 10 مجم','Duphaston 10mg','Abbott','أقراص','ديدروجيستيرون','علبة',20,4,165,140,1],
    ['مستلزمات ومحضرات تجميل','قفازات طبية معقمة 100','Sterile Gloves 100','Medical Union','قفازات','—','علبة',100,6,165,138,0],
    ['مستلزمات ومحضرات تجميل','شاش طبي 10 سم','Gauze 10cm','Amriya','شاش','—','لفة',1,10,28,20,0],
    ['مستلزمات ومحضرات تجميل','كمامة طبية 50','Medical Mask 50','Egyptian Co','كمامات','—','علبة',50,8,65,50,0],
    ['مستلزمات ومحضرات تجميل','سرنجة 5 مل 100','Syringe 5ml 100','Medical Union','سرنجات','—','علبة',100,6,145,118,0],
    ['مستلزمات ومحضرات تجميل','يوسيرين كريم مرطب','Eucerin Moisturizing Cream','Beiersdorf','كريم','يوريا','أنبوبة',1,4,385,340,0],
    ['مستلزمات ومحضرات تجميل','واقي شمس 50+','Sunscreen SPF 50+','L\'Oreal','كريم','—','أنبوبة',1,3,620,550,0]
  ];

  const items = RAW.map((r, i) => ({
    id: 'it-' + pad(i + 1, 3), code: String(10001 + i * 3), barcode: '6221' + String(700000000 + i * 137).slice(0, 9),
    drugClass: r[0], name: r[1], nameEn: r[2], company: r[3], form: r[4], active: r[5], unit: r[6],
    unitsPerBox: r[7], minQty: r[8], price: r[9], cost: r[10], wholesale: Math.round(r[9] * 0.94),
    exempt: !!r[11], notes: '', created: nowISO()
  }));

  /* تشغيلات: صلاحيات موزعة على السنتين الجايين + أصناف قريبة الانتهاء + أصناف ناقصة */
  const batches = [];
  const OUT = [3, 17, 34, 47];
  items.forEach((it, i) => {
    if (OUT.indexOf(i) >= 0) return;
    const n = i % 3 === 0 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      let days, qty;
      if (i % 11 === 4) { days = 32 + k * 21; qty = 14 + (i % 9); }
      else if (i % 17 === 6) { days = -18 - k * 9; qty = 3 + (i % 4); }
      else { days = 130 + ((i * 37 + k * 61) % 580); qty = (i % 13 === 7) ? 2 + (i % 3) : 26 + ((i * 17 + k * 29) % 95); }
      batches.push({ id: uid('bt'), itemId: it.id, batch: 'B' + (2000 + i * 13 + k * 7), expiry: mk(days), qty, price: it.price });
    }
  });

  const suppliers = [
    { id: 'sp-1', name: 'ابن سينا فارما — كفر الشيخ', phone: '047 233 8800', term: 30, code: '128' },
    { id: 'sp-2', name: 'المتحدة للأدوية (UCP) — طنطا', phone: '040 331 2244', term: 15, code: '204' },
    { id: 'sp-3', name: 'فارما أوفرسيز — الإسكندرية', phone: '03 487 1199', term: 45, code: '311' },
    { id: 'sp-4', name: 'ملتي فارما — القاهرة', phone: '02 2455 7788', term: 30, code: '452' },
    { id: 'sp-5', name: 'الجمهورية للتجارة والمستلزمات الطبية', phone: '02 2778 3311', term: 21, code: '507' },
    { id: 'sp-6', name: 'المصرية لتجارة الأدوية — المنصورة', phone: '050 221 6644', term: 30, code: '663' }
  ];
  const byCompany = {
    'GSK': 'sp-1', 'Sanofi': 'sp-1', 'Pfizer': 'sp-1',
    'Novartis': 'sp-2', 'MSD': 'sp-2', 'AstraZeneca': 'sp-2', 'Bayer': 'sp-2',
    'Amoun': 'sp-3', 'EIPICO': 'sp-3', 'Amriya': 'sp-3', 'Eva Pharma': 'sp-3',
    'Sigma': 'sp-4', 'Rameda': 'sp-4', 'Medical Union': 'sp-4', 'Merck': 'sp-4',
    'Abbott': 'sp-5', 'Boehringer': 'sp-5', 'Servier': 'sp-5', 'Novo Nordisk': 'sp-5', 'Aspen': 'sp-5',
    'UCB': 'sp-5', 'Janssen': 'sp-5', 'Mundipharma': 'sp-5', 'LEO Pharma': 'sp-5', 'Vitabiotics': 'sp-5',
    'Beiersdorf': 'sp-6', "L'Oreal": 'sp-6', 'Egyptian Co': 'sp-6', 'Allergan': 'sp-6', 'Bristol': 'sp-6'
  };
  suppliers.forEach(sp => { sp.items = items.filter(it => byCompany[it.company] === sp.id).map(it => it.id); });

  const users = [
    { id: 'du-1', name: 'د. أحمد فتحي', role: 'مدير', pin: '1234', can: { reports: 1, settings: 1, price: 1, discount: 1, delete: 1, accounts: 1 } },
    { id: 'du-2', name: 'محمود السيد', role: 'كاشير', pin: '1111', can: { reports: 0, settings: 0, price: 0, discount: 1, delete: 0, accounts: 0 } },
    { id: 'du-3', name: 'سارة حسن', role: 'صيدلي', pin: '2222', can: { reports: 1, settings: 0, price: 1, discount: 1, delete: 1, accounts: 1 } }
  ];

  const accounts = [
    { id: 'ac-1', type: 'customer', name: 'أ. محمود عبد الله', phone: '01012345678', balance: 187.5 },
    { id: 'ac-2', type: 'customer', name: 'أ. هدى سليم', phone: '01122334455', balance: 96 },
    { id: 'ac-3', type: 'customer', name: 'أ. كريم الشافعي', phone: '01233445566', balance: 342.5 },
    { id: 'ac-4', type: 'ins', name: 'شركة النيل للتأمين الطبي', phone: '022 345 6789', balance: 1240 },
    { id: 'ac-5', type: 'ins', name: 'مصر للتأمين — الرعاية الصحية', phone: '022 401 9900', balance: 865.5 },
    { id: 'ac-6', type: 'supplier', name: 'ابن سينا فارما — كفر الشيخ', phone: '047 233 8800', balance: -8420 },
    { id: 'ac-7', type: 'supplier', name: 'المتحدة للأدوية (UCP) — طنطا', phone: '040 331 2244', balance: -3150 },
    { id: 'ac-8', type: 'supplier', name: 'فارما أوفرسيز — الإسكندرية', phone: '03 487 1199', balance: -5260 },
    { id: 'ac-9', type: 'supplier', name: 'ملتي فارما — القاهرة', phone: '02 2455 7788', balance: -1980 },
    { id: 'ac-10', type: 'supplier', name: 'الجمهورية للتجارة والمستلزمات الطبية', phone: '02 2778 3311', balance: -2740 },
    { id: 'ac-11', type: 'supplier', name: 'المصرية لتجارة الأدوية — المنصورة', phone: '050 221 6644', balance: -1120 }
  ];

  /* ورديات وفواتير آخر 30 يوم — كل وردية مقفولة إلا وردية النهاردة */
  const shifts = [], invoices = [];
  let invNo = 1001, shiftNo = 1;
  for (let d = 29; d >= 0; d--) {
    const isToday = d === 0;
    const labels = isToday ? ['صباحية'] : ['صباحية', 'مسائية'];
    labels.forEach((label, si) => {
      const openH = si === 0 ? 9 : 16, closeH = si === 0 ? 16 : 23;
      const opened = new Date(today.getFullYear(), today.getMonth(), today.getDate() - d, openH, 0, 0);
      const sh = {
        id: 'sh-' + shiftNo, no: shiftNo, userId: si === 0 ? 'du-2' : 'du-3', label: 'وردية ' + label,
        openedAt: opened.toISOString(), closedAt: isToday ? null : new Date(opened.getTime() + (closeH - openH) * 3600000).toISOString(),
        openingCash: 500, closingCash: null, expected: null, sales: 0, count: 0, returns: 0,
        diff: isToday ? 0 : [0, -15, 10, -5, 0, -20][(shiftNo + d) % 6], status: isToday ? 'open' : 'closed'
      };
      shifts.push(sh); shiftNo++;
      const nInv = 4 + ((d * 3 + si * 2) % 5);
      let cashIn = 0;
      for (let j = 0; j < nInv; j++) {
        const pick = (d * 7 + si * 5 + j * 3) % items.length;
        const nLines = 1 + ((d + j) % 3);
        const lines = [];
        let sub = 0;
        for (let k = 0; k < nLines; k++) {
          const it = items[(pick + k * 5) % items.length];
          const qty = 1 + ((j + k) % 3);
          lines.push({ itemId: it.id, name: it.name, batch: 'B' + (2000 + ((pick + k * 5) % items.length) * 13), expiry: mk(200 + k * 60), qty, price: it.price, total: it.price * qty, cost: it.cost });
          sub += it.price * qty;
        }
        const discPct = (d + j) % 9 === 0 ? 5 : 0;
        const discount = Math.round(sub * discPct) / 100;
        const total = sub - discount;
        const n = invoices.length;
        let pay = 'cash', cname = 'عميل نقدي', debt = 0, cid = null;
        if (n % 47 === 5) { pay = 'insurance'; cname = 'شركة النيل للتأمين الطبي'; cid = 'ac-4'; debt = total; }
        else if (n % 53 === 21) { pay = 'insurance'; cname = 'مصر للتأمين — الرعاية الصحية'; cid = 'ac-5'; debt = total; }
        else if (n % 61 === 33) { pay = 'insurance'; cname = 'أ. محمود عبد الله'; cid = 'ac-1'; debt = total; }
        else if (n % 59 === 12) { pay = 'insurance'; cname = 'أ. هدى سليم'; cid = 'ac-2'; debt = total; }
        else if (n % 67 === 40) { pay = 'insurance'; cname = 'أ. كريم الشافعي'; cid = 'ac-3'; debt = total; }
        else if (n % 7 === 3) { pay = 'card'; }
        const paid = pay === 'insurance' ? 0 : total;
        if (pay === 'cash') cashIn += total;
        invoices.push({
          id: 'inv-' + invNo, no: invNo, date: new Date(opened.getTime() + (j + 1) * 47 * 60000).toISOString(),
          shiftId: sh.id, userId: sh.userId, type: 'sale', pay, customerName: cname, customerId: cid,
          lines, subtotal: sub, discount, discountPct: discPct, total, paid, change: 0, debt
        });
        invNo++;
        sh.count++; sh.sales += total;
      }
      sh.closingCash = isToday ? null : 500 + cashIn + (sh.diff || 0);
      sh.expected = isToday ? null : 500 + cashIn;
    });
  }
  /* أرصدة العملاء وشركات التأمين = مجموع الآجل عليهم فعلاً */
  accounts.filter(a => a.type === 'ins' || a.type === 'customer').forEach(a => {
    const due = invoices.filter(i => i.customerId === a.id).reduce((x, i) => x + (i.debt || 0), 0);
    a.balance = Math.round(due * 100) / 100;
  });
  /* مرتجعات بيع */
  const returns = [
    { id: 'inv-r1', no: invNo++, date: new Date(today.getTime() - 2 * 86400000 + 3600000 * 11).toISOString(), shiftId: 'sh-' + (shiftNo - 4), userId: 'du-3', type: 'return', pay: 'cash', customerName: 'عميل نقدي', ref: 1004,
      lines: [{ itemId: items[9].id, name: items[9].name, batch: 'B' + (2000 + 9 * 13), expiry: mk(200), qty: 1, price: items[9].price, total: items[9].price, cost: items[9].cost }],
      subtotal: items[9].price, discount: 0, total: items[9].price, paid: items[9].price, change: 0 },
    { id: 'inv-r2', no: invNo++, date: new Date(today.getTime() - 6 * 86400000 + 3600000 * 18).toISOString(), shiftId: 'sh-' + (shiftNo - 11), userId: 'du-2', type: 'return', pay: 'cash', customerName: 'عميل نقدي', ref: 1021,
      lines: [{ itemId: items[27].id, name: items[27].name, batch: 'B' + (2000 + 27 * 13), expiry: mk(240), qty: 2, price: items[27].price, total: items[27].price * 2, cost: items[27].cost }],
      subtotal: items[27].price * 2, discount: 0, total: items[27].price * 2, paid: items[27].price * 2, change: 0 }
  ];
  invoices.push.apply(invoices, returns);

  /* طلبيات ومشتريات الموردين */
  const poLine = (it, qty, bonus) => ({ itemId: it.id, name: it.name, qty, cost: it.cost, bonus: bonus || 0, expiry: mk(540), total: it.cost * qty });
  const supItems = sid => items.filter(it => byCompany[it.company] === sid);
  const po = (no, sid, daysAgo, status, bonusMap, discPct) => {
    const list = supItems(sid).slice(0, 5);
    const lines = list.map((it, k) => poLine(it, 10 + k * 6, bonusMap && bonusMap[k] ? bonusMap[k] : 0));
    const gross = lines.reduce((a, l) => a + l.total, 0);
    const discount = Math.round(gross * (discPct || 0)) / 100;
    return { id: 'po-' + no, no, date: new Date(today.getTime() - daysAgo * 86400000 + 3600000 * 10).toISOString(), supplierId: sid, userId: 'du-1',
      note: status === 'received' ? 'استلام مخزن' : 'طلبية لسه مستلمة', lines, total: gross - discount, discountPct: discPct || 0, discount, extra: 0, status };
  };
  const purchases = [
    po(128, 'sp-1', 26, 'received'),
    po(129, 'sp-3', 21, 'received', { 0: 2, 2: 3 }, 3),
    po(130, 'sp-2', 16, 'ordered'),
    po(131, 'sp-4', 11, 'received', null, 5),
    po(132, 'sp-5', 6, 'received'),
    po(133, 'sp-6', 3, 'ordered')
  ];
  const supplierReturns = [
    { id: 'sr-1', at: new Date(today.getTime() - 8 * 86400000 + 3600000 * 12).toISOString(), supplierId: 'sp-2', itemId: items[22].id, name: items[22].name,
      qty: 4, cost: items[22].cost, total: items[22].cost * 4, why: 'قريب الصلاحية — رجع للمورد', userId: 'du-1' }
  ];

  /* مصروفات وحركة خزينة */
  const expenses = [
    { id: 'ex-1', at: new Date(today.getTime() - 27 * 86400000 + 3600000 * 10).toISOString(), kind: 'إيجار', note: 'إيجار المحل — شهر ' + (today.getMonth() + 1), amount: 6500, userId: 'du-1' },
    { id: 'ex-2', at: new Date(today.getTime() - 25 * 86400000 + 3600000 * 9).toISOString(), kind: 'كهرباء', note: 'فاتورة كهرباء', amount: 780, userId: 'du-1' },
    { id: 'ex-3', at: new Date(today.getTime() - 20 * 86400000 + 3600000 * 11).toISOString(), kind: 'مرتبات', note: 'مرتب الكاشير — محمود', amount: 4500, userId: 'du-1' },
    { id: 'ex-4', at: new Date(today.getTime() - 18 * 86400000 + 3600000 * 13).toISOString(), kind: 'صيانة', note: 'صيانة ثلاجة الأدوية', amount: 650, userId: 'du-1' },
    { id: 'ex-5', at: new Date(today.getTime() - 13 * 86400000 + 3600000 * 12).toISOString(), kind: 'طباعة', note: 'أكياس وورق طباعة', amount: 420, userId: 'du-2' },
    { id: 'ex-6', at: new Date(today.getTime() - 9 * 86400000 + 3600000 * 17).toISOString(), kind: 'إنترنت', note: 'خط الإنترنت', amount: 310, userId: 'du-1' },
    { id: 'ex-7', at: new Date(today.getTime() - 5 * 86400000 + 3600000 * 14).toISOString(), kind: 'نظافة', note: 'مستلزمات نظافة', amount: 240, userId: 'du-2' },
    { id: 'ex-8', at: new Date(today.getTime() - 1 * 86400000 + 3600000 * 10).toISOString(), kind: 'بوفيه', note: 'بوفيه الصيدلية', amount: 500, userId: 'du-1' }
  ];
  const logs = [
    ['ac-1', 'pay', 300, 4], ['ac-3', 'pay', 150, 9], ['ac-4', 'pay', 2000, 12], ['ac-6', 'pay', 5000, 15],
    ['ac-7', 'pay', 2500, 19], ['ac-5', 'pay', 1200, 22], ['ac-2', 'pay', 96, 26]
  ];
  logs.forEach((l, i) => {
    const a = accounts.find(x => x.id === l[0]); if (!a) return;
    a.log = a.log || [];
    a.log.push({ at: new Date(today.getTime() - l[3] * 86400000 + 3600000 * 12).toISOString(), kind: l[1], amount: l[2], by: i % 2 ? 'سارة حسن' : 'د. أحمد فتحي' });
  });

  return {
    meta: { version: 1, createdAt: nowISO(), savedAt: nowISO(), demo: true, demoAt: nowISO(), licenseList: [], counter: { invoice: invNo, purchase: 134, shift: shiftNo } },
    settings: {
      pharmacy: { name: 'صيدلية النور', branch: 'كفر الشيخ — شارع الجيش', phone: '047 322 4411', address: 'شارع الجيش — أمام مستشفى كفر الشيخ العام', taxId: '4411 322 047', crn: '2019 / 11224' },
      license: { code: 'HMFLY-RM23-48JY-LFJ5', expires: '2027-12-31', owner: 'محمد ميمي عطالله', device: 'صيدلية النور — كاشير 1' },
      drugClasses: ["مضاد حيوي", "مسكن وخافض حرارة", "ضغط", "سكر", "فيتامينات ومكملات", "جهاز تنفسي", "جهاز هضمي", "جلدية", "عيون وأذن", "قلب", "أعصاب ونفسية", "عظام ومفاصل", "حساسية", "هرمونات", "مستلزمات ومحضرات تجميل"],
      print: { width: 80, printer: 'EPSON TM-T20 — USB001', footer: 'شكراً لزيارتكم — صيدلية النور', showCompany: true, showExpiry: true, showCashier: true, copies: 1, showBarcode: true },
      pos: { allowNegative: false, expiryWarnDays: 90, defaultTax: 0 },
      ui: { theme: 'wine' },
      drugClassNotes: { 'مضاد حيوي': 'يُصرف بروشتة — راجع الجرعة مع العميل', 'هرمونات': 'يُحفظ في الثلاجة (2–8 °م)' }
    },
    users, items, batches, suppliers, accounts, shifts, invoices,
    purchases, expenses, returns, supplierReturns, held: [], counts: {}
  };
}
/* اسم قديم للتوافق — وضع العرض هو نفس البيانات */
function seedData() { return demoData(); }
