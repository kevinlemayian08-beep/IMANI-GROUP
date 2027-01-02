var DB_URL = "https://imani-self-help-group-default-rtdb." + "firebaseio" + ".com/imani_v2";
var currentPin = "1133", adminMode = window.location.search.indexOf("admin=1133") !== -1;
var monthInput = document.getElementById("activeMonth"), now = new Date();
monthInput.value = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
var state = { groupMoney: 0, monthlyTotals: {}, notice: "Welcome to IMANI GROUP!", members: {}, expenses: {}, rules: {} };

function url(p) { return DB_URL + (p ? "/" + p : "") + ".json"; }
function getM() { return monthInput.value || (now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0")); }

function setAdmin(on) {
  adminMode = on;
  document.getElementById("loginCard").classList.toggle("hidden", on);
  document.getElementById("treasurerBox").classList.toggle("hidden", !on);
  document.getElementById("btnEditNotice").classList.toggle("hidden", !on);
  document.getElementById("statusTag").textContent = on ? "Treasurer" : "Members View";
  if (on) { document.getElementById("inGroupMoney").value = state.groupMoney || ""; document.getElementById("inMonthMoney").value = state.monthlyTotals[getM()] || ""; }
  else document.getElementById("noticeForm").classList.add("hidden");
  render();
}

document.getElementById("btnUnlock").onclick = function () { if (document.getElementById("pinBox").value.trim() === currentPin) { document.getElementById("pinBox").value = ""; setAdmin(true); } else alert("Incorrect PIN."); };
document.getElementById("statusTag").onclick = function () { if (!adminMode) { var c = prompt("Enter PIN:"); if (c && c.trim() === currentPin) setAdmin(true); } };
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
  save("members/" + key, { name: name, phone: document.getElementById("inPhone").value.trim() || "", paidMonths: pm, loan: parseFloat(document.getElementById("inLoan").value) || 0, paid: parseFloat(document.getElementById("inPaid").value) || 0, fine: parseFloat(document.getElementById("inFine").value) || 0, date: document.getElementById("inDate").value.trim() || "Not set" }, "PUT", function () {
    ["inName", "inPhone", "inLoan", "inPaid", "inFine", "inDate"].forEach(function (id) { document.getElementById(id).value = ""; }); document.getElementById("inPaidCheck").checked = false;
  });
};
document.getElementById("btnAddExp").onclick = function () { var item = document.getElementById("inExpItem").value.trim(), amt = parseFloat(document.getElementById("inExpAmt").value) || 0; if (item && amt > 0) save("expenses", { date: document.getElementById("inExpDate").value.trim() || new Date().toLocaleDateString(), item: item, amt: amt }, "POST", function () { document.getElementById("inExpItem").value = ""; document.getElementById("inExpAmt").value = ""; document.getElementById("inExpDate").value = ""; }); };
document.getElementById("btnAddRule").onclick = function () { var r = document.getElementById("inRule").value.trim(); if (r) save("rules", r, "POST", function () { document.getElementById("inRule").value = ""; }); };
document.getElementById("inSearch").oninput = render;
function delRec(t, k) { if (confirm("Delete?")) fetch(url(t + "/" + k), { method: "DELETE" }).then(load); }
function editMem(k) { var m = state.members[k]; if (!m) return; document.getElementById("inName").value = m.name || ""; document.getElementById("inPhone").value = m.phone || ""; document.getElementById("inPaidCheck").checked = !!(m.paidMonths && m.paidMonths[getM()]); document.getElementById("inLoan").value = m.loan || ""; document.getElementById("inPaid").value = m.paid || ""; document.getElementById("inFine").value = m.fine || ""; document.getElementById("inDate").value = (m.date && m.date !== "Not set") ? m.date : ""; document.getElementById("treasurerBox").scrollIntoView({ behavior: "smooth" }); }

function renderCal() {
  var yr = getM().split("-")[0], tb = document.getElementById("calBody"), keys = Object.keys(state.members); document.getElementById("calYear").textContent = yr;
  tb.innerHTML = keys.length ? keys.map(function (k) { var m = state.members[k], td = "<td>" + m.name + "</td>"; for (var i = 1; i <= 12; i++) td += "<td>" + (m.paidMonths && m.paidMonths[yr + "-" + String(i).padStart(2, "0")] ? "✅" : "") + "</td>"; return "<tr>" + td + "</tr>"; }).join("") : '<tr><td colspan="13">No members yet.</td></tr>';
}

function render() {
  var mKey = getM(), q = document.getElementById("inSearch").value.toLowerCase().trim(), tLoan = 0, tPaid = 0, tFine = 0, cnt = 0;
  document.getElementById("noticeText").textContent = state.notice; document.getElementById("monthLabel").textContent = "MONTH (" + mKey + ")";
  document.getElementById("listMembers").innerHTML = Object.keys(state.members).map(function (k) {
    var m = state.members[k], bal = Math.max(0, (m.loan || 0) - (m.paid || 0)); tLoan += m.loan || 0; tPaid += m.paid || 0; tFine += m.fine || 0; cnt++;
    if (m.name.toLowerCase().indexOf(q) === -1 && (!m.phone || m.phone.toLowerCase().indexOf(q) === -1)) return "";
    var btns = adminMode ? '<div><button class="btn-edit" onclick="event.stopPropagation();editMem(\'' + k + '\')">Edit</button><button class="btn-rm" onclick="event.stopPropagation();delRec(\'members\',\'' + k + '\')">Del</button></div>' : '';
    return '<div class="m-item" onclick="if(event.target.tagName!==\'BUTTON\')this.lastChild.classList.toggle(\'hidden\')"><div class="m-header"><div><span class="m-title">' + m.name + '</span>' + (m.phone ? '<span class="m-sub">' + m.phone + '</span>' : '') + '</div>' + btns + '</div><div class="m-stats"><div><span>Savings</span><strong class="paid-badge">' + (m.paidMonths && m.paidMonths[mKey] ? "Paid ✅" : "") + '</strong></div><div><span>Loan Bal</span><strong class="c-loan">KES ' + bal.toLocaleString() + '</strong></div><div><span>Fines</span><strong class="c-fine">KES ' + (m.fine || 0).toLocaleString() + '</strong></div></div><div class="m-more hidden"><span>Loan: <strong>' + (m.loan || 0).toLocaleString() + '</strong></span><span>Paid: <strong>' + (m.paid || 0).toLocaleString() + '</strong></span><span>Due: <strong>' + (m.date || "Not set") + '</strong></span></div></div>';
  }).join("") || '<p class="empty">No members added yet.</p>';
  document.getElementById("countMembers").textContent = cnt;

  var tExp = 0;
  document.getElementById("listExpenses").innerHTML = Object.keys(state.expenses).map(function (k) { var ex = state.expenses[k]; tExp += ex.amt || 0; return '<div class="exp-line"><span>' + (ex.date || "-") + '</span><span>' + ex.item + '</span><span style="text-align:right">' + (ex.amt || 0).toLocaleString() + (adminMode ? ' <button class="btn-rm" onclick="delRec(\'expenses\',\'' + k + '\')">X</button>' : '') + '</span></div>'; }).join("") || '<p class="empty">No expenses recorded yet.</p>';
  document.getElementById("listRules").innerHTML = Object.keys(state.rules).map(function (k) { return '<li>' + state.rules[k] + (adminMode ? ' <button class="btn-rm" onclick="delRec(\'rules\',\'' + k + '\')">X</button>' : '') + '</li>'; }).join("") || '<li class="empty">No rules added yet.</li>';

  document.getElementById("totalGroupMoney").textContent = "KES " + (state.groupMoney || 0).toLocaleString();
  document.getElementById("monthMoneyDisplay").textContent = "KES " + (parseFloat(state.monthlyTotals[mKey]) || 0).toLocaleString();
  document.getElementById("sumLoans").textContent = Math.max(0, tLoan - tPaid).toLocaleString();
  document.getElementById("sumPaid").textContent = tPaid.toLocaleString();
  document.getElementById("sumFines").textContent = tFine.toLocaleString();
