const storageKey = "splitwise_clone_state";

const defaultState = {
  group: null,
  people: [],
  expenses: [],
};

const state = loadState();

const elements = {
  navItems: document.querySelectorAll(".nav-item"),
  tabs: document.querySelectorAll(".tab"),
  metricTotal: document.getElementById("metric-total"),
  metricOpen: document.getElementById("metric-open"),
  metricCount: document.getElementById("metric-count"),
  recentExpenses: document.getElementById("recent-expenses"),
  balanceList: document.getElementById("balance-list"),
  summaryPeople: document.getElementById("summary-people"),
  summaryExpenses: document.getElementById("summary-expenses"),
  summarySpend: document.getElementById("summary-spend"),
  topOwed: document.getElementById("top-owed"),
  topOwes: document.getElementById("top-owes"),
  peopleList: document.getElementById("people-list"),
  expenseList: document.getElementById("expense-list"),
  settleList: document.getElementById("settle-list"),
  personModal: document.getElementById("modal-person"),
  expenseModal: document.getElementById("modal-expense"),
  personForm: document.getElementById("person-form"),
  expenseForm: document.getElementById("expense-form"),
  expensePaidBy: document.getElementById("expense-paid-by"),
  expenseSplit: document.getElementById("expense-split"),
  runSettle: document.getElementById("run-settle"),
  seedDemo: document.getElementById("seed-demo"),
  resetData: document.getElementById("reset-data"),
  groupTitle: document.getElementById("group-title"),
  groupSubtitle: document.getElementById("group-subtitle"),
  groupModal: document.getElementById("modal-group"),
  groupForm: document.getElementById("group-form"),
};

