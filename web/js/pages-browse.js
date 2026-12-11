"use strict";
// الصفحات: دخول، تسجيل، الرئيسية، بحث، تريند.

const pages = {};

// ---------- الدخول والتسجيل ----------

pages.login = () => authPage(false);
pages.signup = () => authPage(true);

function authPage(signup) {
  const cities = S.meta.cities.map(c => `<option value="${c.id}" ${c.id === S.city ? "selected" : ""}>${esc(c.name)}</option>`).join("");
  mount(`<div class="auth card"><div class="logo"><i>${ICON.pin}</i>قيم</div>
  <p class="mute" style="text-align:center;margin-bottom:16px">${signup ? "اعمل حسابك وابدأ تقيّم" : "أهلاً بيك، سجّل دخولك"}</p>
  <form id="f" novalidate>
    <div class="field"><label for="u">اسم المستخدم</label><input class="in" id="u" autocomplete="username" required minlength="3" maxlength="24"></div>
    <div class="field"><label for="p">كلمة المرور</label><input class="in" id="p" type="password" autocomplete="${signup ? "new-password" : "current-password"}" required minlength="6"></div>
    ${signup ? `<div class="field"><label for="c">مدينتك</label><select class="in" id="c">${cities}</select></div>` : ""}
    <div class="err" id="e" role="alert"></div>
    <button class="btn block" id="go">${signup ? "إنشاء حساب" : "تسجيل الدخول"}</button>
  </form>
  <p class="mute" style="text-align:center;margin-top:14px">${signup ? 'عندك حساب؟ <a href="#/login" class="link">سجّل دخول</a>' : 'لسه مش معانا؟ <a href="#/signup" class="link">إنشاء حساب جديد</a>'}</p>
  <p class="mute" style="text-align:center;margin-top:8px"><a href="#/" style="text-decoration:underline">تصفّح بدون حساب</a></p></div>`);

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
  mount(shell("#/", `<section class="hero"><h1>${S.user ? "أهلاً يا " + esc(S.user.username) : "أحلى أماكن مصر"}</h1>
  <p>مطاعم وكافيهات في مدن مصر، بتقييمات ناس زيك.</p>
  <form id="hq" class="searchbar"><input class="in" id="hqi" placeholder="اسم مطعم أو كافيه أو شارع" aria-label="بحث"><button class="btn">${ICON.search}بحث</button></form></section>
  ${cityChips(S.city)}
  <div class="chips" id="kind" style="margin-top:2px"><button class="chip on" data-k="">الكل</button><button class="chip" data-k="restaurant">مطاعم</button><button class="chip" data-k="cafe">كافيهات</button></div>
  <h2 class="sec">أحسن الأماكن في ${esc(cityName(S.city))}<a href="#/trending">التريند</a></h2><div id="list">${skeleton()}</div>
  <footer class="ft">قيم · أماكن مصر فقط</footer>`));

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

  mount(shell("#/search", `<h2 class="sec">دوّر على مكان</h2>
  <div class="card">
    <form class="field" id="qf"><label for="q">بحث بالاسم أو العنوان</label>
      <div class="row" style="flex-wrap:nowrap"><input class="in" id="q" value="${esc(st.q)}" placeholder="مثال: كشري" style="min-width:0"><button class="btn">${ICON.search}بحث</button></div>
    </form>
    <p class="mute" style="font-size:.85rem;margin:0 0 10px">بندوّر في الأماكن المحفوظة الأول. لو مفيش نتايج، أو دوست «بحث في خرائط جوجل»، بنجيب من جوجل مرة واحدة وبنحفظ النتايج.</p>
    <button type="button" class="btn ghost" id="gbtn">${ICON.pin}بحث في خرائط جوجل</button>
    <div class="mute" id="gmsg" style="font-size:.85rem;margin-top:8px"></div>
    <div class="fgrid">
      <div class="field"><label for="ci">المدينة</label><select class="in" id="ci">${cityOptions}</select></div>
      <div class="field"><label for="ty">النوع</label><select class="in" id="ty">${options([["", "الكل"], ["restaurant", "مطعم"], ["cafe", "كافيه"]], st.type)}</select></div>
    </div>
    <div class="field"><label>الصفات</label><div class="chips wrap" id="tg">${S.meta.tags.map(t => `<button type="button" class="chip ${st.tag === t ? "on" : ""}" data-t="${esc(t)}" aria-pressed="${st.tag === t}">${esc(t)}</button>`).join("")}</div></div>
  </div>
  <div class="mute" id="cnt" style="margin:12px 0"></div><div id="res">${skeleton(2)}</div>`));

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
  mount(shell("#/trending", `<h2 class="sec">التريند في ${esc(cityName(S.city))}</h2>
  ${cityChips(S.city)}
  <div class="tabs" id="tb" style="display:flex;gap:8px;margin:10px 0"><button class="chip on" data-k="">الكل</button><button class="chip" data-k="restaurant">أفضل المطاعم</button><button class="chip" data-k="cafe">أفضل الكافيهات</button></div>
  <div id="res">${skeleton(2)}</div>`));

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
