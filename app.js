/* =============================================
   FinSight – App Logic
   CSV Parsing, Categorization, State, UI
   ============================================= */

'use strict';

// ─────────────────────────────────────────────
//  Category Rules (keyword matching)
// ─────────────────────────────────────────────
const CATEGORY_RULES = [
  {
    name: 'Dining',
    color: '#f97316',
    keywords: ['restaurant', 'cafe', 'coffee', 'starbucks', 'mcdonald', 'burger', 'pizza', 'sushi', 'taco', 'chipotle', 'subway', 'grubhub', 'doordash', 'ubereats', 'eatery', 'diner', 'bistro', 'grill', 'barbeque', 'bbq', 'bakery', 'dunkin', 'popeyes', 'chick-fil', 'panera', 'wingstop', 'whataburger', 'panda express', 'five guys', 'domino', 'papa john', 'little caesars', 'shake shack', 'bar and grill', 'bar & grill', 'kitchen', 'tavern'],
  },
  {
    name: 'Groceries',
    color: '#10b981',
    keywords: ['grocery', 'whole foods', 'trader joe', 'safeway', 'kroger', 'publix', 'aldi', 'costco', 'walmart', 'target', 'h-e-b', 'giant', 'food lion', 'stop & shop', 'sprouts', 'fresh market', 'wegmans', 'market', 'supermarket', 'food mart', 'natural foods'],
  },
  {
    name: 'Shopping',
    color: '#6366f1',
    keywords: ['amazon', 'ebay', 'etsy', 'nordstrom', 'macy', 'gap', 'old navy', 'h&m', 'zara', 'forever 21', 'wish', 'shein', 'shopify', 'best buy', 'apple store', 'ikea', 'home depot', 'lowes', 'wayfair', 'overstock', 'chewy', 'petco', 'petsmart', 'tjmaxx', 'marshall', 'ross', 'dollar tree', 'five below', 'dollar general', 'online purchase', 'retail'],
  },
  {
    name: 'Transportation',
    color: '#3b82f6',
    keywords: ['uber', 'lyft', 'taxi', 'transit', 'metro', 'bart', 'mta', 'bus', 'train', 'amtrak', 'parking', 'gas station', 'shell', 'bp', 'chevron', 'exxon', 'mobil', 'valero', 'citgo', 'sunoco', 'marathon', 'speedway', 'wawa', 'circle k', 'kwik trip', 'pilot', 'love\'s', 'flying j', 'toll', 'tolls', 'zipcar', 'car rental', 'enterprise', 'hertz', 'avis', 'auto parts', 'advance auto', 'o\'reilly', 'autozone', 'jiffy lube', 'oil change', 'car wash', 'fuel'],
  },
  {
    name: 'Subscriptions',
    color: '#a855f7',
    keywords: ['netflix', 'spotify', 'hulu', 'disney+', 'apple music', 'apple tv', 'amazon prime', 'hbo', 'max', 'paramount', 'peacock', 'youtube premium', 'twitch', 'adobe', 'microsoft 365', 'office 365', 'dropbox', 'icloud', 'google one', 'audible', 'kindle unlimited', 'masterclass', 'duolingo', 'headspace', 'calm', 'vpn', 'subscription', 'monthly plan', 'annual plan', 'membership'],
  },
  {
    name: 'Entertainment',
    color: '#ec4899',
    keywords: ['movie', 'cinema', 'amc', 'regal', 'theater', 'theatre', 'concert', 'ticketmaster', 'eventbrite', 'stubhub', 'seatgeek', 'bowling', 'arcade', 'dave & buster', 'golf', 'gym', 'fitness', 'planet fitness', '24 hour fitness', 'anytime fitness', 'crossfit', 'yoga', 'spa', 'salon', 'massage', 'nails', 'laser', 'escape room', 'museum', 'zoo', 'aquarium', 'amusement', 'six flags', 'disney', 'universal', 'sports', 'stadium', 'arena', 'ticket'],
  },
  {
    name: 'Utilities',
    color: '#14b8a6',
    keywords: ['electric', 'electricity', 'water', 'gas bill', 'utility', 'utilities', 'national grid', 'pge', 'con ed', 'coned', 'xcel', 'duke energy', 'dominion', 'at&t', 'verizon', 't-mobile', 'comcast', 'xfinity', 'spectrum', 'cox', 'internet', 'phone bill', 'cable', 'waste', 'trash', 'sewage', 'heating', 'cooling', 'insurance', 'allstate', 'geico', 'state farm', 'progressive', 'nationwide', 'liberty mutual', 'farmers'],
  },
  {
    name: 'Rent',
    color: '#f59e0b',
    keywords: ['rent', 'lease', 'mortgage', 'property management', 'landlord', 'apartment', 'hoa', 'homeowners', 'property tax', 'zillow', 'realtor', 'storage', 'public storage', 'extra space', 'life storage', 'u-haul', 'pods'],
  },
];

const OTHER_CATEGORY = { name: 'Other', color: '#64748b' };

// ─────────────────────────────────────────────
//  State
// ─────────────────────────────────────────────
let appState = {
  transactions: [],
  categorized: {},  // { CategoryName: [{...transactions}] }
  categoryTotals: {}, // { CategoryName: number }
  // AI state
  aiStatus: 'idle', // 'idle' | 'loading' | 'success' | 'error'
  aiResult: null,   // { insights, opportunities, annualSavings, roast }
  aiError: null,    // string | null
};

// ─────────────────────────────────────────────
//  DOM Refs
// ─────────────────────────────────────────────
const uploadSection = document.getElementById('upload-section');
const dashboardSection = document.getElementById('dashboard-section');
const csvInput = document.getElementById('csv-input');
const dropZone = document.getElementById('drop-zone');
const loadSampleBtn = document.getElementById('load-sample-btn');
const resetBtn = document.getElementById('reset-btn');
const uploadError = document.getElementById('upload-error');
const downloadReportBtn = document.getElementById('download-report-btn');
// AI elements
const analyzeBtn = document.getElementById('analyze-btn');
const aiRetryBtn = document.getElementById('ai-retry-btn');
const aiIdle = document.getElementById('ai-idle');
const aiLoading = document.getElementById('ai-loading');
const aiLoadingText = document.getElementById('ai-loading-text');
const aiProgressBar = document.getElementById('ai-progress-bar');
const aiError = document.getElementById('ai-error');
const aiSuccess = document.getElementById('ai-success');
const aiErrorMsg = document.getElementById('ai-error-msg');

