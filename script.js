// PASTE YOUR REAL FIREBASE DATABASE URL ON LINE 2
var DATABASE_URL = "https://YOUR_https://firebaseio.com";
var TREASURER_PIN = "1133";
var ROOT_PATH = "imani_ledger/" + TREASURER_PIN;

var isTreasurer = false;
var currentData = {
  announcement: "Welcome to IMANI GROUP Savings & Loan Tracker!",
  members: {},
  expenses: {},
  rules: {}
};

function activateTreasurer() {
  isTreasurer = true;
  document.getElementById("pinBox").classList.add("hidden");
  document.getElementById("openPinBtn").classList.add("hidden");
  document.getElementById("treasurerPanel").classList.remove("hidden");
  document.getElementById("editAnnouncementBtn").classList.remove("hidden");
  document.getElementById("footerStatus").textContent = "🔓 Treasurer Mode Active • IMANI GROUP";
  renderAll();
}

function lockTreasurer() {
  isTreasurer = false;
  document.getElementById("treasurerPanel").classList.add("hidden");
  document.getElementById("editAnnouncementBtn").classList.add("hidden");
  document.getElementById("annForm").classList.add("hidden");
  document.getElementById("openPinBtn").classList.remove("hidden");
  document.getElementById("footerStatus").textContent = "Read-Only View • IMANI GROUP";
  renderAll();
}

document.getElementById("openPinBtn").onclick = function () {
  var box = document.getElementById("pinBox");
  box.classList.remove("hidden");
  document.getElementById("pinInput").focus();
};

document.getElementById("cancelPinBtn").onclick = function () {
  document.getElementById("pinBox").classList.add("hidden");
  document.getElementById("pinInput").value = "";
};

document.getElementById("submitPinBtn").onclick = function () {
  var val = document.getElementById("pinInput").value.trim();
  if (val === TREASURER_PIN) {
    document.getElementById("pinInput").value = "";
    activateTreasurer();
  } else {
    alert("Incorrect PIN. Try 1133.");
  }
};

document.getElementById("lockBtn").onclick = lockTreasurer;

if (window.location.search.indexOf("treasurer=" + TREASURER_PIN) !== -1) {
  activateTreasurer();
}

function getDbUrl(subPath) {
  return DATABASE_URL.replace(/\/$/, "") + "/" + ROOT_PATH + (subPath ? "/" + subPath : "") + ".json";
}

function loadFromFirebase() {
  if (DATABASE_URL.indexOf("YOUR_PROJECT") !== -1) return;
  fetch(getDbUrl(""))
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && !d.error) {
        currentData = {
          announcement: d.announcement || "Welcome to IMANI GROUP Savings & Loan Tracker!",
          members: d.members || {},
          expenses: d.expenses || {},
          rules: d.rules || {}
        };
        renderAll();
      }
    });
}

