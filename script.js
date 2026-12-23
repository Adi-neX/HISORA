const form = document.getElementById('expense-form');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const expenseList = document.getElementById('expense-list');
const totalAmount = document.getElementById('total-amount');
const submitBtn = form.querySelector('button[type="submit"]');
const quickInput = document.getElementById('quick-input');
const fillBtn = document.getElementById('fill-btn');

const STORAGE_KEY = 'expenses';

// Keywords mapped to your existing categories (unknown words fall back to "Other")
const categoryKeywords = {
  Food: [
    'food', 'pizza', 'burger', 'lunch', 'dinner', 'breakfast',
    'coffee', 'tea', 'chai', 'snack', 'snacks', 'grocery',
    'groceries', 'milk', 'fruits', 'restaurant', 'cafe',
    'biryani', 'dosa', 'samosa', 'swiggy', 'zomato'
  ],
  Transport: [
    'transport', 'bus', 'train', 'metro', 'auto', 'rickshaw',
    'cab', 'taxi', 'uber', 'ola', 'rapido', 'fuel', 'petrol',
    'diesel', 'parking', 'toll', 'flight', 'ticket'
  ],
  Shopping: [
    'shopping', 'clothes', 'shirt', 'jeans', 'shoes', 'bag',
    'watch', 'phone', 'book', 'books', 'gift', 'mall',
    'amazon', 'flipkart', 'myntra', 'dress'
  ]
};

// Format a Date object as YYYY-MM-DD in local time
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Parse text like "250 pizza yesterday" into amount, category, and date
function parseExpenseText(text) {
  let cleanedText = text.toLowerCase().trim();

  // 1. Find the date (default is today)
  let selectedDate = new Date();
  let formattedDate = null;

  const exactDateMatch = cleanedText.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  const daysAgoMatch = cleanedText.match(/\b(\d+)\s*days?\s*ago\b/);

  if (exactDateMatch) {
    formattedDate = exactDateMatch[1];
    cleanedText = cleanedText.replace(exactDateMatch[0], '');
  } else if (daysAgoMatch) {
    selectedDate.setDate(selectedDate.getDate() - Number(daysAgoMatch[1]));
    cleanedText = cleanedText.replace(daysAgoMatch[0], '');
  } else if (/\byesterday\b/.test(cleanedText)) {
    selectedDate.setDate(selectedDate.getDate() - 1);
  } else if (/\btomorrow\b/.test(cleanedText)) {
    selectedDate.setDate(selectedDate.getDate() + 1);
  }

  const finalDate = formattedDate || formatDate(selectedDate);

  // 2. Find the amount from the remaining text
  const amountMatch = cleanedText.match(/(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)/i);
  const amount = amountMatch ? amountMatch[1] : '';

  // 3. Match category using keywords (default is Other)
  let category = 'Other';
  for (const [catName, keywords] of Object.entries(categoryKeywords)) {
    const matched = keywords.some(function(word) {
      const pattern = new RegExp(`\\b${word}\\b`, 'i');
      return pattern.test(cleanedText);
    });
    if (matched) {
      category = catName;
      break;
    }
  }

  return { amount, category, date: finalDate };
}

// Fill the form inputs without adding the expense yet
fillBtn.addEventListener('click', function() {
  const text = quickInput.value.trim();
  if (!text) return;

  const parsed = parseExpenseText(text);
  amountInput.value = parsed.amount;
  categoryInput.value = parsed.category;
  dateInput.value = parsed.date;
});

// Load saved expenses from localStorage (or start with an empty array)
function loadExpenses() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

// Save the expenses array to localStorage
function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

// Array to store all expenses
let expenses = loadExpenses();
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

  saveExpenses();
  renderExpenses();
  form.reset();
  quickInput.value = '';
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

  saveExpenses();
  renderExpenses();
}

// Show saved expenses and total right when the page loads
renderExpenses();