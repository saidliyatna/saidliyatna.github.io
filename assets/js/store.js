/* طبقة البيانات — المرحلة الثانية: القراءة من قاعدة البيانات (Supabase) عبر RLS،
   مع رجوع تلقائي للبيانات التجريبية لو الشبكة وقعت. */
import { products, categories, banners, settings, governorates, demoOrders, coupons, movements, activity, roles, statusMap } from "./data/demo.js";
import * as DB from "./db.js";

const wait = (ms = 0) => new Promise(r => setTimeout(r, ms));

/* كاش واحد للمتجر كله — بيتحدّث كل ٦٠ ثانية */
const cache = { products: null, categories: null, banners: null, zones: null, settings: null, at: 0, live: false, error: null };
let currentSettings = { ...settings };
const productIndex = new Map(products.map(p => [p.id, p]));

async function loadCatalog(force = false) {
  if (!DB.dbEnabled()) return;
  if (!force && cache.at && Date.now() - cache.at < 60000) return;
  try {
    const [prods, cats, bans, st, zones] = await Promise.all([
      DB.loadPublicProducts(),
      DB.loadCategories(),
      DB.loadBanners(),
      DB.loadSettings(),
      DB.loadZones()
    ]);
    const counts = {};
    prods.forEach(p => { counts[p.cat] = (counts[p.cat] || 0) + 1; });
    cache.products = prods;
    cache.categories = cats.map(c => DB.mapCategory(c, counts));
    cache.banners = bans;
    cache.zones = zones;
    cache.settings = st;
    cache.at = Date.now();
    cache.live = true;
    cache.error = null;
    if (st) currentSettings = st;
    prods.forEach(p => productIndex.set(p.id, p));
  } catch (e) {
    cache.live = false;
    cache.error = e.message || "network";
    // مفيش رجوع لبيانات تجريبية في المتجر الحقيقي: بنوقف ونقول للعميل إن فيه مشكلة
    throw new Error("data-unavailable");
  }
}

export const dataSource = () => (cache.live ? "db" : "demo");

