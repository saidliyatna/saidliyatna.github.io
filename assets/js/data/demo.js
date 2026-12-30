/* بيانات تجريبية (Demo) — لا تُستخدم في الإنتاج.
   كل ما هنا وهمي: الأسماء والأسعار والمخزون والطلبات. */
export const DEMO_FLAG = true;

export const settings = {
  storeName: "صيدلية دكتور سامح مكي",
  tagline: "صيدلية أونلاين — طلبك يوصل لباب البيت",
  whatsapp: "201156908334",
  phone: "01156908334",
  address: "شارع الجمهورية، بنها، القليوبية",
  hours: "يوميًا من ٩ صباحًا حتى ١١ مساءً",
  deliveryFee: 25,
  freeDeliveryOver: 300,
  currency: "ج.م",
  primary: "#0c373d",
  accent: "#558832",
  tint: "#eef4e8",
  logo: "/assets/img/logo-full.png",
  logoMark: "/assets/img/logo-mark.png",
  logoLight: "/assets/img/logo-mark-light.png"
};

export const categories = [
  { slug: "medicine", name: "الأدوية", icon: "pill", count: 4, enabled: false },
  { slug: "skin-care", enabled: true, name: "العناية بالبشرة", icon: "drop", count: 3 },
  { slug: "hair-care", enabled: true, name: "العناية بالشعر", icon: "hair", count: 2 },
  { slug: "cosmetics", enabled: true, name: "مستحضرات التجميل", icon: "sparkle", count: 2 },
  { slug: "body-care", enabled: true, name: "العناية بالجسم", icon: "body", count: 2 },
  { slug: "vitamins", enabled: true, name: "الفيتامينات والمكملات", icon: "leaf", count: 3 },
  { slug: "mother-baby", enabled: true, name: "الأم والطفل", icon: "baby", count: 3 },
  { slug: "medical-supplies", enabled: true, name: "المستلزمات الطبية", icon: "kit", count: 2 },
  { slug: "compounds", enabled: true, name: "تركيبات صيدلانية", icon: "flask", count: 4 },
  { slug: "personal-care", enabled: true, name: "العناية الشخصية", icon: "soap", count: 2 },
  { slug: "offers", enabled: true, name: "العروض والخصومات", icon: "tag", count: 4 }
];

