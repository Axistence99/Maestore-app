import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDateKey,
  getPeriodTotals,
  validateTransaction,
} from '../src/features/transactions/transaction-rules.mjs';
import {
  createBackupText,
  loadTransactions,
  restoreTransactions,
  saveTransactions,
} from '../src/features/transactions/transaction-storage.mjs';

const savedCashOut = {
  id: 1,
  t: 'out',
  a: 500,
  c: 10,
  ref: '9876',
  note: '',
  at: '2026-12-19T11:00:00.000Z',
};

test('cash-in accepts a positive amount with a charge in increments of five', () => {
  const result = validateTransaction({
    amount: 100,
    charge: 15,
    amountWasEntered: true,
    chargeWasEntered: true,
    transactionType: 'in',
    referenceNumber: '',
    selectedDate: '2026-12-19',
    transactions: [],
  });

  assert.deepEqual(result, { isValid: true, message: '' });
});

test('cash-out rejects a repeated amount and reference suffix on the same day', () => {
  const result = validateTransaction({
    amount: 500,
    charge: 10,
    amountWasEntered: true,
    chargeWasEntered: true,
    transactionType: 'out',
    referenceNumber: '9876',
    selectedDate: '2026-12-19',
    transactions: [savedCashOut],
  });

  assert.equal(result.isValid, false);
  assert.match(result.message, /Already saved on this day/);
});

test('cash-out requires a four-digit reference number', () => {
  const result = validateTransaction({
    amount: 500,
    charge: 10,
    amountWasEntered: true,
    chargeWasEntered: true,
    transactionType: 'out',
    referenceNumber: '123',
    selectedDate: '2026-12-20',
    transactions: [],
  });

  assert.equal(result.isValid, false);
  assert.match(result.message, /last 4 digits/);
});

test('period totals only include transactions within the requested month', () => {
  const transactions = [
    savedCashOut,
    { ...savedCashOut, id: 2, a: 200, at: '2026-11-30T23:00:00.000Z' },
  ];
  const totals = getPeriodTotals(transactions, 2026, 11);

  assert.deepEqual(totals, { cashIn: 0, cashOut: 500, charges: 10, count: 1 });
});

test('date keys use local calendar dates', () => {
  const date = new Date(2026, 11, 19);

  assert.equal(getDateKey(date), '2026-12-19');
});

test('backup restore adds new valid records and skips duplicate or invalid records', () => {
  const newTransaction = {
    id: 2,
    t: 'in',
    a: 200,
    c: 5,
    at: '2026-12-18T12:00:00.000Z',
  };
  const backupText = createBackupText([
    savedCashOut,
    newTransaction,
    { ...newTransaction, id: 3, t: 'unknown' },
  ]);
  const restoreResult = restoreTransactions([savedCashOut], backupText);

  assert.equal(restoreResult.isValid, true);
  assert.equal(restoreResult.added, 1);
  assert.equal(restoreResult.skipped, 2);
  assert.deepEqual(restoreResult.transactions.map((transaction) => transaction.id), [1, 2]);
});

test('transaction storage reads and writes records using its storage adapter', () => {
  const savedValues = new Map();
  const memoryStorage = {
    getItem(key) {
      return savedValues.get(key) || null;
    },
    setItem(key, value) {
      savedValues.set(key, value);
    },
  };
  const transactions = [savedCashOut];

  saveTransactions(transactions, memoryStorage);

  assert.deepEqual(loadTransactions(memoryStorage), transactions);
});

test('transaction storage returns an empty list when storage throws', () => {
  const unavailableStorage = {
    getItem() {
      throw new Error('Storage is unavailable');
    },
    setItem() {
      throw new Error('Storage is unavailable');
    },
  };

  assert.deepEqual(loadTransactions(unavailableStorage), []);
  assert.doesNotThrow(() => saveTransactions([], unavailableStorage));
});