let loadingMessageInterval = null;

// ─────────────────────────────────────────────
//  CSV Parsing
// ─────────────────────────────────────────────
function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) throw new Error('CSV file must have a header row and at least one transaction.');

  // Detect delimiter (comma or semicolon)
  const delimiter = lines[0].includes(';') ? ';' : ',';

  const rawHeaders = lines[0].split(delimiter).map(h => h.replace(/^"|"$/g, '').trim().toLowerCase());

  // Find column indices flexibly
  const dateIdx = rawHeaders.findIndex(h => h.includes('date'));
  const descIdx = rawHeaders.findIndex(h => h.includes('desc') || h.includes('name') || h.includes('narration') || h.includes('memo') || h.includes('payee') || h.includes('merchant'));
  const amtIdx = rawHeaders.findIndex(h => h.includes('amount') || h.includes('debit') || h.includes('credit') || h.includes('sum') || h.includes('value'));

  if (dateIdx === -1 || descIdx === -1 || amtIdx === -1) {
    throw new Error(`Could not find required columns. Please ensure your CSV has Date, Description, and Amount columns. Found: ${rawHeaders.join(', ')}`);
  }

  const transactions = [];
  for (let i = 1; i < lines.length; i++) {
    const row = splitCSVRow(lines[i], delimiter);
    if (row.length < 2) continue;

    const rawAmount = (row[amtIdx] || '').replace(/[$,\s"]/g, '');
    const amount = parseFloat(rawAmount);
    if (isNaN(amount) || amount === 0) continue;

    // Only count expenses (positive amounts, ignoring credits)
    const absAmt = Math.abs(amount);

    const rawDate = (row[dateIdx] || '').replace(/^"|"$/g, '').trim();
    const desc = (row[descIdx] || '').replace(/^"|"$/g, '').trim();

    if (!rawDate || !desc) continue;

    const parsedDate = new Date(rawDate);
    if (isNaN(parsedDate)) continue;

    transactions.push({
      date: parsedDate,
      dateStr: rawDate,
      description: desc,
      amount: absAmt,
      rawAmount: amount,
    });
  }

  if (transactions.length === 0) throw new Error('No valid transactions found. Please check your CSV format.');
  return transactions;
}

function splitCSVRow(line, delimiter) {
  const result = [];
  let inQuotes = false;
  let current = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

// ─────────────────────────────────────────────
//  Categorization
// ─────────────────────────────────────────────
function categorize(description) {
  const lower = description.toLowerCase();
  for (const cat of CATEGORY_RULES) {
    for (const kw of cat.keywords) {
      if (lower.includes(kw)) return cat;
    }
  }
  return OTHER_CATEGORY;
}

function processTransactions(transactions) {
  const categorized = {};
  const categoryTotals = {};

  for (const tx of transactions) {
    const cat = categorize(tx.description);
    tx.category = cat.name;
    tx.categoryColor = cat.color;

    if (!categorized[cat.name]) categorized[cat.name] = [];
    categorized[cat.name].push(tx);

    categoryTotals[cat.name] = (categoryTotals[cat.name] || 0) + tx.amount;
  }

  return { categorized, categoryTotals };
}

// ─────────────────────────────────────────────
//  Weekly Spending Calculation
// ─────────────────────────────────────────────
function getWeeklySpending(transactions) {
  const weekMap = {};
  for (const tx of transactions) {
    const d = new Date(tx.date);
    const start = getWeekStart(d);
    const key = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    weekMap[key] = (weekMap[key] || 0) + tx.amount;
  }
  // Sort by date
  const sorted = Object.entries(weekMap).sort((a, b) => {
    return new Date(a[0]) - new Date(b[0]);
  });
  return { labels: sorted.map(e => 'Wk ' + e[0]), data: sorted.map(e => parseFloat(e[1].toFixed(2))) };
}

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  return d;
}

// ─────────────────────────────────────────────
//  UI Update
// ─────────────────────────────────────────────
function fmt(n) {
  return '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function updateDashboard() {
  const { transactions, categorized, categoryTotals } = appState;

  const total = transactions.reduce((s, t) => s + t.amount, 0);

  // Date range label
  const dates = transactions.map(t => t.date);
  const minDate = new Date(Math.min(...dates));
  const maxDate = new Date(Math.max(...dates));
  const subtitle = minDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  document.getElementById('dash-subtitle').textContent = subtitle + (minDate.getMonth() !== maxDate.getMonth() ? ' – ' + maxDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '');

  // KPI - Total
  document.getElementById('kpi-total-value').textContent = fmt(total);
  document.getElementById('kpi-transactions').textContent = `${transactions.length} transactions`;

  // KPI - Top Category
  const sortedCats = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  const topCat = sortedCats[0];
  document.getElementById('kpi-top-cat-value').textContent = topCat ? topCat[0] : '—';
  document.getElementById('kpi-top-cat-sub').textContent = topCat ? fmt(topCat[1]) : '';

  // KPI - Avg
  document.getElementById('kpi-avg-value').textContent = fmt(total / transactions.length);

  // KPI - Largest
  const largest = [...transactions].sort((a, b) => b.amount - a.amount)[0];
  document.getElementById('kpi-largest-value').textContent = largest ? fmt(largest.amount) : '$0';
  document.getElementById('kpi-largest-desc').textContent = largest ? truncate(largest.description, 28) : '';

  // Top 5 categories list
  renderTop5Categories(sortedCats, total);

  // Largest purchases list
  renderLargestPurchases(transactions);

  // Report
  renderReport(total, sortedCats, transactions, categoryTotals);

  // Charts
  renderCharts(categoryTotals, transactions);
}

function renderTop5Categories(sortedCats, total) {
  const list = document.getElementById('top-categories-list');
  list.innerHTML = '';
  const top5 = sortedCats.slice(0, 5);
  top5.forEach(([name, amount], i) => {
    const cat = CATEGORY_RULES.find(c => c.name === name) || OTHER_CATEGORY;
    const pct = total > 0 ? (amount / total * 100) : 0;
    const li = document.createElement('li');
    li.className = 'category-item';
    li.innerHTML = `
      <span class="cat-rank">${i + 1}</span>
      <div class="cat-info">
        <div class="cat-name">${name}</div>
        <div class="cat-bar-wrap">
          <div class="cat-bar" style="width:${pct.toFixed(1)}%; background:${cat.color}"></div>
        </div>
      </div>
      <span class="cat-amount">${fmt(amount)}</span>
    `;
    list.appendChild(li);
  });
}

function renderLargestPurchases(transactions) {
  const list = document.getElementById('largest-purchases-list');
  list.innerHTML = '';
  const top10 = [...transactions].sort((a, b) => b.amount - a.amount).slice(0, 8);
  top10.forEach(tx => {
    const cat = CATEGORY_RULES.find(c => c.name === tx.category) || OTHER_CATEGORY;
    const li = document.createElement('li');
    li.className = 'purchase-item';
    li.innerHTML = `
      <div class="purchase-left">
        <div class="purchase-desc">${escHtml(tx.description)}</div>
        <div class="purchase-date">${tx.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
      </div>
      <div class="purchase-right">
        <div class="purchase-amount">${fmt(tx.amount)}</div>
        <div class="purchase-cat" style="color:${cat.color}">${tx.category}</div>
      </div>
    `;
    list.appendChild(li);
  });
}

function renderReport(total, sortedCats, transactions, categoryTotals) {
  document.getElementById('report-total').textContent = fmt(total);
  document.getElementById('report-top-category').textContent = sortedCats[0] ? `${sortedCats[0][0]} (${fmt(sortedCats[0][1])})` : '—';
  document.getElementById('report-count').textContent = transactions.length;

  const grid = document.getElementById('report-category-grid');
  grid.innerHTML = '';
  sortedCats.forEach(([name, amount]) => {
    const cat = CATEGORY_RULES.find(c => c.name === name) || OTHER_CATEGORY;
    const pct = (amount / total * 100).toFixed(1);
    const div = document.createElement('div');
    div.className = 'report-cat-item';
    div.innerHTML = `
      <span class="report-cat-dot" style="background:${cat.color}"></span>
      <div class="report-cat-info">
        <div class="report-cat-name">${name}</div>
        <div class="report-cat-amount">${fmt(amount)}</div>
        <div class="report-cat-pct">${pct}% of total</div>
      </div>
    `;
    grid.appendChild(div);
  });
}

function truncate(str, n) {
  return str.length > n ? str.slice(0, n) + '…' : str;
}

function escHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ─────────────────────────────────────────────
//  Show/Hide Sections
// ─────────────────────────────────────────────
function showDashboard() {
  uploadSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
}

function showUpload() {
  dashboardSection.classList.add('hidden');
  uploadSection.classList.remove('hidden');
  uploadError.classList.add('hidden');
  // Reset AI state on upload-new
  setAiStatus('idle');
}

function showError(msg) {
  uploadError.textContent = msg;
  uploadError.classList.remove('hidden');
}

// ─────────────────────────────────────────────
//  AI: State Manager
// ─────────────────────────────────────────────
function setAiStatus(status, payload) {
  appState.aiStatus = status;
  [aiIdle, aiLoading, aiError, aiSuccess].forEach(el => el.classList.add('hidden'));

  // Reset button state and timers
  analyzeBtn.disabled = false;
  analyzeBtn.innerHTML = '✦ Analyze My Spending';
  if (aiProgressBar) aiProgressBar.style.width = '0%';
  if (loadingMessageInterval) {
    clearTimeout(loadingMessageInterval);
    loadingMessageInterval = null;
  }

  if (status === 'idle') { aiIdle.classList.remove('hidden'); }
  if (status === 'loading') {
    aiLoading.classList.remove('hidden');
    analyzeBtn.disabled = true;
    analyzeBtn.innerHTML = 'Analyzing...';
    cycleLoadingMessages();
  }
  if (status === 'error') {
    aiError.classList.remove('hidden');
    // Using a specific user-friendly message as requested
    aiErrorMsg.textContent = 'We couldn’t analyze your spending right now. Please try again.';
    appState.aiError = payload || null;
  }
  if (status === 'success') {
    appState.aiResult = payload;
    aiSuccess.classList.remove('hidden');
    renderAiSuccess(payload);
    // Smooth scroll to the insights panel so all content is visible
    setTimeout(() => {
      document.getElementById('ai-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 200);
  }
}

// ─────────────────────────────────────────────
//  AI: Cycle Loading Messages
// ─────────────────────────────────────────────
function cycleLoadingMessages() {
  const messages = [
    "Scanning your spending habits...",
    "Detecting patterns in your transactions...",
    "Calculating savings opportunities...",
    "Generating your personalized insights..."
  ];

  const displayMessage = (index) => {
    if (index >= messages.length || appState.aiStatus !== 'loading') return;

    aiLoadingText.textContent = messages[index];
    aiLoadingText.classList.remove('animate');
    void aiLoadingText.offsetWidth; // trigger reflow
    aiLoadingText.classList.add('animate');

    // Update progress bar
    if (aiProgressBar) {
      const progress = ((index + 1) / messages.length) * 100;
      aiProgressBar.style.width = `${progress}%`;
    }

    loadingMessageInterval = setTimeout(() => displayMessage(index + 1), 1000);
  };

  displayMessage(0);
}

// ─────────────────────────────────────────────
//  AI: Build Spending Summary from State
// ─────────────────────────────────────────────
function buildSpendingSummary() {
  const { transactions, categoryTotals } = appState;
  const total = transactions.reduce((s, t) => s + t.amount, 0);
  const sortedCats = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount]) => ({
      name,
      amount: parseFloat(amount.toFixed(2)),
      percentOfTotal: parseFloat((amount / total * 100).toFixed(1)),
    }));

  const dates = transactions.map(t => t.date);
  const minDate = new Date(Math.min(...dates));
  const maxDate = new Date(Math.max(...dates));
  const fmtMonth = d => d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const dateRange = minDate.getMonth() !== maxDate.getMonth()
    ? `${fmtMonth(minDate)} – ${fmtMonth(maxDate)}`
    : fmtMonth(minDate);

  const largest = [...transactions].sort((a, b) => b.amount - a.amount)[0];

  return {
    dateRange,
    totalSpending: parseFloat(total.toFixed(2)),
    transactionCount: transactions.length,
    avgTransaction: parseFloat((total / transactions.length).toFixed(2)),
    largestPurchase: largest
      ? { description: largest.description, amount: parseFloat(largest.amount.toFixed(2)) }
      : null,
    largestCategory: sortedCats[0] || null,
    topCategories: sortedCats.slice(0, 5),
    categoryTotals: sortedCats,
  };
}

// ─────────────────────────────────────────────
//  Local Spending Analysis Generator
// ─────────────────────────────────────────────
async function generateAiInsights(spendingSummary) {
  // Simulate network delay for a better UX (4s to match sequence)
  await new Promise(resolve => setTimeout(resolve, 4000));

  const discretionaryCats = ['Dining', 'Shopping', 'Entertainment', 'Transportation'];
  const totals = spendingSummary.categoryTotals;

  // Filter and sort discretionary categories
  const sortedDiscretionary = totals
    .filter(c => discretionaryCats.includes(c.name))
    .sort((a, b) => b.amount - a.amount);

  const topDiscretionary = sortedDiscretionary[0] || { name: 'discretionary categories', amount: 0 };
  const secondDiscretionary = sortedDiscretionary[1] || { name: 'other secondary spend', amount: 0 };

  const largestCat = spendingSummary.largestCategory;

  // Calculations
  const reduction1 = topDiscretionary.amount * 0.20;
  const reduction2 = secondDiscretionary.amount * 0.15;
  const monthlySavings = reduction1 + reduction2;
  const annualSavings = monthlySavings * 12;

  // Insights
  const insights = [
    `Your largest spending area is ${largestCat.name}, accounting for ${largestCat.percentOfTotal}% of your budget.`,
    `${topDiscretionary.name} is your top discretionary expense at ${fmt(topDiscretionary.amount)} per month.`,
    `A behavioral pattern suggests high frequency of small purchases in the ${largestCat.name === topDiscretionary.name ? 'discretionary' : largestCat.name} sector.`
  ];

  // Opportunities
  const opportunities = [
    `Reducing your ${topDiscretionary.name} spend by 20% would save you ${fmt(reduction1)} each month.`,
    `Decreasing ${secondDiscretionary.name} expenses by 15% would add ${fmt(reduction2)} back to your budget.`
  ];

  // Action Plan
  const actionPlan = [
    `Reduce ${topDiscretionary.name} spending by ${fmt(reduction1)}/month by choosing cheaper alternatives.`,
    `Set a strict limit of ${fmt(secondDiscretionary.amount - reduction2)}/month for ${secondDiscretionary.name}.`,
    `Audit your ${largestCat.name} transactions to identify non-essential recurring costs.`
  ];

  // Roast
  const roasts = {
    'Dining': "Your kitchen must be for decoration only. This many takeout orders is basically a second rent payment.",
    'Shopping': "I see retail therapy has become a full-time job. Your UPS driver probably knows your middle name by now.",
    'Entertainment': "You're living like you're on a world tour. Your social life is thriving, but your savings account is crying for help.",
    'Transportation': "You seem to be subsidizing the entire ride-share industry. Have you considered walking or perhaps a very fast bicycle?",
    'Groceries': "I hope that organic Kale was worth it. You're spending like you're preparing for a culinary apocalypse.",
    'default': `You spend money on ${topDiscretionary.name} like it's a competitive sport. Spoiler alert: your bank account is losing.`
  };

  const roast = roasts[topDiscretionary.name] || roasts['default'];

  // --- Spending Health Score Calculation ---
  const totalSpend = spendingSummary.totalSpending;
  const discSpend = sortedDiscretionary.reduce((s, c) => s + c.amount, 0);
  const groceries = (totals.find(c => c.name === 'Groceries') || { amount: 0 }).amount;
  const dining = (totals.find(c => c.name === 'Dining') || { amount: 0 }).amount;
  const largePurchases = spendingSummary.categoryTotals.reduce((count, cat) => {
    // Actually we need to check raw transactions for "large purchases"
    return count;
  }, 0);
  // Refined: buildSpendingSummary already gives us transactions, but let's re-calculate or just use the summary
  const largeTxCount = appState.transactions.filter(t => t.amount > 200).length;

  // 1. Discretionary Ratio (40 pts)
  const discRatio = totalSpend > 0 ? (discSpend / totalSpend) : 0;
  let scoreDisc = 40;
  if (discRatio > 0.3) {
    scoreDisc = Math.max(0, 40 * (1 - (discRatio - 0.3) / 0.7));
  }

  // 2. Food Balance (30 pts)
  const totalFood = groceries + dining;
  let scoreFood = 15; // Neutral baseline
  if (totalFood > 0) {
    const groceryRatio = groceries / totalFood;
    if (groceryRatio >= 0.7) {
      scoreFood = 30;
    } else if (groceryRatio <= 0.2) {
      scoreFood = 0;
    } else {
      scoreFood = 30 * ((groceryRatio - 0.2) / 0.5);
    }
  }

  // 3. Large Purchases (30 pts)
  const scoreLarge = Math.max(0, 30 - (largeTxCount * 10));

  // --- Biggest Spending Pattern Detection ---
  const transactions = appState.transactions;
  let pattern = '';

  // 1. Weekend Warrior (Sat=6, Sun=0)
  const weekendSpend = transactions
    .filter(t => t.date.getDay() === 0 || t.date.getDay() === 6)
    .filter(t => discretionaryCats.includes(t.category))
    .reduce((s, t) => s + t.amount, 0);

  const totalDiscretionary = sortedDiscretionary.reduce((s, c) => s + c.amount, 0);

  if (totalDiscretionary > 0 && (weekendSpend / totalDiscretionary) > 0.5) {
    pattern = "The 'Weekend Warrior': Over 50% of your discretionary spending happens on Saturdays and Sundays.";
  }
  // 2. Takeout Regular
  else if (transactions.filter(t => t.category === 'Dining').length > 10) {
    pattern = "The 'Takeout Regular': You have a high frequency of dining transactions, suggesting a reliance on convenience meals.";
  }
  // 3. Subscription Heavy
  else if (transactions.filter(t => t.category === 'Subscriptions').length > 5) {
    pattern = "The 'Subscription Collector': You have a high number of active subscriptions which may be quietly draining your budget.";
  }
  // 4. Default
  else {
    pattern = `The '${topDiscretionary.name} Specialist': Your spending behavior is heavily driven by a consistent focus on ${topDiscretionary.name} above other non-essentials.`;
  }

  // ── Spendopia Score ──────────────────────────
  let spendopiaScore = 100;
  const txns = appState.transactions;

  // Deductions
  const shoppingCat = totals.find(c => c.name === 'Shopping');
  if (shoppingCat && shoppingCat.percentOfTotal > 20) spendopiaScore -= 8;

  const diningCat = totals.find(c => c.name === 'Dining');
  if (diningCat && diningCat.percentOfTotal > 15) spendopiaScore -= 6;

  const smallPurchaseCount = txns.filter(t => t.amount < 15).length;
  if (smallPurchaseCount > 15) spendopiaScore -= 4;

  const subCount = txns.filter(t => t.category === 'Subscriptions').length;
  if (subCount > 5) spendopiaScore -= 5;

  const impulsePurchases = txns.filter(t => t.amount > 200 && !['Housing', 'Utilities'].includes(t.category)).length;
  if (impulsePurchases > 2) spendopiaScore -= 7;

  // Positive adjustments
  const grocAmount = (totals.find(c => c.name === 'Groceries') || { amount: 0 }).amount;
  const dinAmount = (totals.find(c => c.name === 'Dining') || { amount: 0 }).amount;
  if (grocAmount > dinAmount * 1.5) spendopiaScore += 3;   // Good food balance
  if (discRatio < 0.20) spendopiaScore += 4;               // Low discretionary ratio

  spendopiaScore = Math.max(0, Math.min(100, Math.round(spendopiaScore)));

  let spendopiaGrade, spendopiaRating, spendopiaClass;
  if (spendopiaScore >= 90) { spendopiaGrade = 'A'; spendopiaRating = 'Excellent'; spendopiaClass = 'score-excellent'; }
  else if (spendopiaScore >= 80) { spendopiaGrade = 'B'; spendopiaRating = 'Very Good'; spendopiaClass = 'score-very-good'; }
  else if (spendopiaScore >= 70) { spendopiaGrade = 'C'; spendopiaRating = 'Good'; spendopiaClass = 'score-good'; }
  else if (spendopiaScore >= 60) { spendopiaGrade = 'D'; spendopiaRating = 'Fair'; spendopiaClass = 'score-fair'; }
  else { spendopiaGrade = 'F'; spendopiaRating = 'Needs Improvement'; spendopiaClass = 'score-poor'; }

  // Build a short insight sentence based on top deductions
  const topIssue = shoppingCat && shoppingCat.percentOfTotal > 20
    ? `${shoppingCat.name} is your biggest drag on your score at ${shoppingCat.percentOfTotal.toFixed(0)}% of spend.`
    : diningCat && diningCat.percentOfTotal > 15
      ? `Dining accounts for ${diningCat.percentOfTotal.toFixed(0)}% of your budget — trimming it would boost your score.`
      : impulsePurchases > 2
        ? 'Reducing large unplanned purchases would meaningfully improve your score.'
        : 'Your spending is relatively balanced. Keep up the consistency.';

  // Build Score Factors
  const factors = [];

  if (shoppingCat && shoppingCat.percentOfTotal > 20) {
    factors.push({ icon: 'shopping-bag', text: `<strong>High Shopping Spend</strong>: Shopping makes up ${shoppingCat.percentOfTotal.toFixed(0)}% of your expenses.` });
  } else {
    factors.push({ icon: 'check-circle', text: `<strong>Balanced Discretionary</strong>: Your shopping and non-essential spend is under control.` });
  }

  if (diningCat && diningCat.percentOfTotal > 15) {
    factors.push({ icon: 'coffee', text: `<strong>Frequent Dining Out</strong>: Dining accounts for ${diningCat.percentOfTotal.toFixed(0)}% of your budget.` });
  }

  if (subCount > 5) {
    factors.push({ icon: 'repeat', text: `<strong>Subscription Heavy</strong>: You have ${subCount} active recurring subscriptions.` });
  } else {
    factors.push({ icon: 'check-circle', text: `<strong>Lean Subscriptions</strong>: You are keeping recurring costs low.` });
  }

  if (impulsePurchases > 2) {
    factors.push({ icon: 'alert-triangle', text: `<strong>Large Purchases</strong>: ${impulsePurchases} large non-essential purchases detected.` });
  }

  if (smallPurchaseCount > 15) {
    factors.push({ icon: 'credit-card', text: `<strong>Micro-Transactions</strong>: High frequency of small purchases (<$15) adds up quickly.` });
  }

  return {
    insights,
    opportunities,
    actionPlan,
    pattern,
    spendopiaScore,
    spendopiaGrade,
    spendopiaRating,
    spendopiaClass,
    spendopiaInsight: topIssue,
    scoreFactors: factors,
    annualSavings: fmt(annualSavings).split('.')[0],
    projections: {
      y1: fmt(annualSavings).split('.')[0],
      y5: fmt(annualSavings * 5).split('.')[0],
      y10: fmt(annualSavings * 10).split('.')[0]
    },
    moneyLeaks: {
      category: topDiscretionary.name,
      monthlySpending: fmt(topDiscretionary.amount),
      yearlyCost: fmt(topDiscretionary.amount * 12).split('.')[0],
      suggestedReduction: fmt(reduction1).split('.')[0]
    },
    trueCost: {
      category: topDiscretionary.name,
      monthly: fmt(topDiscretionary.amount).split('.')[0],
      yearly: fmt(topDiscretionary.amount * 12).split('.')[0],
      tenYear: fmt(topDiscretionary.amount * 120).split('.')[0],
      tenYearSavings: fmt(topDiscretionary.amount * 120 * 0.2).split('.')[0]
    },
    roast
  };
}

// ─────────────────────────────────────────────
//  AI: Render Success Results
// ─────────────────────────────────────────────
function renderAiSuccess(result) {
  // Insights Metadata Note
  const txCount = appState.transactions.length;
  const catCount = Object.keys(appState.categoryTotals).length;
  document.getElementById('ai-insights-metadata').textContent =
    `Insights generated from ${txCount} transactions across ${catCount} spending categories.`;

  // ── Spendopia Score ──────────────────────────
  const scoreCard = document.getElementById('spendopia-score-card');
  const scoreNum = document.getElementById('spendopia-score-number');
  const gradeBadge = document.getElementById('spendopia-grade-badge');
  const ratingLbl = document.getElementById('spendopia-rating-label');
  const insightLbl = document.getElementById('spendopia-score-insight');

  // Apply classes
  scoreCard.className = `spendopia-score-card ${result.spendopiaClass}`;
  scoreNum.className = `spendopia-score-number ${result.spendopiaClass}`;
  gradeBadge.className = `spendopia-grade-badge spendopia-grade-${result.spendopiaGrade}`;

  scoreNum.textContent = result.spendopiaScore;
  gradeBadge.textContent = 'Grade ' + result.spendopiaGrade;
  ratingLbl.textContent = result.spendopiaRating;
  insightLbl.textContent = result.spendopiaInsight;

  // ── Score Tracking (Delta) ─────────────
  const lastScore = localStorage.getItem('spendopia_last_score');
  const changeWrap = document.getElementById('spendopia-score-change');
  const changeBadge = document.getElementById('score-change-badge');
  const changeReason = document.getElementById('score-change-reason');

  if (lastScore) {
    const diff = result.spendopiaScore - parseInt(lastScore, 10);
    if (diff > 0) {
      changeBadge.textContent = `↑ +${diff}`;
      changeBadge.className = 'score-change-badge score-change-positive';
      changeReason.textContent = 'improved since last analysis';
    } else if (diff < 0) {
      changeBadge.textContent = `↓ ${diff}`;
      changeBadge.className = 'score-change-badge score-change-negative';
      changeReason.textContent = 'dropped since last analysis';
    } else {
      changeBadge.textContent = `− 0`;
      changeBadge.className = 'score-change-badge score-change-neutral';
      changeReason.textContent = 'unchanged since last analysis';
    }
    changeWrap.classList.remove('hidden');
  }

  // Save current score
  localStorage.setItem('spendopia_last_score', result.spendopiaScore);



  // ── Improve Your Score Hints ─────────────────
  const improveSection = document.getElementById('spendopia-improve-section');
  const improveList = document.getElementById('spendopia-improve-list');

  // Pick 3 random opportunities or standard hints if opportunities are low
  let hints = [...result.opportunities];
  if (hints.length < 3) {
    hints.push('Reduce shopping purchases', 'Lower dining frequency', 'Cancel unused subscriptions', 'Limit large impulse buys');
  }
  const topHints = hints.slice(0, 3);

  improveList.innerHTML = '';
  topHints.forEach(hint => {
    const li = document.createElement('li');
    li.textContent = hint;
    improveList.appendChild(li);
  });
  improveSection.classList.remove('hidden');


  // Re-init Lucide for the new gauge icon
  if (window.lucide) lucide.createIcons();

  // Biggest Money Drain Headline
  document.getElementById('ai-money-drain-text').innerHTML =
    `<span>${result.trueCost.category}</span> is your largest discretionary expense, costing approximately ${result.trueCost.yearly} per year.`;



  // Annual savings
  document.getElementById('ai-annual-savings').textContent = result.annualSavings;
  document.getElementById('ai-savings-reinforcement').textContent = `Small changes to these categories could save over ${result.annualSavings} per year.`;

  // Savings Projections
  document.getElementById('ai-proj-1y').textContent = result.projections.y1;
  document.getElementById('ai-proj-5y').textContent = result.projections.y5;
  document.getElementById('ai-proj-10y').textContent = result.projections.y10;

  // Roast
  document.getElementById('ai-roast').textContent = result.roast;

  // True Cost
  document.getElementById('ai-habit-category').textContent = result.trueCost.category;
  document.getElementById('ai-habit-monthly').textContent = result.trueCost.monthly;
  document.getElementById('ai-habit-yearly').textContent = result.trueCost.yearly;
  document.getElementById('ai-habit-ten-year').textContent = result.trueCost.tenYear;
  document.getElementById('ai-habit-savings-msg').textContent = `Reducing this category by 20% could save ${result.trueCost.tenYearSavings} over 10 years.`;

  // Money Leaks
  if (result.moneyLeaks) {
    document.getElementById('ai-leak-category').textContent = result.moneyLeaks.category;
    document.getElementById('ai-leak-monthly').textContent = result.moneyLeaks.monthlySpending;
    document.getElementById('ai-leak-yearly').textContent = result.moneyLeaks.yearlyCost;
    document.getElementById('ai-leak-reduction').textContent = result.moneyLeaks.suggestedReduction;
  }

  // Initialize habit card as locked
  document.getElementById('ai-habit-card').classList.add('locked');



  // Inject dynamic teaser text using the real 10-year cost
  const teaserEl = document.getElementById('ai-lock-teaser');
  if (teaserEl && result.trueCost && result.trueCost.tenYear) {
    teaserEl.innerHTML = `Your most expensive financial habit may cost over <strong>${result.trueCost.tenYear}</strong> over the next 10 years.`;
  }

  // Habit Unlock — opens premium modal instead of revealing content freely
  const unlockBtn = document.getElementById('ai-unlock-habit-btn');
  const oldListener = unlockBtn._unlockListener;
  if (oldListener) {
    unlockBtn.removeEventListener('click', oldListener);
  }
  const newListener = () => showPremiumModal();
  unlockBtn.addEventListener('click', newListener);
  unlockBtn._unlockListener = newListener;
}


// ─────────────────────────────────────────────
//  Premium Modal
// ─────────────────────────────────────────────
function showPremiumModal() {
  document.getElementById('premium-modal').classList.remove('hidden');
}

function closePremiumModal() {
  document.getElementById('premium-modal').classList.add('hidden');
}

// Wire modal close & backdrop click
document.getElementById('premium-modal-close')?.addEventListener('click', closePremiumModal);
document.getElementById('premium-modal')?.addEventListener('click', e => {
  if (e.target === e.currentTarget) closePremiumModal();
});

// ─────────────────────────────────────────────
//  Roast Sharing Logic
// ─────────────────────────────────────────────

function getRoastText() {
  return document.getElementById('ai-roast')?.textContent || '';
}

// ── Share Roast Modal Logic ──
function getRoastText() {
  return document.getElementById('ai-roast').textContent || '';
}

function openShareModal() {
  document.getElementById('share-modal').classList.remove('hidden');
  generateSharePreview();
}

function closeShareModal() {
  document.getElementById('share-modal').classList.add('hidden');
}

// Social Native Sharing
function shareNative(platform) {
  const roastText = getRoastText();
  const url = `https://spendopia.com/roast/${Math.random().toString(36).substr(2, 9)}`;
  const text = `My Spendopia Score is ${document.getElementById('spendopia-score-number').textContent}! 

🔥 "${roastText}"

Check it out:`;

  let shareUrl = '';
  if (platform === 'x') {
    shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  } else if (platform === 'linkedin') {
    shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  } else if (platform === 'facebook') {
    shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  } else if (platform === 'email') {
    shareUrl = `mailto:?subject=My Spendopia Roast&body=${encodeURIComponent(text + '\n' + url)}`;
  }

  window.open(shareUrl, '_blank');
}
// ── Generate Share Card Preview ──
function generateSharePreview() {
  const roastText = getRoastText();
  if (!roastText) return;

  const SIZE = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#0a0b1a'; // var(--bg-base)
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Subtle glow rings
  const glow = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, 600);
  glow.addColorStop(0, 'rgba(99, 102, 241, 0.08)');
  glow.addColorStop(1, 'rgba(10, 11, 26, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Gradient accent bar at top
  const accentGrad = ctx.createLinearGradient(0, 0, SIZE, 0);
  accentGrad.addColorStop(0, '#6366f1');
  accentGrad.addColorStop(0.5, '#a855f7');
  accentGrad.addColorStop(1, '#ec4899');
  ctx.fillStyle = accentGrad;
  ctx.fillRect(0, 0, SIZE, 12);

  // Border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, SIZE - 80, SIZE - 80);

  // Spendopia Logo & Title
  ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#f1f5f9';
  ctx.textAlign = 'left';
  ctx.fillText('✦ SPENDOPIA', 80, 120);

  ctx.font = 'italic 700 24px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#a855f7';
  ctx.letterSpacing = '2px';
  ctx.fillText('SPENDING ROAST', 80, 160);

  // Metrics Block (Score & Savings)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.roundRect(80, 210, SIZE - 160, 160, 16); // requires modern canvas, fallbacks can be standard rect
  ctx.fill();

  const currentScore = document.getElementById('spendopia-score-number').textContent || '--';
  const yearlySavings = document.getElementById('ai-annual-savings').textContent || '$0';

  // Score
  ctx.font = '700 24px system-ui';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Spendopia Score:', 120, 270);

  ctx.font = '800 64px system-ui';
  ctx.fillStyle = '#10b981'; // excellent color mock
  ctx.fillText(currentScore, 120, 335);

  // Divider
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(SIZE / 2, 240, 2, 100);

  // Savings
  ctx.font = '700 24px system-ui';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Potential Savings:', SIZE / 2 + 40, 270);

  ctx.font = '800 64px system-ui';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`${yearlySavings} / year`, SIZE / 2 + 40, 335);

  // Roast text (word-wrapped)
  ctx.font = 'italic 500 42px Georgia, serif';
  ctx.fillStyle = '#f1f5f9';
  ctx.textAlign = 'center';

  const maxWidth = SIZE - 240;
  const lineHeight = 60;
  const words = roastText.split(' ');
  let line = '';
  let y = 480;

  for (const word of words) {
    const testLine = line + word + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line !== '') {
      ctx.fillText(line.trim(), SIZE / 2, y);
      line = word + ' ';
      y += lineHeight;
      if (y > SIZE - 240) { ctx.fillText('...', SIZE / 2, y); break; }
    } else {
      line = testLine;
    }
  }
  if (y <= SIZE - 240) ctx.fillText(line.trim(), SIZE / 2, y);

  // URL Footer
  const footerY = SIZE - 100;
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(80, footerY - 40, SIZE - 160, 2);

  ctx.font = '600 28px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'center';
  ctx.fillText('spendopia.com', SIZE / 2, footerY + 20);

  // Render to DOM
  const dataUrl = canvas.toDataURL('image/png');
  const imgEl = document.getElementById('share-card-preview-img');
  const placeholder = document.getElementById('share-card-placeholder');

  imgEl.src = dataUrl;
  imgEl.classList.remove('hidden');
  placeholder.classList.add('hidden');
}

