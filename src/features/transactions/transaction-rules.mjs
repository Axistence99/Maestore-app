const currencyFormatter = new Intl.NumberFormat('en-PH', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactCurrencyFormatter = new Intl.NumberFormat('en-PH', {
  maximumFractionDigits: 2,
});

export function formatPeso(amount) {
  return `₱${currencyFormatter.format(amount)}`;
}

export function formatCompactPeso(amount) {
  return `₱${compactCurrencyFormatter.format(amount)}`;
}

export function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function dateFromKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);

  return new Date(year, month - 1, day);
}

export function getTransactionsForDate(transactions, dateKey) {
  return transactions.filter((transaction) => {
    return getDateKey(new Date(transaction.at)) === dateKey;
  });
}

export function getTotals(transactions) {
  return transactions.reduce((totals, transaction) => {
    if (transaction.t === 'in') {
      totals.cashIn += transaction.a;
    } else {
      totals.cashOut += transaction.a;
    }

    totals.charges += transaction.c;
    totals.count += 1;
    return totals;
  }, { cashIn: 0, cashOut: 0, charges: 0, count: 0 });
}

export function getPeriodTotals(transactions, year, month = null) {
  const matchingTransactions = transactions.filter((transaction) => {
    const transactionDate = new Date(transaction.at);
    const matchesYear = transactionDate.getFullYear() === year;
    const matchesMonth = month === null || transactionDate.getMonth() === month;

    return matchesYear && matchesMonth;
  });

  return getTotals(matchingTransactions);
}

export function validateTransaction({
  amount,
  charge,
  amountWasEntered,
  chargeWasEntered,
  transactionType,
  referenceNumber,
  selectedDate,
  transactions,
}) {
  if (!amountWasEntered || amount <= 0) {
    return { isValid: false, message: '' };
  }

  if (!chargeWasEntered) {
    return { isValid: false, message: '' };
  }

  if (charge < 0) {
    return { isValid: false, message: 'Charge can’t be negative.' };
  }

  if (charge % 5 !== 0) {
    return {
      isValid: false,
      message: 'Charge must be divisible by 5 (₱5, ₱10, ₱15…).',
    };
  }

  if (transactionType !== 'out') {
    return { isValid: true, message: '' };
  }

  if (!referenceNumber) {
    return {
      isValid: false,
      message: 'Enter the reference number for this cash out.',
    };
  }

  if (!/^\d{4}$/.test(referenceNumber)) {
    return {
      isValid: false,
      message: 'Enter the last 4 digits of the reference number.',
    };
  }

  const isDuplicateCashOut = transactions.some((transaction) => {
    if (transaction.t !== 'out' || transaction.a !== amount) {
      return false;
    }

    const savedReference = String(transaction.ref || '').slice(-4);
    const savedDate = getDateKey(new Date(transaction.at));

    return savedReference === referenceNumber && savedDate === selectedDate;
  });

  if (isDuplicateCashOut) {
    return {
      isValid: false,
      message: 'Already saved on this day with the same amount and last 4 digits.',
    };
  }

  return { isValid: true, message: '' };
}
