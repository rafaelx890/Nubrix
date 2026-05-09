/* =========================
   ELEMENTOS - TRANSAÇÕES
========================= */

const form = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const typeInput = document.getElementById("type");
const dateInput = document.getElementById("date");

const balanceElement = document.getElementById("balance");
const incomeElement = document.getElementById("income");
const expensesElement = document.getElementById("expenses");

const transactionsList = document.getElementById("transactionsList");
const clearBtn = document.getElementById("clearBtn");

const mainChart = document.getElementById("mainChart");
const categoryChart = document.getElementById("categoryChart");
const categoryList = document.getElementById("categoryList");

const monthFilter = document.getElementById("monthFilter");
const exportBtn = document.getElementById("exportBtn");

/* =========================
   ELEMENTOS - METAS
========================= */

const goalForm = document.getElementById("goalForm");
const goalNameInput = document.getElementById("goalName");
const goalTargetInput = document.getElementById("goalTarget");
const goalSavedInput = document.getElementById("goalSaved");

const goalsList = document.getElementById("goalsList");
const clearGoalsBtn = document.getElementById("clearGoalsBtn");

/* =========================
   DADOS
========================= */

let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let goals = JSON.parse(localStorage.getItem("goals")) || [];

/* =========================
   CONFIGURAÇÕES
========================= */

const categoryColors = {
  "Salário": "#65D59A",
  "Alimentação": "#EF4444",
  "Transporte": "#3B82F6",
  "Moradia": "#8B5CF6",
  "Lazer": "#F59E0B",
  "Educação": "#F97316",
  "Saúde": "#EC4899",
  "Investimentos": "#22C55E",
  "Outros": "#9CA3AF"
};

/* =========================
   FUNÇÕES AUXILIARES
========================= */

function formatCurrency(value) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function saveTransactions() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
}

function saveGoals() {
  localStorage.setItem("goals", JSON.stringify(goals));
}

function getTodayDate() {
  const today = new Date();
  return today.toISOString().split("T")[0];
}

function getSelectedMonth() {
  return monthFilter.value;
}

function getFilteredTransactions() {
  const selectedMonth = getSelectedMonth();

  if (selectedMonth === "all") {
    return transactions;
  }

  return transactions.filter(transaction => {
    if (!transaction.date) {
      return false;
    }

    const transactionMonth = transaction.date.split("-")[1];
    return transactionMonth === selectedMonth;
  });
}

/* =========================
   CÁLCULOS
========================= */

