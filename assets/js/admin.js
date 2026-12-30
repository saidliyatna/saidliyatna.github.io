/* لوحة التحكم — المرحلة الثالثة: بيانات حقيقية من القاعدة + صلاحيات حسب الدور.
   كل الحماية الفعلية على مستوى الصفوف موجودة في RLS؛ الواجهة بتخفي اللي مش مسموح وتوضح الخطأ لو رفض الخادم. */
import { money, esc, toast, api } from "./store.js";
import { getSession, getProfile, signOut } from "./auth.js";
import { dbEnabled, adminTable, adminPatch, adminInsert, adminRpc, uploadProductImage } from "./db.js";
import { ROLE_SECTIONS, ROLE_WRITE, ROLE_LABELS } from "./config.js";

const app = document.getElementById("adm-app");
const state = { token: null, profile: null, role: "employee", live: dbEnabled() };

const SECTIONS = [
  ["dashboard", "الرئيسية"], ["products", "المنتجات"], ["categories", "الأقسام"], ["orders", "الطلبات"],
  ["inventory", "المخزون"], ["customers", "العملاء"], ["discounts", "الخصومات"], ["banners", "البانرات"],
  ["reports", "التقارير"], ["activity", "سجل النشاطات"], ["users", "المستخدمون والصلاحيات"], ["settings", "الإعدادات"]
];

const allowed = (key) => (ROLE_SECTIONS[state.role] || []).includes(key);
const canWrite = (key) => (ROLE_WRITE[state.role] || []).includes(key);

const head = (title, sub) => `<div class="adm-head"><div><h1 style="margin:0;font-size:1.15rem">${title}</h1><div class="small muted">${sub}</div></div>
  <a class="btn btn-ghost btn-sm" href="/" target="_blank" rel="noopener">فتح المتجر ↗</a></div>`;

const WRITABLE = ["products", "categories", "orders", "banners", "discounts", "settings", "users"];
const liveNote = () => state.live
  ? `<div class="note">متصل بقاعدة البيانات · دورك: <b>${ROLE_LABELS[state.role] || state.role}</b>${WRITABLE.includes(currentKey) && !canWrite(currentKey) ? " · للعرض فقط (دورك مش مسموح له بالتعديل هنا)" : ""}</div>`
  : `<div class="note"><b>غير متصل بقاعدة البيانات</b> — البيانات المعروضة تجريبية.</div>`;

let currentKey = "dashboard";

/* ===== قراءات ===== */
async function loadOrders() {
  if (!state.live) return (await api.getDemoOrders()).map(o => ({ ...o }));
  const rows = await adminTable("orders", "select=id,order_number,status,total,governorate,area,address_line,notes,created_at,customers(name,phone),order_items(product_name,qty,line_total)&order=created_at.desc&limit=200", state.token);
  return rows.map(r => ({
    id: r.id, number: r.order_number, status: r.status, total: Number(r.total),
    customer: r.customers?.name || "—", phone: r.customers?.phone || "",
    gov: r.governorate, area: r.area, address: r.address_line, notes: r.notes || "",
    date: new Date(r.created_at).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" }),
    rawDate: r.created_at,
    items: r.order_items || []
  }));
}

async function loadProducts() {
  if (!state.live) return api.getAllProducts();
  const rows = await adminTable("products", "select=id,sku,slug,name,price,compare_at_price,stock,published,orderable_online,requires_rx,featured,categories(slug,name_ar,enabled),brands(name)&order=created_at.desc&limit=500", state.token);
  return rows.map(r => ({
    id: r.id, sku: r.sku, slug: r.slug, name: r.name, price: Number(r.price),
    old: r.compare_at_price ? Number(r.compare_at_price) : 0, stock: r.stock,
    published: !!r.published, orderable: !!r.orderable_online, rx: !!r.requires_rx,
    cat: r.categories?.slug || "", brand: r.brands?.name || "",
    catEnabled: r.categories ? r.categories.enabled !== false : false
  }));
}

async function loadCategories() {
  if (!state.live) return api.getCategoriesAll();
  const rows = await adminTable("categories", "select=id,slug,name_ar,icon,sort_order,enabled&order=sort_order.asc", state.token);
  const counts = {};
  const all = await loadProducts();
  all.forEach(p => { counts[p.cat] = (counts[p.cat] || 0) + 1; });
  counts["offers"] = all.filter(p => p.old > p.price).length;
  return rows.map(r => ({ id: r.id, slug: r.slug, name: r.name_ar, icon: r.icon, enabled: r.enabled !== false, count: counts[r.slug] || 0 }));
}

async function loadMovements() {
  if (!state.live) return api.getMovements();
  const rows = await adminTable("inventory_movements", "select=type,qty,reason,created_at,products(name)&order=created_at.desc&limit=100", state.token);
  return rows.map(r => ({
    date: new Date(r.created_at).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" }),
    rawDate: r.created_at,
    name: r.products?.name || "—", type: r.type, qty: r.qty, by: r.reason || "—"
  }));
}

async function loadCustomers() {
  if (!state.live) {
    const list = await api.getDemoOrders(); const by = {};
    list.forEach(o => { by[o.phone] = by[o.phone] || { name: o.customer, phone: o.phone, gov: o.gov, orders: 0, total: 0 }; by[o.phone].orders++; by[o.phone].total += o.total; });
    return Object.values(by);
  }
  const rows = await adminTable("customers", "select=id,name,phone,created_at,orders(count),order_totals:orders(total)&order=created_at.desc&limit=200", state.token);
  return rows.map(r => {
    const totals = (r.order_totals || []).map(o => Number(o.total));
    return { name: r.name, phone: r.phone, gov: "", orders: r.orders?.[0]?.count ?? totals.length, total: totals.reduce((s, n) => s + n, 0) };
  });
}

async function loadCoupons() {
  if (!state.live) return api.getCoupons();
  const rows = await adminTable("coupons", "select=id,code,kind,value,min_order,usage_limit,used_count,active&order=code.asc", state.token);
  return rows.map(r => ({ id: r.id, code: r.code, type: r.kind === "percent" ? "نسبة %" : "مبلغ ثابت", value: Number(r.value), min: Number(r.min_order), used: r.used_count, limit: r.usage_limit ?? "∞", active: !!r.active }));
}

async function loadBanners() {
  if (!state.live) return api.getBanners();
  const rows = await adminTable("banners", "select=id,title,body,cta_label,link,active,sort_order&order=sort_order.asc", state.token);
  return rows.map(r => ({ id: r.id, title: r.title, text: r.body, cta: r.cta_label, link: r.link, active: !!r.active }));
}

async function loadActivity() {
  if (!state.live) return api.getActivity();
  const rows = await adminTable("activity_logs", "select=action,entity,created_at,details&order=created_at.desc&limit=80", state.token);
  return rows.map(r => ({
    at: new Date(r.created_at).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" }),
    who: (r.details && r.details.actor) || "—",
    what: (r.details && r.details.summary) || (r.action + " · " + r.entity)
  }));
}

async function loadStaff() {
  if (!state.live) return [];
  const rows = await adminTable("staff_profiles", "select=user_id,full_name,role,active,created_at&order=created_at.asc", state.token);
  return rows;
}

