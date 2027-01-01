// 1. PASTE YOUR REAL FIREBASE CONFIG HERE
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_https://firebaseapp.com",
  databaseURL: "https://YOUR_https://firebaseio.com",
  projectId: "YOUR_PROJECT",
  storageBucket: "YOUR_https://appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const TREASURER_PIN = "1133";
const ROOT_PATH = "imani_ledger/" + TREASURER_PIN;

let isTreasurer = false;
let db = null;

let currentData = {
  announcement: "Welcome to IMANI GROUP Savings & Loan Tracker!",
  members: {},
  expenses: {},
  rules: {}
};

// 2. BUTTON LISTENERS (Always active)
const openPinBtn = document.getElementById("openPinBtn");
const pinBox = document.getElementById("pinBox");
const pinInput = document.getElementById("pinInput");
const submitPinBtn = document.getElementById("submitPinBtn");
const cancelPinBtn = document.getElementById("cancelPinBtn");
const treasurerPanel = document.getElementById("treasurerPanel");
const lockBtn = document.getElementById("lockBtn");
const editAnnouncementBtn = document.getElementById("editAnnouncementBtn");
const footerStatus = document.getElementById("footerStatus");
const searchInput = document.getElementById("searchInput");

openPinBtn.addEventListener("click", function () {
  pinBox.classList.remove("hidden");
  pinInput.focus();
});

cancelPinBtn.addEventListener("click", function () {
  pinBox.classList.add("hidden");
  pinInput.value = "";
});

submitPinBtn.addEventListener("click", function () {
  if (pinInput.value.trim() === TREASURER_PIN) {
    isTreasurer = true;
    pinInput.value = "";
    pinBox.classList.add("hidden");
    openPinBtn.classList.add("hidden");
    treasurerPanel.classList.remove("hidden");
    editAnnouncementBtn.classList.remove("hidden");
    footerStatus.textContent = "🔓 Treasurer Mode Active • IMANI GROUP";
    renderAll();
  } else {
    alert("Incorrect PIN. Try 1133.");
  }
});

lockBtn.addEventListener("click", function () {
  isTreasurer = false;
  treasurerPanel.classList.add("hidden");
  editAnnouncementBtn.classList.add("hidden");
  openPinBtn.classList.remove("hidden");
  footerStatus.textContent = "Read-Only View • IMANI GROUP";
  renderAll();
});

// 3. CONNECT FIREBASE & LIVE SYNC
try {
  if (typeof firebase !== "undefined") {
    firebase.initializeApp(firebaseConfig);
    db = firebase.database();

    db.ref(ROOT_PATH).on("value", function (snapshot) {
      const data = snapshot.val();
      if (data) {
        currentData = {
          announcement: data.announcement || "Welcome to IMANI GROUP Savings & Loan Tracker!",
          members: data.members || {},
          expenses: data.expenses || {},
          rules: data.rules || {}
        };
      }
      renderAll();
    });
  }
} catch (err) {
  console.error("Firebase init error:", err);
}

// 4. TREASURER SAVE ACTIONS
editAnnouncementBtn.addEventListener("click", function () {
  if (!db) return alert("Paste your real firebaseConfig in script.js first.");
  const updated = prompt("Update Group Announcement:", currentData.announcement);
  if (updated !== null && updated.trim() !== "") {
    db.ref(ROOT_PATH + "/announcement").set(updated.trim())
      .catch(function (err) { alert("Error: " + err.message); });
  }
});

document.getElementById("saveMemberBtn").addEventListener("click", function () {
  if (!db) return alert("Paste your real firebaseConfig in script.js first.");
  const name = document.getElementById("mName").value.trim();
  const phone = document.getElementById("mPhone").value.trim();
  const savings = parseFloat(document.getElementById("mSavings").value) || 0;
  const fines = parseFloat(document.getElementById("mFines").value) || 0;
  const loanTaken = parseFloat(document.getElementById("mLoanTaken").value) || 0;
  const loanPaid = parseFloat(document.getElementById("mLoanPaid").value) || 0;
  const dueDate = document.getElementById("mDueDate").value || "Not set";

  if (!name) return alert("Please enter the member's name.");

  const memberKey = name.toLowerCase().replace(/[^a-z0-9]/g, "_");
  db.ref(ROOT_PATH + "/members/" + memberKey).set({
    name: name,
    phone: phone,
    savings: savings,
    fines: fines,
    loanTaken: loanTaken,
    loanPaid: loanPaid,
    dueDate: dueDate,
    updatedAt: new Date().toLocaleDateString()
  })
    .then(function () {
      document.getElementById("mName").value = "";
      document.getElementById("mPhone").value = "";
      document.getElementById("mSavings").value = "";
      document.getElementById("mFines").value = "";
      document.getElementById("mLoanTaken").value = "";
      document.getElementById("mLoanPaid").value = "";
      document.getElementById("mDueDate").value = "";
    })
    .catch(function (err) { alert("Save failed: " + err.message); });
});

