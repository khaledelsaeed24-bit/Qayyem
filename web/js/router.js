"use strict";
// الراوتر: بيقرا الهاش في الرابط ويفتح الصفحة المناسبة.

async function refreshMe() {
  if (!S.token) return;
  try {
    S.user = await api("/me");
    if (S.user.city) S.city = S.user.city;
  } catch (e) {
    S.user = null;
  }
}

async function route() {
  const raw = location.hash.slice(2);
  const [path, query] = raw.split("?");
  const qs = new URLSearchParams(query || "");
  const parts = path.split("/");
  const name = parts[0];

  if (S.token && !S.user) await refreshMe();
  if (name === "profile" && !S.token) { location.hash = "#/login"; return; }

  const page = pages[name];
  if (!page) {
    mount(shell("#/", emptyBox("الصفحة مش موجودة", "compass") + '<p style="text-align:center"><a class="btn" href="#/">الرئيسية</a></p>'));
    return;
  }
  try {
    await page(qs, parts[1]);
  } catch (x) {
    mount(shell("#/", emptyBox(x.message, "warn")));
  }
}

window.addEventListener("hashchange", route);
(async () => {
  await refreshMe();
  if (!location.hash) location.hash = "#/";
  route();
})();
