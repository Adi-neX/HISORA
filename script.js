const form = document.getElementById('expense-form');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const expenseList = document.getElementById('expense-list');
const totalAmount = document.getElementById('total-amount');
const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const formHeading = document.getElementById('form-heading');
const formModeTag = document.getElementById('form-mode-tag');
const quickInput = document.getElementById('quick-input');
const fillBtn = document.getElementById('fill-btn');
const quickFillError = document.getElementById('quick-fill-error');
const suggestionHint = document.getElementById('suggestion-hint');
const unusualWarning = document.getElementById('unusual-warning');
const receiptInput = document.getElementById('receipt-input');
const scanBtn = document.getElementById('scan-btn');
const scanStatus = document.getElementById('scan-status');
const currentMonthLabel = document.getElementById('current-month-label');
const monthlyTotalEl = document.getElementById('monthly-total');
const monthCountEl = document.getElementById('month-count');
const biggestCategoryEl = document.getElementById('biggest-category');
const biggestCategorySubEl = document.getElementById('biggest-category-sub');
const monthlyInsightEl = document.getElementById('monthly-insight');
const budgetForm = document.getElementById('budget-form');
const budgetInput = document.getElementById('budget-input');
const budgetStatus = document.getElementById('budget-status');
const budgetProgressBar = document.getElementById('budget-progress-bar');
const budgetProgressTrack = document.getElementById('budget-progress-track');
const budgetPercentBadge = document.getElementById('budget-percent-badge');
const categoryChartEl = document.getElementById('category-chart');
const categoryChartMonthEl = document.getElementById('category-chart-month');
const monthlyTrendChartEl = document.getElementById('monthly-trend-chart');
const askExamplesEl = document.getElementById('ask-examples');
const askMessagesEl = document.getElementById('ask-messages');
const askForm = document.getElementById('ask-form');
const askInput = document.getElementById('ask-input');
const allTimeCountEl = document.getElementById('all-time-count');
const filterSearchInput = document.getElementById('filter-search');
const filterCategorySelect = document.getElementById('filter-category');
const filterMonthSelect = document.getElementById('filter-month');
const clearFiltersBtn = document.getElementById('clear-filters-btn');
const filteredSummaryEl = document.getElementById('filtered-summary');
const exportBackupBtn = document.getElementById('export-backup-btn');
const importBackupBtn = document.getElementById('import-backup-btn');
const importBackupInput = document.getElementById('import-backup-input');
const exportCsvBtn = document.getElementById('export-csv-btn');
const backupStatusEl = document.getElementById('backup-status');
const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const themeLabel = document.getElementById('theme-label');
const trackerTabBtn = document.getElementById('tab-tracker');
const chartsTabBtn = document.getElementById('tab-charts');
const trackerPanel = document.getElementById('panel-tracker');
const chartsPanel = document.getElementById('panel-charts');

// Keep exact existing storage keys so saved expenses and budget are preserved
const STORAGE_KEY = 'expenses';
const BUDGET_STORAGE_KEY = 'monthlyBudget';
const THEME_STORAGE_KEY = 'expenseTrackerTheme';
const CHART_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Other'];
const VALID_CATEGORIES = new Set(CHART_CATEGORIES);

const ASK_EXAMPLE_QUESTIONS = [
  'How much did I spend today?',
  'Total spent this week',
  'Total spent this month',
  'How much did I spend last month?',
  'How much on Food this month?',
  'What is my biggest expense?',
  'What is my biggest category?',
  'How much budget is left?'
];

// --- Theme Switcher (Dark default, remembers user choice) ---

function applyTheme(theme) {
  const activeTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', activeTheme);

  const isLight = activeTheme === 'light';
  if (themeToggleBtn) {
    themeToggleBtn.setAttribute('aria-pressed', String(isLight));
    themeToggleBtn.setAttribute(
      'aria-label',
      isLight ? 'Light mode active, switch to dark mode' : 'Dark mode active, switch to light mode'
    );
  }
  if (themeIcon) {
    themeIcon.textContent = isLight ? '☀' : '☾';
  }
  if (themeLabel) {
    themeLabel.textContent = isLight ? 'Light Mode' : 'Dark Mode';
  }
}

function loadTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    return savedTheme === 'light' ? 'light' : 'dark';
  } catch (error) {
    return 'dark';
  }
}

applyTheme(loadTheme());

if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', function() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch (error) {
      // Ignore storage write errors
    }
    applyTheme(next);
  });
}

// --- Ledger View Tabs (Tracker default / Charts) ---

function setActiveTab(tabName, shouldFocus) {
  const showCharts = tabName === 'charts';

  if (trackerTabBtn) {
    trackerTabBtn.classList.toggle('is-active', !showCharts);
    trackerTabBtn.setAttribute('aria-selected', String(!showCharts));
    trackerTabBtn.tabIndex = showCharts ? -1 : 0;
  }

  if (chartsTabBtn) {
    chartsTabBtn.classList.toggle('is-active', showCharts);
    chartsTabBtn.setAttribute('aria-selected', String(showCharts));
    chartsTabBtn.tabIndex = showCharts ? 0 : -1;
  }

  if (trackerPanel) {
    trackerPanel.hidden = showCharts;
  }

  if (chartsPanel) {
    chartsPanel.hidden = !showCharts;
  }

  if (showCharts && typeof renderCharts === 'function' && Array.isArray(expenses)) {
    renderCharts();
  }

  if (shouldFocus) {
    const targetBtn = showCharts ? chartsTabBtn : trackerTabBtn;
    if (targetBtn) {
      targetBtn.focus();
    }
  }
}

function handleTabKeydown(event) {
  const key = event.key;
  if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') {
    return;
  }

  event.preventDefault();

  if (key === 'Home') {
    setActiveTab('tracker', true);
    return;
  }

  if (key === 'End') {
    setActiveTab('charts', true);
    return;
  }

  const isTrackerFocused = document.activeElement === trackerTabBtn;
  setActiveTab(isTrackerFocused ? 'charts' : 'tracker', true);
}

if (trackerTabBtn) {
  trackerTabBtn.addEventListener('click', function() {
    setActiveTab('tracker', false);
  });
  trackerTabBtn.addEventListener('keydown', handleTabKeydown);
}

if (chartsTabBtn) {
  chartsTabBtn.addEventListener('click', function() {
    setActiveTab('charts', false);
  });
  chartsTabBtn.addEventListener('keydown', handleTabKeydown);
}

// --- Helper Status Setters ---

function setQuickFillError(message) {
  if (quickFillError) {
    quickFillError.textContent = message;
  }
}

function setUnusualWarning(message) {
  if (unusualWarning) {
    unusualWarning.textContent = message;
  }
}

function setBackupStatus(message, type) {
  if (!backupStatusEl) return;
  backupStatusEl.textContent = message;
  backupStatusEl.className = type ? `backup-status ${type}` : 'backup-status';
}

// Existing keyword rules used as a fallback for unknown words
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

// Common filler words ignored by the Naive Bayes classifier
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'to', 'for', 'of', 'in', 'on', 'at',
  'and', 'with', 'from', 'by', 'my', 'rs', 'inr'
]);

// Turn text into clean lowercase words for Naive Bayes
function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(function(word) {
      return word.length >= 2 && !STOP_WORDS.has(word) && !/^\d+$/.test(word);
    });
}

// Train a simple Multinomial Naive Bayes model from saved expenses
function trainClassifier(expenseListData) {
  const model = {
    totalDocs: 0,
    categoryDocCounts: {},
    categoryWordCounts: {},
    categoryTotalWords: {},
    vocabulary: new Set()
  };

  expenseListData.forEach(function(expense) {
    if (!expense.category || !expense.description) return;

    const words = tokenize(expense.description);
    if (words.length === 0) return;

    const cat = expense.category;
    model.totalDocs += 1;
    model.categoryDocCounts[cat] = (model.categoryDocCounts[cat] || 0) + 1;

    if (!model.categoryWordCounts[cat]) {
      model.categoryWordCounts[cat] = {};
      model.categoryTotalWords[cat] = 0;
    }

    words.forEach(function(word) {
      model.vocabulary.add(word);
      model.categoryWordCounts[cat][word] = (model.categoryWordCounts[cat][word] || 0) + 1;
      model.categoryTotalWords[cat] += 1;
    });
  });

  return model;
}

// Predict category with Naive Bayes (returns null if no words have been learned yet)
function predictWithNaiveBayes(text, model) {
  if (model.totalDocs === 0) return null;

  const words = tokenize(text);
  const knownWords = words.filter(function(word) {
    return model.vocabulary.has(word);
  });

  // No learned words found -> let existing keyword rules handle it
  if (knownWords.length === 0) return null;

  const vocabSize = model.vocabulary.size;
  let bestCategory = null;
  let bestScore = -Infinity;

  Object.keys(model.categoryDocCounts).forEach(function(cat) {
    // Prior probability: log P(category)
    let score = Math.log(model.categoryDocCounts[cat] / model.totalDocs);
    const totalWordsInCat = model.categoryTotalWords[cat] || 0;

    // Likelihood with Laplace (+1) smoothing: log P(word | category)
    knownWords.forEach(function(word) {
      const wordCount = (model.categoryWordCounts[cat] && model.categoryWordCounts[cat][word]) || 0;
      score += Math.log((wordCount + 1) / (totalWordsInCat + vocabSize));
    });

    if (score > bestScore) {
      bestScore = score;
      bestCategory = cat;
    }
  });

  return bestCategory;
}