export const products = [
  { id: "p01", slug: "panadol-advance-24", sku: "MED-1001", name: "بانادول أدفانس ٢٤ قرص", brand: "GSK", cat: "medicine", price: 48, old: 0, stock: 42, published: true, orderable: true, rx: false, featured: true, bestseller: true, desc: "مسكن وخافض للحرارة يحتوي على الباراسيتامول. اقرأ النشرة قبل الاستخدام ولا تتجاوز الجرعة المكتوبة." },
  { id: "p02", slug: "congestal-20", sku: "MED-1002", name: "كونجستال ٢٠ كبسولة", brand: "Sigma", cat: "medicine", price: 36, old: 0, stock: 8, published: true, orderable: true, rx: false, featured: false, bestseller: true, desc: "لأعراض البرد والزكام واحتقان الأنف. يُستخدم حسب تعليمات الطبيب أو الصيدلي." },
  { id: "p03", slug: "augmentin-1g-14", sku: "MED-1003", name: "أوجمنتين ١ جم — ١٤ قرص", brand: "GSK", cat: "medicine", price: 195, old: 0, stock: 15, published: true, orderable: false, rx: true, featured: false, bestseller: false, desc: "مضاد حيوي بوصفة طبية. لا يُصرف ولا يُطلب أونلاين قبل مراجعة الصيدلي وتقديم الروشتة." },
  { id: "p04", slug: "insulin-pen", sku: "MED-1004", name: "أقلام أنسولين (عبوة ٥)", brand: "Novo", cat: "medicine", price: 320, old: 0, stock: 6, published: true, orderable: false, rx: true, featured: false, bestseller: false, desc: "دواء بوصفة طبية ويحتاج سلسلة تبريد. متاح للاستلام من الصيدلية بعد مراجعة الصيدلي." },
  { id: "p05", slug: "cetaphil-cleanser-250", sku: "SKN-2001", name: "سيتافيل غسول لطيف ٢٥٠ مل", brand: "Cetaphil", cat: "skin-care", price: 265, old: 310, stock: 23, published: true, orderable: true, rx: false, featured: true, bestseller: true, desc: "غسول يومي للبشرة الحساسة، خالٍ من الصابون والعطور." },
  { id: "p06", slug: "la-roche-sunscreen-50", sku: "SKN-2002", name: "لا روش بوزيه واقي شمس SPF50", brand: "La Roche-Posay", cat: "skin-care", price: 620, old: 0, stock: 11, published: true, orderable: true, rx: false, featured: true, bestseller: false, desc: "واقي شمس واسع الطيف للبشرة الدهنية، مقاوم للماء." },
  { id: "p07", slug: "eucerin-moisture-50", sku: "SKN-2003", name: "يوسيرين مرطب ٥٠ مل", brand: "Eucerin", cat: "skin-care", price: 340, old: 0, stock: 0, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "مرطب يومي للبشرة الجافة جدًا. غير متوفر حاليًا." },
  { id: "p08", slug: "pantene-shampoo-400", sku: "HAR-3001", name: "بانتين شامبو ٤٠٠ مل", brand: "Pantene", cat: "hair-care", price: 145, old: 0, stock: 37, published: true, orderable: true, rx: false, featured: false, bestseller: true, desc: "شامبو لإصلاح الشعر التالف، للاستخدام اليومي." },
  { id: "p09", slug: "vicks-vapo", sku: "HAR-3002", name: "فيكس فابورب ٢٥ مل", brand: "Vicks", cat: "hair-care", price: 62, old: 0, stock: 19, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "مرهم للاستنشاق عند الزكام. للاستخدام الخارجي فقط." },
  { id: "p10", slug: "maybelline-mascara", sku: "COS-4001", name: "ميبيلين ماسكارا", brand: "Maybelline", cat: "cosmetics", price: 275, old: 320, stock: 14, published: true, orderable: true, rx: false, featured: true, bestseller: false, desc: "ماسكارا لتكثيف الرموش، مقاومة للتلطخ." },
  { id: "p11", slug: "bourjois-lipstick", sku: "COS-4002", name: "بورجوا أحمر شفاه", brand: "Bourjois", cat: "cosmetics", price: 190, old: 0, stock: 9, published: false, orderable: true, rx: false, featured: false, bestseller: false, desc: "أحمر شفاه مطفي، درجة طبيعية. منتج مخفي حاليًا من الموقع." },
  { id: "p12", slug: "nivea-body-lotion-400", sku: "BDY-5001", name: "نيفيا لوشن للجسم ٤٠٠ مل", brand: "Nivea", cat: "body-care", price: 210, old: 0, stock: 28, published: true, orderable: true, rx: false, featured: false, bestseller: true, desc: "لوشن مرطب سريع الامتصاص للجسم." },
  { id: "p13", slug: "dettol-soap-4", sku: "BDY-5002", name: "ديتول صابون ٤ قطع", brand: "Dettol", cat: "body-care", price: 95, old: 110, stock: 33, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "صابون مضاد للبكتيريا، عبوة ٤ قطع." },
  { id: "p14", slug: "vitamin-d3-1000", sku: "VIT-6001", name: "فيتامين د٣ ١٠٠٠ وحدة — ٦٠ كبسولة", brand: "Nature Made", cat: "vitamins", price: 180, old: 0, stock: 45, published: true, orderable: true, rx: false, featured: true, bestseller: true, desc: "مكمل فيتامين د٣. لا تُستخدم الجرعة بدون استشارة الصيدلي." },
  { id: "p15", slug: "omega-3-60", sku: "VIT-6002", name: "أوميجا ٣ — ٦٠ كبسولة", brand: "Now Foods", cat: "vitamins", price: 420, old: 0, stock: 16, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "مكمل زيت السمك، غني بالأوميجا ٣." },
  { id: "p16", slug: "vitamin-c-1000", sku: "VIT-6003", name: "فيتامين سي ١٠٠٠ — ٢٠ قرص فوار", brand: "Redoxon", cat: "vitamins", price: 130, old: 155, stock: 4, published: true, orderable: true, rx: false, featured: false, bestseller: true, desc: "أقراص فوارة لفيتامين سي. مخزون منخفض." },
  { id: "p17", slug: "pampers-3-52", sku: "BAB-7001", name: "بامبرز رقم ٣ — ٥٢ حفاضة", brand: "Pampers", cat: "mother-baby", price: 480, old: 520, stock: 21, published: true, orderable: true, rx: false, featured: true, bestseller: true, desc: "حفاضات مقاس ٣ (٤–٩ كجم)." },
  { id: "p18", slug: "nan-2-400", sku: "BAB-7002", name: "نان ٢ حليب أطفال ٤٠٠ جم", brand: "Nestlé", cat: "mother-baby", price: 320, old: 0, stock: 12, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "حليب أطفال من ٦ إلى ١٢ شهر. اتبع تعليمات التحضير على العلبة." },
  { id: "p19", slug: "baby-wipes-72", sku: "BAB-7003", name: "مناديل أطفال ٧٢ منديل", brand: "Johnson's", cat: "mother-baby", price: 65, old: 0, stock: 54, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "مناديل مبللة خالية من الكحول." },
  { id: "p20", slug: "glucometer-kit", sku: "SUP-8001", name: "جهاز قياس السكر + ٥٠ شريط", brand: "Accu-Chek", cat: "medical-supplies", price: 890, old: 990, stock: 7, published: true, orderable: true, rx: false, featured: true, bestseller: false, desc: "جهاز قياس سكر الدم مع شرائط وإبر." },
  { id: "p21", slug: "digital-thermometer", sku: "SUP-8002", name: "ترمومتر رقمي", brand: "Omron", cat: "medical-supplies", price: 175, old: 0, stock: 25, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "ترمومتر رقمي لقياس الحرارة." },
  { id: "p22", slug: "colgate-toothpaste-100", sku: "PER-9001", name: "كولجيت معجون أسنان ١٠٠ مل", brand: "Colgate", cat: "personal-care", price: 58, old: 0, stock: 61, published: true, orderable: true, rx: false, featured: false, bestseller: true, desc: "معجون أسنان بالفلورايد." },
  { id: "p23", slug: "gillette-fusion-4", sku: "PER-9002", name: "جيلليت ماكينة حلاقة فيوجن", brand: "Gillette", cat: "personal-care", price: 260, old: 290, stock: 13, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "ماكينة حلاقة بـ٥ شفرات مع رأس بديل." },
  { id: "p24", slug: "hand-sanitizer-500", sku: "PER-9003", name: "مطهر يدين ٥٠٠ مل", brand: "Lifebuoy", cat: "personal-care", price: 75, old: 0, stock: 3, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "جل مطهر لليدين بتركيز ٧٠٪ كحول." },
  { id: "p25", slug: "compound-lightening-cream", sku: "CMP-8001", name: "كريم مركّب لتفتيح المناطق الداكنة — ٥٠ جم", brand: "تركيبة الصيدلية", cat: "compounds", price: 180, old: 0, stock: 12, published: true, orderable: true, rx: false, featured: true, bestseller: false, desc: "تركيبة تجريبية تُحضّر داخل الصيدلية حسب تعليمات الصيدلي. البيانات تجريبية للعرض فقط." },
  { id: "p26", slug: "compound-scalp-lotion", sku: "CMP-8002", name: "محلول مركّب للفروة ضد القشرة — ١٠٠ مل", brand: "تركيبة الصيدلية", cat: "compounds", price: 140, old: 0, stock: 9, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "محلول تجريبي يُحضّر في الصيدلية ويُستخدم للفروة حسب إرشاد الصيدلي. البيانات تجريبية." },
  { id: "p27", slug: "compound-heel-ointment", sku: "CMP-8003", name: "مرهم مركّب لتشقّق الكعبين — ٤٠ جم", brand: "تركيبة الصيدلية", cat: "compounds", price: 95, old: 0, stock: 18, published: true, orderable: true, rx: false, featured: false, bestseller: true, desc: "مرهم تجريبي مركّب للترطيب العميق وتشقّق الكعبين. البيانات تجريبية للعرض فقط." },
  { id: "p28", slug: "compound-moisturizing-lotion", sku: "CMP-8004", name: "لوشن مركّب لترطيب البشرة الجافة جدًا — ١٢٠ مل", brand: "تركيبة الصيدلية", cat: "compounds", price: 210, old: 0, stock: 7, published: true, orderable: true, rx: false, featured: false, bestseller: false, desc: "لوشن تجريبي مركّب للبشرة الجافة جدًا، يُحضّر بعد الطلب. البيانات تجريبية للعرض فقط." },
];

