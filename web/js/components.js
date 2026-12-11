"use strict";
// الهيكل المشترك: القايمة، كارت المكان، وحالات فاضية.

const NAV = [["#/", "الرئيسية", ICON.home], ["#/trending", "التريند", ICON.fire], ["#/search", "بحث", ICON.search], ["#/profile", "حسابي", ICON.user]];

function shell(route, inner) {
  const nav = (cls) => NAV.map(([href, title, icon]) => `<a href="${href}" class="${href === route ? "on" : ""}"${href === route ? ' aria-current="page"' : ""}>${cls ? `<b>${icon}</b>` : ""}${title}</a>`).join("");
  return `<div class="shell"><header class="top"><div class="top-in">
    <a class="logo" href="#/"><i>${ICON.pin}</i>قيم</a>
    <nav class="nav-d" aria-label="التنقل">${nav(false)}</nav>
    <div class="tools"><button class="iconbtn" id="themeBtn" aria-label="تغيير المظهر">${ICON.theme}</button></div>
  </div></header><main>${inner}</main>
  <nav class="bottom" aria-label="التنقل السفلي">${nav(true)}</nav></div>`;
}

function mount(html) {
  $("#app").innerHTML = html;
  const btn = $("#themeBtn");
  if (btn) btn.onclick = toggleTheme;
  window.scrollTo(0, 0);
  const on = document.querySelector("#cc .chip.on");
  if (on && on.parentElement.scrollTo) {
    const box = on.parentElement;
    box.scrollLeft += on.getBoundingClientRect().left - box.getBoundingClientRect().left - box.clientWidth / 2 + on.clientWidth / 2;
  }
}

function cityChips(active, attr = "data-city") {
  return `<div class="chips" id="cc" role="tablist" aria-label="المدينة">${S.meta.cities.map(c => `<button class="chip ${c.id === active ? "on" : ""}" ${attr}="${c.id}">${esc(c.name)}</button>`).join("")}</div>`;
}

const IMGERR = "this.onerror=null;(this.closest('.pc')||this.closest('.li')||this).remove()";

function photo(p, cls = "") {
  if (p.image) return `<img loading="lazy" alt="${esc(p.name)}" src="${esc(p.image)}" onerror="${IMGERR}">`;
  return `<span class="ph-empty">${ICON.pin}</span>`;
}

// عدد التقييمات: بتاعة قيم الأول، ولو مفيش بنعرض عدد تقييمات جوجل
function reviewCount(p) {
  if (p.reviews > 0) return `${p.reviews} تقييم`;
  if (p.google_reviews > 0) return `${p.google_reviews} تقييم على جوجل`;
  return "لسه مفيش تقييم";
}

function card(p) {
  return `<a class="pc" href="#/place/${p.id}"><div class="ph">${photo(p)}<span class="kind">${esc(p.type_ar)} · ${esc(p.city_ar)}</span></div>
  <div class="bd"><div class="row sp" style="flex-wrap:nowrap"><h3>${esc(p.name)}</h3><span class="row" style="gap:6px;flex-wrap:nowrap">${rt(p)}<span class="mute" style="font-size:.78rem;white-space:nowrap">${reviewCount(p)}</span></span></div>
  <div class="ad">${esc(p.address)}</div>
  <div class="row">${p.tags.slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div></div></a>`;
}

function skeleton(n = 3) { return `<div class="grid">${"<div class='skel'></div>".repeat(n)}</div>`; }
function emptyBox(t, e = "compass") { return `<div class="empty">${ICON[e] || ICON.compass}<span>${esc(t)}</span></div>`; }