// Existing keyword rule fallback (returns "Other" if no keyword matches)
function matchCategoryByKeywords(text) {
  const lowerText = text.toLowerCase();

  for (const [catName, keywords] of Object.entries(categoryKeywords)) {
    const matched = keywords.some(function(word) {
      const pattern = new RegExp(`\\b${word}\\b`, 'i');
      return pattern.test(lowerText);
    });
    if (matched) {
      return { category: catName, source: 'rules' };
    }
  }

  return { category: 'Other', source: 'default' };
}

// Suggest a category: try Naive Bayes first, then fall back to keyword rules
function suggestCategory(descriptionText) {
  const learnedCategory = predictWithNaiveBayes(descriptionText, classifierModel);
  if (learnedCategory) {
    return { category: learnedCategory, source: 'learned' };
  }
  return matchCategoryByKeywords(descriptionText);
}

// Format a Date object as YYYY-MM-DD in local time
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Parse text like "1,200 pizza yesterday", "1,25,000 rent", or "250, pizza"
function parseExpenseText(text) {
  let workingText = text.trim();

  // 1. Find the date (default is today) and remove it BEFORE checking amounts
  let selectedDate = new Date();
  let formattedDate = null;

  // YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD
  const isoDateMatch = workingText.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (isoDateMatch) {
    const validIso = buildValidDate(
      Number(isoDateMatch[1]),
      Number(isoDateMatch[2]),
      Number(isoDateMatch[3])
    );
    if (validIso) {
      formattedDate = validIso;
      workingText = workingText.replace(isoDateMatch[0], ' ');
    }
  }

  // DD-MM-YYYY / DD/MM/YYYY / DD-MM-YY (e.g. 23-12-2026)
  if (!formattedDate) {
    const dmyDateMatch = workingText.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
    if (dmyDateMatch) {
      const first = Number(dmyDateMatch[1]);
      const second = Number(dmyDateMatch[2]);
      const year = Number(dmyDateMatch[3]);
      let day = first;
      let month = second;
      if (second > 12 && first <= 12) {
        month = first;
        day = second;
      }
      const validDmy = buildValidDate(year, month, day);
      if (validDmy) {
        formattedDate = validDmy;
        workingText = workingText.replace(dmyDateMatch[0], ' ');
      }
    }
  }

  if (!formattedDate) {
    const daysAgoMatch = workingText.match(/\b(\d+)\s*days?\s*ago\b/i);
    if (daysAgoMatch) {
      selectedDate.setDate(selectedDate.getDate() - Number(daysAgoMatch[1]));
      workingText = workingText.replace(daysAgoMatch[0], ' ');
    } else if (/\byesterday\b/i.test(workingText)) {
      selectedDate.setDate(selectedDate.getDate() - 1);
      workingText = workingText.replace(/\byesterday\b/i, ' ');
    } else if (/\btomorrow\b/i.test(workingText)) {
      selectedDate.setDate(selectedDate.getDate() + 1);
      workingText = workingText.replace(/\btomorrow\b/i, ' ');
    } else if (/\btoday\b/i.test(workingText)) {
      workingText = workingText.replace(/\btoday\b/i, ' ');
    }
  }

  const finalDate = formattedDate || formatDate(selectedDate);

  // 2. Reject standalone negative amounts (supports Indian & international commas)
  const negativeAmountMatch = workingText.match(
    /(?:^|\s)(?:[-−](?:(?:₹|\brs\.?)\s*)?|(?:₹|\brs\.?)\s*[-−])(?:\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:\s*(?:₹|rs\.?))?(?=\s|$|[,;)](?!\d))/i
  );
  if (negativeAmountMatch) {
    return { error: 'Negative amounts are not allowed. Enter an amount greater than 0.' };
  }

  // 3. Find a standalone amount (supports 1,200, 1,25,000, and trailing punctuation like "250, pizza")
  const amountMatch = workingText.match(
    /(?:^|\s)((?:(?:₹|\brs\.?)\s*)?((?:\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(?:\s*(?:₹|rs\.?))?)(?=\s|$|[,;)](?!\d))/i
  );
  let amount = '';
  if (amountMatch) {
    const cleanAmount = amountMatch[2].replace(/,/g, '');
    const numericAmount = Number(cleanAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return { error: 'Amount must be greater than 0. Zero is not allowed.' };
    }

    amount = cleanAmount;
    workingText =
      workingText.slice(0, amountMatch.index) +
      ' ' +
      workingText.slice(amountMatch.index + amountMatch[0].length);
  }

  // 4. Whatever remains becomes the description
  const description = workingText
    .replace(/\s+/g, ' ')
    .replace(/^[\s,-]+|[\s,-]+$/g, '')
    .trim();

  // 5. Suggest category using Naive Bayes, falling back to keyword rules
  const suggestion = suggestCategory(description || text);

  return {
    amount,
    description,
    category: suggestion.category,
    source: suggestion.source,
    date: finalDate
  };
}

// Fill the form inputs without adding the expense yet
function handleQuickFill() {
  const text = quickInput.value.trim();
  if (!text) {
    setQuickFillError('');
    return;
  }

  const parsed = parseExpenseText(text);
  if (parsed.error) {
    setQuickFillError(parsed.error);
    suggestionHint.textContent = '';
    return;
  }

  setQuickFillError('');
  amountInput.value = parsed.amount;
  descriptionInput.value = parsed.description;
  categoryInput.value = parsed.category;
  dateInput.value = parsed.date;

  if (parsed.source === 'learned') {
    suggestionHint.textContent = `Suggested "${parsed.category}" from your saved expenses (you can change it).`;
  } else if (parsed.source === 'rules') {
    suggestionHint.textContent = `Suggested "${parsed.category}" using keyword rules (you can change it).`;
  } else {
    suggestionHint.textContent = 'Unknown words — defaulted to "Other" (you can change it).';
  }
}

fillBtn.addEventListener('click', handleQuickFill);

quickInput.addEventListener('keydown', function(event) {
  if (event.key === 'Enter') {
    event.preventDefault();
    handleQuickFill();
  }
});

quickInput.addEventListener('input', function() {
  setQuickFillError('');
});

// Clear the hint once the user picks a different category manually
categoryInput.addEventListener('change', function() {
  suggestionHint.textContent = '';
});

// --- Receipt Scanner (Tesseract.js) ---

function setScanStatus(message, type) {
  if (!scanStatus) return;
  scanStatus.textContent = message;
  scanStatus.className = type ? `scan-status ${type}` : 'scan-status';
}

// Validate and format YYYY-MM-DD from numeric year, month, day
function buildValidDate(year, month, day) {
  const fullYear = year < 100 ? 2000 + year : year;
  if (fullYear < 2000 || fullYear > 2099 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const candidate = new Date(fullYear, month - 1, day);
  if (
    candidate.getFullYear() !== fullYear ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return formatDate(candidate);
}

// Validate a strict YYYY-MM-DD calendar date string (for backup import)
function isValidIsoDateString(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2199 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const candidate = new Date(year, month - 1, day);
  return (
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day
  );
}

// Extract a date from receipt text in common Indian and ISO formats
function extractDateFromReceipt(text) {
  const monthMap = {
    jan: 1, january: 1,
    feb: 2, february: 2,
    mar: 3, march: 3,
    apr: 4, april: 4,
    may: 5,
    jun: 6, june: 6,
    jul: 7, july: 7,
    aug: 8, august: 8,
    sep: 9, sept: 9, september: 9,
    oct: 10, october: 10,
    nov: 11, november: 11,
    dec: 12, december: 12
  };

  // 1. YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = text.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (isoMatch) {
    const valid = buildValidDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
    if (valid) return valid;
  }

  // 2. DD Mon YYYY (e.g. 24 Dec 2026 or 24-Dec-26)
  const dmyWordMatch = text.match(/\b(\d{1,2})[\s,/-]+([a-zA-Z]{3,9})[\s,/-]+(\d{2,4})\b/);
  if (dmyWordMatch) {
    const month = monthMap[dmyWordMatch[2].toLowerCase()];
    if (month) {
      const valid = buildValidDate(Number(dmyWordMatch[3]), month, Number(dmyWordMatch[1]));
      if (valid) return valid;
    }
  }

  // 3. Mon DD, YYYY (e.g. Dec 24, 2026)
  const mdyWordMatch = text.match(/\b([a-zA-Z]{3,9})[\s.-]+(\d{1,2}),?[\s.-]+(\d{2,4})\b/);
  if (mdyWordMatch) {
    const month = monthMap[mdyWordMatch[1].toLowerCase()];
    if (month) {
      const valid = buildValidDate(Number(mdyWordMatch[3]), month, Number(mdyWordMatch[2]));
      if (valid) return valid;
    }
  }

  // 4. DD/MM/YYYY or DD-MM-YY (defaults to DD/MM for India when both <= 12)
  const numericMatches = text.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/g);
  for (const match of numericMatches) {
    const first = Number(match[1]);
    const second = Number(match[2]);
    const year = Number(match[3]);

    let day = first;
    let month = second;
    if (second > 12 && first <= 12) {
      month = first;
      day = second;
    }

    const valid = buildValidDate(year, month, day);
    if (valid) return valid;
  }

  return null;
}

// Pull plausible money numbers from one receipt line (skipping dates, times, and phone/bill IDs)
function extractMoneyNumbers(line) {
  const cleaned = line
    .replace(/\b\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}\b/g, ' ')
    .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
    .replace(/\b\d+(?:\.\d+)?\s*%/g, ' ')
    .replace(/\b\d{8,}\b/g, ' ');

  const matches = cleaned.match(/\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?/g);
  if (!matches) return [];

  return matches
    .map(function(raw) {
      return Number(raw.replace(/,/g, ''));
    })
    .filter(function(num) {
      return Number.isFinite(num) && num > 0 && num < 10000000;
    });
}