export const banners = [
  { id: "b1", title: "خصم ١٥٪ على العناية بالبشرة", text: "منتجات مختارة، العرض ساري لفترة محدودة.", cta: "تسوق العروض", link: "#/category/offers", tone: "green" },
  { id: "b2", title: "توصيل مجاني فوق 300 ج.م", text: "طلبك يوصلك في نفس اليوم داخل بنها.", cta: "اطلب دلوقتي", link: "#/products", tone: "mint" }
];

export const governorates = ["القليوبية", "القاهرة", "الجيزة", "الشرقية", "الغربية", "المنوفية", "الإسكندرية", "الدقهلية", "أسيوط", "أخرى"];

export const demoOrders = [
  { number: "ORD-1042", customer: "سارة م.", phone: "01000000001", gov: "القليوبية", total: 313, items: 3, status: "new", date: "2026-12-30 11:20" },
  { number: "ORD-1041", customer: "أحمد ع.", phone: "01000000002", gov: "القاهرة", total: 620, items: 1, status: "preparing", date: "2026-12-30 10:05" },
  { number: "ORD-1040", customer: "منى ص.", phone: "01000000003", gov: "القليوبية", total: 145, items: 2, status: "out", date: "2026-12-29 19:40" },
  { number: "ORD-1039", customer: "خالد ف.", phone: "01000000004", gov: "المنوفية", total: 890, items: 1, status: "delivered", date: "2026-12-29 14:12" },
  { number: "ORD-1038", customer: "نورا ح.", phone: "01000000005", gov: "القاهرة", total: 210, items: 1, status: "cancelled", date: "2026-12-28 17:55" }
];

