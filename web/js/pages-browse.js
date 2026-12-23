"use strict";
// الصفحات: دخول، تسجيل، الرئيسية، بحث، تريند.

const pages = {};

// ---------- الدخول والتسجيل ----------

pages.login = () => authPage(false);
pages.signup = () => authPage(true);

function authPage(signup) {
  const node = TPL("tpl-auth");
  node.querySelector('[data-fill="sub"]').textContent = signup ? "اعمل حسابك وابدأ تقيّم" : "أهلاً بيك، سجّل دخولك";
  node.querySelector("#p").autocomplete = signup ? "new-password" : "current-password";
  if (signup) {
    node.querySelector("#c").innerHTML = S.meta.cities.map(c => `<option value="${c.id}" ${c.id === S.city ? "selected" : ""}>${esc(c.name)}</option>`).join("");
  } else {
    node.querySelector('[data-fill="cityfield"]').remove();
  }
  node.querySelector("#go").textContent = signup ? "إنشاء حساب" : "تسجيل الدخول";
  node.querySelector('[data-fill="switch"]').innerHTML = signup ? 'عندك حساب؟ <a href="#/login" class="link">سجّل دخول</a>' : 'لسه مش معانا؟ <a href="#/signup" class="link">إنشاء حساب جديد</a>';
  mount(node);

  $("#f").onsubmit = async e => {
    e.preventDefault();
    $("#e").textContent = "";
    $("#go").disabled = true;
    const body = { username: $("#u").value.trim(), password: $("#p").value };
    if (signup) body.city = $("#c").value;
    try {
      const r = await api(signup ? "/signup" : "/login", { method: "POST", body });
      S.token = r.token;
      localStorage.setItem("wg_token", r.token);
      S.user = r.user;
      S.city = r.user.city;
      localStorage.setItem("wg_city", S.city);
      location.hash = "#/";
    } catch (x) {
      $("#e").textContent = x.message;
      $("#go").disabled = false;
    }
  };
}

// ---------- الرئيسية ----------

pages[""] = async () => {
  let kind = "";
  const node = TPL("tpl-home");
  node.querySelector('[data-fill="title"]').textContent = S.user ? "أهلاً يا " + S.user.username : "أحلى أماكن مصر";
  node.querySelector("#cc").innerHTML = cityChips(S.city);
  node.querySelector('[data-fill="sec"]').textContent = "أحسن الأماكن في " + cityName(S.city);
  node.querySelector("#list").innerHTML = skeleton();
  mount(shell("#/", node));

  const load = async () => {
    try {
      const d = await api(`/places?city=${S.city}&type=${kind}`);
      $("#list").innerHTML = d.items.length
        ? `<div class="grid">${d.items.map(card).join("")}</div>`
        : emptyBox(S.user ? "مفيش أماكن في المدينة دي لسه. ضيف أول مكان من حسابك." : "مفيش أماكن هنا لسه.", "compass");
    } catch (x) { $("#list").innerHTML = emptyBox(x.message, "warn"); }
  };

  $("#cc").onclick = e => {
    const b = e.target.closest("[data-city]");
    if (!b) return;
    S.city = b.dataset.city;
    localStorage.setItem("wg_city", S.city);
    route();
  };
  $("#kind").onclick = e => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    kind = b.dataset.k;
    document.querySelectorAll("#kind .chip").forEach(x => x.classList.toggle("on", x === b));
    load();
  };
  $("#hq").onsubmit = e => {
    e.preventDefault();
    location.hash = "#/search?q=" + encodeURIComponent($("#hqi").value);
  };
  load();
};

// ---------- البحث ----------