function formatAmountValue(num) {
  const rounded = Number(num.toFixed(2));
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

// Compact rupee label for tight vertical bar tops (keeps exact numbers under ₹10,000)
function formatCompactRupee(num) {
  const rounded = Number(num.toFixed(2));
  if (rounded >= 10000000) {
    return `₹${Number((rounded / 10000000).toFixed(1))}Cr`;
  }
  if (rounded >= 100000) {
    return `₹${Number((rounded / 100000).toFixed(1))}L`;
  }
  if (rounded >= 10000) {
    return `₹${Number((rounded / 1000).toFixed(1))}k`;
  }
  return `₹${formatAmountValue(rounded)}`;
}

// Find the bill's total amount from OCR text
function extractTotalFromReceipt(text) {
  const lines = text
    .split(/\r?\n/)
    .map(function(line) {
      return line.trim();
    })
    .filter(Boolean);

  const strongTotalPattern = /\b(grand\s*total|net\s*total|net\s*amount|net\s*payable|amount\s*payable|total\s*payable|bill\s*total|final\s*total|invoice\s*total|total\s*due|balance\s*due|total\s*amt)\b/i;
  const generalTotalPattern = /\btotal\b/i;
  const ignoreTotalPattern = /\b(sub[\s-]*total|total\s*(items?|qty|quantity|pieces|pcs|units|tax|gst|cgst|sgst|discount|savings?))\b/i;

  function findAmountInMatchingLines(matcher, ignorePattern) {
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!matcher.test(lines[i])) continue;
      if (ignorePattern && ignorePattern.test(lines[i])) continue;

      const values = extractMoneyNumbers(lines[i]);
      if (values.length > 0) {
        return values[values.length - 1];
      }

      if (i + 1 < lines.length) {
        const nextValues = extractMoneyNumbers(lines[i + 1]);
        if (nextValues.length > 0) {
          return nextValues[nextValues.length - 1];
        }
      }
    }
    return null;
  }

  // Priority 1: Strong total labels (Grand Total, Net Payable, etc.)
  const strongMatch = findAmountInMatchingLines(strongTotalPattern, null);
  if (strongMatch !== null) return formatAmountValue(strongMatch);

  // Priority 2: Generic "Total" line (skipping subtotal, total items, total qty)
  const generalMatch = findAmountInMatchingLines(generalTotalPattern, ignoreTotalPattern);
  if (generalMatch !== null) return formatAmountValue(generalMatch);

  // Priority 3: Largest amount explicitly tagged with ₹, Rs., or INR
  const currencyAmounts = [];
  const currencyMatches = text.matchAll(/(?:₹|\brs\.?|\binr)\s*(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/gi);
  for (const match of currencyMatches) {
    const num = Number(match[1].replace(/,/g, ''));
    if (Number.isFinite(num) && num > 0 && num < 10000000) {
      currencyAmounts.push(num);
    }
  }
  if (currencyAmounts.length > 0) {
    return formatAmountValue(Math.max(...currencyAmounts));
  }

  // Priority 4: Largest decimal price (e.g. 249.50) across the receipt
  const decimalAmounts = [];
  lines.forEach(function(line) {
    if (/\b(cash|change|tendered|balance\s*returned)\b/i.test(line)) return;
    const cleaned = line
      .replace(/\b\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}\b/g, ' ')
      .replace(/\b\d+(?:\.\d+)?\s*%/g, ' ');
    const decimals = cleaned.match(/\b\d{1,3}(?:,\d{2,3})+\.\d{2}\b|\b\d+\.\d{2}\b/g);
    if (!decimals) return;

    decimals.forEach(function(raw) {
      const num = Number(raw.replace(/,/g, ''));
      if (Number.isFinite(num) && num > 0 && num < 10000000) {
        decimalAmounts.push(num);
      }
    });
  });

  if (decimalAmounts.length > 0) {
    return formatAmountValue(Math.max(...decimalAmounts));
  }

  return null;
}

let isScanning = false;

scanBtn.addEventListener('click', async function() {
  if (isScanning) return;

  const file = receiptInput.files[0];
  if (!file) {
    setScanStatus('Please choose a bill photo first.', 'error');
    return;
  }

  if (file.type && !file.type.startsWith('image/')) {
    setScanStatus('Please select a valid image file (JPG, PNG, etc.).', 'error');
    return;
  }

  if (typeof Tesseract === 'undefined') {
    setScanStatus('OCR scanner failed to load. Check your internet connection and refresh.', 'error');
    return;
  }

  isScanning = true;
  scanBtn.disabled = true;
  receiptInput.disabled = true;
  setScanStatus('Loading receipt scanner...', 'loading');

  let worker = null;

  try {
    worker = await Tesseract.createWorker('eng', 1, {
      logger: function(message) {
        if (message.status === 'recognizing text') {
          const percent = Math.round((message.progress || 0) * 100);
          setScanStatus(`Scanning receipt... ${percent}%`, 'loading');
        } else if (message.status) {
          setScanStatus(`Preparing scanner (${message.status})...`, 'loading');
        }
      }
    });

    const result = await worker.recognize(file);
    const extractedText = (result && result.data && result.data.text) ? result.data.text.trim() : '';

    if (!extractedText) {
      setScanStatus('Could not read any text from this photo. Try a clearer, well-lit image.', 'error');
      return;
    }

    const foundAmount = extractTotalFromReceipt(extractedText);
    const foundDate = extractDateFromReceipt(extractedText);

    if (foundDate) {
      dateInput.value = foundDate;
    }

    if (!foundAmount) {
      if (foundDate) {
        setScanStatus(
          `Date filled (${foundDate}), but no total amount was found on this receipt. Please enter the amount manually.`,
          'error'
        );
      } else {
        setScanStatus(
          'No total amount was found on this receipt. Please enter the details manually or try a clearer photo.',
          'error'
        );
      }
      return;
    }

    amountInput.value = foundAmount;

    if (foundDate) {
      setScanStatus(
        `Scanned! Filled amount (₹${foundAmount}) and date (${foundDate}). Check and click Add Expense.`,
        'success'
      );
    } else {
      setScanStatus(
        `Scanned! Filled amount (₹${foundAmount}), but no date was found. Pick a date and click Add Expense.`,
        'success'
      );
    }
  } catch (error) {
    setScanStatus(
      'Scanning failed. Please try again with a clearer bill photo or check your internet connection.',
      'error'
    );
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch (terminateError) {
        // Ignore cleanup errors
      }
    }
    isScanning = false;
    scanBtn.disabled = false;
    receiptInput.disabled = false;
  }
});

// --- Monthly Summary, Monthly Insight, Biggest Category & Budget Progress Bar ---

function getMonthKeyFromDate(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function getCurrentMonthKey() {
  return getMonthKeyFromDate(new Date());
}

function formatMonthKeyLabel(monthKey) {
  const match = String(monthKey || '').match(/^(\d{4})-(\d{2})$/);
  if (!match) return monthKey;
  const dateObj = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return dateObj.toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric'
  });
}

function formatShortDayRange(year, monthIndex, maxDay) {
  const shortMonth = new Date(year, monthIndex, 1).toLocaleString('en-IN', {
    month: 'short'
  });
  return maxDay === 1 ? `${shortMonth} 1` : `${shortMonth} 1–${maxDay}`;
}

function getMonthToDayStats(year, monthIndex, maxDay) {
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;
  let total = 0;
  const categoryTotals = {};

  expenses.forEach(function(expense) {
    if (typeof expense.date !== 'string' || !expense.date.startsWith(monthPrefix)) return;
    const day = Number(expense.date.slice(8, 10));
    if (!Number.isInteger(day) || day < 1 || day > maxDay) return;

    const amt = Number(expense.amount) || 0;
    if (amt <= 0) return;

    total += amt;
    const cat = expense.category || 'Other';
    categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
  });

  Object.keys(categoryTotals).forEach(function(cat) {
    categoryTotals[cat] = Number(categoryTotals[cat].toFixed(2));
  });

  return {
    total: Number(total.toFixed(2)),
    categoryTotals: categoryTotals
  };
}

function formatPercentDelta(currentVal, previousVal) {
  const diff = currentVal - previousVal;
  if (Math.abs(diff) < 0.005) {
    return 'the same as';
  }
  const pct = Math.round((Math.abs(diff) / previousVal) * 100);
  if (diff > 0) {
    return `up ${pct}% vs`;
  }
  return `down ${pct}% vs`;
}

