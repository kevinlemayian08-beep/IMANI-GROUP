document.getElementById("btnToggleCal").onclick = function () {
  document.getElementById("calendarModal").classList.toggle("hidden");
  renderCal();
};

document.getElementById("btnCloseCal").onclick = function () {
  document.getElementById("calendarModal").classList.add("hidden");
};

window.renderCal = function () {
  var yr = getM().split("-")[0], tb = document.getElementById("calBody"), keys = Object.keys(state.members);
  document.getElementById("calYear").textContent = yr;
  tb.innerHTML = "";
  if (!keys.length) {
    var tr0 = el("tr"), td0 = el("td", "", "No members yet.");
    td0.colSpan = 13; tr0.appendChild(td0); tb.appendChild(tr0);
    return;
  }
  keys.forEach(function (k) {
    var m = state.members[k], tr = el("tr");
    tr.appendChild(el("td", "", m.name));
    for (var i = 1; i <= 12; i++) {
      (function (ym) {
        var paid = m.paidMonths && m.paidMonths[ym];
        var td = el("td", "", paid ? "✅" : "");
        if (adminMode) {
          td.style.cursor = "pointer";
          td.onclick = function () {
            if (paid) fetch(url("members/" + k + "/paidMonths/" + ym), { method: "DELETE" }).then(load);
            else save("members/" + k + "/paidMonths/" + ym, true, "PUT");
          };
        }
        tr.appendChild(td);
      })(yr + "-" + String(i).padStart(2, "0"));
    }
    tb.appendChild(tr);
  });
};

window.render = function () {
  var mKey = getM(), q = document.getElementById("inSearch").value.toLowerCase().trim(), tLoan = 0, tPaid = 0, tFine = 0, cnt = 0;
  document.getElementById("noticeText").textContent = state.notice;
  document.getElementById("monthLabel").textContent = "MONTH (" + mKey + ")";
  var mWrap = document.getElementById("listMembers"); mWrap.innerHTML = "";
  Object.keys(state.members).forEach(function (k) {
    var m = state.members[k], bal = Math.max(0, (m.loan || 0) - (m.paid || 0));
    tLoan += m.loan || 0; tPaid += m.paid || 0; tFine += m.fine || 0; cnt++;
    if (m.name.toLowerCase().indexOf(q) === -1 && (!m.phone || m.phone.toLowerCase().indexOf(q) === -1)) return;
    var card = el("div", "m-item"), head = el("div", "m-header"), info = el("div");
    info.appendChild(el("span", "m-title", m.name));
    if (m.phone) info.appendChild(el("span", "m-sub", m.phone));
    head.appendChild(info);
    if (adminMode) {
      var act = el("div"), bEd = el("button", "btn-edit", "Edit"), bRm = el("button", "btn-rm", "Del");
      bEd.onclick = function (e) { e.stopPropagation(); document.getElementById("inName").value = m.name || ""; document.getElementById("inPhone").value = m.phone || ""; document.getElementById("inPaidCheck").checked = !!(m.paidMonths && m.paidMonths[mKey]); document.getElementById("inLoan").value = m.loan || ""; document.getElementById("inPaid").value = m.paid || ""; document.getElementById("inFine").value = m.fine || ""; document.getElementById("inDate").value = (m.date && m.date !== "Not set") ? m.date : ""; document.getElementById("treasurerBox").scrollIntoView({ behavior: "smooth" }); };
      bRm.onclick = function (e) { e.stopPropagation(); if (confirm("Delete?")) fetch(url("members/" + k), { method: "DELETE" }).then(load); };
      act.appendChild(bEd); act.appendChild(bRm); head.appendChild(act);
    }
    var st = el("div", "m-stats"), b1 = el("div"), b2 = el("div"), b3 = el("div");
    b1.appendChild(el("span", "", "Savings")); b1.appendChild(el("strong", "paid-badge", m.paidMonths && m.paidMonths[mKey] ? "Paid ✅" : ""));
    b2.appendChild(el("span", "", "Loan Bal")); b2.appendChild(el("strong", "c-loan", "KES " + bal.toLocaleString()));
    b3.appendChild(el("span", "", "Fines")); b3.appendChild(el("strong", "c-fine", "KES " + (m.fine || 0).toLocaleString()));
    st.appendChild(b1); st.appendChild(b2); st.appendChild(b3);
    var more = el("div", "m-more hidden");
    more.appendChild(el("span", "", "Loan: " + (m.loan || 0).toLocaleString())); more.appendChild(el("span", "", "Paid: " + (m.paid || 0).toLocaleString())); more.appendChild(el("span", "", "Due: " + (m.date || "Not set")));
    card.appendChild(head); card.appendChild(st); card.appendChild(more);
    card.onclick = function () { more.classList.toggle("hidden"); };
    mWrap.appendChild(card);
  });
  if (!mWrap.children.length) mWrap.appendChild(el("p", "empty", "No members added yet."));
  document.getElementById("countMembers").textContent = cnt;

  var eWrap = document.getElementById("listExpenses"); eWrap.innerHTML = ""; var tExp = 0;
  Object.keys(state.expenses).forEach(function (k) { var ex = state.expenses[k]; tExp += ex.amt || 0; var row = el("div", "exp-line"); row.appendChild(el("span", "", ex.date || "-")); row.appendChild(el("span", "", ex.item)); var rt = el("span", "", (ex.amt || 0).toLocaleString() + " "); rt.style.textAlign = "right"; if (adminMode) { var dx = el("button", "btn-rm", "X"); dx.onclick = function () { if (confirm("Delete?")) fetch(url("expenses/" + k), { method: "DELETE" }).then(load); }; rt.appendChild(dx); } row.appendChild(rt); eWrap.appendChild(row); });
  if (!eWrap.children.length) eWrap.appendChild(el("p", "empty", "No expenses recorded yet."));

  var rWrap = document.getElementById("listRules"); rWrap.innerHTML = "";
  Object.keys(state.rules).forEach(function (k) { var li = el("li", "", state.rules[k] + " "); if (adminMode) { var dr = el("button", "btn-rm", "X"); dr.onclick = function () { if (confirm("Delete?")) fetch(url("rules/" + k), { method: "DELETE" }).then(load); }; li.appendChild(dr); } rWrap.appendChild(li); });
  if (!rWrap.children.length) rWrap.appendChild(el("li", "empty", "No rules added yet."));

  document.getElementById("totalGroupMoney").textContent = "KES " + (state.groupMoney || 0).toLocaleString();
  document.getElementById("monthMoneyDisplay").textContent = "KES " + (parseFloat(state.monthlyTotals[mKey]) || 0).toLocaleString();
  document.getElementById("sumLoans").textContent = Math.max(0, tLoan - tPaid).toLocaleString();
  document.getElementById("sumPaid").textContent = tPaid.toLocaleString();
  document.getElementById("sumFines").textContent = tFine.toLocaleString();
  document.getElementById("sumExpenses").textContent = tExp.toLocaleString();
};

load();
setInterval(load, 5000);
