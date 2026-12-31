var DB_URL = ["https://", "imani-self-help-group-default-rtdb", ".firebaseio.com"].join("");
var pin = sessionStorage.getItem("imani_pin") || "";
var activeIndex = null;
var cached = localStorage.getItem("imani_cache");
var state = cached ? JSON.parse(cached) : { members: new Array(), expenses: new Array(), announcement: "Welcome to IMANI GROUP Loan Tracker!", rules: "1. Repay loans on time.\n2. Late repayments attract a fine.", updatedAt: "" };
function applyLockUI() {
  document.getElementById("loginBox").classList.toggle("hidden", !!pin);
  document.getElementById("lockBtn").classList.toggle("hidden", !pin);
  document.getElementById("adminBar").classList.toggle("hidden", !pin);
}
function autoCheckPin() {
  if (document.getElementById("pinField").value.trim() === "1133") manualUnlock();
}
function manualUnlock() {
  var val = document.getElementById("pinField").value.trim();
  if (!val) return alert("Enter PIN first.");
  var btn = document.getElementById("unlockBtn");
  btn.textContent = "...";
  fetch(DB_URL + "/ledger_" + val + "/updatedAt.json", {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(state.updatedAt || "Verified")
  }).then(function(r) {
    btn.textContent = "Unlock";
    if (r.ok) { pin = val; sessionStorage.setItem("imani_pin", pin); document.getElementById("pinField").value = ""; applyLockUI(); render(); }
    else { alert("Wrong PIN!"); document.getElementById("pinField").value = ""; }
  }).catch(function() { btn.textContent = "Unlock"; alert("Network error."); });
}
function lockNow() { pin = ""; sessionStorage.removeItem("imani_pin"); applyLockUI(); render(); }
function getLoanTotals(m) {
  var h = m.loanHistory || new Array(), taken = 0, paid = 0;
  for (var i = 0; i < h.length; i++) {
    if (!h[i]) continue;
    var a = Number(h[i].amount) || 0;
    if (h[i].type === "taken") taken += a; else if (h[i].type === "paid") paid += a;
  }
  var rem = Number(m.loans) || 0;
  if (taken === 0 && rem > 0) taken = rem;
  return { taken: taken, paid: paid, rem: rem };
}
function render() {
  var mBody = document.getElementById("membersBody"), eBody = document.getElementById("expBody");
  var q = (document.getElementById("searchInput").value || "").toLowerCase().trim();
  mBody.innerHTML = ""; eBody.innerHTML = "";
  var issTot = 0, paidTot = 0, lTot = 0, fTot = 0, eTot = 0, count = 0;
  for (var i = 0; i < state.members.length; i++) {
    var m = state.members[i];
    if (!m) continue;
    count++;
    var fine = Number(m.fines) || 0, lt = getLoanTotals(m);
    issTot += lt.taken; paidTot += lt.paid; lTot += lt.rem; fTot += fine;
    if (q && m.name.toLowerCase().indexOf(q) === -1 && (!m.phone || m.phone.indexOf(q) === -1)) continue;
    var ph = m.phone ? '<span class="phone-sub">' + m.phone + '</span>' : '';
    var lc = lt.rem > 0 ? 'num loan-text' : 'num', fc = fine > 0 ? 'num red' : 'num', ac = pin ? 'admin-col' : 'admin-col hidden';
    var mini = (lt.taken > 0 || lt.rem > 0) ? '<span class="loan-mini">Taken: ' + lt.taken.toLocaleString() + ' | Paid: ' + lt.paid.toLocaleString() + '</span>' : '';
    mBody.innerHTML += '<tr><td class="member-link" onclick="viewLoanDetails(' + i + ')"><b>' + m.name + '</b>' + ph + '</td><td class="' + lc + '" onclick="viewLoanDetails(' + i + ')">Bal: ' + lt.rem.toLocaleString() + mini + '</td><td class="' + fc + '">' + fine.toLocaleString() + '</td><td class="' + ac + '" style="text-align:center;"><button type="button" class="plus" onclick="openEdit(' + i + ')">+</button></td></tr>';
  }
  if (!count) mBody.innerHTML = "<tr><td colspan='4'>No members added yet.</td></tr>";
  else if (!mBody.innerHTML) mBody.innerHTML = "<tr><td colspan='4'>No matching member found.</td></tr>";
  for (var j = 0; j < state.expenses.length; j++) {
    var exp = state.expenses[j];
    if (!exp) continue;
    eTot += Number(exp.amount) || 0;
    eBody.innerHTML += '<tr><td>' + exp.date + '</td><td>' + exp.desc + '</td><td class="num red">' + Number(exp.amount).toLocaleString() + '</td></tr>';
  }
  if (!state.expenses.length) eBody.innerHTML = "<tr><td colspan='3'>No expenses recorded yet.</td></tr>";
  document.getElementById("memberCount").textContent = count;
  document.getElementById("totLoans").textContent = "KES " + lTot.toLocaleString();
  document.getElementById("totIssued").textContent = issTot.toLocaleString();
  document.getElementById("totPaid").textContent = paidTot.toLocaleString();
  document.getElementById("totFines").textContent = fTot.toLocaleString();
  document.getElementById("totExp").textContent = eTot.toLocaleString();
  document.getElementById("announcementText").textContent = state.announcement || "No announcements posted.";
  document.getElementById("rulesText").textContent = state.rules || "No rules added yet.";
  document.getElementById("lastUpdated").textContent = (pin ? "Treasurer Mode Active" : "Read-Only View") + (state.updatedAt ? " • Updated: " + state.updatedAt : "");
}
function viewLoanDetails(idx) {
  var m = state.members[idx];
  if (!m) return;
  document.getElementById("loanDetailTitle").textContent = m.name + " — Loan Record";
  var lt = getLoanTotals(m);
  document.getElementById("ldTotalTaken").textContent = "KES " + lt.taken.toLocaleString();
  document.getElementById("ldTotalPaid").textContent = "KES " + lt.paid.toLocaleString();
  document.getElementById("ldRemaining").textContent = "KES " + lt.rem.toLocaleString();
  var h = m.loanHistory || new Array(), listEl = document.getElementById("loanHistoryList");
  listEl.innerHTML = "";
  if (!h.length) {
    listEl.innerHTML = lt.rem > 0 ? '<div class="hist-item taken"><div class="hist-top"><span>Loan Taken</span><span>KES ' + lt.rem.toLocaleString() + '</span></div></div>' : '<p style="font-size:12px; color:#64748b; text-align:center; padding:12px;">No loans recorded.</p>';
  } else {
    for (var i = h.length - 1; i >= 0; i--) {
      var item = h[i];
      if (!item) continue;
      var isT = item.type === "taken";
      listEl.innerHTML += '<div class="' + (isT ? 'hist-item taken' : 'hist-item paid') + '"><div class="hist-top"><span>' + (isT ? 'Loan Taken' : 'Amount Paid') + ' • ' + item.date + '</span><span class="' + (isT ? 'loan-text' : 'green-text') + '">KES ' + Number(item.amount).toLocaleString() + '</span></div></div>';
    }
  }
  openModal("loanDetailModal");
}
function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModals() { var m = document.querySelectorAll(".modal"); for (var i = 0; i < m.length; i++) m[i].classList.add("hidden"); }
function openEdit(idx) { activeIndex = idx; document.getElementById("editTitle").textContent = "Update " + state.members[idx].name; document.getElementById("editType").value = "loans-add"; document.getElementById("editAmount").value = ""; toggleAmt(); openModal("editModal"); }
function toggleAmt() { var isR = document.getElementById("editType").value === "remove-member"; document.getElementById("editAmount").classList.toggle("hidden", isR); var b = document.getElementById("editSaveBtn"); b.textContent = isR ? "Remove" : "Save"; b.className = isR ? "btn-red" : "btn-green"; }
function openInfo() { document.getElementById("editAnnouncement").value = state.announcement; document.getElementById("editRules").value = state.rules; openModal("infoModal"); }
function saveToFirebase() {
  closeModals();
  var now = new Date().toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  state.updatedAt = now;
  localStorage.setItem("imani_cache", JSON.stringify(state));
  render();
  fetch(DB_URL + "/ledger_" + pin + ".json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(state) })
    .then(function(r) { if (!r.ok) alert("Save blocked by Firebase (Code " + r.status + ")."); })
    .catch(function() { alert("Saved locally; will sync when online."); });
}
function saveEdit() {
  var act = document.getElementById("editType").value;
  if (act === "remove-member") { if (confirm("Remove " + state.members[activeIndex].name + "?")) { state.members.splice(activeIndex, 1); saveToFirebase(); } return; }
  var dash = act.indexOf("-"), field = act.slice(0, dash), dir = act.slice(dash + 1), amt = Number(document.getElementById("editAmount").value);
  if (!amt || amt <= 0) return alert("Enter a valid amount.");
  var member = state.members[activeIndex], cur = Number(member[field]) || 0;
  member[field] = dir === "subtract" ? Math.max(0, cur - amt) : cur + amt;
  if (field === "loans") {
    if (!member.loanHistory) member.loanHistory = new Array();
    member.loanHistory.push({ type: dir === "add" ? "taken" : "paid", amount: amt, date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) });
  }
  saveToFirebase();
}
function addMember() {
  var name = document.getElementById("newName").value.trim(), phone = document.getElementById("newPhone").value.trim(), loan = Number(document.getElementById("newLoan").value) || 0;
  if (!name) return alert("Enter member name.");
  var hist = new Array();
  if (loan > 0) hist.push({ type: "taken", amount: loan, date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) });
  state.members.push({ name: name, phone: phone, loans: loan, fines: 0, loanHistory: hist });
  document.getElementById("newName").value = ""; document.getElementById("newPhone").value = ""; document.getElementById("newLoan").value = "0";
  saveToFirebase();
}
function addExpense() {
  var desc = document.getElementById("expDesc").value.trim(), amt = Number(document.getElementById("expAmount").value);
  if (!desc || !amt || amt <= 0) return alert("Enter description and valid amount.");
  state.expenses.push({ desc: desc, amount: amt, date: new Date().toLocaleDateString("en-GB") });
  document.getElementById("expDesc").value = ""; document.getElementById("expAmount").value = "";
  saveToFirebase();
}
