import { api, cart, money, esc } from "./store.js";
import { icon, productCard, skeletonGrid, emptyState, bindAddButtons, updateCartBadge, waLink } from "./ui.js";

const app = () => document.getElementById("app");

function grid(list) {
  if (!list.length) return emptyState("مفيش نتائج", "جرّب كلمة بحث تانية أو قسم مختلف.", '<a class="btn" href="/products" data-link>كل المنتجات</a>');
  return `<div class="grid">${list.map(productCard).join("")}</div>`;
}

export async function homeView() {
  const el = app();
  el.innerHTML = `<section class="hero"><h1>اطلب من الصيدلية وأنت في البيت</h1><p>الدفع عند الاستلام · توصيل مجاني لكل الطلبات</p><a class="btn" href="/products" data-link>تسوق دلوقتي</a></section>${skeletonGrid(4)}`;
  const [all, cats, banners] = await Promise.all([api.getProducts(), api.getCategories(), api.getBanners()]);
  const featured = all.filter(p => p.featured).slice(0, 4);
  const newest = all.slice(-4).reverse();
  const best = all.filter(p => p.bestseller).slice(0, 4);
  const offers = all.filter(p => p.old > p.price).slice(0, 4);
  const sec = (title, list, href) => `<section class="section"><div class="section-head"><h2>${title}</h2><a href="${href}" data-link>شوف الكل</a></div>${grid(list)}</section>`;
  el.innerHTML = `
    <section class="hero"><h1>اطلب من الصيدلية وأنت في البيت</h1><p>الدفع عند الاستلام · توصيل مجاني لكل الطلبات</p><a class="btn" href="/products" data-link>تسوق دلوقتي</a></section>
    ${banners.map(b => `<section class="hero ${b.tone === "mint" ? "mint" : ""}" style="margin:10px 0"><h2 style="font-size:1.05rem">${esc(b.title)}</h2><p>${esc(b.text)}</p><a class="btn" href="${b.link.replace("#", "")}" data-link>${esc(b.cta)}</a></section>`).join("")}
    <section class="section"><div class="section-head"><h2>الأقسام</h2><a href="/products" data-link>الكل</a></div>
      <div class="grid" style="grid-template-columns:repeat(2,1fr);gap:10px">
        ${cats.map(c => `<a class="card" href="/category/${c.slug}" data-link style="flex-direction:row;align-items:center;gap:10px;padding:12px">
          <span style="width:38px;height:38px;display:grid;place-items:center;background:var(--green-l);border-radius:10px">${icon(c.icon)}</span>
          <span style="font-size:.88rem;font-weight:700">${esc(c.name)}</span></a>`).join("")}
      </div>
    </section>
    ${sec("منتجات مميزة", featured, "/products?filter=featured")}
    ${sec("وصل حديثًا", newest, "/products")}
    ${sec("الأكثر مبيعًا", best, "/products?filter=best")}
    ${sec("عروض وخصومات", offers, "/category/offers")}
    <section class="section"><div class="summary">
      <div class="t"><span>محتاج مساعدة أو استفسار عن دواء؟</span></div>
      <a class="btn btn-wa btn-block" id="home-wa" target="_blank" rel="noopener">كلّمنا على واتساب</a>
      <p class="small muted" style="margin:6px 0 0">واتساب للمساعدة فقط — الطلب بيتسجل في الموقع.</p>
    </div></section>`;
  const s = await api.getSettings();
  document.getElementById("home-wa").href = waLink(s, "السلام عليكم، محتاج مساعدة بخصوص الصيدلية");
  bindAddButtons(el);
}

export async function listView(params) {
  const el = app();
  const cats = await api.getCategories();
  const url = new URL(location.href);
  const q = url.searchParams.get("q") || "";
  const filter = url.searchParams.get("filter") || "";
  const catSlug = params.slug || "";
  if (catSlug && !cats.some(c => c.slug === catSlug)) {
    el.innerHTML = emptyState("القسم ده مش متاح حاليًا", "بنعرض الأقسام المتاحة بس دلوقتي.", '<a class="btn" href="/products" data-link>كل المنتجات</a>');
    return;
  }
  el.innerHTML = `
    <div class="between" style="margin:14px 0 6px"><h1>${catSlug ? esc(cats.find(c => c.slug === catSlug)?.name || "منتجات") : q ? `نتائج البحث: ${esc(q)}` : "كل المنتجات"}</h1></div>
    <div class="filters">
      <div class="field" style="margin:0"><label for="f-cat">القسم</label>
        <select id="f-cat"><option value="">كل الأقسام</option>${cats.map(c => `<option value="${c.slug}" ${c.slug === catSlug ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
      <div class="field" style="margin:0"><label for="f-max">أقصى سعر</label><input id="f-max" type="number" min="0" step="50" placeholder="مثال 300"></div>
      <div class="field" style="margin:0"><label for="f-sort">الترتيب</label>
        <select id="f-sort"><option value="rel">الأنسب</option><option value="low">الأرخص أولًا</option><option value="high">الأغلى أولًا</option><option value="new">الأحدث</option></select></div>
      <div class="field" style="margin:0"><label>&nbsp;</label><label class="row" style="gap:6px;font-weight:400"><input id="f-avail" type="checkbox" style="width:auto"> المتوفر فقط</label></div>
    </div>
    <div id="list-results">${skeletonGrid(6)}</div>`;
  const load = async () => {
    const host = document.getElementById("list-results");
    host.innerHTML = skeletonGrid(6);
    const catVal = document.getElementById("f-cat").value;
    let list = await api.getProducts({
      cat: catVal && catVal !== "offers" ? catVal : undefined,
      q: q || undefined,
      maxPrice: Number(document.getElementById("f-max").value) || undefined,
      availableOnly: document.getElementById("f-avail").checked,
      offers: catSlug === "offers" || filter === "offers" || catVal === "offers"
    });
    if (filter === "featured") list = list.filter(p => p.featured);
    if (filter === "best") list = list.filter(p => p.bestseller);
    const sort = document.getElementById("f-sort").value;
    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);
    if (sort === "new") list.reverse();
    host.innerHTML = `<p class="small muted">${list.length} منتج</p>` + grid(list);
    bindAddButtons(host);
  };
  ["f-cat", "f-sort", "f-avail", "f-max"].forEach(id => document.getElementById(id).addEventListener("change", load));
  await load();
}

export async function productView(params) {
  const el = app();
  el.innerHTML = skeletonGrid(2);
  const p = await api.getProduct(params.slug);
  if (!p || !p.catEnabled) { el.innerHTML = emptyState("المنتج غير متاح حاليًا", "المنتج ده مش معروض في المتجر دلوقتي.", '<a class="btn" href="/products" data-link>كل المنتجات</a>'); return; }
  const s = await api.getSettings();
  const related = await api.getRelated(p);
  const catName = (await api.getCategories()).find(c => c.slug === p.cat)?.name || "";
  const off = p.old > p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
  const canOrder = p.orderable && !p.rx && p.stock > 0;
  el.innerHTML = `
    <nav class="small muted" style="margin:12px 0"><a href="/" data-link>الرئيسية</a> / <a href="/category/${p.cat}" data-link>${esc(catName)}</a> / ${esc(p.name)}</nav>
    <div class="pdp">
      <div>
        <div class="pdp-media">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">` : icon("box")}</div>
      </div>
      <div>
        ${p.brand ? `<span class="card-brand">${esc(p.brand)}</span>` : ""}
        <h1>${esc(p.name)}</h1>
        <div class="pdp-price">${money(p.price)} ${p.old > p.price ? `<span class="was" style="font-size:.9rem">${money(p.old)}</span> <span class="tag off" style="position:static">-${off}%</span>` : ""}</div>
        ${p.rx ? '<p class="alert warn">دواء بوصفة طبية: معروض للمعلومات فقط ولا يمكن طلبه أونلاين قبل مراجعة الصيدلي.</p>' : ""}
        ${p.stock <= 0 ? '<p class="alert warn">غير متوفر حاليًا في المخزون.</p>' : `<p class="small muted">متوفر: ${p.stock} عبوة</p>`}
        <p>${esc(p.desc)}</p>
        <div class="specs">
          ${p.brand ? `<div><span>الشركة</span><span>${esc(p.brand)}</span></div>` : ""}
          <div><span>القسم</span><span>${esc(catName)}</span></div>
          <div><span>كود المنتج</span><span>${esc(p.sku)}</span></div>
          <div><span>الطلب أونلاين</span><span>${p.orderable && !p.rx ? "متاح" : "غير متاح"}</span></div>
        </div>
        ${canOrder ? `<div class="row" style="margin:14px 0"><div class="qty"><button type="button" id="q-minus" aria-label="أنقص">−</button><input id="q-val" value="1" inputmode="numeric" aria-label="الكمية"><button type="button" id="q-plus" aria-label="أزيد">+</button></div>
          <button class="btn" id="add-to-cart">أضف للسلة</button></div>` : `<a class="btn btn-ghost btn-block" style="margin:14px 0" href="/cart" data-link>السلة</a>`}
        <a class="btn btn-wa btn-block" id="pdp-wa" target="_blank" rel="noopener">اسأل الصيدلي عن المنتج</a>
      </div>
    </div>
    <section class="section"><div class="section-head"><h2>منتجات ذات صلة</h2></div>${grid(related)}</section>`;
  document.getElementById("pdp-wa").href = waLink(s, `السلام عليكم، عايز أسأل عن: ${p.name} (${p.sku})`);
  if (canOrder) {
    const qty = document.getElementById("q-val");
    document.getElementById("q-plus").onclick = () => { qty.value = Math.min(Number(qty.value) + 1, p.stock); };
    document.getElementById("q-minus").onclick = () => { qty.value = Math.max(1, Number(qty.value) - 1); };
    document.getElementById("add-to-cart").onclick = async () => {
      const n = Math.max(1, Math.min(Number(qty.value) || 1, p.stock));
      cart.add(p.id, n); updateCartBadge();
      const { toast } = await import("./store.js"); toast(`أضفنا ${n} من «${p.name}» للسلة`);
    };
  }
  document.querySelectorAll("[data-thumb]").forEach(t => t.addEventListener("click", () => {
    document.querySelectorAll("[data-thumb]").forEach(x => x.classList.remove("on"));
    t.classList.add("on");
  }));
  bindAddButtons(el);
}
