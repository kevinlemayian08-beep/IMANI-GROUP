import { initializeApp } from "https://gstatic.com";
import { getDatabase, ref, set, push, remove, onValue } from "https://gstatic.com";

// 1. PASTE YOUR FIREBASE CONFIG HERE
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_https://firebaseapp.com",
  databaseURL: "https://YOUR_https://firebaseio.com",
  projectId: "YOUR_PROJECT",
  storageBucket: "YOUR_https://appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// 2. TREASURER PIN & DATABASE PATH
const TREASURER_PIN = "1133";
const ROOT_PATH = "imani_ledger/" + TREASURER_PIN;

let isTreasurer = false;
let currentData = {
  announcement: "Welcome to IMANI GROUP Savings & Loan Tracker!",
  members: {},
  expenses: {},
  rules: {}
};

// DOM Elements
const footerStatus = document.getElementById("footerStatus");
const treasurerPanel = document.getElementById("treasurerPanel");
const lockBtn = document.getElementById("lockBtn");
const editAnnouncementBtn = document.getElementById("editAnnouncementBtn");
const searchInput = document.getElementById("searchInput");

// 3. LIVE SYNC IMMEDIATELY ON ALL PHONES (NO PIN REQUIRED TO VIEW)
onValue(ref(db, ROOT_PATH), (snapshot) => {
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

// 4. TAP FOOTER TO UNLOCK TREASURER MODE
footerStatus.addEventListener("click", () => {
  if (isTreasurer) return;
  const entered = prompt("Enter Treasurer PIN:");
  if (entered === TREASURER_PIN) {
    isTreasurer = true;
    treasurerPanel.classList.remove("hidden");
    editAnnouncementBtn.classList.remove("hidden");
    footerStatus.textContent = "🔓 Treasurer Mode Active • IMANI GROUP";
    renderAll();
  } else if (entered !== null) {
    alert("Incorrect PIN.");
  }
});

// Lock Treasurer Mode
lockBtn.addEventListener("click", () => {
  isTreasurer = false;
  treasurerPanel.classList.add("hidden");
  editAnnouncementBtn.classList.add("hidden");
  footerStatus.textContent = "Read-Only View • IMANI GROUP";
  renderAll();
});

// 5. TREASURER ACTIONS (SAVE PERMANENTLY TO FIREBASE)
editAnnouncementBtn.addEventListener("click", () => {
  const updated = prompt("Update Group Announcement:", currentData.announcement);
  if (updated !== null && updated.trim() !== "") {
    set(ref(db, `${ROOT_PATH}/announcement`), updated.trim());
  }
});

document.getElementById("saveMemberBtn").addEventListener("click", () => {
  const name = document.getElementById("mName").value.trim();
  const phone = document.getElementById("mPhone").value.trim();
  const savings = parseFloat(document.getElementById("mSavings").value) || 0;
  const fines = parseFloat(document.getElementById("mFines").value) || 0;
  const loanTaken = parseFloat(document.getElementById("mLoanTaken").value) || 0;
  const loanPaid = parseFloat(document.getElementById("mLoanPaid").value) || 0;
  const dueDate = document.getElementById("mDueDate").value || "Not set";

  if (!name) return alert("Please enter the member's name.");

  const memberKey = name.toLowerCase().replace(/[^a-z0-9]/g, "_");
  set(ref(db, `${ROOT_PATH}/members/${memberKey}`), {
    name,
    phone,
    savings,
    fines,
    loanTaken,
    loanPaid,
    dueDate,
    updatedAt: new Date().toLocaleDateString()
  });

  document.getElementById("mName").value = "";
  document.getElementById("mPhone").value = "";
  document.getElementById("mSavings").value = "";
  document.getElementById("mFines").value = "";
  document.getElementById("mLoanTaken").value = "";
  document.getElementById("mLoanPaid").value = "";
  document.getElementById("mDueDate").value = "";
});

document.getElementById("saveExpenseBtn").addEventListener("click", () => {
  const item = document.getElementById("expItem").value.trim();
  const amount = parseFloat(document.getElementById("expAmount").value) || 0;
  const date = document.getElementById("expDate").value || new Date().toLocaleDateString();

  if (!item || amount <= 0) return alert("Enter a valid expense description and amount.");

  push(ref(db, `${ROOT_PATH}/expenses`), { date, item, amount });

  document.getElementById("expItem").value = "";
  document.getElementById("expAmount").value = "";
});

document.getElementById("saveRuleBtn").addEventListener("click", () => {
  const rule = document.getElementById("ruleInput").value.trim();
  if (!rule) return alert("Write a rule first.");

  push(ref(db, `${ROOT_PATH}/rules`), rule);
  document.getElementById("ruleInput").value = "";
});

// Search Filter
searchInput.addEventListener("input", renderAll);

// 6. RENDER EVERYTHING TO SCREEN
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

  Object.entries(currentData.members).forEach(([key, m]) => {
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

    const row = document.createElement("div");
    row.className = "table-row";
    row.innerHTML = `
      <div>
        <strong>${m.name}</strong>
        <span class="member-sub">${m.phone || ""}</span>
      </div>
      <div class="savings-text">${(m.savings || 0).toLocaleString()}</div>
      <div class="loan-text">${loanBal.toLocaleString()}</div>
      <div>
        ${(m.fines || 0).toLocaleString()}
        ${isTreasurer ? `<button class="del-btn" data-type="members" data-key="${key}">X</button>` : ""}
      </div>
      <div class="loan-details hidden">
        Loan Taken: <strong>${(m.loanTaken || 0).toLocaleString()}</strong> • Paid: <strong>${(m.loanPaid || 0).toLocaleString()}</strong> • Due: <strong>${m.dueDate || "Not set"}</strong>
      </div>
    `;

    row.addEventListener("click", (e) => {
      if (e.target.classList.contains("del-btn")) return;
      row.querySelector(".loan-details").classList.toggle("hidden");
    });

    memberListEl.appendChild(row);
  });

  if (memberListEl.innerHTML === "") {
    memberListEl.innerHTML = `<p class="empty-msg">No members added yet.</p>`;
  }

  document.getElementById("memberCount").textContent = memberCount;

  // Render Expenses
  const expenseListEl = document.getElementById("expenseList");
  expenseListEl.innerHTML = "";
  let totalExpenses = 0;

  const expenseEntries = Object.entries(currentData.expenses);
  if (expenseEntries.length === 0) {
    expenseListEl.innerHTML = `<p class="empty-msg">No expenses recorded yet.</p>`;
  } else {
    expenseEntries.forEach(([key, exp]) => {
      totalExpenses += exp.amount || 0;
      const row = document.createElement("div");
      row.className = "table-row expense-row";
      row.innerHTML = `
        <span>${exp.date}</span>
        <span>${exp.item}</span>
        <span>
          ${(exp.amount || 0).toLocaleString()}
          ${isTreasurer ? `<button class="del-btn" data-type="expenses" data-key="${key}">X</button>` : ""}
        </span>
      `;
      expenseListEl.appendChild(row);
    });
  }

  // Render Rules
  const rulesListEl = document.getElementById("rulesList");
  rulesListEl.innerHTML = "";
  const ruleEntries = Object.entries(currentData.rules);

  if (ruleEntries.length === 0) {
    rulesListEl.innerHTML = `<li class="empty-msg">No rules added yet.</li>`;
  } else {
    ruleEntries.forEach(([key, ruleText]) => {
      const li = document.createElement("li");
      li.innerHTML = `
        ${ruleText}
        ${isTreasurer ? `<button class="del-btn" data-type="rules" data-key="${key}">X</button>` : ""}
      `;
      rulesListEl.appendChild(li);
    });
  }

  // Update Top Card Totals
  const outstandingLoans = Math.max(0, totalLoansTaken - totalLoansPaid);
  document.getElementById("totalSavings").textContent = `KES ${totalSavings.toLocaleString()}`;
  document.getElementById("outstandingLoans").textContent = outstandingLoans.toLocaleString();
  document.getElementById("totalPaid").textContent = totalLoansPaid.toLocaleString();
  document.getElementById("totalFines").textContent = totalFines.toLocaleString();
  document.getElementById("totalExpenses").textContent = totalExpenses.toLocaleString();

  // Delete Handlers
  document.querySelectorAll(".del-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const { type, key } = e.target.dataset;
      if (confirm("Delete this record?")) {
        remove(ref(db, `${ROOT_PATH}/${type}/${key}`));
      }
    });
  });
}
