var DB_URL = "https://YOUR_https://firebaseio.com";
var PIN = "1133";
var NODE = "imani_v2/" + PIN;

var adminMode = false;
var state = {
  notice: "Welcome to IMANI GROUP! Tap any member below to view dates.",
  members: {},
  expenses: {},
  rules: {}
};

function setAdmin(active) {
  adminMode = active;
  document.getElementById("loginCard").classList.toggle("hidden", active);
  document.getElementById("treasurerBox").classList.toggle("hidden", !active);
  document.getElementById("btnEditNotice").classList.toggle("hidden", !active);
  document.getElementById("statusTag").textContent = active ? "🔓 Treasurer" : "Members View";
  if (!active) document.getElementById("noticeForm").classList.add("hidden");
  render();
}

document.getElementById("btnUnlock").onclick = function () {
  var code = document.getElementById("pinBox").value.trim();
  if (code === PIN) {
    document.getElementById("pinBox").value = "";
    setAdmin(true);
  } else {
    alert("Incorrect PIN. Enter 1133.");
  }
};

document.getElementById("btnLock").onclick = function () {
  setAdmin(false);
};

function buildUrl(path) {
  return DB_URL.replace(/\/$/, "") + "/" + NODE + (path ? "/" + path : "") + ".json";
}

function fetchLedger() {
  if (DB_URL.indexOf("YOUR_PROJECT") !== -1) return;
  fetch(buildUrl(""))
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (data && !data.error) {
        state.notice = data.notice || state.notice;
        state.members = data.members || {};
        state.expenses = data.expenses || {};
        state.rules = data.rules || {};
        render();
      }
    });
}

