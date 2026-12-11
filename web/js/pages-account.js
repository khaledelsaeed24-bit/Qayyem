"use strict";
// صفحة حسابي: بياناتي، تغيير الباسورد، إضافة مكان، والإشعارات.

pages.profile = async () => {
  if (!S.token) { location.hash = "#/login"; return; }
  let me, notes;
  try {
    me = await api("/me");
    notes = (await api("/notifications")).items;
  } catch (x) {
    mount(shell("#/profile", emptyBox(x.message, "warn")));
    return;
  }
  S.user = me;
  const picked = [];

  const cityOptions = S.meta.cities.map(c => `<option value="${c.id}" ${c.id === me.city ? "selected" : ""}>${esc(c.name)}</option>`).join("");

  // شكل قايمة الإشعارات (بنستخدمها أول مرة وبعد كل "تم القراءة")
  const notesHtml = (list) => list.length
    ? list.map(n => `
      <div class="note-row ${n.is_read ? "" : "unread"}" data-id="${n.id}">
        <div style="flex:1"><b>${esc(n.message)}</b><div class="mute">${n.is_read ? "متقرأ" : "جديد"}</div></div>
        ${n.place_id ? `<a class="link" href="#/place/${n.place_id}">شوف المكان</a>` : ""}
        ${n.is_read ? "" : `<button class="btn ghost" data-read="${n.id}">تم القراءة</button>`}
      </div>`).join("")
    : `<p class="mute">مفيش إشعارات لسه.</p>`;

  mount(shell("#/profile", `
  <div class="card row" style="gap:14px">
    <span class="av" style="width:56px;height:56px;font-size:1.4rem">${esc(me.username[0].toUpperCase())}</span>
    <div style="flex:1"><h2>${esc(me.username)}</h2><div class="mute">${esc(cityName(me.city))}</div></div>
    <button class="btn ghost" id="lo">خروج</button>
  </div>

  <div class="card" style="margin-top:14px">
    <h2 style="font-size:1.05rem;margin-bottom:10px">تغيير الباسورد</h2>
    <div class="field"><label for="op">الباسورد القديم</label><input class="in" id="op" type="password" autocomplete="current-password"></div>
    <div class="field"><label for="np">الباسورد الجديد</label><input class="in" id="np" type="password" autocomplete="new-password"></div>
    <div class="err" id="pe" role="alert"></div>
    <button class="btn" id="pw">تغيير الباسورد</button>
  </div>

  <div class="card" style="margin-top:14px">
    <h2 style="font-size:1.05rem;margin-bottom:10px">أضف مكان</h2>
    <div class="field"><label for="an">اسم المكان</label><input class="in" id="an" placeholder="مثال: كشري التحرير"></div>
    <div class="fgrid">
      <div class="field"><label for="at">النوع</label><select class="in" id="at"><option value="restaurant">مطعم</option><option value="cafe">كافيه</option></select></div>
      <div class="field"><label for="ac">المدينة</label><select class="in" id="ac">${cityOptions}</select></div>
    </div>
    <div class="field"><label for="aa">العنوان</label><input class="in" id="aa" placeholder="الشارع والحي"></div>
    <div class="field"><label for="am">لينك خرائط جوجل</label><input class="in" id="am" dir="ltr" placeholder="https://maps.google.com/..."></div>
    <div class="field"><label for="ai">لينك صورة المكان</label><input class="in" id="ai" dir="ltr" placeholder="https://..."></div>
    <div class="field"><label>الصفات</label><div class="chips wrap" id="atg">${S.meta.tags.map(t => `<button type="button" class="chip" data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div></div>
    <div class="err" id="ae" role="alert"></div>
    <button class="btn" id="add">أضف المكان</button>
  </div>

  <div class="card" style="margin-top:14px">
    <h2 style="font-size:1.05rem;margin-bottom:6px">إشعاراتي (<span id="ncount">${notes.filter(n => !n.is_read).length}</span> جديد)</h2>
    <div id="nt">${notesHtml(notes)}</div>
  </div>`));

  $("#lo").onclick = () => logout();

  $("#pw").onclick = async () => {
    $("#pe").textContent = "";
    try {
      await api("/change-password", { method: "POST", body: { old: $("#op").value, new: $("#np").value } });
      $("#op").value = "";
      $("#np").value = "";
      toast("اتغير الباسورد");
    } catch (x) { $("#pe").textContent = x.message; }
  };

  $("#atg").onclick = e => {
    const b = e.target.closest("[data-t]");
    if (!b) return;
    const name = b.dataset.t;
    const at = picked.indexOf(name);
    if (at < 0) picked.push(name); else picked.splice(at, 1);
    b.classList.toggle("on", at < 0);
  };

  $("#add").onclick = async () => {
    $("#ae").textContent = "";
    try {
      const place = await api("/places", {
        method: "POST",
        body: {
          name: $("#an").value, type: $("#at").value, city: $("#ac").value,
          address: $("#aa").value, maps_url: $("#am").value, image: $("#ai").value, tags: picked,
        },
      });
      toast("اتضاف المكان");
      location.hash = "#/place/" + place.id;
    } catch (x) { $("#ae").textContent = x.message; }
  };

  $("#nt").onclick = async e => {
    const b = e.target.closest("[data-read]");
    if (!b) return;
    try {
      const d = await api(`/notifications/${b.dataset.read}/read`, { method: "POST" });
      notes = d.items;
      // بنحدّث قايمة الإشعارات بس، عشان أي بيانات مكتوبة في الصفحة متضيعش
      $("#nt").innerHTML = notesHtml(notes);
      $("#ncount").textContent = notes.filter(n => !n.is_read).length;
    } catch (x) { toast(x.message); }
  };
};
