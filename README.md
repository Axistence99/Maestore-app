# GCash Transaction Log

A lightweight browser app for recording cash-in and cash-out transactions handled by a GCash agent. It calculates the cash and GCash amounts involved, tracks service charges, and lets you review records by date. It does not connect to or change a GCash account. Records stay in the browser where you enter them.

## Features

- Record **Cash In** and **Cash Out** transactions with an amount and service charge.
- Use suggested charge buttons. Charges must be divisible by ₱5.
- Require the last four digits of a reference number for Cash Out. Add an optional note of up to 80 characters.
- Show transaction totals and guidance for the cash and GCash amounts to exchange.
- Switch between Record, Activity, and Backup views with the bottom navigation. The tabs change the visible app page instead of scrolling to an anchor.
- Use lightweight transitions and motion-aware feedback. Animations are reduced when the device requests reduced motion.
- Use inline Lucide icons for the transaction shortcuts and bottom navigation.
- Review today’s totals, monthly and yearly totals, and a transaction calendar.
- Select a calendar day to review, add, or clear that day’s records.
- Delete individual records.
- Export records as text and restore a backup. Restore adds valid records that are not already present; it does not remove existing records.
- Save records in browser local storage. No account or server-side database is used.

## Technology

- HTML for the page structure.
- CSS for the responsive interface.
- Browser-native JavaScript ES modules for application logic.
- Browser `localStorage` for transaction persistence.
- Python's built-in HTTP server for local development.
- Node.js built-in test runner for unit tests.

There is no frontend framework, package manager manifest, third-party runtime dependency, or compilation step.

## Project structure

```text
.
├── .github/
│   └── workflows/
│       └── pages.yml
├── README.md
├── THIRD_PARTY_NOTICES.md
├── index.html
├── style.css
├── src/
│   ├── app.mjs
│   └── features/
│       ├── navigation/
│       │   └── page-navigation.mjs
│       └── transactions/
│           ├── backup-controls.mjs
│           ├── calendar-view.mjs
│           ├── history-view.mjs
│           ├── transaction-rules.mjs
│           └── transaction-storage.mjs
└── tests/
    ├── page-navigation.test.mjs
    └── transactions.test.mjs
```

### Important files

- **`index.html`** contains the page sections and loads `src/app.mjs` as a browser module.
- **`style.css`** contains the app layout, mobile styling, transitions, and reduced-motion rules.
- **`THIRD_PARTY_NOTICES.md`** records the source and ISC license for the inline Lucide icons.
- **`src/app.mjs`** initializes the UI, handles the transaction form, coordinates app state, and calls the feature modules.
- **`src/features/navigation/page-navigation.mjs`** switches the visible app view and keeps navigation state in sync.
- **`src/features/transactions/transaction-rules.mjs`** contains currency/date helpers, totals, and transaction validation.
- **`src/features/transactions/transaction-storage.mjs`** reads and writes browser storage and creates or merges text backups.
- **`src/features/transactions/calendar-view.mjs`** renders the calendar and month/year totals.
- **`src/features/transactions/history-view.mjs`** renders the selected day’s transactions and totals.
- **`src/features/transactions/backup-controls.mjs`** connects the backup and restore controls to storage functions.
- **`tests/transactions.test.mjs`** tests transaction validation, date totals, and storage/backup behavior.
- **`tests/page-navigation.test.mjs`** tests that switching tabs hides the inactive view and marks the active navigation item.
- **`.github/workflows/pages.yml`** uploads the static site and deploys it to GitHub Pages. It does not compile or bundle the app.

## Requirements and setup

To run the app locally, you need **Python 3**. To run the tests, you also need **Node.js** with the built-in `node:test` runner. No package installation is required.

The app uses JavaScript modules, so serve it over HTTP. Opening `index.html` directly with a `file://` URL may prevent the browser from loading its modules.

