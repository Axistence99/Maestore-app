import { setupBackupControls } from './features/transactions/backup-controls.mjs';
import { renderCalendar } from './features/transactions/calendar-view.mjs';
import { renderHistory } from './features/transactions/history-view.mjs';
import {
  initializePageNavigation,
  showPage,
} from './features/navigation/page-navigation.mjs';
import {
  dateFromKey,
  formatCompactPeso,
  formatPeso,
  getDateKey,
  getTotals,
  getTransactionsForDate,
  validateTransaction,
} from './features/transactions/transaction-rules.mjs';
import {
  loadTransactions,
  saveTransactions,
} from './features/transactions/transaction-storage.mjs';

const suggestedCharges = [5, 10, 15, 20, 25, 30, 40, 50];

const appState = {
  transactionType: 'in',
  transactions: loadTransactions(),
  selectedDate: getDateKey(new Date()),
  calendarMonth: new Date(),
  clearConfirmationArmed: false,
};

initializeApp();

function initializeApp() {
  initializePageNavigation();
  createChargeButtons();
  attachTransactionFormEvents();
  attachCalendarEvents();
  attachHistoryEvents();
  setupBackupControls({
    getTransactions: () => appState.transactions,
    onRestore: replaceTransactions,
  });

  updateTransactionForm();
  renderDashboard();
}

function createChargeButtons() {
  const chargeButtons = document.getElementById('chips');

  suggestedCharges.forEach((charge) => {
    const chargeButton = document.createElement('button');
    chargeButton.type = 'button';
    chargeButton.textContent = `₱${charge}`;
    chargeButton.addEventListener('click', () => {
      document.getElementById('chg').value = String(charge);
      updateTransactionForm();
    });
    chargeButtons.append(chargeButton);
  });
}

function attachTransactionFormEvents() {
  document.getElementById('bIn').addEventListener('click', () => {
    setTransactionType('in');
  });
  document.getElementById('bOut').addEventListener('click', () => {
    setTransactionType('out');
  });
  document.getElementById('quickIn').addEventListener('click', () => {
    setTransactionType('in');
    showPage('record');
  });
  document.getElementById('quickOut').addEventListener('click', () => {
    setTransactionType('out');
    showPage('record');
  });

  ['amt', 'chg', 'ref'].forEach((fieldId) => {
    document.getElementById(fieldId).addEventListener('input', updateTransactionForm);
  });

  document.getElementById('save').addEventListener('click', saveCurrentTransaction);
}

function setTransactionType(transactionType) {
  appState.transactionType = transactionType;

  const cashInButton = document.getElementById('bIn');
  const cashOutButton = document.getElementById('bOut');
  const isCashIn = transactionType === 'in';

  cashInButton.classList.toggle('on', isCashIn);
  cashOutButton.classList.toggle('on', !isCashIn);
  cashInButton.setAttribute('aria-pressed', String(isCashIn));
  cashOutButton.setAttribute('aria-pressed', String(!isCashIn));
  updateTransactionForm();
}

function readTransactionForm() {
  const amountField = document.getElementById('amt');
  const chargeField = document.getElementById('chg');
  const referenceField = document.getElementById('ref');
  const parsedAmount = Number.parseFloat(amountField.value);
  const parsedCharge = Number.parseFloat(chargeField.value);

  return {
    amount: Number.isNaN(parsedAmount) ? 0 : parsedAmount,
    charge: Number.isNaN(parsedCharge) ? 0 : parsedCharge,
    amountWasEntered: amountField.value !== '',
    chargeWasEntered: chargeField.value !== '',
    referenceNumber: referenceField.value.replace(/\s+/g, ''),
  };
}

function validateCurrentForm(formValues) {
  return validateTransaction({
    ...formValues,
    transactionType: appState.transactionType,
    selectedDate: appState.selectedDate,
    transactions: appState.transactions,
  });
}

function updateTransactionForm() {
  const formValues = readTransactionForm();
  const validation = validateCurrentForm(formValues);
  const transactionTotal = formValues.amount + formValues.charge;
  const isCashOut = appState.transactionType === 'out';

  document.getElementById('refBox').hidden = !isCashOut;
  document.getElementById('err').textContent = validation.message;
  document.getElementById('sAmt').textContent = formatPeso(formValues.amount);
  document.getElementById('sChg').textContent = formatPeso(formValues.charge);
  updateTransactionHint(formValues.amount, transactionTotal, isCashOut);
  document.getElementById('save').disabled = !validation.isValid;
}

function updateTransactionHint(amount, total, isCashOut) {
  const hint = document.getElementById('hint');

  if (isCashOut) {
    hint.textContent = `Receive ${formatCompactPeso(total)} in GCash and hand over ${formatCompactPeso(amount)} in cash.`;
    return;
  }

  hint.textContent = `Send ${formatCompactPeso(amount)} to the customer’s GCash and collect ${formatCompactPeso(total)} in cash.`;
}

