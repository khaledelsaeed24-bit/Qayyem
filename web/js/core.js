"use strict";
// الأدوات المشتركة: المساعدات، الأيقونات، المظهر، وطلبات الـ API.

const $ = (s, r = document) => r.querySelector(s);
// بناخد نسخة من الـ template اللي في index.html
const TPL = id => document.getElementById(id).content.cloneNode(true);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// المدن والصفات (نفس اللي في الباك إند)
const CITY_LIST = [
  ["cairo", "القاهرة"], ["giza", "الجيزة"], ["alexandria", "الإسكندرية"], ["mansoura", "المنصورة"],
  ["tanta", "طنطا"], ["zagazig", "الزقازيق"], ["damietta", "دمياط"], ["portsaid", "بورسعيد"],
  ["ismailia", "الإسماعيلية"], ["suez", "السويس"], ["hurghada", "الغردقة"], ["sharm", "شرم الشيخ"],
  ["luxor", "الأقصر"], ["aswan", "أسوان"], ["assiut", "أسيوط"], ["fayoum", "الفيوم"],
  ["minya", "المنيا"], ["shebin", "شبين الكوم"], ["banha", "بنها"], ["kafr", "كفر الشيخ"],
];
const TAG_LIST = ["هادي", "عائلي", "مناسب للمذاكرة", "أسعار اقتصادية", "قعدة خارجية", "مفتوح متأخر"];

const S = {
  token: localStorage.getItem("wg_token"),
  user: null,
  city: localStorage.getItem("wg_city") || "mansoura",
  meta: { cities: CITY_LIST.map(c => ({ id: c[0], name: c[1] })), tags: TAG_LIST },
};

const ic = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  home: ic('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'),
  fire: ic('<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3 0-6 1-9z"/>'),
  search: ic('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
  user: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'),
  bell: ic('<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  pin: ic('<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
  back: ic('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  theme: ic('<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'),
  compass: ic('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
  warn: ic('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.1"/>'),
  edit: ic('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  star: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>',
  starL: '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>',
};

// المظهر (فاتح / غامق)
const theme = localStorage.getItem("wg_theme") || "light";
document.documentElement.dataset.theme = theme;
function toggleTheme() {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = t;
  localStorage.setItem("wg_theme", t);
}

// كل طلبات السيرفر بتمر من هنا
async function api(path, opts = {}) {
  const headers = { "Content-Type": "application/json" };
  if (S.token) headers.Authorization = "Bearer " + S.token;
  const res = await fetch("/api" + path, { ...opts, headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
  let data = null;
  try { data = await res.json(); } catch (e) { }
  if (!res.ok) {
    if (res.status === 401 && S.token && !path.startsWith("/login") && !path.startsWith("/signup")) logout(false);
    const msg = data && data.detail ? (typeof data.detail === "string" ? data.detail : "بيانات غير صحيحة") : "حصل خطأ، جرّب تاني";
    throw new Error(msg);
  }
  return data;
}

function toast(m) {
  const t = $("#toast");
  t.textContent = m;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 2400);
}

function logout(go = true) {
  S.token = null;
  S.user = null;
  localStorage.removeItem("wg_token");
  if (go) location.hash = "#/login";
}

const cityName = id => (S.meta.cities.find(c => c.id === id) || {}).name || id;
const stars = n => `<span class="rt" style="gap:1px">${ICON.star.repeat(Math.round(n))}</span>`;
const rt = p => `<span class="rt">${ICON.star}${p.rating ? Number(p.rating).toFixed(1) : "جديد"}</span>`;
