import { api, cart, esc } from "./store.js";
import { updateCartBadge, waLink } from "./ui.js";
import { homeView, listView, productView } from "./views-catalog.js";
import { cartView, checkoutView, trackView, policyView } from "./views-order.js";

const app = document.getElementById("app");
let settings = null;

const routes = [
  { re: /^\/$/, view: () => homeView(), title: "صيدلية دكتور سامح مكي — صيدلية أونلاين" },
  { re: /^\/products$/, view: () => listView({}), title: "كل المنتجات" },
  { re: /^\/search$/, view: () => listView({}), title: "نتائج البحث" },
  { re: /^\/category\/([\w-]+)$/, view: (m) => listView({ slug: m[1] }), title: "قسم" },
  { re: /^\/product\/([\w-]+)$/, view: (m) => productView({ slug: m[1] }), title: "منتج" },
  { re: /^\/cart$/, view: () => cartView(), title: "سلة المشتريات" },
  { re: /^\/checkout$/, view: () => checkoutView(), title: "إتمام الطلب" },
  { re: /^\/track$/, view: () => trackView(), title: "تتبع الطلب" },
  { re: /^\/policy\/(privacy|terms|returns|delivery)$/, view: (m) => policyView({ slug: m[1] }), title: "السياسات" }
];

function notFound() {
  app.innerHTML = `<div class="empty"><h1>الصفحة مش موجودة</h1><p>الرابط اللي فتحته مش تابع للمتجر.</p><a class="btn" href="/" data-link>الرئيسية</a></div>`;
}

export async function render() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  app.innerHTML = "";
  window.scrollTo({ top: 0 });
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) {
      document.title = r.title.includes(settings.storeName) ? r.title : r.title + " · " + settings.storeName;
      document.querySelectorAll("#cat-chips .chip").forEach(c => c.classList.toggle("on", c.getAttribute("href") === path));
      await r.view(m);
      return;
    }
  }
  notFound();
}

function navigate(href, push = true) {
  const url = new URL(href, location.origin);
  if (url.origin !== location.origin) { location.href = href; return; }
  if (push) history.pushState({}, "", url.pathname + url.search);
  render();
}

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-link]");
  if (!a) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  navigate(a.getAttribute("href"));
});
window.addEventListener("popstate", render);

async function boot() {
  settings = await api.getSettings();
  document.getElementById("brand-name").textContent = settings.storeName;
  document.getElementById("brand-logo").innerHTML = '<img src="/assets/img/logo-mark.png" alt="شعار صيدلية دكتور سامح مكي" width="40" height="40">';
  document.getElementById("f-name").textContent = settings.storeName;
  document.getElementById("f-tag").textContent = settings.tagline;
  document.getElementById("f-phone").textContent = "تليفون: " + settings.phone;
  document.getElementById("f-address").textContent = settings.address;
  document.getElementById("f-hours").textContent = settings.hours;
  document.getElementById("f-wa").href = waLink(settings, "السلام عليكم");
  document.getElementById("wa-float").href = waLink(settings, "السلام عليكم، محتاج مساعدة");
  document.getElementById("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = document.getElementById("search-input").value.trim();
    navigate("/search?q=" + encodeURIComponent(q));
  });
  const cats = await api.getCategories();
  document.getElementById("cat-chips").innerHTML =
    `<a class="chip" href="/products" data-link>كل المنتجات</a>` +
    cats.map(c => `<a class="chip" href="/category/${c.slug}" data-link>${esc(c.name)}</a>`).join("");
  updateCartBadge();
  document.addEventListener("cart:change", updateCartBadge);
  await render();
}

function fatalScreen() {
  app.innerHTML = `<div class="empty" style="max-width:520px;margin:60px auto;text-align:center">
    <h1 style="font-size:1.15rem">مش قادرين نحمّل بيانات المتجر دلوقتي</h1>
    <p class="muted">فيه مشكلة مؤقتة في الاتصال. جرّب تحديث الصفحة بعد شوية، أو كلّم الصيدلية على واتساب.</p>
    <button class="btn" id="retry-load">جرّب تاني</button>
  </div>`;
  document.getElementById("retry-load").addEventListener("click", () => location.reload());
}

async function start() {
  try { await boot(); }
  catch (e) { console.warn("[boot]", e.message); fatalScreen(); }
}
start();