function saveCurrentTransaction() {
  const formValues = readTransactionForm();
  const validation = validateCurrentForm(formValues);

  if (!validation.isValid) {
    return;
  }

  const transaction = createTransaction(formValues);
  appState.transactions.unshift(transaction);
  saveTransactions(appState.transactions);
  clearTransactionForm();
  updateTransactionForm();
  renderDashboard();
  document.getElementById('amt').focus();
}

function createTransaction(formValues) {
  const transactionDate = dateFromKey(appState.selectedDate);
  const currentTime = new Date();

  transactionDate.setHours(
    currentTime.getHours(),
    currentTime.getMinutes(),
    currentTime.getSeconds(),
  );

  const isCashOut = appState.transactionType === 'out';

  return {
    id: Date.now(),
    t: appState.transactionType,
    a: formValues.amount,
    c: formValues.charge,
    ref: isCashOut ? formValues.referenceNumber : '',
    note: isCashOut ? document.getElementById('note').value.trim().slice(0, 80) : '',
    at: transactionDate.toISOString(),
  };
}

function clearTransactionForm() {
  document.getElementById('amt').value = '';
  document.getElementById('ref').value = '';
  document.getElementById('note').value = '';
}

function attachCalendarEvents() {
  document.getElementById('prev').addEventListener('click', () => {
    changeCalendarMonth(-1);
  });
  document.getElementById('next').addEventListener('click', () => {
    changeCalendarMonth(1);
  });
  document.getElementById('today').addEventListener('click', selectToday);
}

function changeCalendarMonth(monthOffset) {
  appState.calendarMonth = new Date(
    appState.calendarMonth.getFullYear(),
    appState.calendarMonth.getMonth() + monthOffset,
    1,
  );
  renderCalendarView();
}

function selectToday() {
  const today = new Date();
  appState.selectedDate = getDateKey(today);
  appState.calendarMonth = today;
  renderDashboard();
}

function selectDate(dateKey) {
  appState.selectedDate = dateKey;
  updateTransactionForm();
  renderDashboard();
}

function attachHistoryEvents() {
  document.getElementById('clear').addEventListener('click', clearSelectedDate);
}

function clearSelectedDate() {
  const selectedTransactions = getTransactionsForDate(
    appState.transactions,
    appState.selectedDate,
  );

  if (selectedTransactions.length === 0) {
    return;
  }

  if (!appState.clearConfirmationArmed) {
    requestClearConfirmation();
    return;
  }

  removeTransactionsForSelectedDate();
}

function requestClearConfirmation() {
  appState.clearConfirmationArmed = true;
  document.getElementById('clear').textContent = 'Tap again to confirm';

  setTimeout(() => {
    appState.clearConfirmationArmed = false;
    document.getElementById('clear').textContent = 'Clear this day';
  }, 3000);
}

function removeTransactionsForSelectedDate() {
  appState.transactions = appState.transactions.filter((transaction) => {
    return getDateKey(new Date(transaction.at)) !== appState.selectedDate;
  });

  appState.clearConfirmationArmed = false;
  saveTransactions(appState.transactions);
  renderDashboard();
}

function deleteTransaction(transactionId) {
  appState.transactions = appState.transactions.filter((transaction) => {
    return transaction.id !== transactionId;
  });

  saveTransactions(appState.transactions);
  renderDashboard();
}

function replaceTransactions(transactions) {
  appState.transactions = transactions;
  saveTransactions(appState.transactions);
  renderDashboard();
}

function renderDashboard() {
  renderTodaySummary();
  renderCalendarView();
  renderHistory({
    transactions: appState.transactions,
    selectedDate: appState.selectedDate,
    onDeleteTransaction: deleteTransaction,
  });
  resetClearButton();
}

function renderTodaySummary() {
  const todayDate = getDateKey(new Date());
  const todaysTransactions = getTransactionsForDate(appState.transactions, todayDate);
  const totals = getTotals(todaysTransactions);

  document.getElementById('dIn').textContent = formatCompactPeso(totals.cashIn);
  document.getElementById('dOut').textContent = formatCompactPeso(totals.cashOut);
  document.getElementById('dChg').textContent = formatCompactPeso(totals.charges);
}

function renderCalendarView() {
  renderCalendar({
    transactions: appState.transactions,
    selectedDate: appState.selectedDate,
    viewDate: appState.calendarMonth,
    onSelectDate: selectDate,
  });
}

function resetClearButton() {
  appState.clearConfirmationArmed = false;
  document.getElementById('clear').textContent = 'Clear this day';
}
