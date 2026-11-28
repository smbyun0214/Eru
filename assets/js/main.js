document.addEventListener('DOMContentLoaded', () => {
  const pageCache = new Map();

  const initTagFilter = () => {
    const filterButtons = document.querySelectorAll('[data-tag-filter]');
    const postCards = document.querySelectorAll('.post-card[data-tags]');
    if (!filterButtons.length || !postCards.length) return;

    const applyTagFilter = (selectedTag) => {
      filterButtons.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.tagFilter === selectedTag);
      });
      postCards.forEach((card) => {
        if (selectedTag === 'all') {
          card.hidden = false;
          return;
        }
        const tags = (card.dataset.tags || '').split('|').filter(Boolean);
        card.hidden = !tags.includes(selectedTag);
      });
    };

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.dataset.tagFilter;
        applyTagFilter(tag);
        const url = new URL(window.location.href);
        if (tag === 'all') url.searchParams.delete('tag');
        else url.searchParams.set('tag', tag);
        window.history.replaceState({}, '', url);
      });
    });

    const initialTag = new URLSearchParams(window.location.search).get('tag');
    if (initialTag) {
      const normalized = initialTag.toLowerCase();
      const match = Array.from(filterButtons).find((b) => b.dataset.tagFilter === normalized);
      if (match) applyTagFilter(normalized);
    }
  };

  const initPrintCv = () => {
    document.querySelectorAll('[data-print-cv]').forEach((btn) => {
      btn.addEventListener('click', () => window.print());
    });
  };

  const computeLineDiff = (oldText, newText) => {
    const a = oldText.split('\n').filter((l) => l.trim() !== '');
    const b = newText.split('\n').filter((l) => l.trim() !== '');
    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }

    const ops = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        ops.push({ type: 'eq', text: a[i++] });
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ type: 'del', text: a[i++] });
      } else {
        ops.push({ type: 'add', text: b[j++] });
      }
    }
    while (i < m) ops.push({ type: 'del', text: a[i++] });
    while (j < n) ops.push({ type: 'add', text: b[j++] });
    return ops;
  };

  const fetchParsedPage = async (url) => {
    if (pageCache.has(url)) return pageCache.get(url);
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    pageCache.set(url, doc);
    return doc;
  };

  const swapArticleLanguage = async (targetUrl, pushHistory = true) => {
    const currentMain = document.querySelector('main.site-main');
    if (!currentMain) {
      window.location.href = targetUrl;
      return;
    }
    try {
      const doc = await fetchParsedPage(targetUrl);
      const nextMain = doc.querySelector('main.site-main');
      if (!nextMain) {
        window.location.href = targetUrl;
        return;
      }
      currentMain.innerHTML = nextMain.innerHTML;
      document.title = doc.title;
      if (doc.documentElement.lang) document.documentElement.lang = doc.documentElement.lang;
      document.body.style.overflow = '';
      if (pushHistory) window.history.pushState({ langUrl: targetUrl }, '', targetUrl);
      initArticleInteractions();
    } catch {
      window.location.href = targetUrl;
    }
  };

  const createDiffBlock = (type, label, text) => {
    const block = document.createElement('div');
    block.className = `diff-block diff-block--${type}`;

    const bar = document.createElement('span');
    bar.className = 'diff-bar';
    bar.setAttribute('aria-hidden', 'true');

    const content = document.createElement('div');
    content.className = 'diff-content';

    const lbl = document.createElement('span');
    lbl.className = 'diff-label';
    lbl.textContent = label;

    const p = document.createElement('p');
    p.className = 'diff-text';
    p.textContent = text;

    content.append(lbl, p);
    block.append(bar, content);
    return block;
  };

  const initArticleInteractions = () => {
    // 1. Instant KO / EN switch
    document.querySelectorAll('[data-lang-switch]').forEach((btn) => {
      const url = btn.dataset.langSwitch;
      if (url && !pageCache.has(url)) fetchParsedPage(url).catch(() => {});
      btn.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (url) swapArticleLanguage(url, true);
      });
    });

    // 2. Revision History Popover
    const trigger = document.querySelector('[data-history-trigger]');
    const popover = document.querySelector('[data-history-popover]');
    const closePopover = () => {
      if (!popover || !trigger) return;
      popover.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    };

    if (trigger && popover) {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = popover.hidden;
        popover.hidden = !willOpen;
        trigger.setAttribute('aria-expanded', String(willOpen));
      });
    }

    // 3. Revision Compare Overlay (active only in local server mode)
    const overlay = document.getElementById('revision-compare-overlay');
    if (!overlay) return;

    const container = overlay.querySelector('[data-compare-container]');
    const badge = overlay.querySelector('[data-compare-badge]');
    const modeBtns = overlay.querySelectorAll('[data-compare-mode]');
    const splitView = overlay.querySelector('[data-compare-split]');
    const unifiedView = overlay.querySelector('[data-compare-unified]');
    const leftSelect = overlay.querySelector('[data-compare-left-select]');
    const rightSelect = overlay.querySelector('[data-compare-right-select]');
    const historyScript = overlay.querySelector('[data-history-json]');

    let historyData = [];
    if (historyScript) {
      try {
        historyData = JSON.parse(historyScript.textContent || '[]');
      } catch {
        historyData = [];
      }
    }

    const renderComparison = () => {
      if (!historyData.length || !leftSelect || !rightSelect) return;
      const leftItem = historyData[Number(leftSelect.value)] || historyData[0];
      const rightItem = historyData[Number(rightSelect.value)] || historyData[0];

      const setText = (sel, val) => {
        const el = overlay.querySelector(sel);
        if (el) el.textContent = val;
      };
      setText('[data-left-title]', `${leftItem.version || ''}`.trim());
      setText('[data-left-date]', leftItem.date || '');
      setText('[data-right-title]', `${rightItem.version || ''}`.trim());
      setText('[data-right-date]', rightItem.date || '');

      const leftBody = overlay.querySelector('[data-left-body]');
      const rightBody = overlay.querySelector('[data-right-body]');
      const hasGitBodies = typeof leftItem.body === 'string' && typeof rightItem.body === 'string';

      if (hasGitBodies) {
        const ops = computeLineDiff(leftItem.body, rightItem.body);
        if (leftBody) {
          leftBody.innerHTML = '';
          ops.forEach((op) => {
            if (op.type === 'eq') {
              const p = document.createElement('p');
              p.textContent = op.text;
              leftBody.appendChild(p);
            } else if (op.type === 'del') {
              leftBody.appendChild(createDiffBlock('del', '− 삭제됨', op.text));
            }
          });
        }
        if (rightBody) {
          rightBody.innerHTML = '';
          ops.forEach((op) => {
            if (op.type === 'eq') {
              const p = document.createElement('p');
              p.textContent = op.text;
              rightBody.appendChild(p);
            } else if (op.type === 'add') {
              rightBody.appendChild(createDiffBlock('add', '+ 추가됨', op.text));
            }
          });
        }
        if (unifiedView) {
          unifiedView.innerHTML = '';
          ops.forEach((op) => {
            if (op.type === 'eq') {
              const p = document.createElement('p');
              p.textContent = op.text;
              unifiedView.appendChild(p);
            } else if (op.type === 'del') {
              unifiedView.appendChild(createDiffBlock('del', `− 삭제됨 (${leftItem.version || ''})`, op.text));
            } else if (op.type === 'add') {
              unifiedView.appendChild(createDiffBlock('add', `+ 추가됨 (${rightItem.version || ''})`, op.text));
            }
          });
        }
        return;
      }

      if (leftBody) {
        leftBody.innerHTML = '';
        if (leftItem.removed) leftBody.appendChild(createDiffBlock('del', '− 삭제됨', leftItem.removed));
        const p = document.createElement('p');
        p.textContent = leftItem.summary || '';
        leftBody.appendChild(p);
      }
      if (rightBody) {
        rightBody.innerHTML = '';
        if (rightItem.added) rightBody.appendChild(createDiffBlock('add', '+ 추가됨', rightItem.added));
        const p = document.createElement('p');
        p.textContent = rightItem.summary || '';
        rightBody.appendChild(p);
      }
      if (unifiedView) {
        unifiedView.innerHTML = '';
        if (leftItem.removed) {
          unifiedView.appendChild(createDiffBlock('del', `− 삭제됨 (${leftItem.version || ''})`, leftItem.removed));
        }
        unifiedView.appendChild(
          createDiffBlock('add', `+ 추가됨 (${rightItem.version || ''})`, rightItem.added || rightItem.summary || '')
        );
      }
    };

    const closeCompare = () => {
      overlay.hidden = true;
      document.body.style.overflow = '';
    };

    document.querySelectorAll('[data-compare-index]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.compareIndex || 0);
        closePopover();
        if (leftSelect && rightSelect && historyData.length >= 2) {
          leftSelect.value = String(Math.min(idx > 0 ? idx : 1, historyData.length - 1));
          rightSelect.value = '0';
        }
        overlay.hidden = false;
        document.body.style.overflow = 'hidden';
        renderComparison();
      });
    });

    document.querySelectorAll('[data-compare-close]').forEach((btn) => {
      btn.addEventListener('click', closeCompare);
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeCompare();
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.compareMode;
        if (container) container.dataset.mode = mode;
        modeBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.compareMode === mode));
        if (splitView) splitView.hidden = mode !== 'split';
        if (unifiedView) unifiedView.hidden = mode !== 'unified';
        if (badge) {
          badge.textContent =
            mode === 'unified' ? 'REVISION COMPARE · UNIFIED' : 'REVISION COMPARE · SIDE BY SIDE';
        }
      });
    });

    if (leftSelect) leftSelect.addEventListener('change', renderComparison);
    if (rightSelect) rightSelect.addEventListener('change', renderComparison);
  };

  document.addEventListener('click', (e) => {
    const trigger = document.querySelector('[data-history-trigger]');
    const popover = document.querySelector('[data-history-popover]');
    if (popover && !popover.hidden && !popover.contains(e.target) && (!trigger || !trigger.contains(e.target))) {
      popover.hidden = true;
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const overlay = document.getElementById('revision-compare-overlay');
    if (overlay && !overlay.hidden) {
      overlay.hidden = true;
      document.body.style.overflow = '';
      return;
    }
    const trigger = document.querySelector('[data-history-trigger]');
    const popover = document.querySelector('[data-history-popover]');
    if (popover && !popover.hidden) {
      popover.hidden = true;
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }
  });

  window.addEventListener('popstate', () => {
    if (document.querySelector('[data-lang-switch]')) {
      swapArticleLanguage(window.location.href, false);
    }
  });

  initTagFilter();
  initPrintCv();
  initArticleInteractions();
});
