var HOST = "imani-self-help-group-default-rtdb";
var DB_URL = "https://" + HOST + ".firebaseio.com";
var ROOT = "imani_v2";
var currentPin = "1133";
var adminMode = false;

var state = {
  groupSavings: 0,
  notice: "Welcome to IMANI GROUP! Tap any borrower below to view dates.",
  members: {},
  expenses: {},
  rules: {}
};

function buildUrl(path) {
  return DB_URL + "/" + ROOT + (path ? "/" + path : "") + ".json";
}

function setAdmin(active) {
  adminMode = active;
  document.getElementById("loginCard").classList.toggle("hidden", active);
  document.getElementById("treasurerBox").classList.toggle("hidden", !active);
  document.getElementById("btnEditNotice").classList.toggle("hidden", !active);
  document.getElementById("statusTag").textContent = active ? "🔓 Treasurer" : "Members View";
  if (active) document.getElementById("inGroupSav").value = state.groupSavings || "";
  else document.getElementById("noticeForm").classList.add("hidden");
  render();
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

function fetchLedger() {
  fetch(buildUrl(""))
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && !d.error) {
        if (d.pin) currentPin = String(d.pin);
        state.groupSavings = parseFloat(d.groupSavings) || 0;
        state.notice = d.notice || state.notice;
        state.members = d.members || {};
        state.expenses = d.expenses || {};
        state.rules = d.rules || {};
        render();
      }
    })
    .catch(function () {
      if (DB_URL.indexOf(".firebaseio.com") !== -1) {
        DB_URL = "https://" + HOST + ".europe-west1.firebasedatabase.app";
        fetchLedger();
      }
    });
}

