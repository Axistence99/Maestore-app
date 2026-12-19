import {
  dateFromKey,
  formatCompactPeso,
  formatPeso,
  getDateKey,
  getPeriodTotals,
} from './transaction-rules.mjs';

const weekdayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function renderCalendar({ transactions, selectedDate, viewDate, onSelectDate }) {
  const calendarGrid = document.getElementById('grid');
  const firstDayOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const daysInMonth = new Date(
    viewDate.getFullYear(),
    viewDate.getMonth() + 1,
    0,
  ).getDate();
  const monthTotals = getPeriodTotals(
    transactions,
    viewDate.getFullYear(),
    viewDate.getMonth(),
  );
  const yearTotals = getPeriodTotals(transactions, viewDate.getFullYear());
  const dailyCharges = getDailyCharges(transactions, viewDate);

  updatePeriodSummary(viewDate, monthTotals, yearTotals);
  updateCalendarHeading(firstDayOfMonth);
  updateSelectedDateButton(selectedDate);
  calendarGrid.replaceChildren();

  addWeekdayLabels(calendarGrid);
  addLeadingBlankDays(calendarGrid, firstDayOfMonth.getDay());
  addMonthDays({
    calendarGrid,
    daysInMonth,
    viewDate,
    selectedDate,
    dailyCharges,
    onSelectDate,
  });

  document.getElementById('mStat').textContent = formatMonthSummary(monthTotals);
}

function getDailyCharges(transactions, viewDate) {
  const chargesByDate = new Map();
  const targetYear = viewDate.getFullYear();
  const targetMonth = viewDate.getMonth();

  transactions.forEach((transaction) => {
    const transactionDate = new Date(transaction.at);
    const isInViewedMonth = transactionDate.getFullYear() === targetYear
      && transactionDate.getMonth() === targetMonth;

    if (!isInViewedMonth) {
      return;
    }

    const dateKey = getDateKey(transactionDate);
    const currentCharges = chargesByDate.get(dateKey) || 0;
    chargesByDate.set(dateKey, currentCharges + transaction.c);
  });

  return chargesByDate;
}

function updatePeriodSummary(viewDate, monthTotals, yearTotals) {
  const monthName = viewDate.toLocaleDateString('en-PH', {
    month: 'long',
    year: 'numeric',
  });

  document.getElementById('mLbl').textContent = monthName;
  document.getElementById('tIn').textContent = formatCompactPeso(monthTotals.cashIn);
  document.getElementById('tOut').textContent = formatCompactPeso(monthTotals.cashOut);
  document.getElementById('tChg').textContent = formatCompactPeso(monthTotals.charges);
  document.getElementById('yLbl').textContent = String(viewDate.getFullYear());
  document.getElementById('yIn').textContent = formatCompactPeso(yearTotals.cashIn);
  document.getElementById('yOut').textContent = formatCompactPeso(yearTotals.cashOut);
  document.getElementById('yChg').textContent = formatCompactPeso(yearTotals.charges);
}

function updateCalendarHeading(firstDayOfMonth) {
  const calendarTitle = firstDayOfMonth.toLocaleDateString('en-PH', {
    month: 'long',
    year: 'numeric',
  });

  document.getElementById('calTitle').textContent = calendarTitle;
}

function updateSelectedDateButton(selectedDate) {
  const selectedDay = dateFromKey(selectedDate);
  const buttonLabel = selectedDay.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
  });

  document.getElementById('save').textContent = `Save to ${buttonLabel}`;
}

function addWeekdayLabels(calendarGrid) {
  weekdayLabels.forEach((weekdayLabel) => {
    const weekdayElement = document.createElement('div');
    weekdayElement.className = 'wd';
    weekdayElement.textContent = weekdayLabel;
    calendarGrid.append(weekdayElement);
  });
}

function addLeadingBlankDays(calendarGrid, blankDayCount) {
  for (let dayIndex = 0; dayIndex < blankDayCount; dayIndex += 1) {
    const blankDay = document.createElement('div');
    blankDay.className = 'd blank';
    blankDay.setAttribute('aria-hidden', 'true');
    calendarGrid.append(blankDay);
  }
}

function addMonthDays({
  calendarGrid,
  daysInMonth,
  viewDate,
  selectedDate,
  dailyCharges,
  onSelectDate,
}) {
  const todayDate = getDateKey(new Date());

  for (let dayOfMonth = 1; dayOfMonth <= daysInMonth; dayOfMonth += 1) {
    const dayDate = new Date(
      viewDate.getFullYear(),
      viewDate.getMonth(),
      dayOfMonth,
    );
    const dayDateKey = getDateKey(dayDate);
    const dayCharges = dailyCharges.get(dayDateKey);
    const dayButton = createDayButton({
      dayOfMonth,
      dayDate,
      dayDateKey,
      dayCharges,
      selectedDate,
      todayDate,
    });

    dayButton.addEventListener('click', () => onSelectDate(dayDateKey));
    calendarGrid.append(dayButton);
  }
}

function createDayButton({
  dayOfMonth,
  dayDate,
  dayDateKey,
  dayCharges,
  selectedDate,
  todayDate,
}) {
  const dayButton = document.createElement('button');
  const isSelected = dayDateKey === selectedDate;
  const hasTransactions = dayCharges !== undefined;
  const dayLabel = dayDate.toLocaleDateString('en-PH', {
    month: 'long',
    day: 'numeric',
  });

  dayButton.type = 'button';
  dayButton.className = getDayButtonClass({
    hasTransactions,
    isSelected,
    isToday: dayDateKey === todayDate,
  });
  dayButton.setAttribute('aria-pressed', String(isSelected));
  dayButton.setAttribute('aria-label', hasTransactions
    ? `${dayLabel}, charges ${formatCompactPeso(dayCharges)}`
    : dayLabel);
  dayButton.append(String(dayOfMonth));

  if (hasTransactions) {
    const chargeLabel = document.createElement('small');
    chargeLabel.textContent = formatCalendarCharge(dayCharges);
    dayButton.append(chargeLabel);
  }

  return dayButton;
}

function getDayButtonClass({ hasTransactions, isSelected, isToday }) {
  const classNames = ['d'];

  if (hasTransactions) {
    classNames.push('has');
  }

  if (isToday) {
    classNames.push('today');
  }

  if (isSelected) {
    classNames.push('sel');
  }

  return classNames.join(' ');
}

function formatCalendarCharge(amount) {
  if (amount >= 1000) {
    const thousands = (amount / 1000).toFixed(1).replace('.0', '');
    return `₱${thousands}k`;
  }

  return `₱${amount}`;
}

function formatMonthSummary(monthTotals) {
  const transactionLabel = monthTotals.count === 1 ? 'transaction' : 'transactions';

  return `${monthTotals.count} ${transactionLabel} · charges ${formatPeso(monthTotals.charges)}`;
}
