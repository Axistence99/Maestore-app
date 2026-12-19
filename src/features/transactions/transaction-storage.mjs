const storageKey = 'gcash-log-v1';
const backupHeader = 'GCASH-BACKUP-v1\n';

export function loadTransactions(storage) {
  try {
    const browserStorage = storage || window.localStorage;
    const savedTransactions = browserStorage.getItem(storageKey);

    if (!savedTransactions) {
      return [];
    }

    const parsedTransactions = JSON.parse(savedTransactions);
    return Array.isArray(parsedTransactions) ? parsedTransactions : [];
  } catch {
    return [];
  }
}

export function saveTransactions(transactions, storage) {
  try {
    const browserStorage = storage || window.localStorage;
    browserStorage.setItem(storageKey, JSON.stringify(transactions));
  } catch {
    // Storage can be unavailable when browser privacy or quota settings block writes.
  }
}

export function createBackupText(transactions) {
  return `${backupHeader}${JSON.stringify(transactions)}`;
}

export function restoreTransactions(currentTransactions, backupText) {
  const openingBracket = backupText.indexOf('[');
  const jsonText = openingBracket < 0
    ? backupText
    : backupText.slice(openingBracket);

  let backupTransactions;

  try {
    backupTransactions = JSON.parse(jsonText);
  } catch {
    return { isValid: false, transactions: currentTransactions, added: 0, skipped: 0 };
  }

  if (!Array.isArray(backupTransactions)) {
    return { isValid: false, transactions: currentTransactions, added: 0, skipped: 0 };
  }

  const existingIds = new Set(
    currentTransactions.map((transaction) => transaction.id),
  );
  const restoredTransactions = [...currentTransactions];
  let added = 0;

  backupTransactions.forEach((transaction) => {
    if (!isRestorableTransaction(transaction, existingIds)) {
      return;
    }

    restoredTransactions.push(normalizeTransaction(transaction));
    existingIds.add(transaction.id);
    added += 1;
  });

  restoredTransactions.sort((first, second) => {
    return new Date(second.at) - new Date(first.at);
  });

  return {
    isValid: true,
    transactions: restoredTransactions,
    added,
    skipped: backupTransactions.length - added,
  };
}

function isRestorableTransaction(transaction, existingIds) {
  if (!transaction || typeof transaction !== 'object') {
    return false;
  }

  if (typeof transaction.id !== 'number' || existingIds.has(transaction.id)) {
    return false;
  }

  if (transaction.t !== 'in' && transaction.t !== 'out') {
    return false;
  }

  if (typeof transaction.a !== 'number' || typeof transaction.c !== 'number') {
    return false;
  }

  if (typeof transaction.at !== 'string' || Number.isNaN(Date.parse(transaction.at))) {
    return false;
  }

  return true;
}

function normalizeTransaction(transaction) {
  const referenceDigits = String(transaction.ref || '').replace(/\D/g, '');
  const note = typeof transaction.note === 'string' ? transaction.note : '';

  return {
    id: transaction.id,
    t: transaction.t,
    a: transaction.a,
    c: transaction.c,
    ref: transaction.t === 'out' ? referenceDigits.slice(-4) : '',
    note: transaction.t === 'out' ? note.slice(0, 80) : '',
    at: transaction.at,
  };
}
