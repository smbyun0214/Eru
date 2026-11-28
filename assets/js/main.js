import { initFilter } from './modules/filter.js';
import { initLangSwitch, swapLanguage } from './modules/lang.js';
import { initHistory, bindGlobalHistoryDismiss } from './modules/history.js';

function initPrint() {
  document.querySelectorAll('[data-print-cv]').forEach((btn) => {
    btn.addEventListener('click', () => window.print());
  });
}

function initPage() {
  initFilter();
  initPrint();
  initLangSwitch(initPage);
  initHistory();
}

document.addEventListener('DOMContentLoaded', () => {
  bindGlobalHistoryDismiss();
  initPage();
  window.addEventListener('popstate', () => {
    if (document.querySelector('[data-lang-switch]')) {
      swapLanguage(window.location.href, initPage, false);
    }
  });
});