From the repository root, run:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000> in a browser. Stop the server with `Ctrl+C`.

## Development commands

### Run the tests

From the repository root:

```sh
node --test tests/*.test.mjs
```

### Build

There is no build command. The HTML, CSS, and JavaScript files are served as-is. GitHub Pages uploads the repository contents as a static artifact.

## Configuration and environment variables

The app does not read environment variables and has no `.env` file or application configuration file.

Relevant values are defined in source code:

- The local-storage key is `gcash-log-v1` in `transaction-storage.mjs`.
- Text backups start with `GCASH-BACKUP-v1` followed by a newline and a JSON array.
- Suggested service charges are listed in `src/app.mjs`.
- GitHub Pages deployment settings and permissions are defined in `.github/workflows/pages.yml` and the repository's Pages settings.

## Transaction data

Each saved transaction is stored as a JSON object with these fields:

| Field | Meaning |
| --- | --- |
| `id` | Numeric record identifier, created from the save time. |
| `t` | Transaction type: `in` or `out`. |
| `a` | Transaction amount in Philippine pesos. |
| `c` | Service charge in Philippine pesos. |
| `ref` | Last four reference-number digits for Cash Out; an empty string for Cash In. |
| `note` | Optional Cash Out note, limited to 80 characters; otherwise an empty string. |
| `at` | Transaction date and time as an ISO timestamp. |

The array is stored under the `gcash-log-v1` key in the browser's local storage. There is no server-side database, API, or data synchronization between browsers or devices.

## Transaction rules

- The amount must be greater than zero.
- The charge must be entered and divisible by ₱5. A zero charge is allowed.
- Cash Out requires exactly four numeric reference digits.
- The app blocks Cash Out when the selected day already has a transaction with the same amount and last four reference digits.
- Cash In guidance tells the agent to send the entered amount to the customer’s GCash and collect the amount plus charge in cash.
- Cash Out guidance tells the agent to receive the amount plus charge in GCash and hand over the entered amount in cash.
- Selecting a past date in the calendar assigns the current time to the selected date when saving.

These calculations are guidance for recording transactions. The app does not initiate or verify GCash payments.

## Backup and restore

**Create backup** serializes the saved transaction array into the text box and attempts to copy it to the clipboard. Keep the text somewhere safe if you need to move records to another browser or device.

**Restore records** accepts the app's prefixed backup text or a JSON array. It adds records with valid required fields whose IDs are not already saved, sorts the resulting list by timestamp, and reports how many entries it skipped. Restore does not delete existing records.

Backups include transaction amounts, reference suffixes, and notes. Store them with the same care as other transaction records.

## Deployment

The public site is <https://axistence99.github.io/Maestore-app/>. GitHub Pages is configured to use **GitHub Actions**.

The workflow in `.github/workflows/pages.yml`:

1. Runs on pushes to `main` and can also be started manually with `workflow_dispatch`.
2. Checks out the repository and configures Pages.
3. Uploads the repository root as the static site artifact.
4. Deploys the artifact to the `github-pages` environment.

There is no build output directory or deployment CLI. To publish a change, merge it into `main` and check the workflow run under the repository's **Actions** tab. The workflow needs the repository's Pages source set to **GitHub Actions** and the declared Pages and ID-token permissions.

## Development notes and limitations

- Records are scoped to one browser profile and device. Clearing browser storage removes them unless you have a backup.
- The app does not authenticate users, connect to GCash, send payments, or sync data to a server.
- The calendar and transaction dates use the browser's local timezone. Timestamps are stored in ISO format.
- Reference-number duplicate checks use the selected local date, amount, and final four digits. They do not check GCash or other devices.
- Cash Out notes and reference suffixes are part of locally stored records and exported backups.
- Restoring a backup merges records by numeric ID. It is not a conflict-resolution or synchronization system.
- If browser storage is blocked or full, the app cannot guarantee that new records were saved. Create backups regularly.