function calculateTotals(data = getFilteredTransactions()) {
  const income = data
    .filter(transaction => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const expenses = data
    .filter(transaction => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const balance = income - expenses;

  return {
    income,
    expenses,
    balance
  };
}

function calculateExpensesByCategory(data = getFilteredTransactions()) {
  const expensesByCategory = {};

  data
    .filter(transaction => transaction.type === "expense")
    .forEach(transaction => {
      if (!expensesByCategory[transaction.category]) {
        expensesByCategory[transaction.category] = 0;
      }

      expensesByCategory[transaction.category] += transaction.amount;
    });

  return expensesByCategory;
}

/* =========================
   ATUALIZAR RESUMO
========================= */

function updateSummary() {
  const filteredTransactions = getFilteredTransactions();
  const { income, expenses, balance } = calculateTotals(filteredTransactions);

  balanceElement.textContent = formatCurrency(balance);
  incomeElement.textContent = formatCurrency(income);
  expensesElement.textContent = formatCurrency(expenses);

  if (balance < 0) {
    balanceElement.style.color = "#F87171";
  } else {
    balanceElement.style.color = "#FFFFFF";
  }

  updateMainChart(income, expenses);
  updateCategoryChart(filteredTransactions);
}

/* =========================
   GRÁFICO RECEITAS X DESPESAS
========================= */

function updateMainChart(income, expenses) {
  const total = income + expenses;

  if (total === 0) {
    mainChart.style.background = `
      conic-gradient(
        #2F9E6D 0deg 180deg,
        #1F6F4E 180deg 360deg
      )
    `;

    return;
  }

  const incomeDegrees = (income / total) * 360;

  mainChart.style.background = `
    conic-gradient(
      #2F9E6D 0deg ${incomeDegrees}deg,
      #EF4444 ${incomeDegrees}deg 360deg
    )
  `;
}

/* =========================
   GRÁFICO POR CATEGORIA
========================= */

function updateCategoryChart(data = getFilteredTransactions()) {
  const expensesByCategory = calculateExpensesByCategory(data);
  const entries = Object.entries(expensesByCategory);

  categoryList.innerHTML = "";

  if (entries.length === 0) {
    categoryChart.style.background = `
      conic-gradient(
        #1F6F4E 0deg 360deg
      )
    `;

    categoryList.innerHTML = `
      <li class="empty-message">
        Nenhuma despesa cadastrada ainda.
      </li>
    `;

    return;
  }

  const totalExpenses = entries.reduce((total, [, value]) => total + value, 0);

  let currentDegree = 0;
  const gradientParts = [];

  entries.forEach(([category, value]) => {
    const color = categoryColors[category] || "#9CA3AF";
    const degrees = (value / totalExpenses) * 360;
    const start = currentDegree;
    const end = currentDegree + degrees;

    gradientParts.push(`${color} ${start}deg ${end}deg`);

    currentDegree = end;
  });

  categoryChart.style.background = `conic-gradient(${gradientParts.join(", ")})`;

  entries
    .sort((a, b) => b[1] - a[1])
    .forEach(([category, value]) => {
      const percentage = totalExpenses > 0
        ? ((value / totalExpenses) * 100).toFixed(1)
        : 0;

      const color = categoryColors[category] || "#9CA3AF";

      const li = document.createElement("li");
      li.classList.add("category-item");

      li.innerHTML = `
        <div class="category-name">
          <span class="category-color" style="background: ${color};"></span>
          <span>${category}</span>
        </div>

        <div class="category-value">
          ${formatCurrency(value)} · ${percentage}%
        </div>
      `;

      categoryList.appendChild(li);
    });
}

/* =========================
   RENDERIZAR TRANSAÇÕES
========================= */

function renderTransactions() {
  const filteredTransactions = getFilteredTransactions();

  transactionsList.innerHTML = "";

  if (filteredTransactions.length === 0) {
    transactionsList.innerHTML = `
      <li class="empty-message">
        Nenhuma transação encontrada para este filtro.
      </li>
    `;

    return;
  }

  filteredTransactions
    .slice()
    .reverse()
    .forEach(transaction => {
      const li = document.createElement("li");
      li.classList.add("transaction-item");

      const valueClass = transaction.type === "income" ? "income" : "expense";
      const signal = transaction.type === "income" ? "+" : "-";
      const typeLabel = transaction.type === "income" ? "Receita" : "Despesa";

      const formattedDate = transaction.date
        ? transaction.date.split("-").reverse().join("/")
        : "Sem data";

      li.innerHTML = `
        <div class="transaction-info">
          <strong>${transaction.description}</strong>
          <span>${transaction.category} · ${typeLabel} · ${formattedDate}</span>
        </div>

        <div class="transaction-value ${valueClass}">
          ${signal} ${formatCurrency(transaction.amount)}
        </div>

        <button
          class="delete-btn"
          type="button"
          onclick="deleteTransaction(${transaction.id})"
          aria-label="Excluir transação"
        >
          ×
        </button>
      `;

      transactionsList.appendChild(li);
    });
}

/* =========================
   ADICIONAR TRANSAÇÃO
========================= */

function addTransaction(event) {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const category = categoryInput.value;
  const type = typeInput.value;
  const date = dateInput.value;

  if (!description || !amount || amount <= 0 || !category || !type || !date) {
    alert("Preencha todos os campos corretamente.");
    return;
  }

  const transaction = {
    id: Date.now(),
    description,
    amount,
    category,
    type,
    date
  };

  transactions.push(transaction);

  saveTransactions();
  updateApp();

  form.reset();
  typeInput.value = "income";
  dateInput.value = getTodayDate();
  descriptionInput.focus();
}

/* =========================
   EXCLUIR TRANSAÇÃO
========================= */

function deleteTransaction(id) {
  transactions = transactions.filter(transaction => transaction.id !== id);

  saveTransactions();
  updateApp();
}

/* =========================
   LIMPAR TRANSAÇÕES
========================= */

function clearTransactions() {
  if (transactions.length === 0) {
    return;
  }

  const confirmClear = confirm("Deseja apagar todas as transações?");

  if (!confirmClear) {
    return;
  }

  transactions = [];

  saveTransactions();
  updateApp();
}

/* =========================
   EXPORTAR DADOS
========================= */

function exportTransactions() {
  const filteredTransactions = getFilteredTransactions();

  if (filteredTransactions.length === 0) {
    alert("Não há transações para exportar.");
    return;
  }

  const header = [
    "Descrição",
    "Valor",
    "Categoria",
    "Tipo",
    "Data"
  ];

  const rows = filteredTransactions.map(transaction => [
    transaction.description,
    transaction.amount.toFixed(2).replace(".", ","),
    transaction.category,
    transaction.type === "income" ? "Receita" : "Despesa",
    transaction.date ? transaction.date.split("-").reverse().join("/") : ""
  ]);

  const csvContent = [
    header,
    ...rows
  ]
    .map(row => row.map(value => `"${value}"`).join(";"))
    .join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "controle-financeiro.csv";
  link.click();

  URL.revokeObjectURL(url);
}

/* =========================
   METAS FINANCEIRAS
========================= */

function addGoal(event) {
  event.preventDefault();

  const name = goalNameInput.value.trim();
  const target = Number(goalTargetInput.value);
  const saved = Number(goalSavedInput.value);

  if (!name || !target || target <= 0 || saved < 0) {
    alert("Preencha os dados da meta corretamente.");
    return;
  }

  const goal = {
    id: Date.now(),
    name,
    target,
    saved
  };

  goals.push(goal);

  saveGoals();
  renderGoals();

  goalForm.reset();
  goalNameInput.focus();
}

function renderGoals() {
  goalsList.innerHTML = "";

  if (goals.length === 0) {
    goalsList.innerHTML = `
      <div class="empty-message">
        Nenhuma meta cadastrada ainda.
      </div>
    `;

    return;
  }

  goals.forEach(goal => {
    const percentage = Math.min((goal.saved / goal.target) * 100, 100);
    const remaining = Math.max(goal.target - goal.saved, 0);

    const goalItem = document.createElement("div");
    goalItem.classList.add("goal-item");

    goalItem.innerHTML = `
      <div class="goal-top">
        <span class="goal-name">${goal.name}</span>
        <span class="goal-percent">${percentage.toFixed(1)}%</span>
      </div>

      <div class="goal-values">
        <span>Guardado: ${formatCurrency(goal.saved)}</span>
        <span>Meta: ${formatCurrency(goal.target)}</span>
        <span>Falta: ${formatCurrency(remaining)}</span>
      </div>

      <div class="progress-bar">
        <div class="progress-fill" style="width: ${percentage}%;"></div>
      </div>

      <div class="goal-actions">
        <button
          class="goal-delete-btn"
          type="button"
          onclick="deleteGoal(${goal.id})"
        >
          Excluir meta
        </button>
      </div>
    `;

    goalsList.appendChild(goalItem);
  });
}

function deleteGoal(id) {
  goals = goals.filter(goal => goal.id !== id);

  saveGoals();
  renderGoals();
}

function clearGoals() {
  if (goals.length === 0) {
    return;
  }

  const confirmClear = confirm("Deseja apagar todas as metas?");

  if (!confirmClear) {
    return;
  }

  goals = [];

  saveGoals();
  renderGoals();
}

/* =========================
   ATUALIZAR APLICAÇÃO
========================= */

function updateApp() {
  updateSummary();
  renderTransactions();
}

/* =========================
   EVENTOS
========================= */

form.addEventListener("submit", addTransaction);
clearBtn.addEventListener("click", clearTransactions);
monthFilter.addEventListener("change", updateApp);
exportBtn.addEventListener("click", exportTransactions);

goalForm.addEventListener("submit", addGoal);
clearGoalsBtn.addEventListener("click", clearGoals);

/* =========================
   INICIALIZAÇÃO
========================= */

dateInput.value = getTodayDate();

updateApp();
renderGoals();