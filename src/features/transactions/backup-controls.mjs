import {
  createBackupText,
  restoreTransactions,
} from './transaction-storage.mjs';

export function setupBackupControls({ getTransactions, onRestore }) {
  document.getElementById('mk').addEventListener('click', async () => {
    await createAndCopyBackup(getTransactions());
  });

  document.getElementById('rs').addEventListener('click', () => {
    restoreBackup(getTransactions(), onRestore);
  });
}

async function createAndCopyBackup(transactions) {
  const backupText = createBackupText(transactions);
  const backupField = document.getElementById('bk');

  backupField.value = backupText;
  backupField.focus();
  backupField.select();

  try {
    await navigator.clipboard.writeText(backupText);
    showCopySuccess(transactions.length);
  } catch {
    const wasCopied = copyUsingBrowserFallback();
    showCopyResult(transactions.length, wasCopied);
  }
}

function copyUsingBrowserFallback() {
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  }
}

function showCopySuccess(recordCount) {
  showMessage(
    `Backup copied (${recordCount} records). Paste it into Notes or send it to yourself.`,
    false,
  );
}

function showCopyResult(recordCount, wasCopied) {
  if (wasCopied) {
    showCopySuccess(recordCount);
    return;
  }

  showMessage(
    `Backup is in the box. Press and hold to select all, then copy (${recordCount} records).`,
    false,
  );
}

function restoreBackup(currentTransactions, onRestore) {
  const backupText = document.getElementById('bk').value.trim();

  if (!backupText) {
    showMessage('Paste your backup text in the box first.', true);
    return;
  }

  const restoreResult = restoreTransactions(currentTransactions, backupText);

  if (!restoreResult.isValid) {
    showMessage('That doesn’t look like a valid backup.', true);
    return;
  }

  onRestore(restoreResult.transactions);
  showRestoreResult(restoreResult);
}

function showRestoreResult(restoreResult) {
  const recordLabel = restoreResult.added === 1 ? 'record' : 'records';
  const message = `${restoreResult.added} ${recordLabel} restored, ${restoreResult.skipped} skipped (already here or invalid).`;

  showMessage(message, false);
}

function showMessage(message, isError) {
  const messageElement = document.getElementById('bkMsg');
  const messageColor = isError ? 'var(--bad)' : 'var(--ok)';

  messageElement.textContent = message;
  messageElement.style.color = messageColor;
}