export const coupons = [
  { code: "WELCOME10", type: "نسبة", value: "١٠٪", min: 200, used: 14, limit: 100, active: true },
  { code: "SKIN15", type: "نسبة", value: "١٥٪", min: 400, used: 6, limit: 50, active: true },
  { code: "OLD5", type: "مبلغ", value: "٥ ج.م", min: 100, used: 40, limit: 40, active: false }
];

export const movements = [
  { date: "2026-12-30 09:10", sku: "MED-1001", name: "بانادول أدفانس ٢٤ قرص", type: "in", qty: 30, by: "أمين المخزن" },
  { date: "2026-12-30 08:40", sku: "SKN-2003", name: "يوسيرين مرطب ٥٠ مل", type: "out", qty: 12, by: "نظام الطلبات" },
  { date: "2026-12-29 20:15", sku: "VIT-6003", name: "فيتامين سي ١٠٠٠ فوار", type: "out", qty: 26, by: "نظام الطلبات" },
  { date: "2026-12-29 12:00", sku: "BAB-7001", name: "بامبرز رقم ٣", type: "in", qty: 24, by: "أمين المخزن" }
];

export const activity = [
  { at: "2026-12-30 11:22", who: "المدير", what: "تحديث حالة الطلب ORD-1042 إلى «جديد»" },
  { at: "2026-12-30 10:40", who: "الصيدلي", what: "تغيير سعر «سيتافيل غسول» من ٢٧٩ إلى ٢٦٥ ج.م" },
  { at: "2026-12-30 09:15", who: "المدير", what: "إضافة كمية ٣٠ إلى بانادول أدفانس" },
  { at: "2026-12-29 18:03", who: "المالك", what: "إخفاء منتج «بورجوا أحمر شفاه» من الموقع" }
];

export const roles = [
  { role: "Owner", ar: "المالك", perms: "كل الصلاحيات، بما فيها الإعدادات والمستخدمون" },
  { role: "Manager", ar: "مدير", perms: "المنتجات والمخزون والطلبات والتقارير، بدون إدارة المستخدمين" },
  { role: "Pharmacist", ar: "صيدلي", perms: "مراجعة الأدوية وتفعيل البيع أونلاين وتحديث المخزون" },
  { role: "Employee", ar: "موظف", perms: "عرض الطلبات وتحديث حالات التوصيل فقط" }
];

export const statusMap = {
  new: { ar: "جديد", cls: "st-new" },
  confirmed: { ar: "تم التأكيد", cls: "st-confirmed" },
  preparing: { ar: "جارٍ التجهيز", cls: "st-preparing" },
  out: { ar: "خرج للتوصيل", cls: "st-out" },
  delivered: { ar: "تم التسليم", cls: "st-delivered" },
  cancelled: { ar: "ملغي", cls: "st-cancelled" }
};