function writeToFirebase(subPath, payload, method, cb) {
  if (DATABASE_URL.indexOf("YOUR_PROJECT") !== -1) {
    return alert("Please paste your real Firebase DATABASE_URL in script.js first!");
  }
  fetch(getDbUrl(subPath), {
    method: method || "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
    .then(function (r) { return r.json(); })
    .then(function (res) {
      if (res && res.error) {
        alert("Firebase Error: " + res.error);
      } else {
        loadFromFirebase();
        if (cb) cb();
      }
    })
    .catch(function (e) { alert("Network error: " + e.message); });
}

document.getElementById("editAnnouncementBtn").onclick = function () {
  var f = document.getElementById("annForm");
  f.classList.toggle("hidden");
  document.getElementById("annInput").value = currentData.announcement;
};

document.getElementById("saveAnnBtn").onclick = function () {
  var t = document.getElementById("annInput").value.trim();
  if (t) {
    writeToFirebase("announcement", t, "PUT", function () {
      document.getElementById("annForm").classList.add("hidden");
    });
  }
};

document.getElementById("saveMemberBtn").onclick = function () {
  var name = document.getElementById("mName").value.trim();
  if (!name) return alert("Enter member name.");
  var key = name.toLowerCase().replace(/[^a-z0-9]/g, "_");
  writeToFirebase("members/" + key, {
    name: name,
    phone: document.getElementById("mPhone").value.trim(),
    savings: parseFloat(document.getElementById("mSavings").value) || 0,
    fines: parseFloat(document.getElementById("mFines").value) || 0,
    loanTaken: parseFloat(document.getElementById("mLoanTaken").value) || 0,
    loanPaid: parseFloat(document.getElementById("mLoanPaid").value) || 0,
    dueDate: document.getElementById("mDueDate").value || "Not set"
  }, "PUT", function () {
    ["mName", "mPhone", "mSavings", "mFines", "mLoanTaken", "mLoanPaid", "mDueDate"].forEach(function (id) {
      document.getElementById(id).value = "";
    });
  });
};

document.getElementById("saveExpenseBtn").onclick = function () {
  var item = document.getElementById("expItem").value.trim();
  var amount = parseFloat(document.getElementById("expAmount").value) || 0;
  var date = document.getElementById("expDate").value || new Date().toLocaleDateString();
  if (!item || amount <= 0) return alert("Enter valid item and amount.");
  writeToFirebase("expenses", { date: date, item: item, amount: amount }, "POST", function () {
    document.getElementById("expItem").value = "";
    document.getElementById("expAmount").value = "";
  });
};

document.getElementById("saveRuleBtn").onclick = function () {
  var rule = document.getElementById("ruleInput").value.trim();
  if (!rule) return alert("Write a rule first.");
  writeToFirebase("rules", rule, "POST", function () {
    document.getElementById("ruleInput").value = "";
  });
};

document.getElementById("searchInput").oninput = renderAll;

window.deleteRecord = function (type, key) {
  if (confirm("Delete this record?")) {
    fetch(getDbUrl(type + "/" + key), { method: "DELETE" }).then(loadFromFirebase);
  }
};

window.editMember = function (key) {
  var m = currentData.members[key];
  if (!m) return;
  document.getElementById("mName").value = m.name || "";
  document.getElementById("mPhone").value = m.phone || "";
  document.getElementById("mSavings").value = m.savings || "";
  document.getElementById("mFines").value = m.fines || "";
  document.getElementById("mLoanTaken").value = m.loanTaken || "";
  document.getElementById("mLoanPaid").value = m.loanPaid || "";
  document.getElementById("mDueDate").value = m.dueDate !== "Not set" ? m.dueDate : "";
  document.getElementById("treasurerPanel").scrollIntoView({ behavior: "smooth" });
};

function renderAll() {
  document.getElementById("announcementText").textContent = currentData.announcement;
  var q = document.getElementById("searchInput").value.toLowerCase().trim();
  var mList = document.getElementById("memberList");
  mList.innerHTML = "";
  var tSav = 0, tTaken = 0, tPaid = 0, tFines = 0, count = 0;

  Object.keys(currentData.members).forEach(function (k) {
    var m = currentData.members[k];
    var bal = Math.max(0, (m.loanTaken || 0) - (m.loanPaid || 0));
    tSav += m.savings || 0;
    tTaken += m.loanTaken || 0;
    tPaid += m.loanPaid || 0;
    tFines += m.fines || 0;
    count++;

    if (m.name.toLowerCase().indexOf(q) === -1 && (!m.phone || m.phone.toLowerCase().indexOf(q) === -1)) return;

    var card = document.createElement("div");
    card.className = "member-card";
    var btns = isTreasurer
      ? '<div class="admin-actions"><button class="edit-btn" type="button" onclick="event.stopPropagation(); editMember(\'' + k + '\')">Edit</button><button class="del-btn" type="button" onclick="event.stopPropagation(); deleteRecord(\'members\',\'' + k + '\')">Delete</button></div>'
      : "";

    card.innerHTML =
      '<div class="mc-top"><div><span class="mc-name">' + m.name + '</span><span class="mc-phone">' + (m.phone || "No phone") + '</span></div>' + btns + '</div>' +
      '<div class="mc-metrics">' +
        '<div class="metric-box"><span>Savings</span><strong class="c-green">KES ' + (m.savings || 0).toLocaleString() + '</strong></div>' +
        '<div class="metric-box"><span>Loan Bal</span><strong class="c-red">KES ' + bal.toLocaleString() + '</strong></div>' +
        '<div class="metric-box"><span>Fines</span><strong class="c-amber">KES ' + (m.fines || 0).toLocaleString() + '</strong></div>' +
      '</div>' +
      '<div class="mc-details hidden">' +
        '<span>Loan Taken: <strong>' + (m.loanTaken || 0).toLocaleString() + '</strong></span>' +
        '<span>Paid: <strong>' + (m.loanPaid || 0).toLocaleString() + '</strong></span>' +
        '<span>Due: <strong>' + (m.dueDate || "Not set") + '</strong></span>' +
      '</div>';

    card.onclick = function (e) {
      if (e.target.tagName !== "BUTTON") card.querySelector(".mc-details").classList.toggle("hidden");
    };
    mList.appendChild(card);
  });

  if (!mList.innerHTML) mList.innerHTML = '<p class="empty-msg">No members added yet.</p>';
  document.getElementById("memberCount").textContent = count;

  var eList = document.getElementById("expenseList");
  eList.innerHTML = "";
  var tExp = 0;
  var eKeys = Object.keys(currentData.expenses);
  if (!eKeys.length) {
    eList.innerHTML = '<p class="empty-msg">No expenses recorded yet.</p>';
  } else {
    eKeys.forEach(function (k) {
      var ex = currentData.expenses[k];
      tExp += ex.amount || 0;
      var del = isTreasurer ? ' <button class="del-btn" type="button" onclick="deleteRecord(\'expenses\',\'' + k + '\')">X</button>' : "";
      var row = document.createElement("div");
      row.className = "expense-row";
      row.innerHTML = '<span>' + ex.date + '</span><span>' + ex.item + '</span><span class="right">' + (ex.amount || 0).toLocaleString() + del + '</span>';
      eList.appendChild(row);
    });
  }

  var rList = document.getElementById("rulesList");
  rList.innerHTML = "";
  var rKeys = Object.keys(currentData.rules);
  if (!rKeys.length) {
    rList.innerHTML = '<li class="empty-msg">No rules added yet.</li>';