// ─────────────────────────────────────────────
//  Load & Process Data
// ─────────────────────────────────────────────
function loadData(text) {
  try {
    const transactions = parseCSV(text);
    const { categorized, categoryTotals } = processTransactions(transactions);
    appState = { transactions, categorized, categoryTotals };
    showDashboard();
    updateDashboard();
  } catch (err) {
    showError(err.message);
  }
}

// ─────────────────────────────────────────────
//  Sample Data Generator
// ─────────────────────────────────────────────
function generateSampleCSV() {
  const now = new Date(2026, 1, 1); // Feb 2026
  const samples = [
    ['2026-02-01', 'Whole Foods Market', 89.42],
    ['2026-02-01', 'Netflix Subscription', 15.99],
    ['2026-02-02', 'Uber Ride downtown', 22.50],
    ['2026-02-03', 'Chipotle Mexican Grill', 13.75],
    ['2026-02-03', 'Amazon Purchase - Headphones', 129.99],
    ['2026-02-04', 'Spotify Premium', 9.99],
    ['2026-02-05', 'Shell Gas Station', 54.80],
    ['2026-02-06', 'Trader Joe\'s Grocery', 67.33],
    ['2026-02-07', 'Starbucks Coffee', 6.45],
    ['2026-02-07', 'Rent Payment - Apt 4B', 1850.00],
    ['2026-02-08', 'Lyft Ride to Airport', 38.20],
    ['2026-02-08', 'Hulu Subscription', 17.99],
    ['2026-02-09', 'Restaurant - The Capital Grille', 142.50],
    ['2026-02-10', 'Costco Wholesale', 212.88],
    ['2026-02-10', 'Target Shopping', 84.62],
    ['2026-02-11', 'Xfinity Internet Bill', 79.99],
    ['2026-02-12', 'AMC Movie Tickets', 38.00],
    ['2026-02-12', 'McDonald\'s', 11.30],
    ['2026-02-13', 'Gym Membership - Planet Fitness', 24.99],
    ['2026-02-14', 'Apple Store – iPhone Case', 49.00],
    ['2026-02-14', 'Uber Eats Order', 31.45],
    ['2026-02-15', 'National Grid Electric Bill', 124.00],
    ['2026-02-15', 'Subway Sandwiches', 9.85],
    ['2026-02-16', 'MTA Subway MetroCard', 33.00],
    ['2026-02-17', 'Whole Foods Market', 76.20],
    ['2026-02-17', 'Disney+ Annual Plan', 13.99],
    ['2026-02-18', 'Nordstrom Online Order', 187.00],
    ['2026-02-18', 'Dunkin Donuts', 7.25],
    ['2026-02-19', 'Shell Gas Station', 47.90],
    ['2026-02-19', 'Adobe Creative Cloud', 54.99],
    ['2026-02-20', 'Sushi Restaurant - Nobu', 95.00],
    ['2026-02-20', 'Amazon Prime Membership', 14.99],
    ['2026-02-21', 'Kroger Grocery Store', 55.67],
    ['2026-02-21', 'Parking Meter DTLA', 8.00],
    ['2026-02-21', 'Eventbrite Concert Ticket', 65.00],
  ];

  const rows = ['Date,Description,Amount', ...samples.map(([d, desc, amt]) => `${d},"${desc}",${amt}`)];
  return rows.join('\n');
}

