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

  // شكل قايمة الإشعارات (بنستخدمها أول مرة وبعد كل "تم القراءة")
  const notesHtml = (list) => list.length
    ? list.map(n => `
      <div class="note-row ${n.is_read ? "" : "unread"}" data-id="${n.id}">
        <div style="flex:1"><b>${esc(n.message)}</b><div class="mute">${n.is_read ? "متقرأ" : "جديد"}</div></div>
        ${n.place_id ? `<a class="link" href="#/place/${n.place_id}">شوف المكان</a>` : ""}
        ${n.is_read ? "" : `<button class="btn ghost" data-read="${n.id}">تم القراءة</button>`}
      </div>`).join("")
    : `<p class="mute">مفيش إشعارات لسه.</p>`;

  const node = TPL("tpl-profile");
  node.querySelector('[data-fill="avatar"]').textContent = me.username[0].toUpperCase();
  node.querySelector('[data-fill="username"]').textContent = me.username;
  node.querySelector('[data-fill="city"]').textContent = cityName(me.city);
  node.querySelector("#ac").innerHTML = S.meta.cities.map(c => `<option value="${c.id}" ${c.id === me.city ? "selected" : ""}>${esc(c.name)}</option>`).join("");
  node.querySelector("#atg").innerHTML = S.meta.tags.map(t => `<button type="button" class="chip" data-t="${esc(t)}">${esc(t)}</button>`).join("");
  node.querySelector("#ncount").textContent = notes.filter(n => !n.is_read).length;
  node.querySelector("#nt").innerHTML = notesHtml(notes);
  mount(shell("#/profile", node));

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
