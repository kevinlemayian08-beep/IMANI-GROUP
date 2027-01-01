import { initializeApp } from "https://gstatic.com";
import { getDatabase, ref, set, push, remove, onValue } from "https://gstatic.com";

// 1. REPLACE WITH YOUR FIREBASE CONFIG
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
  announcement: "Welcome to IMANI GROUP Loan Tracker!",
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

// 3. LIVE SYNC IMMEDIATELY ON ALL PHONES (NO PIN NEEDED TO VIEW)
onValue(ref(db, ROOT_PATH), (snapshot) => {
  const data = snapshot.val();
  if (data) {
    currentData = {
      announcement: data.announcement || "Welcome to IMANI GROUP Loan Tracker!",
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

// 5. TREASURER ACTIONS (SAVE TO FIREBASE)
editAnnouncementBtn.addEventListener("click", () => {
  const updated = prompt("Update Group Announcement:", currentData.announcement);
  if (updated !== null && updated.trim() !== "") {
    set(ref(db, `${ROOT_PATH}/announcement`), updated.trim());
  }
});

document.getElementById("saveMemberBtn").addEventListener("click", () => {
  const name = document.getElementById("bName").value.trim();
  const phone = document.getElementById("bPhone").value.trim();
  const taken = parseFloat(document.getElementById("bTaken").value) || 0;
  const paid = parseFloat(document.getElementById("bPaid").value) || 0;
  const fines = parseFloat(document.getElementById("bFines").value) || 0;
  const dueDate = document.getElementById("bDueDate").value || "Not set";

  if (!name) return alert("Please enter the member's name.");

  const memberKey = name.toLowerCase().replace(/[^a-z0-9]/g, "_");
  set(ref(db, `${ROOT_PATH}/members/${memberKey}`), {
    name,
    phone,
    taken,
    paid,
    fines,
    dueDate,
    updatedAt: new Date().toLocaleDateString()
  });

  document.getElementById("bName").value = "";
  document.getElementById("bPhone").value = "";
  document.getElementById("bTaken").value = "";
  document.getElementById("bPaid").value = "";
  document.getElementById("bFines").value = "";
  document.getElementById("bDueDate").value = "";
});

document.getElementById("saveExpenseBtn").addEventListener("click", () => {
  const item = document.getElementById("expItem").value.trim();
  const amount = parseFloat(document.getElementById("expAmount").value) || 0;
  const date = document.getElementById("expDate").value || new Date().toLocaleDateString();

  if (!item || amount <= 0) return alert("Enter a valid expense item and amount.");

  push(ref(db, `${ROOT_PATH}/expenses`), { date, item, amount });

  document.getElementById("expItem").value = "";
  document.getElementById("expAmount").value = "";
});

document.getElementById("saveRuleBtn").addEventListener("click", () => {
  const rule = document.getElementById("ruleInput").value.trim();
  if (!rule) return alert("Enter a rule first.");

  push(ref(db, `${ROOT_PATH}/rules`), rule);
  document.getElementById("ruleInput").value = "";
});

// Search Filter
searchInput.addEventListener("input", renderAll);

// 6. RENDER EVERYTHING TO THE SCREEN
function renderAll() {
  document.getElementById("announcementText").textContent = currentData.announcement;

  const query = searchInput.value.toLowerCase().trim();
  const borrowerListEl = document.getElementById("borrowerList");
  borrowerListEl.innerHTML = "";

  let totalIssued = 0;
  let totalPaid = 0;
  let totalFines = 0;
  let memberCount = 0;

  const memberEntries = Object.entries(currentData.members);

  memberEntries.forEach(([key, m]) => {
    const bal = Math.max(0, (m.taken || 0) - (m.paid || 0));
    totalIssued += m.taken || 0;
    totalPaid += m.paid || 0;
    totalFines += m.fines || 0;
    memberCount++;

    // Filter by search input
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
      <div>
        ${(m.taken || 0).toLocaleString()} / ${(m.paid || 0).toLocaleString()} / <strong>${bal.toLocaleString()}</strong>
      </div>
      <div>
        ${(m.fines || 0).toLocaleString()}
        ${isTreasurer ? `<button class="del-btn" data-type="members" data-key="${key}">X</button>` : ""}
      </div>
      <div class="loan-details hidden">
        Due Date: <strong>${m.dueDate || "Not set"}</strong> • Last Updated: ${m.updatedAt || "-"}
      </div>
    `;

    // Tap member row to toggle loan dates
    row.addEventListener("click", (e) => {
      if (e.target.classList.contains("del-btn")) return;
      row.querySelector(".loan-details").classList.toggle("hidden");
    });

    borrowerListEl.appendChild(row);
  });

  if (borrowerListEl.innerHTML === "") {
    borrowerListEl.innerHTML = `<p class="empty-msg">No members added yet.</p>`;
  }

  document.getElementById("borrowerCount").textContent = memberCount;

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

  // Update Top Teal Card Totals
  const outstanding = Math.max(0, totalIssued - totalPaid);
  document.getElementById("outstandingBalance").textContent = `KES ${outstanding.toLocaleString()}`;
  document.getElementById("totalIssued").textContent = totalIssued.toLocaleString();
  document.getElementById("totalPaid").textContent = totalPaid.toLocaleString();
  document.getElementById("totalFines").textContent = totalFines.toLocaleString();
  document.getElementById("totalExpenses").textContent = totalExpenses.toLocaleString();

  // Attach Delete Handlers (Treasurer only)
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
