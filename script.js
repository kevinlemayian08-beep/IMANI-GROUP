var FIREBASE_URL = "https://YOUR_https://firebaseio.com";
var PIN_CODE = "1133";
var DB_PATH = "imani_group/" + PIN_CODE;

var unlocked = false;
var store = {
  announcement: "Welcome to IMANI GROUP Savings & Loan Tracker!",
  members: {},
  expenses: {},
  rules: {}
};

function unlockAdmin() {
  unlocked = true;
  document.getElementById("pinField").value = "";
  document.getElementById("loginBar").classList.add("hidden");
  document.getElementById("adminPanel").classList.remove("hidden");
  document.getElementById("editAnnBtn").classList.remove("hidden");
  document.getElementById("footText").textContent = "🔓 Treasurer Mode Active • IMANI GROUP";
  drawScreen();
}

document.getElementById("unlockBtn").onclick = function () {
  var val = document.getElementById("pinField").value.trim();
  if (val === PIN_CODE) {
    unlockAdmin();
  } else {
    alert("Wrong PIN. Please enter 1133.");
  }
};

document.getElementById("lockBtn").onclick = function () {
  unlocked = false;
  document.getElementById("loginBar").classList.remove("hidden");
  document.getElementById("adminPanel").classList.add("hidden");
  document.getElementById("editAnnBtn").classList.add("hidden");
  document.getElementById("annEditBox").classList.add("hidden");
  document.getElementById("footText").textContent = "Read-Only View • IMANI GROUP";
  drawScreen();
};

function apiUrl(sub) {
  return FIREBASE_URL.replace(/\/$/, "") + "/" + DB_PATH + (sub ? "/" + sub : "") + ".json";
}

function syncLoad() {
  if (FIREBASE_URL.indexOf("YOUR_PROJECT") !== -1) return;
  fetch(apiUrl(""))
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && !d.error) {
        store = {
          announcement: d.announcement || "Welcome to IMANI GROUP Savings & Loan Tracker!",
          members: d.members || {},
          expenses: d.expenses || {},
          rules: d.rules || {}
        };
        drawScreen();
      }
    });
}

