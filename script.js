var HOST = "imani-self-help-group-default-rtdb";
var DB_URL = "https://" + HOST + ".firebaseio.com";
var ROOT = "imani_v2";
var currentPin = "1133";
var adminMode = false;

var monthInput = document.getElementById("activeMonth");
var now = new Date();
monthInput.value = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");

var state = { groupMoney: 0, monthlyTotals: {}, notice: "Welcome to IMANI GROUP!", members: {}, expenses: {}, rules: {} };

function buildUrl(p) { return DB_URL + "/" + ROOT + (p ? "/" + p : "") + ".json"; }
function getMonth() { return monthInput.value || (now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0")); }

function setAdmin(active) {
  adminMode = active;
  document.getElementById("loginCard").classList.toggle("hidden", active);
  document.getElementById("treasurerBox").classList.toggle("hidden", !active);
  document.getElementById("btnEditNotice").classList.toggle("hidden", !active);
  document.getElementById("statusTag").textContent = active ? "🔓 Treasurer" : "Members View";
  if (active) syncInputs();
  else document.getElementById("noticeForm").classList.add("hidden");
  render();
}

function syncInputs() {
  var m = getMonth();
  document.getElementById("inGroupMoney").value = state.groupMoney || "";
  document.getElementById("inMonthMoney").value = state.monthlyTotals[m] || "";
}

document.getElementById("btnUnlock").onclick = function () {
  if (document.getElementById("pinBox").value.trim() === currentPin) {
    document.getElementById("pinBox").value = "";
    setAdmin(true);
  } else {
    alert("Incorrect PIN.");
  }
};

document.getElementById("btnLock").onclick = function () { setAdmin(false); };
document.getElementById("btnToggleCal").onclick = function () { document.getElementById("calendarModal").classList.toggle("hidden"); renderCal(); };
document.getElementById("btnCloseCal").onclick = function () { document.getElementById("calendarModal").classList.add("hidden"); };
monthInput.onchange = function () { if (adminMode) syncInputs(); render(); renderCal(); };

function fetchLedger() {
  fetch(buildUrl("")).then(function (r) { return r.json(); }).then(function (d) {
    if (d && !d.error) {
      if (d.pin) currentPin = String(d.pin);
      state.groupMoney = parseFloat(d.groupMoney) || 0;
      state.monthlyTotals = d.monthlyTotals || {};
      state.notice = d.notice || state.notice;
      state.members = d.members || {};
      state.expenses = d.expenses || {};
      state.rules = d.rules || {};
      render();
      renderCal();
    }
  });
}

function pushLedger(p, body, method, cb) {
  fetch(buildUrl(p), { method: method || "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .then(function (r) { return r.json(); })
    .then(function (res) {
      if (res && res.error) alert("Firebase Error: " + res.error);
      else { fetchLedger(); if (cb) cb(); }
    })
    .catch(function (err) { alert("Network Error: " + err.message); });
}

document.getElementById("btnSaveMoney").onclick = function () {
  var m = getMonth();
  pushLedger("groupMoney", parseFloat(document.getElementById("inGroupMoney").value) || 0, "PUT");
  pushLedger("monthlyTotals/" + m, parseFloat(document.getElementById("inMonthMoney").value) || 0, "PUT", function () { alert("Saved!"); });
};

document.getElementById("btnEditNotice").onclick = function () {
  document.getElementById("noticeForm").classList.toggle("hidden");
  document.getElementById("noticeInput").value = state.notice;
};

document.getElementById("btnSaveNotice").onclick = function () {
  var t = document.getElementById("noticeInput").value.trim();
  if (t) pushLedger("notice", t, "PUT", function () { document.getElementById("noticeForm").classList.add("hidden"); });
};

document.getElementById("btnAddMember").onclick = function () {
  var name = document.getElementById("inName").value.trim();
  if (!name) return alert("Enter member name.");
  var key = name.toLowerCase().replace(/[^a-z0-9]/g, "_");
  var m = getMonth();
  var old = state.members[key] || {};
  var paidMonths = old.paidMonths ? Object.assign({}, old.paidMonths) : {};
  if (document.getElementById("inPaidCheck").checked) paidMonths[m] = true;
  else delete paidMonths[m];

  pushLedger("members/" + key, {
    name: name,
    phone: document.getElementById("inPhone").value.trim() || "",
    paidMonths: paidMonths,
    loan: parseFloat(document.getElementById("inLoan").value) || 0,
    paid: parseFloat(document.getElementById("inPaid").value) || 0,
    fine: parseFloat(document.getElementById("inFine").value) || 0,
    date: document.getElementById("inDate").value.trim() || "Not set"
  }, "PUT", function () {
    ["inName", "inPhone", "inLoan", "inPaid", "inFine", "inDate"].forEach(function (id) { document.getElementById(id).value = ""; });
    document.getElementById("inPaidCheck").checked = false;
  });
};

document.getElementById("btnAddExp").onclick = function () {
  var item = document.getElementById("inExpItem").value.trim();
  var amt = parseFloat(document.getElementById("inExpAmt").value) || 0;
  var date = document.getElementById("inExpDate").value.trim() || new Date().toLocaleDateString();
  if (!item || amt <= 0) return alert("Enter item and amount.");
  pushLedger("expenses", { date: date, item: item, amt: amt }, "POST", function () {
    document.getElementById("inExpItem").value = ""; document.getElementById("inExpAmt").value = ""; document.getElementById("inExpDate").value = "";
  });
};

document.getElementById("btnAddRule").onclick = function () {
  var rule = document.getElementById("inRule").value.trim();
  if (!rule) return alert("Write a rule first.");
  pushLedger("rules", rule, "POST", function () { document.getElementById("inRule").value = ""; });
};

document.getElementById("inSearch").oninput = render;
function removeEntry(type, key) { if (confirm("Delete this record?")) fetch(buildUrl(type + "/" + key), { method: "DELETE" }).then(fetchLedger); }

function loadEdit(key) {
  var m = state.members[key]; if (!m) return;
  document.getElementById("inName").value = m.name || "";
  document.getElementById("inPhone").value = m.phone || "";
  document.getElementById("inPaidCheck").checked = !!(m.paidMonths && m.paidMonths[getMonth()]);
  document.getElementById("inLoan").value = m.loan || "";
  document.getElementById("inPaid").value = m.paid || "";
  document.getElementById("inFine").value = m.fine || "";
  document.getElementById("inDate").value = (m.date && m.date !== "Not set") ? m.date : "";
  document.getElementById("treasurerBox").scrollIntoView({ behavior: "smooth" });
}

function renderCal() {
  var yr = getMonth().split("-")[0];
  document.getElementById("calYear").textContent = yr;
  var tb = document.getElementById("calBody"); tb.innerHTML = "";
  var keys = Object.keys(state.members);
  if (!keys.length) { tb.innerHTML = '<tr><td colspan="13">No members yet.</td></tr>'; return; }
  keys.forEach(function (k) {
    var m = state.members[k], tr = document.createElement("tr"), cells = "<td>" + m.name + "</td>";
    for (var i = 1; i <= 12; i++) {
      var ym = yr + "-" + String(i).padStart(2, "0");
      cells += "<td>" + (m.paidMonths && m.paidMonths[ym] ? "✅" : "") + "</td>";
    }
    tr.innerHTML = cells; tb.appendChild(tr);
  });
}

function render() {
  var mKey = getMonth();
  document.getElementById("noticeText").textContent = state.notice;
  document.getElementById("monthLabel").textContent = "MONTH (" + mKey + ")";
  var q = document.getElementById("inSearch").value.toLowerCase().trim();
  var mWrap = document.getElementById("listMembers"); mWrap.innerHTML = "";
  var totLoan = 0, totPaid = 0, totFine = 0, count = 0;

  Object.keys(state.members).forEach(function (k) {
    var m = state.members[k], bal = Math.max(0, (m.loan || 0) - (m.paid || 0));
    totLoan += m.loan || 0; totPaid += m.paid || 0; totFine += m.fine || 0; count++;
    if (m.name.toLowerCase().indexOf(q) === -1 && (!m.phone || m.phone.toLowerCase().indexOf(q) === -1)) return;

    var paid = m.paidMonths && m.paidMonths[mKey];
    var card = document.createElement("div"); card.className = "m-item";
    var head = document.createElement("div"); head.className = "m-header";
    head.innerHTML = '<div><span class="m-title">' + m.name + '</span>' + (m.phone ? '<span class="m-sub">' + m.phone + '</span>' : '') + '</div>';

    if (adminMode) {
      var act = document.createElement("div");
      var bEd = document.createElement("button"); bEd.className = "btn-edit"; bEd.textContent = "Edit"; bEd.onclick = function (e) { e.stopPropagation(); loadEdit(k); };
      var bRm = document.createElement("button"); bRm.className = "btn-rm"; bRm.textContent = "Del"; bRm.onclick = function (e) { e.stopPropagation(); removeEntry("members", k); };
      act.appendChild(bEd); act.appendChild(bRm); head.appendChild(act);
    }

    var stats = document.createElement("div"); stats.className = "m-stats";
    stats.innerHTML = '<div><span>Savings</span><strong class="paid-badge">' + (paid ? "Paid ✅" : "") + '</strong></div><div><span>Loan Bal</span><strong class="c-loan">KES ' + bal.toLocaleString() + '</strong></div><div><span>Fines</span><strong class="c-fine">KES ' + (m.fine || 0).toLocaleString() + '</strong></div>';

    var more = document.createElement("div"); more.className = "m-more hidden";
    more.innerHTML = '<span>Loan: <strong>' + (m.loan || 0).toLocaleString() + '</strong></span><span>Paid: <strong>' + (m.paid || 0).toLocaleString() + '</strong></span><span>Due: <strong>' + (m.date || "Not set") + '</strong></span>';

    card.appendChild(head); card.appendChild(stats); card.appendChild(more);
    card.onclick = function () { more.classList.toggle("hidden"); };
    mWrap.appendChild(card);
  });

  if (!mWrap.innerHTML) mWrap.innerHTML = '<p class="empty">No members added yet.</p>';
  document.getElementById("countMembers").textContent = count;

