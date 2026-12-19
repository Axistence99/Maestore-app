import {
  dateFromKey,
  formatCompactPeso,
  getTotals,
  getTransactionsForDate,
} from './transaction-rules.mjs';

export function renderHistory({ transactions, selectedDate, onDeleteTransaction }) {
  const dayTransactions = getTransactionsForDate(transactions, selectedDate);
  const dayTotals = getTotals(dayTransactions);
  const selectedDay = dateFromKey(selectedDate);

  updateHistoryHeading(selectedDay);
  updateDayTotals(dayTransactions.length, dayTotals);
  renderTransactionRows(dayTransactions, onDeleteTransaction);
}

function updateHistoryHeading(selectedDay) {
  const heading = selectedDay.toLocaleDateString('en-PH', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  document.getElementById('dayTitle').textContent = heading;
}

function updateDayTotals(transactionCount, totals) {
  const transactionLabel = transactionCount === 1 ? 'transaction' : 'transactions';
  const summary = `${transactionCount} ${transactionLabel} · In ${formatCompactPeso(totals.cashIn)} · Out ${formatCompactPeso(totals.cashOut)} · Charges ${formatCompactPeso(totals.charges)}`;

  document.getElementById('dayStat').textContent = summary;
}

function renderTransactionRows(dayTransactions, onDeleteTransaction) {
  const transactionList = document.getElementById('list');
  transactionList.replaceChildren();

  if (dayTransactions.length === 0) {
    renderEmptyMessage(transactionList);
    return;
  }

  dayTransactions.forEach((transaction) => {
    const transactionRow = createTransactionRow(transaction, onDeleteTransaction);
    transactionList.append(transactionRow);
  });
}

function renderEmptyMessage(transactionList) {
  const emptyMessage = document.createElement('div');
  emptyMessage.className = 'empty';
  emptyMessage.textContent = 'Nothing saved on this day.';
  transactionList.append(emptyMessage);
}

function createTransactionRow(transaction, onDeleteTransaction) {
  const row = document.createElement('div');
  const details = document.createElement('div');
  const transactionTag = document.createElement('span');
  const amount = document.createElement('b');
  const charge = document.createElement('span');
  const timestamp = document.createElement('small');
  const deleteButton = document.createElement('button');

  row.className = 'item';
  details.className = 'l';
  transactionTag.className = `tag ${transaction.t}`;
  transactionTag.textContent = transaction.t === 'in' ? 'IN' : 'OUT';
  amount.textContent = formatCompactPeso(transaction.a);
  charge.textContent = ` + ${formatCompactPeso(transaction.c)} charge`;
  timestamp.textContent = formatTransactionTime(transaction);

  details.append(transactionTag, amount, charge, timestamp);

  if (transaction.note) {
    const note = document.createElement('small');
    note.textContent = `Note: ${transaction.note}`;
    details.append(note);
  }

  deleteButton.className = 'x';
  deleteButton.type = 'button';
  deleteButton.setAttribute('aria-label', 'Delete transaction');
  deleteButton.textContent = '×';
  deleteButton.addEventListener('click', () => onDeleteTransaction(transaction.id));

  row.append(details, deleteButton);
  return row;
}

function formatTransactionTime(transaction) {
  const transactionDate = new Date(transaction.at);
  const dateAndTime = transactionDate.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
  }) + ' · ' + transactionDate.toLocaleTimeString('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
  });

  if (!transaction.ref) {
    return dateAndTime;
  }

  return `${dateAndTime} · Ref ${String(transaction.ref).slice(-4)}`;
}