pages.search = async (qs) => {
  const st = {
    q: qs.get("q") || "",
    city: qs.get("city") ?? S.city,
    type: qs.get("type") || "",
    tag: qs.get("tag") || "",
  };
  const options = (list, current) => list.map(([value, text]) => `<option value="${value}" ${String(value) === String(current) ? "selected" : ""}>${text}</option>`).join("");
  const cityOptions = `<option value="">كل مصر</option>` + S.meta.cities.map(c => `<option value="${c.id}" ${c.id === st.city ? "selected" : ""}>${esc(c.name)}</option>`).join("");

  const node = TPL("tpl-search");
  node.querySelector("#q").value = st.q;
  node.querySelector("#ci").innerHTML = cityOptions;
  node.querySelector("#ty").innerHTML = options([["", "الكل"], ["restaurant", "مطعم"], ["cafe", "كافيه"]], st.type);
  node.querySelector("#tg").innerHTML = S.meta.tags.map(t => `<button type="button" class="chip ${st.tag === t ? "on" : ""}" data-t="${esc(t)}" aria-pressed="${st.tag === t}">${esc(t)}</button>`).join("");
  node.querySelector("#res").innerHTML = skeleton(2);
  mount(shell("#/search", node));

  // رسايل البحث في جوجل (الباك إند بيرجّع في الرد اسم الحالة)
  const googleMsg = {
    ok: "جبناهم من خرائط جوجل واتحفظوا في الموقع.",
    empty: "جوجل مرجّعش حاجة تنفع: لازم مكان أكل جوه المدينة وعنده صورة حقيقية.",
    no_key: "مفيش مفتاح Scrappa على الجهاز، فالبحث في الأماكن المحفوظة بس.",
    need_city: "اختار المدينة الأول عشان نبحث في خرائط جوجل.",
    tried: "جربنا البحث ده في جوجل قبل كده في الجلسة دي، فمش هندفع كريدت تاني.",
    error: "تعذر الاتصال بخرائط جوجل دلوقتي.",
    no: "",
  };

  const run = async (askGoogle) => {
    st.q = $("#q").value;
    st.city = $("#ci").value;
    st.type = $("#ty").value;
    const params = new URLSearchParams({ q: st.q, city: st.city, type: st.type, tag: st.tag });
    if (askGoogle) params.set("google", "1");
    $("#gmsg").textContent = askGoogle ? "بدوّر في خرائط جوجل…" : "";
    try {
      const d = await api("/places?" + params);
      $("#cnt").textContent = `${d.total} نتيجة`;
      $("#gmsg").textContent = googleMsg[d.google] || "";
      $("#res").innerHTML = d.items.length
        ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${d.items.map(card).join("")}</div>`
        : emptyBox("مفيش نتايج. جرّب كلمة أقل أو غيّر المدينة أو الصفة، أو دوس «بحث في خرائط جوجل».", "search");
    } catch (x) {
      $("#gmsg").textContent = "";
      $("#res").innerHTML = emptyBox(x.message, "warn");
    }
  };

  $("#qf").onsubmit = e => { e.preventDefault(); run(false); };
  $("#gbtn").onclick = () => run(true);
  $("#ci").onchange = () => run(false);
  $("#ty").onchange = () => run(false);
  $("#tg").onclick = e => {
    const b = e.target.closest("[data-t]");
    if (!b) return;
    st.tag = st.tag === b.dataset.t ? "" : b.dataset.t;
    document.querySelectorAll("#tg .chip").forEach(x => {
      const on = x.dataset.t === st.tag;
      x.classList.toggle("on", on);
      x.setAttribute("aria-pressed", on);
    });
    run(false);
  };
  run(false);
};

// ---------- التريند ----------

pages.trending = async () => {
  let kind = "";
  const node = TPL("tpl-trending");
  node.querySelector('[data-fill="heading"]').textContent = "التريند في " + cityName(S.city);
  node.querySelector("#cc").innerHTML = cityChips(S.city);
  node.querySelector("#res").innerHTML = skeleton(2);
  mount(shell("#/trending", node));

  const load = async () => {
    try {
      const d = await api(`/trending?city=${S.city}&type=${kind}`);
      $("#res").innerHTML = d.items.length
        ? d.items.map((p, i) => `<a class="li" href="#/place/${p.id}"><span class="rank">${i + 1}</span>${p.image ? `<img alt="" loading="lazy" src="${esc(p.image)}" onerror="${IMGERR}">` : ""}<div class="nm"><b>${esc(p.name)}</b><div class="mute">${esc(p.address)}</div><div class="mute">${reviewCount(p)}</div></div>${rt(p)}</a>`).join("")
        : emptyBox("مفيش أماكن هنا لسه.", "fire");
    } catch (x) { $("#res").innerHTML = emptyBox(x.message, "warn"); }
  };

  $("#cc").onclick = e => {
    const b = e.target.closest("[data-city]");
    if (!b) return;
    S.city = b.dataset.city;
    localStorage.setItem("wg_city", S.city);
    route();
  };
  $("#tb").onclick = e => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    kind = b.dataset.k;
    document.querySelectorAll("#tb button").forEach(x => x.classList.toggle("on", x === b));
    load();
  };
  load();
};
