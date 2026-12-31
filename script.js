var DB_URL = ["https://", "imani-self-help-group-default-rtdb", ".firebaseio.com"].join("");
var pin = sessionStorage.getItem("imani_pin") || "";
var activeIndex = null;
var state = { members: [], expenses: [], announcement: "Welcome to IMANI GROUP!", rules: "1. Pay contributions on time.\n2. Late payments attract a fine.", updatedAt: "" };
function applyLockUI() {
  var btn = document.getElementById("lockBtn");
  var bar = document.getElementById("adminBar");
  if (pin) { btn.textContent = "🔓 Lock"; btn.classList.add("unlocked"); bar.classList.remove("hidden"); }
  else { btn.textContent = "🔒 Treasurer"; btn.classList.remove("unlocked"); bar.classList.add("hidden"); }
}
function render() {
  var mBody = document.getElementById("membersBody");
  var eBody = document.getElementById("expBody");
  var searchEl = document.getElementById("searchInput");
  var query = searchEl ? searchEl.value.toLowerCase().trim() : "";
  mBody.innerHTML = "";
  eBody.innerHTML = "";
  var sTot = 0, lTot = 0, fTot = 0, eTot = 0, count = 0;
  state.members.forEach(function(m, idx) {
    if (!m) return;
    count++;
    var sav = Number(m.savings) || 0;
    var loan = Number(m.loans) || 0;
    var fine = Number(m.fines) || 0;
    sTot += sav; lTot += loan; fTot += fine;
    var matchName = m.name.toLowerCase().indexOf(query) !== -1;
    var matchPhone = m.phone && m.phone.indexOf(query) !== -1;
    if (query && !matchName && !matchPhone) return;
    var ph = m.phone ? '<span class="phone-sub">' + m.phone + '</span>' : '';
    var lc = loan > 0 ? 'num loan-text' : 'num';
    var fc = fine > 0 ? 'num red' : 'num';
    var ac = pin ? 'admin-col' : 'admin-col hidden';
    mBody.innerHTML += '<tr>' +
      '<td class="member-link" onclick="viewLoanDetails(' + idx + ')"><b>' + m.name + ' ℹ️</b>' + ph + '</td>' +
      '<td class="num">' + sav.toLocaleString() + '</td>' +
      '<td class="' + lc + '" onclick="viewLoanDetails(' + idx + ')">' + loan.toLocaleString() + '</td>' +
      '<td class="' + fc + '">' + fine.toLocaleString() + '</td>' +
      '<td class="' + ac + '" style="text-align:center;"><button class="plus" onclick="openEdit(' + idx + ')">+</button></td>' +
      '</tr>';
  });
  if (!count) { mBody.innerHTML = "<tr><td colspan='5'>No members added yet.</td></tr>"; }
  else if (!mBody.innerHTML) { mBody.innerHTML = "<tr><td colspan='5'>No matching member found.</td></tr>"; }
  state.expenses.forEach(function(exp) {
    if (!exp) return;
    eTot += Number(exp.amount) || 0;
    eBody.innerHTML += '<tr><td>' + exp.date + '</td><td>' + exp.desc + '</td><td class="num red">' + Number(exp.amount).toLocaleString() + '</td></tr>';
  });
  if (!state.expenses.length) { eBody.innerHTML = "<tr><td colspan='3'>No expenses recorded yet.</td></tr>"; }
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
  var history = m.loanHistory || [];
  var totalTaken = 0;
  var totalPaid = 0;
  var listEl = document.getElementById("loanHistoryList");
  listEl.innerHTML = "";
  history.forEach(function(item) {
    if (!item) return;
    var amt = Number(item.amount) || 0;
    if (item.type === "taken") { totalTaken += amt; }
    else if (item.type === "paid") { totalPaid += amt; }
  });
  var remaining = Number(m.loans) || 0;
  if (totalTaken === 0 && remaining > 0) { totalTaken = remaining; }
  document.getElementById("ldTotalTaken").textContent = "KES " + totalTaken.toLocaleString();
  document.getElementById("ldTotalPaid").textContent = "KES " + totalPaid.toLocaleString();
  document.getElementById("ldRemaining").textContent = "KES " + remaining.toLocaleString();
  if (!history.length) {
    if (remaining > 0) {
      listEl.innerHTML = '<div class="hist-item taken"><div class="hist-top"><span>Loan Taken</span><span>KES ' + remaining.toLocaleString() + '</span></div><div class="hist-note">Recorded prior to date log</div></div>';
    } else {
      listEl.innerHTML = '<p style="font-size:12px; color:#64748b; text-align:center; padding:12px;">No loans recorded for this member.</p>';
    }
  } else {
    history.slice().reverse().forEach(function(item) {
      var isTaken = item.type === "taken";
      var label = isTaken ? "Loan Taken" : "Repayment Made";
      var cls = isTaken ? "hist-item taken" : "hist-item paid";
      var amtColor = isTaken ? "loan-text" : "green-text";
      listEl.innerHTML += '<div class="' + cls + '"><div class="hist-top"><span>' + label + ' (' + item.date + ')</span><span class="' + amtColor + '">KES ' + Number(item.amount).toLocaleString() + '</span></div></div>';
    });
  }
  openModal("loanDetailModal");
}
function openLockModal() {
  if (pin) { pin = ""; sessionStorage.removeItem("imani_pin"); applyLockUI(); render(); return; }
  document.getElementById("pinInput").value = "";
  openModal("loginModal");
  setTimeout(function() { document.getElementById("pinInput").focus(); }, 100);
}
function verifyPin() {
  var input = document.getElementById("pinInput").value.trim();
  if (!input) return;
  var submitBtn = document.getElementById("loginSubmitBtn");
  submitBtn.textContent = "Checking...";
  fetch(DB_URL + "/ledger_" + input + "/updatedAt.json", {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(state.updatedAt || "Verified")
  }).then(function(r) {
    submitBtn.textContent = "Unlock";
    if (r.ok) { pin = input; sessionStorage.setItem("imani_pin", pin); closeModals(); applyLockUI(); render(); }
    else { alert("Wrong PIN! Access Denied."); document.getElementById("pinInput").value = ""; }
  }).catch(function(err) { submitBtn.textContent = "Unlock"; alert("Connection error: " + err.message); });
}
function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModals() { document.querySelectorAll(".modal").forEach(function(m) { m.classList.add("hidden"); }); }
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
  fetch(DB_URL + "/ledger_" + pin + ".json", {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ members: state.members, expenses: state.expenses, announcement: state.announcement, rules: state.rules, updatedAt: now })
  }).then(function(r) {
    if (!r.ok) { alert("Save blocked by Firebase (Code " + r.status + "). Check Firebase Rules."); }
    else { state.updatedAt = now; render(); }
  }).catch(function(err) { alert("Network error: " + err.message); });
}
function saveEdit() {
  var act = document.getElementById("editType").value;
  if (act === "remove-member") {
    if (confirm("Remove " + state.members[activeIndex].name + "?")) { state.members.splice(activeIndex, 1); saveToFirebase(); }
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
    if (!member.loanHistory) member.loanHistory = [];
    var today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    member.loanHistory.push({ type: dir === "add" ? "taken" : "paid", amount: amt, date: today });
  }
  saveToFirebase();
}
function addMember() {
  var name = document.getElementById("newName").value.trim();
  var phone = document.getElementById("newPhone").value.trim();
  var sav = Number(document.getElementById("newSavings").value) || 0;
  if (!name) return alert("Enter member name.");
  state.members.push({ name: name, phone: phone, savings: sav, loans: 0, fines: 0, loanHistory: [] });
  document.getElementById("newName").value = "";
  document.getElementById("newPhone").value = "";
  document.getElementById("newSavings").value = "0";
  saveToFirebase();
}
function addExpense() {
  var desc = document.getElementById("expDesc").value.trim();
  var amt = Number(document.getElementById("expAmount").value);