export const api = {
  async getSettings() {
    if (DB.dbEnabled()) { await loadCatalog(); if (cache.settings) return { ...cache.settings }; }
    await wait(40); return { ...currentSettings };
  },
  async getCategories() {
    if (DB.dbEnabled()) { await loadCatalog(); if (cache.categories) return cache.categories.filter(c => c.enabled !== false).map(c => ({ ...c })); }
    await wait(40);
    return categories.filter(c => c.enabled !== false).map(c => ({ ...c }));
  },
  async getCategoriesAll() {
    if (DB.dbEnabled()) { await loadCatalog(); if (cache.categories) return cache.categories.map(c => ({ ...c })); }
    await wait(40); return categories.map(c => ({ ...c }));
  },
  isCategoryEnabled(slug) {
    const list = (cache.categories && cache.categories.length) ? cache.categories : categories;
    const c = list.find(x => x.slug === slug);
    return !!c && c.enabled !== false;
  },
  async getBanners() {
    if (DB.dbEnabled()) { await loadCatalog(); if (cache.banners) return cache.banners.map(b => ({ ...b })); }
    await wait(40); return banners.map(b => ({ ...b }));
  },
  async getGovernorates() {
    if (DB.dbEnabled()) {
      await loadCatalog();
      if (cache.zones && cache.zones.length) return [...new Set(cache.zones.map(z => z.governorate))];
    }
    return [...governorates];
  },
  async getProducts(opts = {}) {
    if (DB.dbEnabled()) await loadCatalog();
    const list0 = (cache.live && cache.products) ? cache.products : products;
    await wait(list0 === products ? 60 : 0);
    const hiddenCats = new Set((cache.categories && cache.categories.length ? cache.categories : categories).filter(c => c.enabled === false).map(c => c.slug));
    let list = list0.filter(p => p.published && !hiddenCats.has(p.cat));
    if (opts.cat) list = list.filter(p => p.cat === opts.cat);
    if (opts.q) {
      const q = opts.q.trim().toLowerCase();
      list = list.filter(p => (p.name + " " + (p.brand || "") + " " + p.sku).toLowerCase().includes(q));
    }
    if (opts.availableOnly) list = list.filter(p => p.stock > 0);
    if (opts.maxPrice) list = list.filter(p => p.price <= opts.maxPrice);
    if (opts.offers) list = list.filter(p => p.old > p.price);
    if (opts.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (opts.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    return list.map(p => ({ ...p }));
  },
  async getProduct(slug) {
    if (DB.dbEnabled()) {
      await loadCatalog();
      if (cache.live) {
        const p = (cache.products || []).find(x => x.slug === slug);
        return p ? { ...p, catEnabled: api.isCategoryEnabled(p.cat) } : null;
      }
    }
    await wait(40);
    const p = products.find(x => x.slug === slug);
    if (!p) return null;
    const c = categories.find(x => x.slug === p.cat);
    return { ...p, catEnabled: !!c && c.enabled !== false };
  },
  async getRelated(p, n = 4) {
    if (DB.dbEnabled()) await loadCatalog();
    const list0 = (cache.products && cache.products.length) ? cache.products : products;
    if (!api.isCategoryEnabled(p.cat)) return [];
    return list0.filter(x => x.published && x.cat === p.cat && x.id !== p.id).slice(0, n).map(x => ({ ...x }));
  },
  async getDemoOrders() { return demoOrders.map(o => ({ ...o })); },
  async getCoupons() { return coupons.map(c => ({ ...c })); },
  async getMovements() { return movements.map(m => ({ ...m })); },
  async getActivity() { return activity.map(a => ({ ...a })); },
  async getRoles() { return roles.map(r => ({ ...r })); },
  statusMap: () => statusMap,
  async getAllProducts() {
    if (DB.dbEnabled()) {
      await loadCatalog();
      const list = (cache.products && cache.products.length) ? cache.products : products;
      return list.map(p => ({ ...p }));
    }
    await wait(40); return products.map(p => ({ ...p }));
  }
};

/* ---------- السلة (الأسعار للعرض؛ الإجمالي النهائي بيتحسب على الخادم وقت الطلب) ---------- */
const CART_KEY = "sydlytna.cart.v1";
const productById = (id) => productIndex.get(id) || products.find(x => x.id === id) || null;

export const cart = {
  read() { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } },
  write(items) { localStorage.setItem(CART_KEY, JSON.stringify(items)); document.dispatchEvent(new CustomEvent("cart:change")); },
  add(id, qty = 1) {
    const items = cart.read();
    const p = productById(id);
    if (!p || p.stock <= 0 || !p.orderable) return false;
    const line = items.find(i => i.id === id);
    if (line) line.qty = Math.min(line.qty + qty, p.stock);
    else items.push({ id, qty: Math.min(qty, p.stock) });
    cart.write(items);
    return true;
  },
  setQty(id, qty) {
    const p = productById(id);
    let items = cart.read();
    if (!p) return;
    if (qty <= 0) items = items.filter(i => i.id !== id);
    else { const l = items.find(i => i.id === id); if (l) l.qty = Math.min(qty, p.stock); }
    cart.write(items);
  },
  remove(id) { cart.write(cart.read().filter(i => i.id !== id)); },
  clear() { cart.write([]); },
  detailed() {
    return cart.read().map(line => {
      const p = productById(line.id);
      return p ? { ...line, product: p } : null;
    }).filter(Boolean);
  },
  totals() {
    const lines = cart.detailed();
    const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
    const saved = lines.reduce((s, l) => s + Math.max(0, (l.product.old || 0) - l.product.price) * l.qty, 0);
    const freeOver = Number(currentSettings.freeDeliveryOver ?? 300);
    const fee = Number(currentSettings.deliveryFee ?? 25);
    const delivery = subtotal === 0 ? 0 : (subtotal >= freeOver ? 0 : fee);
    return { count: lines.reduce((s, l) => s + l.qty, 0), subtotal, saved, delivery, total: subtotal + delivery };
  }
};

/* ---------- الطلبات: تُسجَّل في القاعدة عبر place_order (تحسب السعر والمخزون على الخادم) ---------- */
const ORDERS_KEY = "sydlytna.orders.v1";
export const orders = {
  all() { try { return JSON.parse(localStorage.getItem(ORDERS_KEY)) || []; } catch { return []; } },
  async create(payload, idemKey, coupon) {
    if (DB.dbEnabled()) {
      const args = {
        p_customer: {
          name: payload.customer, phone: payload.phone,
          governorate: payload.gov, area: payload.area,
          address_line: payload.address, notes: payload.notes || ""
        },
        p_items: (payload.items || []).map(i => ({ product_id: i.id, qty: i.qty })),
        p_idempotency: idemKey,
        p_coupon: coupon || null
      };
      const r = await DB.rpc("place_order", args);
      return {
        ...payload, demo: false, idemKey, number: r.order_number, status: "new",
        subtotal: Number(r.subtotal), delivery: Number(r.delivery_fee),
        discount: Number(r.discount || 0), total: Number(r.total),
        createdAt: new Date().toISOString()
      };
    }
    const list = orders.all();
    const existing = list.find(o => o.idemKey === idemKey);
    if (existing) return existing;
    const n = 1000 + list.length + 1;
    const order = {
      idemKey, number: "DEMO-" + n, demo: true,
      createdAt: new Date().toISOString(), status: "new",
      history: [{ status: "new", at: new Date().toISOString(), by: "النظام (تجريبي)" }],
      ...payload
    };
    list.push(order);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(list));
    return order;
  },
  async find(number, phone) {
    if (DB.dbEnabled()) {
      const r = await DB.rpc("track_order", { p_order_number: String(number || "").trim(), p_phone: String(phone || "").trim() });
      if (!r || !r.found) return null;
      return {
        number: r.order_number, status: r.status, total: Number(r.total),
        createdAt: r.created_at, items: r.items || [], demo: false
      };
    }
    return orders.all().find(o => o.number.toLowerCase() === String(number).trim().toLowerCase()) || null;
  }
};

/* ---------- مساعدات ---------- */
export const money = n => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n) + " ج.م";
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
export function toast(msg, kind = "ok") {
  let host = document.getElementById("toasts");
  if (!host) { host = document.createElement("div"); host.id = "toasts"; document.body.appendChild(host); }
  const t = document.createElement("div");
  t.className = "toast " + kind;
  t.textContent = msg;
  host.appendChild(t);
  setTimeout(() => t.classList.add("in"), 10);
  setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, 2600);
}