async function loadSettings() {
  if (!state.live) return api.getSettings();
  const rows = await adminTable("store_settings", "select=*&id=eq.1", state.token);
  if (!rows[0]) return api.getSettings();
  const r = rows[0];
  return { storeName: r.store_name, tagline: r.tagline, whatsapp: r.whatsapp, phone: r.phone, address: r.address, hours: r.hours, deliveryFee: Number(r.delivery_fee), freeDeliveryOver: Number(r.free_delivery_over), primary: r.primary_color };
}

/* ===== سجل النشاط (best effort) ===== */
async function logAction(action, entity, summary, entityId) {
  if (!state.live) return;
  try {
    await adminInsert("activity_logs", [{
      action, entity, entity_id: entityId ? String(entityId) : null,
      details: { summary, actor: state.profile?.full_name || state.profile?.email || "—", role: state.role }
    }], state.token);
  } catch (e) { console.warn("log failed", e.message); }
}

/* ===== العروض ===== */
async function dashboard() {
  const [orders, products, acts] = await Promise.all([loadOrders(), loadProducts(), loadActivity()]);
  const sm = api.statusMap();
  const sales = orders.filter(o => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  const low = products.filter(p => p.stock <= 10);
  const kpi = (n, l) => `<div class="kpi"><div class="n">${n}</div><div class="l">${l}</div></div>`;
  return head("لوحة التحكم", "ملخص النشاط والطلبات") + liveNote() + `
    <div class="kpis">
      ${kpi(orders.length, "إجمالي الطلبات")}
      ${kpi(orders.filter(o => o.status === "new").length, "طلبات جديدة")}
      ${kpi(orders.filter(o => o.status === "delivered").length, "طلبات مكتملة")}
      ${kpi(money(sales), "إجمالي المبيعات")}
      ${kpi(products.length, "منتجات")}
      ${kpi(low.length, "مخزون منخفض")}
      ${kpi(products.filter(p => !p.published).length, "منتجات مخفية")}
      ${kpi(products.filter(p => !p.orderable || p.rx).length, "غير متاح للطلب أونلاين")}
    </div>
    <div class="panel"><h2>أحدث الطلبات</h2><div class="tbl-wrap"><table><thead><tr><th>رقم الطلب</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th><th>التاريخ</th></tr></thead><tbody>
      ${orders.slice(0, 5).map(o => `<tr><td>${esc(o.number)}</td><td>${esc(o.customer)}</td><td>${money(o.total)}</td><td><span class="st ${(sm[o.status] || {}).cls || "st-new"}">${(sm[o.status] || {}).ar || o.status}</span></td><td class="small muted">${esc(o.date)}</td></tr>`).join("") || '<tr><td colspan="5" class="small muted">مفيش طلبات لحد الآن.</td></tr>'}
    </tbody></table></div></div>
    <div class="panel"><h2>مخزون منخفض (١٠ أو أقل)</h2><div class="tbl-wrap"><table><thead><tr><th>المنتج</th><th>الكود</th><th>المتوفر</th></tr></thead><tbody>
      ${low.map(p => `<tr><td>${esc(p.name)}</td><td class="small muted">${esc(p.sku)}</td><td>${p.stock === 0 ? '<span class="st st-cancelled">نفد</span>' : p.stock}</td></tr>`).join("") || '<tr><td colspan="3" class="small muted">كل الأرصدة كويسة.</td></tr>'}
    </tbody></table></div></div>
    <div class="panel"><h2>آخر النشاطات</h2><ul style="margin:0;padding-inline-start:18px;font-size:.84rem">${acts.slice(0, 5).map(a => `<li>${esc(a.what)} <span class="small muted">— ${esc(a.who)} · ${esc(a.at)}</span></li>`).join("") || '<li class="small muted">مفيش نشاط مسجّل بعد.</li>'}</ul></div>`;
}

async function products() {
  const list = await loadProducts();
  const cats = await loadCategories();
  return head("المنتجات", `${list.length} منتج`) + liveNote() + `
    ${canWrite("products") ? '<div style="margin:0 0 12px"><button class="btn" id="p-new">+ إضافة منتج جديد</button></div>' : ""}
    <div class="panel">
      <div class="toolbar">
        <input id="p-q" placeholder="ابحث بالاسم أو الكود…" aria-label="بحث">
        <select id="p-cat" aria-label="القسم"><option value="">كل الأقسام</option>${cats.map(c => `<option value="${c.slug}">${esc(c.name)}</option>`).join("")}</select>
        <select id="p-state" aria-label="الحالة"><option value="">الكل</option><option value="pub">منشور</option><option value="hid">مخفي</option><option value="low">مخزون منخفض</option><option value="norx">غير قابل للطلب</option></select>
      </div>
      <div class="tbl-wrap"><table><thead><tr><th>المنتج</th><th>الكود</th><th>القسم</th><th>السعر</th><th>المخزون</th><th>الحالة</th><th>الطلب أونلاين</th><th>ظهور المتجر</th>${canWrite("products") ? "<th>تحكم</th>" : ""}</tr></thead><tbody id="p-rows"></tbody></table></div>
      <p class="small muted" style="margin-top:8px">منتجات الأقسام المتوقفة (زي الأدوية) موجودة هنا لكن مخفية من المتجر بالكامل، وتظهر تاني بتفعيل القسم.</p>
    </div>
    <div id="p-edit"></div>`;
}

async function categories() {
  const cats = await loadCategories();
  return head("الأقسام", `${cats.length} قسم`) + liveNote() + `<div class="panel"><div class="tbl-wrap"><table><thead><tr><th>القسم</th><th>المعرّف</th><th>عدد المنتجات</th><th>الحالة</th>${canWrite("categories") ? "<th>تحكم</th>" : ""}</tr></thead><tbody>
    ${cats.map(c => `<tr><td>${esc(c.name)}</td><td class="small muted">${esc(c.slug)}</td><td>${c.count}</td><td>${c.enabled ? '<span class="st st-delivered">مفعّل</span>' : '<span class="st st-cancelled">متوقف (مخفي من المتجر)</span>'}</td>
      ${canWrite("categories") ? `<td><button class="btn btn-ghost btn-sm" data-cat="${esc(c.slug)}" data-on="${c.enabled ? "1" : "0"}">${c.enabled ? "إيقاف" : "تفعيل"}</button></td>` : ""}</tr>`).join("")}
    </tbody></table></div>
    <p class="small muted" style="margin-top:8px">إيقاف قسم بيخفي كل منتجاته من المتجر فورًا مع الاحتفاظ بها هنا.</p></div>`;
}

async function orders() {
  const list = await loadOrders();
  const sm = api.statusMap();
  return head("الطلبات", `${list.length} طلب`) + liveNote() + `
    <div class="panel">
      <div class="toolbar">
        <select id="o-st" aria-label="الحالة"><option value="">كل الحالات</option>${Object.entries(sm).map(([k, v]) => `<option value="${k}">${v.ar}</option>`).join("")}</select>
        <input id="o-q" placeholder="رقم الطلب أو الموبايل أو اسم العميل…" aria-label="بحث في الطلبات">
        <label class="small muted" for="o-from">من</label><input id="o-from" type="date" aria-label="من تاريخ">
        <label class="small muted" for="o-to">إلى</label><input id="o-to" type="date" aria-label="إلى تاريخ">
      </div>
      <div class="tbl-wrap"><table><thead><tr><th>الطلب</th><th>العميل</th><th>المحافظة</th><th>الإجمالي</th><th>الحالة</th><th>التاريخ</th>${canWrite("orders") ? "<th>تغيير الحالة</th>" : ""}</tr></thead><tbody id="o-rows"></tbody></table></div>
      <p class="small muted" style="margin-top:8px">تغيير الحالة بيتسجل في سجل الطلب مع اسم من غيّرها.</p>
    </div>`;
}

async function inventory() {
  const [list, moves] = await Promise.all([loadProducts(), loadMovements()]);
  return head("المخزون", "الأرصدة وحركات الدخول والخروج") + liveNote() + `
    <div class="panel"><h2>الحركات الأخيرة</h2><div class="tbl-wrap"><table><thead><tr><th>التاريخ</th><th>المنتج</th><th>النوع</th><th>الكمية</th><th>السبب</th></tr></thead><tbody>
      ${moves.map(m => `<tr><td class="small muted">${esc(m.date)}</td><td>${esc(m.name)}</td><td>${m.type === "in" ? '<span class="st st-delivered">إضافة</span>' : m.type === "out" ? '<span class="st st-out">صرف</span>' : '<span class="st st-preparing">تسوية</span>'}</td><td>${m.qty}</td><td class="small muted">${esc(m.by)}</td></tr>`).join("") || '<tr><td colspan="5" class="small muted">مفيش حركات مخزون بعد.</td></tr>'}
    </tbody></table></div></div>
    <div class="panel"><h2>الأرصدة</h2><div class="tbl-wrap"><table><thead><tr><th>المنتج</th><th>الكود</th><th>المخزون</th><th>الحالة</th></tr></thead><tbody>
      ${list.slice().sort((a, b) => a.stock - b.stock).map(p => `<tr><td>${esc(p.name)}</td><td class="small muted">${esc(p.sku)}</td><td>${p.stock}</td><td>${p.stock === 0 ? '<span class="st st-cancelled">نفد</span>' : p.stock <= 10 ? '<span class="st st-preparing">منخفض</span>' : '<span class="st st-delivered">متوفر</span>'}</td></tr>`).join("")}
    </tbody></table></div></div>`;
}

async function customers() {
  const rows = await loadCustomers();
  return head("العملاء", `${rows.length} عميل`) + liveNote() + `
    <div class="panel"><div class="tbl-wrap"><table><thead><tr><th>العميل</th><th>الموبايل</th><th>الطلبات</th><th>إجمالي الشراء</th></tr></thead><tbody>
      ${rows.map(c => `<tr><td>${esc(c.name)}</td><td class="small muted">${esc(String(c.phone).slice(0, 4))}****${esc(String(c.phone).slice(-2))}</td><td>${c.orders}</td><td>${money(c.total)}</td></tr>`).join("") || '<tr><td colspan="4" class="small muted">مفيش عملاء بعد.</td></tr>'}
    </tbody></table></div>
    <p class="small muted" style="margin-top:8px">أرقام الموبايل مقنّعة حمايةً للخصوصية.</p></div>`;
}

async function discounts() {
  const list = await loadCoupons();
  return head("الخصومات والكوبونات", `${list.length} كوبون`) + liveNote() + `
    <div class="panel"><div class="tbl-wrap"><table><thead><tr><th>الكود</th><th>النوع</th><th>القيمة</th><th>أقل مبلغ</th><th>الاستخدام</th><th>الحالة</th>${canWrite("discounts") ? "<th>تحكم</th>" : ""}</tr></thead><tbody>
      ${list.map(c => `<tr><td><b>${esc(c.code)}</b></td><td>${esc(c.type)}</td><td>${esc(c.value)}</td><td>${money(c.min)}</td><td>${c.used} / ${c.limit}</td><td>${c.active ? '<span class="st st-delivered">مفعّل</span>' : '<span class="st st-cancelled">متوقف</span>'}</td>
        ${canWrite("discounts") ? `<td><button class="btn btn-ghost btn-sm" data-ctoggle="${esc(c.id)}" data-on="${c.active ? "1" : "0"}">${c.active ? "إيقاف" : "تفعيل"}</button></td>` : ""}</tr>`).join("") || '<tr><td colspan="7" class="small muted">مفيش كوبونات.</td></tr>'}
    </tbody></table></div>
    ${canWrite("discounts") ? `<h2 style="margin-top:18px">كوبون جديد</h2>
      <div class="form-grid">
        <div class="fld"><label for="cp-code">الكود</label><input id="cp-code" placeholder="RAMADAN20"></div>
        <div class="fld"><label for="cp-kind">النوع</label><select id="cp-kind"><option value="percent">نسبة %</option><option value="amount">مبلغ ثابت</option></select></div>
        <div class="fld"><label for="cp-val">القيمة</label><input id="cp-val" type="number" min="1" step="1" placeholder="10"></div>
        <div class="fld"><label for="cp-min">أقل مبلغ للطلب</label><input id="cp-min" type="number" min="0" step="1" placeholder="150"></div>
      </div>
      <button class="btn" id="cp-add" style="margin-top:12px">إضافة الكوبون</button>` : ""}</div>`;
}

async function banners() {
  const list = await loadBanners();
  return head("البانرات", "بانرات الصفحة الرئيسية") + liveNote() + `
    <div class="panel"><div class="tbl-wrap"><table><thead><tr><th>العنوان</th><th>النص</th><th>الزر</th><th>الرابط</th><th>الحالة</th>${canWrite("banners") ? "<th>تحكم</th>" : ""}</tr></thead><tbody>
      ${list.map(b => `<tr><td>${esc(b.title)}</td><td class="small muted">${esc(b.text)}</td><td>${esc(b.cta)}</td><td class="small muted">${esc(b.link)}</td><td>${b.active ? '<span class="st st-delivered">ظاهر</span>' : '<span class="st st-cancelled">متوقف</span>'}</td>
      ${canWrite("banners") ? `<td><button class="btn btn-ghost btn-sm" data-btoggle="${esc(b.id)}" data-on="${b.active ? "1" : "0"}">${b.active ? "إيقاف" : "تشغيل"}</button></td>` : ""}</tr>`).join("") || '<tr><td colspan="6" class="small muted">مفيش بانرات.</td></tr>'}
    </tbody></table></div>
    ${canWrite("banners") ? '<p class="small muted" style="margin-top:8px">إيقاف بانر بيشيله من الرئيسية فورًا من غير حذف.</p>' : ""}</div>`;
}

async function reports() {
  const [orders, products] = await Promise.all([loadOrders(), loadProducts()]);
  const sm = api.statusMap();
  const byStatus = Object.keys(sm).map(k => ({ k, label: sm[k].ar, n: orders.filter(o => o.status === k).length }));
  const max = Math.max(1, ...byStatus.map(b => b.n));
  const top = products.slice(0, 5);
  const maxStock = Math.max(1, ...top.map(p => p.stock));
  const paid = orders.filter(o => o.status !== "cancelled");
  return head("التقارير", "ملخص المبيعات والطلبات") + liveNote() + `
    <div class="panel"><h2>الطلبات حسب الحالة</h2><div class="bars">
      ${byStatus.map(b => `<div class="bar"><span>${b.label}</span><div class="track"><div class="fill" style="width:${(b.n / max) * 100}%"></div></div><span>${b.n}</span></div>`).join("")}
    </div></div>
    <div class="panel"><h2>أعلى المنتجات مخزونًا</h2><div class="bars">
      ${top.map(p => `<div class="bar"><span class="small">${esc(p.name.slice(0, 18))}</span><div class="track"><div class="fill" style="width:${(p.stock / maxStock) * 100}%"></div></div><span>${p.stock}</span></div>`).join("")}
    </div></div>
    <div class="panel"><h2>تصدير</h2>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn" id="exp-orders">تصدير الطلبات (CSV)</button>
        <button class="btn btn-ghost" id="exp-products">تصدير المنتجات (CSV)</button>
      </div>
      <p class="small muted" style="margin-top:8px">الملف بينزل على جهازك ويفتح في Excel بالعربي.</p></div>
    <div class="panel"><h2>ملخص</h2><p class="small">إجمالي المبيعات (بدون الملغي): <b>${money(paid.reduce((s, o) => s + o.total, 0))}</b> · عدد الطلبات: <b>${orders.length}</b> · متوسط قيمة الطلب: <b>${money(paid.length ? Math.round(paid.reduce((s, o) => s + o.total, 0) / paid.length) : 0)}</b></p></div>`;
}

async function activity() {
  const list = await loadActivity();
  return head("سجل النشاطات", "العمليات الإدارية المهمة") + liveNote() + `
    <div class="panel"><div class="tbl-wrap"><table><thead><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th></tr></thead><tbody>
      ${list.map(a => `<tr><td class="small muted">${esc(a.at)}</td><td>${esc(a.who)}</td><td>${esc(a.what)}</td></tr>`).join("") || '<tr><td colspan="3" class="small muted">مفيش نشاط مسجّل.</td></tr>'}
    </tbody></table></div></div>`;
}

async function users() {
  let staff = [];
  try { staff = await adminRpc("admin_list_staff", {}, state.token) || []; } catch (e) { staff = await loadStaff(); }
  const roles = Object.entries(ROLE_LABELS);
  const owner = state.role === "owner";
  return head("المستخدمون والصلاحيات", `${staff.length} مستخدم`) + liveNote() + `
    <div class="panel"><div class="tbl-wrap"><table><thead><tr><th>الاسم</th><th>البريد</th><th>الدور</th><th>الحالة</th>${owner ? "<th>تحكم</th>" : ""}</tr></thead><tbody>
      ${staff.map(s => `<tr><td>${esc(s.full_name || "—")}</td><td class="small muted">${esc(s.email || "")}</td>
        <td>${owner ? `<select data-srole="${esc(s.user_id)}">${roles.map(([k, v]) => `<option value="${k}" ${k === s.role ? "selected" : ""}>${v}</option>`).join("")}</select>` : esc(ROLE_LABELS[s.role] || s.role)}</td>
        <td>${s.active ? '<span class="st st-delivered">مفعّل</span>' : '<span class="st st-cancelled">موقوف</span>'}</td>
        ${owner ? `<td><button class="btn btn-ghost btn-sm" data-sact="${esc(s.user_id)}" data-on="${s.active ? "1" : "0"}">${s.active ? "إيقاف" : "تفعيل"}</button></td>` : ""}</tr>`).join("") || '<tr><td colspan="5" class="small muted">مفيش مستخدمين.</td></tr>'}
    </tbody></table></div>
    ${owner ? `<h2 style="margin-top:18px">إضافة موظف</h2>
      <p class="small muted">الحساب لازم يكون موجود بالفعل في Supabase (Authentication → Users → Add user). اكتب نفس البريد هنا واختار الدور.</p>
      <div class="form-grid">
        <div class="fld"><label for="stf-email">بريد الموظف</label><input id="stf-email" type="email" placeholder="name@example.com"></div>
        <div class="fld"><label for="stf-name">الاسم</label><input id="stf-name" placeholder="اسم الموظف"></div>
        <div class="fld"><label for="stf-role">الدور</label><select id="stf-role">${roles.map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
      </div>
      <button class="btn" id="stf-add" style="margin-top:12px">إضافة</button>` : ""}
    </div>`;
}

async function settings() {
  const s = await loadSettings();
  const ro = !canWrite("settings");
  const field = (label, id, val, type = "text") => `<div class="fld"><label for="${id}">${label}</label>${ro ? `<div class="val">${esc(val)}</div>` : `<input id="${id}" type="${type}" value="${esc(val)}">`}</div>`;
  return head("الإعدادات", "هوية الصيدلية والتوصيل والتواصل") + liveNote() + `
    <div class="panel">
      <div class="form-grid">
        ${field("اسم الصيدلية", "st-name", s.storeName)}
        ${field("الوصف", "st-tag", s.tagline)}
        ${field("رقم واتساب", "st-wa", s.whatsapp)}
        ${field("التليفون", "st-phone", s.phone)}
        ${field("العنوان", "st-addr", s.address)}
        ${field("ساعات العمل", "st-hours", s.hours)}
        ${field("رسوم التوصيل", "st-fee", s.deliveryFee, "number")}
        ${field("توصيل مجاني فوق", "st-free", s.freeDeliveryOver, "number")}
      </div>
      ${ro ? '<p class="small muted" style="margin-top:8px">التعديل متاح لدور المالك فقط.</p>' : '<button class="btn" id="st-save" style="margin-top:14px">حفظ الإعدادات</button>'}
    </div>`;
}

const VIEWS = { dashboard, products, categories, orders, inventory, customers, discounts, banners, reports, activity, users, settings };

function nav(active) {
  document.getElementById("adm-nav").innerHTML = SECTIONS.filter(([k]) => allowed(k))
    .map(([k, label]) => `<a href="#/${k}" class="${k === active ? "on" : ""}">${label}</a>`).join("");
}

async function route() {
  const key = (location.hash.replace("#/", "") || "dashboard").split("?")[0];
  const safeKey = allowed(key) ? key : "dashboard";
  currentKey = safeKey;
  nav(safeKey);
  app.innerHTML = '<div class="skel" style="height:180px"></div>';
  try {
    app.innerHTML = await (VIEWS[safeKey] || VIEWS.dashboard)();
  } catch (e) {
    app.innerHTML = head("مشكلة في الوصول للبيانات", "") + `<div class="panel"><p class="alert warn">${esc(e.status === 401 || e.status === 403 ? "الجلسة انتهت أو دورك مش مسموح له بالقراءة هنا. سجّل الدخول من جديد." : "تعذّر تحميل البيانات: " + e.message)}</p><a class="btn" href="/admin/login.html">تسجيل الدخول</a></div>`;
    return;
  }
  document.title = (SECTIONS.find(s => s[0] === safeKey)?.[1] || "لوحة التحكم") + " · صيدلية دكتور سامح مكي";
  if (safeKey === "products") wireProducts();
  if (safeKey === "orders") wireOrders();
  if (safeKey === "categories") wireCategories();
  if (safeKey === "settings") wireSettings();
  if (safeKey === "banners") wireBanners();
  if (safeKey === "discounts") wireCoupons();
  if (safeKey === "users") wireStaff();
  if (safeKey === "reports") wireExport();
}

/* ===== تفاعلات ===== */
async function wireProducts() {
  const list = await loadProducts();
  const cats = await loadCategories();
  const catName = (s) => cats.find(c => c.slug === s)?.name || s;
  const editable = canWrite("products");
  const draw = () => {
    const q = (document.getElementById("p-q")?.value || "").trim().toLowerCase();
    const cat = document.getElementById("p-cat")?.value || "";
    const st = document.getElementById("p-state")?.value || "";
    let rows = list.filter(p => (!q || (p.name + p.sku).toLowerCase().includes(q)) && (!cat || p.cat === cat));
    if (st === "pub") rows = rows.filter(p => p.published);
    if (st === "hid") rows = rows.filter(p => !p.published);
    if (st === "low") rows = rows.filter(p => p.stock <= 10);
    if (st === "norx") rows = rows.filter(p => !p.orderable || p.rx);
    document.getElementById("p-rows").innerHTML = rows.length ? rows.map(p => `<tr>
      <td><div class="row" style="gap:8px;align-items:center">${p.image ? `<img src="${esc(p.image)}" alt="" style="width:34px;height:34px;border-radius:8px;object-fit:cover">` : '<span style="width:34px;height:34px;border-radius:8px;background:#eef4e8;display:inline-block"></span>'}<span>${esc(p.name)}</span></div></td><td class="small muted">${esc(p.sku)}</td><td class="small">${esc(catName(p.cat))}</td>
      <td>${money(p.price)}${p.old > p.price ? ` <span class="small muted" style="text-decoration:line-through">${money(p.old)}</span>` : ""}</td>
      <td>${p.stock}</td>
      <td>${p.published ? '<span class="st st-delivered">منشور</span>' : '<span class="st st-cancelled">مخفي</span>'}</td>
      <td>${p.rx ? '<span class="st st-preparing">وصفة طبية</span>' : p.orderable ? '<span class="st st-new">متاح</span>' : '<span class="st st-cancelled">ممنوع</span>'}</td>
      <td>${!p.catEnabled ? '<span class="st st-cancelled">القسم متوقف</span>' : p.published ? '<span class="st st-delivered">ظاهر</span>' : '<span class="st st-cancelled">مخفي</span>'}</td>
      ${editable ? `<td style="white-space:nowrap">
        <button class="btn btn-ghost btn-sm" data-pub="${esc(p.id)}" data-on="${p.published ? "1" : "0"}">${p.published ? "إخفاء" : "نشر"}</button>
        <button class="btn btn-ghost btn-sm" data-ord="${esc(p.id)}" data-on="${p.orderable ? "1" : "0"}">${p.orderable ? "منع الطلب" : "سماح بالطلب"}</button>
        <button class="btn btn-sm" data-edit="${esc(p.id)}">تعديل</button>
      </td>` : ""}</tr>`).join("")
      : `<tr><td colspan="9" class="small muted">مفيش منتجات مطابقة.</td></tr>`;
    if (editable) {
      document.querySelectorAll("[data-pub]").forEach(b => b.addEventListener("click", async () => {
        const on = b.dataset.on === "1";
        b.disabled = true;
        try {
          await adminPatch("products", "id=eq." + b.dataset.pub, { published: !on }, state.token);
          await logAction("update", "products", `تغيير حالة النشر لمنتج`, b.dataset.pub);
          toast(on ? "تم إخفاء المنتج من المتجر" : "تم نشر المنتج");
          route();
        } catch (e) { b.disabled = false; toast(e.status === 403 ? "دورك مش مسموح له بالتعديل" : "تعذّر التحديث", "err"); }
      }));
      document.querySelectorAll("[data-ord]").forEach(b => b.addEventListener("click", async () => {
        const on = b.dataset.on === "1";
        b.disabled = true;
        try {
          await adminPatch("products", "id=eq." + b.dataset.ord, { orderable_online: !on }, state.token);
          await logAction("update", "products", `تغيير السماح بالطلب أونلاين`, b.dataset.ord);
          toast(on ? "تم منع الطلب أونلاين" : "تم السماح بالطلب أونلاين");
          route();
        } catch (e) { b.disabled = false; toast(e.status === 403 ? "دورك مش مسموح له بالتعديل" : "تعذّر التحديث", "err"); }
      }));
    }
  };
  ["p-q", "p-cat", "p-state"].forEach(id => document.getElementById(id)?.addEventListener("input", draw));
  draw();

  if (!editable) return;
  document.getElementById("p-new")?.addEventListener("click", () => openCreate(cats));

  function openCreate(catsList) {
    const host = document.getElementById("p-edit");
    host.innerHTML = `<div class="panel" id="pe-panel">
      <h2>منتج جديد</h2>
      <div class="form-grid">
        <div class="fld"><label for="np-name">اسم المنتج *</label><input id="np-name" placeholder="مثال: سيتافيل غسول ٢٥٠ مل"></div>
        <div class="fld"><label for="np-cat">القسم *</label><select id="np-cat">${catsList.filter(c => c.enabled).map(c => `<option value="${esc(c.slug)}">${esc(c.name)}</option>`).join("")}</select></div>
        <div class="fld"><label for="np-price">السعر (ج.م) *</label><input id="np-price" type="number" min="0" step="0.5" placeholder="265"></div>
        <div class="fld"><label for="np-old">السعر قبل الخصم (اختياري)</label><input id="np-old" type="number" min="0" step="0.5" placeholder="310"></div>
        <div class="fld"><label for="np-stock">المخزون *</label><input id="np-stock" type="number" min="0" step="1" placeholder="20"></div>
        <div class="fld"><label for="np-sku">كود المنتج (اختياري)</label><input id="np-sku" placeholder="SKN-2001"></div>
      </div>
      <div class="fld" style="margin-top:12px"><label for="np-desc">الوصف</label><textarea id="np-desc" rows="3" style="width:100%;padding:10px;border:1px solid #d6e0dc;border-radius:10px;font:inherit"></textarea></div>
      <div class="fld" style="margin-top:12px"><label for="np-img">صورة المنتج (اختياري)</label><input id="np-img" type="file" accept="image/jpeg,image/png,image/webp"><div id="np-img-state" class="small muted"></div></div>
      <div class="row" style="gap:14px;margin-top:12px;flex-wrap:wrap;font-size:.85rem">
        <label class="row" style="gap:6px;align-items:center"><input type="checkbox" id="np-pub" checked> منشور في المتجر</label>
        <label class="row" style="gap:6px;align-items:center"><input type="checkbox" id="np-ord" checked> متاح للطلب أونلاين</label>
        <label class="row" style="gap:6px;align-items:center"><input type="checkbox" id="np-rx"> يتطلب وصفة طبية</label>
        <label class="row" style="gap:6px;align-items:center"><input type="checkbox" id="np-feat"> منتج مميز</label>
      </div>
      <div class="row" style="gap:8px;margin-top:16px;flex-wrap:wrap">
        <button class="btn" id="np-save">حفظ المنتج</button>
        <button class="btn btn-ghost" id="np-cancel">إلغاء</button>
      </div>
      <p class="small muted" style="margin-top:10px">لو المنتج بوصفة طبية، الطلب أونلاين بيتمنع تلقائيًا.</p>
    </div>`;
    host.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("np-cancel").addEventListener("click", () => { host.innerHTML = ""; });
    let imgUrl = null;
    document.getElementById("np-img").addEventListener("change", async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) { toast("الصورة أكبر من ٥ ميجا", "err"); return; }
      const st = document.getElementById("np-img-state");
      st.textContent = "بنرفع الصورة…";
      try {
        imgUrl = await uploadProductImage(file, state.token);
        st.innerHTML = `<img src="${imgUrl}" alt="" style="width:70px;height:70px;border-radius:10px;object-fit:cover;margin-top:6px">`;
      } catch (e) { st.textContent = "تعذّر رفع الصورة"; toast("تعذّر رفع الصورة", "err"); }
    });
    document.getElementById("np-save").addEventListener("click", async () => {
      const btn = document.getElementById("np-save");
      const name = (document.getElementById("np-name").value || "").trim();
      const catSlug = document.getElementById("np-cat").value;
      const price = Number(document.getElementById("np-price").value);
      const old = document.getElementById("np-old").value;
      const stock = Number(document.getElementById("np-stock").value);
      const skuIn = (document.getElementById("np-sku").value || "").trim().toUpperCase();
      const desc = (document.getElementById("np-desc").value || "").trim();
      const rx = document.getElementById("np-rx").checked;
      if (name.length < 2) return toast("اكتب اسم المنتج", "err");
      if (!catSlug) return toast("اختار القسم", "err");
      if (!(price > 0)) return toast("السعر لازم يكون أكبر من صفر", "err");
      if (!(stock >= 0)) return toast("المخزون مش صحيح", "err");
      if (old !== "" && Number(old) <= price) return toast("السعر قبل الخصم لازم يكون أكبر من السعر", "err");
      btn.disabled = true; btn.textContent = "بنحفظ…";
      try {
        const catId = (await adminTable("categories", "select=id&slug=eq." + encodeURIComponent(catSlug), state.token))[0]?.id;
        const slug = "p-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        const sku = skuIn || "SKU-" + Date.now().toString(36).toUpperCase();
        const rows = await adminInsert("products", [{
          sku, slug, name, description: desc, category_id: catId,
          price, compare_at_price: old === "" ? null : Number(old), stock,
          published: document.getElementById("np-pub").checked,
          orderable_online: document.getElementById("np-ord").checked && !rx,
          requires_rx: rx,
          featured: document.getElementById("np-feat").checked
        }], state.token);
        const newId = rows && rows[0] && rows[0].id;
        if (imgUrl && newId) {
          await adminInsert("product_images", [{ product_id: newId, url: imgUrl, alt: name, position: 0 }], state.token);
        }
        if (stock > 0 && newId) {
          await adminInsert("inventory_movements", [{ product_id: newId, type: "in", qty: stock, reason: "رصيد افتتاحي" }], state.token);
        }
        await logAction("create", "products", `إضافة منتج ${name}`, newId);
        toast("تم إضافة المنتج");
        route();
      } catch (e) {
        btn.disabled = false; btn.textContent = "حفظ المنتج";
        toast(/duplicate|unique/i.test(e.message) ? "الكود مستخدم بالفعل — غيّره" : e.status === 403 ? "دورك مش مسموح له بالإضافة" : "تعذّر الحفظ: " + e.message, "err");
      }
    });
  }

  document.getElementById("p-rows").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-edit]");
    if (!btn) return;
    openEditor(list.find(x => x.id === btn.dataset.edit), cats);
  });

  function openEditor(p, catsList) {
    if (!p) return;
    const host = document.getElementById("p-edit");
    const opt = (v, label, cur) => `<option value="${esc(v)}" ${String(v) === String(cur) ? "selected" : ""}>${esc(label)}</option>`;
    host.innerHTML = `<div class="panel" id="pe-panel">
      <h2>تعديل: ${esc(p.name)}</h2>
      <div class="form-grid">
        <div class="fld"><label for="pe-name">الاسم</label><input id="pe-name" value="${esc(p.name)}"></div>
        <div class="fld"><label for="pe-cat">القسم</label><select id="pe-cat">${catsList.map(c => opt(c.slug, c.name, p.cat)).join("")}</select></div>
        <div class="fld"><label for="pe-price">السعر (ج.م)</label><input id="pe-price" type="number" min="0" step="0.5" value="${p.price}"></div>
        <div class="fld"><label for="pe-old">السعر قبل الخصم (اختياري)</label><input id="pe-old" type="number" min="0" step="0.5" value="${p.old || ""}"></div>
        <div class="fld"><label for="pe-stock">المخزون</label><input id="pe-stock" type="number" min="0" step="1" value="${p.stock}"></div>
        <div class="fld"><label for="pe-desc">الوصف</label><input id="pe-desc" value=""></div>
      </div>
      <div class="fld" style="margin-top:12px">
        <label for="pe-img">صورة المنتج (JPG/PNG/WebP، حتى ٥ ميجا)</label>
        <input id="pe-img" type="file" accept="image/jpeg,image/png,image/webp">
        <div id="pe-img-state" class="small muted">${p.image ? "في صورة محفوظة للمنتج — رفع صورة جديدة هيستبدلها في العرض." : "مفيش صورة، المتجر بيعرض أيقونة القسم."}</div>
      </div>
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn" id="pe-save">حفظ التعديل</button>
        <button class="btn btn-ghost" id="pe-cancel">إلغاء</button>
      </div>
    </div>`;
    host.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("pe-cancel").addEventListener("click", () => { host.innerHTML = ""; });
    let uploadedUrl = null;
    document.getElementById("pe-img").addEventListener("change", async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) { toast("الصورة أكبر من ٥ ميجا", "err"); return; }
      const st = document.getElementById("pe-img-state");
      st.textContent = "بنرفع الصورة…";
      try {
        uploadedUrl = await uploadProductImage(file, state.token);
        await adminInsert("product_images", [{ product_id: p.id, url: uploadedUrl, alt: p.name, position: 0 }], state.token);
        st.innerHTML = `<img src="${uploadedUrl}" alt="" style="width:70px;height:70px;border-radius:10px;object-fit:cover;margin-top:6px">`;
        await logAction("update", "products", `رفع صورة للمنتج ${p.name}`, p.id);
        toast("تم رفع الصورة");
      } catch (e) {
        st.textContent = "تعذّر رفع الصورة: " + (e.status === 403 ? "دورك مش مسموح له" : e.message);
        toast("تعذّر رفع الصورة", "err");
      }
    });
    document.getElementById("pe-save").addEventListener("click", async () => {
      const btnSave = document.getElementById("pe-save");
      const price = Number(document.getElementById("pe-price").value);
      const old = document.getElementById("pe-old").value;
      const stock = Number(document.getElementById("pe-stock").value);
      const name = document.getElementById("pe-name").value.trim();
      if (!name) return toast("الاسم مطلوب", "err");
      if (!(price >= 0)) return toast("السعر مش صحيح", "err");
      if (!(stock >= 0)) return toast("المخزون مش صحيح", "err");
      if (old !== "" && Number(old) < price) return toast("السعر قبل الخصم لازم يكون أكبر من السعر", "err");
      btnSave.disabled = true;
      try {
        await adminPatch("products", "id=eq." + p.id, {
          name, price,
          compare_at_price: old === "" ? null : Number(old),
          stock
        }, state.token);
        const catSlug = document.getElementById("pe-cat").value;
        if (catSlug !== p.cat) {
          const cid = (await adminTable("categories", "select=id&slug=eq." + encodeURIComponent(catSlug), state.token))[0]?.id;
          if (cid) await adminPatch("products", "id=eq." + p.id, { category_id: cid }, state.token);
        }
        if (stock !== p.stock) {
          await adminInsert("inventory_movements", [{ product_id: p.id, type: "adjust", qty: stock - p.stock, reason: "تعديل يدوي من اللوحة" }], state.token);
        }
        await logAction("update", "products", `تعديل منتج ${name}`, p.id);
        toast("تم حفظ تعديلات المنتج");
        route();
      } catch (e) {
        btnSave.disabled = false;
        toast(e.status === 403 ? "دورك مش مسموح له بتعديل المنتجات" : "تعذّر الحفظ: " + e.message, "err");
      }
    });
  }
}