function pushLedger(path, body, method, cb) {
  if (DB_URL.indexOf("YOUR_PROJECT") !== -1) {
    alert("Paste your real Firebase DB_URL on line 1 of app.js first!");
    return;
  }
  fetch(buildUrl(path), {
    method: method || "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  })
    .then(function (r) { return r.json(); })
    .then(function (res) {
      if (res && res.error) alert("Firebase Error: " + res.error);
      else {
        fetchLedger();
        if (cb) cb();
      }
    });
}

document.getElementById("btnEditNotice").onclick = function () {
  var f = document.getElementById("noticeForm");
  f.classList.toggle("hidden");
  document.getElementById("noticeInput").value = state.notice;
};

document.getElementById("btnSaveNotice").onclick = function () {
  var txt = document.getElementById("noticeInput").value.trim();
  if (txt) {
    pushLedger("notice", txt, "PUT", function () {
      document.getElementById("noticeForm").classList.add("hidden");
    });
  }
};

document.getElementById("btnAddMember").onclick = function () {
  var name = document.getElementById("inName").value.trim();
  if (!name) return alert("Enter member name.");
  var key = name.toLowerCase().replace(/[^a-z0-9]/g, "_");
  pushLedger("members/" + key, {
    name: name,
    phone: document.getElementById("inPhone").value.trim(),
    sav: parseFloat(document.getElementById("inSav").value) || 0,
    fine: parseFloat(document.getElementById("inFine").value) || 0,
    loan: parseFloat(document.getElementById("inLoan").value) || 0,
    paid: parseFloat(document.getElementById("inPaid").value) || 0,
    date: document.getElementById("inDate").value || "Not set"
  }, "PUT", function () {
    ["inName", "inPhone", "inSav", "inFine", "inLoan", "inPaid", "inDate"].forEach(function (id) {
      document.getElementById(id).value = "";
    });
  });
};

document.getElementById("btnAddExp").onclick = function () {
  var item = document.getElementById("inExpItem").value.trim();
  var amt = parseFloat(document.getElementById("inExpAmt").value) || 0;
  var date = document.getElementById("inExpDate").value || new Date().toLocaleDateString();
  if (!item || amt <= 0) return alert("Enter valid item and amount.");
  pushLedger("expenses", { date: date, item: item, amt: amt }, "POST", function () {
    document.getElementById("inExpItem").value = "";
    document.getElementById("inExpAmt").value = "";
  });
};

document.getElementById("btnAddRule").onclick = function () {
  var rule = document.getElementById("inRule").value.trim();
  if (!rule) return alert("Write a rule first.");
  pushLedger("rules", rule, "POST", function () {
    document.getElementById("inRule").value = "";
  });
};

document.getElementById("inSearch").oninput = render;

function removeEntry(type, key) {
  if (confirm("Delete this record?")) {
    fetch(buildUrl(type + "/" + key), { method: "DELETE" }).then(fetchLedger);
  }
}

function loadEdit(key) {
  var m = state.members[key];
  if (!m) return;
  document.getElementById("inName").value = m.name || "";
  document.getElementById("inPhone").value = m.phone || "";
  document.getElementById("inSav").value = m.sav || "";
  document.getElementById("inFine").value = m.fine || "";
  document.getElementById("inLoan").value = m.loan || "";
  document.getElementById("inPaid").value = m.paid || "";
  document.getElementById("inDate").value = m.date !== "Not set" ? m.date : "";
  document.getElementById("treasurerBox").scrollIntoView({ behavior: "smooth" });
}

function render() {
  document.getElementById("noticeText").textContent = state.notice;
  var q = document.getElementById("inSearch").value.toLowerCase().trim();
  var mWrap = document.getElementById("listMembers");
  mWrap.innerHTML = "";

  var totSav = 0, totLoan = 0, totPaid = 0, totFine = 0, count = 0;

  Object.keys(state.members).forEach(function (k) {
    var m = state.members[k];
    var bal = Math.max(0, (m.loan || 0) - (m.paid || 0));
    totSav += m.sav || 0;
    totLoan += m.loan || 0;
    totPaid += m.paid || 0;
    totFine += m.fine || 0;
    count++;

    if (m.name.toLowerCase().indexOf(q) === -1 && (!m.phone || m.phone.toLowerCase().indexOf(q) === -1)) return;

    var card = document.createElement("div");
    card.className = "m-item";

    var head = document.createElement("div");
    head.className = "m-header";
    head.innerHTML = '<div><span class="m-title">' + m.name + '</span><span class="m-sub">' + (m.phone || "No phone") + '</span></div>';

    if (adminMode) {
      var actions = document.createElement("div");
      var bEd = document.createElement("button");
      bEd.className = "btn-ed";
      bEd.textContent = "Edit";
      bEd.onclick = function (e) { e.stopPropagation(); loadEdit(k); };

      var bRm = document.createElement("button");
      bRm.className = "btn-rm";
      bRm.textContent = "Del";
      bRm.onclick = function (e) { e.stopPropagation(); removeEntry("members", k); };

      actions.appendChild(bEd);
      actions.appendChild(bRm);
      head.appendChild(actions);
    }

    var stats = document.createElement("div");
    stats.className = "m-stats";
    stats.innerHTML =
      '<div><span>Savings</span><strong class="c-sav">KES ' + (m.sav || 0).toLocaleString() + '</strong></div>' +
      '<div><span>Loan Bal</span><strong class="c-loan">KES ' + bal.toLocaleString() + '</strong></div>' +
      '<div><span>Fines</span><strong class="c-fine">KES ' + (m.fine || 0).toLocaleString() + '</strong></div>';

    var more = document.createElement("div");
    more.className = "m-more hidden";
    more.innerHTML =
      '<span>Loan: <strong>' + (m.loan || 0).toLocaleString() + '</strong></span>' +
      '<span>Paid: <strong>' + (m.paid || 0).toLocaleString() + '</strong></span>' +
      '<span>Due: <strong>' + (m.date || "Not set") + '</strong></span>';

    card.appendChild(head);
    card.appendChild(stats);
    card.appendChild(more);
    card.onclick = function () { more.classList.toggle("hidden"); };
    mWrap.appendChild(card);
  });

  if (!mWrap.innerHTML) mWrap.innerHTML = '<p class="empty">No members added yet.</p>';
  document.getElementById("countMembers").textContent = count;

  var eWrap = document.getElementById("listExpenses");
  eWrap.innerHTML = "";
  var totExp = 0;
  var eKeys = Object.keys(state.expenses);
  if (!eKeys.length) {
    eWrap.innerHTML = '<p class="empty">No expenses recorded yet.</p>';
  } else {
    eKeys.forEach(function (k) {
      var ex = state.expenses[k];
      totExp += ex.amt || 0;
      var line = document.createElement("div");
      line.className = "exp-line";
      line.innerHTML = '<span>' + ex.date + '</span><span>' + ex.item + '</span>';

      var right = document.createElement("span");
      right.className = "txt-right";
      right.textContent = (ex.amt || 0).toLocaleString() + " ";

      if (adminMode) {
        var del = document.createElement("button");
        del.className = "btn-rm";
        del.textContent = "X";
        del.onclick = function () { removeEntry("expenses", k); };
        right.appendChild(del);
      }
      line.appendChild(right);
      eWrap.appendChild(line);
    });
  }

  var rWrap = document.getElementById("listRules");
  rWrap.innerHTML = "";
  var rKeys = Object.keys(state.rules);
  if (!rKeys.length) {
    rWrap.innerHTML = '<li class="empty">No rules added yet.</li>';
  } else {
    rKeys.forEach(function (k) {
      var li = document.createElement("li");
      li.textContent = state.rules[k] + " ";
      if (adminMode) {
        var del = document.createElement("button");
        del.className = "btn-rm";
        del.textContent = "X";
        del.onclick = function () { removeEntry("rules", k); };
        li.appendChild(del);
      }
      rWrap.appendChild(li);
    });
  }

  var net = totSav + totFine - totExp;
  document.getElementById("netMoney").textContent = "KES " + net.toLocaleString();
  document.getElementById("sumSavings").textContent = totSav.toLocaleString();
  document.getElementById("sumLoans").textContent = Math.max(0, totLoan - totPaid).toLocaleString();
  document.getElementById("sumFines").textContent = totFine.toLocaleString();
