export function initializePageNavigation() {
  const pageButtons = document.querySelectorAll('[data-page-target]');

  pageButtons.forEach((pageButton) => {
    pageButton.addEventListener('click', () => {
      showPage(pageButton.dataset.pageTarget);
    });
  });

  document.getElementById('profileBackup').addEventListener('click', () => {
    showPage('backup');
  });
}

export function showPage(pageName) {
  const selectedPage = document.querySelector(`[data-page-panel="${pageName}"]`);

  if (!selectedPage) {
    return;
  }

  updateVisiblePage(selectedPage);
  updateActiveNavigation(pageName);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateVisiblePage(selectedPage) {
  const pagePanels = document.querySelectorAll('[data-page-panel]');

  pagePanels.forEach((pagePanel) => {
    const isSelected = pagePanel === selectedPage;
    pagePanel.hidden = !isSelected;
    pagePanel.classList.toggle('active', isSelected);
  });
}

function updateActiveNavigation(pageName) {
  const pageButtons = document.querySelectorAll('[data-page-target]');

  pageButtons.forEach((pageButton) => {
    const isSelected = pageButton.dataset.pageTarget === pageName;
    pageButton.classList.toggle('active', isSelected);

    if (pageButton.id.startsWith('tab')) {
      if (isSelected) {
        pageButton.setAttribute('aria-current', 'page');
      } else {
        pageButton.removeAttribute('aria-current');
      }
    }
  });
}