function pushLedger(path, body, method, cb) {
  fetch(buildUrl(path), {
    method: method || "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  })
    .then(function (r) { return r.json(); })
    .then(function (res) {
      if (res && res.error) alert("Firebase Error: " + res.error);
      else { fetchLedger(); if (cb) cb(); }
    })
    .catch(function (err) {
      alert("Connection failed (" + DB_URL + "): " + err.message);
    });
}

document.getElementById("btnSaveGroupSav").onclick = function () {
  var amt = parseFloat(document.getElementById("inGroupSav").value) || 0;
  pushLedger("pin", currentPin, "PUT");
  pushLedger("groupSavings", amt, "PUT", function () { alert("Group Savings saved!"); });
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
  if (!name) return alert("Please enter at least the member's name.");
  var key = name.toLowerCase().replace(/[^a-z0-9]/g, "_");
  pushLedger("members/" + key, {
    name: name,
    phone: document.getElementById("inPhone").value.trim() || "",
    loan: parseFloat(document.getElementById("inLoan").value) || 0,
    paid: parseFloat(document.getElementById("inPaid").value) || 0,
    fine: parseFloat(document.getElementById("inFine").value) || 0,
    date: document.getElementById("inDate").value.trim() || "Not set"
  }, "PUT", function () {
    ["inName", "inPhone", "inLoan", "inPaid", "inFine", "inDate"].forEach(function (id) { document.getElementById(id).value = ""; });
  });
};

document.getElementById("btnAddExp").onclick = function () {
  var item = document.getElementById("inExpItem").value.trim();
  var amt = parseFloat(document.getElementById("inExpAmt").value) || 0;
  var date = document.getElementById("inExpDate").value.trim() || new Date().toLocaleDateString();
  if (!item || amt <= 0) return alert("Enter an expense item and amount.");
  pushLedger("expenses", { date: date, item: item, amt: amt }, "POST", function () {
    document.getElementById("inExpItem").value = "";
    document.getElementById("inExpAmt").value = "";
    document.getElementById("inExpDate").value = "";
  });
};

document.getElementById("btnAddRule").onclick = function () {
  var rule = document.getElementById("inRule").value.trim();
  if (!rule) return alert("Write a rule first.");
  pushLedger("rules", rule, "POST", function () { document.getElementById("inRule").value = ""; });
};

document.getElementById("inSearch").oninput = render;

function removeEntry(type, key) {
  if (confirm("Delete this record?")) fetch(buildUrl(type + "/" + key), { method: "DELETE" }).then(fetchLedger);
}

function loadEdit(key) {
  var m = state.members[key];
  if (!m) return;
  document.getElementById("inName").value = m.name || "";
  document.getElementById("inPhone").value = m.phone || "";
  document.getElementById("inLoan").value = m.loan || "";
  document.getElementById("inPaid").value = m.paid || "";
  document.getElementById("inFine").value = m.fine || "";
  document.getElementById("inDate").value = (m.date && m.date !== "Not set") ? m.date : "";
  document.getElementById("treasurerBox").scrollIntoView({ behavior: "smooth" });
}

function render() {
  document.getElementById("noticeText").textContent = state.notice;
  var q = document.getElementById("inSearch").value.toLowerCase().trim();
  var mWrap = document.getElementById("listMembers");
  mWrap.innerHTML = "";
  var totLoan = 0, totPaid = 0, totFine = 0, count = 0;

  Object.keys(state.members).forEach(function (k) {
    var m = state.members[k];
    var bal = Math.max(0, (m.loan || 0) - (m.paid || 0));
    totLoan += m.loan || 0; totPaid += m.paid || 0; totFine += m.fine || 0; count++;
    if (m.name.toLowerCase().indexOf(q) === -1 && (!m.phone || m.phone.toLowerCase().indexOf(q) === -1)) return;

    var card = document.createElement("div");
    card.className = "m-item";
    var head = document.createElement("div");
    head.className = "m-header";
    head.innerHTML = '<div><span class="m-title">' + m.name + '</span>' + (m.phone ? '<span class="m-sub">' + m.phone + '</span>' : '') + '</div>';

    if (adminMode) {
      var act = document.createElement("div");
      var bEd = document.createElement("button"); bEd.className = "btn-edit"; bEd.textContent = "Edit";
      bEd.onclick = function (e) { e.stopPropagation(); loadEdit(k); };
      var bRm = document.createElement("button"); bRm.className = "btn-rm"; bRm.textContent = "Del";
      bRm.onclick = function (e) { e.stopPropagation(); removeEntry("members", k); };
      act.appendChild(bEd); act.appendChild(bRm); head.appendChild(act);
    }

    var stats = document.createElement("div");
    stats.className = "m-stats";
    stats.innerHTML = '<div><span>Loan Taken</span><strong>' + (m.loan || 0).toLocaleString() + '</strong></div><div><span>Loan Bal</span><strong class="c-loan">' + bal.toLocaleString() + '</strong></div><div><span>Fines</span><strong class="c-fine">' + (m.fine || 0).toLocaleString() + '</strong></div>';

    var more = document.createElement("div");
    more.className = "m-more hidden";
    more.innerHTML = '<span>Amount Paid: <strong>KES ' + (m.paid || 0).toLocaleString() + '</strong></span><span>Due Date: <strong>' + (m.date || "Not set") + '</strong></span>';

    card.appendChild(head); card.appendChild(stats); card.appendChild(more);
    card.onclick = function () { more.classList.toggle("hidden"); };
    mWrap.appendChild(card);
  });

  if (!mWrap.innerHTML) mWrap.innerHTML = '<p class="empty">No borrowers added yet.</p>';
  document.getElementById("countMembers").textContent = count;

  var eWrap = document.getElementById("listExpenses");
  eWrap.innerHTML = "";
  var totExp = 0;
  Object.keys(state.expenses).forEach(function (k) {
    var ex = state.expenses[k]; totExp += ex.amt || 0;
    var line = document.createElement("div"); line.className = "exp-line";
    line.innerHTML = '<span>' + (ex.date || "-") + '</span><span>' + ex.item + '</span>';
    var right = document.createElement("span"); right.style.textAlign = "right"; right.textContent = (ex.amt || 0).toLocaleString() + " ";
    if (adminMode) {
      var del = document.createElement("button"); del.className = "btn-rm"; del.textContent = "X";
      del.onclick = function () { removeEntry("expenses", k); };
      right.appendChild(del);
    }
    line.appendChild(right); eWrap.appendChild(line);
  });
  if (!eWrap.innerHTML) eWrap.innerHTML = '<p class="empty">No expenses recorded yet.</p>';

  var rWrap = document.getElementById("listRules");
  rWrap.innerHTML = "";
  Object.keys(state.rules).forEach(function (k) {
    var li = document.createElement("li"); li.textContent = state.rules[k] + " ";
    if (adminMode) {
      var del = document.createElement("button"); del.className = "btn-rm"; del.textContent = "X";
      del.onclick = function () { removeEntry("rules", k); };
      li.appendChild(del);
    }
    rWrap.appendChild(li);
  });
  if (!rWrap.innerHTML) rWrap.innerHTML = '<li class="empty">No rules added yet.</li>';

  document.getElementById("groupSavingsDisplay").textContent = "KES " + (state.groupSavings || 0).toLocaleString();
  document.getElementById("sumLoans").textContent = Math.max(0, totLoan - totPaid).toLocaleString();
  document.getElementById("sumPaid").textContent = totPaid.toLocaleString();
  document.getElementById("sumFines").textContent = totFine.toLocaleString();
  document.getElementById("sumExpenses").textContent = totExp.toLocaleString();
}

fetchLedger();