async function wireOrders() {
  const list = await loadOrders();
  const sm = api.statusMap();
  const editable = canWrite("orders");
  const draw = () => {
    const st = document.getElementById("o-st")?.value || "";
    const q = (document.getElementById("o-q")?.value || "").trim().toLowerCase();
    const from = document.getElementById("o-from")?.value || "";
    const to = document.getElementById("o-to")?.value || "";
    let rows = st ? list.filter(o => o.status === st) : list;
    if (q) rows = rows.filter(o => (o.number + " " + o.customer + " " + o.phone).toLowerCase().includes(q));
    if (from || to) rows = rows.filter(o => {
      const d = (o.rawDate || "").slice(0, 10);
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    });
    document.getElementById("o-rows").innerHTML = rows.length ? rows.map(o => `<tr>
      <td><button class="btn btn-ghost btn-sm" data-odet="${esc(o.id)}" aria-expanded="false">${esc(o.number)}</button></td><td>${esc(o.customer)}<div class="small muted">${esc(String(o.phone).slice(0, 4))}****</div></td><td>${esc(o.gov)}</td>
      <td>${money(o.total)}</td><td><span class="st ${(sm[o.status] || {}).cls || "st-new"}">${(sm[o.status] || {}).ar || o.status}</span></td>
      <td class="small muted">${esc(o.date)}</td>
      ${editable ? `<td><select data-ost="${esc(o.id)}">${Object.entries(sm).map(([k, v]) => `<option value="${k}" ${k === o.status ? "selected" : ""}>${v.ar}</option>`).join("")}</select></td>` : ""}
    </tr>`).join("") : `<tr><td colspan="7" class="small muted">مفيش طلبات.</td></tr>`;
    document.querySelectorAll("[data-odet]").forEach(btn => btn.addEventListener("click", () => {
      const o = rows.find(x => x.id === btn.dataset.odet);
      if (!o) return;
      const next = btn.closest("tr").nextElementSibling;
      if (next && next.classList.contains("odet")) { next.remove(); btn.setAttribute("aria-expanded", "false"); return; }
      const tr = document.createElement("tr");
      tr.className = "odet";
      tr.innerHTML = `<td colspan="${editable ? 7 : 6}" style="background:#f7faf4">
        <div class="small"><b>المنتجات:</b> ${(o.items || []).map(i => `${esc(i.product_name)} × ${i.qty}`).join("، ") || "—"}</div>
        <div class="small"><b>الموبايل:</b> ${esc(o.phone) || "—"}</div>
        <div class="small"><b>العنوان:</b> ${esc(o.gov || "")} — ${esc(o.area || "")} — ${esc(o.address || "")}</div>
        ${o.notes ? `<div class="small"><b>ملاحظات:</b> ${esc(o.notes)}</div>` : ""}
        <div style="margin-top:6px"><button class="btn btn-ghost btn-sm" data-oprint="${esc(o.id)}">طباعة الطلب</button></div>
      </td>`;
      btn.closest("tr").after(tr);
      btn.setAttribute("aria-expanded", "true");
    }));
    document.querySelectorAll("[data-oprint]").forEach(btn => btn.addEventListener("click", () => {
      const o = rows.find(x => x.id === btn.dataset.oprint);
      if (!o) return;
      const w = window.open("", "_blank", "width=700,height=900");
      if (!w) { toast("المتصفح منع فتح نافذة الطباعة", "err"); return; }
      w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(o.number)}</title>
        <style>body{font-family:Cairo,Tahoma,sans-serif;padding:24px;color:#0c373d}h1{font-size:20px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border-bottom:1px solid #ddd;padding:8px;text-align:right;font-size:14px}.muted{color:#666;font-size:13px}</style>
        </head><body>
        <h1>صيدلية دكتور سامح مكي</h1>
        <div class="muted">طلب رقم ${esc(o.number)} — ${esc(o.date)}</div>
        <div class="muted">العميل: ${esc(o.customer)} — ${esc(o.phone)}</div>
        <div class="muted">العنوان: ${esc(o.gov || "")} — ${esc(o.area || "")} — ${esc(o.address || "")}</div>
        ${o.notes ? `<div class="muted">ملاحظات: ${esc(o.notes)}</div>` : ""}
        <table><thead><tr><th>المنتج</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody>
        ${(o.items || []).map(i => `<tr><td>${esc(i.product_name)}</td><td>${i.qty}</td><td>${money(i.line_total)}</td></tr>`).join("")}
        </tbody></table>
        <p style="margin-top:14px;font-size:16px"><b>الإجمالي: ${money(o.total)}</b> — الدفع عند الاستلام</p>
        <script>window.onload=()=>window.print();</script>
        </body></html>`);
      w.document.close();
    }));
    if (editable) {
      document.querySelectorAll("[data-ost]").forEach(sel => sel.addEventListener("change", async () => {
        const id = sel.dataset.ost;
        const val = sel.value;
        sel.disabled = true;
        try {
          const prev = list.find(x => x.id === id);
          await adminPatch("orders", "id=eq." + id, { status: val }, state.token);
          await adminInsert("order_status_history", [{ order_id: id, status: val, note: "تحديث من لوحة التحكم" }], state.token);
          if (val === "cancelled" && prev && prev.status !== "cancelled") {
            for (const it of (prev.items || [])) {
              const full = await adminTable("products", `select=id,stock&id=eq.${it.product_id}`, state.token);
              if (full && full.length) {
                await adminPatch("products", "id=eq." + it.product_id, { stock: Number(full[0].stock) + Number(it.qty) }, state.token);
                await adminInsert("inventory_movements", [{ product_id: it.product_id, type: "in", qty: it.qty, reason: "إلغاء طلب " + prev.number, order_id: id }], state.token);
              }
            }
            toast("تم إلغاء الطلب ورجوع الكميات للمخزون");
          } else {
            toast("تم تحديث حالة الطلب");
          }
        } catch (e) {
          sel.disabled = false;
          toast(e.status === 403 ? "دورك مش مسموح له بتغيير حالة الطلب" : "تعذّر تحديث الحالة", "err");
        }
      }));
    }
  };
  document.getElementById("o-st")?.addEventListener("change", draw);
  ["o-q", "o-from", "o-to"].forEach(id => document.getElementById(id)?.addEventListener("input", draw));
  draw();
}

async function wireCategories() {
  if (!canWrite("categories")) return;
  document.querySelectorAll("[data-cat]").forEach(b => b.addEventListener("click", async () => {
    const on = b.dataset.on === "1";
    b.disabled = true;
    try {
      await adminPatch("categories", "slug=eq." + encodeURIComponent(b.dataset.cat), { enabled: !on }, state.token);
      await logAction("update", "categories", `تغيير حالة القسم ${b.dataset.cat}`, b.dataset.cat);
      toast(on ? "تم إيقاف القسم وإخفاء منتجاته" : "تم تفعيل القسم");
      route();
    } catch (e) { b.disabled = false; toast(e.status === 403 ? "دورك مش مسموح له بتعديل الأقسام" : "تعذّر التحديث", "err"); }
  }));
}

async function wireSettings() {
  const btn = document.getElementById("st-save");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    const val = (id) => document.getElementById(id)?.value ?? "";
    btn.disabled = true;
    try {
      await adminPatch("store_settings", "id=eq.1", {
        store_name: val("st-name"), tagline: val("st-tag"), whatsapp: val("st-wa"),
        phone: val("st-phone"), address: val("st-addr"), hours: val("st-hours"),
        delivery_fee: Number(val("st-fee")), free_delivery_over: Number(val("st-free"))
      }, state.token);
      await logAction("update", "store_settings", "تحديث إعدادات المتجر", "1");
      toast("تم حفظ الإعدادات");
      route();
    } catch (e) {
      btn.disabled = false;
      toast(e.status === 403 ? "دورك مش مسموح له بتعديل الإعدادات" : "تعذّر الحفظ", "err");
    }
  });
}

async function wireBanners() {
  if (!canWrite("banners")) return;
  document.querySelectorAll("[data-btoggle]").forEach(b => b.addEventListener("click", async () => {
    const on = b.dataset.on === "1";
    b.disabled = true;
    try {
      await adminPatch("banners", "id=eq." + b.dataset.btoggle, { active: !on }, state.token);
      await logAction("update", "banners", on ? "إيقاف بانر" : "تشغيل بانر", b.dataset.btoggle);
      toast(on ? "تم إيقاف البانر" : "تم تشغيل البانر");
      route();
    } catch (e) { b.disabled = false; toast(e.status === 403 ? "دورك مش مسموح له بتعديل البانرات" : "تعذّر التحديث", "err"); }
  }));
}

async function wireCoupons() {
  if (!canWrite("discounts")) return;
  document.querySelectorAll("[data-ctoggle]").forEach(b => b.addEventListener("click", async () => {
    const on = b.dataset.on === "1";
    b.disabled = true;
    try {
      await adminPatch("coupons", "id=eq." + b.dataset.ctoggle, { active: !on }, state.token);
      await logAction("update", "coupons", on ? "إيقاف كوبون" : "تفعيل كوبون", b.dataset.ctoggle);
      toast(on ? "تم إيقاف الكوبون" : "تم تفعيل الكوبون");
      route();
    } catch (e) { b.disabled = false; toast(e.status === 403 ? "دورك مش مسموح له بتعديل الكوبونات" : "تعذّر التحديث", "err"); }
  }));
  const add = document.getElementById("cp-add");
  add?.addEventListener("click", async () => {
    const code = (document.getElementById("cp-code").value || "").trim().toUpperCase();
    const kind = document.getElementById("cp-kind").value;
    const value = Number(document.getElementById("cp-val").value);
    const min = Number(document.getElementById("cp-min").value || 0);
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return toast("الكود لازم حروف/أرقام إنجليزية من ٣ لـ٢٠", "err");
    if (!(value > 0)) return toast("القيمة لازم تكون أكبر من صفر", "err");
    if (kind === "percent" && value > 90) return toast("نسبة الخصم كبيرة جدًا", "err");
    add.disabled = true;
    try {
      await adminInsert("coupons", [{ code, kind, value, min_order: min, active: true }], state.token);
      await logAction("create", "coupons", `إضافة كوبون ${code}`, code);
      toast("تم إضافة الكوبون");
      route();
    } catch (e) {
      add.disabled = false;
      toast(e.status === 403 ? "دورك مش مسموح له بإضافة كوبونات" : /duplicate|unique/i.test(e.message) ? "الكود ده موجود بالفعل" : "تعذّر الإضافة", "err");
    }
  });
}

function csvDownload(filename, rows) {
  const esc = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  const body = "\ufeff" + rows.map(r => r.map(esc).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
}

async function wireExport() {
  const btnO = document.getElementById("exp-orders");
  const btnP = document.getElementById("exp-products");
  btnO?.addEventListener("click", async () => {
    btnO.disabled = true;
    try {
      const list = await loadOrders();
      const rows = [["رقم الطلب", "التاريخ", "العميل", "الموبايل", "المحافظة", "المنطقة", "العنوان", "الإجمالي", "الحالة"]];
      list.forEach(o => rows.push([o.number, o.date, o.customer, o.phone, o.gov, o.area, o.address, o.total, (api.statusMap()[o.status] || {}).ar || o.status]));
      csvDownload(`orders-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    } catch { toast("تعذّر التصدير", "err"); }
    btnO.disabled = false;
  });
  btnP?.addEventListener("click", async () => {
    btnP.disabled = true;
    try {
      const list = await loadProducts();
      const rows = [["الكود", "المنتج", "القسم", "السعر", "قبل الخصم", "المخزون", "منشور", "قابل للطلب", "وصفة طبية"]];
      list.forEach(p => rows.push([p.sku, p.name, p.cat, p.price, p.old || "", p.stock, p.published ? "نعم" : "لا", p.orderable ? "نعم" : "لا", p.rx ? "نعم" : "لا"]));
      csvDownload(`products-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    } catch { toast("تعذّر التصدير", "err"); }
    btnP.disabled = false;
  });
}

async function wireStaff() {
  if (state.role !== "owner") return;
  document.querySelectorAll("[data-sact]").forEach(b => b.addEventListener("click", async () => {
    const on = b.dataset.on === "1";
    b.disabled = true;
    try {
      await adminRpc("admin_set_staff", { p_user: b.dataset.sact, p_active: !on }, state.token);
      toast(on ? "تم إيقاف الموظف" : "تم تفعيل الموظف");
      route();
    } catch (e) { b.disabled = false; toast(e.status === 403 ? "مش مسموح" : "تعذّر التحديث", "err"); }
  }));
  document.querySelectorAll("[data-srole]").forEach(sel => sel.addEventListener("change", async () => {
    sel.disabled = true;
    try {
      await adminRpc("admin_set_staff", { p_user: sel.dataset.srole, p_role: sel.value }, state.token);
      toast("تم تحديث الدور");
    } catch (e) { sel.disabled = false; toast(e.status === 403 ? "مش مسموح" : "تعذّر التحديث", "err"); }
  }));
  const add = document.getElementById("stf-add");
  add?.addEventListener("click", async () => {
    const email = (document.getElementById("stf-email").value || "").trim();
    const name = (document.getElementById("stf-name").value || "").trim();
    const role = document.getElementById("stf-role").value;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast("اكتب بريد صحيح", "err");
    add.disabled = true;
    try {
      const r = await adminRpc("admin_add_staff", { p_email: email, p_role: role, p_name: name }, state.token);
      if (r && r.ok === false && r.reason === "no_account") {
        add.disabled = false;
        return toast("مفيش حساب بالبريد ده — أنشئه من Supabase الأول", "err");
      }
      toast("تمت إضافة الموظف");
      route();
    } catch (e) { add.disabled = false; toast(e.status === 403 ? "مش مسموح" : "تعذّر الإضافة", "err"); }
  });
}

/* ===== بدء ===== */
async function boot() {
  if (state.live) {
    const s = await getSession();
    state.token = s?.access_token || null;
    const p = await getProfile(s);
    if (p) { state.profile = p; state.role = p.role; }
  } else {
    state.role = "owner";
  }
  window.addEventListener("hashchange", route);
  await route();
}
boot();
