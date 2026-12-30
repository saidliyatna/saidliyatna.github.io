import { money, esc, cart } from "./store.js";

const SVG = {
  pill: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-40 12 12)"/><path d="M9 15 15 9"/></svg>',
  drop: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><path d="M12 3s6 6.5 6 10a6 6 0 0 1-12 0c0-3.5 6-10 6-10z"/></svg>',
  hair: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><path d="M6 4c4 2 8 2 12 0v9a6 6 0 0 1-12 0z"/><path d="M9 8v8M12 8v9M15 8v8"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>',
  body: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><path d="M8 3h8l-1 6a5 5 0 0 1 0 12H9a5 5 0 0 1 0-12z"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><path d="M4 20c0-8 6-14 16-14 0 10-6 16-16 14z"/><path d="M4 20C8 16 12 12 18 8"/></svg>',
  baby: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><circle cx="12" cy="9" r="5"/><path d="M9 9h.01M15 9h.01M10 12c1 1 3 1 4 0"/><path d="M7 21c1-3 3-4 5-4s4 1 5 4"/></svg>',
  kit: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M12 11v5M9.5 13.5h5"/></svg>',
  soap: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><rect x="4" y="9" width="16" height="11" rx="3"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></svg>',
  tag: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><path d="M3 12l9-9 9 9-9 9z"/><circle cx="12" cy="9" r="1.4"/></svg>',
  flask: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.6"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f7b5f" stroke-width="1.4"><path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>'
};

export const icon = (name) => SVG[name] || SVG.box;

export function productCard(p) {
  const off = p.old > p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
  const soldOut = p.stock <= 0;
  const blocked = p.rx || !p.orderable;
  const action = soldOut
    ? `<button class="btn btn-ghost btn-sm btn-block" disabled>غير متوفر</button>`
    : blocked
      ? `<a class="btn btn-ghost btn-sm btn-block" href="/product/${p.slug}" data-link>يحتاج مراجعة الصيدلي</a>`
      : `<button class="btn btn-sm btn-block" data-add="${p.id}">أضف للسلة</button>`;
  return `<article class="card">
    <a href="/product/${p.slug}" data-link class="card-media" aria-label="${esc(p.name)}">
      ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">` : icon(p.cat === "medicine" ? "pill" : p.cat === "vitamins" ? "leaf" : p.cat === "skin-care" ? "drop" : p.cat === "medical-supplies" ? "kit" : p.cat === "compounds" ? "flask" : "box")}
      ${off ? `<span class="tag off">-${off}%</span>` : ""}
      <span class="tag demo">تجريبي</span>
    </a>
    <div class="card-body">
      <span class="card-brand">${esc(p.brand)}</span>
      <h3 class="card-title"><a href="/product/${p.slug}" data-link>${esc(p.name)}</a></h3>
      <div class="price"><span class="now">${money(p.price)}</span>${p.old > p.price ? `<span class="was">${money(p.old)}</span>` : ""}</div>
      ${p.rx ? '<span class="badge-rx">بوصفة طبية</span>' : soldOut ? '<span class="badge-out">غير متوفر</span>' : ""}
      <div class="card-foot">${action}</div>
    </div>
  </article>`;
}

export function skeletonGrid(n = 6) {
  return `<div class="grid">${Array.from({ length: n }, () => '<div class="skel"></div>').join("")}</div>`;
}

export function emptyState(title, text, cta) {
  return `<div class="empty">${icon("box")}<h2>${esc(title)}</h2><p>${esc(text)}</p>${cta || ""}</div>`;
}

export function updateCartBadge() {
  const el = document.getElementById("cart-count");
  if (el) el.textContent = cart.totals().count;
}

export function waLink(settings, text) {
  return `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function bindAddButtons(root = document) {
  root.querySelectorAll("[data-add]").forEach(btn => {
    btn.addEventListener("click", () => {
      const ok = cart.add(btn.dataset.add, 1);
      updateCartBadge();
      const name = btn.closest(".card")?.querySelector(".card-title")?.textContent?.trim() || "المنتج";
      btn.dispatchEvent(new CustomEvent("added", { bubbles: true }));
      import("./store.js").then(({ toast }) => toast(ok ? `أضفنا «${name}» للسلة` : "المنتج غير متاح للطلب أونلاين", ok ? "ok" : "err"));
    });
  });
}
