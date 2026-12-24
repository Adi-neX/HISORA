const form = document.getElementById('expense-form');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const expenseList = document.getElementById('expense-list');
const totalAmount = document.getElementById('total-amount');
const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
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
const budgetForm = document.getElementById('budget-form');
const budgetInput = document.getElementById('budget-input');
const budgetStatus = document.getElementById('budget-status');
const budgetProgressBar = document.getElementById('budget-progress-bar');
const budgetProgressTrack = document.getElementById('budget-progress-track');
const budgetPercentBadge = document.getElementById('budget-percent-badge');
const allTimeCountEl = document.getElementById('all-time-count');
const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const themeLabel = document.getElementById('theme-label');

// Keep exact existing storage keys so saved expenses and budget are preserved
const STORAGE_KEY = 'expenses';
const BUDGET_STORAGE_KEY = 'monthlyBudget';
const THEME_STORAGE_KEY = 'expenseTrackerTheme';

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

// Parse text like "250 pizza yesterday" into amount, description, category, and date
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

  // 2. Reject standalone negative amounts (dates with hyphens are never matched)
  const negativeAmountMatch = workingText.match(
    /(?:^|\s)(?:[-−](?:(?:₹|\brs\.?)\s*)?|(?:₹|\brs\.?)\s*[-−])\d+(?:\.\d+)?(?:\s*(?:₹|rs\.?))?(?=\s|$|[,;)])/i
  );
  if (negativeAmountMatch) {
    return { error: 'Negative amounts are not allowed. Enter an amount greater than 0.' };
  }

  // 3. Find a standalone amount and reject zero
  const amountMatch = workingText.match(
    /(?:^|\s)((?:(?:₹|\brs\.?)\s*)?(\d+(?:\.\d+)?)(?:\s*(?:₹|rs\.?))?)(?=\s|$|[,;)])/i
  );
  let amount = '';
  if (amountMatch) {
    const numericAmount = Number(amountMatch[2]);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return { error: 'Amount must be greater than 0. Zero is not allowed.' };
    }

    amount = amountMatch[2];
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

// --- Monthly Summary, Biggest Category & Budget Progress Bar ---

function getCurrentMonthKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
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
  }
  if (submitBtn) {
    submitBtn.textContent = isEditing ? 'Update Expense' : 'Add Expense';
  }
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

// Display all expenses from the array and update totals and monthly summary
function renderExpenses() {
  expenseList.innerHTML = '';
  let total = 0;

  if (expenses.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'empty-state';
    emptyItem.textContent = 'No expenses yet. Use Quick Fill, Receipt Scanner, or the form above to add one.';
    expenseList.appendChild(emptyItem);
  } else {
    expenses.forEach(function(expense) {
      total += Number(expense.amount) || 0;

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

  if (totalAmount) {
    totalAmount.textContent = formatAmountValue(total);
  }
  if (allTimeCountEl) {
    allTimeCountEl.textContent =
      expenses.length === 1
        ? '1 saved transaction'
        : `${expenses.length} saved transactions`;
  }

  updateMonthlySummary();
}

// Put the chosen expense back into the form for editing
function startEdit(id) {
  const expense = expenses.find(function(item) {
    return item.id === id;
  });

  if (!expense) return;

  amountInput.value = expense.amount;
  descriptionInput.value = expense.description || '';
  categoryInput.value = expense.category;
  dateInput.value = expense.date;
  suggestionHint.textContent = '';

  editingId = id;
  setFormMode(true);
  form.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Remove the matching expense by its ID
function deleteExpense(id) {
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

// Show saved expenses, totals, and monthly summary right when the page loads
renderExpenses();