function syncSave(sub, data, method, done) {
  if (FIREBASE_URL.indexOf("YOUR_PROJECT") !== -1) {
    return alert("Please paste your real FIREBASE_URL on line 1 of script.js first!");
  }
  fetch(apiUrl(sub), {
    method: method || "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  })
    .then(function (r) { return r.json(); })
    .then(function (res) {
      if (res && res.error) {
        alert("Firebase Error: " + res.error);
      } else {
        syncLoad();
        if (done) done();
      }
    })
    .catch(function (err) { alert("Network error: " + err.message); });
}

document.getElementById("editAnnBtn").onclick = function () {
  var b = document.getElementById("annEditBox");
  b.classList.toggle("hidden");
  document.getElementById("annInput").value = store.announcement;
};

document.getElementById("saveAnnBtn").onclick = function () {
  var txt = document.getElementById("annInput").value.trim();
  if (txt) {
    syncSave("announcement", txt, "PUT", function () {
      document.getElementById("annEditBox").classList.add("hidden");
    });
  }
};

document.getElementById("saveMemberBtn").onclick = function () {
  var name = document.getElementById("mName").value.trim();
  if (!name) return alert("Enter member name.");
  var key = name.toLowerCase().replace(/[^a-z0-9]/g, "_");
  syncSave("members/" + key, {
    name: name,
    phone: document.getElementById("mPhone").value.trim(),
    sav: parseFloat(document.getElementById("mSav").value) || 0,
    fine: parseFloat(document.getElementById("mFine").value) || 0,
    loan: parseFloat(document.getElementById("mLoan").value) || 0,
    paid: parseFloat(document.getElementById("mPaid").value) || 0,
    date: document.getElementById("mDate").value || "Not set"
  }, "PUT", function () {
    ["mName", "mPhone", "mSav", "mFine", "mLoan", "mPaid", "mDate"].forEach(function (id) {
      document.getElementById(id).value = "";
    });
  });
};

document.getElementById("saveExpenseBtn").onclick = function () {
  var item = document.getElementById("eItem").value.trim();
  var amt = parseFloat(document.getElementById("eAmt").value) || 0;
  var date = document.getElementById("eDate").value || new Date().toLocaleDateString();
  if (!item || amt <= 0) return alert("Enter valid item and amount.");
  syncSave("expenses", { date: date, item: item, amt: amt }, "POST", function () {
    document.getElementById("eItem").value = "";
    document.getElementById("eAmt").value = "";
  });
};

document.getElementById("saveRuleBtn").onclick = function () {
  var txt = document.getElementById("rText").value.trim();
  if (!txt) return alert("Write a rule first.");
  syncSave("rules", txt, "POST", function () {
    document.getElementById("rText").value = "";
  });
};

document.getElementById("searchBox").oninput = drawScreen;

function delItem(type, key) {
  if (confirm("Delete this record?")) {
    fetch(apiUrl(type + "/" + key), { method: "DELETE" }).then(syncLoad);
  }
}

function fillEdit(key) {
  var m = store.members[key];
  if (!m) return;
  document.getElementById("mName").value = m.name || "";
  document.getElementById("mPhone").value = m.phone || "";
  document.getElementById("mSav").value = m.sav || "";
  document.getElementById("mFine").value = m.fine || "";
  document.getElementById("mLoan").value = m.loan || "";
  document.getElementById("mPaid").value = m.paid || "";
  document.getElementById("mDate").value = m.date !== "Not set" ? m.date : "";
  document.getElementById("adminPanel").scrollIntoView({ behavior: "smooth" });
}

function drawScreen() {
  document.getElementById("annText").textContent = store.announcement;
  var q = document.getElementById("searchBox").value.toLowerCase().trim();
  var mList = document.getElementById("memberList");
  mList.innerHTML = "";
  var savT = 0, loanT = 0, paidT = 0, fineT = 0, count = 0;

  Object.keys(store.members).forEach(function (k) {
    var m = store.members[k];
    var bal = Math.max(0, (m.loan || 0) - (m.paid || 0));
    savT += m.sav || 0;
    loanT += m.loan || 0;
    paidT += m.paid || 0;
    fineT += m.fine || 0;
    count++;

    if (m.name.toLowerCase().indexOf(q) === -1 && (!m.phone || m.phone.toLowerCase().indexOf(q) === -1)) return;

    var div = document.createElement("div");
    div.className = "m-card";

    var topRow = document.createElement("div");
    topRow.className = "m-top";
    topRow.innerHTML = '<div><span class="m-name">' + m.name + '</span><span class="m-phone">' + (m.phone || "No phone") + '</span></div>';

    if (unlocked) {
      var btnWrap = document.createElement("div");
      var editBtn = document.createElement("button");
      editBtn.className = "btn-edit";
      editBtn.textContent = "Edit";
      editBtn.onclick = function (e) { e.stopPropagation(); fillEdit(k); };

      var delBtn = document.createElement("button");
      delBtn.className = "btn-del";
      delBtn.textContent = "Del";
      delBtn.onclick = function (e) { e.stopPropagation(); delItem("members", k); };

      btnWrap.appendChild(editBtn);
      btnWrap.appendChild(delBtn);
      topRow.appendChild(btnWrap);
    }

    var nums = document.createElement("div");
    nums.className = "m-nums";
    nums.innerHTML =
      '<div><span>Savings</span><strong class="green">KES ' + (m.sav || 0).toLocaleString() + '</strong></div>' +
      '<div><span>Loan Bal</span><strong class="red">KES ' + bal.toLocaleString() + '</strong></div>' +
      '<div><span>Fines</span><strong class="amber">KES ' + (m.fine || 0).toLocaleString() + '</strong></div>';

    var extra = document.createElement("div");
    extra.className = "m-extra hidden";
    extra.innerHTML =
      '<span>Loan: <strong>' + (m.loan || 0).toLocaleString() + '</strong></span>' +
      '<span>Paid: <strong>' + (m.paid || 0).toLocaleString() + '</strong></span>' +
      '<span>Due: <strong>' + (m.date || "Not set") + '</strong></span>';

    div.appendChild(topRow);
    div.appendChild(nums);
    div.appendChild(extra);
    div.onclick = function () { extra.classList.toggle("hidden"); };
    mList.appendChild(div);
  });

  if (!mList.innerHTML) mList.innerHTML = '<p class="empty">No members added yet.</p>';
  document.getElementById("mCount").textContent = count;

  var eList = document.getElementById("expenseList");
  eList.innerHTML = "";
  var expT = 0;
  var eKeys = Object.keys(store.expenses);
  if (!eKeys.length) {
    eList.innerHTML = '<p class="empty">No expenses recorded yet.</p>';
  } else {
    eKeys.forEach(function (k) {
      var ex = store.expenses[k];
      expT += ex.amt || 0;
      var row = document.createElement("div");
      row.className = "exp-row";
      row.innerHTML = '<span>' + ex.date + '</span><span>' + ex.item + '</span>';

      var amtSpan = document.createElement("span");
      amtSpan.style.textAlign = "right";
      amtSpan.textContent = (ex.amt || 0).toLocaleString() + " ";

      if (unlocked) {
        var delB = document.createElement("button");
        delB.className = "btn-del";
        delB.textContent = "X";
        delB.onclick = function () { delItem("expenses", k); };
        amtSpan.appendChild(delB);
      }

      row.appendChild(amtSpan);
      eList.appendChild(row);
    });
  }

  var rList = document.getElementById("ruleList");
  rList.innerHTML = "";
  var rKeys = Object.keys(store.rules);
  if (!rKeys.length) {
    rList.innerHTML = '<li class="empty">No rules added yet.</li>';
  } else {
    rKeys.forEach(function (k) {
      var li = document.createElement("li");
      li.textContent = store.rules[k] + " ";
      if (unlocked) {
        var delR = document.createElement("button");
        delR.className = "btn-del";
        delR.textContent = "X";
        delR.onclick = function () { delItem("rules", k); };
        li.appendChild(delR);
      }
      rList.appendChild(li);
    });
  }

