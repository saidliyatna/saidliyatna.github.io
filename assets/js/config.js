/* إعدادات الاتصال بقاعدة البيانات والمصادقة.
   فاضي الآن = وضع تجريبي بدون تسجيل دخول.
   عند إنشاء مشروع Supabase: ضع الرابط ومفتاح anon هنا فقط.
   ممنوع منعًا باتًا وضع service_role key في هذا الملف أو أي ملف يصل للمتصفح. */
export const SUPABASE_URL = "https://cwynotgmbhneyzfwlwqd.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3eW5vdGdtYmhuZXl6Zndsd3FkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg2NTA5NTksImV4cCI6MjExNDIyNjk1OX0.WOftPsXTJMzU0eSHLydyUjA6l9c4ZGSZIUkYIu5gF0A";

/* الأدوار المسموح لها بالدخول للوحة التحكم (مطابقة لـ staff_role في القاعدة). */
export const ALLOWED_ROLES = ["owner", "manager", "pharmacist", "employee"];

export const ROLE_LABELS = {
  owner: "المالك",
  manager: "مدير",
  pharmacist: "صيدلي",
  employee: "موظف"
};

export const authConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/* صلاحيات كل دور — للعرض في الواجهة فقط؛ القاعدة (RLS) هي اللي بتفرضها فعليًا */
export const ROLE_SECTIONS = {
  owner: ["dashboard", "products", "categories", "orders", "inventory", "customers", "discounts", "banners", "reports", "activity", "users", "settings"],
  manager: ["dashboard", "products", "categories", "orders", "inventory", "customers", "discounts", "banners", "reports", "activity"],
  pharmacist: ["dashboard", "products", "categories", "orders", "inventory", "customers", "reports"],
  employee: ["dashboard", "orders", "inventory", "customers"]
};
export const ROLE_WRITE = {
  owner: ["products", "categories", "banners", "discounts", "settings", "orders", "users"],
  manager: ["products", "categories", "banners", "discounts", "orders"],
  pharmacist: ["products", "orders"],
  employee: ["orders"]
};
