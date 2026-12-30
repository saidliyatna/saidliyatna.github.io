/* مصادقة حقيقية عبر Supabase Auth (بريد + كلمة سر) — كل التحقق على الخادم.
   لا توجد كلمات سر ولا مفاتيح سرية في هذا الملف: المتصفح يستخدم anon key فقط،
   والصلاحيات الفعلية يفرضها RLS في القاعدة. */
import { SUPABASE_URL, SUPABASE_ANON_KEY, ALLOWED_ROLES, authConfigured } from "./config.js";
export { ROLE_LABELS, ALLOWED_ROLES } from "./config.js";

const SESSION_KEY = "sm_admin_session_v1";

export { authConfigured };

export function getSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (!s || !s.access_token) return null;
    return s;
  } catch { return null; }
}

function saveSession(s) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(s));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

async function call(path, { method = "POST", body, token } = {}) {
  const res = await fetch(SUPABASE_URL + path, {
    method,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: "Bearer " + (token || SUPABASE_ANON_KEY),
      "Content-Type": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return { ok: res.ok, status: res.status, data };
}

function toSession(data) {
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
    user: data.user ? { id: data.user.id, email: data.user.email } : null
  };
}

export async function signIn(email, password) {
  const r = await call("/auth/v1/token?grant_type=password", { body: { email, password } });
  if (!r.ok) {
    const msg = r.data && (r.data.error_description || r.data.msg || r.data.message);
    return { ok: false, error: msg || "تعذّر تسجيل الدخول", status: r.status };
  }
  const s = toSession(r.data);
  saveSession(s);
  return { ok: true, session: s };
}

export async function refreshSession() {
  const s = getSession();
  if (!s || !s.refresh_token) return null;
  const r = await call("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: s.refresh_token } });
  if (!r.ok) { clearSession(); return null; }
  const next = toSession(r.data);
  saveSession(next);
  return next;
}

export async function signOut() {
  const s = getSession();
  if (s && authConfigured()) {
    try { await call("/auth/v1/logout", { token: s.access_token }); } catch { /* الخروج المحلي يكفي */ }
  }
  clearSession();
}

export async function sendReset(email) {
  const r = await call("/auth/v1/recover", { body: { email } });
  return { ok: r.ok, status: r.status };
}

/* جلسة صالحة: تُجدَّد تلقائيًا قبل انتهائها بدقيقة */
export async function ensureSession() {
  const s = getSession();
  if (!s) return null;
  if (s.expires_at && Math.floor(Date.now() / 1000) > s.expires_at - 60) {
    return await refreshSession();
  }
  return s;
}

/* قراءة الملف الشخصي للموظف من القاعدة (RLS تسمح له بقراءة صفه فقط) */
export async function getProfile(session) {
  const s = session || getSession();
  if (!s || !s.user) return null;
  const r = await call("/rest/v1/staff_profiles?select=full_name,role,active&user_id=eq." + s.user.id, {
    method: "GET", token: s.access_token
  });
  if (!r.ok || !Array.isArray(r.data) || !r.data.length) return null;
  return r.data[0];
}

/* طلب مُصرَّح به إلى REST — يُجدّد الجلسة مرة واحدة عند 401 */
export async function adminFetch(path, options = {}) {
  let s = await ensureSession();
  if (!s) return { ok: false, status: 401, data: null };
  const doFetch = async (tok) => {
    const res = await fetch(SUPABASE_URL + path, {
      method: options.method || "GET",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: "Bearer " + tok,
        "Content-Type": "application/json",
        Prefer: options.prefer || "return=representation"
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    return { ok: res.ok, status: res.status, data };
  };
  let r = await doFetch(s.access_token);
  if (r.status === 401) {
    s = await refreshSession();
    if (!s) return { ok: false, status: 401, data: null };
    r = await doFetch(s.access_token);
  }
  return r;
}

/* حماية صفحات اللوحة:
   - غير مهيّأ: وضع تجريبي مفتوح (بيانات وهمية فقط)
   - مهيّأ: يلزم جلسة + دور مسموح + حساب مفعّل */
export async function guardAdmin() {
  if (!authConfigured()) return { mode: "demo", profile: null };
  const s = await ensureSession();
  if (!s) {
    location.replace("/admin/login.html?next=" + encodeURIComponent(location.pathname + location.hash));
    return { mode: "redirect", profile: null };
  }
  const profile = await getProfile(s);
  if (!profile || profile.active === false || !ALLOWED_ROLES.includes(profile.role)) {
    await signOut();
    location.replace("/admin/login.html?err=denied");
    return { mode: "redirect", profile: null };
  }
  return { mode: "ok", profile, session: s };
}
