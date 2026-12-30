import { api, cart, orders, money, esc, toast } from "./store.js";
import { icon, emptyState, updateCartBadge, waLink } from "./ui.js";

const app = () => document.getElementById("app");

export async function cartView() {
  const el = app();
  const lines = cart.detailed();
  if (!lines.length) {
    el.innerHTML = `<h1 style="margin:16px 0">سلة المشتريات</h1>` + emptyState("السلة فاضية", "ضيف منتجات من المتجر وارجع هنا.", '<a class="btn" href="/products" data-link>ابدأ التسوق</a>');
    return;
  }
  const t = cart.totals();
  el.innerHTML = `<h1 style="margin:16px 0">سلة المشتريات</h1>
    <div class="lines">${lines.map(l => `<div class="line">
      <div class="line-media">${l.product.image ? `<img src="${esc(l.product.image)}" alt="${esc(l.product.name)}" style="width:100%;height:100%;object-fit:cover">` : icon("box")}</div>
      <div>
        <a href="/product/${l.product.slug}" data-link style="font-weight:700;font-size:.9rem">${esc(l.product.name)}</a>
        <div class="small muted">${money(l.product.price)} × ${l.qty}</div>
        <div class="row" style="margin-top:6px">
          <div class="qty"><button data-dec="${l.id}">−</button><input value="${l.qty}" readonly aria-label="الكمية"><button data-inc="${l.id}">+</button></div>
          <button class="btn btn-ghost btn-sm" data-del="${l.id}">حذف</button>
        </div>
      </div>
      <div style="font-weight:800">${money(l.product.price * l.qty)}</div>
    </div>`).join("")}</div>
    <div class="summary" style="margin-top:14px">
      <div class="t"><span>الإجمالي قبل التوصيل</span><span>${money(t.subtotal)}</span></div>
      ${t.saved ? `<div class="t"><span>وفّرت</span><span>${money(t.saved)}</span></div>` : ""}
      <div class="t"><span>التوصيل</span><span>${t.delivery === 0 ? "مجاني" : money(t.delivery)}</span></div>
      <div class="t grand"><span>الإجمالي</span><span>${money(t.total)}</span></div>
      <a class="btn btn-block" href="/checkout" data-link>إتمام الطلب</a>
      <a class="btn btn-ghost btn-block" href="/products" data-link>أكمل تسوق</a>
    </div>`;
  el.querySelectorAll("[data-inc]").forEach(b => b.onclick = () => { const id = b.dataset.inc; const l = cart.read().find(x => x.id === id); cart.setQty(id, (l?.qty || 0) + 1); cartView(); updateCartBadge(); });
  el.querySelectorAll("[data-dec]").forEach(b => b.onclick = () => { const id = b.dataset.dec; const l = cart.read().find(x => x.id === id); cart.setQty(id, (l?.qty || 0) - 1); cartView(); updateCartBadge(); });
  el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { cart.remove(b.dataset.del); cartView(); updateCartBadge(); toast("اتشال من السلة"); });
}