function loadState() {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return structuredClone(defaultState);
  try {
    return JSON.parse(raw);
  } catch (error) {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function currency(value) {
  return `₹${value.toFixed(2)}`;
}

function openModal(type) {
  if (type === "person") {
    elements.personModal.classList.remove("hidden");
  } else if (type === "group") {
    elements.groupModal.classList.remove("hidden");
  } else {
    if (state.people.length === 0) {
      handleTabChange("people");
      return;
    }
    elements.expenseModal.classList.remove("hidden");
  }
}

function closeModal(type) {
  if (type === "person") {
    elements.personModal.classList.add("hidden");
    if (elements.personForm) elements.personForm.reset();
  } else if (type === "group") {
    elements.groupModal.classList.add("hidden");
    if (elements.groupForm) elements.groupForm.reset();
  } else {
    elements.expenseModal.classList.add("hidden");
    if (elements.expenseForm) elements.expenseForm.reset();
  }
}

function handleTabChange(tab) {
  elements.navItems.forEach((item) => {
    item.classList.toggle("active", item.dataset.tab === tab);
  });
  elements.tabs.forEach((section) => {
    section.classList.toggle("hidden", section.id !== `tab-${tab}`);
  });
}

function buildBalances() {
  const balances = Object.fromEntries(state.people.map((person) => [person.id, 0]));
  state.expenses.forEach((expense) => {
    const splitCount = expense.splitIds.length || 1;
    const share = expense.amount / splitCount;
    expense.splitIds.forEach((id) => {
      balances[id] -= share;
    });
    if (balances[expense.paidById] !== undefined) {
      balances[expense.paidById] += expense.amount;
    }
  });
  return balances;
}

function renderPeople() {
  if (state.people.length === 0) {
    elements.peopleList.innerHTML = "<div class=\"note\">No people yet. Add your first person to start splitting.</div>";
    return;
  }

  elements.peopleList.innerHTML = state.people
    .map(
      (person) => `
      <div class="list-item">
        <div>
          <strong>${person.name}</strong>
          <div><small>${person.email || "No email"}</small></div>
        </div>
        <span class="badge" style="background:${person.color}22;color:${person.color}">Active</span>
      </div>
    `
    )
    .join("");
}

function renderExpenses() {
  if (state.expenses.length === 0) {
    elements.expenseList.innerHTML = "<div class=\"note\">No expenses yet. Add one to split across your group.</div>";
    return;
  }

  elements.expenseList.innerHTML = state.expenses
    .slice()
    .reverse()
    .map((expense) => {
      const payer = state.people.find((p) => p.id === expense.paidById);
      return `
        <div class="list-item">
          <div>
            <strong>${expense.title}</strong>
            <div><small>${payer ? payer.name : "Unknown"} paid • ${expense.splitIds.length} people split</small></div>
          </div>
          <span class="badge">${currency(expense.amount)}</span>
        </div>
      `;
    })
    .join("");
}

function renderRecent() {
  if (state.expenses.length === 0) {
    elements.recentExpenses.innerHTML = "<div class=\"note\">Log your first expense to see it here.</div>";
    return;
  }
  elements.recentExpenses.innerHTML = state.expenses
    .slice(-4)
    .reverse()
    .map((expense) => {
      const payer = state.people.find((p) => p.id === expense.paidById);
      return `
        <div class="list-item">
          <div>
            <strong>${expense.title}</strong>
            <div><small>${payer ? payer.name : "Unknown"} • ${expense.splitIds.length} people</small></div>
          </div>
          <span class="badge">${currency(expense.amount)}</span>
        </div>
      `;
    })
    .join("");
}

function renderBalances() {
  const balances = buildBalances();
  const entries = Object.entries(balances)
    .map(([id, amount]) => ({
      person: state.people.find((p) => p.id === id),
      amount,
    }))
    .filter((entry) => entry.person);

  if (entries.length === 0) {
    elements.balanceList.innerHTML = "<div class=\"note\">Add people and expenses to calculate balances.</div>";
    return;
  }

  elements.balanceList.innerHTML = entries
    .sort((a, b) => b.amount - a.amount)
    .map(
      (entry) => `
      <div class="list-item">
        <div>
          <strong>${entry.person.name}</strong>
          <div><small>${entry.amount >= 0 ? "Gets back" : "Owes"}</small></div>
        </div>
        <span class="badge">${currency(Math.abs(entry.amount))}</span>
      </div>
    `
    )
    .join("");
}

function renderSummary() {
  const totalSpend = state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
  elements.summaryPeople.textContent = state.people.length;
  elements.summaryExpenses.textContent = state.expenses.length;
  elements.summarySpend.textContent = currency(totalSpend);

  const balances = Object.entries(buildBalances()).map(([id, amount]) => ({
    person: state.people.find((p) => p.id === id),
    amount,
  }));

  const owed = balances.filter((entry) => entry.amount > 0).sort((a, b) => b.amount - a.amount);
  const owes = balances.filter((entry) => entry.amount < 0).sort((a, b) => a.amount - b.amount);

  elements.topOwed.innerHTML = owed.length
    ? owed
        .slice(0, 3)
        .map(
          (entry) => `
      <div class="list-item">
        <div>
          <strong>${entry.person?.name ?? "Unknown"}</strong>
          <div><small>Gets back</small></div>
        </div>
        <span class="badge">${currency(entry.amount)}</span>
      </div>
    `
        )
        .join("")
    : "<div class=\"note\">No credits yet.</div>";

  elements.topOwes.innerHTML = owes.length
    ? owes
        .slice(0, 3)
        .map(
          (entry) => `
      <div class="list-item">
        <div>
          <strong>${entry.person?.name ?? "Unknown"}</strong>
          <div><small>Owes</small></div>
        </div>
        <span class="badge">${currency(Math.abs(entry.amount))}</span>
      </div>
    `
        )
        .join("")
    : "<div class=\"note\">No debts yet.</div>";
}

function renderMetrics() {
  const totalSpend = state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
  elements.metricTotal.textContent = currency(totalSpend);

  const balances = Object.values(buildBalances());
  const openBalances = balances.reduce((sum, value) => sum + Math.abs(value), 0) / 2;
  elements.metricOpen.textContent = currency(openBalances);
  elements.metricCount.textContent = generateSettlements().length;
}

function renderGroupHeader() {
  if (!state.group) {
    elements.groupTitle.textContent = "Group Expenses";
    elements.groupSubtitle.textContent = "Add people, log expenses, and settle balances when you need to.";
    return;
  }

  elements.groupTitle.textContent = state.group.name;
  elements.groupSubtitle.textContent = state.group.desc || "Add people, log expenses, and settle balances.";
}

function renderExpenseSelectors() {
  if (state.people.length === 0) {
    elements.expensePaidBy.innerHTML = "<option value=\"\">Add people first</option>";
    elements.expenseSplit.innerHTML = "<div class=\"note\">Add people to enable splitting.</div>";
    return;
  }
  elements.expensePaidBy.innerHTML = state.people
    .map((person) => `<option value="${person.id}">${person.name}</option>`)
    .join("");

  elements.expenseSplit.innerHTML = state.people
    .map(
      (person) => `
      <button type="button" class="pill" data-id="${person.id}">
        <span class="badge" style="background:${person.color}22;color:${person.color}">${person.name[0]}</span>
        ${person.name}
      </button>
    `
    )
    .join("");
}

function generateSettlements() {
  const balances = buildBalances();
  const creditors = [];
  const debtors = [];

  Object.entries(balances).forEach(([id, amount]) => {
    if (amount > 0.01) {
      creditors.push({ id, amount });
    } else if (amount < -0.01) {
      debtors.push({ id, amount: -amount });
    }
  });

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let c = 0;
  let d = 0;

  while (c < creditors.length && d < debtors.length) {
    const pay = Math.min(creditors[c].amount, debtors[d].amount);
    settlements.push({
      from: debtors[d].id,
      to: creditors[c].id,
      amount: pay,
    });
    creditors[c].amount -= pay;
    debtors[d].amount -= pay;

    if (creditors[c].amount < 0.01) c += 1;
    if (debtors[d].amount < 0.01) d += 1;
  }

  return settlements;
}

function renderSettlements() {
  const settlements = generateSettlements();
  if (settlements.length === 0) {
    elements.settleList.innerHTML = "<div class=\"note\">All balances are even. Nothing to settle.</div>";
    return;
  }

  elements.settleList.innerHTML = settlements
    .map((settle) => {
      const from = state.people.find((p) => p.id === settle.from);
      const to = state.people.find((p) => p.id === settle.to);
      return `
        <div class="list-item">
          <div>
            <strong>${from ? from.name : "Someone"}</strong> pays
            <strong>${to ? to.name : "Someone"}</strong>
            <div><small>Smart settle suggestion</small></div>
          </div>
          <span class="badge">${currency(settle.amount)}</span>
        </div>
      `;
    })
    .join("");
}

function refreshUI() {
  renderGroupHeader();
  renderPeople();
  renderExpenses();
  renderRecent();
  renderBalances();
  renderSummary();
  renderMetrics();
  renderExpenseSelectors();
  renderSettlements();
}

function seedDemoData() {
  state.group = { name: "Weekend Crew", desc: "Trip to Goa" };
  state.people = [
    { id: "p1", name: "Avery", email: "avery@example.com", color: "#1b9c78" },
    { id: "p2", name: "Jordan", email: "jordan@example.com", color: "#6a9cff" },
    { id: "p3", name: "Kaya", email: "kaya@example.com", color: "#f1a63c" },
    { id: "p4", name: "Morgan", email: "morgan@example.com", color: "#d64545" },
  ];
  state.expenses = [
    {
      id: "e1",
      title: "Groceries",
      amount: 120,
      paidById: "p1",
      splitIds: ["p1", "p2", "p3", "p4"],
      notes: "",
    },
    {
      id: "e2",
      title: "Dinner",
      amount: 86,
      paidById: "p3",
      splitIds: ["p2", "p3", "p4"],
      notes: "",
    },
    {
      id: "e3",
      title: "Tickets",
      amount: 200,
      paidById: "p2",
      splitIds: ["p1", "p2", "p3"],
      notes: "",
    },
  ];
  saveState();
  refreshUI();
}

function resetData() {
  state.group = null;
  state.people = [];
  state.expenses = [];
  saveState();
  refreshUI();
}

function setupEvents() {
  elements.navItems.forEach((item) => {
    item.addEventListener("click", () => handleTabChange(item.dataset.tab));
  });

  document.querySelectorAll("[data-open]").forEach((button) => {
    button.addEventListener("click", () => openModal(button.dataset.open));
  });

  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => closeModal(button.dataset.close));
  });

  document.querySelectorAll(".modal").forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target !== modal) return;
      if (modal.id === "modal-person") closeModal("person");
      if (modal.id === "modal-group") closeModal("group");
      if (modal.id === "modal-expense") closeModal("expense");
    });
  });

  document.querySelectorAll("[data-tab-link]").forEach((button) => {
    button.addEventListener("click", () => handleTabChange(button.dataset.tabLink));
  });

  elements.personForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(elements.personForm);
    const name = formData.get("name").trim();
    if (!name) return;
    const email = formData.get("email").trim();
    const color = formData.get("color");
    state.people.push({
      id: `p${Date.now()}`,
      name,
      email,
      color,
    });
    saveState();
    refreshUI();
    closeModal("person");
  });

  elements.groupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(elements.groupForm);
    const name = formData.get("groupName").trim();
    if (!name) return;
    const desc = formData.get("groupDesc").trim();
    state.group = { name, desc };
    saveState();
    refreshUI();
    closeModal("group");
  });

  elements.expenseForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.people.length === 0) return;
    const formData = new FormData(elements.expenseForm);
    const title = formData.get("title").trim();
    const amount = parseFloat(formData.get("amount"));
    const paidById = formData.get("paidBy");
    const notes = formData.get("notes").trim();

    const splitIds = Array.from(elements.expenseSplit.querySelectorAll(".pill.active")).map(
      (pill) => pill.dataset.id
    );

    if (!title || !amount || splitIds.length === 0) return;

    state.expenses.push({
      id: `e${Date.now()}`,
      title,
      amount,
      paidById,
      splitIds,
      notes,
    });
    saveState();
    refreshUI();
    closeModal("expense");
  });

  elements.expenseSplit.addEventListener("click", (event) => {
    const pill = event.target.closest(".pill");
    if (!pill) return;
    pill.classList.toggle("active");
  });

  elements.runSettle.addEventListener("click", renderSettlements);
  elements.seedDemo.addEventListener("click", seedDemoData);
  elements.resetData.addEventListener("click", resetData);

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    closeModal("person");
    closeModal("group");
    closeModal("expense");
  });
}

setupEvents();
closeModal("person");
closeModal("group");
closeModal("expense");
refreshUI();
