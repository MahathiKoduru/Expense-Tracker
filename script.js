const balance = document.getElementById('balance');
const income = document.getElementById('income');
const expense = document.getElementById('expense');
const list = document.getElementById('list');
const text = document.getElementById('text');
const amount = document.getElementById('amount');
const category = document.getElementById('category');
const filterCategory = document.getElementById('filter-category');
const searchInput = document.getElementById('search-input');
const budgetText = document.getElementById('budget-text');
const budgetFill = document.getElementById('budget-fill');
const chartSection = document.getElementById('chart-section');
const themeBtn = document.getElementById('theme-btn');

let transactions = JSON.parse(localStorage.getItem('transactions_v2')) || [];
let monthlyBudget = parseFloat(localStorage.getItem('monthly_budget')) || 0;
let myChart = null;

// Load saved theme
if (localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark-mode');
  themeBtn.innerText = '☀️';
}

function toggleTheme() {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  themeBtn.innerText = isDark ? '☀️' : '🌙';
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  updateChart();
}

function setBudget() {
  const input = prompt('Enter your Monthly Expense Budget Limit (₹):', monthlyBudget || 5000);
  if (input !== null && !isNaN(input) && +input >= 0) {
    monthlyBudget = +input;
    localStorage.setItem('monthly_budget', monthlyBudget);
    init();
  }
}

function addTransaction(type) {
  if (amount.value === '' || +amount.value <= 0) {
    alert('Please enter a valid positive amount!');
    return;
  }

  const cleanCategoryName = category.value.replace(/^[^\w\s]+\s*/, '');
  const description = text.value.trim() !== '' ? text.value.trim() : cleanCategoryName;
  const finalAmount = type === 'expense' ? -Math.abs(+amount.value) : Math.abs(+amount.value);
  
  const today = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const transaction = {
    id: Date.now(),
    text: description,
    amount: finalAmount,
    category: category.value,
    date: today
  };

  transactions.unshift(transaction);
  updateLocalStorage();
  init();

  text.value = '';
  amount.value = '';
}
function editTransaction(id) {
  const item = transactions.find(t => t.id === id);
  if (!item) return;

  const newText = prompt('Edit description:', item.text);
  if (newText === null) return;

  const newAmt = prompt('Edit amount (₹):', Math.abs(item.amount));
  if (newAmt === null || isNaN(newAmt) || +newAmt <= 0) return;

  item.text = newText.trim() || item.text;
  item.amount = item.amount < 0 ? -Math.abs(+newAmt) : Math.abs(+newAmt);

  updateLocalStorage();
  init();
}

function removeTransaction(id) {
  transactions = transactions.filter(item => item.id !== id);
  updateLocalStorage();
  init();
}

function clearAll() {
  if (transactions.length === 0) return;
  if (confirm('Are you sure you want to delete all transactions?')) {
    transactions = [];
    updateLocalStorage();
    init();
  }
}

function exportCSV() {
  if (transactions.length === 0) {
    alert('No transactions to export yet!');
    return;
  }
  let csv = 'Date,Description,Category,Type,Amount (INR)\n';
  transactions.forEach(t => {
    const type = t.amount >= 0 ? 'Income' : 'Expense';
    csv += `"${t.date}","${t.text}","${t.category}","${type}",${Math.abs(t.amount)}\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'expense-tracker-report.csv';
  a.click();
}

function updateLocalStorage() {
  localStorage.setItem('transactions_v2', JSON.stringify(transactions));
}

function updateBudgetUI(totalExpense) {
  const spent = Math.abs(totalExpense);
  if (monthlyBudget > 0) {
    const percent = Math.min((spent / monthlyBudget) * 100, 100);
    budgetText.innerText = `Budget: ₹${spent.toFixed(0)} / ₹${monthlyBudget.toFixed(0)} (${Math.round((spent / monthlyBudget) * 100)}%)`;
    budgetFill.style.width = `${percent}%`;

    if (spent > monthlyBudget) {
      budgetFill.style.background = '#ef4444'; // Red (Over budget)
    } else if (percent >= 75) {
      budgetFill.style.background = '#facc15'; // Yellow (Warning)
    } else {
      budgetFill.style.background = '#4ade80'; // Green (Safe)
    }
  } else {
    budgetText.innerText = 'Monthly Budget: Not Set';
    budgetFill.style.width = '0%';
  }
}

function updateChart() {
  const expenseItems = transactions.filter(t => t.amount < 0);
  if (expenseItems.length === 0) {
    chartSection.style.display = 'none';
    return;
  }

  chartSection.style.display = 'block';
  const categoryTotals = {};
  expenseItems.forEach(item => {
    categoryTotals[item.category] = (categoryTotals[item.category] || 0) + Math.abs(item.amount);
  });

  const labels = Object.keys(categoryTotals);
  const data = Object.values(categoryTotals);
  const isDark = document.body.classList.contains('dark-mode');

  if (myChart) myChart.destroy();

  const ctx = document.getElementById('expenseChart').getContext('2d');
  myChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'],
        borderWidth: 2,
        borderColor: isDark ? '#1e293b' : '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: isDark ? '#f8fafc' : '#1e293b',
            boxWidth: 12,
            font: { size: 11 }
          }
        }
      }
    }
  });
}

function init() {
  list.innerHTML = '';
  let total = 0, inc = 0, exp = 0;
  const selectedFilter = filterCategory.value;

  transactions.forEach(item => {
    total += item.amount;
    if (item.amount > 0) inc += item.amount;
    else exp += item.amount;
  });

    const searchQuery = searchInput.value.toLowerCase().trim();
  const filteredTransactions = transactions.filter(item => {
    const matchesCategory = selectedFilter === 'All' || item.category === selectedFilter;
    const matchesSearch = item.text.toLowerCase().includes(searchQuery) || item.category.toLowerCase().includes(searchQuery);
    return matchesCategory && matchesSearch;
  });


  filteredTransactions.forEach(item => {
    const sign = item.amount < 0 ? '-' : '+';
    const li = document.createElement('li');
    li.classList.add(item.amount < 0 ? 'minus-item' : 'plus-item');

    li.innerHTML = `
      <div class="item-info">
        <span class="item-title">${item.text}</span>
        <span class="item-meta">${item.category} • ${item.date}</span>
      </div>
      <div class="item-right">
        <span class="item-amount ${item.amount < 0 ? 'minus' : 'plus'}">${sign}₹${Math.abs(item.amount).toFixed(2)}</span>
        <button class="edit-btn" onclick="editTransaction(${item.id})">✏️</button>
        <button class="delete-btn" onclick="removeTransaction(${item.id})">×</button>
      </div>
    `;
    list.appendChild(li);
  });

  balance.innerText = `₹${total.toFixed(2)}`;
  income.innerText = `+₹${inc.toFixed(2)}`;
  expense.innerText = `-₹${Math.abs(exp).toFixed(2)}`;
  
  updateBudgetUI(exp);
  updateChart();
}

init();