function renderMonthlyInsight(now) {
  if (!monthlyInsightEl) return;

  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const todayDay = now.getDate();

  const lastMonthDate = new Date(curYear, curMonth - 1, 1);
  const lastYear = lastMonthDate.getFullYear();
  const lastMonth = lastMonthDate.getMonth();
  const daysInLastMonth = new Date(lastYear, lastMonth + 1, 0).getDate();
  const lastMonthCutoffDay = Math.min(todayDay, daysInLastMonth);

  const curStats = getMonthToDayStats(curYear, curMonth, todayDay);
  const lastStats = getMonthToDayStats(lastYear, lastMonth, lastMonthCutoffDay);

  const curRange = formatShortDayRange(curYear, curMonth, todayDay);
  const lastRange = formatShortDayRange(lastYear, lastMonth, lastMonthCutoffDay);

  // Find biggest category for this month up to today
  const curCatEntries = Object.entries(curStats.categoryTotals);
  let topCategories = [];
  let topCatAmount = 0;

  if (curCatEntries.length > 0) {
    curCatEntries.forEach(function(entry) {
      if (entry[1] > topCatAmount) {
        topCatAmount = entry[1];
      }
    });
    topCategories = curCatEntries
      .filter(function(entry) {
        return Math.abs(entry[1] - topCatAmount) < 0.001;
      })
      .map(function(entry) {
        return entry[0];
      });
  }

  let bodyText = '';

  if (curStats.total === 0 && lastStats.total === 0) {
    bodyText = `No spending recorded for ${curRange} or ${lastRange} yet.`;
  } else if (lastStats.total === 0) {
    const topLabel = topCategories.join(' & ');
    bodyText = `Spent ₹${formatAmountValue(curStats.total)} in ${curRange}; last month (${lastRange}) has no data to compare. Biggest category so far: ${topLabel} (₹${formatAmountValue(topCatAmount)}).`;
  } else if (curStats.total === 0) {
    bodyText = `Spent ₹0 in ${curRange} (down 100% vs ₹${formatAmountValue(lastStats.total)} in ${lastRange}). No category spending recorded this month yet.`;
  } else {
    const overallDelta = formatPercentDelta(curStats.total, lastStats.total);
    const overallPart = `Spent ₹${formatAmountValue(curStats.total)} in ${curRange} (${overallDelta} ₹${formatAmountValue(lastStats.total)} in ${lastRange}).`;

    const catComparisons = topCategories.map(function(cat) {
      const prevAmt = lastStats.categoryTotals[cat] || 0;
      if (prevAmt === 0) {
        return `${cat} is ₹${formatAmountValue(topCatAmount)} (no ${cat} data in ${lastRange})`;
      }
      const catDelta = formatPercentDelta(topCatAmount, prevAmt);
      return `${cat} is ₹${formatAmountValue(topCatAmount)} (${catDelta} ₹${formatAmountValue(prevAmt)})`;
    });

    const catHeading = topCategories.length > 1 ? 'Biggest categories:' : 'Biggest category:';
    bodyText = `${overallPart} ${catHeading} ${catComparisons.join('; ')}.`;
  }

  monthlyInsightEl.textContent = '';
  const labelSpan = document.createElement('span');
  labelSpan.className = 'monthly-insight-label';
  labelSpan.textContent = 'Monthly insight: ';

  const textNode = document.createTextNode(bodyText);
  monthlyInsightEl.appendChild(labelSpan);
  monthlyInsightEl.appendChild(textNode);
}

function loadBudget() {
  try {
    const saved = localStorage.getItem(BUDGET_STORAGE_KEY);
    if (!saved) return null;

    const parsed = Number(saved);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch (error) {
    return null;
  }
}

function saveBudget(value) {
  try {
    if (value === null) {
      localStorage.removeItem(BUDGET_STORAGE_KEY);
    } else {
      localStorage.setItem(BUDGET_STORAGE_KEY, String(value));
    }
  } catch (error) {
    // Ignore storage write errors
  }
}

function setBudgetStatus(message, type) {
  if (!budgetStatus) return;
  budgetStatus.textContent = message;
  budgetStatus.className = type ? `budget-status ${type}` : 'budget-status';
}

function updateBudgetBar(percentWidth, stateClass, badgeText, ariaPercent) {
  const clamped = Math.max(0, Math.min(100, percentWidth));
  if (budgetProgressBar) {
    budgetProgressBar.style.width = `${clamped}%`;
    budgetProgressBar.className = stateClass ? `progress-fill ${stateClass}` : 'progress-fill';
  }
  if (budgetProgressTrack) {
    budgetProgressTrack.setAttribute('aria-valuenow', String(Math.max(0, Math.round(ariaPercent))));
  }
  if (budgetPercentBadge) {
    budgetPercentBadge.textContent = badgeText;
    budgetPercentBadge.className = `pill budget-badge ${stateClass || 'neutral'}`;
  }
}

let monthlyBudget = loadBudget();
if (monthlyBudget !== null && budgetInput) {
  budgetInput.value = monthlyBudget;
}

function updateMonthlySummary() {
  const now = new Date();
  const currentMonthKey = getCurrentMonthKey();

  if (currentMonthLabel) {
    currentMonthLabel.textContent = now.toLocaleString('en-IN', {
      month: 'long',
      year: 'numeric'
    });
  }

  let monthTotal = 0;
  let monthItemCount = 0;
  const categoryTotals = {};

  expenses.forEach(function(expense) {
    if (typeof expense.date === 'string' && expense.date.startsWith(currentMonthKey)) {
      const amt = Number(expense.amount) || 0;
      monthTotal += amt;
      monthItemCount += 1;
      categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + amt;
    }
  });

  const cleanMonthTotal = Number(monthTotal.toFixed(2));
  if (monthlyTotalEl) {
    monthlyTotalEl.textContent = formatAmountValue(cleanMonthTotal);
  }
  if (monthCountEl) {
    monthCountEl.textContent =
      monthItemCount === 1
        ? '1 expense this month'
        : `${monthItemCount} expenses this month`;
  }

  // Find the biggest category for this month
  const categories = Object.entries(categoryTotals);
  if (categories.length === 0) {
    if (biggestCategoryEl) biggestCategoryEl.textContent = 'None';
    if (biggestCategorySubEl) biggestCategorySubEl.textContent = 'No spending recorded this month';
  } else {
    let maxAmount = 0;
    categories.forEach(function(entry) {
      if (entry[1] > maxAmount) {
        maxAmount = entry[1];
      }
    });

    const topCategories = categories
      .filter(function(entry) {
        return Math.abs(entry[1] - maxAmount) < 0.001;
      })
      .map(function(entry) {
        return entry[0];
      });

    const sharePercent = cleanMonthTotal > 0 ? Math.round((maxAmount / cleanMonthTotal) * 100) : 0;
    if (biggestCategoryEl) biggestCategoryEl.textContent = topCategories.join(', ');
    if (biggestCategorySubEl) {
      biggestCategorySubEl.textContent = `₹${formatAmountValue(maxAmount)} (${sharePercent}% of this month)`;
    }
  }

  renderMonthlyInsight(now);

  // Update monthly budget progress bar & warnings
  if (monthlyBudget === null) {
    updateBudgetBar(0, 'neutral', 'Not Set', 0);
    setBudgetStatus('Set a monthly budget to track progress and spending alerts.', 'neutral');
    return;
  }

  const ratio = cleanMonthTotal / monthlyBudget;
  const exactPercent = ratio * 100;

  if (cleanMonthTotal > monthlyBudget) {
    const overBy = formatAmountValue(cleanMonthTotal - monthlyBudget);
    const percent = Math.round(exactPercent);
    updateBudgetBar(100, 'over', `${percent}% Used`, percent);
    setBudgetStatus(
      `Over budget! Spent ₹${formatAmountValue(cleanMonthTotal)} of ₹${formatAmountValue(monthlyBudget)} (₹${overBy} over).`,
      'over'
    );
  } else if (ratio >= 0.8) {
    const left = formatAmountValue(monthlyBudget - cleanMonthTotal);
    const percent = Math.round(exactPercent);
    updateBudgetBar(exactPercent, 'warning', `${percent}% Used`, percent);
    setBudgetStatus(
      `Warning: Reached ${percent}% of your ₹${formatAmountValue(monthlyBudget)} budget (₹${left} left).`,
      'warning'
    );
  } else {
    const left = formatAmountValue(monthlyBudget - cleanMonthTotal);
    const percent = Math.floor(exactPercent);
    updateBudgetBar(exactPercent, 'ok', `${percent}% Used`, percent);
    setBudgetStatus(
      `On track: ₹${formatAmountValue(cleanMonthTotal)} of ₹${formatAmountValue(monthlyBudget)} used (₹${left} left).`,
      'ok'
    );
  }
}

budgetForm.addEventListener('submit', function(event) {
  event.preventDefault();

  const rawValue = budgetInput.value.trim();
  if (!rawValue) {
    monthlyBudget = null;
    saveBudget(null);
    updateMonthlySummary();
    return;
  }

  const numericValue = Number(rawValue);
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    setBudgetStatus('Please enter a budget greater than 0.', 'over');
    return;
  }

  monthlyBudget = Number(numericValue.toFixed(2));
  saveBudget(monthlyBudget);
  updateMonthlySummary();
});

// --- Spending Charts (Plain HTML/CSS/JS) ---

function renderCategoryChart() {
  if (!categoryChartEl) return;

  const now = new Date();
  const currentMonthKey = getMonthKeyFromDate(now);
  const monthLabel = now.toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric'
  });

  if (categoryChartMonthEl) {
    categoryChartMonthEl.textContent = monthLabel;
  }

  const totals = {
    Food: 0,
    Transport: 0,
    Shopping: 0,
    Other: 0
  };
  let monthTotal = 0;

  expenses.forEach(function(expense) {
    if (typeof expense.date === 'string' && expense.date.startsWith(currentMonthKey)) {
      const amt = Number(expense.amount) || 0;
      if (amt <= 0) return;
      const bucket = Object.prototype.hasOwnProperty.call(totals, expense.category)
        ? expense.category
        : 'Other';
      totals[bucket] += amt;
      monthTotal += amt;
    }
  });

  categoryChartEl.textContent = '';

  if (monthTotal <= 0) {
    const emptyNote = document.createElement('p');
    emptyNote.className = 'chart-empty';
    emptyNote.textContent = `No expenses recorded for ${monthLabel} yet. Add an entry to see your category breakdown.`;
    categoryChartEl.appendChild(emptyNote);
    return;
  }

  const barsContainer = document.createElement('div');
  barsContainer.className = 'category-bars';

  CHART_CATEGORIES.forEach(function(category) {
    const amount = Number(totals[category].toFixed(2));
    const exactPercent = (amount / monthTotal) * 100;
    const displayPercent =
      amount > 0 && exactPercent < 1 ? '<1%' : `${Math.round(exactPercent)}%`;
    const catClass = getCategoryClass(category);

    const row = document.createElement('div');
    row.className = 'category-bar-row';

    const meta = document.createElement('div');
    meta.className = 'category-bar-meta';

    const nameSpan = document.createElement('span');
    nameSpan.className = `category-bar-name ${catClass}`;
    nameSpan.textContent = category;

    const statsSpan = document.createElement('span');
    statsSpan.className = 'category-bar-stats';
    statsSpan.textContent = `₹${formatAmountValue(amount)}`;

    const pctSpan = document.createElement('span');
    pctSpan.className = 'category-bar-pct';
    pctSpan.textContent = `(${displayPercent})`;

    statsSpan.appendChild(pctSpan);
    meta.appendChild(nameSpan);
    meta.appendChild(statsSpan);

    const track = document.createElement('div');
    track.className = 'category-bar-track';
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', `${category} spending: ₹${formatAmountValue(amount)} (${displayPercent})`);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(Math.round(exactPercent)));

    const fill = document.createElement('div');
    fill.className = `category-bar-fill ${catClass}`;
    fill.style.width = `${Math.max(0, Math.min(100, exactPercent))}%`;

    track.appendChild(fill);
    row.appendChild(meta);
    row.appendChild(track);
    barsContainer.appendChild(row);
  });

  categoryChartEl.appendChild(barsContainer);
}