document.getElementById("saveExpenseBtn").addEventListener("click", function () {
  if (!db) return alert("Paste your real firebaseConfig in script.js first.");
  const item = document.getElementById("expItem").value.trim();
  const amount = parseFloat(document.getElementById("expAmount").value) || 0;
  const date = document.getElementById("expDate").value || new Date().toLocaleDateString();

  if (!item || amount <= 0) return alert("Enter a valid expense item and amount.");

  db.ref(ROOT_PATH + "/expenses").push({ date: date, item: item, amount: amount })
    .then(function () {
      document.getElementById("expItem").value = "";
      document.getElementById("expAmount").value = "";
    })
    .catch(function (err) { alert("Save failed: " + err.message); });
});

document.getElementById("saveRuleBtn").addEventListener("click", function () {
  if (!db) return alert("Paste your real firebaseConfig in script.js first.");
  const rule = document.getElementById("ruleInput").value.trim();
  if (!rule) return alert("Write a rule first.");

  db.ref(ROOT_PATH + "/rules").push(rule)
    .then(function () {
      document.getElementById("ruleInput").value = "";
    })
    .catch(function (err) { alert("Save failed: " + err.message); });
});

searchInput.addEventListener("input", renderAll);

// 5. RENDER SCREEN
function renderAll() {
  document.getElementById("announcementText").textContent = currentData.announcement;

  const query = searchInput.value.toLowerCase().trim();
  const memberListEl = document.getElementById("memberList");
  memberListEl.innerHTML = "";

  let totalSavings = 0;
  let totalLoansTaken = 0;
  let totalLoansPaid = 0;
  let totalFines = 0;
  let memberCount = 0;

  Object.entries(currentData.members).forEach(function ([key, m]) {
    const loanBal = Math.max(0, (m.loanTaken || 0) - (m.loanPaid || 0));
    totalSavings += m.savings || 0;
    totalLoansTaken += m.loanTaken || 0;
    totalLoansPaid += m.loanPaid || 0;
    totalFines += m.fines || 0;
    memberCount++;

    const matchesSearch =
      m.name.toLowerCase().includes(query) ||
      (m.phone && m.phone.toLowerCase().includes(query));
    if (!matchesSearch) return;

    const card = document.createElement("div");
    card.className = "member-card";
    card.innerHTML =
      '<div class="mc-top">' +
        '<div>' +
          '<span class="mc-name">' + m.name + '</span>' +
          '<span class="mc-phone">' + (m.phone || "No phone") + '</span>' +
        '</div>' +
        (isTreasurer
          ? '<div class="admin-actions">' +
              '<button class="edit-btn" type="button" data-key="' + key + '">Edit</button>' +
              '<button class="del-btn" type="button" data-type="members" data-key="' + key + '">Delete</button>' +
            '</div>'
          : '') +
      '</div>' +
      '<div class="mc-metrics">' +
        '<div class="metric-box"><span>Savings</span><strong class="c-green">KES ' + (m.savings || 0).toLocaleString() + '</strong></div>' +
        '<div class="metric-box"><span>Loan Bal</span><strong class="c-red">KES ' + loanBal.toLocaleString() + '</strong></div>' +
        '<div class="metric-box"><span>Fines</span><strong class="c-amber">KES ' + (m.fines || 0).toLocaleString() + '</strong></div>' +
      '</div>' +
      '<div class="mc-details hidden">' +
        '<span>Loan Taken: <strong>' + (m.loanTaken || 0).toLocaleString() + '</strong></span>' +
        '<span>Paid: <strong>' + (m.loanPaid || 0).toLocaleString() + '</strong></span>' +
        '<span>Due: <strong>' + (m.dueDate || "Not set") + '</strong></span>' +
      '</div>';

    card.addEventListener("click", function (e) {
      if (e.target.tagName === "BUTTON") return;
      card.querySelector(".mc-details").classList.toggle("hidden");
    });

    memberListEl.appendChild(card);
  });

  if (memberListEl.innerHTML === "") {
    memberListEl.innerHTML = '<p class="empty-msg">No members added yet.</p>';
  }

  document.getElementById("memberCount").textContent = memberCount;

  // Expenses
  const expenseListEl = document.getElementById("expenseList");
  expenseListEl.innerHTML = "";
  let totalExpenses = 0;

  const expenseEntries = Object.entries(currentData.expenses);
  if (expenseEntries.length === 0) {
    expenseListEl.innerHTML = '<p class="empty-msg">No expenses recorded yet.</p>';
  } else {
    expenseEntries.forEach(function ([key, exp]) {
      totalExpenses += exp.amount || 0;
      const row = document.createElement("div");
      row.className = "expense-row";
      row.innerHTML =
        '<span>' + exp.date + '</span>' +
        '<span>' + exp.item + '</span>' +
        '<span class="right">' +
          (exp.amount || 0).toLocaleString() +
          (isTreasurer ? '<button class="del-btn" type="button" data-type="expenses" data-key="' + key + '">X</button>' : '') +
        '</span>';
      expenseListEl.appendChild(row);
    });
  }

  // Rules
  const rulesListEl = document.getElementById("rulesList");
  rulesListEl.innerHTML = "";
  const ruleEntries = Object.entries(currentData.rules);