// ─────────────────────────────────────────────
//  Download Report
// ─────────────────────────────────────────────
function downloadReport() {
  const { transactions, categoryTotals } = appState;
  const total = transactions.reduce((s, t) => s + t.amount, 0);
  const sortedCats = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  let txt = `SPENDOPIA SPENDING REPORT\n`;
  txt += `${'='.repeat(60)}\n`;
  txt += `Generated: ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}\n\n`;
  txt += `SUMMARY\n${'-'.repeat(40)}\n`;
  txt += `Total Monthly Spending:    ${fmt(total)}\n`;
  txt += `Total Transactions:        ${transactions.length}\n`;
  txt += `Average Transaction:       ${fmt(total / transactions.length)}\n`;
  txt += `Largest Category:          ${sortedCats[0]?.[0] ?? '—'} (${sortedCats[0] ? fmt(sortedCats[0][1]) : '$0.00'})\n\n`;
  txt += `SPENDING BY CATEGORY\n${'-'.repeat(40)}\n`;
  sortedCats.forEach(([name, amt]) => {
    const pct = (amt / total * 100).toFixed(1);
    const label = name.padEnd(20);
    txt += `${label}  ${fmt(amt).padStart(10)}   ${pct}%\n`;
  });
  txt += `\nLARGEST PURCHASES\n${'-'.repeat(40)}\n`;
  [...transactions].sort((a, b) => b.amount - a.amount).slice(0, 10).forEach(tx => {
    const d = tx.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    txt += `${d}  ${tx.description.padEnd(35).slice(0, 35)}  ${fmt(tx.amount).padStart(10)}  [${tx.category}]\n`;
  });

  const blob = new Blob([txt], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'spendopia-spending-report.txt';
  a.click();
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────
//  Event Listeners
// ─────────────────────────────────────────────
csvInput.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => loadData(ev.target.result);
  reader.readAsText(file);
  e.target.value = '';
});

