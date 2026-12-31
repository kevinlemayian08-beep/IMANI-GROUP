var DB_URL = ["https://", "imani-self-help-group-default-rtdb", ".firebaseio.com"].join("");
var pin = sessionStorage.getItem("imani_pin") || "";
var activeIndex = null;
var cached = localStorage.getItem("imani_cache");
var state = cached ? JSON.parse(cached) : {
  members: new Array(),
  expenses: new Array(),
  announcement: "Welcome to IMANI GROUP!",
  rules: "1. Pay contributions on time.\n2. Late payments attract a fine.",
  updatedAt: ""
};

function applyLockUI() {
  var btn = document.getElementById("lockBtn");
  var bar = document.getElementById("adminBar");
  if (pin) {
    btn.textContent = "🔓 Lock";
    btn.classList.add("unlocked");
    bar.classList.remove("hidden");
  } else {
    btn.textContent = "🔒 Treasurer";
    btn.classList.remove("unlocked");
    bar.classList.add("hidden");
  }
}

function getLoanTotals(m) {
  var history = m.loanHistory || new Array();
  var taken = 0, paid = 0;
  for (var i = 0; i < history.length; i++) {
    if (!history[i]) continue;
    var amt = Number(history[i].amount) || 0;
    if (history[i].type === "taken") taken += amt;
    else if (history[i].type === "paid") paid += amt;
  }
  var rem = Number(m.loans) || 0;
  if (taken === 0 && rem > 0) taken = rem;
  return { taken: taken, paid: paid, rem: rem };
}

function render() {
  var mBody = document.getElementById("membersBody");
  var eBody = document.getElementById("expBody");
  var searchEl = document.getElementById("searchInput");
  var query = searchEl ? searchEl.value.toLowerCase().trim() : "";
  mBody.innerHTML = "";
  eBody.innerHTML = "";
  var sTot = 0, lTot = 0, fTot = 0, eTot = 0, count = 0;

  for (var idx = 0; idx < state.members.length; idx++) {
    var m = state.members[idx];
    if (!m) continue;
    count++;
    var sav = Number(m.savings) || 0;
    var fine = Number(m.fines) || 0;
    var lt = getLoanTotals(m);
    sTot += sav;
    lTot += lt.rem;
    fTot += fine;

    var matchName = m.name.toLowerCase().indexOf(query) !== -1;
    var matchPhone = m.phone && m.phone.indexOf(query) !== -1;
    if (query && !matchName && !matchPhone) continue;

    var ph = m.phone ? '<span class="phone-sub">' + m.phone + '</span>' : '';
    var lc = lt.rem > 0 ? 'num loan-text' : 'num';
    var fc = fine > 0 ? 'num red' : 'num';
    var ac = pin ? 'admin-col' : 'admin-col hidden';
    var loanDetails = (lt.taken > 0 || lt.rem > 0)
      ? '<span class="loan-mini">Taken: ' + lt.taken.toLocaleString() + ' | Paid: ' + lt.paid.toLocaleString() + '</span>'
      : '';

    mBody.innerHTML += '<tr>' +
      '<td class="member-link" onclick="viewLoanDetails(' + idx + ')"><b>' + m.name + '</b>' + ph + '</td>' +
      '<td class="num">' + sav.toLocaleString() + '</td>' +
      '<td class="' + lc + '" onclick="viewLoanDetails(' + idx + ')">Bal: ' + lt.rem.toLocaleString() + loanDetails + '</td>' +
      '<td class="' + fc + '">' + fine.toLocaleString() + '</td>' +
      '<td class="' + ac + '" style="text-align:center;"><button type="button" class="plus" onclick="openEdit(' + idx + ')">+</button></td>' +
      '</tr>';
  }

  if (!count) mBody.innerHTML = "<tr><td colspan='5'>No members added yet.</td></tr>";
  else if (!mBody.innerHTML) mBody.innerHTML = "<tr><td colspan='5'>No matching member found.</td></tr>";

  for (var j = 0; j < state.expenses.length; j++) {
    var exp = state.expenses[j];
    if (!exp) continue;
    eTot += Number(exp.amount) || 0;
    eBody.innerHTML += '<tr><td>' + exp.date + '</td><td>' + exp.desc + '</td><td class="num red">' + Number(exp.amount).toLocaleString() + '</td></tr>';
  }
  if (!state.expenses.length) eBody.innerHTML = "<tr><td colspan='3'>No expenses recorded yet.</td></tr>";

  document.getElementById("memberCount").textContent = count;
  document.getElementById("totSavings").textContent = sTot.toLocaleString();
  document.getElementById("totLoans").textContent = lTot.toLocaleString();
  document.getElementById("totFines").textContent = fTot.toLocaleString();
  document.getElementById("totExp").textContent = eTot.toLocaleString();
  document.getElementById("netTotal").textContent = "KES " + ((sTot + fTot) - eTot - lTot).toLocaleString();
  document.getElementById("announcementText").textContent = state.announcement || "No announcements posted.";
  document.getElementById("rulesText").textContent = state.rules || "No group rules set.";
  document.getElementById("lastUpdated").textContent = (pin ? "Treasurer Mode Active" : "Read-Only Member View") + (state.updatedAt ? " • Updated: " + state.updatedAt : "");
}