function renderSixMonthChart() {
  if (!monthlyTrendChartEl) return;

  const now = new Date();
  const months = [];
  const monthLookup = {};

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = getMonthKeyFromDate(d);
    const entry = {
      key: key,
      shortMonth: d.toLocaleString('en-IN', { month: 'short' }),
      fullLabel: d.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
      shortYear: `'${String(d.getFullYear()).slice(-2)}`,
      isCurrent: i === 0,
      total: 0
    };
    months.push(entry);
    monthLookup[key] = entry;
  }

  expenses.forEach(function(expense) {
    if (typeof expense.date !== 'string' || expense.date.length < 7) return;
    const key = expense.date.slice(0, 7);
    if (monthLookup[key]) {
      const amt = Number(expense.amount) || 0;
      if (amt > 0) {
        monthLookup[key].total += amt;
      }
    }
  });

  let maxTotal = 0;
  months.forEach(function(item) {
    item.total = Number(item.total.toFixed(2));
    if (item.total > maxTotal) {
      maxTotal = item.total;
    }
  });

  monthlyTrendChartEl.textContent = '';

  if (maxTotal <= 0) {
    const emptyNote = document.createElement('p');
    emptyNote.className = 'chart-empty';
    emptyNote.textContent = 'No expenses recorded in the last 6 months yet. Your 6-month trend will appear here as you add entries.';
    monthlyTrendChartEl.appendChild(emptyNote);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'month-bars-grid';

  months.forEach(function(item) {
    const col = document.createElement('div');
    col.className = item.isCurrent ? 'month-bar-col is-current' : 'month-bar-col';
    col.title = `${item.fullLabel}: ₹${formatAmountValue(item.total)}`;

    const valueEl = document.createElement('span');
    valueEl.className = item.total > 0 ? 'month-bar-value' : 'month-bar-value is-zero';
    valueEl.textContent = item.total > 0 ? formatCompactRupee(item.total) : '₹0';

    const slot = document.createElement('div');
    slot.className = 'month-bar-slot';

    const bar = document.createElement('div');
    bar.className = 'month-bar-fill';
    const heightPercent = item.total > 0 ? Math.max(4, (item.total / maxTotal) * 100) : 0;
    bar.style.height = `${heightPercent}%`;
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', `${item.fullLabel}: ₹${formatAmountValue(item.total)}`);

    slot.appendChild(bar);

    const labelEl = document.createElement('span');
    labelEl.className = 'month-bar-label';
    labelEl.textContent = item.shortMonth;

    const yearEl = document.createElement('span');
    yearEl.className = 'month-bar-year';
    yearEl.textContent = item.shortYear;

    labelEl.appendChild(yearEl);

    col.appendChild(valueEl);
    col.appendChild(slot);
    col.appendChild(labelEl);
    grid.appendChild(col);
  });

  monthlyTrendChartEl.appendChild(grid);
}

function renderCharts() {
  renderCategoryChart();
  renderSixMonthChart();
}

// --- Ask Your Expenses (Rule-Based Ledger Q&A, No Guessing) ---

function getExpensesForScope(timeframe) {
  const now = new Date();

  if (timeframe === 'today') {
    const todayStr = formatDate(now);
    return {
      label: `today (${todayStr})`,
      items: expenses.filter(function(expense) {
        return expense.date === todayStr;
      })
    };
  }

  if (timeframe === 'this_week') {
    const diffToMonday = (now.getDay() + 6) % 7;
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
    const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
    const startStr = formatDate(weekStart);
    const endStr = formatDate(weekEnd);
    const shortStart = weekStart.toLocaleString('en-IN', { day: 'numeric', month: 'short' });
    const shortEnd = weekEnd.toLocaleString('en-IN', { day: 'numeric', month: 'short' });

    return {
      label: `this week (${shortStart} – ${shortEnd})`,
      items: expenses.filter(function(expense) {
        return typeof expense.date === 'string' && expense.date >= startStr && expense.date <= endStr;
      })
    };
  }

  if (timeframe === 'this_month') {
    const monthKey = getMonthKeyFromDate(now);
    return {
      label: `in ${formatMonthKeyLabel(monthKey)}`,
      items: expenses.filter(function(expense) {
        return typeof expense.date === 'string' && expense.date.startsWith(monthKey);
      })
    };
  }

  if (timeframe === 'last_month') {
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const monthKey = getMonthKeyFromDate(lastMonthDate);
    return {
      label: `in ${formatMonthKeyLabel(monthKey)}`,
      items: expenses.filter(function(expense) {
        return typeof expense.date === 'string' && expense.date.startsWith(monthKey);
      })
    };
  }

  return {
    label: 'across all saved expenses',
    items: expenses.slice()
  };
}

function detectAskTimeframe(q) {
  const found = [];
  if (/\btoday\b/.test(q)) found.push('today');
  if (/\bthis\s+week\b/.test(q)) found.push('this_week');
  if (/\b(this\s+month|current\s+month)\b/.test(q)) found.push('this_month');
  if (/\b(last\s+month|previous\s+month)\b/.test(q)) found.push('last_month');

  if (found.length > 1) return 'ambiguous';
  return found.length === 1 ? found[0] : null;
}

function detectAskCategory(q) {
  const found = [];
  if (/\bfood\b/.test(q)) found.push('Food');
  if (/\btransport\b/.test(q)) found.push('Transport');
  if (/\bshopping\b/.test(q)) found.push('Shopping');

  const isOtherCategory =
    q === 'other' ||
    /\b(on|in|for)\s+other\b/.test(q) ||
    /\bcategory\s+other\b/.test(q) ||
    /\bother\s+(category|spending|spend|spent|expense|expenses|total|today|this\s+week|this\s+month|last\s+month)\b/.test(q);
  if (isOtherCategory) found.push('Other');

  if (found.length > 1) return 'ambiguous';
  return found.length === 1 ? found[0] : null;
}

