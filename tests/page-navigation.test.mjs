import assert from 'node:assert/strict';
import test from 'node:test';
import {
  initializePageNavigation,
} from '../src/features/navigation/page-navigation.mjs';

class FakeClassList {
  constructor() {
    this.values = new Set();
  }

  toggle(className, shouldAdd) {
    if (shouldAdd) {
      this.values.add(className);
      return;
    }

    this.values.delete(className);
  }

  contains(className) {
    return this.values.has(className);
  }
}

class FakeElement {
  constructor({ id = '', pageName = '' } = {}) {
    this.id = id;
    this.dataset = pageName ? { pageTarget: pageName } : {};
    this.classList = new FakeClassList();
    this.attributes = new Map();
    this.listeners = new Map();
    this.hidden = false;
  }

  addEventListener(eventName, callback) {
    this.listeners.set(eventName, callback);
  }

  setAttribute(attributeName, value) {
    this.attributes.set(attributeName, value);
  }

  removeAttribute(attributeName) {
    this.attributes.delete(attributeName);
  }

  click() {
    this.listeners.get('click')();
  }
}

test('navigation tabs show the selected page instead of leaving every section visible', () => {
  const recordPage = new FakeElement();
  const activityPage = new FakeElement();
  const backupPage = new FakeElement();
  const recordTab = new FakeElement({ id: 'tabRecord', pageName: 'record' });
  const activityTab = new FakeElement({ id: 'tabActivity', pageName: 'activity' });
  const backupTab = new FakeElement({ id: 'tabBackup', pageName: 'backup' });
  const activityQuickAction = new FakeElement({ pageName: 'activity' });
  const profileBackup = new FakeElement({ id: 'profileBackup' });
  const pagePanels = [recordPage, activityPage, backupPage];
  const pageButtons = [recordTab, activityTab, backupTab, activityQuickAction];
  const scrollCalls = [];

  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;

  globalThis.document = {
    querySelectorAll(selector) {
      if (selector === '[data-page-target]') {
        return pageButtons;
      }

      return pagePanels;
    },
    querySelector(selector) {
      const selectedPageName = selector.match(/"([^"]+)"/)[1];
      return pagePanels.find((pagePanel, index) => {
        return ['record', 'activity', 'backup'][index] === selectedPageName;
      });
    },
    getElementById(elementId) {
      return elementId === 'profileBackup' ? profileBackup : null;
    },
  };
  globalThis.window = {
    scrollTo(options) {
      scrollCalls.push(options);
    },
  };

  try {
    initializePageNavigation();
    activityTab.click();

    assert.equal(recordPage.hidden, true);
    assert.equal(activityPage.hidden, false);
    assert.equal(backupPage.hidden, true);
    assert.equal(activityTab.classList.contains('active'), true);
    assert.equal(activityQuickAction.classList.contains('active'), true);
    assert.equal(activityTab.attributes.get('aria-current'), 'page');
    assert.equal(recordTab.attributes.has('aria-current'), false);
    assert.deepEqual(scrollCalls, [{ top: 0, behavior: 'smooth' }]);
  } finally {
    globalThis.document = originalDocument;
    globalThis.window = originalWindow;
  }
});
