// 1. Find the HTML elements using their IDs
const form = document.getElementById('expense-form');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const expenseList = document.getElementById('expense-list');

// 2. Listen for when the user submits the form
form.addEventListener('submit', function(event) {
  // Stops the webpage from refreshing when you click Add
  event.preventDefault();

  // 3. Get the values typed by the user
  const amount = amountInput.value;
  const category = categoryInput.value;
  const date = dateInput.value;

  // 4. Create a new list item (<li>)
  const listItem = document.createElement('li');
  listItem.textContent = `${date} | ${category} | ₹${amount}`;

  // 5. Add the new item into the <ul> list on the page
  expenseList.appendChild(listItem);

  // 6. Clear the form boxes for the next expense
  form.reset();
});