function hasUnsupportedQuestionElements(q) {
  // Reject timeframes not supported so we never guess
  const unsupportedTimePattern = /\b(yesterday|tomorrow|last\s+week|previous\s+week|next\s+week|next\s+month|this\s+year|last\s+year|next\s+year|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b/;
  if (unsupportedTimePattern.test(q)) return true;

  // Reject metrics/actions not supported so we never guess
  const unsupportedMetricPattern = /\b(smallest|lowest|cheapest|minimum|min|average|avg|mean|median|predict|forecast|compare|comparison|weather|delete|remove|edit|add)\b/;
  if (unsupportedMetricPattern.test(q)) return true;

  // Reject unrecognized subjects after "on" or "for" (e.g. "how much on pizza?")
  const allowedAfterPreposition = new Set([
    'food', 'transport', 'shopping', 'other',
    'today', 'this', 'last', 'current', 'previous',
    'my', 'the', 'a', 'an', 'all',
    'category', 'categories', 'expense', 'expenses',
    'budget', 'spending', 'total', 'month', 'week'
  ]);
  const prepMatches = q.matchAll(/\b(?:on|for)\s+([a-z0-9]+)\b/g);
  for (const match of prepMatches) {
    if (!allowedAfterPreposition.has(match[1])) {
      return true;
    }
  }

  return false;
}

function answerExpenseQuestion(rawQuestion) {
  const q = rawQuestion
    .toLowerCase()
    .replace(/[?!.,'’"]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!q || hasUnsupportedQuestionElements(q)) {
    return { understood: false };
  }

  const timeframe = detectAskTimeframe(q);
  const category = detectAskCategory(q);

  if (timeframe === 'ambiguous' || category === 'ambiguous') {
    return { understood: false };
  }

  const hasBudgetWord = /\bbudget\b/.test(q);
  const hasSuperlative = /\b(biggest|largest|highest|top|most|maximum|max)\b/.test(q);
  const hasCategoryWord = /\b(category|categories)\b/.test(q);
  const hasExpenseWord = /\b(expense|expenses|purchase|purchases|item|items|transaction|transactions|bill|bills|spend|spending)\b/.test(q);
  const hasSpendQueryWord = /\b(spend|spent|spending|total|much|cost|paid|expense|expenses|summary|show)\b/.test(q);

  // Percentage of the monthly budget used (total or one category)
  if (hasBudgetWord && /(%|\bpercent(age)?\b)/.test(q)) {
    if (timeframe !== null && timeframe !== 'this_month') {
      return { understood: false };
    }
    if (monthlyBudget === null) {
      return { understood: true, text: 'No monthly budget is set yet, so I cannot calculate a percentage.' };
    }
    const used = getExpensesForScope('this_month').items
      .filter(function(item) { return category === null || item.category === category; })
      .reduce(function(sum, item) { return sum + (Number(item.amount) || 0); }, 0);
    const pct = Number(((used / monthlyBudget) * 100).toFixed(1));
    return {
      understood: true,
      text: `You used ${pct}% of your ₹${formatAmountValue(monthlyBudget)} budget${category ? ' on ' + category : ''} this month (₹${formatAmountValue(used)}).`
    };
  }

  // 1. Budget left
  if (hasBudgetWord) {
    const validBudgetIntent =
      q === 'budget' ||
      /\b(left|remain|remaining|balance|available|status|much|my|over|under|check)\b/.test(q);

    if (!validBudgetIntent || category !== null || (timeframe !== null && timeframe !== 'this_month')) {
      return { understood: false };
    }

    if (monthlyBudget === null) {
      return {
        understood: true,
        text: 'No monthly budget is set yet. Enter a monthly budget in the Monthly Summary above to track how much is left.'
      };
    }

    const monthScope = getExpensesForScope('this_month');
    const monthTotal = monthScope.items.reduce(function(sum, item) {
      return sum + (Number(item.amount) || 0);
    }, 0);
    const cleanTotal = Number(monthTotal.toFixed(2));
    const diff = Number((monthlyBudget - cleanTotal).toFixed(2));

    if (diff < 0) {
      return {
        understood: true,
        text: `No budget left ${monthScope.label}. You are ₹${formatAmountValue(Math.abs(diff))} over your ₹${formatAmountValue(monthlyBudget)} budget (spent ₹${formatAmountValue(cleanTotal)}).`
      };
    }

    return {
      understood: true,
      text: `You have ₹${formatAmountValue(diff)} left in your ₹${formatAmountValue(monthlyBudget)} monthly budget ${monthScope.label} (spent ₹${formatAmountValue(cleanTotal)} so far).`
    };
  }

  // 2. Biggest category
  if (hasSuperlative && hasCategoryWord) {
    if (category !== null) {
      return { understood: false };
    }

    const scope = getExpensesForScope(timeframe);
    if (scope.items.length === 0) {
      return {
        understood: true,
        text: `No expenses recorded ${scope.label}, so there is no biggest category yet.`
      };
    }

    const catTotals = {};
    let scopeTotal = 0;
    scope.items.forEach(function(item) {
      const amt = Number(item.amount) || 0;
      const cat = item.category || 'Other';
      catTotals[cat] = (catTotals[cat] || 0) + amt;
      scopeTotal += amt;
    });

    let maxAmt = 0;
    Object.values(catTotals).forEach(function(val) {
      if (val > maxAmt) maxAmt = val;
    });

    const winners = Object.entries(catTotals)
      .filter(function(entry) {
        return Math.abs(entry[1] - maxAmt) < 0.001;
      })
      .map(function(entry) {
        return entry[0];
      });

    const sharePct = scopeTotal > 0 ? Math.round((maxAmt / scopeTotal) * 100) : 0;
    if (winners.length > 1) {
      return {
        understood: true,
        text: `Your biggest categories ${scope.label} are tied between ${winners.join(' and ')} at ₹${formatAmountValue(maxAmt)} each (${sharePct}% of ₹${formatAmountValue(scopeTotal)}).`
      };
    }

    return {
      understood: true,
      text: `Your biggest category ${scope.label} is ${winners[0]} with ₹${formatAmountValue(maxAmt)} (${sharePct}% of ₹${formatAmountValue(scopeTotal)}).`
    };
  }

  // 3. Biggest expense
  if (hasSuperlative && hasExpenseWord && !hasCategoryWord) {
    const scope = getExpensesForScope(timeframe);
    const matching = category
      ? scope.items.filter(function(item) {
          return item.category === category;
        })
      : scope.items;

    const scopeText = category ? `in ${category} ${scope.label}` : scope.label;

    if (matching.length === 0) {
      return {
        understood: true,
        text: `No expenses found ${scopeText}.`
      };
    }

    let maxAmt = 0;
    matching.forEach(function(item) {
      const amt = Number(item.amount) || 0;
      if (amt > maxAmt) maxAmt = amt;
    });

    const topItems = matching.filter(function(item) {
      return Math.abs((Number(item.amount) || 0) - maxAmt) < 0.001;
    });

    const formatItem = function(item) {
      const name = item.description ? item.description : (item.category || 'Expense');
      return `${name} (${item.category || 'Other'}, ${item.date || 'no date'})`;
    };

    if (topItems.length === 1) {
      return {
        understood: true,
        text: `Your biggest expense ${scopeText} is ₹${formatAmountValue(maxAmt)} — ${formatItem(topItems[0])}.`
      };
    }

    const listed = topItems.map(formatItem).join('; ');
    return {
      understood: true,
      text: `Your biggest expenses ${scopeText} are tied at ₹${formatAmountValue(maxAmt)}: ${listed}.`
    };
  }

  // 4. Spending in a category (overall or within a supported timeframe)
  if (category !== null) {
    const shortCatQuery =
      q === category.toLowerCase() ||
      q === `${category.toLowerCase()} today` ||
      q === `${category.toLowerCase()} this week` ||
      q === `${category.toLowerCase()} this month` ||
      q === `${category.toLowerCase()} last month`;

    if (!hasSpendQueryWord && !shortCatQuery) {
      return { understood: false };
    }

    const scope = getExpensesForScope(timeframe);
    const matching = scope.items.filter(function(item) {
      return item.category === category;
    });

    const total = matching.reduce(function(sum, item) {
      return sum + (Number(item.amount) || 0);
    }, 0);

    if (matching.length === 0) {
      return {
        understood: true,
        text: `You spent ₹0 on ${category} ${scope.label} (no matching expenses).`
      };
    }

    const countText = matching.length === 1 ? '1 expense' : `${matching.length} expenses`;
    return {
      understood: true,
      text: `You spent ₹${formatAmountValue(total)} on ${category} ${scope.label} across ${countText}.`
    };
  }

  // 5. Total spent today, this week, this month, or last month
  if (timeframe !== null) {
    const exactTimeOnly =
      q === 'today' ||
      q === 'this week' ||
      q === 'this month' ||
      q === 'last month';

    if (!hasSpendQueryWord && !exactTimeOnly) {
      return { understood: false };
    }

    const scope = getExpensesForScope(timeframe);
    const total = scope.items.reduce(function(sum, item) {
      return sum + (Number(item.amount) || 0);
    }, 0);

    if (scope.items.length === 0) {
      return {
        understood: true,
        text: `You spent ₹0 ${scope.label} (no expenses recorded).`
      };
    }

    const countText = scope.items.length === 1 ? '1 expense' : `${scope.items.length} expenses`;
    return {
      understood: true,
      text: `You spent ₹${formatAmountValue(total)} ${scope.label} across ${countText}.`
    };
  }

  return { understood: false };
}

function appendAskMessage(role, text, showExamples) {
  if (!askMessagesEl) return;

  const wrapper = document.createElement('div');
  if (role === 'user') {
    wrapper.className = 'ask-msg ask-msg-user';
  } else if (role === 'unknown') {
    wrapper.className = 'ask-msg ask-msg-unknown';
  } else {
    wrapper.className = 'ask-msg ask-msg-bot';
  }

  const roleLabel = document.createElement('span');
  roleLabel.className = 'ask-msg-role';
  roleLabel.textContent = role === 'user' ? 'You' : 'Ledger';

  const textEl = document.createElement('p');
  textEl.className = 'ask-msg-text';
  textEl.textContent = text;

  wrapper.appendChild(roleLabel);
  wrapper.appendChild(textEl);

  if (showExamples) {
    const exWrap = document.createElement('div');
    exWrap.className = 'ask-msg-examples';

    ASK_EXAMPLE_QUESTIONS.forEach(function(exampleQ) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ask-chip';
      btn.setAttribute('data-question', exampleQ);
      btn.textContent = exampleQ;
      exWrap.appendChild(btn);
    });

    wrapper.appendChild(exWrap);
  }

  askMessagesEl.appendChild(wrapper);
  askMessagesEl.scrollTop = askMessagesEl.scrollHeight;
}

function submitAskQuestion(questionText) {
  const cleaned = String(questionText || '').trim();
  if (!cleaned) return;

  appendAskMessage('user', cleaned, false);

  const result = answerExpenseQuestion(cleaned);
  if (result.understood) {
    appendAskMessage('bot', result.text, false);
  } else {
    appendAskMessage(
      'unknown',
      'I did not understand that question. I only answer directly from your saved expenses and budget—try one of these examples:',
      true
    );
  }
}

if (askMessagesEl) {
  appendAskMessage(
    'bot',
    'Ask about your saved spending—today, this week, this month, last month, a category, biggest expense, biggest category, or budget left. Click an example above or type below.',
    false
  );
}

if (askForm && askInput) {
  askForm.addEventListener('submit', function(event) {
    event.preventDefault();
    const question = askInput.value.trim();
    if (!question) return;
    askInput.value = '';
    submitAskQuestion(question);
  });
}

function handleExampleChipClick(event) {
  const chip = event.target.closest('.ask-chip');
  if (!chip) return;
  const question = chip.getAttribute('data-question') || chip.textContent;
  submitAskQuestion(question);
}

if (askExamplesEl) {
  askExamplesEl.addEventListener('click', handleExampleChipClick);
}

if (askMessagesEl) {
  askMessagesEl.addEventListener('click', handleExampleChipClick);
}

// --- Unusual Expense Check ---

// Check if an expense is more than 2x the average of at least 3 other expenses in the same category
function checkUnusualExpense(amount, category, excludeId) {
  const otherExpenses = expenses.filter(function(expense) {
    return expense.category === category && expense.id !== excludeId;
  });

  if (otherExpenses.length < 3) {
    return null;
  }

  const sum = otherExpenses.reduce(function(total, expense) {
    return total + (Number(expense.amount) || 0);
  }, 0);
  const average = sum / otherExpenses.length;

  if (average > 0 && amount > average * 2 + 1e-9) {
    return {
      average: average,
      count: otherExpenses.length
    };
  }

  return null;
}

// Load saved expenses from localStorage (or start with an empty array)
function loadExpenses() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

// Save the expenses array to localStorage
function saveExpenses() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch (error) {
    // Ignore storage write errors
  }
}

