"use strict";
// صفحة المكان: الصورة والبيانات، والتقييم، وآراء الناس.

pages.place = async (qs, id) => {
  mount(shell("#/search", skeleton(1)));
  let place;
  try {
    place = await api("/places/" + id);
  } catch (x) {
    mount(shell("#/search", emptyBox(x.message, "compass") + `<p style="text-align:center"><a class="btn" href="#/">الرئيسية</a></p>`));
    return;
  }

  let chosen = place.my_review ? place.my_review.stars : 0;

  const draw = () => {
    const reviewForm = S.token
      ? `<div class="stars" id="st" role="radiogroup" aria-label="التقييم">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" class="${n <= chosen ? "on" : ""}" aria-label="${n} نجوم">${ICON.starL}</button>`).join("")}</div>
         <div class="field"><textarea class="in" id="tx" rows="3" maxlength="600" placeholder="احكي تجربتك (اختياري)">${esc(place.my_review ? place.my_review.comment : "")}</textarea></div>
         <div class="err" id="e" role="alert"></div>
         <button class="btn" id="sv">${place.my_review ? "تعديل التقييم" : "نشر التقييم"}</button>`
      : `<p class="mute" style="margin-bottom:10px">سجّل دخول عشان تقيّم.</p><a class="btn" href="#/login">تسجيل الدخول</a>`;

    const reviews = place.review_list.length
      ? place.review_list.map(r => `<div class="rev"><div class="row"><span class="av">${esc((r.username || "?")[0].toUpperCase())}</span><div><b>${esc(r.username)}</b><div class="mute row" style="gap:6px">${stars(r.stars)}</div></div></div>${r.comment ? `<p style="margin-top:6px">${esc(r.comment)}</p>` : ""}</div>`).join("")
      : emptyBox("لسه مفيش تقييمات. كن أول واحد يقيّم المكان ده.", "edit");

    mount(shell("#/search", `<a href="javascript:history.back()" class="mute row" style="margin-bottom:12px;width:max-content">${ICON.back.replace("<svg", '<svg style="transform:scaleX(-1)"')}رجوع</a>
    <div class="detail"><div>
      <div class="gallery"><div class="gmain">${place.image ? `<img alt="${esc(place.name)}" src="${esc(place.image)}" onerror="${IMGERR}">` : `<span class="ph-empty">${ICON.pin}</span>`}</div></div>
      <div class="card" style="margin-top:6px">
        <span class="mute">${esc(place.type_ar)} · ${esc(place.city_ar)}</span>
        <h1 style="font-size:1.45rem">${esc(place.name)}</h1>
        <div class="mute">${esc(place.address)}</div>
        <div class="row" style="margin:10px 0">${rt(place)}<span class="mute">${reviewCount(place)}</span></div>
        <div class="row">${place.tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>
        <div class="row" style="margin-top:16px">${place.maps_url ? `<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(place.maps_url)}">${ICON.pin}افتح في خرائط جوجل</a>` : ""}<button class="btn ghost" id="sh">${ICON.edit}مشاركة</button></div>
      </div>
    </div>
    <div>
      <div class="card"><h2 style="font-size:1.05rem;margin-bottom:10px">${place.my_review ? "تقييمك" : "أضف تقييمك"}</h2>${reviewForm}</div>
      <h2 style="font-size:1.05rem;margin:22px 0 10px">آراء مستخدمي قيم (${place.review_list.length})</h2>
      <div class="card">${reviews}</div>
    </div></div>`));

    $("#sh").onclick = async () => {
      try {
        if (navigator.share) await navigator.share({ title: place.name, url: location.href });
        else { await navigator.clipboard.writeText(location.href); toast("اتنسخ الرابط"); }
      } catch (e) { }
    };

    const st = $("#st");
    if (st) st.onclick = e => {
      const b = e.target.closest("[data-n]");
      if (!b) return;
      chosen = Number(b.dataset.n);
      st.querySelectorAll("button").forEach(x => x.classList.toggle("on", Number(x.dataset.n) <= chosen));
    };

    const sv = $("#sv");
    if (sv) sv.onclick = async () => {
      if (!chosen) { $("#e").textContent = "اختار عدد النجوم الأول"; return; }
      sv.disabled = true;
      try {
        place = await api(`/places/${place.id}/reviews`, { method: "POST", body: { stars: chosen, comment: $("#tx").value } });
        toast("اتحفظ تقييمك");
        draw();
      } catch (x) {
        $("#e").textContent = x.message;
        sv.disabled = false;
      }
    };
  };

  draw();
};