let CHECK_A = 3, CHECK_B = 4;
export async function checkoutView() {
  CHECK_A = 2 + Math.floor(Math.random() * 6);
  CHECK_B = 1 + Math.floor(Math.random() * 6);
  const el = app();
  const lines = cart.detailed();
  if (!lines.length) { el.innerHTML = emptyState("السلة فاضية", "مفيش حاجة تتطلبها.", '<a class="btn" href="/products" data-link>تسوق</a>'); return; }
  const [s, govs] = await Promise.all([api.getSettings(), api.getGovernorates()]);
  const t = cart.totals();
  el.innerHTML = `<h1 style="margin:16px 0">إتمام الطلب</h1>
    <div class="pdp" style="margin-top:0">
      <form id="co-form" novalidate>
        <div class="field"><label for="c-name">اسم العميل</label><input id="c-name" name="name" autocomplete="name" required><span class="err">اكتب اسمك</span></div>
        <div class="field"><label for="c-phone">رقم الموبايل</label><input id="c-phone" name="phone" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx" required><span class="err">رقم مصري صحيح من ١١ رقم يبدأ بـ 01</span></div>
        <div class="two">
          <div class="field"><label for="c-gov">المحافظة</label><select id="c-gov" name="gov" required><option value="">اختر المحافظة</option>${govs.map(g => `<option>${esc(g)}</option>`).join("")}</select><span class="err">اختر المحافظة</span></div>
          <div class="field"><label for="c-area">المنطقة</label><input id="c-area" name="area" required><span class="err">اكتب المنطقة</span></div>
        </div>
        <div class="field"><label for="c-addr">العنوان بالتفصيل</label><textarea id="c-addr" name="address" rows="2" required placeholder="الشارع، رقم العمارة، الدور، علامة مميزة"></textarea><span class="err">اكتب العنوان</span></div>
        <div class="field"><label for="c-notes">ملاحظات الطلب (اختياري)</label><textarea id="c-notes" name="notes" rows="2"></textarea></div>
        <div class="field"><label for="c-check">تأكيد بسيط: كام ناتج <span id="c-check-q">${CHECK_A} + ${CHECK_B}</span>؟</label><input id="c-check" name="check" inputmode="numeric" autocomplete="off" required><span class="err">اكتب الناتج بالأرقام</span></div>
        <div style="position:absolute;left:-9999px" aria-hidden="true"><label for="c-hp">اتركه فاضي</label><input id="c-hp" name="hp" tabindex="-1" autocomplete="off"></div>
        <div class="field"><label>طريقة الدفع</label>
          <label class="row" style="border:1px solid var(--line);border-radius:10px;padding:10px"><input type="radio" checked disabled style="width:auto"> الدفع عند الاستلام</label>
          <p class="small muted" style="margin:6px 0 0">طرق الدفع الإلكترونية (فيزا/محفظة) هتتضاف لما يتم ربط مزوّد دفع معتمد — لحد ساعتها الدفع عند الاستلام هو المتاح.</p>
        </div>
        <button class="btn btn-block" id="co-submit" type="submit">تأكيد الطلب</button>
        <p class="small muted" style="margin-top:8px">بالضغط على «تأكيد الطلب» بيتسجل الطلب عند الصيدلية، وبيتم التواصل معاك لتأكيد التفاصيل. الدفع عند الاستلام.</p>
      </form>
      <aside class="summary">
        <h3 style="margin:0 0 6px">ملخص الطلب</h3>
        ${lines.map(l => `<div class="t small"><span>${esc(l.product.name)} × ${l.qty}</span><span>${money(l.product.price * l.qty)}</span></div>`).join("")}
        <div class="t"><span>التوصيل</span><span>${t.delivery === 0 ? "مجاني" : money(t.delivery)}</span></div>
        <div class="t grand"><span>الإجمالي</span><span>${money(t.total)}</span></div>
      </aside>
    </div>`;
  const form = document.getElementById("co-form");
  form.addEventListener("submit", async ev => {
    ev.preventDefault();
    const btn = document.getElementById("co-submit");
    if (btn.disabled) return;
    const data = Object.fromEntries(new FormData(form).entries());
    let ok = true;
    const setErr = (id, bad) => { const f = document.getElementById(id).closest(".field"); f.classList.toggle("invalid", bad); if (bad) ok = false; };
    setErr("c-name", !String(data.name || "").trim());
    setErr("c-phone", !/^01[0-9]{9}$/.test(String(data.phone || "").replace(/\s/g, "")));
    setErr("c-gov", !data.gov);
    setErr("c-area", !String(data.area || "").trim());
    setErr("c-addr", String(data.address || "").trim().length < 5);
    const answer = Number(String(data.check || "").replace(/[^0-9]/g, ""));
    setErr("c-check", answer !== CHECK_A + CHECK_B);
    if (String(data.hp || "").trim()) { toast("مش قادرين نسجّل الطلب دلوقتي. جرّب تاني.", "err"); return; }
    if (!ok) { toast("راجع الحقول المعلّمة", "err"); return; }
    btn.disabled = true; btn.textContent = "بنأكد الطلب…";
    const idemKey = crypto.randomUUID();
    let order;
    try {
      order = await orders.create({
      customer: data.name.trim(), phone: data.phone.trim(), gov: data.gov, area: data.area.trim(),
      address: data.address.trim(), notes: (data.notes || "").trim(), payment: "cod",
      items: lines.map(l => ({ id: l.id, name: l.product.name, price: l.product.price, qty: l.qty })),
      subtotal: t.subtotal, delivery: t.delivery, total: t.total
    }, idemKey);
    } catch (err) {
      btn.disabled = false; btn.textContent = "تأكيد الطلب";
      const m = String(err && err.message || "");
      const msg = /insufficient stock/i.test(m) ? "في منتج خلص من المخزون — راجع السلة."
        : /product not orderable|category disabled/i.test(m) ? "في منتج في سلتك مش متاح للطلب أونلاين."
        : /invalid phone/i.test(m) ? "رقم الموبايل مش صحيح."
        : /address required/i.test(m) ? "العنوان قصير جدًا."
        : /invalid quantity/i.test(m) ? "في كمية غير صحيحة في السلة — راجع الكميات."
        : /too many orders/i.test(m) ? "وصلت الحد الأقصى للطلبات دلوقتي. جرّب تاني بعد ١٠ دقايق أو كلّم الصيدلية على واتساب."
        : "مش قادرين نسجّل الطلب دلوقتي. جرّب تاني بعد شوية.";
      toast(msg, "err");
      return;
    }
    cart.clear(); updateCartBadge();
    el.innerHTML = `<div class="empty" style="padding-top:30px">
      <div style="width:64px;height:64px;border-radius:50%;background:var(--green-l);display:grid;place-items:center;margin:0 auto 10px"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#0f7b5f" stroke-width="2"><path d="M4 12l5 5L20 6"/></svg></div>
      <h2>تم تسجيل الطلب</h2>
      <p>رقم الطلب: <b style="font-size:1.1rem">${order.number}</b></p>
      <p class="small">احتفظ بالرقم ده عشان تتابع الطلب. الصيدلية هتتواصل معاك لتأكيد الطلب والدفع عند الاستلام.</p>
      <div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px">
        <a class="btn" href="/track?order=${encodeURIComponent(order.number)}" data-link>تتبع الطلب</a>
        <a class="btn btn-ghost" href="/products" data-link>أكمل تسوق</a>
      </div>
      <a class="btn btn-wa" style="margin-top:10px" target="_blank" rel="noopener" id="co-wa">ابعت تفاصيل الطلب على واتساب</a>
      <p class="small muted" style="margin-top:8px">فتح واتساب مش معناه تأكيد الطلب — التأكيد بيحصل بعد مراجعة الصيدلية.</p>
    </div>`;
    const lines2 = lines.map(l => `• ${l.product.name} × ${l.qty} = ${money(l.product.price * l.qty)}`).join("\n");
    document.getElementById("co-wa").href = waLink(s, `طلب رقم ${order.number}\nالاسم: ${order.customer}\nالتليفون: ${order.phone}\n${order.gov} - ${order.area} - ${order.address}\n\n${lines2}\n\nالتوصيل: ${money(order.delivery)}\nالإجمالي: ${money(order.total)} (دفع عند الاستلام)`);
  });
}