// Array to store all expenses and the trained Naive Bayes model
let expenses = loadExpenses();
let classifierModel = trainClassifier(expenses);
// Holds the ID of the expense being edited (null means adding a new one)
let editingId = null;
// Tracks the ID of the expense that last triggered an unusual-spend warning
let flaggedExpenseId = null;

function setFormMode(isEditing) {
  if (formHeading) {
    formHeading.textContent = isEditing ? 'Edit Expense' : 'Add Expense';
  }
  if (formModeTag) {
    formModeTag.textContent = isEditing ? 'Editing Saved Item' : 'Manual / Review';
    formModeTag.classList.toggle('is-editing', isEditing);
  }
  if (submitBtn) {
    submitBtn.textContent = isEditing ? 'Update Expense' : 'Add Expense';
  }
  if (cancelEditBtn) {
    cancelEditBtn.hidden = !isEditing;
  }
}

function cancelEdit() {
  editingId = null;
  setFormMode(false);
  form.reset();
  suggestionHint.textContent = '';
  setQuickFillError('');
}

if (cancelEditBtn) {
  cancelEditBtn.addEventListener('click', cancelEdit);
}

form.addEventListener('submit', function(event) {
  event.preventDefault();

  const amount = Number(amountInput.value);
  const description = descriptionInput.value.trim();
  const category = categoryInput.value;
  const date = dateInput.value;

  if (!Number.isFinite(amount) || amount <= 0 || !category || !date) {
    return;
  }

  // Compare against other expenses in the same category before saving
  const unusualInfo = checkUnusualExpense(amount, category, editingId);
  let savedId = null;

  if (editingId !== null) {
    savedId = editingId;
    // Update the existing expense instead of adding a copy
    expenses = expenses.map(function(expense) {
      if (expense.id === editingId) {
        return {
          id: expense.id,
          amount: amount,
          description: description,
          category: category,
          date: date
        };
      }
      return expense;
    });

    editingId = null;
    setFormMode(false);
  } else {
    // Create a new expense object with a unique ID
    savedId = Date.now();
    const newExpense = {
      id: savedId,
      amount: amount,
      description: description,
      category: category,
      date: date
    };
    expenses.push(newExpense);
  }

  saveExpenses();
  classifierModel = trainClassifier(expenses);
  renderExpenses();
  form.reset();
  quickInput.value = '';
  receiptInput.value = '';
  suggestionHint.textContent = '';
  setQuickFillError('');
  setScanStatus('', '');

  if (unusualInfo) {
    flaggedExpenseId = savedId;
    setUnusualWarning(
      `Warning: ₹${formatAmountValue(amount)} in ${category} was saved, but it is more than 2× your average of ₹${formatAmountValue(unusualInfo.average)} across ${unusualInfo.count} other ${category} expenses.`
    );
  } else {
    flaggedExpenseId = null;
    setUnusualWarning('');
  }
});

function getCategoryClass(category) {
  const key = String(category || 'other').toLowerCase();
  if (key === 'food') return 'cat-food';
  if (key === 'transport') return 'cat-transport';
  if (key === 'shopping') return 'cat-shopping';
  return 'cat-other';
}

// --- Expense Search & Filter Helpers ---

function syncMonthFilterOptions() {
  if (!filterMonthSelect) return;

  const previousValue = filterMonthSelect.value;
  const monthSet = new Set();

  expenses.forEach(function(expense) {
    if (typeof expense.date === 'string' && /^\d{4}-\d{2}/.test(expense.date)) {
      monthSet.add(expense.date.slice(0, 7));
    }
  });

  if (previousValue && /^\d{4}-\d{2}$/.test(previousValue)) {
    monthSet.add(previousValue);
  }

  const sortedMonths = Array.from(monthSet).sort(function(a, b) {
    return b.localeCompare(a);
  });

  filterMonthSelect.textContent = '';

  const allOption = document.createElement('option');
  allOption.value = '';
  allOption.textContent = 'All Months';
  filterMonthSelect.appendChild(allOption);

  sortedMonths.forEach(function(monthKey) {
    const opt = document.createElement('option');
    opt.value = monthKey;
    opt.textContent = formatMonthKeyLabel(monthKey);
    filterMonthSelect.appendChild(opt);
  });

  filterMonthSelect.value = previousValue;
}

function getActiveFilters() {
  return {
    query: filterSearchInput ? filterSearchInput.value.trim().toLowerCase() : '',
    category: filterCategorySelect ? filterCategorySelect.value : '',
    month: filterMonthSelect ? filterMonthSelect.value : ''
  };
}

function hasActiveFilters(filters) {
  return Boolean(filters.query || filters.category || filters.month);
}

function getFilteredExpenses(filters) {
  return expenses.filter(function(expense) {
    if (filters.query) {
      const desc = String(expense.description || '').toLowerCase();
      if (!desc.includes(filters.query)) {
        return false;
      }
    }

    if (filters.category && expense.category !== filters.category) {
      return false;
    }

    if (filters.month) {
      if (typeof expense.date !== 'string' || !expense.date.startsWith(filters.month)) {
        return false;
      }
    }

    return true;
  });
}

