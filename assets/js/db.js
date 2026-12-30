/* طبقة قراءة/كتابة حقيقية عبر Supabase REST (anon key + RLS).
   كل التحقق الحسّاس (السعر، المخزون، الكوبون) بيحصل على الخادم داخل place_order. */
import { SUPABASE_URL, SUPABASE_ANON_KEY, authConfigured } from "./config.js";

export const dbEnabled = () => authConfigured();

const H = (token) => ({
  apikey: SUPABASE_ANON_KEY,
  Authorization: "Bearer " + (token || SUPABASE_ANON_KEY),
  "Content-Type": "application/json"
});

export async function rest(path, { method = "GET", body, token, prefer } = {}) {
  const headers = H(token);
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(SUPABASE_URL + path, {
    method, headers, body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const err = new Error((data && (data.message || data.hint)) || "request failed");
    err.status = res.status; err.data = data;
    throw err;
  }
  return data;
}

export async function rpc(fn, args) {
  return rest("/rest/v1/rpc/" + fn, { method: "POST", body: args });
}

/* ===== تحويل صفوف القاعدة إلى شكل الواجهة ===== */
export function mapProduct(r) {
  return {
    id: r.id,
    sku: r.sku,
    slug: r.slug,
    name: r.name,
    desc: r.description || "",
    price: Number(r.price),
    old: r.compare_at_price ? Number(r.compare_at_price) : 0,
    stock: r.stock,
    published: true,
    orderable: r.orderable_online !== false,
    rx: !!r.requires_rx,
    featured: !!r.featured,
    bestseller: !!r.bestseller,
    cat: r.category_slug,
    brand: r.brand_name || "",
    image: r.image_url || null
  };
}

export function mapCategory(r, counts) {
  return {
    slug: r.slug,
    name: r.name_ar,
    icon: r.icon || "box",
    enabled: r.enabled !== false,
    count: counts ? (counts[r.slug] || 0) : (r.count || 0)
  };
}

export function mapSettings(r) {
  return {
    storeName: r.store_name,
    tagline: r.tagline || "",
    whatsapp: r.whatsapp || "",
    phone: r.phone || "",
    address: r.address || "",
    hours: r.hours || "",
    deliveryFee: Number(r.delivery_fee),
    freeDeliveryOver: Number(r.free_delivery_over),
    currency: "ج.م",
    primary: r.primary_color || "#0c373d",
    accent: "#558832",
    tint: "#eef4e8",
    logo: "/assets/img/logo-full.png",
    logoMark: "/assets/img/logo-mark.png",
    logoLight: "/assets/img/logo-mark-light.png"
  };
}

/* ===== قراءات جاهزة ===== */
export async function loadPublicProducts() {
  const rows = await rest("/rest/v1/public_products?select=*&order=created_at.desc");
  return (rows || []).map(mapProduct);
}

export async function loadCategories({ staff = false, token } = {}) {
  const rows = await rest("/rest/v1/categories?select=slug,name_ar,icon,sort_order,enabled&order=sort_order.asc", { token });
  return rows || [];
}

export async function loadBanners() {
  const rows = await rest("/rest/v1/banners?select=id,title,body,cta_label,link,tone,sort_order&active=eq.true&order=sort_order.asc");
  return (rows || []).map(b => ({ id: b.id, title: b.title, text: b.body, cta: b.cta_label, link: b.link, tone: b.tone }));
}

export async function loadSettings() {
  const rows = await rest("/rest/v1/store_settings?select=*&id=eq.1");
  return rows && rows[0] ? mapSettings(rows[0]) : null;
}

export async function loadZones() {
  const rows = await rest("/rest/v1/delivery_zones?select=governorate,area,fee,free_over&active=eq.true");
  return rows || [];
}

/* كل صفوف جدول للوحة التحكم (يتطلب جلسة موظف) */
export async function loadAllProducts(token) {
  const rows = await rest("/rest/v1/products?select=*,categories(slug,name_ar),brands(name)&order=created_at.desc", { token });
  return (rows || []).map(r => ({
    ...mapProduct({
      ...r,
      category_slug: r.categories && r.categories.slug,
      brand_name: r.brands && r.brands.name,
      compare_at_price: r.compare_at_price
    }),
    published: !!r.published
  }));
}

/* ===== قراءات/كتابات اللوحة (تتطلب جلسة موظف؛ RLS هي الحارس النهائي) ===== */
export async function adminTable(table, query, token) {
  return rest("/rest/v1/" + table + (query ? "?" + query : ""), { token });
}

export async function adminPatch(table, filter, patch, token) {
  return rest("/rest/v1/" + table + "?" + filter, { method: "PATCH", body: patch, token, prefer: "return=representation" });
}

export async function adminInsert(table, rows, token) {
  return rest("/rest/v1/" + table, { method: "POST", body: rows, token, prefer: "return=representation" });
}

export async function adminRpc(fn, args, token) {
  return rest("/rest/v1/rpc/" + fn, { method: "POST", body: args, token });
}

/* ===== رفع صور المنتجات إلى Storage (يتطلب جلسة موظف) ===== */
export async function uploadProductImage(file, token) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/product-images/${path}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: "Bearer " + token,
      "Content-Type": file.type || "image/jpeg",
      "x-upsert": "true"
    },
    body: file
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error("upload failed: " + t.slice(0, 120));
  }
  return `${SUPABASE_URL}/storage/v1/object/public/product-images/${path}`;
}
