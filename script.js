window.DB_URL = "https://imani-self-help-group-default-rtdb." + "firebaseio" + ".com/imani_v2";
window.adminMode = localStorage.getItem("imani_is_treasurer") === "yes";
window.monthInput = document.getElementById("activeMonth");
var now = new Date();
monthInput.value = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
window.state = { groupMoney: 0, monthlyTotals: {}, notice: "Welcome to IMANI GROUP!", members: {}, expenses: {}, rules: {} };

window.url = function (p) { return DB_URL + (p ? "/" + p : "") + ".json"; };
window.getM = function () { return monthInput.value || (now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0")); };
window.el = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

window.enableAdmin = function () {
  adminMode = true;
  document.getElementById("treasurerBox").classList.remove("hidden");
  document.getElementById("btnEditNotice").classList.remove("hidden");
  document.getElementById("statusTag").textContent = "🔓 Unlocked";
  document.getElementById("inGroupMoney").value = state.groupMoney || "";
  document.getElementById("inMonthMoney").value = state.monthlyTotals[getM()] || "";
  if (window.render) render();
  if (window.renderCal) renderCal();
};

if (adminMode) window.enableAdmin();

monthInput.onchange = function () {
  if (adminMode) {
    document.getElementById("inGroupMoney").value = state.groupMoney || "";
    document.getElementById("inMonthMoney").value = state.monthlyTotals[getM()] || "";
  }
  if (window.render) render();
  if (window.renderCal) renderCal();
};

window.load = function () {
  fetch(url("")).then(function (r) { return r.json(); }).then(function (d) {
    if (d && !d.error) {
      state.groupMoney = parseFloat(d.groupMoney) || 0;
      state.monthlyTotals = d.monthlyTotals || {};
      state.notice = d.notice || state.notice;
      state.members = d.members || {};
      state.expenses = d.expenses || {};
      state.rules = d.rules || {};
      if (adminMode && !document.getElementById("inGroupMoney").value) document.getElementById("inGroupMoney").value = state.groupMoney || "";
      if (adminMode && !document.getElementById("inMonthMoney").value) document.getElementById("inMonthMoney").value = state.monthlyTotals[getM()] || "";
      if (window.render) render();
      if (window.renderCal) renderCal();
    }
  });
};

window.save = function (p, body, method, cb) {
  fetch(url(p), { method: method || "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .then(function (r) { return r.json(); }).then(function (res) { if (res && res.error) alert("Firebase Error: " + res.error); else { load(); if (cb) cb(); } })
    .catch(function (e) { alert("Error: " + e.message); });
};

document.getElementById("btnSaveMoney").onclick = function () { save("groupMoney", parseFloat(document.getElementById("inGroupMoney").value) || 0, "PUT"); save("monthlyTotals/" + getM(), parseFloat(document.getElementById("inMonthMoney").value) || 0, "PUT", function () { alert("Saved!"); }); };
document.getElementById("btnEditNotice").onclick = function () { document.getElementById("noticeForm").classList.toggle("hidden"); document.getElementById("noticeInput").value = state.notice; };
document.getElementById("btnSaveNotice").onclick = function () { var t = document.getElementById("noticeInput").value.trim(); if (t) save("notice", t, "PUT", function () { document.getElementById("noticeForm").classList.add("hidden"); }); };
document.getElementById("btnAddMember").onclick = function () { var name = document.getElementById("inName").value.trim(); if (!name) return alert("Enter member name."); var key = name.toLowerCase().replace(/[^a-z0-9]/g, "_"), m = getM(), pm = Object.assign({}, (state.members[key] && state.members[key].paidMonths) || {}); if (document.getElementById("inPaidCheck").checked) pm[m] = true; else delete pm[m]; save("members/" + key, { name: name, phone: document.getElementById("inPhone").value.trim() || "", paidMonths: pm, loan: parseFloat(document.getElementById("inLoan").value) || 0, paid: parseFloat(document.getElementById("inPaid").value) || 0, fine: parseFloat(document.getElementById("inFine").value) || 0, date: document.getElementById("inDate").value.trim() || "Not set" }, "PUT", function () { ["inName", "inPhone", "inLoan", "inPaid", "inFine", "inDate"].forEach(function (id) { document.getElementById(id).value = ""; }); document.getElementById("inPaidCheck").checked = false; }); };
document.getElementById("btnAddExp").onclick = function () { var item = document.getElementById("inExpItem").value.trim(), amt = parseFloat(document.getElementById("inExpAmt").value) || 0; if (item && amt > 0) save("expenses", { date: document.getElementById("inExpDate").value.trim() || new Date().toLocaleDateString(), item: item, amt: amt }, "POST", function () { document.getElementById("inExpItem").value = ""; document.getElementById("inExpAmt").value = ""; document.getElementById("inExpDate").value = ""; }); };
document.getElementById("btnAddRule").onclick = function () { var r = document.getElementById("inRule").value.trim(); if (r) save("rules", r, "POST", function () { document.getElementById("inRule").value = ""; }); };
document.getElementById("inSearch").oninput = function () { if (window.render) render(); };