function renderExpenseList() {
  const filters = getActiveFilters();
  const filtersActive = hasActiveFilters(filters);
  const filteredExpenses = getFilteredExpenses(filters);

  if (clearFiltersBtn) {
    clearFiltersBtn.disabled = !filtersActive;
  }

  expenseList.textContent = '';
  let filteredTotal = 0;

  if (expenses.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'empty-state';
    emptyItem.textContent = 'No expenses yet. Use Quick Fill, Receipt Scanner, or the form above to add one.';
    expenseList.appendChild(emptyItem);
  } else if (filteredExpenses.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'empty-state';
    emptyItem.textContent = 'No expenses match your current filters. Try adjusting or clearing filters.';
    expenseList.appendChild(emptyItem);
  } else {
    filteredExpenses.forEach(function(expense) {
      filteredTotal += Number(expense.amount) || 0;

      const listItem = document.createElement('li');
      listItem.className = 'expense-item';

      const mainDiv = document.createElement('div');
      mainDiv.className = 'expense-main';

      const badge = document.createElement('span');
      badge.className = `category-badge ${getCategoryClass(expense.category)}`;
      badge.textContent = expense.category || 'Other';

      const metaDiv = document.createElement('div');
      metaDiv.className = 'expense-meta';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'expense-title';
      titleSpan.textContent = expense.description ? expense.description : (expense.category || 'Expense');

      const dateSpan = document.createElement('span');
      dateSpan.className = 'expense-date';
      dateSpan.textContent = expense.date || '';

      metaDiv.appendChild(titleSpan);
      metaDiv.appendChild(dateSpan);

      mainDiv.appendChild(badge);
      mainDiv.appendChild(metaDiv);

      const rightDiv = document.createElement('div');
      rightDiv.className = 'expense-right';

      const amountSpan = document.createElement('span');
      amountSpan.className = 'expense-amount';
      amountSpan.textContent = `₹${formatAmountValue(Number(expense.amount) || 0)}`;

      const actionsDiv = document.createElement('div');
      actionsDiv.className = 'actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.textContent = 'Edit';
      editBtn.className = 'edit-btn';
      editBtn.addEventListener('click', function() {
        startEdit(expense.id);
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.textContent = 'Delete';
      deleteBtn.className = 'delete-btn';
      deleteBtn.addEventListener('click', function() {
        deleteExpense(expense.id);
      });

      actionsDiv.appendChild(editBtn);
      actionsDiv.appendChild(deleteBtn);

      rightDiv.appendChild(amountSpan);
      rightDiv.appendChild(actionsDiv);

      listItem.appendChild(mainDiv);
      listItem.appendChild(rightDiv);
      expenseList.appendChild(listItem);
    });
  }

  if (filteredSummaryEl) {
    const countLabel =
      filteredExpenses.length === 1
        ? '1 expense'
        : `${filteredExpenses.length} expenses`;
    const totalLabel = `₹${formatAmountValue(filteredTotal)}`;

    filteredSummaryEl.textContent = '';

    const prefix = document.createTextNode(filtersActive ? 'Filtered results: ' : 'Showing: ');
    const countStrong = document.createElement('strong');
    countStrong.textContent = countLabel;

    const middle = document.createTextNode(
      filtersActive ? ` (of ${expenses.length}) — Filtered Total: ` : ' — Total: '
    );
    const totalStrong = document.createElement('strong');
    totalStrong.textContent = totalLabel;

    filteredSummaryEl.appendChild(prefix);
    filteredSummaryEl.appendChild(countStrong);
    filteredSummaryEl.appendChild(middle);
    filteredSummaryEl.appendChild(totalStrong);
  }
}

if (filterSearchInput) {
  filterSearchInput.addEventListener('input', renderExpenseList);
}

if (filterCategorySelect) {
  filterCategorySelect.addEventListener('change', renderExpenseList);
}

if (filterMonthSelect) {
  filterMonthSelect.addEventListener('change', renderExpenseList);
}

function clearFilters() {
  if (filterSearchInput) filterSearchInput.value = '';
  if (filterCategorySelect) filterCategorySelect.value = '';
  if (filterMonthSelect) filterMonthSelect.value = '';
  syncMonthFilterOptions();
  renderExpenseList();
}

if (clearFiltersBtn) {
  clearFiltersBtn.addEventListener('click', clearFilters);
}

// Display all expenses from the array and update totals, summary, insight, and charts
function renderExpenses() {
  let total = 0;
  expenses.forEach(function(expense) {
    total += Number(expense.amount) || 0;
  });

  if (totalAmount) {
    totalAmount.textContent = formatAmountValue(total);
  }
  if (allTimeCountEl) {
    allTimeCountEl.textContent =
      expenses.length === 1
        ? '1 saved transaction'
        : `${expenses.length} saved transactions`;
  }

  syncMonthFilterOptions();
  renderExpenseList();
  updateMonthlySummary();
  renderCharts();
}

// Put the chosen expense back into the form for editing
function startEdit(id) {
  const expense = expenses.find(function(item) {
    return item.id === id;
  });

  if (!expense) return;

  setActiveTab('tracker', false);

  amountInput.value = expense.amount;
  descriptionInput.value = expense.description || '';
  categoryInput.value = expense.category;
  dateInput.value = expense.date;
  suggestionHint.textContent = '';

  editingId = id;
  setFormMode(true);
  form.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Remove the matching expense by its ID after asking for confirmation
function deleteExpense(id) {
  const target = expenses.find(function(item) {
    return item.id === id;
  });

  if (!target) return;

  const label = target.description ? target.description : (target.category || 'this expense');
  const amountText = formatAmountValue(Number(target.amount) || 0);
  const confirmed = window.confirm(
    `Delete "${label}" (₹${amountText})? This cannot be undone.`
  );

  if (!confirmed) return;

  expenses = expenses.filter(function(expense) {
    return expense.id !== id;
  });

  // Reset edit mode if the item being edited gets deleted
  if (editingId === id) {
    editingId = null;
    setFormMode(false);
    form.reset();
    suggestionHint.textContent = '';
  }

  // Clear the unusual-spend warning if the flagged expense is deleted
  if (flaggedExpenseId === id) {
    flaggedExpenseId = null;
    setUnusualWarning('');
  }

  saveExpenses();
  classifierModel = trainClassifier(expenses);
  renderExpenses();
}

// --- Backup Export / Import (JSON) & CSV Export ---

function triggerFileDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(function() {
    URL.revokeObjectURL(url);
  }, 1000);
}

function handleExportBackup() {
  const backupData = {
    app: 'Simple Expense Tracker',
    version: 1,
    exportedAt: new Date().toISOString(),
    expenses: expenses,
    monthlyBudget: monthlyBudget
  };

  const todayStamp = formatDate(new Date());
  const filename = `expense-tracker-backup-${todayStamp}.json`;
  const jsonText = JSON.stringify(backupData, null, 2);

  triggerFileDownload(jsonText, filename, 'application/json;charset=utf-8');

  const countText = expenses.length === 1 ? '1 expense' : `${expenses.length} expenses`;
  const budgetText =
    monthlyBudget !== null ? `budget ₹${formatAmountValue(monthlyBudget)}` : 'no budget set';
  setBackupStatus(`Backup exported (${countText}, ${budgetText}).`, 'success');
}

function validateBackupPayload(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { error: 'Invalid backup file: expected a JSON backup object.' };
  }

  if (!Object.prototype.hasOwnProperty.call(raw, 'expenses') || !Array.isArray(raw.expenses)) {
    return { error: 'Invalid backup file: missing a valid expenses list.' };
  }

  if (!Object.prototype.hasOwnProperty.call(raw, 'monthlyBudget')) {
    return { error: 'Invalid backup file: missing monthlyBudget field.' };
  }

  let validatedBudget = null;
  if (raw.monthlyBudget !== null) {
    if (
      typeof raw.monthlyBudget !== 'number' ||
      !Number.isFinite(raw.monthlyBudget) ||
      raw.monthlyBudget <= 0
    ) {
      return { error: 'Invalid backup file: monthlyBudget must be a positive number or null.' };
    }
    validatedBudget = Number(raw.monthlyBudget.toFixed(2));
  }

  const validatedExpenses = [];
  const seenIds = new Set();

  for (let i = 0; i < raw.expenses.length; i++) {
    const item = raw.expenses[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { error: `Invalid backup file: expense #${i + 1} is malformed.` };
    }

    if (typeof item.amount !== 'number' || !Number.isFinite(item.amount) || item.amount <= 0) {
      return { error: `Invalid backup file: expense #${i + 1} has an invalid amount.` };
    }

    if (typeof item.category !== 'string' || !VALID_CATEGORIES.has(item.category)) {
      return { error: `Invalid backup file: expense #${i + 1} has an unknown category.` };
    }

    if (!isValidIsoDateString(item.date)) {
      return { error: `Invalid backup file: expense #${i + 1} has an invalid date.` };
    }

    if (item.description !== undefined && typeof item.description !== 'string') {
      return { error: `Invalid backup file: expense #${i + 1} has an invalid description.` };
    }

    if (typeof item.id !== 'number' || !Number.isFinite(item.id)) {
      return { error: `Invalid backup file: expense #${i + 1} has an invalid ID.` };
    }

    let safeId = item.id;
    while (seenIds.has(safeId)) {
      safeId += 1;
    }
    seenIds.add(safeId);

    validatedExpenses.push({
      id: safeId,
      amount: Number(item.amount.toFixed(2)),
      description: item.description ? item.description.trim() : '',
      category: item.category,
      date: item.date
    });
  }

  return {
    expenses: validatedExpenses,
    monthlyBudget: validatedBudget
  };
}

function handleImportFileChange(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';

  if (!file) return;

  if (file.size === 0) {
    setBackupStatus('Invalid backup file: the selected file is empty.', 'error');
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    setBackupStatus('Invalid backup file: file is too large to import.', 'error');
    return;
  }

  const reader = new FileReader();

  reader.onload = function() {
    let parsed = null;
    try {
      parsed = JSON.parse(String(reader.result || ''));
    } catch (error) {
      setBackupStatus('Invalid backup file: could not parse JSON. Your saved data is safe.', 'error');
      return;
    }

    const validated = validateBackupPayload(parsed);
    if (validated.error) {
      setBackupStatus(`${validated.error} Your saved data was not changed.`, 'error');
      return;
    }

    const incomingCountText =
      validated.expenses.length === 1
        ? '1 expense'
        : `${validated.expenses.length} expenses`;
    const incomingBudgetText =
      validated.monthlyBudget !== null
        ? `monthly budget ₹${formatAmountValue(validated.monthlyBudget)}`
        : 'no monthly budget';
    const currentCountText =
      expenses.length === 1 ? '1 expense' : `${expenses.length} expenses`;

    const confirmed = window.confirm(
      `Replace your current data (${currentCountText}) with this backup (${incomingCountText}, ${incomingBudgetText})?`
    );

    if (!confirmed) {
      setBackupStatus('Import cancelled. Your saved data was not changed.', 'neutral');
      return;
    }

    cancelEdit();
    flaggedExpenseId = null;
    setUnusualWarning('');

    expenses = validated.expenses;
    monthlyBudget = validated.monthlyBudget;
    if (budgetInput) {
      budgetInput.value = monthlyBudget !== null ? monthlyBudget : '';
    }

    saveExpenses();
    saveBudget(monthlyBudget);
    classifierModel = trainClassifier(expenses);

    if (filterSearchInput) filterSearchInput.value = '';
    if (filterCategorySelect) filterCategorySelect.value = '';
    if (filterMonthSelect) filterMonthSelect.value = '';

    renderExpenses();
    setBackupStatus(
      `Backup imported (${incomingCountText}, ${incomingBudgetText}).`,
      'success'
    );
  };

  reader.onerror = function() {
    setBackupStatus('Could not read the selected file. Your saved data was not changed.', 'error');
  };

  reader.readAsText(file);
}

function escapeCsvField(value) {
  let text = String(value === null || value === undefined ? '' : value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function handleExportCsv() {
  if (expenses.length === 0) {
    setBackupStatus('No expenses to export as CSV yet.', 'neutral');
    return;
  }

  const header = ['Date', 'Category', 'Description', 'Amount (INR)'];
  const rows = [header.join(',')];

  expenses.forEach(function(expense) {
    const row = [
      escapeCsvField(expense.date || ''),
      escapeCsvField(expense.category || 'Other'),
      escapeCsvField(expense.description || ''),
      escapeCsvField(formatAmountValue(Number(expense.amount) || 0))
    ];
    rows.push(row.join(','));
  });

  // Prefix UTF-8 BOM so Excel opens Indian text cleanly
  const csvContent = '\uFEFF' + rows.join('\r\n');
  const todayStamp = formatDate(new Date());
  const filename = `expenses-${todayStamp}.csv`;

  triggerFileDownload(csvContent, filename, 'text/csv;charset=utf-8');

  const countText = expenses.length === 1 ? '1 expense' : `${expenses.length} expenses`;
  setBackupStatus(`CSV exported (${countText}).`, 'success');
}

if (exportBackupBtn) {
  exportBackupBtn.addEventListener('click', handleExportBackup);
}

if (importBackupBtn && importBackupInput) {
  importBackupBtn.addEventListener('click', function() {
    importBackupInput.value = '';
    importBackupInput.click();
  });
  importBackupInput.addEventListener('change', handleImportFileChange);
}

if (exportCsvBtn) {
  exportCsvBtn.addEventListener('click', handleExportCsv);
}

// Ensure Tracker is the default tab and render saved expenses, summary, insight, and charts
setActiveTab('tracker', false);
renderExpenses();