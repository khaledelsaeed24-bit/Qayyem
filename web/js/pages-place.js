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
    const node = TPL("tpl-place");
    node.querySelector('[data-fill="gmain"]').innerHTML = place.image
      ? `<img alt="${esc(place.name)}" src="${esc(place.image)}" onerror="${IMGERR}">`
      : `<span class="ph-empty">${ICON.pin}</span>`;
    node.querySelector('[data-fill="kind"]').textContent = `${place.type_ar} · ${place.city_ar}`;
    node.querySelector('[data-fill="name"]').textContent = place.name;
    node.querySelector('[data-fill="address"]').textContent = place.address;
    node.querySelector('[data-fill="rating"]').innerHTML = `${rt(place)}<span class="mute">${reviewCount(place)}</span>`;
    node.querySelector('[data-fill="tags"]').innerHTML = place.tags.map(t => `<span class="tag">${esc(t)}</span>`).join("");
    node.querySelector('[data-fill="actions"]').innerHTML = `${place.maps_url ? `<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(place.maps_url)}">${ICON.pin}افتح في خرائط جوجل</a>` : ""}<button class="btn ghost" id="sh">${ICON.edit}مشاركة</button>`;
    node.querySelector('[data-fill="formtitle"]').textContent = place.my_review ? "تقييمك" : "أضف تقييمك";
    node.querySelector('[data-fill="revcount"]').textContent = place.review_list.length;

    if (S.token) {
      node.querySelector("#guestmsg").remove();
      node.querySelector("#guestlogin").remove();
      node.querySelector("#tx").value = place.my_review ? place.my_review.comment : "";
      node.querySelectorAll("#st button").forEach(b => b.classList.toggle("on", Number(b.dataset.n) <= chosen));
      node.querySelector("#sv").textContent = place.my_review ? "تعديل التقييم" : "نشر التقييم";
    } else {
      node.querySelector("#st").remove();
      node.querySelector('[data-fill="commentfield"]').remove();
      node.querySelector("#e").remove();
      node.querySelector("#sv").remove();
    }

    const reviews = place.review_list.length
      ? place.review_list.map(r => `<div class="rev"><div class="row"><span class="av">${esc((r.username || "?")[0].toUpperCase())}</span><div><b>${esc(r.username)}</b><div class="mute row" style="gap:6px">${stars(r.stars)}</div></div></div>${r.comment ? `<p style="margin-top:6px">${esc(r.comment)}</p>` : ""}</div>`).join("")
      : emptyBox("لسه مفيش تقييمات. كن أول واحد يقيّم المكان ده.", "edit");
    node.querySelector('[data-fill="reviews"]').innerHTML = reviews;

    mount(shell("#/search", node));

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
