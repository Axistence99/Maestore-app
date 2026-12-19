# GCash Cash In / Cash Out

This small browser app helps GCash agents calculate cash-in and cash-out totals, record transactions, and track charges by day, month, and year. It keeps records in your browser, so you can use it without setting up a server or account.

## Run it

There’s no build step or package installation. Open `index.html` in a browser to use the app.

## Record a transaction

1. Choose **Cash In** or **Cash Out**.
2. Enter the transaction amount and charge. Charges must be divisible by ₱5. You can tap one of the suggested charge buttons to fill it in.
3. For a cash-out transaction, enter the last four digits of the reference number. You can also add an optional note.
4. Check the summary, then tap **Save transaction**.

The app shows the cash amounts to send or collect based on the selected transaction type. Use the calendar to choose a day, review that day’s transactions, or add a transaction to it. The summary cards show totals for today, the selected month, and the selected year.

## Your records and backups

Records are saved in this browser’s local storage. They aren’t synced to another browser or device, so create a backup before clearing browser data or moving to another device.

- Tap **Create & copy backup** to copy your records as text. Save that text somewhere safe, such as Notes.
- To restore records, paste the backup text into the box and tap **Restore from text**. Restore adds valid records that aren’t already saved. It doesn’t remove existing records.
- To delete one transaction, tap its **×** button. To clear all transactions for a day, tap **Clear this day**, then tap it again within three seconds to confirm.

## Notes

- Cash-out transactions require exactly four digits for the reference number.
- The app blocks a cash-out entry when the same day already has a transaction with the same amount and reference-number suffix.
- All amounts are in Philippine pesos (₱).