loadSampleBtn.addEventListener('click', () => {
  loadData(generateSampleCSV());
});

resetBtn.addEventListener('click', () => {
  appState = { transactions: [], categorized: {}, categoryTotals: {}, aiStatus: 'idle', aiResult: null, aiError: null };
  showUpload();
  destroyCharts();
});

document.getElementById('ai-inline-analyze-btn')?.addEventListener('click', runAnalysis);

// Accordion Global Toggle
document.addEventListener('click', (e) => {
  const header = e.target.closest('.accordion-header');
  if (!header) return;
  const section = header.closest('.accordion-section');
  if (section) {
    const isOpen = section.classList.toggle('is-open');
    const icon = section.querySelector('.accordion-icon');
    if (icon) {
      icon.textContent = isOpen ? '▼' : '▶';
    }
  }
});

// ─────────────────────────────────────────────
//  Shared Analysis Runner
// ─────────────────────────────────────────────
async function runAnalysis() {
  if (!appState.transactions.length) return;
  const spendingSummary = buildSpendingSummary();
  setAiStatus('loading');
  try {
    const result = await generateAiInsights(spendingSummary);
    setAiStatus('success', result);
  } catch (err) {
    setAiStatus('error');
    console.error('Analysis failed:', err);
  }
}

// Analyze My Spending button
analyzeBtn.addEventListener('click', runAnalysis);