export async function trackView() {
  const el = app();
  const s = await api.getSettings();
  const q = new URL(location.href).searchParams.get("order") || "";
  el.innerHTML = `<h1 style="margin:16px 0">تتبع الطلب</h1>
    <form class="search-form" id="tr-form" style="padding:0 0 12px;flex-wrap:wrap;gap:8px">
      <input id="tr-input" placeholder="رقم الطلب (مثال ORD-261230-1234)" value="${esc(q)}" aria-label="رقم الطلب">
      <input id="tr-phone" inputmode="numeric" placeholder="رقم الموبايل اللي طلبت بيه" aria-label="رقم الموبايل المستخدم في الطلب">
      <button type="submit">تتبع</button>
    </form>
    <div id="tr-out"></div>`;
  const out = document.getElementById("tr-out");
  const steps = [["new", "جديد"], ["confirmed", "تم التأكيد"], ["preparing", "جارٍ التجهيز"], ["out_for_delivery", "خرج للتوصيل"], ["delivered", "تم التسليم"]];
  const render = async (num, phone) => {
    out.innerHTML = `<p class="small muted">بنبحث…</p>`;
    let o = null;
    try { o = await orders.find(num, phone); }
    catch { out.innerHTML = `<p class="alert warn">مش قادرين نوصل لبيانات الطلبات دلوقتي. جرّب تاني بعد شوية.</p>`; return; }
    if (!o) {
      out.innerHTML = `<p class="alert warn">مفيش طلب بالرقم ده. اتأكد من رقم الطلب ومن رقم الموبايل اللي استخدمته في الطلب.</p>`;
      return;
    }
    const idx = steps.findIndex(x => x[0] === o.status);
    const items = (o.items || []).map(i => `<div class="t small"><span>${esc(i.name)} × ${i.qty}</span><span>${money(i.line_total)}</span></div>`).join("");
    out.innerHTML = `<div class="summary">
      <div class="t"><span>رقم الطلب</span><b>${esc(o.number)}</b></div>
      ${items}
      <div class="t"><span>الإجمالي</span><span>${money(o.total)} (دفع عند الاستلام)</span></div>
      <div class="t"><span>الحالة</span><span>${o.status === "cancelled" ? "ملغي" : steps[idx]?.[1] || o.status}</span></div>
      ${o.status !== "cancelled" ? `<div style="display:grid;gap:6px;margin-top:8px">${steps.map((st, i) => `<div class="row small"><span style="width:10px;height:10px;border-radius:50%;background:${i <= idx ? "var(--green)" : "var(--line)"}"></span><span style="${i <= idx ? "font-weight:700" : "color:var(--muted)"}">${st[1]}</span></div>`).join("")}</div>` : ""}
      <a class="btn btn-wa" target="_blank" rel="noopener" id="tr-wa">اسأل عن الطلب على واتساب</a>
    </div>`;
    document.getElementById("tr-wa").href = waLink(s, `السلام عليكم، بستفسر عن الطلب ${o.number}`);
  };
  document.getElementById("tr-form").addEventListener("submit", ev => {
    ev.preventDefault();
    const num = document.getElementById("tr-input").value.trim();
    const phone = document.getElementById("tr-phone").value.trim();
    if (!num) { toast("اكتب رقم الطلب", "err"); return; }
    if (!/^[0-9]{4}$/.test(phone)) { toast("اكتب آخر ٤ أرقام من الموبايل", "err"); return; }
    render(num, phone);
  });
  if (q) document.getElementById("tr-input").value = q;
}