function viewLoanDetails(idx) {
  var m = state.members[idx];
  if (!m) return;
  document.getElementById("loanDetailTitle").textContent = m.name + " — Loan Record";
  var lt = getLoanTotals(m);
  document.getElementById("ldTotalTaken").textContent = "KES " + lt.taken.toLocaleString();
  document.getElementById("ldTotalPaid").textContent = "KES " + lt.paid.toLocaleString();
  document.getElementById("ldRemaining").textContent = "KES " + lt.rem.toLocaleString();

  var history = m.loanHistory || new Array();
  var listEl = document.getElementById("loanHistoryList");
  listEl.innerHTML = "";

  if (!history.length) {
    if (lt.rem > 0) {
      listEl.innerHTML = '<div class="hist-item taken"><div class="hist-top"><span>Loan Taken</span><span>KES ' + lt.rem.toLocaleString() + '</span></div></div>';
    } else {
      listEl.innerHTML = '<p style="font-size:12px; color:#6b7280; text-align:center; padding:12px;">No loans recorded for this member.</p>';
    }
  } else {
    for (var i = history.length - 1; i >= 0; i--) {
      var item = history[i];
      if (!item) continue;
      var isTaken = item.type === "taken";
      var label = isTaken ? "Loan Taken" : "Amount Paid";
      var cls = isTaken ? "hist-item taken" : "hist-item paid";
      var amtColor = isTaken ? "loan-text" : "green-text";
      listEl.innerHTML += '<div class="' + cls + '"><div class="hist-top"><span>' + label + ' • ' + item.date + '</span><span class="' + amtColor + '">KES ' + Number(item.amount).toLocaleString() + '</span></div></div>';
    }
  }
  openModal("loanDetailModal");
}

function openLockModal() {
  if (pin) {
    pin = "";
    sessionStorage.removeItem("imani_pin");
    applyLockUI();
    render();
    return;
  }
  document.getElementById("pinInput").value = "";
  openModal("loginModal");
  setTimeout(function() { document.getElementById("pinInput").focus(); }, 100);
}

function verifyPin() {
  var input = document.getElementById("pinInput").value.trim();
  if (!input) return;
  var submitBtn = document.getElementById("loginSubmitBtn");
  submitBtn.textContent = "Unlocking...";

  var timer = setTimeout(function() {
    submitBtn.textContent = "Unlock";
    alert("Slow network. Please tap Unlock again.");
  }, 4500);

  fetch(DB_URL + "/ledger_" + input + "/updatedAt.json", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state.updatedAt || "Verified")
  }).then(function(r) {
    clearTimeout(timer);
    submitBtn.textContent = "Unlock";
    if (r.ok) {
      pin = input;
      sessionStorage.setItem("imani_pin", pin);
      closeModals();
      applyLockUI();
      render();
      fetchLatest();
    } else {
      alert("Wrong PIN! Access Denied.");
      document.getElementById("pinInput").value = "";
    }
  }).catch(function(err) {
    clearTimeout(timer);
    submitBtn.textContent = "Unlock";
    alert("Network error: " + err.message);
  });
}

function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModals() {
  var modals = document.querySelectorAll(".modal");
  for (var i = 0; i < modals.length; i++) modals[i].classList.add("hidden");
}

function openEdit(idx) {
  activeIndex = idx;
  document.getElementById("editTitle").textContent = "Update " + state.members[idx].name;
  document.getElementById("editType").value = "savings-add";
  document.getElementById("editAmount").value = "";
  toggleAmt();
  openModal("editModal");
}

function toggleAmt() {
  var isRem = document.getElementById("editType").value === "remove-member";
  document.getElementById("editAmount").classList.toggle("hidden", isRem);
  var b = document.getElementById("editSaveBtn");
  b.textContent = isRem ? "Remove" : "Save";
  b.className = isRem ? "btn-danger" : "btn-primary";
}

function openInfo() {
  document.getElementById("editAnnouncement").value = state.announcement;
  document.getElementById("editRules").value = state.rules;
  openModal("infoModal");
}

function saveToFirebase() {
  closeModals();
  var now = new Date().toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  state.updatedAt = now;
  localStorage.setItem("imani_cache", JSON.stringify(state));
  render();

  fetch(DB_URL + "/ledger_" + pin + ".json", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state)
  }).then(function(r) {
    if (!r.ok) alert("Save blocked by Firebase (Code " + r.status + "). Check Firebase Rules.");
  }).catch(function(err) { alert("Network error: " + err.message); });
}

function saveEdit() {
  var act = document.getElementById("editType").value;
  if (act === "remove-member") {
    if (confirm("Remove " + state.members[activeIndex].name + "?")) {
      state.members.splice(activeIndex, 1);
      saveToFirebase();
    }
    return;
  }
  var dash = act.indexOf("-");
  var field = act.slice(0, dash);
  var dir = act.slice(dash + 1);
  var amt = Number(document.getElementById("editAmount").value);
  if (!amt || amt <= 0) return alert("Enter a valid amount.");

  var member = state.members[activeIndex];
  var cur = Number(member[field]) || 0;
  member[field] = dir === "subtract" ? Math.max(0, cur - amt) : cur + amt;

  if (field === "loans") {
    if (!member.loanHistory) member.loanHistory = new Array();
    var today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
