var DB_URL = ["https://", "imani-self-help-group-default-rtdb", ".firebaseio.com"].join("");
var pin = sessionStorage.getItem("imani_pin") || "";
var activeIndex = null;
var state = { members: [], expenses: [], announcement: "Welcome to IMANI GROUP! All contributions are updated live by the treasurer.", rules: "1. Contributions must be paid on time.\n2. Late payments attract a group fine.\n3. All group expenses must be approved before spending.", updatedAt: "" };
function applyLockUI() {
  var lockBtn = document.getElementById("lockBtn");
  var adminBar = document.getElementById("adminBar");
  if (pin) { lockBtn.textContent = "🔓 Unlocked"; lockBtn.classList.add("unlocked"); adminBar.classList.remove("hidden"); }
  else { lockBtn.textContent = "🔒 Treasurer"; lockBtn.classList.remove("unlocked"); adminBar.classList.add("hidden"); }
}
function render() {
  var mBody = document.getElementById("membersBody");
  var eBody = document.getElementById("expBody");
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
    var tr = document.createElement("tr");
    var tdName = document.createElement("td");
    var bName = document.createElement("b");
    bName.textContent = m.name;
    tdName.appendChild(bName);
    if (m.phone) { var sp = document.createElement("span"); sp.className = "phone-sub"; sp.textContent = "📞 " + m.phone; tdName.appendChild(sp); }
    var tdSav = document.createElement("td"); tdSav.className = "num"; tdSav.textContent = sav.toLocaleString();
    var tdLoan = document.createElement("td"); tdLoan.className = loan > 0 ? "num loan-text" : "num"; tdLoan.textContent = loan.toLocaleString();
    var tdFine = document.createElement("td"); tdFine.className = fine > 0 ? "num red" : "num"; tdFine.textContent = fine.toLocaleString();
    var tdAct = document.createElement("td"); tdAct.className = pin ? "admin-col" : "admin-col hidden"; tdAct.style.textAlign = "center";
    var btn = document.createElement("button"); btn.className = "plus"; btn.textContent = "+";
    btn.onclick = function() { openEdit(idx); };
    tdAct.appendChild(btn);
    tr.appendChild(tdName); tr.appendChild(tdSav); tr.appendChild(tdLoan); tr.appendChild(tdFine); tr.appendChild(tdAct);
    mBody.appendChild(tr);
  });
  if (!count) mBody.innerHTML = "<tr><td colspan='5'>No members added yet.</td></tr>";
  state.expenses.forEach(function(exp) {
    if (!exp) return;
    eTot += Number(exp.amount) || 0;
    var tr = document.createElement("tr");
    var tdD = document.createElement("td"); tdD.textContent = exp.date;
    var tdI = document.createElement("td"); tdI.textContent = exp.desc;
    var tdA = document.createElement("td"); tdA.className = "num red"; tdA.textContent = Number(exp.amount).toLocaleString();
    tr.appendChild(tdD); tr.appendChild(tdI); tr.appendChild(tdA);
    eBody.appendChild(tr);
  });
  if (!state.expenses.length) eBody.innerHTML = "<tr><td colspan='3'>No expenses recorded yet.</td></tr>";
  document.getElementById("memberCount").textContent = count;
  document.getElementById("totSavings").textContent = sTot.toLocaleString();
  document.getElementById("totLoans").textContent = lTot.toLocaleString();
  document.getElementById("totFines").textContent = fTot.toLocaleString();
  document.getElementById("totExp").textContent = eTot.toLocaleString();
  document.getElementById("netTotal").textContent = "KES " + ((sTot + fTot) - eTot - lTot).toLocaleString();
  document.getElementById("announcementText").textContent = state.announcement || "No announcements posted.";
  document.getElementById("rulesText").textContent = state.rules || "No group rules set.";
  var statusText = pin ? "Treasurer Control Mode" : "Read-Only Member View";
  var timeText = state.updatedAt ? " • Last updated: " + state.updatedAt : "";
  document.getElementById("lastUpdated").textContent = statusText + timeText;
}
function startLiveSync() {
  applyLockUI();
  var stream = new EventSource(DB_URL + "/ledger.json");
  stream.addEventListener("put", function(e) {
    var payload = JSON.parse(e.data);
    if (payload.data) {
      state.members = payload.data.members || [];
      state.expenses = payload.data.expenses || [];
      if (payload.data.announcement !== undefined) state.announcement = payload.data.announcement;
      if (payload.data.rules !== undefined) state.rules = payload.data.rules;
      state.updatedAt = payload.data.updatedAt || "";
    }
    render();
  });
  stream.addEventListener("patch", function(e) {
    var payload = JSON.parse(e.data);
    if (payload.data) {
      if (payload.data.members !== undefined) state.members = payload.data.members;
      if (payload.data.expenses !== undefined) state.expenses = payload.data.expenses;
      if (payload.data.announcement !== undefined) state.announcement = payload.data.announcement;
      if (payload.data.rules !== undefined) state.rules = payload.data.rules;
      if (payload.data.updatedAt !== undefined) state.updatedAt = payload.data.updatedAt;
      render();
    }
  });
  stream.onerror = function() {
    fetch(DB_URL + "/ledger.json").then(function(r) { return r.json(); }).then(function(data) {
      if (data) {
        state.members = data.members || [];
        state.expenses = data.expenses || [];
        if (data.announcement !== undefined) state.announcement = data.announcement;
        if (data.rules !== undefined) state.rules = data.rules;
        state.updatedAt = data.updatedAt || "";
      }
      render();
    }).catch(function() { render(); });
  };
}
function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModals() { document.querySelectorAll(".modal").forEach(function(m) { m.classList.add("hidden"); }); }
function openEdit(idx) {
  activeIndex = idx;
  document.getElementById("editTitle").textContent = "Update " + state.members[idx].name;
  document.getElementById("editType").value = "savings-add";
  document.getElementById("editAmount").value = "";
  toggleAmountInput();
  openModal("editModal");
}
function toggleAmountInput() {
  var action = document.getElementById("editType").value;
  var amtInput = document.getElementById("editAmount");
  var saveBtn = document.getElementById("editSaveBtn");
  if (action === "remove-member") { amtInput.classList.add("hidden"); saveBtn.textContent = "Remove"; saveBtn.className = "save-red"; }
  else { amtInput.classList.remove("hidden"); saveBtn.textContent = "Save"; saveBtn.className = "save-green"; }
}
function saveToFirebase() {
  closeModals();
  var now = new Date().toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  fetch(DB_URL + "/ledger.json", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: pin, members: state.members, expenses: state.expenses, announcement: state.announcement, rules: state.rules, updatedAt: now })
  }).then(function(res) {
    if (!res.ok) { alert("Permission denied: Check PIN 1133 in Firebase Rules."); pin = ""; sessionStorage.removeItem("imani_pin"); applyLockUI(); render(); }
    else { state.updatedAt = now; render(); }
  }).catch(function() { alert("Network error: Your session is still unlocked. Please try saving again."); });
}
document.getElementById("lockBtn").onclick = function() {
  if (pin) { pin = ""; sessionStorage.removeItem("imani_pin"); applyLockUI(); render(); return; }
  var input = prompt("Enter Treasurer PIN:");
  if (!input) return;
  var lockBtn = document.getElementById("lockBtn");
  lockBtn.textContent = "Checking...";
  fetch(DB_URL + "/pin_check.json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input.trim()) })
    .then(function(res) {
      if (res.ok) { pin = input.trim(); sessionStorage.setItem("imani_pin", pin); }
      else { alert("Wrong PIN! Access Denied."); pin = ""; }
      applyLockUI(); render();
    })
    .catch(function() { alert("Network error. Could not verify PIN."); applyLockUI(); render(); });
};
document.getElementById("editType").onchange = toggleAmountInput;
document.querySelectorAll(".cancel-modal").forEach(function(btn) { btn.onclick = closeModals; });
document.getElementById("btnNewMember").onclick = function() { openModal("newMemberModal"); };
document.getElementById("btnNewExpense").onclick = function() { openModal("expenseModal"); };
document.getElementById("btnEditInfo").onclick = function() {
  document.getElementById("editAnnouncement").value = state.announcement;
  document.getElementById("editRules").value = state.rules;
  openModal("infoModal");
};
document.getElementById("editSaveBtn").onclick = function() {
  var action = document.getElementById("editType").value;
  if (action === "remove-member") {
    var memberName = state.members[activeIndex].name;
    if (confirm("Are you sure you want to remove " + memberName + " from IMANI GROUP?")) { state.members.splice(activeIndex, 1); saveToFirebase(); }
    return;
  }
  var dashPos = action.indexOf("-");
  var type = action.slice(0, dashPos);
  var mode = action.slice(dashPos + 1);
  var amt = Number(document.getElementById("editAmount").value);
  if (!amt || amt <= 0) return alert("Enter a valid amount.");
  var cur = Number(state.members[activeIndex][type]) || 0;
  state.members[activeIndex][type] = mode === "subtract" ? Math.max(0, cur - amt) : cur + amt;
  saveToFirebase();
};
document.getElementById("saveMemberBtn").onclick = function() {
  var name = document.getElementById("newName").value.trim();
  var phone = document.getElementById("newPhone").value.trim();
  var savings = Number(document.getElementById("newSavings").value) || 0;
  if (!name) return alert("Enter member name.");