export async function policyView(params) {
  const el = app();
  const s = await api.getSettings();
  const pages = {
    privacy: { t: "سياسة الخصوصية", b: ["بنجمع أقل بيانات لازمة لإتمام الطلب: الاسم، رقم الموبايل، العنوان، وملاحظات الطلب. مش بنجمع بيانات دفع إلكتروني لأن الدفع عند الاستلام فقط.", "بيانات الطلبات تُستخدم لتنفيذ الطلب والتواصل معك بخصوصه. مش بنبيع بياناتك ولا بنشاركها مع أي طرف تالت غير شركة التوصيل بالقدر اللازم للتسليم.", "تقدر تطلب حذف بياناتك بالتواصل معنا على واتساب.", "بيانات الطلب محفوظة عندنا في قاعدة بيانات الصيدلية، وتُستخدم لتنفيذ الطلب والتواصل معك بخصوصه فقط."] },
    terms: { t: "الشروط والأحكام", b: ["الأسعار المعروضة بالجنيه المصري وقابلة للتغيير، والسعر المعتمد هو السعر وقت تأكيد الطلب.", "الأدوية التي تتطلب وصفة طبية لا تُطلب أونلاين، وتُصرف من الصيدلية بعد مراجعة الصيدلي.", "الطلب يُعد مؤكدًا فقط بعد مراجعة الصيدلية وإبلاغك، وفتح واتساب لا يُعد تأكيدًا.", "نحتفظ بحق رفض أو إلغاء أي طلب لأسباب تتعلق بالتوفر أو السلامة أو صحة البيانات."] },
    returns: { t: "سياسة الاستبدال والاسترجاع", b: ["يمكن استبدال المنتجات غير الدوائية في حالتها الأصلية خلال ٣ أيام من الاستلام مع إيصال الطلب.", "الأدوية والمستحضرات الطبية لا تُسترجع بعد التسليم إلا في حالة وجود عيب في التصنيع أو خطأ في الصرف، ووفق ما يقرره الصيدلي.", "في حالة وجود خطأ في الطلب تواصل معنا على واتساب خلال ٢٤ ساعة من الاستلام."] },
    delivery: { t: "سياسة التوصيل", b: [Number(s.deliveryFee) === 0 ? "التوصيل مجاني لكل الطلبات." : `رسوم التوصيل ${money(s.deliveryFee)}${Number(s.freeDeliveryOver) > 0 ? ` وتصبح مجانية للطلبات فوق ${money(s.freeDeliveryOver)}` : ""}.`, "مدة التوصيل من ساعة إلى ثلاث ساعات داخل بنها، وقد تصل إلى يوم عمل للمناطق الأبعد.", "الدفع عند الاستلام متاح لكل الطلبات.", "لو رقم الموبايل مش متاح عند التوصيل، الطلب يترجع للصيدلية ويتواصل معك فريقنا لإعادة الجدولة."] }
  };
  const page = pages[params.slug] || pages.privacy;
  el.innerHTML = `<img class="policy-logo" src="/assets/img/logo-full.png" alt="شعار صيدلية دكتور سامح مكي" width="96" height="96"><h1 style="margin:8px 0 16px;text-align:center">${page.t}</h1><div class="summary" style="background:#fff">${page.b.map(p => `<p>${esc(p)}</p>`).join("")}</div><p class="small muted">الصياغة النهائية تُراجع قانونيًا قبل الإطلاق.</p>`;
}
