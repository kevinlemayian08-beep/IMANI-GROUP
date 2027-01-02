var DB_URL = "https://imani-self-help-group-default-rtdb." + "firebaseio" + ".com/imani_v2";
var currentPin = "1133";
var adminMode = localStorage.getItem("imani_is_treasurer") === "yes";
var monthInput = document.getElementById("activeMonth"), now = new Date();
monthInput.value = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
var state = { groupMoney: 0, monthlyTotals: {}, notice: "Welcome to IMANI GROUP!", members: {}, expenses: {}, rules: {} };

function url(p) { return DB_URL + (p ? "/" + p : "") + ".json"; }
function getM() { return monthInput.value || (now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0")); }
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

function setAdmin(on) {
  adminMode = on;
  if (on) localStorage.setItem("imani_is_treasurer", "yes"); else localStorage.removeItem("imani_is_treasurer");
  document.getElementById("treasurerBox").classList.toggle("hidden", !on);
  document.getElementById("btnEditNotice").classList.toggle("hidden", !on);
  document.getElementById("statusTag").textContent = on ? "🔓 Unlocked" : "🔐 Treasurer";
  if (on) { document.getElementById("inGroupMoney").value = state.groupMoney || ""; document.getElementById("inMonthMoney").value = state.monthlyTotals[getM()] || ""; }
  else document.getElementById("noticeForm").classList.add("hidden");
  render();
}

document.getElementById("statusTag").onclick = function () { if (!adminMode) { var c = prompt("Enter Treasurer PIN:"); if (c && c.trim() === currentPin) setAdmin(true); } };
document.getElementById("btnLock").onclick = function () { setAdmin(false); };
document.getElementById("btnToggleCal").onclick = function () { document.getElementById("calendarModal").classList.toggle("hidden"); renderCal(); };
document.getElementById("btnCloseCal").onclick = function () { document.getElementById("calendarModal").classList.add("hidden"); };
monthInput.onchange = function () { if (adminMode) setAdmin(true); else { render(); renderCal(); } };

function load() {
  fetch(url("")).then(function (r) { return r.json(); }).then(function (d) {
    if (d && !d.error) {
      if (d.pin) currentPin = String(d.pin);
      state.groupMoney = parseFloat(d.groupMoney) || 0; state.monthlyTotals = d.monthlyTotals || {};
      state.notice = d.notice || state.notice; state.members = d.members || {}; state.expenses = d.expenses || {}; state.rules = d.rules || {};
      render(); renderCal();
    }
  });
}

function save(p, body, method, cb) {
  fetch(url(p), { method: method || "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .then(function (r) { return r.json(); }).then(function (res) { if (res && res.error) alert("Firebase Error: " + res.error); else { load(); if (cb) cb(); } })
    .catch(function (e) { alert("Error: " + e.message); });
}

document.getElementById("btnSaveMoney").onclick = function () { save("groupMoney", parseFloat(document.getElementById("inGroupMoney").value) || 0, "PUT"); save("monthlyTotals/" + getM(), parseFloat(document.getElementById("inMonthMoney").value) || 0, "PUT", function () { alert("Saved!"); }); };
document.getElementById("btnEditNotice").onclick = function () { document.getElementById("noticeForm").classList.toggle("hidden"); document.getElementById("noticeInput").value = state.notice; };
document.getElementById("btnSaveNotice").onclick = function () { var t = document.getElementById("noticeInput").value.trim(); if (t) save("notice", t, "PUT", function () { document.getElementById("noticeForm").classList.add("hidden"); }); };
document.getElementById("btnAddMember").onclick = function () {
  var name = document.getElementById("inName").value.trim(); if (!name) return alert("Enter member name.");
  var key = name.toLowerCase().replace(/[^a-z0-9]/g, "_"), m = getM(), pm = Object.assign({}, (state.members[key] && state.members[key].paidMonths) || {});
  if (document.getElementById("inPaidCheck").checked) pm[m] = true; else delete pm[m];
  save("members/" + key, { name: name, phone: document.getElementById("inPhone").value.trim() || "", paidMonths: pm, loan: parseFloat(document.getElementById("inLoan").value) || 0, paid: parseFloat(document.getElementById("inPaid").value) || 0, fine: parseFloat(document.getElementById("inFine").value) || 0, date: document.getElementById("inDate").value.trim() || "Not set" }, "PUT", function () { ["inName", "inPhone", "inLoan", "inPaid", "inFine", "inDate"].forEach(function (id) { document.getElementById(id).value = ""; }); document.getElementById("inPaidCheck").checked = false; });
};
document.getElementById("btnAddExp").onclick = function () { var item = document.getElementById("inExpItem").value.trim(), amt = parseFloat(document.getElementById("inExpAmt").value) || 0; if (item && amt > 0) save("expenses", { date: document.getElementById("inExpDate").value.trim() || new Date().toLocaleDateString(), item: item, amt: amt }, "POST", function () { document.getElementById("inExpItem").value = ""; document.getElementById("inExpAmt").value = ""; document.getElementById("inExpDate").value = ""; }); };
document.getElementById("btnAddRule").onclick = function () { var r = document.getElementById("inRule").value.trim(); if (r) save("rules", r, "POST", function () { document.getElementById("inRule").value = ""; }); };
document.getElementById("inSearch").oninput = render;

function renderCal() {
  var yr = getM().split("-")[0], tb = document.getElementById("calBody"), keys = Object.keys(state.members);
  document.getElementById("calYear").textContent = yr; tb.innerHTML = "";
  if (!keys.length) { var tr0 = el("tr"), td0 = el("td", "", "No members yet."); td0.colSpan = 13; tr0.appendChild(td0); tb.appendChild(tr0); return; }
  keys.forEach(function (k) {
    var m = state.members[k], tr = el("tr"); tr.appendChild(el("td", "", m.name));
    for (var i = 1; i <= 12; i++) tr.appendChild(el("td", "", m.paidMonths && m.paidMonths[yr + "-" + String(i).padStart(2, "0")] ? "✅" : ""));
    tb.appendChild(tr);
  });
}

function render() {
  var mKey = getM(), q = document.getElementById("inSearch").value.toLowerCase().trim(), tLoan = 0, tPaid = 0, tFine = 0, cnt = 0;
  document.getElementById("noticeText").textContent = state.notice; document.getElementById("monthLabel").textContent = "MONTH (" + mKey + ")";
  var mWrap = document.getElementById("listMembers"); mWrap.innerHTML = "";
  Object.keys(state.members).forEach(function (k) {
    var m = state.members[k], bal = Math.max(0, (m.loan || 0) - (m.paid || 0)); tLoan += m.loan || 0; tPaid += m.paid || 0; tFine += m.fine || 0; cnt++;
    if (m.name.toLowerCase().indexOf(q) === -1 && (!m.phone || m.phone.toLowerCase().indexOf(q) === -1)) return;
    var card = el("div", "m-item"), head = el("div", "m-header"), info = el("div");
    info.appendChild(el("span", "m-title", m.name)); if (m.phone) info.appendChild(el("span", "m-sub", m.phone)); head.appendChild(info);
    if (adminMode) {
      var act = el("div"), bEd = el("button", "btn-edit", "Edit"), bRm = el("button", "btn-rm", "Del");
      bEd.onclick = function (e) { e.stopPropagation(); document.getElementById("inName").value = m.name || ""; document.getElementById("inPhone").value = m.phone || ""; document.getElementById("inPaidCheck").checked = !!(m.paidMonths && m.paidMonths[mKey]); document.getElementById("inLoan").value = m.loan || ""; document.getElementById("inPaid").value = m.paid || ""; document.getElementById("inFine").value = m.fine || ""; document.getElementById("inDate").value = (m.date && m.date !== "Not set") ? m.date : ""; document.getElementById("treasurerBox").scrollIntoView({ behavior: "smooth" }); };
      bRm.onclick = function (e) { e.stopPropagation(); if (confirm("Delete?")) fetch(url("members/" + k), { method: "DELETE" }).then(load); };
      act.appendChild(bEd); act.appendChild(bRm); head.appendChild(act);
    }
    var st = el("div", "m-stats");
    var b1 = el("div"); b1.appendChild(el("span", "", "Savings")); b1.appendChild(el("strong", "paid-badge", m.paidMonths && m.paidMonths[mKey] ? "Paid ✅" : ""));
    var b2 = el("div"); b2.appendChild(el("span", "", "Loan Bal")); b2.appendChild(el("strong", "c-loan", "KES " + bal.toLocaleString()));
    var b3 = el("div"); b3.appendChild(el("span", "", "Fines")); b3.appendChild(el("strong", "c-fine", "KES " + (m.fine || 0).toLocaleString()));
    st.appendChild(b1); st.appendChild(b2); st.appendChild(b3);
    var more = el("div", "m-more hidden");
    more.appendChild(el("span", "", "Loan: " + (m.loan || 0).toLocaleString())); more.appendChild(el("span", "", "Paid: " + (m.paid || 0).toLocaleString())); more.appendChild(el("span", "", "Due: " + (m.date || "Not set")));
    card.appendChild(head); card.appendChild(st); card.appendChild(more);
    card.onclick = function () { more.classList.toggle("hidden"); }; mWrap.appendChild(card);
  });
  if (!mWrap.children.length) mWrap.appendChild(el("p", "empty", "No members added yet."));
  document.getElementById("countMembers").textContent = cnt;

  var eWrap = document.getElementById("listExpenses"); eWrap.innerHTML = ""; var tExp = 0;
  Object.keys(state.expenses).forEach(function (k) {
    var ex = state.expenses[k]; tExp += ex.amt || 0; var row = el("div", "exp-line");
    row.appendChild(el("span", "", ex.date || "-")); row.appendChild(el("span", "", ex.item));
    var rt = el("span", "", (ex.amt || 0).toLocaleString() + " "); rt.style.textAlign = "right";
    if (adminMode) { var dx = el("button", "btn-rm", "X"); dx.onclick = function () { if (confirm("Delete?")) fetch(url("expenses/" + k), { method: "DELETE" }).then(load); }; rt.appendChild(dx); }
    row.appendChild(rt); eWrap.appendChild(row);
  });
  if (!eWrap.children.length) eWrap.appendChild(el("p", "empty", "No expenses recorded yet."));

  var rWrap = document.getElementById("listRules"); rWrap.innerHTML = "";
