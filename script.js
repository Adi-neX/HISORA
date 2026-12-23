const form = document.getElementById('expense-form');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const expenseList = document.getElementById('expense-list');
const totalAmount = document.getElementById('total-amount');
const submitBtn = form.querySelector('button[type="submit"]');

// Array to store all expenses
let expenses = [];
// Holds the ID of the expense being edited (null means adding a new one)
let editingId = null;

form.addEventListener('submit', function(event) {
  event.preventDefault();

  if (editingId !== null) {
    // Update the existing expense instead of adding a copy
    expenses = expenses.map(function(expense) {
      if (expense.id === editingId) {
        return {
          id: expense.id,
          amount: Number(amountInput.value),
          category: categoryInput.value,
          date: dateInput.value
        };
      }
      return expense;
    });

    editingId = null;
    submitBtn.textContent = 'Add Expense';
  } else {
    // Create a new expense object with a unique ID
    const newExpense = {
      id: Date.now(),
      amount: Number(amountInput.value),
      category: categoryInput.value,
      date: dateInput.value
    };
    expenses.push(newExpense);
  }

  renderExpenses();
  form.reset();
});

// Display all expenses from the array and update the total
function renderExpenses() {
  expenseList.innerHTML = '';
  let total = 0;

  expenses.forEach(function(expense) {
    total += expense.amount;

    const listItem = document.createElement('li');

    const textSpan = document.createElement('span');
    textSpan.textContent = `${expense.date} | ${expense.category} | ₹${expense.amount}`;

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'actions';

    const editBtn = document.createElement('button');
    editBtn.textContent = 'Edit';
    editBtn.className = 'edit-btn';
    editBtn.addEventListener('click', function() {
      startEdit(expense.id);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Delete';
    deleteBtn.className = 'delete-btn';
    deleteBtn.addEventListener('click', function() {
      deleteExpense(expense.id);
    });

    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);

    listItem.appendChild(textSpan);
    listItem.appendChild(actionsDiv);
    expenseList.appendChild(listItem);
  });

  totalAmount.textContent = Number(total.toFixed(2));
}

// Put the chosen expense back into the form for editing
function startEdit(id) {
  const expense = expenses.find(function(item) {
    return item.id === id;
  });

  if (!expense) return;

  amountInput.value = expense.amount;
  categoryInput.value = expense.category;
  dateInput.value = expense.date;

  editingId = id;
  submitBtn.textContent = 'Update Expense';
}

// Remove the matching expense by its ID
function deleteExpense(id) {
  expenses = expenses.filter(function(expense) {
    return expense.id !== id;
  });

  // Reset edit mode if the item being edited gets deleted
  if (editingId === id) {
    editingId = null;
    submitBtn.textContent = 'Add Expense';
    form.reset();
  }

  renderExpenses();
}