// Retry button
aiRetryBtn.addEventListener('click', runAnalysis);

// Re-Analyze button (inside success panel)
const aiReanalyzeBtn = document.getElementById('ai-reanalyze-btn');
if (aiReanalyzeBtn) aiReanalyzeBtn.addEventListener('click', runAnalysis);

downloadReportBtn.addEventListener('click', downloadReport);

// Drag & drop
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', e => { dropZone.classList.remove('drag-over'); });
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (!file || !file.name.endsWith('.csv')) { showError('Please drop a valid .csv file.'); return; }
  const reader = new FileReader();
  reader.onload = ev => loadData(ev.target.result);
  reader.readAsText(file);
});

// Expose for charts.js
window.appState = appState;
window.getWeeklySpending = getWeeklySpending;
window.getAppState = () => appState;
window.CATEGORY_RULES = CATEGORY_RULES;
window.OTHER_CATEGORY = OTHER_CATEGORY;

// Roast share buttons & Modal
document.getElementById('roast-share-btn')?.addEventListener('click', openShareModal);
document.getElementById('share-modal-close')?.addEventListener('click', closeShareModal);

document.getElementById('share-x-btn')?.addEventListener('click', () => shareNative('x'));
document.getElementById('share-linkedin-btn')?.addEventListener('click', () => shareNative('linkedin'));
document.getElementById('share-facebook-btn')?.addEventListener('click', () => shareNative('facebook'));
document.getElementById('share-email-btn')?.addEventListener('click', () => shareNative('email'));
document.getElementById('roast-copy-btn')?.addEventListener('click', copyRoastText);
document.getElementById('roast-download-btn')?.addEventListener('click', downloadRoastImage);

